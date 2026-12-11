/* Snail Knight: Sir Shelby and his snail. Every gear slot changes the model (lance, shell armour, helm, lantern,
 * saddlebags), so an equip is visible on screen. Model faces +z. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RAR, BIOMES } from './logic.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0, ...o });
const mesh = (g, c, o) => { const m = new THREE.Mesh(g, M(c, o)); m.castShadow = true; return m; };
const METAL = [0xb8bcc8, 0xc2ccc0, 0xb8c8e0, 0xc8b8e0, 0xffc94a];
const metal = (r) => ({ metalness: r === 4 ? 0.85 : 0.6, roughness: r === 4 ? 0.25 : 0.35 });

function shellGeo() {
  const turns = 2.4, N = 90;
  const pts = [], sc = [];
  for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * Math.PI * 2, R = 0.62 * (1 - t * 0.9); pts.push(new THREE.Vector3(0, R * Math.sin(a), R * Math.cos(a))); sc.push(1 - t * 0.82); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, N, 0.46, 14, false);
  const pos = g.attributes.position, fr = curve.computeFrenetFrames(N, false);
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i <= N; i++) {
    const c = curve.getPointAt(i / N);
    for (let j = 0; j <= 14; j++) {
      const k = i * 15 + j;
      const v = new THREE.Vector3().fromBufferAttribute(pos, k).sub(c).multiplyScalar(sc[i]).add(c);
      v.x *= 0.78;
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  g.userData.N = N;
  return g;
}
function paintShell(g, a, b) {
  const ca = new THREE.Color(a), cb = new THREE.Color(b), c = g.attributes.color, N = g.userData.N;
  for (let i = 0; i <= N; i++) { const band = Math.sin(i * 0.55) > 0.55 ? cb : ca; for (let j = 0; j <= 14; j++) c.setXYZ(i * 15 + j, band.r, band.g, band.b); }
  c.needsUpdate = true;
}

export function buildHero() {
  const root = new THREE.Group(), snail = new THREE.Group(), knight = new THREE.Group();
  root.add(snail);
  // snail body
  const body = mesh(new THREE.CapsuleGeometry(0.3, 1.5, 6, 14), 0xf3c79a, { roughness: 0.35 });
  body.rotation.x = Math.PI / 2; body.scale.set(1.1, 1, 0.75); body.position.set(0, 0.24, 0.1);
  snail.add(body);
  const neck = mesh(new THREE.CapsuleGeometry(0.24, 0.35, 6, 12), 0xf3c79a, { roughness: 0.35 });
  neck.position.set(0, 0.5, 0.92); neck.rotation.x = 0.5; snail.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.78, 1.05); snail.add(head);
  const hs = mesh(new THREE.SphereGeometry(0.27, 14, 10), 0xf3c79a, { roughness: 0.35 }); head.add(hs);
  const stalks = [];
  for (const sx of [-1, 1]) {
    const st = new THREE.Group(); st.position.set(sx * 0.1, 0.18, 0.05); st.rotation.set(-0.35, 0, -sx * 0.3); head.add(st);
    const c = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 6), 0xf3c79a); c.position.y = 0.21; st.add(c);
    const e = mesh(new THREE.SphereGeometry(0.09, 10, 8), 0xffffff); e.position.y = 0.45; st.add(e);
    const p = mesh(new THREE.SphereGeometry(0.05, 8, 6), 0x1d1a2a); p.position.set(0, 0.46, 0.06); st.add(p);
    stalks.push(st);
  }
  const smile = mesh(new THREE.TorusGeometry(0.08, 0.018, 5, 10, Math.PI), 0x8a4a3a); smile.rotation.z = Math.PI; smile.position.set(0, -0.02, 0.26); head.add(smile);
  for (const sx of [-1, 1]) { const ch = mesh(new THREE.SphereGeometry(0.05, 8, 6), 0xff9a9a); ch.position.set(sx * 0.16, -0.02, 0.2); head.add(ch); }
  // shell
  const sg = shellGeo();
  const shellMat = M(0xffffff, { vertexColors: true, roughness: 0.4 });
  const shell = new THREE.Mesh(sg, shellMat); shell.castShadow = true;
  shell.position.set(0, 0.9, -0.38); shell.scale.setScalar(0.82); snail.add(shell);
  const shellArm = new THREE.Group(); shell.add(shellArm);
  // knight in the saddle, in front of the shell
  knight.position.set(0, 0.5, 0.42); snail.add(knight);
  const saddle = mesh(new RoundedBoxGeometry(0.5, 0.12, 0.42, 2, 0.05), 0x8a3a3a); saddle.position.y = 0.02; knight.add(saddle);
  for (const sx of [-1, 1]) { const l = mesh(new THREE.CapsuleGeometry(0.07, 0.2, 4, 8), 0x3a3f5a); l.position.set(sx * 0.2, 0.05, 0.05); l.rotation.z = sx * 0.6; knight.add(l); }
  const torso = mesh(new RoundedBoxGeometry(0.36, 0.4, 0.26, 2, 0.08), 0x3d6fe0); torso.position.y = 0.3; knight.add(torso);
  const belt = mesh(new RoundedBoxGeometry(0.38, 0.06, 0.28, 2, 0.03), 0x6a4a2a); belt.position.y = 0.17; knight.add(belt);
  const kHead = new THREE.Group(); kHead.position.y = 0.66; knight.add(kHead);
  const face = mesh(new THREE.SphereGeometry(0.19, 14, 10), 0xf2c9a0); kHead.add(face);
  for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.025, 6, 4), 0x1d1a2a); e.position.set(sx * 0.07, 0.02, 0.175); kHead.add(e); }
  const moust = mesh(new THREE.TorusGeometry(0.06, 0.018, 5, 10, Math.PI), 0x8a5a3a); moust.position.set(0, -0.05, 0.18); kHead.add(moust);
  const helmG = new THREE.Group(); kHead.add(helmG);
  const armR = new THREE.Group(); armR.position.set(0.22, 0.42, 0); knight.add(armR);
  const arm = mesh(new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), 0x3d6fe0); arm.rotation.x = Math.PI / 2; arm.position.set(0, -0.05, 0.12); armR.add(arm);
  const lanceG = new THREE.Group(); lanceG.position.set(0.02, -0.05, 0.22); lanceG.rotation.x = -0.12; armR.add(lanceG);
  const armL = mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), 0x3d6fe0); armL.position.set(-0.22, 0.3, 0.06); armL.rotation.z = -0.3; knight.add(armL);
  const lanternG = new THREE.Group(); snail.add(lanternG);
  const bagsG = new THREE.Group(); snail.add(bagsG);
  const light = new THREE.PointLight(0xffc87a, 0, 9, 1.6); light.position.set(0, 2.2, 0.2); snail.add(light);
  const pop = {}; // slot -> pop timer

  function clear(g) { while (g.children.length) g.remove(g.children[0]); }
  function setLance(it) {
    clear(lanceG);
    if (!it || it.k < 0) { // garden stick with a leaf
      const s = mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.0, 5), 0x8a5a3a); s.rotation.x = Math.PI / 2; s.position.z = 0.4; lanceG.add(s);
      const tw = mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.25, 4), 0x8a5a3a); tw.position.set(0.05, 0.05, 0.7); tw.rotation.set(1.2, 0, -0.6); lanceG.add(tw);
      const lf = mesh(new THREE.SphereGeometry(0.06, 6, 4), 0x6cc04a); lf.scale.set(1, 0.4, 1.8); lf.position.set(0.1, 0.1, 0.78); lanceG.add(lf);
      return;
    }
    const r = it.r, L = 1.5 + it.k * 0.25 + r * 0.08, mc = METAL[r];
    const shaft = mesh(new THREE.ConeGeometry(0.075 + r * 0.008, L, 8), mc, metal(r)); shaft.rotation.x = Math.PI / 2; shaft.position.z = L / 2 + 0.05; lanceG.add(shaft);
    const guard = mesh(new THREE.ConeGeometry(0.15, 0.22, 10, 1, true), mc, { ...metal(r), side: THREE.DoubleSide }); guard.rotation.x = -Math.PI / 2; guard.position.z = 0.12; lanceG.add(guard);
    const grip = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6), 0x6a4a2a); grip.rotation.x = Math.PI / 2; grip.position.z = -0.08; lanceG.add(grip);
    if (it.k >= 0) { // pennant in the rarity colour
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0.26, -0.03, 0, 0.13, -0.42], 3)); pg.computeVertexNormals();
      const pn = new THREE.Mesh(pg, M(RAR[r][1], { side: THREE.DoubleSide })); pn.position.set(0, 0.02, L * 0.62); pn.userData.flag = 1; lanceG.add(pn);
    }
    if (it.k >= 2) for (let i = 0; i < 3; i++) { const band = mesh(new THREE.TorusGeometry(0.06 - i * 0.012, 0.012, 4, 10), RAR[r][1]); band.position.z = 0.35 + i * 0.25; lanceG.add(band); }
    if (r >= 3) { const tip = mesh(new THREE.SphereGeometry(0.05, 8, 6), RAR[r][1], { emissive: RAR[r][1], emissiveIntensity: 1.5 }); tip.position.z = L + 0.04; lanceG.add(tip); }
  }
  let paint = null, lastShell = null; // v2.1: cosmetic shell paint from the Weekly Pilgrimage (null = gear colours)
  function setShell(it) {
    lastShell = it; setShellBase(it); if (paint) paintShell(sg, paint[0], paint[1]);
  }
  function setPaint(p) { paint = p; setShell(lastShell); }
  function setShellBase(it) {
    clear(shellArm);
    if (!it) { paintShell(sg, 0xd99a5a, 0x9a5a32); shellMat.metalness = 0; shellMat.roughness = 0.45; return; }
    const r = it.r, mc = METAL[r];
    paintShell(sg, mc, new THREE.Color(RAR[r][1]).lerp(new THREE.Color(0x404858), 0.35).getHex());
    shellMat.metalness = r === 4 ? 0.7 : 0.45; shellMat.roughness = 0.35;
    const rim = mesh(new THREE.TorusGeometry(0.62, 0.06, 6, 24), RAR[r][1], metal(r)); rim.rotation.y = Math.PI / 2; rim.scale.set(1, 1, 1); rim.position.x = 0; shellArm.add(rim);
    const n = it.k <= 0 ? 0 : it.k * 2 + 1;
    for (let i = 0; i < n; i++) { const a = Math.PI * 0.15 + (i / Math.max(1, n - 1)) * Math.PI * 0.75; const sp = mesh(new THREE.ConeGeometry(0.07, 0.24, 6), mc, metal(r)); sp.position.set(0, Math.sin(a) * 0.72, -Math.cos(a) * 0.72); sp.rotation.x = -(a - Math.PI / 2) ; shellArm.add(sp); }
    for (const sx of [-1, 1]) { const st = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10), RAR[r][1], metal(r)); st.rotation.z = Math.PI / 2; st.position.set(sx * 0.37, 0, 0); shellArm.add(st); }
  }
  function setHelm(it) {
    clear(helmG);
    if (!it) { // red cloth cap
      const cap = mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xd8463e); cap.position.y = 0.04; helmG.add(cap);
      const pom = mesh(new THREE.SphereGeometry(0.05, 8, 6), 0xffffff); pom.position.y = 0.25; helmG.add(pom);
      return;
    }
    const r = it.r, mc = METAL[r];
    const dome = mesh(new THREE.SphereGeometry(0.23, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mc, metal(r)); dome.position.y = 0.0; helmG.add(dome);
    const visor = mesh(new RoundedBoxGeometry(0.3, 0.05, 0.06, 2, 0.02), 0x2a2e3a, metal(r)); visor.position.set(0, 0.0, 0.2); helmG.add(visor);
    if (it.k === 0) { const brim = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 16), mc, metal(r)); brim.position.y = 0.04; helmG.add(brim); }
    if (it.k >= 1) { const pl = mesh(new THREE.CapsuleGeometry(0.06, 0.28, 4, 8), RAR[r][1]); pl.position.set(0, 0.28, -0.1); pl.rotation.x = -0.9; helmG.add(pl); }
    if (it.k >= 2) { const sp = mesh(new THREE.ConeGeometry(0.08, 0.22, 8), mc, metal(r)); sp.position.y = 0.26; helmG.add(sp); }
    if (it.k >= 3) for (const sx of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.05, 0.2, 6), RAR[r][1]); w.position.set(sx * 0.22, 0.12, 0); w.rotation.z = -sx * 0.9; helmG.add(w); }
  }
  function setLantern(it) {
    clear(lanternG);
    if (!it) { light.intensity = 0; light.userData.base = 0; return; }
    const r = it.r, glow = new THREE.Color(r === 0 ? 0xffc87a : RAR[r][1]).lerp(new THREE.Color(0xffe0a0), 0.4);
    // pole planted in the top of the shell, leaning forward; the lantern hangs from its tip on a short chain
    const pole = mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.95, 6), 0x6a4a2a); pole.position.set(0.12, 1.86, -0.26); pole.rotation.x = 0.38; lanternG.add(pole);
    const chain = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 4), 0x3a3a44); chain.position.set(0.12, 2.17, -0.06); lanternG.add(chain);
    const box = mesh(new RoundedBoxGeometry(0.18, 0.24, 0.18, 2, 0.04), METAL[r], metal(r)); box.position.set(0.12, 1.98, -0.06); lanternG.add(box);
    const cap = mesh(new THREE.ConeGeometry(0.13, 0.1, 4), METAL[r], metal(r)); cap.position.set(0.12, 2.13, -0.06); cap.rotation.y = Math.PI / 4; lanternG.add(cap);
    const core = mesh(new THREE.SphereGeometry(0.075, 8, 6), glow.getHex(), { emissive: glow, emissiveIntensity: 2.2 }); core.position.copy(box.position); lanternG.add(core);
    light.color.copy(glow); light.position.set(0.12, 1.98, 0.05); light.userData.base = 1.2 + r * 0.6 + it.k * 0.2;
  }
  function setBags(it) {
    clear(bagsG);
    if (!it) return;
    const r = it.r, s = 0.85 + it.k * 0.12, lc = [0x9a6a3a, 0x7a5a3a, 0x8a4a3a, 0x5a4a6a][Math.max(0, it.k)] || 0x9a6a3a;
    for (const sx of [-1, 1]) {
      const b = mesh(new RoundedBoxGeometry(0.2 * s, 0.32 * s, 0.4 * s, 2, 0.06), lc); b.position.set(sx * 0.42, 0.42, -0.1); bagsG.add(b);
      const fl = mesh(new RoundedBoxGeometry(0.22 * s, 0.1, 0.42 * s, 2, 0.04), lc); fl.material.color.multiplyScalar(0.8); fl.position.set(sx * 0.42, 0.57, -0.1); bagsG.add(fl);
      const bu = mesh(new RoundedBoxGeometry(0.03, 0.08, 0.08, 1, 0.01), RAR[r][1], { metalness: 0.6, roughness: 0.3 }); bu.position.set(sx * (0.42 + 0.11 * s), 0.5, -0.1); bagsG.add(bu);
    }
  }
  const setters = { lance: setLance, shell: setShell, helm: setHelm, lantern: setLantern, bags: setBags };
  const parts = { lance: lanceG, shell: shell, helm: helmG, lantern: lanternG, bags: bagsG };
  const cur = {};
  function setGear(gear, popSlot) {
    for (const s in setters) {
      const it = gear[s], key = it ? it.n + it.r + it.k + it.v : '-';
      if (cur[s] !== key) { cur[s] = key; setters[s](it); }
    }
    if (popSlot) pop[popSlot] = 0;
  }
  let t = 0, act = null, actT = 0;
  function play(name) { act = name; actT = 0; }
  function update(dt, moving, night) {
    t += dt;
    const mv = moving ? 1 : 0;
    body.scale.z = 0.75; body.scale.y = 1 + Math.sin(t * 7) * 0.05 * mv;
    neck.rotation.x = 0.5 + Math.sin(t * 7 + 1) * 0.06 * mv;
    head.position.y = 0.78 + Math.sin(t * 7 + 1.2) * 0.03 * mv + Math.sin(t * 1.5) * 0.015;
    stalks[0].rotation.z = 0.3 + Math.sin(t * 2.1) * 0.12; stalks[1].rotation.z = -0.3 + Math.sin(t * 2.4 + 1) * 0.12;
    shell.position.y = 0.9 + Math.sin(t * 7 + 2) * 0.02 * mv;
    knight.position.y = 0.5 + Math.abs(Math.sin(t * 3.5)) * 0.03 * mv;
    knight.rotation.set(0, 0, Math.sin(t * 1.7) * 0.03);
    knight.scale.set(1, 1, 1);
    armR.rotation.set(Math.sin(t * 3.5) * 0.04 * mv, 0, 0);
    lanceG.children.forEach((c) => { if (c.userData.flag) c.rotation.y = Math.sin(t * 8) * 0.25; });
    light.intensity = (light.userData.base || 0) * (0.35 + night * 1.6) * (1 + Math.sin(t * 9) * 0.04);
    // equip pops
    for (const s in pop) {
      pop[s] += dt; const k = pop[s];
      const sc = k < 0.5 ? 1 + Math.sin(k / 0.5 * Math.PI) * 0.55 : 1;
      parts[s].scale.setScalar(sc);
      if (k > 0.6) { parts[s].scale.setScalar(1); delete pop[s]; }
    }
    if (act) {
      actT += dt; const k = actT;
      if (act === 'charge') { const f = k < 0.25 ? -k / 0.25 * 0.4 : k < 0.45 ? -0.4 + (k - 0.25) / 0.2 * 1.4 : Math.max(0, 1 - (k - 0.45) * 3); snail.position.z = f * 0.9; knight.rotation.x = f * 0.3; armR.rotation.x = -f * 0.3; if (k > 0.8) act = null; }
      else if (act === 'windup') { snail.position.z = -Math.min(1, k * 1.2) * 0.35; knight.rotation.x = -Math.min(1, k * 1.2) * 0.2; }
      else if (act === 'shell') { const f = k < 0.3 ? k / 0.3 : k < 0.9 ? 1 : Math.max(0, 1 - (k - 0.9) * 4); knight.scale.set(1, 1 - f * 0.45, 1); shellMat.emissive.setHex(0x6fb8ff); shellMat.emissiveIntensity = f * 0.5; if (k > 1.2) { act = null; shellMat.emissiveIntensity = 0; } }
      else if (act === 'hurt') { snail.position.x = Math.sin(k * 60) * 0.08 * Math.max(0, 1 - k * 2); snail.position.z = 0; body.material.emissive.setHex(0xff3030); body.material.emissiveIntensity = Math.max(0, 0.6 - k); if (k > 0.6) { act = null; body.material.emissiveIntensity = 0; snail.position.x = 0; } }
      else if (act === 'win') { snail.position.z = Math.max(0, snail.position.z - dt * 2); knight.position.y += Math.sin(Math.min(1, k * 2.5) * Math.PI) * 0.35; armR.rotation.x = -Math.sin(Math.min(1, k * 2) * Math.PI) * 1.1; if (k > 0.8) act = null; }
      else if (act === 'nap') { knight.rotation.x = -0.5; stalks.forEach((s) => (s.scale.y = 0.4)); }
      else if (act === 'equip') { root.rotation.z = Math.sin(k * 14) * 0.05 * Math.max(0, 1 - k * 1.5); if (k > 0.8) { act = null; root.rotation.z = 0; } }
    } else { snail.position.z *= 0.9; stalks.forEach((s) => (s.scale.y = 1)); }
  }
  setGear({});
  return { root, setGear, setPaint, update, play, knight, shell, lanceG, get act() { return act; }, get paint() { return paint; } };
}
