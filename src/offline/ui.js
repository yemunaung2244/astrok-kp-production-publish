import { planDisplayName } from '../plan-labels.js';
import { isPlayStoreBuild } from '../systems/play-mode.js';
import './key.css';

export const offlineEdition = import.meta.env.MODE === 'offline';

const names = {
  kp: ['KP နက္ခတ်', 'KP Astrology'],
  trisakka: ['တြိစက္က', 'Trisakka'],
  myanmar: ['မြန်မာ့ရိုးရာ', 'Myanmar Astrology'],
  numerology: ['ဂဏန်းဗေဒင်', 'Numerology'],
  muhurat: ['မုဟုတ္တ', 'Muhurat'],
  tarot: ['တားရော့', 'Tarot'],
  vargas: ['ဝဂ္ဂစက်များ', 'Varga Charts'],
  vault: ['ဘဏ်တိုက်', 'Bank Vault'],
};
const terms = {
  month: ['တစ်လစာ', '1 month'],
  year: ['တစ်နှစ်စာ', '1 year'],
  lifetime: ['တစ်သက်တာ', 'Lifetime'],
};
const choose = (english, pair) => pair[english ? 1 : 0];
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function remainingTime(seconds, english, number) {
  const units = [[86400, 'ရက်', 'd'], [3600, 'နာရီ', 'h'], [60, 'မိနစ်', 'm'], [1, 'စက္ကန့်', 's']];
  const parts = [];
  for (const [size, my, en] of units) {
    const amount = Math.floor(seconds / size);
    if (amount || size === 1) parts.push(`${number.format(amount)} ${english ? en : my}`);
    seconds %= size;
  }
  return parts.join(' ');
}

export function renderPurchasedPlans(english, wallet, now = Date.now()) {
  const t = (my, en) => english ? en : my;
  const number = new Intl.NumberFormat(english ? 'en' : 'my-MM-u-nu-mymr');
  const date = new Intl.DateTimeFormat(english ? 'en-GB' : 'my-MM-u-nu-mymr', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Yangon',
  });
  const plans = (wallet.purchasedPlans ?? wallet.planEntitlements ?? [])
    .filter(item => item.system !== 'numerology' && item.system !== 'muhurat');
  if (!plans.length) return `<p class="key-plans-empty">${t('ဖွင့်ထားတဲ့ Plan မရှိသေးပါ။', 'No plans activated yet.')}</p>`;
  return `<ul class="key-plan-list">${plans.map(({ system, plan, term, lifetime, expiresAt }) => {
    const name = choose(english, names[system] ?? ['', '']);
    const expiry = Date.parse(expiresAt);
    const expired = !lifetime && expiry <= now;
    const status = expired ? t('သက်တမ်းကုန်', 'Expired') : t('အသုံးပြုနိုင်', 'Active');
    const termLabel = choose(english, terms[term] ?? ['', '']);
    const time = lifetime ? t('သက်တမ်းကုန်ဆုံးရက် မရှိပါ။', 'No expiry date.')
      : `${t('ကုန်ဆုံးချိန်', 'Expires')} · ${date.format(expiry)}`;
    return `<li class="key-plan">
      <div class="key-plan-title"><strong>${name} · ${planDisplayName(plan)}</strong><span class="key-plan-status${expired ? ' expired' : ''}">${status}</span></div>
      <p>${termLabel} · ${time}</p>
      ${!lifetime && !expired ? `<p class="key-plan-remaining">${t('ကျန်သက်တမ်း', 'Time left')} · ${remainingTime(Math.ceil((expiry - now) / 1000), english, number)}</p>` : ''}
    </li>`;
  }).join('')}</ul>`;
}

export function setOfflineKeyBusy(form, busy) {
  form.setAttribute('aria-busy', String(busy));
  form.querySelector('button[type="submit"]').disabled = busy;
  form.querySelector('.key-spinner').hidden = !busy;
  const label = form.querySelector('[data-key-label]');
  label.textContent = busy ? label.dataset.pending : label.dataset.idle;
}

export function refreshPurchasedPlans(english, wallet) {
  const panel = document.querySelector('[data-purchased-plans]');
  if (!panel || document.hidden) return;
  const markup = renderPurchasedPlans(english, wallet);
  if (panel.innerHTML !== markup) panel.innerHTML = markup;
}

const activationErrors = {
  UPDATE_REQUIRED: [
    'ဒီ Key အတွက် app ကို Home ပြန်သွားပြီး အပ်ဒိတ်ယူပါ။ Web မှာ စာမျက်နှာကို Refresh လုပ်ပါ။',
    'Return to Home to update the app, or refresh the Web page, before entering this key.',
  ],
  ALREADY_CLAIMED: [
    'ဒီ Key ကို အသုံးပြုပြီးသားဖြစ်လို့ ထပ်မံထည့်သွင်းလို့ မရပါ။',
    'This key has already been used and cannot be entered again.',
  ],
  NETWORK_REQUIRED: [
    'Key စစ်တဲ့ server ကို ချိတ်မရသေးပါ။',
    'Could not connect to the activation server.',
  ],
  EXPIRED: [
    'ဒီ Key ရဲ့ သက်တမ်း ကုန်သွားပါပြီ။',
    'This key has expired.',
  ],
};

export function renderOfflineKeyResult(english, { license, error, cash }) {
  const t = (my, en) => english ? en : my;
  const success = cash ? cash.success : Boolean(license);
  const alreadyUsed = !success && error === 'ALREADY_CLAIMED';
  const heading = cash
    ? (success ? t('ကျပ်ငွေ Key စစ်ဆေးပြီးပါပြီ', 'Kyat key confirmed')
      : t('ကျပ်ငွေဖြည့်ခြင်း မအောင်မြင်ပါ', 'Top-up failed'))
    : success ? t('Key ဖြည့်ခြင်း အောင်မြင်ပါပြီ', 'Key activated')
    : alreadyUsed ? t('အသုံးပြုပြီးသား Key', 'Key already used')
    : t('Key ဖြည့်ခြင်း မအောင်မြင်ပါ', 'Key activation failed');
  const newKey = t('ငွေထပ်မပေးခင် ဝယ်ယူထားသော Plan များနှင့် မူလအသုံးပြုခဲ့သောစက်ကို အရင်စစ်ပါ။ မဖြေရှင်းနိုင်ပါက Admin ထံ ဆက်သွယ်ပါ။',
    'Before paying again, check your purchased plans and original device. Contact support if the issue remains.');
  const offline = t('ဖွင့်ပြီးတဲ့ Plan ကို ဒီစက်မှာ VPN မလိုဘဲ offline သုံးနိုင်ပါတယ်။',
    'Once unlocked, your plan works offline on this device without a VPN.');
  const vpnRetry = t(
    'အင်တာနက် ချိတ်ထားပြီးသားဆိုရင် VPN ဖွင့်ပြီး Key ပြန်ဖြည့်ကြည့်ပါ။',
    'If you are already connected to the internet, turn on a VPN and try entering the key again.',
  );
  const plans = license ? (Array.isArray(license) ? license : [license]).map(item =>
    [choose(english, names[item.system] ?? ['Plan', 'Plan']), planDisplayName(item.plan)].join(' ')) : [];
  const failure = choose(english, activationErrors[error] ?? [
    'Bot ပို့ထားတဲ့ Key ကို အပြည့်အစုံ ကူးထည့်ပြီး ထပ်စမ်းပါ။',
    'Paste the complete key from the bot and try again.',
  ]);
  return `<dialog id="offline-key-result" class="key-result-dialog ${success ? 'success' : 'failure'}" aria-labelledby="key-result-title" aria-describedby="key-result-description">
    <div class="key-result-icon" aria-hidden="true">${success ? '✓' : '!'}</div>
    <h2 id="key-result-title">${heading}</h2>
    <div id="key-result-description">
      ${cash ? `<p>${escapeHtml(cash.message)}</p>${success ? `<p>${t('လက်ကျန်ကျပ်ငွေ', 'Kyat balance')} · <strong>${escapeHtml(cash.balance)}</strong></p>` : ''}`
        : success ? (plans.length > 1
        ? `<p>${t('အောက်ပါ Plan များ ပွင့်သွားပါပြီ။', 'These plans are unlocked.')}</p><ul>${plans.map(plan => `<li>${escapeHtml(plan)}</li>`).join('')}</ul>`
        : `<p><strong>${escapeHtml(plans[0])}</strong> ${t('ပွင့်သွားပါပြီ။', 'is unlocked.')}</p>`)
        : `<p>${failure}</p>${alreadyUsed ? `<p>${newKey}</p>` : ''}`}
      ${!success && error === 'NETWORK_REQUIRED' ? `<p>${vpnRetry}</p>` : ''}
      ${cash || alreadyUsed ? '' : `<p>${offline}</p>`}
    </div>
    <form method="dialog"><button type="submit" class="key-submit" autofocus>${t('နားလည်ပါပြီ', 'OK')}</button></form>
  </dialog>`;
}

export function showOfflineKeyResult(english, result) {
  const originalFocus = document.querySelector('#kp-key') ?? document.activeElement;
  document.querySelector('#offline-key-result')?.close();
  const template = document.createElement('template');
  template.innerHTML = renderOfflineKeyResult(english, result);
  const dialog = template.content.firstElementChild;
  document.body.append(dialog);
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (originalFocus?.isConnected && !result.license && !result.cash?.success) originalFocus.focus({ preventScroll: true });
  }, { once: true });
  dialog.showModal();
}

export function dismissOfflineKeyResult() {
  const dialog = document.querySelector('#offline-key-result[open]');
  if (!dialog) return false;
  dialog.close();
  return true;
}

export function offlinePlanPanel(english, error, busy, wallet) {
  const t = (my, en) => english ? en : my;
  const idle = t('Key ဖြည့်မည်', 'Activate Key');
  const pending = t('စစ်ဆေးနေပါသည်…', 'Checking Key…');
  return `<div class="key-panel">
    <section class="key-entry-card">
      <h2>${t('Key ဖြည့်ရန်', 'Enter Key')}</h2>
      <form id="kp-unlock-form" aria-busy="${busy}">
        <label for="kp-key" class="key-label">${t('Plan Key သို့မဟုတ် ကျပ်ငွေ Key', 'Plan Key or Kyat Key')}</label>
        <input id="kp-key" name="code" required maxlength="4500" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="AKR1-… / AKC1-…">
        <button class="key-submit" type="submit" ${busy ? 'disabled' : ''}>
          <span class="key-spinner" aria-hidden="true" ${busy ? '' : 'hidden'}></span>
          <span data-key-label data-idle="${idle}" data-pending="${pending}">${busy ? pending : idle}</span>
        </button>
        ${error ? `<p class="key-error" role="alert">${escapeHtml(error)}</p>` : ''}
      </form>
    </section>
    ${isPlayStoreBuild ? '' : `<section class="key-entry-card" aria-label="${t('ငွေချေမှု အကူအညီ', 'Payment help')}">
      <h2>${t('ငွေချေပြီး Key မရသေးပါက', 'Paid but have not received your Key?')}</h2>
      <ol class="offline-wallet-note">
        <li>${t('ထပ်မံငွေမပေးပါနှင့်။ မူလ Telegram အကောင့်ဖြင့် @AstroKpro_bot ကို ပြန်ဖွင့်ပါ။', 'Do not pay again. Reopen @AstroKpro_bot with the original Telegram account.')}</li>
        <li>${t('မူလ MMQR မှာရှိတဲ့ Verify (ငွေချေမှု စစ်ရန်) ခလုတ်ကို နှိပ်ပြီး စစ်ဆေးပါ။ ငွေချေမှု အတည်ပြုပြီးမှ မူလ Key ကို ပြန်ရယူနိုင်ပါသည်။', 'Tap Verify on the original MMQR order. Once payment is confirmed, recover the original Key.')}</li>
        <li>${t('ရရှိလာသော Plan Key ကို အပေါ်က Key ဖြည့်ရန်တွင် ကူးထည့်ပါ။ ဖွင့်ပြီးသားဆိုလျှင် အောက်က ဝယ်ယူထားသော Plan စာရင်းကို စစ်ပါ။', 'Paste the recovered Plan Key above. If already activated, check your purchased plans below.')}</li>
        <li>${t('မရသေးပါက Order ID၊ ငွေပမာဏ၊ ငွေချေချိန်နှင့် ပြေစာတို့ဖြင့် Admin ထံ အကူအညီတောင်းပါ။ Key၊ PIN၊ OTP နှင့် စကားဝှက်များ မမျှဝေပါနှင့်။', 'If still unresolved, contact support with the order ID, amount, payment time and receipt. Never share your Key, PIN, OTP or password.')}</li>
      </ol>
      <a class="ios-soft-action-btn" href="https://t.me/AstroKpro_bot" target="_blank" rel="noopener noreferrer">${t('Telegram Bot ပြန်ဖွင့်ရန်', 'Reopen Telegram Bot')}</a>
      <p class="offline-wallet-note">${t('MMQR အလုပ်မလုပ်ပါက ငွေမထပ်လွှဲမီ Admin အတည်ပြုသော ပြေစာဖြင့် ဝယ်ယူမှု သို့မဟုတ် ငွေပြန်အမ်းရန် ကိစ္စကို ဆက်သွယ်စုံစမ်းပါ။', 'If MMQR is unavailable, contact support about the existing receipt-based purchase option or refund review before sending any further payment.')}</p>
      <a class="ios-soft-action-btn" href="https://t.me/htoomyatastro2635" target="_blank" rel="noopener noreferrer">${t('Admin အကူအညီ', 'Contact support')}</a>
    </section>`}
    <section class="key-plans" aria-label="${t('ဝယ်ယူထားသော Plan များ', 'Purchased plans')}">
      <h2>${t('ဝယ်ယူထားသော Plan များ', 'Purchased plans')}</h2>
      <div data-purchased-plans>${renderPurchasedPlans(english, wallet)}</div>
    </section>
  </div>`;
}
