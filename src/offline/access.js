import publicKey from './public-key.json';
import { encode, readLicense } from './license.js';

const storageKey = 'astrok.offline.licenses.v1';
const installationKey = 'astrok.offline.installation.v1';
const redeemedPrefix = 'astrok.offline.redeemed.v1.';
const activationRelayUrl = 'https://astrok-key-activation.netlify.app/activate';
const activationRoutes = [
  { url: activationRelayUrl, relay: true, timeoutMs: 12000 },
  { url: 'https://astrok-pro-auth-gateway.pages.dev/activate', timeoutMs: 8000 },
  { url: 'https://astrok-telegram-sales-bot.astrok-pro-mobile.workers.dev/activate', timeoutMs: 8000 },
];
const planActivationRoutes = [
  { ...activationRoutes[0], timeoutMs: 5500 },
  { url: 'https://astrok-key-activation.netlify.app/.netlify/functions/activate', relay: true, timeoutMs: 10000 },
  ...activationRoutes.slice(1),
  activationRoutes[0],
];
const activationErrors = new Set(['INVALID_CODE', 'ALREADY_CLAIMED', 'EXPIRED', 'UPDATE_REQUIRED']);

async function activationRequest(payload, accepts, errors, routes = activationRoutes) {
  // Every attempt carries the same installation ID so the server can recover
  // an earlier claim if the connection dropped after it was saved.
  const body = JSON.stringify(payload);
  for (const { url, relay, timeoutMs } of routes) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        method: 'POST',
        // Plain text lets the relay receive JSON without a separate CORS preflight.
        headers: { 'Content-Type': relay ? 'text/plain;charset=UTF-8' : 'application/json' },
        body,
        redirect: 'error',
        signal: controller.signal,
      });
      const result = await response.json();
      if (response.ok && accepts(result)) return result;
      if (errors.has(result.error)) return result;
    } catch {
      // A failed route can be retried against the same activation records.
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new Error('NETWORK_REQUIRED');
}
let licenses = [];
const walletProofKey = 'astrok.offline.wallet.v1';
const walletBalanceKey = 'astrok.offline.wallet-balance.v1';
const validBalance = value => Number.isSafeInteger(value) && value >= 0;
let kyatBalance = null;
let kyatBalanceFresh = false;
try {
  const cached = JSON.parse(localStorage.getItem(walletBalanceKey));
  if (localStorage.getItem(walletProofKey) && localStorage.getItem(installationKey) && validBalance(cached)) {
    kyatBalance = cached;
  }
} catch {
  // Balance can still be fetched when the wallet is online.
}
const walletErrors = new Set(['ORDER_IN_PROGRESS', 'INVALID_CODE', 'ALREADY_CLAIMED', 'INSUFFICIENT_FUNDS',
  'ACTIVE_PLAN', 'PRICE_CHANGED', 'WRONG_DEVICE', 'BALANCE_LIMIT', 'INVALID_REQUEST']);

export function hasOfflineWallet() {
  return Boolean(localStorage.getItem(walletProofKey));
}

export async function offlineWalletAction(walletAction, fields = {}) {
  let proof = localStorage.getItem(walletProofKey);
  if (!proof) {
    proof = encode(crypto.getRandomValues(new Uint8Array(32)));
    localStorage.setItem(walletProofKey, proof);
  }
  const device = await installation();
  let result;
  try {
    result = await activationRequest({ walletAction, proof, device, ...fields },
      item => validBalance(item.balance) && Array.isArray(item.tokens), walletErrors);
  } catch (error) {
    kyatBalanceFresh = false;
    throw error;
  }
  if (result.error) throw new Error(result.error);

  const stored = new Set(storedKeys());
  const verified = await Promise.all(result.tokens.filter(token => !stored.has(token))
    .map(async token => ({ token, license: await readForInstallation(token, device, { allowExpired: true }) })));
  if (verified.some(({ license }) => license.device !== device)) throw new Error('INVALID_CODE');
  if (verified.length) {
    localStorage.setItem(storageKey, JSON.stringify([...new Set([...storedKeys(), ...verified.map(({ token }) => token)])]));
    await restoreKPAccess();
  }
  kyatBalance = result.balance;
  kyatBalanceFresh = true;
  try {
    localStorage.setItem(walletBalanceKey, JSON.stringify(kyatBalance));
  } catch {
    // A confirmed operation still succeeds when the display cache cannot be saved.
  }
  return result;
}

async function digestText(value) {
  return encode(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

function markRedeemed(marker) {
  try {
    localStorage.setItem(marker, '1');
  } catch {
    // The saved, signed license still prevents reactivating the same Plan.
  }
}

async function installation() {
  let secret = localStorage.getItem(installationKey);
  if (!secret) {
    secret = encode(crypto.getRandomValues(new Uint8Array(32)));
    localStorage.setItem(installationKey, secret);
  }
  return digestText(secret);
}

async function readForInstallation(token, device, options) {
  const license = await readLicense(publicKey, token, Date.now(), options);
  if (license.device && license.device !== device) throw new Error('INVALID_CODE');
  return license;
}
const active = item => item.lifetime || Date.parse(item.expiresAt) > Date.now();

function storedKeys() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(value) ? value.filter(key => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

export function currentWallet() {
  const planEntitlements = licenses.filter(active);
  const vault = planEntitlements.some(item => item.system === 'vault');
  return { planEntitlements, purchasedPlans: licenses, bankVault: vault, bankVaultLifetime: vault, kyatBalance, kyatBalanceFresh };
}

export function currentKPPlan() {
  const wallet = currentWallet();
  const kp = wallet.planEntitlements.filter(item => item.system === 'kp');
  if (wallet.bankVault || kp.some(item => item.plan === 'premium')) return 'premium';
  return kp.length ? 'standard' : 'free';
}

export function hasKPAccess() {
  return currentKPPlan() !== 'free';
}

export function clearKPAccess() {
  licenses = [];
}

export async function restoreKPAccess() {
  const keys = storedKeys();
  const device = keys.length ? await installation() : null;
  const results = await Promise.allSettled(keys.map(token => readForInstallation(token, device, { allowExpired: true })));
  const current = storedKeys();
  if (current.length !== keys.length || current.some((token, index) => token !== keys[index])) {
    return restoreKPAccess();
  }
  const verified = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  licenses = [...new Map(verified.map(license => [license.id, license])).values()];
  return hasKPAccess();
}

export async function verifyKPKey(rawKey) {
  const codes = rawKey.match(/AKR1-[A-Za-z0-9_-]{32}(?![A-Za-z0-9_-])/g);
  const uniqueCodes = [...new Set(codes)];
  if (uniqueCodes.length !== 1) throw new Error('INVALID_CODE');
  const [code] = uniqueCodes;
  const marker = redeemedPrefix + await digestText(code);
  if (localStorage.getItem(marker)) throw new Error('ALREADY_CLAIMED');

  const device = await installation();
  const result = await activationRequest({ code, device, bundleVersion: 1 },
    item => typeof item.token === 'string' || Array.isArray(item.tokens), activationErrors, planActivationRoutes);
  if (result.error) throw new Error(result.error);
  const tokens = result.tokens ?? [result.token];
  if (!tokens.length || tokens.length > 8 || tokens.some(token => typeof token !== 'string')) {
    throw new Error('INVALID_CODE');
  }
  const granted = await Promise.all(tokens.map(token => readForInstallation(token, device)));
  if (granted.some(license => license.device !== device) ||
      new Set(granted.map(license => license.id)).size !== granted.length) throw new Error('INVALID_CODE');

  if (storedKeys().length) await restoreKPAccess();
  const existing = new Set(licenses.map(license => license.id));
  if (granted.every(license => existing.has(license.id))) {
    markRedeemed(marker);
    throw new Error('ALREADY_CLAIMED');
  }
  const newTokens = tokens.filter((_, index) => !existing.has(granted[index].id));
  localStorage.setItem(storageKey, JSON.stringify([...storedKeys(), ...newTokens]));
  markRedeemed(marker);
  licenses.push(...granted.filter(license => !existing.has(license.id)));
  return granted;
}
