// What each of them did in a fight, counted off its events, and the table of it that stands beside the winner.
import { GODS } from '../src/sim/data';
import type { Ev, Fight } from '../src/sim/sim';
import { SEAT } from './stage';

export interface Count { dealt: number; combo: number; perfect: number; supers: number; breaks: number }
export class Tally {
  readonly of: Count[]; ticks = 0;
  constructor(readonly s: Fight) { this.of = s.fs.map(() => ({ dealt: 0, combo: 0, perfect: 0, supers: 0, breaks: 0 })); }
  step(ev: Ev[]) {
    if (this.s.over < 0 && !this.s.wait) this.ticks++;
    for (const e of ev) { if (e.k === 'hit' && e.a >= 0 && e.a !== e.v) { const c = this.of[e.a]; c.dealt += e.dmg; c.combo = Math.max(c.combo, e.combo); } else if (e.k === 'parry') this.of[e.v].perfect++; else if (e.k === 'scene') this.of[e.a].supers++; else if (e.k === 'broken') this.of[e.a].breaks++; }
  }
  /** Minutes and seconds of fighting. */
  get time() { return clock(this.ticks); }
  /** Two of them stand side by side with a bar each way, four stand in rows. */
  table() {
    const { s } = this, rows: [string, (i: number) => number][] = [...(s.mode === 'war' ? [['KOs', (i: number) => s.fs[i].souls]] as [string, (i: number) => number][] : []), ['Damage', (i) => Math.round(this.of[i].dealt)], ['Longest combo', (i) => this.of[i].combo], ['Perfect blocks', (i) => this.of[i].perfect], ['Blocks broken', (i) => this.of[i].breaks], ['Supers landed', (i) => this.of[i].supers]];
    if (s.fs.length > 2) return `<table class="tally four"><thead><tr><th></th>${s.fs.map((f, i) => `<th style="--p:${SEAT[i]}" class="${i === s.over ? 'won' : ''}">${GODS[f.god].name}</th>`).join('')}</tr></thead><tbody>${rows.map(([n, of]) => { const top = Math.max(...s.fs.map((_, i) => of(i))); return `<tr><th>${n}</th>${s.fs.map((_, i) => `<td class="${top && of(i) === top ? 'top' : ''}">${of(i)}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`;
    return `<table class="tally"><thead><tr>${[0, 1].map((i) => `<th style="--p:${SEAT[i]}">${GODS[s.fs[i].god].name}</th>`).join('<td></td>')}</tr></thead><tbody>${rows.map(([n, of]) => { const a = of(0), b = of(1), sum = Math.max(1, a + b), cell = (x: number, y: number, i: number) => `<td class="${x > y ? 'top' : ''}" style="--p:${SEAT[i]};--k:${x / sum}">${x}</td>`; return `<tr>${cell(a, b, 0)}<th>${n}</th>${cell(b, a, 1)}</tr>`; }).join('')}</tbody></table>`;
  }
}
export const clock = (ticks: number) => { const t = Math.floor(ticks / 60); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
