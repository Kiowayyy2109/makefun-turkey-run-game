// Gobble Run — every sound is synthesized with WebAudio; the game ships no audio files.
// A SoundKit owns the context, a mute flag, the one-shot effects (gobble, jump, corn ding,
// knife whistle, stumble thud, the alarm squawk when the farmer is close) and a small
// step-sequenced folk loop that changes key colour per stage.

const MELODY = [0, 2, 4, 7, 4, 2, 4, 9, 7, 4, 2, 0, 2, 4, 2, 0];
const BASS = [0, -1, -1, 0, -1, -1, 5, -1, 0, -1, -1, 0, -1, 7, -1, 5];
const STAGE_ROOT = [220, 196, 174.61]; // A3, G3, F3 — the run sinks as it nears the kitchen

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.step = 0;
    this.stage = 0;
  }

  /** Create the context on the first user gesture (browsers refuse it before one). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone({ freq = 440, end = null, type = 'square', dur = 0.15, vol = 0.2, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (end !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.12, vol = 0.18, delay = 0, freq = 1200 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, (dur * this.ctx.sampleRate) | 0);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  jump() { this.tone({ freq: 300, end: 640, type: 'square', dur: 0.14, vol: 0.12 }); }
  dash() { this.noise({ dur: 0.16, vol: 0.1, freq: 900 }); }
  corn() {
    this.tone({ freq: 880, type: 'sine', dur: 0.09, vol: 0.16 });
    this.tone({ freq: 1318, type: 'sine', dur: 0.14, vol: 0.14, delay: 0.06 });
  }
  golden() {
    [660, 880, 1108, 1318].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.16, vol: 0.16, delay: i * 0.07 }));
  }
  gobble() {
    for (let i = 0; i < 5; i += 1) {
      this.tone({ freq: 340 + (i % 2) * 90, end: 240, type: 'sawtooth', dur: 0.07, vol: 0.1, delay: i * 0.075 });
    }
  }
  whistle() { this.tone({ freq: 1900, end: 900, type: 'sine', dur: 0.28, vol: 0.07 }); }
  thunk() { this.noise({ dur: 0.1, vol: 0.22, freq: 300 }); this.tone({ freq: 120, end: 60, dur: 0.12, vol: 0.2 }); }
  stumble() { this.thunk(); this.tone({ freq: 500, end: 180, type: 'square', dur: 0.2, vol: 0.12, delay: 0.03 }); }
  squawk() {
    this.tone({ freq: 1250, end: 700, type: 'sawtooth', dur: 0.16, vol: 0.14 });
    this.tone({ freq: 1250, end: 700, type: 'sawtooth', dur: 0.16, vol: 0.14, delay: 0.2 });
  }
  grabbed() {
    this.squawk();
    this.tone({ freq: 220, end: 55, type: 'sawtooth', dur: 0.5, vol: 0.2, delay: 0.1 });
  }
  clearJingle() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.22, vol: 0.16, delay: i * 0.11 }));
  }
  fanfare() {
    [392, 523, 659, 784, 659, 784, 1046, 1318].forEach((f, i) =>
      this.tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.16, delay: i * 0.13 }));
    this.gobble();
  }
  sting() {
    [330, 311, 294, 262].forEach((f, i) => this.tone({ freq: f, type: 'sawtooth', dur: 0.3, vol: 0.14, delay: i * 0.17 }));
  }

  /** Start (or retune) the background loop for a stage; call stopMusic on end screens. */
  startMusic(stage) {
    this.stage = stage;
    if (!this.ctx || this.musicTimer !== null) return;
    const beatMs = 214;
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx) return;
      const root = STAGE_ROOT[this.stage] || STAGE_ROOT[0];
      const i = this.step % 16;
      const semi = (n) => root * Math.pow(2, n / 12);
      if (BASS[i] >= 0) this.tone({ freq: semi(BASS[i]) / 2, type: 'triangle', dur: 0.2, vol: 0.11 });
      this.tone({ freq: semi(MELODY[i]), type: 'square', dur: 0.11, vol: 0.045 });
      if (i % 4 === 2) this.noise({ dur: 0.03, vol: 0.03, freq: 6000 });
      this.step += 1;
    }, beatMs);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
