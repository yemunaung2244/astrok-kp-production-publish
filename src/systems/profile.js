import {
  authClient,
  apiOrigin,
  publishableKey,
  emailSignIn,
  emailSignUp,
  signInWithGoogle,
  signInWithOAuthProvider,
  sendPasswordReset,
  updateUserPassword,
  signOut,
  formatAuthError
} from '../auth.js';
import { offlineEdition } from '../offline/ui.js';
import { escHtml, toMyDigits } from './script-loader.js';
import { FONT_SCALE_KEY, initFontScale, renderFontSizeControls, bindFontSizeControls } from './font-size.js';

const PROFILE_PHOTO_KEY = 'astrok.web.profile.photo';
const PROFILE_NAME_KEY = 'astrok.web.profile.displayName';

const BACKUP_KEYS = {
  profileName: PROFILE_NAME_KEY,
  profilePhoto: PROFILE_PHOTO_KEY,
  kpCharts: 'astrok.kp.web.charts.v2',
  kpDisplay: 'astrok.kp.web.chart.display.v1',
  trisakkaCharts: 'astrok.web.trisakka.saved.v1',
  trisakkaStyle: 'astrok.web.trisakka.style.v1',
  trisakkaTheme: 'astrok.web.trisakka.theme.v1',
  msannCharts: 'astrok.web.msann.saved.v1',
  vargasCharts: 'astrok.web.vargas.saved.v1',
  lang: 'astrok.kp.web.lang',
  billingNotifs: 'astrok.notifications.billing.v1',
  fontScale: FONT_SCALE_KEY
};

function readLocalArray(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getBackupStats() {
  const kp = readLocalArray(BACKUP_KEYS.kpCharts).length;
  const trisakka = readLocalArray(BACKUP_KEYS.trisakkaCharts).length;
  const msann = readLocalArray(BACKUP_KEYS.msannCharts).length;
  const vargas = readLocalArray(BACKUP_KEYS.vargasCharts).length;
  return { kp, trisakka, msann, vargas, total: kp + trisakka + msann + vargas };
}

function buildOfflineBackupPayload() {
  const data = {};
  for (const [field, key] of Object.entries(BACKUP_KEYS)) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      if (['kpCharts', 'kpDisplay', 'trisakkaCharts', 'msannCharts', 'vargasCharts', 'billingNotifs'].includes(field)) {
        data[field] = JSON.parse(raw);
      } else {
        data[field] = raw;
      }
    } catch {}
  }
  return {
    app: 'AstroK Pro',
    version: 1,
    exportedAt: new Date().toISOString(),
    data
  };
}

function renderFontSizeCard(english) {
  const t = (mm, en) => (english ? en : mm);
  return `
    <section class="ios-white-card ios-font-card">
      <h3 class="ios-card-h3">Aa · ${t('စာလုံးအရွယ်အစား', 'Text Size')}</h3>
      <p class="ios-muted-note">${t('App တစ်ခုလုံးရှိ စာလုံးအရွယ်အစားကို ကြီးချင်ကြီး၊ သေးချင်သေး ချိန်ညှိနိုင်ပါသည်။', 'Adjust the text size across all screens in AstroK Pro.')}</p>
      ${renderFontSizeControls(english, { showPreview: true })}
    </section>
  `;
}

function renderBackupRestoreCard(english) {
  const t = (mm, en) => (english ? en : mm);
  const stats = getBackupStats();
  const n = v => (english ? String(v) : toMyDigits(v));
  return `
    <section class="ios-white-card ios-backup-card">
      <h3 class="ios-card-h3">💾 ${t('Offline Backup & Restore', 'Offline Backup & Restore')}</h3>
      <p class="ios-muted-note">${t('Profile ပုံ/အမည်နှင့် သိမ်းထားသောဇာတာများကို JSON ဖိုင်အဖြစ် Offline သိမ်းဆည်းနိုင်ပြီး စက်ပြောင်းသည့်အခါ ပြန်တင်နိုင်ပါသည်။', 'Export your profile and saved charts to a JSON file offline, and restore them anytime on a new device.')}</p>
      <div class="ios-backup-stats">
        <span>KP: <b>${n(stats.kp)}</b></span>
        <span>${t('တြိစက္က', 'Trisakka')}: <b>${n(stats.trisakka)}</b></span>
        <span>M-Sann: <b>${n(stats.msann)}</b></span>
        <span>${t('ဝဂ္ဂစက်', 'Vargas')}: <b>${n(stats.vargas)}</b></span>
      </div>
      <div class="ios-backup-actions">
        <button type="button" id="prof-backup-export" class="ios-primary-rect-btn">⬇ ${t('Backup ဖိုင်ထုတ်မည် (.json)', 'Export Backup (.json)')}</button>
        <label class="ios-soft-action-btn ios-backup-import-btn">
          <span>⬆ ${t('Backup ဖိုင်မှ ပြန်တင်မည်', 'Restore from Backup')}</span>
          <span>›</span>
          <input id="prof-backup-import" type="file" accept="application/json,.json" hidden>
        </label>
      </div>
      <p class="ios-muted-note" style="margin:10px 0 0;font-size:12px">${t('မှတ်ချက် — Plan Key နှင့် ကျပ်ငွေလက်ကျန်များကို ထိခိုက်မည်မဟုတ်ပါ။', 'Note: Device Plan Keys and Kyat wallet balances are never overwritten.')}</p>
    </section>
  `;
}

const profState = {
  mode: 'login', // 'login' | 'signup' | 'recovery'
  email: '',
  showPassword: false,
  busy: false,
  error: '',
  notice: '',
  displayName: typeof localStorage !== 'undefined' ? (localStorage.getItem(PROFILE_NAME_KEY) || '') : '',
  photoDataUrl: typeof localStorage !== 'undefined' ? (localStorage.getItem(PROFILE_PHOTO_KEY) || '') : '',
  loadedUserId: null
};

function normalizePhotoDataUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) return trimmed;
  const mime = trimmed.startsWith('iVBOR') ? 'image/png' : trimmed.startsWith('UklGR') ? 'image/webp' : 'image/jpeg';
  return `data:${mime};base64,${trimmed}`;
}

export function getSavedProfileName(user) {
  const cached = profState.displayName || (typeof localStorage !== 'undefined' ? localStorage.getItem(PROFILE_NAME_KEY) : '') || '';
  if (cached.trim()) return cached.trim();
  const meta = user?.user_metadata?.full_name || user?.user_metadata?.name || '';
  if (String(meta).trim()) return String(meta).trim();
  if (user?.email) return user.email.split('@')[0];
  return 'AstroK Pro';
}

export function getSavedProfilePhoto() {
  return profState.photoDataUrl || (typeof localStorage !== 'undefined' ? localStorage.getItem(PROFILE_PHOTO_KEY) : '') || '';
}

export function clearCachedProfile() {
  profState.displayName = '';
  profState.photoDataUrl = '';
  profState.loadedUserId = null;
  try {
    localStorage.removeItem(PROFILE_PHOTO_KEY);
    localStorage.removeItem(PROFILE_NAME_KEY);
  } catch {}
}

export async function loadCloudProfile(userId) {
  if (!userId) return null;
  try {
    const { data: { session } } = await authClient.auth.getSession();
    if (!session?.access_token || session?.user?.id !== userId) return null;
    const res = await fetch(
      `${apiOrigin}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=display_name,photo_base64`,
      {
        method: 'GET',
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${session.access_token}`,
          Accept: 'application/json'
        }
      }
    );
    if (!res.ok) return null;
    const rows = await res.json().catch(() => []);
    const row = Array.isArray(rows) ? rows[0] : null;
    profState.loadedUserId = userId;
    const name = String(row?.display_name || '').trim();
    const photo = normalizePhotoDataUrl(row?.photo_base64 || '');
    if (name) {
      profState.displayName = name;
      try { localStorage.setItem(PROFILE_NAME_KEY, name); } catch {}
    }
    if (photo) {
      profState.photoDataUrl = photo;
      try { localStorage.setItem(PROFILE_PHOTO_KEY, photo); } catch {}
    } else if (row) {
      profState.photoDataUrl = '';
      try { localStorage.removeItem(PROFILE_PHOTO_KEY); } catch {}
    }
    return { displayName: profState.displayName, photoDataUrl: profState.photoDataUrl };
  } catch {
    return null;
  }
}

export function enterPasswordRecoveryMode() {
  profState.mode = 'recovery';
  profState.error = '';
  profState.notice = 'Password အသစ်သတ်မှတ်ပြီး သိမ်းဆည်းပါ။';
}

export function setAuthErrorBanner(message) {
  profState.error = message || '';
  profState.notice = '';
}

const GOOGLE_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.09A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.63H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l4-3.09Z"/><path fill="#EA4335" d="M12 4.76c1.76 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l4 3.09c.95-2.85 3.6-4.96 6.72-4.96Z"/></svg>`;
const APPLE_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M16.36 12.76c-.02-2.15 1.76-3.19 1.84-3.24-1-1.47-2.56-1.67-3.12-1.7-1.32-.14-2.59.78-3.26.78-.68 0-1.72-.76-2.83-.74-1.45.02-2.8.85-3.55 2.15-1.52 2.63-.39 6.53 1.09 8.66.72 1.04 1.58 2.21 2.71 2.17 1.09-.04 1.5-.7 2.82-.7 1.31 0 1.69.7 2.84.68 1.18-.02 1.92-1.06 2.64-2.11.83-1.21 1.17-2.39 1.19-2.45-.03-.01-2.35-.9-2.37-3.5ZM14.2 6.45c.6-.73 1-1.74.89-2.75-.86.03-1.91.57-2.53 1.3-.55.63-1.04 1.66-.91 2.65.96.07 1.95-.49 2.55-1.2Z"/></svg>`;

export function renderProfileScreen({ english, user, base }) {
  const t = (mm, en) => (english ? en : mm);

  if (offlineEdition) {
    const name = getSavedProfileName(null);
    const photo = getSavedProfilePhoto();
    const initial = name.slice(0, 1).toUpperCase();
    return `
      <header class="ios-nav-bar">
        <button type="button" data-back class="ios-text-link-btn" style="padding:4px 8px;font-size:15px">← ${t('နောက်သို့', 'Back')}</button>
        <strong>${t('ပရိုဖိုင်', 'Profile')}</strong>
        <span style="width:56px"></span>
      </header>
      <main class="ios-profile-page">
        <div class="ios-profile-avatar-section">
          <div class="ios-avatar-wrap large">
            <div class="ios-avatar-circle large">${photo ? `<img src="${escHtml(photo)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : escHtml(initial)}</div>
            <span class="ios-camera-badge large" aria-hidden="true">📷</span>
          </div>
          <h2>${escHtml(name)}</h2>
          <div class="ak-badge-row" style="justify-content:center">
            <label class="ak-chip selected" style="cursor:pointer">
              📷 ${t('ပုံရွေးမည် / ပြောင်းမည်', 'Choose photo')}
              <input id="prof-photo-input" type="file" accept="image/*" hidden>
            </label>
            ${photo ? `<button type="button" id="prof-photo-remove" class="ak-chip">${t('ပုံဖယ်ရှားမည်', 'Remove')}</button>` : ''}
          </div>
        </div>

        <section class="ios-white-card">
          <form id="ios-profile-save-form" class="ios-auth-form">
            <label class="ios-input-box">
              <span>${t('အမည်', 'Display name')}</span>
              <input name="displayName" value="${escHtml(name)}" placeholder="${t('အမည်ထည့်ပါ', 'Enter your name')}" required>
            </label>
            <button type="submit" class="ios-primary-rect-btn">
              ✓ ${t('Profile သိမ်းမည်', 'Save profile')}
            </button>
          </form>
          <p class="ios-muted-note" style="margin:12px 0 0">${t('သင့် Profile ပုံနှင့် အမည်ကို ဤစက်ထဲတွင်သာ Offline သိမ်းဆည်းထားပါသည်။', 'Your profile photo and name are saved offline on this device only.')}</p>
        </section>

        ${renderFontSizeCard(english)}

        ${renderBackupRestoreCard(english)}

        ${profState.error ? `<p class="ios-notice-banner error">${escHtml(profState.error)}</p>` : ''}
        ${profState.notice ? `<p class="ios-notice-banner info">${escHtml(profState.notice)}</p>` : ''}

        <p class="ios-version-footer">AstroK Pro · Version 5.0</p>
      </main>
    `;
  }

  if (profState.mode === 'recovery') {
    return `
      <main class="ios-profile-page ios-login-page">
        <div class="ios-login-brand">
          <img src="${escHtml(base)}ios-assets/LoginAstroKLogo.jpg" alt="AstroK Pro" class="ios-login-logo" style="width:135px;height:108px;object-fit:cover;border-radius:20px">
          <h1>AstroK <span>Pro</span></h1>
          <p class="ios-login-sub">${t('Password အသစ်သတ်မှတ်ရန်', 'Set a new password')}</p>
        </div>
        <section class="ios-login-card">
          ${profState.error ? `<p class="ios-notice-banner error">${escHtml(profState.error)}</p>` : ''}
          ${profState.notice ? `<p class="ios-notice-banner info">${escHtml(profState.notice)}</p>` : ''}
          <form id="ios-recovery-form" class="ios-auth-form">
            <label class="ios-input-box">
              <span>${t('Password အသစ်', 'New password')}</span>
              <input name="newPassword" type="password" minlength="6" required>
            </label>
            <label class="ios-input-box">
              <span>${t('Password အသစ် ထပ်မံထည့်ရန်', 'Confirm new password')}</span>
              <input name="confirmPassword" type="password" minlength="6" required>
            </label>
            <button type="submit" class="ios-primary-pill-btn" ${profState.busy ? 'disabled' : ''}>
              ${profState.busy ? t('သိမ်းဆည်းနေပါသည်…', 'Saving…') : t('Password အသစ် သိမ်းမည်', 'Save new password')}
            </button>
          </form>
          <button type="button" id="prof-cancel-recovery" class="ios-text-link-btn">${t('Login Screen သို့ပြန်မည်', 'Back to Login')}</button>
        </section>
      </main>
    `;
  }

  if (!user) {
    const isSignup = profState.mode === 'signup';
    return `
      <main class="ios-profile-page ios-login-page">
        <div class="ios-login-brand">
          <img src="${escHtml(base)}ios-assets/LoginAstroKLogo.jpg" alt="AstroK Pro" class="ios-login-logo" style="width:135px;height:108px;object-fit:cover;border-radius:20px">
          <h1>AstroK <span>Pro</span></h1>
          <p class="ios-login-sub">${t('သင့်ရဲ့ ဗေဒင်အဖော်', 'Your Astrology Companion')}</p>
          <span class="ios-ver-pill">${t('ဗားရှင်း 5.0', 'Version 5.0')}</span>
        </div>

        <section class="ios-login-card">
          <h2>${isSignup ? t('Account အသစ်ဖန်တီးရန်', 'Create account') : t('Account ဝင်ရန်', 'Sign in')}</h2>
          <p class="ios-login-desc">${isSignup ? t('AstroK Pro Account အသစ်ဖွင့်ပါ', 'Create a new AstroK Pro account') : t('AstroK Pro Account သို့ ဝင်ရောက်ပါ', 'Sign in to your AstroK Pro account')}</p>

          ${profState.error ? `<p class="ios-notice-banner error">${escHtml(profState.error)}</p>` : ''}
          ${profState.notice ? `<p class="ios-notice-banner info">${escHtml(profState.notice)}</p>` : ''}

          <form id="ios-profile-auth-form" class="ios-auth-form">
            <label class="ios-input-box">
              <span>${t('အီးမေးလ်', 'Email')}</span>
              <input id="prof-email-input" name="email" type="email" value="${escHtml(profState.email)}" autocomplete="email" placeholder="${t('အီးမေးလ်လိပ်စာ', 'name@example.com')}" required>
            </label>
            <label class="ios-input-box">
              <span>${t('စကားဝှက်', 'Password')}</span>
              <div class="ios-pass-row">
                <input name="password" type="${profState.showPassword ? 'text' : 'password'}" minlength="6" autocomplete="${isSignup ? 'new-password' : 'current-password'}" placeholder="${t('အနည်းဆုံး ၆ လုံး', 'At least 6 characters')}" required>
                <button type="button" id="prof-toggle-pass" class="ios-eye-btn" aria-label="Toggle password">${profState.showPassword ? '🙈' : '👁'}</button>
              </div>
            </label>
            ${!isSignup ? `
              <div class="ios-forgot-row">
                <button type="button" id="prof-forgot-btn" class="ios-text-link-btn" ${profState.busy ? 'disabled' : ''}>${t('Password မေ့နေပါသလား?', 'Forgot password?')}</button>
              </div>
            ` : ''}
            <button type="submit" class="ios-primary-pill-btn" ${profState.busy ? 'disabled' : ''}>
              ${profState.busy ? t('ခဏစောင့်ပါ…', 'Please wait…') : (isSignup ? t('Account ဖန်တီးမည်', 'Create account') : t('ဝင်မည်', 'Sign in'))}
            </button>
          </form>

          ${!isSignup ? `
            <div class="ios-oauth-divider"><span>${t('သို့မဟုတ်', 'or')}</span></div>

            <div class="ios-oauth-row">
              <button type="button" class="ios-social-btn" data-oauth-provider="apple" ${profState.busy ? 'disabled' : ''}>
                ${APPLE_SVG}<span>Apple</span>
              </button>
              <button type="button" class="ios-social-btn" data-oauth-provider="google" ${profState.busy ? 'disabled' : ''}>
                ${GOOGLE_SVG}<span>Google</span>
              </button>
            </div>
          ` : ''}

          <div style="text-align:center;margin-top:14px">
            <button type="button" data-prof-mode="${isSignup ? 'login' : 'signup'}" class="ios-text-link-btn">
              ${isSignup ? t('Account ရှိပြီးသား', 'Already have an account') : t('Account အသစ်ဖန်တီးမည်', 'Create a new account')}
            </button>
          </div>
        </section>

        <p class="ios-version-footer">${t('Android နှင့် iOS AstroK Pro Account များနှင့် တူညီစွာ ဝင်ရောက်နိုင်ပါတယ်။', 'Sign in with the same Android or iOS AstroK Pro account.')}</p>
      </main>
    `;
  }

  const name = getSavedProfileName(user);
  const photo = getSavedProfilePhoto();
  const initial = name.slice(0, 1).toUpperCase();

  return `
    <header class="ios-nav-bar">
      <span></span>
      <strong>${t('ပရိုဖိုင်', 'Profile')}</strong>
      <span></span>
    </header>
    <main class="ios-profile-page">
      <div class="ios-profile-avatar-section">
        <div class="ios-avatar-wrap large">
          <div class="ios-avatar-circle large">${photo ? `<img src="${escHtml(photo)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : escHtml(initial)}</div>
          <span class="ios-camera-badge large" aria-hidden="true">📷</span>
        </div>
        <h2>${escHtml(name)}</h2>
        <div class="ak-badge-row" style="justify-content:center">
          <label class="ak-chip selected" style="cursor:pointer">
            📷 ${t('ပုံရွေးမည် / ပြောင်းမည်', 'Choose photo')}
            <input id="prof-photo-input" type="file" accept="image/*" hidden>
          </label>
          ${photo ? `<button type="button" id="prof-photo-remove" class="ak-chip">${t('ပုံဖယ်ရှားမည်', 'Remove')}</button>` : ''}
        </div>
      </div>

      <section class="ios-white-card">
        <form id="ios-profile-save-form" class="ios-auth-form">
          <label class="ios-input-box">
            <span>${t('အမည်', 'Display name')}</span>
            <input name="displayName" value="${escHtml(name)}" placeholder="${t('အမည်ထည့်ပါ', 'Enter your name')}" required>
          </label>
          <div class="ios-readonly-box">
            <span>Email</span>
            <div>✉ ${escHtml(user.email || '')}</div>
          </div>
          <button type="submit" class="ios-primary-rect-btn" ${profState.busy ? 'disabled' : ''}>
            ✓ ${t('Profile သိမ်းမည်', 'Save profile')}
          </button>
        </form>
      </section>

      <section class="ios-white-card">
        <h3 class="ios-card-h3">🔒 ${t('Password လုံခြုံရေး', 'Password security')}</h3>
        <p class="ios-muted-note">${t('လုံခြုံရေးအတွက် လက်ရှိ Password ကို ပြန်မဖော်ပြပါ။ ပြောင်းလိုသည့်အခါ Password အသစ်ကို ဒီနေရာမှာထည့်ပါ။', 'For security, your current password cannot be displayed. Enter a new password here when you want to change it.')}</p>
        <form id="ios-password-form" class="ios-auth-form">
          <label class="ios-input-box">
            <span>${t('Password အသစ်', 'New password')}</span>
            <input name="newPassword" type="password" minlength="6" required>
          </label>
          <label class="ios-input-box">
            <span>${t('Password အသစ် ထပ်မံထည့်ရန်', 'Confirm new password')}</span>
            <input name="confirmPassword" type="password" minlength="6" required>
          </label>
          <button type="submit" class="ios-primary-rect-btn" ${profState.busy ? 'disabled' : ''}>
            🔑 ${t('Password ပြောင်းမည်', 'Change password')}
          </button>
        </form>
      </section>

      ${renderFontSizeCard(english)}

      ${renderBackupRestoreCard(english)}

      ${profState.error ? `<p class="ios-notice-banner error">${escHtml(profState.error)}</p>` : ''}
      ${profState.notice ? `<p class="ios-notice-banner info">${escHtml(profState.notice)}</p>` : ''}

      <button type="button" id="ios-profile-signout" class="ios-danger-outline-btn">
        ${t('Account မှထွက်မည်', 'Sign out')}
      </button>

      <button type="button" id="ios-profile-delete" class="ios-danger-outline-btn" style="opacity:0.85" ${profState.busy ? 'disabled' : ''}>
        ${t('Account ကို အပြီးဖျက်မည်', 'Delete account permanently')}
      </button>

      <p class="ios-version-footer">AstroK Pro · Version 5.0</p>
    </main>
  `;
}

export function bindProfileScreen(rerender, onSignedOut, english = false, onBackupRestored = null) {
  bindFontSizeControls(rerender);
  document.querySelector('#prof-backup-export')?.addEventListener('click', () => {
    try {
      const payload = buildOfflineBackupPayload();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const dateTag = new Date().toISOString().slice(0, 10);
      const filename = `astrok-pro-backup-${dateTag}.json`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      profState.error = '';
      profState.notice = english
        ? `Backup exported (${filename}).`
        : `Backup ဖိုင် (${filename}) ကို သိမ်းဆည်းပြီးပါပြီ။`;
      rerender();
    } catch {
      profState.notice = '';
      profState.error = english ? 'Could not export backup file.' : 'Backup ဖိုင်ထုတ်၍ မရပါ။';
      rerender();
    }
  });

  document.querySelector('#prof-backup-import')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        if (parsed?.app !== 'AstroK Pro' || !parsed?.data || typeof parsed.data !== 'object') {
          throw new Error('INVALID_BACKUP');
        }
        const d = parsed.data;
        const kpCount = Array.isArray(d.kpCharts) ? d.kpCharts.length : 0;
        const triCount = Array.isArray(d.trisakkaCharts) ? d.trisakkaCharts.length : 0;
        const msCount = Array.isArray(d.msannCharts) ? d.msannCharts.length : 0;
        const vgCount = Array.isArray(d.vargasCharts) ? d.vargasCharts.length : 0;
        const totalCharts = kpCount + triCount + msCount + vgCount;
        const confirmMsg = english
          ? `Restore backup from ${file.name}? (${totalCharts} saved charts + profile). Your Plan Keys and wallet balance will remain untouched.`
          : `${file.name} မှ Backup ဒေတာများ (သိမ်းထားသောဇာတာ ${toMyDigits(totalCharts)} ခု နှင့် Profile) ကို ပြန်တင်မည်လား။ Plan Key နှင့် ကျပ်ငွေလက်ကျန်များကို ထိခိုက်မည်မဟုတ်ပါ။`;
        if (!window.confirm(confirmMsg)) return;

        const setStr = (key, val) => {
          if (typeof val === 'string') localStorage.setItem(key, val);
        };
        const setArr = (key, val) => {
          if (Array.isArray(val)) localStorage.setItem(key, JSON.stringify(val));
        };
        const setObj = (key, val) => {
          if (val && typeof val === 'object' && !Array.isArray(val)) localStorage.setItem(key, JSON.stringify(val));
        };

        setStr(BACKUP_KEYS.profileName, d.profileName);
        setStr(BACKUP_KEYS.profilePhoto, d.profilePhoto);
        setArr(BACKUP_KEYS.kpCharts, d.kpCharts);
        setObj(BACKUP_KEYS.kpDisplay, d.kpDisplay);
        setArr(BACKUP_KEYS.trisakkaCharts, d.trisakkaCharts);
        setStr(BACKUP_KEYS.trisakkaStyle, d.trisakkaStyle);
        setStr(BACKUP_KEYS.trisakkaTheme, d.trisakkaTheme);
        setArr(BACKUP_KEYS.msannCharts, d.msannCharts);
        setArr(BACKUP_KEYS.vargasCharts, d.vargasCharts);
        setStr(BACKUP_KEYS.lang, d.lang);
        setArr(BACKUP_KEYS.billingNotifs, d.billingNotifs);
        setStr(BACKUP_KEYS.fontScale, d.fontScale);
        initFontScale();

        if (typeof d.profileName === 'string') profState.displayName = d.profileName;
        if (typeof d.profilePhoto === 'string') profState.photoDataUrl = d.profilePhoto;
        if (typeof onBackupRestored === 'function') onBackupRestored();

        profState.error = '';
        profState.notice = english
          ? `Backup restored successfully (${totalCharts} saved charts).`
          : `Backup ဒေတာများ (ဇာတာ ${toMyDigits(totalCharts)} ခု နှင့် Profile) ကို ပြန်တင်ပြီးပါပြီ။`;
        rerender();
      } catch {
        profState.notice = '';
        profState.error = english
          ? 'Invalid AstroK Pro backup file. Please choose a valid .json backup.'
          : 'AstroK Pro Backup ဖိုင် မမှန်ကန်ပါ။ မှန်ကန်သော .json Backup ဖိုင်ကို ရွေးချယ်ပါ။';
        rerender();
      }
    };
    reader.readAsText(file);
  });

  document.querySelectorAll('[data-prof-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      profState.mode = btn.dataset.profMode;
      profState.error = '';
      profState.notice = '';
      rerender();
    });
  });

  document.querySelector('#prof-toggle-pass')?.addEventListener('click', () => {
    profState.showPassword = !profState.showPassword;
    rerender();
  });

  document.querySelector('#prof-email-input')?.addEventListener('input', e => {
    profState.email = e.target.value;
  });

  document.querySelector('#prof-forgot-btn')?.addEventListener('click', async () => {
    const email = (document.querySelector('#prof-email-input')?.value || profState.email || '').trim();
    if (!email) {
      profState.error = english ? 'Enter your email address first.' : 'Password ပြန်ယူရန် Email လိပ်စာကို အရင်ထည့်ပါ။';
      rerender();
      document.querySelector('#prof-email-input')?.focus();
      return;
    }
    profState.busy = true;
    profState.error = '';
    profState.notice = '';
    rerender();
    try {
      await sendPasswordReset(email);
      profState.notice = english
        ? 'Password reset link sent. Check your email inbox.'
        : 'Password ပြန်လည်သတ်မှတ်ရန် လင့်ခ်ကို သင့် Email သို့ ပို့ပြီးပါပြီ။';
    } catch (err) {
      profState.error = formatAuthError(err, english);
    } finally {
      profState.busy = false;
      rerender();
    }
  });

  document.querySelectorAll('[data-oauth-provider]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (profState.busy) return;
      const provider = btn.dataset.oauthProvider;
      profState.busy = true;
      profState.error = '';
      profState.notice = english ? `Connecting to ${provider}…` : `${provider === 'google' ? 'Google' : 'Apple'} နှင့် ချိတ်ဆက်နေပါသည်…`;
      rerender();
      try {
        if (provider === 'google') {
          const data = await signInWithGoogle();
          if (data?.session) {
            profState.busy = false;
            profState.notice = '';
            rerender();
          }
        } else {
          await signInWithOAuthProvider(provider);
        }
      } catch (err) {
        profState.busy = false;
        profState.notice = '';
        profState.error = formatAuthError(err, english);
        rerender();
      }
    });
  });

  document.querySelector('#ios-profile-auth-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (profState.busy) return;
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get('email') || '').trim();
    const password = String(fd.get('password') || '');
    profState.email = email;
    profState.busy = true;
    profState.error = '';
    profState.notice = '';
    rerender();
    try {
      const res = profState.mode === 'signup'
        ? await emailSignUp(email, password)
        : await emailSignIn(email, password);
      if (!res.session) {
        profState.notice = english
          ? 'Account created! Please check your email inbox to confirm your account, then log in.'
          : 'Account ဖန်တီးပြီးပါပြီ။ သင့် Email ထဲသို့ ပို့ထားသော အတည်ပြုလင့်ခ်ကို နှိပ်ပြီး ဝင်ရောက်နိုင်ပါပြီ။';
      } else {
        profState.notice = '';
      }
    } catch (err) {
      profState.error = formatAuthError(err, english);
    } finally {
      profState.busy = false;
      rerender();
    }
  });

  document.querySelector('#ios-recovery-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const np = String(fd.get('newPassword') || '');
    const cp = String(fd.get('confirmPassword') || '');
    if (np !== cp) {
      profState.error = english ? 'Passwords do not match.' : 'Password အသစ်နှစ်ခု မတူပါ။';
      rerender();
      return;
    }
    profState.busy = true;
    profState.error = '';
    rerender();
    try {
      await updateUserPassword(np);
      profState.mode = 'login';
      profState.notice = english ? 'Password updated.' : 'Password အသစ် ပြောင်းလဲပြီးပါပြီ။';
    } catch (err) {
      profState.error = formatAuthError(err, english);
    } finally {
      profState.busy = false;
      rerender();
    }
  });

  document.querySelector('#prof-cancel-recovery')?.addEventListener('click', () => {
    profState.mode = 'login';
    profState.error = '';
    profState.notice = '';
    rerender();
  });

  document.querySelector('#ios-profile-save-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const displayName = String(fd.get('displayName') || '').trim();
    if (!displayName) return;
    if (offlineEdition) {
      profState.displayName = displayName;
      try { localStorage.setItem(PROFILE_NAME_KEY, displayName); } catch {}
      profState.error = '';
      profState.notice = english ? 'Profile saved on this device.' : 'Profile ကို ဤစက်ထဲတွင် သိမ်းဆည်းပြီးပါပြီ။';
      rerender();
      return;
    }
    profState.busy = true;
    profState.error = '';
    profState.notice = '';
    rerender();
    try {
      const { error } = await authClient.auth.updateUser({ data: { full_name: displayName, name: displayName } });
      if (error) throw error;
      const { data: { session } } = await authClient.auth.getSession();
      if (session?.access_token && session?.user?.id) {
        const photoDataUrl = getSavedProfilePhoto();
        const photoBase64 = photoDataUrl.includes(',') ? photoDataUrl.split(',')[1] : photoDataUrl;
        await fetch(`${apiOrigin}/rest/v1/profiles`, {
          method: 'POST',
          headers: {
            apikey: publishableKey,
            Authorization: `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates,return=representation'
          },
          body: JSON.stringify({ id: session.user.id, display_name: displayName, photo_base64: photoBase64 })
        }).catch(() => {});
      }
      profState.displayName = displayName;
      try { localStorage.setItem(PROFILE_NAME_KEY, displayName); } catch {}
      profState.notice = english ? 'Profile saved & synced to cloud.' : 'Profile ကို Cloud နှင့် ချိတ်ဆက်သိမ်းဆည်းပြီးပါပြီ။';
    } catch (err) {
      profState.error = formatAuthError(err, english);
    } finally {
      profState.busy = false;
      rerender();
    }
  });

  document.querySelector('#ios-password-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const np = String(fd.get('newPassword') || '');
    const cp = String(fd.get('confirmPassword') || '');
    if (np !== cp) {
      profState.error = english ? 'Passwords do not match.' : 'Password အသစ်နှစ်ခု မတူပါ။';
      rerender();
      return;
    }
    profState.busy = true;
    profState.error = '';
    profState.notice = '';
    rerender();
    try {
      await updateUserPassword(np);
      profState.notice = english ? 'Password changed.' : 'Password ပြောင်းလဲပြီးပါပြီ။';
    } catch (err) {
      profState.error = formatAuthError(err, english);
    } finally {
      profState.busy = false;
      rerender();
    }
  });

  document.querySelector('#prof-photo-input')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const max = 360;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        profState.photoDataUrl = dataUrl;
        try { localStorage.setItem(PROFILE_PHOTO_KEY, dataUrl); } catch {}
        profState.notice = english ? 'Profile photo updated.' : 'Profile ပုံ ပြောင်းလဲပြီးပါပြီ။';
        rerender();
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });

  document.querySelector('#prof-photo-remove')?.addEventListener('click', () => {
    profState.photoDataUrl = '';
    try { localStorage.removeItem(PROFILE_PHOTO_KEY); } catch {}
    profState.notice = english ? 'Profile photo removed.' : 'Profile ပုံ ဖယ်ရှားပြီးပါပြီ။';
    rerender();
  });

  document.querySelector('#ios-profile-signout')?.addEventListener('click', async () => {
    try {
      await signOut();
      clearCachedProfile();
      profState.notice = '';
      profState.error = '';
      onSignedOut();
    } catch (err) {
      profState.error = formatAuthError(err, english);
      rerender();
    }
  });

  document.querySelector('#ios-profile-delete')?.addEventListener('click', async () => {
    const first = window.confirm(english
      ? 'Permanently delete your AstroK Pro account and all associated data? This cannot be undone.'
      : 'Profile၊ ကျပ်လက်ကျန်၊ သိမ်းထားသောဇာတာများနှင့် Account Data အားလုံးကို အပြီးဖျက်မည်လား။ ပြန်လည်ရယူ၍မရပါ။');
    if (!first) return;
    const second = window.confirm(english
      ? 'Final confirmation: delete this account now?'
      : 'နောက်ဆုံးအတည်ပြုချက် — ဤ AstroK Pro Account ကို ယခုအပြီးဖျက်မည်လား။');
    if (!second) return;
    profState.busy = true;
    profState.error = '';
    rerender();
    try {
      const { data: { session } } = await authClient.auth.getSession();
      if (!session?.access_token) throw new Error('LOGIN_REQUIRED');
      const res = await fetch(`${apiOrigin}/functions/v1/delete-account`, {
        method: 'POST',
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body?.deleted) throw new Error(body?.error || 'Account deletion failed');
      try { localStorage.removeItem('astrok.web.profile.photo'); } catch {}
      await signOut().catch(() => {});
      profState.displayName = '';
      profState.notice = english ? 'Account deleted.' : 'Account ကို အပြီးဖျက်ပြီးပါပြီ။';
      onSignedOut();
    } catch (err) {
      profState.error = formatAuthError(err, english);
      rerender();
    } finally {
      profState.busy = false;
      rerender();
    }
  });
}
