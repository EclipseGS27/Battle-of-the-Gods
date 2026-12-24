// Where arms and weapons have to give way so that nothing goes through anything: worked out beforehand for every god, act and moment by fit.ts
// (node tools/fit.mjs), looked up here. settle.ts puts it on and deals with what no table can know, such as the middle of a cut between two moves.
import table from './fits.json'; import type { GodId } from '../src/sim/data'; import type { Fighter } from '../src/sim/sim';
/** Fourteen numbers a moment. Left wrist aside (heights), left elbow round (radians), the right ones, then what each hand holds turned: right, left. */
export const WIDE = 14, RANGE = [.3, .3, .3, 1.8, .3, .3, .3, 1.8, 1.8, 1.8, 1.8, 1.8, 1.8, 1.8];
const T = table as unknown as Record<string, Record<string, [number, number, number]>>; let bin: Int8Array | undefined;
export const fits = fetch('./fits.bin').then(async (r) => { if (r.ok) bin = new Int8Array(await r.arrayBuffer()); }).catch(() => {});
export interface Fit { key: string; v: number[]; /** Which move, and how far into it. */ act: string; t: number; /** Where the row takes it for granted that he comes from: standing still, or being in the air. */ home?: number[] }
/** Which row of the table, at which moment, and how much of it. */
export type Mark = [key: string, t: number, weight: number, loop?: boolean];
/** The length of the slow sway of standing still, in frames. */
export const marks = (f: Fighter, t: number, run: number, speed: number, seed: number, still: number): Mark[] => { const u = ((run / (2 * Math.PI)) % 1 + 1) % 1;
  if (f.act === 'idle') { const k = Math.min(1, speed / 3), a: Mark = ['idle', t % still, 1 - k], b: Mark = ['run', u * LOOP, k, true]; return k < .02 ? [a] : k > .98 ? [b] : [a, b]; }
  if (f.act === 'guard') { const k = Math.min(1, speed / 2.5), a: Mark = ['guard', t, 1 - k], b: Mark = ['guardrun', u * LOOP, k, true]; return k < .02 ? [a] : k > .98 ? [b] : [a, b]; }
  if (f.act === 'hurt') return [[`hurt${seed % 6}`, t, 1]]; if (f.act === 'fly') return [[`fly${f.vy > 0 ? 1 : 0}`, t, 1]]; return [[f.act, t, 1]]; };
/** How many frames a stride counts for in the table. */
export const LOOP = 48;
export function fit(god: GodId, list: Mark[], act = list[0][0], at = list[0][1]): Fit | undefined {
  const g = T[god]; if (!bin || !g) return undefined; const v = new Array<number>(WIDE).fill(0); let key = ''; for (const [k, t, w, loop] of list) { const r = g[k]; key = key || k; if (!r) continue; const [start, n, step] = r, x = t / step, i = loop ? Math.floor(x) % n : Math.min(n - 1, Math.floor(x)), j = loop ? (i + 1) % n : Math.min(n - 1, i + 1), u = i === j ? 0 : x - Math.floor(x); for (let q = 0; q < WIDE; q++) v[q] += w * ((bin[(start + i) * WIDE + q] * (1 - u) + bin[(start + j) * WIDE + q] * u) / 127 * RANGE[q]); }
  const h = /^(idle|run|guardrun|air)$/.test(key) ? undefined : g[/^a\d$/.test(key) ? 'air' : 'idle']; return { key, v, act, t: at, home: h && RANGE.map((r, q) => bin![h[0] * WIDE + q] / 127 * r) }; }
