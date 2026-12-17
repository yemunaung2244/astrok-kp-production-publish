import { encode } from './license.js';
import { hasOfflineWallet } from './access.js';
import { payForReading } from './reading-credit.js';
import { USAGE_PRICE } from './usage-prices.js';

export { USAGE_PRICE };
const retryIds = new Map();
const running = new Map();

export function usageError(error, english) {
  if (error?.message === 'OFFLINE_CREDIT_REQUIRED') return english
    ? 'Offline reading credit is too low. Connect and prepare credit in Top Up.'
    : 'Offline သုံးငွေ မလုံလောက်ပါခင်ဗျာ။ အင်တာနက်ချိတ်ပြီး ငွေဖြည့်ရန်မှာ Offline သုံးငွေ ကြိုထည့်ပေးပါ။';
  const insufficient = error?.message === 'INSUFFICIENT_FUNDS';
  return english
    ? (insufficient ? 'Your kyat balance is too low. Top up and try again.' : 'Could not verify the payment. Retry the same reading.')
    : (insufficient ? 'ကျပ်ငွေလက်ကျန် မလုံလောက်ပါခင်ဗျာ။ ငွေဖြည့်ပြီး ပြန်စမ်းပေးပါ။' : 'ငွေဖြတ်မှုကို အတည်မပြုနိုင်သေးပါခင်ဗျာ။ ဒီအဟောကိုပဲ ပြန်စမ်းပေးပါ။');
}

export async function chargeReading(feature, reference, english) {
  const price = USAGE_PRICE[feature];
  if (!hasOfflineWallet()) throw new Error('INSUFFICIENT_FUNDS');
  const key = JSON.stringify([feature, reference]);
  if (running.has(key)) return running.get(key);
  if (!retryIds.has(key)) {
    const prompt = english ? `Use ${price} MMK to open this result?` : `ဒီရလဒ်ကို ဖွင့်ဖို့ ${price.toLocaleString('my')} ကျပ် ဖြတ်ပါမယ်။ ဆက်လုပ်မလားခင်ဗျာ။`;
    if (!window.confirm(prompt)) return false;
    retryIds.set(key, encode(crypto.getRandomValues(new Uint8Array(16))));
  }
  const requestId = retryIds.get(key);
  const pending = (async () => {
    try {
      const result = await payForReading(feature, requestId);
      if (result.charged !== price) throw new Error('NETWORK_REQUIRED');
      retryIds.delete(key);
      return true;
    } catch (error) {
      if (error?.message !== 'NETWORK_REQUIRED') retryIds.delete(key);
      throw error;
    } finally {
      running.delete(key);
    }
  })();
  running.set(key, pending);
  return pending;
}
