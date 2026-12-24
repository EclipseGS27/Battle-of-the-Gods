// Recorded movement: people fighting, taken from Meshy and made fit for any body by tools/motion/bake.py. moves.ts says who uses what, and when.
// A clip is played by hand, not at its own speed: it hurries to the wind-up, leans on it, crosses the blow in three frames and leans on the end.
import INDEX from './motion.json';
const at = INDEX as unknown as Record<string, [number, number]>, WIDE = 69; let data: Int16Array | null = null;
export const motion = fetch('./motion.bin').then((r) => r.arrayBuffer()).then((b) => { data = new Int16Array(b); });
/** Where in a clip, which way round, and turned how far to its left. */
export interface Play { c: string; f: number; flip?: boolean; yaw?: number }
/** 15 turns (hip, chest, head, then left arm 3, leg 3, right arm 3, leg 3), and where hip, left and right foot are, in leg lengths. */
export interface Frame { q: Float32Array; p: Float32Array }
export const frame = (): Frame => ({ q: new Float32Array(60), p: new Float32Array(9) });
export const length = (c: string) => at[c]?.[1] ?? 0;
const SWAP = [0, 1, 2, 9, 10, 11, 12, 13, 14, 3, 4, 5, 6, 7, 8];
export function sample({ c, f, flip, yaw }: Play, out: Frame): boolean {
  const e = at[c]; if (!data || !e) return false; f = Math.max(0, Math.min(e[1] - 1.001, f)); const i = Math.floor(f), u = f - i, a = (e[0] + i) * WIDE, b = a + WIDE, q = out.q, p = out.p;
  for (let j = 0; j < 15; j++) { const o = (flip ? SWAP[j] : j) * 4, d = data[a + o] * data[b + o] + data[a + o + 1] * data[b + o + 1] + data[a + o + 2] * data[b + o + 2] + data[a + o + 3] * data[b + o + 3] < 0 ? -1 : 1; let n = 0; for (let k = 0; k < 4; k++) { const v = data[a + o + k] * (1 - u) + data[b + o + k] * d * u; q[j * 4 + k] = v; n += v * v; } n = 1 / Math.sqrt(n || 1); for (let k = 0; k < 4; k++) q[j * 4 + k] *= n; if (flip) { q[j * 4 + 1] *= -1; q[j * 4 + 2] *= -1; } }
  for (let j = 0; j < 3; j++) { const o = 60 + (flip && j ? 3 - j : j) * 3; for (let k = 0; k < 3; k++) p[j * 3 + k] = (data[a + o + k] * (1 - u) + data[b + o + k] * u) / 8000; if (flip) p[j * 3] *= -1; }
  if (yaw) { const h = yaw * Math.PI / 360, s = Math.sin(h), w = Math.cos(h), c2 = Math.cos(2 * h), s2 = Math.sin(2 * h); for (let j = 0; j < 60; j += 4) { const x = q[j], y = q[j + 1], z = q[j + 2], v = q[j + 3]; q[j] = w * x + s * z; q[j + 1] = w * y + s * v; q[j + 2] = w * z - s * x; q[j + 3] = w * v - s * y; } for (let j = 0; j < 9; j += 3) { const x = p[j], z = p[j + 2]; p[j] = x * c2 + z * s2; p[j + 2] = z * c2 - x * s2; } }
  return true;
}
/** A moment of a body that follows a recording. u: how far from a to b. arms, legs, trunk: how much of each (1 if left out). loose: strides about the hips. air: off the ground. low: hips lower, in leg lengths.
 * aim: where the head of the weapon points (left, up, forward). two: the left hand holds the shaft too, wherever on it the recording has it, and the right one this far below its middle, in heights. */
export interface Worn { a: Play; b?: Play; u?: number; arms?: number; legs?: number; trunk?: number; loose?: boolean; air?: boolean; low?: number; aim?: number[]; two?: number; /** The head turned this far round. */ head?: number }
