import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderD1Readings, toAstrologerVoice } from '../src/systems/vargas.js';

const planets = ['တနင်္ဂနွေ', 'တနင်္လာ', 'အင်္ဂါ', 'ဗုဒ္ဓဟူး', 'ကြာသပတေး', 'သောကြာ', 'စနေ', 'ရာဟု', 'ကိတ်'];
const chart = (ascendant, longitudes) => ({
  cusps: [{ longitude: ascendant }],
  planets: planets.map((name, index) => ({ name, longitude: longitudes[index] }))
});

test('D1 distinguishes planet readings even when the planets share a house', () => {
  const html = renderD1Readings(chart(0, [5, 5, 5, 5, 5, 5, 5, 5, 185]), false, '<b>ဇာတာရှင်</b>');
  assert.match(html, /&lt;b&gt;ဇာတာရှင်&lt;\/b&gt; ရဲ့ ရာသီစက် ကိုယ်ပိုင်အဟော/);
  for (const name of planets) {
    assert.ok(html.includes(`<h4>${name === 'တနင်္လာ' ? 'တနင်္လာဂြိုဟ်' : name}</h4>`), name);
  }
  const readings = Array.from(html.matchAll(/<p>([^<]+)<\/p>/g), match => match[1].trim());
  assert.ok(readings.length >= 12);
  assert.equal(new Set(readings).size, readings.length);
});

test('D1 derives sign, house and dignity from the chart and avoids repeated sentences', () => {
  const longitudes = [5, 62, 275, 157, 100, 55, 196, 90, 270];
  const html = renderD1Readings(chart(30, longitudes), false);
  assert.match(html, /မေထုန်ရာသီ · ၂ တန့်ဘာဝ/);
  assert.match(html, /မိဿ · ၁၂ တန့်ဘာဝ · ဥစ်အိမ်/);
  for (let ascendant = 0; ascendant < 360; ascendant += 30) {
    const rendered = renderD1Readings(chart(ascendant, longitudes), false);
    const sentences = Array.from(rendered.matchAll(/<p>([^<]+)<\/p>/g), match => match[1])
      .flatMap(paragraph => paragraph.split('။'))
      .map(sentence => sentence.trim())
      .filter(Boolean);
    assert.ok(sentences.length >= 12);
    assert.equal(new Set(sentences).size, sentences.length);
  }
});

test('Varga narration replaces house ordinals with Burmese numbers', () => {
  const reading = toAstrologerVoice('နဝမဘာဝနဲ့ ဧကာဒသမ တန့်ဘာဝ အားကောင်းသည်။');
  assert.match(reading, /၉ တန့်ဘာဝနဲ့ ၁၁ တန့်ဘာဝ/);
  assert.doesNotMatch(reading, /နဝမ|ဧကာဒသမ/);
});
