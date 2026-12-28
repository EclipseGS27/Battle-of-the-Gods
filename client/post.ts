// What the lens does: bloom on anything brighter than white, air shocks that bend the picture, and the two frames of a heavy hit.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { prefs } from './prefs'; import type { Vfx } from './vfx';

export class Lens {
  private composer: EffectComposer; private last: ShaderPass; private bloom: UnrealBloomPass; on = true;
  constructor(private r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(r, t); this.composer.addPass(new RenderPass(scene, camera)); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .4, 1.2); this.composer.addPass(this.bloom);
    this.last = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, rip: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, wide: { value: 1 }, hit: { value: 0 }, ink: { value: 0 }, texel: { value: new THREE.Vector2() }, trauma: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform vec4 rip[4]; uniform float wide, hit, trauma, ink; uniform vec2 texel; float grey(vec2 p){ return dot(min(texture2D(tDiffuse, p).rgb, vec3(1.5)), vec3(.3, .59, .11)); }
        void main(){ vec2 off = vec2(0.); float split = .0016*trauma*trauma; for (int i = 0; i < 4; i++) { vec4 q = rip[i]; if (q.w == 0.) continue; vec2 d = (u - q.xy)*vec2(wide, 1.); float r = length(d), x = (r - q.z)/(.16*q.z + .02); float s = x*exp(-x*x*1.6)*q.w; off -= d/max(r, .001)*s/vec2(wide, 1.); split += abs(s)*.12; }
          split = min(split, .004); vec2 p = u + off, e = (u - .5)*split*4.; vec3 c = vec3(texture2D(tDiffuse, p + e).r, texture2D(tDiffuse, p).g, texture2D(tDiffuse, p - e).b);
          if (hit > .01) { float l = dot(c, vec3(.3, .59, .11)); c = mix(c, mix(vec3(l), c, 1.25)*smoothstep(.0, .5, l + .12), hit*.7); }
          { float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.14)*mix(.72, 1.06, smoothstep(.0, .34, l)); c = mix(c*vec3(.93, 1., 1.07), c*vec3(1.05, 1., .94), smoothstep(.03, .6, l)); vec2 q = (u - .5)*vec2(1.05, 1.15); c *= 1. - .4*smoothstep(.16, .72, dot(q, q)*1.6); }
          // the frame of the greatest blows: paper where there was dark, ink where there was light and along every edge
          if (ink > .01) { float a = grey(u), e = abs(grey(u + vec2(texel.x, 0.)) - grey(u - vec2(texel.x, 0.))) + abs(grey(u + vec2(0., texel.y)) - grey(u - vec2(0., texel.y))); float pen = max(smoothstep(.4, .75, a), smoothstep(.06, .2, e)); c = mix(c, mix(vec3(.9, .87, .8), vec3(.015, .012, .02), pen), step(.3, ink)*min(1., ink*3.)); }
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); this.composer.addPass(this.last);
  }
  samples(n: number) { for (const t of [this.composer.renderTarget1, this.composer.renderTarget2]) if (t.samples !== n) { t.samples = n; t.dispose(); } }
  /** For a slow machine, 0 to 3: rougher edges first, the glow round lights last. */
  thrift(k: number) { this.samples([4, 2, 0, 0][k]); this.bloom.enabled = k < 3; }
  size(w: number, h: number) { this.composer.setPixelRatio(this.r.getPixelRatio()); this.composer.setSize(w, h); this.last.uniforms.wide.value = w / Math.max(1, h); this.last.uniforms.texel.value.set(1.2 / Math.max(1, w), 1.2 / Math.max(1, h)); }
  /** True when it drew the frame. */
  draw(dt: number, v: Vfx, camera: THREE.Camera) {
    if (!this.on) return false;
    const u = this.last.uniforms, rip = u.rip.value as THREE.Vector4[], p = new THREE.Vector3(), e = new THREE.Vector3();
    rip.forEach((q, i) => { const r = v.ripples[i]; if (!r) return void (q.w = 0); const k = r.t / r.life; p.copy(r.p).project(camera); e.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(r.size).add(r.p).project(camera); q.set(p.x / 2 + .5, p.y / 2 + .5, Math.max(.004, Math.abs(e.x - p.x) / 2 * u.wide.value * (1 - (1 - k) ** 2.4)), .055 * r.power * (1 - k) ** 1.5); });
    u.hit.value = v.impact * prefs.flash; u.trauma.value = v.trauma; u.ink.value = prefs.flash > .3 ? v.ink : 0; this.composer.render(dt); return true;
  }
}
