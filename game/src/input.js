// Chainworks input — mouse and keyboard on the canvas. Build mode: the ghost
// follows the pointer (snapped to the grid), a click places the part or selects
// one already there, dragging moves a selected part, R rotates, Delete removes,
// arrow keys nudge. Space triggers the machine, T resets it.
import { GRID, PARTS } from './config.js';
import { defaultAngle } from './parts.js';

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

export function createInput(canvas, game) {
  const st = game.state;

  function updateGhost(pos) {
    const g = st.ghost;
    g.x = game.snap(pos.x);
    g.y = game.snap(pos.y);
    g.visible = st.mode === 'build' && !st.dragging;
    g.valid = game.ghostValid();
  }

  canvas.addEventListener('pointermove', (event) => {
    const pos = canvasPos(canvas, event);
    if (st.dragging) {
      const dx = game.snap(pos.x) - game.snap(st.dragging.x);
      const dy = game.snap(pos.y) - game.snap(st.dragging.y);
      if (dx !== 0 || dy !== 0) {
        game.movePart(st.dragging.part, dx, dy);
        st.dragging.x = pos.x;
        st.dragging.y = pos.y;
      }
      return;
    }
    updateGhost(pos);
  });

  canvas.addEventListener('pointerdown', (event) => {
    game.audio.unlock();
    const pos = canvasPos(canvas, event);
    if (st.mode !== 'build') return;
    if (event.button === 2) {
      const part = game.bodyAt(pos.x, pos.y);
      if (part) game.deletePart(part);
      return;
    }
    if (event.button !== 0) return;
    const part = game.bodyAt(pos.x, pos.y);
    if (part) {
      st.selected = part;
      st.dragging = { part, x: pos.x, y: pos.y };
      st.ghost.visible = false;
      game.audio.click();
      return;
    }
    st.selected = null;
    updateGhost(pos);
    game.placeGhost();
  });

  canvas.addEventListener('pointerup', () => { st.dragging = null; });
  canvas.addEventListener('pointerleave', () => { st.ghost.visible = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space') {
      event.preventDefault();
      game.audio.unlock();
      if (st.mode === 'build') game.trigger();
      return;
    }
    if (code === 'KeyT') { if (st.mode !== 'build') game.reset(); return; }
    if (code === 'Escape') { st.selected = null; st.ghost.visible = true; return; }
    if (st.mode !== 'build') return;
    if (code === 'KeyR') {
      const delta = event.shiftKey ? -Math.PI / 12 : Math.PI / 12;
      if (st.selected) game.rotatePart(st.selected, delta);
      else { st.ghost.angle += delta; st.ghost.valid = game.ghostValid(); }
      game.audio.tick();
      return;
    }
    if (code === 'Delete' || code === 'Backspace') {
      if (st.selected) game.deletePart(st.selected);
      return;
    }
    if (code.startsWith('Arrow') && st.selected) {
      event.preventDefault();
      const step = event.shiftKey ? GRID * 5 : GRID;
      const dx = code === 'ArrowLeft' ? -step : code === 'ArrowRight' ? step : 0;
      const dy = code === 'ArrowUp' ? -step : code === 'ArrowDown' ? step : 0;
      game.movePart(st.selected, dx, dy);
      return;
    }
    const part = PARTS.find((p) => p.key === event.key);
    if (part) {
      st.ghost.type = part.type;
      st.ghost.angle = defaultAngle(part.type);
      st.selected = null;
      game.audio.click();
    }
  });
}
