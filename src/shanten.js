const TERMINAL_HONOR_INDICES = [0,8,9,17,18,26,27,28,29,30,31,32,33];

export function parseTiles(text) {
  const counts = Array(34).fill(0);
  const compact = text.replace(/\s+/g, '');
  let digits = '';
  for (const ch of compact) {
    if (/\d/.test(ch)) {
      digits += ch;
      continue;
    }
    if (!'mpsz'.includes(ch) || digits.length === 0) {
      throw new Error(`Invalid tile notation near: ${ch}`);
    }
    for (const d of digits) {
      let n = Number(d);
      if (n === 0 && ch !== 'z') n = 5;
      const max = ch === 'z' ? 7 : 9;
      if (n < 1 || n > max) throw new Error(`Invalid tile: ${d}${ch}`);
      const base = ch === 'm' ? 0 : ch === 'p' ? 9 : ch === 's' ? 18 : 27;
      const index = base + n - 1;
      counts[index] += 1;
      if (counts[index] > 4) throw new Error(`Too many copies of ${d}${ch}`);
    }
    digits = '';
  }
  if (digits) throw new Error('Tile suit is missing.');
  return counts;
}

export function formatTiles(counts) {
  const groups = [
    [0, 9, 'm'], [9, 18, 'p'], [18, 27, 's'], [27, 34, 'z']
  ];
  return groups.map(([start, end, suit]) => {
    let digits = '';
    for (let i = start; i < end; i++) digits += String(i - start + 1).repeat(counts[i] || 0);
    return digits ? digits + suit : '';
  }).join('');
}

export function normalShanten(input, openMelds = 0) {
  const counts = [...input];
  validateCounts(counts, openMelds);
  let best = 8;
  const memo = new Map();

  function dfs(index, melds, taatsu, pair) {
    while (index < 34 && counts[index] === 0) index++;
    const cappedTaatsu = Math.min(taatsu, 4 - openMelds - melds);
    best = Math.min(best, 8 - 2 * (openMelds + melds) - cappedTaatsu - pair);
    if (index >= 34) return;

    const key = `${counts.join('')}:${index}:${melds}:${taatsu}:${pair}`;
    const prev = memo.get(key);
    if (prev !== undefined && prev <= best) return;
    memo.set(key, best);

    // Complete meld: triplet
    if (counts[index] >= 3) {
      counts[index] -= 3;
      dfs(index, melds + 1, taatsu, pair);
      counts[index] += 3;
    }

    // Complete meld: sequence
    if (index < 27 && index % 9 <= 6 && counts[index + 1] > 0 && counts[index + 2] > 0) {
      counts[index]--; counts[index + 1]--; counts[index + 2]--;
      dfs(index, melds + 1, taatsu, pair);
      counts[index]++; counts[index + 1]++; counts[index + 2]++;
    }

    // Head
    if (!pair && counts[index] >= 2) {
      counts[index] -= 2;
      dfs(index, melds, taatsu, 1);
      counts[index] += 2;
    }

    // Incomplete set: pair
    if (counts[index] >= 2) {
      counts[index] -= 2;
      dfs(index, melds, taatsu + 1, pair);
      counts[index] += 2;
    }

    // Incomplete set: adjacent / gapped
    if (index < 27) {
      const rank = index % 9;
      if (rank <= 7 && counts[index + 1] > 0) {
        counts[index]--; counts[index + 1]--;
        dfs(index, melds, taatsu + 1, pair);
        counts[index]++; counts[index + 1]++;
      }
      if (rank <= 6 && counts[index + 2] > 0) {
        counts[index]--; counts[index + 2]--;
        dfs(index, melds, taatsu + 1, pair);
        counts[index]++; counts[index + 2]++;
      }
    }

    // Treat one tile as isolated.
    counts[index]--;
    dfs(index, melds, taatsu, pair);
    counts[index]++;
  }

  dfs(0, 0, 0, 0);
  return best;
}

export function chiitoitsuShanten(input) {
  validateCounts(input, 0);
  let pairs = 0;
  let unique = 0;
  for (const n of input) {
    if (n > 0) unique++;
    if (n >= 2) pairs++;
  }
  return 6 - pairs + Math.max(0, 7 - unique);
}

export function kokushiShanten(input) {
  validateCounts(input, 0);
  let unique = 0;
  let pair = 0;
  for (const i of TERMINAL_HONOR_INDICES) {
    if (input[i] > 0) unique++;
    if (input[i] >= 2) pair = 1;
  }
  return 13 - unique - pair;
}

export function calculateShanten(input, options = {}) {
  const { normal = true, chiitoitsu = false, kokushi = false, openMelds = 0 } = options;
  const values = [];
  if (normal) values.push({ type: 'normal', value: normalShanten(input, openMelds) });
  if (chiitoitsu && openMelds === 0) values.push({ type: 'chiitoitsu', value: chiitoitsuShanten(input) });
  if (kokushi && openMelds === 0) values.push({ type: 'kokushi', value: kokushiShanten(input) });
  if (!values.length) throw new Error('At least one hand type must be enabled.');
  return values.reduce((a, b) => b.value < a.value ? b : a);
}

export function findWinningTiles(input, options = {}) {
  validateCounts(input, options.openMelds ?? 0);
  if (calculateShanten(input, options).value !== 0) return [];
  const counts = [...input];
  const winningTiles = [];
  for (let index = 0; index < counts.length; index++) {
    if (counts[index] >= 4) continue;
    counts[index]++;
    if (calculateShanten(counts, options).value === -1) winningTiles.push(index);
    counts[index]--;
  }
  return winningTiles;
}

function validateCounts(counts, openMelds) {
  if (!Array.isArray(counts) || counts.length !== 34) throw new Error('counts must be an array of length 34.');
  if (!Number.isInteger(openMelds) || openMelds < 0 || openMelds > 4) throw new Error('openMelds must be 0..4.');
  for (const n of counts) if (!Number.isInteger(n) || n < 0 || n > 4) throw new Error('Each tile count must be 0..4.');
}
