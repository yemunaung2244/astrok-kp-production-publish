import publicKey from './public-key.json';
import { readLicense } from './license.js';

const storageKey = 'astrok.offline.licenses.v1';
let licenses = [];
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
  const results = await Promise.allSettled(storedKeys().map(token => readLicense(publicKey, token)));
  licenses = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
  return hasKPAccess();
}

export async function verifyKPKey(token) {
  const license = await readLicense(publicKey, token);
  const keys = storedKeys();
  if (!keys.includes(token)) localStorage.setItem(storageKey, JSON.stringify([...keys, token]));
  if (!licenses.some(item => item.id === license.id)) licenses.push(license);
  return true;
}
