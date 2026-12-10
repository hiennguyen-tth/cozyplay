// Inkfog Isles: WebAudio synth (no audio files). Starts only after a user gesture.
let ac = null, master, sfxG, musG, sea = null, musT = null, noiseBuf = null;
export const Snd = { sfx: true, music: true, muted: false };

function ctx() {
  if (ac) return ac;
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  master = ac.createGain(); master.connect(ac.destination);
  sfxG = ac.createGain(); sfxG.connect(master); musG = ac.createGain(); musG.gain.value = 0.5; musG.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  apply();
  return ac;
}
function apply() {
  if (!ac) return;
  master.gain.value = Snd.muted ? 0 : 0.8;
  sfxG.gain.value = Snd.sfx ? 1 : 0;
  musG.gain.value = Snd.music ? 0.5 : 0;
}
export function unlock() { const c = ctx(); if (c && c.state === 'suspended') c.resume(); startSea(); startMusic(); }
export function setOpts(o) { Object.assign(Snd, o); apply(); }

function tone(f, t0, dur, type = 'sine', vol = 0.2, dest = sfxG, f2 = 0) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(t0, dur, freq, q, vol, type = 'bandpass') {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
  s.connect(f); f.connect(g); g.connect(sfxG); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
}
let lastInk = 0;
export function sfx(name) {
  if (!ctx() || Snd.muted) return;
  const t = ac.currentTime;
  switch (name) {
    case 'click': tone(660, t, 0.08, 'triangle', 0.12); break;
    case 'ink': if (t - lastInk > 0.09) { lastInk = t; noise(t, 0.05, 3200 + Math.random() * 1500, 6, 0.05); } break;
    case 'wonder': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.5, 'triangle', 0.13)); tone(1568, t + 0.38, 0.8, 'sine', 0.06); break;
    case 'cask': tone(220, t, 0.18, 'sine', 0.2, sfxG, 140); tone(330, t + 0.1, 0.22, 'sine', 0.16, sfxG, 200); noise(t, 0.2, 600, 2, 0.08); break;
    case 'bump': tone(90, t, 0.25, 'sine', 0.35, sfxG, 50); noise(t, 0.15, 300, 1, 0.15, 'lowpass'); break;
    case 'spy': noise(t, 0.9, 900, 0.8, 0.12); tone(400, t, 0.9, 'sine', 0.06, sfxG, 900); break;
    case 'low': tone(196, t, 0.35, 'triangle', 0.14); tone(185, t + 0.4, 0.5, 'triangle', 0.12); break;
    case 'out': noise(t, 0.6, 2000, 0.5, 0.1, 'highpass'); tone(300, t, 0.8, 'sine', 0.12, sfxG, 80); break;
    case 'bell': [0, 0.9].forEach((d) => { tone(392, t + d, 2.2, 'sine', 0.18); tone(784 * 1.01, t + d, 1.4, 'sine', 0.05); }); break;
    case 'win': [392, 494, 587, 784, 988].forEach((f, i) => tone(f, t + i * 0.1, 0.6, 'triangle', 0.12)); break;
    case 'fail': [330, 294, 262, 196].forEach((f, i) => tone(f, t + i * 0.16, 0.5, 'triangle', 0.12)); break;
    case 'tick': tone(1200, t, 0.03, 'square', 0.03); break;
  }
}
function startSea() {
  if (!ac || sea) return;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0.05;
  lfo.frequency.value = 0.12; lg.gain.value = 0.035; lfo.connect(lg); lg.connect(g.gain);
  s.connect(f); f.connect(g); g.connect(sfxG); s.start(); lfo.start(); sea = { s, f };
}
export function seaLevel(speed) { if (sea) sea.f.frequency.setTargetAtTime(420 + speed * 90, ac.currentTime, 0.4); }
// gentle procedural pentatonic loop
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
function startMusic() {
  if (!ac || musT) return;
  let step = 0, next = ac.currentTime + 0.2;
  const chords = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];
  musT = setInterval(() => {
    if (!Snd.music || Snd.muted || document.hidden) { next = ac.currentTime + 0.2; return; }
    while (next < ac.currentTime + 0.6) {
      const bar = Math.floor(step / 8) % 4, ch = chords[bar];
      if (step % 8 === 0) ch.forEach((n) => tone(220 * 2 ** (n / 12), next, 3.2, 'sine', 0.035, musG));
      if (Math.random() < 0.55) tone(440 * 2 ** (SCALE[(step * 5 + bar * 3 + (Math.random() * 3 | 0)) % 8] / 12), next, 0.9, 'triangle', 0.045, musG);
      step++; next += 0.42;
    }
  }, 200);
}
