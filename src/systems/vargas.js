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
import {
  D3_BOOK_DATA,
  D4_BOOK_DATA,
  getDrekkanaModalityPart
} from './varga-data/varga_d3_d4.js';
import {
  D5_BOOK_DATA,
  D6_BOOK_DATA,
  D7_BOOK_DATA,
  D8_BOOK_DATA
} from './varga-data/varga_d5_d8.js';
import {
  D9_BOOK_DATA,
  D10_BOOK_DATA,
  D11_BOOK_DATA
} from './varga-data/varga_d9_d11.js';
import {
  D12_BOOK_DATA,
  D16_BOOK_DATA,
  D20_BOOK_DATA,
  D24_BOOK_DATA,
  D27_BOOK_DATA
} from './varga-data/varga_d12_d27.js';
import {
  D30_BOOK_DATA,
  D40_BOOK_DATA,
  D45_BOOK_DATA
} from './varga-data/varga_d30_d60.js';
import {
  SHASHTIAMSA_LIST,
  D60_READINGS,
  D60_HOUSE_READINGS,
  D60_HOUSE_LORD_READINGS,
  D60_SIGN_READINGS
} from './varga-data/varga_d60.js';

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

const PLANET_KEY = {
  'တနင်္ဂနွေ': 'sun',
  'တနင်္လာ': 'moon',
  'အင်္ဂါ': 'mars',
  'ဗုဒ္ဓဟူး': 'mercury',
  'ကြာသပတေး': 'jupiter',
  'သောကြာ': 'venus',
  'စနေ': 'saturn'
};

const COMBUST_ORB = {
  'တနင်္လာ': 12,
  'အင်္ဂါ': 17,
  'ဗုဒ္ဓဟူး': 14,
  'ကြာသပတေး': 11,
  'သောကြာ': 10,
  'စနေ': 15
};

const MOOLATRIKONA_SIGN = { 'တနင်္ဂနွေ': 4, 'တနင်္လာ': 1, 'အင်္ဂါ': 0, 'ဗုဒ္ဓဟူး': 5, 'ကြာသပတေး': 8, 'သောကြာ': 6, 'စနေ': 10 };
const MALEFIC_NAMES = new Set(['တနင်္ဂနွေ', 'အင်္ဂါ', 'စနေ', 'ရာဟု', 'ကိတ်']);
const BENEFIC_NAMES = new Set(['တနင်္လာ', 'ဗုဒ္ဓဟူး', 'ကြာသပတေး', 'သောကြာ']);
const WEEKDAY_PLANET = ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ', 'ဗုဒ္ဓဟူး', 'ကြာသပတေး', 'သောကြာ', 'စနေ'];

function planetMmFull(pName) {
  return pName === 'တနင်္လာ' ? 'တနင်္လာဂြိုဟ်' : pName;
}

function angularDist(a, b) {
  const d = Math.abs(normalize(a) - normalize(b));
  return d > 180 ? 360 - d : d;
}

function getBirthWeekdayPlanet() {
  const dt = new Date(Number(vState.year), Number(vState.month) - 1, Number(vState.day));
  const dow = Number.isNaN(dt.getTime()) ? 0 : dt.getDay();
  return WEEKDAY_PLANET[dow] || 'တနင်္ဂနွေ';
}

function renderReadingCard(title, badge, items) {
  if (!items.length) return '';
  return `
    <article class="ak-card" style="margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
        <h4 style="margin:0;color:#4f46e5">${escHtml(title)}</h4>
        ${badge ? `<span class="ak-badge">${escHtml(badge)}</span>` : ''}
      </div>
      ${items.map(it => `
        <div style="padding:8px 10px;border-radius:10px;background:#f8f7ff;border-left:3px solid #6366f1;margin-top:8px">
          <strong style="display:block;font-size:12.5px;color:#3730a3;margin-bottom:4px">${escHtml(it.badge)}</strong>
          <p style="margin:0;font-size:13.5px;line-height:1.68;color:#1e293b">${escHtml(it.text)}</p>
        </div>
      `).join('')}
    </article>
  `;
}

function renderD3AutoReadings(r, english) {
  const d3 = buildVargaChartData(r, 3);
  const ascSignD1 = Math.floor(normalize(r.cusps[0].longitude) / 30);
  const ascSignD3 = Math.floor(normalize(d3.cusps[0].longitude) / 30);
  const ascLordD3 = SIGN_LORDS[ascSignD3];
  const ascLordD1 = SIGN_LORDS[ascSignD1];
  const natalSigns = {};
  for (const p of r.planets) natalSigns[p.name] = Math.floor(normalize(p.longitude) / 30);

  const planetCards = SEVEN_PLANETS.map(pName => {
    const pD1 = r.planets.find(x => x.name === pName);
    const pD3 = d3.planets.find(x => x.name === pName);
    if (!pD1 || !pD3) return '';
    const lonD1 = normalize(pD1.longitude);
    const signD1 = Math.floor(lonD1 / 30);
    const degD1 = lonD1 % 30;
    const d3Sign = Math.floor(normalize(pD3.longitude) / 30);
    const mp = getDrekkanaModalityPart(signD1, degD1);
    const pKey = PLANET_KEY[pName];
    const text = D3_BOOK_DATA.planets[pKey]?.[mp.key] || '';
    if (!text) return '';
    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      `${SIGN_MM[d3Sign]} · ${mp.label}`,
      [{ badge: `${SIGN_MM[signD1]}ရာသီ (${mp.label})`, text }]
    );
  }).join('');

  const lagnaCard = renderReadingCard(
    'လဂ်စီးတြင်းအဟော (ဆရာဒဂုန်မူ)',
    `D3 လဂ်: ${SIGN_MM[ascSignD3]} (${planetMmFull(ascLordD3)})`,
    [{ badge: `လဂ်စီးတြင်းသခင် — ${planetMmFull(ascLordD3)}`, text: D3_BOOK_DATA.lagnaDrekkanaLord[PLANET_KEY[ascLordD3]] || '' }]
  );

  const lagnaLordObjD3 = d3.planets.find(x => x.name === ascLordD1);
  const llD3Sign = lagnaLordObjD3 ? Math.floor(normalize(lagnaLordObjD3.longitude) / 30) : ascSignD3;
  const llDig = getDignityKey(ascLordD1, llD3Sign, natalSigns);
  const llElem = ['fire', 'earth', 'air', 'water'][llD3Sign % 4];
  const llMatchedKeys = new Set([llElem]);
  if (llDig === 'exalted') llMatchedKeys.add('exalted');
  else if (llDig === 'own') llMatchedKeys.add('own');
  else if (llDig === 'greatFriend' || llDig === 'friend') llMatchedKeys.add('friend');
  else if (llDig === 'enemy' || llDig === 'greatEnemy') llMatchedKeys.add('enemy');
  else if (llDig === 'debilitated') llMatchedKeys.add('debilitated');

  const llMatchedItems = D3_BOOK_DATA.lagnaLordDrekkana
    .filter(x => llMatchedKeys.has(x.key))
    .map(x => ({ badge: x.title, text: x.text }));

  const lagnaLordCard = renderReadingCard(
    `လဂ်သခင် (${planetMmFull(ascLordD1)}) စီးသော တြင်းအဟော`,
    `${SIGN_MM[llD3Sign]}ရာသီ`,
    llMatchedItems
  );

  const eighthSignD1 = (ascSignD1 + 7) % 12;
  const eighthLord = SIGN_LORDS[eighthSignD1];
  const eighthObjD1 = r.planets.find(x => x.name === eighthLord);
  const dangerItems = [];
  if (eighthObjD1) {
    const s = Math.floor(normalize(eighthObjD1.longitude) / 30);
    const partIdx = Math.min(2, Math.floor((normalize(eighthObjD1.longitude) % 30) / 10));
    const partMm = ['ပထမတြင်း', 'ဒုတိယတြင်း', 'တတိယတြင်း'][partIdx];
    dangerItems.push({
      badge: `၈ တန့်သခင် (${planetMmFull(eighthLord)}) · ${SIGN_MM[s]} ${partMm}`,
      text: D3_BOOK_DATA.dangerBySignDrekkana[s]?.[partIdx] || ''
    });
  }
  const marsObjD1 = r.planets.find(x => x.name === 'အင်္ဂါ');
  if (marsObjD1 && eighthLord !== 'အင်္ဂါ') {
    const s = Math.floor(normalize(marsObjD1.longitude) / 30);
    const partIdx = Math.min(2, Math.floor((normalize(marsObjD1.longitude) % 30) / 10));
    const partMm = ['ပထမတြင်း', 'ဒုတိယတြင်း', 'တတိယတြင်း'][partIdx];
    dangerItems.push({
      badge: `အင်္ဂါဂြိုဟ် · ${SIGN_MM[s]} ${partMm}`,
      text: D3_BOOK_DATA.dangerBySignDrekkana[s]?.[partIdx] || ''
    });
  }
  const dangerCard = renderReadingCard('တြင်းနှင့် ဘေးအန္တရာယ် သတိပြုရန်အဟော', '၈ တန့်သခင် / အင်္ဂါ', dangerItems);

  const specialHtml = `
    <details class="ak-card" style="margin-top:10px;padding:10px 12px">
      <summary style="cursor:pointer;font-weight:700;color:#4c1d95;font-size:13.5px">တြင်းအကျိုးပေးနှင့် အထူးမှတ်စုများ (ဆရာဒဂုန်မူ)</summary>
      ${D3_BOOK_DATA.specialNotes.map(n => `
        <div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#f8fafc">
          <strong style="display:block;font-size:12.5px;color:#3730a3;margin-bottom:3px">${escHtml(n.title)}</strong>
          <p style="margin:0;font-size:13px;line-height:1.65;color:#334155">${escHtml(n.text)}</p>
        </div>
      `).join('')}
    </details>
  `;

  return `
    <h3 style="margin:12px 0 8px;color:#1e1b4b">${escHtml(D3_BOOK_DATA.title)}</h3>
    ${planetCards}
    ${lagnaCard}
    ${lagnaLordCard}
    ${dangerCard}
    ${specialHtml}
  `;
}

function renderStandardVargaBookReadings(r, def, bookData, houseLordNum, english) {
  const vChart = buildVargaChartData(r, def.factor);
  const ascSignD1 = Math.floor(normalize(r.cusps[0].longitude) / 30);
  const ascSignV = Math.floor(normalize(vChart.cusps[0].longitude) / 30);
  const vLagnaLord = SIGN_LORDS[ascSignV];
  const natalSigns = {};
  const vSigns = {};
  for (const p of r.planets) natalSigns[p.name] = Math.floor(normalize(p.longitude) / 30);
  for (const p of vChart.planets) vSigns[p.name] = Math.floor(normalize(p.longitude) / 30);
  const sunD1 = r.planets.find(x => x.name === 'တနင်္ဂနွေ');
  const rahuVSign = vSigns['ရာဟု'];
  const ketuVSign = vSigns['ကိတ်'];
  const targetLordName = houseLordNum ? SIGN_LORDS[(ascSignD1 + houseLordNum - 1) % 12] : null;

  const planetCards = SEVEN_PLANETS.map(pName => {
    const pKey = PLANET_KEY[pName];
    const pBook = bookData.planets?.[pKey];
    if (!pBook) return '';
    const vSign = vSigns[pName];
    const house = mod12(vSign - ascSignV) + 1;
    const digKey = getDignityKey(pName, vSign, natalSigns);
    const dig = VIMSHOPAKA_DIGNITY_POINTS[digKey];
    const items = [];

    if (digKey === 'exalted' && pBook.exalted) items.push({ badge: 'ဥစ်မူခြင်း', text: pBook.exalted });
    else if (digKey === 'debilitated' && pBook.debilitated) items.push({ badge: 'နိစ်မူခြင်း', text: pBook.debilitated });
    else if (digKey === 'own' && pBook.own) items.push({ badge: 'မိမိအိမ်တွင် ရပ်ခြင်း', text: pBook.own });
    else if ((digKey === 'greatFriend' || digKey === 'friend') && pBook.friend) items.push({ badge: 'မိတ်အိမ်တွင် ရပ်ခြင်း', text: pBook.friend });
    else if ((digKey === 'enemy' || digKey === 'greatEnemy') && pBook.enemy) items.push({ badge: 'ရန်အိမ်တွင် ရပ်ခြင်း', text: pBook.enemy });

    if (MOOLATRIKONA_SIGN[pName] === vSign && pBook.moolatrikona) {
      items.push({ badge: 'မူလတြိဂုဏ်းအိမ်တွင် ရပ်ခြင်း', text: pBook.moolatrikona });
    }
    if (pName !== 'တနင်္ဂနွေ' && sunD1 && pBook.combust) {
      const pD1 = r.planets.find(x => x.name === pName);
      if (pD1 && angularDist(pD1.longitude, sunD1.longitude) <= (COMBUST_ORB[pName] || 12)) {
        items.push({ badge: 'အတ္တမူခြင်း (တနင်္ဂနွေနှင့်နီးကပ်)', text: pBook.combust });
      }
    }
    if ((vSign === rahuVSign || vSign === ketuVSign) && pBook.rahu_ketu) {
      items.push({ badge: 'ရာဟု/ကိတ် ကြတ်ခြင်း', text: pBook.rahu_ketu });
    }
    if (vSign === vSigns[vLagnaLord] && pName !== vLagnaLord && pBook.conj_lagna_lord) {
      items.push({ badge: `လဂ်သခင် (${planetMmFull(vLagnaLord)}) နှင့် ပူးခြင်း`, text: pBook.conj_lagna_lord });
    }
    const sameSignMalefic = vChart.planets.some(x => x.name !== pName && vSigns[x.name] === vSign && MALEFIC_NAMES.has(x.name));
    if (sameSignMalefic && pBook.papa_conj) {
      items.push({ badge: 'ပါပဂြိုဟ်များနှင့် ပူးယှဉ်ခြင်း', text: pBook.papa_conj });
    }
    const prevS = mod12(vSign - 1);
    const nextS = mod12(vSign + 1);
    const prevPlanets = vChart.planets.filter(x => x.name !== pName && vSigns[x.name] === prevS);
    const nextPlanets = vChart.planets.filter(x => x.name !== pName && vSigns[x.name] === nextS);
    if (pBook.papa_kartari && prevPlanets.some(x => MALEFIC_NAMES.has(x.name)) && nextPlanets.some(x => MALEFIC_NAMES.has(x.name))) {
      items.push({ badge: 'ပါပဂြိုဟ်များ ညှပ်ခြင်း (ပါပကတ္တရီ)', text: pBook.papa_kartari });
    }
    if (pBook.saumya_kartari && prevPlanets.some(x => BENEFIC_NAMES.has(x.name)) && nextPlanets.some(x => BENEFIC_NAMES.has(x.name))) {
      items.push({ badge: 'သောမဂြိုဟ်များ ညှပ်ခြင်း (သောမကတ္တရီ)', text: pBook.saumya_kartari });
    }

    if ([1, 4, 7, 10].includes(house) && pBook.kendra) items.push({ badge: `ကိန်းအိမ် (${toMyDigits(house)} တန့်) တွင် ရပ်ခြင်း`, text: pBook.kendra });
    if ([1, 5, 9].includes(house) && pBook.trikona) items.push({ badge: `တြိကောဏအိမ် (${toMyDigits(house)} တန့်) တွင် ရပ်ခြင်း`, text: pBook.trikona });
    if ([6, 8, 12].includes(house) && pBook.dusthana) items.push({ badge: `ဒုဋ္ဌာနအိမ် (${toMyDigits(house)} တန့်) တွင် ရပ်ခြင်း`, text: pBook.dusthana });
    if ([2, 7].includes(house) && pBook.maraka) items.push({ badge: `မာရကအိမ် (${toMyDigits(house)} တန့်) တွင် ရပ်ခြင်း`, text: pBook.maraka });

    const elemKey = ['fire', 'earth', 'air', 'water'][vSign % 4];
    const elemMm = ['တေဇောအိမ်', 'ပထဝီအိမ်', 'ဝါယောအိမ်', 'အာပေါအိမ်'][vSign % 4];
    if (pBook[elemKey]) items.push({ badge: `${elemMm} (${SIGN_MM[vSign]}) တွင် ရပ်ခြင်း`, text: pBook[elemKey] });
    if (targetLordName && pName === targetLordName && pBook.house_lord) {
      items.push({ badge: `${toMyDigits(houseLordNum)} တန့်သခင်အဖြစ် ရပ်ခြင်း`, text: pBook.house_lord });
    }

    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      `${SIGN_MM[vSign]} · ${toMyDigits(house)} တန့် · ${dig.labelMm}`,
      items
    );
  }).join('');

  let houseLordHtml = '';
  const hlMap = bookData.fourthLordInD4 || bookData.houseLordReadings;
  if (houseLordNum && hlMap) {
    const hLord = targetLordName;
    const hLordVSign = vSigns[hLord];
    const hLordVSignLord = SIGN_LORDS[hLordVSign];
    const hlItems = [];
    if (hlMap[PLANET_KEY[hLordVSignLord]]) hlItems.push({ badge: `${toMyDigits(houseLordNum)} တန့်သခင် (${planetMmFull(hLord)}) သည် ${planetMmFull(hLordVSignLord)}အိမ် စီးခြင်း`, text: hlMap[PLANET_KEY[hLordVSignLord]] });
    const modKey = ['movable', 'fixed', 'dual'][hLordVSign % 3];
    const modMm = ['စရရာသီ', 'ထိရရာသီ', 'ဒွေးဒဟရာသီ'][hLordVSign % 3];
    if (hlMap[modKey]) hlItems.push({ badge: `${modMm} စီးခြင်း`, text: hlMap[modKey] });
    const parKey = hLordVSign % 2 === 0 ? 'odd' : 'even';
    if (hlMap[parKey]) hlItems.push({ badge: hLordVSign % 2 === 0 ? 'ဝိသမရာသီ စီးခြင်း' : 'သမရာသီ စီးခြင်း', text: hlMap[parKey] });
    const eKey = ['fire', 'earth', 'air', 'water'][hLordVSign % 4];
    const eMm = ['တေဇောရာသီ', 'ပထဝီရာသီ', 'ဝါယောရာသီ', 'အာပေါရာသီ'][hLordVSign % 4];
    if (hlMap[eKey]) hlItems.push({ badge: `${eMm} စီးခြင်း`, text: hlMap[eKey] });
    houseLordHtml = renderReadingCard(
      `${toMyDigits(houseLordNum)} တန့်သခင် (${planetMmFull(hLord)}) ${def.shortMm}စီးခြင်းအဟော`,
      `${SIGN_MM[hLordVSign]}ရာသီ`,
      hlItems
    );
  }

  let weekdayHtml = '';
  const wdMap = bookData.birthWeekdayInD4Sign || bookData.birthWeekdayInSign;
  if (wdMap) {
    const wdPlanet = getBirthWeekdayPlanet();
    const wdSign = vSigns[wdPlanet];
    if (wdMap[wdSign]) {
      weekdayHtml = renderReadingCard(
        `${def.shortMm}စီးသော မွေးနံ (${planetMmFull(wdPlanet)}) အဟော`,
        `${SIGN_MM[wdSign]}ရာသီ`,
        [{ badge: `${SIGN_MM[wdSign]}ရာသီတွင် မွေးနံ (${planetMmFull(wdPlanet)}) ရပ်ခြင်း`, text: wdMap[wdSign] }]
      );
    }
  }

  let extraHtml = '';
  if (bookData.d10LordsByPlanet) {
    const d10Items = [];
    for (const hNum of [1, 2, 10, 11]) {
      const lordName = SIGN_LORDS[(ascSignD1 + hNum - 1) % 12];
      const lordD10Sign = vSigns[lordName];
      const signLordKey = PLANET_KEY[SIGN_LORDS[lordD10Sign]];
      const txt = bookData.d10LordsByPlanet[signLordKey]?.[`lord_${hNum}`];
      if (txt) {
        d10Items.push({
          badge: `${toMyDigits(hNum)} တန့်သခင် (${planetMmFull(lordName)}) သည် ${planetMmFull(SIGN_LORDS[lordD10Sign])}အိမ် (${SIGN_MM[lordD10Sign]}) စီးခြင်း`,
          text: txt
        });
      }
    }
    extraHtml += renderReadingCard('ဒသသင်းဝဂ္ဂ ဘာဝသခင် (၁၊ ၂၊ ၁၀၊ ၁၁ တန့်) အဟော', 'D10 ဘာဝသခင်', d10Items);
  }
  if (bookData.lagnaInSign && bookData.lagnaInSign[ascSignV]) {
    const lagItems = [{
      badge: `လဂ်သည် ${SIGN_MM[ascSignV]}ရာသီ စီးခြင်း`,
      text: bookData.lagnaInSign[ascSignV]
    }];
    if (bookData.lagnaVargottamaNote && ascSignD1 === ascSignV) {
      lagItems.push({ badge: 'ဝဂ္ဂုတ္တမလဂ် အထူးမှတ်ချက်', text: bookData.lagnaVargottamaNote });
    }
    extraHtml += renderReadingCard(`လဂ်စီး ${def.shortMm}အဟော`, `${SIGN_MM[ascSignV]}ရာသီ`, lagItems);
  }
  if (bookData.lagnaLordInVarga && bookData.lagnaLordInVarga[PLANET_KEY[SIGN_LORDS[ascSignV]]]) {
    const llKey = PLANET_KEY[SIGN_LORDS[ascSignV]];
    extraHtml += renderReadingCard(`လဂ်စီး ${def.shortMm}သခင်အဟော`, `${SIGN_MM[ascSignV]} (${planetMmFull(SIGN_LORDS[ascSignV])})`, [{
      badge: `လဂ်သည် ${planetMmFull(SIGN_LORDS[ascSignV])}${def.shortMm} စီးခြင်း`,
      text: bookData.lagnaLordInVarga[llKey]
    }]);
  }
  if (bookData.lifespanTable) {
    const lagnaLordName = SIGN_LORDS[ascSignD1];
    const moonSignD1 = natalSigns['တနင်္လာ'];
    const moonLordName = SIGN_LORDS[moonSignD1];
    const m1 = ['movable', 'fixed', 'dual'][vSigns[lagnaLordName] % 3];
    const m2 = ['movable', 'fixed', 'dual'][vSigns[moonLordName] % 3];
    const modMm = { movable: 'စရ', fixed: 'ထိရ', dual: 'ဒွေးဒဟ' };
    const span = bookData.lifespanTable[`${m1}+${m2}`];
    if (span) {
      extraHtml += renderReadingCard('အသက်အတိုအရှည်နှင့် ဒွါဒသင်းဝဂ္ဂ', span, [{
        badge: `လဂ်သခင် (${modMm[m1]}) + စန်းအိမ်ရှင် (${modMm[m2]})`,
        text: `လဂ်သခင် (${planetMmFull(lagnaLordName)}) ဒွါဒသင်းစီးရာသီ (${modMm[m1]}) နှင့် စန်းအိမ်ရှင် (${planetMmFull(moonLordName)}) ဒွါဒသင်းစီးရာသီ (${modMm[m2]}) ပေါင်းစပ်ချက်အရ — ${span} ဖြစ်ပါသည်။`
      }]);
    }
  }

  if (bookData.vargaHouseLords) {
    const vhl = bookData.vargaHouseLords;
    const matchedVhl = [];
    for (let h = 1; h <= 12; h++) {
      const hSign = (ascSignD1 + h - 1) % 12;
      if (SIGN_LORDS[hSign] === vLagnaLord && vhl[`lord_${h}`]) {
        matchedVhl.push({
          badge: `${def.shortMm}လဂ်သခင် (${planetMmFull(vLagnaLord)}) — မူလ ${toMyDigits(h)} တန့်သခင်`,
          text: vhl[`lord_${h}`]
        });
      }
    }
    const eKey = ['fire', 'earth', 'air', 'water'][ascSignV % 4];
    const eMm = ['တေဇောအိမ်ရှင်', 'ပထဝီအိမ်ရှင်', 'ဝါယောအိမ်ရှင်', 'အာပေါအိမ်ရှင်'][ascSignV % 4];
    if (vhl[eKey]) {
      matchedVhl.push({ badge: `${eMm} (${SIGN_MM[ascSignV]}) စီးခြင်း`, text: vhl[eKey] });
    }
    if (matchedVhl.length) {
      extraHtml += renderReadingCard(`${def.shortMm}စီးသော ဘာဝသခင်အဟော`, `${SIGN_MM[ascSignV]} (${planetMmFull(vLagnaLord)})`, matchedVhl);
    }
    const allLordsHtml = Array.from({ length: 12 }, (_, idx) => {
      const h = idx + 1;
      const txt = vhl[`lord_${h}`];
      if (!txt) return '';
      return `<div style="margin-top:8px;padding:8px 10px;border-radius:8px;background:#f8fafc"><strong style="display:block;font-size:12.5px;color:#3730a3;margin-bottom:3px">${toMyDigits(h)} တန့်သခင် စီးခြင်း</strong><p style="margin:0;font-size:13px;line-height:1.65;color:#334155">${escHtml(txt)}</p></div>`;
    }).join('');
    if (allLordsHtml) {
      extraHtml += `<details class="ak-card" style="margin-top:8px;padding:10px 12px"><summary style="cursor:pointer;font-weight:700;color:#4c1d95;font-size:13.5px">${escHtml(def.shortMm)} ဘာဝသခင် ၁၂ ပါး အဟောအားလုံး ကြည့်ရန်</summary>${allLordsHtml}</details>`;
    }
  }

  return `
    <h3 style="margin:12px 0 8px;color:#1e1b4b">${escHtml(bookData.title)}</h3>
    ${planetCards}
    ${houseLordHtml}
    ${weekdayHtml}
    ${extraHtml}
  `;
}

function renderD30AutoReadings(r, english) {
  const d30 = buildVargaChartData(r, 30);
  const ascSignD1 = Math.floor(normalize(r.cusps[0].longitude) / 30);
  const ascSignD30 = Math.floor(normalize(d30.cusps[0].longitude) / 30);
  const d30Signs = {};
  for (const p of d30.planets) d30Signs[p.name] = Math.floor(normalize(p.longitude) / 30);

  const planetCards = SEVEN_PLANETS.map(pName => {
    const pKey = PLANET_KEY[pName];
    const d30Sign = d30Signs[pName];
    const trimLord = SIGN_LORDS[d30Sign];
    const trimKey = PLANET_KEY[trimLord];
    const trimTable = D30_BOOK_DATA.byTrimsamsaLord?.[trimKey];
    if (!trimTable) return '';
    const items = [];
    if (trimTable[pKey]) {
      items.push({ badge: `${planetMmFull(trimLord)}တိံသင်း (${SIGN_MM[d30Sign]}) တွင် ${planetMmFull(pName)} ရပ်ခြင်း`, text: trimTable[pKey] });
    }
    for (let h = 1; h <= 12; h++) {
      if (SIGN_LORDS[(ascSignD1 + h - 1) % 12] === pName && trimTable[`lord_${h}`]) {
        items.push({ badge: `${planetMmFull(trimLord)}တိံသင်းတွင် ${toMyDigits(h)} တန့်သခင်အဖြစ် ရပ်ခြင်း`, text: trimTable[`lord_${h}`] });
      }
    }
    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      `${SIGN_MM[d30Sign]} · ${planetMmFull(trimLord)}တိံသင်း`,
      items
    );
  }).join('');

  const signToGroup = s => {
    if (s === 0 || s === 7) return 'mars_sign';
    if (s === 1 || s === 6) return 'venus_sign';
    if (s === 2 || s === 5) return 'mercury_sign';
    if (s === 3) return 'moon_sign';
    if (s === 4) return 'sun_sign';
    if (s === 8 || s === 11) return 'jupiter_sign';
    return 'saturn_sign';
  };
  const ascTrimLordKey = PLANET_KEY[SIGN_LORDS[ascSignD30]];
  const moonD1Sign = Math.floor(normalize(r.planets.find(x => x.name === 'တနင်္လာ').longitude) / 30);
  const moonTrimLordKey = PLANET_KEY[SIGN_LORDS[d30Signs['တနင်္လာ']]];
  const lmItems = [];
  const lagTxt = D30_BOOK_DATA.lagnaMoonInTrimsamsa?.[signToGroup(ascSignD1)]?.[ascTrimLordKey];
  if (lagTxt) lmItems.push({ badge: `လဂ် (${SIGN_MM[ascSignD1]}) သည် ${planetMmFull(SIGN_LORDS[ascSignD30])}တိံသင်း စီးခြင်း`, text: lagTxt });
  const moonTxt = D30_BOOK_DATA.lagnaMoonInTrimsamsa?.[signToGroup(moonD1Sign)]?.[moonTrimLordKey];
  if (moonTxt) lmItems.push({ badge: `တနင်္လာဂြိုဟ် (${SIGN_MM[moonD1Sign]}) သည် ${planetMmFull(SIGN_LORDS[d30Signs['တနင်္လာ']])}တိံသင်း စီးခြင်း`, text: moonTxt });
  if (D30_BOOK_DATA.lagnaMoonInTrimsamsa?.note) lmItems.push({ badge: 'မှတ်ချက်', text: D30_BOOK_DATA.lagnaMoonInTrimsamsa.note });

  const lmCard = renderReadingCard('လဂ်စန်းစီး တိံသင်းအဟော (ဆရာဒဂုန်မူ)', `${SIGN_MM[ascSignD30]}တိံသင်း`, lmItems);

  return `
    <h3 style="margin:12px 0 8px;color:#1e1b4b">${escHtml(D30_BOOK_DATA.title)}</h3>
    ${planetCards}
    ${lmCard}
  `;
}

function renderD9AutoReadings(r, english) {
  const d9 = buildVargaChartData(r, 9);
  const ascSignD1 = Math.floor(normalize(r.cusps[0].longitude) / 30);
  const ascSignD9 = Math.floor(normalize(d9.cusps[0].longitude) / 30);
  const natalSigns = {};
  const d9Signs = {};
  for (const p of r.planets) natalSigns[p.name] = Math.floor(normalize(p.longitude) / 30);
  for (const p of d9.planets) d9Signs[p.name] = Math.floor(normalize(p.longitude) / 30);
  const moonSignD1 = natalSigns['တနင်္လာ'];

  const planetCards = SEVEN_PLANETS.map(pName => {
    const pKey = PLANET_KEY[pName];
    const pBook = D9_BOOK_DATA.planets?.[pKey];
    if (!pBook) return '';
    const d1Sign = natalSigns[pName];
    const d9Sign = d9Signs[pName];
    const d9House = mod12(d9Sign - ascSignD9) + 1;
    const digKey = getDignityKey(pName, d9Sign, natalSigns);
    const dig = VIMSHOPAKA_DIGNITY_POINTS[digKey];
    const items = [];

    if (d1Sign === d9Sign && pBook.vargottama) items.push({ badge: 'ဝဂ္ဂုတ္တမ နဝင်းစီးခြင်း', text: pBook.vargottama });
    if (digKey === 'exalted' && pBook.exalted) items.push({ badge: 'ဥစ်နဝင်းစီးခြင်း', text: pBook.exalted });
    else if (digKey === 'debilitated' && pBook.debilitated) items.push({ badge: 'နိစ်နဝင်းစီးခြင်း', text: pBook.debilitated });
    else if (digKey === 'own' && pBook.own) items.push({ badge: 'ကသစ်နဝင်းစီးခြင်း', text: pBook.own });
    else if ((digKey === 'greatFriend' || digKey === 'friend') && pBook.friend) items.push({ badge: 'မိတ်နဝင်းစီးခြင်း', text: pBook.friend });
    else if ((digKey === 'enemy' || digKey === 'greatEnemy') && pBook.enemy) items.push({ badge: 'ရန်နဝင်းစီးခြင်း', text: pBook.enemy });
    if (MOOLATRIKONA_SIGN[pName] === d9Sign && pBook.moolatrikona) items.push({ badge: 'မူလတြိဂုဏ်းနဝင်းစီးခြင်း', text: pBook.moolatrikona });

    const eKey = ['fire', 'earth', 'air', 'water'][d9Sign % 4];
    const eMm = ['တေဇောနဝင်း', 'ပထဝီနဝင်း', 'ဝါယောနဝင်း', 'အာပေါနဝင်း'][d9Sign % 4];
    if (pBook[eKey]) items.push({ badge: `${eMm} (${SIGN_MM[d9Sign]}) စီးခြင်း`, text: pBook[eKey] });
    const parKey = d9Sign % 2 === 0 ? 'odd' : 'even';
    if (pBook[parKey]) items.push({ badge: d9Sign % 2 === 0 ? 'ဝိသမနဝင်းစီးခြင်း' : 'သမနဝင်းစီးခြင်း', text: pBook[parKey] });
    const d9SignLord = SIGN_LORDS[d9Sign];
    if (MALEFIC_NAMES.has(d9SignLord) && pBook.papa) items.push({ badge: 'ပါပနဝင်းစီးခြင်း', text: pBook.papa });
    if (BENEFIC_NAMES.has(d9SignLord) && pBook.saumya) items.push({ badge: 'သောမနဝင်းစီးခြင်း', text: pBook.saumya });
    if (d9Sign === moonSignD1 && pBook.moon_sign) items.push({ badge: 'စန်းရာသီနဝင်းစီးခြင်း', text: pBook.moon_sign });

    const lordHouse = mod12(d9Sign - ascSignD1) + 1;
    if (pBook[`lord_${lordHouse}`]) {
      items.push({ badge: `${toMyDigits(lordHouse)} တန့်သခင်အိမ် နဝင်းစီးခြင်း`, text: pBook[`lord_${lordHouse}`] });
    }
    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      `${SIGN_MM[d9Sign]} · ${toMyDigits(d9House)} တန့် · ${dig.labelMm}`,
      items
    );
  }).join('');

  const extras = [];
  const ascLordD9Key = PLANET_KEY[SIGN_LORDS[ascSignD9]];
  if (D9_BOOK_DATA.lagnaNavamsaLord?.[ascLordD9Key]) {
    extras.push(renderReadingCard('လဂ်စီးနဝင်းသခင်အဟော', `${SIGN_MM[ascSignD9]} (${planetMmFull(SIGN_LORDS[ascSignD9])})`, [{
      badge: `လဂ်သည် ${planetMmFull(SIGN_LORDS[ascSignD9])}နဝင်း စီးခြင်း`,
      text: D9_BOOK_DATA.lagnaNavamsaLord[ascLordD9Key]
    }]));
  }
  const lord10 = SIGN_LORDS[(ascSignD1 + 9) % 12];
  const lord10D9LordKey = PLANET_KEY[SIGN_LORDS[d9Signs[lord10]]];
  if (D9_BOOK_DATA.careerBy10thLordNavamsa?.[lord10D9LordKey]) {
    extras.push(renderReadingCard('၁၀ တန့်သခင် နဝင်းအရ အသက်မွေးဝမ်းကျောင်း', `${planetMmFull(lord10)} → ${SIGN_MM[d9Signs[lord10]]}`, [{
      badge: `၁၀ တန့်သခင်သည် ${planetMmFull(SIGN_LORDS[d9Signs[lord10]])}နဝင်း စီးခြင်း`,
      text: D9_BOOK_DATA.careerBy10thLordNavamsa[lord10D9LordKey]
    }]));
  }
  const lord7 = SIGN_LORDS[(ascSignD1 + 6) % 12];
  const lord7D9LordKey = PLANET_KEY[SIGN_LORDS[d9Signs[lord7]]];
  if (D9_BOOK_DATA.marriageBy7thNavamsa?.[lord7D9LordKey]) {
    extras.push(renderReadingCard('၇ တန့်သခင် နဝင်းအရ အိမ်ထောင်ရေးအဟော', `${planetMmFull(lord7)} → ${SIGN_MM[d9Signs[lord7]]}`, [{
      badge: `၇ တန့်သခင်သည် ${planetMmFull(SIGN_LORDS[d9Signs[lord7]])}နဝင်း စီးခြင်း`,
      text: D9_BOOK_DATA.marriageBy7thNavamsa[lord7D9LordKey]
    }]));
  }

  let akPlanet = SEVEN_PLANETS[0];
  let akDeg = -1;
  for (const pName of SEVEN_PLANETS) {
    const pObj = r.planets.find(x => x.name === pName);
    if (pObj) {
      const degInSign = normalize(pObj.longitude) % 30;
      if (degInSign > akDeg) { akDeg = degInSign; akPlanet = pName; }
    }
  }
  const akD9Sign = d9Signs[akPlanet];
  const akItems = [];
  if (D9_BOOK_DATA.atmakarakaNavamsaSign?.[akD9Sign]) {
    akItems.push({ badge: `အတ္တကာရက (${planetMmFull(akPlanet)}) သည် ${SIGN_MM[akD9Sign]}နဝင်း စီးခြင်း`, text: D9_BOOK_DATA.atmakarakaNavamsaSign[akD9Sign] });
  }
  for (const p of d9.planets) {
    if (p.name !== akPlanet && d9Signs[p.name] === akD9Sign) {
      const k = PLANET_KEY[p.name] || (p.name === 'ရာဟု' ? 'rahu' : p.name === 'ကိတ်' ? 'ketu' : null);
      if (k && D9_BOOK_DATA.atmakarakaConjPlanet?.[k]) {
        akItems.push({ badge: `အတ္တကာရကနဝင်းတွင် ${planetMmFull(p.name)} နှင့် ပူးခြင်း`, text: D9_BOOK_DATA.atmakarakaConjPlanet[k] });
      }
    }
  }
  if (akItems.length) {
    extras.push(renderReadingCard('အတ္တကာရက (Atmakaraka) နဝင်းအဟော', `${planetMmFull(akPlanet)} · ${SIGN_MM[akD9Sign]}`, akItems));
  }

  const moonD9Sign = d9Signs['တနင်္လာ'];
  const moonNavItems = [];
  if (D9_BOOK_DATA.saravaliMoonNavamsa?.[moonD9Sign]) {
    moonNavItems.push({ badge: `သာရဝလီကျမ်း — တနင်္လာဂြိုဟ် ${SIGN_MM[moonD9Sign]}နဝင်းစီးခြင်း`, text: D9_BOOK_DATA.saravaliMoonNavamsa[moonD9Sign] });
  }
  if (D9_BOOK_DATA.phaladeepikaMoonNavamsa?.[moonD9Sign]) {
    moonNavItems.push({ badge: `ဖလဒီပိကာကျမ်း — တနင်္လာဂြိုဟ် ${SIGN_MM[moonD9Sign]}နဝင်းစီးခြင်း`, text: D9_BOOK_DATA.phaladeepikaMoonNavamsa[moonD9Sign] });
  }
  if (moonNavItems.length) {
    extras.push(renderReadingCard('တနင်္လာဂြိုဟ်စီး နဝင်းအဟော (သာရဝလီ နှင့် ဖလဒီပိကာ)', `${SIGN_MM[moonD9Sign]}နဝင်း`, moonNavItems));
  }

  return `
    <h3 style="margin:12px 0 8px;color:#1e1b4b">${escHtml(D9_BOOK_DATA.title)}</h3>
    ${planetCards}
    ${extras.join('')}
  `;
}

function getShashtiamsaInfo(longitude) {
  const lon = normalize(longitude);
  const sign = Math.floor(lon / 30);
  const deg = lon % 30;
  const oddSign = sign % 2 === 0;
  const part = Math.min(59, Math.floor((deg * 60) / 30));
  const num = oddSign ? part + 1 : 60 - part;
  const meta = SHASHTIAMSA_LIST[num - 1] || { id: num, name: '', good: true };
  return { num, ...meta };
}

function renderD60AutoReadings(r, english) {
  const d60 = buildVargaChartData(r, 60);
  const ascSignD1 = Math.floor(normalize(r.cusps[0].longitude) / 30);
  const ascSignD60 = Math.floor(normalize(d60.cusps[0].longitude) / 30);
  const ascInfo = getShashtiamsaInfo(r.cusps[0].longitude);
  const d60Signs = {};
  const d60Infos = {};
  for (const p of r.planets) d60Infos[p.name] = getShashtiamsaInfo(p.longitude);
  for (const p of d60.planets) d60Signs[p.name] = Math.floor(normalize(p.longitude) / 30);

  const planetCards = SEVEN_PLANETS.map(pName => {
    const pKey = PLANET_KEY[pName];
    const info = d60Infos[pName];
    const d60Sign = d60Signs[pName];
    const house = mod12(d60Sign - ascSignD60) + 1;
    const readingText = D60_READINGS[info.num]?.[pKey] || '';
    const qualityLabel = info.good ? 'ကောင်းတဲ့ဆဋ္ဌိသင်းဝဂ္ဂ' : 'မကောင်းတဲ့ဆဋ္ဌိသင်းဝဂ္ဂ';
    const items = [];
    if (readingText) {
      items.push({
        badge: `${toMyDigits(info.num)}။ ${info.name}ဝဂ္ဂ (${qualityLabel})`,
        text: readingText
      });
    }
    const houseReading = D60_HOUSE_READINGS[house]?.[info.good ? 'good' : 'bad'];
    if (houseReading) {
      items.push({
        badge: `${toMyDigits(house)} တန့်ဘာဝ (${info.good ? 'ကောင်းတဲ့' : 'ဆိုးတဲ့'}ဆဋ္ဌိသင်းဝဂ္ဂစီးမှု)`,
        text: houseReading
      });
    }
    const signReading = D60_SIGN_READINGS[d60Sign]?.[info.good ? 'good' : 'bad'];
    if (signReading) {
      items.push({
        badge: `${SIGN_MM[d60Sign]}ရာသီ (${info.good ? 'ကောင်းတဲ့' : 'ဆိုးတဲ့'}ဆဋ္ဌိသင်းဝဂ္ဂစီးမှု)`,
        text: signReading
      });
    }
    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      `${toMyDigits(info.num)}။ ${info.name} · ${SIGN_MM[d60Sign]} (${toMyDigits(house)} တန့်)`,
      items
    );
  }).join('');

  const lagnaItems = [];
  const ascSignReading = D60_SIGN_READINGS[ascSignD60]?.[ascInfo.good ? 'good' : 'bad'];
  if (ascSignReading) {
    lagnaItems.push({
      badge: `လဂ် (${toMyDigits(ascInfo.num)}။ ${ascInfo.name} · ${SIGN_MM[ascSignD60]}ရာသီ)`,
      text: ascSignReading
    });
  }
  const lagnaCard = renderReadingCard(
    'လဂ်စီး ဆဋ္ဌိသင်းဝဂ္ဂအဟော',
    `${toMyDigits(ascInfo.num)}။ ${ascInfo.name} (${ascInfo.good ? 'ကောင်း' : 'ဆိုး'})`,
    lagnaItems
  );

  const houseLordBlocks = Array.from({ length: 12 }, (_, idx) => {
    const h = idx + 1;
    const lord = SIGN_LORDS[(ascSignD1 + idx) % 12];
    const lInfo = d60Infos[lord];
    const isGood = lInfo ? lInfo.good : true;
    const txt = D60_HOUSE_LORD_READINGS[h]?.[isGood ? 'good' : 'bad'] || '';
    if (!txt) return '';
    return `
      <details class="ak-card" style="margin-bottom:8px;padding:10px 12px" ${h <= 2 ? 'open' : ''}>
        <summary style="cursor:pointer;font-weight:700;color:#1e1b4b;font-size:13.5px">
          ${escHtml(toMyDigits(h))} တန့်သခင်ဂြိုဟ် (${escHtml(planetMmFull(lord))}) · ${escHtml(toMyDigits(lInfo?.num || 1))}။ ${escHtml(lInfo?.name || '')} (${isGood ? 'ကောင်းတဲ့ဆဋ္ဌိသင်း' : 'ဆိုးတဲ့ဆဋ္ဌိသင်း'})
        </summary>
        <p style="margin:8px 0 0;font-size:13.5px;line-height:1.68;color:#1e293b">${escHtml(txt)}</p>
      </details>
    `;
  }).join('');

  const all60Ref = `
    <details class="ak-card" style="margin-top:10px;padding:10px 12px">
      <summary style="cursor:pointer;font-weight:700;color:#4c1d95;font-size:13.5px">ဆဋ္ဌိသင်းဝဂ္ဂ ၆၀ မျိုး အမည်စာရင်း (အကောင်း / အဆိုး)</summary>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:6px;margin-top:8px">
        ${SHASHTIAMSA_LIST.map(s => `
          <div style="padding:6px 8px;border-radius:8px;font-size:12px;background:${s.good ? '#f0fdf4' : '#fff1f2'};border:1px solid ${s.good ? '#bbf7d0' : '#fecdd3'};color:${s.good ? '#166534' : '#9f1239'}">
            <strong>${escHtml(toMyDigits(s.num))}။ ${escHtml(s.name)}</strong>
            <span style="display:block;font-size:11px;opacity:.85">${s.good ? 'ကောင်းတဲ့ဆဋ္ဌိသင်း' : 'မကောင်းတဲ့ဆဋ္ဌိသင်း'}</span>
          </div>
        `).join('')}
      </div>
    </details>
  `;

  return `
    <h3 style="margin:12px 0 8px;color:#1e1b4b">ဆဋ္ဌိသင်းဝဂ္ဂ (D60) ဂြိုဟ် ၇ လုံး အဟော (ဆရာဒဂုန်မူ)</h3>
    ${planetCards}
    ${lagnaCard}
    <h3 style="margin:16px 0 8px;color:#1e1b4b">ဆဋ္ဌိသင်းဝဂ္ဂစီးတဲ့ ဘာဝသခင် ၁၂ ပါး အဟော</h3>
    ${houseLordBlocks}
    ${all60Ref}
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
    const disp = planetMmFull(pName);
    const note = strong
      ? `${disp}သည် ${def.nameMm} တွင် ${dig.labelMm} (${SIGN_MM[vSign]}ရာသီ၊ ${toMyDigits(house)} တန့်) ၌ အားကောင်းစွာ ရပ်တည်နေသဖြင့် ${def.topics[0]} ဆိုင်ရာ ကောင်းကျိုးများကို ထင်ရှားစွာ ပေးစွမ်းနိုင်သည်။`
      : weak
      ? `${disp}သည် ${def.nameMm} တွင် ${dig.labelMm} (${SIGN_MM[vSign]}ရာသီ၊ ${toMyDigits(house)} တန့်) ၌ အားနည်းနေသဖြင့် ${def.topics[0]} ကိစ္စများတွင် သတိပြုစီမံရန် လိုအပ်သည်။`
      : `${disp}သည် ${def.nameMm} တွင် ${dig.labelMm} (${SIGN_MM[vSign]}ရာသီ၊ ${toMyDigits(house)} တန့်) ၌ သာမန်အနေအထားဖြင့် ရပ်တည်နေသည်။`;
    return `
      <div style="padding:9px 11px;border-radius:10px;background:${strong ? '#f0fdf4' : weak ? '#fff7ed' : '#f8fafc'};border-left:3px solid ${strong ? '#16a34a' : weak ? '#ea580c' : '#64748b'};margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:#0f172a;margin-bottom:3px">
          <span>${escHtml(english ? planetLabel(pName, true) : disp)} · ${escHtml(SIGN_MM[vSign])} (${escHtml(toMyDigits(house))} တန့်)</span>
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
    let readingBody = '';
    if (activeDef.id === 'D2') readingBody = renderD2AutoReadings(r, english);
    else if (activeDef.id === 'D3') readingBody = renderD3AutoReadings(r, english);
    else if (activeDef.id === 'D4') readingBody = renderStandardVargaBookReadings(r, activeDef, D4_BOOK_DATA, 4, english);
    else if (activeDef.id === 'D5') readingBody = renderStandardVargaBookReadings(r, activeDef, D5_BOOK_DATA, 5, english);
    else if (activeDef.id === 'D6') readingBody = renderStandardVargaBookReadings(r, activeDef, D6_BOOK_DATA, 6, english);
    else if (activeDef.id === 'D7') readingBody = renderStandardVargaBookReadings(r, activeDef, D7_BOOK_DATA, 7, english);
    else if (activeDef.id === 'D8') readingBody = renderStandardVargaBookReadings(r, activeDef, D8_BOOK_DATA, 8, english);
    else if (activeDef.id === 'D9') readingBody = renderD9AutoReadings(r, english);
    else if (activeDef.id === 'D10') readingBody = renderStandardVargaBookReadings(r, activeDef, D10_BOOK_DATA, 10, english);
    else if (activeDef.id === 'D11') readingBody = renderStandardVargaBookReadings(r, activeDef, D11_BOOK_DATA, 11, english);
    else if (activeDef.id === 'D12') readingBody = renderStandardVargaBookReadings(r, activeDef, D12_BOOK_DATA, 12, english);
    else if (activeDef.id === 'D16') readingBody = renderStandardVargaBookReadings(r, activeDef, D16_BOOK_DATA, 1, english);
    else if (activeDef.id === 'D20') readingBody = renderStandardVargaBookReadings(r, activeDef, D20_BOOK_DATA, null, english);
    else if (activeDef.id === 'D24') readingBody = renderStandardVargaBookReadings(r, activeDef, D24_BOOK_DATA, null, english);
    else if (activeDef.id === 'D27') readingBody = renderStandardVargaBookReadings(r, activeDef, D27_BOOK_DATA, null, english);
    else if (activeDef.id === 'D30') readingBody = renderD30AutoReadings(r, english);
    else if (activeDef.id === 'D40') readingBody = renderStandardVargaBookReadings(r, activeDef, D40_BOOK_DATA, null, english);
    else if (activeDef.id === 'D45') readingBody = renderStandardVargaBookReadings(r, activeDef, D45_BOOK_DATA, null, english);
    else if (activeDef.id === 'D60') readingBody = renderD60AutoReadings(r, english);
    else readingBody = renderGeneralVargaReadings(r, activeDef, english);
    bodyHtml = `
      ${renderVargaSummaryBox(activeDef)}
      ${readingBody}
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
