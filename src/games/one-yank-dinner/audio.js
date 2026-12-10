// One Yank Dinner: WebAudio synth SFX and an optional music-box loop. No audio files.
let ctx = null, master = null, sfx = null, mus = null, nbuf = null, musTimer = 0, step = 0, nextT = 0;
const on = { snd: true, mus: false };
export const Audio = {
  init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.connect(ctx.destination);
      const comp = ctx.createDynamicsCompressor(); comp.connect(master);
      sfx = ctx.createGain(); sfx.gain.value = on.snd ? 0.9 : 0; sfx.connect(comp);
      mus = ctx.createGain(); mus.gain.value = on.mus ? 0.22 : 0; mus.connect(comp);
      nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      if (on.mus) startMusic();
    } catch (e) { ctx = null; }
  },
  set(snd, m) { on.snd = snd; on.mus = m; if (!ctx) return; sfx.gain.value = snd ? 0.9 : 0; mus.gain.value = m ? 0.22 : 0; if (m) startMusic(); else stopMusic(); },
  mute(x) { if (master) master.gain.value = x ? 0 : 1; },
  click() { tone(660, 0.06, 'triangle', 0.25, 880); },
  pop(p = 1) { tone(420 * p, 0.09, 'sine', 0.35, 720 * p); },
  drop(p = 1) { tone(220 * p, 0.08, 'sine', 0.3, 140 * p); noise(0.04, 1800, 2, 0.08); },
  whoosh(s = 1) { noise(0.32, 900 + 2600 * s, 0.7, 0.25 + 0.45 * s, 4000 * s + 600); tone(1400 + 900 * s, 0.05, 'square', 0.05 * s); },
  clink(p = 1, v = 0.3) { tone(1800 * p, 0.25, 'sine', v, 1790 * p); tone(2710 * p, 0.18, 'sine', v * 0.5); },
  ring(p = 1) { tone(1320 * p, 0.5, 'sine', 0.12, 1316 * p); },
  clatter() { for (let i = 0; i < 4; i++) tone(500 + Math.random() * 900, 0.07, 'triangle', 0.18, 300, i * 0.045); noise(0.12, 1200, 1, 0.12); },
  crash() { noise(0.45, 3200, 0.6, 0.5); for (let i = 0; i < 7; i++) tone(2200 + Math.random() * 2600, 0.12, 'sine', 0.13, 1800, Math.random() * 0.16); tone(140, 0.2, 'sine', 0.35, 60); },
  thud() { tone(120, 0.18, 'sine', 0.45, 55); noise(0.12, 500, 1, 0.2); },
  coin() { tone(988, 0.07, 'square', 0.12); tone(1319, 0.16, 'square', 0.12, null, 0.07); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.22, null, i * 0.09)); },
  fail() { [392, 330, 262].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, f * 0.95, i * 0.12)); },
  tick() { tone(1200, 0.03, 'square', 0.06); },
};
function tone(f, dur, type, vol, to, delay = 0) {
  if (!ctx || !on.snd) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, f, q, vol, to) {
  if (!ctx || !on.snd) return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = nbuf; bp.type = 'bandpass'; bp.frequency.setValueAtTime(f, t); bp.Q.value = q;
  if (to) bp.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bp); bp.connect(g); g.connect(sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
// gentle music box: I–vi–IV–V in G, two notes per beat
const CH = [[67, 71, 74, 79], [64, 67, 71, 76], [60, 64, 67, 72], [62, 66, 69, 74]];
function startMusic() { if (!ctx || musTimer) return; nextT = ctx.currentTime + 0.1; musTimer = setInterval(sched, 100); }
function stopMusic() { clearInterval(musTimer); musTimer = 0; }
function sched() {
  if (!ctx) return;
  while (nextT < ctx.currentTime + 0.3) {
    const c = CH[Math.floor(step / 8) % 4], n = c[[0, 2, 1, 3, 2, 1, 3, 2][step % 8]] + 12;
    const f = 440 * Math.pow(2, (n - 69) / 12), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, nextT); g.gain.exponentialRampToValueAtTime(0.3, nextT + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, nextT + 0.9);
    o.connect(g); g.connect(mus); o.start(nextT); o.stop(nextT + 1);
    if (step % 8 === 0) { const b = ctx.createOscillator(), bg = ctx.createGain(); b.type = 'triangle'; b.frequency.value = f / 4; bg.gain.setValueAtTime(0.0001, nextT); bg.gain.exponentialRampToValueAtTime(0.25, nextT + 0.02); bg.gain.exponentialRampToValueAtTime(0.0001, nextT + 2); b.connect(bg); bg.connect(mus); b.start(nextT); b.stop(nextT + 2.1); }
    step++; nextT += 0.32;
  }
}
