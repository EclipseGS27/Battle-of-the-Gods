// The Gilded Lie: a marble plaza above the clouds, in front of a church too big for people. The sun here never sets, because it was never there: a Wrath puts it out.
// Our own answer to the most loved place in the Souls games, the city of the gods at sunset. Nothing in it is copied: the layout, the shapes and the black sun are ours.
import * as THREE from 'three';
import { loader } from './gltf'; import { RULES } from '../src/sim/data'; import { Vista } from './vista'; import type { Surface } from './arena'; import { Masonry } from './gothic';
import { AIR, block, dice, drawn, heading, ink, many, sky, spot, toon, Trace } from './toon';
const SUN: [number, number] = [293, 9], CHURCH = 317, FAR = 84, R = RULES.arena, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), { PI } = Math, inward = (p: THREE.Vector3) => Math.atan2(-p.x, -p.z);
export class Plaza extends Vista {
  surface: Surface = 'marble';
  constructor() {
    super({ sun: heading(...SUN), light: '#ffd9ae', shade: '#5d4a7c', haze: '#c47a80', glare: '#f0a070', near: 46, far: 240, night: [.32, .27, .5], pool: [1.28, 1.06, .82] }, new Trace(8, .9, .9), { sunRound: SUN[0], lampLow: -1.5, ground: '#7a4a58' });
    const air = this.air, g = this.group, line = ink(air, { color: '#1d1024' }), thin = ink(air, { color: '#241430', width: .0011 }), d = dice(31);
    g.add(sky(air, { clouds: 'sky-dusk', up: '#2b2a5c', mid: '#a4567c', low: '#ffab6a', cloud: ['#5e4478', '#cf7480', '#ffd6a0'], disc: '#fff0c4', size: 4.6, lie: true }));
    const marble = toon(air, { color: '#e6d8c8', brush: .45, grain: .09, brick: .95 }), gilt = toon(air, { color: '#d79a3e', brush: .6, grain: .12, brick: .7 }), plain = toon(air, { color: '#e2d3c4', brush: .5, grain: .2 });
    // the church, and the bridge to its doors
    const m = new Masonry(3, .9), at = spot(CHURCH, FAR); m.here(at, inward(at), 1, () => {
      m.here(v(0, 4, 0), 0, .62, () => m.church(19, 27, 62)); m.box(0, -26, -22, 56, 30, 46); for (let i = 0; i < 10; i++) m.box(0, -3, 1 + i * .9, 18 - i * .7, 7 - i * .7, 1); const L = FAR - 23; m.box(0, -2.2, 9 + (L - 9) / 2, 9, 2.2, L - 9); for (let z = 14, i = 0; z < L; z += 7, i++) { for (const s of [-1, 1]) { m.pinnacle(s * 4.6, 0, z, .7, 4.4); m.box(s * 4.5, 0, z + 3.5, .4, .9, 7); } m.box(0, -26, z, 7, 24, 1.6); }
      // wings either side, one arch after another
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (22 + i * 6.4); m.span(x, 4, -9, 6.4, 10 - i * .7, 3); m.box(x, -26, -9, 6.4, 30, 5); m.pinnacle(x + s * 3.2, 14 - i * .7, -9, .9, 5); m.window(x, 11.6 - i * .7, -7.4, 1.2, 1.2, 0, 1); }
    });
    // the city, up to its waist in cloud
    for (let i = 0; i < 40; i++) { const a = i / 40 * 360 + d.in(-3.5, 3.5), off = Math.abs(((a - CHURCH + 540) % 360) - 180), r = d.in(72, 160), p = spot(a, r, -14); if (off < 34 && r < 130) continue; if (Math.abs(((a - SUN[0] + 540) % 360) - 180) < 11) continue; m.here(p, inward(p) + d.in(-.5, .5), 1, () => { const k = d.r(); if (k < .42) m.tower(0, 0, d.in(6, 9), d.in(18, 30), d.in(9, 17), 0, 12); else if (k < .8) m.house(d.in(7, 11), d.in(12, 20), d.in(12, 20), 12); else m.church(d.in(6, 8), d.in(12, 15), 22); }); }
    // a broken causeway behind you
    const c = spot(118, 58, -12); m.here(c, inward(c), 1, () => { for (let i = -5; i < 6; i++) if (i !== 1) { m.span(i * 9, 0, 0, 9, 17 - (i === 0 || i === 2 ? 5 : 0), 4); m.box(i * 9, -14, 0, 9, 14, 5); m.pinnacle(i * 9 + 4.5, i === 0 || i === 2 ? 12 : 17, 0, 1, 5); } });
    g.add(m.build(air, { stone: marble, roof: gilt, line: thin, glass: '#ffb04a', second: '#ff7a5a' }));
    // giants, praying to a light that is not there
    const robe = toon(air, { color: '#d9c9ba', brush: .6, grain: .16, runes: true, colors: true }), feet = [346, 262, 32, 82, 150, 205].map((a) => spot(a, 40, .4)); for (const p of feet) { const o = new THREE.Group(), b = block(5.8, 3, 5.8, 4); o.add(drawn(b, plain, line)); o.children[0].position.y = -1.4; const s = drawn(new THREE.CylinderGeometry(3.2, 4.4, 26, 8).toNonIndexed(), plain, thin); s.position.y = -15.6; o.add(s); o.position.copy(p); o.rotation.y = inward(p); g.add(o); }
    loader.load('./env/warden.glb', (x) => x.scene.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; this.group.add(many(q.geometry, robe, feet.map((p) => new THREE.Matrix4().compose(p.clone().setY(.5), new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), inward(p)), v(.52, .52, .52))), line)); }));
    // the plaza's edge, and a low rail round the fight
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(24, 21, 16, 64, 1, true), marble); drum.position.y = -8.02; const lip = drawn(new THREE.TorusGeometry(24, .34, 6, 72).rotateX(PI / 2), plain, thin); g.add(drum, lip);
    const posts: THREE.Matrix4[] = [], rails: THREE.Matrix4[] = [], N = 40; for (let i = 0; i < N; i++) { const a = i / N * 360, turn = -(a + 90) * PI / 180; if (i % 10 === 3 || i % 10 === 4) continue; posts.push(new THREE.Matrix4().compose(spot(a, R + 1, .3), new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), turn), v(1, 1, 1))); if (i % 10 !== 2 && d.r() > .14) rails.push(new THREE.Matrix4().compose(spot(a + 4.5, R + 1, .42), new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), turn - 4.5 * PI / 180), v(1, 1, 1))); } g.add(many(block(.5, .75, .5, 2), plain, posts, thin), many(block(2.1, .2, .36, 5), plain, rails, thin));
    this.clouds(); this.drift(120, ['#ffe9b8', '#ffc56a', '#fff6e0'], .05); this.birds(16, 292, 72, 20, '#2a1634');
    this.glass(24, MARBLE);
  }
  touch() { /* marble remembers nothing */ }
  /** The sea of cloud: thin sheets one above another, each with less in it, so that it heaps up. */
  private clouds() {
    const N = 7, g = new THREE.CircleGeometry(290, 64).rotateX(-PI / 2); for (let i = 0; i < N; i++) { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...this.air.u, k: { value: i / (N - 1) } }, vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix*vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }',
      fragmentShader: `${AIR} uniform float k; varying vec3 w; float heap(vec2 p){ vec2 q = p*.0045 + t*vec2(.0011, .0006); return texture2D(grain, q).r*.62 + (1. - texture2D(grain, q*2.7 + .3).g)*.3 + (1. - texture2D(grain, q*7. - t*.0008).g)*.12; }
        void main(){ float r = length(w.xz), h = heap(w.xz); if (k > 0. && h < .46 + k*.26 + .1*smoothstep(60., 25., r)) discard; float s = h - heap(w.xz + sun.xz*7.); vec3 c = mix(vec3(.30, .17, .36), vec3(.78, .36, .40), smoothstep(-.01, .0, s + k*.05 - .02)); c = mix(c, vec3(1.05, .68, .44), smoothstep(.02, .03, s + k*.05)); c = air(c, w); gl_FragColor = vec4(omen(c), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); m.position.y = -9.5 + i * .85; m.renderOrder = -4; this.group.add(m); }
  }
}
const MARBLE = `#include <common>
    #include <packing>
    #include <bsdfs>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    ${AIR} uniform sampler2D tDiffuse; varying vec4 at; varying vec3 w;
    float ln(float x, float d){ float f = fwidth(x)*.8; return 1. - smoothstep(d, d + f + .004, abs(x)); }
    void main(){ vec2 p = w.xz; float r = length(p), a = atan(p.y, p.x)/6.28318, far = distance(w, cameraPosition); vec3 V = (cameraPosition - w)/far;
      // slabs laid in rings, every other one turned half a stone
      float ring = floor(r/1.9), n = max(6., floor((ring + .5)*1.9*6.28318/2.6)), s = a*n + fract(ring*.5), id = fract(sin(ring*41.3 + floor(s)*17.7)*437.5), seam = max(ln(fract(r/1.9) - .5 - .5*sign(fract(r/1.9) - .5), .012), ln((fract(s) - .5 - .5*sign(fract(s) - .5))*6.28318*r/n, .022));
      float vein = texture2D(grain, p*.09 + id*3.).r, fine = texture2D(grain, p*.23 + id).b; vec3 k = mix(vec3(.62, .52, .46), vec3(.76, .66, .58), step(.45, id)); k = mix(k, vec3(.50, .40, .42), smoothstep(.022, .010, abs(vein - .5))*.55); k *= .93 + .1*step(.5, fine);
      // a sun of gold and dark stone let into the floor
      float sixteen = abs(fract(a*16.) - .5)*2., spike = step(r, mix(10.4, 5.6, sixteen))*step(5.5, r), eight = abs(fract(a*8. + .25) - .5)*2.; vec3 gold = vec3(.86, .50, .13)*(.8 + .35*step(.48, fine)), dusk = vec3(.20, .12, .24); k = mix(k, dusk, step(r, 5.5)*.86); float half1 = step(.5, fract(a*16.)); k = mix(k, mix(dusk*1.9, vec3(.70, .42, .34), half1), spike*.62); k = mix(k, gold, step(5.5, r)*step(r, 10.5)*ln(r - mix(10.4, 5.6, sixteen), .09)); k = mix(k, gold*.8, step(r, mix(4.6, 1.7, eight))*step(1.5, r)*step(.5, fract(a*8. + .25))); k = mix(k, gold, step(1.5, r)*step(r, 4.7)*ln(r - mix(4.6, 1.7, eight), .05)); k = mix(k, gold, max(ln(r - 5.5, .09), ln(r - 11., .11))); k = mix(k, dusk, ln(r - 11.35, .06)*.8); k = mix(k, gold, ln(r - 1.1, .06)); k *= 1. - mix(.12, .5, step(11., r))*seam*(1. - smoothstep(20., 60., far));
      float wear = smoothstep(.055, .035, abs(texture2D(grain, p*.05).g - .5) + .12*vein); k *= 1. - .35*wear;
      float shadow = getShadowMask(); k *= mix(shade*1.15, light*1.02, shadow*(.62 + .38*step(.0, sun.y)));
      vec2 f = at.xy/at.w + (vec2(fine, vein) - .5)*.012*(1. + 2.*wear); vec3 mir = texture2D(tDiffuse, clamp(f, .002, .998)).rgb; float fr = .1 + .62*pow(1. - max(0., V.y), 3.); k = mix(k, mir, fr*(1. - .7*wear)*(1. - .4*seam*step(11., r)));
      vec3 H = reflect(-V, vec3(0., 1., 0.)); k += light*smoothstep(.93, .96, dot(normalize(H*vec3(1., .35, 1.)), normalize(sun*vec3(1., .35, 1.))) + (fine - .5)*.03)*.14*(1. - dark)*shadow;
      float edge = smoothstep(14.62, 14.68, r)*step(r, 14.78); k = mix(k, vec3(1.1, .8, .42), edge*.8); k = air(k, w); k = mix(k, omen(k), .9); k += mood*edge*dark*2.2 + mood*spike*dark*.35; gl_FragColor = vec4(k, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
