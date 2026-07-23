import { calculateShanten, formatTiles } from '../shanten.js';

const TILE_KIND_COUNT = 34;
const HAND_SIZE = 13;
const MAX_ATTEMPTS = 500;

/** @returns {number[]} a legal, closed 13-tile hand */
export function makeRandomHand(random = Math.random) {
  const wall = [];
  for (let tile = 0; tile < TILE_KIND_COUNT; tile++) {
    for (let copy = 0; copy < 4; copy++) wall.push(tile);
  }
  const counts = Array(TILE_KIND_COUNT).fill(0);
  for (let i = 0; i < HAND_SIZE; i++) {
    const pick = i + Math.floor(random() * (wall.length - i));
    [wall[i], wall[pick]] = [wall[pick], wall[i]];
    counts[wall[i]]++;
  }
  return counts;
}

/** Generate a legal, non-excluded question. */
export function generateQuestion(options, controls = {}) {
  const excludedHands = controls.excludedHands ?? new Set();
  const random = controls.random ?? Math.random;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const counts = makeRandomHand(random);
    const hand = formatTiles(counts);
    if (excludedHands.has(hand)) continue;
    return { hand, counts, result: calculateShanten(counts, options) };
  }
  throw new Error('重複しない問題を生成できませんでした。');
}
