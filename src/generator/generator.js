import { calculateShanten, formatTiles } from '../shanten.js';

const TILE_KIND_COUNT = 34;
const HAND_SIZE = 13;
const MAX_ATTEMPTS = 4000;
const DIFFICULTY_RANGES = {
  beginner: [0, 1],
  intermediate: [2, 3],
  advanced: [3, 4, 5],
  random02: [0, 1, 2],
  random: [0, 1, 2, 3, 4, 5],
};
const KOKUSHI_TILES = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];

function randomInt(max, random) { return Math.floor(random() * max); }

/** @returns {number[]} a legal, closed 13-tile hand */
export function makeRandomHand(random = Math.random) {
  const wall = [];
  for (let tile = 0; tile < TILE_KIND_COUNT; tile++) {
    for (let copy = 0; copy < 4; copy++) wall.push(tile);
  }
  const counts = Array(TILE_KIND_COUNT).fill(0);
  for (let i = 0; i < HAND_SIZE; i++) {
    const pick = i + randomInt(wall.length - i, random);
    [wall[i], wall[pick]] = [wall[pick], wall[i]];
    counts[wall[i]]++;
  }
  return counts;
}

function enabledTypes(options) {
  return ['normal', 'chiitoitsu', 'kokushi'].filter((type) => options[type]);
}

function makeNormalReadyHand(random) {
  for (;;) {
    const counts = Array(TILE_KIND_COUNT).fill(0);
    for (let block = 0; block < 4; block++) {
      if (random() < 0.72) {
        const start = randomInt(3, random) * 9 + randomInt(7, random);
        counts[start]++; counts[start + 1]++; counts[start + 2]++;
      } else {
        const tile = randomInt(TILE_KIND_COUNT, random);
        counts[tile] += 3;
      }
    }
    counts[randomInt(TILE_KIND_COUNT, random)] += 2;
    if (counts.some((count) => count > 4)) continue;
    const tiles = counts.flatMap((count, tile) => Array(count).fill(tile));
    counts[tiles[randomInt(tiles.length, random)]]--;
    return counts;
  }
}

function makeChiitoitsuReadyHand(random) {
  const kinds = [...Array(TILE_KIND_COUNT).keys()];
  for (let i = 0; i < 7; i++) {
    const pick = i + randomInt(kinds.length - i, random);
    [kinds[i], kinds[pick]] = [kinds[pick], kinds[i]];
  }
  const counts = Array(TILE_KIND_COUNT).fill(0);
  for (let i = 0; i < 6; i++) counts[kinds[i]] = 2;
  counts[kinds[6]] = 1;
  return counts;
}

function makeReadyHand(type, random) {
  if (type === 'normal') return makeNormalReadyHand(random);
  if (type === 'chiitoitsu') return makeChiitoitsuReadyHand(random);
  const counts = Array(TILE_KIND_COUNT).fill(0);
  for (const tile of KOKUSHI_TILES) counts[tile] = 1;
  return counts;
}

function swapOneTile(input, random) {
  const counts = [...input];
  const occupied = counts.flatMap((count, tile) => count ? [tile] : []);
  const remove = occupied[randomInt(occupied.length, random)];
  let add;
  do { add = randomInt(TILE_KIND_COUNT, random); } while (add === remove || counts[add] >= 4);
  counts[remove]--; counts[add]++;
  return counts;
}

function resolveTarget(controls, random) {
  if (controls.targetShanten !== undefined && controls.targetShanten !== null && controls.targetShanten !== 'any') {
    const value = Number(controls.targetShanten);
    if (!Number.isInteger(value) || value < 0 || value > 5) throw new Error('指定シャンテン数は0〜5にしてください。');
    return value;
  }
  if (!controls.difficulty) return null;
  const range = DIFFICULTY_RANGES[controls.difficulty];
  if (!range) throw new Error('未対応の難易度です。');
  return range[randomInt(range.length, random)];
}

function makeTargetedHand(options, target, random) {
  const types = enabledTypes(options);
  if (!types.length) throw new Error('出題する形を1つ以上選んでください。');
  let counts = makeReadyHand(types[randomInt(types.length, random)], random);
  let result = calculateShanten(counts, options);
  if (target === 0) return { counts, result };

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    if (attempt > 0 && attempt % 500 === 0) {
      counts = makeReadyHand(types[randomInt(types.length, random)], random);
      result = calculateShanten(counts, options);
    }
    const candidate = swapOneTile(counts, random);
    const candidateResult = calculateShanten(candidate, options);
    if (candidateResult.value === target) return { counts: candidate, result: candidateResult };
    if (candidateResult.value >= result.value && candidateResult.value < target) {
      counts = candidate;
      result = candidateResult;
    }
  }
  throw new Error(`${target}シャンテンの問題を生成できませんでした。`);
}

/** Generate a legal, non-excluded question. */
export function generateQuestion(options, controls = {}) {
  const excludedHands = controls.excludedHands ?? new Set();
  const random = controls.random ?? Math.random;
  const target = resolveTarget(controls, random);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const generated = target === null
      ? { counts: makeRandomHand(random), result: null }
      : makeTargetedHand(options, target, random);
    const result = generated.result ?? calculateShanten(generated.counts, options);
    const hand = formatTiles(generated.counts);
    if (!excludedHands.has(hand)) return { hand, counts: generated.counts, result };
  }
  throw new Error('重複しない問題を生成できませんでした。');
}
