// Not a test of right and wrong: computers fight every pairing and the table is printed. npm run balance
import { it } from 'vitest';
import { GOD_IDS } from '../src/sim/data'; import { Fight } from '../src/sim/sim'; import { Bot } from '../src/sim/bot';
it('balance', () => {
  const N = 50, wins: Record<string, number> = {}, dmg: Record<string, number> = {}; let ticks = 0, rounds = 0;
  for (const a of GOD_IDS) { let row = a.padEnd(14); for (const b of GOD_IDS) { if (a === b) { row += '   -'; continue; } let w = 0; for (let n = 0; n < N; n++) { const s = new Fight('duel', [a, b], n + 1), p = [new Bot(0, 'hard', n), new Bot(1, 'hard', n + 50)]; for (let t = 0; t < 36000 && s.over < 0; t++) for (const e of s.step(p.map((q) => q.think(s)))) if (e.k === 'hit') dmg[s.fs[e.a].god + ' ' + e.m] = (dmg[s.fs[e.a].god + ' ' + e.m] ?? 0) + e.dmg; ticks += s.tick; rounds += s.round; if (s.over === 0) w++; } wins[a] = (wins[a] ?? 0) + w; wins[b] = (wins[b] ?? 0) + N - w; row += String(Math.round(w / N * 100)).padStart(4); } console.log(row); }
  for (const g of GOD_IDS) { const all = Object.entries(dmg).filter(([k]) => k.startsWith(g)), sum = all.reduce((x, [, v]) => x + v, 0); console.log(g, Math.round(wins[g] / (N * 6) * 100) + '% won |', all.sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k.split(' ')[1]} ${Math.round(v / sum * 100)}`).join(', ')); }
  console.log('seconds a round', Math.round(ticks / rounds / 60));
}, 60000);
