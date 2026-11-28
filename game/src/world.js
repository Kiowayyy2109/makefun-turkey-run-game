// Gobble Run — the world: one turkey, one farmer, and everything between the farmyard
// gate and the kitchen door. Fixed-step simulation; the renderer only reads state.
// Positions are world pixels from the stage start; the turkey's world x is scrollPx +
// its screen anchor, the farmer trails `gap` pixels behind it.

import {
  FIELD, TURKEY, FARMER, STAMINA, SCORE, STAGES, KIND, PX_PER_METER,
  makeRng, clamp,
} from './config.js';

const OBSTACLES = {
  [KIND.BALE]: { w: 58, h: 58 },
  [KIND.FENCE]: { w: 86, h: 52 },
  [KIND.CRATE]: { w: 62, h: 56 },
  [KIND.OVEN]: { w: 96, h: 108 },
};

export class World {
  constructor() {
    this.reset(1);
  }

  reset(seed) {
    this.rng = makeRng(seed * 7919 + 13);
    this.score = 0;
    this.lives = 3;
    this.cornEaten = 0;
    this.nearMisses = 0;
    this.events = [];
    this.over = null; // 'caught' | 'escaped'
    this.startStage(0);
  }

  startStage(index) {
    this.stageIndex = index;
    this.stage = STAGES[index];
    this.scrollPx = 0;
    this.goalPx = this.stage.goal * PX_PER_METER;
    this.items = [];
    this.spawnCursor = 620;
    this.gatePlaced = false;
    this.turkey = {
      y: 0, vy: 0, ducking: false, hidden: false,
      stumbleT: 0, invulnT: 0, runPhase: 0, speed: 0,
    };
    this.stamina = STAMINA.max;
    this.farmer = {
      gap: FARMER.startGap, mode: 'chase', searchT: 0,
      knifeTimer: 2.6, runPhase: 0,
    };
    this.stageTime = 0;
    this.fillAhead();
  }

  turkeyWx() {
    return this.scrollPx + TURKEY.anchorX;
  }

  /** Weighted pick from the stage's obstacle mix. */
  pickKind() {
    const mix = this.stage.mix;
    let total = 0;
    for (const k in mix) total += mix[k];
    let roll = this.rng() * total;
    for (const k in mix) {
      roll -= mix[k];
      if (roll <= 0) return k;
    }
    return KIND.BALE;
  }

  /** Keep the road ahead populated; items are world-x stamped and culled behind. */
  fillAhead() {
    const horizon = this.scrollPx + FIELD.width + 520;
    while (this.spawnCursor < horizon && this.spawnCursor < this.goalPx - 260) {
      const kind = this.pickKind();
      const wx = this.spawnCursor;
      if (kind === 'corn') {
        const golden = this.rng() < 0.14;
        this.items.push({ kind: golden ? KIND.GOLDEN : KIND.CORN, wx, taken: false });
        if (this.rng() < 0.45) this.items.push({ kind: KIND.CORN, wx: wx + 56, taken: false });
        if (this.rng() < 0.2) this.items.push({ kind: KIND.CORN, wx: wx + 112, taken: false });
        this.spawnCursor += 340 + this.rng() * 260;
      } else if (kind === 'knifePost') {
        this.items.push({ kind: KIND.HANGER, wx, state: 'hang', dropY: 0, vy: 0 });
        this.spawnCursor += 430 + this.rng() * 240;
      } else if (kind === KIND.HAYSTACK) {
        this.items.push({ kind, wx });
        this.spawnCursor += 520 + this.rng() * 320;
      } else if (kind === KIND.PUDDLE) {
        this.items.push({ kind, wx, w: 110 + this.rng() * 60 });
        this.spawnCursor += 380 + this.rng() * 260;
      } else {
        const h = kind === KIND.CRATE && this.rng() < 0.4 ? 88 : undefined;
        this.items.push({ kind, wx, h, hit: false });
        this.spawnCursor += (330 + this.rng() * 300) / this.stage.speed;
      }
    }
    if (!this.gatePlaced && this.spawnCursor >= this.goalPx - 260) {
      this.items.push({ kind: 'gate', wx: this.goalPx + TURKEY.anchorX });
      this.gatePlaced = true;
    }
    const cut = this.scrollPx - 240;
    this.items = this.items.filter((it) => (it.wx ?? 0) > cut || it.kind === 'gate');
  }

  /** Is the turkey standing in a puddle (or grease slick) right now? */
  inPuddle() {
    const tx = this.turkeyWx();
    return this.items.some((it) => it.kind === KIND.PUDDLE && tx > it.wx - 10 && tx < it.wx + it.w);
  }

  /** Is the turkey inside a haystack's cover? */
  inHaystack() {
    const tx = this.turkeyWx();
    return this.items.some((it) => it.kind === KIND.HAYSTACK && tx > it.wx + 6 && tx < it.wx + 104);
  }

  step(dt, intent) {
    this.events.length = 0;
    if (this.over) return this.events;
    const t = this.turkey;
    const f = this.farmer;
    const cruise = TURKEY.cruise * this.stage.speed;
    this.stageTime += dt;

    // --- turkey verticals
    if (intent.jump && t.y === 0) {
      t.vy = TURKEY.jumpVelocity;
      t.y = 0.01;
      this.events.push('jump');
    }
    if (t.y > 0 || t.vy > 0) {
      t.vy -= TURKEY.gravity * dt;
      t.y += t.vy * dt;
      if (t.y <= 0) { t.y = 0; t.vy = 0; }
    }
    t.ducking = intent.duck && t.y === 0;
    t.hidden = t.ducking && this.inHaystack();

    // --- turkey speed
    let speed = cruise;
    if (intent.right && this.stamina > 1) speed = TURKEY.dash * (0.72 + 0.28 * this.stage.speed);
    else if (intent.left) speed = TURKEY.trot;
    if (t.stumbleT > 0) { speed = TURKEY.stumbleSpeed; t.stumbleT -= dt; }
    if (this.inPuddle() && t.y === 0) speed *= 0.55;
    if (t.hidden) speed = 0;
    t.speed = speed;
    if (intent.right && speed > cruise && t.y === 0) {
      this.stamina = Math.max(0, this.stamina - STAMINA.dashDrain * dt);
      if (this.stamina <= 0) this.events.push('winded');
    } else {
      this.stamina = Math.min(STAMINA.max, this.stamina + STAMINA.regen * dt);
    }
    this.scrollPx += speed * dt;
    t.runPhase += dt * (4 + speed * 0.045);
    this.score += (speed * dt / PX_PER_METER) * SCORE.perMeter;

    // --- farmer brain
    if (t.hidden && f.gap < 430 && f.mode === 'chase') {
      f.mode = 'search';
      f.searchT = FARMER.searchSeconds;
      this.events.push('search');
    }
    let farmerSpeed;
    if (f.mode === 'search') {
      farmerSpeed = FARMER.searchSpeed;
      f.searchT -= dt;
      if (f.searchT <= 0) f.mode = 'chase';
    } else if (speed > cruise + 4) farmerSpeed = cruise * 1.1;
    else if (speed < cruise - 4) farmerSpeed = cruise * 1.02;
    else farmerSpeed = cruise * FARMER.baseRatio;
    f.gap += (speed - farmerSpeed) * dt;
    f.runPhase += dt * (4 + farmerSpeed * 0.045);
    if (f.gap <= FARMER.catchGap) this.grabbed();

    // --- the farmer throws carving knives on the later stages
    if (this.stage.knifeRate > 0 && f.mode === 'chase' && !this.over) {
      f.knifeTimer -= dt;
      if (f.knifeTimer <= 0) {
        const [lo, hi] = FARMER.thrownKnifeEvery;
        f.knifeTimer = (lo + this.rng() * (hi - lo)) / this.stage.knifeRate;
        if (f.gap < 940) {
          this.items.push({
            kind: KIND.KNIFE, wx: this.turkeyWx() - f.gap + 46,
            vx: 640 * this.stage.speed, spin: 0, passed: false,
          });
          this.events.push('whistle');
        }
      }
    }

    if (t.invulnT > 0) t.invulnT -= dt;
    this.updateItems(dt);
    this.fillAhead();

    if (this.scrollPx >= this.goalPx && !this.over) {
      this.score += SCORE.stageClear;
      this.events.push('clear');
      if (this.stageIndex + 1 >= STAGES.length) {
        this.score += this.lives * SCORE.lifeBonus;
        this.over = 'escaped';
      }
    }
    return this.events;
  }

  grabbed() {
    const t = this.turkey;
    this.lives -= 1;
    this.events.push('grabbed');
    if (this.lives <= 0) {
      this.over = 'caught';
      return;
    }
    // Wriggled free — but shaken, and the farmer is thrown back, not gone.
    this.farmer.gap = 560;
    this.farmer.mode = 'chase';
    t.invulnT = 1.6;
    t.stumbleT = 0.5;
  }

  hurtByKnife() {
    const t = this.turkey;
    if (t.invulnT > 0) return;
    this.lives -= 1;
    this.events.push('knife_hit');
    if (this.lives <= 0) {
      this.over = 'caught';
      return;
    }
    t.invulnT = TURKEY.invulnerableSeconds;
    t.stumbleT = 0.6;
  }

  updateItems(dt) {
    const t = this.turkey;
    const tx = this.turkeyWx();
    const tLeft = tx - 26;
    const tRight = tx + 30;
    const tBottom = t.y; // height of the turkey's feet above the ground
    const tHeight = t.ducking ? TURKEY.duckHeight : TURKEY.height;

    for (const it of this.items) {
      if (it.kind === KIND.CORN || it.kind === KIND.GOLDEN) {
        if (!it.taken && Math.abs(it.wx - tx) < 44 && tBottom < 52) {
          it.taken = true;
          this.cornEaten += 1;
          this.stamina = Math.min(STAMINA.max, this.stamina + STAMINA.cornRefill);
          if (it.kind === KIND.GOLDEN) {
            this.score += SCORE.goldenCorn;
            this.events.push('golden');
          } else {
            this.score += SCORE.corn;
            this.events.push('corn');
          }
        }
        continue;
      }
      if (it.kind === KIND.KNIFE) {
        it.wx += it.vx * dt;
        it.spin += dt * 9;
        // Knives fly at standing-head height: ducking slips under, a jump into one is bad luck.
        const knifeBottom = 62; // its height band above the ground
        const knifeTop = 76;
        const turkeyTop = tBottom + tHeight;
        const overlapX = it.wx + 20 > tLeft && it.wx - 20 < tRight;
        if (overlapX && turkeyTop > knifeBottom && tBottom < knifeTop) {
          this.hurtByKnife();
          it.wx = -99999;
        } else if (!it.passed && it.wx - 20 > tRight) {
          it.passed = true;
          if (Math.abs(it.wx - tx) < 130) {
            this.nearMisses += 1;
            this.score += SCORE.nearMiss;
            this.events.push('near_miss');
          }
        }
        continue;
      }
      if (it.kind === KIND.HANGER) {
        if (it.state === 'hang' && tx > it.wx - 96) {
          it.state = 'falling';
          it.vy = 0;
          this.events.push('creak');
        } else if (it.state === 'falling') {
          it.vy += 2400 * dt;
          it.dropY += it.vy * dt;
          const height = 170 - it.dropY; // the blade's height above the ground, sinking
          if (height <= 92 && height >= 26 && Math.abs(it.wx - tx) < 40 && t.invulnT <= 0) {
            this.hurtByKnife();
            it.state = 'stuck';
          }
          if (height <= 24) it.state = 'stuck';
        }
        continue;
      }
      const box = OBSTACLES[it.kind];
      if (box && !it.hit) {
        const h = it.h ?? box.h;
        const overlapX = it.wx + box.w > tLeft + 8 && it.wx < tRight - 8;
        if (overlapX && tBottom < h - 10 && t.invulnT <= 0) {
          it.hit = true;
          t.stumbleT = TURKEY.stumbleSeconds;
          t.invulnT = TURKEY.invulnerableSeconds;
          this.events.push('stumble');
        }
      }
    }
  }

  /** Advance to the next stage, keeping score, lives and stamina. */
  advanceStage() {
    const keep = {
      score: this.score, lives: this.lives, stamina: this.stamina,
      cornEaten: this.cornEaten, nearMisses: this.nearMisses,
    };
    this.startStage(this.stageIndex + 1);
    Object.assign(this, keep);
    this.stamina = keep.stamina;
  }
}
