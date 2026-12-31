// Three more objects: the short films, the wall of looks, the beetle drawer.
import * as THREE from 'three';
import { seeded, std, glow, mesh, box, rbox, canvasTexture, pill, instances, span, PINK, CYAN } from './kit.js';
import { thread } from './works.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// One quad per tile of a picture atlas, all in one draw call.
function atlasTiles(count, cols, rows, w, h, map) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(w, h)), off = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { off[i * 2] = (i % cols) / cols; off[i * 2 + 1] = 1 - (Math.floor(i / cols) + 1) / rows; }
  g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 2));
  const m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(0.72) });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 off;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = uv * vec2(${(1 / cols).toFixed(6)}, ${(1 / rows).toFixed(6)}) + off;`);
  };
  const t = new THREE.InstancedMesh(g, m, count); t.frustumCulled = false;
  return t;
}

// 25 short films. The two that passed a million views stand in the middle, the other 23 circle them.
function film() {
  const g = new THREE.Group(), r = seeded(12), N = 25, tw = 144, th = 256;
  const atlas = canvasTexture(tw * 5, th * 5, (x) => {
    const skies = [['#173a8c', '#f07aa6'], ['#0d2a5e', '#38b6d8'], ['#3a1d6e', '#ff9d86'], ['#0a3b55', '#8ff0d2'], ['#241a5c', '#5f8bff'], ['#5a1746', '#ffb27a']];
    for (let i = 0; i < N; i++) {
      x.save(); x.translate((i % 5) * tw, Math.floor(i / 5) * th); x.beginPath(); x.rect(0, 0, tw, th); x.clip();
      const s = skies[i % 6], G = x.createLinearGradient(0, 0, 0, th); G.addColorStop(0, s[0]); G.addColorStop(1, s[1]); x.fillStyle = G; x.fillRect(0, 0, tw, th);
      x.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 9; k++) x.fillRect(r() * tw, r() * 90, 2, 2);
      x.beginPath(); x.arc(24 + r() * 96, 44 + r() * 26, 9 + r() * 12, 0, 7); x.fill();
      // block town, then a block hero, sometimes with a giant behind
      x.fillStyle = 'rgba(8,14,44,.72)'; for (let X = -4; X < tw;) { const w = 16 + r() * 20, h = 30 + r() * 52; x.fillRect(X, 196 - h, w, h); X += w + 3; }
      if (i % 3 === 0) { x.fillStyle = 'rgba(6,10,34,.9)'; x.fillRect(42, 84, 60, 112); x.fillRect(54, 58, 36, 30); x.fillStyle = '#ff7fb0'; x.fillRect(61, 70, 7, 5); x.fillRect(77, 70, 7, 5); }
      x.fillStyle = '#0c1438'; x.fillRect(0, 196, tw, 60);
      const X = 48 + r() * 30, shirt = ['#59d8ff', '#ff7fb0', '#ffd08a', '#8ff0d2', '#ffffff'][i % 5];
      x.fillStyle = shirt; x.fillRect(X, 164, 24, 26); x.fillRect(X - 9, 164, 8, 24); x.fillRect(X + 25, 164, 8, 24);
      x.fillStyle = '#f2c49a'; x.fillRect(X + 4, 145, 17, 17); x.fillStyle = '#2a1a2e'; x.fillRect(X + 3, 141, 19, 7); x.fillStyle = '#24366e'; x.fillRect(X, 191, 11, 22); x.fillRect(X + 13, 191, 11, 22);
      pill(x, 30, 226, 84, 9, 4, 'rgba(255,255,255,.9)'); pill(x, 46, 240, 52, 7, 3, 'rgba(255,255,255,.55)');
      x.restore();
    }
  });
  const w = 0.72, h = 1.28, spin = new THREE.Group(); spin.rotation.set(0.3, 0, -0.14); g.add(spin);
  const faces = atlasTiles(N, 5, 5, w, h, atlas), shells = new THREE.InstancedMesh(rbox(w + 0.07, h + 0.07, 0.07, 0.03, 3), std({ color: 0x2b3b78, metalness: 0.7, roughness: 0.3 }), N);
  shells.frustumCulled = false; spin.add(shells, faces);
  const holder = new THREE.Object3D(), front = new THREE.Object3D();
  const put = (i, p, ry, s) => {
    holder.position.copy(p); holder.rotation.set(0, ry, 0); holder.scale.setScalar(s); holder.updateMatrix(); shells.setMatrixAt(i, holder.matrix);
    front.position.set(Math.sin(ry) * 0.04 * s + p.x, p.y, Math.cos(ry) * 0.04 * s + p.z); front.rotation.set(0, ry, 0); front.scale.setScalar(s); front.updateMatrix(); faces.setMatrixAt(i, front.matrix);
  };
  const big = [[V(-0.88, 1.05, 0.2), 0.18], [V(0.94, 0.62, -0.1), -0.16]];
  big.forEach(([p, ry]) => {
    const f = new THREE.Group(); f.position.copy(p); f.rotation.y = ry; spin.add(f);
    const e = 2.05, W = w * e + 0.17, H = h * e + 0.17;
    [[W, 0.04, 0, H / 2], [W, 0.04, 0, -H / 2], [0.04, H, W / 2, 0], [0.04, H, -W / 2, 0]].forEach(([a, b, X, Y]) => { mesh(box(a, b, 0.09), glow(PINK, 1.35), f, X, Y, 0).castShadow = false; });
    const tri = new THREE.Shape(); tri.moveTo(-0.13, -0.17); tri.lineTo(0.2, 0); tri.lineTo(-0.13, 0.17); mesh(new THREE.ShapeGeometry(tri), glow(0xffffff, 1.25), f, 0, 0.02, 0.13);
    mesh(new THREE.TorusGeometry(0.34, 0.02, 8, 40), glow(0xffffff, 1.1), f, 0, 0.02, 0.13);
  });
  thread(g, 3.05);
  g.userData.update = (t, u) => {
    const open = 0.55 + 0.45 * span(u, 0, 0.6);
    big.forEach(([p, ry], i) => put(i, p, ry, 2.05));
    for (let i = 2; i < N; i++) {
      const k = i - 2, a = k / 23 * Math.PI * 2 + t * 0.07 + u * 0.9;
      put(i, V(Math.sin(a) * 3.75 * open, -0.75 + Math.sin(k * 2.4) * 0.14, Math.cos(a) * 3.1 * open), a, 0.82);
    }
    shells.instanceMatrix.needsUpdate = faces.instanceMatrix.needsUpdate = true;
  };
  return g;
}

// The same small to-do app, one hundred times, each tile in another look.
function looks() {
  const g = new THREE.Group(), N = 100, T = 128;
  const atlas = canvasTexture(T * 10, T * 10, (x) => {
    const r = seeded(90), pals = [['#f2f5ff', '#1c4fd8', '#ff5d8f'], ['#0d1b2a', '#59d8ff', '#ffffff'], ['#c8324f', '#ffe3ec', '#2a0d1c'], ['#0f5c4e', '#d9ffee', '#ffc857'], ['#ffd1e1', '#7a1f4d', '#1c3faa'], ['#25306e', '#ffb3cf', '#9ff0d8'], ['#dff3ff', '#0b5c86', '#ff8a5c'], ['#101010', '#7dff9a', '#e8ffe8'], ['#e4572e', '#fff2ec', '#17223b'], ['#cfe8d8', '#23573f', '#d6336c'], ['#7a4fd0', '#f1eaff', '#ffd166'], ['#ffffff', '#111827', '#0ea5a0']];
    for (let i = 0; i < N; i++) {
      const [bg, ink, hot] = pals[(i * 7 + Math.floor(i / 12)) % 12], style = i % 5; x.save(); x.translate((i % 10) * T, Math.floor(i / 10) * T); x.beginPath(); x.rect(0, 0, T, T); x.clip();
      x.fillStyle = bg; x.fillRect(0, 0, T, T); x.fillStyle = ink; x.strokeStyle = ink;
      if (style === 0) { x.fillRect(0, 0, T, 30); x.fillStyle = bg; x.fillRect(12, 11, 54, 9); }
      if (style === 1) { x.beginPath(); x.arc(100, 26, 13, 0, 7); x.fillStyle = hot; x.fill(); x.fillStyle = ink; x.fillRect(12, 16, 58, 12); }
      if (style === 2) { x.globalAlpha = 0.25; for (let k = 8; k < T; k += 14) x.fillRect(0, k, T, 1.5); x.globalAlpha = 1; x.fillRect(12, 13, 72, 11); }
      if (style === 3) { x.lineWidth = 4; x.strokeRect(7, 7, T - 14, T - 14); x.fillRect(18, 18, 48, 10); }
      if (style === 4) { x.fillRect(0, 0, 28, T); x.fillStyle = hot; x.beginPath(); x.arc(14, 18, 6, 0, 7); x.fill(); x.fillStyle = ink; x.fillRect(38, 14, 52, 11); }
      const L = style === 4 ? 40 : 16, done = Math.floor(r() * 4);
      for (let k = 0; k < 4; k++) { const y = 46 + k * 18; x.fillStyle = k === done ? hot : ink; if (i % 2) { x.beginPath(); x.arc(L + 5, y + 5, 5, 0, 7); x.fill(); } else x.fillRect(L, y, 10, 10); x.globalAlpha = k === done ? 0.45 : 0.85; x.fillStyle = ink; x.fillRect(L + 18, y + 2, 28 + r() * 40, 6); x.globalAlpha = 1; }
      x.restore();
    }
  });
  const s = 0.47, gap = 0.54, back = new THREE.InstancedMesh(rbox(s + 0.03, s + 0.03, 0.06, 0.02, 2), std({ color: 0x31437f, metalness: 0.6, roughness: 0.35 }), N), face = atlasTiles(N, 10, 10, s, s, atlas);
  back.frustumCulled = false; g.add(back, face);
  const o = new THREE.Object3D(), f = V(0, 0, 0);
  thread(g, 2.95);
  g.userData.update = (t, u) => {
    const e = 1 - span(u, 0, 0.55);
    for (let i = 0; i < N; i++) {
      const c = i % 10 - 4.5, q = 4.5 - Math.floor(i / 10), wave = Math.sin(c * 0.55 + q * 0.4 + t * 0.6 + u * 2) * 0.24;
      o.position.set(c * gap, q * gap, wave + 0.035 * c * c - e * Math.abs(c + q) * 0.18);
      o.rotation.set(Math.cos(q * 0.5 + t * 0.5) * 0.09, -c * 0.07 + e * 0.5 * Math.sin(i * 1.7), 0); o.updateMatrix(); back.setMatrixAt(i, o.matrix);
      f.set(0, 0, 0.034).applyEuler(o.rotation); o.position.add(f); o.updateMatrix(); face.setMatrixAt(i, o.matrix);
    }
    back.instanceMatrix.needsUpdate = face.instanceMatrix.needsUpdate = true;
  };
  return g;
}

// A museum drawer. Horns are forks, the pin is stars, grooves are years.
function beetle(color, horns, starred) {
  const g = new THREE.Group();
  const shell = new THREE.MeshPhysicalMaterial({ color, metalness: 0.65, roughness: 0.22, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 480], clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const dark = std({ color: 0x141b36, metalness: 0.5, roughness: 0.35 });
  const half = new THREE.SphereGeometry(1, 40, 24, 0, Math.PI);          // front half only, the back lies on the board
  [-1, 1].forEach((d) => {                                                // two wing cases
    const w = mesh(half, shell, g, d * 0.38, -0.55, 0.05); w.scale.set(0.5, 1.12, 0.46); w.rotation.z = d * 0.07;
    for (let k = 0; k < 3; k++) { const c = new THREE.EllipseCurve(0, 0, 1.0 - k * 0.12, 0.42, -Math.PI * 0.42, Math.PI * 0.42); const pts = c.getPoints(24).map((p) => V((k - 1) * 0.17 * Math.cos(Math.atan2(p.y, p.x)) ** 0.5, p.y * 2.1, 0.43 - Math.abs(k - 1) * 0.045 - Math.pow(p.y * 2.1, 2) * 0.27)); const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 5), dark, g, d * 0.38, -0.55, 0.06); t.rotation.z = d * 0.07; }
  });
  const chest = mesh(half, shell, g, 0, 0.62, 0.05); chest.scale.set(0.74, 0.42, 0.42);
  const head = mesh(half, dark, g, 0, 1.08, 0.04); head.scale.set(0.36, 0.27, 0.28);
  [-1, 1].forEach((d) => mesh(new THREE.SphereGeometry(0.065, 14, 10), glow(CYAN, 0.9), g, d * 0.27, 1.14, 0.2));
  if (horns) {
    const horn = (pts, r) => { const c = new THREE.CatmullRomCurve3(pts), q = new THREE.TubeGeometry(c, 24, r, 10), p = q.attributes.position, a = V(), v = V(); for (let i = 0; i <= 24; i++) { c.getPointAt(i / 24, a); for (let j = 0; j <= 10; j++) { const k = i * 11 + j; v.fromBufferAttribute(p, k).sub(a).multiplyScalar(1 - 0.75 * i / 24).add(a); p.setXYZ(k, v.x, v.y, v.z); } } q.computeVertexNormals(); mesh(q, shell, g); };
    horn([V(0, 1.2, 0.2), V(0, 1.7, 0.36), V(0, 2.15, 0.28), V(0, 2.45, 0.02)], 0.12);
    [-1, 1].forEach((d) => { horn([V(0, 1.95, 0.34), V(d * 0.2, 2.25, 0.32), V(d * 0.42, 2.38, 0.2)], 0.06); horn([V(d * 0.42, 0.88, 0.2), V(d * 0.66, 1.22, 0.3), V(d * 0.56, 1.55, 0.2)], 0.075); });
  }
  [-1, 1].forEach((d) => [[0.7, 0.62, 0.55, 0.75], [0.75, 0.05, 0.6, 0.12], [0.72, -0.5, 0.55, -0.72]].forEach(([x, y, dx, dy]) => {
    const c = new THREE.CatmullRomCurve3([V(d * x * 0.7, y, 0.08), V(d * (x + dx * 0.45), y + dy * 0.35, 0.3), V(d * (x + dx * 0.8), y + dy * 0.9, 0.1), V(d * (x + dx * 1.05), y + dy * 1.35, 0.03)]);
    mesh(new THREE.TubeGeometry(c, 20, 0.05, 7), dark, g);
  }));
  const pin = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 8), std({ color: 0xdfe6fb, metalness: 1, roughness: 0.2 }), g, 0.3, 0.1, 0.75); pin.rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.11, 20, 14), starred ? glow(PINK, 1.3) : std({ color: 0xbfd0ff, roughness: 0.3 }), g, 0.3, 0.1, 1.2);
  return g;
}
function drawer() {
  const g = new THREE.Group(), W = 5.4, H = 5.5;
  mesh(rbox(W, H, 0.16, 0.05), std({ color: 0x22408a, roughness: 0.95 }), g, 0, 0, -0.1);
  const rail = std({ color: 0x54336b, roughness: 0.45, metalness: 0.15 });
  [[W + 0.3, 0.3, 0, H / 2], [W + 0.3, 0.3, 0, -H / 2], [0.3, H + 0.3, W / 2, 0], [0.3, H + 0.3, -W / 2, 0]].forEach(([a, b, x, y]) => mesh(rbox(a, b, 0.62, 0.05), rail, g, x, y, 0.1));
  const label = (x, y, w) => { const l = mesh(box(w, 0.4, 0.02), std({ color: 0xdfe8ff, roughness: 0.9 }), g, x, y, 0.0); [[0.62, 0.07], [0.4, -0.07]].forEach(([k, dy]) => { mesh(box(w * k, 0.045, 0.012), glow(0x3a4f92, 1), l, -w * (0.82 - k) / 2 + 0.02, dy, 0.012); }); };
  const items = [[beetle(0x3fb0e8, true, true), -0.75, 0.25, 1.05], [beetle(0xe0568f, false, false), 1.72, 1.35, 0.62], [beetle(0x43c7a0, false, true), 1.72, -1.05, 0.62]];
  items.forEach(([b, x, y, s]) => { b.position.set(x, y, 0.02); b.scale.setScalar(s); g.add(b); });
  label(-0.75, -2.1, 1.7); label(1.72, 0.35, 1.05); label(1.72, -2.1, 1.05);
  thread(g, H / 2 + 0.2);
  g.userData.update = (t, u) => items.forEach(([b], i) => { const land = span(u, i * 0.12, 0.3 + i * 0.12); b.position.z = 0.02 + (1 - land) * 2.2; b.rotation.z = (1 - land) * 0.5 + Math.sin(t * 0.7 + i) * 0.012; });
  return g;
}

export const buildProjects = () => ({ film: film(), looks: looks(), drawer: drawer() });
