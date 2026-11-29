// Chainworks parts — one factory per toolbar part. Each factory adds the body (or
// bodies) to the world and returns the list it created, so the game can track,
// select and delete a whole part. Fixtures (targets, bell, basket) live here too:
// they are the goal objects a contract plants on the bench, not toolbar parts.
import { BENCH_TOP, PART_SIZE, PLAY } from './config.js';
import { addBody, addDist, addPivot, createBody, worldAnchor } from './physics.js';

export function makeWalls(world) {
  // The bench is the floor; the left, right and top edges keep parts in play.
  const floor = createBody({ shape: 'box', x: PLAY.width / 2, y: BENCH_TOP + 22, w: PLAY.width + 40, h: 44, static: true, kind: 'wall', rest: 0.1, fric: 0.6 });
  const left = createBody({ shape: 'box', x: -12, y: PLAY.height / 2, w: 24, h: PLAY.height + 80, static: true, kind: 'wall', rest: 0.1 });
  const right = createBody({ shape: 'box', x: PLAY.width + 12, y: PLAY.height / 2, w: 24, h: PLAY.height + 80, static: true, kind: 'wall', rest: 0.1 });
  const top = createBody({ shape: 'box', x: PLAY.width / 2, y: -12, w: PLAY.width + 40, h: 24, static: true, kind: 'wall', rest: 0.1 });
  for (const b of [floor, left, right, top]) addBody(world, b);
  return { floor, left, right, top };
}

/** A stand: a static perch from the target's underside down to the bench. */
function makeStand(world, x, topY) {
  const h = BENCH_TOP - topY;
  const stand = createBody({ shape: 'box', x, y: topY + h / 2, w: 10, h, static: true, kind: 'stand', fric: 0.6 });
  addBody(world, stand);
  return stand;
}

/** A target: a painted ring board that counts as HIT once it leaves its perch. */
export function makeTarget(world, x, y) {
  const stand = makeStand(world, x, y + 22);
  const board = createBody({ shape: 'box', x, y, w: 44, h: 44, mass: 1.2, kind: 'target', rest: 0.2, fric: 0.5, label: 'target' });
  board.data.standX = x; board.data.standY = y;
  addBody(world, board);
  return [stand, board];
}

/** A brass bell on a bracket: rings when something hits it hard enough. */
export function makeBell(world, x, y) {
  const bracket = createBody({ shape: 'box', x, y: y - 34, w: 64, h: 10, static: true, kind: 'bracket' });
  const bell = createBody({ shape: 'box', x, y, w: 46, h: 40, static: true, kind: 'bell', label: 'bell' });
  bell.data.rang = false;
  addBody(world, bracket);
  addBody(world, bell);
  return [bracket, bell];
}

/** A wicker basket: a ball counts as SUNK when its centre is inside the rim. */
export function makeBasket(world, x, y) {
  const bottom = createBody({ shape: 'box', x, y: y + 22, w: 76, h: 10, static: true, kind: 'basket', fric: 0.7 });
  const left = createBody({ shape: 'box', x: x - 38, y, w: 10, h: 48, static: true, kind: 'basket', angle: -0.12, fric: 0.7 });
  const right = createBody({ shape: 'box', x: x + 38, y, w: 10, h: 48, static: true, kind: 'basket', angle: 0.12, fric: 0.7 });
  const rim = { x, y: y - 22, w: 76, kind: 'basketRim' };
  for (const b of [bottom, left, right]) addBody(world, b);
  return [bottom, left, right, rim];
}

/** A TNT barrel placed as a fixture (the fuse contract's goal object). */
export function makeFixtureTnt(world, x, y) {
  const barrel = createBody({ shape: 'box', x, y, w: 34, h: 40, mass: 1.5, kind: 'tnt', rest: 0.1, fric: 0.6, label: 'tnt' });
  addBody(world, barrel);
  return [barrel];
}

// ---- toolbar parts ---------------------------------------------------------

/** Build one toolbar part at (x, y) with rotation `angle`. Returns its bodies. */
export function buildPart(world, type, x, y, angle) {
  const s = PART_SIZE[type];
  switch (type) {
    case 'domino': {
      const b = createBody({ shape: 'box', x, y, w: s.w, h: s.h, angle, mass: 0.7, kind: 'domino', rest: 0.05, fric: 0.55 });
      addBody(world, b);
      return [b];
    }
    case 'ball': {
      // Heavy: a steel ball should bowl through a domino line, not stop
      // behind the first domino it knocks over.
      const b = createBody({ shape: 'circle', x, y, r: s.r, mass: 8, kind: 'ball', rest: 0.35, fric: 0.15 });
      addBody(world, b);
      return [b];
    }
    case 'ramp': {
      const b = createBody({ shape: 'box', x, y, w: s.w, h: s.h, angle, static: true, kind: 'ramp', rest: 0.05, fric: 0.25 });
      addBody(world, b);
      return [b];
    }
    case 'seesaw': {
      const plank = createBody({ shape: 'box', x, y, w: s.w, h: s.h, angle, mass: 2.2, kind: 'seesaw', rest: 0.15, fric: 0.5 });
      addBody(world, plank);
      const fulcrum = createBody({ shape: 'box', x, y: y + 22, w: 34, h: 30, static: true, kind: 'fulcrum' });
      addBody(world, fulcrum);
      const anchor = worldAnchor(x, y);
      addPivot(world, plank, anchor, 0, 0, 0, 0);
      return [plank, fulcrum];
    }
    case 'pendulum': {
      // The ball hangs on a rope of length `len` from the anchor: a distance
      // joint, not a pin — the ball must swing, not sit on the hook.
      const ball = createBody({ shape: 'circle', x: x + Math.sin(angle) * s.len, y: y + Math.cos(angle) * s.len, r: s.r, mass: 4, kind: 'pendulumBall', rest: 0.2, fric: 0.4 });
      addBody(world, ball);
      const anchor = worldAnchor(x, y);
      addDist(world, ball, anchor, s.len);
      ball.data.anchorX = x; ball.data.anchorY = y; ball.data.len = s.len;
      return [ball];
    }
    case 'spring': {
      const pad = createBody({ shape: 'box', x, y, w: s.w, h: s.h, angle, static: true, kind: 'spring', rest: 0.9, fric: 0.4 });
      addBody(world, pad);
      return [pad];
    }
    case 'tnt': {
      const b = createBody({ shape: 'box', x, y, w: s.w, h: s.h, angle, mass: 1.5, kind: 'tnt', rest: 0.1, fric: 0.6, label: 'tnt' });
      addBody(world, b);
      return [b];
    }
    case 'wall': {
      const b = createBody({ shape: 'box', x, y, w: s.w, h: s.h, angle, static: true, kind: 'wallBlock', rest: 0.1, fric: 0.7 });
      addBody(world, b);
      return [b];
    }
    default: return [];
  }
}

/** Where a part sits when first dragged in: centred on the pointer, dominoes and
 *  balls standing on the bench, ramps tilted to roll downhill to the right
 *  (positive angle: in screen coordinates the right end drops). */
export function defaultAngle(type) {
  return type === 'ramp' ? 0.32 : 0;
}
