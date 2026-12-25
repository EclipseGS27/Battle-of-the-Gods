// Arcade: one player, seven fights, each harder than the one before. The last is against the god most unlike yours, who starts with a full Super.
import { GODS, type GodId } from '../src/sim/data';
import { face } from './faces';
import type { StageId } from './stages';

export type Tier = 0 | 1 | 2;
export const TIERS: [string, string][] = [['Easy', 'Starts gently. Good for a first run'], ['Normal', 'The last fights block and punish'], ['Hard', 'They fight back from the start']];
export const FIGHTS = 7;
/** How good the computer is in the first fight and in the last: 0 easy, 1 normal, 2 hard. */
const SPAN: [number, number][] = [[0, 1], [.5, 1.8], [1.4, 2.4]];
const RIVAL: Record<GodId, GodId> = { Zeus: 'Cthulhu', Cthulhu: 'Zeus', Poseidon: 'Ithaqua', Ithaqua: 'Poseidon', Mars: 'Sekhmet', Sekhmet: 'Mars', Janus: 'Nyarlathotep', Nyarlathotep: 'Janus', Anubis: 'Hastur', Hastur: 'Anubis' };
const PLACES: StageId[] = ['hand', 'plaza', 'field', 'ice', 'temple'];
export interface Climb { god: GodId; tier: Tier; seed: number; /** Fights won so far. */ at: number; lost: number; ticks: number; combo: number }
interface Kept { run: Climb | null; /** The hardest tier each god has finished. */ done: Partial<Record<GodId, Tier>> }
const read = (): Kept => { try { const x = JSON.parse(localStorage.getItem('arcade') ?? '{}'), r = x.run; return { run: r && GODS[r.god as GodId] && r.at >= 0 && r.at < FIGHTS && SPAN[r.tier] ? r : null, done: x.done ?? {} }; } catch { return { run: null, done: {} }; } };
const write = (k: Kept) => { try { localStorage.setItem('arcade', JSON.stringify(k)); } catch { /* a private window forgets */ } };

/** The seven a run goes through: always the same ones for the same run. */
export function foes(c: Climb): GodId[] { let s = c.seed >>> 0 || 1; const rest = (Object.keys(GODS) as GodId[]).filter((g) => g !== c.god && g !== RIVAL[c.god]); for (let i = rest.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = Math.floor(s / 4294967296 * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; } return [...rest.slice(0, FIGHTS - 1), RIVAL[c.god]]; }
export const foe = (c: Climb) => foes(c)[c.at];
export const place = (c: Climb) => PLACES[(c.seed + c.at) % PLACES.length];
export const skill = (c: Climb) => { const [a, b] = SPAN[c.tier]; return a + (b - a) * c.at / (FIGHTS - 1); };
export const last = (c: Climb) => c.at === FIGHTS - 1;
export const fresh = (god: GodId, tier: Tier): Climb => ({ god, tier, seed: (Date.now() & 0xffffff) | 1, at: 0, lost: 0, ticks: 0, combo: 0 });
export const kept = () => read().run;
export const keep = (c: Climb | null) => write({ ...read(), run: c });
export const cleared = (g: GodId): Tier | undefined => read().done[g];
/** A run is over and won. */
export function clear(c: Climb) { const k = read(); k.done[c.god] = Math.max(c.tier, k.done[c.god] ?? 0) as Tier; write({ run: null, done: k.done }); }
/** The seven faces in a row: beaten, next, to come. now: how many are beaten. */
export const ladder = (c: Climb, now = c.at) => `<ol class="ladder">${foes(c).map((g, i) => `<li class="${i < now ? 'beaten' : i === now ? 'next' : ''}${i === FIGHTS - 1 ? ' final' : ''}" style="--c:${GODS[g].color}"><i>${face(g)}</i><b>${i < now ? 'Won' : i === FIGHTS - 1 ? 'Final' : i + 1}</b></li>`).join('')}</ol>`;
