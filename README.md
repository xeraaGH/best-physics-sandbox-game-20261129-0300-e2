# Chainworks — Build the Machine, Pull the Trigger

[![make.fun bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/xeraaGH/best-physics-sandbox-game-20261129-0300-e2/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/xeraaGH/best-physics-sandbox-game-20261129-0300-e2/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A goal-driven chain-reaction (Rube-Goldberg) machine workshop, built for the
[make.fun "Make the best physics sandbox game" bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).
Not a free-play sandbox: every machine you build is built to do a job.

## How it plays

1. **Build** — pick parts from the toolbar along the bottom (domino, steel ball,
   wood ramp, seesaw, pendulum, spring pad, TNT barrel, wall block), drag them
   onto the workbench, rotate with **R**, nudge with the arrow keys, delete
   with right-click or **Delete**. Parts snap to a light grid.
2. **Pick a contract** — five jobs in the side panel, each with a star rating:
   Topple the Trio, Ring the Bell, Sink the Shot, Light the Fuse, Domino Run.
   Finishing with fewer parts than par earns three stars.
3. **Trigger** — press the big red **TRIGGER** button (or **Space**) and watch
   the cascade: dominoes fall, the ball rolls, TNT goes off, the bell rings.
   Big impacts kick in slow motion, sparks fly, the bench shakes.
4. **Rebuild** — one click resets the machine as built, so you iterate:
   build, break, improve.

The HUD shows parts used, chain links as the cascade fires, targets hit, and
the best stars per contract. All sound is synthesised with WebAudio — clicks,
clacks, booms, a bell — no audio files.

## Physics

A small 2D rigid-body engine written from scratch in plain JavaScript
(`game/src/physics.js`): circles and boxes, gravity, impulse collisions with
restitution and friction, pivot joints for the seesaw, a rope (distance) joint
for the pendulum, and sleeping bodies so stacks stay fair and stable. Fixed
120 Hz timestep. No library.

## Play it

Static files, no build step, no network request:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. Desktop Chrome, keyboard
and mouse.

## Layout

- `game/index.html` — page shell: header, workbench canvas, contracts panel, parts toolbar
- `game/src/config.js` — tuning, palette, layout, parts list
- `game/src/physics.js` — the rigid-body engine
- `game/src/parts.js` — part and fixture factories
- `game/src/machine.js` — the five contracts and the starter machines
- `game/src/world.js` — game state: build / trigger / run / done, chain tracking, TNT
- `game/src/render.js` — canvas drawing: textured materials, force effects, overlays
- `game/src/effects.js` — particles, impact rings, motion trails, shake, slow motion
- `game/src/input.js` — mouse and keyboard: place, drag, rotate, nudge, delete
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|end|contract`)
- `main.ts` — builds the submission dossier (`dossier.json`)
- `serve.ts` — tiny static server for local play
- `shots.json` — the four screenshots and their `?shot=` queries

## Screenshots

Four real renders of the game's own code at 1280×800, in `screenshots/`:
`1-start.jpg` (the workshop with a pre-built machine), `2-play.jpg` (the TNT
blast mid-cascade, the cover), `3-end.jpg` (contract complete, three stars),
`4-contract.jpg` (the basket contract, another job).
