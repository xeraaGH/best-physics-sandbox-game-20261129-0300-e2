// Chainworks effects — particles, impact rings, motion trails and screen shake.
// Pure presentation: nothing here touches the physics, so a chaotic cascade can
// look dramatic without ever changing how it resolves.
import { createRandom } from './random.js';

export function createEffects(seed) {
  const rand = createRandom(seed);
  const state = {
    particles: [], // {x,y,vx,vy,life,maxLife,size,color,grav,kind}
    rings: [],     // {x,y,r,maxR,life,maxLife,color,width}
    trails: [],    // {x,y,life} for fast balls, drawn as a fading ribbon
    shake: 0,      // px of screen shake, decays every frame
    slowmo: 0,     // seconds of slow motion left
    flash: 0,      // white flash alpha after a TNT blast
  };

  function burst(x, y, opts) {
    const n = opts.n || 14;
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2;
      const sp = (opts.speed || 220) * (0.3 + rand() * 0.9);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opts.up || 60),
        life: 0, maxLife: 0.4 + rand() * 0.5,
        size: 1.5 + rand() * 3,
        color: opts.colors[Math.floor(rand() * opts.colors.length)],
        grav: opts.grav ?? 900,
        kind: opts.kind || 'dot',
      });
    }
  }

  return {
    state,
    spark(x, y, n) {
      burst(x, y, { n: n || 12, speed: 320, colors: ['#ffd34d', '#ff9a3d', '#fff3b0', '#ff6b35'], up: 120, grav: 700 });
    },
    dust(x, y, n) {
      burst(x, y, { n: n || 8, speed: 90, colors: ['#cbb693', '#b39b72', '#d9c8a3'], up: 30, grav: 120, kind: 'puff' });
    },
    smoke(x, y, n) {
      burst(x, y, { n: n || 10, speed: 60, colors: ['#8a8a8a', '#6f6f6f', '#a8a8a8'], up: 90, grav: -60, kind: 'puff' });
    },
    boom(x, y) {
      burst(x, y, { n: 42, speed: 520, colors: ['#ffd34d', '#ff7b2f', '#ff3d2e', '#fff3b0'], up: 160, grav: 500 });
      this.smoke(x, y, 16);
      state.rings.push({ x, y, r: 8, maxR: 190, life: 0, maxLife: 0.55, color: '#ffb347', width: 5 });
      state.rings.push({ x, y, r: 4, maxR: 130, life: 0, maxLife: 0.4, color: '#fff3b0', width: 3 });
      state.shake = Math.max(state.shake, 13);
      state.flash = 0.35;
    },
    ring(x, y, color) {
      state.rings.push({ x, y, r: 4, maxR: 46, life: 0, maxLife: 0.35, color: color || '#ffffff', width: 2.5 });
    },
    trail(x, y) {
      state.trails.push({ x, y, life: 0 });
      if (state.trails.length > 90) state.trails.splice(0, state.trails.length - 90);
    },
    kickShake(amount) { state.shake = Math.max(state.shake, amount); },
    kickSlowmo(seconds) { state.slowmo = Math.max(state.slowmo, seconds); },

    /** Advance particles/rings/shake by dt seconds of real time. */
    update(dt) {
      for (const p of state.particles) {
        p.life += dt;
        p.vy += p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 0.985;
      }
      state.particles = state.particles.filter((p) => p.life < p.maxLife);
      for (const r of state.rings) { r.life += dt; r.r = 8 + (r.maxR - 8) * (r.life / r.maxLife); }
      state.rings = state.rings.filter((r) => r.life < r.maxLife);
      for (const t of state.trails) t.life += dt;
      state.trails = state.trails.filter((t) => t.life < 0.28);
      state.shake = Math.max(0, state.shake - dt * 26);
      state.slowmo = Math.max(0, state.slowmo - dt);
      state.flash = Math.max(0, state.flash - dt * 1.4);
    },

    /** Current time scale: 0.35 while slow motion lasts, else 1. */
    timeScale() { return state.slowmo > 0 ? 0.35 : 1; },
  };
}
