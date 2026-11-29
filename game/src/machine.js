// Chainworks contracts — the five goals in the side panel. Each contract plants its
// fixtures on the bench, names its goal in plain words, and checks itself every
// step while the machine runs. Stars reward economy: finish with fewer parts
// than par and the contract pays three stars.
import { BENCH_TOP } from './config.js';
import { makeBasket, makeBell, makeFixtureTnt, makeTarget } from './parts.js';
import { buildPart } from './parts.js';

function dominoRow(world, x0, y, count, gap) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(...buildPart(world, 'domino', x0 + i * gap, y, 0));
  }
  return out;
}

export const CONTRACTS = [
  {
    id: 'trio',
    name: 'Topple the Trio',
    goal: 'Knock all 3 targets off their stands.',
    hint: 'A rolling ball, a domino line, or a seesaw fling all work. Mind the gap.',
    par: 6,
    setup(world) {
      const fx = [];
      // Low pedestals: a rolling ball can reach the boards, and a falling
      // domino's top sweeps past them. Tall stands would be unreachable.
      fx.push(...makeTarget(world, 680, BENCH_TOP - 44));
      fx.push(...makeTarget(world, 750, BENCH_TOP - 44));
      fx.push(...makeTarget(world, 820, BENCH_TOP - 44));
      return fx;
    },
    check(state) {
      const down = state.targets.filter((t) => t.hit).length;
      return { progress: down, total: 3, done: down >= 3 };
    },
  },
  {
    id: 'bell',
    name: 'Ring the Bell',
    goal: 'Strike the brass bell on its bracket.',
    hint: 'The bell hangs high. A pendulum swing or a spring launch reaches it.',
    par: 5,
    setup(world) {
      return makeBell(world, 830, 150);
    },
    check(state) {
      const rang = state.bellRang ? 1 : 0;
      return { progress: rang, total: 1, done: rang === 1 };
    },
  },
  {
    id: 'basket',
    name: 'Sink the Shot',
    goal: 'Drop a steel ball into the wicker basket.',
    hint: 'Roll it in from a ramp, or bounce it off a seesaw. Arc beats speed.',
    par: 4,
    setup(world) {
      return makeBasket(world, 840, BENCH_TOP - 30);
    },
    check(state) {
      return { progress: state.sunk ? 1 : 0, total: 1, done: state.sunk };
    },
  },
  {
    id: 'fuse',
    name: 'Light the Fuse',
    goal: 'Detonate the TNT barrel on its platform.',
    hint: 'TNT blows on a hard knock. Keep your distance — the blast is real.',
    par: 5,
    setup(world) {
      // Resting on the bench: a barrel dropped from the air would detonate
      // on landing by itself, which would complete the contract for free.
      return makeFixtureTnt(world, 600, BENCH_TOP - 20);
    },
    check(state) {
      return { progress: state.blewUp ? 1 : 0, total: 1, done: state.blewUp };
    },
  },
  {
    id: 'dominoes',
    name: 'Domino Run',
    goal: 'Topple all 10 dominoes in one chain.',
    hint: 'Ten are standing with a gap in the middle. Bridge it — then tip the first.',
    par: 3,
    setup(world) {
      const fx = [];
      fx.push(...dominoRow(world, 560, BENCH_TOP - 26, 5, 34));
      fx.push(...dominoRow(world, 800, BENCH_TOP - 26, 5, 34));
      return fx;
    },
    check(state) {
      const fallen = state.dominoes.filter((d) => d.moved && Math.abs(d.angle) > 0.5).length;
      return { progress: fallen, total: 10, done: fallen >= 10 };
    },
  },
];

/** Stars for finishing a contract with `partsUsed` parts against its par. */
export function starsFor(contract, partsUsed) {
  if (partsUsed <= contract.par) return 3;
  if (partsUsed <= contract.par + 3) return 2;
  return 1;
}

/** A starter machine for a contract: a sensible first build the player can run,
 *  tweak, or clear. Used by the title scene and the screenshot staging.
 *  Ramps tilt positive (right end down) so balls roll downhill to the right. */
export function starterMachine(world, contractId) {
  const placed = [];
  if (contractId === 'trio') {
    // The ball is the whole machine: down the ramp, along the bench, into
    // the TNT barrel. The blast takes all three targets off their pedestals.
    // (Dominoes make a lovely chain, but a rolling ball hits a standing
    // domino below its centre and slides it instead of toppling it — so the
    // starter keeps the ball's path clear and leaves dominoes to the player.)
    placed.push(...buildPart(world, 'ramp', 220, 460, 0.32));
    placed.push(...buildPart(world, 'ball', 200, 300, 0));
    placed.push(...buildPart(world, 'tnt', 600, BENCH_TOP - 20, 0));
  } else if (contractId === 'basket') {
    // Ball down a steep ramp, arcing straight into the basket. Steep angle
    // (0.55) and a high start give the ball the range to clear the rim.
    placed.push(...buildPart(world, 'ramp', 580, 260, 0.55));
    placed.push(...buildPart(world, 'ball', 540, 180, 0));
  } else if (contractId === 'bell') {
    // Pendulum raised to the left of the bell: it swings down and up the
    // right side, straight through the bell. Anchor (740,90), rope 110: the
    // bell at (830,150) sits on the swing circle.
    placed.push(...buildPart(world, 'pendulum', 740, 90, -0.96));
  } else if (contractId === 'fuse') {
    // Ball down the ramp, along the bench, into the TNT barrel.
    placed.push(...buildPart(world, 'ramp', 220, 460, 0.32));
    placed.push(...buildPart(world, 'ball', 200, 300, 0));
  } else {
    // Dominoes: a starter domino placed past its tipping point falls onto
    // the first of the row; two bridge dominoes span the gap in the middle.
    placed.push(...buildPart(world, 'domino', 526, BENCH_TOP - 28, 0.45));
    placed.push(...buildPart(world, 'domino', 730, BENCH_TOP - 26, 0));
    placed.push(...buildPart(world, 'domino', 764, BENCH_TOP - 26, 0));
  }
  return placed;
}
