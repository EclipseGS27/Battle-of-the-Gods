// A god on screen: the model from Elder Front, drawn like a comic (hard light and dark, inked edge), and posed by hand from poses.ts.
// Every joint chases its pose on its own spring, hips first and hands last. During a move the body is redrawn thirty times a second
// while the world runs at sixty: held poses read stronger than smooth ones.
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { blobs, loader } from './gltf';
import { noise } from './vfx';
import { HANDS, type P } from './poses';

/** What a god carries. joint: where it hangs. turn: degrees about the model's own axes, from upright. at: how far from the wrist to the knuckles, then forward out of the palm. */
interface Held { file: string; joint: string; turn?: [number, number, number]; at?: [number, number]; grip?: boolean; size?: number; /** In the fist: spun about its own shaft, half as thick as this, leaning this far across the palm. */ spin?: number; thick?: number; lean?: number; /** Floats there and turns, this many radians a second, faster in a rage. */ wheel?: number }
const shaft = (file: string, spin = 0, thick = .011, size = 1, lean = 14): Held => ({ file, joint: 'R_Hand', grip: true, spin, thick, size, lean });
const HELD: Record<string, Held[]> = {
  Zeus: [shaft('Zeus-weapon')], Anubis: [shaft('Anubis-weapon', 90, .010, .82)], Poseidon: [shaft('Poseidon-weapon', 90)], Janus: [shaft('Janus-weapon', 90)],
  Mars: [shaft('Mars-weapon'), { file: 'Mars-shield', joint: 'L_Forearm', turn: [0, -60, 28], at: [.6, -.05] }],
  Sekhmet: [{ file: 'Sekhmet-claw', joint: 'R_Hand', turn: [0, 0, 152], at: [.2, 0], grip: true }, { file: 'Sekhmet-claw', joint: 'L_Hand', turn: [0, 0, -152], at: [.2, 0], grip: true }, { file: 'Sekhmet-ring', joint: 'Spine02', turn: [0, 0, 0], at: [.55, -.17], size: .92, wheel: .55 }],
};
export interface Asset { name: string; scene: THREE.Group; held?: { spec: Held; mesh: THREE.Mesh }[]; clips: THREE.AnimationClip[]; rest: Map<string, THREE.Quaternion>; at: Map<string, THREE.Vector3> }
const ready = new Map<string, Promise<Asset>>();
/** Loads a god once. */
export function load(name: string, idleSpeed = 4): Promise<Asset> {
  let p = ready.get(name); if (p) return p;
  const body = blobs.then(() => loader.loadAsync(`./models/${name}.glb`)), arms = blobs.then(() => Promise.all((HELD[name] ?? []).map((spec) => loader.loadAsync(`./models/${spec.file}.glb`).then((g) => { let mesh!: THREE.Mesh; g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; }); if (spec.wheel) mesh.geometry.translate(0, -.2433, 0); if (!spec.turn) { const p = mesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (Math.abs(p.getY(i)) - .07) / .12)), w = .62 + .38 * k * k * (3 - 2 * k); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } /* slimmer where the hand closes round it */ } return { spec, mesh }; }))));
  p = Promise.all([body, arms]).then(([g, held]) => {
    const r = clone(g.scene), idle = g.animations.find((c) => c.name === 'Idle'), rest = new Map<string, THREE.Quaternion>(), at = new Map<string, THREE.Vector3>(); if (idle) { const m = new THREE.AnimationMixer(r); m.clipAction(idle).play(); m.setTime(0); }
    r.updateMatrixWorld(true); r.traverse((o) => { if ((o as THREE.Bone).isBone && o.parent) { rest.set(o.name, o.parent.getWorldQuaternion(new THREE.Quaternion())); at.set(o.name, o.getWorldPosition(new THREE.Vector3())); } });
    void idleSpeed; return { name, scene: g.scene, held, clips: g.animations, rest, at };
  }); ready.set(name, p); return p;
}

interface Skin { flash: { value: number }; gone: { value: number }; ember: { value: THREE.Color }; tint: { value: THREE.Color }; glow: { value: number }; grade: { value: THREE.Color }; pure: { value: number }; veil: { value: number }; fury: { value: number }; time: { value: number }; sun: { value: THREE.Vector3 }; lagTexture?: { value: THREE.DataTexture }; lagOn: { value: number }; line: { value: number } }
/** What moves the skin: writhing tentacles, and cloth and fat that trail a moment behind the bones. */
function move(s: THREE.WebGLProgramParametersWithUniforms, sway: boolean, lag: boolean, ink: boolean, thin = false) {
  let v = s.vertexShader.replace('#include <common>', `#include <common>
    varying vec3 vSpot; uniform highp float time; uniform float fury, line; ${thin ? 'attribute float _ink;' : ''} ${sway ? 'attribute float _sway;' : ''} ${lag ? `attribute float _soft; uniform highp sampler2D lagTexture; uniform float lagOn;
    mat4 lagBone(float i){ int n = textureSize(lagTexture, 0).x, j = int(i)*4, x = j % n, y = j/n; return mat4(texelFetch(lagTexture, ivec2(x, y), 0), texelFetch(lagTexture, ivec2(x + 1, y), 0), texelFetch(lagTexture, ivec2(x + 2, y), 0), texelFetch(lagTexture, ivec2(x + 3, y), 0)); }` : ''}`)
    .replace('#include <project_vertex>', `${ink ? `transformed += normalize(objectNormal)*line${thin ? '*_ink' : ''};` : ''}\n#include <project_vertex>\n vSpot = (modelMatrix*vec4(transformed, 1.)).xyz;`);
  if (sway) v = v.replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 q = position*11.; float w = _sway*(.013 + .03*fury), tt = time*(1.5 + 2.5*fury); transformed += w*vec3(sin(tt + q.y*1.3 + q.x*.7) + .5*sin(tt*1.7 + q.z*1.9), .6*sin(tt*.8 + q.x*1.1 + q.z), cos(tt*.9 + q.y*1.5 + q.x) + .5*cos(tt*1.6 + q.x*1.7)); }`);
  if (lag) v = v.replace('#include <skinning_vertex>', `vec4 loose = bindMatrix*vec4(transformed, 1.);
    #include <skinning_vertex>
    if (_soft*lagOn > .01) { vec4 l = lagBone(skinIndex.x)*loose*skinWeight.x + lagBone(skinIndex.y)*loose*skinWeight.y + lagBone(skinIndex.z)*loose*skinWeight.z + lagBone(skinIndex.w)*loose*skinWeight.w; vec3 pull = ((bindMatrixInverse*l).xyz - transformed)*_soft*lagOn; transformed += pull*min(1., .16/max(length(pull), 1e-5)); }`);
  s.vertexShader = v;
}
/** Pushes a painted skin towards its god's place in the cast: Cthulhu dark and cold, not a green toy. */
const GRADE: Record<string, [number, number, number, number]> = { Cthulhu: [.4, .62, .58, .3], Hastur: [.95, .84, .7, .95], Nyarlathotep: [.95, .85, 1.05, 1.15],
  Zeus: [.5, .48, .47, 1.18], Anubis: [.5, .48, .47, 1.18], Poseidon: [.5, .48, .47, 1.18], Mars: [.5, .48, .47, 1.18], Janus: [.5, .48, .47, 1.18], Sekhmet: [.5, .48, .47, 1.18] };
/** veil: seen through, when a body stands between the camera and the one you play. */
const GONE = `if (veil > .5 && mod(floor(gl_FragCoord.x) + 2.*floor(gl_FragCoord.y), 4.) > .5) discard; if (gone > 0.) { float n = .62*texture2D(grain, vSpot.xy*.42 + vSpot.zz*.21).r + .38*texture2D(grain, vSpot.zy*1.3 + vSpot.xx*.5).b; burn = n - gone*1.05; if (burn < 0.) discard; }`;
function skinMaterial(src: THREE.MeshStandardMaterial, sway: boolean, skin: Skin) {
  const m = src.clone(), lag = !!skin.lagTexture; m.metalness = 0; m.metalnessMap = null; m.side = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { grain: { value: noise() } }, skin); move(s, sway, lag, false);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tint, ember, sun, grade; uniform float pure; uniform float flash, gone, glow, veil; uniform sampler2D grain; varying vec3 vSpot;')
      .replace('#include <opaque_fragment>', `float burn = 1.; ${GONE}
        vec3 V = normalize(vViewPosition), N = normalize(normal), L = normalize((viewMatrix*vec4(sun, 0.)).xyz), base = diffuseColor.rgb; float keep = dot(base, vec3(.3, .59, .11)); base = mix(vec3(keep), base, pure)*grade*1.9 + .014;
        // light and dark with one hard edge between them, as if inked
        float day = smoothstep(.0, .035, dot(N, L) - .1), high = smoothstep(.0, .03, dot(N, normalize(L + V)) - .9)*day; vec3 shade = base*mix(vec3(.34, .36, .52), tint, .22); vec3 c = mix(shade*.95, base*1.25, day) + base*high*.35;
        c += base*max(vec3(0.), reflectedLight.directDiffuse - 1.1)*.35; // blasts light the body
        float rim = 1. - clamp(dot(N, V), 0., 1.); c += tint*smoothstep(.62, .68, rim)*(.32 + .9*glow)*(.35 + .65*step(0., N.y)); c += tint*glow*.12;
        if (gone > 0.) c = c*smoothstep(0., .2, burn) + ember*(3.*smoothstep(.06, 0., burn) + .4*smoothstep(.2, 0., burn));
        outgoingLight = mix(c, vec3(1.) + ember*.6, flash*(.55 + .45*rim));
        #include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => `god${sway ? 's' : ''}${lag ? 'l' : ''}`; return m;
}
function inkMaterial(sway: boolean, skin: Skin, bones = true, thin = false) {
  const m = new THREE.MeshBasicMaterial({ color: '#050409', side: THREE.BackSide }), lag = !!skin.lagTexture;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { grain: { value: noise() } }, skin); move(s, sway, lag, true, thin); if (!bones) s.vertexShader = s.vertexShader.replace('normalize(objectNormal)', 'normalize(normal)'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 tint; uniform float gone, glow, veil; uniform sampler2D grain; varying vec3 vSpot;').replace('#include <opaque_fragment>', `float burn = 1.; ${GONE}\n outgoingLight += tint*glow*.8;\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `ink${sway ? 's' : ''}${lag ? 'l' : ''}${bones ? '' : 'o'}${thin ? 't' : ''}`; return m;
}
/** A sprung copy of a skeleton's matrices. */
class Drag {
  texture: THREE.DataTexture; private x: Float32Array; private v: Float32Array; private fresh = 1;
  constructor(private bones: THREE.Skeleton) { if (!bones.boneTexture) bones.computeBoneTexture(); const n = bones.boneTexture!.image.width as number; this.x = new Float32Array(n * n * 4); this.v = new Float32Array(n * n * 4); this.texture = new THREE.DataTexture(this.x as Float32Array<ArrayBuffer>, n, n, THREE.RGBAFormat, THREE.FloatType); this.texture.needsUpdate = true; }
  reset() { this.fresh = 3; /* what it follows is a frame old */ }
  tick(dt: number, w: number, z: number) {
    const goal = this.bones.boneMatrices as Float32Array, x = this.x, v = this.v, n = this.bones.bones.length * 16; if (this.fresh) { x.set(goal); v.fill(0); if (goal[15]) this.fresh--; this.texture.needsUpdate = true; return; }
    for (let left = Math.min(dt, .05); left > 0; left -= .009) { const h = Math.min(.009, left); for (let i = 0; i < n; i++) { v[i] += h * (w * w * (goal[i] - x[i]) - 2 * z * w * v[i]); x[i] += h * v[i]; } } this.texture.needsUpdate = true;
  }
}

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const D = Math.PI / 180, q = new THREE.Quaternion(), e = new THREE.Euler(), down = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), e3 = new THREE.Vector3(), q2 = new THREE.Quaternion();
/** How fast each part answers and how much it rings. */
const SPRING: Record<string, [number, number]> = { move: [48, .85], feet: [70, 1], big: [60, .6], spin: [60, .9], Hip: [52, .75], Waist: [50, .7], Spine01: [47, .64], Spine02: [44, .6], NeckTwist01: [34, .5], Head: [30, .45], Upperarm: [46, .6], Forearm: [38, .5], Hand: [28, .42], Wing1: [24, .46], Wing2: [17, .4], Thigh: [48, .8], Calf: [44, .75], Foot: [36, .7], finger: [34, .55], held: [78, .78], wp: [54, .66], wd: [46, .62], lg: [40, .9] };
const DIGITS = ['Thumb', 'Index', 'Mid', 'Ring', 'Pinky'] as const;
/** A hand's own directions, in the frame its bones were built in: along it, out of the palm, across it to the thumb. */
interface Palm { d: THREE.Vector3; n: THREE.Vector3; a: THREE.Vector3; fan: number[]; dirs: THREE.Vector3[]; knuckle: THREE.Vector3; r: number }
const LEGS = ['L', 'R'] as const;
export class Body {
  private grip = new Set<string>(); private palms = new Map<string, Palm>(); private arms: { o: THREE.Object3D; spec: Held; at: THREE.Vector3; q: THREE.Quaternion; p?: Palm; s: string }[] = []; root = new THREE.Group(); private model: THREE.Object3D; private mixer: THREE.AnimationMixer; private idle?: THREE.AnimationAction; private bones = new Map<string, THREE.Object3D>(); private drags: Drag[] = [];
  private base = new Map<THREE.Object3D, THREE.Quaternion>(); private hip?: THREE.Object3D; private hipAt = new THREE.Vector3(); private state = new Map<string, { x: number[]; v: number[] }>(); private owed = 0; private high = 0; private wheel = 0; readonly legs: boolean;
  skin: Skin;
  constructor(private a: Asset, readonly tall: number, color: string) {
    this.model = clone(a.scene); this.model.scale.setScalar(tall); this.root.add(this.model); const c = new THREE.Color(color);
    this.skin = { flash: { value: 0 }, gone: { value: 0 }, ember: { value: c.clone() }, tint: { value: c.clone() }, glow: { value: 0 }, grade: { value: new THREE.Color(...((GRADE[a.name] ?? [1, 1, 1]).slice(0, 3) as [number, number, number])) }, veil: { value: 0 }, pure: { value: GRADE[a.name]?.[3] ?? 1.1 }, fury: { value: 0 }, time: { value: Math.random() * 9 }, sun: { value: new THREE.Vector3(.5, .8, .35).normalize() }, lagOn: { value: 1 }, line: { value: .0052 } };
    const meshes: THREE.SkinnedMesh[] = []; this.model.traverse((o) => { if ((o as THREE.Bone).isBone) this.bones.set(o.name, o); if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh); });
    for (const m of meshes) { const sway = !!m.geometry.attributes._sway, skin = { ...this.skin }; if (m.geometry.attributes._soft) { const d = new Drag(m.skeleton); this.drags.push(d); skin.lagTexture = { value: d.texture }; }
      m.material = skinMaterial(m.material as THREE.MeshStandardMaterial, sway, skin); m.castShadow = true; m.frustumCulled = false; const ink = new THREE.SkinnedMesh(m.geometry, inkMaterial(sway, skin, true, !!m.geometry.attributes._ink)); ink.bind(m.skeleton, m.bindMatrix); ink.frustumCulled = false; ink.position.copy(m.position); ink.quaternion.copy(m.quaternion); ink.scale.copy(m.scale); m.parent!.add(ink); }
    for (const s of LEGS) { const f = DIGITS.map((n) => this.bones.get(`${s}_${n}1`)); if (f.some((x) => !x)) continue; const m = s === 'L' ? -1 : 1, d = f[2]!.position.clone().add(f[3]!.position).normalize(), n = new THREE.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(), a = d.clone().cross(n).multiplyScalar(m), dirs = DIGITS.map((x) => { const v = this.bones.get(`${s}_${x}2`)!.position.clone(); return v.addScaledVector(n, -v.dot(n)).normalize(); });
      this.palms.set(s, { d, n, a, dirs, fan: dirs.map((v) => Math.atan2(v.dot(a), v.dot(d)) / D * m), knuckle: f[2]!.position.clone().add(f[3]!.position).multiplyScalar(.5), r: f[1]!.position.distanceTo(f[4]!.position) / 6 }); }
    const metal = { ...this.skin, grade: { value: new THREE.Color(.5, .45, .45) }, pure: { value: .92 } };
    for (const { spec, mesh } of a.held ?? []) {
      const b = this.bones.get(spec.joint), next = b?.children.find((o) => (o as THREE.Bone).isBone); if (!b) continue; const o = new THREE.Mesh(mesh.geometry, skinMaterial(mesh.material as THREE.MeshStandardMaterial, false, metal)), ink = new THREE.Mesh(mesh.geometry, inkMaterial(false, this.skin, false)); o.castShadow = true; o.frustumCulled = ink.frustumCulled = false; o.add(ink);
      const side = spec.joint[0], palm = spec.turn ? undefined : this.palms.get(side), at = new THREE.Vector3(), turn = new THREE.Quaternion();
      if (palm) { const up = palm.a.clone().applyAxisAngle(palm.n, (side === 'L' ? 1 : -1) * (spec.lean ?? 0) * D), z = palm.n, x = up.clone().cross(z); turn.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z)).multiply(q.setFromAxisAngle(e3.set(0, 1, 0), (spec.spin ?? 0) * D)); at.copy(palm.knuckle).multiplyScalar(.97).addScaledVector(palm.n, palm.r * 1.05 + (spec.thick ?? .01)); }
      else { turn.setFromEuler(e.set(...((spec.turn ?? [0, 0, 0]).map((v) => v * D) as [number, number, number]), 'ZYX')); if (next) at.copy(next.position).multiplyScalar((spec.at ?? [.5, 0])[0]); at.z += (spec.at ?? [.5, 0])[1]; }
      o.quaternion.copy(turn); o.position.copy(at); o.scale.setScalar(spec.size ?? 1); b.add(o); this.arms.push({ o, spec, at, q: turn, p: palm, s: side }); if (spec.grip) this.grip.add(side); }
    this.mixer = new THREE.AnimationMixer(this.model); const idle = a.clips.find((x) => x.name === 'Idle'); if (idle) { this.idle = this.mixer.clipAction(idle); this.idle.play(); this.idle.timeScale = .25; this.idle.time = Math.random() * idle.duration; } this.hip = this.bones.get('Hip'); this.legs = this.bones.has('L_Thigh');
  }
  /** Stand still at once, without the springs swinging there. */
  reset() { this.state.clear(); for (const d of this.drags) d.reset(); }
  private spring(key: string, kind: string, goal: number[], dt: number) {
    let s = this.state.get(key); if (!s) { s = { x: [...goal], v: goal.map(() => 0) }; this.state.set(key, s); return s.x; } while (s.x.length < goal.length) { s.x.push(0); s.v.push(0); } /* a pose may name more than the one before it */ const [w, z] = SPRING[kind] ?? [40, .7];
    for (let left = dt; left > 1e-6; left -= 1 / 240) { const h = Math.min(1 / 240, left); for (let i = 0; i < s.x.length; i++) { s.v[i] += h * (w * w * ((goal[i] ?? 0) - s.x[i]) - 2 * z * w * s.v[i]); s.x[i] += h * s.v[i]; } } return s.x;
  }
  /** Turn a joint about the model's own axes, in degrees: x tips it forward, y turns it to its left, z rolls it to its right. */
  private turn(name: string, kind: string, x: number, y: number, z: number, dt: number) { const b = this.bones.get(name), up = this.a.rest.get(name); if (!b || !up) return; const g = this.spring(name, kind, [x, y, z], dt); q.setFromEuler(e.set(g[0] * D, g[1] * D, g[2] * D, 'YXZ')); b.quaternion.premultiply(q.premultiply(down.copy(up).invert()).multiply(up)); }
  /** Five fingers, three joints each. h: how far index, middle, ring and little finger close; how spread; how far the thumb crosses the palm; how bent it is; and how much the bend sits in the outer joints (a claw). */
  private fingers(s: string, h: number[], dt: number) {
    const P_ = this.palms.get(s)!, x = this.spring(`hand${s}`, 'finger', h, dt), m = s === 'L' ? -1 : 1, hook = x[7] ?? 0; for (let i = 1; i < 5; i++) { const c = x[i - 1], ax = e3.copy(P_.dirs[i]).cross(P_.n), b = [1, 2, 3].map((k) => this.bones.get(`${s}_${DIGITS[i]}${k}`)!);
      b[0].quaternion.setFromAxisAngle(ax, c * 82 * (1 - hook) * D).premultiply(q.setFromAxisAngle(P_.n, -P_.fan[i] * (1 - x[4]) * .92 * D)); b[1].quaternion.setFromAxisAngle(ax, c * 104 * D); b[2].quaternion.setFromAxisAngle(ax, c * 66 * D); }
    const t = [1, 2, 3].map((k) => this.bones.get(`${s}_Thumb${k}`)!), bend = new THREE.Vector3().copy(P_.dirs[0]).cross(new THREE.Vector3().copy(P_.n).multiplyScalar(.45).add(P_.d)).normalize(); // it folds in towards the fingers, not like them
    t[0].quaternion.setFromAxisAngle(P_.d, -m * x[5] * 74 * D).multiply(q.setFromAxisAngle(P_.n, m * (1 - x[4] * .6) * 46 * D)); t[1].quaternion.setFromAxisAngle(bend, x[6] * 48 * D); t[2].quaternion.setFromAxisAngle(bend, x[6] * 58 * D);
  }
  /** Where the weapon in this hand is: 1 its head, -1 its foot. */
  tip(s: 'L' | 'R', end = 1, out = new THREE.Vector3()) { const h = this.arms.find((x) => x.s === s && x.spec.grip); if (!h) return this.bone(`${s}_Hand`, .06, out); const g = (h.o as THREE.Mesh).geometry; if (!g.boundingBox) g.computeBoundingBox(); return h.o.localToWorld(out.set(0, end > 0 ? g.boundingBox!.max.y * end : -g.boundingBox!.min.y * end, 0)); }
  /** stiff: redraw on every second frame only. */
  tick(dt: number, p: P, stiff: boolean) {
    const k = this.skin; k.time.value += dt; k.flash.value = Math.max(0, k.flash.value - dt * 7); this.owed += dt; if (stiff && this.owed < 1 / 30 - .002) return; dt = Math.min(.1, this.owed); this.owed = 0; if (!dt) return;
    for (const [b, r] of this.base) b.quaternion.copy(r); if (this.hip) this.hip.position.copy(this.base.size ? this.hipAt : this.hip.position);
    this.mixer.update(dt); if (!this.base.size) for (const b of this.bones.values()) this.base.set(b, b.quaternion); for (const b of this.bones.values()) this.base.set(b, b.quaternion.clone()); if (this.hip) this.hipAt.copy(this.hip.position);
    k.fury.value += ((p.fury ?? 0) - k.fury.value) * Math.min(1, dt * 9); const v0 = [0, 0, 0], lean = p.lean ?? 0, tw = p.twist ?? 0, sd = p.side ?? 0, hd = p.head ?? v0, w = p.waist ?? v0;
    this.turn('Hip', 'Hip', w[0], w[1], w[2], dt); for (const [b, s] of [['Waist', .3], ['Spine01', .35], ['Spine02', .35]] as const) this.turn(b, b, lean * s, tw * s, sd * s, dt); this.turn('NeckTwist01', 'NeckTwist01', hd[0] * .4, hd[1] * .4, hd[2] * .4, dt); this.turn('Head', 'Head', hd[0] * .6, hd[1] * .6, hd[2] * .6, dt);
    for (const s of LEGS) { const m = s === 'L' ? 1 : -1, a = (s === 'L' ? p.la : p.ra) ?? v0, f = (s === 'L' ? p.lf : p.rf) ?? 0, h = (s === 'L' ? p.lh : p.rh) ?? 0;
      this.turn(`${s}_Upperarm`, 'Upperarm', -a[0], -m * a[2], m * a[1], dt); this.turn(`${s}_Forearm`, 'Forearm', -f, 0, 0, dt); this.turn(`${s}_Hand`, 'Hand', -h, 0, 0, dt); if (this.palms.has(s)) this.fingers(s, (s === 'L' ? p.lq : p.rq) ?? (this.grip.has(s) ? HANDS.grip : HANDS.rest), dt); const claw = this.palms.has(s) ? undefined : p.claw; if (claw !== undefined) for (const n of ['Index1', 'Mid1', 'Ring1', 'Pinky1', 'Index2', 'Mid2', 'Ring2', 'Pinky2']) this.turn(`${s}_${n}`, 'finger', -claw, 0, 0, dt);
      const o = Math.min(1, Math.max(0, ((p.w?.[0] ?? -40) + 40) / 130)), u = 1 - o; this.turn(`${s}_Wing1`, 'Wing1', 40 * u, m * (20 + 20 * o), m * (-10 + 20 * o), dt); this.turn(`${s}_Wing2`, 'Wing2', 20 * u, m * 20, m * 92 * o, dt); /* laid back behind the shoulders, or spread high: never through an arm, whatever the arms do */
      const L = (s === 'L' ? p.ll : p.rl) ?? v0; this.turn(`${s}_Thigh`, 'Thigh', -L[0], 0, m * (L[2] ?? 0), dt); this.turn(`${s}_Calf`, 'Calf', L[1], 0, 0, dt); this.turn(`${s}_Foot`, 'Foot', (L[0] - L[1]) * .35, 0, 0, dt);
      const big = this.spring(`big${s}`, 'big', [(s === 'L' ? p.big?.[0] : p.big?.[1]) ?? 1], dt)[0], fore = this.bones.get(`${s}_Forearm`); if (fore) fore.scale.copy(ONE).multiplyScalar(Math.max(.5, big)); }
    for (const h of this.arms) { if (h.spec.wheel) { this.wheel += dt * h.spec.wheel * (1 + 9 * k.fury.value + 5 * k.glow.value); h.o.rotation.set(0, 0, 0); h.o.quaternion.setFromAxisAngle(e3.set(0, 0, 1), this.wheel).multiply(h.q); h.o.position.copy(h.at); h.o.position.y += .012 * Math.sin(k.time.value * 1.7); continue; } const g = this.spring(`held${h.spec.file}${h.s}`, 'held', (h.s === 'L' ? p.lw : p.rw) ?? v0, dt), size = Math.max(.001, 1 - (g[3] ?? 0)) * (h.spec.size ?? 1); h.o.scale.setScalar(size); h.o.visible = size > .04; const P_ = h.p; if (!P_) { h.o.quaternion.copy(h.q).multiply(q.setFromEuler(e.set((g[0] ?? 0) * D, (g[1] ?? 0) * D, (g[2] ?? 0) * D))); continue; } h.o.quaternion.copy(h.q).premultiply(q.setFromAxisAngle(P_.d, (g[1] ?? 0) * D)).premultiply(q2.setFromAxisAngle(P_.n, (h.s === 'L' ? 1 : -1) * (g[0] ?? 0) * D)); h.o.position.copy(h.at).addScaledVector(e3.set(0, 1, 0).applyQuaternion(h.o.quaternion), g[2] ?? 0); }
    const mv = this.spring('move', 'move', p.mv ?? v0, dt), r = this.spring('roll', 'spin', [p.pitch ?? 0, p.spin ?? 0, p.roll ?? 0], dt), sq = this.spring('sq', 'big', [p.sq ?? 1], dt)[0], M = this.model, T = this.tall;
    // tipping turns the body about its middle, so a somersault stays in place
    M.quaternion.setFromEuler(e.set(r[0] * D, r[1] * D, r[2] * D, 'YXZ')); const c = new THREE.Vector3(0, .5 * T, 0), c2 = c.clone().applyQuaternion(M.quaternion); M.position.set(mv[1] * T, 0, mv[0] * T).add(c).sub(c2); M.position.y += (p.up ?? 0) * T; M.scale.set(T / Math.sqrt(sq), T * sq, T / Math.sqrt(sq));
    const drop = mv[2]; if (this.hip?.parent) { const up = this.a.rest.get('Hip'); if (up) this.hip.position.add(c.set(0, drop, 0).applyQuaternion(down.copy(up).invert())); }
    this.root.updateMatrixWorld(true); if (this.legs && (p.plant ?? 1) > .01) this.plant(p, dt, p.plant ?? 1); this.wield(p, dt);
    const high = p.up ?? 0; if (Math.abs(high - this.high) > .7) for (const d of this.drags) d.reset(); this.high = high; /* put somewhere else, not moved there: cloth must not stretch across the gap */ for (const d of this.drags) d.tick(dt, 21, .34);
  }
  /** Two hands on one weapon. The pose says where the fist is and where the point looks; shoulders and elbows are worked out from that, as they are in a real arm. */
  private wield(p: P, dt: number) {
    const h = this.arms.find((x) => x.s === 'R' && x.p && x.spec.grip); if (!h) return; const wp = this.spring('wp', 'wp', p.wp ?? [0, 0, 0, 0], dt), wd = this.spring('wd', 'wd', p.wd ?? [0, 0, 0], dt), lg = this.spring('lg', 'lg', p.lg ?? [.2, 0], dt), ew = this.spring('ew', 'lg', p.ew ?? [0, 0], dt), k = Math.min(1, Math.max(0, wp[3] ?? 0)); if (k < .01) return;
    const M = this.model, inv = new THREE.Matrix4().copy(M.matrixWorld).invert(), at = (n: string) => this.bones.get(n)!.getWorldPosition(v()).applyMatrix4(inv), mq = M.getWorldQuaternion(new THREE.Quaternion()).invert(), turned = (o: THREE.Object3D) => mq.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion()));
    const chest = at('L_Upperarm').add(at('R_Upperarm')).multiplyScalar(.5), grip = v(wp[1], wp[2], wp[0]).add(chest), Y = wd[0] * D, X = wd[1] * D, back = (p.wd?.[2] ?? 0) > .5 ? -1 : 1, dir = v(Math.sin(Y) * Math.cos(X), Math.sin(X), Math.cos(Y) * Math.cos(X));
    const reach = (s: 'L' | 'R', goal: THREE.Vector3, thumb: THREE.Vector3, lift: number, w: number) => {
      const m = s === 'L' ? 1 : -1, P_ = this.palms.get(s)!, up = this.bones.get(`${s}_Upperarm`)!, fo = this.bones.get(`${s}_Forearm`)!, ha = this.bones.get(`${s}_Hand`)!, S = at(`${s}_Upperarm`), size = fo.scale.x, home = (n: string) => this.a.at.get(`${s}_${n}`)!, l1 = home('Upperarm').distanceTo(home('Forearm')), l2 = home('Forearm').distanceTo(home('Hand')) * size, kn = v().copy(P_.knuckle).multiplyScalar(size), a = lift * 80 * D;
      const pole = v(m * (.45 + .75 * Math.sin(a)), -Math.cos(a), -.35 * Math.max(0, Math.cos(a))).normalize(), E = v(), W = v().copy(goal), hq = new THREE.Quaternion(), f = v(), bx = v(), d = v(), a_ = v(), n = v();
      for (let i = 0; i < 4; i++) { // the fist closes on the shaft, the wrist is behind it, and the forearm behind that: three things that each depend on the others
        const r = v().copy(W).sub(S); let len = r.length(); const far = l1 + l2 - .002; if (len > far) { W.copy(S).addScaledVector(r.normalize(), far); len = far; } else r.normalize(); len = Math.max(len, Math.abs(l1 - l2) + .02); const c = (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len); bx.copy(pole).addScaledVector(r, -pole.dot(r)).normalize(); E.copy(S).addScaledVector(r, l1 * c).addScaledVector(bx, l1 * Math.sqrt(Math.max(0, 1 - c * c))); f.copy(W).sub(E).normalize();
        // the shaft lies across the palm, and may lie aslant; the wrist bends for the rest
        const th = Math.acos(Math.max(-1, Math.min(1, f.dot(thumb)))), ph = Math.PI / 2 + Math.max(-.75, Math.min(.75, (th - Math.PI / 2) * .6)); d.copy(f).addScaledVector(thumb, -f.dot(thumb)); if (d.lengthSq() < 1e-6) d.copy(bx).negate(); d.normalize().multiplyScalar(Math.sin(ph)).addScaledVector(thumb, Math.cos(ph)).normalize(); a_.copy(thumb).addScaledVector(d, -thumb.dot(d)).normalize(); n.copy(a_).cross(d).multiplyScalar(-m);
        hq.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, n, v().copy(d).cross(n))).multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(P_.d, P_.n, v().copy(P_.d).cross(P_.n))).invert()); W.copy(goal).sub(v().copy(kn).addScaledVector(P_.n, (P_.r + (h.spec.thick ?? .01)) * size).applyQuaternion(hq)); }
      const hinge = v().copy(E).sub(S).cross(f).normalize(), bone = (name: string, from: THREE.Vector3, to: THREE.Vector3, along: THREE.Vector3) => { const u0 = v().copy(to).sub(from).normalize(), h0 = v(-1, 0, 0).addScaledVector(u0, u0.x).normalize(), u1 = v().copy(along).normalize(), h1 = v().copy(hinge).addScaledVector(u1, -hinge.dot(u1)).normalize(), b0 = new THREE.Matrix4().makeBasis(u0, h0, v().copy(u0).cross(h0)), b1 = new THREE.Matrix4().makeBasis(u1, h1, v().copy(u1).cross(h1)); return new THREE.Quaternion().setFromRotationMatrix(b1.multiply(b0.invert())).multiply(this.a.rest.get(name)!); };
      const set = (o: THREE.Object3D, want: THREE.Quaternion) => { const l = turned(o.parent!).invert().multiply(want); o.quaternion.slerp(l, w); o.updateMatrixWorld(true); };
      set(up, bone(`${s}_Forearm`, home('Upperarm'), home('Forearm'), v().copy(E).sub(S))); const F = bone(`${s}_Hand`, home('Forearm'), home('Hand'), v().copy(f)); // half of the hand's roll is taken by the forearm, or the wrist is wrung like a cloth
      const n0 = v().copy(P_.n).applyQuaternion(F.clone().multiply(this.base.get(ha) ?? ha.quaternion)), n1 = v().copy(P_.n).applyQuaternion(hq); for (const q_ of [n0, n1]) q_.addScaledVector(f, -q_.dot(f)); if (n0.lengthSq() > 1e-6 && n1.lengthSq() > 1e-6) { const roll = Math.atan2(v().copy(n0).cross(n1).dot(f), n0.dot(n1)); F.premultiply(new THREE.Quaternion().setFromAxisAngle(f, Math.max(-1.5, Math.min(1.5, roll * .55)))); }
      set(fo, F); set(ha, hq); };
    const thumb = v().copy(dir).multiplyScalar(back); reach('R', grip, thumb, ew[0], k);
    { // the weapon itself, in the hand that carries it
      const P_ = h.p!, hand = this.bones.get('R_Hand')!, q0 = turned(hand).invert(), y = v().copy(dir).applyQuaternion(q0), z = v().copy(P_.n).multiplyScalar(back).addScaledVector(y, -P_.n.dot(y) * back).normalize(), x = v().copy(y).cross(z), Q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), (h.spec.spin ?? 0) * D)), slide = (p.rw?.[2] ?? 0); h.o.quaternion.slerp(Q, k); h.o.position.lerp(v().copy(h.at).addScaledVector(v(0, 1, 0).applyQuaternion(h.o.quaternion), this.spring('slide', 'held', [slide], dt)[0]), k); h.o.updateMatrixWorld(true); }
    const lk = Math.min(1, Math.max(0, lg[1] ?? 0)) * k; if (lk < .01) return; const real = this.bones.get('R_Hand')!.localToWorld(v().copy(h.at)).applyMatrix4(inv), S = at('L_Upperarm'), long = this.a.at.get('L_Upperarm')!.distanceTo(this.a.at.get('L_Forearm')!) + this.a.at.get('L_Forearm')!.distanceTo(this.a.at.get('L_Hand')!) + .02; let o = lg[0]; const least = .09 * Math.sign(o || 1); for (let i = 0; i < 12 && v().copy(real).addScaledVector(dir, o).distanceTo(S) > long; i++) o = least + (o - least) * .82; // it slides along the shaft to where it can reach
    reach('L', v().copy(real).addScaledVector(dir, o), thumb, ew[1], lk); if (p.lq === undefined) this.fingers('L', HANDS.grip, dt);
  }
  /** Feet stay where they were put while the hips move: two bones bent to reach a spot on the ground. */
  private plant(p: P, dt: number, k: number) {
    const M = this.model, T = M.scale.y; for (const s of LEGS) {
      const th = this.bones.get(`${s}_Thigh`)!, ca = this.bones.get(`${s}_Calf`)!, ft = this.bones.get(`${s}_Foot`)!, home = this.a.at.get(`${s}_Foot`)!, st = this.spring(`foot${s}`, 'feet', (s === 'L' ? p.lft : p.rft) ?? [0, 0, 0], dt); if (!th || !ca || !ft) continue;
      const goal = new THREE.Vector3(home.x + (s === 'L' ? 1 : -1) * (st[2] ?? 0), home.y + st[1], home.z + st[0]).multiplyScalar(T).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion())).add(this.root.position), foot = ft.getWorldQuaternion(new THREE.Quaternion());
      const A = th.getWorldPosition(new THREE.Vector3()), K = ca.getWorldPosition(new THREE.Vector3()), F = ft.getWorldPosition(new THREE.Vector3()), u = A.clone().sub(K), v = F.clone().sub(K), l1 = u.length(), l2 = v.length(), d = Math.min(l1 + l2 - .002 * T, Math.max(.2 * T, A.distanceTo(goal))), now = u.angleTo(v), want = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
      const ax = u.clone().cross(v); if (ax.lengthSq() < 1e-8) ax.set(1, 0, 0).applyQuaternion(this.root.quaternion); ax.normalize(); const pq = new THREE.Quaternion(), wr = new THREE.Quaternion().setFromAxisAngle(ax, (want - now) * k);
      const by = (b: THREE.Object3D, r: THREE.Quaternion) => { b.parent!.getWorldQuaternion(pq); b.quaternion.premultiply(pq.clone().invert().multiply(r).multiply(pq)); b.updateMatrixWorld(true); }; by(ca, wr); ft.getWorldPosition(F);
      by(th, new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(F.sub(A).normalize(), goal.sub(A).normalize()), k)); ft.parent!.getWorldQuaternion(pq); ft.quaternion.slerp(pq.invert().multiply(foot), k * .8); ft.updateMatrixWorld(true);
    }
  }
  /** Where a joint is in the world, or beyond it along the limb (reach, in heights). */
  bone(name: string, reach = 0, out = new THREE.Vector3()) { const b = this.bones.get(name); if (!b) return this.root.localToWorld(out.set(0, .6 * this.tall, .1)); b.getWorldPosition(out); if (reach && b.parent) { const d = out.clone().sub(b.parent.getWorldPosition(new THREE.Vector3())); if (d.lengthSq() > 1e-8) out.addScaledVector(d.normalize(), reach * this.tall); } return out; }
}
