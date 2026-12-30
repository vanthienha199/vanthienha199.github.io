// Small helpers shared by every part of the scene.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './../vendor/three/addons/geometries/RoundedBoxGeometry.js';

export const PINK = 0xff7fb0;
export const CYAN = 0x59d8ff;
export const LAMP = 0xffbe85;

// Seeded random numbers, so the scene is the same on every visit.
export function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
export const span = (x, a, b) => smooth((x - a) / (b - a));

export const std = (o) => new THREE.MeshStandardMaterial(o);
export const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });

export function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const rbox = (w, h, d, r = 0.05, s = 3) => new RoundedBoxGeometry(w, h, d, s, r);

export function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
export function pill(x, X, Y, w, h, r, fill) {
  x.beginPath(); x.roundRect(X, Y, w, h, r); x.fillStyle = fill; x.fill();
}

// Fill an InstancedMesh from a list of {p, r, s, c}.
export function instances(geometry, material, list, parent) {
  const m = new THREE.InstancedMesh(geometry, material, list.length);
  const o = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((it, i) => {
    o.position.set(...it.p);
    o.rotation.set(...(it.r || [0, 0, 0]));
    if (Array.isArray(it.s)) o.scale.set(...it.s); else o.scale.setScalar(it.s ?? 1);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    if (it.c !== undefined) m.setColorAt(i, col.set(it.c));
  });
  m.computeBoundingSphere();
  parent.add(m);
  return m;
}

let haloMap;
export function halo(color, size, strength, parent, x = 0, y = 0, z = 0) {
  haloMap ||= canvasTexture(128, 128, (c, w) => {
    const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.38)');
    g.addColorStop(0.55, 'rgba(255,255,255,.1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, w);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloMap, color, opacity: strength, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  s.scale.setScalar(size);
  s.position.set(x, y, z);
  parent.add(s);
  return s;
}

// Tube with light running along it. uniforms.time is shared and driven by the director.
export function lightPath(curve, { color, base = 0.12, speed = 0.25, count = 2, radius = 0.02, phase = 0 }, time) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { time, color: { value: new THREE.Color(color) }, base: { value: base }, k: { value: new THREE.Vector3(speed, count, phase) } },
    vertexShader: 'varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform float time, base; uniform vec3 color, k; varying float u;
      void main(){ float f = fract(u*k.y - time*k.x + k.z);
        float p = smoothstep(.72,.995,f)*(1.-smoothstep(.995,1.,f));
        gl_FragColor = vec4(color*(base + p*2.2), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 72, radius, 8), mat);
}
