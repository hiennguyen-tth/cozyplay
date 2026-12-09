// Hushlight audio: everything is synthesised with WebAudio (no audio files).
// Buses: master -> compressor -> out; music (ambience, drone, music box) and sfx.
const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// original lullaby motif (MIDI note numbers, 0 = rest), gentle A minor / C major
const LULLABY = [76, 79, 81, 79, 76, 74, 72, 74, 76, 0, 79, 76, 74, 72, 69, 0, 72, 74, 76, 74, 72, 71, 69, 71, 72, 0, 74, 71, 67, 69, 0, 0];

export class Sound {
  constructor() { this.ctx = null; this.vol = { master: 0.8, music: 0.7, sfx: 0.9 }; this.danger = 0; this.nextBeat = 0; this.nextBox = 0; }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    const c = this.ctx;
    this.out = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    this.out.connect(comp).connect(c.destination);
    this.music = c.createGain(); this.music.connect(this.out);
    this.sfx = c.createGain(); this.sfx.connect(this.out);
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.apply();
    this.ambience();
  }

  setVolumes(v) { Object.assign(this.vol, v); this.apply(); }
  apply() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(this.vol.master, t, 0.05);
    this.music.gain.setTargetAtTime(this.vol.music, t, 0.05);
    this.sfx.gain.setTargetAtTime(this.vol.sfx, t, 0.05);
  }
  suspend(on) { if (this.ctx) (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }

  src(loop = false) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = loop; return s; }

  ambience() {
    const c = this.ctx, t = c.currentTime;
    // wind: looping noise through a wandering band-pass
    const w = this.src(true), bp = c.createBiquadFilter(), g = c.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.7; g.gain.value = 0.05;
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 0.07; lg.gain.value = 260; lfo.connect(lg).connect(bp.frequency);
    const lfo2 = c.createOscillator(), lg2 = c.createGain();
    lfo2.frequency.value = 0.11; lg2.gain.value = 0.03; lfo2.connect(lg2).connect(g.gain);
    w.connect(bp).connect(g).connect(this.music); w.start(t); lfo.start(t); lfo2.start(t);
    // drone pad: low fifth, softly beating
    const pad = c.createGain(); pad.gain.value = 0.05;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    for (const [n, det] of [[45, -4], [45, 5], [52, 0], [57, 3]]) {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = NOTE(n); o.detune.value = det;
      o.connect(lp); o.start(t);
    }
    lp.connect(pad).connect(this.music);
    // tension layer: filtered saw that swells with danger
    this.tension = c.createGain(); this.tension.gain.value = 0;
    const tl = c.createBiquadFilter(); tl.type = 'lowpass'; tl.frequency.value = 300;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = NOTE(38);
    const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = NOTE(39) * 1.003;
    o.connect(tl); o2.connect(tl); tl.connect(this.tension).connect(this.music); o.start(t); o2.start(t);
    this.nextBox = t + 4;
  }

  /** Called every frame: danger 0..1 drives heartbeat + tension; occasional distant music-box notes. */
  update(danger, calm) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    this.danger += (danger - this.danger) * 0.08;
    this.tension.gain.setTargetAtTime(this.danger * 0.09, t, 0.3);
    if (this.danger > 0.18 && t > this.nextBeat) {
      this.beat(0.35 + this.danger * 0.6);
      this.nextBeat = t + 1.05 - this.danger * 0.55;
    }
    if (calm && t > this.nextBox) {
      const n = LULLABY[(Math.random() * LULLABY.length) | 0];
      if (n) this.pluck(n - 12 * (Math.random() < 0.5), 0.05, this.music, t);
      this.nextBox = t + 5 + Math.random() * 9;
    }
  }

  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  tone(freq, type, peak, a, d, bus = this.sfx, t = this.ctx.currentTime, glide) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + a + d);
    this.env(g, t, a, peak, d); o.connect(g).connect(bus); o.start(t); o.stop(t + a + d + 0.05);
  }
  hiss(peak, a, d, f, q = 1, type = 'bandpass', bus = this.sfx, t = this.ctx.currentTime, f2, pan = 0) {
    const s = this.src(), fl = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    this.env(g, t, a, peak, d);
    let node = s.connect(fl).connect(g);
    if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(bus); s.start(t, Math.random()); s.stop(t + a + d + 0.05);
  }
  // music-box pluck: sine + soft bell partial
  pluck(n, v = 0.12, bus = this.sfx, t = this.ctx.currentTime) {
    const f = NOTE(n);
    this.tone(f, 'sine', v, 0.004, 1.6, bus, t);
    this.tone(f * 2.76, 'sine', v * 0.25, 0.002, 0.5, bus, t);
    this.tone(f * 5.4, 'sine', v * 0.08, 0.002, 0.18, bus, t);
  }
  beat(v) {
    const t = this.ctx.currentTime;
    this.tone(62, 'sine', 0.35 * v, 0.01, 0.16, this.sfx, t, 40);
    this.tone(55, 'sine', 0.25 * v, 0.01, 0.2, this.sfx, t + 0.2, 36);
  }

  // ----- sfx -----
  step(run) { if (!this.ctx) return; this.hiss(run ? 0.09 : 0.05, 0.005, 0.09, 600 + Math.random() * 300, 1.2, 'lowpass'); }
  crank() { if (!this.ctx) return; const t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.hiss(0.08, 0.002, 0.025, 2600 + i * 300, 6, 'bandpass', this.sfx, t + i * 0.055); this.tone(140 + Math.random() * 20, 'square', 0.015, 0.01, 0.08); }
  click() { if (!this.ctx) return; this.tone(900, 'triangle', 0.05, 0.002, 0.05); this.tone(1400, 'sine', 0.03, 0.002, 0.04); }
  torch(on) { if (!this.ctx) return; this.tone(on ? 1200 : 700, 'square', 0.03, 0.002, 0.03); this.hiss(0.05, 0.002, 0.04, 3000, 2); }
  rotate() { if (!this.ctx) return; this.hiss(0.08, 0.02, 0.25, 900, 3, 'bandpass', this.sfx, undefined, 1500); this.tone(330, 'triangle', 0.03, 0.01, 0.2); }
  flash() { if (!this.ctx) return; this.hiss(0.22, 0.01, 0.5, 5000, 0.6, 'highpass', this.sfx, undefined, 800); this.tone(880, 'sine', 0.08, 0.005, 0.5, this.sfx, undefined, 1760); }
  fizzle() { if (!this.ctx) return; this.tone(220, 'square', 0.04, 0.005, 0.15, this.sfx, undefined, 110); }
  banish(pan = 0) { if (!this.ctx) return; this.hiss(0.14, 0.02, 0.7, 1400, 2, 'bandpass', this.sfx, undefined, 200, pan); this.tone(520, 'sine', 0.04, 0.01, 0.6, this.sfx, undefined, 260); }
  whisper(pan, v) {
    if (!this.ctx || v < 0.01) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) this.hiss(0.16 * v, 0.08, 0.35 + Math.random() * 0.3, 900 + Math.random() * 1600, 8, 'bandpass', this.sfx, t + i * 0.22, 500 + Math.random() * 2400, pan);
  }
  chime() { if (!this.ctx) return; const t = this.ctx.currentTime; [76, 81, 84, 88].forEach((n, i) => this.pluck(n, 0.12, this.sfx, t + i * 0.09)); }
  door() { if (!this.ctx) return; this.hiss(0.18, 0.1, 1.2, 180, 1, 'lowpass'); this.tone(70, 'sawtooth', 0.04, 0.2, 1.0, this.sfx, undefined, 50); }
  pickup() { if (!this.ctx) return; const t = this.ctx.currentTime; this.pluck(84, 0.1, this.sfx, t); this.pluck(91, 0.08, this.sfx, t + 0.08); }
  page() { if (!this.ctx) return; const t = this.ctx.currentTime; LULLABY.slice(0, 8).forEach((n, i) => n && this.pluck(n, 0.09, this.sfx, t + i * 0.28)); this.hiss(0.05, 0.02, 0.3, 4000, 1, 'highpass'); }
  jar() { if (!this.ctx) return; this.tone(660, 'sine', 0.06, 0.01, 0.6, this.sfx, undefined, 990); this.hiss(0.04, 0.01, 0.3, 6000, 1, 'highpass'); }
  caught() { if (!this.ctx) return; this.hiss(0.3, 0.05, 1.6, 2000, 1, 'lowpass', this.sfx, undefined, 120); this.tone(110, 'sawtooth', 0.08, 0.05, 1.4, this.sfx, undefined, 55); }
  ui() { if (!this.ctx) return; this.tone(660, 'sine', 0.05, 0.003, 0.08); }

  /** Ending music: lullaby melody (befriend), bright arpeggio (morning) or low sad fifths (long night). */
  endingMusic(kind) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.3;
    if (kind === 'lullaby') LULLABY.forEach((n, i) => n && this.pluck(n, 0.12, this.music, t + i * 0.34));
    else if (kind === 'morning') [60, 64, 67, 72, 76, 79, 84, 79, 76, 72, 67, 64].forEach((n, i) => this.pluck(n, 0.1, this.music, t + i * 0.25));
    else [57, 52, 48, 45, 0, 57, 53, 50, 45].forEach((n, i) => n && this.pluck(n, 0.12, this.music, t + i * 0.6));
  }
}
