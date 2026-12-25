// A computer player. It only holds buttons down, like anybody else, and it sees the fight a little late.
import { GODS, RULES as R, SHOTS } from './data';
import { B, type Fight, type Fighter, type Input } from './sim';

export type Level = 'easy' | 'normal' | 'hard';
/** slow: frames between decisions. sharp: how often it answers an attack well. */
interface Skill { slow: number; sharp: number; push: number }
const LEVELS: Record<Level, Skill> = { easy: { slow: 34, sharp: .08, push: .45 }, normal: { slow: 18, sharp: .3, push: .75 }, hard: { slow: 9, sharp: .62, push: .95 } };
/** Any skill between and a little beyond the three: 0 is easy, 1 normal, 2 hard. */
const between = (k: number): Skill => { const [a, b] = k < 1 ? [LEVELS.easy, LEVELS.normal] : [LEVELS.normal, LEVELS.hard], u = k < 1 ? k : k - 1, mix = (n: keyof Skill) => a[n] + (b[n] - a[n]) * u; return { slow: Math.max(6, mix('slow')), sharp: Math.min(.8, mix('sharp')), push: Math.min(1, mix('push')) }; };
export class Bot {
  private skill: Skill; private level: Level;
  private wait = 30; private plan = 0; private hold = 0; private wall = 0; private side = 1; private near = 1.6; private seen = -1; private seed: number;
  constructor(readonly i: number, level: Level | number, seed = 7) { this.level = typeof level === 'string' ? level : level < .5 ? 'easy' : level < 1.5 ? 'normal' : 'hard'; this.skill = typeof level === 'string' ? LEVELS[level] : between(level); this.seed = (seed * 7919 + i * 104729) >>> 0 || 1; }
  private rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  /** One of the three it can afford and that reaches this far, or nothing. */
  private miracle(f: Fighter, d: number) { const m = GODS[f.god].moves, ok = ([['m1', B.m1], ['m2', B.m2], ['m3', B.m3]] as const).filter(([k]) => m[k].cost! <= f.div && d >= (m[k].when?.[0] ?? 0) && d <= (m[k].when?.[1] ?? 9) && !(m[k].drink && f.thirst < 45 && f.hp > 700)); return ok.length ? ok[Math.floor(this.rnd() * ok.length)][1] : 0; }
  think(s: Fight): Input {
    const f = s.fs[this.i], L = this.skill, out: Input = { x: 0, z: 0, b: 0 }, g: Fighter | undefined = s.fs[f.target]; if (!g || f.act === 'dead') return out;
    const me = GODS[f.god]; let dx = g.x - f.x, dz = g.z - f.z; const d = Math.max(.01, Math.sqrt(dx * dx + dz * dz)); dx /= d; dz /= d; const press = (b: number) => { if (s.tick % 2) out.b |= b; };
    if (this.hold > 0) { this.hold--; out.b |= B.heavy; out.x = dx; out.z = dz; return out; }
    if (f.act === 'held') { if (this.rnd() < L.sharp * .055) press(B.grab); return out; }
    // get off ground that is about to erupt
    for (const e of s.ents) { const q = SHOTS[e.k]; if (s.fs[e.o].team === f.team || e.k === 'gate' || (e.k === 'hali' && this.level === 'easy')) continue; const x = f.x - e.x, z = f.z - e.z, r = Math.sqrt(x * x + z * z); if (r < e.r + 1 && (q.arm ?? 0) > 0) { const k = Math.max(.1, r); out.x = x / k; out.z = z / k; if (this.rnd() < L.sharp * .12) press(B.dash); return out; } }
    if (f.act === 'hurt' || f.act === 'fly') { if (f.combo >= 3 && this.rnd() < L.sharp * .06) press(B.dash); return out; }
    if (this.wall > 0 && (f.act === 'idle' || f.act === 'aegis' || f.act === 'guard')) { this.wall--; if (g.act === 'grab' && d < 3 && this.rnd() < L.sharp * .15) { this.wall = 0; press(B.dash); } else out.b |= B.aegis; return out; }
    // a Super coming at them: block it or be elsewhere
    if (g.act === 'wrath' && !g.landed && g.t < 16 && d < 7 && f.act === 'idle' && this.seen !== s.tick - g.t) { this.seen = s.tick - g.t; const r = this.rnd(); if (r < L.sharp * .8) { this.wall = 24; out.b |= B.aegis; return out; } if (r < L.sharp * 1.1) { out.x = -dz * this.side; out.z = dx * this.side; press(B.dash); return out; } }
    if (d < 3 && s.move(g) && g.t < 9 && this.seen !== s.tick - g.t) { this.seen = s.tick - g.t; const r = this.rnd(); if (g.act === 'grab') { if (r < L.sharp * .7) press(B.light); } else if (r < L.sharp * .32) press(B.aegis); else if (r < L.sharp * .62) this.wall = 20 + Math.floor(this.rnd() * 26); else if (r < L.sharp) { out.x = -dz * this.side; out.z = dx * this.side; press(B.dash); } if (out.b) return out; }
    if (f.landed && s.move(f) && f.worship >= 100 && f.act !== 'wrath' && (g.combo > 3 || g.hp < 380) && this.rnd() < L.sharp * .35) { press(B.wrath); return out; }
    if (f.landed && s.move(f)) { const r = this.rnd(); if (f.act === 'launch') press(B.jump); else if (f.act === 'smite') { if (r < L.push * .5) press(B.dash); } else if (me.string.indexOf(f.act as 'l1') >= 1 && !s.move(f)!.rise && (s.tick >> 6) % 3) press(B.heavy); else if (r < L.push * .5) press(f.act === me.string[me.string.length - 1] && r < .1 ? B.m1 : B.light); return out; }
    // they bounce off the floor after a slam: run in and hit once more
    if (g.act === 'fly' && g.spent & 2 && f.y <= 0 && d < 4.5 && (f.act === 'idle' || f.act === 'air') && this.level !== 'easy') { out.x = dx; out.z = dz; if (d < 2.4 && this.rnd() < L.push * .5) press(f.div >= 60 && this.rnd() < .3 ? this.miracle(f, d) : B.light); return out; }
    if (f.y > .3 && g.y > .3 && d < 3) { press(B.light); return out; } if (f.y > 1.2 && f.vy < 2 && d < 2 && this.rnd() < L.push * .2) { press(B.heavy); return out; }
    if (--this.wait <= 0) { this.wait = Math.floor(L.slow * (.6 + this.rnd())); this.plan = this.rnd() < L.push ? 1 : 0; this.near = me.likes - .4 + this.rnd(); if (this.rnd() < .25) this.side = -this.side;
      if (f.worship >= 100 && d < 5 && this.rnd() < (g.act === 'guard' || g.act === 'aegis' ? .04 : g.act === 'idle' ? .2 : .6)) press(B.wrath);
      else if (this.plan) { const r = this.rnd(), m = GODS[f.god].moves; if (f.thirst > 88 && f.div >= 35) press(B.m3); else if (f.god === 'Ithaqua' && f.y <= 0 && d < 4 && r > .82) press(B.jump); else if (d < 2.4 && f.y <= 0 && (g.act === 'guard' ? this.rnd() < .3 + L.sharp * .7 : r > .94)) press(B.grab); else if (d < me.likes + 1) { if (r < .62) press(B.light); else if (r < .78) this.hold = 5; else if (r < .88) this.hold = R.smiteFrom + 3; else press(this.miracle(f, d)); } else if (f.div > 45 && r < .34) press(this.miracle(f, d)); else if (d > 5 && r > .9) press(B.dash); else if (r > .84) press(B.jump); } if (out.b === 0 && s.tick % 2 === 0) this.wait = 1; }
    const go = d > this.near ? 1 : d < this.near - 1.4 ? -.8 : 0, k = this.plan ? 1 : .55; out.x = (dx * go - dz * this.side * (go ? .25 : .5)) * k; out.z = (dz * go + dx * this.side * (go ? .25 : .5)) * k; return out;
  }
}
