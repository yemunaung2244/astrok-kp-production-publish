import { shareChart } from '../community.js';
import { offlineEdition } from '../offline/ui.js';
import { currentWallet } from '../kp-access.js';
import { hasSystemPremiumAccess } from './plans-wallet.js';
import { chargeReading, usageError } from '../offline/paid-usage.js';
import { calculate, SIGN_MM, normalize } from '../kp-core.js';
import { renderKPChart, CHART_STYLES } from '../chart-renderers.js';
import { FAVORITE_CITIES, displayCity, searchCities, loadCityCatalog, offsetForCity } from '../city-catalog.js';
import { planetLabel, degreeLabel } from '../locale.js';
import { escHtml, toMyDigits } from './script-loader.js';
import {
  D1_LAGNA_READINGS,
  D1_MOON_SIGN_READINGS,
  D1_LAGNA_LORD_HOUSE_READINGS,
  D1_PLANET_HOUSE_READINGS,
  D1_DIGNITY_NUANCE,
  D1_YOGA_READINGS
} from './varga-data/varga_d1.js';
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
const savedVargaKey = 'astrok.web.vargas.saved.v1';
const birthFields = ['name', 'day', 'month', 'year', 'hour', 'min', 'sec', 'lat', 'lon', 'tz', 'cityName', 'ayanamsaIndex'];
const birthDetails = profile => Object.fromEntries(birthFields.map(field => [field, profile[field]]));

function savedVargaCharts() {
  const saved = JSON.parse(localStorage.getItem(savedVargaKey) || '[]');
  if (!Array.isArray(saved)) return [];
  return saved.filter(row => row?.profile && birthFields.every(field =>
    typeof row.profile[field] === (field === 'ayanamsaIndex' ? 'number' : 'string')));
}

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
  screen: 'input', // 'input' | 'result' | 'saved'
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
  saveNotice: '',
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

const HOUSE_ORDINALS_MM = [
  'ပထမ', 'ဒုတိယ', 'တတိယ', 'စတုတ္ထ', 'ပဉ္စမ', 'ဆဋ္ဌမ', 'သတ္တမ', 'အဋ္ဌမ',
  'နဝမ', 'ဒသမ', 'ဧကာဒသမ', 'ဒွါဒသမ',
];
const houseOrdinalPattern = new RegExp(
  `(${[...HOUSE_ORDINALS_MM].reverse().join('|')})\\s*(?:တန့်(?:\\s*ဘာဝ)?|ဘာဝ)`, 'g',
);

function houseNameMm(house) {
  return `${toMyDigits(house)} တန့်ဘာဝ`;
}

function normalizeHouseNames(text) {
  return text.replace(houseOrdinalPattern, (_, ordinal) => houseNameMm(HOUSE_ORDINALS_MM.indexOf(ordinal) + 1));
}

const POLITE_LEAD_INS = [
  'မိတ်ဆွေရဲ့ ဇာတာကို လေးလေးစားစား ကြည့်ရှုသုံးသပ်ပေးရမယ်ဆိုရင် ',
  'မိတ်ဆွေအတွက် ဟောကြားပေးရမယ်ဆိုရင် ',
  'မိတ်ဆွေရဲ့ ဇာတာအနေအထားအရ သုံးသပ်ပြောပြရမယ်ဆိုရင် ',
  'ဒီအနေအထားလေးကို ကြည့်ပြီး ဟောကြားပေးရရင် ',
  'မိတ်ဆွေရဲ့ ဘဝခရီးအတွက် ကြည့်ရှုပေးရမယ်ဆိုရင် ',
  'မိတ်ဆွေရဲ့ ဇာတာမှာ ထင်ရှားနေတာကတော့ '
];

function cleanReadingTitle(title) {
  return String(title || '')
    .replace(/\s*\([^)]*(?:ဆရာဒဂုန်|စာ|D\d+)[^)]*\)/g, '')
    .replace(/\s*\(D\d+\)/g, '')
    .replace(/^\s*[၀-၉0-9]+[။\.\-\)]\s*/, '')
    .trim();
}

export function toAstrologerVoice(rawText, leadIdx = -1) {
  if (!rawText) return '';
  let s = String(rawText).trim();

  // Remove irrelevant book page citations, numbering, and technical codes
  s = s
    .replace(/^\s*[၀-၉0-9]+[။\.\-\)]\s*/g, '')
    .replace(/\s*\(စာ[^)]*\)/g, '')
    .replace(/\s*\(ဆရာဒဂုန်[^)]*\)/g, '')
    .replace(/\s*\(D\d+\)/g, '');

  // Convert textbook / third-person self pronouns to warm direct client address
  const pronounRules = [
    ['မိမိကိုယ်ကိုမိမိ', 'သင့်ကိုယ်သင်'],
    ['မိမိကိုယ်ကို', 'သင့်ကိုယ်သင်'],
    ['မိမိကိုယ်တိုင်', 'သင်ကိုယ်တိုင်'],
    ['မိမိရဲ့', 'သင့်ရဲ့'],
    ['မိမိ၏', 'သင့်ရဲ့'],
    ['မိမိက', 'သင့်အနေနဲ့'],
    ['မိမိသည်', 'သင်ဟာ'],
    ['မိမိမှာ', 'သင့်မှာ'],
    ['မိမိတွင်', 'သင့်မှာ'],
    ['မိမိ၌', 'သင့်မှာ'],
    ['မိမိအပေါ်', 'သင့်အပေါ်'],
    ['မိမိအတွက်', 'သင့်အတွက်'],
    ['မိမိကို', 'သင့်ကို'],
    ['မိမိအား', 'သင့်ကို'],
    ['မိမိထံ', 'သင့်ထံ'],
    ['မိမိနဲ့', 'သင်နဲ့'],
    ['မိမိနှင့်', 'သင်နဲ့'],
    ['မိမိ', 'သင့်'],
    ['ဇာတာရှင်သည်', 'သင်ဟာ'],
    ['ဇာတာရှင်က', 'သင့်အနေနဲ့'],
    ['ဇာတာရှင်၏', 'သင့်ရဲ့'],
    ['ဇာတာရှင်ရဲ့', 'သင့်ရဲ့'],
    ['ဇာတာရှင်မှာ', 'သင့်မှာ'],
    ['ဇာတာရှင်တွင်', 'သင့်မှာ'],
    ['ဇာတာရှင်ကို', 'သင့်ကို'],
    ['ဇာတာရှင်အား', 'သင့်ကို'],
    ['ဇာတာရှင်', 'သင်'],
    ['ကိုယ့်ကိုယ်ကို', 'သင့်ကိုယ်သင်'],
    ['ကိုယ့်အလုပ်ကို ကိုယ်လုပ်', 'သင့်အလုပ်ကို သင်ကိုယ်တိုင် ကြိုးစားလုပ်'],
    ['ကိုယ့်ပတ်ဝန်းကျင်', 'သင့်ပတ်ဝန်းကျင်'],
    ['ကိုယ့်အရည်အချင်း', 'သင့်အရည်အချင်း'],
    ['ကိုယ့်အပေါ်', 'သင့်အပေါ်'],
    ['ကိုယ့်အတွက်', 'သင့်အတွက်'],
    ['ကိုယ့်ရဲ့', 'သင့်ရဲ့'],
    ['ကိုယ့်ကို', 'သင့်ကို'],
    ['ကိုယ်ကလွဲပြီး', 'သင်ကလွဲပြီး']
  ];
  for (const [from, to] of pronounRules) {
    if (s.includes(from)) s = s.split(from).join(to);
  }
  s = s
    .replace(/ကိုယ့်ဖက်က(?![ိီုူေဲောံ့း်])/g, 'သင့်ဘက်က')
    .replace(/(?<![က-အာ-ှ])ကိုယ်က(?![ိီုူေဲောံ့း်])/g, 'သင့်အနေနဲ့');

  // Soften abrupt textbook sentence endings into natural spoken Burmese astrologer cadence
  s = s
    .replace(/(?<!ပါ)ကြလိမ့်မယ်။/g, 'ကြပါလိမ့်မယ်။')
    .replace(/(?<!ပါ)လိမ့်မယ်။/g, 'ပါလိမ့်မယ်။')
    .replace(/(?<!ပါ)လိမ့်မည်။/g, 'ပါလိမ့်မယ်။')
    .replace(/တတ်မယ်။/g, 'တတ်ပါတယ်။')
    .replace(/တတ်တယ်။/g, 'တတ်ပါတယ်။')
    .replace(/တတ်ဘူး။/g, 'တတ်ပါဘူး။')
    .replace(/(မ[^\s။]{1,14}တတ်)ပါ။/g, '$1ပါဘူး။')
    .replace(/မရှိတတ်ပါ။/g, 'မရှိတတ်ပါဘူး။')
    .replace(/မရှိပါ။/g, 'မရှိတတ်ပါဘူး။')
    .replace(/မတတ်ပါ။/g, 'မတတ်ပါဘူး။')
    .replace(/မဟုတ်ဘူး။/g, 'မဟုတ်ပါဘူး။')
    .replace(/မရှိဘူး။/g, 'မရှိပါဘူး။')
    .replace(/နိုင်မယ်။/g, 'နိုင်ပါတယ်။')
    .replace(/နိုင်တယ်။/g, 'နိုင်ပါတယ်။')
    .replace(/နိုင်သည်။/g, 'နိုင်ပါတယ်။')
    .replace(/ဖြစ်မယ်။/g, 'ဖြစ်ပါလိမ့်မယ်။')
    .replace(/ဖြစ်တယ်။/g, 'ဖြစ်ပါတယ်။')
    .replace(/ဖြစ်သည်။/g, 'ဖြစ်ပါတယ်။')
    .replace(/ဖြစ်မည်။/g, 'ဖြစ်ပါမယ်။')
    .replace(/ရှိမယ်။/g, 'ရှိပါမယ်။')
    .replace(/ရှိတယ်။/g, 'ရှိပါတယ်။')
    .replace(/ရှိသည်။/g, 'ရှိပါတယ်။')
    .replace(/(?<!ပါ)ရမယ်။/g, 'ရပါမယ်။')
    .replace(/(?<!ပါ)ရတယ်။/g, 'ရပါတယ်။')
    .replace(/နေမယ်။/g, 'နေတတ်ပါတယ်။')
    .replace(/နေတယ်။/g, 'နေတတ်ပါတယ်။')
    .replace(/(?<!ပါ)(?<!လိမ့်)မယ်။/g, 'ပါမယ်။')
    .replace(/(?<!ပါ)တယ်။/g, 'ပါတယ်။')
    .replace(/(?<!ပါ)ဘူး။/g, 'ပါဘူး။')
    .replace(/(?<!ပါ)(?<!လိမ့်)မည်။/g, 'ပါမယ်။')
    .replace(/(?<!ပါ)သည်။/g, 'ပါတယ်။')
    .replace(/ပါပါ/g, 'ပါ')
    .replace(/သင်သင်/g, 'သင်')
    .replace(/သင့်သင့်/g, 'သင့်')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Gently soften harsh textbook expressions and elevate to respectful consultation register
  const politeRules = [
    ['ရက်စက်ကြမ်းတမ်း', 'စိတ်ပြတ်သားတင်းမာ'],
    ['ရက်စက်', 'စိတ်ပြတ်သား'],
    ['မိုက်ရိုင်း', 'အပြောအဆိုတင်းမာ'],
    ['ရိုင်းစိုင်းယုတ်မာ', 'စိတ်သဘောထားတင်းမာ'],
    ['ရိုင်းစိုင်း', 'အပြောအဆိုကြမ်းတမ်း'],
    ['ဆဲဆို', 'စကားမာမာပြောဆို'],
    ['မုန်းတီး', 'သဘောမကျ'],
    ['သင့်ကိုယ်သင်', 'မိတ်ဆွေကိုယ်တိုင်'],
    ['သင်ကိုယ်တိုင်', 'မိတ်ဆွေကိုယ်တိုင်'],
    ['သင့်အနေနဲ့', 'မိတ်ဆွေအနေနဲ့'],
    ['သင့်ရဲ့', 'မိတ်ဆွေရဲ့'],
    ['သင့်မှာ', 'မိတ်ဆွေမှာ'],
    ['သင့်ကို', 'မိတ်ဆွေကို'],
    ['သင့်အတွက်', 'မိတ်ဆွေအတွက်'],
    ['သင့်အပေါ်', 'မိတ်ဆွေအပေါ်'],
    ['သင့်ဘက်က', 'မိတ်ဆွေဘက်က'],
    ['သင့်ဇာတာ', 'မိတ်ဆွေရဲ့ ဇာတာ'],
    ['သင့်ဘဝ', 'မိတ်ဆွေရဲ့ ဘဝ'],
    ['သင့်စိတ်', 'မိတ်ဆွေရဲ့ စိတ်'],
    ['သင့်မျက်နှာ', 'မိတ်ဆွေရဲ့ မျက်နှာ'],
    ['သင့်အပြောအဆို', 'မိတ်ဆွေရဲ့ အပြောအဆို'],
    ['သင့်အတွေးအခေါ်', 'မိတ်ဆွေရဲ့ အတွေးအခေါ်'],
    ['သင့်အလုပ်', 'မိတ်ဆွေရဲ့ အလုပ်'],
    ['သင့်အရည်အချင်း', 'မိတ်ဆွေရဲ့ အရည်အချင်း'],
    ['သင့်ပတ်ဝန်းကျင်', 'မိတ်ဆွေရဲ့ ပတ်ဝန်းကျင်'],
    ['သင့်စကား', 'မိတ်ဆွေရဲ့ စကား'],
    ['သင့်ဉာဏ်ရည်', 'မိတ်ဆွေရဲ့ ဉာဏ်ရည်'],
    ['သင့်ခံစားချက်', 'မိတ်ဆွေရဲ့ ခံစားချက်'],
    ['သင့်ပင်ကိုယ်', 'မိတ်ဆွေရဲ့ ပင်ကိုယ်'],
    ['သင့်လဂ်', 'မိတ်ဆွေရဲ့ လဂ်'],
    ['သင့်စန်း', 'မိတ်ဆွေရဲ့ စန်း'],
    ['သင့်မွေးနံ', 'မိတ်ဆွေရဲ့ မွေးနံ'],
    ['သင့်အိမ်ထောင်', 'မိတ်ဆွေရဲ့ အိမ်ထောင်'],
    ['သင်ဟာ', 'မိတ်ဆွေဟာ'],
    ['သင်ကလွဲပြီး', 'မိတ်ဆွေကလွဲပြီး'],
    ['သင်က ', 'မိတ်ဆွေက '],
    ['သင်နဲ့', 'မိတ်ဆွေနဲ့']
  ];
  for (const [from, to] of politeRules) {
    if (s.includes(from)) s = s.split(from).join(to);
  }
  if (leadIdx >= 0 && !s.startsWith('မိတ်ဆွေ')) {
    s = POLITE_LEAD_INS[leadIdx % POLITE_LEAD_INS.length] + s;
  }
  s = s
    .replace(/ပါလိမ့်မယ်။$/, 'ပါလိမ့်မယ်ခင်ဗျာ။')
    .replace(/ပါမယ်။$/, 'ပါမယ်ခင်ဗျာ။')
    .replace(/ပါတယ်။$/, 'ပါတယ်ခင်ဗျာ။')
    .replace(/ပါဘူး။$/, 'ပါဘူးခင်ဗျာ။')
    .replace(/(?<!ခင်ဗျာ)ပါ။$/, 'ပါခင်ဗျာ။');
  return normalizeHouseNames(s);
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
        items.push({ badge: `${planetMmFull(other)}နဲ့ ယှဉ်ပြီး ဟောရတ်စီးခြင်း`, text: book.conjunctions[other] });
      }
    }

    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      isSunHora ? 'သိဟ် · တနင်္ဂနွေဟောရတ်' : 'ကရကဋ် · တနင်္လာဂြိုဟ်ဟောရတ်',
      items,
      idx
    );
  }).join('');

  const houseLordBlocks = Array.from({ length: 12 }, (_, i) => {
    const houseNum = i + 1;
    const houseSign = (ascSignD1 + i) % 12;
    const lord = SIGN_LORDS[houseSign];
    const isSunHora = d2Signs[lord] === 4;
    const entry = D2_HORA_READINGS.houseLords[houseNum];
    return `
      <details class="vg-accordion" ${houseNum <= 2 ? 'open' : ''}>
        <summary>
          ${escHtml(houseNameMm(houseNum))}သခင် (${escHtml(planetMmFull(lord))}) · ${isSunHora ? 'တနင်္ဂနွေဟောရတ်' : 'တနင်္လာဂြိုဟ်ဟောရတ်'}
        </summary>
        <p>${escHtml(toAstrologerVoice(isSunHora ? entry.sunHora : entry.moonHora, i))}</p>
      </details>
    `;
  }).join('');

  return `
    <h3 class="vg-chapter-title">သင့်ဇာတာ ဂြိုဟ်အလိုက် ဟောရတ်အဟော</h3>
    ${planetBlocks}
    <h3 class="vg-chapter-title">ဘာဝသခင်အလိုက် ဟောရတ်အဟော</h3>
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

function renderReadingCard(title, badge, items, cardIdx = 0) {
  if (!items.length) return '';
  return `
    <article class="vg-entry">
      <div class="vg-entry-head">
        <h4>${escHtml(title)}</h4>
        ${badge ? `<span class="vg-entry-meta">${escHtml(badge)}</span>` : ''}
      </div>
      ${items.map((it, idx) => `
        <div class="vg-quote">
          <strong class="vg-quote-label">${escHtml(it.badge)}</strong>
          <p>${escHtml(toAstrologerVoice(it.text, idx === 0 ? cardIdx : -1))}</p>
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

  const planetCards = SEVEN_PLANETS.map((pName, idx) => {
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
      [{ badge: `${SIGN_MM[signD1]}ရာသီ (${mp.label})`, text }],
      idx
    );
  }).join('');

  const lagnaCard = renderReadingCard(
    'သင့်လဂ်စီးတြင်းအဟော',
    `တြင်းလဂ် · ${SIGN_MM[ascSignD3]} (${planetMmFull(ascLordD3)})`,
    [{ badge: `လဂ်စီးတြင်းသခင် — ${planetMmFull(ascLordD3)}`, text: D3_BOOK_DATA.lagnaDrekkanaLord[PLANET_KEY[ascLordD3]] || '' }],
    1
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
    `သင့်လဂ်သခင် (${planetMmFull(ascLordD1)}) စီးသော တြင်းအဟော`,
    `${SIGN_MM[llD3Sign]}ရာသီ`,
    llMatchedItems,
    2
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
      badge: `အဋ္ဌမတန့်သခင် (${planetMmFull(eighthLord)}) · ${SIGN_MM[s]} ${partMm}`,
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
  const dangerCard = renderReadingCard('တြင်းနှင့် ဘေးအန္တရာယ် သတိပြုရန်အဟော', 'အဋ္ဌမတန့်သခင် / အင်္ဂါ', dangerItems, 3);

  const specialHtml = `
    <details class="vg-accordion">
      <summary>တြင်းအကျိုးပေးနှင့် သတိပြုမှတ်သားဖွယ်ရာများ</summary>
      ${D3_BOOK_DATA.specialNotes.map(n => `
        <div class="vg-subblock">
          <strong>${escHtml(n.title)}</strong>
          <p>${escHtml(toAstrologerVoice(n.text))}</p>
        </div>
      `).join('')}
    </details>
  `;

  return `
    <h3 class="vg-chapter-title">${escHtml(cleanReadingTitle(D3_BOOK_DATA.title))}</h3>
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

  const planetCards = SEVEN_PLANETS.map((pName, idx) => {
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
    else if (digKey === 'own' && pBook.own) items.push({ badge: 'ကသစ်အိမ်တွင် ရပ်တည်နေခြင်း', text: pBook.own });
    else if ((digKey === 'greatFriend' || digKey === 'friend') && pBook.friend) items.push({ badge: 'မိတ်အိမ်တွင် ရပ်တည်နေခြင်း', text: pBook.friend });
    else if ((digKey === 'enemy' || digKey === 'greatEnemy') && pBook.enemy) items.push({ badge: 'ရန်အိမ်တွင် ရပ်တည်နေခြင်း', text: pBook.enemy });

    if (MOOLATRIKONA_SIGN[pName] === vSign && pBook.moolatrikona) {
      items.push({ badge: 'မူလတြိဂုဏ်းအိမ်တွင် ရပ်တည်နေခြင်း', text: pBook.moolatrikona });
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

    if ([1, 4, 7, 10].includes(house) && pBook.kendra) items.push({ badge: `ကိန်းအိမ် (${houseNameMm(house)}) တွင် ရပ်တည်နေခြင်း`, text: pBook.kendra });
    if ([1, 5, 9].includes(house) && pBook.trikona) items.push({ badge: `တြိကောဏအိမ် (${houseNameMm(house)}) တွင် ရပ်တည်နေခြင်း`, text: pBook.trikona });
    if ([6, 8, 12].includes(house) && pBook.dusthana) items.push({ badge: `ဒုဋ္ဌာနအိမ် (${houseNameMm(house)}) တွင် ရပ်တည်နေခြင်း`, text: pBook.dusthana });
    if ([2, 7].includes(house) && pBook.maraka) items.push({ badge: `မာရကအိမ် (${houseNameMm(house)}) တွင် ရပ်တည်နေခြင်း`, text: pBook.maraka });

    const elemKey = ['fire', 'earth', 'air', 'water'][vSign % 4];
    const elemMm = ['တေဇောအိမ်', 'ပထဝီအိမ်', 'ဝါယောအိမ်', 'အာပေါအိမ်'][vSign % 4];
    if (pBook[elemKey]) items.push({ badge: `${elemMm} (${SIGN_MM[vSign]}) တွင် ရပ်တည်နေခြင်း`, text: pBook[elemKey] });
    if (targetLordName && pName === targetLordName && pBook.house_lord) {
      items.push({ badge: `${houseNameMm(houseLordNum)}သခင်အဖြစ် ရပ်တည်နေခြင်း`, text: pBook.house_lord });
    }

    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      `${SIGN_MM[vSign]} · ${houseNameMm(house)} · ${dig.labelMm}`,
      items,
      idx
    );
  }).join('');

  let houseLordHtml = '';
  const hlMap = bookData.fourthLordInD4 || bookData.houseLordReadings;
  if (houseLordNum && hlMap) {
    const hLord = targetLordName;
    const hLordVSign = vSigns[hLord];
    const hLordVSignLord = SIGN_LORDS[hLordVSign];
    const hlItems = [];
    if (hlMap[PLANET_KEY[hLordVSignLord]]) hlItems.push({ badge: `${houseNameMm(houseLordNum)}သခင် (${planetMmFull(hLord)}) သည် ${planetMmFull(hLordVSignLord)}အိမ် စီးခြင်း`, text: hlMap[PLANET_KEY[hLordVSignLord]] });
    const modKey = ['movable', 'fixed', 'dual'][hLordVSign % 3];
    const modMm = ['စရရာသီ', 'ထိရရာသီ', 'ဒွေးဒဟရာသီ'][hLordVSign % 3];
    if (hlMap[modKey]) hlItems.push({ badge: `${modMm} စီးခြင်း`, text: hlMap[modKey] });
    const parKey = hLordVSign % 2 === 0 ? 'odd' : 'even';
    if (hlMap[parKey]) hlItems.push({ badge: hLordVSign % 2 === 0 ? 'ဝိသမရာသီ စီးခြင်း' : 'သမရာသီ စီးခြင်း', text: hlMap[parKey] });
    const eKey = ['fire', 'earth', 'air', 'water'][hLordVSign % 4];
    const eMm = ['တေဇောရာသီ', 'ပထဝီရာသီ', 'ဝါယောရာသီ', 'အာပေါရာသီ'][hLordVSign % 4];
    if (hlMap[eKey]) hlItems.push({ badge: `${eMm} စီးခြင်း`, text: hlMap[eKey] });
    houseLordHtml = renderReadingCard(
      `သင့်${houseNameMm(houseLordNum)}သခင် (${planetMmFull(hLord)}) ${def.shortMm}စီးခြင်းအဟော`,
      `${SIGN_MM[hLordVSign]}ရာသီ`,
      hlItems,
      2
    );
  }

  let weekdayHtml = '';
  const wdMap = bookData.birthWeekdayInD4Sign || bookData.birthWeekdayInSign;
  if (wdMap) {
    const wdPlanet = getBirthWeekdayPlanet();
    const wdSign = vSigns[wdPlanet];
    if (wdMap[wdSign]) {
      weekdayHtml = renderReadingCard(
        `${def.shortMm}စီးသော သင့်မွေးနံ (${planetMmFull(wdPlanet)}) အဟော`,
        `${SIGN_MM[wdSign]}ရာသီ`,
        [{ badge: `${SIGN_MM[wdSign]}ရာသီတွင် မွေးနံ (${planetMmFull(wdPlanet)}) ရပ်တည်နေခြင်း`, text: wdMap[wdSign] }],
        3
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
          badge: `${houseNameMm(hNum)}သခင် (${planetMmFull(lordName)}) သည် ${planetMmFull(SIGN_LORDS[lordD10Sign])}အိမ် (${SIGN_MM[lordD10Sign]}) စီးခြင်း`,
          text: txt
        });
      }
    }
    extraHtml += renderReadingCard('အလုပ်အကိုင်နှင့် ဘာဝသခင်များအဟော', 'ဒသသင်း ဘာဝသခင်များ', d10Items, 4);
  }
  if (bookData.lagnaInSign && bookData.lagnaInSign[ascSignV]) {
    const lagItems = [{
      badge: `လဂ်သည် ${SIGN_MM[ascSignV]}ရာသီ စီးခြင်း`,
      text: bookData.lagnaInSign[ascSignV]
    }];
    if (bookData.lagnaVargottamaNote && ascSignD1 === ascSignV) {
      lagItems.push({ badge: 'ဝဂ္ဂုတ္တမလဂ် အထူးအဟော', text: bookData.lagnaVargottamaNote });
    }
    extraHtml += renderReadingCard(`သင့်လဂ်စီး ${def.shortMm}အဟော`, `${SIGN_MM[ascSignV]}ရာသီ`, lagItems, 1);
  }
  if (bookData.lagnaLordInVarga && bookData.lagnaLordInVarga[PLANET_KEY[SIGN_LORDS[ascSignV]]]) {
    const llKey = PLANET_KEY[SIGN_LORDS[ascSignV]];
    extraHtml += renderReadingCard(`သင့်လဂ်စီး ${def.shortMm}သခင်အဟော`, `${SIGN_MM[ascSignV]} (${planetMmFull(SIGN_LORDS[ascSignV])})`, [{
      badge: `လဂ်သည် ${planetMmFull(SIGN_LORDS[ascSignV])}${def.shortMm} စီးခြင်း`,
      text: bookData.lagnaLordInVarga[llKey]
    }], 2);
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
      extraHtml += renderReadingCard('သင့်အသက်အတိုအရှည် သုံးသပ်ချက်', span, [{
        badge: `လဂ်သခင် (${modMm[m1]}) + စန်းအိမ်ရှင် (${modMm[m2]})`,
        text: `သင့်ဇာတာရဲ့ လဂ်သခင် (${planetMmFull(lagnaLordName)}) ဒွါဒသင်းစီးရာသီ (${modMm[m1]}) နဲ့ စန်းအိမ်ရှင် (${planetMmFull(moonLordName)}) ဒွါဒသင်းစီးရာသီ (${modMm[m2]}) ပေါင်းစပ်နေပုံကို ကြည့်လိုက်တဲ့အခါ ${span} အနေအထားမှာ ရှိနေပါတယ်။`
      }], -1);
    }
  }

  if (bookData.vargaHouseLords) {
    const vhl = bookData.vargaHouseLords;
    const matchedVhl = [];
    for (let h = 1; h <= 12; h++) {
      const hSign = (ascSignD1 + h - 1) % 12;
      if (SIGN_LORDS[hSign] === vLagnaLord && vhl[`lord_${h}`]) {
        matchedVhl.push({
          badge: `${def.shortMm}လဂ်သခင် (${planetMmFull(vLagnaLord)}) — မူလ${houseNameMm(h)}သခင်`,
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
      extraHtml += renderReadingCard(`${def.shortMm}စီးသော ဘာဝသခင်အဟော`, `${SIGN_MM[ascSignV]} (${planetMmFull(vLagnaLord)})`, matchedVhl, 3);
    }
    const allLordsHtml = Array.from({ length: 12 }, (_, idx) => {
      const h = idx + 1;
      const txt = vhl[`lord_${h}`];
      if (!txt) return '';
      return `<div class="vg-subblock"><strong>${houseNameMm(h)}သခင် စီးခြင်း</strong><p>${escHtml(toAstrologerVoice(txt, idx))}</p></div>`;
    }).join('');
    if (allLordsHtml) {
      extraHtml += `<details class="vg-accordion"><summary>${escHtml(def.shortMm)} ဘာဝသခင်အလိုက် အဟောအားလုံး ကြည့်ရန်</summary>${allLordsHtml}</details>`;
    }
  }

  return `
    <h3 class="vg-chapter-title">${escHtml(cleanReadingTitle(bookData.title))}</h3>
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

  const planetCards = SEVEN_PLANETS.map((pName, idx) => {
    const pKey = PLANET_KEY[pName];
    const d30Sign = d30Signs[pName];
    const trimLord = SIGN_LORDS[d30Sign];
    const trimKey = PLANET_KEY[trimLord];
    const trimTable = D30_BOOK_DATA.byTrimsamsaLord?.[trimKey];
    if (!trimTable) return '';
    const items = [];
    if (trimTable[pKey]) {
      items.push({ badge: `${planetMmFull(trimLord)}တိံသင်း (${SIGN_MM[d30Sign]}) တွင် ${planetMmFull(pName)} ရပ်တည်နေခြင်း`, text: trimTable[pKey] });
    }
    for (let h = 1; h <= 12; h++) {
      if (SIGN_LORDS[(ascSignD1 + h - 1) % 12] === pName && trimTable[`lord_${h}`]) {
        items.push({ badge: `${planetMmFull(trimLord)}တိံသင်းတွင် ${houseNameMm(h)}သခင်အဖြစ် ရပ်တည်နေခြင်း`, text: trimTable[`lord_${h}`] });
      }
    }
    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      `${SIGN_MM[d30Sign]} · ${planetMmFull(trimLord)}တိံသင်း`,
      items,
      idx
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
  if (D30_BOOK_DATA.lagnaMoonInTrimsamsa?.note) lmItems.push({ badge: 'သတိပြုမှတ်သားဖွယ်ရာ', text: D30_BOOK_DATA.lagnaMoonInTrimsamsa.note });

  const lmCard = renderReadingCard('သင့်လဂ်နှင့် တနင်္လာဂြိုဟ်စီး တိံသင်းအဟော', `${SIGN_MM[ascSignD30]}တိံသင်း`, lmItems, 2);

  return `
    <h3 class="vg-chapter-title">${escHtml(cleanReadingTitle(D30_BOOK_DATA.title))}</h3>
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

  const planetCards = SEVEN_PLANETS.map((pName, idx) => {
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
      items.push({ badge: `${houseNameMm(lordHouse)}သခင်အိမ် နဝင်းစီးခြင်း`, text: pBook[`lord_${lordHouse}`] });
    }
    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      `${SIGN_MM[d9Sign]} · ${houseNameMm(d9House)} · ${dig.labelMm}`,
      items,
      idx
    );
  }).join('');

  const extras = [];
  const ascLordD9Key = PLANET_KEY[SIGN_LORDS[ascSignD9]];
  if (D9_BOOK_DATA.lagnaNavamsaLord?.[ascLordD9Key]) {
    extras.push(renderReadingCard('သင့်လဂ်စီးနဝင်းသခင်အဟော', `${SIGN_MM[ascSignD9]} (${planetMmFull(SIGN_LORDS[ascSignD9])})`, [{
      badge: `လဂ်သည် ${planetMmFull(SIGN_LORDS[ascSignD9])}နဝင်း စီးခြင်း`,
      text: D9_BOOK_DATA.lagnaNavamsaLord[ascLordD9Key]
    }], 1));
  }
  const lord10 = SIGN_LORDS[(ascSignD1 + 9) % 12];
  const lord10D9LordKey = PLANET_KEY[SIGN_LORDS[d9Signs[lord10]]];
  if (D9_BOOK_DATA.careerBy10thLordNavamsa?.[lord10D9LordKey]) {
    extras.push(renderReadingCard('ဒသမတန့်သခင် နဝင်းအရ သင့်အသက်မွေးဝမ်းကျောင်း', `${planetMmFull(lord10)} → ${SIGN_MM[d9Signs[lord10]]}`, [{
      badge: `ဒသမတန့်သခင်သည် ${planetMmFull(SIGN_LORDS[d9Signs[lord10]])}နဝင်း စီးခြင်း`,
      text: D9_BOOK_DATA.careerBy10thLordNavamsa[lord10D9LordKey]
    }], 2));
  }
  const lord7 = SIGN_LORDS[(ascSignD1 + 6) % 12];
  const lord7D9LordKey = PLANET_KEY[SIGN_LORDS[d9Signs[lord7]]];
  if (D9_BOOK_DATA.marriageBy7thNavamsa?.[lord7D9LordKey]) {
    extras.push(renderReadingCard('သတ္တမတန့်သခင် နဝင်းအရ သင့်အိမ်ထောင်ရေးအဟော', `${planetMmFull(lord7)} → ${SIGN_MM[d9Signs[lord7]]}`, [{
      badge: `သတ္တမတန့်သခင်သည် ${planetMmFull(SIGN_LORDS[d9Signs[lord7]])}နဝင်း စီးခြင်း`,
      text: D9_BOOK_DATA.marriageBy7thNavamsa[lord7D9LordKey]
    }], 3));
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
    extras.push(renderReadingCard('သင့်အတ္တကာရက နဝင်းအဟော', `${planetMmFull(akPlanet)} · ${SIGN_MM[akD9Sign]}`, akItems, 4));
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
    extras.push(renderReadingCard('တနင်္လာဂြိုဟ်စီး နဝင်းအဟော', `${SIGN_MM[moonD9Sign]}နဝင်း`, moonNavItems, 5));
  }

  return `
    <h3 class="vg-chapter-title">${escHtml(cleanReadingTitle(D9_BOOK_DATA.title))}</h3>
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

  const planetCards = SEVEN_PLANETS.map((pName, idx) => {
    const pKey = PLANET_KEY[pName];
    const info = d60Infos[pName];
    const d60Sign = d60Signs[pName];
    const house = mod12(d60Sign - ascSignD60) + 1;
    const readingText = D60_READINGS[info.num]?.[pKey] || '';
    const qualityLabel = info.good ? 'ကောင်းတဲ့ဆဋ္ဌိသင်းဝဂ္ဂ' : 'သတိပြုရမယ့်ဆဋ္ဌိသင်းဝဂ္ဂ';
    const items = [];
    if (readingText) {
      items.push({
        badge: `${info.name}ဝဂ္ဂ (${qualityLabel})`,
        text: readingText
      });
    }
    const houseReading = D60_HOUSE_READINGS[house]?.[info.good ? 'good' : 'bad'];
    if (houseReading) {
      items.push({
        badge: `${houseNameMm(house)} (${info.good ? 'ကောင်းတဲ့' : 'သတိပြုရမယ့်'}ဆဋ္ဌိသင်းစီးမှု)`,
        text: houseReading
      });
    }
    const signReading = D60_SIGN_READINGS[d60Sign]?.[info.good ? 'good' : 'bad'];
    if (signReading) {
      items.push({
        badge: `${SIGN_MM[d60Sign]}ရာသီ (${info.good ? 'ကောင်းတဲ့' : 'သတိပြုရမယ့်'}ဆဋ္ဌိသင်းစီးမှု)`,
        text: signReading
      });
    }
    return renderReadingCard(
      english ? planetLabel(pName, true) : planetMmFull(pName),
      `${info.name} · ${SIGN_MM[d60Sign]} (${houseNameMm(house)})`,
      items,
      idx
    );
  }).join('');

  const lagnaItems = [];
  const ascSignReading = D60_SIGN_READINGS[ascSignD60]?.[ascInfo.good ? 'good' : 'bad'];
  if (ascSignReading) {
    lagnaItems.push({
      badge: `လဂ် (${ascInfo.name} · ${SIGN_MM[ascSignD60]}ရာသီ)`,
      text: ascSignReading
    });
  }
  const lagnaCard = renderReadingCard(
    'သင့်လဂ်စီး ဆဋ္ဌိသင်းဝဂ္ဂအဟော',
    `${ascInfo.name} (${ascInfo.good ? 'ကောင်း' : 'သတိပြု'})`,
    lagnaItems,
    1
  );

  const houseLordBlocks = Array.from({ length: 12 }, (_, idx) => {
    const h = idx + 1;
    const lord = SIGN_LORDS[(ascSignD1 + idx) % 12];
    const lInfo = d60Infos[lord];
    const isGood = lInfo ? lInfo.good : true;
    const txt = D60_HOUSE_LORD_READINGS[h]?.[isGood ? 'good' : 'bad'] || '';
    if (!txt) return '';
    return `
      <details class="vg-accordion" ${h <= 2 ? 'open' : ''}>
        <summary>
          ${escHtml(houseNameMm(h))}သခင်ဂြိုဟ် (${escHtml(planetMmFull(lord))}) · ${escHtml(lInfo?.name || '')} (${isGood ? 'ကောင်းတဲ့ဆဋ္ဌိသင်း' : 'သတိပြုရမယ့်ဆဋ္ဌိသင်း'})
        </summary>
        <p>${escHtml(toAstrologerVoice(txt, idx))}</p>
      </details>
    `;
  }).join('');

  const all60Ref = `
    <details class="vg-accordion">
      <summary>ဆဋ္ဌိသင်းဝဂ္ဂ အမည်စာရင်းအားလုံး (အကောင်း / အဆိုး)</summary>
      <div class="vg-d60-grid">
        ${SHASHTIAMSA_LIST.map(s => `
          <div class="vg-d60-cell">
            <strong>${escHtml(s.name)}</strong>
            <small><span class="vg-dot ${s.good ? 'good' : 'bad'}"></span>${s.good ? 'ကောင်းတဲ့ဆဋ္ဌိသင်း' : 'သတိပြုရမယ့်ဆဋ္ဌိသင်း'}</small>
          </div>
        `).join('')}
      </div>
    </details>
  `;

  return `
    <h3 class="vg-chapter-title">သင့်ဇာတာ ဂြိုဟ်အလိုက် ဆဋ္ဌိသင်းဝဂ္ဂအဟော</h3>
    ${planetCards}
    ${lagnaCard}
    <h3 class="vg-chapter-title">ဘာဝသခင်အလိုက် ဆဋ္ဌိသင်းဝဂ္ဂအဟော</h3>
    ${houseLordBlocks}
    ${all60Ref}
  `;
}

const NINE_PLANETS_D1 = [
  ['တနင်္ဂနွေ', 'sun'],
  ['တနင်္လာ', 'moon'],
  ['အင်္ဂါ', 'mars'],
  ['ဗုဒ္ဓဟူး', 'mercury'],
  ['ကြာသပတေး', 'jupiter'],
  ['သောကြာ', 'venus'],
  ['စနေ', 'saturn'],
  ['ရာဟု', 'rahu'],
  ['ကိတ်', 'ketu']
];

function detectD1Yogas(ascSign, natalSigns) {
  const found = [];
  const houseOf = name => natalSigns[name] === undefined ? 0 : mod12(natalSigns[name] - ascSign) + 1;
  const isKendra = h => [1, 4, 7, 10].includes(h);
  const isDusthana = h => [6, 8, 12].includes(h);

  const moonSign = natalSigns['တနင်္လာ'];
  const jupSign = natalSigns['ကြာသပတေး'];
  if (moonSign !== undefined && jupSign !== undefined) {
    const dist = mod12(jupSign - moonSign) + 1;
    if (isKendra(dist)) found.push(D1_YOGA_READINGS.gajaKesari);
  }

  if (natalSigns['တနင်္ဂနွေ'] !== undefined && natalSigns['တနင်္ဂနွေ'] === natalSigns['ဗုဒ္ဓဟူး']) {
    found.push(D1_YOGA_READINGS.budhaditya);
  }
  if (moonSign !== undefined && moonSign === natalSigns['အင်္ဂါ']) {
    found.push(D1_YOGA_READINGS.chandraMangala);
  }

  const mahapurushaChecks = [
    ['အင်္ဂါ', 'ruchaka'],
    ['ဗုဒ္ဓဟူး', 'bhadra'],
    ['ကြာသပတေး', 'hamsa'],
    ['သောကြာ', 'malavya'],
    ['စနေ', 'sasa']
  ];
  for (const [pName, key] of mahapurushaChecks) {
    const s = natalSigns[pName];
    if (s === undefined) continue;
    const dig = getDignityKey(pName, s, natalSigns);
    if ((dig === 'exalted' || dig === 'own') && isKendra(houseOf(pName))) {
      found.push(D1_YOGA_READINGS[key]);
    }
  }

  const lord9 = SIGN_LORDS[(ascSign + 8) % 12];
  const lord10 = SIGN_LORDS[(ascSign + 9) % 12];
  if (lord9 !== lord10 && natalSigns[lord9] !== undefined && natalSigns[lord9] === natalSigns[lord10]) {
    found.push(D1_YOGA_READINGS.dharmaKarmadhipati);
  }

  const lord2 = SIGN_LORDS[(ascSign + 1) % 12];
  const lord11 = SIGN_LORDS[(ascSign + 10) % 12];
  if (lord2 !== lord11 && natalSigns[lord2] !== undefined && natalSigns[lord2] === natalSigns[lord11]) {
    found.push(D1_YOGA_READINGS.dhanaYoga);
  }

  const dusthanaLords = [6, 8, 12].map(h => SIGN_LORDS[(ascSign + h - 1) % 12]);
  if (dusthanaLords.some(lord => isDusthana(houseOf(lord)))) {
    found.push(D1_YOGA_READINGS.vipareetaRaja);
  }

  return found;
}

export function renderD1Readings(r, english, clientName = '') {
  const ascSign = Math.floor(normalize(r.cusps[0].longitude) / 30);
  const natalSigns = {};
  for (const p of r.planets) natalSigns[p.name] = Math.floor(normalize(p.longitude) / 30);

  const signName = sign => (english ? SIGN_EN : SIGN_MM)[sign];
  const displayPlanet = name => (english ? planetLabel(name, true) : planetMmFull(name));
  const houseLabel = h => (english ? `House ${h}` : `${houseNameMm(h)}`);

  const lagnaLord = SIGN_LORDS[ascSign];
  const lagnaLordSign = natalSigns[lagnaLord];
  const lagnaLordHouse = lagnaLordSign !== undefined ? mod12(lagnaLordSign - ascSign) + 1 : 1;
  const moonSign = natalSigns['တနင်္လာ'];
  const moonHouse = moonSign !== undefined ? mod12(moonSign - ascSign) + 1 : 1;

  const coreCards = [
    renderReadingCard(
      'သင့်လဂ်ရာသီနှင့် ပင်ကိုယ်စရိုက်',
      `${signName(ascSign)}လဂ်`,
      [{ badge: `${signName(ascSign)}လဂ် ပင်ကိုယ်သဘာဝ`, text: D1_LAGNA_READINGS[ascSign] || '' }],
      -1
    ),
    renderReadingCard(
      `သင့်လဂ်သခင် (${displayPlanet(lagnaLord)}) ဘဝဦးတည်ချက်`,
      `${signName(lagnaLordSign)} · ${houseLabel(lagnaLordHouse)}`,
      [{ badge: `လဂ်သခင် ${houseLabel(lagnaLordHouse)}တွင် ရပ်တည်နေခြင်း`, text: D1_LAGNA_LORD_HOUSE_READINGS[lagnaLordHouse] || '' }],
      -1
    ),
    moonSign !== undefined ? renderReadingCard(
      'သင့်စန်းရာသီနှင့် စိတ်နေသဘောထား',
      `${signName(moonSign)}ရာသီ · ${houseLabel(moonHouse)}`,
      [{ badge: `တနင်္လာဂြိုဟ် ${signName(moonSign)}ရာသီ စီးနင်းမှု`, text: D1_MOON_SIGN_READINGS[moonSign] || '' }],
      -1
    ) : ''
  ].join('');

  const activeYogas = detectD1Yogas(ascSign, natalSigns);
  const yogaHtml = activeYogas.length
    ? `
      <h3 class="vg-chapter-title">သင့်ဇာတာတွင် ပါဝင်သော အထူးယောဂများ</h3>
      ${activeYogas.map(y => renderReadingCard(y.title, 'ရာသီစက် အထူးယောဂ', [{ badge: 'ကံဇာတာ အထူးပေါင်းစပ်မှု', text: y.text }], -1)).join('')}
    `
    : '';

  const planetCards = NINE_PLANETS_D1.map(([pName, pKey]) => {
    const pSign = natalSigns[pName];
    if (pSign === undefined) return '';
    const house = mod12(pSign - ascSign) + 1;
    const isSeven = SEVEN_PLANETS.includes(pName);
    const digKey = isSeven ? getDignityKey(pName, pSign, natalSigns) : null;
    const dig = digKey ? VIMSHOPAKA_DIGNITY_POINTS[digKey] : null;
    const items = [
      {
        badge: `${houseLabel(house)} (${signName(pSign)}ရာသီ) တွင် ရပ်တည်နေခြင်း`,
        text: D1_PLANET_HOUSE_READINGS[pKey]?.[house] || ''
      }
    ];
    const nuance = digKey && D1_DIGNITY_NUANCE[digKey]?.[pKey];
    if (nuance) {
      const nuanceLabel = digKey === 'exalted' ? 'ဥစ်အားကောင်းနေမှု' : digKey === 'own' ? 'ကသစ်အိမ်ရပ်တည်မှု' : 'နိစ်အိမ် သတိပြုရန်';
      items.push({ badge: nuanceLabel, text: nuance });
    }
    const meta = dig
      ? `${signName(pSign)} · ${houseLabel(house)} · ${english ? dig.labelEn : dig.labelMm}`
      : `${signName(pSign)} · ${houseLabel(house)}`;
    return renderReadingCard(displayPlanet(pName), meta, items, -1);
  }).join('');

  const heading = clientName ? `${clientName} ရဲ့ ရာသီစက် ကိုယ်ပိုင်အဟော` : 'သင့်ဇာတာ ရာသီစက် ကိုယ်ပိုင်အဟော';
  return `
    <h3 class="vg-chapter-title">${escHtml(heading)}</h3>
    ${coreCards}
    ${yogaHtml}
    <h3 class="vg-chapter-title">ဂြိုဟ်အလိုက် ဘာဝရပ်တည်မှု အသေးစိတ်အဟော</h3>
    ${planetCards}
  `;
}

function renderGeneralVargaReadings(r, def, english) {
  const vChart = buildVargaChartData(r, def.factor);
  const natalSigns = {};
  for (const p of r.planets) natalSigns[p.name] = Math.floor(normalize(p.longitude) / 30);
  const ascSign = Math.floor(normalize(vChart.cusps[0].longitude) / 30);

  const rows = SEVEN_PLANETS.map((pName, idx) => {
    const pObj = vChart.planets.find(x => x.name === pName);
    const vSign = Math.floor(normalize(pObj.longitude) / 30);
    const house = mod12(vSign - ascSign) + 1;
    const digKey = getDignityKey(pName, vSign, natalSigns);
    const dig = VIMSHOPAKA_DIGNITY_POINTS[digKey];
    const strong = dig.points >= 15;
    const weak = dig.points <= 7;
    const disp = planetMmFull(pName);
    const note = strong
      ? `သင့်ဇာတာရဲ့ ${def.nameMm} မှာ ${disp}ဟာ ${SIGN_MM[vSign]}ရာသီ၊ ${houseNameMm(house)}မှာ ${dig.labelMm}အနေနဲ့ အားကောင်းကောင်း ရပ်တည်နေပါတယ်။ ဒါကြောင့် ${def.topics[0]} နဲ့ပတ်သက်တဲ့ ကောင်းကျိုးတွေကို ထင်ထင်ရှားရှား ခံစားရပါလိမ့်မယ်။`
      : weak
      ? `သင့်ဇာတာရဲ့ ${def.nameMm} မှာ ${disp}ဟာ ${SIGN_MM[vSign]}ရာသီ၊ ${houseNameMm(house)}မှာ ${dig.labelMm}အနေနဲ့ အားနည်းနေတာကို တွေ့ရပါတယ်။ ဒါကြောင့် ${def.topics[0]} ကိစ္စတွေမှာ သေချာစဉ်းစားပြီး သတိထားစီမံသွားဖို့ အကြံပြုချင်ပါတယ်။`
      : `သင့်ဇာတာရဲ့ ${def.nameMm} မှာ ${disp}ဟာ ${SIGN_MM[vSign]}ရာသီ၊ ${houseNameMm(house)}မှာ ${dig.labelMm}အနေနဲ့ သာမန်အခြေအနေမှာ ရပ်တည်နေပါတယ်။ ${def.topics[0]} အပိုင်းမှာ ကိုယ့်ကြိုးစားအားထုတ်မှုအပေါ် မူတည်ပြီး အကျိုးပေးသွားပါလိမ့်မယ်။`;
    return renderReadingCard(
      english ? planetLabel(pName, true) : disp,
      `${SIGN_MM[vSign]} · ${houseNameMm(house)} · ${dig.labelMm}`,
      [{ badge: strong ? 'အားကောင်းအနေအထား' : weak ? 'သတိပြုရန် အနေအထား' : 'သာမန်အနေအထား', text: note }],
      -1
    );
  }).join('');

  return `
    <h3 class="vg-chapter-title">သင့်ဇာတာ ${escHtml(def.nameMm)} သုံးသပ်ဟောကြားချက်</h3>
    ${rows}
  `;
}

function renderVargaSummaryBox(def) {
  return `
    <section class="vg-monograph">
      <div class="vg-monograph-head">
        <h3>${escHtml(def.nameMm)}</h3>
        <span class="vg-stamp">${escHtml(def.symbol)}</span>
      </div>
      <div class="vg-meta-list">
        <div><strong>တည်ဆောက်မှု —</strong> ${escHtml(def.structure)}</div>
        <div><strong>အရေအတွက် —</strong> ${escHtml(def.count)}</div>
        <div><strong>စောင့်ရှောက်သော ဒေဝတာ —</strong> ${escHtml(def.deity)}</div>
      </div>
      <strong style="display:block;font-size:12.5px;color:#575148">ဟောလိုသော အကြောင်းအရာများ</strong>
      <ul class="vg-topics">${def.topics.map(x => `<li>${escHtml(x)}</li>`).join('')}</ul>
      <div class="vg-secret">
        <strong>ဝဂ္ဂအဟော လျှို့ဝှက်ချက် — </strong>${escHtml(def.secret)}
      </div>
    </section>
  `;
}

function renderReadingsIntroBox(def) {
  const cleanName = cleanReadingTitle(def.nameMm);
  const clientTitle = `${vState.name || 'မိတ်ဆွေ'} ရဲ့ ${cleanName} အဟော`;
  const introSpeech = `မိတ်ဆွေရဲ့ ${cleanName} မှာ ${def.topics.join('၊ ')} စတဲ့ အပိုင်းတွေကို အဓိက ကြည့်ပေးပါမယ်ခင်ဗျာ။`;
  return `
    <section class="vg-monograph">
      <div class="vg-monograph-head">
        <h3>${escHtml(clientTitle)}</h3>
      </div>
      <p style="margin:0 0 10px;font-size:13.8px;line-height:1.8;color:#2E2924">${escHtml(introSpeech)}</p>
      <div class="vg-secret">
        <strong>ဟောပြောရာမှာ သတိပြုကြည့်ရှုချက် — </strong>${escHtml(toAstrologerVoice(def.secret))}
      </div>
    </section>
  `;
}

export function renderVargasScreen(appHeader, english) {
  const t = (mm, en) => (english ? en : mm);

  if (vState.screen === 'saved') {
    let rows = [];
    let unavailable = false;
    try { rows = savedVargaCharts(); } catch { unavailable = true; }
    return `
      ${appHeader(t('သိမ်းထားသော ဝဂ္ဂဇာတာများ', 'Saved Varga Charts'), true)}
      <main class="vg-page">
        <section class="vg-sheet">
          <div class="vg-sheet-head">
            <h3>${t('သိမ်းထားသောဇာတာများ', 'Saved charts')}</h3>
            <button type="button" id="varga-edit-input" class="vg-link-btn">${t('ဇာတာတွက်ရန်', 'Chart entry')}</button>
          </div>
          ${vState.error || unavailable ? `<p class="form-error">${escHtml(vState.error || t('သိမ်းထားသောဇာတာများကို ဖတ်မရပါ။', 'Saved charts could not be read.'))}</p>` : ''}
          ${rows.map(({ profile }, index) => `
            <article class="saved-row">
              <button type="button" data-varga-saved="${index}" ${vState.busy ? 'disabled' : ''}>
                <strong>${escHtml(profile.name || t('ဇာတာရှင်', 'Native'))}</strong>
                <span>${escHtml(`${pad(profile.day)}/${pad(profile.month)}/${profile.year} · ${pad(profile.hour)}:${pad(profile.min)} · ${profile.cityName}`)}</span>
              </button>
              <button type="button" class="delete-button" data-varga-delete="${index}" aria-label="${t('ဇာတာဖျက်ရန်', 'Delete chart')}" ${vState.busy ? 'disabled' : ''}>×</button>
            </article>
          `).join('')}
          ${!rows.length && !unavailable ? `<p>${t('သိမ်းထားသော ဝဂ္ဂဇာတာ မရှိသေးပါ။', 'No saved Varga charts yet.')}</p>` : ''}
        </section>
      </main>
    `;
  }

  if (vState.cityPickerOpen) {
    const rows = searchCities(vState.cities, vState.cityQuery);
    return `
      ${appHeader(t('မြို့ရွေးရန်', 'Choose City'), true)}
      <main class="vg-page">
        <section class="vg-sheet">
          <input id="varga-city-search" class="vg-input" value="${escHtml(vState.cityQuery)}" placeholder="${t('မြို့အမည် ရိုက်ရှာပါ…', 'Search city…')}">
          <div class="vg-city-list">
            ${rows.slice(0, 40).map(c => {
              const idx = vState.cities.indexOf(c);
              return `<button type="button" class="vg-city-row" data-varga-city="${idx}">
                <span>${escHtml(displayCity(c))}</span>
                <small>UTC${Number(c.tz) >= 0 ? '+' : ''}${escHtml(c.tz)}</small>
              </button>`;
            }).join('')}
          </div>
          <button type="button" id="varga-city-close" class="vg-link-btn" style="margin-top:12px;width:100%">${t('ပြန်ထွက်ရန်', 'Cancel')}</button>
        </section>
      </main>
    `;
  }

  if (vState.screen === 'input' || !vState.result) {
    return `
      ${appHeader(t('ဝဂ္ဂစက်များ (၂၀ မျိုး)', 'Varga Charts (20 Divisions)'), true)}
      <main class="vg-page">
        <header class="vg-masthead">
          <span class="vg-kicker">${t('ဆရာဒဂုန် ဝဂ္ဂစနစ် · ဝဂ္ဂစက် ၂၀ မျိုး', 'SAYA DAGON VARGA SYSTEM · 20 DIVISIONS')}</span>
          <h2>${t('ဝဂ္ဂစက်များနှင့် ကံဇာတာဟောပြောနည်း', '20 Varga Charts & Vimshopaka Bala')}</h2>
          <p>${t('D1 ရာသီ မှ D60 ဆဋ္ဌိသင်းအထိ ဝဂ္ဂစက် ၂၀ မျိုး၊ ဗင်သောပကအားနှင့် ကျမ်းလာဝဂ္ဂအဟောများကို တစ်စုတစ်စည်းတည်း တွက်ချက်ကြည့်ရှုနိုင်ပါသည်။', 'Calculate all 20 divisional charts (D1–D60), Vimshopaka strength, rules, and classical readings.')}</p>
        </header>

        <form id="varga-form" class="vg-sheet vg-form">
          <button type="button" id="varga-open-saved" class="vg-link-btn">${t('သိမ်းထားသော ဇာတာများ', 'Saved charts')}</button>
          <label class="vg-field"><span>${t('ဇာတာရှင်အမည်', 'Name')}</span><input name="name" class="vg-input" value="${escHtml(vState.name)}" placeholder="${t('အမည်ထည့်ပါ', 'Enter name')}"></label>
          <div class="vg-grid-3">
            <label class="vg-field"><span>${t('ရက်', 'Day')}</span><input name="day" type="number" min="1" max="31" class="vg-input" value="${escHtml(vState.day)}" required></label>
            <label class="vg-field"><span>${t('လ', 'Month')}</span><input name="month" type="number" min="1" max="12" class="vg-input" value="${escHtml(vState.month)}" required></label>
            <label class="vg-field"><span>${t('နှစ်', 'Year')}</span><input name="year" type="number" min="1900" max="2100" class="vg-input" value="${escHtml(vState.year)}" required></label>
          </div>
          <label class="vg-field"><span>${t('မွေးချိန်', 'Birth Time')}</span><input name="time" type="time" step="1" class="vg-input" value="${pad(vState.hour)}:${pad(vState.min)}:${pad(vState.sec)}" required></label>
          <div class="vg-grid-2">
            <label class="vg-field"><span>${t('အယနံသ', 'Ayanamsa')}</span>
              <select name="ayanamsaIndex" class="vg-input">
                <option value="1" ${Number(vState.ayanamsaIndex) === 1 ? 'selected' : ''}>Lahiri (Vedic)</option>
                <option value="0" ${Number(vState.ayanamsaIndex) === 0 ? 'selected' : ''}>KP New</option>
                <option value="2" ${Number(vState.ayanamsaIndex) === 2 ? 'selected' : ''}>KP Old</option>
                <option value="3" ${Number(vState.ayanamsaIndex) === 3 ? 'selected' : ''}>Raman</option>
              </select>
            </label>
            <label class="vg-field"><span>${t('မြို့ / တည်နေရာ', 'City')}</span>
              <button type="button" id="varga-open-city" class="vg-input" style="text-align:left;cursor:pointer">${escHtml(vState.cityName)} ▾</button>
            </label>
          </div>
          <div class="vg-grid-3">
            <label class="vg-field"><span>Lat</span><input name="lat" class="vg-input" value="${escHtml(vState.lat)}" required></label>
            <label class="vg-field"><span>Lon</span><input name="lon" class="vg-input" value="${escHtml(vState.lon)}" required></label>
            <label class="vg-field"><span>TZ</span><input name="tz" class="vg-input" value="${escHtml(vState.tz)}" required></label>
          </div>
          ${vState.error ? `<p class="form-error">${escHtml(vState.error)}</p>` : ''}
          <button type="submit" class="vg-submit-btn" ${vState.busy ? 'disabled' : ''}>
            ${vState.busy ? t('ဝဂ္ဂစက် ၂၀ မျိုး တွက်ချက်နေပါသည်…', 'Calculating 20 Varga charts…') : t('ဝဂ္ဂစက် ၂၀ မျိုး တွက်မည်', 'Calculate 20 Varga Charts') + (offlineEdition && !hasSystemPremiumAccess(currentWallet(),'vargas') ? t(' · ၃၀၀ ကျပ်',' · 300 MMK') : '')}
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
      <section class="vg-sheet">
        <div class="vg-sheet-head">
          <h3>${escHtml(english ? activeDef.nameEn : activeDef.nameMm)}</h3>
          <select id="varga-chart-style" class="vg-select-inline">
            ${CHART_STYLES.map(s => `<option value="${s}" ${vState.style === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        ${renderKPChart(vChart, vState.style, 'Classic', 1, english)}
      </section>

      <section class="vg-sheet">
        <div class="vg-sheet-head">
          <h3>${t('ဂြိုဟ်တည်နေရာ နှင့် အိမ်အနေအထား', 'Planet Positions & Dignity')}</h3>
          <span class="vg-stamp">${escHtml(activeDef.id)}</span>
        </div>
        <div class="table-scroll">
          <table class="vg-table">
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
                  <th>${escHtml(english ? planetLabel(p.name, true) : planetMmFull(p.name))}</th>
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
    if (activeDef.id === 'D1') readingBody = renderD1Readings(r, english, vState.name);
    else if (activeDef.id === 'D2') readingBody = renderD2AutoReadings(r, english);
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
      ${activeDef.id === 'D1' ? '' : renderReadingsIntroBox(activeDef)}
      ${readingBody}
    `;
  } else if (vState.tab === 'strength') {
    const scores = calculateVimshopaka(r);
    bodyHtml = `
      <section class="vg-sheet">
        <div class="vg-sheet-head">
          <h3>${t('ဝဂ္ဂဇာတာအား — ဗင်သောပကအား', 'Vimshopaka Bala (Shodashvarga)')}</h3>
          <span class="vg-stamp">၂၀ မှတ်</span>
        </div>
        <p style="margin:0 0 12px;font-size:13px;line-height:1.65;color:#575148">${t('ဗင်သောပကအား ၅၀% နှင့်အထက် အားကောင်းနေတဲ့ ဂြိုဟ်တွေဟာ သင့်ဇာတာရဲ့ မူလ၊ ဒသာကာလနဲ့ ကောဇာအချိန်တွေမှာ ကောင်းကျိုးတွေကို ထင်ထင်ရှားရှား ပေးစွမ်းနိုင်ပါတယ်။', 'Planets with 50% (10.0/20) or higher deliver strong results in Dasha and transits.')}</p>
        <div class="table-scroll">
          <table class="vg-table">
            <thead>
              <tr>
                <th>${t('ဂြိုဟ်', 'Planet')}</th>
                <th>${t('ရမှတ်', 'Score')}</th>
                <th>${t('အားနှုန်း', 'Strength')}</th>
                <th>${t('အဆင့်အတန်း', 'Grade')}</th>
                <th>${t('အကျိုးပေး', 'Status')}</th>
              </tr>
            </thead>
            <tbody>
              ${scores.map(row => `
                <tr>
                  <th>${escHtml(english ? planetLabel(row.name, true) : planetMmFull(row.name))}</th>
                  <td><strong>${escHtml(row.score.toFixed(2))}</strong></td>
                  <td style="white-space:nowrap">
                    <span class="vg-meter-track"><span class="vg-meter-fill ${row.strong ? 'strong' : 'weak'}" style="width:${Math.min(100, Math.max(4, row.pct)).toFixed(0)}%"></span></span>
                    <span>${escHtml(row.pct.toFixed(1))}%</span>
                  </td>
                  <td>${escHtml(english ? row.grade.nameEn : row.grade.nameMm)}</td>
                  <td class="${row.strong ? 'vg-status-strong' : 'vg-status-weak'}">${row.strong ? t('အားရှိ', 'Strong') : t('အားနည်း', 'Weak')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  } else {
    bodyHtml = `
      <section class="vg-sheet">
        <div class="vg-sheet-head">
          <h3>${t('ဝဂ္ဂစက် ၂၀ မျိုး တွက်နည်းအကျဉ်း (ဆရာဒဂုန်မူ)', '20 Varga Calculation Rules')}</h3>
          <span class="vg-stamp">D1–D60</span>
        </div>
        ${SAYA_DAGON_VARGAS.map((v, i) => `
          <div class="vg-rule-row">
            <div class="vg-rule-head">
              <strong>${escHtml(toMyDigits(i + 1))}။ ${escHtml(v.nameMm)}</strong>
              <span>${escHtml(v.symbol)}</span>
            </div>
            <p style="margin:4px 0;font-size:13.2px;line-height:1.65;color:#2E2924"><strong>တွက်နည်း —</strong> ${escHtml(v.ruleMm)}</p>
            <p style="margin:3px 0 0;font-size:12.5px;line-height:1.6;color:#6B6358"><strong>ဟောလိုရာ —</strong> ${escHtml(v.topics.join('၊ '))}</p>
          </div>
        `).join('')}
      </section>
    `;
  }

  return `
    ${appHeader(t('ဝဂ္ဂစက်များ (၂၀ မျိုး)', 'Varga Charts'), true)}
    <main class="vg-page">
      ${shareChart('vargas',vChart,english,activeDef.factor)}<div class="vg-dossier">
        <div>
          <strong>${escHtml(vState.name || t('ဇာတာရှင်', 'Native'))}</strong>
          <small>${escHtml(`${pad(vState.day)}/${pad(vState.month)}/${vState.year} · ${pad(vState.hour)}:${pad(vState.min)} · ${vState.cityName}`)}</small>
        </div>
        <div class="vg-chart-actions">
          <button type="button" id="varga-save" class="vg-link-btn">${t('ဇာတာသိမ်းမည်', 'Save chart')}</button>
          <button type="button" id="varga-open-saved" class="vg-link-btn">${t('သိမ်းထားသော ဇာတာများ', 'Saved charts')}</button>
          <button type="button" id="varga-edit-input" class="vg-link-btn">${t('ပြင်တွက်မည်', 'Edit')}</button>
        </div>
      </div>
      ${vState.saveNotice ? `<p role="status">${escHtml(vState.saveNotice)}</p>` : ''}

      <nav class="vg-tabs">
        ${[
          ['chart', t('ဇာတာခွင်', 'Chart')],
          ['readings', t('ဝဂ္ဂအဟော', 'Readings')],
          ['strength', t('ဝဂ္ဂအင်အား', 'Strength')],
          ['guide', t('တွက်နည်း', 'Rules')]
        ].map(([id, label]) => `
          <button type="button" class="vg-tab ${vState.tab === id ? 'selected' : ''}" data-varga-tab="${id}">${escHtml(label)}</button>
        `).join('')}
      </nav>

      ${(vState.tab === 'chart' || vState.tab === 'readings') ? `
        <div class="vg-index-strip">
          ${SAYA_DAGON_VARGAS.map(v => `
            <button type="button" class="vg-index-btn ${vState.varga === v.id ? 'selected' : ''}" data-varga-pick="${v.id}">
              <b>${escHtml(v.id)}</b>
              <span>${escHtml(v.shortMm)}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}

      ${normalizeHouseNames(bodyHtml)}
    </main>
  `;
}

function readVargaForm(form) {
  const fields = new FormData(form);
  const [hour = '0', min = '0', sec = '0'] = String(fields.get('time') || '00:00:00').split(':');
  return {
    name: String(fields.get('name') || '').trim(),
    day: String(fields.get('day') || ''),
    month: String(fields.get('month') || ''),
    year: String(fields.get('year') || ''),
    hour, min, sec,
    lat: String(fields.get('lat') || '16.8409'),
    lon: String(fields.get('lon') || '96.1735'),
    tz: String(fields.get('tz') || '6.5'),
    cityName: vState.cityName,
    ayanamsaIndex: Number(fields.get('ayanamsaIndex') ?? 1),
  };
}

export function bindVargasScreen(rerender, english = false) {
  const t = (mm, en) => english ? en : mm;
  const runCalculation = async profile => {
    if (vState.busy) return;
    Object.assign(vState, birthDetails(profile), { busy: true, error: '', saveNotice: '' });
    rerender();
    try {
      const result = await calculate({ ...birthDetails(profile), name: profile.name || 'ဇာတာရှင်', isHorary: false });
      if (offlineEdition && !hasSystemPremiumAccess(currentWallet(), 'vargas')) {
        try { if (!await chargeReading('vargas', birthDetails(profile), english)) return; }
        catch (error) { throw new Error(usageError(error, english)); }
      }
      vState.result = result;
      vState.screen = 'result';
    } catch (error) {
      vState.error = error?.message || t('တွက်ချက်မှု မအောင်မြင်ပါ။ အချက်အလက်များ ပြန်စစ်ပါ။', 'Calculation failed. Check the birth details.');
    } finally {
      vState.busy = false;
      rerender();
    }
  };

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
    if (form) Object.assign(vState, readVargaForm(form));
    vState.cityPickerOpen = true;
    rerender();
  });

  document.querySelector('#varga-form')?.addEventListener('submit', event => {
    event.preventDefault();
    void runCalculation(readVargaForm(event.currentTarget));
  });

  document.querySelector('#varga-edit-input')?.addEventListener('click', () => {
    vState.screen = 'input';
    vState.error = '';
    rerender();
  });

  document.querySelector('#varga-open-saved')?.addEventListener('click', () => {
    const form = document.querySelector('#varga-form');
    if (form) Object.assign(vState, readVargaForm(form));
    vState.error = '';
    vState.screen = 'saved';
    rerender();
  });

  document.querySelector('#varga-save')?.addEventListener('click', () => {
    const profile = birthDetails({ ...vState.result.profile, name: vState.name });
    const entry = { profile, varga: vState.varga, style: vState.style };
    try {
      const charts = savedVargaCharts().filter(item => JSON.stringify(item.profile) !== JSON.stringify(profile));
      localStorage.setItem(savedVargaKey, JSON.stringify([entry, ...charts]));
      vState.saveNotice = t('ဇာတာကို ဒီစက်မှာ သိမ်းပြီးပါပြီ။', 'Chart saved on this device.');
    } catch {
      vState.saveNotice = t('ဇာတာသိမ်းလို့ မရပါ။ ပြန်စမ်းပါ။', 'Could not save the chart. Try again.');
    }
    rerender();
  });

  document.querySelectorAll('[data-varga-saved]').forEach(button => {
    button.addEventListener('click', () => {
      try {
        const saved = savedVargaCharts()[Number(button.dataset.vargaSaved)];
        if (!saved) return;
        if (SAYA_DAGON_VARGAS.some(item => item.id === saved.varga)) vState.varga = saved.varga;
        if (CHART_STYLES.includes(saved.style)) vState.style = saved.style;
        vState.tab = 'chart';
        void runCalculation(saved.profile);
      } catch {
        vState.error = t('သိမ်းထားသောဇာတာကို ဖွင့်မရပါ။', 'Could not open the saved chart.');
        rerender();
      }
    });
  });

  document.querySelectorAll('[data-varga-delete]').forEach(button => {
    button.addEventListener('click', () => {
      if (!window.confirm(t('ဒီဇာတာကို ဖျက်မလား။', 'Delete this saved chart?'))) return;
      try {
        const charts = savedVargaCharts().filter((_, index) => index !== Number(button.dataset.vargaDelete));
        localStorage.setItem(savedVargaKey, JSON.stringify(charts));
        vState.error = '';
      } catch {
        vState.error = t('ဇာတာဖျက်လို့ မရပါ။', 'Could not delete this chart.');
      }
      rerender();
    });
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
