import { escHtml, toMyDigits } from './script-loader.js';
import { GYPSY_READINGS } from './gypsy-data.js';

const today = new Date();

const gypsyState = {
  day: '',
  month: '',
  year: '',
  targetYear: String(today.getFullYear()),
  birthdayPassed: false,
  autoDetected: true,
  resultTab: 0, // 0: Reading, 1: Calculation Diagram, 2: Tarquin Turning Years
  error: '',
  result: null
};

const SINGLE_DIGIT_MAP = {
  4: 40,
  5: 10,
  6: 12,
  7: 14,
  8: 16,
  9: 18
};

const OVERFLOW_MAP = {
  53: 35,
  54: 45,
  55: 10,
  56: 11,
  57: 12,
  58: 13,
  59: 14
};

function normalizeDigits(text) {
  const my = '၀၁၂၃၄၅၆၇၈၉';
  return String(text ?? '').trim().replace(/[၀-၉]/g, ch => String(my.indexOf(ch)));
}

function enteredNumber(text) {
  const norm = normalizeDigits(text);
  if (!/^\d+$/.test(norm)) return null;
  return Number(norm);
}

export function digitSum(value) {
  let sum = 0;
  for (const ch of String(Math.abs(Math.trunc(Number(value) || 0)))) {
    const code = ch.charCodeAt(0);
    if (code >= 48 && code <= 57) sum += code - 48;
  }
  return sum;
}

export function reduceSingleDigit(value) {
  let n = Math.abs(Math.trunc(Number(value) || 0));
  while (n > 9) n = digitSum(n);
  return n;
}

export function normalizeGypsyNumber(rawTotal) {
  const n = Math.trunc(Number(rawTotal) || 0);
  if (n >= 10 && n <= 52) {
    return { answer: n, rule: 'direct' };
  }
  if (SINGLE_DIGIT_MAP[n] !== undefined) {
    return { answer: SINGLE_DIGIT_MAP[n], rule: 'single_digit' };
  }
  if (OVERFLOW_MAP[n] !== undefined) {
    return { answer: OVERFLOW_MAP[n], rule: n <= 54 ? 'reverse' : 'digit_sum' };
  }
  if (n > 59) {
    const reduced = digitSum(n);
    return normalizeGypsyNumber(reduced);
  }
  return { answer: 10, rule: 'fallback' };
}

export function computeTarquinYears(birthYear, count = 14) {
  const y0 = enteredNumber(birthYear);
  if (!y0 || y0 < 1000 || y0 > 9999) return [];
  const years = [];
  let current = y0 + digitSum(y0);
  years.push({
    year: current,
    ageBefore: current - y0,
    ageAfter: current - y0 + 1
  });
  for (let i = 1; i < count; i++) {
    const lastTwo = current % 100;
    const step = reduceSingleDigit(lastTwo > 0 ? lastTwo : digitSum(current));
    current += step || 1;
    years.push({
      year: current,
      ageBefore: current - y0,
      ageAfter: current - y0 + 1
    });
  }
  return years;
}

export function computeGypsyChart({ day, month, year, targetYear, birthdayPassed = false }) {
  const d = enteredNumber(day);
  const m = enteredNumber(month);
  const y = enteredNumber(year);
  const ty = enteredNumber(targetYear);

  if (!d || !m || !y || d < 1 || d > 31 || m < 1 || m > 12 || y < 1800 || y > 2100) {
    throw new Error('မွေးရက်၊ လ၊ နှစ်ကို မှန်ကန်စွာ ထည့်ပါ။');
  }
  if (!ty || ty < 1800 || ty > 2200) {
    throw new Error('တွက်လိုသော နှစ်သက္ကရာဇ်ကို မှန်ကန်စွာ ထည့်ပါ။');
  }
  const checkDate = new Date(Date.UTC(y, m - 1, d));
  if (
    checkDate.getUTCFullYear() !== y ||
    checkDate.getUTCMonth() + 1 !== m ||
    checkDate.getUTCDate() !== d
  ) {
    throw new Error('မွေးသက္ကရာဇ် ရက်စွဲမမှန်ပါ။ ပြန်စစ်ပေးပါ။');
  }

  const baseDiff = ty - y;
  const age = birthdayPassed ? baseDiff + 1 : baseDiff;
  if (age < 1) {
    throw new Error('တွက်လိုသောနှစ်သည် မွေးနှစ်ထက် ကြီးရပါမည်။');
  }

  const A = reduceSingleDigit(age);
  const B = reduceSingleDigit(ty);
  const C = A + B;
  const D = d;
  const E = A + D;
  const rawTotal = C + E;
  const { answer, rule } = normalizeGypsyNumber(rawTotal);
  const reading = GYPSY_READINGS[answer];
  const tarquinYears = computeTarquinYears(y, 14);

  return {
    day: d,
    month: m,
    year: y,
    targetYear: ty,
    birthdayPassed: Boolean(birthdayPassed),
    age,
    A,
    B,
    C,
    D,
    E,
    rawTotal,
    answer,
    rule,
    converted: rawTotal !== answer,
    reading,
    tarquinYears,
    isTarquinYear: tarquinYears.some(item => item.year === ty)
  };
}

function fmtNum(val, english) {
  return english ? String(val) : toMyDigits(val);
}

function toneMeta(tone, english) {
  if (tone === 'good') {
    return {
      label: english ? 'Favorable' : 'ကံကောင်း / အားသာချိန်',
      bg: 'rgba(20, 148, 92, 0.14)',
      border: 'rgba(20, 148, 92, 0.35)',
      color: '#0e7a4b'
    };
  }
  if (tone === 'caution') {
    return {
      label: english ? 'High Caution' : 'အထူးသတိထားရန်',
      bg: 'rgba(196, 48, 48, 0.12)',
      border: 'rgba(196, 48, 48, 0.32)',
      color: '#a82222'
    };
  }
  return {
    label: english ? 'Mixed / Turning Point' : 'အပြောင်းအလဲ / သတိပြုရန်',
    bg: 'rgba(198, 134, 16, 0.14)',
    border: 'rgba(198, 134, 16, 0.38)',
    color: '#966104'
  };
}

function renderHeroBanner(english) {
  const t = (mm, en) => (english ? en : mm);
  const ringDigits = ['10', '17', '23', '27', '33', '36', '42', '45', '52'].map((label, idx) => {
    const angle = (idx * Math.PI * 2) / 9;
    const x = Math.round(42 * Math.cos(angle));
    const y = Math.round(42 * Math.sin(angle));
    return `<span style="transform:translate(${x}px,${y}px);font-size:10px">${fmtNum(label, english)}</span>`;
  }).join('');

  return `
    <section class="ios-num-hero-card">
      <div class="ios-num-orbit" aria-hidden="true">
        <div class="ios-num-ring outer"></div>
        <div class="ios-num-ring inner"></div>
        <div class="ios-num-center" style="font-size:13px">${fmtNum('10–52', english)}</div>
        ${ringDigits}
      </div>
      <div class="ios-num-hero-copy">
        <h2>${t('ဂျပ်ပစီဟောကိန်း', 'Gypsy Numerology')}</h2>
        <p>${t('မွေးသက္ကရာဇ်နှင့် တွက်လိုသောနှစ်အလိုက် ဂျပ်ပစီကိန်း (၁၀–၅၂) နှင့် တာကွင်စီ ဘဝအတက်အကျနှစ်များ', 'Instant Gypsy Numerology (10–52) & Tarquin life turning-point years')}</p>
      </div>
    </section>
  `;
}

function renderReadingCard(res, english) {
  const t = (mm, en) => (english ? en : mm);
  const r = res.reading;
  const badge = toneMeta(r.tone, english);
  const paragraphs = english ? r.readingEn : r.readingMm;
  const ageModeLabel = res.birthdayPassed
    ? t('မွေးလကျော်လွန်ပြီး', 'After birthday')
    : t('မွေးလမကျော်ခင်', 'Before birthday');

  return `
    <section class="ios-num-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px">
        <div style="display:flex;align-items:center;gap:12px">
          <div style="width:62px;height:62px;border-radius:18px;background:linear-gradient(135deg,#d8a84a,#9b6817);color:#fff;display:grid;place-items:center;font-size:26px;font-weight:800;box-shadow:0 8px 20px rgba(155,104,23,0.28);flex-shrink:0">
            ${escHtml(fmtNum(res.answer, english))}
          </div>
          <div>
            <div style="font-size:12px;color:#7a6340;font-weight:700;letter-spacing:0.3px">
              ${escHtml(fmtNum(res.targetYear, english))} ${t('ခုနှစ်', '')} · ${t('အသက်', 'Age')} ${escHtml(fmtNum(res.age, english))} ${t('နှစ်', '')} (${escHtml(ageModeLabel)})
            </div>
            <h3 class="ios-num-reading-title" style="margin:3px 0 0">${escHtml(english ? r.symbolEn : r.symbolMm)}</h3>
          </div>
        </div>
        <span style="padding:5px 11px;border-radius:999px;font-size:12px;font-weight:700;background:${badge.bg};border:1px solid ${badge.border};color:${badge.color}">
          ${escHtml(badge.label)}
        </span>
      </div>

      ${res.isTarquinYear ? `
        <div style="margin:0 0 12px;padding:9px 12px;border-radius:12px;background:rgba(214,153,31,0.12);border:1px solid rgba(214,153,31,0.35);font-size:13px;color:#7d5307;font-weight:600">
          ✦ ${t(`${fmtNum(res.targetYear, false)} ခုနှစ်သည် သင့်ဘဝ၏ တာကွင်စီ အပြောင်းအလဲနှစ်ထူးဖြစ်ပါသည်။`, `${res.targetYear} is one of your Tarquin turning-point years.`)}
        </div>
      ` : ''}

      <p style="margin:0 0 14px;padding:10px 13px;border-radius:12px;background:rgba(155,104,23,0.07);color:#4f3a18;font-size:14px;font-weight:700;line-height:1.55">
        ${escHtml(english ? r.taglineEn : r.taglineMm)}
      </p>

      <div class="ios-num-reading-body">
        ${paragraphs.map(p => `<p>${escHtml(p)}</p>`).join('')}
      </div>

      <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(155,104,23,0.16);display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between">
        <div style="display:flex;gap:6px">
          <button type="button" data-gypsy-shift="-1" class="ios-num-back-pill">← ${escHtml(fmtNum(res.targetYear - 1, english))}</button>
          <button type="button" data-gypsy-shift="1" class="ios-num-back-pill">${escHtml(fmtNum(res.targetYear + 1, english))} →</button>
        </div>
        <button type="button" id="gypsy-toggle-bday" class="ios-num-back-pill">
          ↻ ${res.birthdayPassed ? t('မွေးလမကျော်ခင် ကြည့်ရန်', 'Check before birthday') : t('မွေးလကျော်ပြီး ကြည့်ရန်', 'Check after birthday')}
        </button>
      </div>
    </section>
  `;
}

function renderDiagramCard(res, english) {
  const t = (mm, en) => (english ? en : mm);
  const convNote = !res.converted
    ? t(`F = ${fmtNum(res.rawTotal, false)} သည် ၁၀ မှ ၅၂ အတွင်းရှိသဖြင့် တိုက်ရိုက် အဖြေ ${fmtNum(res.answer, false)} ကို ယူပါသည်။`,
        `F = ${res.rawTotal} is already between 10 and 52, so ${res.answer} is used directly.`)
    : res.rule === 'single_digit'
      ? t(`F = ${fmtNum(res.rawTotal, false)} (တစ်လုံးကိန်း) ဖြစ်သဖြင့် ဂျပ်ပစီကိန်းပြောင်းဇယားအရ ${fmtNum(res.answer, false)} ဟု ယူပါသည်။`,
          `F = ${res.rawTotal} (single digit) maps to ${res.answer} by the Gypsy conversion rule.`)
      : res.rule === 'reverse'
        ? t(`F = ${fmtNum(res.rawTotal, false)} သည် ၅၂ ထက်ကျော်သဖြင့် ဂဏန်းပြောင်းပြန်လှန်၍ ${fmtNum(res.answer, false)} ဟု ယူပါသည်။`,
            `F = ${res.rawTotal} exceeds 52 and reverses digits to ${res.answer}.`)
        : t(`F = ${fmtNum(res.rawTotal, false)} သည် ၅၂ ထက်ကျော်သဖြင့် ဂဏန်းနှစ်လုံးပေါင်းကိန်းချိုး၍ ${fmtNum(res.answer, false)} ဟု ယူပါသည်။`,
            `F = ${res.rawTotal} exceeds 52 and reduces by digit sum to ${res.answer}.`);

  const stepBox = (code, label, val) => `
    <div style="padding:10px 12px;border-radius:14px;background:rgba(155,104,23,0.07);border:1px solid rgba(155,104,23,0.2);text-align:center">
      <div style="font-size:11px;font-weight:800;color:#9b6817;letter-spacing:0.5px">${escHtml(code)}</div>
      <div style="font-size:21px;font-weight:800;color:#2e220f;margin:2px 0">${escHtml(fmtNum(val, english))}</div>
      <div style="font-size:11.5px;color:#6e5a3b;line-height:1.35">${escHtml(label)}</div>
    </div>
  `;

  return `
    <section class="ios-num-card">
      <h3 class="ios-num-card-title">◈ ${t('ဂျပ်ပစီကိန်း တွက်ချက်ပုံ အဆင့်ဆင့်', 'Step-by-Step Calculation')}</h3>
      <p class="ios-num-card-sub">
        ${t('မွေးသက္ကရာဇ်', 'Birth date')}: ${escHtml(`${fmtNum(res.day, english)}/${fmtNum(res.month, english)}/${fmtNum(res.year, english)}`)} ·
        ${t('တွက်နှစ်', 'Target year')}: ${escHtml(fmtNum(res.targetYear, english))} ·
        ${t('အသက်', 'Age')}: ${escHtml(fmtNum(res.age, english))}
      </p>

      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:14px 0">
        ${stepBox('A', t('အသက်၏ တစ်လုံးကိန်း', 'Age single digit'), res.A)}
        ${stepBox('B', t('သက္ကရာဇ် တစ်လုံးကိန်း', 'Year single digit'), res.B)}
        ${stepBox('C = A + B', `${fmtNum(res.A, english)} + ${fmtNum(res.B, english)}`, res.C)}
        ${stepBox('D', t('မွေးရက်', 'Birth day'), res.D)}
        ${stepBox('E = A + D', `${fmtNum(res.A, english)} + ${fmtNum(res.D, english)}`, res.E)}
        ${stepBox('F = C + E', `${fmtNum(res.C, english)} + ${fmtNum(res.E, english)}`, res.rawTotal)}
      </div>

      <div class="ios-num-pill-row two" style="margin-top:12px">
        <div class="ios-num-gold-pill">
          <small>${t('စုစုပေါင်း (F)', 'Raw Total (F)')}</small>
          <strong>${escHtml(fmtNum(res.rawTotal, english))}</strong>
        </div>
        <div class="ios-num-gold-pill">
          <small>${t('ဂျပ်ပစီဟောကိန်းအဖြေ', 'Final Gypsy Number')}</small>
          <strong>${escHtml(fmtNum(res.answer, english))}</strong>
        </div>
      </div>

      <p style="margin:14px 0 0;font-size:13.5px;line-height:1.65;color:#524024">
        ${escHtml(convNote)}
      </p>
    </section>
  `;
}

function renderTarquinCard(res, english) {
  const t = (mm, en) => (english ? en : mm);
  return `
    <section class="ios-num-card">
      <h3 class="ios-num-card-title">✦ ${t('တာကွင်စီနည်း — ဘဝသံသရာ အတက်အကျနှစ်များ', 'Tarquin Method — Life Turning-Point Years')}</h3>
      <p class="ios-num-card-sub">
        ${t(`မွေးနှစ် ${fmtNum(res.year, false)} အတွက် ထူးခြားသော အပြောင်းအလဲဖြစ်မည့် နှစ်များ (နှစ်တစ်ခုချင်းစီကို နှိပ်၍ ဂျပ်ပစီဟောကိန်း တန်းကြည့်နိုင်ပါသည်)`,
            `Key turning-point years for birth year ${res.year}. Tap any year to open its Gypsy Numerology reading.`)}
      </p>

      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:9px;margin-top:14px">
        ${res.tarquinYears.map(item => {
          const active = item.year === res.targetYear;
          return `
            <button type="button" data-gypsy-year="${item.year}" style="padding:10px 8px;border-radius:14px;cursor:pointer;border:1px solid ${active ? '#c68d1f' : 'rgba(155,104,23,0.24)'};background:${active ? 'linear-gradient(135deg,#d8a84a,#a67019)' : 'rgba(155,104,23,0.06)'};color:${active ? '#fff' : '#352711'};text-align:center;transition:transform 0.12s">
              <div style="font-size:16px;font-weight:800">${escHtml(fmtNum(item.year, english))}</div>
              <div style="font-size:11px;opacity:${active ? '0.92' : '0.75'};margin-top:2px">${t('အသက်', 'Age')} ${escHtml(fmtNum(item.ageBefore, english))}</div>
            </button>
          `;
        }).join('')}
      </div>

      <p style="margin:14px 0 0;font-size:13px;line-height:1.65;color:#624d2c">
        ${t('တာကွင်စီနည်းက ဘဝအပြောင်းအလဲ ဖြစ်မည့်နှစ်များကို ညွှန်ပြပေးပြီး အကောင်းပြောင်းလား၊ အဆိုးပြောင်းလား သိလိုပါက အထက်ပါနှစ်တစ်ခုချင်းစီကို နှိပ်၍ ဂျပ်ပစီဟောကိန်းဖြင့် ချက်ချင်းစစ်ဆေးနိုင်ပါသည်။',
            'Tarquin years mark major turning points. Tap any year above to check whether that turning point is favorable or requires caution.')}
      </p>
    </section>
  `;
}

function renderGypsyResult(res, english) {
  const t = (mm, en) => (english ? en : mm);
  const tabs = [
    t('ဟောကိန်းအဖြေ', 'Prediction'),
    t('တွက်ချက်ပုံ', 'Calculation'),
    t('တာကွင်စီ အတက်အကျနှစ်များ', 'Tarquin Years')
  ];
  const activeIdx = Math.min(Math.max(0, gypsyState.resultTab), tabs.length - 1);

  let cardHtml = '';
  if (activeIdx === 0) cardHtml = renderReadingCard(res, english);
  else if (activeIdx === 1) cardHtml = renderDiagramCard(res, english);
  else cardHtml = renderTarquinCard(res, english);

  return `
    <div class="ios-num-result-topbar">
      <button type="button" id="gypsy-new-calc" class="ios-num-back-pill">← ${t('အသစ်ပြန်တွက်ရန်', 'New calculation')}</button>
      <span class="ios-num-count-tag">${t('ကိန်း', 'No.')} ${escHtml(fmtNum(res.answer, english))}</span>
    </div>
    <nav class="ios-num-result-tabs" aria-label="${t('ဂျပ်ပစီဟောကိန်း', 'Gypsy Readings')}">
      ${tabs.map((label, idx) => `
        <button type="button" data-gypsy-rtab="${idx}" class="${activeIdx === idx ? 'selected' : ''}">
          ${escHtml(label)}
        </button>
      `).join('')}
    </nav>
    ${cardHtml}
  `;
}

export function renderGypsyScreen(appHeader, english) {
  const t = (mm, en) => (english ? en : mm);
  const showingResult = Boolean(gypsyState.result);

  return `
    ${appHeader(t('ဂျပ်ပစီဟောကိန်း', 'Gypsy Numerology'), true)}
    <main class="ak-sys-main" style="padding-bottom:44px">
      ${showingResult ? renderGypsyResult(gypsyState.result, english) : `
        ${renderHeroBanner(english)}
        <form id="gypsy-form" class="ios-num-card">
          <h3 class="ios-num-card-title">✦ ${t('တွက်ချက်ရန် မွေးသက္ကရာဇ်ထည့်ပါ', 'Enter Birth Date & Target Year')}</h3>
          <div class="ak-form-row three">
            <label class="ios-num-field">
              <span>${t('မွေးရက်', 'Day')}</span>
              <input name="day" inputmode="numeric" value="${escHtml(gypsyState.day)}" placeholder="${t('၂၀', '20')}" required>
            </label>
            <label class="ios-num-field">
              <span>${t('မွေးလ', 'Month')}</span>
              <input name="month" inputmode="numeric" value="${escHtml(gypsyState.month)}" placeholder="${t('၁၁', '11')}" required>
            </label>
            <label class="ios-num-field">
              <span>${t('မွေးနှစ်', 'Year')}</span>
              <input name="year" inputmode="numeric" value="${escHtml(gypsyState.year)}" placeholder="${t('၁၉၉၀', '1990')}" required>
            </label>
          </div>

          <div class="ios-num-name-year-row" style="margin-top:10px">
            <label class="ios-num-field">
              <span>${t('တွက်လိုသောနှစ် (သက္ကရာဇ်)', 'Target Year')}</span>
              <input name="targetYear" inputmode="numeric" value="${escHtml(gypsyState.targetYear)}" placeholder="${today.getFullYear()}" required>
            </label>
            <div class="ios-num-field">
              <span>${t('အသက်ယူပုံ', 'Birthday Status')}</span>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:2px">
                <button type="button" data-gypsy-bday="before" style="min-height:42px;border-radius:11px;font-size:12.5px;font-weight:700;cursor:pointer;border:1px solid ${!gypsyState.birthdayPassed ? '#c68d1f' : 'rgba(155,104,23,0.22)'};background:${!gypsyState.birthdayPassed ? 'linear-gradient(135deg,#d8a84a,#a67019)' : 'rgba(155,104,23,0.06)'};color:${!gypsyState.birthdayPassed ? '#fff' : '#524024'}">
                  ${t('မွေးလမကျော်ခင်', 'Before')}
                </button>
                <button type="button" data-gypsy-bday="after" style="min-height:42px;border-radius:11px;font-size:12.5px;font-weight:700;cursor:pointer;border:1px solid ${gypsyState.birthdayPassed ? '#c68d1f' : 'rgba(155,104,23,0.22)'};background:${gypsyState.birthdayPassed ? 'linear-gradient(135deg,#d8a84a,#a67019)' : 'rgba(155,104,23,0.06)'};color:${gypsyState.birthdayPassed ? '#fff' : '#524024'}">
                  ${t('မွေးလကျော်ပြီး', 'After')}
                </button>
              </div>
            </div>
          </div>

          ${gypsyState.error ? `<p class="ios-notice-banner error" style="margin:10px 0">${escHtml(gypsyState.error)}</p>` : ''}

          <button type="submit" class="ios-num-calc-btn" style="margin-top:14px">
            ✦ ${t('ဂျပ်ပစီဟောကိန်းတွက်မည်', 'Calculate Gypsy Reading')}
          </button>
        </form>
      `}
    </main>
  `;
}

export function bindGypsyScreen(rerender) {
  document.querySelectorAll('[data-gypsy-bday]').forEach(btn => {
    btn.addEventListener('click', () => {
      const form = document.querySelector('#gypsy-form');
      if (form) {
        const fd = new FormData(form);
        gypsyState.day = String(fd.get('day') || '').trim();
        gypsyState.month = String(fd.get('month') || '').trim();
        gypsyState.year = String(fd.get('year') || '').trim();
        gypsyState.targetYear = String(fd.get('targetYear') || today.getFullYear()).trim();
      }
      gypsyState.birthdayPassed = btn.dataset.gypsyBday === 'after';
      gypsyState.autoDetected = false;
      rerender();
    });
  });

  document.querySelector('#gypsy-new-calc')?.addEventListener('click', () => {
    gypsyState.result = null;
    gypsyState.resultTab = 0;
    gypsyState.error = '';
    rerender();
  });

  document.querySelectorAll('[data-gypsy-rtab]').forEach(btn => {
    btn.addEventListener('click', () => {
      gypsyState.resultTab = Number(btn.dataset.gypsyRtab) || 0;
      rerender();
      requestAnimationFrame(() => {
        document.querySelector(`[data-gypsy-rtab="${gypsyState.resultTab}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
      });
    });
  });

  document.querySelectorAll('[data-gypsy-shift]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!gypsyState.result) return;
      const delta = Number(btn.dataset.gypsyShift) || 0;
      const nextYear = gypsyState.result.targetYear + delta;
      try {
        gypsyState.targetYear = String(nextYear);
        gypsyState.result = computeGypsyChart({
          day: gypsyState.result.day,
          month: gypsyState.result.month,
          year: gypsyState.result.year,
          targetYear: nextYear,
          birthdayPassed: gypsyState.result.birthdayPassed
        });
        gypsyState.error = '';
        rerender();
      } catch (err) {
        gypsyState.error = err?.message || '';
        rerender();
      }
    });
  });

  document.querySelector('#gypsy-toggle-bday')?.addEventListener('click', () => {
    if (!gypsyState.result) return;
    const nextPassed = !gypsyState.result.birthdayPassed;
    try {
      gypsyState.birthdayPassed = nextPassed;
      gypsyState.result = computeGypsyChart({
        day: gypsyState.result.day,
        month: gypsyState.result.month,
        year: gypsyState.result.year,
        targetYear: gypsyState.result.targetYear,
        birthdayPassed: nextPassed
      });
      rerender();
    } catch {}
  });

  document.querySelectorAll('[data-gypsy-year]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!gypsyState.result) return;
      const pickedYear = Number(btn.dataset.gypsyYear);
      try {
        gypsyState.targetYear = String(pickedYear);
        gypsyState.result = computeGypsyChart({
          day: gypsyState.result.day,
          month: gypsyState.result.month,
          year: gypsyState.result.year,
          targetYear: pickedYear,
          birthdayPassed: gypsyState.result.birthdayPassed
        });
        gypsyState.resultTab = 0;
        rerender();
      } catch {}
    });
  });

  document.querySelector('#gypsy-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    gypsyState.day = String(fd.get('day') || '').trim();
    gypsyState.month = String(fd.get('month') || '').trim();
    gypsyState.year = String(fd.get('year') || '').trim();
    gypsyState.targetYear = String(fd.get('targetYear') || today.getFullYear()).trim();
    gypsyState.error = '';

    // Auto-detect birthday passed when user didn't manually toggle and target year is current year
    if (gypsyState.autoDetected) {
      const d = enteredNumber(gypsyState.day);
      const m = enteredNumber(gypsyState.month);
      const ty = enteredNumber(gypsyState.targetYear);
      if (d && m && ty === today.getFullYear()) {
        const curM = today.getMonth() + 1;
        const curD = today.getDate();
        gypsyState.birthdayPassed = curM > m || (curM === m && curD >= d);
      }
    }

    try {
      gypsyState.result = computeGypsyChart({
        day: gypsyState.day,
        month: gypsyState.month,
        year: gypsyState.year,
        targetYear: gypsyState.targetYear,
        birthdayPassed: gypsyState.birthdayPassed
      });
      gypsyState.resultTab = 0;
    } catch (err) {
      gypsyState.error = err?.message || 'မွေးသက္ကရာဇ်ကို ပြန်စစ်ပါ။';
    }
    rerender();
  });
}
