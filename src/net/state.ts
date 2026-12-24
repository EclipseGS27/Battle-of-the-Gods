// The whole fight as text, and back. Everything a Fight remembers is plain numbers, words and lists, so nothing has to be named here and nothing can be forgotten.
import type { Fight } from '../sim/sim';

const HELD = new Set(['ev', 'mode']);
export function save(f: Fight): string { const o: Record<string, unknown> = {}; for (const k of Object.keys(f)) if (!HELD.has(k)) o[k] = (f as unknown as Record<string, unknown>)[k]; return JSON.stringify(o); }
/** Fills the fighters in place: the screen holds on to them. */
export function restore(f: Fight, s: string) { const o = JSON.parse(s) as Record<string, unknown>, fs = o.fs as object[]; delete o.fs; Object.assign(f, o); f.fs.forEach((g, i) => { for (const k of Object.keys(g)) if (!(k in fs[i])) delete (g as unknown as Record<string, unknown>)[k]; Object.assign(g, fs[i]); }); }
