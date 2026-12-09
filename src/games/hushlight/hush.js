// The Hush: soft shadow creatures that only move in the dark.
// States: wander -> investigate (noise) -> hunt (sees you) ; flinch (lit) -> banished -> reform at den.
import * as THREE from 'three';
import { CS, key, bfs, los, solidExtent } from './logic.js';
import { glowTex } from './world.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const bodyMat = new THREE.MeshStandardMaterial({ color: 0x120c22, roughness: 0.9, emissive: 0x241448, emissiveIntensity: 0.7, transparent: true, opacity: 0.95 });
const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff2c0 });
let shadowTex = null;
function auraTex() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(10,4,24,.85)'); r.addColorStop(0.5, 'rgba(14,6,30,.45)'); r.addColorStop(1, 'rgba(14,6,30,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return (shadowTex = new THREE.CanvasTexture(c));
}

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const HUSH = {
  wanderSpeed: 1.0, huntSpeed: 2.15, bigHunt: 1.7, sight: 10, darkSight: 4.5, catchDist: 0.8, bigCatch: 1.25,
  litToBanish: 1.1, reform: 9, hearing: 14, darkBoost: 1.25,
};

export class Hush {
  constructor(root, den, big, rand) {
    this.den = den; this.big = big; this.rand = rand;
    this.x = den.x * CS + CS / 2; this.z = den.z * CS + CS / 2;
    this.state = 'wander'; this.path = null; this.replan = 0; this.lit = 0; this.timer = 0; this.stun = 0;
    this.target = null; this.noise = null; this.whisperT = 1 + rand() * 3; this.fade = 1; this.flinch = 0;
    const s = big ? 2.1 : 1;
    const g = (this.g = new THREE.Group()); root.add(g);
    const body = (this.body = new THREE.Mesh(new THREE.SphereGeometry(0.5 * s, 18, 14), bodyMat)); body.position.y = 0.95 * s; body.scale.set(1, 1.25, 1); g.add(body);
    this.wisps = [];
    for (let i = 0; i < (big ? 7 : 4); i++) {
      const w = new THREE.Mesh(new THREE.SphereGeometry((0.22 + rand() * 0.12) * s, 10, 8), bodyMat);
      w.userData.ph = rand() * 6; w.userData.r = (0.35 + rand() * 0.15) * s; g.add(w); this.wisps.push(w);
    }
    // ears and eyes: one merged mesh each (fewer draw calls)
    const ears = [], eyes = [];
    for (const sx of [-1, 1]) {
      const e = new THREE.ConeGeometry(0.14 * s, 0.4 * s, 8); e.rotateZ(-sx * 0.35); e.translate(sx * 0.24 * s, 1.55 * s, 0); ears.push(e);
      const y = new THREE.SphereGeometry(0.075 * s, 10, 8); y.scale(1, 1.4, 1); y.translate(sx * 0.17 * s, 0, 0.43 * s); eyes.push(y);
    }
    g.add(new THREE.Mesh(mergeGeometries(ears), bodyMat));
    const eyeMesh = new THREE.Mesh(mergeGeometries(eyes), eyeMat); eyeMesh.position.y = 1.1 * s; g.add(eyeMesh);
    this.eyes = [eyeMesh];
    const glint = (this.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff0b0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })));
    glint.position.set(0, 1.1 * s, 0.45 * s); glint.scale.set(0.9 * s, 0.45 * s, 1); g.add(glint);
    const aura = (this.aura = new THREE.Mesh(new THREE.PlaneGeometry(2.6 * s, 2.6 * s), new THREE.MeshBasicMaterial({ map: auraTex(), transparent: true, depthWrite: false })));
    aura.rotation.x = -Math.PI / 2; aura.position.y = 0.03; g.add(aura);
    g.position.set(this.x, 0, this.z);
    this.blink = 3 + rand() * 4;
  }

  dispose(root) { root.remove(this.g); this.g.traverse((o) => o.geometry && o.geometry.dispose()); }
  get cell() { return [Math.floor(this.x / CS), Math.floor(this.z / CS)]; }
  get active() { return this.state !== 'banished' && this.state !== 'calm'; }

  banish() {
    if (this.big) { this.stun = 4; this.state = 'retreat'; this.path = null; return false; }
    this.state = 'banished'; this.timer = HUSH.reform; this.lit = 0; return true;
  }

  hear(x, z, r = HUSH.hearing) { if (!this.active || this.state === 'hunt' || this.state === 'retreat') return; if (Math.hypot(x - this.x, z - this.z) < r) { this.state = 'investigate'; this.noise = [Math.floor(x / CS), Math.floor(z / CS)]; this.path = null; } }

  /** ctx: {L, P, player:{x,z}, torchOn, lit (Set of moonbeam cells), safe (Set of jar cells), litAmount (0..1 in torch cone), dt} */
  update(c) {
    const { L, P, player, dt } = c;
    const t = performance.now() / 1000;
    // visuals: wobble
    const sq = 1 + Math.sin(t * 3 + this.x) * 0.05 - this.flinch * 0.25;
    this.body.scale.set(1 / Math.sqrt(sq) + this.flinch * 0.1, 1.25 * sq, 1 / Math.sqrt(sq));
    this.wisps.forEach((w, i) => { const a = t * 1.3 + w.userData.ph; w.position.set(Math.cos(a) * w.userData.r, (0.45 + 0.25 * Math.sin(a * 1.7 + i)) * (this.big ? 2.1 : 1), -0.25 * (this.big ? 2.1 : 1) + Math.sin(a) * w.userData.r * 0.6); });
    this.blink -= dt; const bl = this.blink < 0.12 ? 0.1 : 1; if (this.blink < 0) this.blink = 2.5 + this.rand() * 4;
    this.eyes.forEach((e) => (e.scale.y = this.sleepy ? 0.12 : bl * (1 - this.flinch * 0.6)));
    const targetFade = this.state === 'banished' ? 0 : 1;
    this.fade += (targetFade - this.fade) * Math.min(1, dt * 4);
    this.g.scale.setScalar(Math.max(0.01, this.fade * (this.sizeMul ?? 1)));
    this.g.visible = this.fade > 0.02;
    this.glint.material.opacity = 0.25 + 0.2 * Math.sin(t * 4);

    if (this.state === 'calm') { this.flinch = 0; return null; }
    if (this.state === 'banished') {
      if (this.once) return null; // tutorial Hush: gone for good
      this.timer -= dt;
      if (this.timer <= 0) {
        const hx = this.den.x * CS + CS / 2, hz = this.den.z * CS + CS / 2;
        if (Math.hypot(hx - player.x, hz - player.z) > 7) { this.x = hx; this.z = hz; this.state = 'wander'; this.path = null; this.g.position.set(hx, 0, hz); }
        else this.timer = 2;
      }
      return null;
    }
    const pdx = player.x - this.x, pdz = player.z - this.z, dist = Math.hypot(pdx, pdz);
    const [cx, cz] = this.cell;
    // light: beams banish small Hush and repel the big one
    if (c.lit.has(key(cx, cz))) { if (this.big) { this.state = 'retreat'; this.stun = Math.max(this.stun, 1.5); this.path = null; } else { this.banish(); return 'beam'; } }
    if (c.safe.has(key(cx, cz)) && !this.big) { this.banish(); return 'jar'; }
    // torch cone
    this.flinch += ((c.litAmount > 0 ? 1 : 0) - this.flinch) * Math.min(1, dt * 8);
    if (c.litAmount > 0) {
      if (!this.big) { this.lit += dt * c.litAmount; if (this.lit >= HUSH.litToBanish) { this.banish(); return 'torch'; } }
    } else this.lit = Math.max(0, this.lit - dt * 0.5);
    if (this.stun > 0) { this.stun -= dt; if (this.state !== 'retreat') return null; }
    // perception
    const sees = dist < (c.torchOn ? HUSH.sight : HUSH.darkSight) && los(L, P, this.x, this.z, player.x, player.z);
    if (this.state === 'retreat') { if (this.stun <= 0) this.state = 'wander'; }
    else if (sees) { this.state = 'hunt'; this.memory = 3; }
    else if (this.state === 'hunt') { this.memory -= dt; if (this.memory <= 0) { this.state = 'investigate'; this.noise = [Math.floor(player.x / CS), Math.floor(player.z / CS)]; this.path = null; } }

    // catch
    if (dist < (this.big ? HUSH.bigCatch : HUSH.catchDist) && this.state !== 'retreat') return 'caught';

    // choose goal
    let goal = null;
    if (this.state === 'hunt') goal = [Math.floor(player.x / CS), Math.floor(player.z / CS)];
    else if (this.state === 'investigate') goal = this.noise;
    else if (this.state === 'retreat') goal = [this.den.x, this.den.z];
    else { if (!this.target || (cx === this.target[0] && cz === this.target[1])) this.target = this.pickWander(L, P); goal = this.target; }
    this.replan -= dt;
    if (!this.path || this.replan <= 0) {
      this.replan = 0.4;
      const avoid = new Set([...c.lit, ...(this.big ? [] : c.safe)]);
      this.path = goal ? bfs(L, P, cx, cz, goal[0], goal[1], avoid) : null;
      if (!this.path && this.state === 'investigate') this.state = 'wander';
      if (!this.path && this.state === 'wander') this.target = null;
    }
    // move
    let speed = this.state === 'hunt' ? (this.big ? HUSH.bigHunt : HUSH.huntSpeed) : this.state === 'retreat' ? 1.6 : HUSH.wanderSpeed * (this.big ? 0.8 : 1);
    if (!c.torchOn) speed *= HUSH.darkBoost;
    if (this.big && c.litAmount > 0) speed *= 0.35;
    else if (c.litAmount > 0) speed = 0;
    let tx, tz;
    if (this.state === 'hunt' && dist < CS * 1.2 && los(L, P, this.x, this.z, player.x, player.z)) { tx = player.x; tz = player.z; }
    else if (this.path && this.path.length) {
      const [nx, nz] = this.path[0]; tx = nx * CS + CS / 2; tz = nz * CS + CS / 2;
      if (Math.hypot(tx - this.x, tz - this.z) < 0.15) { this.path.shift(); }
    } else if (this.state === 'investigate' && goal && cx === goal[0] && cz === goal[1]) { this.state = 'wander'; this.target = null; }
    if (tx !== undefined && speed > 0) {
      const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz) || 1, step = Math.min(d, speed * dt);
      const nx = this.x + (dx / d) * step, nz = this.z + (dz / d) * step;
      if (!solidExtent(L, P, Math.floor(nx / CS), Math.floor(nz / CS))) { this.x = nx; this.z = nz; }
      const yaw = Math.atan2(dx, dz);
      this.g.rotation.y = wrap(this.g.rotation.y + wrap(yaw - this.g.rotation.y) * Math.min(1, dt * 6));
    }
    if (this.state === 'hunt' || dist < 6) { const yaw = Math.atan2(pdx, pdz); this.g.rotation.y = wrap(this.g.rotation.y + wrap(yaw - this.g.rotation.y) * Math.min(1, dt * 3)); }
    this.g.position.set(this.x, Math.sin(t * 2 + this.z) * 0.06, this.z);
    // whisper cue
    this.whisperT -= dt;
    if (this.whisperT <= 0) { this.whisperT = (this.state === 'hunt' ? 1.4 : 3.5) + this.rand() * 2.5; return 'whisper'; }
    return null;
  }

  pickWander(L, P) {
    for (let i = 0; i < 20; i++) {
      const x = this.den.x + Math.round((this.rand() - 0.5) * 14), z = this.den.z + Math.round((this.rand() - 0.5) * 14);
      if (x > 0 && z > 0 && x < L.w && z < L.h && !solidExtent(L, P, x, z)) return [x, z];
    }
    return [this.den.x, this.den.z];
  }
}
