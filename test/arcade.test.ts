// Arcade must do what it says: seven different opponents, the last one fixed, and each fight harder than the one before.
import { expect, test } from 'vitest';
import { GODS, type GodId } from '../src/sim/data';
import { Bot } from '../src/sim/bot';
import { Fight } from '../src/sim/sim';
import { FIGHTS, foes, fresh, skill, type Tier } from '../client/arcade';

test('seven different opponents, never yourself, the same ones for the same run', () => { for (const g of Object.keys(GODS) as GodId[]) { const c = fresh(g, 0), l = foes(c); expect(new Set(l).size).toBe(FIGHTS); expect(l).not.toContain(g); expect(foes({ ...c, at: 3 })).toEqual(l); expect(foes({ ...c, seed: c.seed + 99 }).at(-1)).toBe(l.at(-1)); } });
test('every difficulty climbs, and starts and ends above the one below it', () => { const at = (tier: Tier, n: number) => skill({ ...fresh('Zeus', tier), at: n }); for (const t of [0, 1, 2] as Tier[]) for (let n = 1; n < FIGHTS; n++) expect(at(t, n)).toBeGreaterThan(at(t, n - 1)); for (const t of [1, 2] as Tier[]) { expect(at(t, 0)).toBeGreaterThan(at((t - 1) as Tier, 0)); expect(at(t, FIGHTS - 1)).toBeGreaterThan(at((t - 1) as Tier, FIGHTS - 1)); } });
/** How many of these fights a computer of this skill wins against a normal one. */
const wins = (k: number, n = 40) => { let w = 0; for (let i = 0; i < n; i++) { const g = Object.keys(GODS) as GodId[], s = new Fight('duel', [g[i % 10], g[(i * 3 + 1 + Math.floor(i / 10)) % 10]], i + 1), b = [new Bot(0, k, i + 3), new Bot(1, 1, i + 50)]; for (let t = 0; t < 60 * 240 && s.over < 0; t++) s.step(b.map((x) => x.think(s))); if (s.over === 0) w++; } return w / n; };
test('a higher skill wins more', () => { const [a, b, c] = [0, 1, 2.2].map((k) => wins(k)); console.log('wins against normal', a, b, c); expect(b).toBeGreaterThan(a + .1); expect(c).toBeGreaterThan(b + .1); }, 60000);
