import { renderOfflineBalance } from '../offline/wallet-ui.js';
import { offlineEdition } from '../offline/ui.js';
import { escHtml, toMyDigits } from './script-loader.js';
import { getSavedProfileName, getSavedProfilePhoto } from './profile.js';
import { getUnreadNotificationCount } from './notifications.js';
import { isPlayStoreBuild } from './play-mode.js';
import { nadiEbookOffer } from '../nadi-ebook-offer.js';
import { hasSystemPremiumAccess } from './plans-wallet.js';
import { renderFontSizeControls, bindFontSizeControls } from './font-size.js';

let fontModalOpen = false;

export const FREE_HOME_SYSTEMS = [
  { id: 'numerology', img: 'NumerologyGoldCardV2.jpg', titleMm: 'ဂဏန်းဗေဒင်', titleEn: 'Numerology', bottomPad: 6 },
  { id: 'gypsy', img: 'SarodayaGoldCard.jpg', titleMm: 'ဂျပ်ပစီဟောကိန်း', titleEn: 'Gypsy Numerology', bottomPad: 12 },
  { id: 'muhurat', img: 'PanchangGoldCard.jpg', titleMm: 'မုဟုတ္တ', titleEn: 'Muhurat', bottomPad: 12 },
  { id: 'destiny-matrix', img: 'DestinyMatrixGoldCard.jpg', bottomPad: 12, titleMm: 'Destiny Matrix', titleEn: 'Destiny Matrix' }
];

export const ADVANCED_HOME_SYSTEMS = [
  { id: 'entry', planKey: 'kp', img: 'KPGoldCardV2.jpg', titleMm: 'KP စနစ်', titleEn: 'KP System', bottomPad: 6 },
  { id: 'trisakka', planKey: 'trisakka', img: 'TrisakkaGoldCard.jpg', titleMm: 'တြိစက္ကဇာတာ', titleEn: 'Trisakka Chart', bottomPad: 12 },
  { id: 'msann', planKey: 'myanmar', img: 'MSannGoldCard.jpg', titleMm: 'M-Sann', titleEn: 'M-Sann', bottomPad: 12 },
  { id: 'tarot', planKey: 'tarot', img: 'TarotGoldCard.jpg', titleMm: 'တားရော့', titleEn: 'Tarot', bottomPad: 12 },
  { id: 'vargas', planKey: 'vargas', img: 'SannAlinkarGoldCard.jpg', bottomPad: 12, titleMm: 'ဝဂ္ဂစက်များ', titleEn: 'Varga Charts' }
];

export const COURSE_HOME_SYSTEMS = [
  { id: 'courses', img: 'CoursesGoldCard.jpg', titleMm: 'သင်တန်း', titleEn: 'Courses', bottomPad: 12 }
];

export const HOME_SYSTEMS = [
  ...FREE_HOME_SYSTEMS,
  ...ADVANCED_HOME_SYSTEMS,
  ...COURSE_HOME_SYSTEMS
];

function isSystemUnlocked(wallet, planKey) {
  if (!wallet || !planKey) return false;
  if (hasSystemPremiumAccess(wallet, planKey)) return true;
  if (planKey === 'kp') {
    const now = Date.now();
    const entitlements = wallet.planEntitlements || [];
    return Boolean(
      wallet.kpSubscriptionLifetime ||
      (wallet.kpSubscriptionActive && wallet.kpSubscriptionExpiresAt && Date.parse(wallet.kpSubscriptionExpiresAt) > now) ||
      entitlements.some(e => e.system === 'kp' && (e.plan === 'standard' || e.plan === 'premium') && (e.lifetime === true || (e.expiresAt && Date.parse(e.expiresAt) > now)))
    );
  }
  return false;
}

function formatTodayBadgeDate(english) {
  const now = new Date();
  if (english) {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: 'Asia/Yangon'
    }).format(now);
  }
  const mmMonths = ['ဇန်နဝါရီ', 'ဖေဖော်ဝါရီ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်', 'ဇူလိုင်', 'ဩဂုတ်', 'စက်တင်ဘာ', 'အောက်တိုဘာ', 'နိုဝင်ဘာ', 'ဒီဇင်ဘာ'];
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    timeZone: 'Asia/Yangon'
  }).formatToParts(now);
  const d = parts.find(p => p.type === 'day')?.value || '';
  const m = Number(parts.find(p => p.type === 'month')?.value || 1) - 1;
  const y = parts.find(p => p.type === 'year')?.value || '';
  return `${toMyDigits(d)} ${mmMonths[m] || ''} ${toMyDigits(y)}`;
}

function compactKyat(value, english) {
  const n = Number(value || 0);
  const formatted = n.toLocaleString('en-US');
  return english ? `MMK ${formatted}` : `${formatted} ကျပ်`;
}

export function renderIOSFloatingTabBar(screen, english) {
  const t = (mm, en) => (english ? en : mm);
  const tabs = [
    {
      id: 'home',
      label: t('မူလ', 'Home'),
      icon: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'
    },
    ...(isPlayStoreBuild ? [] : [{
      id: 'plans',
      label: offlineEdition ? t('အစီအစဉ်','Plans') : t('ငွေဖြည့်ရန်', 'Top Up'),
      icon: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/>'
    }]),
    {
      id: offlineEdition ? 'key' : 'profile',
      label: offlineEdition ? t('Key ဖြည့်ရန်','Enter Key') : t('ပရိုဖိုင်', 'Profile'),
      icon: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>'
    }
  ];
  return `
    <nav class="ios-floating-tabbar" aria-label="${t('မူလလမ်းညွှန်', 'Main navigation')}">
      ${tabs.map(tab => {
        const selected = screen === tab.id || (tab.id === 'plans' && screen === 'key');
        return `
          <button type="button" class="ios-tab-btn ${selected ? 'selected' : ''}" data-entry-tab="${tab.id}" ${selected ? 'aria-current="page"' : ''}>
            <span class="ios-tab-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="${selected ? '2.2' : '1.8'}" stroke-linecap="round" stroke-linejoin="round">${tab.icon}</svg>
            </span>
            <span class="ios-tab-label">${escHtml(tab.label)}</span>
            <i class="ios-tab-pill"></i>
          </button>
        `;
      }).join('')}
    </nav>
  `;
}

const CHANNEL_URL = `https://${'t.me'}/${'sayahtunlinnAstroK718'}`;
const STARTUP_INVITE_NEXT_KEY = 'astrok.web.startupInviteNext.v1';
const STARTUP_INVITE_SESSION_TYPE_KEY = 'astrok.web.startupInviteSessionType.v1';
const STARTUP_INVITE_SESSION_DISMISSED_KEY = 'astrok.web.startupInviteDismissed.v1';
let sessionInviteType = null;
let sessionInviteDismissed = false;

function resolveSessionInviteType() {
  if (isPlayStoreBuild) return null;
  if (sessionInviteType) return sessionInviteType;
  try {
    const existing = sessionStorage.getItem(STARTUP_INVITE_SESSION_TYPE_KEY);
    if (existing === 'ebook' || existing === 'channel') {
      sessionInviteType = existing;
      return sessionInviteType;
    }
  } catch {}

  let current = 'ebook';
  try {
    const savedNext = localStorage.getItem(STARTUP_INVITE_NEXT_KEY);
    if (savedNext === 'channel' || savedNext === 'ebook') current = savedNext;
    localStorage.setItem(STARTUP_INVITE_NEXT_KEY, current === 'ebook' ? 'channel' : 'ebook');
  } catch {}
  try {
    sessionStorage.setItem(STARTUP_INVITE_SESSION_TYPE_KEY, current);
  } catch {}
  sessionInviteType = current;
  return sessionInviteType;
}

function shouldShowInvite() {
  if (isPlayStoreBuild || sessionInviteDismissed) return false;
  try {
    if (sessionStorage.getItem(STARTUP_INVITE_SESSION_DISMISSED_KEY) === '1') {
      sessionInviteDismissed = true;
      return false;
    }
  } catch {}
  return resolveSessionInviteType() !== null;
}

function ebookInvite(base, t) {
  const price = nadiEbookOffer.price.toLocaleString('en-US');
  return `<div class="ios-modal-backdrop nadi-offer-backdrop" id="ios-channel-invite-backdrop">
    <section class="nadi-offer-dialog" role="dialog" aria-modal="true" aria-labelledby="nadi-offer-title">
      <img class="nadi-offer-cover" src="${escHtml(base)}ios-assets/nadi-ebook-offer.jpg" alt="${t('နဒီနက္ခတ်ဗေဒင် စာအုပ်မျက်နှာဖုံး', 'Nadi Astrology book cover')}" width="1280" height="915">
      <div class="nadi-offer-body">
        <h2 id="nadi-offer-title">${t('အဆင့်မြင့်နဒီနက္ခတ်ဗေဒင်', 'Advanced Nadi Astrology')}</h2>
        <p>${t('ဆရာထွန်းလင်းရဲ့ ဒုတိယမြောက်အဆင့်မြင့်နဒီနက္ခတ်ဗေဒင်စာအုပ် Ebook File ထွက်ရှိပါပြီခင်ဗျာ။', 'Saya Htun Linn’s second Advanced Nadi Astrology Ebook is out now.')}</p>
        <strong class="nadi-offer-price">${t(`စာအုပ်ဖိုင်တန်ဖိုး - ${toMyDigits(nadiEbookOffer.price)} ကျပ်`, `Ebook price - MMK ${price}`)}</strong>
        <a class="channel-invite-link" href="https://t.me/AstroKpro_bot?start=${nadiEbookOffer.id}" target="_blank" rel="noopener noreferrer" id="ios-channel-join-btn">${t('ဝယ်ယူရန်', 'Buy Ebook')}</a>
        <button class="channel-invite-later" type="button" id="ios-channel-later-btn">${t('မဝယ်သေးဘူး', 'Not now')}</button>
      </div>
    </section>
  </div>`;
}

export function renderHomeScreen({ english, user, wallet, base }) {
  const t = (mm, en) => (english ? en : mm);
  const kyat = wallet?.kyatBalance ?? 0;
  const displayName = getSavedProfileName(user);
  const photo = getSavedProfilePhoto();
  const initial = displayName.slice(0, 1).toUpperCase();
  const unread = getUnreadNotificationCount(wallet);
  const showInvite = shouldShowInvite();
  const inviteType = showInvite ? resolveSessionInviteType() : null;

  return `
    <div class="ios-home-bg">
      <img class="ios-home-dawn-img" src="${escHtml(base)}ios-assets/HomeDawnBackground.jpg" alt="" aria-hidden="true">
      <div class="ios-home-dawn-veil" aria-hidden="true"></div>
      <main class="ios-home-scroll">
        <div class="ios-home-top-controls">
          <div class="ios-lang-capsule" role="group" aria-label="Language">
            <button type="button" class="ios-lang-btn ${!english ? 'selected' : ''}" data-set-lang="my">
              <span>🇲🇲</span><b>မြန်မာ</b>
            </button>
            <button type="button" class="ios-lang-btn ${english ? 'selected' : ''}" data-set-lang="en">
              <span>🇬🇧</span><b>English</b>
            </button>
          </div>

          <div class="ios-top-right-pills">
            ${offlineEdition ? `<button type="button" class="ios-kyat-capsule" data-entry-tab="wallet" aria-label="${t('ငွေဖြည့်ရန်','Top Up')}">
              <span class="ios-kyat-icon" aria-hidden="true">💵</span>
              <strong data-offline-wallet-balance>${renderOfflineBalance(english)}</strong>
            </button>` : (isPlayStoreBuild ? '' : `<button type="button" class="ios-kyat-capsule" data-entry-tab="wallet">
              <span class="ios-kyat-icon" aria-hidden="true">💵</span>
              <strong>${escHtml(compactKyat(kyat, english))}</strong>
            </button>`)}
            <button type="button" class="ios-bell-circle" data-entry-tab="notifications" aria-label="${t('အသိပေးချက်များ', 'Notifications')}" title="${t('အသိပေးချက်များ', 'Notifications')}">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6v-5a7 7 0 0 0-5.5-6.84V3.5a1.5 1.5 0 0 0-3 0v.66A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"/></svg>
              ${unread > 0 ? `<span class="ios-bell-badge">${unread > 99 ? '99+' : unread}</span>` : ''}
            </button>
          </div>
        </div>

        <section class="ios-profile-hero" data-entry-tab="profile" role="button" tabindex="0">
          <div class="ios-avatar-wrap">
            <div class="ios-avatar-circle">${photo ? `<img src="${escHtml(photo)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : escHtml(initial)}</div>
            <span class="ios-camera-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M9 3 7.17 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.17L15 3H9Zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-2.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/></svg>
            </span>
          </div>
          <div class="ios-hero-info">
            <div class="ios-hero-title-row">
              <span class="ios-sparkle-mark">✦</span>
              <h2>${escHtml(displayName)}</h2>
            </div>
          </div>
          <button type="button" id="home-font-size-btn" class="ios-hero-font-btn" aria-label="${t('စာလုံးအရွယ်အစား ပြောင်းရန်', 'Adjust text size')}" title="${t('စာလုံးအရွယ်အစား', 'Text size')}">Aa</button>
        </section>

        <button type="button" class="ios-today-strip" data-open-system="muhurat">
          <span class="ios-today-icon" aria-hidden="true">☀</span>
          <span class="ios-today-copy">
            <strong>${escHtml(formatTodayBadgeDate(english))}</strong>
            <small>${t('ယနေ့ မုဟုတ္တနှင့် ရက်ကောင်း အမြန်ကြည့်ရန်', "Quick view today's Muhurat & Panchang")}</small>
          </span>
          <span class="ios-today-chev" aria-hidden="true">›</span>
        </button>

        ${[
          { heading: t('အခမဲ့သုံးနိုင်သော ဗေဒင်စနစ်များ', 'Free Astrology Systems'), systems: FREE_HOME_SYSTEMS, first: true, tier: 'free' },
          { heading: t('အဆင့်မြင့်ဗေဒင်စနစ်များ', 'Advanced Astrology Systems'), systems: ADVANCED_HOME_SYSTEMS, first: false, tier: 'paid' },
          { heading: t('သင်တန်းများ', 'Courses'), systems: COURSE_HOME_SYSTEMS, first: false, tier: 'course' }
        ].map(group => `
          <section class="ios-home-section">
            <${group.first ? 'h1' : 'h2'} class="ios-section-heading">${escHtml(group.heading)}</${group.first ? 'h1' : 'h2'}>
            <div class="ios-gold-grid">
              ${group.systems.map(sys => {
                let badgeHtml = '';
                if (group.tier === 'free') {
                  badgeHtml = `<span class="ios-card-badge free">${t('အခမဲ့', 'FREE')}</span>`;
                } else if (group.tier === 'paid') {
                  const unlocked = isSystemUnlocked(wallet, sys.planKey);
                  badgeHtml = unlocked
                    ? `<span class="ios-card-badge unlocked">✓ ${t('ဖွင့်ပြီး', 'UNLOCKED')}</span>`
                    : `<span class="ios-card-badge pro">✦ PRO</span>`;
                }
                return `
                <button type="button" class="ios-gold-card" ${sys.upcoming
                  ? `data-upcoming-system="${sys.id}" aria-haspopup="dialog"` : `data-open-system="${sys.id}"`}>
                  ${badgeHtml}
                  <img src="${escHtml(base)}ios-assets/${escHtml(sys.img)}" alt="" loading="eager">
                  <span class="ios-gold-label" style="padding-bottom:${sys.bottomPad}px">${escHtml(english ? sys.titleEn : sys.titleMm)}</span>
                </button>
              `;
              }).join('')}
            </div>
          </section>
        `).join('')}
      </main>
    </div>

    <dialog id="ios-upcoming-system-dialog" aria-labelledby="ios-upcoming-system-title">
      <h2 id="ios-upcoming-system-title"></h2>
      <p>${t('ဒီဗေဒင်စနစ်ကို အသုံးပြုလို့ မရသေးပါ။', 'This system is not available yet.')}</p>
      <form method="dialog"><button type="submit">OK</button></form>
    </dialog>

    ${fontModalOpen ? `
      <div class="ios-modal-backdrop" id="home-font-modal-backdrop">
        <section class="ios-modal-sheet" role="dialog" aria-modal="true" aria-labelledby="home-font-modal-title">
          <div class="ios-modal-head">
            <strong id="home-font-modal-title">Aa · ${t('စာလုံးအရွယ်အစား', 'Text Size')}</strong>
            <button type="button" id="home-font-modal-close" aria-label="${t('ပိတ်ရန်', 'Close')}">×</button>
          </div>
          <div style="margin-top:14px">
            ${renderFontSizeControls(english, { showPreview: true })}
          </div>
        </section>
      </div>
    ` : ''}

    ${!showInvite ? '' : inviteType === 'ebook' ? ebookInvite(base, t) : `
      <div class="ios-modal-backdrop" id="ios-channel-invite-backdrop" style="background:rgba(8,10,28,0.76)">
        <section role="dialog" aria-modal="true" style="width:min(420px,92vw);padding:30px 24px 24px;border-radius:26px;background:linear-gradient(135deg,#33427a,#0d1736);border:1px solid #d6b36b;box-shadow:0 18px 40px rgba(0,0,0,0.45);text-align:center;color:#fff">
          <div style="width:98px;height:98px;margin:0 auto 18px;border-radius:50%;background:rgba(59,76,135,0.5);border:1px solid #d6b36b;display:grid;place-items:center;position:relative">
            <div style="position:absolute;inset:9px;border-radius:50%;border:1px dashed rgba(214,179,107,0.65)"></div>
            <span style="font-size:52px;line-height:1;color:#f5d694">☾</span>
          </div>
          <div style="font-size:10px;font-weight:700;letter-spacing:2px;color:#debf7a">✦ ASTROK PRO · KP ASTROLOGY ✦</div>
          <h2 style="font-size:23px;font-weight:800;margin:12px 0 10px;color:#fff">${t('KP နက္ခတ်ဗေဒင်ပညာ', 'KP Astrology')}</h2>
          <p style="font-size:15px;line-height:1.55;color:#e3e8f2;margin:0 0 22px">${t('KP နက္ခတ်ဗေဒင်ပညာနဲ့ပတ်သက်ပြီး ပိုမိုလေ့လာချင်ပါက ကျွန်တော့်ရဲ့ Channel ကို Join ပေးပါခင်ဗျာ', 'If you would like to learn more about KP astrology, please join my Telegram channel.')}</p>
          <a href="${escHtml(CHANNEL_URL)}" target="_blank" rel="noopener noreferrer" id="ios-channel-join-btn" style="display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:14px;background:#e8c47a;color:#172445;font-size:15.5px;font-weight:800;text-decoration:none">
            ${t('Telegram Channel ကို Join မည် ↗', 'Join Telegram Channel ↗')}
          </a>
          <button type="button" id="ios-channel-later-btn" style="margin-top:16px;background:transparent;border:none;color:#ccd1e6;font-size:14px;cursor:pointer;padding:6px 12px">
            ${t('နောက်မှ ကြည့်မည်', 'Maybe later')}
          </button>
        </section>
      </div>
    `}
  `;
}

export function bindHomeScreen(rerender) {
  document.querySelector('#home-font-size-btn')?.addEventListener('click', e => {
    e.stopPropagation();
    fontModalOpen = true;
    rerender();
  });
  document.querySelector('#home-font-modal-close')?.addEventListener('click', () => {
    fontModalOpen = false;
    rerender();
  });
  document.querySelector('#home-font-modal-backdrop')?.addEventListener('click', e => {
    if (e.target.id === 'home-font-modal-backdrop') {
      fontModalOpen = false;
      rerender();
    }
  });
  if (fontModalOpen) bindFontSizeControls(rerender);

  const systemDialog = document.querySelector('#ios-upcoming-system-dialog');
  document.querySelectorAll('[data-upcoming-system]').forEach(button => {
    button.addEventListener('click', () => {
      systemDialog.querySelector('h2').textContent = button.textContent.trim();
      systemDialog.showModal();
    });
  });

  const dismiss = () => {
    sessionInviteDismissed = true;
    try { sessionStorage.setItem(STARTUP_INVITE_SESSION_DISMISSED_KEY, '1'); } catch {}
    rerender();
  };
  document.querySelector('#ios-channel-later-btn')?.addEventListener('click', dismiss);
  document.querySelector('#ios-channel-join-btn')?.addEventListener('click', dismiss);
  document.querySelector('#ios-channel-invite-backdrop')?.addEventListener('click', e => {
    if (e.target.id === 'ios-channel-invite-backdrop') dismiss();
  });
}
