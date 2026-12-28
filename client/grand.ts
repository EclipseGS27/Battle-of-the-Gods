// The great effects: a pillar of torn light, a sun on the ground, a standing column of water, a swarm of blades, an eye as big as the sky, a wall of fire
// running outward, and what a god leaves behind in a dash. Light here is made of threads: a white heart, colour round it, and a second colour only along the torn edges.
// Each is one or a few meshes whose shader does all the moving. stage.ts, miracles.ts and film.ts decide when.
import * as THREE from 'three';
import { hdr, noise, PREMUL, v3, type V3, type Vfx } from './vfx';
const { sin, cos, PI, min, max, random } = Math, rnd = (a: number, b: number) => a + random() * (b - a), ease = (k: number) => 1 - (1 - min(1, max(0, k))) ** 3;
type U = Record<string, THREE.IUniform>;
const HEAD = `uniform sampler2D grain; uniform float t, k, seed; uniform vec3 color, edge;
  float fog(vec2 p){ return texture2D(grain, p).r; } float vein(vec2 p){ return texture2D(grain, p).b; } float h1(float x){ return fract(sin(x*91.7 + seed*13.)*4375.5); }\n`;
const END = '\n#include <colorspace_fragment>\n}';
function paint(u: U, vertexShader: string, fragmentShader: string, o: THREE.ShaderMaterialParameters = {}) {
  const all: U = { grain: { value: noise() }, t: { value: 0 }, k: { value: 0 }, seed: { value: rnd(0, 9) }, ...u };
  return new THREE.ShaderMaterial({ uniforms: all, side: THREE.DoubleSide, ...PREMUL, vertexShader: HEAD + vertexShader, fragmentShader: HEAD + fragmentShader + END, ...o });
}
const tick = (m: THREE.ShaderMaterial, t: number, k: number) => { m.uniforms.t.value = t; m.uniforms.k.value = k; };
const square = () => new THREE.PlaneGeometry(2, 2);
/** Always flat to the lens; z: how far it is pulled towards it. */
const FACING = (z = 0) => `varying vec2 v; void main(){ v = uv*2. - 1.; vec4 c = modelViewMatrix*vec4(0., 0., 0., 1.); c.xy += position.xy*length(modelMatrix[0].xyz); c.z += ${z.toFixed(2)}; gl_Position = projectionMatrix*c; }`;

// ---------------------------------------------------------------- a pillar of light
const luma = (c: string) => { const q = new THREE.Color(c); return .2126 * q.r + .7152 * q.g + .0722 * q.b; }; // yellow light blinds long before violet does
/** Light comes down from the sky and does not stop at the ground. color: its body; edge: what burns along its torn sides. */
export function column(v: Vfx, at: V3, o: { r: number; color: string; edge: string; life: number; tall?: number; power?: number }) {
  const g = new THREE.Group(), tall = o.tall ?? 26, P = (o.power ?? 1) * (.5 + .4 * v.bright) * (1.12 - .42 * luma(o.color)), c = { value: hdr(o.color, P) }, e = { value: hdr(o.edge, P) }, mats: THREE.ShaderMaterial[] = [];
  const veil = (r: number, dir: number, thin: number) => {
    const m = paint({ color: c, edge: e, dir: { value: dir }, thin: { value: thin }, tall: { value: tall } }, `varying vec2 u; varying float face, high, front; uniform float dir, tall;
      void main(){ u = uv; vec3 p = position; float y = uv.y*tall; high = y; float n = texture2D(grain, vec2(uv.x*2., y*.05 - t*1.1 + seed)).r - .4; p.xz *= 1. + n*1.1 + .3*exp(-y*1.2); vec4 mv = modelViewMatrix*vec4(p, 1.); vec3 w = normalize(normalMatrix*normal); face = abs(dot(w, normalize(mv.xyz))); front = step(0., -dot(w, normalize(mv.xyz))); gl_Position = projectionMatrix*mv; }`,
      `varying vec2 u; varying float face, high, front; uniform float dir, thin;
      void main(){ float turn = u.x*2. + dir*(high*.045 + t*.35), warp = fog(vec2(turn*.5, high*.06 - t*.9 + seed)); vec2 q = vec2(turn + warp*.35, high*.085 - t*1.7 + seed); float n = fog(q)*.62 + vein(q*vec2(2., 1.3) + warp*.4)*.5;
        float gate = mix(.47, .56, thin) + .5*smoothstep(.62, 1., k) + .35*smoothstep(.12, 0., k)*smoothstep(0., 8., high), m = smoothstep(gate, gate + .04, n), lip = m*smoothstep(gate + .13, gate + .02, n), thread = pow(vein(vec2(turn*3., high*.03 - t*2.3 + seed)), 9.)*3.;
        float side = smoothstep(.0, .35, face)*(1. - .35*face), clear = mix(1., .14, front*smoothstep(5.6, 3.2, high)); // the near half thins out where the bodies stand
        vec3 l = color*(m*(.1 + .9*pow(n, 3.)) + thread*.35)*(1. - .9*lip) + edge*lip*(.55 + .7*thin); gl_FragColor = vec4(l*side*clear, m*.4*side*clear);`);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tall, 40, 40, true).translate(0, tall / 2, 0), m); mesh.renderOrder = 8; mats.push(m); g.add(mesh);
  };
  veil(o.r * .62, 1, 0); veil(o.r, -1, 1);
  // the heart: one white stream that forks and heals, behind whoever stands in it
  const core = paint({ color: c, edge: e, wide: { value: o.r * 1.5 }, tall: { value: tall } }, `varying vec2 u; uniform float wide, tall; void main(){ u = vec2(position.x, uv.y*tall); vec4 c = modelViewMatrix*vec4(0., uv.y*tall, 0., 1.); c.x += position.x*wide; c.z -= .5; gl_Position = projectionMatrix*c; }`,
    `varying vec2 u; void main(){ float on = smoothstep(0., .05, k)*smoothstep(1., .55, k), s = 0., w = 0.; for (int i = 0; i < 3; i++) { float f = float(i), x = u.x + (fog(vec2(u.y*.055 - t*1.9 + f*.31, seed + f*.4)) - .42)*(.5 + .45*f), d = abs(x), z = (.13 - .035*f)*on*(.45 + 1.1*fog(vec2(u.y*.12 - t*2.6, f*.2 + seed))) + .5*exp(-u.y*2.2)*on; s += smoothstep(z, z*.25, d)*(1. - .28*f); w += exp(-d*d*40.)*.3; }
      float low = mix(.34, 1., smoothstep(1.4, 5., u.y)); vec3 l = (vec3(1.5)*min(1., s*s*.6) + color*(s*.5 + w*.7))*on*low; gl_FragColor = vec4(l*smoothstep(1., .7, abs(u.x)), 0.);`);
  const heart = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 1, 1).translate(0, .5, 0), core); heart.renderOrder = 9; mats.push(core); g.add(heart);
  // where it meets the ground it splashes, as fire does
  const skirt = paint({ color: c, edge: e }, `varying vec2 u; void main(){ u = uv; vec3 p = position; float n = texture2D(grain, vec2(uv.x*3., seed - t*.8)).r; p.xz *= 1. + uv.y*uv.y*(.2 + .9*n) + .25*k; p.y *= .3 + 1.7*n; gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.); }`,
    `varying vec2 u; void main(){ vec2 q = vec2(u.x*4., u.y*.5 - t*1.5 + seed); float n = fog(q)*.6 + vein(q*vec2(2., 1.4))*.5, gate = .3 + .55*u.y + .4*smoothstep(.55, 1., k), m = smoothstep(gate, gate + .06, n), lip = m*smoothstep(gate + .16, gate + .03, n); vec3 l = mix(color*.6, edge, .5*n)*m*(1.1 - u.y)*.6 + edge*lip*.9; gl_FragColor = vec4(l, m*.3)*smoothstep(0., .06, u.y);`);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(o.r, o.r * .8, o.r * .95, 48, 10, true).translate(0, o.r * .47, 0), skirt); foot.renderOrder = 8; mats.push(skirt); g.add(foot);
  g.position.set(at.x, .03, at.z);
  v.add(g, o.life, (t, k) => { for (const m of mats) tick(m, t, k); const s = ease(t / .09) * (1 - .55 * max(0, (k - .6) / .4)); g.scale.set(max(.01, s), 1, max(.01, s)); });
  const low = at.clone().setY(.05); v.ground('crack', low, o.r * 2.3, o.color, o.life + 1.6); front(v, low, o.r * 3.2, o.color, o.edge, min(.8, o.life)); v.light(at.clone().setY(2), o.color, 70, o.life * .8, 14);
  v.debris(low, { n: 14, kind: 'rock', color: '#2c2830', speed: o.r * 1.6, up: 9, size: .2, from: o.r }); v.sparks(low, { n: 46, color: o.edge, power: 2.4, speed: o.r * 5, dir: v3(0, 1, 0), spread: 1, life: .9, stretch: 1.5, from: o.r });
}

// ---------------------------------------------------------------- a wall of fire running outward
/** Runs out over the ground from a point and tears itself apart. Low: it never hides more than the feet. */
export function front(v: Vfx, at: V3, r: number, color: string, edge: string, life = .7) {
  const u = { color: { value: hdr(color, 1.3 * v.bright + .2) }, edge: { value: hdr(edge, 1.5 * v.bright + .2) } }, g = new THREE.Group();
  const flat = paint(u, 'varying vec2 v; void main(){ v = uv*2. - 1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    `varying vec2 v; void main(){ float r = length(v), a = atan(v.y, v.x)/6.2832, go = 1. - pow(1. - k, 2.6), n = fog(vec2(a*3., r*.35 - t*.5 + seed)), f = vein(vec2(a*7., r*.6 - t*.9 + seed)); float R = go*(.74 + .5*(n - .4)*(.6 + .7*k)), d = R - r; // tongues reach ahead of the rest
      float lip = smoothstep(.035, 0., abs(d))*(.5 + f), tail = step(0., d)*exp(-d*(7. + 7.*k))*smoothstep(.34 + .4*k, .8, f + .3*n), out_ = pow(1. - k, 1.3)*smoothstep(1., .9, r); vec3 l = (edge*lip*1.4 + color*tail*1.5 + color*exp(-r*3.2)*.22)*out_; gl_FragColor = vec4(l, .3*tail*out_);`, { polygonOffset: true, polygonOffsetFactor: -3 });
  const m = new THREE.Mesh(square(), flat); m.rotation.x = -PI / 2; m.rotation.z = rnd(0, 6); m.scale.setScalar(r); m.renderOrder = 4; g.add(m);
  const wall = paint(u, `varying vec2 u; void main(){ u = uv; float n = texture2D(grain, vec2(uv.x*3., seed)).r, go = 1. - pow(1. - k, 2.6); vec3 p = position; p.xz *= go*(.74 + .5*(n - .4)*(.6 + .7*k)); p.xz *= 1. + .1*uv.y; p.y *= (.4 + 1.5*n)*(1. - k); gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.); }`,
    `varying vec2 u; void main(){ float n = fog(vec2(u.x*8., u.y*.4 - t*1.6 + seed))*.6 + vein(vec2(u.x*14., u.y*.5 - t*2. + seed))*.5, gate = .32 + .6*u.y + .3*k, m = smoothstep(gate, gate + .08, n); gl_FragColor = vec4((color*(1. - u.y) + edge*smoothstep(gate + .2, gate, n))*m*(1. - k), m*.15);`);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * .16, 72, 4, true).translate(0, r * .08, 0), wall); w.renderOrder = 7; g.add(w);
  g.position.set(at.x, .05, at.z); v.add(g, life, (t, k) => { tick(flat, t, k); tick(wall, t, k); });
}

// ---------------------------------------------------------------- a sun, on the ground
/** It swells white, its skin breaks into red and gold, arches of fire stand up out of it, and it burns through from the inside. */
export function sun(v: Vfx, at: V3, r: number, life: number, color = '#ff5a14', edge = '#ffc04a') {
  const g = new THREE.Group(), u = { color: { value: hdr(color, 1) }, edge: { value: hdr(edge, 1) }, bright: { value: .5 + .5 * v.bright } };
  const skin = paint(u, 'varying vec3 p; varying float rim; void main(){ p = position; vec4 mv = modelViewMatrix*vec4(position*(1. + .07*(texture2D(grain, position.xy*.4 + t*.2).r - .4)), 1.); rim = 1. - abs(dot(normalize(normalMatrix*normal), normalize(mv.xyz))); gl_Position = projectionMatrix*mv; }',
    `varying vec3 p; varying float rim; uniform float bright; float skin3(vec3 q, float s){ vec3 w = pow(abs(normalize(p)), vec3(4.)); w /= w.x + w.y + w.z; return texture2D(grain, q.zy*s).r*w.x + texture2D(grain, q.xz*s).r*w.y + texture2D(grain, q.xy*s).r*w.z; }
     float ridge3(vec3 q, float s){ vec3 w = pow(abs(normalize(p)), vec3(4.)); w /= w.x + w.y + w.z; return texture2D(grain, q.zy*s).b*w.x + texture2D(grain, q.xz*s).b*w.y + texture2D(grain, q.xy*s).b*w.z; }
     void main(){ vec3 q = p + seed; float a = skin3(q + t*.12, .21), b = ridge3(q + a*.9 - t*.16, .38), heat = (a*.8 + b*.6 - .72)*2.1 + .58 + .22*exp(-k*14.) - .16*k; float hole = smoothstep(.55, 1., k)*1.5; if (heat + .2 < hole) discard;
       vec3 l = mix(color*.12, color*.95, smoothstep(.3, .52, heat)); l = mix(l, edge*1.35, smoothstep(.5, .68, heat)); l = mix(l, vec3(1.35, 1.1, .7), smoothstep(.74, 1.05, heat)); l += edge*pow(rim, 2.5)*1.1 + edge*smoothstep(.1, 0., heat + .2 - hole)*step(.01, hole)*1.6; gl_FragColor = vec4(l*bright, 1.);`, { transparent: true, depthWrite: true });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skin); ball.renderOrder = 6; g.add(ball);
  const halo = paint(u, FACING(-.4), `varying vec2 v; uniform float bright; void main(){ float r = length(v)*2.3, a = atan(v.y, v.x)/6.2832, n = fog(vec2(a*3., r*.3 - t*.7 + seed)), f = vein(vec2(a*8., r*.35 - t*1.1 + seed)); float reach = 1. + (.25 + 1.0*n*f)*(1. - k*.5), m = smoothstep(reach, reach - .35, r)*step(.9, r), on = smoothstep(1., .6, k); vec3 l = edge*m*(.35 + 1.2*f) + color*exp(-max(0., r - 1.)*2.6)*.75*step(.8, r); gl_FragColor = vec4(l*on*bright*smoothstep(2.3, 1.7, r), .25*m*on);`);
  const crown = new THREE.Mesh(square(), halo); crown.scale.setScalar(2.3); crown.renderOrder = 5; g.add(crown);
  const arch = paint(u, 'varying vec2 u; void main(){ u = uv; vec3 n = normal; vec3 p = position + n*.05*(texture2D(grain, vec2(uv.x*1.3 - t*.7, uv.y)).r - .4)*3.; gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.); }',
    `varying vec2 u; uniform float bright; void main(){ float n = vein(vec2(u.x*.9 - t*.7 + seed, u.y*.35 + u.x*.6)), on = smoothstep(u.x*.35 + .04, u.x*.35 + .12, k)*smoothstep(1., .6, k), m = smoothstep(.45 + .4*k, .7 + .2*k, n); gl_FragColor = vec4((edge*m*1.2 + color*.35*n)*on*bright, 0.);`);
  for (let i = 0; i < 5; i++) { const a = i * .72 + .1 + rnd(-.3, .3), l = rnd(.2, 1) ** 2 + .15, d = v3(cos(a), sin(a) * .5 + .55, rnd(-.4, .4)).normalize(), s = v3(-d.y, d.x, rnd(-.6, .6)).normalize(); for (let j = 0; j < 3; j++) { const w = (.13 + .16 * l) * (1 + .22 * j); const c = new THREE.CubicBezierCurve3(d.clone().addScaledVector(s, -w).normalize().multiplyScalar(.96), d.clone().multiplyScalar(1 + l * (1.1 + .12 * j)).addScaledVector(s, -w * 1.7), d.clone().multiplyScalar(1 + l * (1 + .1 * j)).addScaledVector(s, w * 1.9), d.clone().addScaledVector(s, w).normalize().multiplyScalar(.96)); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 26, .008 + .004 * j, 5), arch); m.renderOrder = 7; g.add(m); } }
  g.position.copy(at); v.add(g, life, (t, k) => { for (const m of [skin, halo, arch]) tick(m, t, k); g.scale.setScalar(r * max(.01, ease(t / .16) * (.82 + .24 * k))); });
  const low = at.clone().setY(.05); front(v, low, r * 2.7, color, edge, min(1.1, life)); v.after(.12, () => front(v, low, r * 3.4, color, edge, min(1.2, life))); v.ground('crack', low, r * 1.9, color, life + 1.6); v.light(at.clone().setY(r + .5), edge, 90, life * .8, 16);
  v.debris(low, { n: 30, kind: 'rock', color: '#241a18', speed: r * 2.6, up: 8, size: .26, from: r }); v.sparks(at, { n: 80, color: edge, power: 2.2, speed: r * 5, life: 1.2, fall: -1.5, from: r });
}

// ---------------------------------------------------------------- a column of water
/** The sea stands up: glass and foam, turning, with a crown that breaks off at the top. */
export function spout(v: Vfx, at: V3, o: { r: number; tall: number; life: number; color?: string; spin?: number }) {
  const g = new THREE.Group(), u = { color: { value: new THREE.Color(o.color ?? '#14a0ad') }, edge: { value: new THREE.Color('#eafcff') }, spin: { value: o.spin ?? 1 }, tall: { value: o.tall }, wide: { value: o.r } };
  const m = paint(u, `varying vec2 u; varying vec3 n, w; varying float lump; uniform float spin, tall, wide;
    vec3 body(vec2 q){ float y = q.y, a = q.x*6.2832, top = smoothstep(.66, 1., y), foot = exp(-y*9.); float s = q.x + spin*(y*.42 - t*.55); float big = texture2D(grain, vec2(s*1., y*.5 - t*.35 + seed)).r - .42, mid = texture2D(grain, vec2(s*3., y*1.1 - t*.7 + seed)).b - .5;
      float r = wide*(.7 + .45*foot + .55*top*(.6 + 2.2*big) + big*.75 + mid*.24), up = smoothstep(0., .16, k), fall = smoothstep(.62, 1., k); float h = tall*up*(1. - .8*fall)*(1. + top*big*1.1); return vec3(cos(a)*r*(1. + fall*.5), y*h, sin(a)*r*(1. + fall*.5)); }
    void main(){ u = uv; vec3 p = body(uv), px = body(uv + vec2(.008, 0.)) - p, py = body(uv + vec2(0., .012)) - p; n = normalize(normalMatrix*cross(py, px)); lump = texture2D(grain, vec2(uv.x*3. + spin*(uv.y*1.26 - t*1.65), uv.y*1.1 - t*.7 + seed)).b; vec4 mv = modelViewMatrix*vec4(p, 1.); w = mv.xyz; gl_Position = projectionMatrix*mv; }`,
    `varying vec2 u; varying vec3 n, w; varying float lump; uniform float spin; void main(){ float s = u.x + spin*(u.y*.42 - t*.55); float f = vein(vec2(s*4., u.y*1.6 - t*.9 + seed)), f2 = fog(vec2(s*9., u.y*3.6 - t*1.5 + seed)), tear = smoothstep(.55, 1., k); if (f*.6 + f2*.5 < tear*.95 + .22*smoothstep(.86, 1., u.y)) discard;
      vec3 N = normalize(n), V = normalize(-w); if (dot(N, V) < 0.) N = -N; N = normalize(N + vec3(f - .55, f2 - .45, 0.)*1.1); float fr = pow(1. - max(0., dot(N, V)), 2.4), sp = pow(max(0., dot(reflect(-normalize(vec3(-.5, .8, .5)), N), V)), 26.), foam = smoothstep(.74, .86, lump*.5 + f2*.62 + .16*exp(-u.y*9.) + .15*smoothstep(.75, 1., u.y) + .06*k), day = smoothstep(-.2, .7, dot(N, normalize(vec3(-.4, .8, .4))));
      vec3 l = mix(color*.05, color*.5, day*.45 + .75*pow(f, 3.)); l += mix(color, edge, .5)*fr*.5 + edge*sp*1.1; l = mix(l, edge*(.3 + .45*day), foam*.8); float a = clamp(.6 + .4*fr + foam*.5, 0., .96); gl_FragColor = vec4(l*a, a);`);
  for (const s of [1, .62]) { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 80, 44).translate(.5, .5, 0), m); mesh.scale.set(s, s === 1 ? 1 : 1.12, s); mesh.renderOrder = s === 1 ? 8 : 7; g.add(mesh); }
  g.position.set(at.x, .02, at.z); v.add(g, o.life, (t, k) => tick(m, t, k));
  const low = at.clone().setY(.1), spray = (n: number) => { v.sparks(low, { n, color: '#dffcff', power: 1.1, speed: o.tall * 1.5, dir: v3(0, 1, 0), spread: .55, life: .9, fall: 13, drag: .6, size: .045, from: o.r * 1.2, stretch: .8 }); v.debris(low, { n: Math.ceil(n * .4), kind: 'gob', color: '#5fc9d2', speed: o.r * 2.2, up: o.tall * 1.3, size: .13, from: o.r, life: 1.3 }); };
  spray(60); v.after(.18, () => spray(34)); v.after(.4, () => spray(24)); v.ground('water', low, o.r * 2.6, o.color ?? '#14a0ad', o.life + .6);
  for (let i = 0; i < 7; i++) { const a = i * .9, d = v3(sin(a), 0, cos(a)); v.smoke('splash', low.clone().addScaledVector(d, o.r * 1.15).setY(o.r * .45), { size: o.r * 1.5, grow: 1.6, life: rnd(.6, .95), color: '#9fe9ee', vel: d.multiplyScalar(o.r * 1.8) }); }
}

// ---------------------------------------------------------------- a swarm of blades
/** Hundreds of blades of light pour along a curve, turning about each other like fish, and all arrive at one point. len: how long each streak is. */
export function swarm(v: Vfx, path: [V3, V3, V3, V3], o: { n: number; color: string; edge: string; life: number; wide?: number; /** How much of the time passes between the first and the last. */ spread?: number; size?: number; len?: number; turns?: number }) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), n = Math.ceil(o.n), a = new Float32Array(n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n; for (let i = 0; i < n; i++) a.set([random(), Math.sqrt(random()), random() * 6.283, rnd(.6, 1.4)], i * 4); g.setAttribute('one', new THREE.InstancedBufferAttribute(a, 4));
  const m = paint({ color: { value: hdr(o.color, 1.1 * v.bright + .3) }, edge: { value: hdr(o.edge, 1.0 * v.bright + .3) }, A: { value: path[0] }, B: { value: path[1] }, C: { value: path[2] }, D: { value: path[3] }, wide: { value: o.wide ?? 2.2 }, spread: { value: o.spread ?? .55 }, size: { value: o.size ?? .045 }, len: { value: o.len ?? .11 }, turns: { value: o.turns ?? 1.2 } },
    `attribute vec4 one; uniform vec3 A, B, C, D; uniform float wide, spread, size, len, turns; varying vec2 u; varying float lit, on;
     vec3 at(float s){ float i = 1. - s; vec3 p = i*i*i*A + 3.*i*i*s*B + 3.*i*s*s*C + s*s*s*D, d = normalize(3.*i*i*(B - A) + 6.*i*s*(C - B) + 3.*s*s*(D - C) + 1e-4), x = normalize(cross(d, vec3(.13, 1., .21))), y = cross(x, d); float r = wide*one.y*(1. - pow(s, 3.))*(.55 + .45*sin(s*5. + one.z)), w = one.z + s*turns*6.28*(.5 + .5*one.w); return p + (x*cos(w) + y*sin(w))*r; }
     void main(){ float s = (k - one.x*spread)/(1. - spread); on = step(0., s)*step(s, 1.); if (on < .5) { gl_Position = vec4(2.); return; } s = pow(s, 1.35); vec4 a = viewMatrix*vec4(at(s), 1.), b = viewMatrix*vec4(at(max(0., s - len*one.w)), 1.); vec2 d = a.xy - b.xy; float l = length(d); vec2 x = l > 1e-4 ? d/l : vec2(1., 0.); vec4 c = mix(b, a, uv.x); c.xy += vec2(-x.y, x.x)*(uv.y - .5)*size*2.*one.w; u = uv; lit = .5 + .7*fract(one.z*7.); gl_Position = projectionMatrix*c; }`,
    `varying vec2 u; varying float lit, on; void main(){ float y = abs(u.y - .5)*2., tip = smoothstep(1., .9, u.x), blade = step(.72, u.x)*smoothstep(1., .55, y/max(.02, tip*(.35 + .65*smoothstep(.72, .8, u.x)))), hilt = step(.74, u.x)*step(u.x, .77)*step(y, .95), tail = pow(u.x, 2.)*smoothstep(.36*u.x + .02, 0., y); vec3 l = edge*(blade*tip*.8 + hilt*.4) + color*(tail*1.5 + blade*.5); if (l.r + l.g + l.b < .01) discard; gl_FragColor = vec4(l*lit, 0.);`);
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 9; v.add(mesh, o.life, (t, k) => tick(m, t, k));
}

// ---------------------------------------------------------------- an eye as big as the sky
/** Something under the sea opens an eye. It looks where look() says, from -1 to 1 both ways. */
export function abyss(v: Vfx, at: V3, r: number, life: number, color = '#1fd68c', iris = '#ff5a1a', look: () => [number, number] = () => [0, 0]) {
  const m = paint({ color: { value: hdr(color) }, edge: { value: hdr(iris) }, open: { value: 0 }, look: { value: new THREE.Vector2() } }, FACING(), `varying vec2 v; uniform float open; uniform vec2 look;
    void main(){ vec2 p = v*1.25; float n = fog(p*.35 + seed), f = vein(p*.8 + seed), r = length(p*vec2(.86, 1.)), x = p.x/.92, lid = .54*open*pow(max(0., 1. - x*x), .7), up = lid*1.12 + .02*(f - .5), low = -lid*.86 + .02*(n - .5); float in_ = smoothstep(up + .012, up - .012, p.y)*smoothstep(low - .012, low + .012, p.y)*step(abs(x), 1.);
      // the flesh round it: wet scales, folds that follow the lids, ink in every fold, light along its rim
      float fold = abs(p.y - (p.y > 0. ? up : low)), scale = texture2D(grain, p*.55 + .1*n).g, crease = smoothstep(.02, .06, abs(fract(fold*5.5 + n*.55) - .5)*.5), body = smoothstep(1.02, .8, r + .35*(n - .4)); vec3 l = mix(vec3(.004, .018, .022), color*vec3(.1, .13, .2), smoothstep(.62, .12, scale)*crease*(.25 + 1.1*f*f)); l += color*.5*pow(smoothstep(.55, 1., r + .3*(n - .4)), 2.)*(.4 + f) + color*.55*smoothstep(.05, .0, fold)*(1. - in_)*step(abs(x), 1.05)*(.3 + open);
      vec2 q = p - look*vec2(.2, .1); float R = length(q), a = atan(q.y, q.x)/6.2832, fib = vein(vec2(a*6., R*.6 - t*.04 + seed))*.6 + fog(vec2(a*14., R*.9 + seed))*.5, I = smoothstep(.45, .43, R), slit = smoothstep(.0, .03, abs(q.x) - .075*(1. - .4*open + .06*sin(t*9.))*sqrt(max(0., 1. - q.y*q.y/.14)));
      vec3 e = mix(vec3(.03, .04, .035), color*.1, f*.6); e = mix(e, edge*(.12 + 1.35*fib*fib)*mix(1.35, .5, smoothstep(.1, .43, R)) + vec3(1., .7, .2)*pow(fib, 5.)*1.6, I); e = mix(vec3(0.), e, mix(1., slit, I)); e += edge*.5*exp(-abs(R - .44)*34.)*(1. - slit*.0); e *= .35 + .65*smoothstep(0., .16, up - p.y); e += vec3(.9, 1., 1.)*smoothstep(.055, .02, length(q - vec2(-.13, .17)))*.9;
      l = mix(l, e, in_); float A = max(body, in_)*smoothstep(0., .12, k)*smoothstep(1., .86, k); if (A < .01) discard; gl_FragColor = vec4(l*A, A);`);
  const mesh = new THREE.Mesh(square(), m); mesh.position.copy(at); mesh.scale.setScalar(r); mesh.renderOrder = -1;
  v.add(mesh, life, (t, k) => { tick(m, t, k); const s = t - .35, blink = Math.exp(-(((t - life * .62) / .05) ** 2)); m.uniforms.open.value = (s < 0 ? 0 : min(1, s / .16) ** 2 * (1 + .1 * Math.exp(-s * 8) * sin(s * 30))) * (1 - .92 * blink); (m.uniforms.look.value as THREE.Vector2).set(...look()); });
  return mesh;
}

// ---------------------------------------------------------------- what a dash leaves behind
export interface Stream { /** Strands. */ n: number; color: string; edge: string; dark?: string; wide?: number; /** From the knees to the head, or lower. */ high?: [number, number]; wave?: number; /** How torn: 0 silk, 1 a dry brush. */ dry?: number; life?: number; /** Light, instead of paint. */ glow?: number }
/** Strands drawn out along the way somebody went, waving, then torn to nothing. from(): where they are now; on(): whether they still run. */
export function stream(v: Vfx, from: () => V3, on: () => boolean, o: Stream) {
  const N = 26, S = o.n, life = o.life ?? .62, g = new THREE.BufferGeometry(), p = new Float32Array(N * S * 6), u = new Float32Array(N * S * 6), ix: number[] = [], strand = Array.from({ length: S }, (_, i) => ({ y: (o.high ?? [.25, 1.6])[0] + ((o.high ?? [.25, 1.6])[1] - (o.high ?? [.25, 1.6])[0]) * (S > 1 ? i / (S - 1) : .5) + rnd(-.08, .08), s: rnd(-.32, .32), ph: rnd(0, 6), w: (o.wide ?? .16) * rnd(.55, 1.3) }));
  for (let s = 0; s < S; s++) for (let i = 0; i < N; i++) { const q = s * N + i; u.set([i / (N - 1), 0, s / S, i / (N - 1), 1, s / S], q * 6); if (i < N - 1) ix.push(q * 2, q * 2 + 1, q * 2 + 2, q * 2 + 1, q * 2 + 3, q * 2 + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('at', new THREE.BufferAttribute(u, 3)); g.setIndex(ix);
  const m = paint({ color: { value: hdr(o.color) }, edge: { value: hdr(o.edge) }, dark: { value: hdr(o.dark ?? '#08060c') }, dry: { value: o.dry ?? .5 }, glow: { value: o.glow ?? 0 } }, 'attribute vec3 at; varying vec3 a; void main(){ a = at; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    `varying vec3 a; uniform vec3 dark; uniform float dry, glow; void main(){ float y = abs(a.y - .5)*2., n = texture2D(grain, vec2(a.x*.55 + seed + a.z*3., a.y*.16 + a.z*2.7)).r, hair = texture2D(grain, vec2(a.x*.28 + seed, a.y*1.1 + a.z*4.1)).b, taper = smoothstep(0., .12, a.x)*smoothstep(1., .35, a.x); float gate = mix(.12, .44, dry) + .75*k + .3*a.x*dry, m = smoothstep(gate, gate + .1, hair*.75 + n*.4)*smoothstep(1., .72, y + .25*(n - .4))*taper;
      float lit = smoothstep(.45, .75, hair), rim = smoothstep(.5, .9, y); vec3 l = mix(dark, color, .25 + .75*lit); l = mix(l, edge*(.35 + .8*lit), max(step(.72, fract(a.z*2.6 + .31)), smoothstep(.8, .95, hair)*.8 + rim*.2)); gl_FragColor = vec4(l*m*mix(1., .8, glow), m*mix(.94, .12, glow));`);
  const pts: V3[] = [], mesh = new THREE.Mesh(g, m), d = v3(), side = v3(), eye = v3(), q = v3(); mesh.renderOrder = 7; mesh.onBeforeRender = (_r, _s, c) => { eye.setFromMatrixPosition(c.matrixWorld); }; let run = 0, off = 0, was = 0;
  v.add(mesh, 1.6, (t) => {
    const dt = t - was; was = t; if (on() && !off) { const h = from(); if (!pts.length || pts[0].distanceToSquared(h) > .01) { if (pts.length && pts[0].distanceTo(h) > 3) pts.length = 0; pts.unshift(h.clone()); if (pts.length > 60) pts.pop(); } } else off += dt;
    run += dt; tick(m, run, min(1, off / life)); mesh.visible = pts.length > 1 && off < life; if (!mesh.visible) return;
    for (let i = 0; i < N; i++) { const f = i / (N - 1) * (pts.length - 1), j = min(pts.length - 2, Math.floor(f)), a = pts[j], b = pts[j + 1]; d.subVectors(a, b).normalize(); side.set(-d.z, 0, d.x);
      strand.forEach((s, n) => { const along = i / (N - 1), w = (o.wave ?? .24) * Math.sqrt(along) * (1 + off * 1.6), y = s.y + sin(along * 5.5 - run * 9 + s.ph) * w + off * .25 * along, x = s.s * (1 + along) + cos(along * 4.1 - run * 7 + s.ph * 1.7) * w * .8; q.lerpVectors(a, b, f - j).addScaledVector(side, x); q.y += y; const flat = eye.lengthSq() ? eye.clone().sub(q).cross(d).normalize() : v3(0, 1, 0), wide = s.w * (.55 + .9 * sin(PI * min(1, along * 1.15 + .08))), at = (n * N + i) * 6; for (const [z, e] of [[0, -1], [3, 1]]) p.set([q.x + flat.x * wide * e, q.y + flat.y * wide * e, q.z + flat.z * wide * e], at + z); }); }
    g.attributes.position.needsUpdate = true;
  });
}

/** Wings of light, let go of along the way: they flutter up and out, and go out one by one. */
export function moths(v: Vfx, at: V3, back: V3, n: number, color: string, edge: string, life = 1.1) {
  const g = new THREE.InstancedBufferGeometry(), tri = [0, 0, 0, 1, .75, 0, .95, -.1, 0, 0, 0, 0, .95, -.1, 0, .55, -.7, 0], p = new Float32Array([...tri, ...tri.map((x, i) => (i % 3 ? x : -x))]); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a.set([rnd(-.45, .45), rnd(-.8, .7), rnd(-.45, .45), rnd(0, 6)], i * 4); b.set([back.x * rnd(.4, 2.4) + rnd(-.8, .8), rnd(.1, 1.5), back.z * rnd(.4, 2.4) + rnd(-.8, .8), rnd(.09, .2)], i * 4); } g.setAttribute('one', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('two', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n;
  const m = paint({ color: { value: hdr(color, 1.3) }, edge: { value: hdr(edge, 1.7) } }, `attribute vec4 one, two; varying float w; varying float lit; void main(){ float q = 1. - pow(1. - k, 2.), beat = sin(t*26. + one.w*3.)*1.05; vec3 s = position; w = length(s.xy); float x = s.x; s.x = x*cos(beat); s.z = abs(x)*sin(beat); float y = one.w + t*1.4, tilt = .7; s.yz = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt))*s.yz; s.xz = mat2(cos(y), -sin(y), sin(y), cos(y))*s.xz; vec3 c = one.xyz + two.xyz*q + .16*vec3(sin(t*5. + one.w), sin(t*7. + one.w*2.), cos(t*4.3 + one.w)); lit = step(k, .45 + .55*fract(one.w*3.7)); gl_Position = projectionMatrix*modelViewMatrix*vec4(c + s*two.w*lit, 1.); }`,
    'varying float w; varying float lit; void main(){ vec3 l = mix(edge, color, smoothstep(.1, .8, w)); l *= mix(1., .25, smoothstep(.95, 1.15, w)); gl_FragColor = vec4(l*(1. - k*.6), .5);');
  const mesh = new THREE.Mesh(g, m); mesh.position.copy(at); mesh.renderOrder = 8; v.add(mesh, life, (t, k) => tick(m, t, k));
}

/** Where a body was a moment ago: only its outline is left, in one colour, and it thins from the edges in. */
export function ghost(v: Vfx, body: THREE.Object3D, color: string, life = .32, power = .9) {
  const m = new THREE.ShaderMaterial({ ...PREMUL, uniforms: { k: { value: 0 }, color: { value: hdr(color, power) }, grain: { value: noise() } }, vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    varying float rim; varying vec3 w; void main(){ vec3 transformed = position, objectNormal = normal;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vec4 c = modelViewMatrix*vec4(transformed, 1.); w = (modelMatrix*vec4(transformed, 1.)).xyz; rim = 1. - abs(dot(normalize(normalMatrix*objectNormal), normalize(c.xyz))); gl_Position = projectionMatrix*c; }`,
    fragmentShader: `varying float rim; varying vec3 w; uniform float k; uniform vec3 color; uniform sampler2D grain; void main(){ float n = texture2D(grain, vec2(w.x + w.z, w.y*2.2)*.3).b; if (n < k*.95) discard; gl_FragColor = vec4(color*(.05 + .95*rim*rim)*(1. - k), .1*(1. - k));${END}` });
  const g = new THREE.Group(), bones: THREE.Skeleton[] = []; body.updateWorldMatrix(true, true);
  body.traverse((o) => { const s = o as THREE.SkinnedMesh, back = ((o as THREE.Mesh).material as THREE.Material | undefined)?.side === THREE.BackSide; if (!(o as THREE.Mesh).isMesh || back) return; let c: THREE.Mesh;
    if (s.isSkinnedMesh) { const k = new THREE.Skeleton(s.skeleton.bones, s.skeleton.boneInverses); k.update(); k.computeBoneTexture(); k.update = () => {}; const q = new THREE.SkinnedMesh(s.geometry, m); q.bind(k, s.bindMatrix); bones.push(k); c = q; } else c = new THREE.Mesh(s.geometry, m);
    c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); c.userData.lent = true; c.renderOrder = 6; g.add(c); });
  v.add(g, life, (_t, k) => { m.uniforms.k.value = k; }, () => { for (const b of bones) b.boneTexture?.dispose(); });
}
