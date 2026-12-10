// Gift-Wrap the Moon: WebAudio synth (no audio files). Starts only after a user gesture.
let ac, out, sfx, mus, noise, musT, step = 0;
const st = { vol: 0.8, music: false, mvol: 0.5, muted: false };
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function apply() {
  if (!ac) return;
  out.gain.setTargetAtTime(st.muted ? 0 : 1, ac.currentTime, 0.05);
  sfx.gain.setTargetAtTime(st.vol, ac.currentTime, 0.05);
  mus.gain.setTargetAtTime(st.music ? st.mvol * 0.35 : 0, ac.currentTime, 0.3);
}
function tone(f, d, type = 'sine', v = 0.2, t0 = 0, f2, dest) {
  if (!ac) return;
  const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  o.connect(g); g.connect(dest || sfx); o.start(t); o.stop(t + d + 0.05);
}
function hiss(d, f1, f2, v = 0.15, t0 = 0, q = 1.2) {
  if (!ac) return;
  const t = ac.currentTime + t0, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; b.type = 'bandpass'; b.Q.value = q;
  b.frequency.setValueAtTime(f1, t); b.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * 0.25); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
  s.connect(b); b.connect(g); g.connect(sfx); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
}
const TUNE = [76, 74, 72, 74, 76, 76, 76, -1, 74, 74, 74, -1, 76, 79, 79, -1];
function tickMusic() {
  if (!ac || !st.music || st.muted || ac.state !== 'running') return;
  const n = TUNE[step % 16], bar = (step >> 4) % 4;
  if (n > 0) tone(hz(n - (bar === 2 ? 2 : 0)), 0.9, 'triangle', 0.12, 0, 0, mus);
  if (step % 4 === 0) tone(hz([48, 45, 41, 43][bar]), 1.6, 'sine', 0.09, 0, 0, mus);
  step++;
}
export const Sfx = {
  init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      out = ac.createGain(); out.connect(ac.destination);
      sfx = ac.createGain(); sfx.connect(out);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.connect(out);
      const dl = ac.createDelay(); dl.delayTime.value = 0.33; const fb = ac.createGain(); fb.gain.value = 0.3;
      mus = ac.createGain(); mus.gain.value = 0; mus.connect(lp); mus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(lp);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      apply(); musT = setInterval(tickMusic, 300);
    } catch (e) { ac = null; }
  },
  set(o) { Object.assign(st, o); apply(); },
  get: () => ({ ...st }),
  // ribbon swish; `p` (0..1) raises the pitch for fast combos
  swish(p = 0) { hiss(0.32, 900 + p * 900, 3800 + p * 2000, 0.16); tone(hz(84 + Math.round(p * 7)), 0.08, 'triangle', 0.05, 0.02); },
  rustle() { hiss(0.18, 2600, 1400, 0.08, 0, 0.8); },
  coin() { tone(hz(88), 0.09, 'square', 0.05); tone(hz(93), 0.22, 'square', 0.05, 0.07); },
  nope() { tone(220, 0.12, 'triangle', 0.08, 0, 180); },
  click() { tone(hz(79), 0.05, 'triangle', 0.08); },
  bells() { [88, 91, 95, 100].forEach((n, i) => { tone(hz(n), 0.5, 'sine', 0.08, i * 0.07); tone(hz(n + 12), 0.25, 'sine', 0.03, i * 0.07); }); hiss(0.6, 6000, 9000, 0.05, 0, 3); },
  star() { [79, 83, 86, 91, 95].forEach((n, i) => tone(hz(n), 0.3, 'sine', 0.09, i * 0.05)); },
  fanfare() { [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => { tone(hz(n), 0.6, 'triangle', 0.12, i * 0.16); tone(hz(n - 12), 0.6, 'sine', 0.06, i * 0.16); }); this.bells(); },
  pop() { tone(500, 0.1, 'sine', 0.12, 0, 900); },
};
