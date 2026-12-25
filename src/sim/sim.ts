// The whole fight, 60 steps a second. Takes what each player holds down, gives back events for the screen to show.
// Same seed and same inputs, same fight, on every machine: only + - * /, Math.sqrt, floor, min, max and abs in here. No clock, no Math.random, no sine.
import { GODS, RULES as R, SHOTS, type Cast, type Dash, type GodId, type Hit, type Move, type MoveId, type ShotKind } from './data';

export const B = { light: 1, heavy: 2, jump: 4, dash: 8, aegis: 16, m1: 32, m2: 64, m3: 128, wrath: 256, swap: 512, grab: 1024 } as const;
/** x, z: which way in the world, -1 to 1. b: buttons held. pick: take this god as the target. */
export interface Input { x: number; z: number; b: number; pick?: number }
export type Act = 'idle' | 'air' | 'dash' | 'aegis' | 'guard' | 'held' | 'charge' | 'hurt' | 'fly' | 'down' | 'stagger' | 'blink' | 'dead' | MoveId;
export interface Fighter {
  i: number; god: GodId; team: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; fx: number; fz: number;
  hp: number; div: number; worship: number; souls: number; act: Act; t: number; stop: number; safe: number; stun: number; jumps: number; airs: number;
  target: number; held: number; buf: number; bufT: number; struck: number; landed: boolean; missed: boolean; /** Frames spent in this combo, and blows taken in it. */ leash: number; combo: number; walled: boolean; grip: number;
  by: number[]; byAt: number[]; last: MoveId[]; lastBy: number; slow: number; /** What this combo has used up: 1 its launch, 2 its slam, 4 on the way down to it, then a bit for each big move in ONCE. */ spent: number; /** Blows taken since the slam: each holds for less. */ late: number; /** This move was already used in the combo it is meant for. */ stale: boolean; /** Frames of slow motion left: this god lives every second one. */ drag: number; /** Combo breakers left this round. */ breaker: number;
  /** Zeus's charges on this god, how long they hold, and whose. */ volt: number; voltT: number; voltBy: number; /** Mars: legionaries behind him. */ legion: number; /** Janus: 0 the young face, 1 the old one. */ face: number;
  /** Damage dealt this life, which is what Anubis weighs. */ dealt: number; /** Sekhmet: 0 to 100, and how long before it fades. */ thirst: number; thirstT: number; plague: number; plagueBy: number;
  /** Where he stood, frame by frame, three seconds back. */ past: number[]; /** Frames before another door will take him. */ gated: number; /** Speed or charge of the move going on. */ go: number; pow: number;
  /** Its own rule: Dread, doubles waiting, or wind. ruleT: frames awake, or frames on the ground. */ rule: number; ruleT: number; /** Free dashes left in the air. */ skips: number; /** Frames on your feet, after a fall or a throw, in which nobody can take hold. */ slip: number; /** A charge shrugs off one light blow. */ guts: number;
  /** Letters of the Name written over this god, by whom, how long since, and frames until it is spoken. */ mark: number; markBy: number; markT: number; said: number;
}
export interface Ent { id: number; k: ShotKind; o: number; x: number; y: number; z: number; vx: number; vz: number; r: number; t: number; hit: number[]; /** How much harder than usual. */ m: number; /** Has been through a door. */ via?: boolean; /** Let loose by a move this combo has already seen. */ stale?: boolean }
export type Ev =
  | { k: 'hit'; a: number; v: number; x: number; y: number; z: number; w: number; dmg: number; m: string; ent?: ShotKind; combo: number; /** It hurt, and did not stop them. */ held?: boolean; /** Inside the cinematic of a Super. */ scene?: boolean; /** They were in the middle of a blow of their own: it stops them for longer. */ counter?: boolean }
  | { k: 'act'; i: number; act: Act } | { k: 'parry' | 'broken' | 'grab' | 'tech'; a: number; v: number } | { k: 'block'; a: number; v: number; w: number } | { k: 'dodge' | 'jump' | 'land' | 'blink' | 'chase' | 'burst' | 'rebirth' | 'charged' | 'empty' | 'wall' | 'rule' | 'letter' | 'spoken' | 'feint' | 'bounce' | 'slam'; i: number; x: number; y: number; z: number }
  | { k: 'law'; r: Rule; i: number; v: number; n: number; x: number; y: number; z: number }
  | { k: 'shot'; id: number; s: ShotKind; o: number; x: number; z: number } | { k: 'go'; id: number; s: ShotKind; o: number; x: number; z: number } | { k: 'end'; id: number; s: ShotKind; o: number; x: number; z: number; hitting: boolean }
  | { k: 'omen'; i: number } | { k: 'scene' | 'cut'; a: number; v: number } | { k: 'ko'; i: number; by: number } | { k: 'round'; by: number } | { k: 'over'; by: number };
/** What only one god does. static: charges go off. raise, fall, legion: a legionary comes, dies, strikes. face: Janus turns his head. gate: somebody comes out of a door. guard, door: stopped by the shield wall, thrown back by the door. */
export type Rule = 'charge' | 'static' | 'raise' | 'fall' | 'legion' | 'face' | 'thirst' | 'drink' | 'gate' | 'guard' | 'door' | 'back';
/** A Super that landed: who, on whom, how many frames ago, all it will do, what it has done, and whether that is more than they have left. */
export interface Scene { a: number; v: number; t: number; dmg: number; done: number; last: boolean }
export type Mode = 'duel' | 'war' | 'practice';

const ACTS_FREE = new Set<Act>(['idle', 'air']), CALM = { rule: 0, ruleT: 0, skips: 0, slip: 0, guts: 0, mark: 0, markBy: -1, markT: 0, said: 0, volt: 0, voltT: 0, voltBy: -1, legion: 0, dealt: 0, thirst: 0, thirstT: 0, plague: 0, plagueBy: -1, gated: 0 };
const SPOT = [[-6, 0], [6, 0], [0, -6], [0, 6]], clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), len = (x: number, z: number) => Math.sqrt(x * x + z * z);
const DT = 1 / 60, LIGHT = new Set<string>(['l1', 'l2', 'l3', 'l4', 'a1', 'a2', 'a3']), BASIC = new Set<string>([...LIGHT, 'heavy', 'smite', 'launch']), ENDS = new Set<string>(['l4', 'a3', 'heavy', 'smite']), REACH = R.tide.reach, ONCE = ['heavy', 'smite', 'dive', 'surface', 'm1', 'm2', 'm3'], bit = (m: string) => { const n = ONCE.indexOf(m); return n < 0 ? 0 : 8 << n; };

export class Fight {
  fs: Fighter[] = []; ents: Ent[] = []; ev: Ev[] = []; tick = 0; omen = 0; omenBy = -1; /** Everybody else stands still until it is over. */ scene: Scene | null = null; over = -1; wait = 0; round = 1; /** Every blow of the last while, for the Gates of War. */ private log: number[] = []; private ids = 1; private seed: number;
  constructor(readonly mode: Mode, gods: GodId[], seed = 1, teams?: number[]) {
    this.seed = seed >>> 0 || 1;
    gods.forEach((god, i) => this.fs.push({ i, god, team: teams?.[i] ?? i, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fx: 1, fz: 0, hp: R.hp, div: R.divinity, worship: 0, souls: 0, act: 'idle', t: 0, stop: 0, safe: 0, stun: 0, jumps: 2, airs: 0, target: -1, held: 0, buf: 0, bufT: 0, struck: 0, landed: false, missed: true, leash: 0, combo: 0, walled: false, grip: -1, by: gods.map(() => 0), byAt: gods.map(() => -9999), last: [], lastBy: -1, slow: 0, spent: 0, late: 0, stale: false, drag: 0, breaker: R.breaker, face: 0, past: [], go: 0, pow: 0, ...CALM }));
    for (const f of this.fs) this.place(f);
  }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  private say(k: 'dodge' | 'jump' | 'land' | 'blink' | 'chase' | 'burst' | 'rebirth' | 'charged' | 'empty' | 'wall' | 'rule' | 'letter' | 'spoken' | 'feint' | 'bounce' | 'slam', f: Fighter) { this.ev.push({ k, i: f.i, x: f.x, y: f.y, z: f.z }); }
  private place(f: Fighter) { const s = SPOT[f.i], k = this.mode === 'war' ? 1 : .5; /* two alone begin near each other */ Object.assign(f, { x: s[0] * k, y: 0, z: s[1] * k, vx: 0, vy: 0, vz: 0, fx: -s[0] / 6 || 0, fz: -s[1] / 6 || 0, act: 'idle', t: 0, stop: 0, stun: 0, leash: 0, combo: 0, spent: 0, late: 0, drag: 0, breaker: R.breaker, grip: -1, jumps: GODS[f.god].jumps, airs: 0, slow: 0, ...CALM, past: [] }); }
  private rule(r: Rule, f: Fighter, v = f, n = 0) { this.ev.push({ k: 'law', r, i: f.i, v: v.i, n, x: v.x, y: v.y, z: v.z }); }
  /** Is he standing in his own water? */
  wet(f: Fighter) { return f.god === 'Poseidon' && f.y < 1.2 && this.ents.some((e) => (e.k === 'pool' || e.k === 'sea') && e.o === f.i && len(e.x - f.x, e.z - f.z) < e.r); }
  private water(o: number, x: number, z: number) { const mine = this.ents.filter((e) => e.k === 'pool' && e.o === o && e.t < SHOTS.pool.life), near = mine.find((e) => len(e.x - x, e.z - z) < 1.3); if (near) { near.t = Math.min(near.t, 20); return; } if (mine.length >= R.tide.max) mine[0].t = SHOTS.pool.life; this.add('pool', o, x, z, 0, 0); }
  private add(k: ShotKind, o: number, x: number, z: number, vx: number, vz: number, m = 1) { const e: Ent = { id: this.ids++, k, o, x, y: 0, z, vx, vz, r: SHOTS[k].r, t: 0, hit: this.fs.map(() => -999), m, stale: this.fs[o].stale }; this.ents.push(e); this.ev.push({ k: 'shot', id: e.id, s: k, o, x, z }); return e; }
  foe(a: Fighter, b: Fighter) { return a.team !== b.team && b.act !== 'dead'; }
  move(f: Fighter): Move | null { return (GODS[f.god].moves as Record<string, Move>)[f.act] ?? null; }

  step(inputs: Input[]) {
    this.ev = []; this.tick++;
    for (const f of this.fs) this.listen(f, inputs[f.i] ?? { x: 0, z: 0, b: 0 }, f.stop > 0 || !!this.scene);
    if (this.scene) { this.film(this.scene); return this.ev; }
    if (this.omen > 0) { if (!--this.omen) { const f = this.fs[this.omenBy]; this.start(f, 'wrath'); } return this.ev; }
    if (this.wait > 0 && !--this.wait && this.over < 0) this.fresh();
    for (const f of this.fs) { if (f.stop > 0) { f.stop--; continue; } if (this.slowed(f)) continue; this.live(f, inputs[f.i] ?? { x: 0, z: 0, b: 0 }); if (this.omen) return this.ev; }
    const on = this.fs.filter((f) => !f.stop && !this.slowed(f)); for (const f of on) this.glide(f);
    this.crowd(); for (const f of on) if (!f.stop) { this.strike(f); if (this.scene) return this.ev; } this.loose(); this.names(); for (const f of this.fs) if (f.drag) f.drag--;
    if (this.mode === 'war' && this.over < 0 && this.tick >= R.war) { const b = this.fs.reduce((a, f) => (f.souls > a.souls || (f.souls === a.souls && f.worship > a.worship) ? f : a)); this.over = b.i; this.ev.push({ k: 'over', by: b.i }); }
    return this.ev;
  }
  /** In slow motion, and this is a frame it sits out. */
  slowed(f: Fighter) { return f.drag > 0 && this.tick % 2 === 0; }
  /** A press is kept for ten frames. Time that stands still does not count, and neither does the part of a blow that cannot be left yet: what is pressed early happens as soon as it can. */
  private listen(f: Fighter, n: Input, frozen = false) { const fresh = n.b & ~f.held; f.held = n.b; if (fresh) { f.buf = fresh; f.bufT = 10; } else if (!frozen && !this.slowed(f) && !(f.t < (this.move(f)?.next ?? 0)) && f.bufT && !--f.bufT) f.buf = 0; if (n.pick !== undefined && this.fs[n.pick] && this.foe(f, this.fs[n.pick])) f.target = n.pick; }
  private want(f: Fighter, b: number) { if (!(f.buf & b)) return false; f.buf &= ~b; return true; }
  start(f: Fighter, act: Act) { f.act = act; f.t = 0; f.struck = 0; f.landed = false; f.missed = true; f.go = 0; f.pow = 0; const g = this.fs[f.target]; f.stale = !!g && !!(g.spent & bit(act)); this.ev.push({ k: 'act', i: f.i, act });
    if (BASIC.has(act) && act !== 'heavy') f.t = this.early(f); /* a Heavy is never hurried: people must be able to see it coming */ else if (f.god === 'Janus' && (act === 'm1' || act === 'm2' || act === 'm3')) { f.face = 1 - f.face; this.rule('face', f, f, f.face); } }
  /** Frames of a wind-up that are already behind him. */
  private early(f: Fighter) { return f.god === 'Janus' && !f.face ? R.faces.early : f.god === 'Sekhmet' ? Math.floor(f.thirst / 34) : 0; }
  private pay(f: Fighter, n: number) { if (f.div < n) { this.say('empty', f); return false; } f.div -= n; return true; }

  private aim(f: Fighter, n: Input, attack: boolean) {
    const alive = this.fs.filter((g) => this.foe(f, g)); if (!alive.length) { f.target = -1; return; }
    const far = (g: Fighter) => len(g.x - f.x, g.z - f.z); if (f.target < 0 || !this.foe(f, this.fs[f.target])) f.target = alive.reduce((a, g) => (far(g) < far(a) ? g : a)).i;
    // you hit who you point at: a stick held clearly towards someone else close by takes them as the target
    const m = len(n.x, n.z); if (attack && m > .5 && alive.length > 1) { let best = -1, top = .8; for (const g of alive) { const d = far(g); if (d > 5.5 || d < .01) continue; const k = ((g.x - f.x) * n.x + (g.z - f.z) * n.z) / d / m; if (k > top) { top = k; best = g.i; } } if (best >= 0) f.target = best; }
    if (this.want(f, B.swap)) { const at = alive.findIndex((g) => g.i === f.target); f.target = alive[(at + 1) % alive.length].i; }
  }
  private face(f: Fighter, x: number, z: number, k = 1) { const d = len(x, z); if (d < .01) return; let a = f.fx + (x / d - f.fx) * k, b = f.fz + (z / d - f.fz) * k; const e = len(a, b); if (e < .05) { a = -f.fz; b = f.fx; } else { a /= e; b /= e; } f.fx = a; f.fz = b; }
  private look(f: Fighter, k = 1) { const g = this.fs[f.target]; if (g) this.face(f, g.x - f.x, g.z - f.z, k); }

  private live(f: Fighter, n: Input) {
    const g = GODS[f.god]; f.t++; if (f.safe) f.safe--; if (f.slip && f.act !== 'fly' && f.act !== 'hurt' && f.act !== 'down') f.slip--;
    if (f.act !== 'dead') f.div = Math.min(R.divinity, f.div + R.regen * (f.slow ? .3 : 1));
    if (this.mode === 'practice' && f.act === 'idle') { f.breaker = R.breaker; f.hp = Math.min(R.hp, f.hp + 6); if (f.i === 0) f.worship = Math.min(100, f.worship + .2); }
    if (f.voltT && !--f.voltT) f.volt = 0; if (f.gated) f.gated--; f.past.push(f.x, f.z); if (f.past.length > R.faces.past * 2) f.past.splice(0, 2);
    if (f.plague > 0 && f.act !== 'dead') { f.plague--; if (f.plague % 15 === 0) this.hurt(f, Math.round(R.plague * 15), f.plagueBy); if ((f.act as Act) === 'dead') return; }
    if (f.thirst > 0) { if (f.thirstT > 0) f.thirstT--; else f.thirst = Math.max(0, f.thirst - R.thirst.fade); if (f.thirst >= 100 && f.act !== 'dead' && f.act !== 'wrath' && this.tick % 10 === 0) f.hp = Math.max(1, f.hp - R.thirst.burn * 10); }
    this.aim(f, n, !!(f.buf & (B.light | B.heavy | B.m1 | B.m2 | B.m3)));
    // two fingers never land on the same frame: an attack only just begun still becomes an Aegis
    if (f.t <= 4 && (f.act === 'l1' || f.act === 'a1' || f.act === 'charge') && this.want(f, B.aegis)) { f.buf = 0; this.look(f); this.start(f, 'aegis'); }
    const m = this.move(f), near = f.y <= 0;
    switch (f.act) {
      case 'idle': case 'air': {
        f.leash = 0; f.combo = 0; f.spent = 0; f.late = 0; f.walled = false; if (near && f.act === 'air' && f.vy <= 0) { this.start(f, 'idle'); this.ground(f); this.say('land', f); }
        if (f.god === 'Ithaqua' && f.rule && f.vy < -R.galeFall) f.vy = -R.galeFall; /* the wind that carries him between two blows */ if (g.hover && f.held & B.jump && f.vy < -1.6) f.vy = -1.6; // cloth catches the air
        const run = R.run * g.run * (f.god === 'Ithaqua' ? 1 + .05 * f.rule : 1) * (1 + R.thirst.run * f.thirst / 100) * (this.wet(f) ? R.tide.run : 1) * (f.slow ? SHOTS.hali.slow! : 1), grip = near ? .22 : .07; f.vx += (n.x * run - f.vx) * grip; f.vz += (n.z * run - f.vz) * grip;
        if (len(n.x, n.z) > .2) this.face(f, n.x, n.z, .3); else if (near) this.look(f, .12); if (!this.choose(f, n) && near && f.held & B.aegis && !this.wait) this.start(f, 'guard'); break;
      }
      case 'dash': {
        const d = g.dash, go = d.frames - 7; if (f.t === 1) f.safe = Math.max(f.safe, d.safe); f.vy = 0;
        if (f.pow) return this.chaseDown(f, n, d); const near1 = this.fs[f.target], far = near1 ? len(near1.x - f.x, near1.z - f.z) : 99, at = near1 && far > .01 ? ((near1.x - f.x) * f.fx + (near1.z - f.z) * f.fz) / far : 0;
        if (d.kind === 'surf' && f.t % 5 === 1 && near) this.water(f.i, f.x, f.z);
        if (d.kind === 'bolt') for (const v of this.fs) if (this.foe(f, v) && !v.safe && !(f.struck & (1 << v.i)) && len(v.x - f.x, v.z - f.z) < 1.3 && Math.abs(v.y - f.y) < 1.6) { f.struck |= 1 << v.i; this.store(f, v); }
        if (d.kind === 'step' || d.kind === 'door') { f.vx = f.vz = 0; if (f.t === 6) { const to = d.kind === 'door' && at > .7 && far < d.speed + .5 ? far + 1.4 : d.speed, x = to > far && at > .7 ? (near1.x - f.x) / far : f.fx, z = to > far && at > .7 ? (near1.z - f.z) / far : f.fz, p = d.kind === 'door' ? this.clampTo(f.x + x * to, f.z + z * to) : this.clampTo(f.x + f.fx * d.speed, f.z + f.fz * d.speed); f.x = p[0]; f.z = p[1]; if (d.kind === 'door') this.look(f); } } else { const s = f.t < go ? d.speed : d.speed * .35; f.vx = f.fx * s; f.vz = f.fz * s; if (d.kind === 'gust' && f.y > .3 && near1 && at > .5 && far < 9) f.vy = clamp((near1.y - f.y) * 7, -12, 12); }
        if (f.t > (d.kind === 'step' || d.kind === 'door' || d.kind === 'pounce' ? 7 : 11) && f.buf & (B.light | B.heavy | B.jump | B.aegis | B.grab | B.m1 | B.m2 | B.m3)) { this.free(f); this.look(f); this.choose(f, n); } else if (f.t >= d.frames) { if (d.kind === 'sink' && near) { this.look(f); this.start(f, 'surface'); } else this.free(f); } break;
      }
      // the first moment turns a blow round; whoever keeps holding goes on to block
      case 'guard': { this.look(f, .3); const w = f.stun ? 0 : R.run * GODS[f.god].run * R.guardWalk; f.vx += (n.x * w - f.vx) * .2; f.vz += (n.z * w - f.vz) * .2; if (f.stun) { f.stun--; break; } if (this.choose(f, n)) break; if (!(f.held & B.aegis) && f.t >= R.guardLeast) this.free(f); break; }
      case 'held': { f.vx = f.vz = f.vy = 0; const a = this.fs.find((g) => g.act === 'throw' && g.grip === f.i); if (!a) { this.start(f, 'fly'); f.stun = 10; f.y = Math.max(f.y, .02); f.vy = 3; break; }
        if (f.t <= R.tech && this.want(f, B.grab)) { a.grip = -1; const dx = f.x - a.x, dz = f.z - a.z, d = Math.max(.1, len(dx, dz)); for (const [g, k] of [[f, 1], [a, -1]] as const) { this.start(g, 'hurt'); g.stun = 16; g.combo = 0; g.vx = dx / d * 9 * k; g.vz = dz / d * 9 * k; g.y = 0; g.vy = 0; g.buf = 0; } this.ev.push({ k: 'tech', a: a.i, v: f.i }); break; }
        break; }
      case 'aegis': f.vx *= .8; f.vz *= .8; if (f.t >= R.aegisFor && near && f.held & B.aegis) this.start(f, 'guard'); else if (f.t >= R.aegisTotal) this.free(f); break;
      case 'charge': { this.look(f, .2); const s = R.run * .34; f.vx = n.x * s; f.vz = n.z * s; if (f.t === R.smiteFrom) this.say('charged', f); const held = f.held & B.heavy; if (!held && f.t < R.smiteFrom) { const t = f.t; this.start(f, 'heavy'); f.t = Math.min(t, 8); } else if ((!held && f.t >= R.smiteFrom) || f.t >= R.smiteMax) this.start(f, 'smite'); break; }
      case 'hurt': case 'fly': case 'stagger': {
        f.leash++; f.vx *= near ? R.skid : .985; f.vz *= near ? R.skid : .985; if (f.stun > 0) f.stun--;
        if (f.act !== 'stagger' && !f.safe && f.combo > 1 && f.buf & B.dash && !this.fs.some((g) => this.foe(f, g) && g.act === 'wrath')) { this.want(f, B.dash); if (f.breaker > 0) { this.breakOut(f); break; } this.say('empty', f); }
        if (f.act === 'fly' && near && f.vy <= 0 && f.t > 1 && f.spent & 4) { f.spent = f.spent & ~4 | 2; f.vy = R.slam; f.y = .02; f.vx *= .25; f.vz *= .25; f.t = 0; f.stun = R.slamStun; f.stop = 6; f.drag = 0; this.say('slam', f); break; }
        if (f.act === 'fly' && near && f.vy <= 0 && f.t > 4) { this.say('land', f); this.start(f, 'down'); f.safe = 16; break; }
        if (!f.stun && f.act !== 'fly') this.free(f); else if (!f.stun && f.act === 'fly' && f.t > 40 && !near) { this.start(f, 'air'); f.jumps = 1; } break;
      }
      case 'down': f.vx *= .85; f.vz *= .85; if (f.t >= 24 || (f.t > 9 && f.buf)) { f.safe = 14; f.slip = R.slip; this.free(f); } break;
      case 'blink': f.vx = f.vz = 0; this.look(f, .3); if (f.t >= R.breakFrames && near) { this.free(f); f.leash = 0; } break;
      case 'dead': f.vx *= .92; f.vz *= .92; if (this.mode === 'war' && f.t >= R.rebirth && this.over < 0) { this.place(f); f.hp = R.hp; f.div = R.divinity; f.safe = R.rebirthSafe; f.by.fill(0); this.say('rebirth', f); } break;
      default: if (m) this.act(f, n, m);
    }
    if (f.god === 'Cthulhu' && f.ruleT && !--f.ruleT) f.rule = 0;
    if (f.god === 'Ithaqua') { f.ruleT = near && f.act !== 'dash' ? f.ruleT + 1 : 0; if (f.ruleT > R.galeDrop) f.rule = 0; }
    f.slow = Math.max(0, f.slow - 1);
  }
  private free(f: Fighter) { this.start(f, f.y > 0 ? 'air' : 'idle'); if (f.y <= 0) this.ground(f); }
  private ground(f: Fighter) { const g = GODS[f.god]; f.jumps = g.jumps; f.airs = 0; f.skips = g.dash.free ?? 0; }
  /** What a free god does with the button just pressed. */
  private choose(f: Fighter, n: Input): boolean {
    if (this.over >= 0 || this.wait) return false; const ground = f.y <= 0;
    if (f.buf & B.wrath && f.worship >= 100) { this.want(f, B.wrath); f.worship = 0; f.vx = f.vz = 0; this.look(f); this.omen = R.omen; this.omenBy = f.i; this.ev.push({ k: 'omen', i: f.i }); return true; }
    // a special asked for while they are still falling to the slam waits for the bounce, so it never spoils it
    const q = this.fs[f.target]; if (f.buf & (B.m1 | B.m2 | B.m3) && q?.act === 'fly' && q.spent & 4 && q.lastBy === f.i) { f.bufT = 10; return false; }
    for (const [b, id] of [[B.m1, 'm1'], [B.m2, 'm2'], [B.m3, 'm3']] as const) if (this.want(f, b)) { if (!this.pay(f, GODS[f.god].moves[id].cost!)) continue; if (f.god === 'Nyarlathotep' && f.rule < 3) { f.rule++; this.say('rule', f); } this.look(f); this.start(f, id); return true; }
    if (this.want(f, B.aegis)) { if (f.thirst >= 100) this.say('empty', f); else { this.look(f); this.start(f, 'aegis'); return true; } }
    if (ground && this.want(f, B.grab)) { this.look(f); this.start(f, 'grab'); return true; }
    if (this.want(f, B.dash)) { const free = !ground && f.skips > 0; if (free) f.skips--; if (free || this.pay(f, GODS[f.god].dash.cost)) { if (f.god === 'Ithaqua' && !ground) f.airs = 0; if (len(n.x, n.z) > .2) this.face(f, n.x, n.z); else if (!ground && this.fs[f.target]) this.look(f); else if ((f.landed && this.move(f)) || (q && q.combo > 0 && q.lastBy === f.i && (q.act === 'fly' || q.act === 'hurt'))) this.look(f); /* out of a blow that landed: after them */ else { f.fx = -f.fx; f.fz = -f.fz; } this.start(f, 'dash'); return true; } }
    if (f.jumps > 0 && this.want(f, B.jump)) { f.vy = ground ? R.jump : R.jump2; f.jumps--; if (f.god === 'Ithaqua') f.airs = 0; f.y = Math.max(f.y, .01); this.start(f, 'air'); this.say('jump', f); return true; }
    if (this.want(f, B.light)) { const air = GODS[f.god].air; if (!ground && f.airs >= air.length) return false; this.look(f); this.start(f, ground ? 'l1' : air[f.airs]); if (!ground) f.airs++; return true; }
    if (this.want(f, B.heavy)) { this.look(f); if (ground) { this.start(f, 'charge'); f.guts = 1; } else this.start(f, 'dive'); return true; }
    return false;
  }
  private act(f: Fighter, n: Input, m: Move) {
    const id = f.act as MoveId, air = id[0] === 'a', g = this.fs[f.target], t = f.t, k = GODS[f.god]; f.vx *= .8; f.vz *= .8;
    if (m.toss) return this.toss(f, m);
    if (m.feint && t < m.feint && f.buf & B.dash) { this.want(f, B.dash); this.start(f, 'idle'); f.t = 0; this.say('feint', f); return; }
    if (m.safe && t === Math.max(1, m.safe[0])) f.safe = m.safe[1] - m.safe[0];
    if (m.hold && t === m.hold[0] && f.held & B.m1 && f.pow < m.hold[1]) { f.pow++; f.t--; if (g) this.look(f, .3); return; }
    if (id === 'wrath' && g) this.look(f, .15);
    if (m.drink === t) { const heal = Math.round(35 + f.thirst * .9); f.hp = Math.min(R.hp, f.hp + heal); f.thirst = 0; f.plague = 0; this.rule('drink', f, f, heal); }
    if (m.back === t) { this.rule('back', f); const [x, z] = f.past.length > 2 ? f.past : [f.x, f.z]; f.x = x; f.z = z; f.y = 0; f.past = []; this.look(f); }
    if (m.walk && m.guard && t >= m.guard[0] && t <= m.guard[1] + 4) { if (g) this.look(f, .08); const d = g ? len(g.x - f.x, g.z - f.z) : 9, s = d > 1.5 ? m.walk : 0; f.vx = f.fx * s; f.vz = f.fz * s; }
    if (m.rush && m.through) { // straight through whoever is there and out the other side
      if (t === m.rush[0]) { if (g) this.look(f); const far = g ? len(g.x - f.x, g.z - f.z) + 2.4 : 5; f.go = Math.min(m.rush[2], far / ((m.rush[1] - m.rush[0] + 1) * DT)); }
      if (t >= m.rush[0] && t <= m.rush[1]) { f.vx = f.fx * f.go; f.vz = f.fz * f.go; if (f.y > 0) f.vy = 0; if (f.god === 'Poseidon' && t % 9 === 0) this.water(f.i, f.x, f.z); }
    } else if (m.rush && t >= m.rush[0] && t <= m.rush[1]) { // drawn towards the target, and never through it
      const d = g ? len(g.x - f.x, g.z - f.z) : 99; if (g && d < 6) this.look(f, .5); const s = d < 6 ? Math.min(m.rush[2], Math.max(0, d - 1.35) / DT * .4) : m.rush[2] * .45; f.vx = f.fx * s; f.vz = f.fz * s; if (air && g && d < 4) f.vy = clamp((g.y - f.y) * 9, -7, 7) + 1.2;
    } else if (air) f.vy = Math.max(f.vy, -3.5);
    if (id === 'dive') { if (t < 7) { f.vy = 2.5; if (g) this.look(f); } else if (f.y > 0) { f.vy = -24; let s = 7; if (f.god === 'Ithaqua' && g) { this.look(f, .4); s = Math.min(16, len(g.x - f.x, g.z - f.z) * 9); } f.vx = f.fx * s; f.vz = f.fz * s; } else if (t < 90) { f.t = 90; f.vx = f.vz = 0; this.say('land', f); } else if (t > 104) return this.free(f); if (f.y > 0) return; return; }
    if (m.leap && t === 8) { f.vy = m.leap; f.y = Math.max(f.y, .01); if (g) { const d = len(g.x - f.x, g.z - f.z); f.fx = d > .1 ? (g.x - f.x) / d : f.fx; f.fz = d > .1 ? (g.z - f.z) / d : f.fz; } }
    if (m.leap && t > 8 && t < 30 && g) { f.vx = clamp((g.x - f.x) * 4, -13, 13); f.vz = clamp((g.z - f.z) * 4, -13, 13); } if (m.leap && t >= 30 && f.y > 0) { f.vy = -32; if (t >= 39) f.t = 38; }
    if (m.behind === t && g) { const d = Math.max(.1, len(g.x - f.x, g.z - f.z)), bx = (g.x - f.x) / d, bz = (g.z - f.z) / d; if (d < 13) { const p = this.clampTo(g.x + bx * 1.4, g.z + bz * 1.4); f.x = p[0]; f.z = p[1]; f.y = g.y; this.look(f); } }
    if (m.carry && f.grip >= 0) { const v = this.fs[f.grip]; if (v.act !== 'fly' || t > 50) f.grip = -1; else { f.vy = t < 40 ? 11 : 0; f.vx = f.vz = 0; v.x = f.x + f.fx * .8; v.z = f.z + f.fz * .8; v.y = f.y + .3; v.vx = v.vz = 0; v.vy = 0; if (t === 48) { f.grip = -1; this.blow(f, v, { at: 0, r: 0, dmg: 85, stun: 44, kb: 5, lift: -26, w: .85, spike: true, sure: true }, 'm2'); } } }
    for (const c of m.cast ?? []) if (c.at === t && !(c.landed && !f.landed) && !(c.need && f.legion < c.need)) this.cast(f, c);
    if (f.god === 'Mars' && f.legion > 0 && f.t === t && (id === 'heavy' || id === 'smite' || (id === 'l4' && f.landed && f.legion >= R.legion.last)) && t === m.hits![0].at + 5) this.charge(f, id !== 'l4');
    if (id === 'smite' && f.landed && g && t > m.hits![0].at + 1 && this.want(f, B.dash)) { this.look(f); this.start(f, 'dash'); f.pow = 1; f.drag = R.chase.self; g.drag = R.chase.them; this.say('chase', f); return; }
    if (m.next && t >= m.next) { // going on: the next in the string, or, if the blow landed, anything at all
      const s = k.string.indexOf(id), a = k.air.indexOf(id);
      if (m.rise && f.landed && this.want(f, B.light | B.jump)) { f.y = Math.max(f.y, .01); f.vy = 11; f.jumps = k.jumps - 1; f.airs = 1; this.look(f); this.start(f, 'a1'); this.say('jump', f); return; }
      if (s >= 0 && s < k.string.length - 1 && this.want(f, B.light)) { this.aim(f, n, true); this.look(f); return this.start(f, k.string[s + 1]); }
      if (a >= 0 && a < k.air.length - 1 && f.y > 0 && this.want(f, B.light)) { this.look(f); f.airs = a + 2; return this.start(f, k.air[a + 1]); }
      if (s >= 0 && !f.landed && f.y <= 0 && this.want(f, B.grab)) { this.look(f); return this.start(f, 'grab'); } // they are blocking
      if (f.landed) {
        if (s >= 0 && this.want(f, B.heavy)) { this.look(f); return this.start(f, 'launch'); }
        if (id === 'launch' && this.want(f, B.jump) && g) { f.y = Math.max(f.y, .01); f.vy = 13.5; f.jumps = k.jumps - 1; f.airs = 0; this.start(f, 'air'); this.say('jump', f); return; }
        if (f.buf & (B.dash | B.m1 | B.m2 | B.m3 | B.wrath) && this.choose(f, n)) return;
      }
    }
    if (t >= m.total) { f.grip = -1; if (id === 'wrath') f.worship = Math.max(f.worship, R.superBack); this.free(f); }
  }
  /** The dash after a charged Heavy: free, in slow motion, and it always gets there. */
  private chaseDown(f: Fighter, n: Input, d: Dash) {
    const g = this.fs[f.target]; f.vy = 0; if (!g) return this.free(f); const far = len(g.x - f.x, g.z - f.z), left = Math.max(1, R.chase.frames - f.t); this.look(f);
    if (d.kind === 'surf' && f.t % 5 === 1) this.water(f.i, f.x, f.z);
    if (d.kind === 'step' || d.kind === 'door') { f.vx = f.vz = 0; if (f.t === 6 && far > 1.3) { const p = this.clampTo(g.x - f.fx * 1.3, g.z - f.fz * 1.3); f.x = p[0]; f.z = p[1]; } } else { const s = clamp((far - 1.25) / (left * DT), 0, 48); f.vx = f.fx * s; f.vz = f.fz * s; }
    if (f.t >= 6 && far < 1.7 && f.buf & ~(B.dash | B.swap)) { this.free(f); this.look(f); this.choose(f, n); } else if (f.t >= R.chase.frames) this.free(f);
  }
  /** Once a round: out of the combo, everybody thrown back, and both start again from the same distance. */
  private breakOut(f: Fighter) {
    f.breaker--; this.start(f, 'blink'); f.safe = R.breakSafe; f.stun = f.combo = f.spent = f.late = f.leash = f.drag = 0; f.vx = f.vz = 0; f.vy = Math.min(0, f.vy); f.stop = 8; f.buf = 0; this.say('blink', f);
    for (const g of this.fs) { if (!this.foe(f, g) || len(g.x - f.x, g.z - f.z) > 6) continue; let x = g.x - f.x, z = g.z - f.z; const d = len(x, z); if (d < .1) { x = -f.fx; z = -f.fz; } else { x /= d; z /= d; } g.grip = -1; g.drag = 0; g.safe = Math.max(g.safe, R.breakFrames); this.start(g, 'air'); g.buf = 0; g.y = Math.max(g.y, .02); g.vy = 5.5; g.vx = x * R.breakPush; g.vz = z * R.breakPush; g.stop = 8; }
    for (const e of this.ents) { const s = SHOTS[e.k]; if (this.fs[e.o].team === f.team || !s.hit || s.trap || s.hard || e.k === 'gate') continue; this.ev.push({ k: 'end', id: e.id, s: e.k, o: e.o, x: e.x, z: e.z, hitting: false }); e.t = 1e6; } this.ents = this.ents.filter((e) => e.t < 1e6);
  }
  /** Ten ways of putting somebody down again. */
  private toss(f: Fighter, m: Move) {
    const { path, hit } = m.toss!, v = this.fs[f.grip], t = f.t; f.vx = f.vz = 0; if (t > hit.at) { if (t >= m.total) this.free(f); return; } if (!v || v.act !== 'held') { f.grip = -1; return this.free(f); }
    let a = path[0]; let b = a; for (const p of path) { b = p; if (p[0] >= t) break; a = p; } const u = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0]), 0, 1) : 1, d = a[1] + (b[1] - a[1]) * u, y = a[2] + (b[2] - a[2]) * u, p = this.clampTo(f.x + f.fx * d, f.z + f.fz * d); v.x += (p[0] - v.x) * .5; v.z += (p[1] - v.z) * .5; v.y += (y - v.y) * .6; this.face(v, f.x - v.x, f.z - v.z);
    if (t < hit.at) return; f.grip = -1; if (!this.blow(f, v, { ...hit, sure: true }, 'throw')) return; v.slip = R.slip;
    if (f.god === 'Cthulhu') this.dread(f, 20); else if (f.god === 'Nyarlathotep') { if (f.rule < 3) { f.rule++; this.say('rule', f); } } else if (f.god === 'Hastur') { v.markT = Math.min(v.markT, R.letterFade - R.letterGap); this.write(f, v); } else if (f.god === 'Zeus') { this.store(f, v); this.store(f, v); } else if (f.god === 'Poseidon') this.water(f.i, v.x, v.z); else if (f.god === 'Mars') { f.legion = Math.min(GODS.Mars.rule.full, f.legion + 2); this.rule('raise', f, f, f.legion); } else if (f.god === 'Janus') { f.face = 1 - f.face; this.rule('face', f, f, f.face); }
    else if (f.god === 'Anubis') v.dealt += 60; else if (f.god === 'Sekhmet') f.hp = Math.min(R.hp, f.hp + 30); else if (v.act === ('fly' as Act)) { this.start(f, 'air'); f.y = .01; f.vy = 13.6; f.jumps = GODS[f.god].jumps - 1; f.airs = 0; f.rule = Math.min(5, f.rule + 1); this.say('jump', f); }
  }
  private clampTo(x: number, z: number): [number, number] { const d = len(x, z), M = R.arena - R.body; return d > M ? [x / d * M, z / d * M] : [x, z]; }

  private cast(f: Fighter, c: Cast) {
    const put = (x: number, z: number) => { const s = SHOTS[c.k], [px, pz] = this.clampTo(x, z), v = s.speed ?? 0; let dx = f.fx, dz = f.fz; if (c.side && g) { const d = len(g.x - px, g.z - pz); if (d > 1.5) { dx = (g.x - px) / d; dz = (g.z - pz) / d; } } if (c.turn) { const a = dx * c.turn[0] - dz * c.turn[1]; dz = dx * c.turn[1] + dz * c.turn[0]; dx = a; }
      if (c.k === 'sign') { const mine = this.ents.filter((e) => e.k === 'sign' && e.o === f.i); if (mine.length >= 3) mine[0].t = SHOTS.sign.life; }
      if (c.k === 'gate') { const mine = this.ents.filter((e) => e.k === 'gate' && e.o === f.i); if (mine.length >= 2) for (const e of mine) e.t = SHOTS.gate.life; }
      const m = (1 + .7 * f.pow / 45) * (this.wet(f) ? R.tide.force : 1) * (c.k === 'echo' ? clamp(.78 + this.log.reduce((a, d, i) => a + (i % 2 && this.tick - this.log[i - 1] < 600 ? d : 0), 0) / 1100, .78, 1.3) : 1); this.add(c.k, f.i, px, pz, dx * v, dz * v, m); };
    const foes = this.fs.filter((g) => this.foe(f, g)), g = this.fs[f.target];
    if (c.back) { put(f.x - f.fx * 13, f.z - f.fz * 13); return; }
    if (c.on === 'all') for (const q of foes) put(q.x + q.vx * .3, q.z + q.vz * .3);
    else if (c.on === 'target') { if (g) put(g.x + g.vx * .22, g.z + g.vz * .22); else put(f.x + f.fx * 4, f.z + f.fz * 4); }
    else if (c.on === 'near') { const q = foes[Math.floor(this.rnd() * foes.length)] ?? f, w = c.k === 'tide' ? 0 : c.k === 'echo' ? 3 : 7; put(q.x + (this.rnd() - .5) * w, q.z + (this.rnd() - .5) * w); }
    else { const t = c.turn ?? [1, 0], x = f.fx * t[0] - f.fz * t[1], z = f.fx * t[1] + f.fz * t[0]; put(f.x + x * (c.f ?? 0) - z * (c.side ?? 0), f.z + z * (c.f ?? 0) + x * (c.side ?? 0)); }
  }

  private glide(f: Fighter) {
    const floats = f.act === 'dash' || f.act === 'held' || f.grip >= 0;
    if (f.y > 0 || f.vy > 0) { if (!floats) f.vy -= R.gravity * DT * (f.act === 'fly' && f.spent & 2 && !f.late ? R.slamFloat : 1) * (f.vy > 0 ? 1 : f.act === 'fly' ? R.fall[1] : R.fall[0]); f.y += f.vy * DT; if (f.y <= 0) { f.y = 0; if (f.act !== 'fly' && f.act !== 'air') f.vy = 0; } } else f.vy = Math.min(0, f.vy);
    f.x += f.vx * DT; f.z += f.vz * DT; const d = len(f.x, f.z), M = R.arena - R.body;
    if (d > M) { const nx = f.x / d, nz = f.z / d, out = f.vx * nx + f.vz * nz; f.x = nx * M; f.z = nz * M;
      if (f.act === 'fly' && out > 7 && !f.walled) { f.walled = true; f.vx -= 1.5 * out * nx; f.vz -= 1.5 * out * nz; f.vy = 6; f.stun = Math.max(f.stun, 34); f.t = 0; f.stop = 10; this.hurt(f, R.wallHurt, f.lastBy); this.say('wall', f); } else { f.vx -= out * nx; f.vz -= out * nz; } }
  }
  /** Gods do not stand inside each other. */
  private crowd() { const on = this.fs.filter((f) => f.act !== 'dead' && f.act !== 'dash' && f.act !== 'blink' && f.act !== 'held' && f.grip < 0 && !f.go); for (const a of on) for (const b of on) { if (a.i >= b.i || Math.abs(a.y - b.y) > 1.6) continue; let x = b.x - a.x, z = b.z - a.z, d = len(x, z); const M = R.body * 2; if (d >= M) continue; if (d < .001) { x = 1; z = 0; d = 1; } const p = (M - d) / 2 / d; a.x -= x * p; a.z -= z * p; b.x += x * p; b.z += z * p; } }

  private strike(f: Fighter) {
    const m = this.move(f); if (!m?.hits) return; const wide = this.wet(f) && f.act !== 'wrath' ? REACH : 1; m.hits.forEach((h, n) => {
      if (f.t < h.at || f.t >= h.at + (h.len ?? 3)) return; if (h.again && f.t === h.at && !(f.pow & (1 << n))) { f.pow |= 1 << n; f.struck = 0; } if (f.act === 'dive' && f.t > 60 && f.t !== 90) return; const x = f.x + f.fx * (h.f ?? 0), z = f.z + f.fz * (h.f ?? 0), y = f.y + (h.up ?? 1);
      for (const v of this.fs) { if (!this.foe(f, v) || f.struck & (1 << v.i)) continue; const dy = Math.max(0, Math.abs(v.y + 1 - y) - 1); if ((v.x - x) ** 2 + (v.z - z) ** 2 + dy * dy > (h.r * wide + R.body + (h.scene && v.combo ? R.superCatch : 0)) ** 2) continue; f.struck |= 1 << v.i; f.missed = false; if (this.blow(f, v, h, f.act as MoveId)) { if (this.scene) return; f.landed = true; if (m.carry) { f.grip = v.i; f.t = 23; v.act = 'fly'; v.t = 0; v.y = Math.max(v.y, .05); } if (m.calls) this.call(f, v, m.calls === 'all'); if (m.bounce) { this.start(f, 'air'); f.vy = 11.5; f.jumps = Math.max(1, f.jumps); f.airs = 0; f.skips = Math.max(1, f.skips); this.say('bounce', f); } } }
    });
  }
  /** The legion strikes over his shoulder, a moment after him. With all twelve, a Heavy sends every one: they throw the enemy up, and most of them are spent. */
  private charge(f: Fighter, big: boolean) {
    const L = R.legion, all = big && f.legion >= L.max, r = all ? L.r + .8 : L.r, x = f.x + f.fx * L.f, z = f.z + f.fz * L.f; this.rule('legion', f, f, f.legion); let hit = false;
    for (const v of this.fs) if (this.foe(f, v) && len(v.x - x, v.z - z) < r + R.body && v.y < 3) hit = this.blow(f, v, all ? { at: 0, r: 0, dmg: L.allDmg, stun: 54, kb: 1.5, lift: 11.5, w: .95 } : { at: 0, r: 0, dmg: L.dmg * f.legion, stun: 34, kb: 9, lift: 5, w: .45 + .03 * f.legion }, 'heavy') || hit;
    if (all && hit) f.legion = L.left;
  }
  /** What the attacker's own rule does to a blow. */
  private force(a: Fighter, v: Fighter, m: MoveId, e?: Ent) {
    let k = GODS[a.god].might * (e ? e.m : 1); if (a.god === 'Anubis') k *= 1 + R.heart.most * Math.min(1, v.dealt / R.heart.full); if (a.god === 'Sekhmet') k *= 1 + R.thirst.force * a.thirst / 100;
    if (a.god === 'Janus' && a.face && ENDS.has(m)) k *= R.faces.late; if (!e && this.wet(a)) k *= R.tide.force; return k;
  }
  /** What follows a blow that landed. */
  private after(a: Fighter, v: Fighter, m: MoveId, e?: Ent) {
    if (a.god === 'Zeus' && !e) { if (LIGHT.has(m)) this.store(a, v); }
    if (a.god === 'Mars' && !e && a.legion < R.legion.max) { a.legion++; this.rule('raise', a, a, a.legion); }
    if (a.god === 'Poseidon' && !e && v.y < 2) this.water(a.i, v.x, v.z);
    if (a.god === 'Sekhmet' && m !== 'wrath') { const was = a.thirst; a.thirst = Math.min(100, a.thirst + R.thirst.hit * (e ? .45 : 1)); a.thirstT = R.thirst.hold; if (was < 100 && a.thirst >= 100) this.rule('thirst', a); }
    if (e && SHOTS[e.k].plague && v.act !== 'dead') { v.plague = Math.min(720, v.plague + SHOTS[e.k].plague!); v.plagueBy = a.i; }
  }
  private store(a: Fighter, v: Fighter) { v.volt = v.voltBy === a.i ? Math.min(R.static.max, v.volt + 1) : 1; v.voltBy = a.i; v.voltT = R.static.last; this.rule('charge', a, v, v.volt); }
  /** Lightning leaves everybody it was stored in, and jumps to whoever is near. Gives back what it adds to the blow. */
  private spark(a: Fighter, v: Fighter) { const S = R.static, n = v.volt; v.volt = 0; v.voltT = 0; this.rule('static', a, v, n); for (const g of this.fs) if (g !== v && this.foe(a, g) && !g.safe && len(g.x - v.x, g.z - v.z) < S.jump) { this.rule('static', a, g, n); this.blow(a, g, { at: 0, r: 0, dmg: n * S.dmg * S.share + 20, stun: 26, kb: 4, w: .5 }, 'm3'); } return n * S.dmg; }
  /** Shield wall and slammed door only cover the front. */
  private walled(v: Fighter, x: number, z: number) { const m = this.move(v), up = m?.guard ? v.t >= m.guard[0] && v.t <= m.guard[1] : v.act === 'dash' && GODS[v.god].dash.kind === 'shield' && v.t < 16; return up && (x - v.x) * v.fx + (z - v.z) * v.fz > 0; }
  /** A double steps out on the far side of whoever was hit. */
  private call(f: Fighter, v: Fighter, all: boolean) {
    const n = all ? f.rule : Math.min(1, f.rule); f.rule -= n; for (let i = 0; i < n; i++) { let x = v.x - f.x, z = v.z - f.z; const d = Math.max(.1, len(x, z)); x /= d; z /= d; { const c = [.5, -.5, .1][i], q = [.866, .866, -.995][i], a = x * c - z * q; z = x * q + z * c; x = a; }
      const p = this.clampTo(v.x + v.vx * .16 + x * 1.3, v.z + v.vz * .16 + z * 1.3), e: Ent = { id: this.ids++, k: 'double', o: f.i, x: p[0], y: v.y, z: p[1], vx: -x, vz: -z, r: SHOTS.double.r, t: -i * 9, hit: this.fs.map(() => -999), m: 1 }; this.ents.push(e); this.ev.push({ k: 'shot', id: e.id, s: 'double', o: f.i, x: e.x, z: e.z }); }
  }
  /** Hastur: another letter. */
  private write(a: Fighter, v: Fighter) { if (v.mark > R.letters || (v.mark && v.markT > R.letterFade - R.letterGap)) return; v.mark = v.markBy === a.i ? v.mark + 1 : 1; v.markBy = a.i; v.markT = R.letterFade; if (v.mark >= R.letters) { v.mark = R.letters + 1; v.said = R.spoken; } this.say('letter', v); }
  /** Letters fade one by one. A finished Name is spoken: it can still be escaped, by not being there. */
  private names() {
    for (const v of this.fs) { if (!v.mark) continue; const a = this.fs[v.markBy]; if (v.act === 'dead') { v.mark = v.said = 0; continue; } if (v.mark <= R.letters) { if (!--v.markT) { v.mark--; v.markT = 90; } continue; } if (--v.said > 0) continue; v.mark = 0; this.say('spoken', v);
      this.blow(a, v, { at: 0, r: 0, dmg: 112, stun: 58, kb: 2, lift: 11, w: .95, sure: true }, 'wrath'); for (const e of this.ents) if (e.k === 'sign' && e.o === a.i) { for (const q of this.fs) if (this.foe(a, q) && q !== v && len(q.x - e.x, q.z - e.z) < 3) this.blow(a, q, { at: 0, ...SHOTS.sign.hit! }, 'm2', e); this.ev.push({ k: 'end', id: e.id, s: 'sign', o: a.i, x: e.x, z: e.z, hitting: true }); e.t = 1e6; } }
    this.ents = this.ents.filter((e) => e.t < 1e6);
  }
  /** One blow meets one god. True if it hurt. */
  private blow(a: Fighter, v: Fighter, h: Hit, m: MoveId, e?: Ent): boolean {
    if (v.act === 'dead' || this.wait || this.over >= 0) return false;
    if (v.safe > 0) { if (v.act === 'dash' && v.t <= R.perfect) { v.div = Math.min(R.divinity, v.div + R.dash); this.praise(v, 6); this.say('dodge', v); } return false; }
    if (h.seize) { if (v.y > .5 || v.slip || ['hurt', 'fly', 'down', 'stagger', 'blink', 'held', 'throw', 'wrath'].includes(v.act)) return false; this.start(a, 'throw'); a.grip = v.i; this.start(v, 'held'); v.lastBy = a.i; v.grip = -1; v.combo = 0; v.spent = 0; v.late = 0; v.stun = 0; v.buf = 0; a.stop = v.stop = 5; this.ev.push({ k: 'grab', a: a.i, v: v.i }); return true; }
    // a block is free, and holds off everything but a Wrath, a Smite and a pair of hands
    if ((v.act === 'guard' || (v.act === 'aegis' && v.t > R.aegisFor && v.held & B.aegis)) && !h.sure && h.stun) {
      if (h.breaks) this.ev.push({ k: 'broken', a: a.i, v: v.i });
      else { const cx = e ? e.x : a.x, cz = e ? e.z : a.z, d = Math.max(.1, len(v.x - cx, v.z - cz)), s = Math.min(9, 1.5 + h.kb * .6) / GODS[v.god].weight; v.vx = (v.x - cx) / d * s; v.vz = (v.z - cz) / d * s; v.stun = Math.round(5 + 9 * h.w); const stop = Math.round(4 + 6 * h.w); v.stop = Math.max(v.stop, stop); if (!e) a.stop = Math.max(a.stop, stop); this.praise(v, 1.5); this.ev.push({ k: 'block', a: a.i, v: v.i, w: h.w }); return false; }
    }
    if (!h.sure && !h.breaks && this.walled(v, e ? e.x - e.vx * .1 : a.x, e ? e.z - e.vz * .1 : a.z)) {
      const door = v.god === 'Janus'; this.praise(v, 5); v.div = Math.min(R.divinity, v.div + 8); this.rule(door ? 'door' : 'guard', v, a); if (e) return false; a.stop = v.stop = 5;
      if (door && !a.safe) { this.start(a, 'fly'); a.stun = 34; a.vx = -a.fx * 9; a.vz = -a.fz * 9; a.vy = 7; a.y = Math.max(a.y, .02); a.lastBy = v.i; a.leash = 0; const hurt = Math.round(h.dmg * .9); this.ev.push({ k: 'hit', a: v.i, v: a.i, x: a.x, y: a.y + 1.1, z: a.z, w: .6, dmg: hurt, m: 'm3', combo: 1 }); this.hurt(a, hurt, v.i); } else { a.vx = -a.fx * 9; a.vz = -a.fz * 9; } return false;
    }
    if (v.act === 'aegis' && v.t > R.aegisFrom && v.t <= R.aegisFrom + R.aegisFor && !h.sure) {
      if (!h.breaks) { v.div = Math.min(R.divinity, v.div + R.parryPays); this.praise(v, 10); v.act = 'idle'; v.t = 0; v.safe = 10; this.face(v, a.x - v.x, a.z - v.z); this.ev.push({ k: 'parry', a: a.i, v: v.i }); if (!e) { this.start(a, 'stagger'); a.stun = R.stagger; a.leash = 0; a.grip = -1; a.stop = v.stop = 14; a.vx = -a.fx * 5; a.vz = -a.fz * 5; } return false; }
      this.ev.push({ k: 'broken', a: a.i, v: v.i });
    }
    if (v.act !== 'hurt' && v.act !== 'fly' && v.act !== 'stagger') v.leash = v.combo = v.spent = v.late = 0; // they could have done something: a new combo
    if (v.leash > (h.sure || h.scene ? R.leashWrath : R.leash)) { v.leash = 0; v.combo = 0; v.spent = 0; v.late = 0; v.safe = R.burstSafe; this.start(v, v.y > 0 ? 'air' : 'idle'); v.vx = v.vz = 0; for (const g of this.fs) if (this.foe(v, g) && len(g.x - v.x, g.z - v.z) < 3 && !g.safe) { const d = Math.max(.1, len(g.x - v.x, g.z - v.z)); g.vx = (g.x - v.x) / d * 13; g.vz = (g.z - v.z) / d * 13; } this.say('burst', v); return false; }
    if (h.scene) { this.begin(a, v); return true; }
    const old = !h.sure && (e ? !!e.stale : a.stale), small = h.stun === 0, fall = m === 'wrath' ? Math.max(.35, 1 - .05 * v.combo) : Math.max(R.leastDmg, 1 - R.lessDmg * Math.max(0, v.combo - (v.spent & bit('smite') ? R.smiteFull : 0))), same = a.last.includes(m), high = a.god === 'Ithaqua' && !e && a.y > .3, zap = a.god === 'Zeus' && v.volt > 0 && v.voltBy === a.i && (m === 'heavy' || m === 'smite' || (m === 'm1' && !!e)) ? this.spark(a, v) : 0; let dmg = Math.round((h.dmg * this.force(a, v, m, e) + zap) * fall * (old ? R.staleDmg : 1) * (high ? 1 + R.gale * a.rule : 1) * (this.mode === 'duel' ? 1.15 : 1));
    if (!e || !SHOTS[e.k].every) { a.last.push(m); if (a.last.length > 3) a.last.shift(); }
    if (m !== 'wrath') this.praise(a, dmg * R.praise * (same ? .5 : 1));
    if (high) { if (a.rule < 5) { a.rule++; if (a.rule === 5) this.say('rule', a); } else if (h.spike) { a.rule = 0; const q: Ent = { id: this.ids++, k: 'spikes', o: a.i, x: v.x, y: 0, z: v.z, vx: 0, vz: 0, r: SHOTS.spikes.r, t: -6, hit: this.fs.map(() => -999), m: 1 }; this.ents.push(q); this.ev.push({ k: 'shot', id: q.id, s: 'spikes', o: a.i, x: q.x, z: q.z }); } }
    if (a.god === 'Hastur' && h.w >= .28 && m !== 'wrath') this.write(a, v); this.dread(a, dmg * R.dreadDealt); this.dread(v, dmg * R.dreadTaken);
    // some things do not stop for a light blow: a charge, once; Cthulhu awake; a body already behind its own fist
    const now = this.move(v), held = !h.sure && !h.breaks && v.hp > dmg && !v.combo && ((v.act === 'charge' && h.w < .5 && v.guts > 0) || (v.ruleT > 0 && v.god === 'Cthulhu' && h.w < .6) || (!!now?.armor && v.t >= now.armor[0] && v.t < now.armor[1] && h.w < .5)); if (held && v.act === 'charge') v.guts--;
    if (v.god === 'Mars' && v.legion > 0 && !small && m !== 'wrath') { dmg = Math.round(dmg * R.legion.shield); v.legion = Math.max(0, v.legion - R.legion.cost); this.rule('fall', v, v, v.legion); }
    const counter = !e && !held && !small && !v.combo && !!now?.hits?.length && v.act !== 'throw' && v.t <= now.hits.at(-1)!.at; v.lastBy = a.i; this.hurt(v, dmg, a.i); this.ev.push({ k: 'hit', a: a.i, v: v.i, x: v.x, y: v.y + 1.1, z: v.z, w: h.w, dmg, m, ent: e?.k, combo: small ? Math.max(1, v.combo) : v.combo + 1, held: held || undefined, counter: counter || undefined }); this.after(a, v, m, e); if (v.act === ('dead' as Act) || small) return true; if (held) { const stop = Math.round(4 + 6 * h.w); v.stop = Math.max(v.stop, stop); if (!e) a.stop = Math.max(a.stop, stop); return true; }
    const wt = GODS[v.god].weight, cx = e ? e.x : a.x, cz = e ? e.z : a.z; let dx = v.x - cx, dz = v.z - cz, d = len(dx, dz); if (d < .3) { dx = a.fx; dz = a.fz; d = 1; } if (e && SHOTS[e.k].speed && !SHOTS[e.k].home) { dx = e.vx; dz = e.vz; d = Math.max(.01, len(dx, dz)); }
    const again = (h.lift ?? 0) > 12 && !h.sure && !!(v.spent & 1), tired = h.sure ? 1 : (old ? R.stale : 1) * Math.max(.3, 1 - R.tire * v.late), kb = again ? R.spentKb : h.kb * (old ? 1.6 : 1), lift = again ? R.spentLift : (h.lift ?? 0) > 0 ? h.lift! * Math.max(.5, tired) : h.lift ?? 0, fly = lift > 7 || h.spike || v.y > .05 || (lift > 0 && kb > 8), s = (h.pull ? -Math.min(kb, len(v.x - a.x, v.z - a.z) * 4) : kb) / wt; if (lift > 12) v.spent |= 1; v.spent |= bit(m); if (m === 'smite' && !e) { a.div = Math.min(R.divinity, a.div + R.smitePays); v.leash -= R.smiteLeash; } if (v.spent & 2) v.late++; v.spent = h.spike && !(v.spent & 2) ? v.spent | 4 : v.spent & ~4; v.combo++; v.grip = -1; v.drag = 0;
    this.start(v, fly ? 'fly' : 'hurt'); v.stun = Math.round(h.stun * tired) + (counter ? R.counter : 0); const k = fly ? 1 : 1.5; v.vx = dx / d * s * k; v.vz = dz / d * s * k; if (fly) { v.vy = h.spike && v.y < .4 ? 7 : lift || 4; v.y = Math.max(v.y, .02); } if (!h.pull) this.face(v, -dx, -dz);
    const many = (this.move(a)?.hits?.length ?? 1) > 2, stop = (counter ? 4 : 0) + Math.min(17, Math.round(e ? 3 + 7 * h.w : many ? 3 + 9 * h.w : 5 + 10 * h.w)); v.stop = Math.max(v.stop, stop); if (!e) a.stop = Math.max(a.stop, stop); return true;
  }
  /** A Super has landed. From here on nobody can do anything about it: the world stops, and the two of them are somewhere else until it is over. */
  private begin(a: Fighter, v: Fighter) {
    const S = GODS[a.god].moves.wrath.scene!, dmg = Math.round(S.dmg * this.force(a, v, 'wrath') * Math.max(R.superLeast, 1 - R.superLess * v.combo) * (this.mode === 'duel' ? 1.15 : 1));
    for (const f of this.fs) if (f !== a && (f.grip === v.i || f === v)) f.grip = -1; this.start(v, 'hurt'); v.stun = 0; v.lastBy = a.i; v.volt = v.voltT = 0; a.stop = v.stop = a.drag = v.drag = 0; a.vx = a.vy = a.vz = v.vx = v.vy = v.vz = 0; a.landed = true;
    this.scene = { a: a.i, v: v.i, t: 0, dmg, done: 0, last: false }; this.ev.push({ k: 'scene', a: a.i, v: v.i }); this.dread(v, dmg * R.dreadTaken);
  }
  /** One frame of it. The blows come when data.ts says; whoever would die of them dies when it ends. */
  private film(c: Scene) {
    const a = this.fs[c.a], v = this.fs[c.v], S = GODS[a.god].moves.wrath.scene!, n = S.hits.length, all = S.hits.reduce((x, h) => x + h[1], 0); c.t++;
    S.hits.forEach(([at, part], i) => { if (at !== c.t) return; const dmg = i === n - 1 ? c.dmg - c.done : Math.round(c.dmg * part / all), real = Math.min(dmg, v.hp - 1); c.done += dmg; if (dmg > real) c.last = true; v.combo++; if (real > 0) this.hurt(v, real, a.i); this.ev.push({ k: 'hit', a: a.i, v: v.i, x: v.x, y: v.y + 1.1, z: v.z, w: i === n - 1 ? 1 : .55, dmg, m: 'wrath', combo: v.combo, scene: true }); });
    if (c.t < S.total) return;
    // back in the arena: they are thrown clear, nobody can touch either for a moment, and both start again
    this.scene = null; a.y = a.vy = 0; const [x, z] = this.clampTo(a.x + a.fx * 1.5, a.z + a.fz * 1.5); v.x = x; v.z = z; v.y = .5; this.free(a); a.buf = 0; a.safe = Math.max(a.safe, 20);
    this.start(v, 'fly'); this.face(v, -a.fx, -a.fz); v.stun = 40; v.safe = R.superSafe; v.vx = a.fx * 9; v.vz = a.fz * 9; v.vy = 7; v.walled = true; v.leash = v.combo = v.spent = v.late = 0; v.buf = 0; this.ev.push({ k: 'cut', a: a.i, v: v.i }); if (c.last) this.hurt(v, 1, a.i);
  }
  private dread(f: Fighter, n: number) { if (f.god !== 'Cthulhu' || f.ruleT) return; f.rule = Math.min(100, f.rule + n); if (f.rule >= 100 && f.act !== 'dead') { f.ruleT = R.awake; this.say('rule', f); } }
  private praise(f: Fighter, n: number) { f.worship = Math.min(100, f.worship + n); }
  private hurt(v: Fighter, dmg: number, by: number) {
    if (by >= 0 && by !== v.i) { if (this.tick - v.byAt[by] > R.credit) v.by[by] = 0; v.by[by] += dmg; v.byAt[by] = this.tick; this.fs[by].dealt += dmg; this.log.push(this.tick, dmg); if (this.log.length > 160) this.log.splice(0, 2); } v.hp -= dmg; if (this.mode === 'practice') v.hp = Math.max(1, v.hp); if (v.hp > 0) { this.praise(v, dmg * R.pity); return; } v.hp = 0;
    let best = by, top = -1; v.by.forEach((n, i) => { if (this.tick - v.byAt[i] <= R.credit && n > top) { top = n; best = i; } }); this.start(v, 'dead'); v.vy = Math.max(v.vy, 5); v.y = Math.max(v.y, .02); v.stop = 20; if (best >= 0) { this.fs[best].souls++; this.fs[best].thirst = 0; } this.ev.push({ k: 'ko', i: v.i, by: best });
    if (this.mode === 'duel') { const w = this.fs.find((f) => f.i !== v.i)!; if (w.souls >= 2) { this.over = w.i; this.ev.push({ k: 'over', by: w.i }); } else { this.wait = 170; this.ev.push({ k: 'round', by: w.i }); } }
  }
  /** Practice: both back to the middle, face to face, everything full and nothing left lying about. */
  drill(apart = 2.2, worship = 0) { this.ents = []; this.omen = 0; this.scene = null; this.fs.forEach((f, i) => { this.place(f); f.x = (i % 2 ? .5 : -.5) * apart; f.z = 0; f.fx = i % 2 ? -1 : 1; f.fz = 0; f.hp = R.hp; f.div = R.divinity; f.worship = i ? 0 : worship; f.rule = 0; f.safe = 0; f.buf = 0; f.last = []; }); }
  /** The next round of a duel. Worship carries over. */
  private fresh() { this.round++; this.ents = []; for (const f of this.fs) { this.place(f); f.hp = R.hp; f.div = R.divinity; f.safe = 0; f.buf = 0; f.by.fill(0); } }

  private loose() {
    for (const e of this.ents) {
      const s = SHOTS[e.k], o = this.fs[e.o]; e.t++; if (e.t < 0) continue; const arm = s.arm ?? 0; if (e.t === arm && !s.trap) this.ev.push({ k: 'go', id: e.id, s: e.k, o: e.o, x: e.x, z: e.z }); if (s.arm && s.home && e.t < arm - 14) this.chase(e, s.speed!, s.home); if (e.t < arm) continue; if (e.k === 'gate') this.door(e); if (e.k === 'breaker' && e.t % 11 === 2) this.water(e.o, e.x, e.z); if (e.k === 'fissure' && e.t % 13 === 6) this.water(e.o, e.x, e.z); if (s.grow) e.r += s.grow;
      if (s.follow) { e.x = o.x; e.z = o.z; if (o.act === 'dead') e.t = s.life; }
      if (s.speed && !(s.arm && s.home && s.arm > 40)) { this.chase(e, s.speed, s.home ?? 0); if (len(e.x, e.z) > R.arena + (e.k === 'march' ? 4 : 1) && e.t > 12) e.t = s.life; }
      let done = false; for (const v of this.fs) {
        if (!this.foe(o, v)) continue; const d = len(v.x - e.x, v.z - e.z);
        if (s.pull && d < s.pullR! && d > .5 && !v.safe && v.act !== 'dash') { const k = s.pull * DT * (1 - .5 * d / s.pullR!) * (v.act === 'idle' || v.act === 'air' ? .75 : 1); v.x += (e.x - v.x) / d * k; v.z += (e.z - v.z) / d * k; }
        if (d > e.r + R.body || v.y > (s.tall ?? 3)) continue; if (s.slow) { v.slow = 3; v.div = Math.max(0, v.div - (s.drain ?? 0)); }
        if (!s.hit || (s.every ? e.t - e.hit[v.i] < s.every : e.hit[v.i] > 0)) continue; if (s.trap && v.safe) continue; if (e.k === 'gate' && e.t > s.arm! + 6) continue; e.hit[v.i] = e.t;
        if (s.speed && !s.hard && !v.safe && v.god === 'Janus' && this.walled(v, e.x - e.vx * .1, e.z - e.vz * .1)) { this.rule('door', v, o); this.praise(v, 5); e.o = v.i; e.vx = -e.vx * 1.2; e.vz = -e.vz * 1.2; e.t = Math.min(e.t, 4); e.hit.fill(-999); break; } const was = v.act; if (this.blow(o, v, { at: 0, ...s.hit }, this.moveOf(e), e) ) done ||= !!s.trap || !!s.once || e.k === 'rag'; else if ((was === 'aegis' || (was === 'guard' && s.hit.stun) || (this.walled(v, e.x - e.vx * .1, e.z - e.vz * .1) && s.speed)) && !s.hard) done = true;
      }
      if (done || e.t >= s.life) { if (s.end && !done) for (const v of this.fs) if (this.foe(o, v) && len(v.x - e.x, v.z - e.z) < s.end.r + R.body && v.y < 4) this.blow(o, v, { at: 0, ...s.end }, this.moveOf(e), e); this.ev.push({ k: 'end', id: e.id, s: e.k, o: e.o, x: e.x, z: e.z, hitting: done }); e.t = 1e6; }
    }
    this.ents = this.ents.filter((e) => e.t < 1e6);
  }
  private chase(e: Ent, speed: number, home: number) {
    if (home) { const o = this.fs[e.o], g = this.fs.filter((q) => this.foe(o, q)).reduce<Fighter | null>((a, q) => (!a || len(q.x - e.x, q.z - e.z) < len(a.x - e.x, a.z - e.z) ? q : a), null); if (g) { const d = Math.max(.1, len(g.x - e.x, g.z - e.z)); e.vx += ((g.x - e.x) / d * speed - e.vx) * home; e.vz += ((g.z - e.z) / d * speed - e.vz) * home; } }
    e.x += e.vx * DT; e.z += e.vz * DT;
  }
  /** Anybody, and anything thrown, goes in one of Janus's doors and out of the other. */
  private door(e: Ent) {
    const q = this.ents.find((b) => b !== e && b.k === 'gate' && b.o === e.o && b.t > SHOTS.gate.arm! && b.t < SHOTS.gate.life); if (!q) return;
    for (const f of this.fs) { if (f.gated || f.act === 'dead' || f.act === 'blink' || f.grip >= 0 || f.y > 3 || e.t < SHOTS.gate.arm! + 10 || len(f.x - e.x, f.z - e.z) > .85) continue; const s = len(f.vx, f.vz); if (s < 1) continue; const [x, z] = this.clampTo(q.x + f.vx / s * .4, q.z + f.vz / s * .4); f.x = x; f.z = z; f.gated = 50; if (f.i === e.o && f.act !== 'fly' && f.act !== 'hurt') this.look(f); this.rule('gate', this.fs[e.o], f); }
    for (const b of this.ents) { if (b.via || !SHOTS[b.k].speed || SHOTS[b.k].hard || len(b.x - e.x, b.z - e.z) > 1.1) continue; b.via = true; b.x = q.x; b.z = q.z; const o = this.fs[b.o], g = this.fs[o.target]; if (g) { const d = Math.max(.1, len(g.x - b.x, g.z - b.z)), s = len(b.vx, b.vz); b.vx = (g.x - b.x) / d * s; b.vz = (g.z - b.z) / d * s; } }
  }
  private moveOf(e: Ent): MoveId { const m = GODS[this.fs[e.o].god].moves; return (['m1', 'm2', 'm3'] as const).find((k) => m[k].cast?.some((c) => c.k === e.k)) ?? 'wrath'; }
  /** One number for the whole state, to compare two fights. */
  check() { let h = 7; const add = (n: number) => { h = (Math.imul(h, 31) + Math.floor(n * 1000)) | 0; }; for (const f of this.fs) { add(f.x); add(f.y); add(f.z); add(f.hp); add(f.div); add(f.worship); add(f.t); add(f.legion); add(f.drag); add(f.breaker); add(f.thirst); add(f.volt); add(f.rule); add(f.mark); } for (const e of this.ents) { add(e.x); add(e.z); add(e.t); } add(this.scene?.t ?? 0); add(this.seed); return h; }
}
export const free = (a: Act) => ACTS_FREE.has(a);
