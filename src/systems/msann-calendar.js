// Calendar arithmetic follows the Android dependency mmcalendar 1.0.2.RELEASE.
const SOLAR = 1577917828 / 4320000;
const LUNAR = 1577917828 / 53433336;
const EPOCH = 1954168.050623;
const GREGORIAN_START = 2361222;
const {floor, round} = Math;
const eras = [
  [0, -1.1, -1, false, {205:1,246:1,471:1,572:-1,651:1,653:2,656:1,672:1,729:1,767:-1}, {}],
  [798, -1.1, -1, false, {813:-1,849:-1,851:-1,854:-1,927:-1,933:-1,936:-1,938:-1,949:-1,952:-1,963:-1,968:-1,1039:-1}, {}],
  [1100, -.85, -1, false, {1120:1,1126:-1,1150:1,1172:-1,1207:1}, {1201:1,1202:0}],
  [1217, -1, 4, true, {1234:1,1261:-1}, {1263:1,1264:0}],
  [1312, -.5, 8, true, {1377:1}, {1344:1,1345:0}]
];
const mod = (value, base) => ((value % base) + base) % base;
const months = ['ပဝါဆို','တန်ခူး','ကဆုန်','နယုန်','ဝါဆို','ဝါခေါင်','တော်သလင်း','သီတင်းကျွတ်','တန်ဆောင်မုန်း','နတ်တော်','ပြာသို','တပို့တွဲ','တပေါင်း','နှောင်းတန်ခူး','နှောင်းကဆုန်'];
export const phases = ['လဆန်း','လပြည့်','လဆုတ်','လကွယ်'];
export const parseDigits = value => String(value ?? '').trim().replace(/[၀-၉]/g, digit => String('၀၁၂၃၄၅၆၇၈၉'.indexOf(digit)));
const dayMs = 86400000;
const westernMonths = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const festivalDate = julian => {
  const [year,month,day] = westernDate(julian);
  return `${String(day).padStart(2,'0')}-${westernMonths[month-1]}-${String(year).padStart(4,'0')}`;
};

function watat(year) {
  const [, correction, offset, useExcess, fullExceptions, leapExceptions] = eras.findLast(era => year > era[0]) || eras[0];
  const difference = SOLAR / 12 - LUNAR;
  let excess = SOLAR * (year + 3739) % LUNAR;
  if (excess < difference * (12 - offset)) excess += LUNAR;
  const leap = leapExceptions[year] ?? (useExcess ? Number(excess >= LUNAR - difference * offset) : floor(mod(year * 7 + 2, 19) / 12));
  const full = round(SOLAR * year + EPOCH - excess + 4.5 * LUNAR + correction) + (leap ? (fullExceptions[year] ?? 0) : 0);
  return { leap, full };
}

function myanmarYear(year) {
  const current = watat(year);
  let gap = 1;
  let previous = watat(year - gap);
  while (!previous.leap && gap < 3) previous = watat(year - ++gap);
  const type = current.leap ? floor((current.full - previous.full) % 354 / 31) + 1 : 0;
  return { type, tagu: previous.full + 354 * gap - 102 };
}

export function westernJulian(year, month, day) {
  const offset = floor((14 - month) / 12);
  const y = year + 4800 - offset;
  const m = month + 12 * offset - 3;
  const base = day + floor((153 * m + 2) / 5) + 365 * y + floor(y / 4);
  const gregorian = base - floor(y / 100) + floor(y / 400) - 32045;
  return gregorian < GREGORIAN_START ? Math.min(base - 32083, GREGORIAN_START) : gregorian;
}

function westernDate(julian) {
  const jdn = floor(julian + .5);
  if (jdn < GREGORIAN_START) {
    const base = jdn + 1524;
    const cycles = floor((base - 122.1) / 365.25);
    const elapsed = floor(365.25 * cycles);
    const index = floor((base - elapsed) / 30.6001);
    const month = index > 13 ? index - 13 : index - 1;
    return [cycles - (month < 3 ? 4715 : 4716), month, base - elapsed - floor(30.6001 * index)];
  }
  const date = new Date((jdn - 2440588) * dayMs);
  return [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()];
}

export function myanmarDate(julian) {
  const jdn = round(julian);
  const year = floor((jdn - .5 - EPOCH) / SOLAR);
  const { type, tagu } = myanmarYear(year);
  const big = floor(type / 2);
  const common = Number(type === 0);
  const length = 354 + (1 - common) * 30 + big;
  let elapsed = jdn - tagu + 1;
  const late = floor((elapsed - 1) / length);
  elapsed -= late * length;
  const correction = floor((elapsed + 423) / 512);
  let month = floor((elapsed - big * correction + common * correction * 30 + 29.26) / 29.544);
  const e = floor((month + 12) / 16);
  const f = floor((month + 11) / 16);
  const monthDay = elapsed - floor(29.544 * month - 29.26) - big * e + common * f * 30;
  month += f * 3 - e * 4;
  const monthLength = 30 - month % 2 + (month === 3 ? big : 0);
  const phase = floor((monthDay + 1) / 16) + floor(monthDay / 16) + floor(monthDay / monthLength);
  const day = monthDay - 15 * floor(monthDay / 16);
  return { year, type, month, late, monthDay, monthLength, phase, day, weekday: mod(jdn + 2, 7) };
}

export function monthOptions(year) {
  if (!Number.isInteger(year) || year < 1 || year > 9361) return [];
  const first = myanmarDate(round(SOLAR * year + EPOCH) + 1);
  const last = myanmarDate(round(SOLAR * (year + 1) + EPOCH));
  const options = [];
  for (let month = (first.month + 12 * first.late || 4); month <= last.month + 12 * last.late; month++) {
    if (month === 4 && first.type) options.push([0, months[0]]);
    options.push([month, month === 4 && first.type ? 'ဒုဝါဆို' : months[month]]);
  }
  return options;
}

export function fromMyanmar(year, month, phase, day) {
  if (!monthOptions(year).some(([index]) => index === month) || !phases[phase] ||
      ((phase === 0 || phase === 2) && !(day >= 1 && day <= 15))) return null;
  const {type, tagu} = myanmarYear(year);
  const big = floor(type / 2);
  const common = Number(type === 0);
  const late = Number(month >= 13);
  month -= late * 12;
  const length = 30 - month % 2 + (month === 3 ? big : 0);
  const monthDay = phase === 1 ? 15 : phase === 3 ? length : day + 15 * floor(phase / 2);
  month += 4 - floor((month + 15) / 16) * 4 + floor((month + 12) / 16);
  const elapsed = monthDay + floor(29.544 * month - 29.26) - common * floor((month + 11) / 16) * 30 + big * floor((month + 12) / 16);
  return westernDate(tagu - 1 + elapsed + late * (354 + (1 - common) * 30 + big));
}

export function formatWestern([year, month, day], separator = ' / ') {
  return [day, month, year].map((value, index) => String(value).padStart(index === 2 ? 4 : 2, '0')).join(separator);
}

export function thingyan(year) {
  if (!Number.isInteger(year) || year < 1 || year > 9361) return [];
  const atat = SOLAR * year + EPOCH;
  const akya = atat - (year >= 1312 ? 2.169918982 : 2.1675);
  const start = round(akya);
  const end = round(atat);
  const formatMoment = julian => {
    const seconds = round((julian + .5 - floor(julian + .5)) * 86400);
    const time = [floor(seconds / 3600), floor(seconds % 3600 / 60), seconds % 60]
      .map(number => String(number).padStart(2, '0')).join(':');
    return `${festivalDate(julian)}  ${time}`;
  };
  return [
    ['သင်္ကြန်ကျချိန်', formatMoment(akya)], ['သင်္ကြန်တက်ချိန်', formatMoment(atat)],
    ['အကြိုရက်', festivalDate(start - 1)], ['အကျရက်', festivalDate(start)],
    ...Array.from({length: end - start - 1}, (_, index) => ['အကြတ်ရက်', festivalDate(start + index + 1)]),
    ['အတက်ရက်', festivalDate(end)], ['နှစ်ဆန်းတစ်ရက်', festivalDate(end + 1)]
  ];
}

export function describeMyanmar(date) {
  const { year, type, month, late, monthDay: md, monthLength, phase, day, weekday: w } = date;
  const name = months[month + 12 * late];
  const dayName = ['စနေ','တနင်္ဂနွေ','တနင်္လာ','အင်္ဂါ','ဗုဒ္ဓဟူး','ကြာသပတေး','သောကြာ'][w];
  const monthNumber = month || 4;
  const cycle = monthNumber % 4;
  const half = floor(cycle / 2);
  const thamanyoMonth = monthNumber - 1 - floor(monthNumber / 9);
  const thamanyoStart = (thamanyoMonth * 2 - floor(thamanyoMonth / 8)) % 7;
  const indicators = [
    [[8,15,23,monthLength].includes(md), 'ဥပုသ်'],
    [mod(w - thamanyoStart, 7) <= 1, 'သမားညို'],
    [[1,2,6,6,5,6,7][w] === day || [0,1,0,0,0,3,3][w] === day || (day === 4 && w === 5), 'သမားဖြူ'],
    [[5,8,3,7,2,4,1][w] === day, 'အမြိတ္တစုတ်'],
    [[7,1,4,8,9,6,3][w] === day, 'ဝါရမိတ္တုကြီး'],
    [12 - day === (w + 6) % 7, 'ဝါရမိတ္တုငယ်'],
    [[8,1,4,6,9,8,7][w] === day, 'ရက်ပုပ်'],
    [[26,21,2,10,18,2,21][w] === md || [17,19,1,0,9,0,0][w] === md || (md === 2 && w === 1) || (w === 2 && [12,4,18].includes(md)), 'နဂါးပေါ်'],
    [day === ((monthNumber % 2 ? monthNumber : (monthNumber + 9) % 12) + 4) % 12 + 1, 'ရက်ယုတ်မာ'],
    [day === (floor(monthNumber % 12 / 2) + 4) % 6 + 1, 'မဟာရက်ကြမ်း'],
    [[8,8,2,2,9,3,3,5,1,4,7,4][monthNumber - 1] === day, 'ရှမ်းရက်'],
    [w === half + 4 || w === (1 - half + cycle % 2) * (1 + 2 * (cycle % 2)), 'ရက်ရာဇာ'],
    [cycle === [1,3,3,0,2,1,2][w], 'ပြဿဒါး'],
    [cycle === 0 && w === 4, 'မွန်းလွဲပြဿဒါး']
  ].filter(([show]) => show).map(([, label]) => label);
  return [
    `${year} ခုနှစ်၊ ${type && month === 4 ? 'ဒု' : ''}${name} ${phases[phase]} ${day} ရက်၊ ${dayName}နေ့`,
    ...indicators,
    `နဂါးလှည့်၊ ${['အနောက်','မြောက်','အရှေ့','တောင်'][floor(monthNumber % 12 / 3)]}`,
    `မဟာဘုတ်၊ ${['ဘင်္ဂ','ထွန်း','ရာဇ','အဓိပတိ','မရဏ','သိုက်','ပုတိ'][mod(year - w, 7)]}`,
    `${['ဘီလူး','နတ်','လူ'][mod(year, 3)]}နက္ခတ်`,
    yearNames[mod(year, 12)]
  ];
}

const yearNames = ["ပုဿနှစ်", "မာခနှစ်", "ဖ္လကိုန်သံဝစ္ဆိုဝ်ရနှစ်", "စယ်နှစ်", "ပိသျက်နှစ်", "စိဿနှစ်", "အာသတ်နှစ်", "သရဝန်နှစ်", "ဘဒ္ဒြသံဝစ္ဆုံရ်နှစ်", "အာသိန်နှစ်", "ကြတိုက်နှစ်", "မြိက္ကသိုဝ်နှစ်"];
