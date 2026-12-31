import test from 'node:test'
import assert from 'node:assert/strict'
import {shareChart} from '../src/community.js'
test('sharing excludes birth and identity information across four systems',()=>{
 const result={name:'PrivateName',phone:'PrivatePhone',birth:'PrivateDOB',city:'PrivateCity',gg:'၁',cc:'PrivateName',planets:[{name:'တနင်္လာ',longitude:35.12345},{name:'PrivateName',longitude:25}]}
 for(const k of ['kp','vargas','trisakka','msann']){
 const html=decodeURIComponent(shareChart(k,false))
 assert.doesNotMatch(html,/Private|35\.12345/)
 assert.ok(html.includes(`data-discuss="${k}"`))
 }
})
import {community} from '../src/community.js'
test('both locales contain the join link and twelve verified topics',()=>{
 for(const en of [true,false]){
 const page=community(en)
 assert.match(page,/https:\/\/t\.me\/\+/)
 assert.deepEqual([...page.split("<article>").slice(1).join("").matchAll(/t\.me\/c\/5788078621\/(\d+)/g)].map(m=>Number(m[1])),Array.from({length:12},(_,i)=>i+2))
 }
})
import {matchesTopic} from '../src/community.js'
test('topics can be filtered in either language and cleared',()=>{
 const find=q=>Array.from({length:12},(_,i)=>i).filter(i=>matchesTopic(i,q))
 assert.deepEqual(find(' KP '),[0])
 assert.deepEqual(find('msann'),[1])
 assert.deepEqual(find('ဆန်း'),[1])
 assert.deepEqual(find('unlisted'),[])
 assert.equal(find('').length,12)
})

import {communityCard,chartPayload} from '../src/community.js'
test('home and introduction link to the actual group and topic directory',()=>{
 for(const en of [true,false]){
  for(const intro of [true,false]){
   const html=communityCard(en,intro)
   assert.match(html,/data-open-system="community"/)
   assert.match(html,/https:\/\/t.me\/\+/)
   assert.equal(html.includes('data-later'),intro)
   assert.equal(html.includes('<dialog'),intro)
  }
 }
})
test('optional question accompanies original file without adding profile fields',()=>{
 const file={name:'AstroK-kp.jpg'}
 assert.deepEqual(chartPayload(file,'   '),{files:[file]})
 assert.deepEqual(chartPayload(file,'  ဘယ်လိုဖတ်မလဲ။  '),{files:[file],text:'ဘယ်လိုဖတ်မလဲ။'})
})

test('Sunday contest links to the bot and explains prizes in both languages',()=>{
 for(const en of [true,false]){
 const html=community(en)
 assert.match(html,/AstroKpro_bot\?start=quiz/)
 assert.match(html,/5,000 MMK/)
 assert.match(html,/3,000 MMK/)
 assert.match(html,en?/60 points/:/၆၀ မှတ်/)
 }
})
