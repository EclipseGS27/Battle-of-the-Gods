// What is written over the fight. Reads the simulation, touches only its own elements.
import { GODS, RULES as R } from '../src/sim/data';
import type { Ev, Fight } from '../src/sim/sim';
import { SEAT } from './stage';
import { Coach, Lesson, Prompt, type Keys } from './learn';
const el = (cls: string, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
const again = (e: HTMLElement) => { e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
const pips = (n: number, of: number) => '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(Math.max(0, of - n)), meter = (k: number) => `<u><s style="width:${Math.round(Math.max(0, k) * 50) * 2}%"></s></u>`;
export class Hud {
  private bars: { root: HTMLElement; now: HTMLElement; late: HTMLElement; dv: HTMLElement; ws: HTMLElement; souls: HTMLElement; rule: HTMLElement; marks: HTMLElement; slow: number; no: number }[] = []; private moves?: HTMLElement; private combos: { e: HTMLElement; t: number; dmg: number; n: number }[]; private shout = el('shout'); private omen = el('omen'); private said = el('said'); private clock = el('clock'); private now = el('order'); private list?: HTMLElement; private prompt?: Prompt; lesson?: Lesson; coach?: Coach;
  constructor(readonly at: HTMLElement, readonly s: Fight, readonly mine: number[], private keys: Keys[]) {
    at.replaceChildren(); at.hidden = false; const small = s.fs.length > 2;
    s.fs.forEach((f, i) => { const g = GODS[f.god], flip = i % 2 === 1, b = el(`bar s${i}${flip ? ' flip' : ''}${small ? ' small' : ''}`, `<div class="face"><img src="./models/${f.god}.webp" alt=""></div><div><div class="nm"><span>${g.name}</span><span class="souls"></span></div><div class="hp"><i class="late"></i><i class="now"></i></div><div class="dv"><i></i></div><div class="ws"><i></i></div><div class="row"><div class="rule" data-god="${f.god}"><b>${g.rule.name}</b><span></span></div><div class="marks"></div></div><div class="ask">${mine.includes(i) ? `${keys[i].wrath}: ${g.moves.wrath.name}` : 'Wrath ready'}</div></div>`); b.style.setProperty('--c', g.color); b.style.setProperty('--p', SEAT[i]); at.append(b); const q = (c: string) => b.querySelector(c) as HTMLElement; this.bars.push({ root: b, now: q('.now'), late: q('.late'), dv: q('.dv i'), ws: q('.ws i'), souls: q('.souls'), rule: q('.rule span'), marks: q('.marks'), slow: 1, no: 0 }); });
    if (mine.length === 1) { const f = s.fs[mine[0]], g = GODS[f.god]; this.moves = el('moves', (['m1', 'm2', 'm3'] as const).map((m, n) => `<div data-cost="${g.moves[m].cost}"><b>${keys[mine[0]].m[n]}</b>${g.moves[m].name}<small>${g.moves[m].cost}</small></div>`).join('')); this.moves.style.setProperty('--c', g.color); if (small) { this.moves.style.bottom = '19vh'; this.now.style.bottom = '27vh'; }; at.append(this.moves); this.prompt = new Prompt(s, mine[0], keys[mine[0]]); this.coach = new Coach(s, mine[0], keys[mine[0]]); if (s.mode === 'practice') { this.lesson = new Lesson(s, mine[0], keys[mine[0]]); this.list = el('lesson', `<h3>${g.name}</h3><p><b>${g.rule.name}.</b> ${g.rule.about}</p><ol>${this.lesson.tasks.map((t) => `<li>${t.say(keys[mine[0]])}</li>`).join('')}</ol>`); this.list.style.setProperty('--c', g.color); at.append(this.list); this.tick(); } }
    this.combos = s.fs.map((f, i) => { const e = el('combo ' + (i % 2 ? 'r' : 'l')); e.style.setProperty('--c', GODS[f.god].color); if (i > 1) e.style.top = '56vh'; at.append(e); return { e, t: 0, dmg: 0, n: 0 }; }); at.append(this.shout, this.omen, this.said, this.now, this.clock);
  }
  private tick() { const l = this.lesson!; [...this.list!.querySelectorAll('li')].forEach((x, n) => { x.className = n < l.at ? 'done' : n === l.at ? 'at' : ''; }); }
  /** After a key was changed in the middle of a fight. */
  relabel() { const k = this.keys; for (const i of this.mine) this.bars[i].root.querySelector('.ask')!.textContent = `${k[i].wrath}: ${GODS[this.s.fs[i].god].moves.wrath.name}`; const me = k[this.mine[0]]; this.moves?.querySelectorAll('b').forEach((b, n) => { b.textContent = me.m[n]; }); this.list?.querySelectorAll('li').forEach((li, n) => { li.textContent = this.lesson!.tasks[n].say(me); }); }
  /** Hidden while the gods walk on. */
  quiet(on: boolean) { this.at.classList.toggle('quiet', on); }
  name(i: number) { const g = GODS[this.s.fs[i].god]; this.omen.innerHTML = `<small>${g.title}</small>${g.name}`; this.omen.style.setProperty('--c', g.color); again(this.omen); }
  cry(big: string, small = '', color = '#e8c267', time = 1.1) { this.shout.innerHTML = `${big}${small ? `<small>${small}</small>` : ''}`; this.shout.style.setProperty('--c', color); this.shout.style.setProperty('--t', time + 's'); again(this.shout); }
  private tell(t: string, color: string) { this.said.textContent = t; this.said.style.setProperty('--c', color); again(this.said); }
  step(ev: Ev[]) {
    this.prompt?.step(ev); this.coach?.step(ev); if (this.lesson?.step(ev)) { this.tick(); this.tell(this.lesson.at < this.lesson.tasks.length ? 'Good' : 'You are ready', '#e8c267'); } const want = this.prompt?.text ?? ''; if (this.now.textContent !== want) { this.now.textContent = want; this.now.classList.toggle('on', !!want); }
    for (const e of ev) { if (e.k === 'hit' && e.combo > 1) { const c = this.combos[e.a]; c.dmg = c.t > 0 && e.combo > c.n ? c.dmg + e.dmg : e.dmg * e.combo; c.n = e.combo; c.t = 75; c.e.innerHTML = `${e.combo}<small>hits, ${Math.round(c.dmg)} damage</small>`; c.e.classList.add('on'); }
      else if (e.k === 'omen') { const g = GODS[this.s.fs[e.i].god]; this.omen.innerHTML = `<small>${g.name}, ${g.title}</small>${g.moves.wrath.name}`; this.omen.style.setProperty('--c', g.color); again(this.omen); } else if (e.k === 'ko') { const v = this.s.fs[e.i], g = GODS[v.god]; if (this.s.mode === 'duel') this.cry('Slain', '', g.color, 1.8); else this.tell(e.by >= 0 ? `${GODS[this.s.fs[e.by].god].name} takes the soul of ${g.name}` : `${g.name} falls`, g.color); }
      else if (e.k === 'parry') this.tell('Turned aside', '#fff0c0'); else if (e.k === 'broken') this.tell('Block broken', '#ff7a5a'); else if (e.k === 'tech') this.tell('Broke the grip', '#fff0c0'); else if (e.k === 'dodge') this.tell('Perfect dodge', '#cfefff'); else if (e.k === 'burst') this.tell('Broke free', GODS[this.s.fs[e.i].god].color); else if (e.k === 'empty') this.bars[e.i].no = 16; else if (e.k === 'rule' && this.s.fs[e.i].god === 'Cthulhu') this.cry('Awake', '', GODS.Cthulhu.color, 1); else if (e.k === 'spoken') this.cry('Hastur', '', GODS.Hastur.color, .8); else if (e.k === 'feint') this.tell('A lie', '#ff5a78'); }
    for (const c of this.combos) if (c.t > 0 && !--c.t) c.e.classList.remove('on');
  }
  /** What each god keeps count of. */
  private rule(i: number) { const s = this.s, f = s.fs[i], others = s.fs.filter((o) => o.team !== f.team && o.act !== 'dead');
    switch (f.god) {
      case 'Cthulhu': return meter(f.ruleT ? f.ruleT / R.awake : f.rule / 100) + (f.ruleT ? '<em class="hot">Awake</em>' : '');
      case 'Nyarlathotep': return pips(f.rule, GODS.Nyarlathotep.rule.full);
      case 'Hastur': return pips(Math.min(R.letters, Math.max(0, ...others.map((o) => (o.markBy === i ? o.mark : 0)))), R.letters);
      case 'Ithaqua': return pips(f.rule, GODS.Ithaqua.rule.full);
      case 'Zeus': { const n = Math.max(0, ...others.map((o) => (o.voltBy === i ? o.volt : 0))); return n >= R.static.max ? '<em>Ready: heavy sets it off</em>' : pips(n, R.static.max); }
      case 'Poseidon': return s.wet(f) ? '<em>In his sea</em>' : '';
      case 'Mars': return pips(f.legion, R.legion.max);
      case 'Janus': return f.face ? '<em>The old face: force</em>' : '<em>The young face: speed</em>';
      case 'Anubis': { const k = Math.min(1, Math.max(0, ...others.map((o) => o.dealt)) / R.heart.full); return `${meter(k)}<em>+${Math.round(k * R.heart.most * 100)}%</em>`; }
      case 'Sekhmet': return meter(f.thirst / 100) + (f.thirst >= 100 ? '<em class="hot">Burning: drink</em>' : ''); } }
  draw(dt: number) {
    const s = this.s; s.fs.forEach((f, i) => { const b = this.bars[i], k = f.hp / R.hp; b.slow = k > b.slow ? k : f.combo > 0 && f.act !== 'idle' ? b.slow : Math.max(k, b.slow - dt * .6); b.now.style.transform = `scaleX(${k})`; b.late.style.transform = `scaleX(${b.slow})`; b.dv.style.transform = `scaleX(${f.div / R.divinity})`; b.ws.style.transform = `scaleX(${f.worship / 100})`; b.root.classList.toggle('full', f.worship >= 100); b.root.classList.toggle('low', k < .25); b.root.classList.toggle('gone', f.act === 'dead'); b.root.classList.toggle('no', b.no > 0); if (b.no) b.no--; const want = s.mode === 'war' ? `${f.souls} souls` : s.mode === 'duel' ? `<i class="${f.souls > 0 ? 'on' : ''}"></i><i class="${f.souls > 1 ? 'on' : ''}"></i>` : ''; if (b.souls.innerHTML !== want) b.souls.innerHTML = want; if (b.rule) { const x = this.rule(i); if (b.rule.innerHTML !== x) b.rule.innerHTML = x; } const y = f.act === 'dead' ? '' : '<i></i>'.repeat(f.volt) + (f.plague > 0 ? '<em>Plague</em>' : ''); if (b.marks.innerHTML !== y) b.marks.innerHTML = y; });
    if (this.moves) { const d = s.fs[this.mine[0]].div; for (const m of this.moves.children) m.classList.toggle('poor', d < +(m as HTMLElement).dataset.cost!); } if (s.mode === 'war') { const t = Math.max(0, Math.ceil((R.war - s.tick) / 60)), x = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; if (this.clock.textContent !== x) this.clock.textContent = x; }
  }
}
