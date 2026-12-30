// The desk by the open window, and the blossom branches.
import * as THREE from 'three';
import { seeded, std, glow, mesh, box, rbox, canvasTexture, pill, instances, halo, lightPath, PINK, CYAN, LAMP } from './kit.js';

export function blossomBranch(seed, length, flowers) {
  const r = seeded(seed), g = new THREE.Group(), spots = [];
  const bark = std({ color: 0x35232c, roughness: 0.9 });
  const grow = (from, dir, len, rad, depth) => {
    const pts = [from.clone()], d = dir.clone(), p = from.clone();
    for (let i = 0; i < 5; i++) {
      d.add(new THREE.Vector3(r() - 0.5, r() - 0.42, r() - 0.5).multiplyScalar(0.5)).normalize();
      p.addScaledVector(d, len / 5); pts.push(p.clone());
    }
    const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, 14, rad, 6);
    const pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= 14; i++) {              // taper toward the tip
      curve.getPointAt(i / 14, c);
      for (let j = 0; j <= 6; j++) { const k = i * 7 + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(1 - 0.7 * i / 14).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
    }
    mesh(geo, bark, g);
    if (depth < 2) for (let i = 0; i < (depth ? 3 : 6); i++) {
      const t = 0.22 + r() * 0.72, side = new THREE.Vector3(r() - 0.5, r() * 0.7 - 0.25, r() - 0.5).normalize();
      grow(curve.getPointAt(t), dir.clone().multiplyScalar(0.55).add(side).normalize(), len * (0.3 + r() * 0.22), rad * 0.42, depth + 1);
    }
    if (depth > 0) for (let i = 0; i < 40; i++) spots.push(curve.getPointAt(Math.pow(r(), 0.6)));
  };
  grow(new THREE.Vector3(), new THREE.Vector3(1, 0.05, 0).normalize(), length, length * 0.02, 0);

  // five petals and a dark heart
  const P = [], I = [], C = [];
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2, b = P.length / 3;
    const pt = (rad, ang, z) => P.push(Math.cos(a + ang) * rad, Math.sin(a + ang) * rad, z);
    [[0.05, 0, 0], [0.34, 0.42, 0.07], [0.62, 0.53, 0.17], [0.86, 0.42, 0.27], [1, 0.2, 0.33], [0.9, 0, 0.28]].forEach(([rad, ang, z], i) => { pt(rad, -ang, z); if (i && i < 5) pt(rad, ang, z); });
    I.push(b, b + 1, b + 2); for (let i = 1; i < 7; i += 2) I.push(b + i, b + i + 2, b + i + 1, b + i + 1, b + i + 2, b + i + 3); I.push(b + 7, b + 9, b + 8);
    [0, 0.35, 0.35, 0.65, 0.65, 0.85, 0.85, 1, 1, 1].forEach((q) => C.push(0.7 + 0.3 * Math.min(1, q * 2), 0.06 + 0.6 * q, 0.2 + 0.58 * q));
  }
  const f = new THREE.BufferGeometry();
  f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  f.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  f.setIndex(I); f.computeVertexNormals();
  const list = [];
  for (let i = 0; i < flowers; i++) {
    const s = spots[Math.floor(r() * spots.length)], j = () => (r() - 0.5) * length * 0.05;
    list.push({ p: [s.x + j(), s.y + j(), s.z + j()], r: [r() * 6, r() * 6, r() * 6], s: length * (0.013 + r() * 0.014) });
  }
  const m = instances(f, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75, emissive: 0x8a3458, emissiveIntensity: 0.6 }), list, g);
  m.castShadow = false;
  return g;
}

function editorScreen() {
  return canvasTexture(1024, 640, (x, w, h) => {
    x.fillStyle = '#0b1530'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#101d40'; x.fillRect(0, 0, 190, h);
    const r = seeded(8), tone = ['#59d8ff', '#8fb4ff', '#dfe8ff', '#7df0d0', '#5b6fa8'];
    for (let i = 0; i < 13; i++) pill(x, 26 + (i % 4 ? 16 : 0), 40 + i * 40, 60 + r() * 70, 10, 5, i === 4 ? '#ff7fb0' : '#3b4f86');
    for (let i = 0; i < 17; i++) {
      let X = 236 + [0, 1, 1, 2, 2, 3, 2, 1, 0, 0, 1, 2, 2, 3, 2, 1, 0][i] * 34;
      const Y = 40 + i * 33;
      if (i === 8) continue;
      for (let k = 0; k < 2 + r() * 4; k++) { const L = 34 + r() * 120; if (X + L > w - 60) break; pill(x, X, Y, L, 12, 6, tone[Math.floor(r() * 5)]); X += L + 14; }
    }
    x.fillStyle = 'rgba(255,127,176,.16)'; x.fillRect(200, 296, w - 200, 34);
    x.fillStyle = '#ff7fb0'; x.fillRect(200, 296, 5, 34);
  });
}

// Generic picture-book app, drawn here, no real product on it.
export function storyScreen(night) {
  return canvasTexture(420, 900, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, night ? '#0e2a5c' : '#10324f'); g.addColorStop(1, '#0a1430');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.save(); x.beginPath(); x.roundRect(26, 96, w - 52, 400, 30); x.clip();
    const s = x.createLinearGradient(0, 96, 0, 496);
    s.addColorStop(0, night ? '#16357c' : '#0f6d86'); s.addColorStop(1, night ? '#d9608f' : '#ffc3a0');
    x.fillStyle = s; x.fillRect(0, 96, w, 400);
    x.fillStyle = '#fff3dc'; x.beginPath(); x.arc(w * 0.66, 216, 54, 0, 7); x.fill();
    const hill = (y, a, c, p) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, 520); for (let X = 0; X <= w; X += 8) x.lineTo(X, y + Math.sin(X / 62 + p) * a); x.lineTo(w, 520); x.fill(); };
    hill(380, 26, night ? '#7a3a86' : '#2a8c8c', 1); hill(424, 20, night ? '#3a2a6e' : '#17606e', 3); hill(462, 12, '#12204e', 5);
    x.fillStyle = '#ffd9a0'; x.fillRect(112, 400, 9, 12); x.fillRect(126, 400, 9, 12);
    x.restore();
    pill(x, 26, 34, 150, 26, 13, '#eaf1ff'); x.fillStyle = '#ff7fb0'; x.beginPath(); x.arc(w - 48, 47, 18, 0, 7); x.fill();
    pill(x, 26, 526, 250, 22, 11, '#eaf1ff'); pill(x, 26, 562, 170, 14, 7, '#7d92c9');
    pill(x, 26, 604, w - 52, 10, 5, '#25407e'); pill(x, 26, 604, 210, 10, 5, '#ff7fb0');
    [['#59d8ff', '#1b5fa8'], ['#ffb3cf', '#a83a6c'], ['#9ff0d8', '#1d7a74']].forEach(([a, b], i) => {
      const X = 26 + i * 128; pill(x, X, 652, 112, 158, 18, b);
      x.fillStyle = a; x.beginPath(); x.arc(X + 56, 712, 28, 0, 7); x.fill(); pill(x, X + 18, 766, 76, 12, 6, 'rgba(255,255,255,.75)');
    });
    pill(x, w / 2 - 60, h - 26, 120, 8, 4, '#eaf1ff');
  });
}

export function phoneBody(screen, frameColor) {
  const g = new THREE.Group();
  mesh(rbox(0.82, 1.66, 0.09, 0.04, 5), std({ color: frameColor, metalness: 0.9, roughness: 0.28 }), g);
  const face = mesh(new THREE.PlaneGeometry(0.76, 1.6), new THREE.MeshBasicMaterial({ map: screen }), g, 0, 0, 0.047);
  face.castShadow = false;
  return g;
}

export function buildRoom(time) {
  const room = new THREE.Group(), r = seeded(3);
  const woodMap = canvasTexture(1024, 512, (x, w, h) => {
    x.fillStyle = '#6e4a3a'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = r() * h, p = r() * 6, a = 1 + r() * 5;
      x.strokeStyle = r() < 0.6 ? `rgba(38,18,16,${0.04 + r() * 0.13})` : `rgba(196,140,112,${0.03 + r() * 0.1})`;
      x.lineWidth = 0.6 + r() * 2.8; x.beginPath();
      for (let X = 0; X <= w; X += 24) x.lineTo(X, y + Math.sin(X / 170 + p) * a);
      x.stroke();
    }
  });
  const wood = std({ map: woodMap, roughness: 0.5 });
  const wall = std({ color: 0x34477e, roughness: 0.95 });
  const frame = std({ color: 0xc9d4f2, roughness: 0.55 });
  const metal = std({ color: 0x232a3d, metalness: 0.8, roughness: 0.35 });
  const alu = std({ color: 0xd5ddec, metalness: 1, roughness: 0.27 });

  // wall with an opening
  const W = { x0: -1.9, x1: 4.9, y0: 0.95, y1: 6.7, z: -3.7 };
  const piece = (x0, x1, y0, y1) => mesh(box(x1 - x0, y1 - y0, 0.4), wall, room, (x0 + x1) / 2, (y0 + y1) / 2, W.z);
  piece(-26, W.x0, -40, 16); piece(W.x1, 20, -40, 16); piece(W.x0, W.x1, -40, W.y0); piece(W.x0, W.x1, W.y1, 16);
  const cx = (W.x0 + W.x1) / 2, cy = (W.y0 + W.y1) / 2, fw = W.x1 - W.x0, fh = W.y1 - W.y0;
  [[fw + 0.4, 0.2, cx, W.y1], [0.2, fh, W.x0, cy], [0.2, fh, W.x1, cy]].forEach(([a, b, x, y]) => mesh(box(a, b, 0.6), frame, room, x, y, W.z));
  mesh(rbox(fw + 0.9, 0.14, 1.0, 0.04), frame, room, cx, W.y0, W.z + 0.25);
  // two casements swung open to the night
  [[W.x0 + 0.1, 1], [W.x1 - 0.1, -1]].forEach(([x, dir]) => {
    const s = new THREE.Group(); s.position.set(x, cy, W.z - 0.25); s.rotation.y = dir * 1.92; room.add(s);
    const w = fw / 2 - 0.1, h = fh - 0.25, c = dir * w / 2;
    [[w, 0.14, c, h / 2], [w, 0.14, c, -h / 2], [w, 0.08, c, h * 0.16], [w, 0.08, c, -h * 0.17], [0.14, h, dir * 0.07, 0], [0.14, h, dir * w, 0], [0.08, h, c, 0]]
      .forEach(([a, b, X, Y]) => mesh(box(a, b, 0.1), frame, s, X, Y));
  });
  // linen curtains
  const cloth = std({ color: 0x8ea6e0, roughness: 1, side: THREE.DoubleSide });
  [[W.x0 - 0.55, 1.5], [W.x1 + 0.5, 1.3]].forEach(([x, w]) => {
    const g = new THREE.PlaneGeometry(w, fh + 1.5, 60, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i) / fh;
      p.setZ(i, Math.sin(u * 13 + v) * 0.11 * (1.1 - v * 0.5) + Math.sin(u * 31) * 0.02);
      p.setX(i, u * (1 - 0.16 * Math.exp(-Math.pow((v + 0.2) * 4, 2))));
    }
    g.computeVertexNormals(); mesh(g, cloth, room, x, cy + 0.2, W.z + 0.5);
  });
  const rod = mesh(new THREE.CylinderGeometry(0.045, 0.045, fw + 3.4, 12), metal, room, cx, W.y1 + 0.85, W.z + 0.5); rod.rotation.z = Math.PI / 2;

  // desk
  mesh(rbox(15, 0.32, 5.4, 0.08, 4), wood, room, 0.6, -0.16, -0.7);
  [-6.4, 7.6].forEach((x) => mesh(box(0.3, 7, 4.4), metal, room, x, -3.8, -0.7));

  // laptop
  const lap = new THREE.Group(); lap.position.set(0.12, 0, -0.42); lap.rotation.y = 0.24; room.add(lap);
  mesh(rbox(3.3, 0.13, 2.2, 0.055, 4), alu, lap, 0, 0.075, 0);
  mesh(box(2.96, 0.01, 1.1), std({ color: 0x10162a, roughness: 0.6 }), lap, 0, 0.142, -0.4);
  const keys = [];
  for (let row = 0; row < 5; row++) for (let k = 0; k < 14; k++) {
    if (row === 4 && k > 4 && k < 9) continue;
    keys.push({ p: [-1.36 + k * 0.209, 0.155, -0.83 + row * 0.205] });
  }
  keys.push({ p: [0.0, 0.155, -0.01], s: [4.7, 1, 1] });
  instances(rbox(0.172, 0.03, 0.17, 0.014, 2), std({ color: 0x1b2440, roughness: 0.5, emissive: 0x1c5a80, emissiveIntensity: 0.35 }), keys, lap);
  mesh(rbox(1.2, 0.006, 0.72, 0.003, 1), std({ color: 0xaab4c8, metalness: 1, roughness: 0.3 }), lap, 0, 0.142, 0.62);
  const lid = new THREE.Group(); lid.position.set(0, 0.14, -1.08); lid.rotation.x = -0.27; lap.add(lid);
  mesh(rbox(3.3, 2.16, 0.055, 0.025, 4), alu, lid, 0, 1.08, -0.03);
  mesh(new THREE.PlaneGeometry(3.22, 2.08), std({ color: 0x04060c, roughness: 0.25 }), lid, 0, 1.08, 0.001);
  mesh(new THREE.PlaneGeometry(3.06, 1.9), new THREE.MeshBasicMaterial({ map: editorScreen() }), lid, 0, 1.09, 0.004).castShadow = false;

  // small computer
  const mini = new THREE.Group(); mini.position.set(2.3, 0, -1.6); mini.rotation.y = -0.12; room.add(mini);
  mesh(rbox(1.25, 0.5, 1.25, 0.16, 6), alu, mini, 0, 0.29, 0);
  mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 40), metal, mini, 0, 0.03, 0);
  mesh(new THREE.CircleGeometry(0.022, 16), glow(CYAN, 2.5), mini, 0.42, 0.26, 0.628);
  halo(CYAN, 0.35, 0.7, mini, 0.42, 0.26, 0.66);
  [-0.4, -0.26].forEach((x) => mesh(rbox(0.08, 0.035, 0.02, 0.009, 2), std({ color: 0x05070d }), mini, x, 0.26, 0.622));

  // two phones on stands
  [[3.45, -1.0, 0x2b3350, true, -0.2], [4.62, -0.85, 0x3c5a66, false, -0.34]].forEach(([x, z, c, night, ry]) => {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; room.add(s);
    mesh(rbox(0.86, 0.06, 0.8, 0.03), metal, s, 0, 0.03, 0);
    const arm = mesh(rbox(0.26, 0.95, 0.06, 0.02), metal, s, 0, 0.5, -0.2); arm.rotation.x = -0.28;
    mesh(rbox(0.6, 0.09, 0.16, 0.03), metal, s, 0, 0.13, 0.17);
    const p = phoneBody(storyScreen(night), c); p.position.set(0, 0.96, -0.06); p.rotation.x = -0.28; s.add(p);
  });

  // cables with light running to the phones
  [[[1.45, 0.06, -0.55], [1.9, 0.05, -0.3], [2.7, 0.05, -0.45], [3.4, 0.1, -1.0]], [[2.7, 0.08, -1.7], [3.4, 0.05, -1.9], [4.2, 0.05, -1.6], [4.6, 0.1, -1.0]]]
    .forEach((pts, i) => room.add(lightPath(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), { color: CYAN, base: 0.1, speed: 0.22, count: 1, radius: 0.024, phase: i * 0.4 }, time)));

  // mug, notebook, pencil
  const mug = new THREE.Group(); mug.position.set(2.35, 0, 0.75); mug.rotation.y = -0.5; room.add(mug);
  const glaze = std({ color: 0xe9eefc, roughness: 0.3 });
  const cup = [[0, 0], [0.27, 0], [0.31, 0.05], [0.33, 0.64], [0.3, 0.64], [0.28, 0.1], [0, 0.1]].map((p) => new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(cup, 40), glaze, mug);
  mesh(new THREE.CylinderGeometry(0.332, 0.329, 0.1, 40, 1, true), std({ color: PINK, roughness: 0.4 }), mug, 0, 0.5, 0);
  const tea = mesh(new THREE.CircleGeometry(0.295, 32), std({ color: 0x5a2c1c, roughness: 0.12 }), mug, 0, 0.55, 0); tea.rotation.x = -Math.PI / 2;
  const ear = mesh(new THREE.TorusGeometry(0.17, 0.042, 10, 28), glaze, mug, 0.36, 0.34, 0);
  ear.scale.y = 1.15;
  const book = new THREE.Group(); book.position.set(3.75, 0, 0.72); book.rotation.y = -0.3; room.add(book);
  mesh(rbox(1.35, 0.12, 1.8, 0.03), std({ color: 0x27407e, roughness: 0.7 }), book, 0, 0.06, 0);
  mesh(box(1.27, 0.09, 1.74), std({ color: 0xdfe6fa, roughness: 0.9 }), book, 0.05, 0.062, 0);
  mesh(box(0.05, 0.004, 1.8), std({ color: PINK, roughness: 0.5 }), book, 0.42, 0.123, 0);
  const pencil = mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.4, 6), std({ color: 0x59d8ff, roughness: 0.4 }), book, -0.1, 0.155, 0.1); pencil.rotation.set(Math.PI / 2, 0, 0.5);

  // lamp, on the right, leaning in
  const lamp = new THREE.Group(); lamp.position.set(5.75, 0, -1.6); room.add(lamp);
  mesh(new THREE.CylinderGeometry(0.5, 0.54, 0.1, 40), metal, lamp, 0, 0.05, 0);
  const rodTo = (a, b) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = mesh(new THREE.CylinderGeometry(0.04, 0.04, A.distanceTo(B), 10), metal, lamp);
    m.position.copy(A).lerp(B, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  };
  rodTo([0, 0.1, 0], [0.35, 1.9, 0]); rodTo([0.35, 1.9, 0], [-0.7, 3.25, 0.35]);
  mesh(new THREE.SphereGeometry(0.085, 16, 12), metal, lamp, 0.35, 1.9, 0);
  const head = new THREE.Group(); head.position.set(-0.85, 3.2, 0.4); head.rotation.set(0.2, 0, -0.5); lamp.add(head);
  const shade = [[0.1, 0.42], [0.16, 0.4], [0.24, 0.2], [0.52, -0.22], [0.5, -0.22], [0.2, 0.18]].map((p) => new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(shade, 40), std({ color: PINK, roughness: 0.42, side: THREE.DoubleSide }), head).castShadow = false;
  mesh(new THREE.SphereGeometry(0.17, 20, 14), glow(0xffd9b0, 2.4), head, 0, -0.06, 0).castShadow = false;
  halo(LAMP, 2.6, 0.42, head, 0, -0.2, 0);
  const spot = new THREE.SpotLight(LAMP, 170, 0, 1.0, 0.8, 2);
  spot.position.set(4.85, 3.05, -1.15); spot.target.position.set(1.3, 0, -0.1);
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02; spot.shadow.radius = 5;
  spot.shadow.camera.near = 0.6; spot.shadow.camera.far = 24;

  // petals that already blew in
  const fallen = [];
  for (let i = 0; i < 26; i++) { const x = -1.6 + r() * 6.6, sill = i < 9; fallen.push({ p: [x, sill ? W.y0 + 0.085 : 0.02, sill ? W.z + 0.15 + r() * 0.5 : -2.9 + r() * r() * 4.6], r: [-Math.PI / 2 + 0.2, 0, r() * 6], s: 0.12 + r() * 0.08 }); }
  room.userData.fallen = fallen;

  // a branch reaching past the window
  const branch = blossomBranch(17, 6.2, 720); branch.position.set(8.5, 6.7, -7.2); branch.rotation.set(0.1, 0.25, Math.PI + 0.24); room.add(branch);
  return { group: room, lights: [spot, spot.target] };
}
