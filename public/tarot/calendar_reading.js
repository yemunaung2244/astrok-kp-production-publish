const tarotCalendarModes = Object.freeze({ daily: 1, weekly: 3, monthly: 4, yearly: 12 });
const tarotMyanmarParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Yangon', year: 'numeric', month: 'numeric', day: 'numeric'
});
const tarotMonthNames = [
  'ဇန်နဝါရီ', 'ဖေဖော်ဝါရီ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်',
  'ဇူလိုင်', 'ဩဂုတ်', 'စက်တင်ဘာ', 'အောက်တိုဘာ', 'နိုဝင်ဘာ', 'ဒီဇင်ဘာ'
];
const tarotWeekdayNames = [
  'တနင်္ဂနွေနေ့', 'တနင်္လာနေ့', 'အင်္ဂါနေ့', 'ဗုဒ္ဓဟူးနေ့',
  'ကြာသပတေးနေ့', 'သောကြာနေ့', 'စနေနေ့'
];
const tarotMyanmarNumber = value => String(value).replace(/[0-9]/g, digit => '၀၁၂၃၄၅၆၇၈၉'[Number(digit)]);
const tarotDateKey = date => date.toISOString().slice(0, 10);

function tarotCalendarPeriod(mode, now = new Date()) {
  if (!Object.hasOwn(tarotCalendarModes, mode)) return null;
  const parts = Object.fromEntries(tarotMyanmarParts.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  const { year, month, day } = parts;
  const monthIndex = month - 1;
  // Yangon determines the calendar day. UTC carries that date through calendar arithmetic.
  const date = (monthOffset, dayOfMonth) => new Date(Date.UTC(year, monthIndex + monthOffset, dayOfMonth));
  const today = date(0, day);
  let segments;
  if (mode === 'daily') {
    segments = [{ title: 'ဒီနေ့', start: today, end: today }];
  } else if (mode === 'weekly') {
    const monday = day - (today.getUTCDay() + 6) % 7;
    segments = [
      { title: 'အပတ်အစ', start: date(0, monday), end: date(0, monday + 1) },
      { title: 'အပတ်လယ်', start: date(0, monday + 2), end: date(0, monday + 4) },
      { title: 'အပတ်ကုန်', start: date(0, monday + 5), end: date(0, monday + 6) }
    ];
  } else if (mode === 'monthly') {
    const labels = ['လအစ', 'လလယ် ပထမပိုင်း', 'လလယ် ဒုတိယပိုင်း', 'လကုန်ပိုင်း'];
    segments = labels.map((title, index) => ({
      title,
      start: date(0, 1 + index * 7),
      end: index === labels.length - 1 ? date(1, 0) : date(0, (index + 1) * 7)
    }));
  } else {
    segments = Array.from({ length: 12 }, (_, index) => {
      const start = new Date(Date.UTC(year, index, 1));
      const end = new Date(Date.UTC(year, index + 1, 0));
      return { title: tarotMonthNames[index], start, end };
    });
  }
  return {
    segments,
    start: segments[0].start,
    end: segments[segments.length - 1].end
  };
}

function tarotDateLabel(date) {
  const year = tarotMyanmarNumber(date.getUTCFullYear());
  const month = tarotMonthNames[date.getUTCMonth()];
  const day = tarotMyanmarNumber(date.getUTCDate());
  return `${year} ${month} ${day}`;
}

function tarotFullMyanmarDate(date) {
  const year = tarotMyanmarNumber(date.getUTCFullYear());
  const month = tarotMonthNames[date.getUTCMonth()];
  const day = tarotMyanmarNumber(date.getUTCDate());
  const weekday = tarotWeekdayNames[date.getUTCDay()];
  return `${year} ခုနှစ်၊ ${month}လ ${day} ရက်၊ ${weekday}`;
}

function tarotFullMyanmarRange({ start, end }) {
  const sYear = tarotMyanmarNumber(start.getUTCFullYear());
  const sMonth = tarotMonthNames[start.getUTCMonth()];
  const sDay = tarotMyanmarNumber(start.getUTCDate());
  const eYear = tarotMyanmarNumber(end.getUTCFullYear());
  const eMonth = tarotMonthNames[end.getUTCMonth()];
  const eDay = tarotMyanmarNumber(end.getUTCDate());
  if (sYear === eYear) {
    return `${sYear} ခုနှစ်၊ ${sMonth}လ ${sDay} ရက်မှ ${eMonth}လ ${eDay} ရက်နေ့အထိ`;
  }
  return `${sYear} ခုနှစ်၊ ${sMonth}လ ${sDay} ရက်မှ ${eYear} ခုနှစ်၊ ${eMonth}လ ${eDay} ရက်နေ့အထိ`;
}

function tarotDateRangeLabel({ start, end }) {
  if (tarotDateKey(start) === tarotDateKey(end)) return tarotDateLabel(start);
  return `${tarotDateLabel(start)} မှ ${tarotDateLabel(end)} အထိ`;
}
