# Gobble Run — The Great Turkey Escape

[![make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![entry rank](https://make.fun/badge/turkey-run-game-01/Kiowayyy2109/makefun-turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![entry reward](https://make.fun/badge/turkey-run-game-01/Kiowayyy2109/makefun-turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A Thanksgiving escape game for the [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01) bounty on [make.fun](https://make.fun). You are the turkey. Thanksgiving is coming, the oven is hot, the carving knife is sharp, and Farmer Brown is right behind you — run!

## The game

A side-scrolling chase across **three stages** — the Sunrise Farmyard, the Apple Orchard, and The Kitchen Dash — each ending at a Freedom Gate. The farmer is a real pursuer: he closes in when you stumble, throws carving knives from stage 2, drops hanging knives on you in the kitchen, and **searches** when you break his line of sight. Duck into a haystack (or a flour-sack pile) and he loses the trail — stay hidden until he gives up, but don't dawdle: he checks the obvious places.

- **Move** — ←/→ (or A/D) trot and dash, ↑/W/Space jump, ↓/S duck and hide
- **Dash stamina** — dashing drains the bar; corn refills it, golden corn is worth 250 points
- **Hazards** — bales, fences and crates to hurdle; ovens that block the kitchen; puddles and grease that slow you; thrown and falling knives to duck
- **Scoring** — distance, corn, near-miss bonuses for knives that whistle past, stage-clear and escape bonuses, three feather lives
- **Sound** — fully synthesized WebAudio effects and a per-stage folk loop (gobbles included); no audio files
- **Screens** — title with the story and controls, a briefing before each stage, caught and escaped endings with your run stats, pause (P) and mute (M)

Everything is drawn in code — autumn-palette canvas art, no image assets — and the game is plain static files: no build step, no libraries, no network requests.

## Play it

Serve the game folder and open it in a desktop browser:

```
node serve.ts        # serves this repo on http://localhost:8080
# open http://localhost:8080/game/ … or serve game/ directly as the site root
```

Deterministic screenshot scenes (used for the shots in `screenshots/`) live at `game/index.html?shot=title|farm|kitchen|escaped&seed=1` — see `shots.json`.

## How the hand-in works

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`). Before copying, it pre-flights the source tree with the same refusal rules the dossier builder applies, and after writing it reports the dossier's byte count. Try it locally:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/src/` — one module per job: `config.js` (every constant), `input.js`, `audio.js` (synth SFX + music), `sprites.js` (all the art), `world.js` (the simulation: farmer AI, spawner, collisions), `render.js` (scenery, HUD, screens), `shots.js` (the screenshot scenes), `main.js` (boot and the screen state machine)
- `screenshots/` — the four hand-in shots; `shots.json` — how each was produced
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
