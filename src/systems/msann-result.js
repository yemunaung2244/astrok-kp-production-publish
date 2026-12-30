import { shareChart } from '../community.js';
import { escHtml as e } from './script-loader.js';
import { formatWestern } from './msann-calendar.js';

const keys = (prefix, double = false) => Array.from({length:7}, (_, index) => prefix + String(index + 1).repeat(double ? 2 : 1));
const normalColumns = [['နာ',['a','b','columnC','d','e','f','g']],['အတ္တ',keys('at')],['ပရ',keys('py')],['',keys('sh')],['ကော',keys('s')],['မွေးနံ',keys('m')],['အခါ',keys('c')]];
const alternateColumns = [['အတ္တ',keys('ab')],['ပရ',keys('ac')],['နာ',keys('n')],['အတ္တ',keys('at',true)],['ပရ',keys('py',true)],['ကော',keys('a')],['မွေးနံ',keys('mm')]];
const houses = [
  [
    "အဓိပတိဌာန",
    "အိမ်ရှင်ဂြိုဟ် - အင်္ဂါ(စစ်သူကြီး)။\nသဘော - ယှဥ်ပြိုင်တိုက်ခိုက်ခြင်း။"
  ],
  [
    "အထွန်းဌာန",
    "အိမ်ရှင်ဂြိုဟ် - ကြာသပတေး(ပညာရှိအမတ်)။\nသဘော - ပွားများဖြန့်ဖြူးခြင်း။"
  ],
  [
    "သိုက်ဌာန",
    "အိမ်ရှင်ဂြိုဟ် - သောကြာ(ဘဏ္ဍာထိန်း)။\nသဘော - စီမံခန့်ခွဲခြင်း၊လုံခြုံခြင်း။"
  ],
  [
    "ရာဇဌာန",
    "အိမ်ရှင်ဂြိုဟ် - တနင်္ဂနွေ(ရှင်ဘုရင်)။\nသဘော - မင်းကျွမ်းဝင်ခြင်း၊ဩဇာအာဏာ၊ထင်ရာစိုင်းခြင်း။"
  ],
  [
    "မရဏဌာန",
    "အိမ်ရှင်ဂြိုဟ် - စနေ(ကျေးကျွန်)။\nသဘော - အနစ်နာခံအနှိမ်ခံခြင်း၊အစွန်းရောက်ခြင်း၊နှေးလေးဝေးကြာထူးဆန်းသော၊နိုင်ငံရပ်ခြား၊ဘာသာခြားများနဲ့ပတ်သက်သော။"
  ],
  [
    "ဘင်္ဂဌာန",
    "အိမ်ရှင်ဂြိုဟ် - ဗုဒ္ဓဟူး(အိမ်ရှေ့မင်းသား)။\nသဘော - ပြုပြင်ပြောင်းလဲခြင်း။"
  ],
  [
    "ပုတိဌာန",
    "အိမ်ရှင်ဂြိုဟ် - တနင်္လာ(မိဖုရား)။\nသဘော - လျှို့ဝှက်ဖုံးကွယ်ခြင်း။"
  ]
];

const transitReadings = [
  [
    "ဇေယျသဘော",
    "မူလသဘော - ပြီးမြောက်အောင်မြင်ခြင်း၊ ပွားများခြင်း၊ ကြီးထွားခြင်း၊ အင်အား ၂ ဆတိုးခြင်း။\n\nကောင်းတဲ့ဌာနကို ကပ်ရင် - ကောင်းကျိုးများ ပြီးမြောက်အောင်မြင်စေ ခြင်း၊ ကောင်းအား ၂ ဆတိုး ခြင်း၊ ကောင်းအားပိုကြီးထွား စေခြင်း။\n\nဆိုးတဲ့ဌာနကိုကပ်ရင် - ဆိုးကျိုးများ ပြီးမြောက်အောင်မြင်စေခြင်း (ဆိုးအားကို ၂ ဆတိုးစေခြင်း၊ ပိုကြီးထွားစေခြင်း)။"
  ],
  [
    "ဝရသဘော",
    "မူလသဘော - မြင့်မြတ်ခြင်း၊ကိုယ်ကျင့်သီလ၊ဘာသာရေးနဲ့သက်ဆိုင်ခြင်း။\n\nကောင်းတဲ့ဌာနကို ကပ်ရင် - ဘာသာရေးနဲ့ပတ်သက်တဲ့ မြင့်မြတ်တဲ့ကောင်းမှု ပြုလုပ်ဖို့ တွန်းအားပေးတယ်။\n\nဆိုးတဲ့ဌာနကိုကပ်ရင် - ထပ်မံဆိုးမလာအောင် ဘာသာရေးနဲ့ ထိန်းကျောင်း ပေးတယ်။"
  ],
  [
    "လာဘသဘော",
    "မူလသဘော - အကျိုးစီးပွားကိုဖြစ်ထွန်းစေခြင်း၊မင်းကျွမ်းဝင်ခြင်း။\n\nကောင်းတဲ့ဌာနကို ကပ်ရင် - ကောင်းတဲ့အကျိုးစီးပွားတွေဖြစ်ထွန်းစေတယ်။\n\nဆိုးတဲ့ဌာနကိုကပ်ရင် - အကျိုးစီးပွားဆုတ်ယုတ်စေတာ (သို့) မကောင်းတဲ့အကျိုးစီးပွားဖြစ်ထွန်းစေတာ။"
  ],
  [
    "ဒွါယသဘော",
    "မူလသဘော - နှစ်မျိုး၊နှစ်ခွ၊မတင်မကျ၊မရေရာမသေချာခြင်း။\n\nကောင်းတဲ့ဌာနကို ကပ်ရင် - ကောင်းကျိုးတွေ နှစ်ကြိမ်နှစ်ခါ(သို့)အကြိမ်ကြိမ်ရတာ။\n\nဆိုးတဲ့ဌာနကိုကပ်ရင် - ဆိုးကျိုးတွေ နှစ်ကြိမ်နှစ်ခါ(သို့)အကြိမ်ကြိမ်ရတာ။"
  ],
  [
    "ဗျာယသဘော",
    "မူလသဘော - ပူပန်သောကဗျာပါဒ၊ယှဥ်ပြိုင်တိုက်ခိုက်ရတာ။\n\nကောင်းတဲ့ဌာနကို ကပ်ရင် - ယှဥ်ပြိုင်ရတာ၊စိတ်ညစ်ရတာ၊ရုပ်စိတ်ထိခိုက်ဒဏ်ရာရတာ။\n\nဆိုးတဲ့ဌာနကိုကပ်ရင် - ပူဆွေးသောကဗျာပါဒရောက်ရတာ။"
  ],
  [
    "မရဏသဘော",
    "မူလသဘော - ပုံသဏ္ဍာန်ပြောင်းခြင်း၊ရွေ့လျောခြင်း။\n\nကောင်းတဲ့ဌာနကို ကပ်ရင် - ပုံသဏ္ဍာန်ပြောင်းလဲသွားတာ၊အနေအထားတစ်ခုကိုပြောင်းသွားတာ။\n\nဆိုးတဲ့ဌာနကိုကပ်ရင် - ရွေ့လျောသွားတာ၊သေဆုံးသွားတာ။"
  ],
  [
    "ကိစ္ဆသဘော",
    "မူလသဘော - ပျက်စီးဆုံးရှုံးခြင်း၊အစားထိုးခြင်း၊အပြီးအပိုင်စွန့်လွှတ်လိုက်ရခြင်း။\n\nကောင်းတဲ့ဌာနကို ကပ်ရင် - ပျက်စီးဆုံးရှုံးသွားတဲ့အတွက် အစားထိုးရတာကိုဖော်ပြတယ်။\n\nဆိုးတဲ့ဌာနကိုကပ်ရင် - အပြီးအပိုင်စွန့်လွှတ်လိုက်ရတယ်။"
  ]
];

export const readings = {
  mahabote: ['မဟာဘုတ်အဟော','Maha Bote Reading',['remainderReading','natalReading']],
  tiers: ['သုံးတန်ပေါ်နိစ်အဟော','Three-tier Reading',['threeTierReading']],
  vimala: ['ဂဏသုဒ္ဓိဝိမလဆန်းအဟော','Gana Suddhi Vimala Sann',['vimalaReading']],
  lokadham: ['လောကဓံ ၈ ပါးသက္ခတ်အဟော','Eight Worldly Conditions',['lokadham']],
  partner: ['အိမ်ထောင်ဘက်ရွေးချယ်ခြင်း','Partner selection',[]]
};

export function frame(html, title, tall = false) {
  return html ? `<iframe class="msann-frame ${tall ? 'tall' : ''}" sandbox="" title="${e(title)}" srcdoc="${e(html)}"></iframe>` : '';
}

function sannColumnCells(colSpec, values, interactive) {
  const { label, keys: colKeys, barsAfter = [], dividerAfter = false } = colSpec;
  const rows = colKeys.map((key, rowIdx) => {
    const raw = values[key] ?? '—';
    const val = e(raw);
    const cellHtml = interactive && key && /^(?:at|s)[1-7]$/.test(key)
      ? `<button type="button" class="msann-col-btn" data-ms-action="column-${key}">${val}</button>`
      : `<span class="msann-col-val">${val}</span>`;
    const bar = barsAfter.includes(rowIdx) ? '<div class="msann-hbar" aria-hidden="true"></div>' : '';
    return `<div class="msann-col-cell">${cellHtml}</div>${bar}`;
  }).join('');
  return `<div class="msann-col${dividerAfter ? ' has-vdiv' : ''}" data-label="${e(label)}">${rows}</div>`;
}

function renderPrimarySannTable(values) {
  const specs = [
    { label: 'နာ', keys: ['a','b','columnC','d','e','f','g'], barsAfter: [2, 3] },
    { label: 'အတ္တ', keys: keys('at'), barsAfter: [2] },
    { label: 'ပရ', keys: keys('py'), barsAfter: [2] },
    { label: '', keys: keys('sh'), barsAfter: [] },
    { label: 'ကော', keys: keys('s'), barsAfter: [2, 3], dividerAfter: true },
    { label: 'မွေးနံ', keys: keys('m'), barsAfter: [2, 3], dividerAfter: true },
    { label: 'အခါ', keys: keys('c'), barsAfter: [2, 3] }
  ];
  return `<div class="msann-sann-block">
    <div class="msann-sann-grid cols-7">${specs.map(spec => sannColumnCells(spec, values, true)).join('')}</div>
    <div class="msann-sann-footer cols-7">${specs.map(spec => `<span>${e(spec.label)}</span>`).join('')}</div>
  </div>`;
}

function renderSavatthiSannTable(values, tr) {
  const specs = [
    { label: 'အတ္တ', keys: keys('ab'), barsAfter: [2] },
    { label: 'ပရ', keys: keys('ac'), barsAfter: [2] },
    { label: 'နာ', keys: keys('n'), barsAfter: [2, 3], dividerAfter: true },
    { label: 'အတ္တ', keys: keys('at', true), barsAfter: [2] },
    { label: 'ပရ', keys: keys('py', true), barsAfter: [2] },
    { label: 'ကော', keys: keys('a'), barsAfter: [2, 3], dividerAfter: true },
    { label: 'မွေးနံ', keys: keys('mm'), barsAfter: [2, 3] }
  ];
  return `<div class="msann-sann-block">
    <div class="msann-sann-grid cols-7">${specs.map(spec => sannColumnCells(spec, values, false)).join('')}</div>
    <div class="msann-sann-footer cols-7">${specs.map(spec => `<span>${e(spec.label)}</span>`).join('')}</div>
    <div class="msann-savatthi-bars">
      <div class="msann-bar-red">${tr('အဇ္ဈတ္တတိုင်','Ajjhatta Column')}</div>
      <div class="msann-bar-green">${tr('ပဝတ္တိတိုင်','Pavatti Column')}</div>
    </div>
  </div>`;
}

function renderAngaStrip(specs, values) {
  return `<div class="msann-anga-strip">${specs.map(([label, colKeys]) => {
    const cells = colKeys.map((key, idx) => {
      const val = e(values[key] ?? '၀');
      const bar = idx === 2 || idx === 3 ? '<div class="msann-anga-hbar" aria-hidden="true"></div>' : '';
      return `<div class="msann-anga-cell">${val}</div>${bar}`;
    }).join('');
    return `<div class="msann-anga-col">${cells}<div class="msann-anga-col-label">${e(label)}</div></div>`;
  }).join('')}</div>`;
}

const buddhaWeekdayVerse = `မြတ်စွာဘုရားနံတော်စဥ်🙏🏻

မ (ကြာသပတေးအခါ) = ပဋိသန္ဓေတည်တော်မူသောအခါ။

သိ (သောကြာအခါ) = ဖွားတော်မူသောအခါ။

ကြ (တနင်္လာအခါ) = တောထွက်တော်မူသောအခါ။

လျှင် (ဗုဒ္ဓဟူးအခါ) = ဘုရားဖြစ်တော်မူသောအခါ။

တွေး (စနေအခါ) = တရားဦးဟောတော်မူရာအခါ။

ဆ (အင်္ဂါအခါ) = ပရိနိဗ္ဗာန်ပြုသောအခါ။

ဦး (တနင်္ဂနွေအခါ) = တေဇောဓာတ်လောင်ကျွမ်းတော်မူသောအခါ။`;

export function renderAnga(values, tr) {
  const order = [7,6,5,1,2,3,4];
  const specs = [
    ['မူလ',['g','f','e','a','b','cc','d']],
    ['သက်သေ',['gg','ff','ee','aa','bb','ccc','dd']],
    ['ဟိတ်',['ggg','fff','eee','aaa','bbb','cccc','ddd']],
    ...[['နိမိတ်','aa'],['လက္ခဏာ','s'],['အခါတိုင်','a'],['ဓာတ်တိုင်','b']]
      .map(([label,prefix])=>[label,order.map(i=>prefix+i)])
  ];
  return `<header class="msann-anga-head">
      <div class="msann-anga-title-card"><h3>${tr('အင်္ဂဝိဇ္ဇာတွက်ရိုးစနစ်','Anga Vissa Calculation')}</h3></div>
    </header>
    <div class="msann-anga-period"><strong>${tr('အခါ -','Current period -')}</strong><span>${e(values.textview90)}</span></div>
    <div class="msann-anga-outline-div" aria-hidden="true"></div>
    ${renderAngaStrip(specs.slice(0,5), values)}
    <div class="msann-anga-black-div" aria-hidden="true"></div>
    ${renderAngaStrip(specs.slice(5), values)}
    <div class="msann-anga-black-div" aria-hidden="true"></div>
    <div class="msann-anga-verse">${e(buddhaWeekdayVerse)}</div>`;
}

const chartSpecs = [
  ['မူလမဟာဘုတ်','Natal Maha Bote',['gg','cc','dd','ee','bb','aa','ff']],
  ['ကောဇာမဟာဘုတ်','Transit Maha Bote',['gk','ck','dk','ek','bk','ak','fk']],
  ['အသက်မဟာဘုတ်','Age Maha Bote',['ai7','ai3','ai4','ai5','ai2','ai1','ai6']]
];
function chartPositions(keys) { return [['',keys[0],''],keys.slice(1,4),keys.slice(4,7)]; }
function square(title, items, values, highlight, interactive) {
  return `<figure class="msann-mb-card"><table aria-label="${e(title)}"><tbody>${chartPositions(items).map(row=>`<tr>${row.map(key=>{
    const value = values[key] ?? '';
    const index = items.indexOf(key);
    return `<td class="${key && value === highlight ? 'msann-highlight' : ''}">${interactive && index >= 0
      ? `<button type="button" data-ms-action="house-${index}" aria-label="${houses[index][0]}">${e(value)}</button>` : e(value)}</td>`;
  }).join('')}</tr>`).join('')}</tbody></table><figcaption>${e(title)}</figcaption></figure>`;
}

export function msannDasha(result) {
  const { birth: [,, day], reference, at, values } = result;
  const month = result.birth[1];
  const year = reference[0] - Number(month >= reference[1]);
  const start = new Date(year, month - 1, day, at.getHours(), at.getMinutes());
  const stamp = index => {
    const date = new Date(start.getTime() + index * 45.625 * 86400000);
    return formatWestern([date.getFullYear(),date.getMonth()+1,date.getDate()],'.');
  };
  return Array.from({length:8},(_,index)=>[values['dasa'+(index+1)] ?? '—', stamp(index), stamp(index+1)]);
}

export const transitReading = index => ({
  title: transitReadings[index][0],
  text: transitReadings[index][1]
});

export const houseReading = index => ({
  title: houses[index][0],
  text: houses[index][1]
});

export function renderMSannResult(result, tr, days) {
  const { name, birth, reference, age, values } = result;
  const highlight = '၁၂၃၄၅၆၀'[birth[3]];
  const fmtDot = d => formatWestern(d, '.');
  return `<section class="msann-result-android">${shareChart('msann',values,tr('mm','en')==='en')}
    <div class="msann-lime-bar">
      <button type="button" class="msann-save-img-btn" data-ms-action="export">${tr('Save As Image','Save As Image')}</button>
      <label class="msann-hide-switch">
        <span>(Hide Data)</span>
        <input type="checkbox" data-ms-view="hide" ${result.hide?'checked':''}>
        <span class="msann-switch-track" aria-hidden="true"></span>
      </label>
      <details class="msann-readings-menu">
        <summary class="msann-menu-circle" aria-label="${tr('အဟော မီနူး','Readings menu')}">
          <span aria-hidden="true">☰</span>
        </summary>
        <div class="msann-readings-dropdown">
          ${Object.entries(readings).map(([id,[mm,en]])=>`<button type="button" data-ms-action="reading-${id}">${tr(mm,en)}</button>`).join('')}
        </div>
      </details>
    </div>

    <div class="msann-amber-info" ${result.hide?'hidden':''}>
      <div class="msann-info-row">
        <span class="msann-info-lbl">${tr('တွက်သည့်ခုနှစ် -','Calculation Date -')}</span>
        <span class="msann-info-val blue">${e(fmtDot(reference))} (${e(days[reference[3]])})</span>
      </div>
      <div class="msann-info-row">
        <span class="msann-info-lbl">${tr('မွေးသက္ကရာဇ် -','Birth Date -')}</span>
        <span class="msann-info-val blue">${e(fmtDot(birth))} (${e(days[birth[3]])})</span>
      </div>
      <div class="msann-info-row">
        <span class="msann-info-lbl">${tr('အသက်မှန် -','Exact Age -')}</span>
        <span class="msann-info-val blue italic">${e(age[0])} ${tr('နှစ်','yrs')} ${e(age[1])} ${tr('လ','mos')} ${e(age[2])} ${tr('ရက်','days')}</span>
      </div>
      <div class="msann-info-row">
        <span class="msann-info-lbl">${tr('သက်ရောက် -','Annual Lord -')}</span>
        <span class="msann-info-val red italic">${e(values.a5)}</span>
      </div>
    </div>

    <div class="msann-name-bar">
      <div class="msann-name-cell"><span>${tr('အမည် -','Name -')}</span><strong class="msann-crimson">${e(name)}</strong></div>
      <div class="msann-age-cell"><span>${tr('အသက် -','Age -')}</span><strong class="msann-crimson">${e(values.textview193)}</strong><span>${tr('နှစ်','yrs')}</span></div>
    </div>

    <div class="msann-mb-frame">
      <div class="msann-squares">
        ${chartSpecs.map(([mm,en,spec],i)=>square(tr(mm,en),spec,values,i===2?values.aa:highlight,i===0)).join('')}
        <figure class="msann-mb-card msann-name-col-card">
          <div class="msann-name-pillar">
            <div class="msann-name-top">${e(values.an1)}</div>
            <table aria-label="နာမက္ခရတိုင်"><tbody>
              ${[2,4,6].map(i=>`<tr><td>${e(values['an'+i])}</td><td>${e(values['an'+(i+1)])}</td></tr>`).join('')}
            </tbody></table>
          </div>
          <figcaption>${tr('နာမက္ခရတိုင်','Name column')}</figcaption>
        </figure>
      </div>
    </div>

    ${result.alternate ? renderSavatthiSannTable(values, tr) : renderPrimarySannTable(values)}

    <div class="msann-strength-card">
      <div class="msann-strength-title-pill">${tr('ဂြိုဟ်တို့၏ အားရှိ/အားမဲ့များ','Planetary Strengths')}</div>
      <div class="msann-strength-list">
        ${days.map((dayName,index)=>`<div class="msann-strength-row"><span class="msann-str-day">${e(dayName)}</span><span class="msann-str-eq">=</span><span class="msann-str-val">${e(values['pr'+(index+1)] ?? '—')}</span></div>`).join('')}
      </div>
      <div class="msann-sankyin-box">
        <p>မိတ်ဆွေဟာဒီနှစ်မှာ (<strong class="msann-red-val">${e(values.textview95 ?? '—')}</strong>) ဂြိုဟ်ဆန်းကျင်ပြီး</p>
        <p>ကောဇာအနေနဲ့ (<strong class="msann-red-val">${e(values.textview97 ?? '—')}</strong>) ဂြိုဟ်ပက္ခဖြစ်နေပါတယ်။</p>
      </div>
    </div>

    ${result.dasha ? `<div class="msann-dasha-block">
      <div class="msann-dasha-header">${tr('သက်ရောက်အန္တရဒသာ','Annual Dasha Periods')}</div>
      <div class="msann-dasha-rows">
        ${msannDasha(result).map(([planet,from,to])=>`<div class="msann-dasha-row">
          <span class="msann-dasha-planet">${e(planet)}</span>
          <span class="msann-dasha-blue">ဒသာ -</span>
          <span class="msann-dasha-date">${e(from)}</span>
          <span class="msann-dasha-blue">မှ</span>
          <span class="msann-dasha-date">${e(to)}</span>
          <span class="msann-dasha-blue">ထိ။</span>
        </div>`).join('')}
      </div>
    </div>` : ''}

    <div class="msann-bottom-controls-card">
      <label class="msann-check"><input type="checkbox" data-ms-view="alternate" ${result.alternate?'checked':''}> ${tr('သာဝတ္ထိဆန်းပုံစံ','Savatthi Sann Chart')}</label>
      <label class="msann-check"><input type="checkbox" data-ms-view="dasha" ${result.dasha?'checked':''}> ${tr('သက်ရောက်အန္တရဒသာ','Annual Dasha Periods')}</label>
      <button type="button" class="calculate-button msann-return-btn" data-ms-action="back">${tr('မူလနေရာပြန်သွားမည်။','Back to Entry')}</button>
    </div>

    ${frame(values.ahta,tr('အဌလဂ်ခွင်','Ahta Lagna'),true)}
  </section>`;
}

export async function exportMSannChart(result, tr, days) {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  const ahta = new DOMParser().parseFromString(result.values.ahta || '', 'text/html');
  const ahtaRows = [...ahta.querySelectorAll('tr')].map(row => [...row.cells].map(cell => ({
    width: cell.colSpan,
    lines: cell.innerHTML.split(/<br\s*\/?\s*>/i).map(part =>
      new DOMParser().parseFromString(part, 'text/html').body.textContent.trim())
  })));
  const chartTop = result.hide ? 90 : 213;
  const strengthTop = chartTop + 595;
  const dashaTop = strengthTop + 215;
  const ahtaTop = dashaTop + (result.dasha ? 294 : 0);
  canvas.height = ahtaTop + 55 + ahtaRows.reduce((height,row)=>height + Math.max(...row.map(cell=>cell.lines.length),1)*23+12,0);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.font = '24px sans-serif';
  ctx.fillStyle = '#17122c';
  ctx.fillText('M-Sann · ' + result.name,32,48,836);
  for (const [index,value] of (result.hide ? [] : [
    formatWestern(result.reference), formatWestern(result.birth),
    `${result.age[0]} နှစ်၊ ${result.age[1]} လ၊ ${result.age[2]} ရက်`, result.values.a5
  ]).entries())
    ctx.fillText(value ?? '',32,85+index*31,836);
  const boundary = chartTop;
  chartSpecs.forEach(([mm,en,spec], index)=>{
    const x = 32 + 216*index;
    ctx.fillText(tr(mm,en),x,boundary,191);
    chartPositions(spec).forEach((row,r)=>row.forEach((key,c)=>{
      const left=x+c*63, top=boundary+20+r*60;
      ctx.strokeRect(left,top,63,60);
      ctx.fillText(result.values[key] ?? '',left+12,top+38,48);
    }));
  });
  ctx.fillText(tr('နာမက္ခရတိုင်','Name column'),680,boundary,180);
  const nameRows = [[1],[2,3],[4,5],[6,7]];
  nameRows.forEach((row,index)=>row.forEach((number,column)=>{
    const width = 80;
    const x = row.length === 1 ? 680 + 40 : 680 + column * width;
    const y = boundary + 20 + index * 45;
    ctx.strokeRect(x,y,width,45);
    ctx.fillText(result.values['an'+number] ?? '',x+12,y+30,width-24);
  }));
  const table = result.alternate ? alternateColumns : normalColumns;
  table.forEach(([label, cells],j)=>[label,...cells.map(key=>result.values[key])].forEach((value,i)=>{
    const x=32+j*119, y=boundary+232+i*40;
    ctx.strokeRect(x,y,119,40);
    ctx.fillText(value ?? '',x+9,y+27,99);
  }));
  ctx.fillText(tr('ဂြိုဟ်တို့၏ အားရှိ/အားမဲ့များ','Planetary Strengths'),32,strengthTop,836);
  days.forEach((name,index)=>{
    const x = 32 + (index % 2) * 426;
    const y = strengthTop + 39 + Math.floor(index / 2) * 32;
    ctx.fillText(`${name} · ${result.values['pr'+(index+1)] ?? '—'}`,x,y,402);
  });
  ctx.fillText(`ဂြိုဟ်ဆန်းကျင် · ${result.values.textview95 ?? '—'}    ဂြိုဟ်ပက္ခ · ${result.values.textview97 ?? '—'}`,32,strengthTop+181,836);
  if (result.dasha) {
    ctx.fillText(tr('သက်ရောက်အန္တရဒသာ','Annual Dasha Periods'),32,dashaTop,836);
    msannDasha(result).forEach(([name,from,to],index)=>ctx.fillText(`${name} · ${from} မှ ${to} အထိ`,32,dashaTop+39+index*30,836));
  }
  if (ahtaRows.length) {
    ctx.fillText(tr('အဌလဂ်ခွင်','Ahta Lagna'),32,ahtaTop+20,836);
    let top = ahtaTop + 35;
    for (const row of ahtaRows) {
      let left = 32;
      const height = Math.max(...row.map(cell=>cell.lines.length),1)*23+12;
      for (const cell of row) {
        const width = 278 * cell.width;
        ctx.strokeRect(left,top,width,height);
        cell.lines.forEach((line,index)=>ctx.fillText(line,left+10,top+24+index*23,width-20));
        left += width;
      }
      top += height;
    }
  }
  canvas.toBlob(blob=>{
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'M-Sann.png';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
