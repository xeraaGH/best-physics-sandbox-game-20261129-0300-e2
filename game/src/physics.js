// Chainworks physics — a small 2D rigid-body engine written from scratch:
// circles and boxes, gravity, impulse collisions with restitution and friction,
// pivot joints for the seesaw and pendulum, and sleeping so stacks stay fair.
// No library: this file is the whole engine, and it runs at a fixed 120 Hz.
import { GRAVITY, STEP } from './config.js';

let nextId = 1;

/** Make a body. shape 'circle' uses r; 'box' uses w/h. static bodies never move. */
export function createBody(opts) {
  const b = {
    id: nextId++,
    shape: opts.shape,
    x: opts.x, y: opts.y,
    angle: opts.angle || 0,
    vx: 0, vy: 0, av: 0,
    w: opts.w || 0, h: opts.h || 0, r: opts.r || 0,
    mass: opts.static ? 0 : (opts.mass || 1),
    rest: opts.rest ?? 0.25,
    fric: opts.fric ?? 0.5,
    static: !!opts.static,
    sleeping: false,
    sleepTime: 0,
    kind: opts.kind || 'part',
    label: opts.label || '',
    // contract bookkeeping
    moved: false,      // has moved meaningfully since the trigger
    hit: false,        // a target that has been knocked off its perch
    homeX: opts.x, homeY: opts.y, homeAngle: opts.angle || 0,
    exploded: false,
    data: opts.data || {},
  };
  b.invMass = b.static || b.mass === 0 ? 0 : 1 / b.mass;
  if (b.shape === 'circle') b.inertia = 0.5 * b.mass * b.r * b.r;
  else b.inertia = (b.mass * (b.w * b.w + b.h * b.h)) / 12;
  b.invInertia = b.static || b.inertia === 0 ? 0 : 1 / b.inertia;
  return b;
}

/** World anchor for joints pinned to the scenery (seesaw fulcrum, pendulum hook). */
export function worldAnchor(x, y) {
  return { x, y, static: true, invMass: 0, invInertia: 0, vx: 0, vy: 0, av: 0, angle: 0 };
}

export function createWorld() {
  return { bodies: [], joints: [], time: 0, contacts: [] };
}

export function addBody(world, body) { world.bodies.push(body); return body; }
export function removeBody(world, body) {
  world.bodies = world.bodies.filter((b) => b !== body);
  world.joints = world.joints.filter((j) => j.a !== body && j.b !== body);
}

/** Pivot joint: keeps body a's local point (ax, ay) glued to body b's (bx, by). */
export function addPivot(world, a, b, ax, ay, bx, by) {
  const j = { a, b, ax, ay, bx, by };
  world.joints.push(j);
  return j;
}

function wake(b) { if (!b.static) { b.sleeping = false; b.sleepTime = 0; } }

export function wakeAll(world) { for (const b of world.bodies) wake(b); }

// ---- collision -------------------------------------------------------------

function boxVerts(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  const hw = b.w / 2, hh = b.h / 2;
  return [
    { x: b.x + (-hw * c - -hh * s), y: b.y + (-hw * s + -hh * c) },
    { x: b.x + (hw * c - -hh * s), y: b.y + (hw * s + -hh * c) },
    { x: b.x + (hw * c - hh * s), y: b.y + (hw * s + hh * c) },
    { x: b.x + (-hw * c - hh * s), y: b.y + (-hw * s + hh * c) },
  ];
}

function projectVerts(verts, ax, ay) {
  let min = Infinity, max = -Infinity;
  for (const v of verts) { const d = v.x * ax + v.y * ay; if (d < min) min = d; if (d > max) max = d; }
  return { min, max };
}

function boxBox(a, b) {
  const va = boxVerts(a), vb = boxVerts(b);
  const axes = [];
  for (const ang of [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2]) {
    axes.push({ x: Math.cos(ang), y: Math.sin(ang) });
  }
  let bestPen = Infinity, bestAxis = null;
  for (const ax of axes) {
    const pa = projectVerts(va, ax.x, ax.y);
    const pb = projectVerts(vb, ax.x, ax.y);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < bestPen) { bestPen = overlap; bestAxis = ax; }
  }
  // Face the normal from a toward b.
  let nx = bestAxis.x, ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  // Contact point: the average of the vertices of each box that lie inside the
  // other. For a flat box resting on a flat floor that is the middle of the
  // touching edge, so the impulse lands under the body instead of 250 px
  // away at a corner — a corner contact makes the effective mass huge, the
  // impulse cancels almost no velocity, and the body sinks through the floor.
  const pts = [];
  for (const v of va) if (pointInBox(v, b)) pts.push(v);
  for (const v of vb) if (pointInBox(v, a)) pts.push(v);
  let px, py;
  if (pts.length > 0) {
    px = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    py = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  } else {
    // Deep overlap with no vertex inside the other: fall back to the midpoint
    // of the two centres, pulled toward the overlap along the normal.
    px = (a.x + b.x) / 2; py = (a.y + b.y) / 2;
  }
  return { nx, ny, pen: bestPen, px, py };
}

function pointInBox(p, b) {
  const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
  const dx = p.x - b.x, dy = p.y - b.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  return Math.abs(lx) <= b.w / 2 + 0.5 && Math.abs(ly) <= b.h / 2 + 0.5;
}

function circleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy, r = a.r + b.r;
  if (d2 >= r * r || d2 === 0) return null;
  const d = Math.sqrt(d2);
  return { nx: dx / d, ny: dy / d, pen: r - d, px: (a.x + b.x) / 2, py: (a.y + b.y) / 2 };
}

function circleBox(circle, box) {
  const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
  const dx = circle.x - box.x, dy = circle.y - box.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  const hw = box.w / 2, hh = box.h / 2;
  const cx = Math.max(-hw, Math.min(hw, lx));
  const cy = Math.max(-hh, Math.min(hh, ly));
  let nx, ny, pen, px, py;
  if (cx === lx && cy === ly) {
    // Centre inside the box: push out along the shallowest axis.
    const ox = hw - Math.abs(lx), oy = hh - Math.abs(ly);
    if (ox < oy) { nx = lx >= 0 ? 1 : -1; ny = 0; pen = ox + circle.r; }
    else { nx = 0; ny = ly >= 0 ? 1 : -1; pen = oy + circle.r; }
    const wc = Math.cos(box.angle), ws = Math.sin(box.angle);
    const tx = nx * wc - ny * ws, ty = nx * ws + ny * wc;
    nx = tx; ny = ty;
    px = circle.x; py = circle.y;
  } else {
    const ddx = lx - cx, ddy = ly - cy;
    const d = Math.hypot(ddx, ddy);
    if (d >= circle.r) return null;
    const wc = Math.cos(box.angle), ws = Math.sin(box.angle);
    nx = (ddx / d) * wc - (ddy / d) * ws;
    ny = (ddx / d) * ws + (ddy / d) * wc;
    pen = circle.r - d;
    px = box.x + (cx * wc - cy * ws);
    py = box.y + (cx * ws + cy * wc);
  }
  // Normal must point from the circle toward the box.
  if ((box.x - circle.x) * nx + (box.y - circle.y) * ny < 0) { nx = -nx; ny = -ny; }
  return { nx, ny, pen, px, py };
}

function collide(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') return circleCircle(a, b);
  if (a.shape === 'circle' && b.shape === 'box') {
    // circleBox's normal already points from the circle (a) toward the box (b).
    return circleBox(a, b);
  }
  if (a.shape === 'box' && b.shape === 'circle') {
    // Here the normal must point from the box (a) toward the circle (b):
    // the opposite of what circleBox returns.
    const c = circleBox(b, a);
    if (!c) return null;
    return { nx: -c.nx, ny: -c.ny, pen: c.pen, px: c.px, py: c.py };
  }
  return boxBox(a, b);
}

// ---- solving ---------------------------------------------------------------

function applyImpulse(b, jx, jy, px, py) {
  if (b.invMass === 0) return;
  b.vx += jx * b.invMass;
  b.vy += jy * b.invMass;
  const rx = px - b.x, ry = py - b.y;
  b.av += (rx * jy - ry * jx) * b.invInertia;
}

function solveContact(a, b, c, onImpact) {
  const rxA = c.px - a.x, ryA = c.py - a.y;
  const rxB = c.px - b.x, ryB = c.py - b.y;
  const vax = a.vx - a.av * ryA, vay = a.vy + a.av * rxA;
  const vbx = b.vx - b.av * ryB, vby = b.vy + b.av * rxB;
  let rvx = vbx - vax, rvy = vby - vay;
  const vn = rvx * c.nx + rvy * c.ny;
  if (vn < 0) {
    const rest = vn < -120 ? Math.min(a.rest, b.rest) : 0;
    const rnA = rxA * c.ny - ryA * c.nx, rnB = rxB * c.ny - ryB * c.nx;
    const kn = a.invMass + b.invMass + a.invInertia * rnA * rnA + b.invInertia * rnB * rnB;
    const jn = (-(1 + rest) * vn) / kn;
    applyImpulse(a, -jn * c.nx, -jn * c.ny, c.px, c.py);
    applyImpulse(b, jn * c.nx, jn * c.ny, c.px, c.py);
    if (onImpact && -vn > 140) onImpact(a, b, -vn, c.px, c.py);
    // Friction, from the post-normal velocity.
    const vax2 = a.vx - a.av * ryA, vay2 = a.vy + a.av * rxA;
    const vbx2 = b.vx - b.av * ryB, vby2 = b.vy + b.av * rxB;
    rvx = vbx2 - vax2; rvy = vby2 - vay2;
    const tx = -c.ny, ty = c.nx;
    const vt = rvx * tx + rvy * ty;
    const rtA = rxA * ty - ryA * tx, rtB = rxB * ty - ryB * tx;
    const kt = a.invMass + b.invMass + a.invInertia * rtA * rtA + b.invInertia * rtB * rtB;
    // Friction is the geometric mean of the two surfaces — except a domino
    // on the bench, which grips hard: a rolling ball hits a standing domino
    // below its centre, so a slippery base would slide instead of toppling.
    // The grip makes the push pivot the domino over its far corner, as it
    // should. Domino faces, though, are slippery: a falling domino slides
    // down the next one's face and knocks it cleanly instead of the two
    // leaning on each other and grinding to a halt.
    let mu = Math.sqrt(a.fric * b.fric);
    if ((a.kind === 'domino' && b.kind === 'wall') || (b.kind === 'domino' && a.kind === 'wall')) mu = 1.0;
    if (a.kind === 'domino' && b.kind === 'domino') mu = 0.15;
    let jt = -vt / kt;
    jt = Math.max(-mu * jn, Math.min(mu * jn, jt));
    applyImpulse(a, -jt * tx, -jt * ty, c.px, c.py);
    applyImpulse(b, jt * tx, jt * ty, c.px, c.py);
  }
  // Positional correction, split by inverse mass.
  const totalInv = a.invMass + b.invMass;
  if (totalInv > 0 && c.pen > 0.5) {
    const corr = Math.max(c.pen - 0.5, 0) * 0.6 / totalInv;
    a.x -= c.nx * corr * a.invMass; a.y -= c.ny * corr * a.invMass;
    b.x += c.nx * corr * b.invMass; b.y += c.ny * corr * b.invMass;
  }
}

function solvePivot(j) {
  const a = j.a, b = j.b;
  const ca = Math.cos(a.angle), sa = Math.sin(a.angle);
  const rax = j.ax * ca - j.ay * sa, ray = j.ax * sa + j.ay * ca;
  let rbx, rby;
  if (b.static && b.x !== undefined && b.vx === undefined) { rbx = 0; rby = 0; }
  else {
    const cb = Math.cos(b.angle), sb = Math.sin(b.angle);
    rbx = j.bx * cb - j.by * sb; rby = j.bx * sb + j.by * cb;
  }
  const pax = a.x + rax, pay = a.y + ray;
  const pbx = b.x + rbx, pby = b.y + rby;
  // Velocity constraint: anchor points must share velocity.
  const vax = a.vx - a.av * ray, vay = a.vy + a.av * rax;
  const vbx = (b.vx || 0) - (b.av || 0) * rby, vby = (b.vy || 0) + (b.av || 0) * rbx;
  const rvx = vbx - vax, rvy = vby - vay;
  // Positional bias, small so the joint settles instead of snapping.
  const biasX = (pbx - pax) * 0.2 / STEP, biasY = (pby - pay) * 0.2 / STEP;
  const k00 = a.invMass + (b.invMass || 0) + a.invInertia * ray * ray + (b.invInertia || 0) * rby * rby;
  const k01 = -a.invInertia * rax * ray - (b.invInertia || 0) * rbx * rby;
  const k11 = a.invMass + (b.invMass || 0) + a.invInertia * rax * rax + (b.invInertia || 0) * rbx * rbx;
  const det = k00 * k11 - k01 * k01;
  if (Math.abs(det) < 1e-9) return;
  // We want the new relative velocity to be -bias (closing the gap), so the
  // impulse solves K*j = -(rv + bias): the minus sign matters — without it the
  // joint feeds energy in and explodes.
  const bx2 = -(rvx + biasX), by2 = -(rvy + biasY);
  const jx = (k11 * bx2 - k01 * by2) / det;
  const jy = (-k01 * bx2 + k00 * by2) / det;
  applyImpulse(a, -jx, -jy, pax, pay);
  if (b.invMass) applyImpulse(b, jx, jy, pbx, pby);
}

/** Distance joint: keeps body a's centre exactly `len` from the anchor point —
 *  a rope. Used by the pendulum: the ball swings on a rope, it is not pinned. */
export function addDist(world, a, anchor, len) {
  const j = { type: 'dist', a, b: anchor, len };
  world.joints.push(j);
  return j;
}

function solveDist(j) {
  const a = j.a, b = j.b;
  const dx = a.x - b.x, dy = a.y - b.y;
  const d = Math.hypot(dx, dy) || 0.0001;
  const nx = dx / d, ny = dy / d;
  const vn = a.vx * nx + a.vy * ny;
  const err = d - j.len;
  // Radial velocity needed to close the gap, plus the existing radial speed.
  const bias = err * 0.15 / STEP;
  const jn = (vn + bias) * a.mass;
  a.vx -= jn * nx * a.invMass;
  a.vy -= jn * ny * a.invMass;
  // A little direct positional correction so the rope never visibly stretches.
  const corr = Math.max(-2, Math.min(2, err * 0.2));
  a.x -= nx * corr; a.y -= ny * corr;
}

/** Advance the world one fixed step. onImpact(a, b, speed, x, y) reports hard hits. */
export function stepWorld(world, onImpact) {
  const dt = STEP;
  for (const b of world.bodies) {
    if (b.static || b.sleeping) continue;
    b.vy += GRAVITY * dt;
    // Gentle air drag so nothing spins forever: 0.9999 per substep is about
    // 1% a second — the 0.999 that was here ate 20% a second and a rolling
    // ball stopped before it reached the far side of the bench.
    b.vx *= 0.9999; b.vy *= 0.99995; b.av *= 0.9995;
    b.x += b.vx * dt; b.y += b.vy * dt; b.angle += b.av * dt;
  }
  // Collisions, a few solver passes for stable stacks.
  for (let pass = 0; pass < 3; pass++) {
    const list = world.bodies;
    for (let i = 0; i < list.length; i++) {
      for (let k = i + 1; k < list.length; k++) {
        const a = list[i], b = list[k];
        if (a.static && b.static) continue;
        if (a.sleeping && b.sleeping) continue;
        // Cheap broadphase: bounding circles.
        const ra = a.shape === 'circle' ? a.r : Math.hypot(a.w, a.h) / 2;
        const rb = b.shape === 'circle' ? b.r : Math.hypot(b.w, b.h) / 2;
        const dx = b.x - a.x, dy = b.y - a.y;
        if (dx * dx + dy * dy > (ra + rb) * (ra + rb)) continue;
        const c = collide(a, b);
        if (!c) continue;
        if (a.sleeping || b.sleeping) {
          const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
          if (Math.hypot(rvx, rvy) > 60) { wake(a); wake(b); }
          else continue;
        }
        solveContact(a, b, c, pass === 0 ? onImpact : null);
      }
    }
    for (const j of world.joints) {
      if (j.type === 'dist') solveDist(j);
      else solvePivot(j);
    }
  }
  // Finite guard: a bad contact must never turn a body into NaN and poison the
  // whole world. Clamp absurd speeds instead of letting them grow.
  for (const b of world.bodies) {
    if (b.static) continue;
    if (!Number.isFinite(b.vx)) b.vx = 0;
    if (!Number.isFinite(b.vy)) b.vy = 0;
    if (!Number.isFinite(b.av)) b.av = 0;
    if (!Number.isFinite(b.x)) b.x = b.homeX;
    if (!Number.isFinite(b.y)) b.y = b.homeY;
    b.vx = Math.max(-4000, Math.min(4000, b.vx));
    b.vy = Math.max(-4000, Math.min(4000, b.vy));
    b.av = Math.max(-40, Math.min(40, b.av));
  }
  // Sleeping: a body that has barely moved for half a second rests.
  for (const b of world.bodies) {
    if (b.static || b.sleeping) continue;
    const speed = Math.hypot(b.vx, b.vy);
    if (speed < 9 && Math.abs(b.av) < 0.15) {
      b.sleepTime += dt;
      if (b.sleepTime > 0.5) { b.sleeping = true; b.vx = 0; b.vy = 0; b.av = 0; }
    } else b.sleepTime = 0;
  }
  world.time += dt;
}

/** Snapshot a body's transform so RESET can put the machine back as built. */
export function snapshotBody(b) {
  return { x: b.x, y: b.y, angle: b.angle, vx: 0, vy: 0, av: 0 };
}
export function restoreBody(b, s) {
  b.x = s.x; b.y = s.y; b.angle = s.angle; b.vx = 0; b.vy = 0; b.av = 0;
  b.sleeping = false; b.sleepTime = 0; b.moved = false; b.hit = false; b.exploded = false;
}
