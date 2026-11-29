import assert from 'node:assert/strict';
import test from 'node:test';
import '../public/sarodaya/rules.js';

const { calculate } = globalThis.Sarodaya;
const sample = { sound: 1, initial: 0, columns: [2, 2, 3, 3], sign: 8, degrees: 0, minutes: 0 };

function at(arcminutes) {
  return calculate({
    ...sample,
    sign: Math.floor(arcminutes / 1800),
    degrees: Math.floor(arcminutes % 1800 / 60),
    minutes: arcminutes % 60
  });
}

test('Sarodaya matches the book’s eight-vowel example', () => {
  const result = calculate(sample);
  assert.deepEqual(result.values, [1, 0, 3, 0, 4, 4, 1, 3]);
  assert.equal(result.letterSum, 10);
  assert.equal(result.yogaSum, 13);
  assert.equal(result.star, 19);
});

test('Sarodaya changes rāśi vowel at the first minute of each new navamsa group', () => {
  const boundaries = [4800, 9000, 13200, 17400];
  boundaries.forEach((boundary, index) => {
    assert.equal(at(boundary - 1).values[4], index + 1);
    assert.equal(at(boundary).values[4], (index + 2) % 5);
  });
});

test('Sarodaya groups 27 nakshatras including Revati in the first vowel', () => {
  const expected = '111111222223333344444000001';
  for (let star = 1; star <= 27; star++) {
    const first = at((star - 1) * 800);
    const last = at(star * 800 - 1);
    assert.equal(first.star, star);
    assert.equal(first.pada, 1);
    assert.equal(last.pada, 4);
    assert.equal(last.values[5], Number(expected[star - 1]));
  }
});

test('Sarodaya rejects invalid placements and letter values', () => {
  for (const invalid of [{ sign: 12 }, { degrees: 30 }, { minutes: 60 }, { columns: [] }, { columns: [0] }]) {
    assert.throws(() => calculate({ ...sample, ...invalid }), RangeError);
  }
});
