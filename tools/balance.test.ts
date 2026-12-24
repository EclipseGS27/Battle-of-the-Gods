// Not a test of right and wrong: computers fight every pairing and the table is printed. npm run balance
import { it } from 'vitest';
import { GODS, GOD_IDS, type GodId } from '../src/sim/data'; import { Fight } from '../src/sim/sim'; import { Bot } from '../src/sim/bot';
const N = +(process.env.N ?? 20), only = process.env.ONLY?.split(','), [part, parts] = (process.env.PART ?? '0/1').split('/').map(Number), wins: Record<string, number> = {}, played: Record<string, number> = {}, dmg: Record<string, number> = {}, table: Record<string, number> = {}; let ticks = 0, rounds = 0;
/** One duel to two rounds. Seats change, so standing on the left is worth nothing. */
function duel(a: GodId, b: GodId, n: number) {
  const flip = n % 2, s = new Fight('duel', flip ? [b, a] : [a, b], n + 1), p = [new Bot(0, 'hard', n), new Bot(1, 'hard', n + 50)];
  for (let t = 0; t < 36000 && s.over < 0; t++) for (const e of s.step(p.map((q) => q.think(s)))) if (e.k === 'hit') { const k = s.fs[e.a].god + ' ' + e.m; dmg[k] = (dmg[k] ?? 0) + e.dmg; }
  ticks += s.tick; rounds += s.round; return s.over < 0 ? null : s.fs[s.over].god;
}
/** PART=0/4: the first of four parts, to run side by side. TUNE=12: that many rounds of nudging everybody's might towards an even fight, then the table. */
const rate = (n: number) => { const w: Record<string, number> = {}; GOD_IDS.forEach((a, i) => GOD_IDS.slice(i + 1).forEach((b) => { for (let k = 0; k < n; k++) { const g = duel(a, b, k + 1000); if (g) w[g] = (w[g] ?? 0) + 1; } })); return GOD_IDS.map((g) => (w[g] ?? 0) / n / (GOD_IDS.length - 1)); };
it('balance', () => {
  for (let k = 0, all = +(process.env.TUNE ?? 0); k < all; k++) { const r = rate(24); GOD_IDS.forEach((g, i) => { GODS[g].might = Math.round(GODS[g].might * (1 + (.5 - r[i]) * (.42 - .3 * k / all)) * 1000) / 1000; }); if (k === all - 1) console.log(GOD_IDS.map((g) => `${g} ${GODS[g].might}`).join(', ')); }
  GOD_IDS.forEach((a, i) => GOD_IDS.slice(i + 1).forEach((b) => { if ((i * 7 + GOD_IDS.indexOf(b)) % parts !== part) return; if (only && !only.includes(a) && !only.includes(b)) return; let w = 0; for (let n = 0; n < N; n++) if (duel(a, b, n) === a) w++; wins[a] = (wins[a] ?? 0) + w; wins[b] = (wins[b] ?? 0) + N - w; played[a] = (played[a] ?? 0) + N; played[b] = (played[b] ?? 0) + N; table[a + b] = w / N; table[b + a] = 1 - w / N; }));
  console.log(' '.repeat(14) + GOD_IDS.map((g) => g.slice(0, 5).padStart(6)).join('') + '\n' + GOD_IDS.map((a) => a.padEnd(14) + GOD_IDS.map((b) => (table[a + b] === undefined ? '-' : String(Math.round(table[a + b] * 100))).padStart(6)).join('')).join('\n'));
  console.log(GOD_IDS.map((g) => { const all = Object.entries(dmg).filter(([k]) => k.startsWith(g)), sum = all.reduce((x, [, v]) => x + v, 0); return `${g} ${Math.round(wins[g] / played[g] * 100)}% won | ${all.sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k.split(' ')[1]} ${Math.round(v / sum * 100)}`).join(', ')}`; }).join('\n') + `\nseconds a round ${Math.round(ticks / rounds / 60)}`);
}, 600000);
