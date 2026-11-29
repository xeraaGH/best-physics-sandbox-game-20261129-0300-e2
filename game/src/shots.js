// Chainworks screenshot scenes — each one plays the real rules forward from a
// fresh world for a fixed number of steps, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { CONTRACTS } from './machine.js';

/** Stage `name` on `game` and return nothing; main.js draws it after this. */
export function stageShot(name, game) {
  const st = game.state;
  if (name === 'play') {
    game.loadContract(0, true);
    game.trigger();
    // Step until the TNT has just detonated, then a few more frames so the
    // blast, the flying targets and the sparks are all in the air: the
    // dramatic mid-cascade moment, not the quiet roll-up to it.
    let i = 0;
    for (; i < 300 && !st.blewUp; i++) game.step();
    // Only a few frames past the blast: the explosion is mid-bloom and the
    // targets are just starting to fly, but the contract has not completed
    // yet, so no completion panel covers the action.
    for (let k = 0; k < 5; k++) game.step();
    return;
  }
  if (name === 'end') {
    game.loadContract(0, true);
    game.trigger();
    for (let i = 0; i < 600 && st.mode !== 'done'; i++) game.step();
    // Let the dust settle a beat so the complete panel reads cleanly.
    for (let i = 0; i < 20; i++) game.step();
    return;
  }
  if (name === 'contract') {
    // A different job: the basket contract, machine built, waiting to trigger.
    game.loadContract(2, true);
    return;
  }
  // start: the workshop with a pre-built machine and the toolbar.
  game.loadContract(0, true);
}

export { CONTRACTS };
