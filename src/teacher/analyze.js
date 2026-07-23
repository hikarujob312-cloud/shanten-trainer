const SUITS = ['m', 'p', 's', 'z'];

function tileName(index) {
  const suit = index < 9 ? 0 : index < 18 ? 1 : index < 27 ? 2 : 3;
  const base = suit === 0 ? 0 : suit === 1 ? 9 : suit === 2 ? 18 : 27;
  return `${index - base + 1}${SUITS[suit]}`;
}

function groupName(indices) {
  return indices.map(tileName).join(' ');
}

function analyzeNormal(input, result) {
  const counts = [...input];
  let best = null;
  function visit(index, melds, taatsu, head, isolated) {
    while (index < 34 && counts[index] === 0) index++;
    if (index === 34) {
      const usableTaatsu = Math.min(taatsu.length, 4 - melds.length);
      const score = melds.length * 2 + usableTaatsu + (head ? 1 : 0);
      if (!best || score > best.score) best = { score, melds: [...melds], taatsu: taatsu.slice(0, usableTaatsu), head, isolated: [...isolated] };
      return;
    }
    if (counts[index] >= 3) {
      counts[index] -= 3; melds.push([index, index, index]); visit(index, melds, taatsu, head, isolated); melds.pop(); counts[index] += 3;
    }
    if (index < 27 && index % 9 <= 6 && counts[index + 1] && counts[index + 2]) {
      counts[index]--; counts[index + 1]--; counts[index + 2]--; melds.push([index, index + 1, index + 2]); visit(index, melds, taatsu, head, isolated); melds.pop(); counts[index]++; counts[index + 1]++; counts[index + 2]++;
    }
    if (!head && counts[index] >= 2) {
      counts[index] -= 2; visit(index, melds, taatsu, [index, index], isolated); counts[index] += 2;
    }
    if (counts[index] >= 2) {
      counts[index] -= 2; taatsu.push([index, index]); visit(index, melds, taatsu, head, isolated); taatsu.pop(); counts[index] += 2;
    }
    if (index < 27 && index % 9 <= 7 && counts[index + 1]) {
      counts[index]--; counts[index + 1]--; taatsu.push([index, index + 1]); visit(index, melds, taatsu, head, isolated); taatsu.pop(); counts[index]++; counts[index + 1]++;
    }
    if (index < 27 && index % 9 <= 6 && counts[index + 2]) {
      counts[index]--; counts[index + 2]--; taatsu.push([index, index + 2]); visit(index, melds, taatsu, head, isolated); taatsu.pop(); counts[index]++; counts[index + 2]++;
    }
    counts[index]--; isolated.push(index); visit(index, melds, taatsu, head, isolated); isolated.pop(); counts[index]++;
  }
  visit(0, [], [], null, []);
  return {
    type: 'normal', shanten: result.value,
    summary: '4面子と1雀頭の5ブロックを作る形として分解しています。',
    completeBlocks: best.melds.map(groupName),
    incompleteBlocks: best.taatsu.map(groupName),
    headCandidates: best.head ? [groupName(best.head)] : [],
    isolatedTiles: best.isolated.map(tileName),
    missingBlocks: Math.max(0, 4 - best.melds.length - best.taatsu.length),
  };
}

export function analyzeHand(counts, result) {
  if (result.type === 'normal') return analyzeNormal(counts, result);
  if (result.type === 'chiitoitsu') {
    const pairs = counts.flatMap((count, index) => count >= 2 ? [tileName(index)] : []);
    return { type: result.type, shanten: result.value, summary: '異なる7種類の対子をそろえる形です。', completeBlocks: pairs, incompleteBlocks: [], headCandidates: [], isolatedTiles: [], missingBlocks: Math.max(0, 7 - pairs.length) };
  }
  const required = [0,8,9,17,18,26,27,28,29,30,31,32,33];
  const present = required.filter((index) => counts[index] > 0);
  const hasPair = required.some((index) => counts[index] > 1);
  return { type: result.type, shanten: result.value, summary: '13種類の么九牌と、そのうち1種類の対子をそろえる形です。', completeBlocks: present.map(tileName), incompleteBlocks: [], headCandidates: hasPair ? required.filter((index) => counts[index] > 1).map(tileName) : [], isolatedTiles: [], missingBlocks: 13 - present.length + (hasPair ? 0 : 1) };
}
