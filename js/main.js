import { SokobanGame } from './game.js';
import { LEVELS } from './levels.js';

const $ = (sel) => document.querySelector(sel);
const STORE_KEY = 'sokoban3d.progress.v1';

// ---------- progress ----------
function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(STORE_KEY));
    if (p && typeof p.unlocked === 'number') return p;
  } catch (_) {}
  return { unlocked: 1, best: {} };
}
function saveProgress(p) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(p)); } catch (_) {}
}

const state = {
  progress: loadProgress(),
  index: 0,
  menuOpen: true,
};

// ---------- game ----------
const canvas = $('#scene');
const game = new SokobanGame(canvas, {
  onStats: ({ moves, pushes }) => {
    $('#stat-moves').textContent = moves;
    $('#stat-pushes').textContent = pushes;
  },
  onProgress: ({ placed, total }) => {
    $('#stat-progress').textContent = `${placed}/${total}`;
  },
  onWin: ({ moves, pushes }) => onWin(moves, pushes),
});

function startLevel(i) {
  state.index = i;
  state.menuOpen = false;
  state.hasLevel = true;
  const lvl = LEVELS[i];
  $('#level-name').textContent = lvl.name;
  $('#level-num').textContent = `Level ${i + 1}`;
  $('#hint').textContent = lvl.hint || '';
  game.buildLevel(lvl);
  hide('#menu'); hide('#win');
  showHUD(true);
  // nudge hint then fade
  const hintEl = $('#hint');
  hintEl.classList.remove('fade');
  void hintEl.offsetWidth;
  setTimeout(() => hintEl.classList.add('fade'), 2600);
}

function onWin(moves, pushes) {
  const p = state.progress;
  const prevBest = p.best[state.index];
  if (!prevBest || moves < prevBest.moves) p.best[state.index] = { moves, pushes };
  if (state.index + 1 < LEVELS.length) {
    p.unlocked = Math.max(p.unlocked, state.index + 2);
  } else {
    p.unlocked = LEVELS.length;
  }
  saveProgress(p);

  const isLast = state.index + 1 >= LEVELS.length;
  $('#win-title').textContent = isLast ? 'Semua level selesai!' : 'Level selesai';
  $('#win-sub').textContent = isLast
    ? 'Kamu menamatkan seluruh 15 gudang. Mantap.'
    : LEVELS[state.index].name;
  $('#win-moves').textContent = moves;
  $('#win-pushes').textContent = pushes;
  const next = $('#btn-next');
  next.style.display = isLast ? 'none' : '';
  setTimeout(() => show('#win'), 520);
}

// ---------- menu ----------
function buildMenu() {
  const grid = $('#level-grid');
  grid.innerHTML = '';
  LEVELS.forEach((lvl, i) => {
    const unlocked = i + 1 <= state.progress.unlocked;
    const done = !!state.progress.best[i];
    const btn = document.createElement('button');
    btn.className = 'lvl-cell' + (unlocked ? '' : ' locked') + (done ? ' done' : '');
    btn.disabled = !unlocked;
    btn.innerHTML = `
      <span class="lvl-no">${i + 1}</span>
      <span class="lvl-nm">${lvl.name}</span>
      <span class="lvl-mark">${done ? '✓' : unlocked ? '' : '🔒'}</span>
    `;
    btn.addEventListener('click', () => startLevel(i));
    grid.appendChild(btn);
  });
}

function openMenu() {
  state.menuOpen = true;
  buildMenu();
  show('#menu'); hide('#win');
  showHUD(false);
}

// ---------- helpers ----------
function show(sel) { $(sel).classList.add('on'); }
function hide(sel) { $(sel).classList.remove('on'); }
function showHUD(on) {
  $('#hud').classList.toggle('on', on);
  $('#pad').classList.toggle('on', on);
}

// ---------- input ----------
const KEYMAP = {
  ArrowUp: [-1, 0], KeyW: [-1, 0],
  ArrowDown: [1, 0], KeyS: [1, 0],
  ArrowLeft: [0, -1], KeyA: [0, -1],
  ArrowRight: [0, 1], KeyD: [0, 1],
};
window.addEventListener('keydown', (e) => {
  if (state.menuOpen) {
    if (e.code === 'Escape' && state.hasLevel) {
      hide('#menu'); state.menuOpen = false; showHUD(true);
    }
    return;
  }
  if (KEYMAP[e.code]) { e.preventDefault(); game.move(...KEYMAP[e.code]); return; }
  if (['KeyU', 'KeyZ', 'Backspace'].includes(e.code)) { e.preventDefault(); game.undo(); }
  else if (e.code === 'KeyR') { startLevel(state.index); }
  else if (e.code === 'Escape' || e.code === 'KeyM') { openMenu(); }
});

// touch dpad
document.querySelectorAll('#pad [data-dir]').forEach((b) => {
  const dirs = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
  const fire = (e) => { e.preventDefault(); game.move(...dirs[b.dataset.dir]); };
  b.addEventListener('click', fire);
});

// swipe on canvas
let sx = 0, sy = 0, st = 0;
canvas.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; st = Date.now();
}, { passive: true });
canvas.addEventListener('touchend', (e) => {
  if (state.menuOpen) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - sx, dy = t.clientY - sy;
  const adx = Math.abs(dx), ady = Math.abs(dy);
  if (Math.max(adx, ady) < 28 || Date.now() - st > 700) return; // tap or slow = let orbit handle
  if (adx > ady) game.move(0, dx > 0 ? 1 : -1);
  else game.move(dy > 0 ? 1 : -1, 0);
}, { passive: true });

// ---------- buttons ----------
$('#btn-menu').addEventListener('click', openMenu);
$('#btn-undo').addEventListener('click', () => game.undo());
$('#btn-restart').addEventListener('click', () => startLevel(state.index));
$('#btn-next').addEventListener('click', () => startLevel(Math.min(state.index + 1, LEVELS.length - 1)));
$('#btn-replay').addEventListener('click', () => startLevel(state.index));
$('#btn-win-menu').addEventListener('click', openMenu);
$('#btn-play').addEventListener('click', () => {
  // continue from first unlocked / not-completed level
  let target = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (i + 1 <= state.progress.unlocked && !state.progress.best[i]) { target = i; break; }
    if (i + 1 <= state.progress.unlocked) target = i;
  }
  startLevel(target);
});
$('#btn-reset-progress').addEventListener('click', () => {
  if (confirm('Hapus seluruh progres dan kunci ulang semua level?')) {
    state.progress = { unlocked: 1, best: {} };
    saveProgress(state.progress);
    buildMenu();
  }
});

// ---------- boot ----------
buildMenu();
openMenu();
window.addEventListener('resize', () => game.resize());

// ---------- PWA ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}
