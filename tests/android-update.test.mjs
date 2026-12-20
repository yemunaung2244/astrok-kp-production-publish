import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareUpdate,resumeUpdate} from '../src/offline/android-update.js';
import {snapshotMuhurat,restoreMuhurat} from '../src/systems/muhurat.js';
const store=new Map();
globalThis.sessionStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
globalThis.location={pathname:'/assets/old/index.html',hash:'#home'};
const elements={date:{value:'2027-01-15'},time:{value:'09:30'}};
globalThis.document={querySelector:q=>q==='#muhurat-form'?{elements}:null};
test('verified release resumes same Muhurat tab and city, once',()=>{
 const selection={date:'2027-01-15',time:'09:30',tab:10,city:{cityName:'Yangon',lat:16,lon:96,tz:6.5}};
 assert.ok(restoreMuhurat(selection));
 assert.ok(prepareUpdate({screen:'muhurat'},snapshotMuhurat));
 location.pathname='/assets/new/index.html';
 assert.equal(resumeUpdate(restoreMuhurat),'muhurat');
 assert.deepEqual(snapshotMuhurat(),selection);
 assert.equal(resumeUpdate(restoreMuhurat),undefined);
 elements.date.value='2027-01-16';
 assert.equal(prepareUpdate({screen:'muhurat'},snapshotMuhurat),false);
});
test('defer for edits, key redemption, payment and active work',()=>{
 for(const screen of ['entry','key','wallet','calculating','result','tarot'])assert.equal(prepareUpdate({screen}),false);
 for(const key of ['unlockBusy','unlockOpen','ebookBusy','horaryBusy'])assert.equal(prepareUpdate({screen:'home',[key]:true}),false);
 assert.equal(prepareUpdate({screen:'home'}),true);
 assert.equal(prepareUpdate({screen:'plans'}),true);
 assert.equal(resumeUpdate(),undefined);
});
