// What is written over the fight. Reads the simulation, touches only its own elements.
import { GODS, RULES as R } from '../src/sim/data';
import type { Ev, Fight } from '../src/sim/sim';
import { SEAT } from './stage';
const el = (cls: string, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
const again = (e: HTMLElement) => { e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
export class Hud {
  private bars: { root: HTMLElement; now: HTMLElement; late: HTMLElement; dv: HTMLElement; ws: HTMLElement; souls: HTMLElement; slow: number; no: number }[] = []; private moves?: HTMLElement; private combos: { e: HTMLElement; t: number; dmg: number; n: number }[]; private shout = el('shout'); private omen = el('omen'); private said = el('said'); private clock = el('clock');
  constructor(readonly at: HTMLElement, readonly s: Fight, readonly mine: number[], keys: string[], wrath: string[]) {
    at.replaceChildren(); at.hidden = false; const small = s.fs.length > 2;
    s.fs.forEach((f, i) => { const g = GODS[f.god], flip = i % 2 === 1, b = el(`bar s${i}${flip ? ' flip' : ''}${small ? ' small' : ''}`, `<div class="face"><img src="./models/${f.god}.webp" alt=""></div><div><div class="nm"><span>${g.name}</span><span class="souls"></span></div><div class="hp"><i class="late"></i><i class="now"></i></div><div class="dv"><i></i></div><div class="ws"><i></i></div><div class="ask">${mine.includes(i) ? `${wrath[i]}: ${g.moves.wrath.name}` : 'Wrath ready'}</div></div>`); b.style.setProperty('--c', g.color); b.style.setProperty('--p', SEAT[i]); at.append(b); const q = (c: string) => b.querySelector(c) as HTMLElement; this.bars.push({ root: b, now: q('.now'), late: q('.late'), dv: q('.dv i'), ws: q('.ws i'), souls: q('.souls'), slow: 1, no: 0 }); });
    if (mine.length === 1) { const f = s.fs[mine[0]], g = GODS[f.god]; this.moves = el('moves', (['m1', 'm2', 'm3'] as const).map((m, n) => `<div data-cost="${g.moves[m].cost}"><b>${keys[n]}</b>${g.moves[m].name}<small>${g.moves[m].cost}</small></div>`).join('')); this.moves.style.setProperty('--c', g.color); if (small) this.moves.style.bottom = '15vh'; at.append(this.moves); }
    this.combos = s.fs.map((f, i) => { const e = el('combo ' + (i % 2 ? 'r' : 'l')); e.style.setProperty('--c', GODS[f.god].color); if (i > 1) e.style.top = '56vh'; at.append(e); return { e, t: 0, dmg: 0, n: 0 }; }); at.append(this.shout, this.omen, this.said, this.clock);
  }
  cry(big: string, small = '', color = '#e8c267', time = 1.1) { this.shout.innerHTML = `${big}${small ? `<small>${small}</small>` : ''}`; this.shout.style.setProperty('--c', color); this.shout.style.setProperty('--t', time + 's'); again(this.shout); }
  private tell(t: string, color: string) { this.said.textContent = t; this.said.style.setProperty('--c', color); again(this.said); }
  step(ev: Ev[]) {
    for (const e of ev) { if (e.k === 'hit' && e.combo > 1) { const c = this.combos[e.a]; c.dmg = c.t > 0 && e.combo > c.n ? c.dmg + e.dmg : e.dmg * e.combo; c.n = e.combo; c.t = 75; c.e.innerHTML = `${e.combo}<small>hits, ${Math.round(c.dmg)} damage</small>`; c.e.classList.add('on'); }
      else if (e.k === 'omen') { const g = GODS[this.s.fs[e.i].god]; this.omen.innerHTML = `<small>${g.name}, ${g.title}</small>${g.moves.wrath.name}`; this.omen.style.setProperty('--c', g.color); again(this.omen); } else if (e.k === 'ko') { const v = this.s.fs[e.i], g = GODS[v.god]; if (this.s.mode === 'duel') this.cry('Slain', '', g.color, 1.8); else this.tell(e.by >= 0 ? `${GODS[this.s.fs[e.by].god].name} takes the soul of ${g.name}` : `${g.name} falls`, g.color); }
      else if (e.k === 'parry') this.tell('Turned aside', '#fff0c0'); else if (e.k === 'broken') this.tell('Aegis broken', '#ff7a5a'); else if (e.k === 'dodge') this.tell('Perfect dodge', '#cfefff'); else if (e.k === 'burst') this.tell('Broke free', GODS[this.s.fs[e.i].god].color); else if (e.k === 'empty') this.bars[e.i].no = 16; }
    for (const c of this.combos) if (c.t > 0 && !--c.t) c.e.classList.remove('on');
  }
  draw(dt: number) {
    const s = this.s; s.fs.forEach((f, i) => { const b = this.bars[i], k = f.hp / R.hp; b.slow = k > b.slow ? k : f.combo > 0 && f.act !== 'idle' ? b.slow : Math.max(k, b.slow - dt * .6); b.now.style.transform = `scaleX(${k})`; b.late.style.transform = `scaleX(${b.slow})`; b.dv.style.transform = `scaleX(${f.div / R.divinity})`; b.ws.style.transform = `scaleX(${f.worship / 100})`; b.root.classList.toggle('full', f.worship >= 100); b.root.classList.toggle('low', k < .25); b.root.classList.toggle('gone', f.act === 'dead'); b.root.classList.toggle('no', b.no > 0); if (b.no) b.no--; const want = s.mode === 'war' ? `${f.souls} souls` : s.mode === 'duel' ? `<i class="${f.souls > 0 ? 'on' : ''}"></i><i class="${f.souls > 1 ? 'on' : ''}"></i>` : ''; if (b.souls.innerHTML !== want) b.souls.innerHTML = want; });
    if (this.moves) { const d = s.fs[this.mine[0]].div; for (const m of this.moves.children) m.classList.toggle('poor', d < +(m as HTMLElement).dataset.cost!); } if (s.mode === 'war') { const t = Math.max(0, Math.ceil((R.war - s.tick) / 60)), x = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; if (this.clock.textContent !== x) this.clock.textContent = x; }
  }
}
