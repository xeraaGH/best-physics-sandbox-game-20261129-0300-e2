// Chainworks — tuning, palette and layout in one place.
// The playfield is the canvas area: 980 x 644 logical pixels. The renderer draws
// the canvas at exactly this size, so no rule below depends on the window.
export const VIEW = { width: 1280, height: 800 };
export const PLAY = { width: 980, height: 644 };
export const BENCH_TOP = 600; // y of the workbench surface inside the play area
export const GRID = 10; // placement snap, px

/** Fixed physics step: 120 Hz, two substeps per 60 fps frame. */
export const STEP = 1 / 120;
export const GRAVITY = 1500; // px / s^2 — heavy enough to feel weighty

export const PALETTE = {
  wall: '#3b2a1a',
  wallDark: '#2e2114',
  peg: '#4a3624',
  bench: '#8a5a2e',
  benchEdge: '#6e4520',
  benchTop: '#a9713a',
  wood: '#c89a5b',
  woodDark: '#8a6134',
  metal: '#b9c4cc',
  metalDark: '#7d8b96',
  brass: '#d9a441',
  red: '#c0392b',
  cream: '#f2e6c9',
  ink: '#241708',
  panel: '#f5ead2',
  panelDark: '#e8d9b8',
  accent: '#c0392b',
  green: '#3d7a44',
  gold: '#e8b23a',
};

export const PART_COST = { domino: 1, ball: 1, ramp: 1, seesaw: 1, pendulum: 1, spring: 1, tnt: 2, wall: 1 };

/** Toolbar parts, in order, with the key that selects each one. */
export const PARTS = [
  { type: 'domino', name: 'Domino', key: '1', blurb: 'Falls over, knocks the next' },
  { type: 'ball', name: 'Steel Ball', key: '2', blurb: 'Heavy roller, great starter' },
  { type: 'ramp', name: 'Wood Ramp', key: '3', blurb: 'Roll things downhill' },
  { type: 'seesaw', name: 'Seesaw', key: '4', blurb: 'Pivots — fling things up' },
  { type: 'pendulum', name: 'Pendulum', key: '5', blurb: 'Swings, smashes on return' },
  { type: 'spring', name: 'Spring Pad', key: '6', blurb: 'Launches whatever lands' },
  { type: 'tnt', name: 'TNT Barrel', key: '7', blurb: 'Boom. Chain it carefully' },
  { type: 'wall', name: 'Wall Block', key: '8', blurb: 'Stops, guides, holds a stack' },
];

/** A placed part's footprint, used for the ghost preview and the toolbar icons. */
export const PART_SIZE = {
  domino: { w: 16, h: 52 },
  ball: { r: 20 },
  ramp: { w: 120, h: 18 },
  seesaw: { w: 150, h: 14 },
  pendulum: { r: 18, len: 110 },
  spring: { w: 64, h: 22 },
  tnt: { w: 34, h: 40 },
  wall: { w: 60, h: 60 },
};
