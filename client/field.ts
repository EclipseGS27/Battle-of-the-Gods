// The Yellow Field: a battlefield so old that grass has grown over it. A gold moon, one dead tree, and the sword nobody came back for.
import * as THREE from 'three';
import { RULES } from '../src/sim/data'; import { Vista } from './vista'; import type { Surface } from './arena';
import { AIR, block, boulder, crown, dice, drawn, heading, ink, join, leafPicture, many, range, ridge, rough, sky, smooth, spot, toon, Trace, tree, tube, type Air } from './toon';
const SUN: [number, number] = [294, 11], R = RULES.arena, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), { PI } = Math;
/** The land is flat where they fight and rolls a little beyond. */
const land = (x: number, z: number) => { const r = Math.hypot(x, z), k = THREE.MathUtils.smoothstep(r, 19, 60); return k * (1.6 * rough(x * .045, 1, z * .045) + .5); };
/** Rings and spokes pressed into the grass: 0 standing, 1 flat. Also the bare edge of the fight. */
const PRESSED = `float pressed(vec2 p){ float r = length(p), a = atan(p.y, p.x), k = 0.; k = max(k, 1. - smoothstep(.07, .16, abs(r - 5.))); k = max(k, 1. - smoothstep(.12, .24, abs(r - 11.))); k = max(k, (1. - smoothstep(.06, .15, abs(fract(a/6.28318*8.) - .5)*.7854*r))*step(5., r)*step(r, 11.)); k = max(k, 1. - smoothstep(.35, .5, abs(r - 15.))); return k; }`;
export class Field extends Vista {
  surface: Surface = 'grass'; private blades: { g: THREE.InstancedBufferGeometry; n: number }[] = []; private full = 0;
  constructor() {
    super({ sun: heading(...SUN), light: '#ffe2a0', shade: '#2c4a5c', haze: '#28566a', glare: '#4f8a8c', near: 40, far: 210, night: [.27, .43, .56], pool: [1.85, 1.3, .8] }, new Trace(256, .93, .988), { sunRound: SUN[0], lampLow: 1.1, ground: '#6b4312' });
    const air = this.air, g = this.group, line = ink(air, { color: '#140a06' }), thin = ink(air, { color: '#1c0f08', width: .0014 }), d = dice(23);
    g.add(sky(air, { clouds: 'sky-field', up: '#0d2c40', mid: '#23677a', low: '#6fb0a8', cloud: ['#2b6474', '#6fa8a8', '#f2e6bc'], disc: '#ffd36a', size: 4.4, moon: true, stars: .8 }));
    // ground, and hills behind it
    const soil = (deep: boolean) => new THREE.ShaderMaterial({ lights: true, /* where they fight the ground is painted first and never hides anything, so grass can be stored farther back than it is */ depthWrite: deep, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...air.u, trace: this.trace.tex }, vertexShader: ground.v, fragmentShader: ground.f }), flat = new THREE.Mesh(new THREE.CircleGeometry(19, 72).rotateX(-PI / 2), soil(false)), out = new THREE.Mesh(range(19, 112, 120, 30, (_a, _k, x, z) => land(x, z)), soil(true)); flat.receiveShadow = out.receiveShadow = true; flat.renderOrder = out.renderOrder = -3; g.add(flat, out);
    const away = (a: number) => Math.abs(((a - SUN[0] - 6 + 540) % 360) - 180); g.add(new THREE.Mesh(range(100, 215, 360, 32, (a, k, x, z) => { const s = THREE.MathUtils.smoothstep(away(a), 8, 46), m = Math.sin(Math.min(1, k * 1.25) * PI * .5); return -2 + m * (6 + 38 * s) * Math.max(.05, 2.2 * ridge(x * .017, 0, z * .017) - 1) * (.7 + .5 * rough(x * .02, 5, z * .02)) + m * 10 * ridge(x * .07, 0, z * .07, 4); }), toon(air, { color: '#5f7a86', brush: 1, grain: .03, strata: .6, moss: '#3f7a5c', side: 1 })));
    // the tree
    const bark = toon(air, { color: '#3c2a20', brush: .8, grain: .18 }), t = tree(12, { tall: 21, thick: 1.75, forks: 3, depth: 5, bend: .26, spread: .95, roots: 11, lift: .06, trunk: .34 }), big = drawn(t.wood, bark, thin); big.position.copy(spot(310, 45, -.2)); g.add(big);
    for (const [s, a, r, h] of [[5, 196, 58, 15], [9, 64, 62, 18], [14, 132, 66, 14]] as const) { const w = tree(s, { tall: h, thick: h * .055, forks: 3, depth: 4, bend: .3, spread: .85, roots: 7 }), o = drawn(w.wood, bark, thin), p = spot(a, r); o.position.copy(p).setY(land(p.x, p.z) - .2); g.add(o); }
    // the sword, and others that fell with it
    const steel = toon(air, { color: '#b3a595', brush: .75, grain: .16 }), grip = toon(air, { color: '#7d5238', brush: .7, grain: .4 }), stand = (seed: number, round: number, far: number, tall: number, lean: number, turn: number) => { const s = sword(seed), o = new THREE.Group(), p = spot(round, far); o.add(drawn(s.steel, steel, line), drawn(s.grip, grip, line)); o.scale.setScalar(tall / 10); o.position.copy(p).setY(land(p.x, p.z) - .3); o.rotation.set(0, turn, lean, 'YXZ'); g.add(o); };
    stand(1, 268, 35, 17, .2, .25); stand(2, 176, 40, 14, -.24, 1.9); stand(3, 28, 46, 19, .12, 1.2); stand(4, 100, 38, 11, .34, .5); stand(5, 226, 56, 15, -.15, 2.3);
    // boulders, and a ring of old stones on one side
    const rock = toon(air, { color: '#93a19a', brush: .8, grain: .13, moss: '#5f8f4a' }); for (const [s, a, r, k] of [[1, 247, 27, 4.4], [2, 333, 28, 5], [3, 341, 33, 3], [6, 12, 31, 3.6], [7, 150, 29, 4.2], [8, 205, 30, 3.4], [9, 78, 33, 4.6]] as const) { const o = drawn(boulder(s), rock, line), p = spot(a, r); o.scale.set(k * 1.35, k * .78, k); o.position.copy(p).setY(land(p.x, p.z) + k * .12); o.rotation.y = s * 1.3; g.add(o); }
    const menhir = block(1.7, 6, 1.1, 8), men: THREE.Matrix4[] = []; for (let i = 0; i < 9; i++) { const a = 112 + i * 9.5, p = spot(a, 50 + 6 * Math.sin(i * .8)); if (i === 5) continue; men.push(new THREE.Matrix4().compose(p.setY(2.1 + land(p.x, p.z)), new THREE.Quaternion().setFromEuler(new THREE.Euler(d.in(-.12, .12), -(a + 90) * PI / 180, d.in(-.14, .14))), v(d.in(.9, 1.4), d.in(.8, 1.3), 1.1))); } g.add(many(menhir, rock, men, thin));
    const kerb: THREE.Matrix4[] = [], N = 26; for (let i = 0; i < N; i++) { const a = i / N * 360 + d.in(-3, 3); kerb.push(new THREE.Matrix4().compose(spot(a, R + 1, d.in(-.08, .1)), new THREE.Quaternion().setFromEuler(new THREE.Euler(d.in(-.3, .3), d.r() * 6, d.in(-.3, .3))), v(d.in(.3, .55), d.in(.28, .5), d.in(.28, .5)))); } g.add(many(boulder(5, 2), rock, kerb, thin));
    // red thickets along the skyline
    const leaf = toon(air, { map: leafPicture('small'), color: '#d8322c', through: .5, wind: .06 }), bush = [1, 2].map((s) => crown(s + 40, Array.from({ length: 9 }, () => v(d.in(-2.2, 2.2), d.in(.5, 2.4), d.in(-1.6, 1.6))), 1.3, 14, .62)); bush.forEach((b) => { const at: THREE.Matrix4[] = [], c: THREE.Color[] = []; for (let i = 0; i < 62; i++) { const p = spot(d.r() * 360, d.in(62, 98)), s = d.in(.9, 2); p.y = land(p.x, p.z); at.push(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, d.r() * 6, 0)), v(s, s * d.in(.8, 1.2), s))); c.push(new THREE.Color(['#fff', '#d88a90', '#ff9a5a'][i % 3])); } g.add(many(b, leaf, at, undefined, c)); });
    // grass: thick and short where they fight, tall past the edge, thinner and wider with distance
    this.grow(26000, 0, R + .4, .5, .017, air, true); this.grow(19000, R + .7, 33, 1.15, .03, air, false); this.grow(10000, 33, 74, 1.5, .1, air, false);
    this.drift(170, ['#ff5a48', '#e8b03a', '#c8242c'], .055); this.birds(20, 302, 66, 21, '#1f130b');
  }
  private grow(n: number, near: number, far: number, tall: number, wide: number, air: Air, inside: boolean) {
    const d = dice(n + 3), g = new THREE.InstancedBufferGeometry(), root: number[] = [], bit: number[] = [], ix: number[] = [], B = 6; for (let b = 0; b < B; b++) { const x = d.in(-.17, .17), z = d.in(-.17, .17), a = d.r() * 6.28, k = d.in(.6, 1.1), q = root.length / 3; for (const [s, h] of [[-1, 0], [1, 0], [-.8, .5], [.8, .5], [0, 1]]) { root.push(x, h, z); bit.push(s, a, k); } if (far > 40) ix.push(q, q + 1, q + 4); else ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2, q + 2, q + 3, q + 4); }
    const at = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const r = Math.sqrt(near * near + d.r() * (far * far - near * near)), p = spot(d.r() * 360, r); at.set([p.x, p.z, land(p.x, p.z), d.r()], i * 4); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(root, 3)); g.setAttribute('bit', new THREE.Float32BufferAttribute(bit, 3)); g.setIndex(ix); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, lights: true, defines: inside ? { INSIDE: 1 } : {}, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...air.u, trace: this.trace.tex, tall: { value: tall }, wide: { value: wide }, spread: { value: inside ? 1 : far > 40 ? 3.4 : 1.6 } }, vertexShader: grass.v, fragmentShader: grass.f })); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = -2; this.group.add(m); this.blades.push({ g, n });
  }
  before(gl: THREE.WebGLRenderer, dt: number) { super.before(gl, dt); const k = gl.getPixelRatio(); this.full ||= k; const share = Math.max(.45, (k / this.full) ** 1.5); for (const b of this.blades) b.g.instanceCount = Math.floor(b.n * share); }
}
/** Ten units of sword, point down in the ground. */
function sword(seed: number) {
  const d = dice(seed * 19 + 2), N = 26, p: number[] = [], ix: number[] = [], nick = Array.from({ length: 5 }, () => [d.in(0, 6), d.in(.05, .16), d.r() < .5 ? 0 : 2]);
  for (let i = 0; i <= N; i++) { const y = -1 + i / N * 7.2, w = .52 + .012 * y; [[-w, 0], [-w * .32, .15], [0, .09], [w * .32, .15], [w, 0], [w * .32, -.15], [0, -.09], [-w * .32, -.15]].forEach(([x, z], j) => { let q = x; for (const [ny, k, s] of nick) if (j === (s ? 4 : 0)) q *= 1 - k * Math.max(0, 1 - Math.abs(y - ny) * 4) * 2; p.push(q, y, z); if (i < N) { const a = i * 8 + j, b = i * 8 + (j + 1) % 8; ix.push(a, b, a + 8, b, b + 8, a + 8); } }); }
  const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); blade.setIndex(ix); blade.computeVertexNormals();
  const bar = tube([v(-1.75, 6.1, 0), v(-1.45, 6.2, 0), v(-.7, 6.34, 0), v(0, 6.4, 0), v(.7, 6.34, 0), v(1.45, 6.2, 0), v(1.75, 6.1, 0)], [.05, .27, .2, .27, .2, .27, .05], 8), pommel = smooth(new THREE.IcosahedronGeometry(.42, 2).scale(1, .95, .7)); pommel.translate(0, 9.35, 0);
  const rings: THREE.Vector3[] = [], rs: number[] = []; for (let i = 0; i <= 30; i++) { rings.push(v(0, 6.5 + i / 30 * 2.6, 0)); rs.push(.19 + .035 * (i % 3 === 0 ? 1 : 0)); } return { steel: join([blade, bar, pommel]), grip: tube(rings, rs, 9) };
}
const SHADOW = `#include <common>
    #include <packing>
    #include <bsdfs>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>`;
/** Colour by place, the same for the soil and for the grass on it, so that far grass melts into the ground. */
const GOLD = `vec3 gold(vec2 p, float h, float gust){ float n = texture2D(grain, p*.021).r, m = texture2D(grain, p*.11).b; vec3 c = mix(vec3(.018, .055, .035), vec3(.04, .12, .052), smoothstep(.08, .2, h)); c = mix(c, vec3(.105, .225, .062), smoothstep(.42, .5, h)); c = mix(c, vec3(.34, .40, .10), smoothstep(.76, .84, h*.86 + gust*.34)); c *= mix(.8, 1.1, smoothstep(.46, .5, n)); return c*(.93 + .14*step(.5, m)); }
  float gusts(vec2 p){ return smoothstep(.5, .68, texture2D(grain, p*.016 - t*vec2(.028, .011)).r + .12*texture2D(grain, p*.07 - t*vec2(.05, .02)).r); }`;
const ground = {
  v: `varying vec3 w;
    #include <common>
    #include <shadowmap_pars_vertex>
    void main(){ vec4 worldPosition = modelMatrix*vec4(position, 1.), mvPosition = viewMatrix*worldPosition; vec3 transformedNormal = normalMatrix*vec3(0., 1., 0.); w = worldPosition.xyz; gl_Position = projectionMatrix*mvPosition;
    #include <shadowmap_vertex>
    }`,
  f: `${SHADOW}
    ${AIR} ${GOLD} ${PRESSED} uniform sampler2D trace; varying vec3 w;
    void main(){ vec2 p = w.xz; float r = length(p), far = distance(w, cameraPosition), n = texture2D(grain, p*.3).b, tr = texture2D(trace, p/${Trace.SPAN}. + .5).b*step(r, 19.); float h = mix(.3 + .18*n, .62, smoothstep(24., 70., r)); vec3 k = gold(p, h, gusts(p)*smoothstep(20., 60., r)); float bare = pressed(p)*step(r, 16.); vec3 dirt = vec3(.15, .12, .06)*(.75 + .5*step(.52, n)); k = mix(k, dirt, .85*bare); k = mix(k, dirt*1.2, .35*tr);
      k *= mix(vec3(.42, .36, .46), vec3(1.), getShadowMask()); k *= light*1.05; float edge = smoothstep(14.62, 14.68, r)*step(r, 14.8); k = mix(k, vec3(1., .86, .5), edge*.55); k = air(k, w); k = omen(k); k += mood*edge*dark*2.5; gl_FragColor = vec4(k, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` };
const grass = {
  v: `attribute vec4 at; attribute vec3 bit; uniform float t, tall, wide, spread; uniform sampler2D grain, trace; varying vec3 w; varying float h, gust, tone;
    #include <common>
    #include <shadowmap_pars_vertex>
    ${PRESSED}
    float gustAt(vec2 p){ return smoothstep(.5, .68, texture2D(grain, p*.016 - t*vec2(.028, .011)).r + .12*texture2D(grain, p*.07 - t*vec2(.05, .02)).r); }
    void main(){ float a0 = at.w*6.283, c = cos(a0), s = sin(a0); vec2 o = mat2(c, -s, s, c)*position.xz*spread, p = at.xy + o; h = position.y; tone = fract(at.w*7.7 + bit.z*3.1); gust = gustAt(p); float H = tall*bit.z*(.7 + .6*fract(at.w*13.)); vec2 lean = vec2(cos(bit.y + a0), sin(bit.y + a0))*.28;
      lean += vec2(.55, .22)*(gust*1.1 + .3 + .1*sin(t*3.3 + p.x*.8 + p.y*.5 + at.w*6.));
      #ifdef INSIDE
        float px = 1./256.; vec2 u = p/${Trace.SPAN}. + .5; vec3 tr = texture2D(trace, u).rgb; vec2 g = vec2(texture2D(trace, u + vec2(px*2., 0.)).b - texture2D(trace, u - vec2(px*2., 0.)).b, texture2D(trace, u + vec2(0., px*2.)).b - texture2D(trace, u - vec2(0., px*2.)).b); vec2 blow = vec2(texture2D(trace, u + vec2(px*2., 0.)).r - texture2D(trace, u - vec2(px*2., 0.)).r, texture2D(trace, u + vec2(0., px*2.)).r - texture2D(trace, u - vec2(0., px*2.)).r);
        lean -= g*2.2; lean -= clamp(blow*5., -1.2, 1.2); H *= 1. - .72*tr.b; H *= 1. - .9*pressed(p);
      #endif
      H *= smoothstep(.9, 2.6, distance(vec3(p.x, at.z, p.y), cameraPosition)); float L = length(lean); lean *= min(1., 1.3/max(L, .001)); vec3 q = vec3(p.x, at.z - .02, p.y); float bow = h*h; q.xz += lean*H*bow; q.y += H*h*(1. - .32*min(1.5, L)*h);
      vec3 d = q - cameraPosition; vec2 side = normalize(vec2(-d.z, d.x)); q.xz += side*bit.x*wide*(1. + .02*length(d))*(1. - .15*h)*smoothstep(.12, .4, H/tall);
      vec4 worldPosition = vec4(q, 1.), mvPosition = viewMatrix*worldPosition; vec3 transformedNormal = normalMatrix*vec3(0., 1., 0.); w = q; gl_Position = projectionMatrix*mvPosition;
      #ifdef INSIDE
        // stored farther away than it is, so that rings and warnings on the ground always lie on top of it
        float push = tone > .9 && tr.b < .12 ? .1 : 2.4; vec4 back = projectionMatrix*(mvPosition + vec4(0., 0., -push, 0.)); gl_Position.z = back.z/back.w*gl_Position.w; 
      #endif
      worldPosition = vec4(p.x, at.z, p.y, 1.);
      #include <shadowmap_vertex>
    }`,
  f: `${SHADOW}
    ${AIR} ${GOLD} varying vec3 w; varying float h, gust, tone;
    void main(){ vec3 V = normalize(w - cameraPosition); float back = pow(max(0., dot(normalize(V.xz), normalize(sun.xz))), 3.); vec3 k = gold(w.xz, h + (tone - .5)*.2, gust); if (tone > .985 && h > .5) k = mix(vec3(.62, .035, .03), vec3(1., .2, .1), step(.78, h)); /* poppies */ k *= light*(1. + .42*back*smoothstep(.3, .6, h)); k *= mix(vec3(.45, .38, .46), vec3(1.), getShadowMask()); k = air(k, w); gl_FragColor = vec4(omen(k), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` };
