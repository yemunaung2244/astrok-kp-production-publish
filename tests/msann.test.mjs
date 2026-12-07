import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {westernJulian,myanmarDate,fromMyanmar,monthOptions,thingyan} from '../src/systems/msann-calendar.js';
import {renderMSannResult} from '../src/systems/msann-result.js';

test('Android-derived Myanmar calendar dates and historical calendar cutover', () => {
  const cases = [
    [2026,12,1,1388,8,0,2,7,2],
    [2024,4,28,1386,1,0,2,5,0]
  ];
  for (const [y,m,d,...expected] of cases) {
    const result=myanmarDate(westernJulian(y,m,d));
    assert.deepEqual([result.year,result.month,result.late,result.phase,result.day,result.type],expected);
    assert.deepEqual(fromMyanmar(result.year,result.month+12*result.late,result.phase,result.day),[y,m,d]);
  }
  assert.equal(westernJulian(1752,9,14)-westernJulian(1752,9,2),1);
  assert.equal(monthOptions(1385).find(([id])=>id===4)?.[1],'ဒုဝါဆို');
  assert.equal(thingyan(1388).at(-1)[1],'17-Apr-2026');
});

test('bundled Android rules produce result fields for Sann, seven Anga columns and Kala options', () => {
  const functions = runInNewContext(readFileSync(new URL('../public/engines/MSannAndroidRules.js',import.meta.url),'utf8') +
    '\n({msannSann,msannAnga,msannKala,msannAngaArticle,msannPartner})');
  const s=functions.msannSann([1990,1,1,1],[2026,12,4],37,11,20,5);
  for (const field of ['aa','a5','an1','ai7','pr7','ahta','lokadham','remainderReading','natalReading','threeTierReading','dasa8']) assert.ok(s[field],field);
  const a=functions.msannAnga(5,11,20);
  for (const field of ['g','gg','ggg','aa7','s7','a7','b7']) assert.ok(a[field],field);
  assert.ok(functions.msannKala(5,11,20,false,1).textview2);
  assert.notEqual(functions.msannKala(5,11,20,false,1).chart,functions.msannKala(5,11,20,true,1).chart);
  assert.ok(functions.msannAngaArticle(6).html);
  assert.ok(functions.msannPartner(s.aa,1).reading);
});

test('M-Sann result renders compact single-row Mahabote and Name charts fitting screen width', () => {
  const functions = runInNewContext(readFileSync(new URL('../public/engines/MSannAndroidRules.js',import.meta.url),'utf8') +
    '\n({msannSann})');
  const values = functions.msannSann([1990,1,1,1],[2026,12,7],37,11,20,1);
  const days = ['တနင်္ဂနွေ','တနင်္လာ','အင်္ဂါ','ဗုဒ္ဓဟူး','ကြာသပတေး','သောကြာ','စနေ'];
  const html = renderMSannResult({
    name: 'မောင်အောင်',
    birth: [1990,1,1,1],
    reference: [2026,12,7,1],
    age: [36,11,6],
    at: new Date('2026-12-07T11:20:00Z'),
    values
  }, mm => mm, days);

  for (const title of ['မူလမဟာဘုတ်','ကောဇာမဟာဘုတ်','အသက်မဟာဘုတ်','နာမက္ခရတိုင်']) {
    assert.ok(html.includes(`<figcaption>${title}</figcaption>`), title);
  }
  assert.ok(html.includes('class="msann-name-pillar"'));
  assert.ok(html.includes('class="msann-name-top"'));
  assert.ok(!html.includes('msann-mb-blank'));

  const css = readFileSync(new URL('../src/systems/systems.css',import.meta.url),'utf8');
  assert.match(css, /\.msann-squares\{[^}]*grid-template-columns:3fr 3fr 3fr 2\.15fr/);
  assert.match(css, /\.msann-mb-card table\{[^}]*min-width:0!important/);
});
