import { chargeReading, usageError } from '../offline/paid-usage.js';
import { offlineEdition } from '../offline/ui.js';
import { currentWallet } from '../kp-access.js';
import { hasSystemPremiumAccess } from './plans-wallet.js';
import { sannCalculatorPath, thawuthtiTier } from './thawuthti.js';
import { loadClassicScript, escHtml as e } from './script-loader.js';
import { renderSystemPlansOnly, bindMultiSystemPlans } from './plans-wallet.js';
import { authClient } from '../auth.js';
import { parseDigits, westernJulian, myanmarDate, fromMyanmar, monthOptions, phases, thingyan, formatWestern, describeMyanmar } from './msann-calendar.js';
import { renderMSannResult, renderAnga, frame, readings, houseReading, transitReading, exportMSannChart } from './msann-result.js';

const days = ['တနင်္ဂနွေ','တနင်္လာ','အင်္ဂါ','ဗုဒ္ဓဟူး','ကြာသပတေး','သောကြာ','စနေ'];
const englishDays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const questions = [
  ['မေးခွန်းအမျိုးအစားရွေးပါ','Select question type'], ['အရှုံး/အနိုင်','Win or loss'], ['အကြီး/အငယ်','Older or younger'],
  ['ယောကျ်ား/မိန်းမ','Man or woman'], ['ပစ္စည်းပျောက်','Lost item'], ['ခရီးသွား လာ/မလာ','Arrival'],
  ['သတင်းစကား မှန်/မမှန်','Whether news is true'], ['လူနာသေ/မသေ','Patient outcome']
];
const studyNames = ['တိုင်ထိပ်','ပြ ဌာန','တန်းစီး','တန်းကပ်','နိစ်လေး','နိစ်ကြီး','တိုင်ခြေ'];
const key = 'astrok.web.msann.saved.v1';
const parseJson = (storageKey, fallback) => {
  try { return JSON.parse(localStorage.getItem(storageKey)) ?? fallback; } catch { return fallback; }
};
const store = (storageKey, value) => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch { /* Direct use remains available. */ }
};
const today = new Date();
const dateParts = date => [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getDay()];
const [year, month, day] = dateParts(today);
const defaultMyYear = myanmarDate(westernJulian(year, month, day)).year;
const dateInput = values => values.map((n, i) => String(n).padStart(i === 0 ? 4 : 2, '0')).join('-');
const s = {
  tab: 'sann', name: '', birth: ['', '', ''], reference: [day, month, year], birthPicker: false, error: '', result: null,
  question: '', questionType: 0, previous: false, kala: null, anga: null, modal: null, busy: false,
  calDate: dateInput([year, month, day]), calYear: defaultMyYear, monthsYear: defaultMyYear, phase: 0, calMonth: monthOptions(defaultMyYear)[0]?.[0], moonDay: '', festivalYear: defaultMyYear,
  westernOutput: '', myanmarOutput: '', festivalOutput: '', owner: null, records: [], syncStatus: ''
};
let languageEnglish = false;
let visibleOwner = null;
const tr = (mm, en) => languageEnglish ? en : mm;
const msannIcon = (name, extension = 'svg') => {
  const base = import.meta.env?.BASE_URL || './';
  return `<span class="msann-icon" aria-hidden="true" style="--msann-icon:url('${e(base)}msann/${name}.${extension}')"></span>`;
};
const option = (value, label, selected) => `<option value="${e(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${e(label)}</option>`;
const button = (action, label) => `<button type="button" class="ak-chip" data-ms-action="${action}">${e(label)}</button>`;
const input = (name, value, label, attrs = '') => `<label class="ak-field"><span>${e(label)}</span><input name="${name}" value="${e(value ?? '')}" ${attrs}></label>`;

export function parseMSannDate(fields) {
  const normalized = fields.map(parseDigits);
  if (!normalized.every(value => /^\d+$/.test(value))) return null;
  const [d, m, y] = normalized.map(Number);
  const date = new Date(y, m - 1, d, 12);
  return y >= 100 && y <= 9999 && date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d
    ? [y, m, d, date.getDay()] : null;
}

export function msannAge(birth, reference) {
  const borrow = Number(reference[2] < birth[2]);
  const months = reference[1] - birth[1] - borrow;
  return [reference[0] - birth[0] - Number(months < 0), (months + 12) % 12, reference[2] - birth[2] + borrow * 30];
}

function dateRow(name, values, labels) {
  return `<div class="msann-date-row">${values.map((value, i) =>
    `<input name="${name+i}" inputmode="numeric" aria-label="${e(labels[i])}" placeholder="${e(labels[i])}" value="${e(value)}">`
  ).join('')}</div>`;
}

const defaultKalaChartHtml = `<!DOCTYPE html>
<html lang="my"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  html,body{margin:0;padding:8px 4px;font-size:12px;line-height:1.15;color:#17252B;background:#fff;display:grid;place-items:center;min-height:100%;box-sizing:border-box;}
  table{width:282px;table-layout:fixed;border-collapse:collapse;margin:0 auto;}
  th,td{border:2px solid #000;position:relative;width:94px;height:54px;padding:0;text-align:center;vertical-align:middle;overflow:hidden;font-size:12px;font-weight:700;}
  tr:last-child th{height:28px;font-size:11px;}
  .diagonal{position:absolute;inset:0;width:100%;height:100%;}
  .diagonal1:before{content:'';position:absolute;top:0;left:0;border-top:2px solid #000;transform:rotate(29.8deg);transform-origin:0 0;width:115%;}
  .diagonal2:before{content:'';position:absolute;bottom:0;left:0;border-bottom:2px solid #000;transform:rotate(-29.8deg);transform-origin:0 0;width:115%;}
  .diagonal span{position:absolute;display:block;width:68px;font-size:9.5px;line-height:1;text-align:center;white-space:nowrap;}
  .diagonal1 span.top{top:4px;right:0;}
  .diagonal1 span.bottom{bottom:4px;left:0;}
  .diagonal2 span.top{top:4px;left:0;}
  .diagonal2 span.bottom{bottom:4px;right:0;}
</style></head><body>
<table>
  <tr>
    <th><div class="diagonal diagonal1"><span class="top">ဗဟိ</span><span class="bottom">အဗ္ဘန္တရ</span></div></th>
    <th>ဒွါရ</th>
    <th><div class="diagonal diagonal2"><span class="top">အဗ္ဘန္တရ</span><span class="bottom">ဗဟိ</span></div></th>
  </tr>
  <tr><th>ဒွါရ</th><th></th><th>ဒွါရ</th></tr>
  <tr>
    <th><div class="diagonal diagonal2"><span class="top">ဗဟိ</span><span class="bottom">အဗ္ဘန္တရ</span></div></th>
    <th>ဒွါရ</th>
    <th><div class="diagonal diagonal1"><span class="top">အဗ္ဘန္တရ</span><span class="bottom">ဗဟိ</span></div></th>
  </tr>
  <tr><th colspan="3">လဂ် (၃) ပါး</th></tr>
</table></body></html>`;

function sannForm() {
  const labels = [tr('ရက်','Day'),tr('လ','Month'),tr('နှစ်','Year')];
  const birthday = parseMSannDate(s.birth);
  return `<form class="ak-form-card msann-form msann-sann-card" data-ms-form="sann">
    <h2 class="msann-sann-title">${tr('ဂဏသုဒ္ဓိဝိမလဆန်းပညာ','Gana Suddhi Vimala Sann')}</h2>
    <p class="msann-muted msann-sann-sub">${tr('မွေးနေ့၊ လ၊ နှစ်နှင့် လက်ရှိနေ့စွဲကိုထည့်ပြီးတွက်ချက်ပါ','Enter the birth date and calculation date.')}</p>
    <div class="msann-name-field">${input('name', s.name, tr('အမည် -','Name -'), 'required placeholder="Enter Name"')}</div>
    <div class="msann-date-labels" aria-hidden="true">${labels.map(label=>`<span>${label}</span>`).join('')}</div>
    ${dateRow('reference', s.reference, [tr('နေ့','Day'),tr('လ','Month'),tr('နှစ်','Year')])}
    ${dateRow('birth', s.birth, [tr('မွေးရက်','Birth day'),tr('မွေးလ','Birth month'),tr('မွေးနှစ်','Birth year')])}
    <p id="msann-birth-weekday" class="msann-weekday-pill">${birthday ? e((languageEnglish ? englishDays : days)[birthday[3]]) : ''}</p>
    <label class="msann-check msann-bold-check"><input type="checkbox" name="birthPicker" ${s.birthPicker ? 'checked' : ''}> ${tr('ပြက္ခဒိန်ဖြင့် မွေးသက္ကရာဇ်ထည့်မည်။','Enter birth date using the calendar')}</label>
    ${s.birthPicker ? input('birthDate', birthday ? dateInput(birthday.slice(0,3)) : '', tr('ပြက္ခဒိန်','Calendar'), 'type="date"') : ''}
    <div class="msann-actions msann-entry-actions"><button type="submit" class="calculate-button" ${s.busy ? 'disabled' : ''}>${tr('တွက်ရန်','Calculate') + (offlineEdition && !hasSystemPremiumAccess(currentWallet(),'myanmar') ? tr(' · ၁၀၀ ကျပ်',' · 100 MMK') : '')}</button>
      <button type="button" class="msann-folder" data-ms-action="saved" aria-label="${tr('သိမ်းထားသောဇာတာများ','Saved charts')}"><span aria-hidden="true"></span></button></div>
    <div class="msann-save-row"><button type="button" class="msann-outline-save" data-ms-action="save">${tr('ဇာတာသိမ်းရန်','Save')}</button></div>
  </form>`;
}

function kalaForm() {
  const result = s.kala;
  const now = result?.at || new Date();
  const hh = String(now.getHours() % 12 || 12).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const dayLabel = (languageEnglish ? englishDays : days)[now.getDay()];
  const timeLabel = languageEnglish ? `${hh}:${mm}` : `${hh} နာရီ၊ ${mm} မိနစ်`;
  return `<form class="ak-form-card msann-form msann-kala-card" data-ms-form="kala">
    <div class="msann-kala-question-box">
      <label for="msann-question">${tr('မေးခွန်း - ','Question - ')}</label>
      <input id="msann-question" name="question" value="${e(s.question)}">
    </div>
    <div class="msann-kala-spinner-wrap">
      <select name="questionType" aria-label="${tr('မေးခွန်းအမျိုးအစား','Question type')}">${questions.map(([mm,en],i) => option(i,tr(mm,en),s.questionType)).join('')}</select>
    </div>
    <div class="msann-kala-btn-row">
      <button type="submit" class="msann-kala-primary-btn" ${s.busy ? 'disabled' : ''}>${tr('တွက်မည်','Calculate') + (offlineEdition && !hasSystemPremiumAccess(currentWallet(),'myanmar') ? tr(' · ၂၀ ကျပ်',' · 20 MMK') : '')}</button>
      <button type="button" class="msann-kala-tonal-btn" data-ms-action="clear-kala">${tr('ပြန်စမည်','Reset')}</button>
    </div>
    <label class="msann-kala-switch">
      <span>${tr('ညအချိန်မှာတွက်ပါက-','Use previous day for night calculation')}</span>
      <input type="checkbox" name="previous" ${s.previous ? 'checked' : ''}>
      <span class="msann-kala-switch-track" aria-hidden="true"></span>
    </label>
    <div class="msann-kala-chart-box">
      ${frame(result?.chart || defaultKalaChartHtml, tr('မဟာကာလဇယား','Maha Kala chart'))}
    </div>
    <div class="msann-kala-meta">
      <div class="msann-kala-meta-row"><span>${tr('နေ့ -','Day -')}</span><strong>${e(dayLabel)}</strong></div>
      <div class="msann-kala-meta-row"><span>${tr('အချိန် -','Time -')}</span><strong>${e(timeLabel)}</strong></div>
    </div>
  </form>
  <section class="ak-card msann-kala-reading-card">
    <p class="msann-kala-reading-text">${e(result?.textview2 || result?.reading || tr('အင်္ဂဝိဇ္ဇာ ၁ နာရီခွဲစနစ်ဖြင့်တွက်ချက်ထားပါသည်။','Uses the 90-minute Anga Vissa method.'))}</p>
  </section>`;
}

const out = (value, centered = false) => value ? `<p class="ak-reading-text msann-copy msann-cal-result${centered ? ' centered' : ''}" role="status">${e(value)}</p>` : '';
function calendarForms() {
  const monthList = monthOptions(Number(s.monthsYear));
  const submit = label => `<button class="calculate-button msann-cal-submit">${label}</button>`;
  const requiresDay = Number(s.phase) % 2 === 0;
  return `<div class="msann-calendar-heading"><h2>${tr('ပြက္ခဒိန်','Calendar')}</h2>
    <p class="msann-muted">${tr('ရက်စွဲပြောင်းခြင်းနှင့် မြန်မာသင်္ကြန်တွက်ချက်မှု','Date conversion and Myanmar Thingyan')}</p></div>
  <form class="ak-form-card msann-form msann-cal-card" data-ms-form="western">
    <h3>English → Myanmar</h3><p class="msann-muted">${tr('အင်္ဂလိပ်ရက်စွဲမှ မြန်မာရက်စွဲသို့ ပြောင်းရန်','Convert a Western date to a Myanmar date')}</p>
    ${input('calDate',s.calDate,tr('ရက်စွဲရွေးရန်','Select Date'),'type="date" required')}
    ${submit(tr('မြန်မာရက်စွဲ ပြောင်းမည်','Convert to Myanmar Date'))}${out(s.westernOutput)}
  </form>
  <form class="ak-form-card msann-form msann-cal-card" data-ms-form="myanmar">
    <h3>Myanmar → English</h3><p class="msann-muted">${tr('မြန်မာရက်စွဲမှ အင်္ဂလိပ်ရက်စွဲသို့ ပြောင်းရန်','Convert a Myanmar date to a Western date')}</p>
    <div class="msann-cal-year-row">
      <input name="calYear" value="${e(s.calYear ?? '')}" placeholder="${tr('မြန်မာခုနှစ်','Myanmar year')}" aria-label="${tr('မြန်မာခုနှစ်','Myanmar year')}" inputmode="numeric">
      <button type="button" class="msann-cal-sec-btn" data-ms-action="months">${tr('လများယူရန်','Load months')}</button>
    </div>
    <select name="calMonth" class="msann-cal-select" aria-label="${tr('လ','Month')}">${monthList.map(([id,name])=>option(id,name,s.calMonth)).join('')}</select>
    <div class="msann-cal-phase-row">
      <select name="phase" aria-label="${tr('လဆန်း / လဆုတ်','Moon phase')}">${phases.map((name,i)=>option(i,name,s.phase)).join('')}</select>
      <input name="moonDay" value="${e(requiresDay ? (s.moonDay ?? '') : '')}" placeholder="${tr('ရက်','Day')}" aria-label="${tr('ရက် (၁–၁၅)','Day (1–15)')}" inputmode="numeric" ${requiresDay ? '' : 'disabled'}>
    </div>
    ${submit(tr('အင်္ဂလိပ်ရက်စွဲ ပြောင်းမည်','Convert to English Date'))}${out(s.myanmarOutput, true)}
  </form>
  <form class="ak-form-card msann-form msann-cal-card" data-ms-form="thingyan">
    <h3>${tr('မြန်မာသင်္ကြန်','Myanmar Thingyan')}</h3>
    <p class="msann-muted">${tr('မြန်မာခုနှစ်အလိုက် သင်္ကြန်ရက်နှင့်အချိန် တွက်ရန်','Calculate Thingyan dates and times by Myanmar year')}</p>
    <input name="festivalYear" value="${e(s.festivalYear ?? '')}" placeholder="${tr('မြန်မာခုနှစ်','Myanmar year')}" aria-label="${tr('မြန်မာခုနှစ်','Myanmar year')}" inputmode="numeric">
    ${submit(tr('သင်္ကြန်တွက်မည်','Calculate Thingyan'))}${out(s.festivalOutput)}
  </form>`;
}

function savedCharts() {
  const records = s.owner ? s.records.filter(record => !record.deleted) : (parseJson(key+'.owner',null) ? [] : parseJson(key, [])).map((record, index) => ({
    payload: {name:record.name,mday:record.day,mmonth:record.month,myear:record.year,day:record.reference?.[0] ?? s.reference[0],month:record.reference?.[1] ?? s.reference[1],year:record.reference?.[2] ?? s.reference[2]}, record_id: String(index)
  }));
  return `<section class="msann-saved-screen">
    <div class="msann-saved-banner">
      <strong>${tr('သိမ်းဆည်းထားသောဇာတာများ။','Saved charts')}</strong>
      ${s.owner ? `<button type="button" class="msann-saved-sync-btn" data-ms-action="sync">${tr('ချိတ်ဆက်ရန်','Sync')}</button>` : ''}
    </div>
    ${s.syncStatus ? `<p class="msann-sync-note" role="status">${e(s.syncStatus)}</p>` : ''}
    <div class="ak-card msann-saved-list-card">
      ${records.length ? records.map(({payload,record_id})=>`<div class="msann-saved-row">
          <button type="button" class="msann-saved-item-btn" data-ms-saved="${e(record_id)}">
            <strong>${e(payload.name)}</strong>
            <small>${e([payload.mday,payload.mmonth,payload.myear].join('/'))}</small>
          </button>
          <button type="button" class="msann-saved-del-btn" data-ms-delete="${e(record_id)}" aria-label="${tr('ဖျက်ရန်','Delete')}">×</button>
        </div>`).join('') : `<p class="msann-muted" style="text-align:center;margin:16px 0">${tr('သိမ်းထားသောဇာတာ မရှိသေးပါ။','No saved charts.')}</p>`}
    </div>
    <button type="button" class="calculate-button msann-return-btn" data-ms-action="back">${tr('မူလနေရာပြန်သွားမည်။','Back to Entry')}</button>
  </section>`;
}

export function renderMSannScreen(english, wallet, accountId = null) {
  languageEnglish = english;
  if (accountId !== visibleOwner) {
    visibleOwner = accountId;
    s.owner = accountId;
    s.records = accountId ? parseJson(accountKey(accountId), []) : [];
    s.syncStatus = '';
    s.modal = null;
    s.result = null;
    s.kala = null;
    if (s.tab === 'saved' || s.tab === 'result') s.tab = 'sann';
  }
  const tabs = [['sann',tr('ဆန်းတွက်ရိုး','Sann')],['anga',tr('အင်္ဂဝိဇ္ဇာ','Anga')],['calendar',tr('ပြက္ခဒိန်','Calendar')],['kala',tr('မဟာကာလကြီး','Maha Kala')],['lost',tr('ပစ္စည်းပျောက်','Lost item')],['plans','Plans']];
  const active = s.tab === 'result' || s.tab === 'saved' ? 'sann' : s.tab;
  const moduleButton = ([id,label]) => `<button type="button" class="${id === active ? 'selected' : ''}" aria-pressed="${id===active}" data-ms-tab="${id}">
    <span class="msann-icon-well">${id === 'lost' ? '<svg class="msann-lost-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>' : msannIcon(id, id === 'sann' || id === 'anga' ? 'png' : 'svg')}</span>
    <span class="msann-tab-label">${e(label)}</span><span class="msann-tab-indicator" aria-hidden="true"></span>
  </button>`;
  return `<header class="msann-toolbar"><button type="button" data-back aria-label="${tr('နောက်သို့','Back')}">‹</button><h1>M-Sann</h1></header>
  <main class="ak-sys-main msann-page">
    <div class="msann-module" data-ms-module="${s.tab}">
    ${s.error ? `<p class="form-error" role="alert">${e(s.error)}</p>` : ''}
    ${s.tab === 'sann' ? sannForm() : ''}
    ${s.tab === 'result' && s.result ? renderMSannResult(s.result,tr,days) : ''}
    ${s.tab === 'saved' ? savedCharts() : ''}
    ${s.tab === 'anga' ? `<section class="msann-anga-screen">${s.anga ? renderAnga(s.anga,tr) : ''}<div class="msann-anga-tools">${button('refresh-anga',tr('လက်ရှိအခါ ပြန်တွက်မည်','Refresh current period'))}</div>
      <details class="ak-card msann-anga-studies"><summary>${tr('အင်္ဂဝိဇ္ဇာပညာရပ်ဆိုင်ရာများ','Anga Vissa studies')}</summary><div class="msann-actions">${studyNames.map((title,i)=>button('study-'+i,title)).join('')}</div></details></section>` : ''}
    ${s.tab === 'kala' ? kalaForm() : ''}
    ${s.tab === 'calendar' ? calendarForms() : ''}
    ${s.tab === 'lost' ? (thawuthtiTier(wallet) === 'free' ?
      `<section class="ak-card"><p>${tr('ပစ္စည်းပျောက် တွက်ရန် M-Sann Premium သို့မဟုတ် ဘဏ်တိုက် Premium လိုအပ်ပါသည်။','Lost-item readings require M-Sann Premium or Bank Vault.')}</p><button type="button" class="calculate-button" data-ms-tab="plans">Plans</button></section>` :
      `<iframe class="msann-lost-frame" title="${tr('ပစ္စည်းပျောက်','Lost item')}" src="${e(sannCalculatorPath(import.meta.env?.BASE_URL || './', true))}" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals"></iframe>`) : ''}
    ${s.tab === 'plans' ? renderSystemPlansOnly('myanmar',english,wallet) : ''}
    </div>
    ${s.tab !== 'result' ? `<nav class="msann-tabs" aria-label="M-Sann">
      <div>${tabs.slice(0,3).map(moduleButton).join('')}</div><div>${tabs.slice(3).map(moduleButton).join('')}</div>
    </nav>` : ''}
    <dialog id="msann-dialog"><form method="dialog"><button class="ak-chip" aria-label="${tr('ပိတ်ရန်','Close')}">×</button></form>
      ${s.modal ? `<h3>${e(s.modal.title)}</h3>${s.modal.html ? frame(s.modal.html,s.modal.title,true) : out(s.modal.text)}
      ${s.modal.partner ? `<form data-ms-form="partner"><label>${tr('မွေးနေ့ရွေးပါ','Select birth weekday')} <select name="partner">${(english?englishDays:days).map((label,i)=>option(i,label,0)).join('')}</select></label> <button class="ak-chip">OK</button></form>` : ''}` : ''}
    </dialog>
  </main>`;
}

async function engine() {
  if (!window.msannSann) await loadClassicScript('engines/MSannAndroidRules.js');
}
const accountKey = owner => `astrok.web.msann.account.${owner}`;
let syncQueue = Promise.resolve();

function syncSaved() {
  syncQueue = syncQueue.catch(()=>{}).then(async () => {
    const { data: { session } } = await authClient.auth.getSession();
    const owner = session?.user?.id ?? null;
    if (owner !== visibleOwner) return;
    s.owner = owner;
    if (!owner) {
      s.records = [];
      return;
    }
    const cached = parseJson(accountKey(owner),[]);
    if (parseJson(key + '.owner', null) === null) {
      const legacy = parseJson(key, []);
      for (const row of legacy) {
        const [refDay,refMonth,refYear] = row.reference ?? [day,month,year];
        const payload = {name:row.name,mday:String(row.day),mmonth:String(row.month),myear:String(row.year),
          day:String(refDay),month:String(refMonth),year:String(refYear)};
        if (!cached.some(record=>Object.keys(payload).every(field=>record.payload[field]===payload[field]))) {
          cached.push({record_id:crypto.randomUUID(),payload,deleted:false,pending:true});
        }
      }
      store(accountKey(owner),cached);
      store(key+'.owner',owner);
    }
    s.records = cached;
    const sent = cached.filter(record=>record.pending);
    const {data,error} = await authClient.rpc('sync_msann_records',{
      p_expected_user:owner,
      p_changes:sent.map(({record_id,payload,deleted})=>({record_id,payload,deleted}))
    });
    const {data:{session:current}} = await authClient.auth.getSession();
    if (current?.user?.id !== owner || visibleOwner !== owner) return;
    if (error || !Array.isArray(data)) {
      s.syncStatus = tr('အကောင့်နှင့် မချိတ်နိုင်သေးပါ။ စက်ထဲမှ ဇာတာများကို ပြထားပါတယ်။','Sync unavailable. Showing charts saved on this device.');
      return;
    }
    const acknowledged = new Map(sent.map(record=>[record.record_id,record.deleted]));
    const merged = new Map(data.map(record=>[record.record_id,record]));
    for (const record of parseJson(accountKey(owner), [])) {
      if (record.pending && acknowledged.get(record.record_id) !== record.deleted) merged.set(record.record_id,record);
    }
    s.records = [...merged.values()];
    store(accountKey(owner),s.records);
    s.syncStatus = '';
  });
  return syncQueue;
}

async function saveCurrentChart() {
  const birth = parseMSannDate(s.birth);
  const reference = parseMSannDate(s.reference);
  if (!birth || !reference || !s.name.trim()) return;
  const {data:{session}} = await authClient.auth.getSession();
  const owner = session?.user?.id ?? null;
  if (!owner) {
    const saved = parseJson(key, []);
    if (!saved.some(row=>row.name===s.name.trim() && +row.year===birth[0] && +row.month===birth[1] && +row.day===birth[2])) {
      store(key,[{name:s.name.trim(),day:birth[2],month:birth[1],year:birth[0],reference:s.reference.slice()},...saved]);
    }
    return;
  }
  const payload = {
    name:s.name.trim(), mday:String(birth[2]),mmonth:String(birth[1]),myear:String(birth[0]),
    day:String(reference[2]),month:String(reference[1]),year:String(reference[0])
  };
  const rows = parseJson(accountKey(owner),[]);
  if (!rows.some(row=>!row.deleted && Object.keys(payload).every(field=>row.payload[field]===payload[field]))) {
    store(accountKey(owner),[...rows,{record_id:crypto.randomUUID(),payload,deleted:false,pending:true}]);
    await syncSaved();
  }
}

function renderDialog() {
  const dialog = document.querySelector('#msann-dialog');
  if (s.modal && dialog && !dialog.open) dialog.showModal();
}

async function refreshAnga() {
  await engine();
  const time = new Date();
  s.anga = window.msannAnga(time.getDay(),time.getHours(),time.getMinutes());
}

function updateFormField(field) {
  const match = /^(birth|reference)([0-2])$/.exec(field.name);
  if (match) s[match[1]][+match[2]] = field.value;
  else if (Object.hasOwn(s,field.name)) s[field.name] = field.type === 'checkbox' ? field.checked : field.value;
  if (field.name === 'birthDate' && field.value) s.birth = field.value.split('-').reverse();
}

const paidFeatures = {
  sann: ['msann_sann_calculate',300],
  kala: ['msann_mahakala_calculate',100]
};
const pendingCharges = new Map();

async function authorizeCalculation(form, request) {
  if (offlineEdition) {
    if (hasSystemPremiumAccess(currentWallet(), 'myanmar')) return true;
    try { return await chargeReading(form === 'sann' ? 'msannSann' : 'msannKala', request, languageEnglish); }
    catch (error) { throw new Error(usageError(error, languageEnglish)); }
  }
  const [feature,amount] = paidFeatures[form];
  const {data:{session}} = await authClient.auth.getSession();
  if (!session?.user?.id || session.user.id !== visibleOwner) throw new Error(tr('တွက်ချက်ရန် အကောင့်ဝင်ပါ။','Sign in to calculate.'));
  const fingerprint = JSON.stringify([session.user.id,feature,request]);
  let actionId = pendingCharges.get(fingerprint);
  if (!actionId) {
    if (!window.confirm(tr(
      `အစီအစဉ်ဖြင့် အကျုံးမဝင်ပါက ${amount} ကျပ် ကုန်ကျပါမယ်။ တွက်မလား။`,
      `This costs ${amount} MMK if your plan does not cover it. Calculate?`
    ))) return false;
    actionId = crypto.randomUUID();
    pendingCharges.set(fingerprint,actionId);
  }
  const {error} = await authClient.rpc('consume_points',{p_feature:feature,p_amount:amount,p_action_id:actionId});
  if (error) {
    if (error.code && error.code !== 'FETCH_ERROR') pendingCharges.delete(fingerprint);
    throw new Error(String(error.message).includes('INSUFFICIENT_KYAT')
      ? tr('ကျပ်လက်ကျန်မလုံလောက်ပါ။','Insufficient balance.')
      : tr('အကောင့်လက်ကျန်ကို မစစ်ဆေးနိုင်သေးပါ။','Could not verify the account balance.'));
  }
  pendingCharges.delete(fingerprint);
  return visibleOwner === session.user.id;
}

async function calculate(form, { charge = true, refreshWallet } = {}) {
  const now = new Date();
  const birth = parseMSannDate(s.birth);
  const reference = parseMSannDate(s.reference);
  if (form === 'sann' && (!s.name.trim() || !birth || !reference || msannAge(birth,reference)[0]<0)) {
    throw new Error(tr('အမည်၊ မွေးသက္ကရာဇ်နဲ့ တွက်မယ့်ရက်ကို ပြန်စစ်ပါ။','Check the name, birth date, and calculation date.'));
  }
  if (form === 'kala' && !s.question.trim() && !Number(s.questionType)) throw new Error(tr('မေးခွန်းရေးပါ သို့မဟုတ် အမျိုးအစားရွေးပါ။','Enter a question or select its type.'));
  const request = form === 'sann'
    ? { name:s.name.trim(),birth,reference,age:msannAge(birth,reference), at:now }
    : { previous:s.previous, questionType:Number(s.questionType) };
  await engine();
  if (s.tab !== form && !(form === 'sann' && s.tab === 'saved')) return;
  const values = form === 'sann'
    ? window.msannSann(birth,reference,request.age[0]+1,now.getHours(),now.getMinutes(),now.getDay())
    : window.msannKala(now.getDay(),now.getHours(),now.getMinutes(),request.previous,request.questionType);
  const purchase = form === 'sann' ? [request.name,birth,reference] : [s.question,request.previous,request.questionType];
  if (charge && !await authorizeCalculation(form,purchase)) return;
  if (form === 'sann') {
    s.result = {...request,values};
    if (s.tab === form || s.tab === 'saved') s.tab = 'result';
    if (charge && s.tab === 'result') void saveCurrentChart().catch(()=>{});
  } else {
    s.kala = {...values,at:now};
  }
  if (charge && refreshWallet) void Promise.resolve(refreshWallet()).catch(()=>{});
}

export function bindMSannScreen(rerender, onRefreshWallet) {
  if (s.tab === 'plans') bindMultiSystemPlans(rerender,onRefreshWallet);
  const refresh = () => { rerender(); renderDialog(); };
  if (offlineEdition && !hasSystemPremiumAccess(currentWallet(), 'myanmar')) {
    document.querySelectorAll('[data-ms-action="export"]').forEach(button=>{button.hidden=true;});
  }
  document.querySelector('#msann-dialog')?.addEventListener('close',()=>{ s.modal = null; });
  const safely = async action => {
    try { await action(); }
    catch (error) { s.error = error.message || tr('တွက်ချက်၍ မရပါ။','Unable to calculate.'); }
    refresh();
  };
  document.querySelectorAll('[data-ms-tab]').forEach(control=>control.onclick=()=>{
    s.tab = control.dataset.msTab;
    s.error = '';
    s.modal = null;
    refresh();
    if (s.tab === 'anga' && !s.anga) void safely(refreshAnga);
  });
  document.querySelectorAll('[data-ms-form] input,[data-ms-form] select').forEach(field=>{
    field.addEventListener('input',()=>{
      updateFormField(field);
      if (/^birth[0-2]$/.test(field.name)) {
        const birthday=parseMSannDate(s.birth);
        const label=document.querySelector('#msann-birth-weekday');
        if (label) label.textContent=birthday ? (languageEnglish?englishDays:days)[birthday[3]] : '';
      }
    });
    field.addEventListener('change',()=>{
      updateFormField(field);
      if (['birthPicker','birthDate','phase'].includes(field.name)) refresh();
    });
  });
  document.querySelectorAll('[data-ms-view]').forEach(field=>field.onchange=()=>{
    s.result[field.dataset.msView] = field.checked;
    refresh();
  });
  document.querySelectorAll('[data-ms-form]').forEach(form=>form.onsubmit=event=>{
    event.preventDefault();
    const data = new FormData(form);
    const type = form.dataset.msForm;
    s.error = '';
    if (type === 'sann' || type === 'kala') {
      if (s.busy) return;
      s.busy = true;
      refresh();
      void safely(async()=>{try { await calculate(type,{refreshWallet:onRefreshWallet}); } finally { s.busy = false; }});
    } else if (type === 'western') {
      const [y,m,d] = String(data.get('calDate')).split('-').map(Number);
      s.westernOutput = describeMyanmar(myanmarDate(westernJulian(y,m,d))).join('\n');
      refresh();
    } else if (type === 'myanmar') {
      const y = Number(parseDigits(s.calYear));
      const date = y === s.monthsYear ? fromMyanmar(y,Number(s.calMonth),Number(s.phase),Number(parseDigits(s.moonDay))) : null;
      s.myanmarOutput = date ? formatWestern(date) : tr('ခုနှစ်၊ လနှင့် ရက်စွဲကို ပြန်စစ်ပါ။','Check the year, month and day. Load the months again if the year changed.');
      refresh();
    } else if (type === 'thingyan') {
      s.festivalOutput = thingyan(Number(parseDigits(s.festivalYear))).map(([label,date])=>`${label} — ${date}`).join('\n')
        || tr('မြန်မာခုနှစ်ကို မှန်ကန်စွာ ထည့်ပါ။','Enter a valid Myanmar year.');
      refresh();
    } else if (type === 'partner') {
      s.modal = {...s.modal,partner:false,text:window.msannPartner(s.result.values.aa,Number(data.get('partner'))).reading};
      refresh();
    }
  });
  document.querySelectorAll('[data-ms-action]').forEach(button=>button.onclick=()=>{
    const action = button.dataset.msAction;
    s.error = '';
    if (action === 'back') {s.tab='sann';refresh();}
    if (action === 'saved') {
      s.tab='saved';
      refresh();
      void safely(async()=>{await syncSaved();});
    }
    if (action === 'sync') void safely(syncSaved);
    if (action === 'save') void safely(async()=>{
      if (!s.name.trim() || !parseMSannDate(s.birth) || !parseMSannDate(s.reference))
        throw new Error(tr('အမည်နဲ့ ရက်စွဲတွေကို ပြည့်စုံအောင် ထည့်ပါ။','Enter the name and both dates.'));
      await saveCurrentChart();
      s.tab='saved';
    });
    if (action === 'refresh-anga') void safely(refreshAnga);
    if (action === 'clear-kala') {s.kala=null;s.question='';s.questionType=0;s.previous=false;refresh();}
    if (action === 'months') {
      const value = Number(parseDigits(s.calYear));
      const options = monthOptions(value);
      if (options.length) {s.monthsYear=value;s.calMonth=options[0][0];s.myanmarOutput='';}
      else s.myanmarOutput=tr('မြန်မာခုနှစ်ကို မှန်ကန်စွာ ထည့်ပါ။','Enter a valid Myanmar year.');
      refresh();
    }
    if (action === 'export' && (!offlineEdition || hasSystemPremiumAccess(currentWallet(), 'myanmar'))) void safely(()=>exportMSannChart(s.result,tr,days));
    if (action.startsWith('study-')) void safely(async()=>{
      await engine();
      const index=Number(action.slice(6));
      s.modal={title:studyNames[index],html:window.msannAngaArticle(index).html};
    });
    if (action.startsWith('house-')) {s.modal=houseReading(Number(action.slice(6)));refresh();}
    if (action.startsWith('column-s')) {
      s.modal=transitReading(Number(action.slice(-1))-1);
      refresh();
    }
    if (action.startsWith('column-at')) void safely(async()=>{
      await engine();
      const index=Number(action.slice(-1))-1;
      s.modal={title:studyNames[index],html:window.msannAngaArticle(index).html};
    });
    if (action.startsWith('reading-')) {
      const id=action.slice(8);
      const [mm,en,fields]=readings[id];
      const values=s.result.values;
      s.modal={title:tr(mm,en),text:id==='lokadham'?'':fields.map(key=>values[key]).filter(Boolean).join('\n\n'),
        html:id==='lokadham'?values.lokadham:'',partner:id==='partner'};
      refresh();
    }
  });
  document.querySelectorAll('[data-ms-saved]').forEach(button=>button.onclick=()=>void safely(async()=>{
    const id=button.dataset.msSaved;
    const legacy=parseJson(key,[])[Number(id)];
    const payload=s.owner?s.records.find(row=>row.record_id===id)?.payload:legacy && {
      name:legacy.name,mday:legacy.day,mmonth:legacy.month,myear:legacy.year,
      day:legacy.reference?.[0],month:legacy.reference?.[1],year:legacy.reference?.[2]
    };
    if (!payload) return;
    s.name=payload.name;
    s.birth=[payload.mday,payload.mmonth,payload.myear];
    if (payload.day && payload.month && payload.year) s.reference=[payload.day,payload.month,payload.year];
    await calculate('sann',{charge:false});
  }));
  document.querySelectorAll('[data-ms-delete]').forEach(button=>button.onclick=()=>void safely(async()=>{
    const id=button.dataset.msDelete;
    if (!window.confirm(tr(
      s.owner ? 'ဒီဇာတာကို အကောင့်နဲ့ ချိတ်ထားတဲ့ စက်အားလုံးမှ ဖျက်မလား။' : 'သိမ်းထားတဲ့ ဒီဇာတာကို ဖျက်မလား။',
      s.owner ? 'Delete this chart from all devices connected to your account?' : 'Delete this saved chart?'
    ))) return;
    if (s.owner) {
      const rows=parseJson(accountKey(s.owner),[]).map(row=>row.record_id===id?{...row,deleted:true,pending:true}:row);
      store(accountKey(s.owner),rows);
      await syncSaved();
    } else store(key,parseJson(key,[]).filter((_,index)=>String(index)!==id));
  }));
}
