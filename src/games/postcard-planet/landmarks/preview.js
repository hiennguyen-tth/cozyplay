// Landmark preview: ?id=<id> turntable, ?grid=1 all landmarks. QA hook: window.__preview
import * as THREE from 'three';
import { LANDMARKS } from './index.js';

const q = new URLSearchParams(location.search);
// models are lazy modules: resolve every build() up front for the preview
const only = q.get('only') ? q.get('only').split(',') : null;
if (only) LANDMARKS.splice(0, LANDMARKS.length, ...LANDMARKS.filter((l) => only.includes(l.id)));
await Promise.all(LANDMARKS.map(async (l) => { if (!l.build) try { l.build = (await l.load()).default; } catch (e) { console.warn('missing', l.id); } }));
LANDMARKS.splice(0, LANDMARKS.length, ...LANDMARKS.filter((l) => l.build));
const R = new THREE.WebGLRenderer({ antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.setSize(innerWidth, innerHeight);
R.toneMapping = THREE.ACESFilmicToneMapping;
R.outputColorSpace = THREE.SRGBColorSpace;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(R.domElement);

const S = new THREE.Scene();
const cv = document.createElement('canvas'); cv.width = 2; cv.height = 256;
const cx = cv.getContext('2d'), gr = cx.createLinearGradient(0, 0, 0, 256);
gr.addColorStop(0, '#7cc3ee'); gr.addColorStop(0.65, '#cfeaf7'); gr.addColorStop(1, '#fde9cf');
cx.fillStyle = gr; cx.fillRect(0, 0, 2, 256);
const bg = new THREE.CanvasTexture(cv); bg.colorSpace = THREE.SRGBColorSpace; S.background = bg;

S.add(new THREE.HemisphereLight('#d6ecff', '#f2d2a8', 1.6));
const sun = new THREE.DirectionalLight('#fff0d8', 2.6);
sun.position.set(8, 14, 10); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
S.add(sun, sun.target);

const cam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 500);
const stage = new THREE.Group(); S.add(stage);
const lbl = document.getElementById('lbl'), info = document.getElementById('info');
let mode = 'one', spin = true, angle = 0.5, labels = [];

function clear() { stage.clear(); lbl.innerHTML = ''; labels = []; }
function fitShadow(r) {
  const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = 80; c.updateProjectionMatrix();
}
function show(id) {
  clear(); mode = 'one';
  const L = LANDMARKS.find((l) => l.id === id) || LANDMARKS[0];
  const g = L.build(THREE); stage.add(g);
  info.textContent = `${L.name} — ${L.city}, ${L.country} · ${g.userData.tris} tris`;
  const { x: w, y: h, z: dd } = g.userData.size, d = Math.max(h * 1.75, Math.max(w, dd) * 1.45) + 3;
  cam.position.set(0, h * 0.5 + d * 0.3, d); cam.lookAt(0, h * 0.4, 0); fitShadow(Math.max(10, w * 0.75));
  sun.position.set(8, 14, 10); sun.target.position.set(0, 0, 0);
  return g.userData.tris;
}
function grid() {
  clear(); mode = 'grid'; info.textContent = '';
  LANDMARKS.forEach((L, i) => {
    const C = q.get('cols') ? +q.get('cols') : 4, g = L.build(THREE), x = (i % C - (C - 1) / 2) * 19, z = (Math.floor(i / C) - (Math.ceil(LANDMARKS.length / C) - 1) / 2) * 18;
    g.position.set(x, 0, z); g.rotation.y = 0.35; stage.add(g);
    const d = document.createElement('div'); d.textContent = `${L.name} (${g.userData.tris})`; lbl.appendChild(d);
    labels.push([d, new THREE.Vector3(x, -1.4, z + 7)]);
  });
  cam.aspect < 1 ? cam.position.set(0, 150, 150) : cam.position.set(0, 72, 88); cam.lookAt(0, -4, 4); fitShadow(36);
  sun.position.set(20, 40, 28); sun.target.position.set(0, 0, 0);
}
function stats() {
  return LANDMARKS.map((L) => { const g = L.build(THREE); let calls = 0; g.traverse((o) => o.isMesh && calls++);
    return { id: L.id, tris: g.userData.tris, calls }; });
}

addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); R.setSize(innerWidth, innerHeight); });
const v = new THREE.Vector3();
R.setAnimationLoop((t) => {
  if (mode === 'one') { if (spin) angle += 0.006; stage.rotation.y = angle; }
  else stage.rotation.y = 0;
  R.render(S, cam);
  for (const [d, p] of labels) { v.copy(p).project(cam); d.style.left = (v.x + 1) * 50 + '%'; d.style.top = (1 - v.y) * 50 + '%'; }
});

window.__preview = { show, grid, stats, ids: LANDMARKS.map((l) => l.id),
  setAngle(a) { angle = a; spin = false; }, spin(on = true) { spin = on; } };
if (q.get('grid')) grid(); else show(q.get('id') || LANDMARKS[0].id);
