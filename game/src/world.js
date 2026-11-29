// Chainworks world — the game's rules and state, with no drawing and no browser
// in it: build mode, the trigger, the running machine, contracts, chain tracking,
// TNT, and reset. main.js steps it in fixed steps; render.js paints it.
import { BENCH_TOP, GRID, PART_COST, PART_SIZE, PLAY, STEP } from './config.js';
import { CONTRACTS as CONTRACT_DEFS, starsFor, starterMachine } from './machine.js';
import { buildPart, makeWalls } from './parts.js';
import {
  addBody, createWorld, removeBody, restoreBody, snapshotBody, stepWorld, wakeAll,
} from './physics.js';
import { createEffects } from './effects.js';
import { createAudio } from './audio.js';

export const MODE_BUILD = 'build';
export const MODE_RUN = 'run';
export const MODE_DONE = 'done';

const BLAST_RADIUS = 260;
const BLAST_POWER = 950;

export function createGame(seed) {
  const effects = createEffects(seed);
  const audio = createAudio();
  const state = {
    mode: MODE_BUILD,
    contractIndex: 0,
    world: null,
    walls: null,
    fixtures: [],      // bodies the contract planted (targets, bell, basket, dominoes)
    placed: [],        // { type, bodies } the player built
    snapshots: new Map(),
    removedDuringRun: [],
    targets: [], bellBody: null, basketRim: null, dominoes: [], tntBodies: [],
    bellRang: false, sunk: false, blewUp: false,
    partsUsed: 0,
    chainLinks: 0,
    chainEvents: [],
    runTime: 0,
    settled: false,
    result: null,      // { stars, partsUsed, chainLinks } when a contract completes
    stars: [0, 0, 0, 0, 0],
    totalStars: 0,
    ghost: { type: 'domino', x: 200, y: 300, angle: 0, valid: true, visible: false },
    selected: null,    // a placed part { type, bodies }
    dragging: null,
    message: '',
    messageTime: 0,
  };

  function contract() { return CONTRACT_DEFS[state.contractIndex]; }

  function loadContract(index, withStarter) {
    state.contractIndex = index;
    state.world = createWorld();
    state.walls = makeWalls(state.world);
    state.fixtures = [];
    state.placed = [];
    state.snapshots = new Map();
    state.removedDuringRun = [];
    state.targets = []; state.bellBody = null; state.basketRim = null;
    state.dominoes = []; state.tntBodies = [];
    state.bellRang = false; state.sunk = false; state.blewUp = false;
    state.partsUsed = 0; state.chainLinks = 0; state.chainEvents = [];
    state.runTime = 0; state.settled = false; state.result = null;
    state.mode = MODE_BUILD; state.selected = null; state.dragging = null;
    const c = contract();
    const fx = c.setup(state.world);
    state.fixtures = fx;
    for (const b of fx) {
      if (b.kind === 'target') state.targets.push(b);
      if (b.kind === 'bell') state.bellBody = b;
      if (b.kind === 'basketRim') state.basketRim = b;
      if (b.kind === 'domino') state.dominoes.push(b);
      if (b.kind === 'tnt') state.tntBodies.push(b);
    }
    if (withStarter) {
      const built = starterMachine(state.world, c.id);
      // Group the starter bodies back into parts for selection/deletion.
      state.placed = groupStarter(built);
      state.partsUsed = state.placed.reduce((n, p) => n + (PART_COST[p.type] || 1), 0);
    }
    say(`${c.name} — ${c.goal}`);
  }

  // Starter machines are built body by body; regroup them into parts by kind so
  // the player can still select and delete them. One body per part except the
  // seesaw (plank + fulcrum) and the pendulum (ball, anchored).
  function groupStarter(bodies) {
    const parts = [];
    const byKind = {};
    for (const b of bodies) {
      if (b.kind === 'seesaw' || b.kind === 'fulcrum') {
        byKind.seesaw = byKind.seesaw || { type: 'seesaw', bodies: [] };
        byKind.seesaw.bodies.push(b);
      } else if (b.kind === 'pendulumBall') {
        parts.push({ type: 'pendulum', bodies: [b] });
      } else {
        parts.push({ type: b.kind, bodies: [b] });
      }
    }
    if (byKind.seesaw) parts.push(byKind.seesaw);
    return parts;
  }

  function say(text) { state.message = text; state.messageTime = 4; }

  function snap(v) { return Math.round(v / GRID) * GRID; }

  function ghostRadius() {
    const s = PART_SIZE[state.ghost.type];
    if (state.ghost.type === 'ball' || state.ghost.type === 'pendulum') return s.r + 4;
    return Math.hypot(s.w || 0, s.h || 0) / 2 + 4;
  }

  function ghostValid() {
    const g = state.ghost;
    const r = ghostRadius();
    if (g.x < r || g.x > PLAY.width - r || g.y < 30 || g.y > BENCH_TOP + 10) return false;
    for (const b of state.world.bodies) {
      if (b.kind === 'wall') continue;
      const br = b.shape === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
      const dx = b.x - g.x, dy = b.y - g.y;
      if (dx * dx + dy * dy < (r + br - 6) * (r + br - 6)) return false;
    }
    return true;
  }

  function placeGhost() {
    if (!state.ghost.valid) { say('No room there — try a clear spot on the bench.'); return false; }
    const g = state.ghost;
    const bodies = buildPart(state.world, g.type, g.x, g.y, g.angle);
    if (bodies.length === 0) return false;
    state.placed.push({ type: g.type, bodies });
    state.partsUsed += PART_COST[g.type] || 1;
    audio.place();
    return true;
  }

  function bodyAt(x, y) {
    // Topmost placed part whose body contains the point.
    for (let i = state.placed.length - 1; i >= 0; i--) {
      for (const b of state.placed[i].bodies) {
        if (b.shape === 'circle') {
          if (Math.hypot(b.x - x, b.y - y) <= b.r + 4) return state.placed[i];
        } else {
          const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
          const dx = x - b.x, dy = y - b.y;
          const lx = dx * c - dy * s, ly = dx * s + dy * c;
          if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return state.placed[i];
        }
      }
    }
    return null;
  }

  function deletePart(part) {
    for (const b of part.bodies) removeBody(state.world, b);
    state.placed = state.placed.filter((p) => p !== part);
    state.partsUsed = Math.max(0, state.partsUsed - (PART_COST[part.type] || 1));
    if (state.selected === part) state.selected = null;
    audio.click();
  }

  function movePart(part, dx, dy) {
    for (const b of part.bodies) {
      b.x += dx; b.y += dy;
      b.homeX += dx; b.homeY += dy;
    }
    // Joints pin to world anchors: move the anchor with the part.
    for (const j of state.world.joints) {
      if (part.bodies.includes(j.a) && j.b && j.b.static && j.b.invMass === 0) {
        j.b.x += dx; j.b.y += dy;
      }
    }
  }

  function rotatePart(part, delta) {
    for (const b of part.bodies) {
      if (b.kind === 'fulcrum') continue;
      b.angle += delta;
      b.homeAngle += delta;
    }
  }

  function trigger() {
    if (state.mode !== MODE_BUILD) return;
    if (state.placed.length === 0) { say('Build something first — pick a part below.'); return; }
    state.snapshots = new Map();
    for (const b of state.world.bodies) {
      if (!b.static) state.snapshots.set(b, snapshotBody(b));
    }
    wakeAll(state.world);
    state.mode = MODE_RUN;
    state.runTime = 0; state.settled = false; state.result = null;
    state.chainLinks = 0; state.chainEvents = [];
    audio.tick();
    say('Machine running…');
  }

  function reset() {
    for (const b of state.removedDuringRun) addBody(state.world, b);
    state.removedDuringRun = [];
    for (const [b, s] of state.snapshots) restoreBody(b, s);
    state.bellRang = false; state.sunk = false; state.blewUp = false;
    state.chainLinks = 0; state.chainEvents = [];
    state.runTime = 0; state.settled = false; state.result = null;
    state.mode = MODE_BUILD;
    audio.click();
    say('Back to the bench — tweak it and trigger again.');
  }

  function explode(tnt) {
    if (tnt.exploded) return;
    tnt.exploded = true;
    removeBody(state.world, tnt);
    state.removedDuringRun.push(tnt);
    state.blewUp = true;
    state.chainEvents.push('TNT detonated');
    effects.boom(tnt.x, tnt.y);
    audio.boom();
    for (const b of state.world.bodies) {
      if (b.static || b === tnt) continue;
      const dx = b.x - tnt.x, dy = b.y - tnt.y;
      const d = Math.hypot(dx, dy);
      if (d < BLAST_RADIUS && d > 1) {
        const f = BLAST_POWER * (1 - d / BLAST_RADIUS);
        b.vx += (dx / d) * f; b.vy += (dy / d) * f - 260;
        b.av += (Math.random() - 0.5) * 6;
        b.sleeping = false;
      }
    }
  }

  function onImpact(a, b, speed, x, y) {
    const hard = speed > 260;
    if (hard) {
      effects.spark(x, y, Math.min(16, Math.floor(speed / 60)));
      effects.ring(x, y, '#ffd34d');
      audio.clack(speed);
      if (speed > 700) { effects.kickSlowmo(0.45); effects.kickShake(5); }
    }
    // TNT goes off on a firm knock — a falling domino's tip, a rolling
    // ball, another blast. A gentle lean does not set it off.
    for (const body of [a, b]) {
      if (body.kind === 'tnt' && speed > 120) explode(body);
    }
    // The bell rings when struck hard.
    for (const body of [a, b]) {
      if (body.kind === 'bell' && speed > 180 && !state.bellRang) {
        state.bellRang = true;
        state.chainEvents.push('Bell rang');
        effects.spark(x, y, 18);
        effects.ring(x, y, '#e8b23a');
        audio.bell();
      }
    }
    // A spring pad launches whatever lands on it.
    for (const pair of [[a, b], [b, a]]) {
      if (pair[0].kind === 'spring' && !pair[1].static && pair[1].vy > 60) {
        pair[1].vy = -760;
        pair[1].vx += (Math.random() - 0.5) * 80;
        effects.ring(pair[0].x, pair[0].y - 10, '#9fd8ff');
        audio.spring();
      }
    }
    // Dust where things land on the bench.
    if (speed > 200 && y > BENCH_TOP - 30) effects.dust(x, y, 5);
  }

  function markMoved() {
    for (const b of state.world.bodies) {
      if (b.static || b.moved) continue;
      const speed = Math.hypot(b.vx, b.vy);
      const movedFar = Math.hypot(b.x - b.homeX, b.y - b.homeY) > 26;
      // A domino that topples in place barely moves its centre: its angle is
      // the signal. Without this the domino contract never counts a fall.
      const rotated = Math.abs(b.angle - b.homeAngle) > 0.3;
      if (speed > 150 || movedFar || rotated) {
        b.moved = true;
        state.chainLinks += 1;
        if (b.kind === 'ball' || b.kind === 'pendulumBall') effects.trail(b.x, b.y);
      }
    }
  }

  function checkGoals() {
    // Targets count as hit once they leave their perch.
    for (const t of state.targets) {
      if (!t.hit && (Math.hypot(t.x - t.data.standX, t.y - t.data.standY) > 34 || Math.abs(t.angle) > 0.7)) {
        t.hit = true;
        state.chainEvents.push('Target down');
        effects.spark(t.x, t.y, 10);
        audio.tick();
      }
    }
    // A ball inside the basket rim is sunk.
    if (state.basketRim && !state.sunk) {
      for (const b of state.world.bodies) {
        if ((b.kind === 'ball' || b.kind === 'pendulumBall') &&
            Math.abs(b.x - state.basketRim.x) < state.basketRim.w / 2 - 6 &&
            b.y > state.basketRim.y - 6 && b.y < state.basketRim.y + 60) {
          state.sunk = true;
          state.chainEvents.push('Ball sunk');
          effects.spark(b.x, b.y, 14);
          audio.win();
        }
      }
    }
    const c = contract();
    const r = c.check(state);
    if (r.done && state.mode === MODE_RUN) {
      state.mode = MODE_DONE;
      const stars = starsFor(c, state.partsUsed);
      state.result = { stars, partsUsed: state.partsUsed, chainLinks: state.chainLinks, contract: c.name };
      if (stars > state.stars[state.contractIndex]) {
        state.stars[state.contractIndex] = stars;
        state.totalStars = state.stars.reduce((n, s) => n + s, 0);
      }
      audio.win();
    }
    return r;
  }

  function step() {
    if (state.mode === MODE_RUN) {
      const scale = effects.timeScale();
      const sub = scale < 1 ? 1 : 2; // slow motion: one substep per frame
      for (let i = 0; i < sub; i++) stepWorld(state.world, onImpact);
      state.runTime += STEP * sub;
      markMoved();
      // Motion trails on fast balls.
      for (const b of state.world.bodies) {
        if ((b.kind === 'ball' || b.kind === 'pendulumBall') && Math.hypot(b.vx, b.vy) > 420) {
          effects.trail(b.x, b.y);
        }
      }
      const r = checkGoals();
      // Settled without finishing: the machine is done moving.
      const anyAwake = state.world.bodies.some((b) => !b.static && !b.sleeping && Math.hypot(b.vx, b.vy) > 12);
      if (!anyAwake && state.runTime > 1.5 && !state.result) {
        state.settled = true;
      }
      void r;
    }
    effects.update(1 / 60);
    if (state.messageTime > 0) state.messageTime -= 1 / 60;
  }

  loadContract(0, true);

  return {
    state, effects, audio,
    contract,
    loadContract,
    placeGhost,
    bodyAt,
    deletePart,
    movePart,
    rotatePart,
    trigger,
    reset,
    step,
    say,
    snap,
    ghostValid,
    explode,
  };
}
