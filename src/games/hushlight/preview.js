// Dev-only visual preview (excluded from builds): preview.html?l=1&x=..&z=..&yaw=..&pitch=..&solve=1&hush=x,z;x,z&torch=1
import * as THREE from 'three';
import { LEVELS } from './levels.js';
import { CS, parseLevel, initPuzzle, traceBeams, latch } from './logic.js';
import { World } from './world.js';
import { Hush } from './hush.js';
const q = new URLSearchParams(location.search), n = (k, d) => (q.has(k) ? +q.get(k) : d);
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(n('fov', 72), innerWidth / innerHeight, 0.05, 140);
cam.rotation.order = 'YXZ'; scene.add(cam);
const L = parseLevel(LEVELS[n('l', 0)]), P = initPuzzle(L);
const SOL = [{ '5,5': '\\' }, { '6,7': '\\', '6,2': '/', '12,12': '/', '6,12': '\\' }, { '3,3': '/', '17,3': '\\', '17,11': '/' }, {}];
if (q.get('solve')) Object.assign(P.mirrors, SOL[n('l', 0)]);
if (q.get('latch')) P.latched = L.sigils.map((s) => s.id);
const w = new World(scene); w.build(L, P);
let b = traceBeams(L, P); latch(L, P, b); b = traceBeams(L, P); w.setBeams(b);
for (const s of P.latched) w.setSigil(s);
L.doors.forEach((d) => { if (L.sigils.filter((s) => s.group === d.group).every((s) => P.latched.includes(s.id))) { w.setDoor(d.id, true); w.doorObjs[d.id].open = 1; } });
const hs = (q.get('hush') || '').split(';').filter(Boolean).map((t) => { const [x, z, big] = t.split(',').map(Number); const h = new Hush(w.root, { x: Math.floor(x / CS), z: Math.floor(z / CS) }, !!big, Math.random); h.x = x; h.z = z; h.g.position.set(x, 0, z); h.state = 'calm'; h.g.rotation.y = n('hy', 0); return h; });
const torch = new THREE.SpotLight(0xffd29a, q.get('torch') === '0' ? 0 : 70, 24, 0.5, 0.55, 1.25); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024);
torch.position.set(0.18, -0.12, 0); cam.add(torch, torch.target); torch.target.position.set(0, -0.35, -6);
cam.add(new THREE.PointLight(0x9fb0ff, 0.9, 7, 1.4));
cam.position.set(n('x', 5), n('y', 1.55), n('z', 5)); cam.rotation.set(n('pitch', 0), n('yaw', 0), 0);
let t0 = performance.now();
function f(t) { requestAnimationFrame(f); const dt = Math.min(0.1, (t - t0) / 1000); t0 = t; w.update(dt, t / 1000); hs.forEach((h) => h.update({ L, P, player: { x: -99, z: -99 }, torchOn: false, lit: new Set(), safe: new Set(), litAmount: 0, dt })); renderer.render(scene, cam); window.__draws = renderer.info.render.calls; }
requestAnimationFrame(f);
