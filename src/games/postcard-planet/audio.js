// Postcard Planet — tiny WebAudio synth (starts after first gesture).
let ctx = null, master = null, musicGain = null, musicTimer = 0;
export const Au = { sound: true, music: false, muted: false };
function ensure() {
  if (ctx) return ctx;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); musicGain = ctx.createGain(); musicGain.gain.value = 0.12; musicGain.connect(master); } catch (e) { ctx = null; }
  return ctx;
}
export function unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {}); if (Au.music) startMusic(); }
function tone(f, d, type = 'sine', v = 0.3, when = 0, slide = 0, dest = master) {
  if (!ctx || !Au.sound || Au.muted) return;
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.05);
}
function noise(d, v = 0.2, f = 800, when = 0) {
  if (!ctx || !Au.sound || Au.muted) return;
  const t = ctx.currentTime + when, b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * d), ctx.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length);
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f; g.gain.value = v; s.connect(fl); fl.connect(g); g.connect(master); s.start(t);
}
export const sfx = {
  click: () => tone(660, 0.08, 'triangle', 0.18),
  pop: () => { tone(520, 0.1, 'sine', 0.25, 0, 380); },
  whoosh: () => { noise(0.9, 0.25, 600); tone(220, 0.8, 'sine', 0.06, 0, 300); },
  stamp: () => { noise(0.12, 0.5, 300); tone(110, 0.18, 'square', 0.12, 0, -50); },
  chime: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.35, 'triangle', 0.14, i * 0.08)),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, i * 0.1)),
  fail: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'sine', 0.15, i * 0.12)),
  shutter: () => { noise(0.05, 0.4, 2500); noise(0.06, 0.3, 1800, 0.08); },
  step: () => noise(0.04, 0.05, 1200),
  land: () => { noise(0.15, 0.3, 250); tone(140, 0.15, 'sine', 0.2, 0, -60); },
};
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
function startMusic() {
  if (!ensure() || musicTimer) return;
  let step = 0;
  musicTimer = setInterval(() => {
    if (!Au.music || Au.muted || !ctx || ctx.state !== 'running') return;
    const root = [261.6, 220, 174.6, 196][Math.floor(step / 8) % 4];
    if (step % 8 === 0) { tone(root / 2, 1.8, 'sine', 0.22, 0, 0, musicGain); tone(root * 0.75, 1.8, 'sine', 0.1, 0, 0, musicGain); }
    if (Math.random() < 0.7) tone(root * 2 ** (SCALE[(step * 5 + (Math.random() * 3 | 0)) % 8] / 12), 0.6, 'triangle', 0.12, 0, 0, musicGain);
    step++;
  }, 330);
}
export function setMusic(on) { Au.music = on; if (on) startMusic(); }
