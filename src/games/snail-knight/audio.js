/* Snail Knight: WebAudio synth SFX and an optional soft lute loop. Starts only after a user gesture. */
let AC = null, master = null, musG = null, musT = null, nbuf = null;
export const A = { sfx: true, music: false, muted: false };
export function unlock() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = 0.6; master.connect(AC.destination);
    musG = AC.createGain(); musG.gain.value = 0; musG.connect(master);
    if (A.music) music(true);
  } catch (e) { AC = null; }
}
export function setMuted(m) { A.muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.6, AC.currentTime, 0.05); }
function tone(f, d = 0.12, type = 'sine', v = 0.15, f2 = 0, dl = 0, out) {
  if (!AC || (!out && !A.sfx)) return;
  const t = AC.currentTime + dl, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.02, d / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(out || master); o.start(t); o.stop(t + d + 0.05);
}
function noise(d = 0.1, v = 0.2, fq = 900, dl = 0) {
  if (!AC || !A.sfx) return;
  if (!nbuf) { nbuf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate); const a = nbuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + dl, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = nbuf; f.type = 'bandpass'; f.frequency.value = fq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + d + 0.02);
}
export const SFX = {
  click: () => tone(660, 0.05, 'triangle', 0.08), pop: () => tone(520, 0.09, 'sine', 0.12, 900),
  coin: () => { tone(988, 0.07, 'triangle', 0.09); tone(1319, 0.14, 'triangle', 0.09, 0, 0.06); },
  whoosh: () => noise(0.3, 0.18, 700), hit: () => { noise(0.1, 0.3, 1500); tone(220, 0.1, 'triangle', 0.1, 110); },
  perfect: () => [784, 988, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, 0, i * 0.05)),
  hurt: () => { tone(300, 0.2, 'sawtooth', 0.08, 120); noise(0.12, 0.2, 600); },
  shell: () => { tone(260, 0.3, 'sine', 0.12, 520); noise(0.2, 0.08, 2500); },
  equip: () => { tone(523, 0.1, 'triangle', 0.1); tone(784, 0.1, 'triangle', 0.1, 0, 0.07); tone(1047, 0.3, 'sine', 0.1, 0, 0.14); noise(0.25, 0.06, 5000, 0.1); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, 0, i * 0.08)),
  lvl: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, 0, i * 0.09)),
  fail: () => [392, 330, 262].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, 0, i * 0.16)),
  sign: () => { tone(330, 0.12, 'square', 0.04); tone(440, 0.15, 'square', 0.04, 0, 0.1); },
  squish: () => noise(0.08, 0.05, 300), tick: () => tone(1200, 0.03, 'square', 0.03),
  bell: () => { tone(880, 1.2, 'sine', 0.08); tone(1320, 0.9, 'sine', 0.04, 0, 0.02); },
};
export function music(on) {
  A.music = on; clearInterval(musT); musT = null;
  if (!AC) return;
  musG.gain.setTargetAtTime(on ? 0.45 : 0, AC.currentTime, 0.4);
  if (!on) return;
  const prog = [[196, 247, 294], [165, 196, 247], [175, 220, 262], [147, 185, 220]];
  let i = 0;
  const bar = () => {
    const ch = prog[i++ % 4];
    ch.forEach((f, k) => { tone(f, 0.9, 'triangle', 0.045, 0, k * 0.18, musG); tone(f * 2, 0.6, 'sine', 0.02, 0, 0.9 + k * 0.18, musG); });
    tone(ch[0] / 2, 2.2, 'sine', 0.05, 0, 0, musG);
  };
  bar(); musT = setInterval(bar, 2200);
}
