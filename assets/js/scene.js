// Director: one continuous scene behind the page, moved by scroll.
// Each <section data-stop> owns a camera stop; the gap between two sections is the trip between them.
import * as THREE from 'three';
import { EffectComposer } from './../vendor/three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './../vendor/three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './../vendor/three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './../vendor/three/addons/postprocessing/OutputPass.js';
import { std, instances, clamp01, smooth, LAMP, PINK } from './kit.js';
import { bakeSky, makeStars, makePetals, makeSnow, petal } from './sky.js';
import { buildRoom } from './room.js';
import { buildWorks, constellation, fourLanterns, lantern, view } from './works.js';
import { buildProjects } from './projects.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function studio(renderer) {                          // reflections: a dark room with a few soft lights
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x0a1330);
  const panel = (color, k, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  panel(0xbfd6ff, 5, 5, 2, [0, 7, 2]); panel(0x59d8ff, 3.2, 1.2, 7, [-7, 1, 2]); panel(PINK, 3, 1, 6, [7, 0, -1]); panel(0xffe2cc, 5, 2, 2, [5, 4, 5]); panel(0x4a6fd0, 1.4, 12, 3, [0, -6, 0]);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return t;
}

export async function start(canvas, { still }) {
  const low = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: low, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;             // the room never moves, so its shadows are drawn once

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, 0.1, 700);
  const time = { value: 40 };
  scene.background = bakeSky(renderer, low ? 512 : 1024);
  scene.environment = studio(renderer);

  const { group: room, lights } = buildRoom(time);
  scene.add(room, ...lights);
  instances(petal, new THREE.MeshStandardMaterial({ color: 0xff8fb8, side: THREE.DoubleSide, roughness: 0.8 }), room.userData.fallen, room);
  const hemi = new THREE.HemisphereLight(0x7f9cff, 0x2a1830, 0.5);
  const key = new THREE.DirectionalLight(0xffffff, 1), rim = new THREE.DirectionalLight(0x59d8ff, 1);
  const flame = new THREE.PointLight(0xff9a78, 24, 14, 2);
  scene.add(hemi, key, key.target, rim, rim.target, flame);

  // The people first, then the achievements, then two arcs of four: the jobs and the projects.
  // Each entry: angle on the arc, height, yaw, pitch, viewing distance, and the stops between which it exists.
  const { phone, router, gpu, table, chip } = buildWorks(time), { film, looks, drawer } = buildProjects(), people = fourLanterns(), blossom = constellation(time), lamp = lantern(low);
  const C1 = V(1.2, 34, -94), C2 = V(1.2, 48, -172), R = 17;
  const hung = [
    [people, V(1.2, 14.5, -35), null, 0, 0, 0, 16, 0, 2],
    [blossom, V(1.2, 24, -62), null, 0, 0, 0, 17, 1, 3],
    [phone, C1, -51, -0.5, 0.8, 0.08, 11.8, 2, 7], [router, C1, -17, 2.4, -0.36, 0.12, 16.4, 2, 7], [gpu, C1, 17, -1.8, 0.5, 0.12, 16.4, 2, 7], [table, C1, 51, 1.6, -0.5, 0.08, 13.2, 2, 7],
    [film, C2, -51, 0.2, 0.3, 0.02, 16.6, 6, 12], [chip, C2, -17, 2.6, 0.42, -0.5, 13, 6, 12], [looks, C2, 17, -1.6, -0.42, 0.06, 13, 6, 12], [drawer, C2, 51, 1.4, 0.4, 0.04, 14.2, 6, 12],
  ].map(([w, c, deg, y, yaw, pitch, dist, from, until]) => {
    const a = THREE.MathUtils.degToRad(deg ?? 0), home = -a, flat = deg === null;
    w.position.set(c.x + Math.sin(a) * R * !flat, c.y + y, c.z - Math.cos(a) * R * !flat);
    w.rotation.set(pitch, home + yaw, 0, 'YXZ');
    scene.add(w);
    return { w, home, dist, from, until };
  });
  const LAST = hung.length + 2, LOOKBACK = hung.length + 1;      // stop numbers after the hero and the objects
  lamp.position.set(1.2, 57, -236); scene.add(lamp);
  flame.position.copy(lamp.position).add(V(0.6, 0.2, 1.9));

  scene.add(makeStars(low ? 2600 : 6500, time, ratio));
  let snow, petals;
  if (!still) { snow = makeSnow(low ? 90 : 260, time, ratio); petals = makePetals(low ? 60 : 170, time); scene.add(snow, petals); }

  let composer, bloom;
  if (!low) {
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 0.95);
    composer.addPass(bloom); composer.addPass(new OutputPass());
  }

  // --- camera stops: u runs 0..1 while a section is being read ---
  let tall = false;
  const orbit = (at, yaw, pitch, d) => V(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d).add(at);
  const stops = [
    { get: (u) => (tall ? { p: V(1.5, 4.2 + u * 0.5, 17 - u * 2), t: V(1.7, 1.9 + u * 0.5, -1.5) } : { p: V(0.4 + u * 0.5, 3.7 + u * 0.3, 11.6 - u * 1.4), t: V(1.55, 2.0 + u * 0.5, -1.4) }), shift: 0.17 },
    ...hung.map(({ w, home, dist }) => ({
      shift: w === people ? 0.31 : w === blossom ? 0.38 : 0.215,
      get: (u) => ({ p: orbit(w.position, home + 0.26 - u * 0.5, 0.1 - u * 0.16, dist * (tall ? (w === phone ? 1.5 : 1.25) : 1) * (1.04 - u * 0.08)), t: w.position.clone() }),
    })),
    { shift: 0.1, get: (u) => ({ p: V(C2.x + 2 - u * 4, C2.y + 1.5 + u * 2, C2.z + (tall ? 28 : 24) + u * 3), t: V(C2.x, C2.y + 0.6, C2.z - 8) }) },
    { shift: 0.2, get: (u) => ({ p: orbit(lamp.position, 0.16 - u * 0.2, -0.1 + u * 0.06, (tall ? 19 : 13) - u), t: lamp.position.clone().add(V(0.3, -0.25, 0)) }) },
  ];
  // extra points for the trips that must go around something
  const via = {
    1: [[V(1.5, 4.3, -3.2), V(1.6, 9, -11)], [V(1.2, 7, -20), V(1.2, 12, -32)]],
    2: [[V(-6.5, 17, -30)], [V(-3, 21, -52)]],
    3: [[V(0.4, 27, -62)], [V(-3, 32, -88)]],
    7: [[V(1.5, 41, -118)], [V(-4, 46, -152)]],
    [LAST]: [[V(C2.x, C2.y + 9, C2.z - 12), V(C2.x + 1, C2.y + 9, C2.z - 36)], [V(C2.x, C2.y + 7, C2.z - 34), lamp.position]],
  };
  const curve = (pts, x) => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoint(x);

  // --- map scroll position to stops ---
  const sections = [...document.querySelectorAll('[data-stop]')];
  let marks = [], W = 1, H = 1;
  function measure() {
    W = canvas.clientWidth; H = canvas.clientHeight; tall = W / H < 0.95;
    const vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    marks = sections.map((s, i) => {
      const r = s.getBoundingClientRect(), top = r.top + scrollY;
      let a = top - vh * 0.3, b = top + r.height - vh * 0.78;
      if (b < a) a = b = (a + b) / 2;
      return [i ? Math.min(a, max) : 0, i === sections.length - 1 ? max : Math.max(b, i ? a : vh * 0.12)];
    });
    camera.aspect = W / H; camera.fov = tall ? 50 : 34;
    renderer.setSize(W, H, false);
    view.value = H * ratio;
    composer?.setPixelRatio(ratio); composer?.setSize(W, H);
  }
  function place(y) {
    let i = marks.length - 1;
    while (i > 0 && y < marks[i][0]) i--;
    const [a, b] = marks[i], next = marks[i + 1];
    let p, t, shift = stops[i].shift, us = stops.map((_, k) => (k < i ? 1 : 0)), leaving = i;
    if (y <= b || !next) {
      const u = b > a ? clamp01((y - a) / (b - a)) : 0; us[i] = tall ? 0.85 + 0.15 * u : u;
      ({ p, t } = stops[i].get(still ? 0.65 : u));
      if (still) us = us.map(() => 0.8);
    } else {
      us[i] = 1; leaving = i + 1;
      const x = smooth((y - b) / Math.max(1, next[0] - b)), A = stops[i].get(1), B = stops[i + 1].get(0), v = via[i + 1];
      if (v) { p = curve([A.p, ...v[0], B.p], x); t = curve([A.t, ...v[1], B.t], x); }
      else { p = A.p.lerp(B.p, x); t = A.t.lerp(B.t, x); p.z += Math.sin(x * Math.PI) * 2.5; }
      shift += (stops[i + 1].shift - shift) * x;
      if (tall) us[i + 1] = 0.85 * x;               // on phones the object is open before the text covers it
    }
    return { p, t, shift, us, leaving };
  }

  // 0 to 1 during the first part of the trip that leaves stop i
  const grow = (i, y) => (still ? +(y >= marks[i][1] + 1) : smooth((y - marks[i][1]) / Math.max(1, (marks[i + 1][0] - marks[i][1]) * 0.45)));

  const lookM = new THREE.Matrix4(), side = V(), up = V(), back = V(), pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  function draw(y) {
    const { p, t, shift, us, leaving } = place(y);
    camera.position.copy(p);
    camera.lookAt(t);
    camera.translateX(pointer.sx * 0.22); camera.translateY(-pointer.sy * 0.14);
    if (tall) camera.setViewOffset(W, H, 0, H * 0.2, W, H); else camera.setViewOffset(W, H, -W * shift, 0, W, H);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // lights travel with the camera outside, and give way to the lamp inside
    const out = smooth((-p.z - 1) / 14);
    lookM.extractRotation(camera.matrixWorld); lookM.extractBasis(side, up, back);
    const L = (l, a, b, c) => { l.target.position.copy(t); l.position.copy(t).addScaledVector(side, a).addScaledVector(up, b).addScaledVector(back, c); };
    if (out > 0.02) { L(key, 6, 7, 7); L(rim, -8, -1, -3); } else { key.target.position.set(1, 0, 0); key.position.set(-3, 9, 7); rim.target.position.set(1, 0, 0); rim.position.set(-4, 6, -9); }
    key.color.set(0x8fb0ff).lerp(new THREE.Color(0xfff0e8), out); key.intensity = 0.7 + out * 2.2;
    rim.intensity = 1.3 + out * 0.2; hemi.intensity = 0.55 + out * 0.35;
    scene.environmentIntensity = 0.34 + out * 0.6;
    scene.backgroundIntensity = 1.25;
    room.visible = p.z > -16;
    if (snow) snow.visible = p.z > -22;
    // the next group grows in once the trip toward it starts, and the one behind is not drawn
    hung.forEach(({ w, from, until }, k) => {
      const born = grow(from, y);
      w.visible = born > 0.01 && leaving <= until;
      if (!w.visible) return;
      w.scale.setScalar(born);
      w.userData.update(time.value, us[k + 1]);
    });
    const lit = grow(LOOKBACK - 1, y); lamp.visible = lit > 0.01; lamp.scale.setScalar(Math.max(lit, 0.01));
    lamp.userData.update(time.value);
    if (composer) composer.render(); else renderer.render(scene, camera);
  }

  measure();
  let y = scrollY, last = 0, lastMove = 0, slow = 0, running = false;
  renderer.shadowMap.needsUpdate = true;
  // compile and upload everything before the first visible frame, so the trip never stalls
  if (composer) renderer.setRenderTarget(composer.renderTarget1);
  await renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(null);
  for (const [a, b] of marks) { draw((a + b) / 2); await new Promise((r) => setTimeout(r)); }
  y = scrollY;
  draw(y);
  document.documentElement.classList.add('scene-on');

  if (still) {                                       // no travel: one frame per section
    let shown = -1;
    const cut = () => {
      const mid = scrollY + innerHeight * 0.1; let i = 0;
      marks.forEach(([a], k) => { if (mid >= a - innerHeight * 0.25) i = k; });
      if (i !== shown) { shown = i; draw((marks[i][0] + marks[i][1]) / 2); }
    };
    addEventListener('scroll', cut, { passive: true });
    addEventListener('resize', () => { measure(); shown = -1; cut(); });
    cut();
    return;
  }

  function tick(now) {
    if (!running) return;
    requestAnimationFrame(tick);
    const gap = now - last;
    if (Math.abs(scrollY - y) > 0.5) lastMove = now;
    if (now - lastMove > 2500 && gap < 30) return;   // resting: petals alone need half the frames
    last = now;
    const dt = Math.min(gap, 60) / 1000;
    time.value += dt;
    y += (scrollY - y) * (1 - Math.exp(-dt * 7));
    pointer.sx += (pointer.x - pointer.sx) * dt * 2.5; pointer.sy += (pointer.y - pointer.sy) * dt * 2.5;
    draw(y);
    // step down if this machine cannot keep up
    if (now - lastMove < 2500) slow = gap > 25 && gap < 200 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40) {
      slow = 0;
      if (ratio > 1) { ratio = 1; renderer.setPixelRatio(1); measure(); } else if (bloom?.enabled) bloom.enabled = false;
    }
  }
  const run = () => { const on = !document.hidden; if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); } else if (!on) running = false; };
  document.addEventListener('visibilitychange', run);
  // stop drawing whenever the canvas itself is off screen
  let seen = true;
  new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; if (seen) run(); else running = false; }).observe(canvas);
  if (!low) addEventListener('pointermove', (e) => { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  let wide = innerWidth;
  addEventListener('resize', () => { if (low && innerWidth === wide) return; wide = innerWidth; measure(); });
  document.fonts?.ready.then(measure);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; document.documentElement.classList.remove('scene-on'); });
  run();
}
