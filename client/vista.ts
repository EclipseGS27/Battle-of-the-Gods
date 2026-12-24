// The parts the two open-air stages have in common: sun, sky, lanterns, birds, and leaves on the wind.
import * as THREE from 'three';
import { Crowd, type Arena, type Surface } from './arena';
import { AIR, Air, dice, heading, Trace, type Paint } from './toon';
export abstract class Vista implements Arena {
  group = new THREE.Group(); abstract surface: Surface; protected air: Air; protected trace: Trace; protected lamps: Crowd; private lamp = new THREE.DirectionalLight('#fff', 3); private hemi = new THREE.HemisphereLight('#fff', '#555', 2); private t = 0; private want = new THREE.Color(); private wantDark = 0; private dark = 0; private flare = 0;
  constructor(paint: Paint, trace: Trace, o: { sunRound: number; lampLow: number; ground: string }) {
    this.air = new Air(paint); this.trace = trace; this.lamps = new Crowd(dice(5).r, 40, 24, o.lampLow, 1.1, 300);
    // the drawn sun hangs low where it looks best; the one that casts shadows stands higher, or they would run off the stage
    const s = this.lamp; s.color.set(paint.light); s.position.copy(heading(o.sunRound, 46)).multiplyScalar(22); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); const c = s.shadow.camera; c.left = c.bottom = -17; c.right = c.top = 17; c.near = 1; c.far = 50; s.shadow.bias = -.0006; s.shadow.normalBias = .03; this.hemi.color.set(paint.haze); this.hemi.groundColor.set(o.ground); this.group.add(s, s.target, this.hemi, this.lamps.points);
  }
  follow(colors: string[], worship: number[]) { this.lamps.follow(colors, worship); }
  omen(color: string | null) { if (color) this.want.set(color); this.wantDark = color ? 1 : 0; }
  flash(k: number) { this.flare = Math.max(this.flare, k); }
  touch(x: number, z: number, r: number, power: number) { this.trace.push(x, z, r, power); }
  tick(dt: number) { const u = this.air.u; this.t += dt; const k = 1 - Math.exp(-dt * (this.wantDark ? 9 : 2.2)); (u.mood.value as THREE.Color).lerp(this.want, this.dark < .05 ? 1 : k); this.dark += (this.wantDark * .86 - this.dark) * k; this.flare = Math.max(0, this.flare - dt * 3); u.t.value = this.t; u.dark.value = this.dark; u.flare.value = this.flare; this.lamp.intensity = 3 - 1.4 * this.dark; this.hemi.intensity = 2 - this.dark; this.lamps.tick(dt); }
  before(gl: THREE.WebGLRenderer, dt: number) { this.trace.tick(gl, dt); }
  dispose() { this.trace.dispose(); }
  /** Leaves, petals or chaff carried round the stage by the wind. */
  protected drift(n: number, colors: string[], size: number) {
    const d = dice(77), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4), c = new Float32Array(n * 3), q = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 0, 0, -.55, 1, 0, 0, 0, 0, .55], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < n; i++) { at.set([d.r(), d.r(), d.r(), d.r()], i * 4); q.set(colors[i % colors.length]).toArray(c, i * 3); } g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('tint', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...this.air.u, size: { value: size } }, vertexShader: `attribute vec4 at; attribute vec3 tint; uniform float t, size; varying vec3 w, c; void main(){ float k = fract(at.y - t*(.03 + .03*at.w)), s = size*(.6 + .8*at.w)*smoothstep(0., .06, k)*smoothstep(1., .9, k); vec3 o = vec3(mod(at.x*60. + t*(1.6 + at.w), 60.) - 30., .1 + k*9., mod(at.z*60. + t*.7, 60.) - 30.); o += vec3(sin(t*1.3 + at.w*40.), .3*sin(t*2.1 + at.x*30.), cos(t*1.1 + at.z*40.))*.7;
      float a = t*(1.5 + 2.*at.w) + at.x*20., b = t*(1. + at.z) + at.w*9.; vec3 p = position*s; p.yz = mat2(cos(a), -sin(a), sin(a), cos(a))*p.yz; p.xz = mat2(cos(b), -sin(b), sin(b), cos(b))*p.xz; w = o + p; c = tint; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }`, fragmentShader: `${AIR} varying vec3 w, c; void main(){ gl_FragColor = vec4(omen(c), 1.); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; this.group.add(m);
  }
  /** A few birds, far off, going round. */
  protected birds(n: number, round: number, far: number, high: number, color: string) {
    const d = dice(41), g = new THREE.InstancedBufferGeometry(), at = new Float32Array(n * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .5, 0, 0, -.35, 1.5, 0, -.4, 0, 0, .5, -1.5, 0, -.4, 0, 0, -.35], 3)); for (let i = 0; i < n; i++) at.set([d.r(), d.r(), d.r(), d.r()], i * 4); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...this.air.u, c: { value: new THREE.Color(color) }, mid: { value: heading(round).multiplyScalar(far).setY(high) } }, vertexShader: `attribute vec4 at; uniform float t; uniform vec3 mid; void main(){ float a = t*(.16 + .1*at.x) + at.y*6.283, r = 7. + 13.*at.z; vec3 p = position*(.45 + .3*at.w); p.y += abs(position.x)*.5*sin(t*(5. + 3.*at.x) + at.y*30.)*step(.3, fract(t*.13 + at.w)); float h = -a; p.xz = mat2(cos(h), -sin(h), sin(h), cos(h))*p.xz; gl_Position = projectionMatrix*viewMatrix*vec4(mid + vec3(cos(a)*r*1.6, sin(a*2. + at.x*9.)*1.5 + at.w*6., sin(a)*r) + p, 1.); }`, fragmentShader: `${AIR} uniform vec3 c; void main(){ gl_FragColor = vec4(omen(c), 1.); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; this.group.add(m);
  }
}
