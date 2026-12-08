import { currentWallet, hasOfflineWallet, offlineWalletAction } from './access.js';
import { encode } from './license.js';
import { showOfflineKeyResult } from './ui.js';

const status = { busy: false, synced: false, message: '', error: false };

const formatMoney = (amount, english) => {
  const formatted = new Intl.NumberFormat(english ? 'en' : 'my-MM-u-nu-mymr').format(amount);
  return english ? `MMK ${formatted}` : `${formatted} ကျပ်`;
};
const telegram = 'https://t.me/AstroKpro_bot?start=topup';
const messages = {
  INVALID_CODE: ['ကျပ်ငွေ Key မတွေ့ပါ။ Key အပြည့်အစုံကို ကူးထည့်ပါ။', 'Kyat Key not found. Paste the complete key.'],
  ALREADY_CLAIMED: ['ဒီကျပ်ငွေ Key ကို သုံးပြီးသားပါ။', 'This Kyat Key has already been used.'],
  INSUFFICIENT_FUNDS: ['လက်ကျန်ကျပ်ငွေ မလုံလောက်ပါ။ ငွေဖြည့်ပြီး ပြန်ဝယ်ပါ။', 'Insufficient kyat balance. Top up and try again.'],
  PRICE_CHANGED: ['Plan ဈေးနှုန်း ပြောင်းသွားပါပြီ။ စာမျက်နှာကို ပြန်ဖွင့်ပါ။', 'The plan price has changed. Reload the page.'],
  ACTIVE_PLAN: ['ဒီ Plan ကို ဖွင့်ထားပြီးသားပါ။', 'This plan is already active.'],
  BALANCE_LIMIT: ['လက်ကျန်ငွေ သတ်မှတ်ချက် ကျော်နေပါတယ်။', 'This top-up would exceed the balance limit.'],
  WRONG_DEVICE: ['ဒီလက်ကျန်ငွေကို မူလစက်မှာ ပြန်ဖွင့်ပါ။', 'Open this wallet on the original installation.'],
  NETWORK_REQUIRED: ['ကျပ်ငွေစနစ် ချိတ်မရသေးပါ။ အင်တာနက်စစ်ပြီး ထပ်စမ်းပါ။', 'Could not reach the wallet server. Check your connection and try again.'],
};

export function renderOfflineBalance(english) {
  const balance = currentWallet().kyatBalance;
  return balance === null ? '—' : formatMoney(balance, english);
}

export function renderOfflineTopUp(appHeader, english) {
  const t = (my, en) => english ? en : my;
  return `${appHeader(t('ငွေဖြည့်ရန်', 'Top Up'))}
    <main class="entry-content"><div class="key-panel offline-wallet">
      <section class="key-entry-card">
        <h2>${t('လက်ကျန်ကျပ်ငွေ', 'Kyat balance')}</h2>
        <p class="offline-wallet-balance" data-offline-wallet-balance>${renderOfflineBalance(english)}</p>
        <button type="button" class="ios-soft-action-btn" data-wallet-refresh>${t('လက်ကျန်ပြန်စစ်ရန်', 'Refresh balance')}</button>
      </section>
      <section class="key-entry-card">
        <h2>${t('ကျပ်ငွေ Key ဖြည့်ရန်', 'Enter Kyat Key')}</h2>
        <form id="offline-wallet-form">
          <label for="offline-cash-key" class="key-label">${t('ကျပ်ငွေ Key', 'Kyat Key')}</label>
          <input id="offline-cash-key" name="cashKey" placeholder="AKC1-…" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="48" required>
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
  </button>`;
}

export function bindOfflineWallet(english, rerender) {
  const t = (my, en) => english ? en : my;
  const walletForm = document.querySelector('#offline-wallet-form');
  const refresh = document.querySelector('[data-wallet-refresh]');
  const buyButtons = [...document.querySelectorAll('[data-wallet-buy]')];
  function updateStatus() {
    for (const node of document.querySelectorAll('[data-wallet-status]')) {
      node.textContent = status.busy ? t('လုပ်ဆောင်နေပါသည်…', 'Working…') : status.message;
      node.classList.toggle('key-error', status.error);
    }
    for (const node of document.querySelectorAll('[data-offline-wallet-balance]')) node.textContent = renderOfflineBalance(english);
    for (const button of document.querySelectorAll('#offline-wallet-form button, [data-wallet-refresh], [data-wallet-buy]')) {
      button.disabled = status.busy;
    }
  }

  async function perform(action, fields) {
    if (status.busy) return;
    status.busy = true;
    status.error = false;
    status.message = '';
    updateStatus();
    let purchased;
    try {
      const result = await offlineWalletAction(action, fields);
      if (action === 'redeem') {
        status.message = result.recovered
          ? t('ဒီ Key နဲ့ ငွေဖြည့်ပြီးသားပါ။ လက်ကျန်ငွေကို ပြန်စစ်ပြီးပါပြီ။', 'This key was already credited. Balance refreshed.')
          : t(`ငွေဖြည့်ပြီးပါပြီ။ ${formatMoney(result.credited, english)} ရရှိပါတယ်။`, `Added ${formatMoney(result.credited, english)}.`);
        walletForm.reset();
      } else if (action === 'purchase') {
        purchased = { system: fields.system, plan: fields.plan, term: fields.term };
      }
    } catch (error) {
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
    void perform('redeem', { code: new FormData(walletForm).get('cashKey').trim() });
  });
  refresh?.addEventListener('click', () => { void perform('balance'); });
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
    const termLabel = {
      month: t('တစ်လစာ', '1 month'), year: t('တစ်နှစ်စာ', '1 year'), lifetime: t('တစ်သက်တာ', 'Lifetime'),
    }[term];
    const details = `${button.closest('section')?.querySelector('h3')?.textContent ?? plan} · ${termLabel} · ${formatMoney(price, english)}`;
    if (!window.confirm(t(`${details} ကို လက်ကျန်ကျပ်ငွေနဲ့ ဝယ်မလား။`, `Buy ${details} using your kyat balance?`))) return;
    void perform('purchase', { system, plan, term, price, requestId: encode(crypto.getRandomValues(new Uint8Array(16))) });
  });
  updateStatus();
  if (!status.synced && (walletForm || hasOfflineWallet())) {
    status.synced = true;
    void perform('balance');
  }
}
