import './key.css';

export const offlineEdition = import.meta.env.MODE === 'offline';

const names = {
  kp: ['KP နက္ခတ်', 'KP Astrology'],
  trisakka: ['တြိစက္က', 'Trisakka'],
  myanmar: ['မြန်မာ့ရိုးရာ', 'Myanmar Astrology'],
  numerology: ['ဂဏန်းဗေဒင်', 'Numerology'],
  muhurat: ['မုဟုတ္တ', 'Muhurat'],
  tarot: ['တားရော့', 'Tarot'],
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
  const plans = wallet.purchasedPlans ?? wallet.planEntitlements ?? [];
  if (!plans.length) return `<p class="key-plans-empty">${t('ဖွင့်ထားတဲ့ Plan မရှိသေးပါ။', 'No plans activated yet.')}</p>`;
  return `<ul class="key-plan-list">${plans.map(({ system, plan, term, lifetime, expiresAt }) => {
    const name = choose(english, names[system] ?? ['', '']);
    const title = plan === 'premium' ? 'Premium' : 'Standard';
    const expiry = Date.parse(expiresAt);
    const expired = !lifetime && expiry <= now;
    const status = expired ? t('သက်တမ်းကုန်', 'Expired') : t('အသုံးပြုနိုင်', 'Active');
    const termLabel = choose(english, terms[term] ?? ['', '']);
    const time = lifetime ? t('သက်တမ်းကုန်ဆုံးရက် မရှိပါ။', 'No expiry date.')
      : `${t('ကုန်ဆုံးချိန်', 'Expires')} · ${date.format(expiry)}`;
    return `<li class="key-plan">
      <div class="key-plan-title"><strong>${name} · ${title}</strong><span class="key-plan-status${expired ? ' expired' : ''}">${status}</span></div>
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

export function offlinePlanPanel(english, error, busy, wallet) {
  const t = (my, en) => english ? en : my;
  const idle = t('Key ဖြည့်မည်', 'Activate Key');
  const pending = t('စစ်ဆေးနေပါသည်…', 'Checking Key…');
  return `<div class="key-panel">
    <section class="key-entry-card">
      <h2>${t('Key ဖြည့်ရန်', 'Enter Key')}</h2>
      <form id="kp-unlock-form" aria-busy="${busy}">
        <label for="kp-key" class="key-label">Plan Key</label>
        <input id="kp-key" name="code" required maxlength="610" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="AKR1-…">
        <button class="key-submit" type="submit" ${busy ? 'disabled' : ''}>
          <span class="key-spinner" aria-hidden="true" ${busy ? '' : 'hidden'}></span>
          <span data-key-label data-idle="${idle}" data-pending="${pending}">${busy ? pending : idle}</span>
        </button>
        ${error ? `<p class="key-error" role="alert">${escapeHtml(error)}</p>` : ''}
      </form>
    </section>
    <section class="key-plans" aria-label="${t('ဝယ်ယူထားသော Plan များ', 'Purchased plans')}">
      <h2>${t('ဝယ်ယူထားသော Plan များ', 'Purchased plans')}</h2>
      <div data-purchased-plans>${renderPurchasedPlans(english, wallet)}</div>
    </section>
  </div>`;
}
