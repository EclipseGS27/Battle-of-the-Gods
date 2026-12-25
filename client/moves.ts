// Which recording each god fights with, and when. Numbers after a clip are frames of it: the wind-up, the moment of the blow, and where it is left to rest.
// docs/ANIMATION.md says who each god was studied from. Everything here is worn over the hand-made poses, which still shape hands, faces, wings and size.
import { GODS, type GodId, type MoveId } from '../src/sim/data';
import type { Fighter } from '../src/sim/sim';
import { length, type Worn } from './motion';
const { min, max, PI } = Math;
/** flip: left for right. yaw: turned to its left. aim: where the weapon points at the wind-up, the blow and after (left, up, forward). two: both hands on the shaft, the right one this far below its middle. legs: 0 leaves them to the hand-made pose. */
interface Take { flip?: boolean; yaw?: number; aim?: [number[], number[], number[]?]; two?: number; legs?: number; arms?: number; trunk?: number; low?: number }
type Row = [clip: string, wind: number, blow: number, rest: number, take?: Take];
type Still = Take & { rest?: number[] };
interface Kit { /** Stands and walks by hand (poses.ts, pantheon.ts), not from a recording: how many frames standing takes to come round, how far one stride of two steps goes in heights, and where the weapon points meanwhile. */ own?: { still: number; stride: number; rest?: number[]; carry?: number[] }; /** Stands: swings slowly between two frames. */ idle?: [clip: string, from: number, to: number, o?: Still]; /** One stride of two steps. */ run?: [clip: string, from: number, to: number, o?: Still]; block?: [clip: string, from: number, to: number, o?: Still]; moves: Partial<Record<MoveId, Row>> }
export const KITS: Record<GodId, Kit> = {
  // The shield leads and the feet drive; the spear comes from behind it.
  Mars: { idle: ['m_combat_idel', 2, 26, { rest: [-.2, .62, .75], low: .06 }], run: ['m_standard_forward_charge', 0, 19, { rest: [-.2, .4, .9], legs: 0 }], block: ['m_walk_backward_with_sword_shield', 0, 38, { rest: [-.25, .5, .85], low: .1 }], moves: {
    l1: ['mars_bash', 14, 25, 34, { aim: [[-.3, .9, .3], [-.35, .8, -.3]] }], l2: ['mars_thrust', 7, 17, 28, { aim: [[-.1, .12, 1], [.05, -.02, 1]] }], l3: ['m_shield_push_left', 27, 33, 45, { aim: [[-.4, .4, .8], [-.6, .5, -.4]] }], l4: ['mars_over', 13, 23, 30, { aim: [[0, .3, 1], [0, -.18, 1]] }],
    heavy: ['m_attack', 21, 32, 46, { aim: [[0, .35, 1], [0, -.06, 1]] }], smite: ['m_spartan_kick', 9, 18, 23, { aim: [[-.3, 1, .1], [-.5, .8, -.3]] }], launch: ['m_charged_upward_slash', 17, 31, 40, { flip: true, aim: [[-.4, .3, .9], [-.6, .7, .3]] }],
    a1: ['m_punch_combo', 28, 37, 43, { flip: true, legs: 0, aim: [[-.4, .8, .4], [-.4, .8, -.2]] }], a2: ['mars_thrust', 7, 15, 24, { legs: 0, aim: [[0, 0, 1], [0, -.35, 1]] }], a3: ['m_right_hand_sword_slash', 8, 16, 24, { legs: 0, aim: [[0, .6, .8], [0, -.8, .7]] }], m1: ['m_crouch_charge_and_throw', 140, 160, 176] } },
  // Upright and in no hurry: fences with the bolt as with a cane, then brings the sky down.
  Zeus: { idle: ['m_idle_10', 0, 50, { rest: [-.12, 1, .1] }], run: ['m_run_2', 0, 21, { rest: [-.1, .5, -.85] }], moves: {
    l1: ['zeus_jab', 11, 22, 29, { aim: [[0, .25, 1], [0, 0, 1]] }], l2: ['zeus_palm', 8, 17, 25, { aim: [[-.3, .9, .2], [-.6, .5, -.6]] }], l3: ['m_right_hand_sword_slash', 8, 15, 21], l4: ['m_mage_soell_cast_2', 29, 40, 52],
    heavy: ['m_charged_ground_slam', 36, 50, 66], smite: ['m_sword_judgment', 22, 33, 46], launch: ['m_skill_1', 1, 8, 11], a1: ['m_weapon_combo', 12, 18, 25, { legs: 0 }], a2: ['zeus_smash', 29, 44, 56, { legs: 0 }], a3: ['m_triple_combo_attack', 42, 48, 55, { legs: 0 }],
    m1: ['m_baseball_pitching', 30, 50, 62], m3: ['zeus_call', 29, 38, 52] } },
  // Long low stances, both hands on the shaft, the hips hauling as if against water.
  Poseidon: { idle: ['pos_thrust', 0, 9, { two: .24, low: .03 }], run: ['m_run_fast_7', 0, 26, { rest: [.2, .35, .9] }], moves: {
    l1: ['pos_thrust', 7, 17, 28, { two: .26 }], l2: ['pos_sweep', 13, 25, 33, { two: .2 }], l3: ['m_weapon_combo', 28, 37, 45, { two: .1 }], l4: ['m_golf_drive', 23, 36, 50, { two: .24 }],
    heavy: ['pos_spin', 24, 39, 48, { two: .2 }], smite: ['m_heavy_hammer_swing', 34, 45, 51, { two: .24 }], launch: ['m_charged_upward_slash', 14, 30, 38], a1: ['m_thrust_slash', 10, 23, 30, { legs: 0, aim: [[0, 0, 1], [0, -.3, 1]] }], a2: ['m_axe_spin_attack', 19, 27, 35, { legs: 0, two: .2 }], a3: ['m_charged_axe_chop', 116, 132, 142, { legs: 0, two: .22 }],
    m1: ['m_punch_forward_with_both_fists', 19, 41, 56, { aim: [[-.3, .6, .6], [-.4, .9, .2]] }], m2: ['pos_plant', 42, 49, 56, { aim: [[0, 1, .1], [0, 1, .3]], two: 0 }] } },
  // Two tempers: small idle flourishes, then a turn that ends somewhere else.
  Janus: { own: { still: 220, stride: 2.4, rest: [-.05, -1, .1], carry: [-.3, .5, -.85] }, moves: {
    l1: ['jan_flick', 3, 11, 17], l2: ['jan_key', 28, 37, 46], l3: ['m_quick_step_and_spin_dodge', 6, 17, 27], l4: ['m_skill_2', 4, 13, 18], heavy: ['m_double_blade_spin', 31, 42, 58], smite: ['m_skill_3', 9, 18, 23], launch: ['jan_back', 14, 23, 31],
    a1: ['m_mage_soell_cast_4', 9, 15, 22, { legs: 0 }], a2: ['m_double_combo_attack', 11, 20, 27, { legs: 0 }], a3: ['m_jump_attack', 60, 72, 82, { legs: 0 }], m1: ['m_mage_soell_cast', 12, 18, 25] } },
  // Unhurried reaping: weight on the back foot, the long blade drawn through and left there.
  Anubis: { own: { still: 260, stride: 2.4, rest: [-.12, 1, .04], carry: [-.16, 1, -.16] }, moves: {
    l1: ['anu_reap', 6, 13, 22], l2: ['m_left_slash', 10, 22, 31], l3: ['m_charged_slash', 20, 35, 43], l4: ['m_reaping_swing', 84, 98, 110], heavy: ['m_double_combo_attack', 28, 35, 44], smite: ['m_weapon_combo_2', 45, 59, 67], launch: ['anu_rise', 11, 20, 30],
    a1: ['m_weapon_combo_1', 13, 23, 29, { legs: 0 }], a2: ['m_weapon_combo_1', 64, 74, 82, { legs: 0 }], a3: ['m_triple_combo_attack', 58, 67, 76, { legs: 0 }], m1: ['m_mage_soell_cast_3', 11, 27, 40, { aim: [[-.3, .9, .2], [-.4, .9, 0]] }] } },
  // A cat: low, both paws, and the whole body thrown after them.
  Sekhmet: { idle: ['sek_claws', 56, 73, { low: .1 }], run: ['m_run_fast', 0, 14], moves: {
    l1: ['sek_claws', 13, 20, 25], l2: ['sek_low', 15, 25, 33], l3: ['m_backflip_and_hooks', 93, 103, 108], l4: ['m_sweeping_kick', 23, 38, 45], heavy: ['m_flying_fist_kick', 75, 86, 96], smite: ['m_lunge_spin_kick', 27, 38, 43], launch: ['m_ground_flip_and_sweep_up', 26, 45, 54],
    a1: ['m_punch_combo_2', 25, 32, 40, { legs: 0 }], a2: ['sek_claws', 38, 46, 50, { legs: 0 }], a3: ['m_360_power_spin_jump', 24, 36, 48] } },
  // A wall that walks. Everything starts in the hips and arrives late.
  Cthulhu: { own: { still: 230, stride: 2.15 }, moves: {
    l1: ['cth_swipe', 24, 35, 46], l2: ['m_elbow_strike', 29, 37, 43], l3: ['cth_smash', 38, 49, 60], heavy: ['m_punch_combo_2', 80, 89, 98], smite: ['m_jumping_punch', 42, 49, 58], launch: ['cth_lift', 34, 43, 50],
    a1: ['m_left_slash', 12, 22, 29, { legs: 0 }], a2: ['m_grip_and_throw_down', 96, 105, 112, { legs: 0 }], m1: ['m_crouch_and_push_forward', 46, 60, 72], m3: ['m_zombie_scream', 12, 28, 45] } },
  // Kicks from joints that should not bend there, each from a side it did not start on.
  Nyarlathotep: { own: { still: 190, stride: 2.7 }, moves: {
    l1: ['nya_whip', 20, 29, 34], l2: ['nya_bend', 14, 21, 30], l3: ['m_step_step_turn_kick', 38, 46, 51], l4: ['m_backflip_sweep_kick', 90, 100, 108], l5: ['m_lunge_roundhouse_kick', 56, 67, 75], heavy: ['m_double_kick_forward', 24, 36, 45], smite: ['m_large_step_then_high_kick', 37, 46, 53], launch: ['m_backflip_sweep_kick', 36, 49, 56],
    a1: ['m_punch_combo', 28, 38, 44, { legs: 0 }], a2: ['m_punch_combo', 28, 38, 44, { flip: true, legs: 0 }], a3: ['m_rising_flying_kick', 11, 20, 26] } },
  // No feet, no hurry. He points, and the sleeves do it.
  Hastur: { idle: ['has_open', 18, 60, { arms: .75, trunk: .7 }], moves: {
    l1: ['has_lash', 6, 12, 22], l2: ['has_sleeve', 36, 44, 52, { flip: true }], l3: ['m_magic_genie', 58, 72, 86], heavy: ['has_point', 6, 13, 26], smite: ['m_mage_soell_cast_7', 20, 27, 40], launch: ['m_charged_spell_cast_1', 23, 33, 44, { flip: true }],
    a1: ['m_mage_soell_cast_1', 11, 19, 27], a2: ['m_charged_spell_cast', 12, 20, 30], m1: ['m_mage_soell_cast_8', 0, 8, 20], m2: ['has_point', 6, 13, 40] } },
  // Never quite down: long arms thrown first, the rest catching up.
  Ithaqua: { idle: ['ith_howl', 0, 30, { arms: .8, low: .06 }], run: ['m_lean_forward_sprint', 0, 17], moves: {
    l1: ['ith_rake', 15, 24, 31], l2: ['ith_twin', 5, 12, 20], l3: ['m_mage_soell_cast_6', 18, 25, 34], heavy: ['m_over_shoulder_throw', 90, 103, 112], smite: ['m_skill_3', 22, 35, 42], launch: ['ith_leap', 7, 18, 23],
    a1: ['ith_rake', 15, 24, 31, { flip: true, legs: 0 }], a2: ['m_double_combo_attack', 46, 53, 60, { legs: 0 }], a3: ['m_victory_fist_pump', 8, 14, 21, { legs: 0 }], a4: ['m_charged_ground_slam', 42, 50, 58, { legs: 0 }], m1: ['m_sword_shout', 20, 35, 50] } },
};
const mix = (a: number[], b: number[], u: number) => a.map((v, i) => v + (b[i] - v) * u), ss = (u: number) => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); };
/** Between two frames and back, slowly, with a rest at each end. */
const sway = (a: number, b: number, t: number, slow = 1) => a + (b - a) * (.5 - .5 * Math.cos(t / 60 * 30 / max(8, (b - a) * slow) * PI));
type Loop = NonNullable<Kit['run']>;
const from = (w: Loop, f: number): Worn => { const o = w[3] ?? {}; return { a: { c: w[0], f, flip: o.flip, yaw: o.yaw }, arms: o.arms, trunk: o.trunk, legs: o.legs, low: o.low, aim: o.rest, two: o.two }; };
/** Two at once: standing into running. */
function both(a: Worn, b: Worn, u: number): Worn { if (u < .02) return a; if (u > .98) return b; const v = (x?: number, y?: number, d = 1) => (x ?? d) + ((y ?? d) - (x ?? d)) * u; return { ...b, a: a.a, b: b.a, u, arms: v(a.arms, b.arms), legs: v(a.legs, b.legs), trunk: v(a.trunk, b.trunk), low: v(a.low, b.low, 0), aim: a.aim && b.aim ? mix(a.aim, b.aim, u) : u > .5 ? b.aim : a.aim, loose: false, two: u > .5 ? b.two : a.two }; }
/** How long standing still takes to come round again, in frames. */
export const still = (g: GodId) => { const o = KITS[g].own, i = KITS[g].idle!; return o ? o.still : Math.round(4 * max(8, (i[2] - i[1]) * 1.4)); };
/** How far the legs turn in a stride for each metre covered. */
export const strides = (g: GodId, tall: number) => 2 * PI / (tall * (KITS[g].own?.stride ?? 2.05));
/** Nothing recorded, only where the weapon points. */
const bare = (g: GodId, aim?: number[]): Worn => ({ a: { c: KITS[g].moves.l1![0], f: 0 }, arms: 0, legs: 0, trunk: 0, aim });
const stand = (g: GodId, t: number) => { const o = KITS[g].own, i = KITS[g].idle!; return o ? bare(g, o.rest) : from(i, sway(i[1], i[2], t, 1.4)); };
/** Taken on the head, on the body, from the side. */
const HURT: [string, number, number][] = [['m_hit_reaction', 9, 27], ['m_face_punch_reaction', 22, 46], ['m_face_punch_reaction_2', 26, 50]];
/** What is worn at this moment, or nothing: then the hand-made pose stands alone. */
export function worn(f: Fighter, t: number, run: number, speed: number, seed: number): Worn | undefined {
  const g = f.god, K = KITS[g], a = f.act, floats = g === 'Hastur';
  if (a === 'idle') { const k = min(1, speed / 3), s = stand(g, t); if (k < .02) return s; if (K.own) return both(s, bare(g, K.own.carry), k); if (!K.run) return { ...s, arms: (s.arms ?? 1) * (1 - k), trunk: (s.trunk ?? 1) * (1 - k) }; const [, x, y] = K.run, u = (run / (2 * PI)) % 1; return both(s, { ...from(K.run, x + (y - x) * u), loose: true }, k); }
  if (a === 'guard') { if (!K.block) return undefined; const [, x, y] = K.block; return from(K.block, x + (y - x) * ((run / (2 * PI)) % 1) * (speed > .4 ? 1 : 0)); }
  if (a === 'hurt') { const [c, x, y] = HURT[seed % 3]; return { a: { c, f: x - 6 + (y - x + 6) * (1 - (1 - min(1, (t + 4) / 34)) ** 3), flip: seed % 2 > 0 }, arms: .85, trunk: floats ? .7 : 1 }; }
  if (a === 'stagger') return { a: { c: 'm_mummy_stagger', f: 14 + (t * .55) % 98 }, arms: .5 };
  if (a === 'dead' && !floats) return { a: { c: 'm_dying_backwards', f: 27 + 39 * min(1, t / 44) ** .85 } };
  if (a === 'down' && !floats && t > 9) return { a: { c: 'm_stand_up_2', f: 14 + 28 * ss((t - 9) / 20) }, arms: .8 };
  if (a === 'charge') { const s = K.moves.smite!; return from([s[0], 0, 0, { ...s[4], rest: s[4]?.aim?.[0] }], max(0, s[1] - 8 * (1 - ss(t / 14)) + .5 * Math.sin(t * .9) * min(1, t / 30))); }
  const row = K.moves[a as MoveId], m = GODS[g].moves[a as MoveId]; if (!row || !m) return undefined; const [c, w, b, e, o = {}] = row, air = a[0] === 'a', H = max(3, (m.hits?.length ? min(...m.hits.map((h) => h.at)) : m.cast?.[0]?.at ?? 10) - 1), T = m.total;
  // it gets to the wind-up early and leans on it, crosses in three frames, leans on the end, and lets go
  const at = t < H * .45 ? w - 7 * (1 - t / (H * .45)) ** 2 : t < H - 3 ? w + (b - w) * .1 * ((t - H * .45) / max(1, H * .55 - 3)) : t < H ? w + (b - w) * (.1 + .9 * ((t - H + 3) / 3) ** 1.6) : t < H + 9 ? b + (e - b) * .6 * (1 - (1 - (t - H) / 9) ** 2) : b + (e - b) * (.6 + .4 * ss((t - H - 9) / max(1, T - H - 9)));
  const out = max(0, min(1, (t - T + 11) / 11)), A = o.aim, aim = A && (t < H - 3 ? A[0] : t < H ? mix(A[0], A[1], (t - H + 3) / 3) : A[2] ? mix(A[1], A[2], ss((t - H - 6) / 12)) : A[1]);
  const x: Worn = { a: { c, f: max(0, min(length(c) - 1, at)), flip: o.flip, yaw: o.yaw }, arms: o.arms, trunk: o.trunk, legs: o.legs, low: o.low, aim, two: o.two }; if (air) { const k = 1 - ss(out); return { ...x, air: true, arms: k, trunk: k, legs: (o.legs ?? 1) * k, aim: out < .5 ? aim : undefined }; } return both(x, stand(g, 0), ss(out));
}
