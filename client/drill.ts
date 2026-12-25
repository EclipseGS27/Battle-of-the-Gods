// Practice in three kinds: the tutorial, the ten combo trials of a god, and free practice with the list of moves. Holds the panel at the side, says what the dummy does, and plays a trial when asked to show it.
import { GODS } from '../src/sim/data';
import { B, type Ev, type Fight, type Input } from '../src/sim/sim';
import { Demo, press, Run, TRIALS, walks, type Press, type Step } from '../src/sim/trials';
import type { Keys } from './binds'; import { Lesson, moves } from './learn';

export type Kind = 'learn' | 'trials' | 'free';
export const KINDS: [Kind, string, string][] = [['learn', 'Tutorial', 'Learn the controls and what every move of this god does'], ['trials', 'Combo trials', 'Ten combos for this god, from easy to hard'], ['free', 'Free practice', 'Hit a dummy, with the list of moves beside you']];
const caps = (t: string) => t.replace(/\[(.+?)\]/g, (_, k: string) => k.split(' or ').map((x) => `<kbd>${x}</kbd>`).join(' or '));
const saved = (): Record<string, number[]> => { try { return JSON.parse(localStorage.getItem('trials') ?? '{}'); } catch { return {}; } };
/** The list of moves, as rows. */
export const list = (g: keyof typeof GODS, k: Keys) => `<dl>${moves(g, k).map(([key, n, about]) => `<dt>${key ? `<kbd>${key}</kbd> ` : ''}${n}</dt><dd>${about}</dd>`).join('')}</dl>`;

export class Drill {
  readonly root = document.createElement('div'); lesson?: Lesson; private run!: Run; private demo: Demo | null = null; private n = 0; private held = false; private pause = 0; private drawn = ''; /** The trial was done, and waits for the player to go on. */ private passed = false; private walks: boolean[] = [];
  constructor(readonly s: Fight, readonly i: number, private k: Keys, public kind: Kind) { this.root.className = 'lesson'; this.root.style.setProperty('--c', GODS[this.god].color); const done = this.done; if (kind === 'trials') this.n = Math.max(0, TRIALS[this.god].findIndex((_, n) => !done.includes(n))); this.to(kind); }
  private get god() { return this.s.fs[this.i].god; }
  private get trial() { return TRIALS[this.god][this.n]; }
  private get done() { return saved()[this.god] ?? []; }
  to(kind: Kind, n = this.n) { this.kind = kind; this.n = n; this.demo = null; this.passed = false; this.walks = walks(this.god, this.s.fs[1 - this.i].god, this.trial.steps); this.lesson = kind === 'learn' ? new Lesson(this.s, this.i) : undefined; this.again(); }
  /** Both back to the middle, and the trial from its first step. */
  private again(show = false) { this.pause = 0; this.s.drill(2.2, this.kind === 'trials' ? (this.trial.steps.includes('wrath') ? 100 : 0) : this.lesson?.task?.full ? 100 : 0); this.run = new Run(this.trial.steps, this.i); this.demo = show ? new Demo(this.run) : null; this.draw(); }
  /** What the player holds down goes through here: the change of target has nothing to do in practice, so it skips a step or asks to be shown. */
  mine(n: Input): Input {
    const on = !!(n.b & B.swap), fresh = on && !this.held; this.held = on; if (fresh && this.kind === 'learn' && this.lesson!.task) { this.lesson!.next(); this.again(); } if (fresh && this.kind === 'trials') { if (this.passed && this.n < 9) this.to('trials', this.n + 1); else this.again(!this.demo); }
    return this.demo ? this.demo.think(this.s) : { ...n, b: n.b & ~B.swap };
  }
  dummy(): Input { return this.lesson?.dummy() ?? { x: 0, z: 0, b: 0 }; }
  /** Something to call out, or nothing. */
  step(ev: Ev[]): string {
    let say = ''; if (this.kind === 'learn') { if (this.lesson!.step(ev)) say = this.lesson!.at === this.lesson!.tasks.length - 1 ? 'Tutorial complete' : 'Good'; }
    else if (this.kind === 'trials') { const r = this.run.step(ev, this.s); if (r === 'done') { this.pause = 100; if (!this.demo) { this.passed = true; say = `Trial ${this.n + 1} complete`; const all = saved(); all[this.god] = [...new Set([...this.done, this.n])]; try { localStorage.setItem('trials', JSON.stringify(all)); } catch { /* a private window forgets */ } } } else if (r === 'lost') { this.pause = 45; if (!this.demo && this.run.at > 1) say = 'Combo dropped, try again'; }
      if (this.pause && !this.s.scene && !--this.pause) this.again(); }
    this.draw(); return say;
  }
  relabel() { this.drawn = ''; this.draw(); }
  private word(x: Step) { const g = GODS[this.god], m = g.moves; return x === 'launch' ? 'Heavy' : x === 'dive' ? 'Heavy in the air' : x === 'heavy' ? 'Heavy' : x === 'smite' ? 'Hold Heavy, let go when it flashes' : x === 'throw' ? 'Grab' : x === 'jump' ? 'Jump' : x === 'dash' ? 'Dash' : x === 'surface' ? 'Comes up by itself' : x[0] === 'a' ? 'Light in the air' : x[0] === 'l' ? 'Light' : x === 'wrath' ? `Super: ${m.wrath.name}` : m[x as 'm1'].name!; }
  private key(p: Press | null) { const k = this.k; return !p ? '' : p === 'hold' ? k.heavy : p === 'm1' ? k.m[0] : p === 'm2' ? k.m[1] : p === 'm3' ? k.m[2] : k[p].split(' or ')[0]; }
  private draw() {
    const k = this.k, l = this.lesson, tab = `<kbd>${k.swap}</kbd>`; let h = '';
    if (l) { const t = l.task, n = l.tasks.length; h = t ? `<small>Tutorial, step ${l.at + 1} of ${n}</small><u><i style="width:${(l.at + (l.passed ? 1 : 0)) / n * 100}%"></i></u><h3>${t.name}</h3><p class="do">${caps(t.say(k))}</p><p>${t.why}</p>${l.passed ? `<p class="next"><b>Done</b> ${tab} ${l.at + 1 < n ? 'Next step' : 'Finish'}</p><p class="skip">Or keep practicing this one.</p>` : `<p class="skip">${tab} Skip this step</p>`}` : `<small>Tutorial</small><h3>Complete</h3><p>You have used every move of ${this.god}.</p><p>Press <kbd>Esc</kbd> to choose Combo trials or start a fight.</p>`; }
    else if (this.kind === 'trials') { const rows: { x: Step; w: string; from: number; n: number; walk: boolean }[] = []; this.run.steps.forEach((x, i) => { const w = this.word(x), last = rows.at(-1); if (last && last.w === w && !this.walks[i]) last.n++; else rows.push({ x, w, from: i, n: 1, walk: this.walks[i] }); }); const at = this.run.at;
      h = `<small>${this.demo ? 'Watch: ' : ''}Combo trial ${this.n + 1} of 10${this.done.includes(this.n) ? ', completed' : ''}</small><h3>${this.trial.name}</h3><ol>${rows.map((r) => `<li class="${at >= r.from + r.n ? 'done' : at >= r.from ? 'at' : ''}"><kbd>${this.key(press(r.x))}</kbd><span>${r.walk ? '<i>Move toward them, then</i>' : ''}${r.w}</span>${r.n > 1 ? `<b>${Math.min(r.n, Math.max(0, at - r.from))} / ${r.n}</b>` : ''}</li>`).join('')}</ol>${this.passed && !this.demo ? `<p class="next"><b>Done</b> ${this.n < 9 ? `${tab} Next trial` : 'That was the last trial.'}</p><p class="skip">Or do it again.</p>` : `<p class="skip">${tab} ${this.demo ? 'Try it yourself' : 'Show me'}</p>`}`; }
    else h = `<small>Free practice</small><h3>${this.god}</h3>${list(this.god, k)}`;
    if (h !== this.drawn) { this.drawn = h; this.root.innerHTML = h; }
  }
  /** For the pause: the three kinds, and the ten trials. */
  menu(go: () => void) {
    const e = document.createElement('div'), done = this.done; e.innerHTML = `<div class="drills" role="group" aria-label="Practice">${KINDS.map(([k, n]) => `<button data-kind="${k}" aria-pressed="${k === this.kind}">${n}</button>`).join('')}</div>${this.kind === 'trials' ? `<p>Choose a trial</p><div class="drills" role="group" aria-label="Combo trials">${TRIALS[this.god].map((t, n) => `<button data-trial="${n}" class="${done.includes(n) ? 'ok' : ''}" aria-pressed="${n === this.n}">${n + 1}. ${t.name}</button>`).join('')}</div>` : ''}`;
    e.onclick = (x) => { const b = (x.target as HTMLElement).closest('button'); if (!b) return; if (b.dataset.kind) this.to(b.dataset.kind as Kind); else this.to('trials', +b.dataset.trial!); go(); }; return e;
  }
}
