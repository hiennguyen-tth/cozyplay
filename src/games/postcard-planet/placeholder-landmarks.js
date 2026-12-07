// Tiny stand-ins used only until landmarks/index.js exists (same contract as LANDMARKS).
const M = (T, c) => new T.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true });
const shadow = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
export const LANDMARKS = [
  { id: 'eiffel-tower', name: 'Eiffel Tower', city: 'Paris', country: 'France', countryCode: 'FR', lat: 48.858, lon: 2.294, color: '#c9895b',
    facts: ['It was built for the 1889 World\'s Fair.', 'It is repainted about every seven years.', 'It grows around 15 cm taller on hot summer days.'],
    build(T) { const g = new T.Group(), m = M(T, '#b98559');
      const a = new T.Mesh(new T.CylinderGeometry(0.6, 3.2, 4.5, 4, 1, true), m); a.position.y = 2.25; a.rotation.y = Math.PI / 4;
      const b = new T.Mesh(new T.CylinderGeometry(0.25, 0.65, 5, 4), m); b.position.y = 7; b.rotation.y = Math.PI / 4;
      const d = new T.Mesh(new T.BoxGeometry(2.4, 0.3, 2.4), M(T, '#e8c07a')); d.position.y = 4.5;
      g.add(a, b, d); return shadow(g); } },
  { id: 'pyramids', name: 'Pyramids of Giza', city: 'Giza', country: 'Egypt', countryCode: 'EG', lat: 29.979, lon: 31.134, color: '#e2a64b',
    facts: ['The Great Pyramid was the tallest human-made structure for over 3,800 years.', 'It was built around 2560 BC.', 'Its sides were once covered in smooth white limestone.'],
    build(T) { const g = new T.Group(), m = M(T, '#e8c27c');
      [[0, 0, 7], [6, -4, 4.5], [-5, -5, 3.5]].forEach(([x, z, h]) => { const p = new T.Mesh(new T.ConeGeometry(h * 0.85, h, 4), m); p.position.set(x, h / 2, z); p.rotation.y = Math.PI / 4; g.add(p); });
      return shadow(g); } },
  { id: 'big-ben', name: 'Big Ben', city: 'London', country: 'United Kingdom', countryCode: 'GB', lat: 51.5007, lon: -0.1246, color: '#d9a441',
    facts: ['"Big Ben" is really the name of the great bell.', 'The tower is called the Elizabeth Tower.', 'The clock has kept time since 1859.'],
    build(T) { const g = new T.Group();
      const t = new T.Mesh(new T.BoxGeometry(2, 7, 2), M(T, '#d6b27a')); t.position.y = 3.5;
      const c = new T.Mesh(new T.BoxGeometry(2.3, 1.6, 2.3), M(T, '#f3e7c8')); c.position.y = 7.6;
      const r = new T.Mesh(new T.ConeGeometry(1.4, 2.4, 4), M(T, '#4f6b8a')); r.position.y = 9.6; r.rotation.y = Math.PI / 4;
      g.add(t, c, r); return shadow(g); } },
];
