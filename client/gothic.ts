// A mason's yard: walls, towers, spires, flying buttresses and lit windows, put together into churches and streets. Used by the plaza and by the ice.
import * as THREE from 'three';
import { AIR, dice, join, many, type Air } from './toon';
const { PI, sin, cos, max } = Math, v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Collects cut stone, roofs and windows in one place, then makes three meshes of it however many buildings there are. */
export class Masonry {
  private stone: THREE.BufferGeometry[] = []; private roof: THREE.BufferGeometry[] = []; private panes: THREE.Matrix4[] = []; private kinds: THREE.Color[] = []; private at = new THREE.Matrix4(); private d;
  constructor(seed: number, private lit = .75) { this.d = dice(seed * 71 + 13); }
  /** Everything built inside fn stands here, turned this way. */
  here(p: THREE.Vector3, turn: number, size: number, fn: () => void) { const was = this.at.clone(); this.at.multiply(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), turn), v(size, size, size))); fn(); this.at.copy(was); }
  private add(g: THREE.BufferGeometry, x: number, y: number, z: number, to = this.stone) { g.translate(x, y, z).applyMatrix4(this.at); to.push(g); }
  /** x, z: the middle. y: the foot. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, to = this.stone) { this.add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, to); }
  /** An eight-sided spire with hooks up its edges and a finial. */
  spire(x: number, y: number, z: number, r: number, h: number, hooks = 4) { this.add(new THREE.ConeGeometry(r, h, 8, 1, true).rotateY(PI / 8), x, y + h / 2, z, this.roof); for (let i = 1; i <= hooks; i++) { const k = i / (hooks + 1), q = r * (1 - k) + r * .05; for (let j = 0; j < 4; j++) { const a = j * PI / 2 + PI / 4; this.add(new THREE.OctahedronGeometry(r * .11), x + cos(a) * q, y + h * k, z + sin(a) * q); } } this.add(new THREE.OctahedronGeometry(r * .17).scale(1, 1.8, 1), x, y + h, z); }
  /** A roof with its ridge along z. */
  gable(x: number, y: number, z: number, w: number, h: number, len: number, to = this.roof) { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]); this.add(new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }), x, y, z - len, to); }
  /** A pane in a wall, facing +z before turning. kind 0: pointed, 1: rose, 2: door. */
  window(x: number, y: number, z: number, w: number, h: number, turn = 0, kind = 0) { this.panes.push(this.at.clone().multiply(new THREE.Matrix4().compose(v(x, y + h / 2, z), new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), turn), v(w, h, 1)))); this.kinds.push(new THREE.Color(kind, kind === 0 && this.d.r() > this.lit ? .06 : this.d.in(.65, 1), this.d.r())); }
  pinnacle(x: number, y: number, z: number, w: number, h: number) { this.box(x, y, z, w, h * .5, w); this.box(x, y + h * .5, z, w * 1.25, h * .05, w * 1.25); this.spire(x, y + h * .54, z, w * .62, h * .5, 2); }
  /** A square tower in three steps, each a little narrower, with buttressed corners. */
  tower(x: number, z: number, w: number, h: number, top: number, y = 0, deep = 0) {
    let q = w, b = y; if (deep) this.box(x, y - deep, z, w * 1.12, deep, w * 1.12); for (let i = 0; i < 3; i++) { const t = h * [.42, .32, .26][i]; this.box(x, b, z, q, t, q); this.box(x, b + t - h * .012, z, q * 1.1, h * .024, q * 1.1); for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.box(x + a * q * .5, b, z + c * q * .5, q * .2, t * .94, q * .2); if (i === 2) this.pinnacle(x + a * q * .5, b + t, z + c * q * .5, q * .2, top * .42 + w * .3); }
      const n = i === 0 ? 1 : 2; for (let s = 0; s < 4; s++) for (let k = 0; k < n; k++) { const o = n === 1 ? 0 : (k - .5) * q * .4, a = s * PI / 2, e = q * .5 + .04, ww = q * (n === 1 ? .3 : .24); this.window(x + sin(a) * e + cos(a) * o, b + t * .2, z + cos(a) * e - sin(a) * o, ww, t * .62, a); } b += t; q *= .88; }
    if (top) this.spire(x, b, z, q * .56, top, 5);
  }
  /** Half an arch thrown from a pier to a wall. from, to: distances along x; it climbs from y0 to y1. */
  flyer(from: number, y0: number, to: number, y1: number, z: number, w: number) { const n = 6; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, f = (k: number) => y0 + (y1 - y0) * sin(k * PI / 2), x0 = from + (to - from) * a, x1 = from + (to - from) * b, l = Math.hypot(x1 - x0, f(b) - f(a)); const g = new THREE.BoxGeometry(l * 1.08, w * 1.5, w); g.rotateZ(Math.atan2(f(b) - f(a), x1 - x0)); this.add(g, (x0 + x1) / 2, (f(a) + f(b)) / 2, z); } }
  /** One opening of a bridge or a cloister: a wall with a pointed arch cut out of it, along x. */
  span(x: number, y: number, z: number, w: number, h: number, d: number, open = .74) {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(-w / 2, h)]), q = w * open / 2, top = h * .86, sp = max(.02, top - q * 1.732), hole = new THREE.Path(); hole.moveTo(-q, .01); hole.lineTo(-q, sp); for (let i = 1; i <= 6; i++) { const a = PI - i / 6 * PI / 3; hole.lineTo(q + cos(a) * 2 * q, sp + sin(a) * 2 * q); } for (let i = 5; i >= 0; i--) { const a = i / 6 * PI / 3; hole.lineTo(-q + cos(a) * 2 * q, sp + sin(a) * 2 * q); } hole.lineTo(q, .01); hole.lineTo(-q, .01); s.holes.push(hole); this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), x, y, z - d / 2);
  }
  /** A great church, front at z = 0 and facing +z. */
  church(w: number, h: number, len: number) {
    const tw = w * .56, tx = w / 2 + tw * .52, side = w * .55; this.box(0, 0, -len / 2, w, h, len); this.gable(0, h, 0, w * 1.05, h * .42, len); this.gable(0, h, .25, w * 1.0, h * .46, .5, this.stone); for (const s of [-1, 1]) { this.pinnacle(s * w * .5, h * .98, .3, w * .07, h * .36); }
    this.spire(0, h * 1.44, 0, w * .035, h * .2, 1);
    // the front: three doors, a gallery, and the rose
    for (const [x, k] of [[0, 1], [-.33, .72], [.33, .72]]) { for (let i = 0; i < 3; i++) { const q = w * (.27 - i * .03) * k; this.span(x * w, 0, .9 - i * .3 + .1, q * 1.25, h * (.36 - i * .02) * k, .3, .8); } this.window(x * w, 0, .3, w * .2 * k, h * .29 * k, 0, 2); this.gable(x * w, h * .36 * k, 1.2, w * .3 * k, h * .13, .3, this.stone); }
    for (let i = 0; i < 9; i++) this.window((i - 4) * w * .098, h * .465, .06, w * .07, h * .11); this.box(0, h * .43, .2, w, h * .02, .7); this.box(0, h * .6, .2, w, h * .02, .7); this.window(0, h * .645, .08, w * .52, w * .52, 0, 1); for (const s of [-1, 1]) this.window(s * w * .37, h * .66, .06, w * .1, h * .24); this.window(0, h * 1.12, .32, w * .12, h * .15);
    for (const s of [-1, 1]) {
      this.here(v(s * tx, 0, -tw * .45), 0, 1, () => this.tower(0, 0, tw, h * 1.35, h * .85)); this.box(s * (w / 2 + side / 2), 0, -(tw + (len - tw) / 2), side, h * .5, len - tw);
      for (let z = -tw * 1.35, i = 0; z > -len + 1; z -= w * .36, i++) { const px = s * (w / 2 + side * 1.35); this.box(px, 0, z, w * .13, h * .62, w * .1); this.pinnacle(px, h * .62, z, w * .1, h * .4); this.flyer(px, h * .6, s * w * .5, h * .9, z, w * .045); this.flyer(px, h * .42, s * w * .5, h * .68, z, w * .04); this.window(s * (w / 2 + .05), h * .58, z - w * .18, w * .16, h * .34, s * PI / 2); this.window(s * (w / 2 + side + .05), h * .1, z - w * .18, w * .17, h * .32, s * PI / 2); this.pinnacle(s * w * .5, h, z, w * .05, h * .2); }
    }
    this.here(v(0, 0, -len * .62), 0, 1, () => { this.tower(0, 0, w * .82, h * 1.95, h * 1.55); });
  }
  /** A tall thin house with a steep roof. */
  house(w: number, h: number, len: number, deep = 0) { const d = this.d; if (deep) this.box(0, -deep, -len / 2, w * 1.06, deep, len * 1.04); this.box(0, 0, -len / 2, w, h, len); this.gable(0, h, .3, w * 1.16, w * d.in(.8, 1.25), len + .6); this.gable(0, h, .05, w, w * .75, .1, this.stone); const rows = max(1, Math.round(h / 3.6)), n = max(1, Math.round(w / 2)); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n * .9; this.window(x, h * (r + .22) / rows, .05, w / n * .42, h / rows * .56); } for (const s of [-1, 1]) for (let i = 0; i < 2; i++) this.window(s * (w / 2 + .05), h * .55, -len * (.3 + .4 * i), 1, h * .24, s * PI / 2); if (d.r() < .5) this.pinnacle(w * .4, h, -.5, w * .13, h * .5); if (d.r() < .55) this.box(-w * .3, h, -len * .6, w * .16, w * 1.2, w * .16); }
  build(air: Air, o: { stone: THREE.Material; roof: THREE.Material; line: THREE.Material; glass: string; second?: string }) {
    const g = new THREE.Group(); for (const [list, m] of [[this.stone, o.stone], [this.roof, o.roof]] as const) if (list.length) { const q = join(list); g.add(new THREE.Mesh(q, m), new THREE.Mesh(q, o.line)); }
    if (this.panes.length) g.add(many(new THREE.PlaneGeometry(1, 1), pane(air, o.glass, o.second ?? o.glass), this.panes, undefined, this.kinds)); return g;
  }
}
/** Leaded glass with a light behind it: the arch, the bars and the rose are all drawn here. */
function pane(air: Air, color: string, second: string) {
  return new THREE.ShaderMaterial({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { ...air.u, one: { value: new THREE.Color(color) }, two: { value: new THREE.Color(second) } },
    vertexShader: 'varying vec2 p; varying vec3 w, kind; varying float tall; void main(){ mat4 m = modelMatrix*instanceMatrix; tall = length(m[1].xyz)/length(m[0].xyz)*2.; p = vec2(uv.x*2. - 1., uv.y*tall); kind = instanceColor; w = (m*vec4(position, 1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }',
    fragmentShader: `${AIR} uniform vec3 one, two; varying vec2 p; varying vec3 w, kind; varying float tall;
      float arch(vec2 q, float r){ float s = max(0., tall - 1.7320508); q.x = abs(q.x); return q.y < s ? r - q.x : r + 1. - length(vec2(q.x + 1., q.y - s)); }
      void main(){ float wide = fwidth(p.x)*.8, e, bar = 0.; float n = texture2D(grain, w.xy*.13 + w.z*.17 + kind.b).g; vec3 c = mix(one, two, step(.62, fract(kind.b*7.1)));
        if (kind.r > .5 && kind.r < 1.5) { vec2 q = p - vec2(0., 1.); float r = length(q), a = atan(q.y, q.x); e = 1. - r; float s = abs(fract(a/6.28318*12.) - .5)*.5236*r; bar = max(1. - smoothstep(.02, .02 + wide, s)*step(.25, r), 1. - smoothstep(.03, .03 + wide, abs(r - .27))); bar = max(bar, 1. - smoothstep(.03, .03 + wide, abs(r - .66))); vec2 f = vec2(cos(floor(a/6.28318*12. + .5)*.5236), sin(floor(a/6.28318*12. + .5)*.5236))*.82; c = mix(c, two, smoothstep(.13, .12, length(q - f))); c *= mix(1.25, .8, r); }
        else if (kind.r > 1.5) { e = arch(p, 1.); bar = 1. - smoothstep(.03, .03 + wide, abs(p.x)); c *= mix(1.1, .12, smoothstep(0., .8, p.y/tall)); }
        else { e = arch(p, 1.); bar = 1. - smoothstep(.05, .05 + wide, abs(p.x)); bar = max(bar, 1. - smoothstep(.04, .04 + wide, abs(fract(p.y*.7) - .5)/.7)); c *= mix(1.15, .7, p.y/tall); }
        if (e < 0.) discard; bar = max(bar, 1. - smoothstep(.12, .12 + wide, e)); c *= mix(.75, 1.15, step(.3, n)); vec3 k = mix(c*kind.g*1.35, shade*.12, bar); k = air(k, w); gl_FragColor = vec4(mix(k, omen(k), .75) + mood*dark*(1. - bar)*kind.g*.9, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
