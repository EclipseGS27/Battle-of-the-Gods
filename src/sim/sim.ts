// The whole fight, 60 steps a second. Takes what each player holds down, gives back events for the screen to show.
// Same seed and same inputs, same fight, on every machine: only + - * /, Math.sqrt, floor, min, max and abs in here. No clock, no Math.random, no sine.
import { GODS, RULES as R, SHOTS, type Cast, type GodId, type Hit, type Move, type MoveId, type ShotKind } from './data';

export const B = { light: 1, heavy: 2, jump: 4, dash: 8, aegis: 16, m1: 32, m2: 64, m3: 128, wrath: 256, swap: 512, grab: 1024 } as const;
/** x, z: which way in the world, -1 to 1. b: buttons held. pick: take this god as the target. */
export interface Input { x: number; z: number; b: number; pick?: number }
export type Act = 'idle' | 'air' | 'dash' | 'aegis' | 'guard' | 'held' | 'charge' | 'hurt' | 'fly' | 'down' | 'stagger' | 'blink' | 'dead' | MoveId;
export interface Fighter {
  i: number; god: GodId; team: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; fx: number; fz: number;
  hp: number; div: number; worship: number; souls: number; act: Act; t: number; stop: number; safe: number; stun: number; jumps: number; airs: number;
  target: number; held: number; buf: number; bufT: number; struck: number; landed: boolean; missed: boolean; /** Frames spent in this combo, and blows taken in it. */ leash: number; combo: number; walled: boolean; grip: number;
  by: number[]; byAt: number[]; last: MoveId[]; lastBy: number; slow: number; hitN: number; hitT: number;
  /** Its own rule: Dread, doubles waiting, or wind. ruleT: frames awake, or frames on the ground. */ rule: number; ruleT: number; /** Free dashes left in the air. */ skips: number; /** Frames on your feet, after a fall or a throw, in which nobody can take hold. */ slip: number; /** A charge shrugs off one light blow. */ guts: number;
  /** Letters of the Name written over this god, by whom, how long since, and frames until it is spoken. */ mark: number; markBy: number; markT: number; said: number;
}
export interface Ent { id: number; k: ShotKind; o: number; x: number; y: number; z: number; vx: number; vz: number; r: number; t: number; hit: number[] }
export type Ev =
  | { k: 'hit'; a: number; v: number; x: number; y: number; z: number; w: number; dmg: number; m: string; ent?: ShotKind; combo: number; /** It hurt, and did not stop them. */ held?: boolean }
  | { k: 'act'; i: number; act: Act } | { k: 'parry' | 'broken' | 'grab' | 'tech'; a: number; v: number } | { k: 'block'; a: number; v: number; w: number } | { k: 'dodge' | 'jump' | 'land' | 'blink' | 'unblink' | 'burst' | 'rebirth' | 'charged' | 'empty' | 'wall' | 'rule' | 'letter' | 'spoken' | 'feint' | 'bounce'; i: number; x: number; y: number; z: number }
  | { k: 'shot'; id: number; s: ShotKind; o: number; x: number; z: number } | { k: 'go'; id: number; s: ShotKind; o: number; x: number; z: number } | { k: 'end'; id: number; s: ShotKind; o: number; x: number; z: number; hitting: boolean }
  | { k: 'omen'; i: number } | { k: 'ko'; i: number; by: number } | { k: 'round'; by: number } | { k: 'over'; by: number };
export type Mode = 'duel' | 'war' | 'practice';

const ACTS_FREE = new Set<Act>(['idle', 'air']), CALM = { rule: 0, ruleT: 0, skips: 0, slip: 0, guts: 0, mark: 0, markBy: -1, markT: 0, said: 0 };
const SPOT = [[-6, 0], [6, 0], [0, -6], [0, 6]], clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)), len = (x: number, z: number) => Math.sqrt(x * x + z * z);
const DT = 1 / 60;

export class Fight {
  fs: Fighter[] = []; ents: Ent[] = []; ev: Ev[] = []; tick = 0; omen = 0; omenBy = -1; over = -1; wait = 0; round = 1; private ids = 1; private seed: number;
  constructor(readonly mode: Mode, gods: GodId[], seed = 1, teams?: number[]) {
    this.seed = seed >>> 0 || 1;
    gods.forEach((god, i) => this.fs.push({ i, god, team: teams?.[i] ?? i, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fx: 1, fz: 0, hp: R.hp, div: R.divinity, worship: 0, souls: 0, act: 'idle', t: 0, stop: 0, safe: 0, stun: 0, jumps: 2, airs: 0, target: -1, held: 0, buf: 0, bufT: 0, struck: 0, landed: false, missed: true, leash: 0, combo: 0, walled: false, grip: -1, by: gods.map(() => 0), byAt: gods.map(() => -9999), last: [], lastBy: -1, slow: 0, hitN: 0, hitT: 0, ...CALM }));
    for (const f of this.fs) this.place(f);
  }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  private say(k: 'dodge' | 'jump' | 'land' | 'blink' | 'unblink' | 'burst' | 'rebirth' | 'charged' | 'empty' | 'wall' | 'rule' | 'letter' | 'spoken' | 'feint' | 'bounce', f: Fighter) { this.ev.push({ k, i: f.i, x: f.x, y: f.y, z: f.z }); }
  private place(f: Fighter) { const s = SPOT[f.i]; Object.assign(f, { x: s[0], y: 0, z: s[1], vx: 0, vy: 0, vz: 0, fx: -s[0] / 6 || 0, fz: -s[1] / 6 || 0, act: 'idle', t: 0, stop: 0, stun: 0, leash: 0, combo: 0, grip: -1, jumps: GODS[f.god].jumps, airs: 0, slow: 0, ...CALM }); }
  foe(a: Fighter, b: Fighter) { return a.team !== b.team && b.act !== 'dead'; }
  move(f: Fighter): Move | null { return (GODS[f.god].moves as Record<string, Move>)[f.act] ?? null; }

  step(inputs: Input[]) {
    this.ev = []; this.tick++;
    for (const f of this.fs) this.listen(f, inputs[f.i] ?? { x: 0, z: 0, b: 0 });
    if (this.omen > 0) { if (!--this.omen) { const f = this.fs[this.omenBy]; this.start(f, 'wrath'); } return this.ev; }
    if (this.wait > 0 && !--this.wait && this.over < 0) this.fresh();
    for (const f of this.fs) { if (f.stop > 0) { f.stop--; continue; } this.live(f, inputs[f.i] ?? { x: 0, z: 0, b: 0 }); if (this.omen) return this.ev; }
    for (const f of this.fs) if (!f.stop) this.glide(f);
    this.crowd(); for (const f of this.fs) if (!f.stop) this.strike(f); this.loose(); this.names();
    if (this.mode === 'war' && this.over < 0 && this.tick >= R.war) { const b = this.fs.reduce((a, f) => (f.souls > a.souls || (f.souls === a.souls && f.worship > a.worship) ? f : a)); this.over = b.i; this.ev.push({ k: 'over', by: b.i }); }
    return this.ev;
  }
  /** A press is remembered for 10 frames, so a button pushed a little early still counts. */
  private listen(f: Fighter, n: Input) { const fresh = n.b & ~f.held; f.held = n.b; if (fresh) { f.buf = fresh; f.bufT = 10; } else if (f.bufT && !--f.bufT) f.buf = 0; if (n.pick !== undefined && this.fs[n.pick] && this.foe(f, this.fs[n.pick])) f.target = n.pick; }
  private want(f: Fighter, b: number) { if (!(f.buf & b)) return false; f.buf &= ~b; return true; }
  start(f: Fighter, act: Act) { f.act = act; f.t = 0; f.struck = 0; f.landed = false; f.missed = true; this.ev.push({ k: 'act', i: f.i, act }); }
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
    const g = GODS[f.god]; f.t++; if (f.safe) f.safe--; if (f.slip && f.act !== 'fly' && f.act !== 'hurt' && f.act !== 'down') f.slip--; if (f.hitT && !--f.hitT) f.hitN = 0;
    if (f.act !== 'dead') f.div = Math.min(R.divinity, f.div + R.regen * (f.slow ? .3 : 1) * (f.act === 'guard' ? R.guardRegen : 1));
    if (this.mode === 'practice' && f.act === 'idle') { f.hp = Math.min(R.hp, f.hp + 6); if (f.i === 0) f.worship = Math.min(100, f.worship + .2); }
    this.aim(f, n, !!(f.buf & (B.light | B.heavy | B.m1 | B.m2 | B.m3)));
    // two fingers never land on the same frame: an attack only just begun still becomes an Aegis
    if (f.t <= 4 && (f.act === 'l1' || f.act === 'a1' || f.act === 'charge') && this.want(f, B.aegis)) { f.buf = 0; this.look(f); this.start(f, 'aegis'); }
    const m = this.move(f), near = f.y <= 0;
    switch (f.act) {
      case 'idle': case 'air': {
        f.leash = 0; f.combo = 0; f.walled = false; if (near && f.act === 'air' && f.vy <= 0) { this.start(f, 'idle'); this.ground(f); this.say('land', f); }
        if (g.hover && f.held & B.jump && f.vy < -1.6) f.vy = -1.6; // cloth catches the air
        const run = R.run * g.run * (f.god === 'Ithaqua' ? 1 + .05 * f.rule : 1) * (f.slow ? SHOTS.hali.slow! : 1), grip = near ? .22 : .07; f.vx += (n.x * run - f.vx) * grip; f.vz += (n.z * run - f.vz) * grip;
        if (len(n.x, n.z) > .2) this.face(f, n.x, n.z, .3); else if (near) this.look(f, .12); if (!this.choose(f, n) && near && f.held & B.aegis && !this.wait) this.start(f, 'guard'); break;
      }
      case 'dash': {
        const d = g.dash, go = d.frames - 7; if (f.t === 1) f.safe = Math.max(f.safe, d.safe); f.vy = 0;
        if (d.kind === 'step') { f.vx = f.vz = 0; if (f.t === 6) { const p = this.clampTo(f.x + f.fx * d.speed, f.z + f.fz * d.speed); f.x = p[0]; f.z = p[1]; } } else { const s = f.t < go ? d.speed : d.speed * .35; f.vx = f.fx * s; f.vz = f.fz * s; }
        if (f.t > (d.kind === 'step' ? 7 : 11) && f.buf & (B.light | B.heavy | B.jump | B.aegis | B.grab | B.m1 | B.m2 | B.m3)) { this.free(f); this.look(f); this.choose(f, n); } else if (f.t >= d.frames) { if (d.kind === 'sink' && near) { this.look(f); this.start(f, 'surface'); } else this.free(f); } break;
      }
      // the first moment turns a blow round; whoever keeps holding goes on to block
      case 'guard': { this.look(f, .3); const w = f.stun ? 0 : R.run * GODS[f.god].run * R.guardWalk; f.vx += (n.x * w - f.vx) * .2; f.vz += (n.z * w - f.vz) * .2; if (f.stun) { f.stun--; break; } if (this.choose(f, n)) break; if (!(f.held & B.aegis) && f.t >= R.guardLeast) this.free(f); break; }
      case 'held': { f.vx = f.vz = f.vy = 0; const a = this.fs.find((g) => g.act === 'throw' && g.grip === f.i); if (!a) { this.start(f, 'fly'); f.stun = 10; f.y = Math.max(f.y, .02); f.vy = 3; break; }
        if (f.t <= R.tech && this.want(f, B.grab)) { a.grip = -1; const dx = f.x - a.x, dz = f.z - a.z, d = Math.max(.1, len(dx, dz)); for (const [g, k] of [[f, 1], [a, -1]] as const) { this.start(g, 'hurt'); g.stun = 16; g.combo = 0; g.vx = dx / d * 9 * k; g.vz = dz / d * 9 * k; g.y = 0; g.vy = 0; g.buf = 0; } this.ev.push({ k: 'tech', a: a.i, v: f.i }); break; }
        if (f.buf & B.dash) { this.want(f, B.dash); if (this.pay(f, R.blink)) { a.grip = -1; this.start(f, 'blink'); f.safe = 14; this.say('blink', f); } } break; }
      case 'aegis': f.vx *= .8; f.vz *= .8; if (f.t >= R.aegisFor && near && f.held & B.aegis) this.start(f, 'guard'); else if (f.t >= R.aegisTotal) this.free(f); break;
      case 'charge': { this.look(f, .2); const s = R.run * .34; f.vx = n.x * s; f.vz = n.z * s; if (f.t === R.smiteFrom) this.say('charged', f); const held = f.held & B.heavy; if (!held && f.t < R.smiteFrom) { const t = f.t; this.start(f, 'heavy'); f.t = Math.min(t, 8); } else if ((!held && f.t >= R.smiteFrom) || f.t >= R.smiteMax) this.start(f, 'smite'); break; }
      case 'hurt': case 'fly': case 'stagger': {
        f.leash++; f.vx *= near ? .88 : .985; f.vz *= near ? .88 : .985; if (f.stun > 0) f.stun--;
        if (f.act !== 'stagger' && f.buf & B.dash && this.fs[f.lastBy] && f.leash > 2) { this.want(f, B.dash); if (this.pay(f, R.blink)) { this.start(f, 'blink'); f.safe = 14; this.say('blink', f); break; } }
        if (f.act === 'fly' && near && f.vy <= 0 && f.t > 4) { this.say('land', f); this.start(f, 'down'); f.safe = 16; break; }
        if (!f.stun && f.act !== 'fly') this.free(f); else if (!f.stun && f.act === 'fly' && f.t > 40 && !near) { this.start(f, 'air'); f.jumps = 1; } break;
      }
      case 'down': f.vx *= .85; f.vz *= .85; if (f.t >= 24 || (f.t > 9 && f.buf)) { f.safe = 14; f.slip = R.slip; this.free(f); } break;
      case 'blink': { f.vx = f.vz = f.vy = 0; const a = this.fs[f.lastBy]; if (f.t === 12 && a) { const p = this.clampTo(a.x - a.fx * 1.6, a.z - a.fz * 1.6); f.x = p[0]; f.z = p[1]; f.y = a.y; this.face(f, a.x - f.x, a.z - f.z); f.target = a.i; this.say('unblink', f); } if (f.t >= 17) { this.free(f); f.leash = 0; } break; }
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
    for (const [b, id] of [[B.m1, 'm1'], [B.m2, 'm2'], [B.m3, 'm3']] as const) if (this.want(f, b)) { if (!this.pay(f, GODS[f.god].moves[id].cost!)) continue; if (f.god === 'Nyarlathotep' && f.rule < 3) { f.rule++; this.say('rule', f); } this.look(f); this.start(f, id); return true; }
    if (this.want(f, B.aegis)) { this.look(f); this.start(f, 'aegis'); return true; }
    if (ground && this.want(f, B.grab)) { this.look(f); this.start(f, 'grab'); return true; }
    if (this.want(f, B.dash)) { const free = !ground && f.skips > 0; if (free) f.skips--; if (free || this.pay(f, GODS[f.god].dash.cost)) { if (len(n.x, n.z) > .2) this.face(f, n.x, n.z); else { f.fx = -f.fx; f.fz = -f.fz; } this.start(f, 'dash'); return true; } }
    if (f.jumps > 0 && this.want(f, B.jump)) { f.vy = ground ? R.jump : R.jump2; f.jumps--; f.y = Math.max(f.y, .01); this.start(f, 'air'); this.say('jump', f); return true; }
    if (this.want(f, B.light)) { const air = GODS[f.god].air; if (!ground && f.airs >= air.length) return false; this.look(f); this.start(f, ground ? 'l1' : air[f.airs]); if (!ground) f.airs++; return true; }
    if (this.want(f, B.heavy)) { this.look(f); if (ground) { this.start(f, 'charge'); f.guts = 1; } else this.start(f, 'dive'); return true; }
    return false;
  }
  private act(f: Fighter, n: Input, m: Move) {
    const id = f.act as MoveId, air = id[0] === 'a', g = this.fs[f.target], t = f.t, k = GODS[f.god]; f.vx *= .8; f.vz *= .8;
    if (m.toss) return this.toss(f, m);
    if (m.feint && t < m.feint && f.buf & B.dash) { this.want(f, B.dash); this.start(f, 'idle'); f.t = 0; this.say('feint', f); return; }
    if (m.safe && t === Math.max(1, m.safe[0])) f.safe = m.safe[1] - m.safe[0];
    if (m.rush && t >= m.rush[0] && t <= m.rush[1]) { // drawn towards the target, and never through it
      const d = g ? len(g.x - f.x, g.z - f.z) : 99; if (g && d < 6) this.look(f, .5); const s = d < 6 ? Math.min(m.rush[2], Math.max(0, d - 1.35) / DT * .4) : m.rush[2] * .45; f.vx = f.fx * s; f.vz = f.fz * s; if (air && g && d < 4) f.vy = clamp((g.y - f.y) * 9, -7, 7) + 1.2;
    } else if (air) f.vy = Math.max(f.vy, -3.5);
    if (id === 'dive') { if (t < 7) { f.vy = 2.5; if (g) this.look(f); } else if (f.y > 0) { f.vy = -24; f.vx = f.fx * 7; f.vz = f.fz * 7; } else if (t < 90) { f.t = 90; f.vx = f.vz = 0; this.say('land', f); } else if (t > 104) return this.free(f); if (f.y > 0) return; return; }
    if (m.leap && t === 8) { f.vy = m.leap; f.y = Math.max(f.y, .01); if (g) { const d = len(g.x - f.x, g.z - f.z); f.fx = d > .1 ? (g.x - f.x) / d : f.fx; f.fz = d > .1 ? (g.z - f.z) / d : f.fz; } }
    if (m.leap && t > 8 && t < 30 && g) { f.vx = clamp((g.x - f.x) * 4, -13, 13); f.vz = clamp((g.z - f.z) * 4, -13, 13); } if (m.leap && t >= 30 && f.y > 0) { f.vy = -32; if (t >= 39) f.t = 38; }
    if (m.behind === t && g) { const d = Math.max(.1, len(g.x - f.x, g.z - f.z)), bx = (g.x - f.x) / d, bz = (g.z - f.z) / d; if (d < 13) { const p = this.clampTo(g.x + bx * 1.4, g.z + bz * 1.4); f.x = p[0]; f.z = p[1]; f.y = g.y; this.look(f); } }
    if (m.carry && f.grip >= 0) { const v = this.fs[f.grip]; if (v.act !== 'fly' || t > 50) f.grip = -1; else { f.vy = t < 40 ? 11 : 0; f.vx = f.vz = 0; v.x = f.x + f.fx * .8; v.z = f.z + f.fz * .8; v.y = f.y + .3; v.vx = v.vz = 0; v.vy = 0; if (t === 48) { f.grip = -1; this.blow(f, v, { at: 0, r: 0, dmg: 85, stun: 44, kb: 5, lift: -26, w: .85, spike: true, sure: true }, 'm2'); } } }
    for (const c of m.cast ?? []) if (c.at === t) this.cast(f, c);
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
    if (t >= m.total) { f.grip = -1; this.free(f); }
  }
  /** Four ways of putting somebody down again. */
  private toss(f: Fighter, m: Move) {
    const { path, hit } = m.toss!, v = this.fs[f.grip], t = f.t; f.vx = f.vz = 0; if (t > hit.at) { if (t >= m.total) this.free(f); return; } if (!v || v.act !== 'held') { f.grip = -1; return this.free(f); }
    let a = path[0]; let b = a; for (const p of path) { b = p; if (p[0] >= t) break; a = p; } const u = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0]), 0, 1) : 1, d = a[1] + (b[1] - a[1]) * u, y = a[2] + (b[2] - a[2]) * u, p = this.clampTo(f.x + f.fx * d, f.z + f.fz * d); v.x += (p[0] - v.x) * .5; v.z += (p[1] - v.z) * .5; v.y += (y - v.y) * .6; this.face(v, f.x - v.x, f.z - v.z);
    if (t < hit.at) return; f.grip = -1; if (!this.blow(f, v, { ...hit, sure: true }, 'throw')) return; v.slip = R.slip;
    if (f.god === 'Cthulhu') this.dread(f, 20); else if (f.god === 'Nyarlathotep') { if (f.rule < 3) { f.rule++; this.say('rule', f); } } else if (f.god === 'Hastur') { v.markT = Math.min(v.markT, R.letterFade - R.letterGap); this.write(f, v); } else if (v.act === ('fly' as Act)) { this.start(f, 'air'); f.y = .01; f.vy = 13.6; f.jumps = GODS[f.god].jumps - 1; f.airs = 0; f.rule = Math.min(5, f.rule + 1); this.say('jump', f); }
  }
  private clampTo(x: number, z: number): [number, number] { const d = len(x, z), M = R.arena - R.body; return d > M ? [x / d * M, z / d * M] : [x, z]; }

  private cast(f: Fighter, c: Cast) {
    const put = (x: number, z: number) => { const s = SHOTS[c.k], [px, pz] = this.clampTo(x, z), v = s.speed ?? 0; let dx = f.fx, dz = f.fz; if (c.turn) { const a = dx * c.turn[0] - dz * c.turn[1]; dz = dx * c.turn[1] + dz * c.turn[0]; dx = a; }
      if (c.k === 'sign') { const mine = this.ents.filter((e) => e.k === 'sign' && e.o === f.i); if (mine.length >= 3) mine[0].t = SHOTS.sign.life; }
      const e: Ent = { id: this.ids++, k: c.k, o: f.i, x: px, y: 0, z: pz, vx: dx * v, vz: dz * v, r: s.r, t: 0, hit: this.fs.map(() => -999) }; this.ents.push(e); this.ev.push({ k: 'shot', id: e.id, s: c.k, o: f.i, x: px, z: pz }); };
    const foes = this.fs.filter((g) => this.foe(f, g)), g = this.fs[f.target];
    if (c.on === 'all') for (const q of foes) put(q.x + q.vx * .3, q.z + q.vz * .3);
    else if (c.on === 'target') { if (g) put(g.x + g.vx * .22, g.z + g.vz * .22); else put(f.x + f.fx * 4, f.z + f.fz * 4); }
    else if (c.on === 'near') { const q = foes[Math.floor(this.rnd() * foes.length)] ?? f, w = c.k === 'tide' ? 0 : 7; put(q.x + (this.rnd() - .5) * w, q.z + (this.rnd() - .5) * w); }
    else { const t = c.turn ?? [1, 0], x = f.fx * t[0] - f.fz * t[1], z = f.fx * t[1] + f.fz * t[0]; put(f.x + x * (c.f ?? 0), f.z + z * (c.f ?? 0)); }
  }

  private glide(f: Fighter) {
    if (f.act === 'blink') return; const floats = f.act === 'dash' || f.act === 'held' || f.grip >= 0;
    if (f.y > 0 || f.vy > 0) { if (!floats) f.vy -= R.gravity * DT * (f.act === 'fly' ? .8 : 1); f.y += f.vy * DT; if (f.y <= 0) { f.y = 0; if (f.act !== 'fly' && f.act !== 'air') f.vy = 0; } } else f.vy = Math.min(0, f.vy);
    f.x += f.vx * DT; f.z += f.vz * DT; const d = len(f.x, f.z), M = R.arena - R.body;
    if (d > M) { const nx = f.x / d, nz = f.z / d, out = f.vx * nx + f.vz * nz; f.x = nx * M; f.z = nz * M;
      if (f.act === 'fly' && out > 7 && !f.walled) { f.walled = true; f.vx -= 1.5 * out * nx; f.vz -= 1.5 * out * nz; f.vy = 6; f.stun = Math.max(f.stun, 34); f.t = 0; f.stop = 5; this.hurt(f, R.wallHurt, f.lastBy); this.say('wall', f); } else { f.vx -= out * nx; f.vz -= out * nz; } }
  }
  /** Gods do not stand inside each other. */
  private crowd() { const on = this.fs.filter((f) => f.act !== 'dead' && f.act !== 'dash' && f.act !== 'blink' && f.act !== 'held' && f.grip < 0); for (const a of on) for (const b of on) { if (a.i >= b.i || Math.abs(a.y - b.y) > 1.6) continue; let x = b.x - a.x, z = b.z - a.z, d = len(x, z); const M = R.body * 2; if (d >= M) continue; if (d < .001) { x = 1; z = 0; d = 1; } const p = (M - d) / 2 / d; a.x -= x * p; a.z -= z * p; b.x += x * p; b.z += z * p; } }

  private strike(f: Fighter) {
    const m = this.move(f); if (!m?.hits) return; m.hits.forEach((h, n) => {
      if (f.t < h.at || f.t >= h.at + (h.len ?? 3)) return; if (f.act === 'dive' && f.t > 60 && f.t !== 90) return; const x = f.x + f.fx * (h.f ?? 0), z = f.z + f.fz * (h.f ?? 0), y = f.y + (h.up ?? 1);
      for (const v of this.fs) { if (!this.foe(f, v) || f.struck & (1 << v.i)) continue; const dy = Math.max(0, Math.abs(v.y + 1 - y) - 1); if ((v.x - x) ** 2 + (v.z - z) ** 2 + dy * dy > (h.r + R.body) ** 2) continue; void n; f.struck |= 1 << v.i; f.missed = false; if (this.blow(f, v, h, f.act as MoveId)) { f.landed = true; if (m.carry) { f.grip = v.i; f.t = 23; v.act = 'fly'; v.t = 0; v.y = Math.max(v.y, .05); } if (m.calls) this.call(f, v, m.calls === 'all'); if (m.bounce) { this.start(f, 'air'); f.vy = 11.5; f.jumps = Math.max(1, f.jumps); f.airs = 0; f.skips = Math.max(1, f.skips); this.say('bounce', f); } } }
    });
  }
  /** A double steps out on the far side of whoever was hit. */
  private call(f: Fighter, v: Fighter, all: boolean) {
    const n = all ? f.rule : Math.min(1, f.rule); f.rule -= n; for (let i = 0; i < n; i++) { let x = v.x - f.x, z = v.z - f.z; const d = Math.max(.1, len(x, z)); x /= d; z /= d; { const c = [.5, -.5, .1][i], q = [.866, .866, -.995][i], a = x * c - z * q; z = x * q + z * c; x = a; }
      const p = this.clampTo(v.x + v.vx * .16 + x * 1.3, v.z + v.vz * .16 + z * 1.3), e: Ent = { id: this.ids++, k: 'double', o: f.i, x: p[0], y: v.y, z: p[1], vx: -x, vz: -z, r: SHOTS.double.r, t: -i * 9, hit: this.fs.map(() => -999) }; this.ents.push(e); this.ev.push({ k: 'shot', id: e.id, s: 'double', o: f.i, x: e.x, z: e.z }); }
  }
  /** Hastur: another letter. */
  private write(a: Fighter, v: Fighter) { if (v.mark > R.letters || (v.mark && v.markT > R.letterFade - R.letterGap)) return; v.mark = v.markBy === a.i ? v.mark + 1 : 1; v.markBy = a.i; v.markT = R.letterFade; if (v.mark >= R.letters) { v.mark = R.letters + 1; v.said = R.spoken; } this.say('letter', v); }
  /** Letters fade one by one. A finished Name is spoken: it can still be escaped, by not being there. */
  private names() {
    for (const v of this.fs) { if (!v.mark) continue; const a = this.fs[v.markBy]; if (v.act === 'dead') { v.mark = v.said = 0; continue; } if (v.mark <= R.letters) { if (!--v.markT) { v.mark--; v.markT = 90; } continue; } if (--v.said > 0) continue; v.mark = 0; this.say('spoken', v);
      this.blow(a, v, { at: 0, r: 0, dmg: 105, stun: 58, kb: 2, lift: 11, w: .95, sure: true }, 'wrath'); for (const e of this.ents) if (e.k === 'sign' && e.o === a.i) { for (const q of this.fs) if (this.foe(a, q) && q !== v && len(q.x - e.x, q.z - e.z) < 3) this.blow(a, q, { at: 0, ...SHOTS.sign.hit! }, 'm2', e); this.ev.push({ k: 'end', id: e.id, s: 'sign', o: a.i, x: e.x, z: e.z, hitting: true }); e.t = 1e6; } }
    this.ents = this.ents.filter((e) => e.t < 1e6);
  }
  /** One blow meets one god. True if it hurt. */
  private blow(a: Fighter, v: Fighter, h: Hit, m: MoveId, e?: Ent): boolean {
    if (v.act === 'dead' || this.wait || this.over >= 0) return false;
    if (v.safe > 0) { if (v.act === 'dash' && v.t <= R.perfect) { v.div = Math.min(R.divinity, v.div + R.dash); this.praise(v, 6); this.say('dodge', v); } return false; }
    if (h.seize) { if (v.y > .5 || v.slip || ['hurt', 'fly', 'down', 'stagger', 'blink', 'held', 'throw', 'wrath'].includes(v.act)) return false; this.start(a, 'throw'); a.grip = v.i; a.hitN = a.hitT = 0; this.start(v, 'held'); v.lastBy = a.i; v.grip = -1; v.combo = 0; v.stun = 0; v.buf = 0; a.stop = v.stop = 5; this.ev.push({ k: 'grab', a: a.i, v: v.i }); return true; }
    // a block holds off everything but a Wrath, a Smite and a pair of hands, for as long as there is Divinity to pay with
    if ((v.act === 'guard' || (v.act === 'aegis' && v.t > R.aegisFor && v.held & B.aegis)) && !h.sure && h.stun) {
      v.div -= h.breaks ? 0 : h.dmg * R.guardCost; if (h.breaks || v.div <= 0) { v.div = Math.max(0, v.div); this.ev.push({ k: 'broken', a: a.i, v: v.i }); if (!h.breaks) { this.start(v, 'stagger'); v.stun = R.stagger; v.leash = 0; v.stop = 8; if (!e) a.stop = 8; return false; } }
      else { const cx = e ? e.x : a.x, cz = e ? e.z : a.z, d = Math.max(.1, len(v.x - cx, v.z - cz)), s = Math.min(9, 1.5 + h.kb * .6) / GODS[v.god].weight; v.vx = (v.x - cx) / d * s; v.vz = (v.z - cz) / d * s; v.stun = Math.round(5 + 9 * h.w); const stop = Math.round(2 + 4 * h.w); v.stop = Math.max(v.stop, stop); if (!e) a.stop = Math.max(a.stop, stop); this.praise(v, 1.5); this.ev.push({ k: 'block', a: a.i, v: v.i, w: h.w }); return false; }
    }
    if (v.act === 'aegis' && v.t > R.aegisFrom && v.t <= R.aegisFrom + R.aegisFor && !h.sure) {
      if (!h.breaks) { v.div = Math.min(R.divinity, v.div + R.parryPays); this.praise(v, 10); v.act = 'idle'; v.t = 0; v.safe = 10; this.face(v, a.x - v.x, a.z - v.z); this.ev.push({ k: 'parry', a: a.i, v: v.i }); if (!e) { this.start(a, 'stagger'); a.stun = R.stagger; a.leash = 0; a.grip = -1; a.stop = v.stop = 9; a.vx = -a.fx * 5; a.vz = -a.fz * 5; } return false; }
      this.ev.push({ k: 'broken', a: a.i, v: v.i });
    }
    if (v.leash > (h.sure ? R.leashWrath : R.leash)) { v.leash = 0; v.combo = 0; v.safe = R.burstSafe; this.start(v, v.y > 0 ? 'air' : 'idle'); v.vx = v.vz = 0; for (const g of this.fs) if (this.foe(v, g) && len(g.x - v.x, g.z - v.z) < 3 && !g.safe) { const d = Math.max(.1, len(g.x - v.x, g.z - v.z)); g.vx = (g.x - v.x) / d * 13; g.vz = (g.z - v.z) / d * 13; } this.say('burst', v); return false; }
    const small = h.stun === 0, fall = Math.max(.35, 1 - .05 * v.combo), same = a.last.includes(m), high = a.god === 'Ithaqua' && !e && a.y > .3, dmg = Math.round(h.dmg * fall * (high ? 1 + R.gale * a.rule : 1) * (this.mode === 'duel' ? 1.15 : 1));
    if (!e || !SHOTS[e.k].every) { a.last.push(m); if (a.last.length > 3) a.last.shift(); }
    if (m !== 'wrath') this.praise(a, dmg * R.praise * (same ? .5 : 1));
    if (high) { if (a.rule < 5) { a.rule++; if (a.rule === 5) this.say('rule', a); } else if (h.spike) { a.rule = 0; const q: Ent = { id: this.ids++, k: 'spikes', o: a.i, x: v.x, y: 0, z: v.z, vx: 0, vz: 0, r: SHOTS.spikes.r, t: -6, hit: this.fs.map(() => -999) }; this.ents.push(q); this.ev.push({ k: 'shot', id: q.id, s: 'spikes', o: a.i, x: q.x, z: q.z }); } }
    if (a.god === 'Hastur' && h.w >= .28 && m !== 'wrath') this.write(a, v); this.dread(a, dmg * R.dreadDealt); this.dread(v, dmg * R.dreadTaken);
    // some things do not stop for a light blow: a charge, once; Cthulhu awake; a body already behind its own fist
    const now = this.move(v), held = !h.sure && !h.breaks && v.hp > dmg && !v.combo && ((v.act === 'charge' && h.w < .5 && v.guts > 0) || (v.ruleT > 0 && v.god === 'Cthulhu' && h.w < .6) || (!!now?.armor && v.t >= now.armor[0] && v.t < now.armor[1] && h.w < .5)); if (held && v.act === 'charge') v.guts--;
    a.hitN++; a.hitT = 90; v.lastBy = a.i; this.hurt(v, dmg, a.i); this.ev.push({ k: 'hit', a: a.i, v: v.i, x: v.x, y: v.y + 1.1, z: v.z, w: h.w, dmg, m, ent: e?.k, combo: a.hitN, held: held || undefined }); if (v.act === ('dead' as Act) || small) return true; if (held) { const stop = Math.round(2 + 4 * h.w); v.stop = Math.max(v.stop, stop); if (!e) a.stop = Math.max(a.stop, stop); return true; }
    const wt = GODS[v.god].weight, cx = e ? e.x : a.x, cz = e ? e.z : a.z; let dx = v.x - cx, dz = v.z - cz, d = len(dx, dz); if (d < .3) { dx = a.fx; dz = a.fz; d = 1; } if (e && SHOTS[e.k].speed && !SHOTS[e.k].home) { dx = e.vx; dz = e.vz; d = Math.max(.01, len(dx, dz)); }
    const lift = h.lift ?? 0, fly = lift > 7 || h.spike || v.y > .05 || (lift > 0 && h.kb > 8), s = (h.pull ? -Math.min(h.kb, len(v.x - a.x, v.z - a.z) * 4) : h.kb) / wt; v.combo++; if (v.act !== 'hurt' && v.act !== 'fly' && v.act !== 'stagger') v.leash = 0; v.grip = -1;
    this.start(v, fly ? 'fly' : 'hurt'); v.stun = h.stun; v.vx = dx / d * s; v.vz = dz / d * s; if (fly) { v.vy = h.spike && v.y < .4 ? 7 : lift || 4; v.y = Math.max(v.y, .02); } if (!h.pull) this.face(v, -dx, -dz);
    const stop = Math.round(2 + 6 * h.w); v.stop = Math.max(v.stop, stop); if (!e) a.stop = Math.max(a.stop, stop); return true;
  }
  private dread(f: Fighter, n: number) { if (f.god !== 'Cthulhu' || f.ruleT) return; f.rule = Math.min(100, f.rule + n); if (f.rule >= 100 && f.act !== 'dead') { f.ruleT = R.awake; this.say('rule', f); } }
  private praise(f: Fighter, n: number) { f.worship = Math.min(100, f.worship + n); }
  private hurt(v: Fighter, dmg: number, by: number) {
    if (by >= 0 && by !== v.i) { if (this.tick - v.byAt[by] > R.credit) v.by[by] = 0; v.by[by] += dmg; v.byAt[by] = this.tick; } v.hp -= dmg; if (this.mode === 'practice') v.hp = Math.max(1, v.hp); if (v.hp > 0) { this.praise(v, dmg * R.pity); return; } v.hp = 0;
    let best = by, top = -1; v.by.forEach((n, i) => { if (this.tick - v.byAt[i] <= R.credit && n > top) { top = n; best = i; } }); this.start(v, 'dead'); v.vy = Math.max(v.vy, 5); v.y = Math.max(v.y, .02); v.stop = 14; if (best >= 0) this.fs[best].souls++; this.ev.push({ k: 'ko', i: v.i, by: best });
    if (this.mode === 'duel') { const w = this.fs.find((f) => f.i !== v.i)!; if (w.souls >= 2) { this.over = w.i; this.ev.push({ k: 'over', by: w.i }); } else { this.wait = 170; this.ev.push({ k: 'round', by: w.i }); } }
  }
  /** The next round of a duel. Worship carries over. */
  private fresh() { this.round++; this.ents = []; for (const f of this.fs) { this.place(f); f.hp = R.hp; f.div = R.divinity; f.safe = 0; f.buf = 0; f.by.fill(0); } }

  private loose() {
    for (const e of this.ents) {
      const s = SHOTS[e.k], o = this.fs[e.o]; e.t++; if (e.t < 0) continue; const arm = s.arm ?? 0; if (e.t === arm && !s.trap) this.ev.push({ k: 'go', id: e.id, s: e.k, o: e.o, x: e.x, z: e.z }); if (e.t < arm) continue; if (s.grow) e.r += s.grow;
      if (s.follow) { e.x = o.x; e.z = o.z; if (o.act === 'dead') e.t = s.life; }
      if (s.speed) { if (s.home) { const g = this.fs.filter((q) => this.foe(o, q)).reduce<Fighter | null>((a, q) => (!a || len(q.x - e.x, q.z - e.z) < len(a.x - e.x, a.z - e.z) ? q : a), null); if (g) { const d = Math.max(.1, len(g.x - e.x, g.z - e.z)); e.vx += ((g.x - e.x) / d * s.speed - e.vx) * s.home; e.vz += ((g.z - e.z) / d * s.speed - e.vz) * s.home; } } e.x += e.vx * DT; e.z += e.vz * DT; if (len(e.x, e.z) > R.arena + 1) e.t = s.life; }
      let done = false; for (const v of this.fs) {
        if (!this.foe(o, v)) continue; const d = len(v.x - e.x, v.z - e.z);
        if (s.pull && d < s.pullR! && d > .5 && !v.safe && v.act !== 'dash') { const k = s.pull * DT * (1 - .5 * d / s.pullR!) * (v.act === 'idle' || v.act === 'air' ? .75 : 1); v.x += (e.x - v.x) / d * k; v.z += (e.z - v.z) / d * k; }
        if (d > e.r + R.body || v.y > (s.tall ?? 3)) continue; if (s.slow) { v.slow = 3; v.div = Math.max(0, v.div - s.drain!); }
        if (!s.hit || (s.every ? e.t - e.hit[v.i] < s.every : e.hit[v.i] > 0)) continue; if (s.trap && v.safe) continue; e.hit[v.i] = e.t; const was = v.act; if (this.blow(o, v, { at: 0, ...s.hit }, this.moveOf(e), e) ) done ||= !!s.trap || e.k === 'rag'; else if ((was === 'aegis' || (was === 'guard' && s.hit.stun)) && !s.hard) done = true;
      }
      if (done || e.t >= s.life) { if (s.end && !done) for (const v of this.fs) if (this.foe(o, v) && len(v.x - e.x, v.z - e.z) < s.end.r + R.body && v.y < 4) this.blow(o, v, { at: 0, ...s.end }, this.moveOf(e), e); this.ev.push({ k: 'end', id: e.id, s: e.k, o: e.o, x: e.x, z: e.z, hitting: done }); e.t = 1e6; }
    }
    this.ents = this.ents.filter((e) => e.t < 1e6);
  }
  private moveOf(e: Ent): MoveId { const m = GODS[this.fs[e.o].god].moves; return (['m1', 'm2', 'm3'] as const).find((k) => m[k].cast?.some((c) => c.k === e.k)) ?? 'wrath'; }
  /** One number for the whole state, to compare two fights. */
  check() { let h = 7; const add = (n: number) => { h = (Math.imul(h, 31) + Math.floor(n * 1000)) | 0; }; for (const f of this.fs) { add(f.x); add(f.y); add(f.z); add(f.hp); add(f.div); add(f.worship); add(f.t); add(f.rule); add(f.mark); } for (const e of this.ents) { add(e.x); add(e.z); add(e.t); } add(this.seed); return h; }
}
export const free = (a: Act) => ACTS_FREE.has(a);
