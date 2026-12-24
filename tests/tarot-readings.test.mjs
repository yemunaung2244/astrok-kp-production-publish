import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, runInContext } from 'node:vm';

const assetFolders = {
  web: new URL('../public/tarot/', import.meta.url),
  android: new URL('../../src/main/assets/tarot/', import.meta.url),
  ios: new URL('../../ios/AstroKProIOS/AstroKProIOS/Resources/tarot/', import.meta.url)
};

class Element {
  constructor() {
    this.value = '';
    this.children = [];
    this.style = { setProperty() {} };
  }
  set textContent(value) { this.replaceChildren(value); }
  get textContent() { return this.children.map(child => child.textContent ?? child).join(''); }
  replaceChildren(...children) { this.children = children; }
  append(...children) { this.children.push(...children); }
  setAttribute() {}
}

function loadReader(platform, today = '2026-12-03T03:00:00Z', { search = '', embedded = false } = {}) {
  const elements = new Map();
  const getElementById = id => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  const posted = [];
  const listeners = [];
  const parent = { postMessage: (message, origin) => posted.push({ message: JSON.parse(JSON.stringify(message)), origin }) };
  const window = { addEventListener: (type, fn) => listeners.push(fn), scrollTo() {} };
  window.parent = embedded ? parent : window;
  const context = createContext({
    window,
    location: { search, protocol: embedded ? 'https:' : 'file:', origin: 'https://astrok.test' },
    URLSearchParams,
    setTimeout: () => 0,
    Date: class extends Date {
      constructor(...args) { super(...(args.length ? args : [today])); }
    },
    document: {
      getElementById,
      querySelectorAll: () => [],
      createElement: () => new Element(),
      createTextNode: text => text
    },
    clearTimeout() {}
  });
  const read = filename => readFileSync(new URL(filename, assetFolders[platform]), 'utf8');
  const scripts = [...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)].map(match => match[1]);
  for (const script of scripts) runInContext(read(script), context, { filename: script });

  return {
    finish(mode, cards, question = '', message = '', ok = false) {
      Object.assign(context, { currentMode: mode, currentCards: cards, currentQuestion: question, message, ok });
      runInContext(`
        mode = currentMode;
        drawn = currentCards;
        question.value = currentQuestion;
        window.finishTarotReading(++requestId, message, ok);
      `, context);
      return getElementById('ai-answer').textContent;
    },
    openCalendarReading(mode, count) {
      Object.assign(context, {
        currentMode: mode,
        currentCards: Array.from({ length: count }, (_, index) => index)
      });
      runInContext('mode = currentMode; drawn = currentCards; openReading();', context);
      return {
        period: getElementById('result-period').textContent,
        reading: getElementById('ai-answer').textContent,
        cards: getElementById('result-cards').children.length
      };
    },
    calendarDates(modeName, instant) {
      Object.assign(context, { modeName, instant });
      const dates = runInContext(`
        tarotCalendarPeriod(modeName, new Date(instant)).segments
          .map(({ start, end }) => [tarotDateKey(start), tarotDateKey(end)])
      `, context);
      return Array.from(dates, pair => Array.from(pair));
    },
    resultCards: getElementById('result-cards'),
    element: getElementById,
    posted,
    hostReply(data) {
      for (const listener of listeners) listener({ source: parent, origin: 'https://astrok.test', data });
    },
    open(mode, cards, questionText = '') {
      Object.assign(context, { currentMode: mode, currentCards: cards, currentQuestion: questionText });
      runInContext('mode = currentMode; drawn = currentCards; question.value = currentQuestion; openReading();', context);
      return runInContext('requestId', context);
    }
  };
}

function spreadHeadings(reading) {
  return reading.split('\n\n').filter(part => !part.includes('။') && part.includes(' · '));
}

for (const [platform, folder] of Object.entries(assetFolders)) {
  if (!existsSync(folder)) continue;
  test(`${platform} keeps local readings grounded in each card and question`, () => {
    const reader = loadReader(platform);
    const one = reader.finish('one', [0]);
    assert.deepEqual(spreadHeadings(one), ['ရွေးထားတဲ့ကတ် · Fool']);
    assert.match(one, /လမ်းသစ်တစ်ခု စချင်နေတယ်ဆိုရင်/u);
    assert.match(one, /ခြေလှမ်းသေးသေးတစ်ခု စမ်းကြည့်ပါ/u);

    const three = reader.finish('three', [0, 1, 2]);
    assert.deepEqual(spreadHeadings(three), [
      'အတိတ်ကာလ · Fool', 'လက်ရှိအခြေအနေ · Magician', 'ရှေ့ဆက်သတိထားဖို့ · High Priestess'
    ]);
    assert.match(three, /Magician ရဲ့ စားပွဲပေါ်က ပစ္စည်းတွေ/u);
    assert.match(three, /မရှင်းသေးတဲ့ ကိစ္စကို ချက်ချင်းအဖြေမပေးဘဲ/u);
    assert.doesNotMatch(three, /ခြေလှမ်းသေးသေးတစ်ခု စမ်းကြည့်ပါ/u);

    const twelve = reader.finish('twelve', Array.from({ length: 12 }, (_, index) => index));
    assert.equal(spreadHeadings(twelve).length, 12);
    assert.match(twelve, /^လ ၁၂ · Justice$/mu);

    const question = reader.finish('question', [1], 'အလုပ်အင်တာဗျူး အောင်မလား');
    assert.match(question.split('။')[0], /^Magician ကတ်ကို ကြည့်ရင် .*အင်တာဗျူး/u);
    assert.doesNotMatch(question, /ခရီးသစ်|အနှစ်ချုပ်/u);

    const yatra = reader.finish('yatra', [0], 'ချစ်သူနဲ့ ပြန်ဆုံမလား');
    assert.match(yatra, /ကျွန်တော် ရွေးပေးချင်တဲ့ကတ်က/u);
    assert.match(yatra, /လုပ်ကြည့်လို့ရတဲ့ ယတြာ\nပန်းအဖြူ/u);
    assert.doesNotMatch(yatra, /\[\[CARD:/u);
    assert.equal(reader.resultCards.children.length, 1);
  });

  test(`${platform} preserves online length and handles yatra card metadata`, () => {
    const reader = loadReader(platform);
    const online = 'ပြင်ဆင်ချိန်လုံလောက်ရင် အောင်နိုင်ခြေ ရှိပါတယ်ခင်ဗျာ။';
    assert.equal(reader.finish('question', [16], 'စာမေးပွဲအောင်နိုင်မလား', online, true), online);
    const onlineYatra = 'ရေချမ်းကပ်ပြီး မေတ္တာပို့ကြည့်ပါ။';
    assert.equal(reader.finish('yatra', [0], 'စိတ်အေးချမ်းချင်တယ်', `[[CARD:17]]\n${onlineYatra}`, true), onlineYatra);
    assert.equal(reader.resultCards.children[0].children[0].alt, 'Star');
    const malformed = reader.finish('yatra', [0], 'ချစ်သူနဲ့ ပြန်ဆုံမလား', '[[CARD:99]]', true);
    assert.match(malformed, /ပန်းအဖြူ/u);
    assert.equal(reader.resultCards.children[0].children[0].alt, 'ခွက် ၂');

    const notice = 'ကျန်းမာရေးနှင့် ကုသမှုဆိုင်ရာ မေးခွန်းများအတွက် ကျန်းမာရေးပညာရှင်ကို ဆက်သွယ်ပါ။';
    assert.equal(reader.finish('yatra', [0], 'ကျန်းမာရေး', notice, true), notice);
    assert.equal(reader.finish('one', [], '', 'ထပ်မံစမ်းပါ။'), 'ထပ်မံစမ်းပါ။');
  });

  test(`${platform} keeps the four dated spreads and their chosen card positions`, () => {
    const reader = loadReader(platform);
    const daily = reader.openCalendarReading('daily', 1);
    assert.equal(daily.period, '၂၀၂၆ ဒီဇင်ဘာ ၃');
    assert.equal(daily.cards, 1);
    assert.deepEqual(spreadHeadings(daily.reading), ['ဒီနေ့ · Fool']);

    const weekly = reader.openCalendarReading('weekly', 3);
    assert.equal(weekly.period, '၂၀၂၆ နိုဝင်ဘာ ၃၀ မှ ၂၀၂၆ ဒီဇင်ဘာ ၆ အထိ');
    assert.equal(weekly.cards, 3);
    assert.equal(spreadHeadings(weekly.reading).length, 3);
    assert.match(weekly.reading, /^အပတ်လယ် · ၂၀၂၆ ဒီဇင်ဘာ ၂ မှ ၂၀၂၆ ဒီဇင်ဘာ ၄ အထိ · Magician$/mu);

    const monthly = reader.openCalendarReading('monthly', 4);
    assert.equal(monthly.period, '၂၀၂၆ ဒီဇင်ဘာ ၁ မှ ၂၀၂၆ ဒီဇင်ဘာ ၃၁ အထိ');
    assert.equal(monthly.cards, 4);
    assert.equal(spreadHeadings(monthly.reading).length, 4);
    assert.match(monthly.reading, /^လကုန်ပိုင်း · ၂၀၂၆ ဒီဇင်ဘာ ၂၂ မှ ၂၀၂၆ ဒီဇင်ဘာ ၃၁ အထိ · Empress$/mu);

    const yearly = reader.openCalendarReading('yearly', 12);
    assert.equal(yearly.period, '၂၀၂၆ ဇန်နဝါရီ ၁ မှ ၂၀၂၆ ဒီဇင်ဘာ ၃၁ အထိ');
    assert.equal(yearly.cards, 12);
    assert.equal(spreadHeadings(yearly.reading).length, 12);
    assert.match(yearly.reading, /^ဒီဇင်ဘာ · ၂၀၂၆ ဒီဇင်ဘာ ၁ မှ ၂၀၂၆ ဒီဇင်ဘာ ၃၁ အထိ · Justice$/mu);
  });
}

test('all 78 single-card readings have their own interpretation and advice', () => {
  const reader = loadReader('web');
  const readings = Array.from({ length: 78 }, (_, id) => reader.finish('one', [id]).split('\n\n'));
  assert.ok(readings.every(([title, insight, advice]) => title && insight?.endsWith('။') && advice?.endsWith('။')));
  assert.equal(new Set(readings.map(([, insight]) => insight)).size, 78);
  assert.equal(new Set(readings.map(([, , advice]) => advice)).size, 78);
  const sentenceCounts = readings.map(parts => (parts.join('').match(/။/gu) || []).length);
  assert.ok(new Set(sentenceCounts).size > 1);
});

test('Yangon midnight and cross-year weeks use complete inclusive date ranges', () => {
  const reader = loadReader('web');
  assert.deepEqual(reader.calendarDates('daily', '2026-12-31T17:29:59Z'), [['2026-12-31', '2026-12-31']]);
  assert.deepEqual(reader.calendarDates('daily', '2026-12-31T17:30:00Z'), [['2027-01-01', '2027-01-01']]);
  assert.deepEqual(reader.calendarDates('weekly', '2027-01-01T00:00:00Z'), [
    ['2026-12-28', '2026-12-29'], ['2026-12-30', '2027-01-01'], ['2027-01-02', '2027-01-03']
  ]);
  assert.deepEqual(reader.calendarDates('weekly', '2027-01-04T00:00:00Z'), [
    ['2027-01-04', '2027-01-05'], ['2027-01-06', '2027-01-08'], ['2027-01-09', '2027-01-10']
  ]);
});

test('monthly and yearly readings respect month length and leap years', () => {
  const reader = loadReader('web');
  assert.deepEqual(reader.calendarDates('monthly', '2028-02-29T00:00:00Z'), [
    ['2028-02-01', '2028-02-07'], ['2028-02-08', '2028-02-14'],
    ['2028-02-15', '2028-02-21'], ['2028-02-22', '2028-02-29']
  ]);
  assert.deepEqual(reader.calendarDates('monthly', '2027-02-28T00:00:00Z').at(-1), ['2027-02-22', '2027-02-28']);
  assert.deepEqual(reader.calendarDates('yearly', '2028-07-01T00:00:00Z')[1], ['2028-02-01', '2028-02-29']);
  assert.deepEqual(reader.calendarDates('yearly', '2026-12-31T17:30:00Z').at(-1), ['2027-12-01', '2027-12-31']);
});

test('drawing is free but every embedded reading waits for the Tarot Premium check', () => {
  for (const [mode, cards, questionText] of [
    ['one', [0]], ['three', [0, 1, 2]], ['twelve', Array.from({ length: 12 }, (_, i) => i)],
    ['question', [1], 'အလုပ်ရမလား'], ['daily', [0]], ['yearly', Array.from({ length: 12 }, (_, i) => i)]
  ]) {
    const reader = loadReader('web', undefined, { embedded: true });
    assert.equal(reader.element('read-selected').textContent, 'အဟောဖတ်ရန် · ပညာရှင်အဆင့်');
    const id = reader.open(mode, cards, questionText);
    assert.deepEqual(reader.posted.at(-1).message, { type: 'astrok-tarot-access', id });
    assert.equal(reader.posted.at(-1).origin, 'https://astrok.test');
    assert.match(reader.element('ai-answer').textContent, /စစ်နေပါတယ်/u, mode);

    reader.hostReply({ type: 'astrok-tarot-access-result', id, ok: false });
    const denied = reader.element('ai-answer').textContent;
    assert.match(denied, /ပညာရှင်အဆင့် Plan လိုအပ်/u, mode);
    assert.doesNotMatch(denied, /Fool|Magician/u, mode);
    assert.equal(reader.element('plan-cta').hidden, false);
    reader.element('plan-cta').onclick();
    assert.deepEqual(reader.posted.at(-1).message, { type: 'astrok-tarot-plan' });
  }
});

test('Tarot Premium unlocks the reading and a plan-required server answer has no free fallback', () => {
  const reader = loadReader('web', undefined, { embedded: true, search: '?premium=1' });
  assert.equal(reader.element('read-selected').textContent, 'အဟောဖတ်ရန်');
  const daily = reader.open('daily', [0]);
  reader.hostReply({ type: 'astrok-tarot-access-result', id: daily, ok: true });
  assert.match(reader.element('ai-answer').textContent, /Fool/u);

  const one = reader.open('one', [1]);
  reader.hostReply({ type: 'astrok-tarot-access-result', id: one, ok: true });
  assert.deepEqual(reader.posted.at(-1).message, {
    type: 'astrok-tarot-reading', id: one, payload: { mode: 'one', cards: [1], question: '' }
  });
  reader.hostReply({ type: 'astrok-tarot-result', id: one, ok: false, planRequired: true, message: 'Plan လိုအပ်ပါတယ်' });
  assert.equal(reader.element('ai-answer').textContent, 'Plan လိုအပ်ပါတယ်');
});

test('offline edition only shows the local reading after the host grants Premium', () => {
  const reader = loadReader('web', undefined, { embedded: true, search: '?offline=1' });
  const id = reader.open('three', [0, 1, 2]);
  assert.doesNotMatch(reader.element('ai-answer').textContent, /Magician/u);
  reader.hostReply({ type: 'astrok-tarot-access-result', id, ok: true });
  assert.match(reader.element('ai-answer').textContent, /Magician/u);
  assert.equal(reader.posted.filter(({ message }) => message.type === 'astrok-tarot-reading').length, 0);
});

test('Tarot plan list keeps drawing free and every reading in ပညာရှင်အဆင့်', () => {
  const plans = JSON.parse(readFileSync(new URL('../public/data/subscription_plans.json', import.meta.url), 'utf8'));
  const tarot = plans.systems.find(system => system.id === 'tarot');
  assert.deepEqual(tarot.plans.map(plan => plan.level), ['Free', 'Premium']);
  assert.deepEqual(tarot.plans[0].prices, []);
  assert.deepEqual(tarot.plans[0].locked.mm, ['တားရော့အဟောများအားလုံး']);
  assert.ok(tarot.plans[1].included.mm.some(item => item.includes('နေ့စဉ်')));
});
