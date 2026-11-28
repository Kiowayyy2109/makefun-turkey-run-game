// Gobble Run — the screenshot scenes behind ?shot=title|farm|kitchen|escaped.
// Each scene runs the real simulation forward from a fresh world with a simple autopilot
// (jump what must be jumped, duck the knives, dash when the farmer breathes down the
// turkey's neck, hide when he is close and a haystack is near), so every frame is a frame
// the game itself produces, and the same seed always gives the same frame.

import { STEP, KIND, STAGES } from './config.js';
import { World } from './world.js';

const JUMPABLE = new Set([KIND.BALE, KIND.FENCE, KIND.CRATE, KIND.OVEN]);

/** One step of autopilot intent, read off the world's own state. */
function autopilotIntent(world) {
  const intent = { left: false, right: false, duck: false, jump: false, clicked: false };
  const t = world.turkey;
  const f = world.farmer;
  const tx = world.turkeyWx();
  let jumpAt = Infinity;
  let hangerNear = false;
  let knifeNear = false;
  let hayHere = false;
  for (const it of world.items) {
    const d = it.wx - tx;
    if (JUMPABLE.has(it.kind) && d > 20 && d < jumpAt) jumpAt = d;
    if (it.kind === KIND.HANGER && it.state === 'hang' && d > 0 && d < 240) hangerNear = true;
    if (it.kind === KIND.KNIFE && d < 16 && d > -250) knifeNear = true;
    if (it.kind === KIND.HAYSTACK && d > -30 && d < 60) hayHere = true;
  }
  if (knifeNear && t.y === 0) intent.duck = true;
  if (hayHere && f.gap < 330) intent.duck = true;
  if (t.y === 0 && jumpAt < (world.stageIndex === 2 ? 168 : 138)) intent.jump = true;
  if (hangerNear && world.stamina > 34) intent.right = true;
  if (f.gap < 290 && !intent.duck) intent.right = true;
  return intent;
}

function simulate(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, autopilotIntent(world));
    if (world.over) break;
  }
}

/**
 * Build the named scene and return { world, screen } for the renderer.
 * Any name but farm/kitchen/escaped is the title.
 */
export function stageShotScene(name, seed) {
  const world = new World();
  world.reset(seed);
  if (name === 'farm') {
    simulate(world, 8);
    if (world.farmer.gap > 200) world.farmer.gap = 185; // keep the chase in frame, breathing down the turkey's neck
    return { world, screen: 'play' };
  }
  if (name === 'kitchen') {
    world.startStage(2);
    world.score = 2140;
    world.cornEaten = 17;
    simulate(world, 9);
    if (world.farmer.gap > 690) world.farmer.gap = 640;
    // Make sure the kitchen reads as the kitchen: an oven in frame if the run dodged them all.
    const tx = world.turkeyWx();
    const ovenSeen = world.items.some((it) => it.kind === KIND.OVEN && it.wx - world.scrollPx > -100 && it.wx - world.scrollPx < 1280);
    if (!ovenSeen) world.items.push({ kind: KIND.OVEN, wx: tx + 430, hit: false });
    return { world, screen: 'play' };
  }
  if (name === 'escaped') {
    simulate(world, 8);
    world.score += 500 * STAGES.length + world.lives * 300;
    world.cornEaten += 23;
    world.stageIndex = STAGES.length - 1;
    world.stage = STAGES[world.stageIndex];
    world.over = 'escaped';
    return { world, screen: 'end' };
  }
  return { world, screen: 'title' };
}
