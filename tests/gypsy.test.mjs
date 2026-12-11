import test from 'node:test';
import assert from 'node:assert/strict';
import { computeGypsyChart, normalizeGypsyNumber, computeTarquinYears } from '../src/systems/gypsy.js';
import { GYPSY_READINGS } from '../src/systems/gypsy-data.js';

test('GYPSY_READINGS covers every number from 10 through 52 with Myanmar and English content', () => {
  for (let n = 10; n <= 52; n++) {
    const entry = GYPSY_READINGS[n];
    assert.ok(entry, `Missing reading for ${n}`);
    assert.ok(entry.symbolMm && entry.symbolEn, `Missing symbol for ${n}`);
    assert.ok(entry.taglineMm && entry.taglineEn, `Missing tagline for ${n}`);
    assert.ok(['good', 'mixed', 'caution'].includes(entry.tone), `Invalid tone for ${n}`);
    assert.ok(Array.isArray(entry.readingMm) && entry.readingMm.length >= 2, `Missing MM paragraphs for ${n}`);
    assert.ok(Array.isArray(entry.readingEn) && entry.readingEn.length >= 2, `Missing EN paragraphs for ${n}`);
  }
});

test('normalizeGypsyNumber applies single-digit (4..9) and overflow (53..59) rules accurately', () => {
  const expected = {
    4: 40, 5: 10, 6: 12, 7: 14, 8: 16, 9: 18,
    10: 10, 35: 35, 52: 52,
    53: 35, 54: 45, 55: 10, 56: 11, 57: 12, 58: 13, 59: 14
  };
  for (const [raw, answer] of Object.entries(expected)) {
    assert.equal(normalizeGypsyNumber(Number(raw)).answer, answer, `Failed for raw=${raw}`);
  }
});

test('computeGypsyChart matches book worked examples for before/after birthday', () => {
  // 1968-11-20 in 2007 (before birthday: age 39) -> A=3, B=9, C=12, D=20, E=23, F=35 -> 35
  const ex35 = computeGypsyChart({ day: 20, month: 11, year: 1968, targetYear: 2007, birthdayPassed: false });
  assert.equal(ex35.age, 39);
  assert.equal(ex35.A, 3);
  assert.equal(ex35.B, 9);
  assert.equal(ex35.C, 12);
  assert.equal(ex35.E, 23);
  assert.equal(ex35.rawTotal, 35);
  assert.equal(ex35.answer, 35);

  // 1945-12-30 in 2007 (before birthday: age 62) -> A=8, B=9, C=17, D=30, E=38, F=55 -> 10
  const ex10 = computeGypsyChart({ day: 30, month: 12, year: 1945, targetYear: 2007, birthdayPassed: false });
  assert.equal(ex10.rawTotal, 55);
  assert.equal(ex10.answer, 10);

  // 1972-08-31 in 2007 (before birthday: age 35) -> A=8, B=9, C=17, D=31, E=39, F=56 -> 11
  const ex11 = computeGypsyChart({ day: 31, month: 8, year: 1972, targetYear: 2007, birthdayPassed: false });
  assert.equal(ex11.rawTotal, 56);
  assert.equal(ex11.answer, 11);

  // 1974-01-31 in 2007 (after birthday: age 34) -> A=7, B=9, C=16, D=31, E=38, F=54 -> 45
  const ex45 = computeGypsyChart({ day: 31, month: 1, year: 1974, targetYear: 2007, birthdayPassed: true });
  assert.equal(ex45.rawTotal, 54);
  assert.equal(ex45.answer, 45);
});

test('computeTarquinYears reproduces the turning-point year sequences', () => {
  const y1938 = computeTarquinYears(1938, 13).map(x => x.year);
  assert.deepEqual(y1938, [1959, 1964, 1965, 1967, 1971, 1979, 1986, 1991, 1992, 1994, 1998, 2006, 2012]);

  const y1995 = computeTarquinYears(1995, 14).map(x => x.year);
  assert.deepEqual(y1995, [2019, 2020, 2022, 2026, 2034, 2041, 2046, 2047, 2049, 2053, 2061, 2068, 2073, 2074]);

  const y2000 = computeTarquinYears(2000, 10).map(x => x.year);
  assert.deepEqual(y2000, [2002, 2004, 2008, 2016, 2023, 2028, 2029, 2031, 2035, 2043]);
});
