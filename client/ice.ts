// The Sleepless Ice: a frozen lake in the middle of a city that keeps its lamps lit for nobody. The moon is too close, and something under the ice is still swimming.
// Our own answer to the moonlit valley city of the Souls games. Nothing in it is copied: the lake, the layout and the thing below are ours.
import * as THREE from 'three';
import { loader } from './gltf'; import { RULES } from '../src/sim/data'; import { Vista } from './vista'; import type { Surface } from './arena'; import { Masonry } from './gothic';
import { AIR, block, boulder, dice, drawn, heading, ink, many, range, ridge, rough, sky, spot, toon, Trace, tree } from './toon';
const MOON: [number, number] = [295, 10.5], CHURCH = 319, R = RULES.arena, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), { PI } = Math, inward = (p: THREE.Vector3) => Math.atan2(-p.x, -p.z), step = THREE.MathUtils.smoothstep;
export class Ice extends Vista {
  surface: Surface = 'snow';
  constructor() {
    // trodden snow takes about half a minute to blow over again
    super({ sun: heading(...MOON), light: '#cfe0ff', shade: '#324a80', haze: '#3d5c8c', glare: '#4d72a8', near: 40, far: 210, night: [.6, .68, .9], pool: [1.3, 1.16, .92] }, new Trace(256, .9, .9990), { sunRound: MOON[0], lampLow: .3, ground: '#22345c' });
    const air = this.air, g = this.group, line = ink(air, { color: '#050914' }), thin = ink(air, { color: '#080e1e', width: .0012 }), d = dice(67);
    g.add(sky(air, { clouds: 'sky-lake', up: '#050a1c', mid: '#10244c', low: '#3a5f90', cloud: ['#101d3c', '#22395f', '#6f90bb'], disc: '#ffffff', size: 5.6, stars: 1.1, moon: true, aurora: true }));
    // the shore climbs away from the ice in all directions, and mountains close it in
    const open = (a: number) => step(Math.abs(((a - MOON[0] + 540) % 360) - 180), 6, 40), high = (a: number, k: number, x: number, z: number) => { const r = Math.hypot(x, z); return -1.3 + 3.1 * step(r + 3 * rough(x * .07, 0, z * .07), 36, 47) + 6 * step(r, 48, 100) * (.7 + .3 * open(a)) + step(k, .5, 1) * (6 + 32 * open(a)) * Math.max(.1, 2.1 * ridge(x * .015, 0, z * .015) - .9) + 1.4 * rough(x * .06, 2, z * .06) * step(r, 42, 60); };
    const land = (a: number, r: number) => { const p = spot(a, r); return high(a, ((r - 33) / 165) ** (1 / 1.25), p.x, p.z); };
    g.add(new THREE.Mesh(range(33, 198, 300, 40, high), toon(air, { color: '#5d6e92', brush: .9, grain: .05, strata: .8, moss: '#8ea9d6', side: .8 })));
    // the city
    const stone = toon(air, { color: '#8290ac', brush: .6, grain: .1, brick: .8, moss: '#a3bbe2' }), slate = toon(air, { color: '#45557c', brush: .7, grain: .16, brick: .6, moss: '#9db6df' }), m = new Masonry(8, .62), at = spot(CHURCH, 84, 0); at.y = land(CHURCH, 84) - 1; m.here(at, inward(at), 1, () => { m.here(v(0, 0, 0), 0, .72, () => m.church(15, 22, 46)); m.box(0, -14, -18, 34, 14, 38); for (let i = 0; i < 12; i++) m.box(0, -7, 1 + i * 1.2, 16 + i * .5, 7 - i * .56, 1.3); });
    let row = 0; for (const [r, n, h] of [[54, 26, 5.5], [68, 30, 7.5], [84, 30, 10], [104, 28, 13]] as const) { row++; for (let i = 0; i < n; i++) { const a = (i + (row % 2) * .5) / n * 360 + d.in(-2.5, 2.5), off = Math.abs(((a - CHURCH + 540) % 360) - 180), moon = Math.abs(((a - MOON[0] + 540) % 360) - 180); if (off < [13, 15, 19, 22][row - 1] || (moon < 10 && row > 1) || d.r() < .12) continue; const p = spot(a, r + d.in(-4, 4)); p.y = land(a, Math.hypot(p.x, p.z)) - .6; m.here(p, inward(p) + d.in(-.25, .25), 1, () => { const k = d.r(); if (k < .68) m.house(d.in(4, 7), h * d.in(.7, 1.15), d.in(7, 12), 6); else if (k < .95) m.tower(0, 0, d.in(3, 4.5), h * d.in(1.3, 1.8), h * d.in(.6, 1), 0, 6); else m.church(5, h, 15); }); } }
    // a bridge over the far end, its feet in the ice
    const b = spot(222, 41, -1); m.here(b, inward(b), 1, () => { for (let i = -4; i <= 4; i++) { m.span(i * 7.4, 0, 0, 7.4, 9.5, 3.6, .8); for (const s of [-1, 1]) m.pinnacle(i * 7.4 + 3.7, 9.5, s * 1.6, .7, 3.4); } m.box(0, 9.5, 0, 67, .5, 4.2); m.here(v(0, 9.6, 0), 0, 1, () => m.tower(0, 0, 4.4, 9, 7)); });
    g.add(m.build(air, { stone, roof: slate, line: thin, glass: '#ffae52', second: '#ffd08a' }));
    // the keepers, frozen where they stood
    const robe = toon(air, { color: '#93a3c2', brush: .6, grain: .16, runes: true, colors: true, moss: '#dfebfb' }), stand: [number, number, number][] = [[346, 39, .53], [276, 40, .53], [24, 40, .56], [96, 39, .52], [160, 41, .56]]; loader.load('./env/warden.glb', (x) => x.scene.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; this.group.add(many(q.geometry, robe, stand.map(([a, r, s]) => { const p = spot(a, r, -.9); return new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, inward(p), (a % 7 - 3) * .012)), v(s, s, s)); }), line)); }));
    // bare trees with snow along their branches
    const bark = toon(air, { color: '#39405c', brush: .7, grain: .25, moss: '#d9e6f8' }); for (const [s, a, r, h] of [[8, 359, 38, 13], [15, 262, 39, 11], [29, 62, 40, 16], [21, 124, 38, 14], [34, 190, 43, 12], [47, 8, 43, 12]] as const) { const o = drawn(tree(s, { tall: h, thick: h * .055, forks: 3, depth: 4, bend: .3, spread: .9, roots: 7 }).wood, bark, thin); o.position.copy(spot(a, r, land(a, r) - .3)); g.add(o); }
    // the edge of the fight: ice heaved up in plates
    const pale = toon(air, { color: '#8fb6dc', brush: .5, grain: .3, moss: '#e6f1ff', through: .8 }), plates: THREE.Matrix4[] = []; for (let i = 0; i < 46; i++) { if (d.r() < .2) continue; const a = i / 46 * 360 + d.in(-2, 2); plates.push(new THREE.Matrix4().compose(spot(a, R + 1.1 + d.in(-.1, .3), d.in(-.12, .06)), new THREE.Quaternion().setFromEuler(new THREE.Euler(d.in(-.5, .1), -(a + 90) * PI / 180 + d.in(-.3, .3), d.in(-.3, .3), 'YXZ')), v(d.in(.6, 1.2), d.in(.6, 1.2), d.in(.7, 1.1)))); } g.add(many(block(1.7, .55, 1, 6), pale, plates, thin));
    const drifts: THREE.Matrix4[] = []; for (let i = 0; i < 26; i++) { const s = d.in(.7, 2.2); drifts.push(new THREE.Matrix4().compose(spot(d.r() * 360, d.in(20, 33), -.2 * s), new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), d.r() * 6), v(s * 1.8, s * .55, s * 1.2))); } g.add(many(boulder(6, 3), stone, drifts, thin));
    this.drift(420, ['#ffffff', '#dce9ff', '#b9cff0'], .036); this.glass(60, ICE);
  }
}
const ICE = `#include <common>
    #include <packing>
    #include <bsdfs>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    ${AIR} uniform sampler2D tDiffuse, trace; varying vec4 at; varying vec3 w;
    float cracks(vec2 p){ float a = texture2D(grain, p*.035).r, b = texture2D(grain, p*.021 + .4).r, c = texture2D(grain, p*.09 + .2).r; float x = abs(a - .5 + (c - .5)*.10), y = abs(b - .52 - (c - .5)*.12); float f = fwidth(a)*.7; return max(1. - smoothstep(.0018, .0036 + f, x), .8*(1. - smoothstep(.0012, .0028 + f, y))); }
    /** The swimmer. x: inside it. y: its lamps. z: how near its middle. */
    vec3 swimmer(vec2 p){ float T = t*.16; vec2 o = vec2(1.2*sin(T*.37), 1.2*cos(T*.29)); p -= o; float R0 = 8., head = T, a = atan(p.y, p.x), s = mod(head - a, 6.28318); float r = length(p), L = 2.5; if (s > L) { if (s < 6.18) return vec3(0.); s -= 6.28318; }
      float x = max(0., s)/L, sway = .75*sin(s*4.2 - t*1.5)*x, d = r - R0 - sway, wide = 1.55*pow(max(0., 1. - x), .75)*smoothstep(-.10, .16, s) ; float fin = .95*exp(-pow((s - .55)*7., 2.)) + .7*exp(-pow((s - 1.25)*9., 2.)) + .9*exp(-pow((s - 2.28)*8., 2.)); float in0 = smoothstep(.08, -.02, abs(d) - wide), in1 = smoothstep(.08, -.02, abs(d) - wide - fin*(.8 + .2*sin(t*1.5 - s*3.)))*.75;
      float beads = abs(fract(s*7.) - .5)/7.*r, line = smoothstep(.15, .10, length(vec2(beads*1.6, abs(d) - wide*.55)))*step(.25, s); float eye = smoothstep(.19, .13, length(vec2((s - .13)*r, abs(d) - .5))); float ribs = step(.5, fract(s*9.))*step(.4, s)*smoothstep(.0, .5, wide - abs(d))*.25; float rim = smoothstep(.16, .03, abs(abs(d) - wide - fin*(.8 + .2*sin(t*1.5 - s*3.))*step(.02, fin)))*step(.02, wide); return vec3(max(in0, in1), line*.9 + eye*1.8 + rim*.22, ribs*in0); }
    void main(){ vec2 p = w.xz; float r = length(p), far = distance(w, cameraPosition); vec3 V = (cameraPosition - w)/far; vec2 under = V.xz/max(.3, V.y);
      vec2 u = p/${Trace.SPAN}. + .5, b0 = abs(u - .5); float trod = max(b0.x, b0.y) < .49 ? texture2D(trace, u).b : 0.;
      float n = texture2D(grain, p*.05).r, m = texture2D(grain, p*.19).b, fine = texture2D(grain, p*.6).b;
      // black water, the thing in it, then cracks at two depths, then the skin of the ice
      vec3 k = mix(vec3(.016, .065, .15), vec3(.035, .135, .25), smoothstep(.42, .46, texture2D(grain, (p - under*2.4)*.045).r)); vec3 sw = swimmer(p - under*1.5); k = mix(k, vec3(.002, .006, .022), sw.x*.92); k += vec3(.02, .06, .10)*sw.z; k += mix(vec3(.12, .75, .95), mood*2.2 + .2, dark)*sw.y*(.75 + .25*sin(t*2.));
      k += vec3(.07, .17, .28)*cracks(p - under*.75 + 7.)*.8; float top = cracks(p); k = mix(k, vec3(.40, .60, .84), top*.7); k = mix(k, vec3(.10, .22, .38), .32*smoothstep(.5, .53, m*.5 + n*.5));
      vec2 f = at.xy/at.w + (vec2(m, n) - .5)*vec2(.018, .03); vec3 mir = texture2D(tDiffuse, clamp(f, .002, .998)).rgb; float fr = .08 + .8*pow(1. - max(0., V.y), 2.8); k = mix(k, mir, min(.8, fr)*(1. - .65*sw.x));
      // rings cut into the ice, and the snow that lies on it until somebody walks there
      float cut = max(1. - smoothstep(.05, .09, abs(r - 5.)), 1. - smoothstep(.06, .11, abs(r - 11.))); float a = atan(p.y, p.x)/6.28318; cut = max(cut, (1. - smoothstep(.04, .08, abs(fract(a*8.) - .5)*.7854*r))*step(5., r)*step(r, 11.)); k = mix(k, vec3(.55, .76, .95), cut*.5);
      float depth = n*.75 + m*.3 + .02*fine + .22*smoothstep(12.5, 17.5, r) - .55*trod, snow = smoothstep(.605, .615, depth), lip = smoothstep(.585, .595, depth) - snow; vec2 e = vec2(.02, 0.); float slope = texture2D(grain, (p + sun.xz*.35)*.05).r*.75 + texture2D(grain, (p + sun.xz*.35)*.19).b*.3 - n*.75 - m*.3; vec3 white = mix(vec3(.24, .35, .64), vec3(.46, .60, .88), smoothstep(.012, .0, slope)); k = mix(k, white, snow); k *= 1. - .4*max(0., lip);
      float shadow = getShadowMask(); k *= mix(vec3(.38, .44, .66), vec3(1.), shadow);
      vec3 H = reflect(-V, normalize(vec3((m - .5)*.10, 1., (n - .5)*.10))); float gl = dot(normalize(H*vec3(1., .45, 1.)), normalize(sun*vec3(1., .45, 1.))); k += light*(smoothstep(.985, .989, gl + (m - .5)*.02 + (fine - .5)*.012)*.28)*(1. - snow*.85)*(1. - dark)*shadow; k += vec3(.8, .9, 1.)*snow*step(.985, fract(sin(dot(floor(p*14.), vec2(12.98, 78.23)))*43758.5 + t*.12))*smoothstep(16., 5., far)*.5;
      float edge = smoothstep(14.62, 14.68, r)*step(r, 14.78); k = mix(k, vec3(.65, .95, 1.1), edge*.7); k = air(k, w); k = mix(k, omen(k), .82) + mood*edge*dark*2. + mood*sw.y*dark*1.6; gl_FragColor = vec4(k, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
