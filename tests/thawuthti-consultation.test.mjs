import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read = p => fs.readFileSync(new URL(p,import.meta.url),'utf8');
const html=read('../public/thawuthti-sann/index.html');
const source=[...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)].find(m=>!m[1].includes('src='))[2].split('    (function init() {')[0];
function vmContext(){
  const c=vm.createContext({console,Intl,Date,Math,Set,Map,TextEncoder,URL,document:{addEventListener(){}},window:{addEventListener(){}}});
  vm.runInContext(source,c); return c;
}
const fixed={name:'မောင်စမ်းသပ်',gender:'male',marital:'single',period:'am',birthDate:'1996-05-15',pamanaPeriod:'',birthME:1358,weekday:4,kozaME:1388,age:31};
function run(code,vars={}){
  const c=vmContext();Object.assign(c,{fixture:fixed,...vars});return vm.runInContext(code,c);
}
const json=x=>JSON.parse(JSON.stringify(x));

test('unknown Wednesday time retains both exact AM and PM/Rahu charts without changing the saved input',()=>{
 const results=json(run(`(()=>{
  const input={...fixture,period:'unknown'};
  const result=calculateFullChart(input);
  const alt=calculateFullChart(input,'pm');
  return {input:result.input,branches:result.birthTimeVariants,
   am:calculateFullChart({...fixture,weekday:4,period:'am'}),
   pm:calculateFullChart({...fixture,weekday:8,period:'pm'}),
   displayed:[result.displayedBirthPeriod,alt.displayedBirthPeriod],
   selected:[result.birthDay,alt.birthDay],saved:chartBackupInput(input),
   summary:renderBirthTimeComparison(result,true)};
 })()`));
 assert.equal(results.input.period,'unknown');
 assert.deepEqual(results.branches,[results.am,results.pm]);
 assert.deepEqual(results.displayed,['am','pm']);
 assert.deepEqual(results.selected,[4,8]);
 assert.equal(results.saved.period,'unknown');
 assert.match(results.summary,/မွေးချိန် မသိပါ/);
 assert.match(results.summary,/ညနေဖြစ်လျှင်/);
 assert.match(results.summary,/selectBirthVariant/);
});

test('non-Wednesday unknown time preserves the selected weekday in both variants',()=>{
 const rows=json(run(`calculateFullChart({...fixture,weekday:2,period:'unknown'}).birthTimeVariants.map(r=>[r.birthDay,r.input.period])`));
 assert.deepEqual(rows,[[2,'am'],[2,'pm']]);
 assert.equal(run("chartBackupInput({...fixture,period:'invalid'})"),null);
 assert.equal(run("chartBackupInput(fixture).period"),'am');
});

test('Dasa keeps 8 exact periods; reports a named unassigned leap transition and active birthday boundary',()=>{
 const r=json(run(`(()=>{
  const input={...fixture,birthDate:'1995-07-24'};
  const at=(iso)=>{const now=new Date(iso), q={...input,kozaME:calendarDate(yangonCivilDate(now)).year}, p=calculateAnnualDasa(q,1,now), g=annualDasaTransition(q,p,now);return {periods:p,transition:g,html:renderAnnualDasa(q,1,now)}};
  return [at('2028-07-22T23:59:00+06:30'),at('2028-07-23T00:00:00+06:30'),at('2028-07-23T23:59:00+06:30'),at('2028-07-24T00:00:00+06:30'),at('2029-07-23T00:00:00+06:30')];
 })()`));
 for(const sample of r) {assert.equal(sample.periods.length,8);assert.ok(sample.periods.every(p=>p.until-p.from===(45*24+15)*3600000));}
 assert.ok(r[0].periods[7].active);
 assert.equal(r[1].periods.filter(p=>p.active).length,0);
 assert.equal(r[1].transition.active,true);assert.equal(r[1].transition.until-r[1].transition.from,86400000);
 assert.equal(r[2].transition.active,true);
 assert.match(r[1].html,/dasa-transition" aria-current="true"/);
 assert.ok(r[3].periods[0].active);
 assert.ok(r[4].periods[7].active);assert.equal(r[4].transition,null);
});

test('February 29 birthday convention preserved across common-year cycle',()=>{
 const v=json(run(`(()=>{
  const data={...fixture,birthDate:'2000-02-29'};
  const now=new Date('2025-02-28T23:59:00+06:30');
  const q={...data,kozaME:calendarDate(yangonCivilDate(now)).year};
  const p=calculateAnnualDasa(q,1,now);const g=annualDasaTransition(q,p,now);
  const after=new Date('2025-03-01T00:00:00+06:30');
  return {gap:g, active:calculateAnnualDasa(q,1,after).filter(p=>p.active).map(p=>p.planet)};
 })()`));
 assert.equal(v.gap.active,true);
 assert.deepEqual(v.active,[1]);
});

test('annual speech uses natal and annual chart rows and does not mutate the chart',()=>{
 const result=json(run(`(()=>{
  const res=calculateFullChart(fixture), before=JSON.stringify(res);
  const all=consultationSummary(res,'all',new Date('2027-01-01T00:00:00+06:30'));
  const pair=consultationSummary(res,'work_money');
  const work=focusRows(res,'work');
  const texts=[-6,-1,0,1,6].map(totalStrength=>{
    work.annual.totalStrength=totalStrength;
    return annualSpeechForTopic(res,'work');
  });
  return {all,pair,texts,original:before,after:JSON.stringify(calculateFullChart(fixture))};
 })()`));
 assert.equal(result.original,result.after);
 assert.match(result.all,/မိတ်ဆွေရေ/);
 assert.match(result.all,/တစ်နှစ်စာ အဓိကအဟော/);
 for(const title of ['အလုပ်အကိုင်','ငွေကြေး','ပညာရေး','အချစ်ရေးနှင့် မိသားစု','ခရီးသွားလာရေး']) assert.ok(result.all.includes('<h4>'+title+'</h4>'));
 assert.match(result.pair,/<h4>အလုပ်အကိုင်<\/h4>/);
 assert.match(result.pair,/<h4>ငွေကြေး<\/h4>/);
 assert.doesNotMatch(result.pair,/<h4>ပညာရေး<\/h4>/);
 assert.doesNotMatch(result.all,/<ul>|<li>|အခွင့်အလမ်း။<|သတိပြုရန်။<|လက်တွေ့လုပ်ရန်။<|[၀-၉]+%|မောင်ရင်/);
 assert.match(result.texts[0],/အားစိုက်ရပါမယ်/);
 assert.match(result.texts[2],/ပြတ်ပြတ်သားသား မညွှန်/);
 assert.match(result.texts[4],/အခွင့်အရေး/);
 assert.notEqual(result.texts[3],result.texts[4]);
});

test('consultation form is gone and explicit topic selection is preserved',()=>{
 assert.doesNotMatch(html,/ဇာတာရှင်၏ လက်ရှိအခြေအနေနှင့် မေးခွန်း|id="consult-(status|question|author|note)"|class="consult-context"/);
 const cases=json(run(`[consultationTopics('all'),consultationTopics('work_money'),consultationTopics('travel'),consultationTopics('bad')]`));
 assert.deepEqual(cases[0],['work','money','study','relationships','travel']);
 assert.deepEqual(cases[1],['work','money']);
 assert.deepEqual(cases[2],['travel']);
 assert.deepEqual(cases[3],cases[0]);
 assert.match(html,/<details id="pred-focus-result"[^>]*>/);
 assert.match(html,/panel\.open = false/);
 assert.match(html,/<section id="booklet-preview" data-vault-only[\s\S]*?id="booklet-author-input"[\s\S]*?id="booklet-note-input"/);
 assert.match(html,/function applyBookletPersonal\(\) \{[\s\S]*?requireThawuthtiAccess\('pdf'\)/);
 assert.match(html,/paragraph\.textContent=addedNote/);

});

test('unknown time reads two branches when they differ, and the annual prose does not expose scores',()=>{
 const rows=json(run(`[-8,-2,-1,0,1,3,7].map(totalStrength=>strengthMagnitudeAdvice({totalStrength,flowShort:'ဝင်/မမြဲ'}))`));
 assert.equal(new Set(rows).size,7);
 assert.match(rows[0],/၁၀၀%/);
 assert.match(rows[1],/၂၅%/);
 const h=run("consultationSummary(calculateFullChart({...fixture,period:'unknown'}),'work')");
 assert.match(h,/မွေးချိန်အတိအကျ မသိ/);
 assert.match(h,/မနက်မွေးဖြစ်လျှင်/);
 assert.match(h,/ညနေမွေးဖြစ်လျှင်/);
 assert.doesNotMatch(h,/[၀-၉]+%|<ul>|<li>/);
 assert.match(h,/လက်ရှိ ဒသာကာလ/);
});

test('premium and PDF rendering use same structured summary; PDF remains gated and text layer covers summary',()=>{
 assert.match(html,/function openChartBooklet[\s\S]+?if \(!requireThawuthtiAccess\('pdf'\)\) return/);
 assert.match(html,/summary\.innerHTML \+= consultationSummary\(res,selectedTopic\)/);
 assert.match(html,/consult-summary'\)\.innerHTML=currentState\.result\?consultationSummary\(currentState\.result,topic\)/);
 assert.match(html,/function saveCurrentChart[\s\S]+?input: inp/);
 assert.doesNotMatch(html,/localStorage\.setItem\([^\n]*consult/i);
 assert.match(read('../public/thawuthti-sann/pdf-export.js'),/VECTOR_BLOCK[^;]+\.consult-summary p/);
});

test('contextual advice preserves an applicable Pamana temporary or lasting interpretation',()=>{
 const row=json(run(`(()=>{
  const res=calculateFullChart({...fixture,weekday:8,period:'pm'});
  const work=focusRows(res,'work').annual;
  return {key:pamanaNarrativeKey(work,res.input.pamanaPeriod),text:contextualReading(res,work,'work',{status:'seeking'}),event:eventWithPamana(work,res.input.pamanaPeriod,'work')};
 })()`));
 assert.equal(row.key,'inThenOut');
 assert.ok(row.event);
 assert.match(row.text,/အလုပ်သစ်ရှာနေ/);
 assert.match(row.text,/ကာလပမာဏ.*ယာယီ/);
 assert.doesNotMatch(row.text,/မူလအလုပ်ကို ပြန်ဆက်/);
});

test('typed birth and reference dates accept Myanmar/ASCII digits and validate real Gregorian dates',()=>{
 const cases=json(run(`[
   parseTypedDate('၇','၁၂','၂၀၀၈'),parseTypedDate('7','12','2008'),
   parseTypedDate('29','2','2024'),parseTypedDate('29','2','2023'),
   parseTypedDate('31','4','2026'),parseTypedDate('0','12','2026'),
   parseTypedDate('08','12','26'),parseTypedDate('7x','12','2008')
 ]`));
 assert.deepEqual(cases,['2008-12-07','2008-12-07','2024-02-29','','','','','']);
 assert.match(html,/<details id="birth-extra"[^>]*>/);
 assert.doesNotMatch(html,/<details id="birth-extra"[^>]*\bopen\b/);
 for (const key of ['me','weekday','koza','age']) assert.match(html,new RegExp('id="in-'+key+'" type="hidden"'));
 for (const kind of ['birth','koza']) for (const part of ['day','month','year']) assert.match(html,new RegExp('id="'+kind+'-'+part+'"[^>]*type="text"[^>]*inputmode="numeric"'));
});

test('selected reference dates drive birthday-based age, Myanmar year and Dasa with no time invented',()=>{
 const vals=json(run(`(()=> {
  const date='2008-12-07';
  const now=new Date('2026-12-30T16:00:00Z');
  const cases=['2026-12-06','2026-12-07','2027-04-16','2027-04-18'].map(kozaDate=>{
    const kozaME=calendarDate(kozaDate).year;
    const input={...fixture,birthDate:date,kozaDate,kozaME};
    const result=annualDasaReference(input,now);
    return {kozaDate,kozaME,age:runningAgeForChartYear(date,kozaME,kozaDate),ref:new Date(result.reference).toISOString(),start:new Date(result.start).toISOString()};
  });
  return cases;
 })()`));
 assert.deepEqual(vals.slice(0,2).map(v=>v.age),[18,19]);
 assert.deepEqual(vals.slice(0,2).map(v=>v.start),['2025-12-07T00:00:00.000Z','2026-12-07T00:00:00.000Z']);
 assert.ok(vals.every(v=>v.ref.startsWith(v.kozaDate+'T00:00')));
 assert.equal(vals[2].kozaME+1,vals[3].kozaME);
 assert.deepEqual(vals.slice(2).map(v=>v.age),[19,19]);
});

test('form sync and submit use typed dates; wrong dates error; defaults are collapsed and safe',()=>{
 const result=json(run(`(()=> {
   const nodes=new Map();
   document.getElementById=id=>{if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',checked:false,classList:{toggle(){},add(){},remove(){}}});return nodes.get(id)};
   window.scrollTo=()=>{};
   let captured=null;
   showCalculatedChart=input=>{captured=input};
   writeDateParts('birth','2008-12-07');
   writeDateParts('koza','2026-12-06');currentState.kozaDateAuto=false;
   document.getElementById('in-name').value='မစမ်းသပ်';
   syncFromGregorianDate();handleCalculate();
   const first=captured;captured=null;
   document.getElementById('koza-day').value='၇';onTypedDate('koza');handleCalculate();
   const second=captured;captured=null;
   document.getElementById('koza-month').value='13';onTypedDate('koza');handleCalculate();
   const invalid=document.getElementById('calc-input-error').textContent;
   return {first,second,invalid,captured};
 })()`));
 assert.equal(result.first.age,18);assert.equal(result.second.age,19);
 assert.equal(result.second.kozaDate,'2026-12-07');
 assert.equal(result.second.period,'unknown');
 assert.equal(result.first.birthME,result.second.birthME);
 assert.equal(result.captured,null);assert.ok(result.invalid);
});

test('backup preserves selected reference date while accepting previous saved input without a date',()=>{
 assert.equal(run("chartBackupInput({...fixture,kozaDate:'2026-12-07'}).kozaDate"),'2026-12-07');
 assert.equal(run("chartBackupInput({...fixture,kozaDate:'2026-02-30'})"),null);
 assert.equal(run("chartBackupInput({...fixture,kozaDate:'1995-12-07'})"),null);
 assert.equal(run("Object.hasOwn(chartBackupInput(fixture),'kozaDate')"),false);
 const shifts=json(run(`['2026-04-16','2026-04-17','2028-02-29','2026-12-30'].map(d=>{
   const target=calendarDate(d).year+1, shifted=shiftReferenceDate(d,1,target);
   return {target,shifted,year:calendarDate(shifted).year};
 })`));
 assert.ok(shifts.every(v=>v.target===v.year));
 assert.equal(shifts[2].shifted,'2029-02-28');
 assert.equal(shifts[3].shifted,'2027-12-30');
});
