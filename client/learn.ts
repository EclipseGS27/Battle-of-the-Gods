// For somebody who has never played a fighting game: what to press, said at the moment it matters, a first lesson for each god, and one thing to try next time.
import { GODS, RULES as R, type GodId } from '../src/sim/data';
import type { Ev, Fight, Fighter, Rule } from '../src/sim/sim';
import { KEYS, type Keys } from './binds';
export { KEYS, type Keys };
type Task = { say: (k: Keys) => string; done: (e: Ev, s: Fight, i: number) => boolean; /** The dummy swings a slow Heavy while this is asked. */ swing?: boolean; /** The dummy blocks while this is asked. */ guards?: boolean };
const hit = (m: string, ent = false) => (e: Ev, _s: Fight, i: number) => e.k === 'hit' && e.a === i && (ent ? e.ent === m : e.m === m && !e.ent), rule = (k: Ev['k']) => (e: Ev, _s: Fight, i: number) => e.k === k && 'i' in e && e.i === i;
const law = (r: Rule, n = 0) => (e: Ev, _s: Fight, i: number) => e.k === 'law' && e.r === r && e.i === i && e.n >= n;
/** Everyone learns these. */
const FIRST: Task[] = [{ say: (k) => `${k.light}, again and again: finish the string`, done: (e, s, i) => hit(GODS[s.fs[i].god].string.at(-1)!)(e, s, i) }, { say: (k) => `After a Light lands, ${k.heavy}: send them up`, done: hit('launch') }, { say: (k) => `Then ${k.jump}, and ${k.light} in the air`, done: hit('a1') }, { swing: true, say: (k) => `The dummy swings. Hold ${k.aegis}: block`, done: (e, _s, i) => e.k === 'block' && e.v === i }, { guards: true, say: (k) => `Now it blocks. ${k.grab}: grab and throw`, done: hit('throw') }, { guards: true, say: (k) => `Hold ${k.heavy}, let go: a Smite breaks a block too`, done: (e, _s, i) => e.k === 'broken' && e.a === i }, { swing: true, say: (k) => `When its fist glints, press ${k.aegis} just in time`, done: (e, _s, i) => e.k === 'parry' && e.v === i }];
/** And these are nobody else's. */
const OWN: Record<GodId, Task[]> = {
  Cthulhu: [{ say: (k) => `${k.dash} towards them: sink, and come up under them`, done: hit('surface') }, { say: () => 'Keep hitting until Dread is full, and wake', done: rule('rule') }],
  Nyarlathotep: [{ say: (k) => `A Miracle (${k.m[0]}) hides a double. Then ${k.heavy}: it strikes too`, done: hit('double', true) }, { say: (k) => `${k.heavy}, then ${k.dash} at once: the Heavy was a lie`, done: rule('feint') }],
  Hastur: [{ say: (k) => `Hit from far off. Hold ${k.jump} in the air to float`, done: hit('l2') }, { say: () => 'Write all six letters over them', done: (e) => e.k === 'spoken' }],
  Ithaqua: [{ say: (k) => `In the air, ${k.heavy}: land on them and bounce`, done: rule('bounce') }, { say: () => 'Five blows in the air without landing', done: rule('rule') }],
  Zeus: [{ say: (k) => `Each Light leaves a charge. Then ${k.heavy}: they all go off`, done: law('static') }, { say: (k) => `${k.dash} straight through them: lightning leaves a charge too`, done: (e, s, i) => law('charge')(e, s, i) && s.fs[i].act === 'dash' }],
  Poseidon: [{ say: (k) => `Your blows and your ${k.dash} leave water. Fight standing in it`, done: (e, s, i) => e.k === 'hit' && e.a === i && s.wet(s.fs[i]) }, { say: (k) => `${k.m[0]}: a wave that carries them off`, done: hit('breaker', true) }],
  Mars: [{ say: () => 'Every blow raises a legionary. Raise five', done: law('raise', 5) }, { say: (k) => `${k.heavy}: the whole legion strikes with you`, done: law('legion') }],
  Janus: [{ say: (k) => `Any Miracle (${k.m[1]}) turns his head: quick face, strong face`, done: law('face') }, { say: (k) => `${k.m[0]} opens two doors. Walk into one`, done: law('gate') }],
  Anubis: [{ say: (k) => `Close by, ${k.m[1]}: take them by the throat and shut the lid`, done: hit('m2') }, { say: (k) => `From far off, ${k.m[2]}: sink, and rise behind them`, done: hit('m3') }],
  Sekhmet: [{ say: () => 'Keep hitting: each blow makes her faster, until she burns', done: law('thirst') }, { say: (k) => `${k.m[2]}: drink, before it eats her`, done: law('drink') }],
};
export class Lesson {
  readonly tasks: Task[]; at = 0; just = 0;
  constructor(readonly s: Fight, readonly i: number, readonly k: Keys) { this.tasks = [...FIRST, ...OWN[s.fs[i].god]]; }
  /** Any task can be done early, but they are ticked off in order. True when one was. */
  step(ev: Ev[]) { const t = this.tasks[this.at]; if (this.just) this.just--; if (!t || !ev.some((e) => t.done(e, this.s, this.i))) return false; this.at++; this.just = 50; return true; }
  /** What the training dummy holds down. */
  get guards() { return !!this.tasks[this.at]?.guards; }
  get swing() { const t = this.tasks[this.at], d = this.s.fs[1 - this.i]; return !!t?.swing && !!d && Math.hypot(d.x - this.s.fs[this.i].x, d.z - this.s.fs[this.i].z) < 4 && this.s.tick % 130 < 2; }
}
/** One short order in the middle of the fight, and only when it would help. It goes quiet once a player has shown they know. */
export class Prompt {
  private known = { dash: 0, jump: 0, wrath: 0, tech: 0, grab: 0, block: 0 }; text = '';
  constructor(readonly s: Fight, readonly i: number, readonly k: Keys) {}
  /** A slow blow that will land here: time enough to read a word and press a key. */
  private coming(f: Fighter, g: Fighter) { const m = this.s.move(g); return !!m?.hits?.length && (g.act === 'heavy' || m.hits[0].at >= 14) && g.act !== 'throw' && g.t < m.hits[0].at && Math.hypot(g.x - f.x, g.z - f.z) < 5 || g.act === 'charge' && Math.hypot(g.x - f.x, g.z - f.z) < 5; }
  step(ev: Ev[]) {
    const f = this.s.fs[this.i], n = this.known, g = this.s.fs[f.target]; for (const e of ev) { if (e.k === 'tech' && e.v === this.i) n.tech++; if (e.k === 'grab' && e.a === this.i) n.grab++; if ((e.k === 'block' || e.k === 'parry') && e.v === this.i) n.block++; if (!('i' in e) || e.i !== this.i) continue; if (e.k === 'blink') n.dash++; if (e.k === 'omen') n.wrath++; if (e.k === 'jump' && f.airs === 0 && f.combo === 0 && this.text.startsWith(this.k.jump)) n.jump++; }
    if (this.s.over >= 0) { this.text = ''; return; } const held = f.act === 'hurt' || f.act === 'fly'; this.text = f.act === 'held' && f.t <= R.tech && n.tech < 5 ? `${this.k.grab}: break free` : held && f.combo > 1 && f.div >= R.blink && n.dash < 4 ? `${this.k.dash}: get out` : f.act === 'launch' && f.landed && n.jump < 4 ? `${this.k.jump}: follow them up` : f.worship >= 100 && f.act !== 'wrath' && !held && n.wrath < 2 ? `${this.k.wrath}: ${GODS[f.god].moves.wrath.name}` : g?.act === 'guard' && g.t > 25 && n.grab < 3 && Math.hypot(g.x - f.x, g.z - f.z) < 3.4 && !this.s.move(f) ? `${this.k.grab}: grab them` : n.block < 3 && f.act === 'idle' && g && this.coming(f, g) ? `Hold ${this.k.aegis}: block` : '';
  }
}
/** Watches one player through a match, and has one thing to say at the end. */
export class Coach {
  private n = { parry: 0, blink: 0, stuck: 0, full: 0, wrath: 0, m: 0, smite: 0, launch: 0, a: 0, broken: 0, rule: 0, empty: 0, hits: 0, block: 0, held: 0, walls: 0 };
  constructor(readonly s: Fight, readonly i: number, readonly k: Keys) {}
  step(ev: Ev[]) {
    const f = this.s.fs[this.i], n = this.n; if (f.worship >= 100) n.full++; if ((f.act === 'hurt' || f.act === 'fly') && f.combo > 2 && f.div >= R.blink) n.stuck++;
    for (const e of ev) { if (e.k === 'block') { if (e.v === this.i) n.block++; else if (e.a === this.i) n.walls++; } else if (e.k === 'grab') { if (e.v === this.i) n.held++; else if (e.a === this.i) n.walls = -99; } else if (e.k === 'tech' && e.v === this.i) n.held -= 1; else if (e.k === 'parry' && e.v === this.i) n.parry++; else if (e.k === 'broken' && e.v === this.i) n.broken++; else if (e.k === 'hit' && e.a === this.i) { n.hits++; if (e.m === 'smite') n.smite++; if (e.m === 'launch') n.launch++; if (e.m === 'a1') n.a++; if (e.ent === 'double' || ((this.s.fs[this.i].god === 'Anubis' || this.s.fs[this.i].god === 'Poseidon') && /^m\d$/.test(e.m))) n.rule++; if (e.held === undefined && this.s.fs[e.v].act === 'aegis') n.broken++; } else if (e.k === 'spoken') n.rule++; else if ('i' in e && e.i === this.i) { if (e.k === 'blink') n.blink++; if (e.k === 'omen') n.wrath++; if (e.k === 'rule' || (e.k === 'law' && ['static', 'legion', 'face', 'drink'].includes(e.r))) n.rule++; if (e.k === 'empty') n.empty++; if (e.k === 'act' && /^m\d$/.test(e.act)) n.m++; } }
  }
  get tip(): string {
    const n = this.n, k = this.k, g = this.s.fs[this.i].god; if (n.full > 480) return `Your Wrath sat ready for ${Math.round(n.full / 60)} seconds. Press ${k.wrath} as soon as it glows.`;
    if (n.stuck > 200 && n.blink < 2) return `When they have you, press ${k.dash}: you come out behind them.`; if (n.held > 2) return `You were thrown ${n.held} times. As they take hold, press ${k.grab}.`; if (n.walls > 9) return `They blocked ${n.walls} of your blows. ${k.grab}: a grab goes through a block.`; if (n.block + n.parry < 2) return `You never blocked. Hold ${k.aegis} when they come at you.`; if (n.m < 3) return `You used ${n.m === 0 ? 'no Miracles' : `only ${n.m}`}. ${k.m.join(', ')}: the gold bar fills again by itself.`;
    if (n.rule < 2) return { Cthulhu: 'Trade blows with him. Being hit fills Dread, and awake he cannot be stopped by Lights.', Nyarlathotep: `Each Miracle hides a double. Follow one with ${k.heavy}, and it strikes from behind.`, Hastur: 'Stay far off and keep the letters coming. At the sixth his name is spoken.', Ithaqua: `Finish the string with ${k.light} once more: Ithaqua goes up with them, and hits harder there.`,
      Zeus: `Two or three Lights, then ${k.heavy}: the charges go off and jump to whoever is near.`, Poseidon: 'Stay on your own water. You are faster, longer and stronger there.', Mars: `Land blows to raise the legion, then ${k.heavy}: they all strike with you.`, Janus: `Use a Miracle to change faces: the young one is quick, the old one finishes with ${k.heavy}.`, Anubis: `Whoever has hurt the most, you hurt the most. Seal them in with ${k.m[1]} when they come close.`, Sekhmet: `When she burns, press ${k.m[2]}: it heals her more the thirstier she was.` }[g];
    if (n.launch > 1 && n.a < 2) return `After you send them up, press ${k.jump} and hit them again in the air.`; if (n.empty > 6) return 'The gold bar was empty often. Wait for it before the next Miracle.'; if (n.smite < 1) return `Hold ${k.heavy}: a Smite goes through one Light, and breaks any block.`; if (n.parry < 1) return `When a Heavy glints, press ${k.aegis} just in time. It turns the blow round and leaves them open.`;
    return `After a blow lands, ${k.dash} carries you straight into the next one.`;
  }
}
