// STARFALL FRONTIER — audio.js
// One job: every sound in the game, synthesised live with WebAudio.
// No audio files, no network: oscillators, filtered noise and envelopes.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.thrustNodes = null;
    this.ambientNodes = null;
    this.started = false;
  }

  /** Must be called from a user gesture at least once (the Launch button). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    this.startAmbient();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.55;
  }

  now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  // ---- continuous layers ----

  startAmbient() {
    // A slow, deep two-oscillator pad: the hum of deep space.
    const t = this.now();
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.05, t);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const o1 = this.ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = 55;
    const o2 = this.ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = 55 * 1.5;
    const o3 = this.ctx.createOscillator();
    o3.type = 'triangle';
    o3.frequency.value = 110.3;
    const g3 = this.ctx.createGain();
    g3.gain.value = 0.25;
    o1.connect(filter);
    o2.connect(filter);
    o3.connect(g3);
    g3.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    o1.start();
    o2.start();
    o3.start();
    // Slow breathing on the pad.
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
    this.ambientNodes = { gain, o1, o2, o3, lfo };
  }

  /** Thrust rumble: looped filtered noise, intensity 0..1. Call every frame. */
  setThrust(intensity) {
    if (!this.ctx) return;
    if (intensity <= 0.01) {
      if (this.thrustNodes) {
        try { this.thrustNodes.src.stop(); } catch { /* already stopped */ }
        this.thrustNodes = null;
      }
      return;
    }
    if (!this.thrustNodes) {
      const len = this.ctx.sampleRate * 1.5;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start();
      this.thrustNodes = { src, filter, gain };
    }
    const t = this.now();
    this.thrustNodes.gain.gain.setTargetAtTime(0.10 * intensity, t, 0.08);
    this.thrustNodes.filter.frequency.setTargetAtTime(300 + 500 * intensity, t, 0.1);
  }

  // ---- one-shots ----

  blip(freq, dur, type, vol, when = 0) {
    if (!this.ctx) return;
    const t = this.now() + when;
    const o = this.ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  click() { this.blip(880, 0.07, 'square', 0.10); }
  scanTick() { this.blip(1250, 0.05, 'sine', 0.10); }
  scanDone() {
    this.blip(660, 0.16, 'sine', 0.22);
    this.blip(990, 0.22, 'sine', 0.22, 0.09);
    this.blip(1320, 0.3, 'sine', 0.20, 0.18);
  }
  discovery() {
    // A little fanfare: the discovery sting.
    [523, 659, 784, 1047].forEach((f, i) => this.blip(f, 0.35, 'triangle', 0.2, i * 0.09));
  }
  missionComplete() {
    [392, 523, 659, 784, 1047].forEach((f, i) => this.blip(f, 0.4, 'triangle', 0.2, i * 0.11));
  }
  laser() {
    if (!this.ctx) return;
    const t = this.now();
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(1600, t);
    o.frequency.exponentialRampToValueAtTime(220, t + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.2);
  }
  explosion() {
    if (!this.ctx) return;
    const t = this.now();
    const len = this.ctx.sampleRate * 0.5;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, t);
    filter.frequency.exponentialRampToValueAtTime(80, t + 0.45);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
  }
  dock() {
    this.blip(440, 0.2, 'sine', 0.18);
    this.blip(587, 0.28, 'sine', 0.18, 0.12);
  }
  alarm() {
    this.blip(520, 0.22, 'square', 0.12);
    this.blip(390, 0.22, 'square', 0.12, 0.24);
  }
  error() { this.blip(180, 0.18, 'square', 0.14); }
  mineTick() { this.blip(980 + Math.random() * 220, 0.05, 'triangle', 0.07); }
  upgrade() {
    [784, 988, 1175].forEach((f, i) => this.blip(f, 0.25, 'triangle', 0.18, i * 0.08));
  }
}
