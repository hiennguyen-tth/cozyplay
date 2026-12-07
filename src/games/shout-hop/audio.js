// Shout Hop: WebAudio synth SFX, soft music loop and local-only microphone level meter.
let ctx = null, master, sfxG, musG, nbuf, musT = 0;
const st = { sfx: true, mus: false, muted: false };

export function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    sfxG = ctx.createGain(); sfxG.gain.value = 0.5; sfxG.connect(master);
    musG = ctx.createGain(); musG.gain.value = 0; musG.connect(master);
    nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(music, 250);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(f, d, { type = 'sine', v = 0.3, to = 0, at = 0, g } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), a = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a).connect(g || sfxG); o.start(t); o.stop(t + d + 0.05);
}
function noise(d, { v = 0.3, f = 1200, to = 0, at = 0, type = 'lowpass' } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = nbuf; fl.type = type; fl.frequency.setValueAtTime(f, t);
  if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d);
  a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl).connect(a).connect(sfxG); s.start(t); s.stop(t + d + 0.05);
}

export const Sfx = {
  play(n, p = 0.5) {
    if (!ctx || !st.sfx || st.muted) return;
    switch (n) {
      case 'jump': tone(300 + p * 200, 0.22 + p * 0.1, { type: 'square', v: 0.08, to: 700 + p * 600 }); tone(600, 0.12, { v: 0.1, to: 1200 }); break;
      case 'land': noise(0.12, { v: 0.25, f: 600, to: 150 }); break;
      case 'coin': tone(988, 0.08, { type: 'square', v: 0.07 }); tone(1319, 0.22, { type: 'square', v: 0.07, at: 0.07 }); break;
      case 'feather': [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.25, { type: 'triangle', v: 0.14, at: i * 0.06 })); break;
      case 'bounce': tone(180, 0.35, { type: 'sine', v: 0.35, to: 720 }); tone(90, 0.2, { type: 'triangle', v: 0.2, to: 300 }); break;
      case 'splash': noise(0.7, { v: 0.5, f: 3000, to: 300 }); tone(500, 0.3, { v: 0.15, to: 120 }); break;
      case 'poof': noise(0.5, { v: 0.4, f: 1500, to: 200, type: 'bandpass' }); break;
      case 'flag': [523, 659, 784].forEach((f, i) => tone(f, 0.2, { type: 'triangle', v: 0.16, at: i * 0.08 })); break;
      case 'win': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i > 3 ? 0.5 : 0.18, { type: 'triangle', v: 0.18, at: i * 0.11 })); break;
      case 'fail': [392, 370, 349, 262].forEach((f, i) => tone(f, i === 3 ? 0.6 : 0.25, { type: 'sawtooth', v: 0.06, at: i * 0.2, to: i === 3 ? 200 : 0 })); break;
      case 'click': tone(660, 0.06, { type: 'triangle', v: 0.15 }); break;
      case 'pop': tone(420, 0.1, { v: 0.25, to: 900 }); break;
      case 'whoosh': noise(0.35, { v: 0.2, f: 400, to: 2400, type: 'bandpass' }); break;
      case 'buy': tone(1047, 0.1, { type: 'square', v: 0.07 }); tone(1568, 0.3, { type: 'square', v: 0.07, at: 0.09 }); break;
      case 'squeak': tone(900, 0.12, { type: 'triangle', v: 0.1, to: 1400 }); break;
    }
  },
  set(k, v) { st[k] = v; if (ctx) musG.gain.setTargetAtTime(st.mus && !st.muted ? 0.35 : 0, ctx.currentTime, 0.3); },
};

// Gentle pentatonic plucks, only scheduled while music is on.
const NOTES = [0, 2, 4, 7, 9, 12, 14, 16];
function music() {
  if (!ctx || !st.mus || st.muted) return;
  musT++;
  const bar = Math.floor(musT / 8) % 4, root = [262, 220, 175, 196][bar];
  if (musT % 2 === 0) tone(root * 2 ** (NOTES[(musT * 5 + bar) % 8] / 12), 0.5, { type: 'triangle', v: 0.08, g: musG });
  if (musT % 8 === 0) tone(root / 2, 1.8, { type: 'sine', v: 0.12, g: musG });
}

// Microphone: audio is analysed in memory only (RMS loudness), never recorded, stored or uploaded.
let an = null, buf = null, stream = null;
export const Mic = {
  on: false,
  async start() {
    if (this.on) return;
    const c = ensure();
    if (!c || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no mic');
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
    an = c.createAnalyser(); an.fftSize = 1024; buf = new Float32Array(an.fftSize);
    c.createMediaStreamSource(stream).connect(an);
    this.on = true;
  },
  rms() {
    if (!this.on) return 0;
    an.getFloatTimeDomainData(buf);
    let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    return Math.sqrt(s / buf.length);
  },
  stop() { if (stream) stream.getTracks().forEach((t) => t.stop()); this.on = false; stream = null; },
};
