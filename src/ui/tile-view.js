const SUIT_STARTS = [0, 9, 18, 27];
const SUITS = ['m', 'p', 's', 'z'];

export function countsToTileCodes(counts) {
  return counts.flatMap((count, index) => {
    const suitIndex = index < 9 ? 0 : index < 18 ? 1 : index < 27 ? 2 : 3;
    const rank = index - SUIT_STARTS[suitIndex] + 1;
    return Array(count).fill(`${rank}${SUITS[suitIndex]}`);
  });
}

export function tileIndicesToCodes(indices) {
  return indices.map((index) => {
    const suitIndex = index < 9 ? 0 : index < 18 ? 1 : index < 27 ? 2 : 3;
    return `${index - SUIT_STARTS[suitIndex] + 1}${SUITS[suitIndex]}`;
  });
}

export function groupToTileCodes(group) {
  return group ? group.trim().split(/\s+/).filter(Boolean) : [];
}

export function buildDiagramSlots(analysis) {
  if (analysis.type === 'normal') {
    const bodies = [
      ...analysis.completeBlocks.map((group) => ({ label: '完成面子', tone: 'complete', tiles: groupToTileCodes(group) })),
      ...analysis.incompleteBlocks.map((group) => ({ label: 'ターツ', tone: 'incomplete', tiles: groupToTileCodes(group) })),
    ].slice(0, 4);
    while (bodies.length < 4) bodies.push({ label: '不足', tone: 'missing', tiles: [] });
    bodies.push({
      label: analysis.headCandidates.length ? '雀頭' : '雀頭不足',
      tone: analysis.headCandidates.length ? 'head' : 'missing',
      tiles: groupToTileCodes(analysis.headCandidates[0] ?? ''),
    });
    return bodies;
  }

  if (analysis.type === 'chiitoitsu') {
    const pairs = analysis.completeBlocks.map((group) => ({ label: '対子', tone: 'complete', tiles: groupToTileCodes(group) }));
    while (pairs.length < 7) pairs.push({ label: '対子不足', tone: 'missing', tiles: [] });
    return pairs.slice(0, 7);
  }

  const terminals = analysis.completeBlocks.map((group) => ({ label: '么九牌', tone: 'complete', tiles: groupToTileCodes(group) }));
  if (analysis.headCandidates.length) terminals.push({ label: '対子', tone: 'head', tiles: groupToTileCodes(analysis.headCandidates[0]) });
  else terminals.push({ label: '対子不足', tone: 'missing', tiles: [] });
  return terminals;
}

function renderTile(code, size) {
  if (!window.MahjongTileRenderer) throw new Error('牌レンダラーを読み込めませんでした。');
  return window.MahjongTileRenderer.renderTile(code, { size });
}

export function renderTiles(container, codes, size = 'hand') {
  container.replaceChildren(...codes.map((code) => renderTile(code, size)));
}

export function renderBlockDiagram(container, analysis) {
  const diagram = document.createElement('div');
  diagram.className = `block-diagram block-diagram--${analysis.type}`;
  for (const slot of buildDiagramSlots(analysis)) {
    const item = document.createElement('div');
    item.className = `diagram-slot ${slot.tone}`;
    const label = document.createElement('span');
    label.className = 'diagram-label';
    label.textContent = slot.label;
    const tiles = document.createElement('div');
    tiles.className = 'diagram-tiles';
    if (slot.tiles.length) renderTiles(tiles, slot.tiles, 'mini');
    else {
      const placeholder = document.createElement('span');
      placeholder.className = 'diagram-placeholder';
      placeholder.textContent = '？';
      tiles.appendChild(placeholder);
    }
    item.append(label, tiles);
    diagram.appendChild(item);
  }
  container.appendChild(diagram);
}
