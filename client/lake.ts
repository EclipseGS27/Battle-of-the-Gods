// The Fettered Hand: a god was chained to the bottom of a valley, and the valley filled. Teal water, red trees, and one hand still reaching.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { loader } from './gltf'; import { RULES } from '../src/sim/data'; import { Vista } from './vista'; import type { Surface } from './arena';
import { AIR, arch, block, boulder, chain, crown, dice, drawn, heading, ink, leafPicture, link, many, range, ridge, rough, sky, spot, toon, tower, Trace, tree } from './toon';
const SUN: [number, number] = [278, 13], HAND = { round: 300, far: 54, size: .84 }, R = RULES.arena, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export class Lake extends Vista {
  surface: Surface = 'water'; private mirror: Reflector; private wide = 0;
  constructor() {
    super({ sun: heading(...SUN), light: '#ffe9b8', shade: '#38606a', haze: '#5f9a98', glare: '#e2e2b4', near: 34, far: 190 }, new Trace(256, .985, .9), { sunRound: SUN[0], lampLow: .25, ground: '#0b3a3e' });
    const air = this.air, g = this.group, line = ink(air, { color: '#071318' }), thin = ink(air, { color: '#0b1c22', width: .0014 }), d = dice(9);
    g.add(sky(air, { clouds: 'sky-lake', up: '#0f2f40', mid: '#38737a', low: '#a3bb9c', cloud: ['#4d8188', '#9fbfae', '#f4ecc6'], disc: '#fffbe0', size: 3.1 }));
    // the valley: low hills under the sun, cliffs behind you
    const steep = (a: number) => { const q = Math.abs(((a - SUN[0] + 540) % 360) - 180); return THREE.MathUtils.smoothstep(q, 20, 110); };
    const high = (a: number, k: number, x: number, z: number) => { const s = steep(a), shore = -1.6 + 3.4 * THREE.MathUtils.smoothstep(k + .06 * rough(x * .08, 0, z * .08), .03, .14), up = THREE.MathUtils.smoothstep(k, .16 - .04 * s, .62 - .22 * s); return shore + up * (8 + 30 * s) * Math.max(0, 2.3 * ridge(x * .023, 0, z * .023) - 1.02) * (.8 + .3 * rough(x * .05, 3, z * .05)) + up * (3 + 9 * s) * ridge(x * .085, 0, z * .085, 4); };
    g.add(new THREE.Mesh(range(60, 170, 420, 46, high), toon(air, { color: '#87989a', brush: 1, grain: .035, strata: .7, moss: '#4c6a52', side: 1 })));
    // the hand, in its irons
    const palm = toon(air, { color: '#a9b7a4', brush: .7, grain: .11, runes: true, colors: true }), root = spot(HAND.round, HAND.far); loader.load('./env/hand.glb', (m) => m.scene.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; const h = drawn(q.geometry, palm, line); h.scale.setScalar(HAND.size); h.position.copy(root).setY(1.2); h.rotation.y = Math.atan2(-root.x, -root.z) - .12; this.group.add(h); }));
    const iron = toon(air, { color: '#a39a86', brush: .8, grain: .3 }), cuff = new THREE.TorusGeometry(2.95, .5, 8, 40).rotateX(Math.PI / 2).scale(1, 1.7, .86); const c = drawn(cuff, iron, line); c.position.copy(root).setY(1.9); c.rotation.set(.1, Math.atan2(-root.x, -root.z), .08); g.add(c);
    const run = (...p: [number, number, number][]) => new THREE.CatmullRomCurve3(p.map(([a, r, y]) => spot(a, r, y))), L = link(), links = [run([297, 47, 3], [291, 43, 2.4], [283, 38, .1], [276, 36, -.3], [268, 37, 1.7], [260, 40, .2], [250, 47, -.4], [243, 57, 1.5], [238, 68, 4]), run([304, 47, 3.4], [312, 42, 1.4], [320, 39, -.5], [329, 40, 1], [337, 44, -1], [342, 50, -2]), run([112, 66, 6], [118, 54, .4], [126, 45, -.4], [134, 42, 1.6], [143, 44, -1.5])].flatMap((x) => chain(x, 1.25)); g.add(many(L, iron, links, line));
    // red trees all along the shore, and three that stand alone
    const bark = toon(air, { color: '#5a4038', brush: .7, grain: .3 }), leaf = leafPicture('maple'), red = toon(air, { map: leaf, color: '#dc5a2c', through: .35, wind: .05 }); const kinds = [1, 2, 3].map((s) => { const w = tree(s, { tall: 7, thick: .42, forks: 2, depth: 3, bend: .28, spread: .95, roots: 5 }); return { wood: w.wood, crown: crown(s, w.tips, 1.25, 13, .5) }; }), tints = ['#ffffff', '#ffd0a8', '#ff8a78', '#c8574a'].map((x) => new THREE.Color(x));
    kinds.forEach((k, n) => { const at: THREE.Matrix4[] = [], col: THREE.Color[] = []; for (let i = 0; i < 26; i++) { const a = (i * 3 + n) / 78 * 360 + d.in(-2, 2), far = d.in(64, 72), p = spot(a, far), s = d.in(.75, 1.45); p.y = Math.max(-.2, high(a, ((far - 60) / 110) ** (1 / 1.25), p.x, p.z) - .3); at.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, d.r() * 6.28, 0)), v(s, s * d.in(.85, 1.1), s))); col.push(tints[Math.floor(d.r() * 4)]); } g.add(many(k.wood, bark, at), many(k.crown, red, at, undefined, col)); });
    const lone = (seed: number, round: number, far: number, tall: number, leaves: boolean) => { const w = tree(seed, { tall, thick: tall * .062, forks: 3, depth: leaves ? 3 : 4, bend: .3, spread: .9, roots: 8 }), o = drawn(w.wood, bark, thin), p = spot(round, far, .5); o.position.copy(p); if (leaves) o.add(new THREE.Mesh(crown(seed, w.tips, tall * .15, 44, tall * .038), red)); const isle = drawn(boulder(seed), toon(air, { color: '#6f8078', moss: '#a8452c', brush: .7, grain: .2 }), thin); isle.scale.set(tall * .34, tall * .07, tall * .3); isle.position.copy(p).setY(-.1); g.add(o, isle); };
    lone(21, 236, 43, 19, true); lone(34, 20, 38, 17, true); lone(47, 128, 47, 22, true); lone(8, 262, 48, 9, false); lone(15, 344, 34, 8, false); lone(29, 86, 36, 9, false);
    // what is left of the people who chained it
    const stone = toon(air, { color: '#a3b0a2', brush: .7, grain: .2, moss: '#6f8d5c' }), ruin = (x: THREE.BufferGeometry, round: number, far: number, turn = 0, lean = 0) => { const o = drawn(x, stone, thin); o.position.copy(spot(round, far, -.6)); o.rotation.set(0, -(round + 90) * Math.PI / 180 + turn, lean); g.add(o); };
    ruin(arch(1, 5, 7), 326, 47, .3); ruin(arch(2, 4.4, 6, .5), 250, 55, -.2, .03); ruin(tower(3, 2.4, 13), 355, 52); ruin(tower(4, 2, 9), 217, 50, 0, .05); ruin(arch(5, 6, 8, .6), 172, 46, .2); ruin(tower(6, 3, 17), 150, 57); ruin(arch(7, 5, 7), 62, 48, -.3); ruin(tower(8, 2, 8), 46, 44, 0, -.07); ruin(tower(9, 1.5, 6), 100, 52);
    // the rim: a sunken kerb, broken here and there. Low, so that it never hides a fight
    const kerb: THREE.Matrix4[] = [], N = 44; for (let i = 0; i < N; i++) { if (i % 11 === 4 || d.r() < .16) continue; const a = i / N * 360, p = spot(a, R + .95, d.in(-.22, .02)); kerb.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(d.in(-.07, .07), -(a + 90) * Math.PI / 180, d.in(-.09, .09))), v(d.in(.85, 1.02), d.in(.8, 1.25), 1))); } g.add(many(block(1.95, .7, .8, 3), stone, kerb, thin));
    const rocks: THREE.Matrix4[] = []; for (let i = 0; i < 34; i++) { const s = d.in(.4, 1.7), p = spot(d.r() * 360, d.in(19, 42), -.25 * s); rocks.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(d.r(), d.r() * 6, d.r())), v(s * 1.2, s * .7, s))); } g.add(many(boulder(4, 3), stone, rocks, thin));
    this.drift(150, ['#d8361f', '#f0642e', '#a82018'], .1); this.birds(12, 285, 70, 17, '#12262b');
    // the water itself
    this.mirror = new Reflector(new THREE.CircleGeometry(150, 72), { textureWidth: 640, textureHeight: 360, clipBias: .001, multisample: 2, shader: { name: 'lake', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } }, vertexShader: water.v, fragmentShader: water.f } });
    const m = this.mirror.material as THREE.ShaderMaterial; m.lights = true; Object.assign(m.uniforms, THREE.UniformsUtils.clone(THREE.UniformsLib.lights), air.u, { trace: this.trace.tex, deep: { value: new THREE.Color('#062b31') }, pale: { value: new THREE.Color('#2b7470') } }); this.mirror.rotation.x = -Math.PI / 2; this.mirror.receiveShadow = true; this.mirror.renderOrder = -1; g.add(this.mirror);
  }
  before(gl: THREE.WebGLRenderer, dt: number) { super.before(gl, dt); const s = gl.getDrawingBufferSize(new THREE.Vector2()).multiplyScalar(.55).floor(); if (s.x !== this.wide) { this.wide = s.x; this.mirror.getRenderTarget().setSize(Math.max(64, s.x), Math.max(64, s.y)); } }
  dispose() { super.dispose(); this.mirror.dispose(); }
}
const water = {
  v: `uniform mat4 textureMatrix; varying vec4 at; varying vec3 w;
    #include <common>
    #include <shadowmap_pars_vertex>
    void main(){ vec4 worldPosition = modelMatrix*vec4(position, 1.), mvPosition = viewMatrix*worldPosition; vec3 transformedNormal = normalMatrix*vec3(0., 0., 1.); w = worldPosition.xyz; at = textureMatrix*vec4(position, 1.); gl_Position = projectionMatrix*mvPosition;
    #include <shadowmap_vertex>
    }`,
  f: `#include <common>
    #include <packing>
    #include <bsdfs>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    ${AIR} uniform sampler2D tDiffuse, trace; uniform vec3 deep, pale; varying vec4 at; varying vec3 w;
    void main(){ vec2 p = w.xz; float r = length(p), far = length(cameraPosition - w); vec3 V = (cameraPosition - w)/far; float px = 1./256.;
      vec2 u = p/${Trace.SPAN}. + .5, slope = vec2(0.); float h = 0.; vec2 b = abs(u - .5); if (max(b.x, b.y) < .49) { h = texture2D(trace, u).r; slope = vec2(texture2D(trace, u + vec2(px, 0.)).r - texture2D(trace, u - vec2(px, 0.)).r, texture2D(trace, u + vec2(0., px)).r - texture2D(trace, u - vec2(0., px)).r); }
      vec2 q = p*.045; float n0 = texture2D(grain, q + t*vec2(.006, .003)).r, n1 = texture2D(grain, q + vec2(.012, 0.) + t*vec2(.006, .003)).r, n2 = texture2D(grain, q + vec2(0., .012) + t*vec2(.006, .003)).r, s0 = texture2D(grain, p*.16 - t*vec2(.011, .017)).b, s1 = texture2D(grain, p*.16 + vec2(.02, 0.) - t*vec2(.011, .017)).b;
      vec2 waves = vec2(n1 - n0, n2 - n0)*1.1 + vec2(s1 - s0)*.22; vec3 N = normalize(vec3(-slope.x*2.6 - waves.x, 1., -slope.y*2.6 - waves.y));
      vec2 f = at.xy/at.w + vec2(N.x, abs(N.z) + N.z*.3)*vec2(.05, .09); vec3 mir = texture2D(tDiffuse, clamp(f, .002, .998)).rgb;
      // what lies under it: the floor the chainers laid
      vec2 bend = p - V.xz/max(.25, V.y)*.35 + N.xz*.7; float a = atan(bend.y, bend.x), rr = length(bend), sh = smoothstep(19., 13., r); float slab = texture2D(grain, bend*.05).g, mark = 1. - smoothstep(.06, .1, abs(rr - 5.)); mark = max(mark, 1. - smoothstep(.04, .07, abs(rr - 5.5))); mark = max(mark, 1. - smoothstep(.07, .12, abs(rr - 11.))); mark = max(mark, (1. - smoothstep(.05, .09, abs(fract(a/6.2832*8.) - .5)*.7854*rr))*step(5.5, rr)*step(rr, 11.)); 
      vec3 bed = mix(deep, pale, sh*(.42 + .2*step(.33, slab) + .1*step(.5, n0))); bed = mix(bed, deep*.75, sh*.6*mark); bed *= .9 + .2*step(.5, n0*.6 + s0*.4);
      float fr = .16 + .84*pow(1. - max(0., V.y), 2.6); fr *= 1. - .35*sh; vec3 k = mix(bed, mir*vec3(.72, .9, .88), min(.9, fr)); 
      float shadow = getShadowMask(); k *= mix(vec3(.45, .58, .62), vec3(1.), shadow);
      // light on it, in hard flat chips
      vec3 H = reflect(-V, normalize(vec3(N.x*1.4, 1., N.z*1.4))); float gl = dot(normalize(H*vec3(1., .5, 1.)), normalize(sun*vec3(1., .5, 1.))); k += light*(smoothstep(.9966, .9972, gl)*.9 + smoothstep(.975, .98, gl)*.16)*(1. - dark)*shadow;
      float lap = slope.x*sun.x + slope.y*sun.z; k = mix(k, vec3(.72, .95, .88), .75*smoothstep(.04, .05, lap)*smoothstep(.11, .09, lap)*smoothstep(.3, .36, s0*.6 + n0*.4)); k *= 1. - .3*smoothstep(-.03, -.05, lap);
      float line = smoothstep(.62, .64, s0*.55 + n0*.5)*smoothstep(90., 20., far); k += vec3(.10, .17, .15)*line*(1. - dark*.6);
      // the edge of the fight
      float edge = smoothstep(14.62, 14.68, r)*step(r, 14.78); k = mix(k, vec3(.8, 1., .92), edge*.55); k += mood*edge*dark*2.; float foam = smoothstep(.6, .63, texture2D(grain, p*.22 + t*.012).b*.6 + .42*smoothstep(1.1, .3, abs(r - 15.95))); k = mix(k, vec3(.78, .93, .88), foam*step(abs(r - 15.95), 1.3)*.7);
      k = air(k, w); gl_FragColor = vec4(mix(k, omen(k), .8), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` };
