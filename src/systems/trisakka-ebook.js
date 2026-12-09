import { SIGN_MM, normalize } from '../kp-core.js';
import { SIGN_EN, planetLabel } from '../locale.js';
import { nakshatraName } from '../chart-two.js';
import { dashaTimeline } from '../kp-dasha.js';
import { pdfFromJpegs } from '../kp-pdf.js';
import { toMyDigits } from './script-loader.js';
import { westernJulian, myanmarDate, describeMyanmar } from './msann-calendar.js';
import { trisakkaVargaLongitude, calculateTrisakkaFullBala } from './trisakka-bala.js';

const WIDTH = 612;
const HEIGHT = 865;
const SCALE = 2;
const MARGIN = 36;
const HEADER_H = 54;
const FOOTER_Y = HEIGHT - 32;

const NAVY = '#182f50';
const BLUE = '#1d4f91';
const GOLD = '#966f2d';
const GOLD_LIGHT = '#c99b45';
const MAROON = '#741e28';
const INK = '#1e2530';
const MUTED = '#5b6472';
const RED = '#c52233';
const FONT = '"Myanmar Sangam MN","Noto Sans Myanmar",-apple-system,BlinkMacSystemFont,Arial,sans-serif';

const SYMBOLS_MM = {
  'တနင်္ဂနွေ': '၁', 'တနင်္လာ': '၂', 'အင်္ဂါ': '၃', 'ဗုဒ္ဓဟူး': '၄',
  'ကြာသပတေး': '၅', 'သောကြာ': '၆', 'စနေ': '၀', 'ရာဟု': '၈', 'ကိတ်': '၉'
};
const SYMBOLS_EN = {
  'တနင်္ဂနွေ': 'Su', 'တနင်္လာ': 'Mo', 'အင်္ဂါ': 'Ma', 'ဗုဒ္ဓဟူး': 'Me',
  'ကြာသပတေး': 'Ju', 'သောကြာ': 'Ve', 'စနေ': 'Sa', 'ရာဟု': 'Ra', 'ကိတ်': 'Ke'
};
const MM_MONTHS_GREG = [
  'ဇန်နဝါရီ', 'ဖေဖော်ဝါရီ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်',
  'ဇူလိုင်', 'ဩဂုတ်', 'စက်တင်ဘာ', 'အောက်တိုဘာ', 'နိုဝင်ဘာ', 'ဒီဇင်ဘာ'
];
const WEEKDAYS_MM = ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ', 'ဗုဒ္ဓဟူး', 'ကြာသပတေး', 'သောကြာ', 'စနေ'];
const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PLANET_NAMES_MM = ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ', 'ဗုဒ္ဓဟူး', 'ကြာသပတေး', 'သောကြာ', 'စနေ'];
const PLANET_NAMES_EN = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

export const TRISAKKA_COVER_PRESETS = [
  ['#FAF8F2', 'ရွှေစာအုပ်', 'Classic Cream'],
  ['#5B1B77', 'တော်ဝင်ခရမ်း', 'Royal Purple'],
  ['#182F50', 'နက္ခတ်နက်ပြာ', 'Deep Navy'],
  ['#741E28', 'ပတ္တမြားနီ', 'Ruby Maroon'],
  ['#0F5132', 'မြစိမ်း', 'Emerald'],
  ['#2A2161', 'ညဉ့်ကောင်းကင်', 'Midnight Indigo']
];

const VARGA_16 = [
  [1, 'ရာသီစက် (D1)', 'Rasi (D1)'],
  [2, 'ဟောရာ (D2)', 'Hora (D2)'],
  [3, 'တြင်း (D3)', 'Drekkana (D3)'],
  [4, 'စတုတ္ထံဿ (D4)', 'Chaturthamsa (D4)'],
  [7, 'သတ္တမံဿ (D7)', 'Saptamsa (D7)'],
  [9, 'နဝင်း (D9)', 'Navamsa (D9)'],
  [10, 'ဒသမံဿ (D10)', 'Dasamsa (D10)'],
  [12, 'ဒွါဒသင်း (D12)', 'Dwadasamsa (D12)'],
  [16, 'သောဠသံသ (D16)', 'Shodasamsa (D16)'],
  [20, 'ဝိံသံသ (D20)', 'Vimsamsa (D20)'],
  [24, 'စတုဝိံသံသ (D24)', 'Chaturvimsamsa (D24)'],
  [27, 'နက္ခတြံသ (D27)', 'Nakshatramsa (D27)'],
  [30, 'တြိံသံသ (D30)', 'Trimsamsa (D30)'],
  [40, 'ခဝေဒံသ (D40)', 'Khavedamsa (D40)'],
  [45, 'အက္ခဝေဒံသ (D45)', 'Akshavedamsa (D45)'],
  [60, 'ဆဋ္ဌိအံသ (D60)', 'Shashtiamsa (D60)']
];

const tr = (english, mm, en) => (english ? en : mm);
const pad2 = n => String(n ?? 0).padStart(2, '0');

function rgb(hex) {
  const clean = /^#[0-9a-f]{6}$/i.test(hex) ? hex : '#FAF8F2';
  return [1, 3, 5].map(i => parseInt(clean.slice(i, i + 2), 16));
}
function isLightColor(hex) {
  const [r, g, b] = rgb(hex);
  return (r * 299 + g * 587 + b * 114) / 255000 > 0.6;
}

function fmtDeg(lon, english) {
  const v = normalize(lon);
  const sign = Math.floor(v / 30);
  const within = v % 30;
  let d = Math.floor(within);
  let m = Math.round((within - d) * 60);
  if (m === 60) { d = (d + 1) % 30; m = 0; }
  const signName = (english ? SIGN_EN : SIGN_MM)[sign];
  const degTxt = `${pad2(d)}°${pad2(m)}′`;
  return `${signName} ${english ? degTxt : toMyDigits(degTxt)}`;
}

function fmtDashaDate(iso, english) {
  const s = String(iso || '').slice(0, 10);
  const [y, m, d] = s.split('-');
  const out = y && m && d ? `${d}/${m}/${y}` : s;
  return english ? out : toMyDigits(out);
}

function midpoint(from, to) {
  const start = normalize(from), end = normalize(to);
  return normalize(start + normalize(end - start) / 2);
}
function withinArc(val, start, end) {
  return start < end ? (val >= start && val < end) : (val >= start || val < end);
}
export function trisakkaBhavaHouse(lon, cusps) {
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

function mapChartForFactor(result, factor) {
  if (factor === 'bhava') {
    const c = Array(13).fill(0);
    for (const cusp of result.cusps) {
      if (cusp.number >= 1 && cusp.number <= 12) c[cusp.number] = normalize(cusp.longitude);
    }
    return {
      ...result,
      planets: result.planets.map(p => {
        const h = trisakkaBhavaHouse(p.longitude, result.cusps);
        const sign = Math.floor(c[h] / 30);
        return { ...p, longitude: normalize(sign * 30 + (normalize(p.longitude) % 30)) };
      })
    };
  }
  if (!factor || factor === 1) return result;
  const ascLon = trisakkaVargaLongitude(result.cusps[0].longitude, factor);
  const ascSign = Math.floor(ascLon / 30);
  return {
    ...result,
    cusps: Array.from({ length: 12 }, (_, i) => ({
      ...result.cusps[i],
      number: i + 1,
      longitude: i === 0 ? ascLon : ((ascSign + i) % 12) * 30 + 15
    })),
    planets: result.planets.map(p => ({
      ...p,
      longitude: trisakkaVargaLongitude(p.longitude, factor)
    }))
  };
}

export function buildTrisakkaBirthStatement(result, english = false) {
  if (!result?.profile) return '';
  const p = result.profile;
  const day = Number(p.day), month = Number(p.month), year = Number(p.year);
  const hour = Number(p.hour), minute = Number(p.min), second = Number(p.sec || 0);
  const lat = Number(p.lat || 0), lon = Number(p.lon || 0);
  const name = (p.name || '').trim() || (english ? 'Native' : 'ဇာတာရှင်');
  const city = String(p.cityName || '').split(',')[0].trim() || (english ? 'Birthplace' : 'မွေးရပ်');
  const ascLon = result.cusps[0].longitude;
  const moonLon = result.planets[1].longitude;
  const ascSign = (english ? SIGN_EN : SIGN_MM)[Math.floor(normalize(ascLon) / 30)];
  const moonSign = (english ? SIGN_EN : SIGN_MM)[Math.floor(normalize(moonLon) / 30)];
  const moonStar = nakshatraName(moonLon, english);
  const weekdayIdx = new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay();

  if (english) {
    return `Born on ${WEEKDAYS_EN[weekdayIdx]}, ${pad2(day)}/${pad2(month)}/${year} at ${pad2(hour)}:${pad2(minute)}:${pad2(second)} (UTC${Number(p.tz) >= 0 ? '+' : ''}${p.tz}) in ${city} (${Math.abs(lat).toFixed(2)}°${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(2)}°${lon < 0 ? 'W' : 'E'}), under ${ascSign} Ascendant, ${moonSign} Moon and ${moonStar} Nakshatra — Native: ${name}.`;
  }

  let mmDateStr = '';
  try {
    mmDateStr = describeMyanmar(myanmarDate(westernJulian(year, month, day)));
  } catch {
    const myYear = (month > 4 || (month === 4 && day >= 17)) ? year - 638 : year - 639;
    mmDateStr = `မြန်မာသက္ကရာဇ် ${toMyDigits(myYear)} ခုနှစ်`;
  }
  const lonDir = lon >= 0 ? 'အရှေ့လောင်ဂျီတွဒ်' : 'အနောက်လောင်ဂျီတွဒ်';
  const latDir = lat >= 0 ? 'မြောက်လတ္တီတွဒ်' : 'တောင်လတ္တီတွဒ်';
  const fmtCoord = v => {
    const abs = Math.abs(v);
    const d = Math.floor(abs);
    const m = Math.round((abs - d) * 60);
    return `${toMyDigits(d)}° ${toMyDigits(pad2(m))}′`;
  };
  return `${mmDateStr}၊ ခရစ်နှစ် ${toMyDigits(year)} ခုနှစ် ${MM_MONTHS_GREG[(month - 1 + 12) % 12]} လ ${toMyDigits(day)} ရက် ${WEEKDAYS_MM[weekdayIdx]}နေ့၊ စံတော်ချိန် ${toMyDigits(hour)} နာရီ ${toMyDigits(pad2(minute))} မိနစ် ${toMyDigits(pad2(second))} စက္ကန့်တွင် ${lonDir} ${fmtCoord(lon)}၊ ${latDir} ${fmtCoord(lat)} ရှိ ${city}မြို့၌ ${ascSign}လဂ်၊ ${moonSign}စန်း၊ ${moonStar}နက္ခတ်နှင့် စန်းယှဉ်သောအခါတွင် ဖွားမြင်သော ဇာတာရှင် အမည် - ${name} ကို မာတာမိခင် ဖွားသန့်စင်သည် အာယုသက်တမ်း (၁၂၀) ရှည်စေသော် . . .`;
}

export function buildTrisakkaReadingProfileLines(result, english = false) {
  if (!result?.profile) return [];
  const p = result.profile;
  const dateStr = `${pad2(p.day)}/${pad2(p.month)}/${p.year}`;
  const timeStr = `${pad2(p.hour)}:${pad2(p.min)}:${pad2(p.sec || 0)}`;
  const asc = fmtDeg(result.cusps[0].longitude, english);
  const moon = fmtDeg(result.planets[1].longitude, english);
  const star = nakshatraName(result.planets[1].longitude, english);
  return [
    [tr(english, 'အမည်', 'Name'), p.name || tr(english, 'ဇာတာရှင်', 'Native')],
    [tr(english, 'မွေးသက္ကရာဇ်', 'Date of Birth'), english ? dateStr : toMyDigits(dateStr)],
    [tr(english, 'မွေးချိန်', 'Birth Time'), `${english ? timeStr : toMyDigits(timeStr)} (UTC${Number(p.tz) >= 0 ? '+' : ''}${p.tz})`],
    [tr(english, 'မွေးဖွားရာမြို့', 'City'), p.cityName || '—'],
    [tr(english, 'လဂ် / စန်း', 'Ascendant / Moon'), `${asc}  •  ${moon}`],
    [tr(english, 'စန်းယှဉ်နက္ခတ်', "Moon's Birth Star"), star]
  ];
}

// ---------- High-Resolution Canvas -> PDF Page Builder ----------

function canvasPage() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = HEIGHT * SCALE;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textBaseline = 'top';
  return { canvas, ctx };
}

function setFont(ctx, size, bold = false) {
  ctx.font = `${bold ? '700' : '400'} ${size}px ${FONT}`;
}

function fitted(ctx, value, x, y, maxW, size, minSize = 7, color = INK, bold = false, align = 'center') {
  const str = String(value ?? '');
  ctx.fillStyle = color;
  ctx.textAlign = align;
  let cur = size;
  setFont(ctx, cur, bold);
  while (cur > minSize && ctx.measureText(str).width > maxW) {
    cur -= 0.4;
    setFont(ctx, cur, bold);
  }
  ctx.fillText(str, x, y, Math.max(1, maxW));
  return cur;
}

function drawLine(ctx, x1, y1, x2, y2, color = '#d5dae2', width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

const wordSeg = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('my', { granularity: 'word' }) : null;
const graphSeg = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('my', { granularity: 'grapheme' }) : null;

function wrapText(ctx, value, maxWidth) {
  const lines = [];
  for (const rawPara of String(value ?? '').split('\n')) {
    if (!rawPara) {
      lines.push('');
      continue;
    }
    const words = wordSeg ? [...wordSeg.segment(rawPara)].map(s => s.segment) : Array.from(rawPara);
    let current = '';
    for (const word of words) {
      if (ctx.measureText(current + word).width <= maxWidth) {
        current += word;
        continue;
      }
      if (current) {
        lines.push(current.trimEnd());
        current = '';
      }
      const trimmedWord = word.trimStart();
      if (!trimmedWord) continue;
      if (ctx.measureText(trimmedWord).width <= maxWidth) {
        current = trimmedWord;
        continue;
      }
      const graphemes = graphSeg ? [...graphSeg.segment(trimmedWord)].map(s => s.segment) : Array.from(trimmedWord);
      for (const ch of graphemes) {
        if (current && ctx.measureText(current + ch).width > maxWidth) {
          lines.push(current);
          current = '';
        }
        current += ch;
      }
    }
    if (current) lines.push(current.trimEnd());
  }
  return lines;
}

function toJpegBytes(canvas) {
  const raw = atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function startContentPage(headerTitle, pageNum, nativeName, english) {
  const { canvas, ctx } = canvasPage();
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, WIDTH, HEADER_H);
  fitted(ctx, headerTitle, MARGIN, 17, WIDTH - 2 * MARGIN, 16, 11, '#ffffff', true, 'left');

  drawLine(ctx, MARGIN, FOOTER_Y, WIDTH - MARGIN, FOOTER_Y, '#d2d6dc', 0.8);
  fitted(ctx, nativeName, MARGIN, FOOTER_Y + 8, WIDTH - 140, 9.5, 7, MUTED, false, 'left');
  const pgLabel = english ? `Page ${pageNum}` : `စာမျက်နှာ ${toMyDigits(pageNum)}`;
  fitted(ctx, pgLabel, WIDTH - MARGIN, FOOTER_Y + 8, 90, 9.5, 7, MUTED, false, 'right');
  return { canvas, ctx, pageNum };
}

function drawCoverPage(result, { coverColor, author, coverTitle, coverSubtitle, english, dataOnly }) {
  const { canvas, ctx } = canvasPage();
  const bg = /^#[0-9a-f]{6}$/i.test(coverColor) ? coverColor : '#FAF8F2';
  const light = isLightColor(bg);
  const borderGold = light ? GOLD : GOLD_LIGHT;
  const primaryInk = light ? NAVY : '#ffffff';
  const titleInk = light ? MAROON : '#ffd98e';
  const subInk = light ? '#464e5c' : '#e0d9ef';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.strokeStyle = borderGold;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(24, 24, WIDTH - 48, HEIGHT - 48);
  ctx.lineWidth = 0.9;
  ctx.strokeRect(32, 32, WIDTH - 64, HEIGHT - 64);

  const topHeading = dataOnly
    ? tr(english, 'နက္ခတ်ဗေဒင် ဇာတာစာအုပ်', 'ASTROK PRO CHART & DATA EBOOK')
    : tr(english, 'နက္ခတ်ဗေဒင်ဟောစာတမ်း', 'ASTROK PRO READING EBOOK');
  fitted(ctx, topHeading, WIDTH / 2, 138, WIDTH - 120, 24, 15, primaryInk, true, 'center');

  drawLine(ctx, 110, 238, WIDTH - 110, 238, borderGold, 1.2);
  ctx.fillStyle = borderGold;
  ctx.beginPath();
  ctx.arc(WIDTH / 2, 238, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const cleanAuthor = String(author || '').trim();
  let curY = 278;
  if (cleanAuthor) {
    const authorLine = english ? `Prepared by ${cleanAuthor}` : `${cleanAuthor} ရဲ့`;
    fitted(ctx, authorLine, WIDTH / 2, curY, WIDTH - 120, 17.5, 12, light ? '#582e1c' : GOLD_LIGHT, true, 'center');
    curY += 46;
  } else {
    curY += 16;
  }

  setFont(ctx, 27, true);
  const titleLines = wrapText(ctx, coverTitle, WIDTH - 120);
  titleLines.forEach(lineTxt => {
    fitted(ctx, lineTxt, WIDTH / 2, curY, WIDTH - 116, 27, 17, titleInk, true, 'center');
    curY += 38;
  });

  if (coverSubtitle) {
    fitted(ctx, coverSubtitle, WIDTH / 2, curY + 10, WIDTH - 130, 14.5, 11, subInk, false, 'center');
  }

  const p = result.profile;
  const boxX = 88, boxY = 540, boxW = WIDTH - 176, boxH = 148;
  ctx.fillStyle = light ? '#ffffff' : 'rgba(255,255,255,0.12)';
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.strokeStyle = light ? '#cdb991' : 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 1.2;
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 12);
  ctx.stroke();

  fitted(ctx, tr(english, 'ဇာတာရှင်', 'Native'), WIDTH / 2, boxY + 20, boxW - 36, 12.5, 10, subInk, false, 'center');
  fitted(ctx, p.name || tr(english, 'Native', 'ဇာတာရှင်'), WIDTH / 2, boxY + 48, boxW - 36, 21, 13, primaryInk, true, 'center');
  const dtLine = `${pad2(p.day)}/${pad2(p.month)}/${p.year}  ${pad2(p.hour)}:${pad2(p.min)}:${pad2(p.sec || 0)}`;
  fitted(ctx, english ? dtLine : toMyDigits(dtLine), WIDTH / 2, boxY + 86, boxW - 36, 12.5, 10, subInk, false, 'center');
  fitted(ctx, p.cityName || '', WIDTH / 2, boxY + 111, boxW - 36, 11.5, 9, subInk, false, 'center');

  fitted(ctx, 'AstroK Pro · Tri-Sakka Vedic & Myanmar Astrology System', WIDTH / 2, HEIGHT - 66, WIDTH - 120, 10, 8, subInk, false, 'center');
  return toJpegBytes(canvas);
}

// Crisp East-Indian Burmese Chart Renderer on 2D Canvas (without KP cusps or Fortuna)
function drawEastIndianChart(ctx, chartData, x, y, size, label, english, compact = false) {
  const titleH = label ? (compact ? 16 : 22) : 0;
  if (label) {
    fitted(ctx, label, x + size / 2, y, size - 4, compact ? 10 : 12.5, 8, NAVY, true, 'center');
  }
  const top = y + titleH;
  const side = size;
  const cell = side / 3;

  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(x, top, side, side);
  ctx.strokeStyle = '#5c4524';
  ctx.lineWidth = compact ? 1 : 1.25;
  ctx.strokeRect(x, top, side, side);

  for (let i = 1; i < 3; i++) {
    drawLine(ctx, x + i * cell, top, x + i * cell, top + side, '#5c4524', compact ? 0.85 : 1.05);
    drawLine(ctx, x, top + i * cell, x + side, top + i * cell, '#5c4524', compact ? 0.85 : 1.05);
  }
  drawLine(ctx, x, top, x + cell, top + cell, '#5c4524', compact ? 0.85 : 1.05);
  drawLine(ctx, x + side, top, x + 2 * cell, top + cell, '#5c4524', compact ? 0.85 : 1.05);
  drawLine(ctx, x, top + side, x + cell, top + 2 * cell, '#5c4524', compact ? 0.85 : 1.05);
  drawLine(ctx, x + side, top + side, x + 2 * cell, top + 2 * cell, '#5c4524', compact ? 0.85 : 1.05);

  fitted(
    ctx,
    tr(english, 'တြိစက္က', 'Tri'),
    x + side / 2,
    top + side / 2 - (compact ? 5 : 7),
    cell - 8,
    compact ? 9.5 : 12.5,
    7,
    '#8b6914',
    true,
    'center'
  );

  // Sign centers inside 3x3 East Indian grid (0=Aries top-center, counter-clockwise)
  const relCenters = [
    [0.50, 0.165], [0.24, 0.085], [0.095, 0.24], [0.165, 0.50],
    [0.095, 0.76], [0.24, 0.915], [0.50, 0.835], [0.76, 0.915],
    [0.905, 0.76], [0.835, 0.50], [0.905, 0.24], [0.76, 0.085]
  ];
  const ascSign = Math.floor(normalize(chartData.cusps[0].longitude) / 30);
  const symMap = english ? SYMBOLS_EN : SYMBOLS_MM;

  for (let sign = 0; sign < 12; sign++) {
    const tokens = [];
    if (ascSign === sign) {
      tokens.push({ text: english ? 'Asc' : 'လ', color: BLUE, bold: true });
    }
    const inSign = chartData.planets.filter(pl => Math.floor(normalize(pl.longitude) / 30) === sign);
    for (const pl of inSign) {
      const sym = symMap[pl.name] || pl.name;
      const within = normalize(pl.longitude) % 30;
      const d = Math.floor(within);
      const m = Math.floor((within - d) * 60);
      const retro = Number(pl.speed || 0) < 0;
      const labelTxt = compact
        ? `${sym}${retro ? (english ? 'R' : 'ဝ') : ''}`
        : `${sym} ${english ? pad2(d) : toMyDigits(pad2(d))}°${retro ? 'R' : ''}`;
      tokens.push({ text: labelTxt, color: retro ? RED : INK, bold: !compact });
    }
    if (!tokens.length) continue;

    const [rx, ry] = relCenters[sign];
    const cx = x + rx * side;
    const cy = top + ry * side;
    const isCornerTri = sign % 3 !== 0;
    const maxW = isCornerTri ? cell * 0.54 : cell * 0.86;
    const baseFont = compact ? 7.6 : 8.6;
    const maxSpan = isCornerTri ? cell * 0.36 : cell * 0.72;
    const step = Math.min(baseFont + 2.2, maxSpan / Math.max(tokens.length, 1));
    const startY = cy - ((tokens.length - 1) * step) / 2 - baseFont * 0.45;
    tokens.forEach((tok, idx) => {
      fitted(ctx, tok.text, cx, startY + idx * step, maxW, baseFont, 5.2, tok.color, tok.bold, 'center');
    });
  }
}

function drawMainChartsPage(result, transitResult, { pageNum, nativeName, english }) {
  const { canvas, ctx } = startContentPage(
    tr(english, 'ဇာတာနှင့် မွေးဖွားမှုအချက်အလက်', 'Charts & Birth Information'),
    pageNum,
    nativeName,
    english
  );
  let y = HEADER_H + 14;

  // Profile 2-column summary card
  const profileLines = buildTrisakkaReadingProfileLines(result, english);
  const cardH = 82;
  ctx.fillStyle = '#f8fafd';
  roundRectPath(ctx, MARGIN, y, WIDTH - 2 * MARGIN, cardH, 8);
  ctx.fill();
  ctx.strokeStyle = '#d7e0ec';
  ctx.lineWidth = 1;
  roundRectPath(ctx, MARGIN, y, WIDTH - 2 * MARGIN, cardH, 8);
  ctx.stroke();

  const colW = (WIDTH - 2 * MARGIN - 24) / 2;
  profileLines.forEach(([k, v], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const lx = MARGIN + 10 + col * (colW + 8);
    const ly = y + 9 + row * 23;
    fitted(ctx, `${k} - ${v}`, lx, ly, colW - 6, 10.2, 7.5, INK, idx === 0 || idx === 4, 'left');
  });
  y += cardH + 10;

  // Traditional Burmese Birth Statement box
  const statement = buildTrisakkaBirthStatement(result, english);
  setFont(ctx, 10.4, false);
  const stLines = wrapText(ctx, statement, WIDTH - 2 * MARGIN - 20);
  const stBoxH = stLines.length * 16.5 + 14;
  ctx.fillStyle = '#fffcf5';
  roundRectPath(ctx, MARGIN, y, WIDTH - 2 * MARGIN, stBoxH, 8);
  ctx.fill();
  ctx.strokeStyle = '#e5d4b3';
  ctx.lineWidth = 1;
  roundRectPath(ctx, MARGIN, y, WIDTH - 2 * MARGIN, stBoxH, 8);
  ctx.stroke();
  stLines.forEach((ln, i) => {
    fitted(ctx, ln, MARGIN + 10, y + 7 + i * 16.5, WIDTH - 2 * MARGIN - 20, 10.4, 8, '#3b2e1a', false, 'left');
  });
  y += stBoxH + 14;

  // 2x2 Main Charts (D1, D9, Bhava, Transit)
  const availH = FOOTER_Y - y - 10;
  const colGap = 22;
  const rowGap = 14;
  const maxByW = (WIDTH - 2 * MARGIN - colGap) / 2;
  const maxByH = (availH - rowGap) / 2 - 22;
  const chartSize = Math.max(150, Math.min(maxByW, maxByH, 232));
  const leftStart = (WIDTH - (chartSize * 2 + colGap)) / 2;

  const mainSpecs = [
    [result, tr(english, 'ရာသီစက် (D1)', 'Rasi Chart (D1)')],
    [mapChartForFactor(result, 9), tr(english, 'နဝင်းစက် (D9)', 'Navamsa Chart (D9)')],
    [mapChartForFactor(result, 'bhava'), tr(english, 'ဘာဝစက်', 'Bhava Chart')],
    [transitResult || result, transitResult ? tr(english, 'ကောဇာဇာတာ', 'Transit Chart') : tr(english, 'ဟောရာစက် (D2)', 'Hora Chart (D2)')]
  ];
  if (!transitResult) mainSpecs[3][0] = mapChartForFactor(result, 2);

  mainSpecs.forEach(([cData, lbl], idx) => {
    const r = Math.floor(idx / 2);
    const c = idx % 2;
    const cx = leftStart + c * (chartSize + colGap);
    const cy = y + r * (chartSize + 22 + rowGap);
    drawEastIndianChart(ctx, cData, cx, cy, chartSize, lbl, english, false);
  });

  return toJpegBytes(canvas);
}

function drawVargaPages(result, { startPageNum, nativeName, english }) {
  const pages = [];
  let pageNum = startPageNum;
  for (let pStart = 0; pStart < 16; pStart += 8) {
    const part = pStart / 8 + 1;
    const hdr = english
      ? `16 Divisional Charts — Shodashavarga (${part}/2)`
      : `ဝဂ္ဂစက် ၁၆ မျိုး (${toMyDigits(part)}/${toMyDigits(2)})`;
    const { canvas, ctx } = startContentPage(hdr, pageNum++, nativeName, english);

    const topY = HEADER_H + 14;
    const availH = FOOTER_Y - topY - 10;
    const colGap = 18;
    const rowGap = 10;
    const cardW = (WIDTH - 2 * MARGIN - colGap) / 2;
    const cardH = (availH - 3 * rowGap) / 4;
    const chartSide = Math.min(cardW - 24, cardH - 24);

    for (let offset = 0; offset < 8; offset++) {
      const [factor, mmName, enName] = VARGA_16[pStart + offset];
      const r = Math.floor(offset / 2);
      const c = offset % 2;
      const bx = MARGIN + c * (cardW + colGap);
      const by = topY + r * (cardH + rowGap);

      ctx.fillStyle = '#fcfcfa';
      roundRectPath(ctx, bx, by, cardW, cardH, 7);
      ctx.fill();
      ctx.strokeStyle = '#d6dce6';
      ctx.lineWidth = 0.9;
      roundRectPath(ctx, bx, by, cardW, cardH, 7);
      ctx.stroke();

      const mapped = mapChartForFactor(result, factor);
      const cx = bx + (cardW - chartSide) / 2;
      const cy = by + (cardH - (chartSide + 16)) / 2;
      drawEastIndianChart(ctx, mapped, cx, cy, chartSide, english ? enName : mmName, english, true);
    }
    pages.push(toJpegBytes(canvas));
  }
  return { pages, nextPageNum: pageNum };
}

function drawStyledTable(ctx, title, headers, rows, x, y, w, colRatios = null) {
  let curY = y;
  if (title) {
    fitted(ctx, title, x, curY, w, 12.5, 9, NAVY, true, 'left');
    curY += 19;
  }
  const cols = headers.length;
  const ratios = colRatios && colRatios.length === cols ? colRatios : Array(cols).fill(1);
  const ratioSum = ratios.reduce((a, b) => a + b, 0);
  const colWidths = ratios.map(r => (w * r) / ratioSum);

  const headH = 21;
  ctx.fillStyle = '#283c7a';
  ctx.fillRect(x, curY, w, headH);
  let cx = x;
  headers.forEach((h, i) => {
    fitted(ctx, h, cx + colWidths[i] / 2, curY + 5, colWidths[i] - 6, 9.2, 6.5, '#ffffff', true, 'center');
    cx += colWidths[i];
  });
  curY += headH;

  rows.forEach((cells, rIdx) => {
    const rowH = 18.5;
    ctx.fillStyle = rIdx % 2 === 0 ? '#ffffff' : '#f6f8fc';
    ctx.fillRect(x, curY, w, rowH);
    ctx.strokeStyle = '#d7dde8';
    ctx.lineWidth = 0.6;
    ctx.strokeRect(x, curY, w, rowH);

    let cellX = x;
    cells.forEach((val, cIdx) => {
      if (cIdx > 0) drawLine(ctx, cellX, curY, cellX, curY + rowH, '#dfe4ee', 0.55);
      fitted(
        ctx,
        String(val ?? '—').replace(/\n+/g, ' · '),
        cIdx === 0 ? cellX + 5 : cellX + colWidths[cIdx] / 2,
        curY + 4,
        colWidths[cIdx] - 8,
        8.6,
        6,
        INK,
        cIdx === 0,
        cIdx === 0 ? 'left' : 'center'
      );
      cellX += colWidths[cIdx];
    });
    curY += rowH;
  });

  return curY - y;
}

function drawDataTablesPages(result, balaOutput, { startPageNum, nativeName, english }) {
  const pages = [];
  let pageNum = startPageNum;
  const fullW = WIDTH - 2 * MARGIN;
  const hdrTitle = tr(english, 'ဇာတာဆိုင်ရာဇယားများ', 'Trisakka Chart Data Tables');

  // Table Page 1: Planet Positions + House Cusps
  {
    const { canvas, ctx } = startContentPage(hdrTitle, pageNum++, nativeName, english);
    let y = HEADER_H + 14;

    const planetHeaders = english
      ? ['Planet', 'Rasi Position', 'Star (#)', 'Navamsa (D9)', 'Bhava', 'Star / Sub Lord']
      : ['ဂြိုဟ်', 'ရာသီတည်ရာ', 'နက္ခတ်', 'နဝင်း', 'ဘာဝ', 'နက္ခတ် / ဘုတ္တိသခင်'];
    const planetRows = result.planets.map(pl => {
      const navSign = (english ? SIGN_EN : SIGN_MM)[Math.floor(trisakkaVargaLongitude(pl.longitude, 9) / 30)];
      const h = trisakkaBhavaHouse(pl.longitude, result.cusps);
      const starNo = Math.min(27, Math.floor(normalize(pl.longitude) / (360 / 27)) + 1);
      return [
        `${planetLabel(pl.name, english)}${pl.speed < 0 ? ' (R)' : ''}`,
        fmtDeg(pl.longitude, english),
        `${nakshatraName(pl.longitude, english)} (${english ? starNo : toMyDigits(starNo)})`,
        navSign,
        english ? `H${h}` : `${toMyDigits(h)} တန့်`,
        `${planetLabel(pl.lords.starLord, english)} / ${planetLabel(pl.lords.subLord, english)}`
      ];
    });
    y += drawStyledTable(ctx, tr(english, 'ဂြိုဟ်တည်ရာဇယား', 'Planet Positions'), planetHeaders, planetRows, MARGIN, y, fullW, [1.15, 1.3, 1.45, 0.85, 0.7, 1.45]) + 16;

    const cuspHeaders = english
      ? ['House', 'Cusp Position', 'Nakshatra', 'Sign Lord', 'Star Lord', 'Sub Lord']
      : ['ဘာဝ', 'ဘာဝအံသာ', 'နက္ခတ်', 'ရာသီသခင်', 'နက္ခတ်သခင်', 'ဘုတ္တိသခင်'];
    const cuspRows = [...result.cusps].sort((a, b) => a.number - b.number).map(c => [
      english ? `House ${c.number}` : `${toMyDigits(c.number)} တန့်`,
      fmtDeg(c.longitude, english),
      nakshatraName(c.longitude, english),
      planetLabel(c.lords.signLord, english),
      planetLabel(c.lords.starLord, english),
      planetLabel(c.lords.subLord, english)
    ]);
    drawStyledTable(ctx, tr(english, 'ဘာဝတည်ရာဇယား', 'House Cusps'), cuspHeaders, cuspRows, MARGIN, y, fullW, [0.85, 1.35, 1.35, 1.05, 1.05, 1.05]);
    pages.push(toJpegBytes(canvas));
  }

  // Table Page 2: Graha Bala (Shadbala) + Bhava Bala + Vimshottari Maha Dasha
  {
    const { canvas, ctx } = startContentPage(hdrTitle, pageNum++, nativeName, english);
    let y = HEADER_H + 14;
    const bala = balaOutput || calculateTrisakkaFullBala(result);

    const gbHeaders = english
      ? ['Planet', 'Sthana', 'Dig', 'Kaala', 'Cheshta', 'Shadbala', 'Rupas', 'Ratio', 'Status']
      : ['ဂြိုဟ်', 'ဌာနဗလ', 'ဒိဂ်ဗလ', 'ကာလဗလ', 'စေဋ္ဌာဗလ', 'ရှဍ်ဗလ', 'ရူပ', 'အချိုး', 'အင်အား'];
    const fmtN = (v, d = 2) => {
      const s = Number(v || 0).toFixed(d);
      return english ? s : toMyDigits(s);
    };
    const gbRows = bala.planets.map(p => {
      const sthana = p.components.slice(0, 5).reduce((a, b) => a + b, 0);
      const lvl = p.ratio >= 1 ? 2 : p.ratio >= 0.8 ? 1 : 0;
      const status = english ? ['Needs support', 'Moderate', 'Strong'][lvl] : ['အားနည်း', 'အသင့်အတင့်', 'အားကောင်း'][lvl];
      return [
        english ? PLANET_NAMES_EN[p.id] : PLANET_NAMES_MM[p.id],
        fmtN(sthana, 1), fmtN(p.components[5], 1), fmtN(p.kala, 1), fmtN(p.motion, 1),
        fmtN(p.total, 1), fmtN(p.rupa, 2), fmtN(p.ratio, 2), status
      ];
    });
    y += drawStyledTable(ctx, tr(english, 'ဂြဟဗလ (Shadbala) အင်အားဇယား', 'Graha Bala (Shadbala) Strengths'), gbHeaders, gbRows, MARGIN, y, fullW, [1.25, 0.85, 0.75, 0.85, 0.85, 0.95, 0.75, 0.75, 1.1]) + 14;

    const bbHeaders = english
      ? ['House', 'Bhava Bala', 'Rupas', 'Lord', 'Rank']
      : ['ဘာဝ', 'ဘာဝဗလ', 'Rupa', 'ဘာဝသခင်', 'အဆင့်'];
    const bbRows = bala.houses.map(h => [
      english ? `H${h.id}` : `${toMyDigits(h.id)} တန့်`,
      fmtN(h.total, 1),
      fmtN(h.total / 60, 2),
      english ? PLANET_NAMES_EN[h.lord] : PLANET_NAMES_MM[h.lord],
      english ? String(h.rank) : toMyDigits(h.rank)
    ]);

    const maha = dashaTimeline(result.planets[1].longitude, result.utc);
    const mdHeaders = english
      ? ['Maha Dasha', 'Start Date', 'End Date']
      : ['မဟာဒသာ', 'ဒသာအစ', 'ဒသာအဆုံး'];
    const mdRows = maha.map(m => [
      planetLabel(m.lord, english),
      fmtDashaDate(m.start, english),
      fmtDashaDate(m.end, english)
    ]);

    const halfGap = 14;
    const halfW = (fullW - halfGap) / 2;
    drawStyledTable(ctx, tr(english, 'ဘာဝဗလဇယား', 'Bhava Bala'), bbHeaders, bbRows, MARGIN, y, halfW, [0.9, 1.1, 0.9, 1.25, 0.7]);
    drawStyledTable(ctx, tr(english, 'ဝိံသောတ္တရီ မဟာဒသာ', 'Vimshottari Maha Dasha'), mdHeaders, mdRows, MARGIN + halfW + halfGap, y, halfW, [1.1, 1.1, 1.1]);

    // Planetary Aspects compact table right below Maha Dasha on right column
    const aspectsOf = idx => (idx === 2 ? [4, 7, 8] : idx === 4 ? [5, 7, 9] : idx === 6 ? [3, 7, 10] : [7]);
    const signOf = lon => Math.floor(normalize(lon) / 30);
    const aspY = y + 19 + 21 + mdRows.length * 18.5 + 14;
    const aspHeaders = english ? ['Planet', 'Aspects', 'Conjunct'] : ['ဂြိုဟ်', 'မြင်ဂြိုဟ်', 'ယှဉ်ဂြိုဟ်'];
    const aspRows = result.planets.slice(0, 7).map(pl => {
      const ps = signOf(pl.longitude);
      const conj = result.planets.filter(o => o.index !== pl.index && signOf(o.longitude) === ps).map(o => (english ? SYMBOLS_EN : SYMBOLS_MM)[o.name] || o.name);
      const seen = result.planets.filter(o => o.index !== pl.index && aspectsOf(pl.index).includes(((signOf(o.longitude) - ps + 12) % 12) + 1)).map(o => (english ? SYMBOLS_EN : SYMBOLS_MM)[o.name] || o.name);
      return [planetLabel(pl.name, english), seen.join(', ') || '—', conj.join(', ') || '—'];
    });
    if (aspY + 180 < FOOTER_Y) {
      drawStyledTable(ctx, tr(english, 'ဂြိုဟ်မြင် / ဂြိုဟ်ယှဉ်', 'Aspects & Conjunctions'), aspHeaders, aspRows, MARGIN + halfW + halfGap, aspY, halfW, [1.15, 1.2, 1.0]);
    }
    pages.push(toJpegBytes(canvas));
  }

  return { pages, nextPageNum: pageNum };
}

function drawDataOnlyNoticePage({ pageNum, nativeName, english }) {
  const { canvas, ctx } = startContentPage(
    tr(english, 'အဟောအပြည့်အစုံအတွက်', 'Complete Readings'),
    pageNum,
    nativeName,
    english
  );
  const notice = english
    ? 'This Ebook includes the cover, natal & transit charts, all 16 divisional Varga charts, Shadbala, Bhava Bala, and Vimshottari Dasha tables.\n\nUse "Export Complete Reading Ebook" on the Trisakka Readings screen to include all 12 full interpretation chapters.'
    : 'ဤ Ebook တွင် စာအုပ်အဖုံး၊ မူလနှင့် ကောဇာဇာတာများ၊ ဝဂ္ဂစက် (၁၆) မျိုး၊ ဂြဟဗလ၊ ဘာဝဗလ နှင့် ဝိံသောတ္တရီဒသာဇယားများ ပြည့်စုံစွာ ပါဝင်ပါသည်။\n\nကဏ္ဍ (၁၂) ခုလုံး၏ အသေးစိတ်ဟောစာတမ်းကြီး ပါဝင်စေရန် တြိစက္ကဟောစာတမ်း မျက်နှာပြင်မှ "တြိစက္က ဟောစာတမ်း Ebook ထုတ်ယူရန်" ဖြင့် ထုတ်ယူနိုင်ပါသည်။';
  setFont(ctx, 13.5, false);
  const lines = wrapText(ctx, notice, WIDTH - 2 * MARGIN - 40);
  let y = 260;
  for (const ln of lines) {
    if (!ln) { y += 10; continue; }
    fitted(ctx, ln, MARGIN + 20, y, WIDTH - 2 * MARGIN - 40, 13.5, 11, INK, false, 'left');
    y += 23;
  }
  return toJpegBytes(canvas);
}

function drawReadingSectionPages(sections, { startPageNum, headerTitle, nativeName, author, english }) {
  const pages = [];
  let pageNum = startPageNum;
  let current = null;
  const contentW = WIDTH - 2 * MARGIN - 4;
  const topY = HEADER_H + 18;
  const bottomLimit = FOOTER_Y - 12;
  let y = bottomLimit + 1;

  const nextPage = () => {
    if (current) pages.push(toJpegBytes(current.canvas));
    current = startContentPage(headerTitle, pageNum++, nativeName, english);
    y = topY;
  };

  const measureHeight = (txt, size, bold, lineMult = 1.62, after = 6) => {
    if (!current) return 0;
    setFont(current.ctx, size, bold);
    return wrapText(current.ctx, txt, contentW).length * (size * lineMult) + after;
  };

  const writeParagraph = (txt, size, color, bold = false, after = 6, align = 'left') => {
    setFont(current.ctx, size, bold);
    const lines = wrapText(current.ctx, txt, contentW);
    const lh = size * 1.62;
    const totalH = lines.length * lh + after;
    if (y + totalH > bottomLimit && totalH <= (bottomLimit - topY) * 0.45) {
      nextPage();
    }
    for (const ln of lines) {
      if (y + lh > bottomLimit) nextPage();
      const drawX = align === 'right' ? WIDTH - MARGIN : MARGIN;
      fitted(current.ctx, ln, drawX, y, contentW, size, size - 1, color, bold, align);
      y += lh;
    }
    y += after;
  };

  nextPage();

  for (const sec of sections) {
    const bodyText = String(sec.content ?? sec.body ?? '').trim();
    if (!bodyText) continue;

    // Category banner header
    const catTitle = String(sec.title || '').trim();
    const catSub = String(sec.subtitle || '').trim();
    const bannerH = catSub ? 44 : 30;
    if (y + bannerH + 54 > bottomLimit) nextPage();

    const accent = /^#[0-9a-f]{6}$/i.test(sec.color) ? sec.color : NAVY;
    current.ctx.fillStyle = '#f4f6fb';
    roundRectPath(current.ctx, MARGIN, y, WIDTH - 2 * MARGIN, bannerH, 6);
    current.ctx.fill();
    current.ctx.fillStyle = accent;
    current.ctx.fillRect(MARGIN, y, 4.5, bannerH);

    fitted(current.ctx, catTitle, MARGIN + 13, y + 6, contentW - 20, 14.5, 11, NAVY, true, 'left');
    if (catSub) {
      fitted(current.ctx, catSub, MARGIN + 13, y + 25, contentW - 20, 10, 8, MUTED, false, 'left');
    }
    y += bannerH + 10;

    const paragraphs = bodyText.split('\n');
    for (let i = 0; i < paragraphs.length; i++) {
      const raw = paragraphs[i];
      const trimmed = raw.trim();
      if (!trimmed) {
        y += 5;
        continue;
      }
      if (trimmed === catTitle) continue;

      const isBullet = trimmed.startsWith('• ') || trimmed.startsWith('- ');
      const isHeading = !isBullet && trimmed.length < 92 && !/[။.?!]$/.test(trimmed);

      if (isHeading) {
        const nextNonEmpty = paragraphs.slice(i + 1).find(s => s.trim()) || '';
        const need = measureHeight(trimmed, 12.6, true, 1.55, 6) + Math.min(80, measureHeight(nextNonEmpty, 11.4, false));
        if (y + need > bottomLimit) nextPage();
        writeParagraph(trimmed, 12.6, BLUE, true, 5);
      } else {
        writeParagraph(trimmed, 11.4, INK, false, isBullet ? 5 : 6);
      }
    }
    y += 14;
  }

  // Closing blessing
  const cleanAuthor = String(author || '').trim();
  const blessing = tr(english, 'စိတ်ချမ်းသာ ကိုယ်ကျန်းမာ၍ လိုရာဆန္ဒ ပြည့်ဝကြပါစေ။', 'Wishing you peace, prosperity, and good health.');
  if (y + 60 > bottomLimit) nextPage();
  y += 10;
  drawLine(current.ctx, MARGIN + 120, y, WIDTH - MARGIN - 120, y, '#d8dce6', 0.8);
  y += 12;
  writeParagraph(blessing, 11.5, NAVY, true, 4, 'right');
  if (cleanAuthor) writeParagraph(cleanAuthor, 11, GOLD, true, 4, 'right');

  if (current) pages.push(toJpegBytes(current.canvas));
  return pages;
}

export async function trisakkaEbookPDF(result, {
  english = false,
  transitResult = null,
  bala = null,
  readings = [],
  selectedCategory = null,
  dataOnly = false,
  coverColor = '#FAF8F2',
  author = 'ဆရာထွန်းလင်း'
} = {}) {
  if (!result?.profile || !Array.isArray(result.planets) || !Array.isArray(result.cusps)) {
    throw new Error(english ? 'Calculate a Trisakka chart first.' : 'တြိစက္ကဇာတာကို အရင်တွက်ချက်ပေးပါ။');
  }
  await document.fonts?.ready;

  const nativeName = (result.profile.name || '').trim() || tr(english, 'ဇာတာရှင်', 'Native');
  const isSingle = Boolean(selectedCategory && !dataOnly);
  const coverTitle = dataOnly
    ? tr(english, 'တြိစက္ကဇာတာနှင့် အချက်အလက်များ', 'Trisakka Chart & Data')
    : isSingle
      ? selectedCategory.title
      : tr(english, 'တြိစက္ကဇာတာနှင့် အသေးစိတ်ဟောစာတမ်း', 'Trisakka Complete Reading Ebook');
  const coverSubtitle = dataOnly
    ? tr(english, 'ဇာတာ၊ ဝဂ္ဂစက် ၁၆ မျိုးနှင့် ဗလဇယားစာအုပ်', 'Charts, 16 Vargas, Bala & Dasha Tables')
    : isSingle
      ? tr(english, 'တြိစက္ကဇာတာ ကဏ္ဍအလိုက် အသေးစိတ်ဟောစာတမ်း', 'Trisakka Category Reading Report')
      : tr(english, 'ရာသီ၊ နဝင်း၊ ဝဂ္ဂစက် ၁၆ မျိုး၊ ဗလ နှင့် ကဏ္ဍစုံဟောစာတမ်းကြီး', 'Charts, 16 Vargas, Shadbala & All 12 Reading Chapters');

  const pages = [];
  pages.push(drawCoverPage(result, { coverColor, author, coverTitle, coverSubtitle, english, dataOnly }));
  pages.push(drawMainChartsPage(result, transitResult, { pageNum: 2, nativeName, english }));

  let nextPage = 3;
  if (!isSingle) {
    const vargaOut = drawVargaPages(result, { startPageNum: nextPage, nativeName, english });
    pages.push(...vargaOut.pages);
    nextPage = vargaOut.nextPageNum;

    const tableOut = drawDataTablesPages(result, bala, { startPageNum: nextPage, nativeName, english });
    pages.push(...tableOut.pages);
    nextPage = tableOut.nextPageNum;
  }

  if (dataOnly) {
    pages.push(drawDataOnlyNoticePage({ pageNum: nextPage, nativeName, english }));
  } else {
    const sections = isSingle ? [selectedCategory] : (readings || []);
    if (!sections.length) {
      throw new Error(english ? 'No readings are ready for export yet.' : 'Ebook ထုတ်ရန် အဟောအချက်အလက် မရှိသေးပါ။');
    }
    pages.push(...drawReadingSectionPages(sections, {
      startPageNum: nextPage,
      headerTitle: coverTitle,
      nativeName,
      author,
      english
    }));
  }

  return pdfFromJpegs(pages, { width: WIDTH, height: HEIGHT });
}
