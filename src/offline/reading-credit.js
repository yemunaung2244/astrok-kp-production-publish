import { hasOfflineWallet, offlineWalletAction } from './access.js';
import { encode } from './license.js';
import { USAGE_PRICE } from './usage-prices.js';

const storageKey = 'astrok.offline.reading-credit.v1';
const emptyCredit = () => ({ balance: 0, pending: null, uses: {} });

function loadCredit() {
  if (!hasOfflineWallet()) return emptyCredit();
  return JSON.parse(localStorage.getItem(storageKey)) ?? emptyCredit();
}

function saveCredit(credit) {
  localStorage.setItem(storageKey, JSON.stringify(credit));
}

export function readingCreditStatus() {
  try { return loadCredit(); } catch { return emptyCredit(); }
}

export async function reserveReadingCredit(amount) {
  if (!navigator.locks) throw new Error('OFFLINE_CREDIT_UNAVAILABLE');
  if (navigator.onLine === false) throw new Error('NETWORK_REQUIRED');
  if (!hasOfflineWallet()) throw new Error('INSUFFICIENT_FUNDS');
  return navigator.locks.request(storageKey, async () => {
    const credit = loadCredit();
    const pending = credit.pending ?? { amount, requestId: encode(crypto.getRandomValues(new Uint8Array(16))) };
    if (!Number.isSafeInteger(pending.amount) || pending.amount < 20 || pending.amount % 10 !== 0 ||
        !Number.isSafeInteger(credit.balance + pending.amount)) throw new Error('INVALID_REQUEST');
    saveCredit({ ...credit, pending });
    let result;
    try {
      result = await offlineWalletAction('reserveReadingCredit', { requestId: pending.requestId, price: pending.amount });
    } catch (error) {
      if (['INSUFFICIENT_FUNDS', 'INVALID_REQUEST', 'WRONG_DEVICE'].includes(error.message)) saveCredit({ ...credit, pending: null });
      throw error;
    }
    if (result.reserved !== pending.amount) throw new Error('NETWORK_REQUIRED');
    const balance = credit.balance + pending.amount;
    saveCredit({ ...credit, balance, pending: null });
    return balance;
  });
}

export async function payForReading(feature, requestId) {
  const price = USAGE_PRICE[feature];
  if (!Object.hasOwn(USAGE_PRICE, feature) || !/^[A-Za-z0-9_-]{22}$/.test(requestId)) throw new Error('INVALID_REQUEST');
  const localPayment = await navigator.locks?.request(storageKey, () => {
    const credit = loadCredit();
    const previous = credit.uses[requestId];
    if (previous) {
      if (previous.feature !== feature) throw new Error('INVALID_REQUEST');
      if (previous.online && navigator.onLine === false) throw new Error('NETWORK_REQUIRED');
      return previous.online ? null : { charged: price, offlineBalance: credit.balance };
    }
    if (credit.balance < price) {
      if (navigator.onLine === false) throw new Error('OFFLINE_CREDIT_REQUIRED');
      credit.uses[requestId] = { feature, online: true };
      saveCredit(credit);
      return null;
    }
    credit.balance -= price;
    credit.uses[requestId] = { feature, online: false };
    saveCredit(credit);
    return { charged: price, offlineBalance: credit.balance };
  });
  if (localPayment) return localPayment;
  if (navigator.onLine === false) throw new Error('OFFLINE_CREDIT_REQUIRED');
  const action = feature === 'tarot' ? 'tarotReading' : 'readingUsage';
  return offlineWalletAction(action, { feature, requestId, price });
}
