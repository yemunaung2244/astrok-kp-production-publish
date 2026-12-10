import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lordsFor} from '../src/kp-core.js';
import {horaryReading,horaryTiming} from '../src/kp-horary-readings.js';
import {dashaTimeline} from '../src/kp-dasha.js';

const questions=JSON.parse(readFileSync(new URL('../public/horary_questions.bilingual.json',import.meta.url),'utf8'));
const names=['တနင်္ဂနွေ','တနင်္လာ','အင်္ဂါ','ဗုဒ္ဓဟူး','ကြာသပတေး','သောကြာ','စနေ','ရာဟု','ကိတ်'];
const cusps=Array.from({length:12},(_,i)=>({number:i+1,longitude:i*30,lords:lordsFor(i*30)}));
const planets=names.map((name,index)=>({name,index,longitude:index*40,house:Math.floor(index*40/30)%12+1,lords:lordsFor(index*40)}));
const chart={profile:{year:2026,month:10,day:25,tz:6.5,lat:16.84,lon:96.17,isHorary:true,question:'အလုပ်ရမလား၊ ဘယ်တော့လဲ?'},cusps,planets,utc:'2026-10-25T00:00:00.000Z'};
const options={now:Date.parse('2200-01-01'),sensitiveAt:async()=>Date.parse('2026-11-02T05:30:00Z')};
test('iOS horary catalog has a unique key and chart rule for every question',()=>{
  assert.equal(questions.length,261);
  assert.equal(new Set(questions.map(q=>q.key)).size,questions.length);
  assert.equal(new Set(questions.map(q=>q.titleMm)).size,questions.length);
  for(const q of questions){assert.ok(q.titleMm&&q.titleEn&&q.groupMm&&q.groupEn,q.key);assert.ok(q.cusp>=0&&q.cusp<=12,q.key);assert.ok(q.kind==='core'||q.kind==='oral_health'||q.support.length,q.key);}
});
test('every iOS horary question renders a prediction and chart analysis',async()=>{
  for(const q of questions){const {prediction,analysis}=await horaryReading({...chart,profile:{...chart.profile,inLawOwner:'mother'}},q,false,options);assert.ok(prediction,q.key);if(q.key==='modern_family_14'){assert.ok(['ချစ်ခဲ့ဖူးတယ်။','မချစ်ခဲ့ဖူးဘူး။'].includes(prediction));assert.equal(analysis,'');}else{assert.ok(analysis,q.key);}}
});
test('a parent-in-law sale turns the cusps from the selected owner',async()=>{
  const question=questions.find(q=>q.kind==='in_law_sale');
  await assert.rejects(horaryReading(chart,question,true,options),/owner/);
  const read=async inLawOwner=>horaryReading({...chart,profile:{...chart.profile,inLawOwner}},question,true,options);
  const mother=await read('mother'),father=await read('father');
  assert.deepEqual(mother.question.saleHouses,[12,2,7]);
  assert.deepEqual(father.question.saleHouses,[5,7,12]);
  assert.match(mother.analysis,/property is radical house 1 and the buyer is radical house 4/);
  assert.match(father.analysis,/property is radical house 6 and the buyer is radical house 9/);
  assert.equal(mother.period,null);
  assert.equal(father.period,null);
});
test('in-law sale timing needs full sale-house coverage and a ruling-planet match',async()=>{
  const now=Date.parse(chart.utc);
  const [activeDasha]=dashaTimeline(chart.planets[1].longitude,chart.utc);
  const testChart={...chart,cusps:[{...cusps[0],lords:{...cusps[0].lords,subLord:activeDasha.lord}},...cusps.slice(1)]};
  const question={kind:'in_law_sale',saleHouses:[12,2,7],support:[12,2,7],obstacle:[3,5]};
  const profiles=houses=>planets.map(planet=>({planet,levels:[houses]}));
  const config={now,calculateAt:async()=>testChart};
  assert.equal(await horaryTiming(testChart,question,profiles([12,2]),config),null);
  const window=await horaryTiming(testChart,question,profiles([12,2,7]),config);
  assert.equal(window.start,now);
  assert.ok(window.end>now);
  assert.equal(window.lords.length,3);
  assert.ok(window.horaryRulers.length>0);
  assert.ok(window.commonRulers.length>0);
  assert.ok(window.matchedLords.includes(activeDasha.lord));
});
test('in-law sale Burmese output gives decisive yes/no prediction, ၁ တန့်..၁၂ တန့် houses, and full Dasha/RP analysis',async()=>{
  const question=questions.find(q=>q.kind==='in_law_sale');
  const motherNo=await horaryReading({...chart,profile:{...chart.profile,inLawOwner:'mother'}},question,false,options);
  assert.match(motherNo.prediction,/အရောင်းမထွက်သေးပါဘူး/);
  assert.match(motherNo.analysis,/၁၀ တန့်/);
  assert.match(motherNo.analysis,/၁ တန့်/);
  assert.match(motherNo.analysis,/၄ တန့်/);
  assert.match(motherNo.analysis,/ပံ့ပိုးဘာဝများ၏ အကျိုးဆောင်မှု/);
  assert.match(motherNo.analysis,/ဒသာ၊ ဘုတ္တိ၊ အန္တရ သုံးသပ်ချက်/);
  assert.match(motherNo.analysis,/စိုးမိုးဂြိုဟ် \(Ruling Planets\) နှင့် ဒသာဆက်စပ်မှု/);
  assert.doesNotMatch(motherNo.analysis,/မူလဘာဝ \d+/);
});
test('special iOS completion questions retain exact date and AM/PM answer shape',async()=>{
  for(const key of ['modern_technology_11','modern_home_12']){const q=questions.find(x=>x.key===key),answer=await horaryReading(chart,q,false,options);assert.match(answer.prediction,/02\.11\.2026/);assert.match(answer.prediction,/12:00 PM/);}
});
