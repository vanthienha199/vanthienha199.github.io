// The five objects hung in the sky, and the lantern at the end.
import * as THREE from 'three';
import { seeded, std, glow, mesh, box, rbox, canvasTexture, pill, instances, halo, lightPath, span, PINK, CYAN, LAMP } from './kit.js';
import { storyScreen, blossomBranch } from './room.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dark = () => std({ color: 0x1a2444, metalness: 0.7, roughness: 0.36 });

// Everything hangs from a thread that fades out upward.
export const view = { value: 900 };           // drawing height in pixels, so threads can fade under the menu
export function thread(parent, y, x = 0) {
  const g = new THREE.CylinderGeometry(0.012, 0.012, 16, 5, 1, true); g.translate(0, 8, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { view },
    vertexShader: 'varying float v; void main(){ v = uv.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float view; varying float v; void main(){ gl_FragColor = vec4(1.,.62,.78,(1.-v)*.7*(1.-smoothstep(.80,.90,gl_FragCoord.y/view))); }',
  });
  const t = new THREE.Mesh(g, m); t.position.set(x, y, 0); parent.add(t);
  mesh(new THREE.SphereGeometry(0.07, 14, 10), glow(PINK, 1.5), parent, x, y, 0);
}

function boardMap(accent) {
  return canvasTexture(512, 1024, (x, w, h) => {
    const r = seeded(21);
    x.fillStyle = '#0b2038'; x.fillRect(0, 0, w, h);
    x.lineWidth = 3;
    for (let i = 0; i < 90; i++) {
      let X = Math.round(r() * 32) * 16, Y = Math.round(r() * 64) * 16;
      x.strokeStyle = r() < 0.12 ? accent : `rgba(89,216,255,${0.18 + r() * 0.5})`;
      x.beginPath(); x.moveTo(X, Y);
      for (let k = 0; k < 3; k++) { const L = (1 + Math.floor(r() * 6)) * 16; if (k % 2) X += r() < 0.5 ? L : -L; else Y += r() < 0.5 ? L : -L; x.lineTo(X, Y); }
      x.stroke(); x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(X, Y, 6, 0, 7); x.fill();
    }
  });
}

// 1. A phone that opens into its layers: story screen, board, data.
function phone() {
  const g = new THREE.Group(), layers = [];
  const W = 2.5, H = 5.1, layer = (z, make) => { const l = new THREE.Group(); make(l); g.add(l); layers.push([l, z]); };
  const rim = (l, d, m) => {
    const s = new THREE.Shape(), hole = new THREE.Path();
    const rr = (p, w, h, r) => { p.moveTo(-w / 2 + r, -h / 2); p.lineTo(w / 2 - r, -h / 2); p.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0); p.lineTo(w / 2, h / 2 - r); p.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2); p.lineTo(-w / 2 + r, h / 2); p.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI); p.lineTo(-w / 2, -h / 2 + r); p.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5); };
    rr(s, W, H, 0.36); rr(hole, W - 0.14, H - 0.14, 0.3); s.holes.push(hole);
    mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 10 }), m, l, 0, 0, -d / 2);
  };
  const alu = std({ color: 0x7f92c4, metalness: 0.85, roughness: 0.42 });
  const rounded = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0); s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2); s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5);
    const q = new THREE.ShapeGeometry(s, 10), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return q; };
  const plate = rounded(W - 0.15, H - 0.15, 0.3);

  layer(-1.5, (l) => { mesh(rbox(W, H, 0.12, 0.06, 5), std({ color: 0x33498c, metalness: 0.6, roughness: 0.35 }), l); });
  layer(-0.55, (l) => {
    mesh(plate, std({ map: boardMap('#ff7fb0'), roughness: 0.5, metalness: 0.2, emissiveMap: boardMap('#ff7fb0'), emissive: 0xffffff, emissiveIntensity: 0.55, side: THREE.DoubleSide }), l);
    const m = dark(); [[0.45, 1.3, 0.8, 0.8], [-0.62, 1.55, 0.5, 0.6], [0.5, 0.2, 0.6, 0.45], [-0.5, 0.4, 0.7, 0.35]].forEach(([x, y, w, h]) => mesh(rbox(w, h, 0.1, 0.03), m, l, x, y, 0.05));
    mesh(rbox(1.7, 1.7, 0.1, 0.05), std({ color: 0x22305c, metalness: 0.5, roughness: 0.4 }), l, 0, -1.3, 0.05);
  });
  layer(0.5, (l) => {                                      // rows of data, one lit
    mesh(plate, new THREE.MeshBasicMaterial({ color: 0x2f7fc0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }), l).castShadow = false;
    const r = seeded(14), a = [], b = [];
    for (let i = 0; i < 13; i++) for (let k = 0, X = -1.0; k < 3; k++) { const L = 0.25 + r() * 0.5; (i === 4 || i === 9 ? b : a).push({ p: [X + L / 2, 2.1 - i * 0.35, 0.02], s: [L, 1, 1] }); X += L + 0.12; if (X > 0.75) break; }
    instances(box(1, 0.1, 0.03), glow(CYAN, 0.75), a, l); instances(box(1, 0.1, 0.03), glow(PINK, 1.35), b, l);
  });
  layer(1.55, (l) => {
    rim(l, 0.12, alu);
    mesh(plate, new THREE.MeshBasicMaterial({ map: storyScreen(true) }), l, 0, 0, 0.0).castShadow = false;
    
  });
  thread(g, H / 2 + 0.06);
  g.userData.update = (t, u) => { const e = 0.1 + 0.9 * span(u, 0.0, 0.75); layers.forEach(([l, z]) => { l.position.z = z * e; }); };
  return g;
}

// 2. A router: ten models, four lit, light goes low first and climbs when a check fails.
function router(time) {
  const g = new THREE.Group(), lanes = [-1.7, 0, 1.7];
  const c = (...p) => new THREE.CatmullRomCurve3(p);
  const add = (curve, color, o) => g.add(lightPath(curve, { color, ...o }, time));
  const src = V(-3.5, -1.7, 0), out = V(3.7, 0, 0);
  const ringM = std({ color: 0xaec2f0, metalness: 0.9, roughness: 0.22 });
  lanes.forEach((y, i) => {
    const z = -i * 0.7;
    add(c(V(-2.2, y, z), V(-1, y, z), V(0.1, y, z), V(1.1, y, z)), PINK, { speed: 0.42 - i * 0.07, count: i ? 1 : 2, radius: 0.034, base: 0.3, phase: i * 0.3 });
    add(c(V(1.1, y, z), V(2.1, y * 0.95, z * 0.8), V(2.8, y * 0.3, z * 0.3), out), i === 0 ? PINK : 0x9fc4ff, { speed: 0.36, count: 1, radius: 0.028, base: 0.22, phase: i * 0.21 });
    if (i < 2) add(c(V(1.1, y, z), V(1.15, y + 0.62, z - 0.1), V(-0.4, y + 0.82, z - 0.35), V(-2.1, y + 0.98, z - 0.6), V(-2.6, y + 1.35, z - 0.7), V(-2.2, y + 1.7, z - 0.7)), 0x9fc4ff, { speed: 0.3, count: 1, radius: 0.018, base: 0.16, phase: 0.5 + i * 0.3 });
    const ring = mesh(new THREE.TorusGeometry(0.36, 0.055, 14, 40), ringM, g, 1.1, y, z); ring.rotation.y = Math.PI / 2 - 0.5;
    mesh(new THREE.TorusGeometry(0.27, 0.014, 8, 40), glow(CYAN, 1.6), g, 1.1, y, z).rotation.y = Math.PI / 2 - 0.5;
  });
  add(c(src, V(-3, -1.7, 0), V(-2.2, -1.7, 0)), PINK, { speed: 0.6, count: 1, radius: 0.034, base: 0.3 });
  // models: cheap ones low and small, larger ones higher
  const lit = new Set([1, 3, 6, 9]), shell = dark(), on = glow(CYAN, 1.5), off = std({ color: 0x33457e, roughness: 0.6 });
  let n = 0;
  [[5, 0.44], [3, 0.6], [2, 0.8]].forEach(([count, s], i) => {
    for (let k = 0; k < count; k++, n++) {
      const x = -1.9 + (k + 0.5) * (2.6 / count), y = lanes[i], z = -i * 0.7;
      mesh(rbox(s * 0.92, s * 1.05, s * 0.92, 0.07, 4), shell, g, x, y, z);
      const L = lit.has(n);
      mesh(rbox(s * 0.52, s * 0.52, 0.03, 0.014, 2), L ? on : off, g, x, y, z + s * 0.47);
      if (L) halo(CYAN, s * 2.4, 0.34, g, x, y, z + s * 0.55);
    }
  });
  mesh(new THREE.IcosahedronGeometry(0.3, 1), glow(PINK, 1.2), g, src.x, src.y, src.z); halo(PINK, 1.7, 0.55, g, src.x, src.y, 0.1);
  const done = mesh(new THREE.OctahedronGeometry(0.42, 0), std({ color: 0xffffff, metalness: 0.3, roughness: 0.15, emissive: PINK, emissiveIntensity: 0.9 }), g, out.x, out.y, 0); halo(PINK, 2, 0.5, g, out.x, out.y, 0.1);
  thread(g, 2.2, 0.35);
  g.userData.update = (t) => { done.rotation.y = t * 0.5; };
  return g;
}

// 3. A graphics card with its trace: few records on the first strip, a full strip after the fix.
function gpu() {
  const g = new THREE.Group(), card = new THREE.Group(); card.position.y = 0.75; g.add(card);
  const L = 6.4, H = 2.7, shell = std({ color: 0x3a4f94, metalness: 0.55, roughness: 0.34 });
  const s = new THREE.Shape(); [[-L / 2, -H / 2 + 0.25], [-L / 2 + 0.25, -H / 2], [L / 2 - 0.7, -H / 2], [L / 2, -H / 2 + 0.6], [L / 2, H / 2 - 0.25], [L / 2 - 0.25, H / 2], [-L / 2 + 0.7, H / 2], [-L / 2, H / 2 - 0.6]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const cx = [-1.55, 1.55];
  cx.forEach((x) => { const h = new THREE.Path(); h.absarc(x, 0, 1.1, 0, Math.PI * 2); s.holes.push(h); });
  mesh(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 40 }), shell, card, 0, 0, 0.34);
  const fins = []; for (let i = 0; i < 74; i++) fins.push({ p: [-L / 2 + 0.2 + i * 0.082, 0, -0.02] });
  instances(box(0.026, H - 0.3, 0.5), std({ color: 0xa9bbe6, metalness: 0.95, roughness: 0.32 }), fins, card);
  mesh(rbox(L - 0.1, H + 0.12, 0.07, 0.03), std({ color: 0x0c2440, roughness: 0.5 }), card, 0, -0.05, -0.34);
  mesh(rbox(L, H, 0.08, 0.03), shell, card, 0, 0, -0.44);
  const pins = []; for (let i = 0; i < 30; i++) if (i !== 8) pins.push({ p: [-1.9 + i * 0.098, -H / 2 - 0.22, -0.34] });
  mesh(box(3.05, 0.34, 0.06), std({ color: 0x0c2440, roughness: 0.5 }), card, -0.48, -H / 2 - 0.18, -0.34);
  instances(box(0.06, 0.26, 0.075), std({ color: 0xdfe6fb, metalness: 1, roughness: 0.2 }), pins, card);
  mesh(box(0.07, H + 0.7, 1.05), std({ color: 0xc4d0ee, metalness: 1, roughness: 0.3 }), card, -L / 2 - 0.08, 0.1, 0);
  mesh(box(L - 1.5, 0.05, 0.03), glow(CYAN, 1.9), card, 0, H / 2 - 0.14, 0.56).castShadow = false;
  // fans
  const blade = new THREE.Shape(); blade.moveTo(0.2, -0.08); blade.quadraticCurveTo(0.65, -0.36, 1.03, -0.16); blade.quadraticCurveTo(1.06, 0.06, 0.98, 0.24); blade.quadraticCurveTo(0.6, 0.06, 0.2, 0.14);
  const bg = new THREE.ExtrudeGeometry(blade, { depth: 0.03, bevelEnabled: false, curveSegments: 8 }); bg.rotateX(0.3);
  const bm = std({ color: 0x182348, metalness: 0.4, roughness: 0.42 });
  const fans = cx.map((x) => {
    const f = new THREE.Group(); f.position.set(x, 0, 0.36); card.add(f);
    const list = []; for (let i = 0; i < 11; i++) list.push({ p: [0, 0, 0], r: [0, 0, i / 11 * Math.PI * 2] });
    instances(bg, bm, list, f);
    const hub = mesh(new THREE.CylinderGeometry(0.29, 0.32, 0.18, 36), dark(), f, 0, 0, 0.04); hub.rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 40), glow(CYAN, 1.5), f, 0, 0, 0.135);
    mesh(new THREE.TorusGeometry(1.11, 0.022, 8, 72), glow(CYAN, 1.5), card, x, 0, 0.555).castShadow = false;
    return f;
  });
  // the two strips, 1 mark in 32 against all of them
  const r = seeded(4), few = [], all = [];
  for (let i = 0; i < 192; i++) {
    const h = 0.16 + r() * 0.36, x = -3.15 + i * 0.033;
    if (i % 32 === 9) few.push({ p: [x, -1.62 + h / 2, 0.45], s: [1, h, 1] });
    all.push({ p: [x, -2.62 + h / 2, 0.45], s: [1, h, 1], c: i % 7 === 3 ? 0xffd0e2 : PINK });
  }
  const strip = (y) => mesh(box(6.4, 0.02, 0.02), glow(0x7f9be0, 0.7), g, 0, y, 0.45);
  strip(-1.63); strip(-2.63);
  instances(box(0.024, 1, 0.05), glow(0x9fc4ff, 1), few, g);
  const full = instances(box(0.02, 1, 0.05), new THREE.MeshBasicMaterial(), all, g);
  thread(g, 2.2);
  g.userData.update = (t, u) => { fans.forEach((f, i) => { f.rotation.z = -t * 1.5 - i; }); full.count = Math.round(192 * (0.06 + 0.94 * span(u, 0.0, 0.5))); };
  return g;
}

// 4. A table where each person can read only their own rows; copies stand behind it.
function table() {
  const g = new THREE.Group(), r = seeded(33), R = 9, w = [0.62, 1.5, 1.05, 1.35, 0.95];
  const y = (i) => 2.05 - i * 0.5, cells = [], own = [], bars = [], ownBars = [], ownRows = new Set([2, 5, 6]);
  for (let i = 0; i < R; i++) for (let k = 0, x = -2.85; k < 5; k++) {
    const mine = ownRows.has(i), L = w[k] * (0.35 + r() * 0.4);
    (mine ? own : cells).push({ p: [x + w[k] / 2, y(i), mine ? 0.16 : 0], s: [w[k], 1, 1], c: i === 0 ? 0x5d7fd0 : 0x24376f });
    if (k) (mine ? ownBars : bars).push({ p: [x + 0.16 + L / 2, y(i), mine ? 0.27 : 0.11], s: [L, 1, 1], c: i === 0 ? 0xdfe8ff : 0x4f6bb5 });
    x += w[k] + 0.07;
  }
  const slab = rbox(1, 0.42, 0.2, 0.05, 3);
  instances(slab, std({ roughness: 0.32, metalness: 0.45 }), cells, g);
  instances(slab, std({ color: 0xff6fa5, roughness: 0.35, metalness: 0.1, emissive: PINK, emissiveIntensity: 0.32 }), own.map((o) => ({ ...o, c: 0xffffff })), g);
  instances(box(1, 0.1, 0.02), new THREE.MeshBasicMaterial(), bars, g);
  instances(box(1, 0.1, 0.02), glow(0xffffff, 1.1), ownBars.map((o) => ({ ...o, c: 0xffffff })), g);
  // a lock on every row, open on the rows that belong to the reader
  const body = [], hoop = [], bodyO = [], hoopO = [];
  for (let i = 1; i < R; i++) { const o = ownRows.has(i), z = o ? 0.29 : 0.13; (o ? bodyO : body).push({ p: [-2.54, y(i) - 0.045, z] }); (o ? hoopO : hoop).push({ p: [-2.54 + (o ? 0.075 : 0), y(i) + 0.035, z] }); }
  const bG = rbox(0.2, 0.15, 0.06, 0.02, 2), hG = new THREE.TorusGeometry(0.062, 0.017, 8, 18, Math.PI), cy = glow(CYAN, 1.2), wh = glow(0xffffff, 1.2);
  instances(bG, cy, body, g); instances(hG, cy, hoop, g); instances(bG, wh, bodyO, g); instances(hG, wh, hoopO, g);
  const copies = [1, 2, 3].map((n) => {
    const c = new THREE.Group(); g.add(c);
    instances(slab, new THREE.MeshBasicMaterial({ color: 0x3f7fd0, transparent: true, opacity: 0.2 / n, depthWrite: false }), [...cells, ...own].map((o) => ({ p: [o.p[0], o.p[1], 0], s: [o.s[0], 1, 0.3] })), c).castShadow = false;
    return c;
  });
  thread(g, 2.32);
  g.userData.update = (t, u) => { const e = span(u, 0, 0.7); copies.forEach((c, i) => c.position.set((i + 1) * 0.42 * e, (i + 1) * 0.3 * e, -(i + 1) * (0.25 + 0.75 * e))); };
  return g;
}

// 5. A chip in its package. One tile on the die is his.
function chip() {
  const g = new THREE.Group(), S = 5.2, D = 2.9;
  const frame = new THREE.Shape(), q = (p, a) => { p.moveTo(-a, -a); p.lineTo(a, -a); p.lineTo(a, a); p.lineTo(-a, a); p.closePath(); };
  q(frame, S / 2); const hole = new THREE.Path(); q(hole, 1.95); frame.holes.push(hole);
  const ceramic = std({ color: 0x1b2850, roughness: 0.55, metalness: 0.25 });
  mesh(new THREE.ExtrudeGeometry(frame, { depth: 0.34, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4 }), ceramic, g, 0, 0, -0.1);
  mesh(rbox(S, S, 0.2, 0.05), ceramic, g, 0, 0, -0.2);
  mesh(box(3.9, 3.9, 0.02), std({ color: 0x3d5290, metalness: 0.8, roughness: 0.6 }), g, 0, 0, -0.08);

  const tiles = 8, px = 1024, mineX = 5, mineY = 2;
  const draw = (emissive) => canvasTexture(px, px, (x) => {
    const r = seeded(77), T = px / (tiles + 1.4), o = T * 0.7;
    x.fillStyle = emissive ? '#000' : '#22406e'; x.fillRect(0, 0, px, px);
    if (!emissive) for (let i = 0; i < 40; i++) { x.fillStyle = '#c9d8ff'; const p = 34 + i * (px - 68) / 39.4; [[p, 10], [p, px - 28], [10, p], [px - 28, p]].forEach(([a, b]) => x.fillRect(a, b, 15, 18)); }
    const hue = ['#3f7fb8', '#5a62b8', '#2f93a0', '#7a5aa8', '#3c5ea6', '#4aa0b0'];
    for (let i = 0; i < tiles; i++) for (let j = 0; j < tiles; j++) {
      const X = o + i * T, Y = o + j * T, mine = i === mineX && j === mineY, c = hue[Math.floor(r() * hue.length)];
      if (!emissive || mine) { x.fillStyle = mine ? '#ff7fb0' : c; x.globalAlpha = mine ? 1 : 0.75; x.fillRect(X + 3, Y + 3, T - 6, T - 6); x.globalAlpha = 1; }
      for (let k = 0; k < 46; k++) {
        const ro = Math.floor(r() * 12), a = r() * (T - 26), L = 5 + r() * 18, sh = r();
        if (emissive && !mine) continue;
        x.fillStyle = sh < 0.5 ? 'rgba(8,16,44,.55)' : 'rgba(225,238,255,.4)'; x.fillRect(X + 7 + a, Y + 8 + ro * (T - 14) / 12, L, (T - 14) / 12 - 3);
      }
    }
    if (!emissive) { x.strokeStyle = 'rgba(220,232,255,.55)'; x.lineWidth = 3; for (let i = 0; i <= tiles; i++) { x.beginPath(); x.moveTo(o + i * T, o); x.lineTo(o + i * T, o + tiles * T); x.moveTo(o, o + i * T); x.lineTo(o + tiles * T, o + i * T); x.stroke(); } }
  });
  const side = std({ color: 0x6d86c4, metalness: 0.8, roughness: 0.3 });
  const top = new THREE.MeshPhysicalMaterial({ map: draw(false), metalness: 0.75, roughness: 0.3, iridescence: 0.9, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 420], emissiveMap: draw(true), emissive: 0xffffff, emissiveIntensity: 1.0 });
  mesh(box(D, D, 0.16), [side, side, side, side, top, side], g, 0, 0, 0.01);
  const T = D / (tiles + 1.4), at = (n) => -D / 2 + T * 0.7 + (n + 0.5) * T, tx = at(mineX), ty = -at(mineY);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(box(T, T, 0.02)), new THREE.LineBasicMaterial({ color: 0xffd3e4 })); g.add(edge);
  const tile = mesh(box(T * 0.94, T * 0.94, 0.05), [glow(PINK, 1), glow(PINK, 1), glow(PINK, 1), glow(PINK, 1), new THREE.MeshBasicMaterial({ map: top.emissiveMap.clone() }), glow(PINK, 1)], g, tx, ty, 0.12);
  { const u = tile.geometry.attributes.uv, n = tiles + 1.4; for (let i = 16; i < 20; i++) u.setXY(i, (0.7 + mineX + u.getX(i)) / n, 1 - (0.7 + mineY + 1 - u.getY(i)) / n); }
  const h = halo(PINK, 1.7, 0.42, g, tx, ty, 0.3);

  const pads = [], wires = [], n = 17, silver = std({ color: 0xe6ecfb, metalness: 1, roughness: 0.2 });
  const arc = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 1.34, 0.1), V(0, 1.42, 0.3), V(0, 1.65, 0.36), V(0, 1.98, 0.31)]), 14, 0.011, 5);
  for (let e = 0; e < 4; e++) for (let i = 0; i < n; i++) {
    const a = e * Math.PI / 2, x = (i - (n - 1) / 2) * 0.158, c = Math.cos(a), s = Math.sin(a);
    wires.push({ p: [x * c, x * s, 0], r: [0, 0, a] }); pads.push({ p: [x * c - 2.12 * s, x * s + 2.12 * c, 0.3], r: [0, 0, a] });
  }
  instances(arc, silver, wires, g); instances(rbox(0.085, 0.34, 0.03, 0.012, 2), silver, pads, g);
  mesh(new THREE.CircleGeometry(0.09, 24), glow(CYAN, 1), g, -2.3, 2.3, 0.305);
  thread(g, S / 2 + 0.06);
  g.userData.update = (t, u) => { const z = 0.1 + 0.5 * span(u, 0.05, 0.6); tile.position.z = z; edge.position.set(tx, ty, z); h.position.z = z + 0.1; };
  return g;
}

function paperLantern() {
  const g = new THREE.Group(), pts = [], ribs = 15;
  for (let i = 0; i <= 150; i++) {
    const v = i / 150, y = (v - 0.5) * 3.3, body = Math.pow(Math.sin(Math.PI * (0.13 + v * 0.74)), 0.62);
    pts.push(new THREE.Vector2(1.52 * body * (1 - 0.035 * Math.pow(Math.abs(Math.cos(v * ribs * Math.PI)), 6)), y));
  }
  const paper = canvasTexture(1024, 512, (x, w, h) => {
    const r = seeded(6), G = x.createLinearGradient(0, 0, 0, h);
    G.addColorStop(0, '#a8344e'); G.addColorStop(0.3, '#ff9d86'); G.addColorStop(0.62, '#ffd9ac'); G.addColorStop(0.85, '#ff9a86'); G.addColorStop(1, '#a8344e');
    x.fillStyle = G; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '255,240,225' : '150,40,60'},${0.03 + r() * 0.07})`; x.lineWidth = 0.6 + r(); x.beginPath(); const X = r() * w, Y = r() * h, a = r() * 6; x.moveTo(X, Y); x.quadraticCurveTo(X + 14, Y + 6, X + Math.cos(a) * 40, Y + Math.sin(a) * 22); x.stroke(); }
    // one painted blossom, facing the visitor
    [0.25, 0.75].forEach((c) => { x.save(); x.translate(w * c, h * 0.5); x.scale(0.62, 1); for (let k = 0; k < 5; k++) { x.rotate(Math.PI * 2 / 5); x.fillStyle = 'rgba(214,48,100,.86)'; x.beginPath(); x.moveTo(0, -10); x.bezierCurveTo(-46, -46, -34, -104, -9, -100); x.lineTo(0, -88); x.lineTo(9, -100); x.bezierCurveTo(34, -104, 46, -46, 0, -10); x.fill(); } x.fillStyle = '#fff0dc'; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill(); x.restore(); });
    for (let i = 0; i <= ribs; i++) { x.fillStyle = 'rgba(120,24,44,.42)'; x.fillRect(0, i / ribs * h - 2, w, 4); }
  });
  const skin = std({ color: 0x000000, emissiveMap: paper, emissive: 0xffffff, emissiveIntensity: 1.12, roughness: 0.9 });
  const body = mesh(new THREE.LatheGeometry(pts, 72), skin, g);
  const cap = std({ color: 0x141c38, metalness: 0.4, roughness: 0.35 });
  [1, -1].forEach((s) => { mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.24, 48), cap, g, 0, s * 1.72, 0); const t = mesh(new THREE.TorusGeometry(0.62, 0.03, 8, 48), std({ color: PINK, roughness: 0.4 }), g, 0, s * 1.62, 0); t.rotation.x = Math.PI / 2; });
  // tassel
  const tassel = new THREE.Group(); tassel.position.y = -1.85; g.add(tassel);
  mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), cap, tassel, 0, -0.25, 0); mesh(new THREE.SphereGeometry(0.12, 18, 12), std({ color: PINK, roughness: 0.4 }), tassel, 0, -0.55, 0);
  const strands = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.085 * Math.sqrt(i / 26); strands.push({ p: [Math.cos(a) * q, -1.12, Math.sin(a) * q], r: [Math.sin(a) * q * 0.9, 0, -Math.cos(a) * q * 0.9] }); }
  instances(new THREE.CylinderGeometry(0.011, 0.011, 1.1, 4), std({ color: 0xf0588f, roughness: 0.7 }), strands, tassel);
  halo(LAMP, 9, 0.3, g, 0, 0, -0.4); halo(0xff9ab0, 17, 0.12, g, 0, 0, -0.8);
  thread(g, 1.86);
  g.userData.update = (t) => { body.rotation.y = -Math.PI / 2 + Math.sin(t * 0.3) * 0.12; tassel.rotation.z = Math.sin(t * 0.8) * 0.04; };
  return g;
}

export function lantern(low) {
  const g = paperLantern();
  // branches the light catches
  const a = blossomBranch(41, 6.4, low ? 420 : 900); a.position.set(6.3, 3.1, -1.9); a.rotation.set(0, 0.2, Math.PI + 0.1); g.add(a);
  const b = blossomBranch(52, 4.6, low ? 260 : 520); b.position.set(5.6, -2.6, -0.8); b.rotation.set(0.2, 0.1, Math.PI - 0.34); g.add(b);
  return g;
}

// Four lanterns for the four people who wrote about him.
export function fourLanterns() {
  const g = new THREE.Group(), one = paperLantern();
  const all = [[-0.55, 0.9, 0.6, 0.86], [1.75, 2.0, -1.6, 0.66], [1.55, -1.45, 0.5, 0.52], [-0.75, -2.7, -1.2, 0.46]].map(([x, y, z, s], i) => {
    const l = i ? one.clone() : one; l.position.set(x, y, z); l.scale.setScalar(s); g.add(l); return l;
  });
  g.userData.update = (t) => all.forEach((l, i) => { l.rotation.z = Math.sin(t * 0.5 + i * 2.1) * 0.025; l.rotation.y = Math.sin(t * 0.3 + i) * 0.14; });
  return g;
}

// Eleven stars joined into a blossom, one for each achievement.
export function constellation(time) {
  const g = new THREE.Group(), stars = [], tip = [], dip = [], r = seeded(64);
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + k * Math.PI * 2 / 5, b = a + Math.PI / 5;
    tip.push(V(Math.cos(a) * 3.3, Math.sin(a) * 3.3, (r() - 0.5) * 1.6)); dip.push(V(Math.cos(b) * 1.55, Math.sin(b) * 1.55, (r() - 0.5) * 1.2));
  }
  const heart = V(0, 0, 0.2);
  const join = (p, q, bend, color, phase) => {
    const m = p.clone().lerp(q, 0.5); m.addScaledVector(m.clone().normalize(), bend);
    g.add(lightPath(new THREE.CatmullRomCurve3([p, m, q]), { color, base: 0.34, speed: 0.16, count: 1, radius: 0.014, phase }, time));
  };
  for (let k = 0; k < 5; k++) { join(dip[(k + 4) % 5], tip[k], 0.62, PINK, k * 0.2); join(tip[k], dip[k], 0.62, PINK, k * 0.2 + 0.1); join(heart, dip[k], 0, 0x9fc4ff, k * 0.13); }
  [heart, ...tip, ...dip].forEach((p, i) => {
    const big = i === 0 ? 1.5 : i < 6 ? 1.15 : 0.8;
    mesh(new THREE.SphereGeometry(0.062 * big, 16, 12), glow(0xffffff, 2.2), g, p.x, p.y, p.z);
    stars.push([halo(i % 3 === 1 ? CYAN : 0xffc4da, 1.5 * big, 0.6, g, p.x, p.y, p.z), 1.5 * big]);
  });
  g.userData.update = (t, u) => { g.rotation.z = -0.12 + u * 0.24; stars.forEach(([s, k], i) => s.scale.setScalar(k * (0.86 + 0.2 * Math.sin(t * (0.7 + i * 0.07) + i * 1.9)))); };
  return g;
}

export const buildWorks = (time) => ({ phone: phone(), router: router(time), gpu: gpu(), table: table(), chip: chip() });
