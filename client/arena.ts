// What every stage has to do, the lanterns of the faithful that burn round all of them, and the first stage: a drowned temple floor in a black sea, with one monument for each god.
import * as THREE from 'three';
import { loader, blobs } from './gltf';
import { noise } from './vfx';
import { RULES } from '../src/sim/data';
export type Surface = 'stone' | 'water' | 'grass' | 'snow' | 'marble';
export interface Arena {
  group: THREE.Group; /** What a blow throws up from the ground. */ surface: Surface;
  /** The horizon takes the colours of the gods in proportion to the Worship they hold. */
  follow(colors: string[], worship: number[]): void;
  /** The sky takes a god's colour while its Wrath lasts. */
  omen(color: string | null): void; flash(k: number): void; tick(dt: number): void;
  /** Something pressed on the ground here: water rings, grass bends. */
  /** For a slow machine, 0 to 3. */
  thrift?(k: number): void;
  /** Where the fight is: the light gathers there. */
  focus?(x: number, z: number): void;
  touch?(x: number, z: number, r: number, power: number): void;
  /** Once before every picture. */
  before?(gl: THREE.WebGLRenderer, dt: number): void; dispose?(): void;
}
/** The lanterns of the faithful, on the horizon of every stage. */
export class Crowd {
  points: THREE.Points; private crowd: THREE.Color[] = []; private t = 0;
  constructor(rnd: () => number, near = 44, deep = 26, low = -.4, size = 1.5, N = 420) {
    const p = new Float32Array(N * 3), col = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = i / N * 6.283 + rnd() * .02, r = near + rnd() * deep; p.set([Math.cos(a) * r, low + rnd() * .9, Math.sin(a) * r], i * 3); col.set([1, .7, .4], i * 3); } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 32; const x = dot.getContext('2d')!, gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, '#ffffffaa'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    this.points = new THREE.Points(pg, new THREE.PointsMaterial({ size, map: new THREE.CanvasTexture(dot), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  }
  follow(colors: string[], worship: number[]) { const all = worship.reduce((a, b) => a + b + 8, 0); this.crowd = []; colors.forEach((c, i) => { for (let n = 0; n < Math.round((worship[i] + 8) / all * 20); n++) this.crowd.push(new THREE.Color(c)); }); }
  tick(dt: number) { this.t += dt; const c = this.points.geometry.attributes.color as THREE.BufferAttribute, n = this.crowd.length; if (n) for (let i = 0; i < c.count; i += 1) { const q = this.crowd[(i * 7) % n], f = .55 + .45 * Math.sin(this.t * 3 + i * 2.4); c.setXYZ(i, c.getX(i) + (q.r * f - c.getX(i)) * .05, c.getY(i) + (q.g * f - c.getY(i)) * .05, c.getZ(i) + (q.b * f - c.getZ(i)) * .05); } c.needsUpdate = true; }
}
export class Temple implements Arena {
  surface: Surface = 'stone'; private lamps: Crowd;
  group = new THREE.Group(); sun = new THREE.DirectionalLight('#dfe9ff', 3.1); private sky: THREE.ShaderMaterial; private sea: THREE.ShaderMaterial; private hemi = new THREE.HemisphereLight('#a9bede', '#3a3448', 2.3); private t = 0; private mood = new THREE.Color('#38507a'); private want = new THREE.Color('#38507a'); private dark = 0; private wantDark = 0; private flare = 0;
  constructor() {
    const R = RULES.arena, tex = (n: string, x: number, srgb = true) => { const t = new THREE.TextureLoader().load(`./env/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, x); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    this.sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: 0 }, mood: { value: this.mood }, dark: { value: 0 }, grain: { value: noise() }, flare: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = (projectionMatrix*modelViewMatrix*vec4(position, 1.)).xyww; }',
      fragmentShader: `varying vec3 d; uniform float t, dark, flare; uniform vec3 mood; uniform sampler2D grain; void main(){ vec3 n = normalize(d); float h = max(0., n.y); vec2 p = n.xz/(h + .22); float a = texture2D(grain, p*.055 + t*.0025).r, b = texture2D(grain, p*.13 - vec2(t*.005, 0.) + a*.12).r, c = smoothstep(.36, .72, a*.6 + b*.5);
        vec3 low = mood*1.15 + vec3(.05, .04, .06), up = mood*.16 + vec3(.012, .012, .03), k = mix(low, up, pow(min(1., h*1.9), .55)); float edge = smoothstep(.02, .2, abs(b - .52)); k = mix(k, k*.35 + mood*.08, c*.85); k += mood*(1. - edge)*c*.35*smoothstep(.05, .3, h);
        vec3 m = normalize(vec3(.5, .42, .75)); float q = dot(n, m), disc = smoothstep(.9925, .9932, q); float cr = texture2D(grain, n.xy*3.).r; k += (vec3(.95, .97, 1.)*disc*(.65 + .6*cr) + (mood + .18)*pow(max(0., q), 70.)*.9)*(1. - c*.55)*(1. - dark); 
        k *= 1. - .8*dark; k += mood*flare*(.4 + b); gl_FragColor = vec4(k, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 20), this.sky); dome.renderOrder = -5; dome.frustumCulled = false; this.group.add(dome);
    this.sea = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, mood: { value: this.mood }, dark: this.sky.uniforms.dark, grain: { value: noise() } }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
      fragmentShader: `varying vec3 w; uniform float t, dark; uniform vec3 mood; uniform sampler2D grain; void main(){ vec2 p = w.xz*.03; float a = texture2D(grain, p + t*.006).r, b = texture2D(grain, p*2.7 - t*.011 + a*.2).b, r = length(w.xz); vec3 v = normalize(cameraPosition - w); float f = pow(1. - max(0., v.y), 3.); vec3 c = mix(vec3(.006, .012, .022), mood*.75, f*.9); float s = smoothstep(.66, .74, b*.75 + a*.35); c += (mood*.9 + .1)*s*(.15 + .5*f); float foam = smoothstep(.55, .75, b + smoothstep(19., 16.4, r)*.45)*smoothstep(20., 16.5, r); c += foam*(mood + .28)*.8; c = mix(c, mood*1.15 + vec3(.05, .04, .06), smoothstep(45., 150., r)); c *= 1. - .75*dark; gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const sea = new THREE.Mesh(new THREE.CircleGeometry(175, 64), this.sea); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.1; this.group.add(sea);
    const floorM = new THREE.MeshStandardMaterial({ map: tex('monastery_stone_floor', .16), normalMap: tex('monastery_stone_floor-n', .16, false), roughness: .8, color: '#c3cad8' });
    // the pattern cut in the floor: rings, spokes, and a rim that says where the edge is
    floorM.onBeforeCompile = (s) => { s.uniforms.mood = { value: this.mood }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 fl;').replace('#include <begin_vertex>', '#include <begin_vertex>\n fl = position.xy;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 fl; uniform vec3 mood;').replace('#include <color_fragment>', `#include <color_fragment>
      { float r = length(fl), a = atan(fl.y, fl.x); float l = 0.; l = max(l, 1. - smoothstep(.05, .08, abs(r - 5.))); l = max(l, 1. - smoothstep(.035, .06, abs(r - 5.4))); l = max(l, 1. - smoothstep(.06, .1, abs(r - 11.))); float sp = abs(fract(a/6.2832*8.) - .5)*6.2832/8.*r; l = max(l, (1. - smoothstep(.04, .07, sp))*step(5.4, r)*step(r, 11.)); float tick = abs(fract(a/6.2832*72.) - .5)*6.2832/72.*r; l = max(l, (1. - smoothstep(.03, .05, tick))*step(11., r)*step(r, 11.7)); diffuseColor.rgb *= 1. - .72*l; diffuseColor.rgb *= .75 + .25*smoothstep(15., 4., r); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*.4, smoothstep(14.55, 14.6, r)*step(r, 14.8)); }`).replace('#include <opaque_fragment>', `{ float r = length(fl); outgoingLight += mood*1.6*(smoothstep(14.62, 14.68, r)*step(r, 14.75)); }\n#include <opaque_fragment>`); };
    const g = new THREE.CircleGeometry(R + .9, 96), uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i)); const floor = new THREE.Mesh(g, floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.group.add(floor);
    const rock = new THREE.MeshStandardMaterial({ map: tex('dark_rock_02', 1), normalMap: tex('dark_rock_02-n', 1, false), roughness: .85, color: '#7d869a' }), rim = new THREE.Mesh(new THREE.CylinderGeometry(R + .9, R + 2.4, 2.4, 72, 1, true), rock); rock.map!.repeat.set(14, 1); rock.normalMap!.repeat.set(14, 1); rim.position.y = -1.2; this.group.add(rim);
    // broken columns between the monuments
    const stone = new THREE.MeshStandardMaterial({ map: tex('dark_rock_02', 1), roughness: .9, color: '#c5ccdb' }); let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 20; i++) { if (i % 5 === 0) continue; const a = i / 20 * Math.PI * 2, h = 2.5 + rnd() * 6, c = new THREE.Mesh(new THREE.CylinderGeometry(.62, .78, h, 9, 5), stone), p = c.geometry.attributes.position; for (let j = 0; j < p.count; j++) { const n = .92 + .16 * Math.sin(p.getY(j) * 5 + j * 1.7); p.setX(j, p.getX(j) * n); p.setZ(j, p.getZ(j) * n); if (p.getY(j) > h * .45) p.setY(j, p.getY(j) - rnd() * 1.2); } c.geometry.computeVertexNormals(); c.position.set(Math.cos(a) * (R + 4.5 + rnd() * 2), h / 2 - 1.4, Math.sin(a) * (R + 4.5 + rnd() * 2)); c.rotation.set((rnd() - .5) * .35, rnd() * 6, (rnd() - .5) * .35); this.group.add(c); }
    void blobs.then(() => ['GC', 'CC', 'YS', 'BG'].forEach((f, i) => loader.load(`./models/${f}-signature.glb`, (m) => { const o = m.scene, box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), k = 13 / Math.max(size.x, size.y, size.z), a = i / 4 * Math.PI * 2; o.scale.multiplyScalar(k); o.position.set(Math.cos(a) * (R + 11), -1.4 - box.min.y * k, Math.sin(a) * (R + 11)); o.rotation.y = -a - Math.PI / 2; o.traverse((x) => { const q = x as THREE.Mesh; if (q.isMesh) q.frustumCulled = true; }); this.group.add(o); })));
    this.lamps = new Crowd(rnd); this.group.add(this.lamps.points);
    const s = this.sun; s.position.set(10, 16, 7); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const c = s.shadow.camera; c.left = c.bottom = -17; c.right = c.top = 17; c.near = 1; c.far = 50; s.shadow.bias = -.0006; s.shadow.normalBias = .03; this.group.add(s, s.target, this.hemi);
  }
  follow(colors: string[], worship: number[]) { this.lamps.follow(colors, worship); }
  omen(color: string | null) { this.want.set(color ?? '#38507a'); if (color) this.want.multiplyScalar(.7); this.wantDark = color ? 1 : 0; }
  flash(k: number) { this.flare = Math.max(this.flare, k); }
  tick(dt: number) {
    this.t += dt; const k = 1 - Math.exp(-dt * (this.wantDark ? 9 : 2.2)); this.mood.lerp(this.want, k); this.dark += (this.wantDark * .8 - this.dark) * k; this.sky.uniforms.t.value = this.sea.uniforms.t.value = this.t; this.sky.uniforms.dark.value = this.dark; this.flare = Math.max(0, this.flare - dt * 3); this.sky.uniforms.flare.value = this.flare; this.sun.intensity = 4.2 - 1.6 * this.dark; this.hemi.intensity = 2.3 - 1.1 * this.dark;
    this.lamps.tick(dt);
  }
}
