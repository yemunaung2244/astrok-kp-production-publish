export const offlineEdition = import.meta.env.MODE === 'offline';

export function offlinePlanPanel(english, error, busy, wallet) {
  const t = (my, en) => english ? en : my;
  const plans = wallet.planEntitlements.map(({ system, plan, lifetime, expiresAt }) => {
    const until = lifetime ? t('တစ်သက်တာ', 'Lifetime') : new Intl.DateTimeFormat(english ? 'en-GB' : 'my-MM', { dateStyle: 'medium' }).format(new Date(expiresAt));
    return `<li>${system.toUpperCase()} · ${plan} · ${until}</li>`;
  }).join('');
  return `<section class="ios-key-hero">
    <h2>${t('Offline Plan Key ဖြည့်ရန်', 'Enter your offline Plan Key')}</h2>
    <p>${t('Telegram Bot ပို့ထားတဲ့ Key ကို ဒီနေရာမှာ ကူးထည့်ပါ။', 'Paste the key delivered by the Telegram bot.')}</p>
    <form id="kp-unlock-form">
      <label for="kp-key">Plan Key</label>
      <input class="ios-key-input-card" id="kp-key" name="code" required maxlength="610" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="AKO1.…">
      <button class="ios-key-activate-btn" type="submit" ${busy ? 'disabled' : ''}>${t('Key ဖြည့်မည်', 'Activate Key')}</button>
    </form>
    ${error ? `<p role="alert">${error}</p>` : ''}
    ${plans ? `<ul aria-label="Active plans">${plans}</ul>` : ''}
    <p><a href="https://t.me/AstroKpro_bot?start=offline_key">${t('Key ရယူရန် Telegram Bot ဖွင့်မည်', 'Open Telegram to receive your key')}</a></p>
    <p><a href="https://yemunaung2244.github.io/astrok-kp-production-publish/">AstroK Pro Web · GitHub Pages</a></p>
  </section>`;
}
