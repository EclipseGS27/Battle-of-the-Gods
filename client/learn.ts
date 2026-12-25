// For somebody who has never played a fighting game: what to press, said at the moment it matters, the tutorial with everything each god can do, and one thing to try next time.
import { GODS, RULES as R, type Dash, type GodId } from '../src/sim/data';
import { B, type Ev, type Fight, type Fighter, type Input, type Rule } from '../src/sim/sim';
import { KEYS, type Keys } from './binds';
export { KEYS, type Keys };
/** Keys stand in [brackets], which the page turns into key caps. */
export interface Task { name: string; say: (k: Keys) => string; /** What it is good for, in plain words. */ why: string; done: (e: Ev, s: Fight, i: number) => boolean; /** The dummy walks up and swings a slow Heavy while this is asked. */ swing?: boolean; /** It blocks. */ guards?: boolean; /** It walks up and hits with Lights. */ mobs?: boolean; /** Starts with a full Super meter. */ full?: boolean }
const hit = (m: string) => (e: Ev, _s: Fight, i: number) => e.k === 'hit' && e.a === i && e.m === m, is = (k: Ev['k']) => (e: Ev, _s: Fight, i: number) => e.k === k && 'i' in e && e.i === i;
const law = (r: Rule, n = 0) => (e: Ev, _s: Fight, i: number) => e.k === 'law' && e.r === r && e.i === i && e.n >= n;
/** Everyone learns these. */
const FIRST: Task[] = [
  { name: 'Light', say: (k) => `Press [${k.light}] again and again.`, why: 'Lights are your fastest attack. They chain into a string of hits.', done: (e, s, i) => hit(GODS[s.fs[i].god].string.at(-1)!)(e, s, i) },
  { name: 'Launcher', say: (k) => `Hit with [${k.light}] twice, then press [${k.heavy}].`, why: 'A Heavy right after a Light sends the enemy into the air.', done: hit('launch') },
  { name: 'Air combo', say: (k) => `After the launcher, press [${k.jump}], then [${k.light}] until they are slammed down.`, why: 'You follow them up and keep hitting. The last air hit slams them into the floor.', done: (e, s, i) => hit(GODS[s.fs[i].god].air.at(-1)!)(e, s, i) },
  { name: 'After the slam', say: (k) => `Do the air combo again. When they bounce off the floor, hit them with [${k.light}].`, why: 'They bounce once in each combo, so you get one more chance to hit. End with a Heavy, a special or your Super.', done: (e, s, i) => e.k === 'hit' && e.a === i && !!(s.fs[e.v].spent & 2) },
  { name: 'Block', swing: true, say: (k) => `Hold [${k.aegis}] when the dummy attacks.`, why: 'Blocking is free. It stops everything except grabs, charged Heavies and a few specials.', done: (e, _s, i) => e.k === 'block' && e.v === i },
  { name: 'Perfect block', swing: true, say: (k) => `Press [${k.aegis}] just before the attack hits.`, why: 'It stuns the attacker, so you can hit them for free. You also gain 25 Energy.', done: (e, _s, i) => e.k === 'parry' && e.v === i },
  { name: 'Grab', guards: true, say: (k) => `The dummy is blocking. Walk up and press [${k.grab}].`, why: 'A grab goes through a block. If someone grabs you, press the same button at once to break free.', done: hit('throw') },
  { name: 'Charged Heavy', guards: true, say: (k) => `Hold [${k.heavy}] for half a second, then let go.`, why: `It is slow, but it breaks a block and hits very hard. Landing it gives you ${R.smitePays} Energy, and the next ${R.smiteFull} hits of the combo do full damage.`, done: (e, _s, i) => e.k === 'broken' && e.a === i },
  { name: 'Dash after a charged Heavy', say: (k) => `Land a charged Heavy, then press [${k.dash}].`, why: 'This dash is free and always reaches the enemy. The fight goes into slow motion, so you have time to start a combo.', done: is('chase') },
  { name: 'Combo breaker', mobs: true, say: (k) => `Let the dummy hit you twice, then press [${k.dash}].`, why: 'It stops the combo and throws the enemy back. It is free, but you only have one each round. It does not work against a Super.', done: is('blink') }];
const DASH: Record<Dash['kind'], string> = { sink: 'Sinks into the floor, where nothing can hit you, and comes up with an attack.', step: 'A very short teleport.', glide: 'A long, low glide.', gust: 'The fastest dash. You get two free ones in the air. They fly at the enemy, up or down, and you can start your air Lights again after each.', bolt: 'Goes through enemies and puts a charge on them.', surf: 'A long slide that leaves water behind.', shield: 'A shield in front stops attacks while you move.', door: 'Goes through a door and comes out behind an enemy who is close.', shade: 'Nothing can hit you for almost the whole dash.', pounce: 'A low leap. You can attack out of it very early.' };
/** The one thing each god has that no other has. */
const RULE: Record<GodId, Omit<Task, 'name' | 'why'>> = {
  Cthulhu: { say: () => 'Keep hitting until the Rage meter is full.', done: is('rule') },
  Nyarlathotep: { say: (k) => `Use a special ([${k.m[0]}]) to store a clone. Then hit with [${k.light}] and press [${k.heavy}].`, done: (e, _s, i) => e.k === 'hit' && e.a === i && e.ent === 'double' },
  Hastur: { say: () => 'Hit the dummy until it has six marks.', done: (e) => e.k === 'spoken' },
  Ithaqua: { say: (k) => `Launch the dummy, jump, and hit it three times in the air with [${k.light}].`, done: (e, s, i) => e.k === 'hit' && e.a === i && s.fs[i].rule >= 3 },
  Zeus: { say: (k) => `Hit with [${k.light}] once or twice, then press [${k.m[0]}].`, done: law('static') },
  Poseidon: { say: () => 'Hit the dummy to leave water, then hit it again while you stand in the water.', done: (e, s, i) => e.k === 'hit' && e.a === i && s.wet(s.fs[i]) },
  Mars: { say: (k) => `Hit until you have 5 soldiers. Then land a Heavy: stop for a moment and press [${k.heavy}] on its own.`, done: law('legion', 5) },
  Janus: { say: (k) => `Use any special, such as [${k.m[1]}], to switch his face.`, done: law('face') },
  Anubis: { say: (k) => `Hit the dummy with [${k.light}]. The meter by your name shows your extra damage.`, done: hit('l1') },
  Sekhmet: { say: () => 'Keep hitting until the Blood Rage meter is full.', done: law('thirst') },
};
/** And then everything this god can do, one at a time. */
function own(g: GodId): Task[] {
  const G = GODS[g], m = G.moves, special = (id: 'm1' | 'm2' | 'm3', n: number): Task => ({ name: `Special ${n + 1}: ${m[id].name}`, say: (k) => `Press [${k.m[n]}]${m[id].drink ? '' : ' and hit the dummy'}. It costs ${m[id].cost} Energy.`, why: m[id].does!, done: m[id].drink ? law('drink') : hit(id) });
  return [{ ...RULE[g], name: `${g} only: ${G.rule.name}`, why: G.rule.about }, { name: 'Dash', say: (k) => `Press [${k.dash}] while moving. It costs ${G.dash.cost} Energy.`, why: `${DASH[G.dash.kind]} Press it after a hit lands to run after the enemy and keep the combo going.`, done: (e, _s, i) => e.k === 'act' && e.i === i && e.act === 'dash' },
    special('m1', 0), special('m2', 1), special('m3', 2), { name: `Throw: ${m.throw.name}`, say: (k) => `Grab the dummy with [${k.grab}].`, why: `Every god throws differently. ${m.throw.does}`, done: hit('throw') },
    { name: `Super: ${m.wrath.name}`, full: true, say: (k) => `Your Super meter is full. Press [${k.wrath}].`, why: `${m.wrath.does} It can be blocked. If it misses or is blocked, you keep half the meter. The meter fills when you deal or take damage.`, done: (e, _s, i) => e.k === 'scene' && e.a === i }];
}
export class Lesson {
  readonly tasks: Task[]; at = 0; /** The step is done, and waits for the player to go on. */ passed = false;
  constructor(readonly s: Fight, readonly i: number) { this.tasks = [...FIRST, ...own(s.fs[i].god)]; }
  get task(): Task | undefined { return this.tasks[this.at]; }
  /** True when the task being asked for was just done. */
  step(ev: Ev[]) { const t = this.task; if (!t || this.passed || !ev.some((e) => t.done(e, this.s, this.i))) return false; this.passed = true; return true; }
  next() { this.passed = false; this.at++; }
  /** What the training dummy holds down. */
  dummy(): Input {
    const t = this.task, s = this.s, d = s.fs[1 - this.i], f = s.fs[this.i], o: Input = { x: 0, z: 0, b: 0 }; if (!t || !d) return o; if (t.guards) o.b = B.aegis; if (!t.swing && !t.mobs) return o;
    const x = f.x - d.x, z = f.z - d.z, far = Math.max(.01, Math.hypot(x, z)); if (far > 1.7) { o.x = x / far * .8; o.z = z / far * .8; } if (far < 2.8) o.b = t.swing ? (s.tick % 110 < 2 ? B.heavy : 0) : s.tick % 160 < 90 && s.tick % 6 < 2 ? B.light : 0; return o;
  }
}
/** Every move of a god with its key, for the practice panel and the pause. */
export function moves(g: GodId, k: Keys): [string, string, string][] { const m = GODS[g].moves; return [['', GODS[g].rule.name, GODS[g].rule.about], ...(['m1', 'm2', 'm3'] as const).map((id, n): [string, string, string] => [k.m[n], `${m[id].name} (${m[id].cost})`, m[id].does!]), [k.dash, `Dash (${GODS[g].dash.cost})`, DASH[GODS[g].dash.kind]], [k.grab.split(' or ')[0], m.throw.name!, `Throw. ${m.throw.does}`], [k.wrath, `Super: ${m.wrath.name}`, m.wrath.does!]]; }
/** One short order in the middle of the fight, and only when it would help. It goes quiet once a player has shown they know. */
export class Prompt {
  private known = { dash: 0, jump: 0, wrath: 0, tech: 0, grab: 0, block: 0, chase: 0 }; text = ''; /** How long the Super has been ready: said for a while, then only its meter says it. */ private full = 0;
  constructor(readonly s: Fight, readonly i: number, readonly k: Keys) {}
  /** A slow blow that will land here: time enough to read a word and press a key. */
  private coming(f: Fighter, g: Fighter) { const m = this.s.move(g); return !!m?.hits?.length && (g.act === 'heavy' || m.hits[0].at >= 14) && g.act !== 'throw' && g.t < m.hits[0].at && Math.hypot(g.x - f.x, g.z - f.z) < 5 || g.act === 'charge' && Math.hypot(g.x - f.x, g.z - f.z) < 5; }
  step(ev: Ev[]) {
    const f = this.s.fs[this.i], n = this.known, g = this.s.fs[f.target]; for (const e of ev) { if (e.k === 'tech' && e.v === this.i) n.tech++; if (e.k === 'grab' && e.a === this.i) n.grab++; if ((e.k === 'block' || e.k === 'parry') && e.v === this.i) n.block++; if (!('i' in e) || e.i !== this.i) continue; if (e.k === 'blink') n.dash++; if (e.k === 'chase') n.chase++; if (e.k === 'omen') n.wrath++; if (e.k === 'jump' && f.airs === 0 && f.combo === 0 && this.text.startsWith(this.k.jump)) n.jump++; }
    this.full = f.worship >= 100 ? this.full + 1 : 0; if (this.s.over >= 0 || this.s.wait > 0) { this.text = ''; return; } const held = f.act === 'hurt' || f.act === 'fly'; this.text = f.act === 'held' && f.t <= R.tech && n.tech < 5 ? `${this.k.grab}: break free` : held && f.combo > 1 && f.breaker > 0 && n.dash < 4 ? `${this.k.dash}: combo breaker` : f.act === 'smite' && f.landed && n.chase < 5 ? `${this.k.dash}: free dash` : f.act === 'launch' && f.landed && n.jump < 4 ? `${this.k.jump}: follow them up` : f.worship >= 100 && f.act !== 'wrath' && !held && n.wrath < 2 && this.full % 900 < 200 ? `${this.k.wrath}: Super` : g?.act === 'guard' && g.t > 25 && n.grab < 3 && Math.hypot(g.x - f.x, g.z - f.z) < 3.4 && !this.s.move(f) ? `${this.k.grab}: grab them` : n.block < 3 && f.act === 'idle' && g && this.coming(f, g) ? `Hold ${this.k.aegis}: block` : '';
  }
}
/** Watches one player through a match, and has one thing to say at the end. */
export class Coach {
  private n = { parry: 0, blink: 0, stuck: 0, full: 0, wrath: 0, m: 0, smite: 0, launch: 0, a: 0, broken: 0, rule: 0, empty: 0, hits: 0, block: 0, held: 0, walls: 0 };
  constructor(readonly s: Fight, readonly i: number, readonly k: Keys) {}
  step(ev: Ev[]) {
    const f = this.s.fs[this.i], n = this.n; if (f.worship >= 100) n.full++; if ((f.act === 'hurt' || f.act === 'fly') && f.combo > 2 && f.breaker > 0) n.stuck++;
    for (const e of ev) { if (e.k === 'block') { if (e.v === this.i) n.block++; else if (e.a === this.i) n.walls++; } else if (e.k === 'grab') { if (e.v === this.i) n.held++; else if (e.a === this.i) n.walls = -99; } else if (e.k === 'tech' && e.v === this.i) n.held -= 1; else if (e.k === 'parry' && e.v === this.i) n.parry++; else if (e.k === 'broken' && e.v === this.i) n.broken++; else if (e.k === 'hit' && e.a === this.i) { n.hits++; if (e.m === 'smite') n.smite++; if (e.m === 'launch') n.launch++; if (e.m === 'a1') n.a++; if (e.ent === 'double' || ((this.s.fs[this.i].god === 'Anubis' || this.s.fs[this.i].god === 'Poseidon') && /^m\d$/.test(e.m))) n.rule++; if (e.held === undefined && this.s.fs[e.v].act === 'aegis') n.broken++; } else if (e.k === 'spoken') n.rule++; else if ('i' in e && e.i === this.i) { if (e.k === 'blink') n.blink++; if (e.k === 'omen') n.wrath++; if (e.k === 'rule' || (e.k === 'law' && ['static', 'legion', 'face', 'drink'].includes(e.r))) n.rule++; if (e.k === 'empty') n.empty++; if (e.k === 'act' && /^m\d$/.test(e.act)) n.m++; } }
  }
  get tip(): string {
    const n = this.n, k = this.k, g = this.s.fs[this.i].god; if (n.full > 480) return `Your Super was ready for ${Math.round(n.full / 60)} seconds. Press ${k.wrath} when the meter is full.`;
    if (n.stuck > 200 && n.blink < 1) return `When you are caught in a combo, press ${k.dash} for a combo breaker. It is free, once each round.`; if (n.held > 2) return `You were thrown ${n.held} times. Press ${k.grab} as soon as they grab you to break free.`; if (n.walls > 9) return `They blocked ${n.walls} of your attacks. Press ${k.grab}: a grab goes through a block.`; if (n.block + n.parry < 2) return `You almost never blocked. Hold ${k.aegis} when they attack. It is free.`; if (n.m < 3) return `You used ${n.m === 0 ? 'no specials' : `only ${n.m} special${n.m > 1 ? 's' : ''}`}. Press ${k.m.join(', ')}. They cost Energy, which refills by itself.`;
    if (n.rule < 2) return `${GODS[g].rule.name}: ${GODS[g].rule.about}`;
    if (n.launch > 1 && n.a < 2) return `After you launch them, press ${k.jump} and keep hitting them in the air.`; if (n.empty > 6) return 'You often had no Energy left. Wait for the yellow bar to refill before the next special.'; if (n.smite < 1) return `Hold ${k.heavy} for a charged Heavy. It breaks a block, and the dash after it is free.`; if (n.parry < 1) return `Press ${k.aegis} just before an attack hits for a perfect block. It stuns the attacker.`;
    return `After a hit lands, press ${k.dash} to run after them and keep the combo going. Try the combo trials in Practice.`;
  }
}
