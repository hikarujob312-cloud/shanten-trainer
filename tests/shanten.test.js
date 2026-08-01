import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTiles, formatTiles, normalShanten, chiitoitsuShanten, kokushiShanten, calculateShanten, findWinningTiles } from '../src/shanten.js';

const c = parseTiles;

test('parse and format notation', () => {
  const hand = c('123m405p77z');
  assert.equal(hand.reduce((a,b) => a+b, 0), 8);
  assert.equal(formatTiles(hand), '123m455p77z');
});

test('normal complete hand is -1', () => {
  assert.equal(normalShanten(c('123m123p123s11122z')), -1);
});

test('normal tenpai is 0', () => {
  assert.equal(normalShanten(c('123m123p123s1112z')), 0);
});

test('normal one-shanten example', () => {
  assert.equal(normalShanten(c('123m456p789s1123z')), 1);
});

test('seven pairs complete and tenpai', () => {
  assert.equal(chiitoitsuShanten(c('1122m3344p5566s77z')), -1);
  assert.equal(chiitoitsuShanten(c('1122m3344p5566s7z')), 0);
});

test('seven pairs duplicate kinds rule', () => {
  assert.equal(chiitoitsuShanten(c('1111m2233p4455s6z')), 2);
});

test('thirteen orphans complete and tenpai', () => {
  assert.equal(kokushiShanten(c('19m19p19s12345677z')), -1);
  assert.equal(kokushiShanten(c('19m19p19s1234567z')), 0);
});

test('winning tiles are found for normal, seven-pairs, and thirteen-orphans tenpai', () => {
  assert.deepEqual(findWinningTiles(c('123m123p123s1112z'), { normal: true }), [28]);
  assert.deepEqual(findWinningTiles(c('1122m3344p5566s7z'), { chiitoitsu: true }), [33]);
  assert.deepEqual(
    findWinningTiles(c('19m19p19s1234567z'), { kokushi: true }),
    [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33],
  );
});

test('winning tiles are empty when the hand is not tenpai', () => {
  assert.deepEqual(findWinningTiles(c('123m456p789s1123z'), { normal: true }), []);
});

test('calculate chooses enabled minimum', () => {
  const result = calculateShanten(c('1122m3344p5566s7z'), { normal: true, chiitoitsu: true, kokushi: true });
  assert.deepEqual(result, { type: 'chiitoitsu', value: 0 });
});

test('invalid fifth copy is rejected', () => {
  assert.throws(() => c('11111m'));
});

test('thirteen-sided kokushi wait is zero shanten', () => {
  assert.equal(kokushiShanten(c('19m19p19s1234567z')), 0);
});

test('seven pairs requires seven distinct tile kinds', () => {
  assert.equal(chiitoitsuShanten(c('1111m2222p3333s4z')), 6);
});

test('open hands only use the normal shape', () => {
  const result = calculateShanten(c('123m456p77s'), {
    normal: true,
    chiitoitsu: true,
    kokushi: true,
    openMelds: 2,
  });
  assert.deepEqual(result, { type: 'normal', value: -1 });
});

test('disabled hand types are not considered', () => {
  const hand = c('1122m3344p5566s7z');
  assert.equal(calculateShanten(hand, { normal: true }).type, 'normal');
  assert.throws(() => calculateShanten(hand, {
    normal: false,
    chiitoitsu: false,
    kokushi: false,
  }));
});

test('invalid count arrays and open meld counts are rejected', () => {
  assert.throws(() => normalShanten(Array(33).fill(0)));
  assert.throws(() => normalShanten(Array(34).fill(0), 5));
  assert.throws(() => normalShanten([...Array(33).fill(0), 1.5]));
});
