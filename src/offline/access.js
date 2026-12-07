import publicKey from './public-key.json';
import { encode, readLicense } from './license.js';

const storageKey = 'astrok.offline.licenses.v1';
const installationKey = 'astrok.offline.installation.v1';
const activationUrl = 'https://astrok-telegram-sales-bot.astrok-pro-mobile.workers.dev/activate';
let licenses = [];

async function installation() {
  let secret = localStorage.getItem(installationKey);
  if (!secret) {
    secret = encode(crypto.getRandomValues(new Uint8Array(32)));
    localStorage.setItem(installationKey, secret);
  }
  return encode(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)));
}

async function readForInstallation(token, device) {
  const license = await readLicense(publicKey, token);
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
  return { planEntitlements, bankVault: vault, bankVaultLifetime: vault };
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
  const results = await Promise.allSettled(keys.map(token => readForInstallation(token, device)));
  licenses = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  return hasKPAccess();
}

export async function verifyKPKey(rawKey) {
  const code = rawKey.trim();
  if (code.startsWith('AKO1.')) throw new Error('LEGACY_KEY');
  if (!/^AKR1-[A-Za-z0-9_-]{32}$/.test(code)) throw new Error('INVALID_CODE');
  const device = await installation();
  let response;
  try {
    response = await fetch(activationUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, device }),
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new Error('NETWORK_REQUIRED');
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || 'NETWORK_REQUIRED');
  const token = result.token;
  const license = await readForInstallation(token, device);
  if (license.device !== device) throw new Error('INVALID_CODE');
  const keys = storedKeys();
  if (!keys.includes(token)) localStorage.setItem(storageKey, JSON.stringify([...keys, token]));
  if (!licenses.some(item => item.id === license.id)) licenses.push(license);
  return true;
}
