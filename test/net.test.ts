// Online play over the worst lines imaginable: every machine must end up having fought the same fight, and nobody may wait or jump about more than a hand can feel.
import { describe, expect, it } from 'vitest';
import { FAR, pack, Session, tidy, unpack, type Note } from '../src/net/rollback';
import { restore, save } from '../src/net/state';
import { Bot } from '../src/sim/bot';
import { GODS, type GodId } from '../src/sim/data';
import { Fight, type Ev, type Input, type Mode } from '../src/sim/sim';

const dice = (n: number) => () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
interface Line { lag: number; jitter: number; loss: number; /** A hole in the line: from, to, in ms. */ cut?: [number, number] }
/** Machines with clocks of their own, started at different moments and running at slightly different speeds. */
function play(gods: GodId[], line: Line, seconds: number, seed = 5, mode: Mode = gods.length > 2 ? 'war' : 'duel', bend?: (m: Machine[], now: number) => void) {
  const rnd = dice(seed), wire: { at: number; from: number; to: number; b: Uint8Array }[] = [], ids = gods.map((_, i) => `p${i}`); let now = 0;
  const all = gods.map((_, i): Machine => { const fight = new Fight(mode, gods, seed); const s: Session = new Session(fight, [i], Object.fromEntries(ids.flatMap((id, j) => (j === i ? [] : [[id, [j]]]))), (to, b) => { const holed = line.cut && now > line.cut[0] && now < line.cut[1]; if (rnd() >= line.loss && !holed) wire.push({ at: now + line.lag + rnd() * line.jitter, from: i, to: +to[1], b }); }, 2, 0); const m: Machine = { s, fight, bot: new Bot(i, 'hard', seed + i), acc: -i * 20, rate: 1 + (i - .5) * .002, ev: [], stood: 0, again: [], off: false }; s.onSplit = (f) => { m.split = f; }; return m; });
  for (; now < seconds * 1000; now++) { for (let k = wire.length - 1; k >= 0; k--) if (wire[k].at <= now) { const w = wire.splice(k, 1)[0]; if (!all[w.to].off) all[w.to].s.receive(ids[w.from], w.b, now); }
    bend?.(all, now); all.forEach((m) => { if (m.off) return; m.acc += m.rate * m.s.pace; if (m.acc < 1000 / 60) return; m.acc -= 1000 / 60; const e = m.s.advance([m.bot.think(m.fight)], now); if (e) { m.ev.push(...e); m.again.push(m.s.again); } else m.stood++; }); }
  return all; }
interface Machine { s: Session; fight: Fight; bot: Bot; acc: number; rate: number; ev: Ev[]; stood: number; again: number[]; off: boolean; split?: number }
/** What each machine holds for the newest frame certain on all of them. */
const agree = (all: Machine[]) => { const on = all.filter((m) => !m.off), f = Math.min(...on.map((m) => m.s.whole().f)); return on.map((m) => m.s.at(f)); };

describe('the fight can be put away and taken out again', () => {
  it('goes on exactly as it would have, for every god', () => { const ids = Object.keys(GODS) as GodId[]; for (let i = 0; i < ids.length; i++) { const g = [ids[i], ids[(i + 3) % ids.length], ids[(i + 5) % ids.length]], a = new Fight('war', g, i + 1), b = new Fight('war', g, 99), bots = g.map((_, k) => new Bot(k, 'hard', i + k)), kept: Input[][] = []; let s = ''; for (let t = 0; t < 2400; t++) { if (t === 1200) s = save(a); const n = g.map((_, k) => tidy(bots[k].think(a))); if (t >= 1200) kept.push(n); a.step(n); } restore(b, s); for (const n of kept) b.step(n); expect(save(b)).toBe(save(a)); } });
});
describe('what travels', () => {
  const n: Note = { at: 90, ack: 80, sent: 12.5, echo: 3, held: 7, mark: 60, print: 4000000000, from: 81, seats: [2], rows: [[tidy({ x: .3, z: -1, b: 1024 }), tidy({ x: 0, z: 0, b: 3, pick: 1 })]] };
  it('arrives as it was sent', () => { expect(unpack(pack(n))).toEqual(n); expect(pack(n).length).toBeLessThan(60); });
  it('is thrown away when it is nonsense', () => { const r = dice(3); expect(unpack(new Uint8Array(0))).toBeNull(); expect(unpack(pack(n).slice(0, -1))).toBeNull(); for (let i = 0; i < 500; i++) expect(unpack(Uint8Array.from({ length: Math.floor(r() * 90) }, () => Math.floor(r() * 256)))).toBeNull(); });
});
describe('one fight on several machines', () => {
  const good: Line = { lag: 25, jitter: 8, loss: .01 }, far: Line = { lag: 75, jitter: 25, loss: .04 }, awful: Line = { lag: 120, jitter: 80, loss: .15 };
  for (const [name, line] of [['a good line', good], ['the other end of a continent', far], ['a terrible line', awful]] as const) for (const gods of [['Mars', 'Janus'], ['Zeus', 'Sekhmet', 'Hastur', 'Ithaqua']] as GodId[][]) it(`${gods.length} players over ${name}`, () => {
    const all = play(gods, line, gods.length > 2 ? 20 : 40), [a, ...rest] = agree(all); expect(a.length).toBeGreaterThan(500); for (const r of rest) expect(r).toBe(a); for (const m of all) { expect(m.split).toBeUndefined(); expect(m.s.worst).toBeLessThanOrEqual(FAR + 1); }
    const stood = Math.max(...all.map((m) => m.stood)), mean = Math.max(...all.map((m) => m.again.reduce((x, y) => x + y, 0) / m.again.length)); console.log(name, gods.length, 'stood', stood, 'replayed on average', mean.toFixed(2), 'most', Math.max(...all.map((m) => m.s.worst)), 'ping', all[0].s.peers.get('p1')!.ping.toFixed(0), 'frames', all.map((m) => m.s.cur).join()); if (line !== awful) expect(stood).toBeLessThan(12); }, 60000);
  it('what everyone sees at the end happened once: one end, one victor', () => { const all = play(['Mars', 'Cthulhu'], far, 90, 11), over = all.map((m) => m.ev.filter((e) => e.k === 'over')); expect(over[0].length).toBeLessThan(2); expect(over[1]).toEqual(over[0]); });
  it('a hole of two seconds stops both and then goes on', () => { const all = play(['Anubis', 'Poseidon'], { ...good, cut: [8000, 10000] }, 25), [a, b] = agree(all); expect(b).toBe(a); expect(all[0].stood).toBeGreaterThan(60); expect(all[0].s.cur).toBeGreaterThan(1250); });
  it('someone leaves, and the others go on together', () => { let f: number[] = []; const all = play(['Mars', 'Zeus', 'Janus'], far, 25, 5, 'war', (m, now) => { if (now === 9000) m[1].off = true; if (now === 11000) { const on = [m[0], m[2]], at = Math.min(...on.map((x) => x.s.had('p1'))); f = on.map((x) => x.s.leave('p1', at + 1)); } }), [a, b] = agree(all); expect(f[0]).toBe(f[1]); expect(b).toBe(a); expect(all[0].s.cur).toBeGreaterThan(1300); });
  it('a machine that went its own way is noticed and put right', () => { let seen: number | undefined; const all = play(['Mars', 'Zeus'], good, 25, 5, 'duel', (m, now) => { if (now === 5000) { m[1].s.spoil((x) => { x.fs[0].hp -= 1; }); } if (m[0].split !== undefined && seen === undefined) { seen = now; m[1].s.adopt(m[0].s.whole()); m[0].split = m[1].split = undefined; } }), [a, b] = agree(all); expect(seen).toBeLessThan(7000); expect(b).toBe(a); });
});
