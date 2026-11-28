// Gobble Run — tuning constants and the stage table.
// Everything the world and the renderer agree on lives here: the field size, the turkey's
// body, the farmer's temper, and the three stages of the escape (farmyard, orchard, kitchen).

export const FIELD = { width: 1280, height: 720, groundY: 604 };
export const STEP = 1 / 60;
export const PX_PER_METER = 46;

export const TURKEY = {
  anchorX: 318,          // where the turkey sits on screen; the world scrolls past it
  width: 66,
  height: 56,
  duckHeight: 34,
  jumpVelocity: 1010,
  gravity: 2650,
  cruise: 336,           // px/s the world scrolls at a comfortable run
  trot: 228,             // holding back (also the speed while sizing up a hiding spot)
  dash: 492,             // burst speed while stamina lasts
  stumbleSpeed: 118,
  stumbleSeconds: 0.9,
  invulnerableSeconds: 1.5,
};

export const FARMER = {
  startGap: 540,         // px behind the turkey when a stage begins
  catchGap: 30,          // a hand's reach: at this gap the turkey is grabbed
  visibleGap: 760,       // closer than this and he is on screen
  baseRatio: 0.965,      // of the turkey's cruise: he almost keeps up, never quite
  chaseRatio: 1.09,      // of the turkey's current speed while he can see it run
  searchSpeed: 42,       // while he pokes a haystack the turkey vanished into
  searchSeconds: 1.5,
  thrownKnifeEvery: [3.4, 5.2], // seconds between knife throws (stage 2 and 3)
};

export const STAMINA = { max: 100, dashDrain: 30, regen: 17, cornRefill: 26 };

export const SCORE = {
  perMeter: 2,
  corn: 50,
  goldenCorn: 250,
  nearMiss: 25,
  stageClear: 500,
  lifeBonus: 300,
};

// The three stages of the escape. `goal` is metres to the Freedom Gate; `speed` multiplies
// the cruise; `mix` weights the obstacle spawner; `theme` picks the renderer's palette.
export const STAGES = [
  {
    name: 'Stage 1 · Sunrise Farmyard',
    short: 'SUNRISE FARMYARD',
    goal: 700,
    speed: 1.0,
    knifeRate: 0,
    mix: { bale: 30, fence: 26, puddle: 14, haystack: 12, corn: 18 },
    theme: 'farm',
  },
  {
    name: 'Stage 2 · Apple Orchard',
    short: 'APPLE ORCHARD',
    goal: 850,
    speed: 1.12,
    knifeRate: 0.55,
    mix: { bale: 20, crate: 26, puddle: 12, haystack: 12, corn: 18, knifePost: 12 },
    theme: 'orchard',
  },
  {
    name: 'Stage 3 · The Kitchen Dash',
    short: 'THE KITCHEN DASH',
    goal: 1000,
    speed: 1.24,
    knifeRate: 1.0,
    mix: { oven: 30, crate: 14, puddle: 10, haystack: 10, corn: 16, knifePost: 20 },
    theme: 'kitchen',
  },
];

export const KIND = {
  BALE: 'bale',
  FENCE: 'fence',
  CRATE: 'crate',
  OVEN: 'oven',
  PUDDLE: 'puddle',
  HAYSTACK: 'haystack',
  CORN: 'corn',
  GOLDEN: 'golden',
  KNIFE: 'knife',       // thrown, flies at head height
  HANGER: 'hanger',     // a carving knife hanging over the path, drops as the turkey nears
};

/** A small deterministic RNG (mulberry32) so screenshot scenes and practice runs repeat. */
export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
