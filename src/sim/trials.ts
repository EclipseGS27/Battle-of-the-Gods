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
  private down = 0; /** late: frames it dawdles before each press, to see how forgiving a trial is. walk: the steps it walks up for, or all of them. */ constructor(readonly run: Run, readonly late = 0, readonly walk?: boolean[]) {}
  think(s: Fight): Input {
    const f = s.fs[this.run.i], g = s.fs[1 - this.run.i], o: Input = { x: 0, z: 0, b: 0 }, want = this.run.steps[this.run.at]; if (!want || this.run.lost) return o;
    const x = g.x - f.x, z = g.z - f.z, d = Math.max(.01, Math.sqrt(x * x + z * z)), p = press(want), m = s.move(f), free = f.act === 'idle' || f.act === 'air'; if (d > 1.25 && (!this.walk || this.walk[this.run.at])) { o.x = x / d; o.z = z / d; }
    if (!p) return o; if (p === 'hold') { if (free && f.y <= 0 || f.act === 'charge') o.b = f.act === 'charge' && f.t >= R.smiteFrom ? 0 : B.heavy; return o; }
    if (!this.ready(f, g, want, d, free, !!m)) { this.down = 0; return o; }
    if (this.down++ >= this.late && (this.down - this.late) % 3) o.b = BIT[p]; return o;
  }
  private ready(f: Fighter, g: Fighter, want: Step, d: number, free: boolean, busy: boolean): boolean {
    const k = GODS[f.god], reach = Math.max(...(k.moves[want as MoveId]?.hits ?? []).map((h) => (h.f ?? 0) + h.r), 0) + 1.4, air = want[0] === 'a' || want === 'dive', up = f.y > 0;
    if (f.act === 'dash') return want !== 'dash' && f.t > 5; if (busy) return f.landed && f.act !== want; if (!free) return false;
    if (want === 'jump') return !!g.combo || f.y <= 0; if (want === 'dash' || /^m\d$/.test(want) || want === 'wrath') return true;
    if (air) return up && (want === 'dive' ? d < 2 : Math.abs(g.y - f.y) < 2.4 && d < reach + 1); return !up && d < reach + 1.2 && g.y < 3.2;
  }
}
/** Plays the steps against a god who stands still. Damage and Divinity if it works, or how far it got. */
export function prove(a: GodId, b: GodId, steps: Step[], late = 0, walk?: boolean[]) {
  const s = freshFight(a, b, steps), r = new Run(steps), p = new Demo(r, late, walk); let dmg = 0, last = 0, spent = 0, was = R.divinity; const no: Input = { x: 0, z: 0, b: 0 };
  for (let t = 0; t < 900; t++) { const ev = s.step([p.think(s), no]); for (const e of ev) if (e.k === 'hit' && e.a === 0) dmg += e.dmg; if (s.fs[0].div < was) spent += was - s.fs[0].div; was = s.fs[0].div; const w = r.step(ev, s); if (w === 'on') last = t; if (w === 'done') return { ok: true, at: r.at, dmg, spent: Math.round(spent), t }; if (w === 'lost' || t - last > 200) break; }
  return { ok: false, at: r.at, dmg, spent: Math.round(spent), t: 0 };
}
/** The steps of a trial that need the player to walk up first: every other step still works, even a little late, with nobody touching the stick. */
export function walks(a: GodId, b: GodId, steps: Step[]): boolean[] {
  const w = steps.map(() => true); for (let i = 0; i < steps.length; i++) { w[i] = false; if (![0, 5].every((late) => prove(a, b, steps, late, w).ok)) w[i] = true; } return w;
}
export const freshFight = (a: GodId, b: GodId, steps: Step[]) => { const s = new Fight('practice', [a, b], 5); s.drill(2.2, steps.includes('wrath') ? 100 : 0); return s; };

const basic = (g: GodId): Trial[] => { const { string: s, air } = GODS[g], up = ['l1', 'l2', 'launch', 'jump', ...air] as Step[], short = (g === 'Hastur' ? up.filter((x) => x !== 'l2') : up); return [
  { name: 'Light string', steps: s as Step[] }, { name: 'Launcher', steps: ['l1', 'l2', 'launch'] }, { name: 'Air combo', steps: up }, { name: 'Hit them off the bounce', steps: g === 'Hastur' ? [...up, 'l1'] : [...up, 'l1', 'l2'] }, { name: 'Bounce, then knock away', steps: [...short, 'l1', 'launch'] }]; };
const t = (name: string, steps: string): Trial => ({ name, steps: steps.split(' ') as Step[] });
/** The last five are each god's own. Found by trying thousands, then chosen by hand: each adds one idea to the one before. */
const OWN: Record<GodId, Trial[]> = {
  Cthulhu: [t('Special 3 in the middle', 'l1 m3 l1 l2 l3 launch'), t('Hold them with Special 2', 'l1 l2 l3 launch m2 heavy'), t('Special 3 starter', 'm3 l1 l2 launch jump a1 a2'), t('Charged start', 'smite dash l1 launch jump a1 a2 m2 l1 launch'), t('Everything into the Super', 'smite dash l1 l2 l3 launch jump a1 a2 wrath')],
  Nyarlathotep: [t('Special 3 holds them', 'l1 l2 launch m3 heavy l1'), t('Pull them in with Special 1', 'heavy m1 l1 launch jump a1 a2 a3'), t('Charged start', 'smite dash l1 l2 l3 launch jump a1 a2 a3'), t('Two specials', 'heavy m1 l1 launch jump a1 a2 a3 dash m2'), t('Everything into the Super', 'heavy dash m1 l1 launch jump dive jump a1 a2 a3 wrath')],
  Hastur: [t('Launch onto a trap', 'l1 launch m2 jump a1 a2'), t('Special 1 finish', 'l1 launch jump a1 a2 m1'), t('Charged start', 'smite dash jump a1 a2 l1 launch'), t('Mist after the bounce', 'smite dash jump a1 a2 m3 l1 l2 m1'), t('Everything into the Super', 'smite dash jump a1 a2 wrath')],
  Ithaqua: [t('Rise with the third Light', 'l1 l2 l3 a1 a2 a3 a4 l1'), t('Special 2 slam', 'l1 l2 launch heavy m2 dive'), t('Dash in the air to keep hitting', 'throw a1 a2 dash a1 a2 a3 a4'), t('Charged start', 'smite dash l1 launch jump a1 a2 a3 a4 m2'), t('Everything into the Super', 'smite dash l1 l2 launch jump a1 a2 dash a1 a2 a3 a4 wrath')],
  Zeus: [t('Lightning finish', 'l1 launch l1 l2 l3 m1'), t('Dash through with Special 2', 'l1 launch m2 l1 l2 l3'), t('Charged start', 'smite dash l1 l2 launch jump a1 a2 a3'), t('Special 2 after the bounce', 'smite dash l1 l2 launch jump a1 a2 a3 m2'), t('Everything into the Super', 'smite dash l1 l2 l3 launch jump a1 a2 a3 wrath')],
  Poseidon: [t('Wave finish', 'l1 launch l1 l2 l3 m1'), t('Special 2 starter', 'm2 jump a1 a2 a3 l1 l2 launch'), t('Charged start', 'smite dash l1 launch jump a1 a2 a3 l1 launch'), t('Bounce into Special 1', 'smite dash l1 l2 launch jump a1 a2 a3 m1'), t('Bounce into Special 3', 'smite dash l1 l2 launch jump a1 a2 a3 m3')],
  Mars: [t('Spears after the bounce', 'l1 l2 launch jump a1 a2 a3 m1'), t('Wolf holds them for a second string', 'l1 l2 l3 m3 l1 l2 launch jump a1 a2 a3'), t('Charged start', 'smite dash l1 l2 launch jump a1 a2 a3'), t('Two specials', 'l1 l2 m3 l1 launch jump a1 a2 a3 m1'), t('Everything into the Super', 'smite dash l1 l2 l3 launch jump a1 a2 a3 wrath')],
  Janus: [t('Doors after the bounce', 'l1 l2 launch jump a1 a2 a3 m1'), t('Doors as a starter', 'm1 l1 launch jump a1 a2 a3 l1 l2 launch'), t('Charged start', 'smite dash l1 l2 l3 launch jump a1 a2 a3'), t('Two specials', 'smite dash l1 launch jump a1 m1 jump a1 a2 a3 m2'), t('Two air combos and a door slam', 'smite dash jump a1 a2 a3 m1 l1 launch jump a1 m3')],
  Anubis: [t('Hold them with Special 2', 'l1 m2 l1 l2 l3 l4'), t('Special 3 after the bounce', 'l1 l2 launch jump a1 a2 a3 m3'), t('Charged start', 'smite dash l1 l2 launch jump a1 a2 a3 m1'), t('Two specials', 'smite m3 jump a1 a2 a3 m1'), t('Everything into the Super', 'heavy m2 dash l1 l2 launch jump a1 a2 a3 wrath')],
  Sekhmet: [t('Pounce finish', 'l1 l2 l3 l4 m1 heavy'), t('Slippery floor starter', 'm3 jump dive l1 launch jump a1 a2 a3 l1'), t('Charged start', 'smite dash l1 launch jump a1 a2 a3 l1 l2'), t('Two specials', 'smite m1 dash l1 launch jump a1 a2 a3 m2'), t('Two specials after the bounce', 'smite dash l1 l2 launch jump a1 a2 a3 m2 m1')],
};
export const TRIALS = Object.fromEntries((Object.keys(GODS) as GodId[]).map((g) => [g, [...basic(g), ...OWN[g]]])) as Record<GodId, Trial[]>;
