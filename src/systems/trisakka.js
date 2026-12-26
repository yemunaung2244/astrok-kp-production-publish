import { triQuestions } from '../life-questions.js';
import { chargeReading, usageError } from '../offline/paid-usage.js';
import { currentWallet } from '../kp-access.js';
import { hasAndroidBridge, sharePdfViaAndroidBridge } from './play-mode.js';
import { offlineEdition } from '../offline/ui.js';
import { calculate, normalize, prepareTransitReader, SIGN_MM, LORDS } from '../kp-core.js';
import { renderKPChart, CHART_STYLES, CHART_THEMES } from '../chart-renderers.js';
import { dashaTimeline } from '../kp-dasha.js';
import { FAVORITE_CITIES, displayCity, searchCities, offsetForCity, loadCityCatalog } from '../city-catalog.js';
import { planetLabel } from '../locale.js';
import { loadClassicScript, escHtml } from './script-loader.js';
import { renderSystemPlansOnly, bindMultiSystemPlans, hasSystemPremiumAccess } from './plans-wallet.js';
import { trisakkaVargaLongitude, calculateTrisakkaFullBala, renderTrisakkaBalaPanel } from './trisakka-bala.js';

const TRI_SAVED_KEY = 'astrok.web.trisakka.saved.v1';
const TRI_STYLE_KEY = 'astrok.web.trisakka.style.v1';
const TRI_THEME_KEY = 'astrok.web.trisakka.theme.v1';
const AYANAMSA_OPTIONS = ['KP New', 'Lahiri (Vedic)', 'KP Old', 'Raman'];
const today = new Date();

function loadSavedTri() {
  try {
    const raw = JSON.parse(localStorage.getItem(TRI_SAVED_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}
function persistSavedTri(list) {
  try {
    localStorage.setItem(TRI_SAVED_KEY, JSON.stringify(list));
  } catch {}
}
function loadPref(key, fallback, allowed) {
  try {
    const val = localStorage.getItem(key);
    return val && allowed.includes(val) ? val : fallback;
  } catch { return fallback; }
}
function savePref(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}

// All 17 chart types matching iOS TrisakkaChartType
const TRISAKKA_TYPES = [
  ['rasi', 'ရာသီစက် (D1)', 'Rasi (D1)', 1],
  ['bhava', 'ဘာဝစက်', 'Bhava', null],
  ['hora', 'ဟောရတ်စက် (D2)', 'Hora (D2)', 2],
  ['drekkana', 'တြင်းစက် (D3)', 'Drekkana (D3)', 3],
  ['chaturthamsa', 'စတုသင်းစက် (D4)', 'Chaturthamsa (D4)', 4],
  ['saptamsa', 'သတ္တသင်းစက် (D7)', 'Saptamsa (D7)', 7],
  ['navamsa', 'နဝင်းစက် (D9)', 'Navamsa (D9)', 9],
  ['dasamsa', 'ဒဿသင်းစက် (D10)', 'Dasamsa (D10)', 10],
  ['dwadasamsa', 'ဒွါဒသင်းစက် (D12)', 'Dwadasamsa (D12)', 12],
  ['shodasamsa', 'သောဠသံသစက် (D16)', 'Shodasamsa (D16)', 16],
  ['vimsamsa', 'ဝိံသံသစက် (D20)', 'Vimsamsa (D20)', 20],
  ['chaturvimsamsa', 'စတုဝိံသံသစက် (D24)', 'Chaturvimsamsa (D24)', 24],
  ['nakshatramsa', 'နက္ခတြံသစက် (D27)', 'Nakshatramsa (D27)', 27],
  ['trimsamsa', 'တြိံသံသစက် (D30)', 'Trimsamsa (D30)', 30],
  ['khavedamsa', 'ခဝေဒံသစက် (D40)', 'Khavedamsa (D40)', 40],
  ['akshavedamsa', 'အက္ခဝေဒံသစက် (D45)', 'Akshavedamsa (D45)', 45],
  ['shashtiamsa', 'ရှဋ်ဌိအံသစက် (D60)', 'Shashtiamsa (D60)', 60]
];

const SECTIONS = [
  ['chart', 'ဇာတာ', 'Chart'],
  ['summary', 'အခြေခံ', 'Summary'],
  ['planets', 'ဂြိုဟ်', 'Planets'],
  ['cusps', 'ဘာဝ', 'Cusps'],
  ['navamsa', 'နဝင်း', 'Navamsa'],
  ['vargas', 'ဝဂ္ဂစက်များ', 'Divisional charts'],
  ['aspects', 'ဂြိုဟ်မြင်/ယှဉ်', 'Aspects'],
  ['grahaBala', 'ဂြဟဗလ', 'Graha Bala'],
  ['bhavaBala', 'ဘာဝဗလ', 'Bhava Bala'],
  ['dasha', 'ဒသာ', 'Dasha']
];

const triState = {
  view: 'entry', // 'entry' | 'saved' | 'city' | 'result' | 'readings'
  entryTab: 'calc', // 'calc' | 'plans'
  name: '',
  gender: 'male',
  day: String(today.getDate()),
  month: String(today.getMonth() + 1),
  year: String(today.getFullYear()),
  time: `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}:00`,
  ayanamsaIndex: 0,
  cityName: 'Yangon, Myanmar',
  lat: '16.8409',
  lon: '96.1735',
  tz: '6.5',
  cityQuery: '',
  cityCatalog: FAVORITE_CITIES,
  cityLoading: false,
  section: 'chart',
  vargaType: 'rasi',
  chartStyle: loadPref(TRI_STYLE_KEY, 'East Indian', CHART_STYLES),
  chartTheme: loadPref(TRI_THEME_KEY, 'Classic', CHART_THEMES),
  dashaPath: [],
  saved: loadSavedTri(),
  loading: false,
  transitResult: null,
  transitSummary: '',
  bala: null,
  readingsLoading: false,
  readings: null,
  readingError: false,
  readingRevision: 0,
  readingLanguage: null,
  ebook: null,
  ebookBusy: false,
  ebookError: false,
  selectedReadingId: null,
  saveNotice: '',
  error: '',
  result: null
};

// iOS TrisakkaCalculationEngine midpoint Bhava house mapping
function midpoint(from, to) {
  const start = normalize(from), end = normalize(to);
  return normalize(start + normalize(end - start) / 2);
}
function withinArc(val, start, end) {
  return start < end ? (val >= start && val < end) : (val >= start || val < end);
}
function bhavaHouseFor(lon, cusps) {
  const val = normalize(lon);
  const c = Array(13).fill(0);
  for (const cusp of cusps) {
    if (cusp.number >= 1 && cusp.number <= 12) c[cusp.number] = normalize(cusp.longitude);
  }
  for (let h = 1; h <= 12; h++) {
    const prev = h === 1 ? 12 : h - 1;
    const next = h === 12 ? 1 : h + 1;
    if (withinArc(val, midpoint(c[prev], c[h]), midpoint(c[h], c[next]))) return h;
  }
  return 1;
}

function buildTrisakkaChartData(r, typeId) {
  if (typeId === 'rasi') return r;
  if (typeId === 'bhava') {
    const c = Array(13).fill(0);
    for (const cusp of r.cusps) {
      if (cusp.number >= 1 && cusp.number <= 12) c[cusp.number] = normalize(cusp.longitude);
    }
    const planets = r.planets.map(p => {
      const h = bhavaHouseFor(p.longitude, r.cusps);
      const targetSign = Math.floor(c[h] / 30);
      return { ...p, longitude: normalize(targetSign * 30 + (normalize(p.longitude) % 30)) };
    });
    return { ...r, planets };
  }
  const spec = TRISAKKA_TYPES.find(t => t[0] === typeId);
  const factor = spec ? spec[3] : 1;
  const ascLon = trisakkaVargaLongitude(r.cusps[0].longitude, factor);
  const ascSign = Math.floor(ascLon / 30);
  const cusps = Array.from({ length: 12 }, (_, i) => ({
    ...r.cusps[i],
    number: i + 1,
    longitude: i === 0 ? ascLon : ((ascSign + i) % 12) * 30 + 15
  }));
  const planets = r.planets.map(p => ({
    ...p,
    longitude: trisakkaVargaLongitude(p.longitude, factor)
  }));
  return { ...r, cusps, planets };
}

function nakshatraNum(lon) {
  return Math.min(27, Math.floor(normalize(lon) / (360 / 27)) + 1);
}
function starLordOf(lon) {
  return LORDS[(nakshatraNum(lon) - 1) % 9];
}
function fmtDegShort(lon) {
  const v = normalize(lon);
  const sign = Math.floor(v / 30);
  const part = v % 30;
  let d = Math.floor(part), m = Math.round((part - d) * 60);
  if (m === 60) { d = (d + 1) % 30; m = 0; }
  return `${SIGN_MM[sign]} ${String(d).padStart(2, '0')}°${String(m).padStart(2, '0')}′`;
}
function birthSummaryOf(p) {
  const dd = String(p.day).padStart(2, '0');
  const mm = String(p.month).padStart(2, '0');
  const hh = String(p.hour).padStart(2, '0');
  const mi = String(p.min).padStart(2, '0');
  const sc = String(p.sec ?? '0').padStart(2, '0');
  return `${dd}/${mm}/${p.year}  ${hh}:${mi}:${sc}`;
}
function locationSummaryOf(p) {
  return `${p.cityName || ''} (${Number(p.lat).toFixed(4)}, ${Number(p.lon).toFixed(4)} · UTC+${p.tz})`;
}
function fmtDashaDate(iso) {
  const s = String(iso || '').slice(0, 10);
  const [y, m, d] = s.split('-');
  return y && m && d ? `${d}/${m}/${y}` : s;
}

function renderAndroidTable(title, headers, rows, accents = new Set()) {
  return `<div class="tri-table-card">
    <h3 class="tri-table-title">${escHtml(title)}</h3>
    <table class="tri-android-table">
      <thead><tr>${headers.map(h => `<th>${escHtml(h)}</th>`).join('')}</tr></thead>
      <tbody>
        ${rows.map((cells, rIdx) => `<tr class="${accents.has(rIdx) ? 'accent' : ''}">${cells.map(c => `<td>${escHtml(c).replace(/\n/g, '<br>')}</td>`).join('')}</tr>`).join('')}
      </tbody>
    </table>
  </div>`;
}

function renderTrisakkaChartCard(source, typeId, title, english) {
  const mapped = buildTrisakkaChartData(source, typeId);
  return `<div class="tri-chart-card">
    ${title ? `<h3 class="tri-chart-title">${escHtml(title)}</h3>` : ''}
    ${renderKPChart(mapped, triState.chartStyle, triState.chartTheme, 1, english, {
      showsFortuna: false,
      showHouseCusps: false,
      centerLabel: english ? 'Tri' : 'တြိစက္က'
    })}
  </div>`;
}

function getDashaListForPath(r) {
  if (triState.dashaPath.length) {
    const last = triState.dashaPath[triState.dashaPath.length - 1];
    return Array.isArray(last?.children) ? last.children : [];
  }
  return dashaTimeline(r.planets[1].longitude, r.utc);
}

export async function computeFullTrisakkaReadings(result, english, gender) {
  const [, transit] = await Promise.all([
    loadClassicScript('engines/TrisakkaAndroidReadings.js'), prepareTransitReader(result.profile),
  ]);
  const profile = result.profile;
  const previousTransit = window.astrokTransit;
  window.astrokTransit = transit;
  let readings;
  try {
    readings = window.runTrisakkaReadings({
      name: profile.name, english, male: gender !== 'female', now: Date.now(),
      day: Number(profile.day), month: Number(profile.month), year: Number(profile.year),
      hour: Number(profile.hour), minute: Number(profile.min), second: Number(profile.sec || 0),
      timezone: Number(profile.tz),
      planets: result.planets.slice(0, 9).map(planet => normalize(planet.longitude)),
      cusps: [0, ...result.cusps.map(cusp => normalize(cusp.longitude))],
    });
  } finally {
    window.astrokTransit = previousTransit;
  }
  if (!Array.isArray(readings) || readings.length !== 12 ||
      readings.some(category => !category.title?.trim() || !category.content?.trim())) {
    throw new Error('Incomplete Trisakka readings');
  }
  return [...readings,triQuestions(result,english)];
}

function clearTrisakkaEbook() {
  const book = triState.ebook;
  if (book) {
    URL.revokeObjectURL(book.url);
    book.pages.forEach(url => URL.revokeObjectURL(url));
  }
  triState.ebook = null;
  triState.ebookError = false;
}

async function exportTrisakkaEbook(rerender, english, category, author) {
  if (offlineEdition && !hasSystemPremiumAccess(currentWallet(), 'trisakka')) return;
  if (triState.ebookBusy || !triState.readings?.length) return;
  const result = triState.result;
  const readings = triState.readings;
  clearTrisakkaEbook();
  triState.ebookBusy = true;
  rerender();
  try {
    const { trisakkaEbookPDF } = await import('./trisakka-ebook.js');
    const data = await trisakkaEbookPDF(result, {
      english, author, readings, selectedCategory: category,
      transitResult: triState.transitResult || await calculate(currentTransitProfile(result, english)),
      bala: triState.bala,
    });
    if (result !== triState.result || readings !== triState.readings) return;
    const stem = String(result.profile.name || 'AstroK').replace(/[^\w\u1000-\u109f-]+/g, '_').slice(0, 60);
    triState.ebook = {
      data, filename: `${stem}_Trisakka_${category ? 'Chapter' : 'Ebook'}.pdf`,
      url: URL.createObjectURL(data),
      pages: data.previewPages.map(bytes => URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }))),
    };
  } catch (error) {
    console.warn('Trisakka Ebook failed', error);
    if (result === triState.result && readings === triState.readings) triState.ebookError = true;
  } finally {
    triState.ebookBusy = false;
    rerender();
  }
}

async function shareTrisakkaEbook(book) {
  if (hasAndroidBridge()) {
    await sharePdfViaAndroidBridge(book.data, book.filename);
    return;
  }
  const file = new File([book.data], book.filename, { type: 'application/pdf' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: book.filename }); return; }
    catch (error) { if (error?.name === 'AbortError') return; }
  }
  const link = document.createElement('a');
  link.href = book.url;
  link.download = book.filename;
  link.click();
}

function renderEntryView(english, wallet) {
  const t = (mm, en) => (english ? en : mm);
  const latSouth = String(triState.lat).trim().startsWith('-');
  const lonWest = String(triState.lon).trim().startsWith('-');
  return `
    <header class="ios-nav-bar tri-nav">
      <button type="button" class="tri-nav-btn" data-back aria-label="${t('နောက်သို့', 'Back')}">‹</button>
      <strong style="color:#115964">AstroK Pro · ${t('တြိစက္က', 'Trisakka')}</strong>
      <button type="button" class="tri-nav-icon-btn" id="tri-share-btn" aria-label="${t('ဇာတာအချက်အလက်မျှဝေရန်', 'Share chart details')}">⤴</button>
    </header>
    <main class="ak-sys-main tri-entry-main">
      ${triState.entryTab === 'plans' ? renderSystemPlansOnly('trisakka', english, wallet) : `
        <form id="tri-form" class="tri-ios-form">
          <div class="tri-ios-name-row">
            <input name="name" class="tri-ios-box" value="${escHtml(triState.name)}" placeholder="${t('အမည်ထည့်ပါ', 'Enter name')}" autocomplete="name">
            <button type="button" class="tri-ios-saved-btn" data-tri-open-saved aria-label="${t('သိမ်းထားသောဇာတာများ', 'Saved charts')}">📄</button>
          </div>

          <div class="tri-ios-date-row">
            <label class="tri-ios-date-card">
              <span>${t('ရက်', 'Day')}</span>
              <input name="day" inputmode="numeric" maxlength="2" value="${escHtml(triState.day)}" required>
            </label>
            <label class="tri-ios-date-card">
              <span>${t('လ', 'Month')}</span>
              <input name="month" inputmode="numeric" maxlength="2" value="${escHtml(triState.month)}" required>
            </label>
            <label class="tri-ios-date-card">
              <span>${t('နှစ်', 'Year')}</span>
              <input name="year" inputmode="numeric" maxlength="4" value="${escHtml(triState.year)}" required>
            </label>
          </div>

          <label class="tri-ios-time-card">
            <span>${t('အချိန်', 'Time')}</span>
            <input name="time" type="time" step="1" value="${escHtml(triState.time)}" required>
          </label>

          <div class="tri-ios-setting-row">
            <select name="ayanamsaIndex" class="tri-ios-ayanamsa" aria-label="${t('အယနအံသာ', 'Ayanamsa')}">
              ${AYANAMSA_OPTIONS.map((lbl, idx) => `<option value="${idx}" ${triState.ayanamsaIndex === idx ? 'selected' : ''}>${escHtml(lbl)}</option>`).join('')}
            </select>
            <button type="button" class="tri-ios-city-btn" id="tri-open-city-btn">
              <span class="tri-city-glass">🔍</span>
              <span class="tri-city-text">${escHtml(triState.cityName || t('တည်နေရာရှာရန်', 'Search location'))}</span>
              <span class="tri-city-chev">›</span>
            </button>
          </div>

          <div class="tri-ios-coord-row">
            <div class="tri-ios-coord-box">
              <input name="lat" inputmode="decimal" value="${escHtml(triState.lat)}" placeholder="Lat" aria-label="Latitude">
              <button type="button" class="tri-hemi-btn" data-tri-hemi="lat">${latSouth ? 'S' : 'N'}</button>
            </div>
            <div class="tri-ios-coord-box">
              <input name="lon" inputmode="decimal" value="${escHtml(triState.lon)}" placeholder="Long" aria-label="Longitude">
              <button type="button" class="tri-hemi-btn" data-tri-hemi="lon">${lonWest ? 'W' : 'E'}</button>
            </div>
            <div class="tri-ios-coord-box">
              <input name="tz" inputmode="decimal" value="${escHtml(triState.tz)}" placeholder="6.5" aria-label="Time Zone">
              <span class="tri-tz-tag">TZ</span>
            </div>
          </div>

          ${triState.error ? `<p class="form-error">${escHtml(triState.error)}</p>` : ''}

          <button type="submit" class="tri-ios-submit" ${triState.loading ? 'disabled' : ''}>
            ${triState.loading ? t('တြိစက္ကနှင့် ဝဂ္ဂစက်များတွက်နေပါသည်…', 'Calculating Trisakka…') : t('တြိစက္ကဇာတာတွက်မည်', 'CALCULATE TRISAKKA')}
          </button>
        </form>
      `}
    </main>

    <nav class="tri-floating-tabs" aria-label="Trisakka Entry">
      <button type="button" data-tri-entry="calc" class="${triState.entryTab === 'calc' ? 'selected' : ''}">
        <span class="tri-ft-well">▦</span>
        <span class="tri-ft-lbl">${t('တွက်ရန်', 'Calculate')}</span>
        <span class="tri-ft-pill" aria-hidden="true"></span>
      </button>
      <button type="button" data-tri-entry="plans" class="${triState.entryTab === 'plans' ? 'selected' : ''}">
        <span class="tri-ft-well">✓</span>
        <span class="tri-ft-lbl">${t('အသုံးပြုခွင့်', 'Access')}</span>
        <span class="tri-ft-pill" aria-hidden="true"></span>
      </button>
    </nav>
  `;
}

function renderCityPickerView(english) {
  const t = (mm, en) => (english ? en : mm);
  const matches = searchCities(triState.cityCatalog, triState.cityQuery, 80);
  return `
    <header class="ios-nav-bar tri-nav">
      <button type="button" class="tri-nav-btn" data-tri-nav="entry" aria-label="${t('နောက်သို့', 'Back')}">‹</button>
      <strong>${t('မွေးဖွားရာမြို့', 'Birth city')}</strong>
      <span style="width:36px"></span>
    </header>
    <main class="ak-sys-main tri-main">
      <div class="tri-city-search-bar">
        <span>🔍</span>
        <input id="tri-city-query" type="search" value="${escHtml(triState.cityQuery)}" placeholder="${t('မြို့ သို့မဟုတ် နိုင်ငံရှာရန်', 'Search city or country')}" autocomplete="off">
      </div>
      ${triState.cityLoading ? `<p class="tri-pick-hint">${t('မြို့စာရင်း ဖတ်နေပါသည်…', 'Loading city catalog…')}</p>` : ''}
      <div class="tri-city-list">
        ${matches.map((c, idx) => `<button type="button" class="tri-city-item" data-tri-pick-city="${idx}">
          <strong>${escHtml(displayCity(c))}</strong>
          <small>${Number(c.lat).toFixed(4)}, ${Number(c.lon).toFixed(4)} · UTC${Number(c.tz) >= 0 ? '+' : ''}${c.tz}</small>
        </button>`).join('')}
      </div>
    </main>
  `;
}

function renderSavedView(english) {
  const t = (mm, en) => (english ? en : mm);
  return `
    <header class="ios-nav-bar tri-nav">
      <button type="button" class="tri-nav-btn" data-tri-nav="entry" aria-label="${t('နောက်သို့', 'Back')}">‹</button>
      <strong>${t('သိမ်းထားသောတြိစက္ကဇာတာများ', 'Saved Trisakka Charts')}</strong>
      <button type="button" class="tri-nav-icon-btn" data-tri-nav="entry" aria-label="${t('ဇာတာအသစ်', 'New chart')}">+</button>
    </header>
    <main class="ak-sys-main tri-main">
      ${triState.saved.length ? `<div class="tri-saved-list">
        ${triState.saved.map((item, idx) => {
          const fallbackCity = FAVORITE_CITIES[item.cityIndex || 0] || FAVORITE_CITIES[0];
          const cityLabel = item.cityName || displayCity(fallbackCity);
          const initial = (item.name || 'T').trim().charAt(0).toUpperCase();
          return `<div class="tri-saved-row">
            <button type="button" class="tri-saved-open" data-open-tri-saved="${idx}">
              <span class="tri-saved-avatar">${escHtml(initial)}</span>
              <span class="tri-saved-meta">
                <strong>${escHtml(item.name)}</strong>
                <small>${escHtml(String(item.day).padStart(2, '0'))}/${escHtml(String(item.month).padStart(2, '0'))}/${escHtml(item.year)} · ${escHtml(item.time)}</small>
                <em>${escHtml(cityLabel)}</em>
              </span>
            </button>
            <button type="button" class="tri-saved-del" data-del-tri-saved="${idx}" aria-label="${t('ဖျက်မည်', 'Delete')}">×</button>
          </div>`;
        }).join('')}
      </div>` : `<div class="ak-card tri-empty-saved">
        <h3>${t('သိမ်းထားသောတြိစက္ကဇာတာ မရှိသေးပါ', 'No saved Trisakka charts yet')}</h3>
        <p>${t('သိမ်းထားသော တြိစက္ကဇာတာများကို ဒီနေရာမှာ ပြန်ကြည့်နိုင်ပါတယ်။', 'Your saved Trisakka charts will appear here.')}</p>
      </div>`}
    </main>
  `;
}

function renderResultSection(r, english) {
  const t = (mm, en) => (english ? en : mm);
  const p = r.profile;

  if (triState.section === 'chart') {
    return `
      <div class="tri-info-banner">
        <strong>${escHtml(p.name || 'Trisakka')}</strong>
        <span>${escHtml(birthSummaryOf(p))}</span>
        <span>${escHtml(locationSummaryOf(p))}</span>
      </div>
      <div class="tri-picker-row">
        <select id="tri-chart-style" aria-label="Chart Style">
          ${CHART_STYLES.map(st => `<option value="${escHtml(st)}" ${triState.chartStyle === st ? 'selected' : ''}>${escHtml(st)}</option>`).join('')}
        </select>
        <select id="tri-chart-theme" aria-label="Color Theme">
          ${CHART_THEMES.map(th => `<option value="${escHtml(th)}" ${triState.chartTheme === th ? 'selected' : ''}>${escHtml(th)}</option>`).join('')}
        </select>
      </div>
      ${renderTrisakkaChartCard(r, 'rasi', t('ရာသီစက်', 'Rasi'), english)}
      ${renderTrisakkaChartCard(r, 'navamsa', t('နဝင်းစက်', 'Navamsa'), english)}
      ${renderTrisakkaChartCard(r, 'bhava', t('ဘာဝစက်', 'Bhava'), english)}
      ${triState.transitResult ? `
        ${renderTrisakkaChartCard(triState.transitResult, 'rasi', t('ကောဇာဇာတာ', 'Transit'), english)}
        <p class="tri-transit-caption">${escHtml(triState.transitSummary)}</p>
      ` : `<div class="tri-chart-card" style="text-align:center;padding:18px;color:var(--ak-secondary-ink)">${t('ကောဇာတွက်နေပါသည်…', 'Calculating transit…')}</div>`}
    `;
  }

  if (triState.section === 'summary') {
    const asc = r.cusps[0];
    const moon = r.planets[1];
    const firstDasha = r.dasha?.[0];
    const rows = [
      [t('ဇာတာရှင်', 'Name'), p.name || '—'],
      [t('မြို့', 'City'), p.cityName || '—'],
      [t('ရက်စွဲနှင့်အချိန်', 'Date and time'), birthSummaryOf(p)],
      [t('တည်နေရာ', 'Location'), locationSummaryOf(p)],
      [t('အယနအံသာ', 'Ayanamsa'), `${Number(r.ayanamsa).toFixed(4)}°`],
      [t('လဂ်', 'Ascendant'), fmtDegShort(asc.longitude)],
      [t('စန်း', 'Moon'), fmtDegShort(moon.longitude)],
      [t('မွေးနက္ခတ်', 'Birth star'), `${nakshatraNum(moon.longitude)} · ${moon.lords.starLord}`]
    ];
    if (firstDasha) {
      rows.push([t('ဒသာလက်ကျန်', 'Dasha balance'), `${planetLabel(firstDasha.lord, english)} · ${Number(firstDasha.years).toFixed(2)}`]);
    }
    return renderAndroidTable(
      t('အခြေခံအချက်အလက်', 'Birth Summary'),
      [t('အမျိုးအစား', 'Item'), t('အချက်အလက်များ', 'Data')],
      rows,
      new Set([5, 6])
    );
  }

  if (triState.section === 'planets') {
    const lordsText = l => `${t('နက္ခတ်သခင်', 'Star lord')} ${l.starLord}\n${t('ဘုတ္တိ', 'Sub')} ${l.subLord}\n${t('ဝိဘုတ္တိ', 'Sub-sub')} ${l.subSubLord}`;
    const rows = r.planets.map(pl => {
      const navSign = SIGN_MM[Math.floor(trisakkaVargaLongitude(pl.longitude, 9) / 30)];
      const h = bhavaHouseFor(pl.longitude, r.cusps);
      return [
        planetLabel(pl.name, english),
        `${fmtDegShort(pl.longitude)}${pl.speed < 0 ? ' R' : ''}\n${t('နက္ခတ်', 'Star')} ${nakshatraNum(pl.longitude)}\n${t('နဝင်း', 'Navamsa')} ${navSign} / ${t('ဘာဝ', 'House')} ${h}${english ? '' : ' တန့်'}`,
        lordsText(pl.lords)
      ];
    });
    return renderAndroidTable(
      t('ဂြိုဟ်တည်ရာဇယား', 'Planet Positions'),
      [t('ဂြိုဟ်', 'Planet'), t('တည်ရာ', 'Position'), t('အသေးစိတ်', 'KP Lords')],
      rows,
      new Set([1])
    );
  }

  if (triState.section === 'cusps') {
    const lordsText = l => `${t('နက္ခတ်သခင်', 'Star lord')} ${l.starLord}\n${t('ဘုတ္တိ', 'Sub')} ${l.subLord}\n${t('ဝိဘုတ္တိ', 'Sub-sub')} ${l.subSubLord}`;
    const rows = [...r.cusps].sort((a, b) => a.number - b.number).map(c => [
      String(c.number),
      `${fmtDegShort(c.longitude)}\n${t('နက္ခတ်', 'Star')} ${nakshatraNum(c.longitude)}`,
      lordsText(c.lords)
    ]);
    return renderAndroidTable(
      t('ဘာဝတည်ရာဇယား', 'House Cusps'),
      [t('ဘာဝ', 'House'), t('တည်ရာ', 'Position'), t('အသေးစိတ်', 'KP Lords')],
      rows,
      new Set([0])
    );
  }

  if (triState.section === 'navamsa') {
    const ascNav = trisakkaVargaLongitude(r.cusps[0].longitude, 9);
    const items = [[t('လဂ်', 'Ascendant'), ascNav], ...r.planets.map(pl => [planetLabel(pl.name, english), trisakkaVargaLongitude(pl.longitude, 9)])];
    const rows = items.map(([nm, lon]) => [
      nm,
      `${fmtDegShort(lon)}\n${nakshatraNum(lon)}`,
      starLordOf(lon)
    ]);
    return renderAndroidTable(
      t('နဝင်းတည်ရာဇယား', 'Navamsa Positions'),
      [t('အမည်', 'Body'), t('နဝင်းတည်ရာ', 'Navamsa Position'), t('နက္ခတ်သခင်', 'Star Lord')],
      rows,
      new Set([0, 2])
    );
  }

  if (triState.section === 'vargas') {
    return `
      <select id="tri-varga-select" class="tri-varga-select" aria-label="${t('ဝဂ္ဂစက်', 'Divisional chart')}">
        ${TRISAKKA_TYPES.map(([id, mm, en]) => `<option value="${id}" ${triState.vargaType === id ? 'selected' : ''}>${escHtml(english ? en : mm)}</option>`).join('')}
      </select>
      ${renderTrisakkaChartCard(r, triState.vargaType, '', english)}
    `;
  }

  if (triState.section === 'aspects') {
    const aspectsOf = idx => (idx === 2 ? [4, 7, 8] : idx === 4 ? [5, 7, 9] : idx === 6 ? [3, 7, 10] : [7]);
    const signIdxOf = lon => Math.floor(normalize(lon) / 30);
    const ascSign = signIdxOf(r.cusps[0].longitude);
    const rows1 = r.planets.map(pl => {
      const pSign = signIdxOf(pl.longitude);
      const conj = r.planets.filter(o => o.index !== pl.index && signIdxOf(o.longitude) === pSign).map(o => planetLabel(o.name, english));
      const seen = r.planets.filter(o => o.index !== pl.index).map(o => {
        const h = ((signIdxOf(o.longitude) - pSign + 12) % 12) + 1;
        return aspectsOf(pl.index).includes(h) ? `${planetLabel(o.name, english)} (${h})` : null;
      }).filter(Boolean);
      return [planetLabel(pl.name, english), seen.length ? seen.join(', ') : '—', conj.length ? conj.join(', ') : '—'];
    });
    const rows2 = r.planets.map(pl => {
      const pSign = signIdxOf(pl.longitude);
      const houses = aspectsOf(pl.index).map(a => `${((pSign + a - 1 - ascSign + 12) % 12) + 1} (${a})`);
      return [planetLabel(pl.name, english), houses.join(', ')];
    });
    return `
      ${renderAndroidTable(
        t('ဂြိုဟ်မြင် ဂြိုဟ်ယှဉ်', 'Planetary Aspects and Conjunctions'),
        [t('ဂြိုဟ်', 'Planet'), t('မြင်သောဂြိုဟ်', 'Aspects'), t('ယှဉ်သောဂြိုဟ်', 'Conjunctions')],
        rows1,
        new Set([1])
      )}
      ${renderAndroidTable(
        t('ဂြိုဟ်မှ ဘာဝများသို့ အမြင်', 'Planets aspecting Houses'),
        [t('ဂြိုဟ်', 'Planet'), t('မြင်သောဘာဝများ', 'Aspected Houses')],
        rows2,
        new Set([1])
      )}
    `;
  }

  if (triState.section === 'grahaBala') {
    return renderTrisakkaBalaPanel(r, triState.bala, false, english);
  }

  if (triState.section === 'bhavaBala') {
    return renderTrisakkaBalaPanel(r, triState.bala, true, english);
  }

  const now = Date.now();
  const levelTitles = english
    ? ['Maha Dasa', 'Buti', 'Andra Dasa', 'Pyantantra Dasa']
    : ['မဟာဒသာ', 'ဘုတ္တိဒသာ', 'အန္တရဒသာ', 'ပြတ္တန္တရဒသာ'];
  const level = triState.dashaPath.length;
  const periods = getDashaListForPath(r);
  const prefix = triState.dashaPath.map(item => planetLabel(item.lord, english)).join(' - ');
  return `<div class="tri-dasha-wrap">
    <h3 class="tri-dasha-heading">${t('ဝိံသောတ္တရီ ဒသာစနစ်', 'Vimshottari Dasha')}</h3>
    <div class="tri-dasha-box">
      <table class="tri-dasha-table">
        <thead>
          <tr>
            <th>${escHtml(levelTitles[level] || levelTitles[0])}</th>
            <th>${t('ဒသာအစ', 'Start')}</th>
            <th>${t('ဒသာအဆုံး', 'End')}</th>
          </tr>
        </thead>
        <tbody>
          ${periods.map((period, idx) => {
            const active = Date.parse(period.start) <= now && now < Date.parse(period.end);
            const lbl = prefix ? `${prefix} - ${planetLabel(period.lord, english)}` : planetLabel(period.lord, english);
            return `<tr class="${active ? 'active' : ''}${level < 3 ? ' clickable' : ''}" data-tri-dasha-idx="${idx}">
              <td>${escHtml(lbl)}</td>
              <td>${escHtml(fmtDashaDate(period.start))}</td>
              <td>${escHtml(fmtDashaDate(period.end))}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
      ${level > 0 ? `<button type="button" id="tri-dasha-back" class="tri-dasha-back-btn">&lt;&lt; ${english ? `Back to ${levelTitles[level - 1]}` : `${levelTitles[level - 1]}သို့ ပြန်သွားရန်`}</button>` : ''}
    </div>
  </div>`;
}

function renderResultView(english) {
  const t = (mm, en) => (english ? en : mm);
  const r = triState.result;
  if (!r) return '';
  return `
    <header class="ios-nav-bar tri-nav">
      <button type="button" class="tri-nav-btn" data-tri-nav="entry" aria-label="${t('နောက်သို့', 'Back')}">‹</button>
      <strong>${t('တြိစက္ကဇာတာရလဒ်', 'Trisakka Result')}</strong>
      <div class="tri-nav-actions">
        <button type="button" class="tri-nav-icon-btn" data-tri-open-saved aria-label="${t('သိမ်းထားသောတြိစက္ကဇာတာများ', 'Saved charts')}">📂</button>
        <button type="button" class="tri-nav-icon-btn" id="tri-save-btn" aria-label="${t('တြိစက္ကဇာတာသိမ်းရန်', 'Save chart')}">💾</button>
      </div>
    </header>
    <nav class="tri-section-tabs" aria-label="Trisakka Sections">
      ${SECTIONS.map(([id, mm, en]) => `<button type="button" data-tri-section="${id}" class="${triState.section === id ? 'selected' : ''}">${escHtml(english ? en : mm)}</button>`).join('')}
    </nav>
    <main class="ak-sys-main tri-result-main">
      ${triState.saveNotice ? `<div class="ios-notice-banner info">${escHtml(triState.saveNotice)}</div>` : ''}
      <div class="ak-section-stack">${renderResultSection(r, english)}</div>
    </main>
    <div class="tri-bottom-cta-bar">
      <button type="button" id="tri-open-readings-btn" class="tri-bottom-cta-btn">✦ ${t('ဟောစာတမ်းကြည့်ရန်', 'View Trisakka Readings')}</button>
    </div>
  `;
}

const paidTrisakkaReadings = new WeakMap();
function hasPaidTrisakkaReading(category, chart=triState.result, gender=triState.gender) {
  return paidTrisakkaReadings.get(chart)?.has(`${gender}:${category}`) === true;
}
function renderReadingsView(english, premium) {
  const t = (mm, en) => (english ? en : mm);
  const r = triState.result;
  if (!r) return '';
  const p = r.profile;
  const cats = triState.readings || [];
  const activeCat = cats.find(c => c.id === triState.selectedReadingId && (premium || hasPaidTrisakkaReading(c.id))) || null;
  return `
    <header class="ios-nav-bar tri-nav">
      <button type="button" class="tri-nav-btn" data-tri-nav="result" aria-label="${t('နောက်သို့', 'Back')}">‹</button>
      <strong>${t('တြိစက္ကဟောစာတမ်းများ', 'Trisakka Readings')}</strong>
      <span style="width:36px"></span>
    </header>
    <main class="ak-sys-main tri-main">
      <div class="tri-readings-header">
        <h3>${escHtml(p.name || 'Trisakka')}</h3>
        <p>${escHtml(birthSummaryOf(p))}</p>
        <small>${escHtml(locationSummaryOf(p))}</small>
      </div>
      <div class="ios-seg-tabs tri-gender-seg">
        <button type="button" data-tri-gender="male" class="${triState.gender === 'male' ? 'selected' : ''}">${t('ကျား', 'Male')}</button>
        <button type="button" data-tri-gender="female" class="${triState.gender === 'female' ? 'selected' : ''}">${t('မ', 'Female')}</button>
      </div>
      ${triState.readingError ? `<div class="ak-card" role="alert">
        <p>${t('တြိစက္ကအဟော တွက်လို့မရသေးပါ။', 'Could not calculate Trisakka readings.')}</p>
        <button type="button" id="tri-reading-retry" class="ios-soft-action-btn">${t('ထပ်တွက်မည်', 'Retry')}</button>
      </div>` : triState.readingsLoading ? `<div class="ak-card" style="text-align:center;padding:28px;color:var(--ak-secondary-ink)">${t('အဟောများနှင့် ဒသာ–ကောဇာကာလများ တွက်ချက်နေပါသည်…', 'Calculating readings and transit periods…')}</div>` : `
        <div class="tri-cat-grid">
          ${cats.map(c => `<button type="button" data-tri-cat="${c.id}" class="tri-cat-btn ${triState.selectedReadingId === c.id ? 'selected' : ''}">${escHtml(c.title)}${premium || hasPaidTrisakkaReading(c.id) ? '' : t(' · ၁၀၀ ကျပ်',' · 100 MMK')}</button>`).join('')}
        </div>
        ${activeCat ? `<article class="tri-reading-article">
          <h3>${escHtml(activeCat.title)}</h3>
          ${activeCat.subtitle ? `<p class="tri-reading-sub">${escHtml(activeCat.subtitle)}</p>` : ''}
          <div class="tri-reading-body">${escHtml(activeCat.content).replace(/\n/g, '<br>')}</div>
        </article>` : `<p class="tri-pick-hint">${t('ဖတ်ရှုလိုသော အဟောအမျိုးအစားကို အပေါ်တွင် ရွေးချယ်ပါ။', 'Choose a reading category above.')}</p>`}
      `}
      ${triState.usageError ? `<p class="form-error" role="alert">${escHtml(triState.usageError)}</p>` : ''}
      ${premium && cats.length ? `<div class="ios-ebook-card">
        <button type="button" id="tri-ebook-export-btn" class="tri-ebook-btn" ${triState.ebookBusy ? 'disabled' : ''}>
          ${t('ကဏ္ဍစုံ Ebook ထုတ်ရန်', 'Export complete Ebook')}
        </button>
        ${activeCat ? `<button type="button" id="tri-ebook-chapter-btn" class="ios-soft-action-btn" ${triState.ebookBusy ? 'disabled' : ''}>
          ${t('ရွေးထားသောကဏ္ဍ Ebook ထုတ်ရန်', 'Export selected chapter')}
        </button>` : ''}
        ${triState.ebookBusy ? `<p role="status">${t('Ebook ပြင်ဆင်နေပါသည်…', 'Preparing Ebook…')}</p>` : ''}
        ${triState.ebookError ? `<p class="form-error" role="alert">${t('Ebook ထုတ်ယူရန် သို့မဟုတ် မျှဝေရန် မအောင်မြင်သေးပါ။', 'Could not export or share the Ebook.')}</p>` : ''}
        ${triState.ebook ? `<button type="button" class="ios-soft-action-btn" id="tri-ebook-read-btn">${t('Ebook ဖတ်ရန်', 'Read Ebook')}</button>
          <button type="button" class="ios-soft-action-btn" id="tri-ebook-share-btn">${t('Ebook သိမ်းရန် / မျှဝေရန်', 'Save / Share Ebook')}</button>` : ''}
      </div>` : ''}
      ${premium && triState.ebook ? `<dialog id="tri-ebook-preview" class="tri-ebook-preview" aria-label="Trisakka Ebook">
        <form method="dialog"><button class="ios-soft-action-btn">${t('ပိတ်ရန်', 'Close')}</button></form>
        ${triState.ebook.pages.map((url, index) => `<img src="${escHtml(url)}" alt="${t('စာမျက်နှာ', 'Page')} ${index + 1}" loading="lazy">`).join('')}
      </dialog>` : ''}
    </main>
  `;
}

export function renderTrisakkaScreen(appHeader, english, wallet) {
  if (triState.view === 'city') return renderCityPickerView(english);
  if (triState.view === 'saved') return renderSavedView(english);
  if (triState.view === 'result' && triState.result) return renderResultView(english);
  if (triState.view === 'readings' && triState.result) {
    return renderReadingsView(english, !offlineEdition || hasSystemPremiumAccess(wallet, 'trisakka'));
  }
  return renderEntryView(english, wallet);
}

function goView(next, rerender) {
  triState.view = next;
  triState.saveNotice = '';
  rerender();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

async function runTrisakkaCalculation(rerender, english) {
  const parts = String(triState.time || '12:00:00').split(':');
  const hour = parts[0] || '12', min = parts[1] || '0', sec = parts[2] || '0';
  triState.loading = true;
  triState.error = '';
  triState.saveNotice = '';
  triState.readingRevision++;
  triState.readingsLoading = false;
  triState.readingError = false;
  triState.readings = null;
  clearTrisakkaEbook();
  triState.selectedReadingId = null;
  triState.dashaPath = [];
  triState.transitResult = null;
  triState.section = 'chart';
  rerender();
  try {
    const res = await calculate({
      name: triState.name.trim() || 'Trisakka',
      year: triState.year, month: triState.month, day: triState.day,
      hour, min, sec,
      lat: String(triState.lat), lon: String(triState.lon), tz: String(triState.tz),
      cityName: triState.cityName,
      ayanamsaIndex: Number(triState.ayanamsaIndex) || 0,
      isHorary: false, isTSPHorary: false
    });
    triState.result = res;
    triState.bala = calculateTrisakkaFullBala(res);
    triState.view = 'result';
    saveCurrentEntry();
    void loadTransitFor(res, rerender, english);
  } catch (err) {
    triState.error = err?.message || 'Calculation failed';
  } finally {
    triState.loading = false;
    rerender();
    if (triState.view === 'result') window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function saveCurrentEntry() {
  const entry = {
    name: triState.name.trim() || `${triState.day}/${triState.month}/${triState.year}`,
    gender: triState.gender,
    day: triState.day,
    month: triState.month,
    year: triState.year,
    time: triState.time,
    ayanamsaIndex: triState.ayanamsaIndex,
    cityName: triState.cityName,
    lat: triState.lat,
    lon: triState.lon,
    tz: triState.tz
  };
  if (!triState.saved.some(x => x.day === entry.day && x.month === entry.month && x.year === entry.year && x.time === entry.time && x.name === entry.name)) {
    triState.saved.unshift(entry);
    persistSavedTri(triState.saved);
  }
}

function currentTransitProfile(natalResult, english) {
  const p = natalResult.profile;
  const tz = Number(p.tz ?? 6.5);
  const local = new Date(Date.now() + tz * 3600000);
  return {
    name: english ? 'Transit' : 'ကောဇာ',
    year: String(local.getUTCFullYear()),
    month: String(local.getUTCMonth() + 1),
    day: String(local.getUTCDate()),
    hour: String(local.getUTCHours()),
    min: String(local.getUTCMinutes()),
    sec: String(local.getUTCSeconds()),
    lat: p.lat, lon: p.lon, tz: p.tz,
    cityName: p.cityName,
    ayanamsaIndex: p.ayanamsaIndex ?? 0,
    isHorary: false, isTSPHorary: false
  };
}

async function loadTransitFor(natalResult, rerender, english) {
  const profile = currentTransitProfile(natalResult, english);
  try {
    const trRes = await calculate(profile);
    if (triState.result !== natalResult) return;
    triState.transitResult = trRes;
    triState.transitSummary = birthSummaryOf(profile);
    rerender();
  } catch { /* optional */ }
}

async function loadReadings(rerender, english) {
  const result = triState.result;
  if (!result) return;
  const revision = ++triState.readingRevision;
  triState.readingLanguage = english;
  triState.readings = null;
  triState.readingError = false;
  triState.readingsLoading = true;
  clearTrisakkaEbook();
  rerender();
  try {
    const readings = await computeFullTrisakkaReadings(result, english, triState.gender);
    if (revision !== triState.readingRevision) return;
    triState.readings = readings;
    if (triState.selectedReadingId == null) triState.selectedReadingId = readings[0].id;
  } catch (error) {
    console.warn('Trisakka readings failed', error);
    if (revision === triState.readingRevision) triState.readingError = true;
  } finally {
    if (revision === triState.readingRevision) {
      triState.readingsLoading = false;
      rerender();
    }
  }
}

export function bindTrisakkaScreen(rerender, onRefreshWallet, english = false, wallet, chooseAuthor) {
  if (triState.view === 'readings' &&
      (triState.readingLanguage !== english || (!triState.readings && !triState.readingsLoading && !triState.readingError))) {
    void loadReadings(rerender, english);
    return;
  }
  document.querySelectorAll('[data-tri-entry]').forEach(btn => {
    btn.addEventListener('click', () => {
      triState.entryTab = btn.dataset.triEntry;
      rerender();
    });
  });

  document.querySelectorAll('[data-tri-open-saved]').forEach(btn => {
    btn.addEventListener('click', () => goView('saved', rerender));
  });

  document.querySelectorAll('[data-tri-nav]').forEach(btn => {
    btn.addEventListener('click', () => goView(btn.dataset.triNav, rerender));
  });

  if (triState.view === 'entry' && triState.entryTab === 'plans') {
    bindMultiSystemPlans(rerender, onRefreshWallet);
    return;
  }

  // Keep entry inputs synced on edit so opening City Picker preserves typed values
  document.querySelectorAll('#tri-form input, #tri-form select').forEach(el => {
    el.addEventListener('input', () => {
      if (Object.hasOwn(triState, el.name)) {
        triState[el.name] = el.name === 'ayanamsaIndex' ? Number(el.value) : el.value;
      }
    });
    el.addEventListener('change', () => {
      if (Object.hasOwn(triState, el.name)) {
        triState[el.name] = el.name === 'ayanamsaIndex' ? Number(el.value) : el.value;
      }
    });
  });

  document.querySelectorAll('[data-tri-hemi]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.triHemi;
      const cur = String(triState[key] || '').trim();
      triState[key] = cur.startsWith('-') ? cur.slice(1) : `-${cur}`;
      rerender();
    });
  });

  document.querySelector('#tri-share-btn')?.addEventListener('click', () => {
    const text = `AstroK Pro Chart Details\n\n${english ? 'Name' : 'အမည်'}: ${triState.name}\n${english ? 'Date' : 'ရက်စွဲ'}: ${triState.day}/${triState.month}/${triState.year}\n${english ? 'Time' : 'အချိန်'}: ${triState.time}\n${english ? 'City' : 'မြို့'}: ${triState.cityName}\nLat: ${triState.lat}, Long: ${triState.lon}, TZ: ${triState.tz}`;
    if (navigator.share) void navigator.share({ text }).catch(() => {});
    else if (navigator.clipboard) void navigator.clipboard.writeText(text).catch(() => {});
  });

  document.querySelector('#tri-open-city-btn')?.addEventListener('click', () => {
    triState.cityQuery = '';
    goView('city', rerender);
    if (triState.cityCatalog === FAVORITE_CITIES && !triState.cityLoading) {
      triState.cityLoading = true;
      rerender();
      void loadCityCatalog().then(all => {
        triState.cityCatalog = all;
      }).catch(() => {}).finally(() => {
        triState.cityLoading = false;
        if (triState.view === 'city') rerender();
      });
    }
  });

  const cityInput = document.querySelector('#tri-city-query');
  if (cityInput) {
    cityInput.addEventListener('input', () => {
      triState.cityQuery = cityInput.value;
      const listEl = document.querySelector('.tri-city-list');
      if (!listEl) return;
      const matches = searchCities(triState.cityCatalog, triState.cityQuery, 80);
      listEl.innerHTML = matches.map((c, idx) => `<button type="button" class="tri-city-item" data-tri-pick-city="${idx}">
        <strong>${escHtml(displayCity(c))}</strong>
        <small>${Number(c.lat).toFixed(4)}, ${Number(c.lon).toFixed(4)} · UTC${Number(c.tz) >= 0 ? '+' : ''}${c.tz}</small>
      </button>`).join('');
      bindCityPickButtons(matches, rerender);
    });
    const initialMatches = searchCities(triState.cityCatalog, triState.cityQuery, 80);
    bindCityPickButtons(initialMatches, rerender);
  }

  document.querySelector('#tri-form')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    triState.name = String(fd.get('name') || '');
    triState.day = String(fd.get('day') || '');
    triState.month = String(fd.get('month') || '');
    triState.year = String(fd.get('year') || '');
    triState.time = String(fd.get('time') || '12:00:00');
    triState.ayanamsaIndex = Number(fd.get('ayanamsaIndex') || 0);
    triState.lat = String(fd.get('lat') || '16.8409');
    triState.lon = String(fd.get('lon') || '96.1735');
    triState.tz = String(fd.get('tz') || '6.5');
    if (!triState.name.trim()) {
      triState.error = english ? 'Please enter a name.' : 'ဇာတာရှင်အမည်ထည့်ပေးပါ။';
      rerender();
      return;
    }
    void runTrisakkaCalculation(rerender, english);
  });

  document.querySelectorAll('[data-tri-section]').forEach(btn => {
    btn.addEventListener('click', () => {
      triState.section = btn.dataset.triSection;
      triState.saveNotice = '';
      rerender();
      document.querySelector('.tri-section-tabs .selected')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  });

  document.querySelector('#tri-chart-style')?.addEventListener('change', e => {
    triState.chartStyle = e.target.value;
    savePref(TRI_STYLE_KEY, triState.chartStyle);
    rerender();
  });

  document.querySelector('#tri-chart-theme')?.addEventListener('change', e => {
    triState.chartTheme = e.target.value;
    savePref(TRI_THEME_KEY, triState.chartTheme);
    rerender();
  });

  document.querySelector('#tri-varga-select')?.addEventListener('change', e => {
    triState.vargaType = e.target.value;
    rerender();
  });

  document.querySelector('#tri-save-btn')?.addEventListener('click', () => {
    saveCurrentEntry();
    triState.saveNotice = english ? 'Trisakka chart saved.' : 'တြိစက္ကဇာတာ သိမ်းပြီးပါပြီ။';
    rerender();
  });

  document.querySelector('#tri-open-readings-btn')?.addEventListener('click', () => {
    goView('readings', rerender);

  });

  document.querySelectorAll('[data-tri-gender]').forEach(btn => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.triGender;
      if (next === triState.gender) return;
      triState.gender = next;
      triState.readings = null;
      triState.selectedReadingId = null;
      void loadReadings(rerender, english);
    });
  });

  document.querySelectorAll('[data-tri-cat]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (triState.usageBusy) return;
      const id = Number(btn.dataset.triCat), chart = triState.result, gender = triState.gender;
      triState.usageError = '';
      if (offlineEdition && !hasSystemPremiumAccess(currentWallet(), 'trisakka') && !hasPaidTrisakkaReading(id)) {
        triState.usageBusy = true;
        try {
          if (!await chargeReading('trisakka', [chart.profile,gender,id], english)) return;
          const paid = paidTrisakkaReadings.get(chart) || new Set();
          paid.add(`${gender}:${id}`);
          paidTrisakkaReadings.set(chart, paid);
        } catch (error) {
          triState.usageError = usageError(error, english);
          rerender();
          return;
        } finally { triState.usageBusy = false; }
      }
      if (triState.result !== chart || triState.gender !== gender || triState.view !== 'readings') return;
      triState.selectedReadingId = id;
      rerender();
    });
  });

  document.querySelector('#tri-ebook-export-btn')?.addEventListener('click', () => {
    chooseAuthor(author => exportTrisakkaEbook(rerender, english, null, author));
  });

  document.querySelector('#tri-reading-retry')?.addEventListener('click', () => { void loadReadings(rerender, english); });
  document.querySelector('#tri-ebook-chapter-btn')?.addEventListener('click', () => {
    const selected = triState.readings?.find(category => category.id === triState.selectedReadingId);
    if (selected) chooseAuthor(author => exportTrisakkaEbook(rerender, english, selected, author));
  });
  const ebookDialog = document.querySelector('#tri-ebook-preview');
  document.querySelector('#tri-ebook-read-btn')?.addEventListener('click', () => ebookDialog.showModal());
  document.querySelector('#tri-ebook-share-btn')?.addEventListener('click', () => {
    if (triState.ebook) void shareTrisakkaEbook(triState.ebook).catch(() => {
      triState.ebookError = true;
      rerender();
    });
  });

  document.querySelectorAll('[data-tri-dasha-idx]').forEach(row => {
    row.addEventListener('click', () => {
      if (!triState.result || triState.dashaPath.length >= 3) return;
      const list = getDashaListForPath(triState.result);
      const picked = list[Number(row.dataset.triDashaIdx)];
      if (picked) {
        triState.dashaPath = [...triState.dashaPath, picked];
        rerender();
      }
    });
  });

  document.querySelector('#tri-dasha-back')?.addEventListener('click', () => {
    if (triState.dashaPath.length) {
      triState.dashaPath = triState.dashaPath.slice(0, -1);
      rerender();
    }
  });

  document.querySelectorAll('[data-open-tri-saved]').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = triState.saved[Number(btn.dataset.openTriSaved)];
      if (!item) return;
      const fallbackCity = FAVORITE_CITIES[item.cityIndex || 0] || FAVORITE_CITIES[0];
      Object.assign(triState, {
        name: item.name,
        gender: item.gender || 'male',
        day: item.day,
        month: item.month,
        year: item.year,
        time: item.time && item.time.length === 5 ? `${item.time}:00` : (item.time || '12:00:00'),
        ayanamsaIndex: item.ayanamsaIndex ?? 0,
        cityName: item.cityName || displayCity(fallbackCity),
        lat: String(item.lat ?? fallbackCity.lat),
        lon: String(item.lon ?? fallbackCity.lon),
        tz: String(item.tz ?? fallbackCity.tz)
      });
      void runTrisakkaCalculation(rerender, english);
    });
  });

  document.querySelectorAll('[data-del-tri-saved]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!window.confirm(english ? 'Delete this saved chart?' : 'ဒီဇာတာကို ဖျက်မှာသေချာပါသလား')) return;
      triState.saved.splice(Number(btn.dataset.delTriSaved), 1);
      persistSavedTri(triState.saved);
      rerender();
    });
  });
}

function bindCityPickButtons(matches, rerender) {
  document.querySelectorAll('[data-tri-pick-city]').forEach(btn => {
    btn.addEventListener('click', () => {
      const city = matches[Number(btn.dataset.triPickCity)];
      if (!city) return;
      const parts = String(triState.time || '12:00:00').split(':');
      triState.cityName = displayCity(city);
      triState.lat = String(Number(city.lat).toFixed(4)).replace(/\.?0+$/, '');
      triState.lon = String(Number(city.lon).toFixed(4)).replace(/\.?0+$/, '');
      triState.tz = String(offsetForCity(city, { year: triState.year, month: triState.month, day: triState.day, hour: parts[0], min: parts[1] }));
      goView('entry', rerender);
    });
  });
}
