// Gobble Run — boot and the screen state machine: title → stage intro → the chase →
// caught or escaped, with pause and mute. Fixed-step simulation, one rAF loop, and a
// ?shot= mode that stages a deterministic scene for the maker's screenshots.

import { FIELD, STEP } from './config.js';
import { Input } from './input.js';
import { SoundKit } from './audio.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { stageShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const input = new Input(canvas);
const sound = new SoundKit();
const renderer = new Renderer(ctx);
const params = new URLSearchParams(window.location.search);
const status = document.getElementById('status');

let best = 0;
try {
  best = Number(window.localStorage.getItem('gobble-run-best') || 0) || 0;
} catch {
  best = 0;
}

const shotName = params.get('shot');
if (shotName !== null) {
  const seed = Number(params.get('seed') || 1) || 1;
  const scene = stageShotScene(shotName, seed);
  const draw = () => {
    if (scene.screen === 'title') renderer.drawTitle(scene.world, { time: 0.4, best: 0 });
    else if (scene.screen === 'end') renderer.drawEnd(scene.world, { time: 0.4 });
    else renderer.drawPlay(scene.world, { time: 0.4, flash: null, flashT: 0, muted: false });
  };
  draw();
  window.__shotReady = true;
  window.__gobble = { world: scene.world, scene };
  window.requestAnimationFrame(draw);
} else {
  runGame();
}

function runGame() {
  const world = new World();
  world.reset((Math.random() * 1e9) | 0);
  let screen = 'title';
  let paused = false;
  let time = 0;
  let accumulator = 0;
  let last = performance.now();
  let flash = null;
  let flashT = 0;
  let runSeed = 1;

  const unlock = () => sound.unlock();
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') {
      sound.toggleMute();
    }
    if (e.code === 'KeyP' && screen === 'play') paused = !paused;
    if (e.code === 'KeyR' && screen === 'end') {
      runSeed += 1;
      world.reset(runSeed * 31 + 7);
      screen = 'intro';
      sound.stopMusic();
    }
  });

  function announce(msg) {
    if (status) status.textContent = msg;
  }

  function handleEvents(events) {
    for (const ev of events) {
      switch (ev) {
        case 'jump': sound.jump(); break;
        case 'corn': sound.corn(); break;
        case 'golden': sound.golden(); flash = 'GOLDEN CORN +250'; flashT = 1.2; break;
        case 'stumble': sound.stumble(); flash = 'STUMBLED!'; flashT = 1.1; break;
        case 'knife_hit': sound.thunk(); sound.squawk(); flash = 'KNIFED!'; flashT = 1.1; break;
        case 'grabbed': sound.grabbed(); flash = 'GRABBED — WRIGGLED FREE!'; flashT = 1.3; break;
        case 'near_miss': flash = 'Close! +25'; flashT = 0.8; break;
        case 'whistle': sound.whistle(); break;
        case 'creak': sound.noise({ dur: 0.09, vol: 0.07, freq: 2100 }); break;
        case 'search': flash = 'He lost the trail…'; flashT = 1.2; break;
        case 'winded': flash = 'Winded! Eat corn to dash again'; flashT = 1.0; break;
        default: break;
      }
    }
  }

  function startStageMusic() {
    sound.unlock();
    sound.startMusic(world.stageIndex);
  }

  function frame(now) {
    window.requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.1) dt = 0.1;
    time += dt;
    if (flashT > 0) flashT -= dt;

    const fx = { time, flash, flashT, muted: sound.muted, best };

    if (screen === 'title') {
      if (input.peekClicked() || input.anyKey) {
        input.clearClick();
        screen = 'intro';
        sound.gobble();
      }
      renderer.drawTitle(world, fx);
      return;
    }
    if (screen === 'intro') {
      if (input.peekClicked()) {
        input.clearClick();
        screen = 'play';
        startStageMusic();
      }
      renderer.drawStageIntro(world);
      return;
    }
    if (screen === 'end') {
      renderer.drawEnd(world, fx);
      return;
    }
    // play
    if (paused) {
      renderer.drawPlay(world, fx);
      renderer.drawPaused();
      return;
    }
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const intent = input.read();
      const events = world.step(STEP, intent);
      handleEvents(events);
      if (events.includes('clear')) {
        sound.clearJingle();
        if (world.over === 'escaped') {
          screen = 'end';
          sound.stopMusic();
          sound.fanfare();
          best = Math.max(best, Math.floor(world.score));
          try { window.localStorage.setItem('gobble-run-best', String(best)); } catch { /* private mode */ }
          announce('Escaped! You made it to freedom.');
        } else {
          world.advanceStage();
          screen = 'intro';
          sound.stopMusic();
          announce(`${world.stage.name}. Press Enter when ready.`);
        }
        break;
      }
      if (world.over === 'caught') {
        screen = 'end';
        sound.stopMusic();
        sound.sting();
        best = Math.max(best, Math.floor(world.score));
        try { window.localStorage.setItem('gobble-run-best', String(best)); } catch { /* private mode */ }
        announce('Caught! The farmer got his dinner.');
        break;
      }
    }
    renderer.drawPlay(world, fx);
  }

  window.__gobble = { world };
  window.requestAnimationFrame(frame);
}
