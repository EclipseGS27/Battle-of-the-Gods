// Plays the cinematic of a Super: film.ts says what happens in each, this puts it on the screen. Everything goes by the clock of the fight (s.scene.t), so
// online both machines see the same picture, and a scene that turns out never to have happened is simply gone the next frame.
import * as THREE from 'three';
import { GODS, SHOTS, type GodId, type Shot as Kind, type ShotKind } from '../src/sim/data';
import type { Ent, Ev, Fight, Scene } from '../src/sim/sim';
import type { Arena } from './arena'; import type { Body } from './body'; import type { Miracles } from './miracles'; import { FILMS, type Film, type Mark, type Spot, type Who } from './film'; import { acting } from './poses'; import { WAYS } from './posing'; import { prefs } from './prefs'; import { v3, type V3, type Vfx } from './vfx'; import { play } from './audio';
const { min, max, sin, cos, PI, floor, hypot } = Math, lerp = (a: number, b: number, k: number) => a + (b - a) * k, soft = (k: number) => k * k * (3 - 2 * k);

interface Thing { o: THREE.Object3D; tick: (e: Ent, t: number) => void; go?: (e: Ent) => void; warn?: { m: THREE.Mesh } }
/** What the stage lends. */
export interface Set_ { s: Fight; v: Vfx; arena: Arena; scene: THREE.Scene; hue: Record<GodId, { c: string; e: string; dark: string; smoke: string }>; seen: { b: Body; at: V3; was: V3; yaw: number }[]; things: Map<number, Thing>; miracles: Miracles; yaw: number; gaze: number; punch: number;
  loose(id: number, k: ShotKind, o: number, x: number, z: number, S?: Kind): void; finish(e: Extract<Ev, { k: 'end' }>): void; wind(i: number, life: number): void; ice(p: V3, r: number): void; beam(p: V3, c: string, r: number, life: number, edge?: string): void; pan(x: number, z: number): number }
/** What a film can call for. Places are forward (from the one who strikes to the one struck), up, and towards the camera's usual side, in metres. */
export class Crew {
  constructor(readonly h: Set_, readonly c: Scene, readonly O: V3, readonly F: V3, readonly S: V3, private props: Ent[]) { this.god = h.s.fs[c.a].god; this.hue = h.hue[this.god]; this.v = h.v; }
  readonly god: GodId; readonly hue: { c: string; e: string; dark: string; smoke: string }; readonly v: Vfx;
  at(f: number, u = 0, s = 0) { return this.O.clone().addScaledVector(this.F, f).addScaledVector(this.S, s).setY(u); }
  /** A direction, in the same three. */
  way(f: number, u = 0, s = 0) { return this.F.clone().multiplyScalar(f).addScaledVector(this.S, s).setY(u); }
  index(w: Who) { return w === 'a' ? this.c.a : this.c.v; }
  /** Where one of the two is, that high up. */
  who(w: Who, up = 1.1) { const p = this.h.seen[this.index(w)].at; return v3(p.x, p.y + up, p.z); }
  low(w: Who) { return this.who(w).setY(.05); }
  bone(w: Who, n: string) { return this.h.seen[this.index(w)].b.bone(n, .05); }
  play(n: string, loud = 1, rate = 1) { play(n, loud, rate); }
  /** One of the things a god lets loose, with a life of its own here. to: how fast it goes, forward and aside. */
  prop(k: ShotKind, f: number, s: number, o: { to?: [number, number]; life?: number; arm?: number; r?: number } = {}) { const p = this.at(f, 0, s), d = this.way(o.to?.[0] ?? 0, 0, o.to?.[1] ?? 0), S = { ...SHOTS[k], ...(o.life ? { life: o.life } : {}), ...(o.arm ? { arm: o.arm } : {}), ...(o.r ? { r: o.r } : {}) }, e = { id: -1 - this.props.length, k, o: this.c.a, x: p.x, y: 0, z: p.z, vx: d.x, vz: d.z, r: S.r, t: 0 } as Ent; this.props.push(e); this.kinds.set(e.id, S); this.h.loose(e.id, k, this.c.a, p.x, p.z, S); return e; }
  readonly kinds = new Map<number, Kind>();
  send(e: Ent, f: number, s = 0) { const d = this.way(f, 0, s); e.vx = d.x; e.vz = d.z; }
  quake(k: number) { this.v.quake(k); }
  flash(k = 1) { this.h.arena.flash(k); }
}
const between = (l: Mark[], t: number): [Spot, number, number] => { let a = l[0]; for (const b of l) { if (b[0] <= t) { a = b; continue; } const u = WAYS[b[3]?.go ?? 's']((t - a[0]) / (b[0] - a[0])), x = a[2], y = b[2]; if (b[3]?.cut) break; return [[0, 1, 2].map((i) => lerp(a[1][i], b[1][i], u)) as Spot, lerp(x, y, u), lerp(a[3]?.size ?? 1, b[3]?.size ?? 1, u)]; } return [a[1], a[2], a[3]?.size ?? 1]; };

export class Cinema {
  private film: Film | null = null; private crew: Crew | null = null; private c: Scene | null = null; private props: Ent[] = []; private at = 0; private shot = -1; private part = { a: -1, v: -1 }; private old = { a: v3(), v: v3() }; private hold = 0; private shake = 0; private down: THREE.Object3D[] = [];
  eye = v3(); look = v3(); roll = 0; fov = 50;
  constructor(private readonly h: Set_) {}
  get on() { return !!this.film; }
  has(e: Ent) { return this.props.includes(e); }
  private begin(c: Scene) {
    const { s, seen, arena } = this.h, a = s.fs[c.a], v = s.fs[c.v], F = v3(a.fx, 0, a.fz).normalize(), O = v3((a.x + v.x) / 2, 0, (a.z + v.z) / 2); if (O.length() > 2) O.setLength(2); this.end(); this.c = c; this.film = FILMS[a.god]; this.props = []; this.crew = new Crew(this.h, c, O, F, v3(-F.z, 0, F.x), this.props); this.at = -1; this.shot = -1; this.part = { a: -1, v: -1 }; this.hold = 0;
    this.h.yaw = Math.atan2(F.z, -F.x); this.h.v.clear(); arena.omen(a.god === 'Anubis' ? '#5a3fa8' : this.crew.hue.c); void seen; for (const [id, q] of this.h.things) if (id >= 0) { this.down.push(q.o); q.o.visible = false; }
  }
  end() { if (!this.film) return; const { things, scene } = this.h; for (const e of this.props) { const q = things.get(e.id); if (q) { things.delete(e.id); scene.remove(q.o); } } for (const o of this.down) o.visible = true; this.down = []; for (const w of ['a', 'v'] as const) { const q = this.h.seen[this.crew!.index(w)], f = this.h.s.fs[this.crew!.index(w)]; q.at.set(f.x, f.y, f.z); q.was.copy(q.at); q.yaw = Math.atan2(f.fx, f.fz); q.b.root.rotation.set(0, q.yaw, 0); q.b.root.scale.setScalar(1); q.b.root.visible = true; q.b.reset(); } this.h.gaze = 0; this.h.v.clear(); this.film = this.crew = this.c = null; this.h.miracles.unseat(); }
  /** One sixtieth of a second of it. */
  private step(n: number) {
    const C = this.crew!, { v, things } = this.h, A = GODS[C.god].moves.wrath.scene!; for (const w of ['a', 'v'] as const) { const [p] = between(this.film![w], n), q = this.h.seen[C.index(w)].at; q.copy(C.at(...p)); }
    for (const [at, f] of this.film!.beats) if (at === n) f(C); this.film!.each?.(C, n);
    for (const e of this.props) { const S = C.kinds.get(e.id)!, q = things.get(e.id); if (!q) continue; e.t++; e.x += e.vx / 60; e.z += e.vz / 60; if (S.arm === e.t) { if (q.warn) q.warn.m.visible = false; q.go?.(e); } if (e.t >= S.life) { this.h.finish({ k: 'end', id: e.id, s: e.k, o: e.o, x: e.x, z: e.z, hitting: true } as Extract<Ev, { k: 'end' }>); continue; } q.tick(e, e.t / 60); }
    if (this.hold > 0) this.hold--; A.hits.forEach(([at, part], i) => { if (at === n) this.land(part / 5, i === A.hits.length - 1); }); void v;
  }
  /** A blow of it: the same moment as the damage. */
  private land(k: number, last: boolean) {
    const C = this.crew!, { v } = this.h, w = min(1, .35 + k * .65), p = C.who('v'), to = p.clone().sub(C.who('a')).setY(0).normalize().setY(.3), b = this.h.seen[C.index('v')].b; b.skin.flash.value = (.4 + .4 * w) * prefs.flash; v.spark(p, to, 1.6 + 2 * w, C.hue.c, C.hue.e, .2 + .1 * w); v.splash(p, to, 1.6 + 2.6 * w, C.hue.c, C.hue.e, .3 + .15 * w); v.sparks(p, { n: floor(24 + 60 * w), color: C.hue.c, speed: 7 + 9 * w, dir: to, spread: .9, life: .5, stretch: 1.8 }); v.light(p, C.hue.c, 12 + 22 * w, .3); v.quake(.25 + .6 * w); this.h.punch = max(this.h.punch, .3 + .6 * w); this.hold = floor(3 + 5 * w); this.shake = .05 + .1 * w;
    play('fist', .7 + .3 * w, 1.1 - .3 * w); play(w > .6 ? 'crunch' : 'ribs', .3 + .4 * w, 1.05 - .2 * w); if (w > .55) play('boom', .3 + .4 * w, 1.2 - .4 * w); if (last) { v.impact = 1; v.ink = 1; v.ripple(p, 5, 1.8); this.h.arena.flash(.7); }
  }
  /** Draws this moment of it, if one is on. false: there is none, and the fight is to be drawn as always. */
  frame(dt: number, alpha: number): boolean {
    const { s, seen, v } = this.h, c = s.scene; if (!c) { this.end(); return false; } if (!this.film || this.c!.a !== c.a || this.c!.v !== c.v || c.t < this.at - 12) this.begin(c); this.c = c; const C = this.crew!, F = this.film!, t = c.t + alpha; for (let n = this.at + 1; n <= c.t; n++) this.step(n); this.at = max(this.at, c.t);
    let i = F.shots.length - 1; while (i > 0 && F.shots[i].at > t) i--; const S = F.shots[i], cut = i !== this.shot; this.shot = i;
    s.fs.forEach((f, n) => { if (n !== c.a && n !== c.v) seen[n].b.root.visible = false; void f; });
    for (const w of ['a', 'v'] as const) {
      const n = C.index(w), f = s.fs[n], q = seen[n], b = q.b, [p, yaw, size] = between(F[w], t), [p1] = between(F[w], t - 1), vy = (p[1] - p1[1]) * 60, at = C.at(...p), takes = w === 'a' ? F.acts : F.suffers; let j = takes.length - 1; while (j > 0 && takes[j][0] > t) j--; const [from, part, start = 0, rate = 1] = takes[j], T = max(0, start + (t - from) * rate), fresh = j !== this.part[w], far = at.distanceTo(this.old[w]) > 1.3; this.part[w] = j; this.old[w].copy(at);
      const y = Math.atan2(C.F.x, C.F.z) + (w === 'v' ? PI : 0) + yaw * PI / 180; b.root.position.copy(at); b.root.rotation.set(0, y, 0); b.root.scale.setScalar(size); if (w === 'v' && this.hold > 0) b.root.position.addScaledVector(C.S, (floor(s.scene!.t / 2) % 2 ? 1 : -1) * this.shake * this.hold / 8); b.root.visible = !F.gone?.some(([x, from, to]) => x === w && t >= from && t < to);
      const seed = floor(from) % 3; b.skin.sun.value.set(sin(this.h.yaw - 2.2), .95, cos(this.h.yaw - 2.2)); if (far || (fresh && cut)) { b.reset(); for (let k = 14; k > 0; k--) b.tick(1 / 60, acting(f, part, max(0, T - k * rate), 0, seed), false); } const slow = this.hold > 2 ? .25 : 1; b.tick(dt * slow, acting(f, part, T, vy, seed), false); b.skin.gone.value = 0; b.skin.veil.value = 0; b.skin.glow.value += ((w === 'a' ? .1 : 0) - b.skin.glow.value) * min(1, dt * 10);
    }
    // the camera: every shot is a cut, and moves a little while it lasts
    const end = F.shots[i + 1]?.at ?? GODS[C.god].moves.wrath.scene!.total, u = min(1, (t - S.at) / (end - S.at)), k = S.go ? WAYS[S.go](u) : soft(u) * .6 + u * .4, off = (on: Who | undefined, a: Spot, b?: Spot) => { const q = [0, 1, 2].map((n) => lerp(a[n], (b ?? a)[n], k)) as Spot; if (!on) return C.at(...q); const [p] = between(F[on], t); return C.at(p[0] + q[0], p[1] + q[1], p[2] + q[2]); };
    this.eye.copy(off(S.eyeOn, S.eye, S.eyeTo)); this.look.copy(off(S.lookOn, S.look, S.lookTo)); if (S.turn) { const d = this.eye.clone().sub(this.look).applyAxisAngle(v3(0, 1, 0), S.turn * k * PI / 180); this.eye.copy(this.look).add(d); } const r = hypot(this.eye.x, this.eye.z); if (r > 13.5) { this.eye.x *= 13.5 / r; this.eye.z *= 13.5 / r; } this.roll = (S.roll ?? 0) * PI / 180; this.fov = lerp(S.fov ?? 45, S.fovTo ?? S.fov ?? 45, k); void v; return true;
  }
}
