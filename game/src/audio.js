// All sound effects are synthesized with WebAudio — no audio files ship in
// the game. The context is created lazily on the first user gesture, so the
// title screen stays silent until the player interacts.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
      const length = Math.floor(this.ctx.sampleRate * 0.4);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch (err) {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (err) {
      // Sound is garnish; a failure must never break the game.
    }
  }

  noise(dur, vol = 0.3, filterFreq = 1800, delay = 0) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (err) {
      // Sound is garnish; a failure must never break the game.
    }
  }

  // Tom's gobble: two low honks, the second a touch lower.
  gobble() {
    this.tone(320, 0.09, 'square', 0.22, 240);
    this.tone(280, 0.12, 'square', 0.22, 200, 0.09);
  }

  jump() {
    this.tone(280, 0.14, 'sine', 0.3, 620);
  }

  dash() {
    this.noise(0.16, 0.2, 2600);
    this.tone(500, 0.12, 'sawtooth', 0.1, 900);
  }

  pickup() {
    this.tone(880, 0.08, 'sine', 0.35);
    this.tone(1318, 0.12, 'sine', 0.3, null, 0.07);
  }

  feather() {
    this.tone(660, 0.09, 'triangle', 0.35);
    this.tone(990, 0.09, 'triangle', 0.35, null, 0.08);
    this.tone(1320, 0.14, 'triangle', 0.35, null, 0.16);
  }

  hurt() {
    this.tone(220, 0.25, 'sawtooth', 0.35, 90);
    this.noise(0.18, 0.25, 700);
  }

  spotted() {
    this.tone(196, 0.16, 'square', 0.28);
    this.tone(185, 0.22, 'square', 0.28, null, 0.14);
  }

  knife() {
    this.noise(0.12, 0.18, 3200);
  }

  sizzle() {
    this.noise(0.5, 0.12, 5200);
  }

  win() {
    [523, 659, 784, 1046].forEach((freq, i) => this.tone(freq, 0.22, 'triangle', 0.35, null, i * 0.13));
  }

  lose() {
    [392, 330, 262, 196].forEach((freq, i) => this.tone(freq, 0.26, 'triangle', 0.3, null, i * 0.16));
  }

  // A short tick for menu movement and stage banners.
  tick() {
    this.tone(1200, 0.04, 'sine', 0.18);
  }
}

