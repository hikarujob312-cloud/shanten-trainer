import { generateQuestion } from './generator/generator.js';
import { analyzeHand } from './teacher/analyze.js';
import { findWinningTiles } from './shanten.js';
import { saveAnswer, getStorageSummary, exportData, importData, clearAll } from './db.js';
import { countsToTileCodes, tileIndicesToCodes, renderTiles, renderBlockDiagram } from './ui/tile-view.js';

const $ = (selector) => document.querySelector(selector);
const typeIds = ['normal', 'chiitoitsu', 'kokushi'];
const recentHands = [];
let current = null;
let startedAt = 0;
let timerId = 0;
let streak = 0;
let answered = false;
const answerChoices = [...document.querySelectorAll('input[name="answer-choice"]')];

function getSettings() {
  return Object.fromEntries(typeIds.map((id) => [id, $(`#${id}`).checked]));
}

function getGenerationControls() {
  return {
    excludedHands: new Set(recentHands),
    difficulty: $('#difficulty').value,
  };
}

function saveSetting(id, value) { localStorage.setItem(`setting.${id}`, String(value)); }

function startTimer() {
  clearInterval(timerId); startedAt = performance.now();
  const tick = () => { $('#timer').textContent = ((performance.now() - startedAt) / 1000).toFixed(1); };
  tick(); timerId = setInterval(tick, 100);
}

function newQuestion() {
  current = generateQuestion(getSettings(), getGenerationControls());
  recentHands.push(current.hand); if (recentHands.length > 30) recentHands.shift();
  answered = false;
  $('#hand').setAttribute('aria-label', current.hand);
  renderTiles($('#hand'), countsToTileCodes(current.counts));
  for (const choice of answerChoices) {
    choice.checked = false;
    choice.disabled = false;
    choice.closest('.answer-option').classList.remove('correct-choice', 'wrong-choice');
  }
  $('#submit').disabled = true;
  $('#feedback').textContent = ''; $('#feedback').className = 'feedback'; $('#hint').hidden = true;
  startTimer();
}

function showTeacher() {
  const x = analyzeHand(current.counts, current.result);
  const hint = $('#hint');
  hint.replaceChildren();
  if (current.result.value === 0) {
    const waitsTitle = document.createElement('h2');
    waitsTitle.className = 'waits-title';
    waitsTitle.textContent = '待ち牌';
    const waits = document.createElement('div');
    waits.className = 'waiting-tiles';
    const winningTiles = findWinningTiles(current.counts, getSettings());
    renderTiles(waits, tileIndicesToCodes(winningTiles), 'mini');
    hint.append(waitsTitle, waits);
  }
  const title = document.createElement('h2');
  title.textContent = 'ブロックの分け方';
  hint.appendChild(title);
  if ($('#teacher').checked) {
    const summary = document.createElement('p');
    summary.textContent = x.summary;
    hint.appendChild(summary);
  }
  renderBlockDiagram(hint, x);
  if ($('#teacher').checked && x.isolatedTiles.length) {
    const isolatedTitle = document.createElement('h3');
    isolatedTitle.className = 'isolated-title';
    isolatedTitle.textContent = '孤立牌';
    const isolated = document.createElement('div');
    isolated.className = 'isolated-tiles';
    renderTiles(isolated, x.isolatedTiles, 'mini');
    hint.append(isolatedTitle, isolated);
  }
  const note = document.createElement('p');
  note.className = 'diagram-note';
  note.textContent = '緑＝完成　青＝ターツ　紫＝雀頭　橙＝不足';
  hint.appendChild(note);
  hint.hidden = false;
}

async function submitAnswer() {
  if (!current || answered) return;
  const selected = answerChoices.find((choice) => choice.checked);
  if (!selected) { $('#feedback').textContent = '数字を選んでください'; return; }
  const answer = Number(selected.dataset.answer);
  answered = true; clearInterval(timerId);
  const elapsedMs = Math.round(performance.now() - startedAt);
  const correct = answer === current.result.value;
  for (const choice of answerChoices) {
    choice.disabled = true;
    const option = choice.closest('.answer-option');
    if (Number(choice.dataset.answer) === current.result.value) option.classList.add('correct-choice');
    if (choice === selected && !correct) option.classList.add('wrong-choice');
  }
  $('#submit').disabled = true;
  streak = correct ? streak + 1 : 0; $('#streak').textContent = String(streak);
  $('#feedback').textContent = correct ? '正解！' : `不正解。正解は ${current.result.value} シャンテン`;
  $('#feedback').classList.add(correct ? 'correct' : 'wrong');
  showTeacher();
  await saveAnswer({ hand: current.hand, answer, correctAnswer: current.result.value, correct, type: current.result.type, elapsedMs, createdAt: Date.now() });
}

$('#submit').addEventListener('click', () => submitAnswer().catch(showError));
for (const choice of answerChoices) {
  choice.addEventListener('change', () => {
    if (!answered) {
      $('#submit').disabled = false;
      $('#feedback').textContent = '';
    }
  });
}
$('#new').addEventListener('click', newQuestion);
for (const id of typeIds) {
  $(`#${id}`).checked = localStorage.getItem(`setting.${id}`) === 'true' || (id === 'normal' && localStorage.getItem(`setting.${id}`) === null);
  $(`#${id}`).addEventListener('change', (event) => {
    if (!typeIds.some((type) => $(`#${type}`).checked)) { event.target.checked = true; alert('出題する形を1つ以上選んでください。'); return; }
    saveSetting(id, event.target.checked); newQuestion();
  });
}
$('#teacher').checked = localStorage.getItem('setting.teacher') === 'true';
$('#teacher').addEventListener('change', (event) => saveSetting('teacher', event.target.checked));
const difficulty = $('#difficulty');
difficulty.value = localStorage.getItem('setting.difficulty') ?? 'intermediate';
difficulty.addEventListener('change', () => { saveSetting('difficulty', difficulty.value); newQuestion(); });
localStorage.removeItem('setting.target-shanten');

function showError(error) { console.error(error); alert(`処理に失敗しました: ${error.message}`); }
$('#storage').onclick = async () => { const x = await getStorageSummary(); const used = x.estimate?.usage ? `${(x.estimate.usage / 1048576).toFixed(2)} MB` : '取得不可'; alert(`回答履歴: ${x.answers}件\n苦手問題: ${x.mistakes}件\n推定使用量: ${used}`); };
$('#export').onclick = async () => { const url = URL.createObjectURL(new Blob([JSON.stringify(await exportData(), null, 2)], { type: 'application/json' })); const a = Object.assign(document.createElement('a'), { href: url, download: 'shanten-history.json' }); a.click(); URL.revokeObjectURL(url); };
$('#import').onchange = async (event) => { const file = event.target.files[0]; if (!file) return; try { await importData(JSON.parse(await file.text())); alert('読み込みました'); location.reload(); } catch (error) { showError(error); } };
$('#clear').onclick = async () => { if (confirm('回答履歴と苦手分析をすべて削除しますか？（設定は残ります）')) { await clearAll(); alert('履歴を削除しました'); } };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
newQuestion();
