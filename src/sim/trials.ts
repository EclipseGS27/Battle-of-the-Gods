// Combo trials: ten for each god, from three blows to everything the god has. This file says what they are, follows a player through one, and can play one itself.
// test/trials.test.ts plays every one against every god, so a trial that cannot be done never reaches a player.
import { GODS, RULES as R, type GodId, type MoveId } from './data';
import { B, Fight, type Ev, type Fighter, type Input } from './sim';

/** A step is a blow that must land, or a jump or a dash that must be made. */
export type Step = Exclude<MoveId, 'grab'> | 'jump' | 'dash';
export interface Trial { name: string; steps: Step[] }
export type Press = 'light' | 'heavy' | 'hold' | 'jump' | 'dash' | 'grab' | 'm1' | 'm2' | 'm3' | 'wrath';
/** What to press for a step. Nothing: it comes by itself. */
export const press = (s: Step): Press | null => (/^[la]\d$/.test(s) ? 'light' : s === 'heavy' || s === 'launch' || s === 'dive' ? 'heavy' : s === 'smite' ? 'hold' : s === 'throw' ? 'grab' : s === 'surface' ? null : (s as Press));
const BIT: Record<Press, number> = { light: B.light, heavy: B.heavy, hold: B.heavy, jump: B.jump, dash: B.dash, grab: B.grab, m1: B.m1, m2: B.m2, m3: B.m3, wrath: B.wrath };

/** Follows one player through one trial. */
export class Run {
  at = 0; /** Frames since it was finished, or since it was dropped. */ done = 0; lost = 0; private hits = 0;
  constructor(readonly steps: Step[], readonly i = 0) {}
  step(ev: Ev[], s: Fight): 'on' | 'done' | 'lost' | null {
    if (this.done) { this.done++; return null; } if (this.lost) { this.lost++; return null; } const was = this.at;
    for (const e of ev) {
      const want = this.steps[this.at]; if (!want) break;
      if (e.k === 'act' && e.i === this.i && e.act === 'dash' && want === 'dash') this.at++;
      else if (e.k === 'jump' && e.i === this.i && want === 'jump') this.at++;
      else if (e.k === 'hit' && e.a === this.i && !e.held) { if (e.combo < 2 && this.hits) { this.lost = 1; return 'lost'; } this.hits++; if (e.m === want && e.ent !== 'double') this.at++; else if (!e.ent && this.at && !this.steps.slice(0, this.at).includes(e.m as Step)) { this.lost = 1; return 'lost'; } }
    }
    if (this.at >= this.steps.length) { this.done = 1; return 'done'; }
    if (this.at !== was) return 'on'; const v = s.fs[1 - this.i];
    if (this.at && !v.combo && v.act !== 'held' && this.steps.slice(0, this.at).some((x) => x !== 'jump' && x !== 'dash')) { this.lost = 1; return 'lost'; }
    return null;
  }
}
/** Plays a trial with nothing but buttons, as a player would. */
export class Demo {
  private down = 0; constructor(readonly run: Run) {}
  think(s: Fight): Input {
    const f = s.fs[this.run.i], g = s.fs[1 - this.run.i], o: Input = { x: 0, z: 0, b: 0 }, want = this.run.steps[this.run.at]; if (!want || this.run.lost) return o;
    const x = g.x - f.x, z = g.z - f.z, d = Math.max(.01, Math.sqrt(x * x + z * z)), p = press(want), m = s.move(f), free = f.act === 'idle' || f.act === 'air'; if (d > 1.25) { o.x = x / d; o.z = z / d; }
    if (!p) return o; if (p === 'hold') { if (free && f.y <= 0 || f.act === 'charge') o.b = f.act === 'charge' && f.t >= R.smiteFrom ? 0 : B.heavy; return o; }
    if (!this.ready(f, g, want, d, free, !!m)) { this.down = 0; return o; }
    if (this.down++ % 3 < 2) o.b = BIT[p]; return o;
  }
  private ready(f: Fighter, g: Fighter, want: Step, d: number, free: boolean, busy: boolean): boolean {
    const k = GODS[f.god], reach = Math.max(...(k.moves[want as MoveId]?.hits ?? []).map((h) => (h.f ?? 0) + h.r), 0) + 1.4, air = want[0] === 'a' || want === 'dive', up = f.y > 0;
    if (f.act === 'dash') return want !== 'dash' && f.t > 5; if (busy) return f.landed && f.act !== want; if (!free) return false;
    if (want === 'jump') return !!g.combo || f.y <= 0; if (want === 'dash' || /^m\d$/.test(want) || want === 'wrath') return true;
    if (air) return up && (want === 'dive' ? d < 2 : Math.abs(g.y - f.y) < 2.4 && d < reach + 1); return !up && d < reach + 1.2 && g.y < 3.2;
  }
}
/** Plays the steps against a god who stands still. Damage and Divinity if it works, or how far it got. */
export function prove(a: GodId, b: GodId, steps: Step[]) {
  const s = freshFight(a, b, steps), r = new Run(steps), p = new Demo(r); let dmg = 0, last = 0, spent = 0, was = R.divinity; const no: Input = { x: 0, z: 0, b: 0 };
  for (let t = 0; t < 900; t++) { const ev = s.step([p.think(s), no]); for (const e of ev) if (e.k === 'hit' && e.a === 0) dmg += e.dmg; if (s.fs[0].div < was) spent += was - s.fs[0].div; was = s.fs[0].div; const w = r.step(ev, s); if (w === 'on') last = t; if (w === 'done') return { ok: true, at: r.at, dmg, spent: Math.round(spent), t }; if (w === 'lost' || t - last > 200) break; }
  return { ok: false, at: r.at, dmg, spent: Math.round(spent), t: 0 };
}
export const freshFight = (a: GodId, b: GodId, steps: Step[]) => { const s = new Fight('practice', [a, b], 5); s.drill(2.2, steps.includes('wrath') ? 100 : 0); return s; };
