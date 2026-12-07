import publicKey from './public-key.json';
import { encode, readLicense } from './license.js';

const storageKey = 'astrok.offline.licenses.v1';
const installationKey = 'astrok.offline.installation.v1';
const redeemedPrefix = 'astrok.offline.redeemed.v1.';
const activationUrls = [
  'https://astrok-pro-auth-gateway.pages.dev/activate',
  'https://astrok-telegram-sales-bot.astrok-pro-mobile.workers.dev/activate',
];
const activationErrors = new Set(['INVALID_CODE', 'ALREADY_CLAIMED', 'EXPIRED', 'UPDATE_REQUIRED']);

async function activateCode(code, device) {
  for (const url of activationUrls) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, device, bundleVersion: 1 }),
        redirect: 'error',
        signal: controller.signal,
      });
      const result = await response.json();
      if (response.ok && (typeof result.token === 'string' || Array.isArray(result.tokens))) return result;
      if (activationErrors.has(result.error)) return result;
    } catch {
      // A failed route can be retried against the same activation records.
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new Error('NETWORK_REQUIRED');
}
let licenses = [];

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
  return { planEntitlements, purchasedPlans: licenses, bankVault: vault, bankVaultLifetime: vault };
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
  const code = rawKey.trim();
  if (code.startsWith('AKO1.')) throw new Error('LEGACY_KEY');
  if (!/^AKR1-[A-Za-z0-9_-]{32}$/.test(code)) throw new Error('INVALID_CODE');
  const marker = redeemedPrefix + await digestText(code);
  if (localStorage.getItem(marker)) throw new Error('ALREADY_CLAIMED');

  const device = await installation();
  const result = await activateCode(code, device);
  if (result.error) throw new Error(result.error);
  const tokens = result.tokens ?? [result.token];
  if (!tokens.length || tokens.length > 7 || tokens.some(token => typeof token !== 'string')) {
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
