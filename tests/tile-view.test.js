import test from 'node:test';
import assert from 'node:assert/strict';
import { countsToTileCodes, groupToTileCodes, buildDiagramSlots } from '../src/ui/tile-view.js';

test('tile counts become sorted renderer codes', () => {
  const counts = Array(34).fill(0);
  counts[0] = 2; counts[9] = 1; counts[33] = 3;
  assert.deepEqual(countsToTileCodes(counts), ['1m', '1m', '1p', '7z', '7z', '7z']);
});

test('teacher group strings become tile code arrays', () => {
  assert.deepEqual(groupToTileCodes('1m 2m 3m'), ['1m', '2m', '3m']);
  assert.deepEqual(groupToTileCodes(''), []);
});

test('normal diagram always has four body slots and one head slot', () => {
  const slots = buildDiagramSlots({
    type: 'normal',
    completeBlocks: ['1m 2m 3m', '7z 7z 7z'],
    incompleteBlocks: ['4p 5p'],
    headCandidates: ['2s 2s'],
  });
  assert.equal(slots.length, 5);
  assert.deepEqual(slots.map((slot) => slot.tone), ['complete', 'complete', 'incomplete', 'missing', 'head']);
  assert.deepEqual(slots[4].tiles, ['2s', '2s']);
});

test('seven pairs diagram fills missing pair slots', () => {
  const slots = buildDiagramSlots({
    type: 'chiitoitsu',
    completeBlocks: ['1m', '2m', '3m', '4m', '5m', '6m'],
    incompleteBlocks: [],
    headCandidates: [],
  });
  assert.equal(slots.length, 7);
  assert.equal(slots.at(-1).tone, 'missing');
});
