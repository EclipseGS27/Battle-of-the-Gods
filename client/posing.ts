// The words every pose is written in. The poses themselves are in poses.ts (the Great Old Ones) and pantheon.ts (the six gods).
// lean forward, twist to its left, side to its right, head (nod, turn, tilt), waist (whole trunk: tip, turn, roll).
// la, ra: upper arm (raise forward, out from the body, in across the chest). lf, rf: elbow. lh, rh: wrist. claw: fingers. big: forearm and hand swell in a smear.
// ll, rl: thigh raised, knee bent, spread, for legs off the ground. lft, rft: a planted foot's step (forward, lift, out). plant: 1 keeps the feet where they are put.
// w: how far the wings are open, -40 folded behind the back to 100 spread; they stay behind the arms.
// mv: whole body forward, to its left, and hips up or down. up: off the ground. pitch, spin, roll: the whole body turning about its middle.
import type { MoveId } from '../src/sim/data';

export interface P { lean?: number; twist?: number; side?: number; head?: number[]; waist?: number[]; la?: number[]; ra?: number[]; lf?: number; rf?: number; lh?: number; rh?: number; claw?: number; big?: number[]; ll?: number[]; rl?: number[]; lft?: number[]; rft?: number[]; plant?: number; mv?: number[]; up?: number; pitch?: number; spin?: number; roll?: number; w?: number[]; sq?: number; fury?: number; /** The hands, joint by joint: see HANDS. */ lq?: number[]; rq?: number[]; /** What is held, turned in the grip: swung in line with the fingers, tipped out of the palm, slid along its shaft (heights), gone (1). */ lw?: number[]; rw?: number[];
  /** The weapon leads and the arms follow (body.ts bends them to reach). wp: where the right fist is, from between the shoulders: forward, to its left, up, and how much this counts (1). wd: where the weapon points: 0 at the enemy, + to its left; + up; and 1 when it is held the other way round, like a javelin over the shoulder. lg: the left fist on the same shaft: how far towards the point from the right one, and how much (1). ew: how far the right and the left elbow are lifted (0 down, 1 out, 2 up). */
  wp?: number[]; wd?: number[]; lg?: number[]; ew?: number[] }
/** index, middle, ring, little finger closed; spread; thumb across; thumb bent; claw */
export const HANDS = { rest: [.16, .27, .34, .42, .3, .3, .25, .1], grip: [.86, .9, .93, .98, .02, .95, .55, 0], fist: [1, 1, 1, 1, 0, 1, .95, 0], open: [0, 0, .02, .04, 1, .1, 0, 0], flat: [.04, .04, .05, .07, .05, .25, .15, 0], claw: [.5, .48, .5, .55, .9, .35, .45, .75], point: [.02, .92, .97, 1, 0, .9, .8, 0], hold: [.34, .36, .38, .42, .7, .55, .3, .4], bless: [.05, .08, .8, .9, .1, .7, .7, 0] } satisfies Record<string, number[]>;
export type Way = 's' | 'snap' | 'pop' | 'line';
export type Key = [number, P, Way?];
const WAYS: Record<Way, (u: number) => number> = { s: (u) => u * u * (3 - 2 * u), snap: (u) => u ** 3, pop: (u) => 1 - (1 - u) ** 3, line: (u) => u };
const BASE: Partial<Record<keyof P, number>> = { sq: 1, plant: 1 };
const { sin, cos, max, min, PI } = Math;
/** Letting go of a weapon is not the same as carrying it to nowhere: it stays where it was and counts for less. */
const HOLD = new Set<keyof P>(['wp', 'wd', 'lg']), gone = (k: keyof P, v: number[]) => (k === 'wp' ? [v[0], v[1], v[2], 0] : k === 'lg' ? [v[0], 0] : v);
export function blend(a: P, b: P, u: number): P {
  const out: Record<string, unknown> = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof P>) { let x = a[k], y = b[k]; if (x === undefined && y === undefined) continue; if (HOLD.has(k)) { x ??= gone(k, y as number[]); y ??= gone(k, x as number[]); } const z = k === 'big' ? 1 : BASE[k] ?? 0;
    if (Array.isArray(x) || Array.isArray(y)) { const n = max((x as number[])?.length ?? 0, (y as number[])?.length ?? 0); out[k] = Array.from({ length: n }, (_, i) => { const d = k === 'lq' || k === 'rq' ? HANDS.rest[i] : z, p = (x as number[])?.[i] ?? d, r = (y as number[])?.[i] ?? d; return p + (r - p) * u; }); } else { const p = (x as number) ?? z, r = (y as number) ?? z; out[k] = p + (r - p) * u; } } return out as P;
}
/** Beyond b, by k of the way from a: the arm swings through what it hit. Only the parts that can. */
export function past(a: P, b: P, k: number): P { const far = blend(a, b, 1 + k), out: P = { ...b }; for (const n of ['lean', 'twist', 'side', 'head', 'waist', 'la', 'ra', 'wd', 'wp'] as const) if (b[n] !== undefined) (out as Record<string, unknown>)[n] = far[n]; return out; }
export function play(keys: Key[], t: number): P { let a = keys[0]; for (const b of keys.slice(1)) { if (t <= b[0]) return blend(a[1], b[1], WAYS[b[2] ?? 's'](t <= a[0] ? 0 : (t - a[0]) / (b[0] - a[0]))); a = b; } return a[1]; }
/** Left for right. */
export const mirror = (p: P): P => ({ ...p, twist: -(p.twist ?? 0), side: -(p.side ?? 0), head: p.head && [p.head[0], -(p.head[1] ?? 0), -(p.head[2] ?? 0)], waist: p.waist && [p.waist[0], -(p.waist[1] ?? 0), -(p.waist[2] ?? 0)], la: p.ra, ra: p.la, lf: p.rf, rf: p.lf, lh: p.rh, rh: p.lh, lq: p.rq, rq: p.lq, big: p.big && [p.big[1], p.big[0]], ll: p.rl, rl: p.ll, lft: p.rft, rft: p.lft, spin: -(p.spin ?? 0), roll: -(p.roll ?? 0), mv: p.mv && [p.mv[0], -(p.mv[1] ?? 0), p.mv[2] ?? 0] });

/** Not part of the fight: walking on, and what the winner does. */
export type Show = 'enter' | 'win';
export interface Style { /** How it stands ready. */ guard: P; run: (p: number) => P; air: P; dash: P; aegis: P; /** Behind a block: smaller, and heavier on its feet. */ block: P; charge: P; /** Wind-up, the frame of contact, for some how it ends, and for a swing where the weapon goes when it has gone through. */ moves: Partial<Record<MoveId, [P, P, P?, P?]>>; custom?: Partial<Record<MoveId | Show, Key[]>> }
export const legs = (p: number, o: { thigh: number; knee: number; lean: number; arm: number; bob: number }): P => { const s = sin(p), l = (q: number) => [o.thigh * sin(q) + 8, 12 + o.knee * max(0, cos(q - .35)), 0]; return { plant: 0, lean: o.lean, twist: -9 * s, waist: [o.lean * .35, 7 * s, 3 * cos(p)], head: [-o.lean * .9, 3 * s, 0], ll: l(p), rl: l(p + PI), la: [-o.arm * s, 10, 0], ra: [o.arm * s, 10, 0], lf: 34 - 20 * s, rf: 34 + 20 * s, mv: [0, 0, -.03 + o.bob * Math.abs(cos(p))] }; };

