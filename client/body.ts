// A god on screen: the model from Elder Front, drawn like a comic (hard light and dark, inked edge), and posed by hand from poses.ts.
// Every joint chases its pose on its own spring, hips first and hands last. During a move the body is redrawn thirty times a second
// while the world runs at sixty: held poses read stronger than smooth ones.
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { blobs, loader } from './gltf';
import { noise } from './vfx';
import { HANDS, type P } from './poses';
import { dots, hide, Skin as Spots, skinned, type Hide } from './hull'; import { frame, sample, motion, type Worn } from './motion'; import { Settle, type Item } from './settle'; import { fits } from './fits';

/** What a god carries. joint: where it hangs. turn: degrees about the model's own axes, from upright. at: how far from the wrist to the knuckles, then forward out of the palm. */
interface Held { file: string; joint: string; turn?: [number, number, number]; at?: [number, number]; grip?: boolean; size?: number; /** In the fist: spun about its own shaft, half as thick as this, leaning this far across the palm. */ spin?: number; thick?: number; lean?: number; /** Held by a bar behind it: it faces where the chest does, not where the forearm points. */ shield?: boolean; /** Floats there and turns, this many radians a second, faster in a rage. */ wheel?: number }
const shaft = (file: string, spin = 0, thick = .011, size = 1, lean = 14): Held => ({ file, joint: 'R_Hand', grip: true, spin, thick, size, lean });
const HELD: Record<string, Held[]> = {
  Zeus: [shaft('Zeus-weapon')], Anubis: [shaft('Anubis-weapon', 90, .010, .82)], Poseidon: [shaft('Poseidon-weapon', 90)], Janus: [shaft('Janus-weapon', 90)],
  Mars: [shaft('Mars-weapon'), { file: 'Mars-shield', joint: 'L_Hand', turn: [0, 0, 0], shield: true, size: .9 }],
  Sekhmet: [{ file: 'Sekhmet-claw', joint: 'R_Hand', turn: [0, 0, 152], at: [.2, 0], grip: true }, { file: 'Sekhmet-claw', joint: 'L_Hand', turn: [0, 0, -152], at: [.2, 0], grip: true }, { file: 'Sekhmet-ring', joint: 'Spine02', turn: [0, 0, 0], at: [.55, -.17], size: .92, wheel: .55 }],
};
export interface Asset { /** How finely what is held is sampled: fit.ts wants it finer. */ fine?: number; name: string; scene: THREE.Group; held?: { spec: Held; mesh: THREE.Mesh }[]; clips: THREE.AnimationClip[]; rest: Map<string, THREE.Quaternion>; at: Map<string, THREE.Vector3>; /** Each bone's own turn at rest. */ own: Map<string, THREE.Quaternion>; hide: Hide }
const ready = new Map<string, Promise<Asset>>();
/** Loads a god once. */
export function load(name: string, idleSpeed = 4): Promise<Asset> {
  let p = ready.get(name); if (p) return p;
  const body = blobs.then(() => loader.loadAsync(`./models/${name}.glb`)), arms = blobs.then(() => Promise.all((HELD[name] ?? []).map((spec) => loader.loadAsync(`./models/${spec.file}.glb`).then((g) => { let mesh!: THREE.Mesh; g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; }); if (spec.wheel) mesh.geometry.translate(0, -.2433, 0); if (!spec.turn) { const p = mesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (Math.abs(p.getY(i)) - .07) / .12)), w = .62 + .38 * k * k * (3 - 2 * k); p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * w); } /* slimmer where the hand closes round it */ } return { spec, mesh }; }))));
  p = Promise.all([body, arms, motion, fits]).then(([g, held]) => {
    const r = clone(g.scene), idle = g.animations.find((c) => c.name === 'Idle'), rest = new Map<string, THREE.Quaternion>(), at = new Map<string, THREE.Vector3>(), own = new Map<string, THREE.Quaternion>(); if (idle) { const m = new THREE.AnimationMixer(r); m.clipAction(idle).play(); m.setTime(0); }
    r.updateMatrixWorld(true); r.traverse((o) => { if ((o as THREE.Bone).isBone && o.parent) { rest.set(o.name, o.parent.getWorldQuaternion(new THREE.Quaternion())); at.set(o.name, o.getWorldPosition(new THREE.Vector3())); own.set(o.name, o.getWorldQuaternion(new THREE.Quaternion())); } });
    void idleSpeed; return { name, scene: g.scene, held, clips: g.animations, rest, at, own, hide: hide(g.scene) };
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

const D = Math.PI / 180, q = new THREE.Quaternion(), e = new THREE.Euler(), down = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1), e3 = new THREE.Vector3(), q2 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
/** How fast each part answers and how much it rings. */
const SPRING: Record<string, [number, number]> = { move: [48, .85], feet: [70, 1], big: [60, .6], spin: [60, .9], Hip: [52, .75], Waist: [50, .7], Spine01: [47, .64], Spine02: [44, .6], NeckTwist01: [34, .5], Head: [30, .45], Upperarm: [46, .6], Forearm: [38, .5], Hand: [28, .42], Wing1: [21, .42], Wing2: [15, .36], Thigh: [48, .8], Calf: [44, .75], Foot: [36, .7], finger: [34, .55], held: [78, .78], aim: [70, .8], stride: [80, .95] };
/** The same, for joints that follow a recording. */
const CHASE: Record<string, [number, number]> = { hip: [75, .85], trunk: [68, .75], head: [44, .6], arm: [72, .72], fore: [66, .62], hand: [52, .55], leg: [80, .85], foot: [60, .8] };
const DIGITS = ['Thumb', 'Index', 'Mid', 'Ring', 'Pinky'] as const;
/** A hand's own directions, in the frame its bones were built in: along it, out of the palm, across it to the thumb. */
interface Palm { d: THREE.Vector3; n: THREE.Vector3; a: THREE.Vector3; fan: number[]; dirs: THREE.Vector3[]; knuckle: THREE.Vector3; r: number }
const LEGS = ['L', 'R'] as const;
export class Body {
  private grip = new Set<string>(); private palms = new Map<string, Palm>(); private arms: { o: THREE.Object3D; spec: Held; at: THREE.Vector3; q: THREE.Quaternion; p?: Palm; s: string }[] = []; root = new THREE.Group(); private model: THREE.Object3D; private mixer: THREE.AnimationMixer; private idle?: THREE.AnimationAction; private bones = new Map<string, THREE.Object3D>(); private drags: Drag[] = [];
  private base = new Map<THREE.Object3D, THREE.Quaternion>(); private hip?: THREE.Object3D; private hipAt = new THREE.Vector3(); private state = new Map<string, { x: number[]; v: number[] }>(); private owed = 0; private high = 0; private wheel = 0; readonly legs: boolean; private chase = new Map<string, { q: THREE.Quaternion; v: THREE.Vector3 }>(); private k = { arms: 0, legs: 0, trunk: 0, aim: 0, two: 0 }; private fa = frame(); private fb = frame(); private worn = false; readonly settle: Settle; /** Settles this very moment once more: for fit.ts. */ again = () => {}; private leg = .45; /** For measuring: leaves things where the pose puts them. */ raw = false;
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
    this.mixer = new THREE.AnimationMixer(this.model); const idle = a.clips.find((x) => x.name === 'Idle'); if (idle) { this.idle = this.mixer.clipAction(idle); this.idle.play(); this.idle.timeScale = .25; this.idle.time = Math.random() * idle.duration; } this.hip = this.bones.get('Hip'); this.legs = this.bones.has('L_Thigh'); if (this.legs) this.leg = a.at.get('Hip')!.y - a.at.get('L_Foot')!.y;
    this.settle = new Settle(this.bones, new Spots(a.hide, skinned(this.model)!.skeleton), this.arms.filter((h) => !h.spec.wheel).map((h): Item => { const g = (h.o as THREE.Mesh).geometry; g.computeBoundingBox(); const bb = g.boundingBox!, pts = dots(g, a.fine); return { o: h.o, side: h.s as 'L' | 'R', pts, half: bb.getSize(new THREE.Vector3()).multiplyScalar(.5), mid: bb.getCenter(new THREE.Vector3()), shield: !!h.spec.shield, cuff: !!h.spec.turn && !!h.spec.grip, at: h.spec.shield ? new THREE.Vector3(0, 0, bb.min.z - .035) : new THREE.Vector3(), pos: new THREE.Vector3(), q: new THREE.Quaternion(), size: 1, reach: Math.max(...pts.map((p) => p.length())) }; }), this.legs);
  }
  /** For pictures: lets the cloth see a frame that was not drawn. */
  follow() { this.root.updateMatrixWorld(true); this.model.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).skeleton.update(); }); }
  /** For pictures: cloth hangs where the bones are now. */
  settleCloth() { for (const d of this.drags) { d.reset(); d.tick(1e-3, 21, .34); } }
  /** Stand still at once, without the springs swinging there. */
  reset() { this.state.clear(); this.chase.clear(); this.worn = false; this.settle.forget(); for (const d of this.drags) d.reset(); }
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
      const g = p.w ?? [0, 0]; this.turn(`${s}_Wing1`, 'Wing1', g[1] * .4, -m * g[1], m * g[0], dt); this.turn(`${s}_Wing2`, 'Wing2', 0, -m * g[1] * .6, m * g[0] * .6, dt);
      const L = (s === 'L' ? p.ll : p.rl) ?? v0; this.turn(`${s}_Thigh`, 'Thigh', -L[0], 0, m * (L[2] ?? 0), dt); this.turn(`${s}_Calf`, 'Calf', L[1], 0, 0, dt); this.turn(`${s}_Foot`, 'Foot', (L[0] - L[1]) * .35, 0, 0, dt);
      const big = this.spring(`big${s}`, 'big', [(s === 'L' ? p.big?.[0] : p.big?.[1]) ?? 1], dt)[0], fore = this.bones.get(`${s}_Forearm`); if (fore) fore.scale.copy(ONE).multiplyScalar(Math.max(.5, big)); }
    for (const h of this.arms) { if (h.spec.wheel) { this.wheel += dt * h.spec.wheel * (1 + 9 * k.fury.value + 5 * k.glow.value); h.o.rotation.set(0, 0, 0); h.o.quaternion.setFromAxisAngle(e3.set(0, 0, 1), this.wheel).multiply(h.q); h.o.position.copy(h.at); h.o.position.y += .012 * Math.sin(k.time.value * 1.7); continue; } const g = this.spring(`held${h.spec.file}${h.s}`, 'held', (h.s === 'L' ? p.lw : p.rw) ?? v0, dt), size = Math.max(.001, 1 - (g[3] ?? 0)) * (h.spec.size ?? 1); h.o.scale.setScalar(size); h.o.visible = size > .04; const P_ = h.p; if (!P_) { h.o.quaternion.copy(h.q).multiply(q.setFromEuler(e.set((g[0] ?? 0) * D, (g[1] ?? 0) * D, (g[2] ?? 0) * D))); continue; } h.o.quaternion.copy(h.q).premultiply(q.setFromAxisAngle(P_.d, (g[1] ?? 0) * D)).premultiply(q2.setFromAxisAngle(P_.n, (h.s === 'L' ? 1 : -1) * (g[0] ?? 0) * D)); h.o.position.copy(h.at).addScaledVector(e3.set(0, 1, 0).applyQuaternion(h.o.quaternion), g[2] ?? 0); }
    const mv = this.spring('move', 'move', p.mv ?? v0, dt), r = this.spring('roll', 'spin', [p.pitch ?? 0, p.spin ?? 0, p.roll ?? 0], dt), sq = this.spring('sq', 'big', [p.sq ?? 1], dt)[0], M = this.model, T = this.tall;
    // tipping turns the body about its middle, so a somersault stays in place
    M.quaternion.setFromEuler(e.set(r[0] * D, r[1] * D, r[2] * D, 'YXZ')); const c = new THREE.Vector3(0, .5 * T, 0), c2 = c.clone().applyQuaternion(M.quaternion); M.position.set(mv[1] * T, 0, mv[0] * T).add(c).sub(c2); M.position.y += (p.up ?? 0) * T; M.scale.set(T / Math.sqrt(sq), T * sq, T / Math.sqrt(sq));
    const drop = mv[2]; if (this.hip?.parent) { const up = this.a.rest.get('Hip'); if (up) this.hip.position.add(c.set(0, drop, 0).applyQuaternion(down.copy(up).invert())); }
    this.root.updateMatrixWorld(true); const M_ = p.motion; this.wear(M_, dt); const k_ = this.k.legs, pl = (M_?.air ? 0 : k_) + (1 - k_) * (p.plant ?? 1); if (this.legs && pl > .01) this.plant(p, dt, pl); this.hold(p, dt);
    this.settle.lead(p.fit, dt); this.again = () => this.settle.tick(T, (p.up ?? 0) < -.02 || p.pitch ? null : this.root.position.y, this.root.quaternion, (i, back) => this.seat(i, back), () => this.second()); if (!this.raw) this.again(); else for (const i of this.settle.items) if (i.shield) { this.seat(i, false); this.put(i); }
    const high = p.up ?? 0; if (Math.abs(high - this.high) > .7) for (const d of this.drags) d.reset(); this.high = high; /* put somewhere else, not moved there: cloth must not stretch across the gap */ for (const d of this.drags) d.tick(dt, 21, .34);
  }
  /** Feet stay where they were put while the hips move: two bones bent to reach a spot on the ground. */
  private plant(p: P, dt: number, k: number) {
    const M = this.model, T = M.scale.y; for (const s of LEGS) {
      const th = this.bones.get(`${s}_Thigh`)!, ca = this.bones.get(`${s}_Calf`)!, ft = this.bones.get(`${s}_Foot`)!, home = this.a.at.get(`${s}_Foot`)!, st = this.spring(`foot${s}`, 'feet', (s === 'L' ? p.lft : p.rft) ?? [0, 0, 0], dt); if (!th || !ca || !ft) continue;
      const goal = new THREE.Vector3(home.x + (s === 'L' ? 1 : -1) * (st[2] ?? 0), home.y + st[1], home.z + st[0]).lerp(this.step(s, home.y), this.k.legs).multiplyScalar(T).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion())).add(this.root.position), foot = ft.getWorldQuaternion(new THREE.Quaternion());
      const A = th.getWorldPosition(new THREE.Vector3()), K = ca.getWorldPosition(new THREE.Vector3()), F = ft.getWorldPosition(new THREE.Vector3()), u = A.clone().sub(K), v = F.clone().sub(K), l1 = u.length(), l2 = v.length(), d = Math.min(l1 + l2 - .002 * T, Math.max(.2 * T, A.distanceTo(goal))), now = u.angleTo(v), want = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
      const ax = u.clone().cross(v); if (ax.lengthSq() < 1e-8) ax.set(1, 0, 0).applyQuaternion(this.root.quaternion); ax.normalize(); const pq = new THREE.Quaternion(), wr = new THREE.Quaternion().setFromAxisAngle(ax, (want - now) * k);
      const by = (b: THREE.Object3D, r: THREE.Quaternion) => { b.parent!.getWorldQuaternion(pq); b.quaternion.premultiply(pq.clone().invert().multiply(r).multiply(pq)); b.updateMatrixWorld(true); }; by(ca, wr); ft.getWorldPosition(F);
      by(th, new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(F.sub(A).normalize(), goal.sub(A).normalize()), k)); ft.parent!.getWorldQuaternion(pq); ft.quaternion.slerp(pq.invert().multiply(foot), k * .8); ft.updateMatrixWorld(true);
    }
  }
  private step(s: string, y: number) { const o = s === 'L' ? 3 : 6, f = this.fa.p; return new THREE.Vector3(f[o] * this.leg, y + Math.max(0, f[o + 1]) * this.leg, f[o + 2] * this.leg); }
  /** Puts recorded movement on: every joint chases it on a spring of its own, so a cut from one clip to the next is a swing, not a jump. */
  private wear(m: Worn | undefined, dt: number) {
    const w = this.k, go = (k: 'arms' | 'legs' | 'trunk', to: number, r: number) => { w[k] += (to - w[k]) * (1 - Math.exp(-dt * r)); if (to === 0 && w[k] < .004) w[k] = 0; if (to === 1 && w[k] > .996) w[k] = 1; }, F = this.fa;
    if (m && sample(m.a, F)) { if (m.b && m.u && sample(m.b, this.fb)) { const u = m.u, q = F.q, z = this.fb.q; for (let i = 0; i < 60; i += 4) { q1.fromArray(q, i).slerp(q2.fromArray(z, i), u).toArray(q, i); } for (let i = 0; i < 9; i++) F.p[i] += (this.fb.p[i] - F.p[i]) * u; } const c = m.loose ? 1 : 0; for (let i = 2; i >= 0; i--) { F.p[i * 3] -= F.p[0] * c; F.p[i * 3 + 2] -= F.p[2] * c; } if (m.low) { F.p[1] -= m.low; } const s = this.spring('stride', 'stride', [...F.p], dt); for (let i = 0; i < 9; i++) F.p[i] = s[i]; const first = !this.worn; this.worn = true; for (const k of ['arms', 'legs', 'trunk'] as const) { go(k, m[k] ?? 1, first ? 1e4 : 30); } } else { this.worn = false; for (const k of ['arms', 'legs', 'trunk'] as const) go(k, 0, 24); }
    if (!w.arms && !w.legs && !w.trunk) { this.chase.clear(); return; } const M = this.model, base = M.getWorldQuaternion(new THREE.Quaternion()), T = this.tall, hip = this.hip;
    if (hip?.parent && this.legs && w.legs && !m?.air) { const at = this.a.at.get('Hip')!, foot = this.a.at.get('L_Foot')!.y, g = new THREE.Vector3(F.p[0] * this.leg, foot + F.p[1] * this.leg, F.p[2] * this.leg), o = hip.getWorldPosition(new THREE.Vector3()); g.applyMatrix4(M.matrixWorld); o.lerp(g, w.legs); hip.position.copy(hip.parent.worldToLocal(o)); hip.updateMatrixWorld(true); void at; }
    const turn = (bone: string, j: number, kind: string, k: number, dir?: [string, THREE.Vector3], j2 = -1, u = 0) => { const b = this.bones.get(bone), own = this.a.own.get(bone); if (!b || !own) return;
      const g = new THREE.Quaternion().fromArray(F.q, j * 4); if (j2 >= 0) g.slerp(q2.fromArray(F.q, j2 * 4), u); let s = this.chase.get(bone); if (!s) { s = { q: g.clone(), v: new THREE.Vector3() }; this.chase.set(bone, s); } const [f, z] = CHASE[kind];
      for (let left = dt; left > 1e-6; left -= 1 / 240) { const h = Math.min(1 / 240, left), d = q1.copy(g).multiply(q2.copy(s.q).invert()); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); const n = Math.hypot(d.x, d.y, d.z), a = 2 * Math.atan2(n, d.w), r = n > 1e-6 ? a / n : 2; e3.set(d.x * r, d.y * r, d.z * r); s.v.multiplyScalar(1 - 2 * z * f * h / (1 + 2 * z * f * h)).addScaledVector(e3, f * f * h / (1 + 2 * z * f * h)); const v = s.v.length() * h; if (v > 1e-7) s.q.premultiply(q1.setFromAxisAngle(e3.copy(s.v).normalize(), v)).normalize(); }
      if (k <= 0) return; const A = new THREE.Quaternion(); if (dir) { const from = this.a.at.get(dir[0].split('>')[1])!.clone().sub(this.a.at.get(dir[0].split('>')[0])!).normalize(); A.setFromUnitVectors(from, dir[1]); }
      const to = base.clone().multiply(s.q).multiply(A).multiply(own), wq = b.getWorldQuaternion(new THREE.Quaternion()).slerp(to, k), pq = b.parent!.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(pq.invert().multiply(wq)); b.updateMatrixWorld(true); };
    const X = new THREE.Vector3(1, 0, 0), X_ = new THREE.Vector3(-1, 0, 0), Y_ = new THREE.Vector3(0, -1, 0), t = w.trunk;
    turn('Hip', 0, 'hip', Math.max(t, w.legs) * (this.legs ? 1 : .5)); turn('Waist', 0, 'trunk', t, undefined, 1, .3); turn('Spine01', 0, 'trunk', t, undefined, 1, .65); turn('Spine02', 1, 'trunk', t); turn('NeckTwist01', 1, 'head', t, undefined, 2, .5); turn('Head', 2, 'head', t * .85); if (m?.head && t) { const b = this.bones.get('Head')!, pq = b.parent!.getWorldQuaternion(new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(base); b.quaternion.premultiply(pq.clone().invert().multiply(q1.setFromAxisAngle(up, m.head * D * t)).multiply(pq)); b.updateMatrixWorld(true); }
    for (const s of LEGS) { const o = s === 'L' ? 3 : 9, d = s === 'L' ? X : X_; const lift = e3.copy(d).applyQuaternion(q1.fromArray(F.q, o * 4)).y, cl = this.bones.get(`${s}_Clavicle`); if (cl && w.arms) { const pq = cl.parent!.getWorldQuaternion(new THREE.Quaternion()), ax = new THREE.Vector3(0, 0, s === 'L' ? 1 : -1).applyQuaternion(this.bones.get('Spine02')!.getWorldQuaternion(new THREE.Quaternion()).multiply(this.a.own.get('Spine02')!.clone().invert())), lf = this.spring(`clav${s}`, 'Upperarm', [Math.max(-4, lift * 24)], dt)[0] * w.arms; cl.quaternion.premultiply(pq.clone().invert().multiply(q1.setFromAxisAngle(ax, lf * D)).multiply(pq)); cl.updateMatrixWorld(true); }
      const end = this.bones.has(`${s}_Hand`) ? `${s}_Hand` : ''; turn(`${s}_Upperarm`, o, 'arm', w.arms, [`${s}_Upperarm>${s}_Forearm`, d]); if (end) { turn(`${s}_Forearm`, o + 1, 'fore', w.arms, [`${s}_Forearm>${end}`, d]); turn(end, o + 2, 'hand', w.arms, [`${s}_Forearm>${end}`, d]); }
      if (this.legs) { turn(`${s}_Thigh`, o + 3, 'leg', w.legs, [`${s}_Thigh>${s}_Calf`, Y_]); turn(`${s}_Calf`, o + 4, 'leg', w.legs, [`${s}_Calf>${s}_Foot`, Y_]); turn(`${s}_Foot`, o + 5, 'foot', w.legs); } }
  }
  /** Points the weapon where the pose says, hand first and grip for the rest; the second hand finds the shaft. */
  private hold(p: P, dt: number) {
    const m = p.motion, h = this.arms.find((x) => x.s === 'R' && x.p && x.spec.grip && !x.spec.turn), ha = this.bones.get('R_Hand'); this.k.aim += ((m?.aim ? 1 : 0) - this.k.aim) * (1 - Math.exp(-dt * 28)); this.k.two += ((m?.two !== undefined ? 1 : 0) - this.k.two) * (1 - Math.exp(-dt * 20)); if (!h || !ha) return;
    this.slide = 0; const g = this.state.get(`held${h.spec.file}${h.s}`); if (g) this.slide = g.x[2] ?? 0; const M = this.model.getWorldQuaternion(new THREE.Quaternion()), lh = this.bones.get('L_Hand'); let want = m?.aim; // two hands apart on a shaft say themselves where it points
    if (m?.two !== undefined && lh && this.k.two > .01) { const s = this.slide = this.slide * (1 - this.k.two) + m.two * this.k.two; void s; const d = lh.getWorldPosition(new THREE.Vector3()).sub(ha.getWorldPosition(e3)), l = d.length() / this.tall; if (!want && l > .1) want = d.normalize().applyQuaternion(q1.copy(M).invert()).toArray(); }
    if (want && !m?.aim) this.k.aim += (1 - this.k.aim) * (1 - Math.exp(-dt * 40)); if (want) { const v = this.spring('aim', 'aim', want, dt); this.aimed.set(v[0], v[1], v[2]).normalize(); }
    const world = (o: THREE.Object3D, w: THREE.Quaternion) => { o.quaternion.copy(o.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); o.updateMatrixWorld(true); };
    if (this.k.aim > .01) { const up = new THREE.Vector3(0, 1, 0).applyQuaternion(h.o.getWorldQuaternion(q1)), to = this.aimed.clone().applyQuaternion(this.model.getWorldQuaternion(q2)), by = new THREE.Quaternion().setFromUnitVectors(up, to), ang = 2 * Math.acos(Math.min(1, Math.abs(by.w))), all = this.k.aim, most = Math.min(1, 62 * D / Math.max(1e-3, ang)); world(ha, new THREE.Quaternion().slerp(by, most * all).multiply(ha.getWorldQuaternion(new THREE.Quaternion())));
      const up2 = new THREE.Vector3(0, 1, 0).applyQuaternion(h.o.getWorldQuaternion(q1)); world(h.o, new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(up2, to), all).multiply(h.o.getWorldQuaternion(new THREE.Quaternion()))); }
    if (h.p && this.k.two > .01) { h.o.position.copy(h.at).addScaledVector(e3.set(0, 1, 0).applyQuaternion(h.o.quaternion), this.slide); h.o.updateMatrixWorld(true); }
  }
  private aimed = new THREE.Vector3(0, 1, 0); private slide = 0;
  /** The left hand on the shaft of what the right one holds. */
  private second(): boolean { const k = this.k.two, h = this.arms.find((x) => x.s === 'R' && x.p && x.spec.grip && !x.spec.turn), ha = this.bones.get('L_Hand'), P_ = this.palms.get('L'), sh = this.bones.get('L_Upperarm'); if (k < .02 || !h || !ha || !P_ || !sh) return false; const T = this.tall, w = h.o.getWorldQuaternion(new THREE.Quaternion()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(w), A = sh.getWorldPosition(new THREE.Vector3()), O = h.o.getWorldPosition(new THREE.Vector3()).addScaledVector(up, -this.slide * T), reach = A.distanceTo(this.bones.get('L_Forearm')!.getWorldPosition(e3)) + this.bones.get('L_Forearm')!.getWorldPosition(new THREE.Vector3()).distanceTo(ha.getWorldPosition(e3)), at0 = ha.localToWorld(P_.knuckle.clone()).sub(O).dot(up) / T, at1 = A.clone().sub(O).dot(up) / T, off = (x: number) => (Math.abs(x) < .12 ? (x < 0 ? -.12 : .12) : Math.max(-.45, Math.min(.5, x))), R0 = [off(at0), (off(at0) + off(at1)) / 2, off(at1)].map((x) => O.clone().addScaledVector(up, off(x) * T)).reduce((x, y) => (x.distanceTo(A) < reach * .97 ? x : y.distanceTo(A) < x.distanceTo(A) ? y : x)); // the nearest place on the shaft the arm can come to, no nearer than a hand to the other
    const s = R0.clone().sub(A), far = s.length(), k2 = k * Math.min(1, Math.max(0, (1.25 * reach - far) / (.25 * reach))); if (k2 < .02) return false; const hq = ha.getWorldQuaternion(new THREE.Quaternion()), a = P_.a.clone().applyQuaternion(hq); hq.premultiply(q1.setFromUnitVectors(a, up)); const n = P_.n.clone().applyQuaternion(hq), out = R0.clone().sub(A).addScaledVector(up, -R0.clone().sub(A).dot(up)).normalize(), side = n.dot(out) < -.2 ? 1 : 0; if (side) hq.premultiply(q1.setFromAxisAngle(up, Math.PI * .6));
    const grip = P_.knuckle.clone().multiplyScalar(.97).addScaledVector(P_.n, P_.r * 1.05 + (h.spec.thick ?? .01)).multiplyScalar(T).applyQuaternion(hq), W = R0.sub(grip), from = ha.getWorldPosition(new THREE.Vector3()).lerp(W, k2), q0 = ha.getWorldQuaternion(new THREE.Quaternion()).slerp(hq, k2); this.settle.reach('L', from); ha.quaternion.copy(ha.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q0)); ha.updateMatrixWorld(true); return true; }
  private put(i: Item) { const o = i.o, p = o.parent!; o.position.copy(p.worldToLocal(i.pos.clone().sub(e3.copy(i.at).multiplyScalar(i.size).applyQuaternion(i.q)))); o.quaternion.copy(p.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(i.q)); o.updateMatrixWorld(true); }
  /** How a held thing sits in its hand: from the hand to the thing, and back again when the thing had to give way. */
  private seat(i: Item, back: boolean) {
    const ha = this.bones.get(`${i.side}_Hand`)!, P_ = this.palms.get(i.side)!, T = this.tall; if (!back) i.size = i.o.getWorldScale(e3).x;
    if (i.shield) { const knuckle = P_.knuckle; if (!back) { const c = this.bones.get('Spine02')!, f = new THREE.Vector3(.3, -.04, 1).normalize().applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion()).multiply(this.a.own.get('Spine02')!.clone().invert())), g = new THREE.Vector3(.25, 0, 1).applyQuaternion(this.model.getWorldQuaternion(q1)), z = f.lerp(g, .35).normalize(); if (this.face) z.set(...this.face).applyQuaternion(this.model.getWorldQuaternion(q1)).normalize(); const u = new THREE.Vector3(0, 1, 0).addScaledVector(z, -z.y).normalize(), x = u.clone().cross(z); i.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, u, z)); this.fist(i, ha, P_); i.pos.copy(ha.localToWorld(knuckle.clone())); this.put(i); return; }
      this.fist(i, ha, P_); const W = i.pos.clone().sub(knuckle.clone().multiplyScalar(T).applyQuaternion(ha.getWorldQuaternion(new THREE.Quaternion()))); this.settle.reach('L', W); this.fist(i, ha, P_); this.put(i); return; }
    if (!i.cuff) i.at.set(0, -(this.slide / (i.o.scale.x || 1)), 0); if (!back) { i.o.getWorldQuaternion(i.q); i.o.getWorldPosition(i.pos).add(e3.copy(i.at).multiplyScalar(i.size).applyQuaternion(i.q)); return; } const hq = i.q.clone().multiply(i.o.quaternion.clone().invert()), W = i.pos.clone().sub(e3.copy(i.at).multiplyScalar(i.size).applyQuaternion(i.q)).sub(i.o.position.clone().multiply(ha.getWorldScale(new THREE.Vector3())).applyQuaternion(hq)); ha.quaternion.copy(ha.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hq)); ha.updateMatrixWorld(true); this.settle.reach(i.side, W);
  }
  private face?: [number, number, number];
  /** The left fist round the bar behind a shield: knuckles forward, palm down and in. */
  private fist(i: Item, ha: THREE.Object3D, P_: Palm) { const z = new THREE.Vector3(-.35, -.15, 1).normalize().applyQuaternion(i.q), n = new THREE.Vector3(-.75, -.65, 0).applyQuaternion(i.q); n.addScaledVector(z, -n.dot(z)).normalize(); const a = z.clone().cross(n), w = new THREE.Matrix4().makeBasis(z, n, a), o = new THREE.Matrix4().makeBasis(P_.d, P_.n, P_.d.clone().cross(P_.n)); q1.setFromRotationMatrix(w.multiply(o.transpose())); ha.quaternion.copy(ha.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q1)); ha.updateMatrixWorld(true); }
  /** Where a joint is in the world, or beyond it along the limb (reach, in heights). */
  bone(name: string, reach = 0, out = new THREE.Vector3()) { const b = this.bones.get(name); if (!b) return this.root.localToWorld(out.set(0, .6 * this.tall, .1)); b.getWorldPosition(out); if (reach && b.parent) { const d = out.clone().sub(b.parent.getWorldPosition(new THREE.Vector3())); if (d.lengthSq() > 1e-8) out.addScaledVector(d.normalize(), reach * this.tall); } return out; }
}
