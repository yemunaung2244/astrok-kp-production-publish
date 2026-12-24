import { escHtml } from './script-loader.js';
import { isPlayStoreBuild } from './play-mode.js';

const CHANNEL_URL = `https://${'t.me'}/${'sayahtunlinnAstroK718'}`;
const SUPPORT_URL = `https://${'t.me'}/${'htoomyatastro2635'}`;
const BOT_URL = `https://${'t.me'}/${'AstroKpro_bot'}`;
const PROMO_END_MS = Date.parse('2026-12-31T23:59:59.999+06:30');

function isPromoActive() {
  return Date.now() <= PROMO_END_MS;
}

export function renderGuideScreen(appHeader, english) {
  const t = (mm, en) => (english ? en : mm);
  const showPromo = !isPlayStoreBuild && isPromoActive();

  return `
    ${appHeader(t('အသုံးပြုနည်း', 'How to Use'), true)}
    <main class="ak-sys-main ak-guide-main">
      <section class="ak-guide-hero">
        <div class="ak-guide-hero-icon" aria-hidden="true">?</div>
        <div class="ak-guide-hero-copy">
          <h2>${t('AstroK Pro အသုံးပြုနည်းလမ်းညွှန်', 'AstroK Pro Quick Guide')}</h2>
          <p>${t(
            'ဇာတာတွက်ချက်ပုံ၊ Key ထည့်သွင်းပုံနှင့် အခြားလုပ်ဆောင်ချက်များကို တစ်နေရာတည်းတွင် အလွယ်တကူ ကြည့်ရှုနိုင်ပါသည်။',
            'Everything you need to calculate charts, activate keys, and manage your app settings.'
          )}</p>
        </div>
      </section>

      <div class="ak-guide-quick-row">
        <button type="button" class="ak-guide-quick-btn" data-entry-tab="home">
          <span>${t('မူလသို့', 'Home')}</span>
        </button>
        ${isPlayStoreBuild ? '' : `
          <button type="button" class="ak-guide-quick-btn" data-entry-tab="plans">
            <span>${t('အစီအစဉ်များ', 'Plans')}</span>
          </button>
        `}
        <button type="button" class="ak-guide-quick-btn primary" data-entry-tab="key">
          <span>${t('Key ဖြည့်ရန်', 'Enter Key')}</span>
        </button>
      </div>

      <article class="ak-card ak-guide-card">
        <h3><span class="ak-guide-num">1</span>${t('ဗေဒင်စနစ်များ စတင်အသုံးပြုပုံ', 'Astrology Systems')}</h3>
        <div class="ak-guide-group">
          <strong class="ak-guide-label free">${t('အခမဲ့ စနစ်များ', 'Free Systems')}</strong>
          <p>${t(
            'ဂဏန်းဗေဒင်၊ ဂျပ်ပစီဟောကိန်း၊ မုဟုတ္တ နှင့် Destiny Matrix တို့ကို မူလစာမျက်နှာမှ တိုက်ရိုက် အခမဲ့ အသုံးပြုနိုင်ပါသည်။',
            'Numerology, Gypsy Numerology, Muhurat, and Destiny Matrix are free to use from Home.'
          )}</p>
        </div>
        <div class="ak-guide-group">
          <strong class="ak-guide-label pro">${t('အဆင့်မြင့် စနစ်များ (PRO)', 'Advanced Systems (PRO)')}</strong>
          <p>${t(
            'KP စနစ်၊ တြိစက္ကဇာတာ၊ M-Sann၊ တားရော့ နှင့် ဝဂ္ဂစက်များကို Plan Key သို့မဟုတ် ကျပ်ငွေဖြင့် ဖွင့်လှစ်အသုံးပြုနိုင်ပါသည်။',
            'KP System, Trisakka Chart, M-Sann, Tarot, and Varga Charts can be unlocked with a Plan Key or Kyat balance.'
          )}</p>
        </div>
        <div class="ak-guide-group">
          <strong class="ak-guide-label">${t('သင်တန်းနှင့် စာအုပ်ဖိုင်များ', 'Courses & Books')}</strong>
          <p>${t(
            'မူလစာမျက်နှာအောက်ပိုင်းရှိ သင်တန်းနှင့် စာအုပ်ဖိုင်များကဏ္ဍမှ ဗေဒင်စာအုပ်များနှင့် သင်တန်းအချက်အလက်များကို ကြည့်ရှုနိုင်ပါသည်။',
            'Browse astrology books and course details from the Courses & Books section on Home.'
          )}</p>
        </div>
      </article>

      <article class="ak-card ak-guide-card">
        <h3><span class="ak-guide-num">2</span>${t('ဇာတာတွက်ချက်နည်းနှင့် သိမ်းဆည်းနည်း', 'Calculating & Saving Charts')}</h3>
        <ol class="ak-guide-steps">
          <li>${t(
            'မိမိအသုံးပြုလိုသော ဗေဒင်စနစ်ကို ရွေးပြီး အမည်၊ မွေးရက်၊ မွေးလ၊ မွေးနှစ် နှင့် မွေးချိန်ကို ထည့်ပါ။',
            'Select a system and enter the name, birth date, and birth time.'
          )}</li>
          <li>${t(
            'မွေးဖွားရာမြို့ကို ရှာဖွေရွေးချယ်လိုက်ပါက Latitude, Longitude နှင့် Time Zone (TZ) ကို အလိုအလျောက် ဖြည့်ပေးပါမည်။',
            'Pick a city to auto-fill Latitude, Longitude, and Time Zone (TZ).'
          )}</li>
          <li>${t(
            'ဇာတာတွက်ပြီးပါက ဇာတာများကို သိမ်းဆည်းထားနိုင်ပြီး Chart 2 ပုံ (JPG) သို့မဟုတ် Ebook PDF အဖြစ် ထုတ်ယူနိုင်ပါသည်။',
            'Save calculated charts for later and export Chart 2 as JPG or Ebook PDF (where supported).'
          )}</li>
        </ol>
      </article>

      ${isPlayStoreBuild ? '' : `
        <article class="ak-card ak-guide-card">
          <h3><span class="ak-guide-num">3</span>${t('KBZPay · MMQR ဖြင့် ငွေဖြည့် / ဝယ်ယူနည်း', 'Buying & Top-Up via KBZPay · MMQR')}</h3>
          ${showPromo ? `
            <div class="ak-guide-promo">
              <strong>${t('နှစ်ကုန် 30% အပိုလက်ဆောင် (ဒီဇင်ဘာ ၃၁ ရက်အထိ)', 'Year-End 30% Bonus (Until Dec 31, 2026)')}</strong>
              <p>${t(
                'MMQR ဖြင့် ငွေဖြည့်တိုင်း 30% အပို (ဥပမာ 1,000 → 1,300 ကျပ်) ရရှိပြီး Plan ဝယ်ယူတိုင်း Plan တန်ဖိုးရဲ့ 30% ကို ကျပ်ငွေ Key အဖြစ် အပိုပေးပါသည်။',
                'Get +30% bonus on every MMQR wallet top-up (e.g., 1,000 → 1,300 MMK) and a 30% bonus Kyat Key on every Plan purchase.'
              )}</p>
            </div>
          ` : ''}
          <ol class="ak-guide-steps">
            <li>${t(
              'Telegram တွင် @AstroKpro_bot ကို ဖွင့်ပြီး ဝယ်ယူလိုသော Plan သို့မဟုတ် /topup 1000 လို ပေးပို့ပါ။',
              'Open @AstroKpro_bot on Telegram and choose a Plan or send /topup 1000.'
            )}</li>
            <li>${t(
              'KBZPay · MMQR ခလုတ်ကိုနှိပ်ပြီး KBZPay ဖြင့်သာ QR ငွေပေးချေပါ။ (ငွေဖြည့်ပမာဏကို 100 ၏ ဆတိုးများဖြစ်သော 1,000 / 5,000 / 10,000 စသည်ဖြင့် ထည့်ပါ။)',
              'Tap KBZPay · MMQR and pay with KBZPay only (top-up amounts must be multiples of 100 MMK, e.g. 1,000 / 5,000 / 10,000).'
            )}</li>
            <li>${t(
              'ငွေပေးချေပြီးတာနဲ့ Admin စောင့်စရာမလိုဘဲ တစ်ခါသုံး Key (သို့မဟုတ် Ebook PDF) ကို ၂၄ နာရီ အလိုအလျောက် ရရှိပါမည်။',
              'After payment, your single-use Key (or Ebook PDF) is delivered automatically 24/7 with no waiting.'
            )}</li>
          </ol>
          <a class="ak-guide-link-btn" href="${escHtml(BOT_URL)}" target="_blank" rel="noopener noreferrer">
            ${t('@AstroKpro_bot သို့ သွားမည် ↗', 'Open @AstroKpro_bot ↗')}
          </a>
        </article>
      `}

      <article class="ak-card ak-guide-card">
        <h3><span class="ak-guide-num">${isPlayStoreBuild ? '3' : '4'}</span>${t('Key ထည့်သွင်းအသုံးပြုနည်း', 'How to Activate a Key')}</h3>
        <ol class="ak-guide-steps">
          <li>${t(
            'အောက်ခြေ Tab Bar မှ "Key ဖြည့်ရန်" ကို နှိပ်ပါ။',
            'Tap "Enter Key" on the bottom navigation bar.'
          )}</li>
          <li>${t(
            'ရရှိထားသော Plan Key (AKR1-...) သို့မဟုတ် ကျပ်ငွေ Key ကို ကူးယူထည့်သွင်းပြီး အတည်ပြုပါ။',
            'Paste your Plan Key (AKR1-...) or Kyat Wallet Key and tap activate.'
          )}</li>
          <li>${t(
            'အတည်ပြုပြီးတာနဲ့ သက်ဆိုင်ရာ စနစ် သို့မဟုတ် လက်ကျန်ကျပ်ငွေ ချက်ချင်း ပွင့်လှစ်/တိုးပွားသွားပါမည်။',
            'Your access or Kyat balance updates immediately once verified.'
          )}</li>
        </ol>
      </article>

      <article class="ak-card ak-guide-card">
        <h3><span class="ak-guide-num">${isPlayStoreBuild ? '4' : '5'}</span>${t('စာလုံးအရွယ်အစားနှင့် အချက်အလက် Backup', 'Text Size & Backup')}</h3>
        <p class="ak-guide-text">${t(
          'မူလစာမျက်နှာရှိ Profile ကတ်ညာဘက်က "Aa" ခလုတ်ကိုနှိပ်ပြီး စာလုံးအရွယ်အစားကို မိမိစိတ်ကြိုက် ပြောင်းလဲနိုင်ပါသည်။ Profile စာမျက်နှာမှတစ်ဆင့် သိမ်းထားသော ဇာတာများကို Backup / Restore လုပ်နိုင်ပါသည်။',
          'Tap the "Aa" button on Home to adjust text size. Use the Profile screen to back up and restore your saved charts.'
        )}</p>
      </article>

      <article class="ak-card ak-guide-card">
        <h3><span class="ak-guide-num">${isPlayStoreBuild ? '5' : '6'}</span>${t('အကူအညီနှင့် ဆက်သွယ်ရန်', 'Help & Support')}</h3>
        <p class="ak-guide-text">${t(
          'အသုံးပြုရာတွင် အခက်အခဲရှိပါက သို့မဟုတ် သင်တန်းနှင့် အသိပေးချက်များ သိလိုပါက အောက်ပါလင့်ခ်များမှ ဆက်သွယ်နိုင်ပါသည်။',
          'Reach out for help or follow updates and lessons using the links below.'
        )}</p>
        <div class="ak-guide-contact-row">
          <a class="ak-guide-contact-btn" href="${escHtml(CHANNEL_URL)}" target="_blank" rel="noopener noreferrer">
            ${t('Telegram Channel ↗', 'Telegram Channel ↗')}
          </a>
          <a class="ak-guide-contact-btn outline" href="${escHtml(SUPPORT_URL)}" target="_blank" rel="noopener noreferrer">
            ${t('Admin ဆက်သွယ်ရန် ↗', 'Contact Support ↗')}
          </a>
        </div>
      </article>
    </main>
  `;
}

export function bindGuideScreen() {
  // Quick navigation buttons use [data-entry-tab], handled globally in bindCommon().
}
