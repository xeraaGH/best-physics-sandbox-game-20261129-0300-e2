// Chainworks boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// the DOM panels sync, and the renderer paints what is there.
//
// ?seed=N fixes the run. ?shot=start|play|end|contract (with &seed=N) stages
// that scene instead of running the loop, paints it, and sets
// window.__shotReady for a screenshot.
import { PARTS, PART_COST, STEP } from './config.js';
import { createGame } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { CONTRACTS } from './machine.js';
import { defaultAngle } from './parts.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame(seed);
const renderer = createRenderer(canvas);
createInput(canvas, game);
const st = game.state;

window.__chainworks = game; // debug hook: a screenshot run can inspect the state

// ---- DOM: toolbar -----------------------------------------------------------
const ICONS = { domino: '▮', ball: '●', ramp: '◢', seesaw: '⚖', pendulum: '◐', spring: '∿', tnt: '✹', wall: '▦' };
const toolbar = document.getElementById('toolbar');
const partButtons = {};
for (const part of PARTS) {
  const b = document.createElement('button');
  b.className = 'part';
  b.title = `${part.name} — ${part.blurb}`;
  b.innerHTML = `<span class="key">${part.key}</span><span class="ic">${ICONS[part.type]}</span>` +
    `<span class="nm">${part.name}</span><span class="cost">${PART_COST[part.type]} part${PART_COST[part.type] > 1 ? 's' : ''}</span>`;
  b.addEventListener('click', () => {
    game.audio.unlock();
    st.ghost.type = part.type;
    st.ghost.angle = defaultAngle(part.type);
    st.selected = null;
    game.audio.click();
  });
  toolbar.appendChild(b);
  partButtons[part.type] = b;
}
const keys = document.createElement('div');
keys.id = 'keys';
keys.innerHTML = '<b>Click</b> place / select<br><b>Drag</b> move a part<br><b>R</b> rotate · <b>Del</b> remove<br><b>←→↑↓</b> nudge · <b>Space</b> trigger';
toolbar.appendChild(keys);

// ---- DOM: contracts ---------------------------------------------------------
const contractsEl = document.getElementById('contracts');
const contractButtons = [];
CONTRACTS.forEach((c, i) => {
  const b = document.createElement('button');
  b.className = 'contract';
  b.innerHTML = `<span class="num">${i + 1}</span><span class="nm">${c.name}</span><span class="st"></span>`;
  b.addEventListener('click', () => {
    game.audio.unlock();
    game.loadContract(i, true);
  });
  contractsEl.appendChild(b);
  contractButtons.push(b);
});

const triggerBtn = document.getElementById('trigger');
triggerBtn.addEventListener('click', () => {
  game.audio.unlock();
  if (st.mode === 'build') game.trigger();
  else if (st.mode === 'done') game.loadContract((st.contractIndex + 1) % CONTRACTS.length, true);
});
document.getElementById('reset').addEventListener('click', () => {
  game.audio.unlock();
  if (st.mode === 'build') game.loadContract(st.contractIndex, true);
  else game.reset();
});

// ---- DOM sync (runs every frame; text is only rewritten when it changes) ----
const el = {
  parts: document.getElementById('stat-parts'),
  chain: document.getElementById('stat-chain'),
  stars: document.getElementById('stat-stars'),
  goal: document.getElementById('detail-goal'),
  hint: document.getElementById('detail-hint'),
  par: document.getElementById('detail-par'),
  progress: document.getElementById('progress'),
  logEmpty: document.getElementById('chainlog-empty'),
  logList: document.getElementById('chainlog-list'),
};
const cache = {};
function setText(node, key, value) {
  if (cache[key] !== value) { cache[key] = value; node.textContent = value; }
}

function progressText() {
  const c = game.contract();
  const r = c.check(st);
  const labels = {
    trio: `Targets down: ${r.progress} / ${r.total}`,
    bell: r.done ? 'Bell rang! 🔔' : 'Bell: not rung yet',
    basket: r.done ? 'Ball sunk! 🏀' : 'Ball: not in the basket yet',
    fuse: r.done ? 'TNT detonated! 💥' : 'TNT: still standing',
    dominoes: `Dominoes down: ${r.progress} / ${r.total}`,
  };
  return labels[c.id] || `${r.progress} / ${r.total}`;
}

function syncDom() {
  setText(el.parts, 'parts', String(st.partsUsed));
  setText(el.chain, 'chain', String(st.chainLinks));
  setText(el.stars, 'stars', `${st.totalStars}★`);
  const c = game.contract();
  setText(el.goal, 'goal', `Goal — ${c.goal}`);
  setText(el.hint, 'hint', c.hint);
  setText(el.par, 'par', `Par ${c.par} parts for ★★★ — fewer parts, more stars.`);
  setText(el.progress, 'progress', progressText());
  contractButtons.forEach((b, i) => {
    const active = i === st.contractIndex;
    b.classList.toggle('active', active);
    const stars = '★'.repeat(st.stars[i]) + '☆'.repeat(3 - st.stars[i]);
    const starEl = b.querySelector('.st');
    if (starEl.textContent !== stars) starEl.textContent = stars;
  });
  for (const p of PARTS) {
    partButtons[p.type].classList.toggle('active', st.ghost.type === p.type && !st.selected);
  }
  triggerBtn.disabled = st.mode === 'run';
  triggerBtn.textContent = st.mode === 'build' ? '▶  TRIGGER' : st.mode === 'run' ? '■  RUNNING…' : 'NEXT CONTRACT  →';
  const eventsKey = st.chainEvents.join('|');
  if (cache.events !== eventsKey) {
    cache.events = eventsKey;
    el.logEmpty.style.display = st.chainEvents.length ? 'none' : '';
    el.logList.innerHTML = st.chainEvents.map((e) => `<li>${e}</li>`).join('');
  }
  const statusText = st.mode === 'build' ? `Build mode. ${c.name}: ${c.goal} Parts used: ${st.partsUsed}.`
    : st.mode === 'run' ? `Machine running. Chain links: ${st.chainLinks}.`
    : `Contract complete: ${st.result ? st.result.stars : 0} stars.`;
  if (cache.status !== statusText) { cache.status = statusText; status.textContent = statusText; }
}

// ---- main loop --------------------------------------------------------------
let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= 1 / 60) {
    game.step();
    acc -= 1 / 60;
  }
  renderer.draw(game);
  syncDom();
  requestAnimationFrame(frame);
}

if (shot) {
  stageShot(shot, game);
  renderer.draw(game);
  renderer.draw(game);
  syncDom();
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
void STEP;
