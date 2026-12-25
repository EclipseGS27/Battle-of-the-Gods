// What the two open-air stages are drawn with: flat colour in hard steps, ink round the edges, painted skies, grass and water that remember where the gods have been.
import * as THREE from 'three';
import { noise } from './vfx';

const { PI, sin, cos, max, min, floor } = Math; const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** The same scenery every time: only the fight is allowed to surprise. */
export const dice = (seed: number) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return { r, in: (a: number, b: number) => a + r() * (b - a) }; };
/** A direction from degrees round (from +x towards +z) and degrees up. */
export const heading = (round: number, up = 0) => { const a = round * PI / 180, e = up * PI / 180; return v(cos(a) * cos(e), sin(e), sin(a) * cos(e)); };
/** A place on the ground: degrees round, and how far. */
export const spot = (round: number, far: number, y = 0) => heading(round).multiplyScalar(far).setY(y);

export interface Paint { sun: THREE.Vector3; /** Colours: the light, the shadow, the haze away from the sun and towards it. */ light: string; shade: string; haze: string; glare: string; /** Where the haze starts and where it has swallowed everything. */ near: number; far: number; /** What the world is multiplied by away from the fight, so that the fighters are the brightest thing in the picture. */ night: [number, number, number]; /** The light the fight stands in. */ pool?: [number, number, number] }
/** Everything the materials of one stage share, so that a Wrath darkens all of it at once. */
export class Air {
  u: Record<string, THREE.IUniform>;
  constructor(readonly p: Paint) { const c = (x: string) => ({ value: new THREE.Color(x) }); this.u = { t: { value: 0 }, dark: { value: 0 }, flare: { value: 0 }, mood: c('#38507a'), sun: { value: p.sun }, light: c(p.light), shade: c(p.shade), haze: c(p.haze), glare: c(p.glare), reach: { value: new THREE.Vector2(p.near, p.far) }, focus: { value: new THREE.Vector3() }, night: { value: new THREE.Vector3(...p.night) }, pool: { value: new THREE.Vector3(...(p.pool ?? [1.1, 1.06, .98])) }, grain: { value: noise() } }; }
}
/** Haze, and what a Wrath does to the colours of the world. Shared by every shader of these stages. */
export const AIR = `uniform float t, dark, flare; uniform vec3 mood, sun, light, shade, haze, glare; uniform vec2 reach; uniform sampler2D grain; uniform vec3 focus, night, pool;
  vec3 hazeAt(vec3 d){ float q = max(0., dot(normalize(d.xz), normalize(sun.xz))); return mix(haze, glare, pow(q, 5.)*.85); }
  vec3 air(vec3 c, vec3 w){ vec3 d = w - cameraPosition; float l = length(d), k = smoothstep(reach.x, reach.y, l)*(1. - .55*smoothstep(0., 34., w.y)); return mix(c, hazeAt(d), k*.86)*mix(pool, night, smoothstep(1.5, 12.5, length(w.xz - focus.xz) + 3.*(texture2D(grain, w.xz*.035).r - .5))); } /* a pool of light where the fight is, dusk round it */
  vec3 omen(vec3 c){ float l = dot(c, vec3(.3, .59, .11)); vec3 m = mood/max(.12, max(mood.r, max(mood.g, mood.b))); return mix(c, m*(l*l*.75 + l*.12) + m*.012, dark) + mood*flare*(.12 + l*.5); }`;
const END = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

export interface Look { /** Courses of cut stone this tall, laid along every wall. */ brick?: number; /** How rough the brush is, 0 to 1. */ brush?: number; /** Size of the marks on the stone. */ grain?: number; /** Layers of rock. */ strata?: number; /** Light let through from behind, for leaves. */ through?: number; /** Colour that grows on what faces up. */ moss?: string; /** Alpha picture, for leaves. */ map?: THREE.Texture; /** Lit eyes and runes: the green of the vertex colour. */ runes?: boolean; color?: string; colors?: boolean; ink?: number; double?: boolean; /** Leaves and hanging things: how far the wind moves them. */ wind?: number; /** 0 to 1: lit from beside the camera rather than from the sun, so that land with the sun behind you is not flat. */ side?: number }
/** Three flat tones with a ragged edge between them, the way a background painter blocks in rock. */
export function toon(air: Air, o: Look = {}) {
  return new THREE.ShaderMaterial({
    side: o.double || o.map ? THREE.DoubleSide : THREE.FrontSide, defines: { ...(o.map && { LEAF: 1 }), ...(o.runes && { RUNES: 1 }), ...(o.moss && { MOSS: 1 }), ...(o.brick && { BRICK: 1 }), ...(o.colors && { TINTED: 1 }) },
    uniforms: { ...air.u, base: { value: new THREE.Color(o.color ?? '#ffffff') }, moss: { value: new THREE.Color(o.moss ?? '#000') }, brush: { value: o.brush ?? .5 }, size: { value: o.grain ?? .12 }, strata: { value: o.strata ?? 0 }, through: { value: o.through ?? 0 }, wind: { value: o.wind ?? 0 }, brick: { value: o.brick ?? 1 }, side: { value: o.side ?? .3 }, map: { value: o.map ?? null } },
    vertexShader: `uniform float t, wind; varying vec3 w, n, c; varying vec2 u; varying float tone;
      #ifdef TINTED
        attribute vec3 color;
      #endif
      void main(){ mat4 m = modelMatrix; c = vec3(1.); tone = 0.; u = uv;
        #ifdef USE_INSTANCING
          m = modelMatrix*instanceMatrix; tone = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2)))*43758.5);
        #endif
        #ifdef TINTED
          c = color;
        #endif
        #ifdef USE_INSTANCING_COLOR
          c *= instanceColor;
        #endif
        vec4 p = m*vec4(position, 1.); if (wind > 0.) { float g = sin(t*1.7 + p.x*.23 + p.z*.31) + .5*sin(t*4.1 + p.x*1.3 + p.y); p.xyz += vec3(g, .3*g, g*.6)*wind; } w = p.xyz; n = normalize(mat3(m)*normal); gl_Position = projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `${AIR} uniform vec3 base, moss; uniform float brush, size, strata, through, side, brick; uniform sampler2D map; varying vec3 w, n, c; varying vec2 u; varying float tone;
      void main(){ vec3 N = normalize(n), a = abs(N); 
        #ifdef LEAF
          if (texture2D(map, u).a < .5) discard; vec3 b = base*c; float g = .5;
        #else
          if (!gl_FrontFacing) N = -N; a = a*a; a /= a.x + a.y + a.z; vec3 q = w*size, q2 = vec3(q.x*.8 + q.z*.6, q.y, q.z*.8 - q.x*.6)*.31 + .37; vec4 g4 = (texture2D(grain, q.zy)*a.x + texture2D(grain, q.xz)*a.y + texture2D(grain, q.xy)*a.z)*.5 + (texture2D(grain, q2.zy)*a.x + texture2D(grain, q2.xz)*a.y + texture2D(grain, q2.xy)*a.z)*.5, f4 = texture2D(grain, q.zy*3.7)*a.x + texture2D(grain, q.xz*3.7)*a.y + texture2D(grain, q.xy*3.7)*a.z; float g = g4.r*.55 + f4.b*.45;
          vec3 b = base;
          #ifdef TINTED
            #ifndef RUNES
              b *= c;
            #endif
          #endif
          #ifdef USE_INSTANCING_COLOR
            b *= c;
          #endif
          b *= mix(1., .74, smoothstep(.5, .54, g4.b*.6 + f4.r*.4)*brush); if (strata > 0.) { float s = sin(w.y*strata + g4.r*7.); b *= 1. - .3*smoothstep(.72, .8, s)*(1. - a.y); }
          b *= 1. - .55*brush*smoothstep(.075, .045, abs(g4.g - .5) + .1*f4.r);
          #ifdef BRICK
            { vec2 z = vec2(dot(w, normalize(vec3(N.z, .0001, -N.x))), w.y)/brick; float row = floor(z.y); z.x = z.x*.5 + fract(row*.5) + .13*sin(row*5.1); vec2 e = abs(fract(z) - .5), f = fwidth(z)*1.1; float seam = max(smoothstep(.5 - .03 - f.x, .5 - .02, e.x), smoothstep(.5 - .05 - f.y, .5 - .04, e.y))*(1. - smoothstep(.12, .4, max(f.x, f.y)))*step(a.y, .5); float id = fract(sin(dot(floor(z), vec2(12.9, 78.2)))*437.5); b *= 1. - .42*seam; b *= 1. - .16*step(.72, id)*step(a.y, .5)*(1. - smoothstep(.12, .4, f.y)); }
          #endif
          #ifdef MOSS
            b = mix(b, moss*(.8 + .4*step(.5, f4.r)), smoothstep(.5, .56, N.y + (g - .5)*1.1));
          #endif
        #endif
        vec3 V = normalize(cameraPosition - w); vec3 to = normalize(vec3(-V.x, 0., -V.z)), L = normalize(sun + side*(vec3(-to.z, .35, to.x)*1.3 - sun*.35)); float d = dot(N, L) + (g - .5)*brush*.9;
        #ifdef RUNES
          d -= (1. - c.r)*1.1;
        #endif
        float lit = smoothstep(.12, .16, d), high = smoothstep(.62, .66, d), deep = smoothstep(-.38, -.42, d + N.y*.25);
        vec3 k = b*mix(shade, light, lit); k = mix(k, b*light*1.35, high*.75);
        #ifdef LEAF
          k = b*mix(mix(shade, vec3(.42, .36, .4), .75), light*.9, lit); k = mix(k, (b + vec3(.10, .12, .02))*light, high*.8);
        #endif
        k *= 1. - .34*deep; { vec3 fill = normalize(vec3(-sun.x - .8*sun.z, .75, -sun.z + .8*sun.x)); k += b*shade*(1. - lit)*(.55*smoothstep(.3, .34, dot(N, fill) + (g - .5)*brush*.8) + .6*smoothstep(.74, .78, dot(N, fill) + (g - .5)*brush*.6)); }
        float back = max(0., dot(-V, sun)); k += b*light*through*pow(back, 3.)*(.5 + .5*lit); float rim = 1. - max(0., dot(N, V)); k += light*smoothstep(.66, .72, rim + (g - .5)*.2)*pow(back, 2.)*.5*step(0., dot(N, sun) + .75);
        #ifdef LEAF
          k *= .82 + .36*floor(tone*3.)/2.;
        #endif
        k = air(k, w); k = omen(k);
        #ifdef RUNES
          k += mood*c.g*(dark*4.5 + flare*2.);
        #endif
        gl_FragColor = vec4(k, 1.); ${END} }`,
  });
}
/** The drawn line round a thing: the same shape, inside out, a little fatter. It thins with distance as a pen would, and pales into the haze. */
export function ink(air: Air, o: { width?: number; color?: string; wind?: number } = {}) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { ...air.u, wide: { value: o.width ?? .0022 }, ink: { value: new THREE.Color(o.color ?? '#08070c') } },
    vertexShader: `uniform float wide; varying vec3 w; void main(){ mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
        m = modelMatrix*instanceMatrix;
      #endif
      vec4 p = m*vec4(position, 1.); float d = distance(p.xyz, cameraPosition); p.xyz += normalize(mat3(m)*normal)*min(wide*d, .16); w = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `${AIR} uniform vec3 ink; varying vec3 w; void main(){ gl_FragColor = vec4(omen(air(ink, w)), 1.); ${END} }` });
}
/** A shape with its ink. */
export function drawn(g: THREE.BufferGeometry, m: THREE.Material, line?: THREE.Material) { const o = new THREE.Group(); o.add(new THREE.Mesh(g, m)); if (line) o.add(new THREE.Mesh(g, line)); return o; }
/** Many of one shape, with its ink. */
export function many(g: THREE.BufferGeometry, m: THREE.Material, at: THREE.Matrix4[], line?: THREE.Material, colors?: THREE.Color[]) { const o = new THREE.Group(); for (const x of line ? [m, line] : [m]) { const q = new THREE.InstancedMesh(g, x, at.length); at.forEach((k, i) => q.setMatrixAt(i, k)); if (colors && x === m) colors.forEach((c, i) => q.setColorAt(i, c)); q.frustumCulled = false; o.add(q); } return o; }

/** The whole sky: a painted gradient, a flat bright sun, and the clouds from tools/sculpt.py laid over it in three tones. */
export function sky(air: Air, o: { clouds: string; up: string; mid: string; low: string; cloud: [string, string, string]; disc: string; size: number; /** A smaller, paler sun, degrees from the first. */ twin?: number; /** 0 to 1: how many stars. */ stars?: number; /** The disc is a moon, with seas on it. */ moon?: boolean; /** Curtains of light. */ aurora?: boolean; /** The sun is a lie: a Wrath puts it out, and shows the night behind it. */ lie?: boolean }) {
  const map = new THREE.TextureLoader().load(`./env/${o.clouds}.webp`); map.wrapS = THREE.RepeatWrapping; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; map.colorSpace = THREE.NoColorSpace; const c = (x: string) => ({ value: new THREE.Color(x) }), s2 = air.p.sun.clone().applyAxisAngle(v(0, 1, 0), (o.twin ?? 0) * PI / 180); s2.y *= .72; s2.normalize();
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, defines: { ...(o.moon && { MOON: 1 }), ...(o.aurora && { AURORA: 1 }), ...(o.lie && { LIE: 1 }) }, uniforms: { ...air.u, stars: { value: o.stars ?? 0 }, clouds: { value: map }, up: c(o.up), mid: c(o.mid), low: c(o.low), c0: c(o.cloud[0]), c1: c(o.cloud[1]), c2: c(o.cloud[2]), disc: c(o.disc), size: { value: cos(o.size * PI / 180) }, sun2: { value: s2 }, size2: { value: o.twin ? cos(o.size * .5 * PI / 180) : 2 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `${AIR} varying vec3 d; uniform sampler2D clouds; uniform vec3 up, mid, low, c0, c1, c2, disc, sun2; uniform float size, size2, stars;
      float star(vec3 n){ vec2 p = vec2(atan(n.z, n.x)*46., asin(n.y)*46.); vec2 c = floor(p), f = fract(p) - .5; float a = fract(sin(dot(c, vec2(127.1, 311.7)))*43758.5), b = fract(a*91.7); f -= (vec2(b, fract(b*37.)) - .5)*.7; f.x *= max(.2, sqrt(1. - n.y*n.y)); float s = step(.72, a)*(.6 + .4*sin(t*(1. + 3.*b) + a*40.)), l = length(f), g = .025 + .06*b*b; return s*(smoothstep(g, g*.6, l) + .5*step(.93, a)*smoothstep(.012, .0, min(abs(f.x), abs(f.y)))*smoothstep(.3, .0, l)); }
      void main(){ vec3 n = normalize(d); float h = max(0., n.y), e = asin(clamp(n.y, -1., 1.))*57.2958, q = max(0., dot(n, sun)); vec3 k = mix(low, mid, smoothstep(0., .22, h)); k = mix(k, up, smoothstep(.16, .75, h)); k = mix(k, glare, pow(q, 9.)*.62*(1. - dark));
        float br = texture2D(grain, vec2(atan(n.z, n.x)*.9, h*3.)).r; k *= .97 + .06*step(.5, br);
        k += light*star(n)*(stars
          #ifdef LIE
            + dark*1.2
          #endif
          )*smoothstep(.03, .2, n.y);
        #ifdef AURORA
          { float az = abs(atan(n.z, n.x)); /* mirrored, so that it meets itself behind you */ for (int i = 0; i < 3; i++) { float f = float(i), x = az*(.55 + .1*f) + f*.37, c = .17 + .09*f + .12*(texture2D(grain, vec2(x*.32, t*.004 + f*.3)).r - .5)*2.; float up = (n.y - c), ray = texture2D(grain, vec2(x*2.6 + t*.006, .2*f + t*.003)).r, fold = smoothstep(.42, .62, texture2D(grain, vec2(x*.5 - t*.004, .7 + f*.2)).r); float b = smoothstep(-.012, .0, up)*exp(-max(0., up)*(7. + 9.*ray))*fold; b = floor(b*5. + .35)/5.; k += mix(vec3(.05, .55, .42), vec3(.32, .16, .62), smoothstep(.02, .2, up))*b*(.55 - .12*f)*(1. - .5*dark); } }
        #endif
        float on = smoothstep(size - .0006, size, dot(n, sun)), on2 = smoothstep(size2 - .0004, size2, dot(n, sun2)); 
        vec3 face = disc; 
        #ifdef MOON
          { vec3 s1 = normalize(cross(vec3(0., 1., 0.), sun)), s3 = cross(sun, s1); vec2 m = vec2(dot(n, s1), dot(n, s3))/sqrt(1. - size*size); float seas = texture2D(grain, m*.17 + .23).r, pit = texture2D(grain, m*.32 + .61).g; face *= mix(1., .74, smoothstep(.5, .53, seas)); face *= mix(1., .86, smoothstep(.17, .14, pit)); face *= mix(1., .7, smoothstep(.55, .6, dot(m, vec2(.35, -.6)) + .35*dot(m, m))); }
        #endif
        k = mix(k*night, face, on);
        #ifdef MOON
          k += light*(pow(q, 90.)*.12 + pow(q, 12.)*.05)*(1. - on)*(1. - dark);
        #else
          k += light*(pow(q, 260.)*.9 + pow(q, 36.)*.16)*(1. - dark)
          #ifdef LIE
            *.28
          #endif
          ;
        #endif
        vec3 s = texture2D(clouds, vec2(atan(n.z, n.x)/6.28318 + t*.00012, clamp(e/62., .002, .998))).rgb; float a = smoothstep(.3, .62, s.g)*step(e, 62.);
        #ifdef LIE
          a *= 1. - .8*dark;
        #endif

        vec3 cl = mix(c0, c1, smoothstep(.3, .36, s.r)); cl = mix(cl, c2, smoothstep(.56, .62, s.r)); cl = mix(cl, c2*1.12, smoothstep(.8, .85, s.r)); float edge = smoothstep(.95, .6, s.g); cl += light*pow(q, 10.)*(.12 + .55*edge); cl = mix(cl, hazeAt(d), (1. - smoothstep(0., .26, h))*.62*(1. - .6*s.b)); 
        k = mix(k, cl*night*1.15, a*(.55 + .45*min(1., s.b + .5))); k = mix(k, disc*.92, on2*.85); if (size2 < 1.5) k += light*pow(max(0., dot(n, sun2)), 500.)*.3*(1. - dark); k = mix(k, hazeAt(d)*night, smoothstep(.05, 0., n.y)*.9); k = omen(k);
        #ifdef LIE
          { float d0 = acos(clamp(dot(n, sun), -1., 1.))/acos(size), a = atan(n.y - sun.y, dot(n.xz, vec2(-sun.z, sun.x))), ray = texture2D(grain, vec2(a*.9, t*.02)).b; k = mix(k, vec3(0.), dark*smoothstep(1.32, 1.28, d0)); k += (mood + .15)*dark*(2.6*smoothstep(1.27, 1.31, d0)*smoothstep(1.5, 1.32, d0) + 1.1*smoothstep(1.27, 1.31, d0)*exp(-(d0 - 1.3)*(1.1 + 3.*ray))); }
        #endif
        gl_FragColor = vec4(k, 1.); ${END} }` })); m.renderOrder = -10; m.frustumCulled = false; return m;
}

/** What the ground remembers. Red: the height of the water, or how hard the grass is blown. Green: its speed. Blue: how flat it has been trodden. */
export class Trace {
  static SPAN = 40; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; tex = { value: null as THREE.Texture | null }; private pushes: THREE.Vector4[] = []; private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh; private m: THREE.ShaderMaterial; private due = 0; private fresh = true;
  constructor(readonly n: number, drag: number, heal: number) {
    const t = () => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = t(); this.b = t(); this.tex.value = this.a.texture;
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { was: this.tex, px: { value: 1 / n }, drag: { value: drag }, heal: { value: heal }, p: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D was; uniform float px, drag, heal; uniform vec4 p[12]; void main(){ vec4 c = texture2D(was, u); float around = (texture2D(was, u + vec2(px, 0.)).r + texture2D(was, u - vec2(px, 0.)).r + texture2D(was, u + vec2(0., px)).r + texture2D(was, u - vec2(0., px)).r)*.25;
        float s = (c.g + (around - c.r)*.92)*drag, h = c.r + s, f = c.b*heal; vec2 w = (u - .5)*${Trace.SPAN}.; for (int i = 0; i < 12; i++) { vec4 q = p[i]; if (q.w == 0.) continue; float d = length(w - q.xy)/q.z, k = exp(-d*d*2.); h -= k*(1. - 2.*d*d)*q.w; /* as much up as down, or the lake would sink */ f = max(f, min(1., k*1.5*min(1., abs(q.w)*9.))); }
        vec2 e = abs(u - .5); h *= .9995 - .1*smoothstep(.44, .5, max(e.x, e.y)); gl_FragColor = vec4(clamp(h, -2., 2.), s, f, 1.); }` }); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.quad.frustumCulled = false;
  }
  push(x: number, z: number, r: number, power: number) { if (this.pushes.length < 60) this.pushes.push(new THREE.Vector4(x, z, r, power)); }
  tick(gl: THREE.WebGLRenderer, dt: number) {
    const was = gl.getRenderTarget(), auto = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false; if (this.fresh) { for (const x of [this.a, this.b]) { gl.setRenderTarget(x); gl.clear(); } this.fresh = false; } this.due = min(this.due + dt, .05);
    while (this.due >= 1 / 60) { this.due -= 1 / 60; const p = this.m.uniforms.p.value as THREE.Vector4[]; for (const x of p) { const q = this.pushes.shift(); if (q) x.copy(q); else x.set(0, 0, 1, 0); } this.tex.value = this.a.texture; gl.setRenderTarget(this.b); gl.render(this.quad, this.cam); [this.a, this.b] = [this.b, this.a]; } this.tex.value = this.a.texture; gl.setRenderTarget(was); gl.shadowMap.autoUpdate = auto;
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.m.dispose(); this.quad.geometry.dispose(); }
}

// ---------------------------------------------------------------- shapes
export function join(list: THREE.BufferGeometry[]) {
  const p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = []; let at = 0;
  for (const g of list) { if (!g.attributes.normal) g.computeVertexNormals(); const c = g.attributes.position.count; for (let i = 0; i < c * 3; i++) { p.push(g.attributes.position.array[i]); n.push(g.attributes.normal.array[i]); } for (let i = 0; i < c * 2; i++) u.push(g.attributes.uv?.array[i] ?? 0); if (g.index) for (const i of g.index.array) ix.push(i + at); else for (let i = 0; i < c; i++) ix.push(i + at); at += c; g.dispose(); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); o.setIndex(ix); return o;
}
/** Smooth value noise, about -1 to 1. */
export function rough(x: number, y: number, z: number) {
  const h = (i: number, j: number, k: number) => { const n = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return n - floor(n); }, i = floor(x), j = floor(y), k = floor(z), s = (f: number) => f * f * (3 - 2 * f), a = s(x - i), b = s(y - j), c = s(z - k), l = (p: number, q: number, w: number) => p + (q - p) * w;
  return l(l(l(h(i, j, k), h(i + 1, j, k), a), l(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), a), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c) * 2 - 1;
}
export const ridge = (x: number, y: number, z: number, n = 4) => { let s = 0, k = .5; for (let i = 0; i < n; i++) { s += (1 - Math.abs(rough(x, y, z))) * k; x = x * 2.1 + 5; y = y * 2.1; z = z * 2.1 + 9; k *= .5; } return s; };
/** A boulder with flat broken faces. */
export function boulder(seed: number, detail = 5) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, q = v(), d = dice(seed * 91 + 7), cut = Array.from({ length: 11 }, () => ({ n: v(d.in(-1, 1), d.in(-.7, 1), d.in(-1, 1)).normalize(), k: d.in(.6, .92) }));
  for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); for (const c of cut) { const o = q.dot(c.n) - c.k; if (o > 0) q.addScaledVector(c.n, -o * .92); } q.multiplyScalar(1 + .07 * rough(q.x * 2.3 + seed, q.y * 2.3, q.z * 2.3) + .03 * rough(q.x * 7, q.y * 7 + seed, q.z * 7)); p.setXYZ(i, q.x, q.y, q.z); } return smooth(g);
}
/** Shares the normals of points that touch, so that light runs round a shape and its ink has no gaps. */
export function smooth(g: THREE.BufferGeometry) {
  const p = g.attributes.position, m = new Map<string, number>(), at: number[] = [], out: number[] = [], ix: number[] = []; for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; let j = m.get(k); if (j === undefined) { j = out.length / 3; m.set(k, j); out.push(p.getX(i), p.getY(i), p.getZ(i)); } at.push(j); }
  if (g.index) for (const i of g.index.array) ix.push(at[i]); else ix.push(...at); const keep: number[] = []; for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i] !== ix[i + 2] && ix[i + 1] !== ix[i + 2]) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(out.length / 3 * 2), 2)); o.setIndex(keep); o.computeVertexNormals(); g.dispose(); return o;
}
/** A tube along a line of points, each with its own thickness. */
export function tube(line: THREE.Vector3[], r: number[], sides: number, knots = 0) {
  const p: number[] = [], ix: number[] = [], t = v(), a = v(), b = v(); a.set(1, 0, 0);
  line.forEach((c, i) => { t.copy(line[min(i + 1, line.length - 1)]).sub(line[max(0, i - 1)]).normalize(); a.addScaledVector(t, -a.dot(t)); if (a.lengthSq() < .001) a.set(t.y, t.z, t.x).addScaledVector(t, -t.dot(a)); a.normalize(); b.crossVectors(t, a); for (let j = 0; j < sides; j++) { const w = j / sides * PI * 2, k = r[i] * (1 + knots * rough(cos(w) * 1.6 + c.x * .5, c.y * .35, sin(w) * 1.6 + c.z * .5)); p.push(c.x + (a.x * cos(w) + b.x * sin(w)) * k, c.y + (a.y * cos(w) + b.y * sin(w)) * k, c.z + (a.z * cos(w) + b.z * sin(w)) * k); if (i < line.length - 1) { const q = i * sides + j, s = i * sides + (j + 1) % sides; ix.push(q, s, q + sides, s, s + sides, q + sides); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export interface Wood { tall: number; thick: number; /** How soon and how often it forks. */ forks: number; depth: number; /** How crooked. */ bend: number; /** How far branches lean out. */ spread: number; roots: number; lift?: number; /** How much of the height is bare trunk. */ trunk?: number }
/** A tree grown branch by branch. Returns the wood and where the leaves would be. */
export function tree(seed: number, o: Wood) {
  const d = dice(seed * 137 + 11), parts: THREE.BufferGeometry[] = [], tips: THREE.Vector3[] = [], up = v(0, 1, 0);
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, r: number, lv: number) => {
    const N = lv === 0 ? 9 : max(3, 6 - lv), line = [from.clone()], rs = [r], q = from.clone(), w = dir.clone(); const end = lv >= o.depth ? .12 : .62;
    for (let i = 1; i <= N; i++) { w.add(v(d.in(-1, 1), d.in(-.6, .8), d.in(-1, 1)).multiplyScalar(o.bend * (lv ? .5 : .22))); w.addScaledVector(up, (o.lift ?? .05) * (lv ? 1 : 0)); w.normalize(); q.addScaledVector(w, len / N); line.push(q.clone()); rs.push(r * (1 - (1 - end) * i / N)); }
    if (lv === 0) for (let i = 0; i <= N; i++) { const h = i / N; rs[i] *= 1 + .9 * Math.exp(-h * 9); }
    parts.push(tube(line, rs, max(3, 11 - lv * 2), lv < 2 ? .16 : .05)); if (lv >= o.depth) { tips.push(q.clone()); return; } if (lv >= o.depth - 1) tips.push(line[N - 1].clone());
    const n = lv === 0 ? o.forks + 1 : o.forks; for (let i = 0; i < n; i++) { const a = (i + d.r() * .7) / n * PI * 2, last = i === 0 && lv > 0, s = last ? .25 : o.spread * d.in(.7, 1.25), side = v(cos(a), 0, sin(a)); side.addScaledVector(w, -side.dot(w)).normalize(); const nd = w.clone().multiplyScalar(cos(s)).addScaledVector(side, sin(s)).normalize(), k = last || lv === 0 ? N : max(1, N - Math.floor(d.r() * N * .6)); grow(line[k], nd, (lv === 0 ? o.tall * .34 : len) * d.in(.55, .8) * (lv === 0 ? 1.25 : 1), rs[k] * (last ? .95 : d.in(.55, .75)), lv + 1); }
  };
  grow(v(0, -.02 * o.tall, 0), v(d.in(-.12, .12), 1, d.in(-.12, .12)).normalize(), o.tall * (o.trunk ?? .42), o.thick, 0);
  for (let i = 0; i < o.roots; i++) { const a = (i + d.r() * .6) / o.roots * PI * 2, L = o.thick * d.in(2.4, 4.4), line: THREE.Vector3[] = [], rs: number[] = []; for (let k = 0; k <= 6; k++) { const h = k / 6, b = a + sin(h * 3 + i) * .3; line.push(v(cos(b) * (o.thick * .3 + L * h), o.thick * 1.5 * (1 - h) ** 2.4 - .08 * o.thick - h * o.thick * .12, sin(b) * (o.thick * .3 + L * h))); rs.push(o.thick * (.52 * (1 - h) + .05)); } parts.push(tube(line, rs, 7, .12)); }
  return { wood: join(parts), tips };
}
/** A picture of a handful of leaves, for one card. */
export function leafPicture(kind: 'maple' | 'small') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, d = dice(kind === 'maple' ? 5 : 8); x.fillStyle = '#fff'; const n = kind === 'maple' ? 15 : 24;
  for (let i = 0; i < n; i++) { const r = 46 * Math.sqrt(d.r()), a = d.r() * PI * 2, s = kind === 'maple' ? d.in(13, 20) : d.in(8, 13), px = 64 + cos(a) * r, py = 64 + sin(a) * r, w = d.r() * PI * 2; x.save(); x.translate(px, py); x.rotate(w); x.beginPath(); if (kind === 'maple') for (let k = 0; k <= 10; k++) { const q = k / 10 * PI * 2, l = k % 2 ? s * .42 : s * (k === 0 || k === 10 ? 1 : .86); x.lineTo(cos(q) * l, sin(q) * l); } else x.ellipse(0, 0, s, s * .5, 0, 0, 7); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
/** A crown: a ball of leaf cards that take the light as one round mass. */
export function crown(seed: number, tips: THREE.Vector3[], r: number, per: number, size: number) {
  const d = dice(seed * 57 + 3), p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = []; const q = v(), a = v(), b = v(), o = v(), mid = tips.reduce((s, x) => s.add(x), v()).multiplyScalar(1 / tips.length);
  for (const c of tips) for (let i = 0; i < per; i++) { do q.set(d.in(-1, 1), d.in(-1, 1), d.in(-1, 1)); while (q.lengthSq() > 1); q.multiplyScalar(r); q.y *= .72; o.copy(q).multiplyScalar(1 / r).add(v().copy(c).sub(mid).multiplyScalar(.45 / r)).normalize(); a.set(d.in(-1, 1), d.in(-1, 1), d.in(-1, 1)).normalize(); b.crossVectors(a, o).normalize(); a.crossVectors(b, o).normalize().applyAxisAngle(b, d.in(-.7, .7)); const s = size * d.in(.65, 1.2), k = p.length / 3; q.add(c); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(q.x + (a.x * x + b.x * y) * s, q.y + (a.y * x + b.y * y) * s, q.z + (a.z * x + b.z * y) * s); n.push(o.x, o.y, o.z); u.push(x * .5 + .5, y * .5 + .5); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
/** A ring of land seen from the middle. high(a, k): how tall it stands, a: degrees round, k: 0 at the near edge, 1 at the far one. */
export function range(near: number, far: number, round: number, deep: number, high: (a: number, k: number, x: number, z: number) => number) {
  const p: number[] = [], ix: number[] = []; for (let j = 0; j <= deep; j++) for (let i = 0; i < round; i++) { const a = i / round * PI * 2, k = j / deep, r = near + (far - near) * k ** 1.25, x = cos(a) * r, z = sin(a) * r; p.push(x, high(a * 180 / PI, k, x, z), z); if (j < deep) { const q = j * round + i, s = j * round + (i + 1) % round; ix.push(q, s, q + round, s, s + round, q + round); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** A block of cut stone, its corners knocked about. */
export function block(x: number, y: number, z: number, seed: number) { const g = new THREE.BoxGeometry(x, y, z, 3, 3, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), e = (Math.abs(a) > x * .49 ? 1 : 0) + (Math.abs(b) > y * .49 ? 1 : 0) + (Math.abs(c) > z * .49 ? 1 : 0), k = 1 - (e > 1 ? .07 * e * (.6 + .6 * rough(a * 3 + seed, b * 3, c * 3)) : .02 * rough(a * 5 + seed, b * 5, c * 5)); p.setXYZ(i, a * k, b * k, c * k); } return smooth(g); }
/** A pointed arch of loose stones, part of it fallen. */
export function arch(seed: number, wide: number, tall: number, keep = 1) {
  const d = dice(seed * 31 + 5), out: THREE.BufferGeometry[] = [], put = (x: number, y: number, r: number, w: number, h: number, dp: number) => { const g = block(w, h, dp, d.r() * 50); g.rotateZ(r + d.in(-.04, .04)); g.rotateY(d.in(-.07, .07)); g.translate(x, y, d.in(-.07, .07)); out.push(g); }, H = wide * .28;
  for (const s of [-1, 1]) { const top = s < 0 ? tall : tall * (keep < 1 ? .72 : 1); for (let y = 0; y < top; y += H) put(s * wide * .5, y + H / 2, 0, wide * .3, H * .98, wide * .34); if (s > 0 && keep < 1) continue; }
  const R = wide * .92, n = 6; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const k = (i + .5) / n; if (s > 0 && k < 1 - keep) continue; const a = k * 1.1; put(s * (wide * .5 - R + R * cos(a)), tall + R * sin(a), s * a, wide * .27, R * 1.1 / n * 1.04, wide * .32); } return join(out);
}
export function tower(seed: number, r: number, tall: number) {
  const d = dice(seed * 17 + 9), out: THREE.BufferGeometry[] = [], H = r * .5, n = 11; for (let y = 0, row = 0; y < tall; y += H, row++) for (let i = 0; i < n; i++) { const a = (i + (row % 2) * .5) / n * PI * 2, edge = tall * (.62 + .38 * (.5 + .5 * sin(a + seed))); if (y > edge - d.r() * H * 1.5) continue; if (row > 2 && row % 5 === 3 && i === (row * 3) % n) continue; const g = block(r * .6, H * .97, r * .34, d.r() * 40), k = r * (1 + .1 * Math.exp(-y / r)) + d.in(-.03, .05) * r; g.rotateY(-a + PI / 2); g.translate(cos(a) * k, y + H / 2, sin(a) * k); out.push(g); } return join(out);
}
/** One link of a chain, long way along x. */
export function link() { const line: THREE.Vector3[] = [], N = 22; for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, c = cos(a), s = sin(a); line.push(v(Math.sign(c) * (Math.abs(c) ** .8 * .48 + .5 * (Math.abs(c) > .02 ? 1 : 0)), Math.sign(s) * Math.abs(s) ** .8 * .62, 0)); } const g = tube(line, line.map(() => .235), 8, .08); return smooth(g); }
/** Where the links of a chain lie along a curve, every second one on its side. */
export function chain(line: THREE.Curve<THREE.Vector3>, size: number) { const n = Math.round(line.getLength() / (size * 1.5)), out: THREE.Matrix4[] = [], x = v(), y = v(), z = v(); for (let i = 0; i < n; i++) { const k = (i + .5) / n, p = line.getPointAt(k); x.copy(line.getTangentAt(k)); z.set(0, 1, 0).cross(x).normalize(); y.crossVectors(z, x).normalize(); if (i % 2) { const w = y.clone(); y.copy(z); z.copy(w).negate(); } out.push(new THREE.Matrix4().makeBasis(x, y, z).scale(v(size, size, size)).setPosition(p)); } return out; }
