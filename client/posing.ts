// The words every pose is written in. The poses themselves are in poses.ts (the Great Old Ones) and pantheon.ts (the six gods).
// lean forward, twist to its left, side to its right, head (nod, turn, tilt), waist (whole trunk: tip, turn, roll).
// la, ra: upper arm (raise forward, out from the body, in across the chest). lf, rf: elbow. lh, rh: wrist. claw: fingers. big: forearm and hand swell in a smear.
// ll, rl: thigh raised, knee bent, spread, for legs off the ground. lft, rft: a planted foot's step (forward, lift, out). plant: 1 keeps the feet where they are put.
// mv: whole body forward, to its left, and hips up or down. up: off the ground. pitch, spin, roll: the whole body turning about its middle.
import type { Fit } from './fits';
import type { MoveId } from '../src/sim/data';
import type { Worn } from './motion'; import type { Act } from '../src/sim/sim';

export interface P { lean?: number; twist?: number; side?: number; head?: number[]; waist?: number[]; la?: number[]; ra?: number[]; lf?: number; rf?: number; lh?: number; rh?: number; claw?: number; big?: number[]; ll?: number[]; rl?: number[]; lft?: number[]; rft?: number[]; plant?: number; mv?: number[]; up?: number; pitch?: number; spin?: number; roll?: number; w?: number[]; sq?: number; fury?: number; /** The hands, joint by joint: see HANDS. */ lq?: number[]; rq?: number[]; /** What is held, turned in the grip: swung in line with the fingers, tipped out of the palm, slid along its shaft (heights), gone (1). */ lw?: number[]; rw?: number[]; /** Recorded movement worn over all this: see moves.ts. */ motion?: Worn; /** Which way arms and weapon give way here: see fits.ts. */ fit?: Fit }
/** index, middle, ring, little finger closed; spread; thumb across; thumb bent; claw */
export const HANDS = { rest: [.16, .27, .34, .42, .3, .3, .25, .1], grip: [.86, .9, .93, .98, .02, .95, .55, 0], fist: [1, 1, 1, 1, 0, 1, .95, 0], open: [0, 0, .02, .04, 1, .1, 0, 0], flat: [.04, .04, .05, .07, .05, .25, .15, 0], claw: [.5, .48, .5, .55, .9, .35, .45, .75], /** Bare paws: wide open, only the tips hooked. */ paw: [.16, .12, .14, .2, 1.2, .1, .3, .8], point: [.02, .92, .97, 1, 0, .9, .8, 0], hold: [.34, .36, .38, .42, .7, .55, .3, .4], bless: [.05, .08, .8, .9, .1, .7, .7, 0] } satisfies Record<string, number[]>;
export type Way = 's' | 'snap' | 'pop' | 'line';
export type Key = [number, P, Way?];
export const WAYS: Record<Way, (u: number) => number> = { s: (u) => u * u * (3 - 2 * u), snap: (u) => u ** 3, pop: (u) => 1 - (1 - u) ** 3, line: (u) => u };
const BASE: Partial<Record<keyof P, number>> = { sq: 1, plant: 1 };
const { sin, cos, max, min, PI } = Math;
export function blend(a: P, b: P, u: number): P {
  const out: Record<string, unknown> = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof P>) { const x = a[k], y = b[k], z = k === 'big' ? 1 : BASE[k] ?? 0;
    if (Array.isArray(x) || Array.isArray(y)) { const n = max((x as number[])?.length ?? 0, (y as number[])?.length ?? 0); out[k] = Array.from({ length: n }, (_, i) => { const d = k === 'lq' || k === 'rq' ? HANDS.rest[i] : z, p = (x as number[])?.[i] ?? d, r = (y as number[])?.[i] ?? d; return p + (r - p) * u; }); } else { const p = (x as number) ?? z, r = (y as number) ?? z; out[k] = p + (r - p) * u; } } return out as P;
}
export function play(keys: Key[], t: number): P { let a = keys[0]; for (const b of keys.slice(1)) { if (t <= b[0]) return blend(a[1], b[1], WAYS[b[2] ?? 's'](t <= a[0] ? 0 : (t - a[0]) / (b[0] - a[0]))); a = b; } return a[1]; }
/** Left for right. */
export const mirror = (p: P): P => ({ ...p, twist: -(p.twist ?? 0), side: -(p.side ?? 0), head: p.head && [p.head[0], -(p.head[1] ?? 0), -(p.head[2] ?? 0)], waist: p.waist && [p.waist[0], -(p.waist[1] ?? 0), -(p.waist[2] ?? 0)], la: p.ra, ra: p.la, lf: p.rf, rf: p.lf, lh: p.rh, rh: p.lh, lq: p.rq, rq: p.lq, big: p.big && [p.big[1], p.big[0]], ll: p.rl, rl: p.ll, lft: p.rft, rft: p.lft, spin: -(p.spin ?? 0), roll: -(p.roll ?? 0), mv: p.mv && [p.mv[0], -(p.mv[1] ?? 0), p.mv[2] ?? 0] });

/** Not part of the fight: walking on, and what the winner does. */
export type Show = 'enter' | 'win';
/** What the cinematic of a Super has somebody do: any act of the fight, one of the shows, or the god's own long scene (film.ts). */
export type Part = Act | Show | 'scene';
export interface Style { /** How it stands ready. */ guard: P; /** The same, alive: t counts frames and comes round after `still` in moves.ts. */ idle?: (t: number) => P; run: (p: number) => P; air: P; dash: P; aegis: P; /** Behind a block: smaller, and heavier on its feet. */ block: P; charge: P; /** Wind-up, blow, and for some what follows. */ moves: Partial<Record<MoveId, [P, P, P?]>>; custom?: Partial<Record<MoveId | Show | 'scene', Key[]>> }
export const legs = (p: number, o: { thigh: number; knee: number; lean: number; arm: number; bob: number }): P => { const s = sin(p), l = (q: number) => [o.thigh * sin(q) + 8, 12 + o.knee * max(0, cos(q - .35)), 0]; return { plant: 0, lean: o.lean, twist: -9 * s, waist: [o.lean * .35, 7 * s, 3 * cos(p)], head: [-o.lean * .9, 3 * s, 0], ll: l(p), rl: l(p + PI), la: [-o.arm * s, 10, 0], ra: [o.arm * s, 10, 0], lf: 34 - 20 * s, rf: 34 + 20 * s, mv: [0, 0, -.03 + o.bob * Math.abs(cos(p))] }; };
/** A stride made from the feet up: each foot lands ahead, stays on its spot while the body passes over it, and is carried forward again. p: where in the stride (one turn is two steps).
 * reach: how far before and behind the hips a foot stands, in heights. stand: how much of the stride it is down. lift: how high it is carried. out: aside. off: when the right foot follows the left (.5 a walk, .1 a bound). toe: how far the heel comes up behind. */
export function gait(p: number, o: { reach: number; stand: number; lift: number; out?: number; off?: number; toe?: number; z?: number }): P {
  const foot = (q: number): [number[], number[]] => { const u = ((q / (2 * PI)) % 1 + 1) % 1, z = o.z ?? 0, toe = o.toe ?? 30; if (u < o.stand) { const w = u / o.stand, r = max(0, (w - .55) / .45); return [[z + o.reach * (1 - 2 * w), .25 * o.lift * r * r, o.out ?? 0], [40, 40 + toe * r * r - 10 * max(0, 1 - w * 4), 0]]; }
    const w = (u - o.stand) / (1 - o.stand), e = w * w * (3 - 2 * w); return [[z - o.reach + 2 * o.reach * e, o.lift * (sin(PI * w ** .8) + .25 * (1 - w) ** 3), o.out ?? 0], [40, 40 + toe * (1 - w) ** .7 * (1 - w * .4) - 10 * w ** 3, 0]]; };
  const l = foot(p), r = foot(p - 2 * PI * (o.off ?? .5)); return { plant: 1, lft: l[0], rft: r[0], ll: l[1], rl: r[1] };
}
