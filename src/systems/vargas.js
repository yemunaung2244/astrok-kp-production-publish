import { calculate, SIGN_MM, normalize } from '../kp-core.js';
import { renderKPChart, CHART_STYLES } from '../chart-renderers.js';
import { FAVORITE_CITIES, displayCity, searchCities, loadCityCatalog, offsetForCity } from '../city-catalog.js';
import { planetLabel, degreeLabel } from '../locale.js';
import { escHtml, toMyDigits } from './script-loader.js';
import {
  SAYA_DAGON_VARGAS,
  VIMSHOPAKA_SHODASHVARGA_WEIGHTS,
  VIMSHOPAKA_DIGNITY_POINTS,
  VIMSHOPAKA_GRADES,
  D2_HORA_READINGS
} from './varga-data/varga_book_data.js';

const today = new Date();
const pad = v => String(v).padStart(2, '0');

const SIGN_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const SIGN_LORDS = ['အင်္ဂါ', 'သောကြာ', 'ဗုဒ္ဓဟူး', 'တနင်္လာ', 'တနင်္ဂနွေ', 'ဗုဒ္ဓဟူး', 'သောကြာ', 'အင်္ဂါ', 'ကြာသပတေး', 'စနေ', 'စနေ', 'ကြာသပတေး'];
const SEVEN_PLANETS = ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ', 'ဗုဒ္ဓဟူး', 'ကြာသပတေး', 'သောကြာ', 'စနေ'];

const EXALTED_SIGN = { 'တနင်္ဂနွေ': 0, 'တနင်္လာ': 1, 'အင်္ဂါ': 9, 'ဗုဒ္ဓဟူး': 5, 'ကြာသပတေး': 3, 'သောကြာ': 11, 'စနေ': 6 };
const DEBILITATED_SIGN = { 'တနင်္ဂနွေ': 6, 'တနင်္လာ': 7, 'အင်္ဂါ': 3, 'ဗုဒ္ဓဟူး': 11, 'ကြာသပတေး': 9, 'သောကြာ': 5, 'စနေ': 0 };
const OWN_SIGNS = {
  'တနင်္ဂနွေ': [4],
  'တနင်္လာ': [3],
  'အင်္ဂါ': [0, 7],
  'ဗုဒ္ဓဟူး': [2, 5],
  'ကြာသပတေး': [8, 11],
  'သောကြာ': [1, 6],
  'စနေ': [9, 10]
};
const NATURAL_FRIENDS = {
  'တနင်္ဂနွေ': ['တနင်္လာ', 'အင်္ဂါ', 'ကြာသပတေး'],
  'တနင်္လာ': ['တနင်္ဂနွေ', 'ဗုဒ္ဓဟူး'],
  'အင်္ဂါ': ['တနင်္ဂနွေ', 'တနင်္လာ', 'ကြာသပတေး'],
  'ဗုဒ္ဓဟူး': ['တနင်္ဂနွေ', 'သောကြာ'],
  'ကြာသပတေး': ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ'],
  'သောကြာ': ['ဗုဒ္ဓဟူး', 'စနေ'],
  'စနေ': ['ဗုဒ္ဓဟူး', 'သောကြာ']
};
const NATURAL_ENEMIES = {
  'တနင်္ဂနွေ': ['သောကြာ', 'စနေ'],
  'တနင်္လာ': [],
  'အင်္ဂါ': ['ဗုဒ္ဓဟူး'],
  'ဗုဒ္ဓဟူး': ['တနင်္လာ'],
  'ကြာသပတေး': ['ဗုဒ္ဓဟူး', 'သောကြာ'],
  'သောကြာ': ['တနင်္ဂနွေ', 'တနင်္လာ'],
  'စနေ': ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ']
};

const vState = {
  screen: 'input', // 'input' | 'result'
  tab: 'chart', // 'chart' | 'readings' | 'strength' | 'guide'
  varga: 'D2',
  style: CHART_STYLES[0],
  name: '',
  day: String(today.getDate()),
  month: String(today.getMonth() + 1),
  year: String(today.getFullYear()),
  hour: String(today.getHours()),
  min: String(today.getMinutes()),
  sec: '0',
  lat: '16.8409',
  lon: '96.1735',
  tz: '6.5',
  cityName: 'Yangon, Myanmar',
  ayanamsaIndex: 1, // Lahiri default for Parashara/Saya Dagon Vargas
  busy: false,
  error: '',
  result: null,
  cityPickerOpen: false,
  cityQuery: '',
  cities: FAVORITE_CITIES
};

function mod12(n) {
  return ((n % 12) + 12) % 12;
}

function modalityStart(sign, movable, fixed, dual) {
  const m = sign % 3;
  return m === 0 ? movable : m === 1 ? fixed : dual;
}

export function vargaLongitude(longitude, factor) {
  const lon = normalize(longitude);
  const sign = Math.floor(lon / 30);
  const deg = lon % 30;
  if (factor <= 1) return lon;

  const oddSign = sign % 2 === 0; // Aries=0 (odd)
  if (factor === 30) {
    const limits = oddSign ? [0, 5, 10, 18, 25, 30] : [0, 5, 12, 20, 25, 30];
    const signs = oddSign ? [0, 10, 8, 2, 6] : [1, 5, 11, 9, 7];
    let sec = 0;
    while (sec < 4 && deg >= limits[sec + 1]) sec++;
    const width = limits[sec + 1] - limits[sec];
    const scaled = ((deg - limits[sec]) / width) * 30;
    return normalize(signs[sec] * 30 + scaled);
  }

  const part = Math.min(factor - 1, Math.floor((deg * factor) / 30));
  const degInVarga = (deg * factor) % 30;
  let targetSign;

  switch (factor) {
    case 2: // Hora
      targetSign = oddSign ? (part === 0 ? 4 : 3) : (part === 0 ? 3 : 4);
      break;
    case 3: // Drekkana
      targetSign = sign + part * 4;
      break;
    case 4: // Chaturthamsa
      targetSign = sign + part * 3;
      break;
    case 5: // Panchamsa (Saya Dagon)
      targetSign = (oddSign ? [0, 10, 8, 2, 6] : [1, 5, 11, 9, 7])[part];
      break;
    case 6: // Shashthamsa
      targetSign = (oddSign ? 0 : 6) + part;
      break;
    case 7: // Saptamsa
      targetSign = (oddSign ? sign : sign + 6) + part;
      break;
    case 8: // Ashtamsa
      targetSign = modalityStart(sign, 0, 8, 4) + part;
      break;
    case 9: { // Navamsa
      const start = sign % 3 === 0 ? sign : sign % 3 === 1 ? sign + 8 : sign + 4;
      targetSign = start + part;
      break;
    }
    case 10: // Dasamsa
      targetSign = (oddSign ? sign : sign + 8) + part;
      break;
    case 11: // Ekadasamsa / Rudramsa
      targetSign = (12 - sign) + part;
      break;
    case 12: // Dwadasamsa
      targetSign = sign + part;
      break;
    case 16: // Shodasamsa
      targetSign = modalityStart(sign, 0, 4, 8) + part;
      break;
    case 20: // Vimsamsa
      targetSign = modalityStart(sign, 0, 8, 4) + part;
      break;
    case 24: // Chaturvimsamsa
      targetSign = (oddSign ? 4 : 3) + part;
      break;
    case 27: // Saptavimsamsa
      targetSign = (sign % 4) * 3 + part;
      break;
    case 40: // Khavedamsa
      targetSign = (oddSign ? 0 : 6) + part;
      break;
    case 45: // Akshavedamsa
      targetSign = modalityStart(sign, 0, 4, 8) + part;
      break;
    case 60: // Shashtiamsa
    default:
      targetSign = sign + part;
      break;
  }
  return normalize(mod12(targetSign) * 30 + degInVarga);
}

function getDignityKey(planetName, signIdx, natalSignsMap) {
  if (!SEVEN_PLANETS.includes(planetName)) return 'neutral';
  if (EXALTED_SIGN[planetName] === signIdx) return 'exalted';
  if (DEBILITATED_SIGN[planetName] === signIdx) return 'debilitated';
  if (OWN_SIGNS[planetName]?.includes(signIdx)) return 'own';

  const lord = SIGN_LORDS[signIdx];
  const natFriend = NATURAL_FRIENDS[planetName]?.includes(lord);
  const natEnemy = NATURAL_ENEMIES[planetName]?.includes(lord);

  // Compound friendship using natal positions (Tatkalika Mitra)
  let tempFriend = false;
  if (natalSignsMap && natalSignsMap[planetName] !== undefined && natalSignsMap[lord] !== undefined) {
    const dist = mod12(natalSignsMap[lord] - natalSignsMap[planetName]) + 1;
    tempFriend = [2, 3, 4, 10, 11, 12].includes(dist);
  }

  if (natFriend && tempFriend) return 'greatFriend';
  if ((natFriend && !tempFriend) || (!natFriend && !natEnemy && tempFriend)) return 'friend';
  if (natEnemy && tempFriend) return 'neutral';
  if (!natFriend && !natEnemy && !tempFriend) return 'enemy';
  if (natEnemy && !tempFriend) return 'greatEnemy';
  return 'neutral';
}

function buildVargaChartData(r, factor) {
  const ascLon = vargaLongitude(r.cusps[0].longitude, factor);
  const ascSign = Math.floor(ascLon / 30);
  const cusps = Array.from({ length: 12 }, (_, i) => ({
    number: i + 1,
    longitude: normalize(((ascSign + i) % 12) * 30)
  }));
  const planets = r.planets.map(p => ({
    ...p,
    longitude: vargaLongitude(p.longitude, factor)
  }));
  return { ...r, cusps, planets };
}

function calculateVimshopaka(r) {
  const natalSigns = {};
  for (const p of r.planets) natalSigns[p.name] = Math.floor(normalize(p.longitude) / 30);

  return SEVEN_PLANETS.map(pName => {
    const pObj = r.planets.find(x => x.name === pName);
    if (!pObj) return null;
    let total = 0;
    const breakdown = [];
    for (const [code, weight] of VIMSHOPAKA_SHODASHVARGA_WEIGHTS) {
      const def = SAYA_DAGON_VARGAS.find(v => v.id === code);
      const vLon = vargaLongitude(pObj.longitude, def.factor);
      const vSign = Math.floor(vLon / 30);
      const digKey = getDignityKey(pName, vSign, natalSigns);
      const pts = VIMSHOPAKA_DIGNITY_POINTS[digKey].points;
      const contrib = (weight * pts) / 20;
      total += contrib;
      breakdown.push({ code, weight, sign: vSign, digKey, pts, contrib });
    }
    const pct = total * 5;
    const grade = VIMSHOPAKA_GRADES.find(g => total >= g.min) || VIMSHOPAKA_GRADES[VIMSHOPAKA_GRADES.length - 1];
    return { name: pName, score: total, pct, grade, strong: pct >= 50, breakdown };
  }).filter(Boolean);
}

function renderD2AutoReadings(r, english) {
  const d2 = buildVargaChartData(r, 2);
  const ascSignD1 = Math.floor(normalize(r.cusps[0].longitude) / 30);
  const ascSignD2 = Math.floor(normalize(d2.cusps[0].longitude) / 30);
  const natalSigns = {};
  for (const p of r.planets) natalSigns[p.name] = Math.floor(normalize(p.longitude) / 30);

  const d2Signs = {};
  for (const p of d2.planets) d2Signs[p.name] = Math.floor(normalize(p.longitude) / 30);

  const planetBlocks = SEVEN_PLANETS.map((pName, idx) => {
    const signD2 = d2Signs[pName];
    const isSunHora = signD2 === 4; // Leo = Sun Hora, Cancer = Moon Hora
    const digKey = getDignityKey(pName, signD2, natalSigns);
    const isFriend = ['exalted', 'own', 'greatFriend', 'friend'].includes(digKey);
    const isEnemy = ['enemy', 'greatEnemy', 'debilitated'].includes(digKey);
    const withLagna = signD2 === ascSignD2;
    const book = D2_HORA_READINGS.planets[pName];

    const items = [];
    items.push({
      badge: isSunHora ? 'တနင်္ဂနွေဟောရတ် (သိဟ်)' : 'တနင်္လာဂြိုဟ်ဟောရတ် (ကရကဋ်)',
      text: isSunHora ? book.sunHora : book.moonHora
    });
    if (isFriend && book.friendHora) {
      items.push({ badge: 'မိတ်ဟောရတ်', text: book.friendHora });
    } else if (isEnemy && book.enemyHora) {
      items.push({ badge: 'ရန်ဟောရတ်', text: book.enemyHora });
    }
    if (withLagna && book.withLagna) {
      items.push({ badge: 'လဂ်နဲ့ယှဉ်ပြီး ဟောရတ်စီးခြင်း', text: book.withLagna });
    }
    for (let j = idx + 1; j < SEVEN_PLANETS.length; j++) {
      const other = SEVEN_PLANETS[j];
      if (d2Signs[other] === signD2 && book.conjunctions?.[other]) {
        items.push({ badge: `${other}ဂြိုဟ်နဲ့ ယှဉ်ပြီး ဟောရတ်စီးခြင်း`, text: book.conjunctions[other] });
      }
    }

    return `
      <article class="ak-card" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <h4 style="margin:0;color:#4f46e5">${escHtml(planetLabel(pName, english))}</h4>
          <span class="ak-badge">${escHtml(isSunHora ? 'သိဟ် · တနင်္ဂနွေဟောရတ်' : 'ကရကဋ် · တနင်္လာဂြိုဟ်ဟောရတ်')}</span>
        </div>
        ${items.map(it => `
          <div style="padding:8px 10px;border-radius:10px;background:#f8f7ff;border-left:3px solid #6366f1;margin-top:8px">
            <strong style="display:block;font-size:12.5px;color:#3730a3;margin-bottom:4px">${escHtml(it.badge)}</strong>
            <p style="margin:0;font-size:13.5px;line-height:1.65;color:#1e293b">${escHtml(it.text)}</p>
          </div>
        `).join('')}
      </article>
    `;
  }).join('');

  const houseLordBlocks = Array.from({ length: 12 }, (_, i) => {
    const houseNum = i + 1;
    const houseSign = (ascSignD1 + i) % 12;
    const lord = SIGN_LORDS[houseSign];
    const isSunHora = d2Signs[lord] === 4;
    const entry = D2_HORA_READINGS.houseLords[houseNum];
    return `
      <details class="ak-card" style="margin-bottom:8px;padding:10px 12px" ${houseNum <= 2 ? 'open' : ''}>
        <summary style="cursor:pointer;font-weight:700;color:#1e1b4b;font-size:13.5px">
          ${escHtml(toMyDigits(houseNum))} တန့်ဘာဝသခင် (${escHtml(lord === 'တနင်္လာ' ? 'တနင်္လာဂြိုဟ်' : lord)}) · ${isSunHora ? 'တနင်္ဂနွေဟောရတ်' : 'တနင်္လာဂြိုဟ်ဟောရတ်'}
        </summary>
        <p style="margin:8px 0 0;font-size:13.5px;line-height:1.65;color:#1e293b">${escHtml(isSunHora ? entry.sunHora : entry.moonHora)}</p>
      </details>
    `;
  }).join('');

  return `
    <h3 style="margin:12px 0 8px;color:#1e1b4b">ဂြိုဟ် ၇ လုံး ဟောရတ်အဟော (ဆရာဒဂုန်မူ)</h3>
    ${planetBlocks}
    <h3 style="margin:16px 0 8px;color:#1e1b4b">ဘာဝသခင် ၁၂ ပါး ဟောရတ်အဟော (ဆရာဒဂုန်မူ)</h3>
    ${houseLordBlocks}
  `;
}

function renderGeneralVargaReadings(r, def, english) {
  const vChart = buildVargaChartData(r, def.factor);
  const natalSigns = {};
  for (const p of r.planets) natalSigns[p.name] = Math.floor(normalize(p.longitude) / 30);
  const ascSign = Math.floor(normalize(vChart.cusps[0].longitude) / 30);

  const rows = SEVEN_PLANETS.map(pName => {
    const pObj = vChart.planets.find(x => x.name === pName);
    const vSign = Math.floor(normalize(pObj.longitude) / 30);
    const house = mod12(vSign - ascSign) + 1;
    const digKey = getDignityKey(pName, vSign, natalSigns);
    const dig = VIMSHOPAKA_DIGNITY_POINTS[digKey];
    const strong = dig.points >= 15;
    const weak = dig.points <= 7;
    const note = strong
      ? `${pName}ဂြိုဟ်သည် ${def.nameMm} တွင် ${dig.labelMm} (${SIGN_MM[vSign]}ရာသီ၊ ${toMyDigits(house)} တန့်) ၌ အားကောင်းစွာ ရပ်တည်နေသဖြင့် ${def.topics[0]} ဆိုင်ရာ ကောင်းကျိုးများကို ထင်ရှားစွာ ပေးစွမ်းနိုင်သည်။`
      : weak
      ? `${pName}ဂြိုဟ်သည် ${def.nameMm} တွင် ${dig.labelMm} (${SIGN_MM[vSign]}ရာသီ၊ ${toMyDigits(house)} တန့်) ၌ အားနည်းနေသဖြင့် ${def.topics[0]} ကိစ္စများတွင် သတိပြုစီမံရန် လိုအပ်သည်။`
      : `${pName}ဂြိုဟ်သည် ${def.nameMm} တွင် ${dig.labelMm} (${SIGN_MM[vSign]}ရာသီ၊ ${toMyDigits(house)} တန့်) ၌ သာမန်အနေအထားဖြင့် ရပ်တည်နေသည်။`;
    return `
      <div style="padding:9px 11px;border-radius:10px;background:${strong ? '#f0fdf4' : weak ? '#fff7ed' : '#f8fafc'};border-left:3px solid ${strong ? '#16a34a' : weak ? '#ea580c' : '#64748b'};margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:#0f172a;margin-bottom:3px">
          <span>${escHtml(planetLabel(pName, english))} · ${escHtml(SIGN_MM[vSign])} (${escHtml(toMyDigits(house))} တန့်)</span>
          <span>${escHtml(dig.labelMm)} (${escHtml(toMyDigits(dig.points))})</span>
        </div>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#334155">${escHtml(note)}</p>
      </div>
    `;
  }).join('');

  return `
    <article class="ak-card" style="margin-top:10px">
      <h3 style="margin:0 0 8px;color:#1e1b4b">${escHtml(def.nameMm)} — ဂြိုဟ်အနေအထား သုံးသပ်ချက်</h3>
      ${rows}
    </article>
  `;
}

function renderVargaSummaryBox(def) {
  return `
    <section class="ak-card" style="background:linear-gradient(135deg,#faf7ff,#fffaf0);border:1px solid #e2d5f8">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <h3 style="margin:0;color:#4c1d95">${escHtml(def.nameMm)}</h3>
        <span class="ak-badge">${escHtml(def.symbol)}</span>
      </div>
      <div style="font-size:13px;line-height:1.6;color:#334155;margin-top:8px">
        <p style="margin:4px 0"><strong>တည်ဆောက်မှု:</strong> ${escHtml(def.structure)}</p>
        <p style="margin:4px 0"><strong>အရေအတွက်:</strong> ${escHtml(def.count)}</p>
        <p style="margin:4px 0"><strong>စောင့်ရှောက်သော ဒေဝတာ:</strong> ${escHtml(def.deity)}</p>
        <p style="margin:6px 0 3px"><strong>ဟောလိုသော အကြောင်းအရာများ:</strong></p>
        <ul style="margin:0;padding-left:18px">${def.topics.map(x => `<li>${escHtml(x)}</li>`).join('')}</ul>
        <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#fff;border:1px dashed #c4b5fd">
          <strong style="color:#5b21b6">ဝဂ္ဂအဟော လျှို့ဝှက်ချက် —</strong> ${escHtml(def.secret)}
        </div>
      </div>
    </section>
  `;
}

export function renderVargasScreen(appHeader, english) {
  const t = (mm, en) => (english ? en : mm);

  if (vState.cityPickerOpen) {
    const rows = searchCities(vState.cities, vState.cityQuery);
    return `
      ${appHeader(t('မြို့ရွေးရန်', 'Choose City'), true)}
      <main class="ak-sys-main">
        <div class="ak-card">
          <input id="varga-city-search" class="ak-input" value="${escHtml(vState.cityQuery)}" placeholder="${t('မြို့အမည် ရိုက်ရှာပါ…', 'Search city…')}">
          <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px">
            ${rows.slice(0, 40).map(c => {
              const idx = vState.cities.indexOf(c);
              return `<button type="button" class="ak-chip" style="text-align:left;justify-content:space-between" data-varga-city="${idx}">
                <span>${escHtml(displayCity(c))}</span>
                <small>UTC${Number(c.tz) >= 0 ? '+' : ''}${escHtml(c.tz)}</small>
              </button>`;
            }).join('')}
          </div>
          <button type="button" id="varga-city-close" class="ak-btn-secondary" style="margin-top:12px;width:100%">${t('ပြန်ထွက်ရန်', 'Cancel')}</button>
        </div>
      </main>
    `;
  }

  if (vState.screen === 'input' || !vState.result) {
    return `
      ${appHeader(t('ဝဂ္ဂစက်များ (၂၀ မျိုး)', 'Varga Charts (20 Divisions)'), true)}
      <main class="ak-sys-main">
        <section class="ak-card" style="background:linear-gradient(135deg,#2e1065,#4c1d95);color:#fff">
          <small style="letter-spacing:1.2px;color:#fcd34d">✦ ASTROK PRO · ဆရာဒဂုန် ဝဂ္ဂစနစ် ✦</small>
          <h2 style="margin:6px 0 4px;color:#fff">${t('ဝဂ္ဂစက် ၂၀ မျိုး နှင့် ဗင်သောပကအား', '20 Varga Charts & Vimshopaka Bala')}</h2>
          <p style="margin:0;font-size:13px;color:#e9d5ff">${t('D1 ရာသီ မှ D60 ဆဋ္ဌိသင်းအထိ ဝဂ္ဂစက် ၂၀ မျိုး၊ တွက်နည်း၊ ဗင်သောပကအင်အားနှင့် ဟောရတ်/ဝဂ္ဂအဟောများကို တစ်နေရာတည်းတွင် တွက်ချက်ကြည့်ရှုနိုင်ပါသည်။', 'Calculate all 20 divisional charts (D1–D60), Vimshopaka strength, rules, and readings in one place.')}</p>
        </section>

        <form id="varga-form" class="ak-card" style="margin-top:12px;display:flex;flex-direction:column;gap:10px">
          <label class="ak-field"><span>${t('ဇာတာရှင်အမည်', 'Name')}</span><input name="name" class="ak-input" value="${escHtml(vState.name)}" placeholder="${t('အမည်ထည့်ပါ', 'Enter name')}"></label>
          <div style="display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:8px">
            <label class="ak-field"><span>${t('ရက်', 'Day')}</span><input name="day" type="number" min="1" max="31" class="ak-input" value="${escHtml(vState.day)}" required></label>
            <label class="ak-field"><span>${t('လ', 'Month')}</span><input name="month" type="number" min="1" max="12" class="ak-input" value="${escHtml(vState.month)}" required></label>
            <label class="ak-field"><span>${t('နှစ်', 'Year')}</span><input name="year" type="number" min="1900" max="2100" class="ak-input" value="${escHtml(vState.year)}" required></label>
          </div>
          <label class="ak-field"><span>${t('မွေးချိန်', 'Birth Time')}</span><input name="time" type="time" step="1" class="ak-input" value="${pad(vState.hour)}:${pad(vState.min)}:${pad(vState.sec)}" required></label>
          <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:8px">
            <label class="ak-field"><span>${t('အယနံသ', 'Ayanamsa')}</span>
              <select name="ayanamsaIndex" class="ak-input">
                <option value="1" ${Number(vState.ayanamsaIndex) === 1 ? 'selected' : ''}>Lahiri (Vedic)</option>
                <option value="0" ${Number(vState.ayanamsaIndex) === 0 ? 'selected' : ''}>KP New</option>
                <option value="2" ${Number(vState.ayanamsaIndex) === 2 ? 'selected' : ''}>KP Old</option>
                <option value="3" ${Number(vState.ayanamsaIndex) === 3 ? 'selected' : ''}>Raman</option>
              </select>
            </label>
            <label class="ak-field"><span>${t('မြို့ / တည်နေရာ', 'City')}</span>
              <button type="button" id="varga-open-city" class="ak-input" style="text-align:left;cursor:pointer">${escHtml(vState.cityName)} ▾</button>
            </label>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
            <label class="ak-field"><span>Lat</span><input name="lat" class="ak-input" value="${escHtml(vState.lat)}" required></label>
            <label class="ak-field"><span>Lon</span><input name="lon" class="ak-input" value="${escHtml(vState.lon)}" required></label>
            <label class="ak-field"><span>TZ</span><input name="tz" class="ak-input" value="${escHtml(vState.tz)}" required></label>
          </div>
          ${vState.error ? `<p class="form-error">${escHtml(vState.error)}</p>` : ''}
          <button type="submit" class="ak-btn-primary" ${vState.busy ? 'disabled' : ''}>
            ${vState.busy ? t('ဝဂ္ဂစက် ၂၀ မျိုး တွက်ချက်နေပါသည်…', 'Calculating 20 Varga charts…') : t('ဝဂ္ဂစက် ၂၀ မျိုး တွက်မည်', 'Calculate 20 Varga Charts')}
          </button>
        </form>
      </main>
    `;
  }

  const r = vState.result;
  const activeDef = SAYA_DAGON_VARGAS.find(v => v.id === vState.varga) || SAYA_DAGON_VARGAS[1];
  const vChart = buildVargaChartData(r, activeDef.factor);
  const natalSigns = {};
  for (const p of r.planets) natalSigns[p.name] = Math.floor(normalize(p.longitude) / 30);
  const ascSign = Math.floor(normalize(vChart.cusps[0].longitude) / 30);

  let bodyHtml = '';
  if (vState.tab === 'chart') {
    bodyHtml = `
      <div class="ak-card" style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
          <h3 style="margin:0;color:#4c1d95">${escHtml(english ? activeDef.nameEn : activeDef.nameMm)}</h3>
          <select id="varga-chart-style" class="ak-input" style="width:auto;padding:4px 8px;font-size:12px">
            ${CHART_STYLES.map(s => `<option value="${s}" ${vState.style === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        ${renderKPChart(vChart, vState.style, 'Classic', 1, english)}
      </div>

      <section class="ak-card" style="margin-bottom:10px">
        <h3 style="margin:0 0 8px">${t('ဂြိုဟ်တည်နေရာ နှင့် အိမ်အနေအထား', 'Planet Positions & Dignity')}</h3>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>${t('ဂြိုဟ်', 'Planet')}</th>
                <th>${t('ရာသီ', 'Sign')}</th>
                <th>${t('ဘာဝ', 'House')}</th>
                <th>${t('အံသာ', 'Degree')}</th>
                <th>${t('အိမ်အနေအထား', 'Dignity')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>${t('လဂ်', 'Ascendant')}</th>
                <td>${escHtml(english ? SIGN_EN[ascSign] : SIGN_MM[ascSign])}</td>
                <td>${escHtml(english ? '1' : '၁')}</td>
                <td>${escHtml(degreeLabel(vChart.cusps[0].longitude, english))}</td>
                <td>—</td>
              </tr>
              ${vChart.planets.map(p => {
                const sIdx = Math.floor(normalize(p.longitude) / 30);
                const hNum = mod12(sIdx - ascSign) + 1;
                const dKey = getDignityKey(p.name, sIdx, natalSigns);
                const dig = VIMSHOPAKA_DIGNITY_POINTS[dKey];
                return `<tr>
                  <th>${escHtml(planetLabel(p.name, english))}</th>
                  <td>${escHtml(english ? SIGN_EN[sIdx] : SIGN_MM[sIdx])}</td>
                  <td>${escHtml(english ? String(hNum) : toMyDigits(hNum))}</td>
                  <td>${escHtml(degreeLabel(p.longitude, english))}</td>
                  <td>${SEVEN_PLANETS.includes(p.name) ? escHtml(english ? dig.labelEn : dig.labelMm) : '—'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
      ${renderVargaSummaryBox(activeDef)}
    `;
  } else if (vState.tab === 'readings') {
    bodyHtml = `
      ${renderVargaSummaryBox(activeDef)}
      ${activeDef.id === 'D2' ? renderD2AutoReadings(r, english) : renderGeneralVargaReadings(r, activeDef, english)}
    `;
  } else if (vState.tab === 'strength') {
    const scores = calculateVimshopaka(r);
    bodyHtml = `
      <section class="ak-card">
        <h3 style="margin:0 0 4px;color:#4c1d95">${t('ဝဂ္ဂဇာတာအား — ဗင်သောပကအား (သောဠသဝဂ္ဂ ၁၆ စက်)', 'Vimshopaka Bala (Shodashvarga)')}</h3>
        <p style="margin:0 0 10px;font-size:12.5px;color:#475569">${t('ဆရာဒဂုန်မူ (စာ ၃၈၃–၃၈၄): ၅၀% (၁၀.၀ မှတ်) နှင့်အထက်ရှိသော ဂြိုဟ်များသည် မူလ၊ ဒသာနှင့် ကောဇာတွင် အားရှိပြီး အကျိုးပေးသည်။', 'Planets with 50% (10.0/20) or higher deliver strong results in Dasha and transits.')}</p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>${t('ဂြိုဟ်', 'Planet')}</th>
                <th>${t('ရမှတ် (၂၀)', 'Score /20')}</th>
                <th>%</th>
                <th>${t('အဆင့်အတန်း', 'Grade')}</th>
                <th>${t('အကျိုးပေး', 'Status')}</th>
              </tr>
            </thead>
            <tbody>
              ${scores.map(row => `
                <tr>
                  <th>${escHtml(planetLabel(row.name, english))}</th>
                  <td><strong>${escHtml(row.score.toFixed(2))}</strong></td>
                  <td>${escHtml(row.pct.toFixed(1))}%</td>
                  <td>${escHtml(english ? row.grade.nameEn : row.grade.nameMm)}</td>
                  <td style="color:${row.strong ? '#15803d' : '#b45309'};font-weight:700">${row.strong ? t('အားရှိ', 'Strong') : t('အားနည်း', 'Weak')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  } else {
    bodyHtml = `
      <section class="ak-card">
        <h3 style="margin:0 0 8px;color:#4c1d95">${t('ဝဂ္ဂစက် ၂၀ မျိုး တွက်နည်းအကျဉ်း (ဆရာဒဂုန်မူ)', '20 Varga Calculation Rules')}</h3>
        ${SAYA_DAGON_VARGAS.map((v, i) => `
          <div style="padding:10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;font-weight:700;color:#1e1b4b;font-size:13.5px">
              <span>${escHtml(toMyDigits(i + 1))}။ ${escHtml(v.nameMm)}</span>
              <span style="color:#6366f1">${escHtml(v.symbol)}</span>
            </div>
            <p style="margin:4px 0;font-size:13px;color:#334155"><strong>တွက်နည်း:</strong> ${escHtml(v.ruleMm)}</p>
            <p style="margin:4px 0 0;font-size:12.5px;color:#475569"><strong>ဟောလိုရာ:</strong> ${escHtml(v.topics.join('၊ '))}</p>
          </div>
        `).join('')}
      </section>
    `;
  }

  return `
    ${appHeader(t('ဝဂ္ဂစက်များ (၂၀ မျိုး)', 'Varga Charts'), true)}
    <main class="ak-sys-main">
      <div class="ak-card" style="padding:10px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div>
          <strong style="display:block;font-size:14px">${escHtml(vState.name || t('ဇာတာရှင်', 'Native'))}</strong>
          <small style="color:#64748b">${escHtml(`${pad(vState.day)}/${pad(vState.month)}/${vState.year} · ${pad(vState.hour)}:${pad(vState.min)} · ${vState.cityName}`)}</small>
        </div>
        <button type="button" id="varga-edit-input" class="ak-chip">${t('ပြင်တွက်မည်', 'Edit')}</button>
      </div>

      <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px">
        ${[
          ['chart', t('ဇာတာခွင်', 'Chart')],
          ['readings', t('ဝဂ္ဂအဟော', 'Readings')],
          ['strength', t('ဝဂ္ဂအင်အား', 'Strength')],
          ['guide', t('တွက်နည်း', 'Rules')]
        ].map(([id, label]) => `
          <button type="button" class="ak-chip ${vState.tab === id ? 'selected' : ''}" data-varga-tab="${id}">${escHtml(label)}</button>
        `).join('')}
      </div>

      ${(vState.tab === 'chart' || vState.tab === 'readings') ? `
        <div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;margin-bottom:10px">
          ${SAYA_DAGON_VARGAS.map(v => `
            <button type="button" class="ak-chip ${vState.varga === v.id ? 'selected' : ''}" data-varga-pick="${v.id}" style="white-space:nowrap">
              ${escHtml(v.id)} · ${escHtml(v.shortMm)}
            </button>
          `).join('')}
        </div>
      ` : ''}

      ${bodyHtml}
    </main>
  `;
}

export function bindVargasScreen(rerender) {
  if (vState.cityPickerOpen) {
    if (vState.cities.length <= FAVORITE_CITIES.length) {
      loadCityCatalog().then(list => {
        vState.cities = list;
        if (vState.cityPickerOpen) rerender();
      }).catch(() => {});
    }
    const input = document.querySelector('#varga-city-search');
    input?.addEventListener('input', e => {
      vState.cityQuery = e.target.value;
      rerender();
      requestAnimationFrame(() => {
        const el = document.querySelector('#varga-city-search');
        el?.focus();
        el?.setSelectionRange(el.value.length, el.value.length);
      });
    });
    document.querySelectorAll('[data-varga-city]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = vState.cities[Number(btn.dataset.vargaCity)];
        if (c) {
          vState.cityName = displayCity(c);
          vState.lat = String(c.lat);
          vState.lon = String(c.lon);
          vState.tz = String(offsetForCity(c, vState));
        }
        vState.cityPickerOpen = false;
        rerender();
      });
    });
    document.querySelector('#varga-city-close')?.addEventListener('click', () => {
      vState.cityPickerOpen = false;
      rerender();
    });
    return;
  }

  document.querySelector('#varga-open-city')?.addEventListener('click', () => {
    const form = document.querySelector('#varga-form');
    if (form) {
      const fd = Object.fromEntries(new FormData(form).entries());
      vState.name = String(fd.name || '');
      vState.day = String(fd.day || vState.day);
      vState.month = String(fd.month || vState.month);
      vState.year = String(fd.year || vState.year);
      const [h = '0', m = '0', s = '0'] = String(fd.time || '00:00:00').split(':');
      vState.hour = h; vState.min = m; vState.sec = s;
      vState.ayanamsaIndex = Number(fd.ayanamsaIndex ?? vState.ayanamsaIndex);
    }
    vState.cityPickerOpen = true;
    rerender();
  });

  document.querySelector('#varga-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (vState.busy) return;
    const fd = Object.fromEntries(new FormData(e.currentTarget).entries());
    const [h = '0', m = '0', s = '0'] = String(fd.time || '00:00:00').split(':');
    vState.name = String(fd.name || '').trim();
    vState.day = String(fd.day || '');
    vState.month = String(fd.month || '');
    vState.year = String(fd.year || '');
    vState.hour = h; vState.min = m; vState.sec = s;
    vState.lat = String(fd.lat || '16.8409');
    vState.lon = String(fd.lon || '96.1735');
    vState.tz = String(fd.tz || '6.5');
    vState.ayanamsaIndex = Number(fd.ayanamsaIndex ?? 1);
    vState.busy = true;
    vState.error = '';
    rerender();
    try {
      vState.result = await calculate({
        name: vState.name || 'ဇာတာရှင်',
        day: vState.day,
        month: vState.month,
        year: vState.year,
        hour: vState.hour,
        min: vState.min,
        sec: vState.sec,
        lat: vState.lat,
        lon: vState.lon,
        tz: vState.tz,
        cityName: vState.cityName,
        ayanamsaIndex: vState.ayanamsaIndex,
        isHorary: false,
        isTSPHorary: false
      });
      vState.screen = 'result';
    } catch (err) {
      vState.error = err?.message || 'တွက်ချက်မှု မအောင်မြင်ပါ။ အချက်အလက်များ ပြန်စစ်ပါ။';
    } finally {
      vState.busy = false;
      rerender();
    }
  });

  document.querySelector('#varga-edit-input')?.addEventListener('click', () => {
    vState.screen = 'input';
    rerender();
  });

  document.querySelectorAll('[data-varga-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      vState.tab = btn.dataset.vargaTab;
      rerender();
    });
  });

  document.querySelectorAll('[data-varga-pick]').forEach(btn => {
    btn.addEventListener('click', () => {
      vState.varga = btn.dataset.vargaPick;
      rerender();
    });
  });

  document.querySelector('#varga-chart-style')?.addEventListener('change', e => {
    vState.style = e.target.value;
    rerender();
  });
}
