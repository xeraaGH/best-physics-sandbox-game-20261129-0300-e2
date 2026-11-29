// Chainworks render — drawing only: the workshop, textured materials, force
// effects and overlays. The playfield is 980 x 644 and the canvas is exactly
// that size, so coordinates here are canvas pixels.
import { BENCH_TOP, PALETTE, PLAY } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function woodGrain(ctx, x, y, w, h, base, dark) {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = dark;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const gy = y + (h * i) / 4;
    ctx.beginPath();
    ctx.moveTo(x + 2, gy);
    ctx.bezierCurveTo(x + w * 0.3, gy - 2, x + w * 0.6, gy + 2, x + w - 2, gy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  switch (b.kind) {
    case 'domino': {
      woodGrain(ctx, -b.w / 2, -b.h / 2, b.w, b.h, '#e8d9b0', '#a98f5f');
      ctx.fillStyle = '#f2e6c9';
      ctx.fillRect(-b.w / 2 + 1, -b.h / 2 + 1, b.w - 2, b.h - 2);
      ctx.strokeStyle = '#8a6134';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-b.w / 2 + 1, -b.h / 2 + 1, b.w - 2, b.h - 2);
      ctx.fillStyle = '#241708';
      ctx.beginPath(); ctx.arc(0, -b.h / 4, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, b.h / 4, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a6134';
      ctx.beginPath(); ctx.moveTo(-b.w / 2 + 2, 0); ctx.lineTo(b.w / 2 - 2, 0); ctx.stroke();
      break;
    }
    case 'ball':
    case 'pendulumBall': {
      const g = ctx.createRadialGradient(-5, -6, 2, 0, 0, b.r + 2);
      g.addColorStop(0, '#e8eef2');
      g.addColorStop(0.55, '#9aa7b1');
      g.addColorStop(1, '#5d6b76');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3d4750';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(-6, -7, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'ramp': {
      woodGrain(ctx, -b.w / 2, -b.h / 2, b.w, b.h, PALETTE.wood, PALETTE.woodDark);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.fillStyle = '#5d3f1d';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.arc(i * 36, 0, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'seesaw': {
      woodGrain(ctx, -b.w / 2, -b.h / 2, b.w, b.h, '#d9a860', PALETTE.woodDark);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a5a17';
      ctx.stroke();
      break;
    }
    case 'fulcrum': {
      ctx.fillStyle = PALETTE.metalDark;
      ctx.beginPath();
      ctx.moveTo(-b.w / 2, b.h / 2); ctx.lineTo(b.w / 2, b.h / 2); ctx.lineTo(0, -b.h / 2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4a545e';
      ctx.lineWidth = 1.5; ctx.stroke();
      break;
    }
    case 'spring': {
      ctx.fillStyle = '#3d4750';
      ctx.fillRect(-b.w / 2, -4, b.w, 8);
      ctx.strokeStyle = '#d9d9d9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const x = -b.w / 2 + 6 + (i * (b.w - 12)) / 4;
        const y = -4 - (i % 2 === 0 ? 0 : 8);
        if (i === 0) ctx.moveTo(x, -4); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, 6);
      break;
    }
    case 'tnt': {
      const g = ctx.createLinearGradient(-b.w / 2, 0, b.w / 2, 0);
      g.addColorStop(0, '#a93226'); g.addColorStop(0.5, '#e74c3c'); g.addColorStop(1, '#922b21');
      ctx.fillStyle = g;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.strokeStyle = '#5d130c';
      ctx.lineWidth = 2;
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.fillStyle = '#f5c542';
      ctx.fillRect(-b.w / 2, -b.h / 2 + 8, b.w, 4);
      ctx.fillRect(-b.w / 2, b.h / 2 - 12, b.w, 4);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 1);
      break;
    }
    case 'wallBlock': {
      ctx.fillStyle = '#a34d3a';
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.strokeStyle = '#e8d9c9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-b.w / 2, 0); ctx.lineTo(b.w / 2, 0);
      ctx.moveTo(0, -b.h / 2); ctx.lineTo(0, 0);
      ctx.moveTo(-b.w / 4, 0); ctx.lineTo(-b.w / 4, b.h / 2);
      ctx.moveTo(b.w / 4, 0); ctx.lineTo(b.w / 4, b.h / 2);
      ctx.stroke();
      ctx.strokeStyle = '#6e2f22';
      ctx.lineWidth = 2;
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      break;
    }
    case 'target': {
      ctx.fillStyle = '#f2e6c9';
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.strokeStyle = '#8a6134';
      ctx.lineWidth = 2;
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      const rings = [['#c0392b', 17], ['#f2e6c9', 12], ['#c0392b', 7], ['#f2c94c', 3]];
      for (const [color, r] of rings) {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'bell': {
      const g = ctx.createLinearGradient(-b.w / 2, 0, b.w / 2, 0);
      g.addColorStop(0, '#8a6a1f'); g.addColorStop(0.5, '#f2c94c'); g.addColorStop(1, '#8a6a1f');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-b.w / 2 + 4, b.h / 2);
      ctx.quadraticCurveTo(-b.w / 2, -b.h / 4, 0, -b.h / 2);
      ctx.quadraticCurveTo(b.w / 2, -b.h / 4, b.w / 2 - 4, b.h / 2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e5414';
      ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#5d3f1d';
      ctx.beginPath(); ctx.arc(0, b.h / 2 + 2, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'basket': {
      ctx.fillStyle = '#9a6b33';
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.strokeStyle = '#6e4520';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(-b.w / 2, i * 10); ctx.lineTo(b.w / 2, i * 10); ctx.stroke();
      }
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      break;
    }
    case 'stand':
    case 'bracket': {
      ctx.fillStyle = PALETTE.metalDark;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.strokeStyle = '#4a545e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      break;
    }
    default: {
      ctx.fillStyle = '#888';
      if (b.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    }
  }
  ctx.restore();
}

function drawBackground(ctx, buildMode) {
  // Pegboard workshop wall.
  const g = ctx.createLinearGradient(0, 0, 0, PLAY.height);
  g.addColorStop(0, PALETTE.wall);
  g.addColorStop(1, PALETTE.wallDark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PLAY.width, PLAY.height);
  ctx.fillStyle = PALETTE.peg;
  for (let y = 24; y < BENCH_TOP - 20; y += 36) {
    for (let x = 24; x < PLAY.width; x += 36) {
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // A shelf line and a pinned blueprint for the "built, not dumped" look.
  ctx.fillStyle = '#5d4326';
  ctx.fillRect(60, 92, 150, 8);
  ctx.fillStyle = '#e8dcc0';
  ctx.save();
  ctx.translate(120, 130);
  ctx.rotate(-0.02);
  ctx.fillRect(-70, -48, 140, 96);
  ctx.strokeStyle = '#8a7a5a';
  ctx.lineWidth = 1;
  ctx.strokeRect(-70, -48, 140, 96);
  ctx.strokeStyle = '#5a6a8a';
  ctx.beginPath();
  ctx.moveTo(-50, 20); ctx.lineTo(-10, -20); ctx.lineTo(30, 10); ctx.lineTo(55, -25);
  ctx.stroke();
  ctx.fillStyle = '#5a6a8a';
  ctx.font = '10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHAINWORKS No. 5', -58, 38);
  ctx.restore();
  // Workbench.
  const bg = ctx.createLinearGradient(0, BENCH_TOP, 0, PLAY.height);
  bg.addColorStop(0, PALETTE.benchTop);
  bg.addColorStop(1, PALETTE.bench);
  ctx.fillStyle = bg;
  ctx.fillRect(0, BENCH_TOP, PLAY.width, PLAY.height - BENCH_TOP);
  ctx.fillStyle = PALETTE.benchEdge;
  ctx.fillRect(0, BENCH_TOP, PLAY.width, 5);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let x = 40; x < PLAY.width; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, BENCH_TOP + 8); ctx.lineTo(x + 30, PLAY.height - 4); ctx.stroke();
  }
  // Placement grid in build mode.
  if (buildMode) {
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    for (let x = 40; x < PLAY.width; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, BENCH_TOP); ctx.stroke();
    }
    for (let y = 40; y < BENCH_TOP; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(PLAY.width, y); ctx.stroke();
    }
  }
}

function drawGhost(ctx, ghost) {
  if (!ghost.visible) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  ctx.rotate(ghost.angle);
  ctx.fillStyle = ghost.valid ? '#7ed07e' : '#e5534b';
  const fake = { kind: ghost.type, shape: ghost.type === 'ball' || ghost.type === 'pendulum' ? 'circle' : 'box', x: 0, y: 0, angle: 0, w: 0, h: 0, r: 0 };
  if (fake.shape === 'circle') {
    const r = ghost.type === 'pendulum' ? 18 : 17;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    if (ghost.type === 'pendulum') {
      ctx.strokeStyle = '#d9c8a3'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -110); ctx.stroke();
    }
  } else {
    const sizes = { domino: [16, 52], ramp: [120, 18], seesaw: [150, 14], spring: [64, 22], tnt: [34, 40], wall: [60, 60] };
    const [w, h] = sizes[ghost.type] || [40, 40];
    rr(ctx, -w / 2, -h / 2, w, h, 3);
    ctx.fill();
    if (ghost.type === 'seesaw') {
      ctx.beginPath(); ctx.moveTo(-17, h / 2); ctx.lineTo(17, h / 2); ctx.lineTo(0, h / 2 + 26); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = ghost.valid ? '#7ed07e' : '#e5534b';
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawEffects(ctx, fx) {
  const s = fx.state;
  // Motion trails: fading ribbons behind fast balls.
  if (s.trails.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#cfe3ef';
    ctx.lineCap = 'round';
    for (let i = 1; i < s.trails.length; i++) {
      const a = s.trails[i - 1], b = s.trails[i];
      if (Math.hypot(b.x - a.x, b.y - a.y) > 60) continue;
      ctx.globalAlpha = Math.max(0, 0.5 * (1 - b.life / 0.28));
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }
  for (const p of s.particles) {
    const a = 1 - p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    if (p.kind === 'puff') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 + p.life * 3), 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const r of s.rings) {
    const a = 1 - r.life / r.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.width * a + 0.5;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function drawOverlay(ctx, game) {
  const st = game.state;
  // Message banner.
  if (st.messageTime > 0 && st.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, st.messageTime);
    ctx.font = '600 15px system-ui, sans-serif';
    const w = ctx.measureText(st.message).width + 28;
    rr(ctx, (PLAY.width - w) / 2, 10, w, 30, 15);
    ctx.fillStyle = 'rgba(20,12,6,0.82)';
    ctx.fill();
    ctx.fillStyle = '#f5ead2';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(st.message, PLAY.width / 2, 26);
    ctx.restore();
  }
  // Settled without finishing.
  if (st.settled && st.mode === 'run') {
    ctx.save();
    ctx.font = '600 16px system-ui, sans-serif';
    const text = 'Machine settled — press RESET, tweak it, and trigger again.';
    const w = ctx.measureText(text).width + 28;
    rr(ctx, (PLAY.width - w) / 2, PLAY.height - 84, w, 30, 15);
    ctx.fillStyle = 'rgba(20,12,6,0.82)';
    ctx.fill();
    ctx.fillStyle = '#ffd34d';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, PLAY.width / 2, PLAY.height - 68);
    ctx.restore();
  }
  // Contract complete panel.
  if (st.mode === 'done' && st.result) {
    ctx.save();
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    ctx.fillRect(0, 0, PLAY.width, PLAY.height);
    const pw = 460, ph = 250;
    const px = (PLAY.width - pw) / 2, py = (PLAY.height - ph) / 2;
    ctx.fillStyle = '#f5ead2';
    rr(ctx, px, py, pw, ph, 14);
    ctx.fill();
    ctx.strokeStyle = '#8a6134';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#3d7a44';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CONTRACT COMPLETE!', PLAY.width / 2, py + 46);
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillStyle = '#241708';
    ctx.fillText(st.result.contract, PLAY.width / 2, py + 78);
    // Stars.
    const stars = st.result.stars;
    ctx.font = '38px system-ui, sans-serif';
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < stars ? '#e8b23a' : '#c9b896';
      ctx.fillText('★', PLAY.width / 2 + (i - 1) * 46, py + 128);
    }
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#5a4630';
    ctx.fillText(`${st.result.partsUsed} parts used  •  chain of ${st.result.chainLinks} links`, PLAY.width / 2, py + 168);
    ctx.fillStyle = '#241708';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('Pick another contract, or RESET to improve this one.', PLAY.width / 2, py + 204);
    ctx.restore();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(game) {
      const st = game.state;
      const fx = game.effects.state;
      ctx.save();
      if (fx.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
      }
      drawBackground(ctx, st.mode === 'build');
      // Pendulum ropes first, under the balls.
      for (const b of st.world.bodies) {
        if (b.kind === 'pendulumBall' && b.data.anchorX !== undefined) {
          ctx.save();
          ctx.strokeStyle = '#d9c8a3';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(b.data.anchorX, b.data.anchorY);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          ctx.fillStyle = '#8a6134';
          ctx.beginPath(); ctx.arc(b.data.anchorX, b.data.anchorY, 5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      for (const b of st.world.bodies) {
        if (b.kind === 'wall') continue;
        drawBody(ctx, b);
      }
      // Selected part highlight.
      if (st.selected) {
        ctx.save();
        ctx.strokeStyle = '#ffd34d';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2.5;
        for (const b of st.selected.bodies) {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.angle);
          if (b.shape === 'circle') {
            ctx.beginPath(); ctx.arc(0, 0, b.r + 7, 0, Math.PI * 2); ctx.stroke();
          } else {
            ctx.strokeRect(-b.w / 2 - 7, -b.h / 2 - 7, b.w + 14, b.h + 14);
          }
          ctx.restore();
        }
        ctx.restore();
      }
      drawGhost(ctx, st.ghost);
      drawEffects(ctx, game.effects);
      ctx.restore();
      // Flash after a blast.
      if (fx.flash > 0) {
        ctx.save();
        ctx.globalAlpha = fx.flash;
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, PLAY.width, PLAY.height);
        ctx.restore();
      }
      drawOverlay(ctx, game);
    },
  };
}
