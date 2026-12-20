import test from 'node:test';
import assert from 'node:assert/strict';
import {resultCard} from '../src/systems/muhurat.js';
import {cardButtons} from '../src/systems/muhurat-card.js';
const d={city:{cityName:'Yangon',lat:16},dateStr:'2026-12-31',timeStr:'09:30',sunRise:'06:00',nakNum:1,tithiNum:3,privateName:'private',rahuKalam:['09:00','10:00']};
test('all 22 current results use only public fields',()=>{
 for(let tab=0;tab<22;tab++){
  const card=resultCard(d,tab,'current');
  assert.ok(card.title);
  assert.deepEqual(Object.keys(card),['title','city','date','time']);
  assert.ok(!JSON.stringify(card).includes('private'));
 }
 assert.equal(cardButtons('current').match(/data-muh-card/g).length,2);
});
test('suggestion uses its own date and time',()=>{
 assert.deepEqual(resultCard(d,10,'slot-0',[{dateStr:'2027-01-15',timeStr:'09:30'}]),{title:'အိမ်သစ်တက်',city:'ရန်ကုန်မြို့',date:'၁၅ ဇန်နဝါရီ ၂၀၂၇',time:'နံနက် ၉:၃၀'});
});
test('all schedules and solar midnight rollover',()=>{
 for(const tab of [0,1]) assert.equal(resultCard(d,tab,'row-0').title,'ရာဟုကာလ');
 for(const [tab,k] of [[2,'horas'],[3,'choghadiyas'],[4,'doghatis'],[5,'rahuWeek'],[8,'lagnaRows']]){
 const row={window:['00:15','01:30']};
 if(tab===5)row.dateStr='2027-01-01';
 assert.equal(resultCard({...d,[k]:[row]},tab,'row-0').date,'၁ ဇန်နဝါရီ ၂၀၂၇');
 }
 assert.match(resultCard({...d,horas:[{window:['23:15','00:30']}]},2,'row-0').time,/နောက်နေ့/);
});
