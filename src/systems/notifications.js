import {practice,practiceSettings} from '../daily-practice.js';
import { escHtml, toMyDigits } from './script-loader.js';
import { planDisplayName } from '../plan-labels.js';

const BILLING_LOG_KEY = 'astrok.notifications.billing.v1';
const SEEN_IDS_KEY = 'astrok.notifications.seenIds.v1';
const PENDING_PURCHASE_KEY = 'astrok.offline.wallet-purchase.v1';
const MAX_LOG_ITEMS = 50;
const EXPIRING_SOON_DAYS = 7;

const SYSTEM_LABELS = {
  vault: { mm: 'ဘဏ်တိုက် (စနစ်အားလုံး)', en: 'Bank Vault (All Systems)' },
  kp: { mm: 'KP စနစ်', en: 'KP System' },
  trisakka: { mm: 'တြိစက္ကဇာတာ', en: 'Trisakka Chart' },
  myanmar: { mm: 'M-Sann', en: 'M-Sann' },
  tarot: { mm: 'တားရော့', en: 'Tarot' },
  vargas: { mm: 'ဝဂ္ဂစက်များ', en: 'Varga Charts' }
};

const TERM_LABELS = {
  month: { mm: 'တစ်လစာ', en: '1 Month' },
  year: { mm: 'တစ်နှစ်စာ', en: '1 Year' },
  lifetime: { mm: 'တစ်သက်တာ', en: 'Lifetime' }
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function systemLabel(system, english) {
  const row = SYSTEM_LABELS[system];
  if (row) return english ? row.en : row.mm;
  return String(system || '').toUpperCase();
}

function termLabel(term, english) {
  const row = TERM_LABELS[term];
  if (row) return english ? row.en : row.mm;
  return String(term || '');
}

function formatKyat(amount, english) {
  const num = Number(amount || 0);
  const formatted = new Intl.NumberFormat('en-US').format(num);
  return english ? `MMK ${formatted}` : `${toMyDigits(formatted)} ကျပ်`;
}

function fmtDateOnly(ms, english) {
  if (!Number.isFinite(ms)) return '';
  return new Intl.DateTimeFormat(english ? 'en-GB' : 'my-MM', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Yangon'
  }).format(new Date(ms));
}

function fmtDateTime(ms, english) {
  if (!Number.isFinite(ms)) return '';
  return new Intl.DateTimeFormat(english ? 'en-US' : 'my-MM', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Yangon'
  }).format(new Date(ms));
}

function loadBillingLog() {
  const rows = readJson(BILLING_LOG_KEY, []);
  return Array.isArray(rows) ? rows : [];
}

function loadSeenIds() {
  const rows = readJson(SEEN_IDS_KEY, []);
  return new Set(Array.isArray(rows) ? rows : []);
}

function saveSeenIds(set) {
  writeJson(SEEN_IDS_KEY, [...set].slice(-200));
}

export function recordLocalBillingNotification({
  type = 'purchase',
  titleMm,
  titleEn,
  bodyMm = '',
  bodyEn = '',
  actionTab = '',
  dedupeKey = ''
}) {
  if (!titleMm && !titleEn) return;
  const log = loadBillingLog();
  const now = Date.now();
  if (dedupeKey && log.some(item => item.dedupeKey === dedupeKey)) return;
  const entry = {
    id: `log:${type}:${now}:${Math.random().toString(36).slice(2, 7)}`,
    type,
    titleMm: titleMm || titleEn,
    titleEn: titleEn || titleMm,
    bodyMm: bodyMm || bodyEn,
    bodyEn: bodyEn || bodyMm,
    actionTab,
    dedupeKey,
    createdAt: now
  };
  writeJson(BILLING_LOG_KEY, [entry, ...log].slice(0, MAX_LOG_ITEMS));
}

function collectPlanRecords(wallet) {
  const byKey = new Map();
  const upsert = record => {
    if (!record?.system) return;
    const system = String(record.system);
    const plan = String(record.plan || (system === 'vault' ? 'premium' : 'standard'));
    const key = system === 'vault' ? 'vault' : `${system}:${plan}`;
    const lifetime = Boolean(record.lifetime);
    const expiresMs = record.expiresAt ? Date.parse(record.expiresAt) : NaN;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, { system, plan, lifetime, expiresMs });
      return;
    }
    if (lifetime) {
      byKey.set(key, { system, plan, lifetime: true, expiresMs: NaN });
    } else if (!prev.lifetime && Number.isFinite(expiresMs) && (!Number.isFinite(prev.expiresMs) || expiresMs > prev.expiresMs)) {
      byKey.set(key, { system, plan, lifetime: false, expiresMs });
    }
  };

  if (wallet?.bankVault) {
    upsert({
      system: 'vault',
      plan: 'premium',
      lifetime: Boolean(wallet.bankVaultLifetime),
      expiresAt: wallet.bankVaultExpiresAt || null
    });
  }

  if (wallet?.kpSubscriptionActive || wallet?.kpSubscriptionLifetime) {
    upsert({
      system: 'kp',
      plan: wallet.kpSubscriptionPlan || 'premium',
      lifetime: Boolean(wallet.kpSubscriptionLifetime),
      expiresAt: wallet.kpSubscriptionExpiresAt || null
    });
  }

  for (const item of wallet?.planEntitlements || []) upsert(item);
  for (const item of wallet?.purchasedPlans || []) upsert(item);

  return [...byKey.values()];
}

function buildPlanAndWalletItems(wallet, english) {
  const t = (mm, en) => (english ? en : mm);
  const now = Date.now();
  const items = [{
    id: 'trisakka-ebook-author-v1',
    category: 'announcement',
    badge: t('အသစ်', 'Update'),
    badgeTone: 'primary',
    title: t('တြိစက္က Ebook မှာ KP လို အမည်ရွေးချယ်နိုင်အောင် ပြင်ပြီး Live တင်ထားပါပြီ။', 'Choose the name on your Trisakka Ebook, just like in KP'),
    body: t(
      '• ဆရာထွန်းလင်းအမည် ဖြင့် ထုတ်နိုင်ပါမယ်။\n• မိမိ Profile အမည် ဖြင့် ထုတ်နိုင်ပြီး အမည်ကိုလည်း စိတ်ကြိုက်ပြင်နိုင်ပါမယ်။\n\nကဏ္ဍစုံ Ebook နဲ့ ကဏ္ဍတစ်ခုချင်းစီ ထုတ်တဲ့အခါ နှစ်မျိုးလုံးမှာ ရွေးချယ်နိုင်ပါမယ်။',
      'Use Saya Htun Linn’s name or edit your own profile name. Both options are available for complete Ebooks and individual chapters.'
    ),
    priority: 0,
    sortTime: Date.parse('2026-12-18T00:00:00+06:30')
  }];

  // 1. Queued offline purchase (if any)
  const pending = readJson(PENDING_PURCHASE_KEY, null);
  if (pending?.system && pending?.plan && pending?.term && pending?.price) {
    const sys = systemLabel(pending.system, english);
    const plan = planDisplayName(pending.plan);
    const term = termLabel(pending.term, english);
    const price = formatKyat(pending.price, english);
    items.push({
      id: `pending:${pending.requestId || `${pending.system}:${pending.plan}`}`,
      category: 'pending',
      badge: t('စောင့်ဆိုင်းနေ', 'Pending'),
      badgeTone: 'warn',
      title: t(`${sys} · ဝယ်ယူရန် စောင့်ဆိုင်းနေသည်`, `${sys} · Purchase Queued`),
      body: t(
        `${plan} (${term}) · ${price} ကို အင်တာနက်ပြန်ရသည့်အခါ လက်ကျန်ကျပ်ငွေမှ နုတ်ယူ၍ Plan ဖွင့်ပေးပါမည်။`,
        `${plan} (${term}) · ${price} will be deducted and activated once you are back online.`
      ),
      actionTab: 'wallet',
      actionLabel: t('ငွေဖြည့်စနစ်ကြည့်ရန်', 'Open Wallet'),
      priority: 1,
      sortTime: now
    });
  }

  // 2. Live Plan Validity (Expired, Expiring Soon, Active)
  const records = collectPlanRecords(wallet);
  for (const rec of records) {
    const sys = systemLabel(rec.system, english);
    const planLabel = rec.system === 'vault' ? t('ဘဏ်တိုက်', 'Bank Vault') : `${sys} · ${planDisplayName(rec.plan)}`;
    if (rec.lifetime) {
      items.push({
        id: `plan:lifetime:${rec.system}:${rec.plan}`,
        category: 'active',
        badge: t('တစ်သက်တာ', 'Lifetime'),
        badgeTone: 'good',
        title: t(`${planLabel} ဖွင့်ထားပါသည်`, `${planLabel} is Active`),
        body: t('သက်တမ်းကန့်သတ်ချက်မရှိ တစ်သက်တာ အသုံးပြုနိုင်ပါသည်။', 'Active with unlimited lifetime access.'),
        priority: 3,
        sortTime: now - 1000
      });
      continue;
    }

    if (!Number.isFinite(rec.expiresMs)) continue;
    const msLeft = rec.expiresMs - now;
    const expiryDate = fmtDateOnly(rec.expiresMs, english);

    if (msLeft <= 0) {
      items.push({
        id: `plan:expired:${rec.system}:${rec.plan}:${Math.floor(rec.expiresMs / 86400000)}`,
        category: 'expired',
        badge: t('သက်တမ်းကုန်', 'Expired'),
        badgeTone: 'danger',
        title: t(`${planLabel} သက်တမ်းကုန်ဆုံးသွားပါပြီ`, `${planLabel} Has Expired`),
        body: t(
          `${expiryDate} တွင် သက်တမ်းကုန်ဆုံးခဲ့ပါသည်။ ဆက်လက်အသုံးပြုရန် Plan ကို သက်တမ်းတိုးနိုင်ပါသည်။`,
          `Expired on ${expiryDate}. Renew your plan to continue full access.`
        ),
        actionTab: 'plans',
        actionLabel: t('သက်တမ်းတိုးရန်', 'Renew Plan'),
        priority: 0,
        sortTime: rec.expiresMs
      });
    } else {
      const daysLeft = Math.max(1, Math.ceil(msLeft / 86400000));
      const isSoon = daysLeft <= EXPIRING_SOON_DAYS;
      items.push({
        id: `plan:${isSoon ? 'expiring' : 'active'}:${rec.system}:${rec.plan}:${Math.floor(rec.expiresMs / 86400000)}`,
        category: isSoon ? 'expiring' : 'active',
        badge: isSoon ? t('သက်တမ်းနီး', 'Expiring Soon') : t('သက်တမ်းကျန်', 'Active'),
        badgeTone: isSoon ? 'warn' : 'good',
        title: isSoon
          ? t(`${planLabel} သက်တမ်းကုန်ရန် ${toMyDigits(daysLeft)} ရက်သာ ကျန်ပါတော့သည်`, `${planLabel} expires in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`)
          : t(`${planLabel} ဖွင့်ထားပါသည်`, `${planLabel} is Active`),
        body: t(
          `ကျန်ရှိသက်တမ်း ${toMyDigits(daysLeft)} ရက် · ${expiryDate} အထိ အသုံးပြုနိုင်ပါသည်။`,
          `${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining · Valid until ${expiryDate}.`
        ),
        actionTab: isSoon ? 'plans' : '',
        actionLabel: isSoon ? t('သက်တမ်းတိုးရန်', 'Renew Plan') : '',
        priority: isSoon ? 1 : 3,
        sortTime: rec.expiresMs
      });
    }
  }

  // 3. Kyat Wallet Balance Summary
  if (wallet && wallet.kyatBalance !== null && wallet.kyatBalance !== undefined) {
    const balanceText = formatKyat(wallet.kyatBalance, english);
    items.push({
      id: `wallet:balance:${wallet.kyatBalance}`,
      category: 'wallet',
      badge: t('ငွေဖြည့်စနစ်', 'Wallet'),
      badgeTone: 'primary',
      title: t(`လက်ကျန်ကျပ်ငွေ · ${balanceText}`, `Kyat Balance · ${balanceText}`),
      body: t(
        'လက်ကျန်ကျပ်ငွေဖြင့် အဆင့်မြင့်ဗေဒင်စနစ် Plan များကို တိုက်ရိုက်ဝယ်ယူနိုင်ပါသည်။',
        'Use your Kyat balance to purchase or renew advanced astrology plans directly.'
      ),
      actionTab: 'wallet',
      actionLabel: t('ငွေဖြည့်ရန်', 'Top Up'),
      priority: 4,
      sortTime: now - 2000,
      silentUnread: true
    });
  }

  // 4. Local Purchase / Top-Up / Key Activation History
  const log = loadBillingLog();
  for (const row of log) {
    const isTopup = row.type === 'topup';
    const isKey = row.type === 'key';
    items.push({
      id: row.id,
      category: row.type || 'purchase',
      badge: isTopup
        ? t('ငွေဖြည့်ပြီး', 'Top Up')
        : isKey
          ? t('Key ဖွင့်ပြီး', 'Key Activated')
          : t('ဝယ်ယူပြီး', 'Purchased'),
      badgeTone: isTopup ? 'primary' : 'good',
      title: english ? (row.titleEn || row.titleMm) : (row.titleMm || row.titleEn),
      body: english ? (row.bodyEn || row.bodyMm) : (row.bodyMm || row.bodyEn),
      actionTab: row.actionTab || '',
      actionLabel: row.actionTab === 'wallet'
        ? t('ငွေဖြည့်စနစ်ကြည့်ရန်', 'Open Wallet')
        : row.actionTab === 'plans'
          ? t('Plan များကြည့်ရန်', 'View Plans')
          : '',
      timestamp: fmtDateTime(row.createdAt, english),
      priority: 2,
      sortTime: Number(row.createdAt) || 0,
      isHistory: true
    });
  }

  const lesson=practice(now);
  if(readJson('astrok.practice.alerts',true) && lesson.hour>=7){
    const evening=lesson.hour>=20;
    items.push({
      id:'practice-'+lesson.day+(evening?'-pm':'-am'),
      badge:lesson.name, timestamp:lesson.day+(evening?' · 20:00':' · 07:00'),
      title:evening?t('အဖြေနဲ့ တွက်ချက်ပုံ','Explanation'):t('ယနေ့ လေ့ကျင့်ခန်း','Daily practice'),
      body:lesson.question+(evening?'\n\n'+lesson.answer:''),
      priority:1,sortTime:Date.parse(lesson.day+(evening?'T13:30:00Z':'T00:30:00Z')),
      actionTab:'community',actionLabel:t('ပညာရပ်ဝန်းသို့','Community')
    });
  }
  items.sort((a, b) => (a.priority - b.priority) || (b.sortTime - a.sortTime));
  return items;
}

export function getUnreadNotificationCount(wallet) {
  const seen = loadSeenIds();
  const items = buildPlanAndWalletItems(wallet, false);
  return items.filter(item => !item.silentUnread && !seen.has(item.id)).length;
}

export function markNotificationsRead(walletOrUserId) {
  const wallet = walletOrUserId && typeof walletOrUserId === 'object' ? walletOrUserId : null;
  const seen = loadSeenIds();
  const items = buildPlanAndWalletItems(wallet, false);
  for (const item of items) seen.add(item.id);
  saveSeenIds(seen);
}

export async function refreshUnreadNotifications(walletOrUserId) {
  const wallet = walletOrUserId && typeof walletOrUserId === 'object' ? walletOrUserId : null;
  return getUnreadNotificationCount(wallet);
}

export function renderNotificationsScreen(appHeader, english, wallet = null) {
  const t = (mm, en) => (english ? en : mm);
  const items = buildPlanAndWalletItems(wallet, english);
  const hasHistory = loadBillingLog().length > 0;

  return `
    ${appHeader(t('အသိပေးချက်များ', 'Notifications'), true)}
    <main class="ak-sys-main">
      ${practiceSettings(english)}
      <label class="ak-card"><input type="checkbox" id="practice-alerts" ${readJson('astrok.practice.alerts',true)?'checked':''}> ${t('App ထဲမှာ နေ့စဉ်လေ့ကျင့်ခန်း ပြရန်','Show daily practice in app notifications')}</label>
      <div class="ak-notif-toolbar">
        <p class="ak-notif-subtitle">${t('သတင်းအသစ်များ၊ Plan သက်တမ်းနှင့် ငွေပေးချေမှုမှတ်တမ်းများ', 'Updates, plan validity & wallet activity')}</p>
        <div class="ak-notif-toolbar-btns">
          ${hasHistory ? `<button type="button" id="notif-clear-history-btn" class="ak-chip">${t('မှတ်တမ်းရှင်းရန်', 'Clear log')}</button>` : ''}
          <button type="button" id="notif-refresh-btn" class="ak-chip">↻ ${t('ပြန်စစ်ရန်', 'Refresh')}</button>
        </div>
      </div>

      ${items.length === 0 ? `
        <section class="ak-card ak-notif-empty">
          <p style="margin:0 0 12px;color:var(--ak-secondary-ink)">${t('ဝယ်ယူထားသော Plan သို့မဟုတ် ငွေဖြည့်မှတ်တမ်း မရှိသေးပါ။', 'No active plans, purchases, or wallet activity yet.')}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ios-price-buy-btn" data-entry-tab="plans">${t('Plan များကြည့်ရန်', 'View Plans')}</button>
            <button type="button" class="ak-chip" data-entry-tab="wallet">${t('ငွေဖြည့်ရန်', 'Top Up')}</button>
          </div>
        </section>
      ` : `
        <div class="ak-section-stack">
          ${items.map(item => `
            <article class="ak-card ak-notif-card tone-${escHtml(item.badgeTone || 'primary')}">
              <div class="ak-notif-card-head">
                <span class="ak-notif-badge tone-${escHtml(item.badgeTone || 'primary')}">${escHtml(item.badge)}</span>
                ${item.timestamp ? `<small class="ak-notif-time">${escHtml(item.timestamp)}</small>` : ''}
              </div>
              <h3 class="ak-notif-title">${escHtml(item.title)}</h3>
              ${item.body ? `<p class="ak-reading-text ak-notif-body" style="white-space:pre-line">${escHtml(item.body)}</p>` : ''}
              ${item.actionTab && item.actionLabel ? `
                <button type="button" class="ios-price-buy-btn ak-notif-cta" data-entry-tab="${escHtml(item.actionTab)}">${escHtml(item.actionLabel)}</button>
              ` : ''}
            </article>
          `).join('')}
        </div>
      `}
    </main>
  `;
}

export function bindNotificationsScreen(rerender, wallet = null) {
  markNotificationsRead(wallet);

  document.querySelector('#practice-alerts')?.addEventListener('change',e=>{
    writeJson('astrok.practice.alerts',e.target.checked);
    rerender();
  });
  document.querySelector('#notif-refresh-btn')?.addEventListener('click', () => {
    markNotificationsRead(wallet);
    rerender();
  });

  document.querySelector('#notif-clear-history-btn')?.addEventListener('click', () => {
    writeJson(BILLING_LOG_KEY, []);
    rerender();
  });
}
