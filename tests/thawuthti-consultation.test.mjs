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

test('same chart maths; employment and money context personalize actual text, not the calculation',()=>{
 const r=json(run(`(()=>{
   const res=calculateFullChart(fixture),before=JSON.stringify(res);
   const job=consultationSummary(res,'work_money',{status:'seeking',question:'အလုပ်ရှာနေပါသည်',author:'ဆရာထွန်းလင်း'});
   const working=consultationSummary(res,'work_money',{status:'employed'});
   const business=consultationSummary(res,'work_money',{status:'business'});
   const f=renderFocusedReading(res,'work',{status:'seeking'});
   const full=renderSannPredictions(res,false,{}, {status:'seeking'});
   return {job,working,business,f,full,same:before===JSON.stringify(res)};
 })()`));
 assert.ok(r.same);
 assert.match(r.job,/အလုပ်သစ်ရှာနေ/);
 assert.match(r.job,/မိတ်ဆွေ/);
 assert.match(r.job,/ဆရာထွန်းလင်း/);
 assert.match(r.job,/ဝင်ငွေ/);
 assert.match(r.working,/လက်ရှိအလုပ်/);
 assert.match(r.business,/လုပ်ငန်း/);
 assert.notEqual(r.job,r.working);
 assert.match(r.f,/အလုပ်သစ်ရှာနေ/);
 assert.match(r.full,/အလုပ်သစ်ရှာနေ/);
 assert.match(r.job,/အခွင့်အလမ်း/);assert.match(r.job,/သတိပြုရန်/);assert.match(r.job,/အချိန်ကာလ/);assert.match(r.job,/လက်တွေ့လုပ်ရန်/);
});

test('question category selection works, explicit menu wins, and note/author/question are escaped',()=>{
 const result=json(run(`(()=>{
 const res=calculateFullChart(fixture);
 return {topics:consultationTopics('all','အလုပ်အကိုင်နှင့် စီးပွားရေး'),explicit:consultationTopics('travel','ငွေကြေး'),html:consultationSummary(res,'work',{question:'<img src=x onerror=alert(1)>',author:'<script>',note:'<b>note</b>'})};
 })()`));
 assert.deepEqual(result.topics,['work','money']);assert.deepEqual(result.explicit,['travel']);
 assert.doesNotMatch(result.html,/<img src=x|<script>|<b>note<\/b>/);
 assert.match(result.html,/&lt;img/);assert.match(result.html,/&lt;script&gt;/);assert.match(result.html,/&lt;b&gt;note&lt;\/b&gt;/);
});

test('different strength magnitude and flow distinctions alter prose; scores identified as weights',()=>{
 const rows=json(run(`[-8,-2,-1,0,1,3,7].map(totalStrength=>strengthMagnitudeAdvice({totalStrength,flowShort:'ဝင်/မမြဲ'}))`));
 assert.equal(new Set(rows).size,7);
 assert.match(rows[0],/၁၀၀%/);assert.match(rows[1],/၂၅%/);assert.match(rows[0],/ရေရှည်တည်မယ်လို့ မသတ်မှတ်/);
 const h=run("consultationSummary(calculateFullChart({...fixture,period:'unknown'}),'work',{})");
 assert.match(h,/မနက်ဖြစ်လျှင်/);assert.match(h,/ညနေဖြစ်လျှင်/);assert.match(h,/ဖြစ်နိုင်ခြေရာခိုင်နှုန်း မဟုတ်ပါ/);
});

test('premium and PDF rendering use same structured summary; PDF remains gated and text layer covers summary',()=>{
 assert.match(html,/function openChartBooklet[\s\S]+?if \(!requireThawuthtiAccess\('pdf'\)\) return/);
 assert.match(html,/summary\.innerHTML \+= consultationSummary\(res,selectedTopic,context\)/);
 assert.match(html,/consult-summary'\)\.innerHTML=currentState\.result\?consultationSummary\(currentState\.result,topic,context\)/);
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
