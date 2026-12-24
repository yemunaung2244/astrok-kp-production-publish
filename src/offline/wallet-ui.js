import { bindQr } from './mmqr.js';
import { currentWallet, hasOfflineWallet, offlineWalletAction } from './access.js';
import { encode, SYSTEMS, TERMS } from './license.js';
import { planDisplayName } from '../plan-labels.js';
import { showOfflineKeyResult } from './ui.js';
import { recordLocalBillingNotification } from '../systems/notifications.js';
import { readingCreditStatus, reserveReadingCredit } from './reading-credit.js';

const status = { busy: false, synced: false, message: '', error: false };
const pendingPurchaseKey = 'astrok.offline.wallet-purchase.v1';
let latestBinding;

function pendingPurchase() {
  try {
    if (!hasOfflineWallet()) return null;
    const stored = JSON.parse(localStorage.getItem(pendingPurchaseKey));
    if (stored && SYSTEMS.includes(stored.system) && TERMS.includes(stored.term) &&
        ['standard', 'premium'].includes(stored.plan) && Number.isSafeInteger(stored.price) &&
        stored.price > 0 && typeof stored.requestId === 'string' && /^[A-Za-z0-9_-]{22}$/.test(stored.requestId)) return stored;
  } catch {
    // Ignore unavailable or invalid local data.
  }
  return null;
}

export function initOfflineWalletConnection() {
  window.addEventListener('online', () => latestBinding?.sync());
  window.addEventListener('offline', () => latestBinding?.updateStatus());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && pendingPurchase()) latestBinding?.sync();
  });
}

const formatMoney = (amount, english) => {
  const formatted = new Intl.NumberFormat(english ? 'en' : 'my-MM-u-nu-mymr').format(amount);
  return english ? `MMK ${formatted}` : `${formatted} ကျပ်`;
};
const telegram = 'https://t.me/AstroKpro_bot?start=topup';
const messages = {
  INVALID_REQUEST: ['ဝယ်ယူမှု အချက်အလက် မမှန်ပါ။ ပြန်ရွေးပေးပါ။', 'Purchase details are invalid. Select the plan again.'],
  INVALID_CODE: ['ကျပ်ငွေ Key မတွေ့ပါ။ Key အပြည့်အစုံကို ကူးထည့်ပါ။', 'Kyat Key not found. Paste the complete key.'],
  ALREADY_CLAIMED: ['ဒီကျပ်ငွေ Key ကို သုံးပြီးသားပါ။', 'This Kyat Key has already been used.'],
  INSUFFICIENT_FUNDS: ['လက်ကျန်ကျပ်ငွေ မလုံလောက်ပါ။ ငွေဖြည့်ပြီး ပြန်ဝယ်ပါ။', 'Insufficient kyat balance. Top up and try again.'],
  PRICE_CHANGED: ['Plan ဈေးနှုန်း ပြောင်းသွားပါပြီ။ စာမျက်နှာကို ပြန်ဖွင့်ပါ။', 'The plan price has changed. Reload the page.'],
  ACTIVE_PLAN: ['ဒီ Plan ကို ဖွင့်ထားပြီးသားပါ။', 'This plan is already active.'],
  BALANCE_LIMIT: ['လက်ကျန်ငွေ သတ်မှတ်ချက် ကျော်နေပါတယ်။', 'This top-up would exceed the balance limit.'],
  WRONG_DEVICE: ['ဒီလက်ကျန်ငွေကို မူလစက်မှာ ပြန်ဖွင့်ပါ။', 'Open this wallet on the original installation.'],
  NETWORK_REQUIRED: ['ကျပ်ငွေစနစ် ချိတ်မရသေးပါ။ အင်တာနက်စစ်ပြီး ထပ်စမ်းပါ။', 'Could not reach the wallet server. Check your connection and try again.'],
  OFFLINE_CREDIT_UNAVAILABLE: ['ဒီ browser မှာ Offline သုံးငွေ မသိမ်းနိုင်ပါ။', 'This browser cannot store offline credit safely.'],
};

export function kyatKeyFromInput(value) {
  // A single-line input can remove the line break before a copied Telegram key.
  const keys = value.match(/AKC1-[A-Za-z0-9_-]{32}(?![A-Za-z0-9_-])/g);
  if (keys?.length === 1) return keys[0];
  return value.includes('AKC1-') ? '' : null;
}

export async function redeemOfflineKyatKey(code) {
  if (!code) throw new Error('INVALID_CODE');
  if (navigator.onLine === false) throw new Error('NETWORK_REQUIRED');
  return offlineWalletAction('redeem', { code });
}

function redemptionMessage(result, english) {
  if (result.recovered) return english
    ? 'This key was already credited. Balance refreshed.'
    : 'ဒီ Key နဲ့ ငွေဖြည့်ပြီးသားပါ။ လက်ကျန်ငွေကို ပြန်စစ်ပြီးပါပြီ။';
  const amount = formatMoney(result.credited, english);
  return english ? `Added ${amount}.` : `ငွေဖြည့်ပြီးပါပြီ။ ${amount} ရရှိပါတယ်။`;
}

export function showOfflineKyatKeyResult(english, result, error) {
  const cash = result
    ? { success: true, message: redemptionMessage(result, english), balance: formatMoney(result.balance, english) }
    : { success: false, message: (messages[error?.message] ?? messages.NETWORK_REQUIRED)[english ? 1 : 0] };
  showOfflineKeyResult(english, { cash, error: error?.message });
}

export function renderOfflineBalance(english) {
  const { kyatBalance } = currentWallet();
  if (kyatBalance === null) return '—';
  return formatMoney(kyatBalance, english);
}

export function renderOfflineTopUp(appHeader, english) {
  const t = (my, en) => english ? en : my;
  return `${appHeader(t('ငွေဖြည့်ရန်', 'Top Up'))}
    <main class="entry-content"><div class="key-panel offline-wallet">
      <section class="key-entry-card">
        <h2>${t('လက်ကျန်ကျပ်ငွေ', 'Kyat balance')}</h2>
        <p class="offline-wallet-balance" data-offline-wallet-balance>${renderOfflineBalance(english)}</p>
        <button type="button" class="ios-soft-action-btn" data-wallet-refresh>${t('လက်ကျန်ပြန်စစ်ရန်', 'Refresh balance')}</button>
        <p data-wallet-pending class="offline-wallet-note" role="status" hidden></p>
      </section>
      <section class="key-entry-card">
        <h2>${t('အဟောအတွက် Offline သုံးငွေ', 'Offline reading credit')}</h2>
        <p class="offline-wallet-balance" data-reading-credit>${formatMoney(readingCreditStatus().balance, english)}</p>
        <p class="offline-wallet-note">${t('အင်တာနက်ရှိတုန်း Wallet လက်ကျန်ထဲက သုံးမယ့်ငွေကို ကြိုထည့်ပါ။ ကြိုထည့်ငွေကို ဒီ browser မှာ အဟောတွက်ဖို့ပဲ သုံးနိုင်ပြီး အဟောတွက်တိုင်း အရင်ဖြတ်ပါမယ်။ Browser ဒေတာဖျက်ရင် ကြိုထည့်ငွေ ပျောက်နိုင်ပါတယ်။', 'Move credit from your Wallet while connected. This browser uses the reserved credit first, for readings only. Clearing browser data can remove reserved credit.')}</p>
        <form id="offline-reading-credit-form">
          <label for="offline-reading-credit-amount" class="key-label">${t('ကြိုထည့်မည့် ကျပ်ငွေ', 'Amount to prepare (MMK)')}</label>
          <input id="offline-reading-credit-amount" name="amount" type="number" min="20" step="10" required>
          <button class="key-submit" type="submit" data-reading-credit-submit>${t('Offline သုံးငွေ ကြိုထည့်မည်', 'Prepare offline credit')}</button>
        </form>
      </section>
      <section class="key-entry-card">
        <h2>${t('ကျပ်ငွေ Key ဖြည့်ရန်', 'Enter Kyat Key')}</h2>
        <form id="offline-wallet-form">
          <label for="offline-cash-key" class="key-label">${t('ကျပ်ငွေ Key', 'Kyat Key')}</label>
          <input id="offline-cash-key" name="cashKey" placeholder="AKC1-…" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="610" required>
          <button class="key-submit" type="submit">${t('ငွေဖြည့်မည်', 'Add balance')}</button>
        </form>
        <p class="offline-wallet-note">${t('လက်ကျန်ငွေကို ဒီစက် သို့မဟုတ် browser မှာပဲ သုံးနိုင်ပါတယ်။', 'The balance is tied to this installation or browser.')}</p>
        <p data-wallet-status role="status"></p>
      </section>
      <section class="key-entry-card">
        <h2>${t('Telegram မှ ကျပ်ငွေ Key ယူရန်', 'Get a Kyat Key on Telegram')}</h2>
        <form id="offline-telegram-topup">
          <label for="offline-topup-amount" class="key-label">${t('ငွေဖြည့်မည့် ပမာဏ (ကျပ်)', 'Top-up amount (MMK)')}</label>
          <input id="offline-topup-amount" name="amount" inputmode="numeric" required maxlength="16" pattern="[၀-၉0-9]+" placeholder="25000">
          <button class="key-submit" type="submit">${t('Telegram ဆက်သွားမည်', 'Continue on Telegram')}</button>
        </form>
        <button type="button" class="ios-soft-action-btn" data-entry-tab="plans">${t('Plan များ ကြည့်ရန်', 'View plans')}</button>
      </section>
    </div></main>`;
}

export function offlineBuyButton({ system, level, term, price, english }) {
  return `<button type="button" class="ios-soft-action-btn" data-wallet-buy="${system}:${level.toLowerCase()}:${term}:${price}">
    ${english ? 'Buy with kyat balance' : 'ကျပ်ငွေနဲ့ ဝယ်မည်'}
  </button>${import.meta.env?.VITE_MMQR_ENABLED === 'true' ? `<button type="button" class="ios-soft-action-btn" data-mmqr="${system}:${level.toLowerCase()}:${term}:${price}">KBZPay / WavePay · MMQR</button>` : ''}`;
}

export function bindOfflineWallet(english, rerender) {
  bindQr(english, rerender);
  const t = (my, en) => english ? en : my;
  const walletForm = document.querySelector('#offline-wallet-form');
  const refresh = document.querySelector('[data-wallet-refresh]');
  const buyButtons = [...document.querySelectorAll('[data-wallet-buy]')];
  const termNames = {
    month: t('တစ်လစာ', '1 month'), year: t('တစ်နှစ်စာ', '1 year'), lifetime: t('တစ်သက်တာ', 'Lifetime'),
  };
  function updateStatus() {
    for (const node of document.querySelectorAll('[data-wallet-status]')) {
      node.textContent = status.busy ? t('လုပ်ဆောင်နေပါသည်…', 'Working…') : status.message;
      node.classList.toggle('key-error', status.error);
    }
    for (const node of document.querySelectorAll('[data-offline-wallet-balance]')) node.textContent = renderOfflineBalance(english);
    const credit = readingCreditStatus();
    for (const node of document.querySelectorAll('[data-reading-credit]')) node.textContent = formatMoney(credit.balance, english);
    const reserveButton = document.querySelector('[data-reading-credit-submit]');
    if (reserveButton) {
      reserveButton.disabled = status.busy || navigator.onLine === false;
      reserveButton.textContent = credit.pending
        ? t(`${formatMoney(credit.pending.amount, english)} ကြိုထည့်မှု ပြန်စစ်မည်`, `Resume preparing ${formatMoney(credit.pending.amount, english)}`)
        : t('Offline သုံးငွေ ကြိုထည့်မည်', 'Prepare offline credit');
      reserveButton.form.elements.amount.required = !credit.pending;
      reserveButton.form.elements.amount.disabled = Boolean(credit.pending);
    }
    const pending = pendingPurchase();
    for (const node of document.querySelectorAll('[data-wallet-pending]')) {
      node.hidden = !pending;
      if (!pending) continue;
      const details = `${pending.system.toUpperCase()} · ${planDisplayName(pending.plan)} · ${termNames[pending.term]} · ${formatMoney(pending.price, english)}`;
      node.textContent = t(`ဝယ်ယူရန် စောင့်နေသည် · ${details}။ အင်တာနက်ပြန်ရမှ ငွေနုတ်ပြီး Plan ဖွင့်ပါမယ်။`,
        `Purchase queued · ${details}. Payment and activation wait for a connection.`);
    }
    for (const button of document.querySelectorAll('#offline-wallet-form button, [data-wallet-refresh], [data-wallet-buy]')) {
      button.disabled = status.busy || (button.hasAttribute('data-wallet-buy') && Boolean(pending));
    }
  }

  async function perform(action, fields) {
    if (status.busy || (action === 'purchase' && navigator.onLine === false)) return;
    status.busy = true;
    status.error = false;
    status.message = '';
    updateStatus();
    let purchased;
    try {
      const result = action === 'redeem'
        ? await redeemOfflineKyatKey(fields.code)
        : await offlineWalletAction(action, fields);
      if (action === 'redeem') {
        status.message = redemptionMessage(result, english);
        walletForm.reset();
        if (!result.recovered && result.credited) {
          const addedMm = formatMoney(result.credited, false);
          const addedEn = formatMoney(result.credited, true);
          const balMm = formatMoney(result.balance, false);
          const balEn = formatMoney(result.balance, true);
          recordLocalBillingNotification({
            type: 'topup',
            titleMm: `ငွေဖြည့်ပြီးပါပြီ · ${addedMm}`,
            titleEn: `Top-Up Successful · ${addedEn}`,
            bodyMm: `လက်ကျန်ကျပ်ငွေ ${balMm} ရှိပါပြီ။`,
            bodyEn: `Current Kyat balance: ${balEn}.`,
            actionTab: 'wallet'
          });
        }
      } else if (action === 'purchase') {
        localStorage.removeItem(pendingPurchaseKey);
        purchased = { system: fields.system, plan: fields.plan, term: fields.term };
        const termMm = { month: 'တစ်လစာ', year: 'တစ်နှစ်စာ', lifetime: 'တစ်သက်တာ' }[fields.term] || fields.term;
        const termEn = { month: '1 Month', year: '1 Year', lifetime: 'Lifetime' }[fields.term] || fields.term;
        const priceMm = formatMoney(fields.price, false);
        const priceEn = formatMoney(fields.price, true);
        const sysUpper = String(fields.system || '').toUpperCase();
        recordLocalBillingNotification({
          type: 'purchase',
          titleMm: `${sysUpper} · ${planDisplayName(fields.plan)} ဝယ်ယူပြီးပါပြီ`,
          titleEn: `${sysUpper} · ${planDisplayName(fields.plan)} Purchased`,
          bodyMm: `${termMm} (${priceMm}) ကို လက်ကျန်ကျပ်ငွေဖြင့် ဝယ်ယူဖွင့်လှစ်ပြီးပါပြီ။`,
          bodyEn: `${termEn} (${priceEn}) purchased and activated with your Kyat balance.`,
          actionTab: 'plans',
          dedupeKey: fields.requestId ? `purchase:${fields.requestId}` : ''
        });
      }
    } catch (error) {
      if (action === 'purchase' && Object.hasOwn(messages, error.message) && error.message !== 'NETWORK_REQUIRED') {
        localStorage.removeItem(pendingPurchaseKey);
      }
      status.error = true;
      status.message = (messages[error.message] ?? messages.NETWORK_REQUIRED)[english ? 1 : 0];
    } finally {
      status.busy = false;
      if (purchased) {
        rerender();
        showOfflineKeyResult(english, { license: purchased });
      } else if (!status.error && action === 'balance' && !walletForm) {
        rerender();
      } else {
        updateStatus();
      }
    }
  }

  document.querySelector('#offline-telegram-topup')?.addEventListener('submit', event => {
    event.preventDefault();
    const input = event.currentTarget.elements.amount;
    const amount = Number(input.value.replace(/[၀-၉]/g, digit => '၀၁၂၃၄၅၆၇၈၉'.indexOf(digit)));
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      input.setCustomValidity(t('အမှန်တကယ် ဖြည့်လိုတဲ့ ကျပ်ငွေပမာဏ ထည့်ပါ။', 'Enter a positive whole kyat amount.'));
      input.reportValidity();
      input.addEventListener('input', () => input.setCustomValidity(''), { once: true });
      return;
    }
    window.location.href = `${telegram}_${amount}`;
  });
  walletForm?.addEventListener('submit', event => {
    event.preventDefault();
    if (navigator.onLine === false) {
      status.error = true;
      status.message = t('Key ဖြည့်ဖို့ အင်တာနက်ချိတ်ပေးပါ။', 'Connect to the internet to redeem a key.');
      updateStatus();
      return;
    }
    void perform('redeem', { code: kyatKeyFromInput(String(new FormData(walletForm).get('cashKey') ?? '')) });
  });
  function sync() {
    const pending = pendingPurchase();
    if (navigator.onLine !== false && (pending || hasOfflineWallet() || walletForm)) {
      status.synced = true;
      if (readingCreditStatus().pending) void prepareReadingCredit();
      else if (pending) void perform('purchase', pending);
      else void perform('balance');
    } else updateStatus();
  }

  async function prepareReadingCredit(amount) {
    if (status.busy) return;
    status.busy = true;
    status.error = false;
    updateStatus();
    try {
      const balance = await reserveReadingCredit(amount);
      status.message = t(`Offline သုံးငွေ ${formatMoney(balance, english)} ရှိပါပြီ။`, `Offline reading credit is now ${formatMoney(balance, english)}.`);
    } catch (error) {
      status.error = true;
      status.message = (messages[error.message] ?? messages.NETWORK_REQUIRED)[english ? 1 : 0];
    } finally {
      status.busy = false;
      updateStatus();
    }
  }

  document.querySelector('#offline-reading-credit-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const pending = readingCreditStatus().pending;
    const amount = Number(event.currentTarget.elements.amount.value);
    if (!pending && !window.confirm(t(`${formatMoney(amount, english)} ကို အဟောအတွက် ဒီ browser ရဲ့ Offline သုံးငွေထဲ ရွှေ့မလားခင်ဗျာ။`, `Move ${formatMoney(amount, english)} to offline reading credit on this browser?`))) return;
    void prepareReadingCredit(amount);
  });

  refresh?.addEventListener('click', sync);
  for (const button of buyButtons) button.addEventListener('click', () => {
    const [system, plan, term, amount] = button.dataset.walletBuy.split(':');
    const price = Number(amount);
    const active = currentWallet().planEntitlements.some(item =>
      item.system === 'vault' || (item.system === system && item.plan === plan && (item.lifetime || term !== 'lifetime')));
    if (active) {
      status.error = true;
      status.message = messages.ACTIVE_PLAN[english ? 1 : 0];
      updateStatus();
      return;
    }
    const details = `${button.closest('section')?.querySelector('h3')?.textContent ?? plan} · ${termNames[term]} · ${formatMoney(price, english)}`;
    const offline = navigator.onLine === false;
    if (offline && !hasOfflineWallet()) {
      status.error = true;
      status.message = t('ကျပ်ငွေလက်ကျန်ကို အင်တာနက်နဲ့ အရင်တစ်ကြိမ် စစ်ပေးပါ။', 'Connect once to set up your kyat wallet.');
      updateStatus();
      return;
    }
    const confirm = offline
      ? t(`အင်တာနက်ပြန်ရရင် ${details} ကို လက်ကျန်ကျပ်ငွေနဲ့ ဝယ်ဖို့ အတည်ပြုမလား။`,
          `Buy ${details} with your balance when you're back online?`)
      : t(`${details} ကို လက်ကျန်ကျပ်ငွေနဲ့ ဝယ်မလား။`, `Buy ${details} using your kyat balance?`);
    if (!window.confirm(confirm)) return;
    const purchase = { system, plan, term, price, requestId: encode(crypto.getRandomValues(new Uint8Array(16))) };
    if (!hasOfflineWallet()) {
      void perform('purchase', purchase);
      return;
    }
    try {
      localStorage.setItem(pendingPurchaseKey, JSON.stringify(purchase));
    } catch {
      status.error = true;
      status.message = t('ဝယ်ယူမှုကို ဒီစက်ထဲမှာ သိမ်းလို့မရပါ။ ထပ်စမ်းပါ။', 'Could not save the purchase on this device. Try again.');
      updateStatus();
      return;
    }
    status.error = false;
    status.message = '';
    updateStatus();
    if (!offline) void perform('purchase', purchase);
  });
  latestBinding = { sync, updateStatus };
  updateStatus();
  if (!status.synced) sync();
}
