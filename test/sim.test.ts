import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GOD_IDS, GODS, RULES as R, type GodId } from '../src/sim/data';
import { B, Fight, type Ev, type Input } from '../src/sim/sim';
import { Bot } from '../src/sim/bot';

const no: Input = { x: 0, z: 0, b: 0 }, hold = (b: number): Input => ({ x: 0, z: 0, b });
/** Two gods face to face, d apart. script: what player 0 and 1 hold on each frame. */
function face(d = 1.6, a: GodId = 'Cthulhu', b: GodId = 'Hastur', mode: 'duel' | 'war' = 'war') { const s = new Fight(mode, [a, b]); s.fs[0].x = -d / 2; s.fs[1].x = d / 2; return s; }
function run(s: Fight, n: number, p0: (t: number) => Input = () => no, p1: (t: number) => Input = () => no) { const ev: Ev[] = []; for (let t = 0; t < n; t++) ev.push(...s.step([p0(t), p1(t)])); return ev; }
const tap = (b: number, every = 6) => (t: number) => (t % every < 2 ? hold(b) : no), at = (f: number, b: number, n = 2) => (t: number) => (t >= f && t < f + n ? hold(b) : no);
const hits = (ev: Ev[]) => ev.filter((e) => e.k === 'hit');

describe('the fight', () => {
  it('uses nothing that differs between machines', () => { for (const f of ['sim', 'bot', 'data']) expect(readFileSync(`src/sim/${f}.ts`, 'utf8').replace(/\/\/.*|\/\*.*?\*\//g, '')).not.toMatch(/Math\.(random|sin|cos|tan|atan|pow|exp|hypot)|Date\.|performance/); });
  it('gives the same result twice, with every god and four computers', () => {
    const play = () => { let sum = 0; for (let k = 0; k < GOD_IDS.length; k += 2) { const four = [0, 1, 2, 3].map((i) => GOD_IDS[(k + i) % GOD_IDS.length]), s = new Fight('war', four, 5 + k), b = four.map((_, i) => new Bot(i, 'hard', 3)); for (let t = 0; t < 3000; t++) s.step(b.map((q) => q.think(s))); sum = (sum * 31 + s.check()) | 0; } return sum; };
    expect(play()).toBe(play());
  });
  it.each(GOD_IDS)('%s: tapping light lands all four blows and sends them off', (g) => { const s = face(1.8, g, 'Cthulhu'), h = hits(run(s, 130, tap(B.light))); expect(h.slice(0, 4).map((e) => e.k === 'hit' && e.m)).toEqual(['l1', 'l2', 'l3', 'l4']); expect(s.fs[1].hp).toBeLessThan(900); });
  it.each(GOD_IDS)('%s: heavy in a string launches, jump follows, and the air string spikes them down', (g) => {
    const s = face(1.8, g, 'Hastur'), ev: Ev[] = []; for (let t = 0; t < 220; t++) { const f = s.fs[0], b = f.act === 'l2' && f.landed ? B.heavy : f.act === 'launch' && f.landed ? B.jump : ['idle', 'l1', 'air', 'a1', 'a2'].includes(f.act) && !ev.some((e) => e.k === 'hit' && e.m === 'a3') ? B.light : 0; ev.push(...s.step([t % 3 ? hold(b) : no, no])); }
    expect(hits(ev).map((e) => e.k === 'hit' && e.m).slice(0, 6)).toEqual(['l1', 'l2', 'launch', 'a1', 'a2', 'a3']); const total = 1000 - s.fs[1].hp; expect(total).toBeGreaterThan(140); expect(total).toBeLessThan(240);
  });
  it('Aegis turns a light blow round, and the attacker is wide open', () => { const s = face(), ev = run(s, 20, at(0, B.light), at(4, B.aegis)); expect(ev.some((e) => e.k === 'parry')).toBe(true); expect(s.fs[0].act).toBe('stagger'); expect(s.fs[1].hp).toBe(R.hp); });
  it('a Smite breaks an Aegis', () => { const s = face(), ev = run(s, 48, at(0, B.heavy, 32), at(32, B.aegis)); expect(ev.some((e) => e.k === 'broken')).toBe(true); expect(s.fs[1].hp).toBeLessThan(900); });
  it('a light blow beats a Smite that is still charging', () => { const s = face(), ev = run(s, 30, at(0, B.heavy, 60), at(4, B.light)); expect(hits(ev)[0]).toMatchObject({ a: 1, v: 0 }); });
  it('a dash at the last moment costs nothing', () => { const s = face(), ev = run(s, 14, at(0, B.light), at(5, B.dash)); expect(ev.some((e) => e.k === 'dodge')).toBe(true); expect(s.fs[1].div).toBe(R.divinity); });
  it('Blink spends half the Divinity and comes out behind the attacker', () => { const s = face(), ev = run(s, 40, at(0, B.light), at(18, B.dash)); expect(ev.some((e) => e.k === 'unblink')).toBe(true); expect(s.fs[1].x).toBeLessThan(s.fs[0].x); expect(s.fs[1].div).toBeLessThan(65); });
  it('nobody can be held for ever', () => { const s = new Fight('war', ['Ithaqua', 'Nyarlathotep', 'Hastur', 'Cthulhu']); [[-1.4, 0], [1.4, 0], [0, 1.4], [0, 0]].forEach(([x, z], i) => { s.fs[i].x = x; s.fs[i].z = z; }); let most = 0; for (let t = 0; t < 900; t++) { s.fs[3].hp = 1000; for (const f of s.fs.slice(0, 3)) { f.target = 3; f.hp = 1000; } s.step([0, 1, 2].map((i) => tap(B.light, 5 + i)(t))); most = Math.max(most, s.fs[3].leash); } expect(most).toBeLessThan(R.leash + 60); });
  it('repeating a move earns half the Worship', () => { const s = face(1.4); run(s, 16, at(0, B.light)); const one = s.fs[0].worship; run(s, 60); s.fs[1].x = s.fs[0].x + 1.4; s.fs[1].combo = 0; run(s, 16, at(0, B.light)); expect(s.fs[0].worship - one).toBeCloseTo(one / 2, 1); });
  it.each(GOD_IDS)('%s: all three Miracles and the Wrath can land', (g) => {
    for (const [b, id] of [[B.m1, 'm1'], [B.m2, 'm2'], [B.m3, 'm3'], [B.wrath, 'wrath']] as const) { const s = face(g === 'Hastur' && id === 'm2' ? 2.6 : 2.2, g, g === 'Cthulhu' ? 'Hastur' : 'Cthulhu'); s.fs[0].worship = 100; const h = hits(run(s, 420, at(0, b))).filter((e) => e.k === 'hit' && e.m === id); expect(h.length, `${GODS[g].moves[id].name}`).toBeGreaterThan(0); if (id === 'wrath') { const d = 1000 - s.fs[1].hp; expect(d, `${g} wrath`).toBeGreaterThan(150); expect(d, `${g} wrath`).toBeLessThan(480); } }
  });
  it('the Omen stops everybody', () => { const s = face(6); s.fs[0].worship = 100; s.step([hold(B.wrath), no]); const x = s.fs[1].x; run(s, 20, undefined, () => ({ x: 1, z: 0, b: 0 })); expect(s.fs[1].x).toBe(x); });
  it('a duel is won by two rounds', () => { const s = face(1.6, 'Cthulhu', 'Hastur', 'duel'); const ev: Ev[] = []; for (let t = 0; t < 4000 && s.over < 0; t++) { s.fs[1].div = 0; ev.push(...s.step([{ x: Math.sign(s.fs[1].x - s.fs[0].x), z: Math.sign(s.fs[1].z - s.fs[0].z), b: t % 6 < 2 ? B.light : 0 }, no])); } expect(s.over).toBe(0); expect(s.fs[0].souls).toBe(2); });
  it('computers of every level fight, and the harder one wins', () => { let hard = 0; for (let n = 0; n < 12; n++) { const s = new Fight('duel', n % 2 ? ['Ithaqua', 'Ithaqua'] : ['Hastur', 'Hastur'], n + 1), a = new Bot(0, n % 4 < 2 ? 'hard' : 'easy', n), b = new Bot(1, n % 4 < 2 ? 'easy' : 'hard', n); for (let t = 0; t < 30000 && s.over < 0; t++) s.step([a.think(s), b.think(s)]); expect(s.over).toBeGreaterThanOrEqual(0); if ((s.over === 0) === (n % 4 < 2)) hard++; } expect(hard).toBeGreaterThanOrEqual(9); });
});

describe('what only one god does', () => {
  const rules = (ev: Ev[], r: string) => ev.filter((e) => e.k === 'rule' && e.r === r);
  it('Zeus: light hits store charges, and a heavy sets them off and jumps to whoever is near', () => {
    const s = new Fight('war', ['Zeus', 'Cthulhu', 'Hastur']); s.fs[0].x = -.9; s.fs[1].x = .9; s.fs[2].x = 3.5; s.fs[2].z = 1; const ev: Ev[] = []; for (let t = 0; t < 90; t++) { const f = s.fs[0]; ev.push(...s.step([t % 3 ? hold(f.act === 'l2' && f.landed ? B.heavy : f.act === 'launch' ? 0 : B.light) : no, no, no])); if (f.act === 'launch') break; }
    expect(s.fs[1].mark).toBe(2); s.fs[1].stop = 0; for (let t = 0; t < 80; t++) ev.push(...s.step([t === 40 ? hold(B.heavy) : t === 41 ? hold(B.heavy) : no, no, no])); s.fs[0].x = 0; s.fs[1].x = 1.6; s.fs[1].y = 0; for (let t = 0; t < 40; t++) ev.push(...s.step([t > 4 && t < 8 ? hold(B.heavy) : no, no, no])); expect(rules(ev, 'static').length).toBeGreaterThan(0); expect(s.fs[1].mark).toBe(0); expect(s.fs[2].hp).toBeLessThan(1000);
  });
  it('Poseidon: his hits leave water, and he is faster on it', () => { const s = face(1.6, 'Poseidon', 'Hastur'); run(s, 20, at(0, B.light)); expect(s.ents.some((e) => e.k === 'pool')).toBe(true); s.fs[0].act = 'idle'; expect(s.wet(s.fs[0])).toBe(true); });
  it('Mars: every hit raises a legionary, and they take blows for him', () => { const s = face(1.6, 'Mars', 'Hastur'); run(s, 60, tap(B.light)); const n = s.fs[0].legion; expect(n).toBeGreaterThan(2); const t = face(1.6, 'Hastur', 'Mars'), u = face(1.6, 'Hastur', 'Mars'); t.fs[1].legion = 6; run(t, 20, at(0, B.light)); run(u, 20, at(0, B.light)); expect(t.fs[1].hp).toBeGreaterThan(u.fs[1].hp); expect(t.fs[1].legion).toBeLessThan(6); });
  it('Mars: the shield wall stops arrows from the front', () => { const s = face(5, 'Sekhmet', 'Mars'); run(s, 70, at(4, B.m2), at(0, B.m2)); const t = face(5, 'Sekhmet', 'Mars'); run(t, 70, at(4, B.m2)); /* the arrows turn, so one or two find a way round the end of the wall */ expect(1000 - s.fs[1].hp).toBeLessThan((1000 - t.fs[1].hp) * .6); });
  it('Janus: every Miracle turns his head, and Turn the Key puts him where he was', () => { const s = face(8, 'Janus', 'Cthulhu'); expect(s.fs[0].face).toBe(0); const x0 = s.fs[0].x; run(s, 60, () => ({ x: 0, z: 1, b: 0 })); expect(s.fs[0].z).toBeGreaterThan(3); run(s, 20, at(0, B.m2)); expect(s.fs[0].face).toBe(1); expect(Math.abs(s.fs[0].z)).toBeLessThan(1.5); expect(Math.abs(s.fs[0].x - x0)).toBeLessThan(1.5); });
  it('Janus: what hits his door comes back out of the other one', () => { const s = face(1.8, 'Janus', 'Cthulhu'), ev = run(s, 30, at(0, B.m3), at(2, B.light)); expect(rules(ev, 'door').length).toBe(1); expect(s.fs[0].hp).toBe(1000); expect(s.fs[1].hp).toBeLessThan(1000); });
  it('Janus: anybody can walk through his doors', () => { const s = face(9, 'Janus', 'Cthulhu'); run(s, 45, at(0, B.m1)); const ev = run(s, 40, () => ({ x: 1, z: 0, b: 0 })); expect(rules(ev, 'gate').length).toBeGreaterThan(0); expect(s.fs[0].x).toBeGreaterThan(1); });
  it('Anubis: hits harder the more you have hurt others', () => { const a = face(1.6, 'Anubis', 'Hastur'), b = face(1.6, 'Anubis', 'Hastur'); b.fs[1].dealt = 900; run(a, 16, at(0, B.light)); run(b, 16, at(0, B.light)); expect(b.fs[1].hp).toBeLessThan(a.fs[1].hp - 8); });
  it('Sekhmet: thirst makes her faster, burns her when full, and the red beer ends it', () => { const s = face(1.6, 'Sekhmet', 'Hastur'); s.fs[0].thirst = 100; s.fs[0].thirstT = 300; run(s, 60); expect(s.fs[0].hp).toBeLessThan(990); const hp = s.fs[0].hp; run(s, 30, at(0, B.m3)); expect(s.fs[0].thirst).toBeLessThan(1); expect(s.fs[0].hp).toBeGreaterThan(hp); });
  it.each(GOD_IDS)('%s: the Wrath lands on somebody who stands still, and does not kill outright', (g) => { const s = face(6, g, 'Cthulhu', 'war'); s.fs[0].worship = 100; run(s, 480, at(0, B.wrath)); expect(s.fs[1].hp).toBeLessThan(790); expect(s.fs[1].hp).toBeGreaterThan(250); });
});

