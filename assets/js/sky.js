// The night sky: a milky way baked once into a cube map, then stars, petals and snow as cheap GPU points.
import * as THREE from 'three';
import { seeded } from './kit.js';

export function bakeSky(renderer, size) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 d;
      float h(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+vec3(7.1,3.7,1.9); a*=.5; } return s; }
      void main(){
        vec3 v = normalize(d);
        vec3 w = v*2.4 + 1.3*vec3(fbm(v*2.+4.), fbm(v*2.+9.), fbm(v*2.+15.));
        // the river runs up and across the view
        vec3 axis = normalize(vec3(.80,-.42,.30));
        float off = dot(v,axis) + .16*(fbm(v*3.1+2.)-.5);
        float band = exp(-off*off*17.);
        float cloud = smoothstep(.34,.86,fbm(w*1.5));
        float dust = smoothstep(.46,.70,fbm(w*2.3+11.));
        float fine = fbm(w*5.+3.);
        vec3 c = mix(vec3(.006,.014,.046), vec3(.009,.029,.092), smoothstep(-.5,.75,v.y+.25*fbm(v*1.6)));
        c += vec3(.010,.060,.105)*smoothstep(.45,.8,fbm(w*.9+20.));
        c += band*cloud*vec3(.095,.185,.330)*(.5+fine);
        c += band*band*smoothstep(.42,.74,fbm(w*1.25+31.))*vec3(.520,.110,.250)*(.35+fine);
        c += pow(band,5.)*cloud*vec3(.420,.360,.400)*fine;
        c *= 1.-.72*dust*band;
        gl_FragColor = vec4(c,1.);
      }`,
  });
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), mat));
  const target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
  new THREE.CubeCamera(0.1, 20, target).update(renderer, s);
  s.children[0].geometry.dispose(); mat.dispose();
  return target.texture;
}

export function makeStars(count, time, ratio) {
  const r = seeded(11), pos = [], look = [], axis = new THREE.Vector3(0.80, -0.42, 0.30).normalize(), v = new THREE.Vector3();
  while (pos.length < count * 3) {
    v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (v.lengthSq() > 1 || v.lengthSq() < 0.05) continue;
    v.normalize();
    const near = Math.exp(-Math.pow(v.dot(axis), 2) * 14);
    if (r() > 0.28 + near) continue;
    pos.push(v.x * 300, v.y * 300, v.z * 300);
    look.push(Math.pow(r(), 9) * 6 + 1.0, r(), r());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('look', new THREE.Float32BufferAttribute(look, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { time, ratio: { value: ratio } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 look; uniform float time, ratio; varying vec3 c; varying float big;
      void main(){ vec4 p = projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position = p.xyww;
        big = look.x; gl_PointSize = look.x*ratio*2.1;
        float tw = .72+.28*sin(time*(.5+look.y*1.4)+look.z*40.);
        c = mix(mix(vec3(.62,.80,1.),vec3(1.),look.y),vec3(1.,.72,.84),step(.86,look.z))*tw; }`,
    fragmentShader: `varying vec3 c; varying float big;
      void main(){ vec2 q = gl_PointCoord*2.-1.; float d = length(q);
        float a = exp(-d*d*5.)*(1.-smoothstep(.8,1.,d));
        if(big>2.6){ a = exp(-d*d*16.) + .5*exp(-abs(q.x)*22.)*exp(-abs(q.y)*3.6) + .5*exp(-abs(q.y)*22.)*exp(-abs(q.x)*3.6); a *= 1.-smoothstep(.7,1.,d); }
        gl_FragColor = vec4(c*a*1.7, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false; p.renderOrder = -1;
  return p;
}

function petalGeometry() {
  // one notched petal, cupped
  const W = [0, 0.26, 0.44, 0.5, 0.42, 0.2], N = 5, p = [], idx = [];
  for (let i = 0; i <= N; i++) for (let j = -1; j <= 1; j++) {
    const y = i / N, notch = i === N && j === 0 ? -0.14 : 0;
    p.push(j * W[i], y - 0.5 + notch, 0.22 * Math.abs(j) * W[i] * 2 * 0.6 + 0.28 * (y - 0.5) * (y - 0.5));
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) {
    const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export const petal = petalGeometry();

// Petals live in a box that wraps around the camera, so a few hundred cover the whole trip.
export function makePetals(count, time) {
  const r = seeded(29), g = new THREE.InstancedBufferGeometry().copy(petal);
  const a = [], b = [];
  for (let i = 0; i < count; i++) { a.push(r(), r(), r(), r()); b.push(r(), r(), r(), 0.11 + r() * 0.13); }
  g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(a), 4));
  g.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(b), 4));
  g.instanceCount = count;
  const m = new THREE.ShaderMaterial({
    uniforms: { time }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 a, b; uniform float time; varying vec3 n; varying float tip, tone;
      mat3 rot(vec3 e){ vec3 s=sin(e), c=cos(e);
        return mat3(c.y*c.z, c.y*s.z, -s.y, s.x*s.y*c.z-c.x*s.z, s.x*s.y*s.z+c.x*c.z, s.x*c.y, c.x*s.y*c.z+s.x*s.z, c.x*s.y*s.z-s.x*c.z, c.x*c.y); }
      void main(){
        vec3 size = vec3(26.,16.,26.);
        vec3 w = a.xyz*size + time*vec3(-.42-.3*b.x, -.34-.22*b.y, .10);
        w.x += .55*sin(time*.55+a.w*30.); w.z += .35*cos(time*.42+b.x*30.);
        w = mod(w-cameraPosition+size*.5, size)-size*.5;
        float d = length(w); w += cameraPosition;
        float s = b.w*smoothstep(3.2,5.2,d)*(1.-smoothstep(10.,13.,d));
        s *= 1.-smoothstep(-4.6,-3.9,w.z);              // none inside the room
        mat3 R = rot(vec3(time*(.5+b.x)+a.w*20., time*(.3+b.y*.6)+b.z*20., a.x*20.));
        n = R*normal; tip = position.y+.5; tone = b.z;
        gl_Position = projectionMatrix*viewMatrix*vec4(R*position*s+w,1.); }`,
    fragmentShader: `varying vec3 n; varying float tip, tone;
      void main(){ vec3 N = normalize(n); if(!gl_FrontFacing) N = -N;
        float l = .42 + .62*max(dot(N,normalize(vec3(.5,.7,.5))),0.);
        vec3 c = mix(vec3(.93,.20,.42), vec3(1.,.60,.74), smoothstep(0.,.8,tip)+.25*tone);
        gl_FragColor = vec4(c*l,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Mesh(g, m);
  p.frustumCulled = false;
  return p;
}

// Light snow, only outside the window.
export function makeSnow(count, time, ratio) {
  const r = seeded(5), pos = [], k = [];
  for (let i = 0; i < count; i++) { pos.push(r(), r(), r()); k.push(r()); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('k', new THREE.Float32BufferAttribute(k, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { time, ratio: { value: ratio } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float k; uniform float time, ratio; varying float f;
      void main(){ vec3 p = vec3(mix(-14.,18.,position.x)+.5*sin(time*.5+k*40.), mod(position.y*20.-time*(.3+k*.5),20.)-6., mix(-20.,-4.6,position.z));
        vec4 v = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*v;
        f = smoothstep(1.,4.,-v.z); gl_PointSize = ratio*(38.+30.*k)/max(-v.z,1.)*1.4; }`,
    fragmentShader: `varying float f; void main(){ float d = length(gl_PointCoord*2.-1.); gl_FragColor = vec4(.78,.88,1.,(1.-smoothstep(.2,1.,d))*.6*f);
        #include <colorspace_fragment>
      }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  return p;
}
