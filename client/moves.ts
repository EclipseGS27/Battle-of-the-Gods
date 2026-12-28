// Which recording each god fights with, and when. Numbers after a clip are frames of it, sixty a second: the wind-up, the moment of the blow, and where it is left to rest;
// then the limb that strikes. a_ is ACCAD's martial artist, c_ Carnegie Mellon, s_ 100STYLE: docs/CREDITS.md. After any change here run tools/motion/bake.py, which packs only what this file names.
// docs/ANIMATION.md says who each god was studied from. Everything here is worn over the hand-made poses, which still shape hands, faces, wings and size.
import { GODS, type GodId, type MoveId } from '../src/sim/data';
import type { Fighter } from '../src/sim/sim';
import { first, length, type Worn } from './motion';
const { min, max, PI } = Math;
/** flip: left for right. yaw: turned to its left. aim: where the weapon points at the wind-up, the blow and after (left, up, forward). two: both hands on the shaft, the right one this far below its middle. legs: 0 leaves them to the hand-made pose, right: 0 the right arm. */
interface Take { flip?: boolean; yaw?: number; aim?: [number[], number[], number[]?]; two?: number; legs?: number; arms?: number; trunk?: number; right?: number; low?: number }
type Limb = 'Lh' | 'Rh' | 'Lf' | 'Rf';
type Row = [clip: string, wind: number, blow: number, rest: number, limb: Limb, take?: Take];
type Still = Take & { rest?: number[] };
/** idle: some seconds of somebody standing, round and round. run, block: one stride of two steps, and how far it goes in heights. */
interface Kit { idle: [clip: string, o?: Still]; run?: [clip: string, stride: number, o?: Still]; block?: [clip: string, stride: number, o?: Still]; moves: Partial<Record<MoveId, Row>> }
export const KITS: Record<GodId, Kit> = {
  // The shield leads and the feet drive; the spear comes from behind it.
  Mars: { idle: ['s_ShieldedLeft_ID', { arms: .6, trunk: .6, rest: [-.2, .62, .75], low: .04 }], run: ['s_ShieldedLeft_FR+c_35_26', 1.59, { rest: [-.2, .4, .9] }], block: ['s_ShieldedLeft_FW', .6, { rest: [-.25, .5, .85], low: .08 }], moves: {
    l1: ['a_E11_BackfistLeft', 29, 38, 62, 'Lh', { aim: [[-.3, .9, .3], [-.35, .8, -.3]] }],
    l2: ['c_135_09', 135, 152, 176, 'Rh', { aim: [[-.1, .12, 1], [.05, -.02, 1]] }],
    l3: ['c_135_05', 165, 174, 198, 'Lh', { aim: [[-.4, .4, .8], [-.6, .5, -.4]] }],
    l4: ['c_86_04', 2582, 2591, 2622, 'Rh', { aim: [[0, .3, 1], [0, -.18, 1]] }],
    heavy: ['a_E14_BodyCrossRight', 52, 61, 87, 'Rh', { aim: [[0, .35, 1], [0, -.06, 1]] }],
    smite: ['a_G17_PushKickLeft', 133, 170, 206, 'Lf', { aim: [[-.3, 1, .1], [-.5, .8, -.3]] }],
    launch: ['a_E8_UppercutRight', 28, 37, 63, 'Rh', { aim: [[-.4, .3, .9], [-.6, .7, .3]] }],
    a1: ['c_143_23', 283, 300, 324, 'Lh', { legs: 0, aim: [[-.4, .8, .4], [-.4, .8, -.2]] }],
    a2: ['a_E4_CrossRight', 33, 42, 66, 'Rh', { legs: 0, aim: [[0, 0, 1], [0, -.35, 1]] }],
    a3: ['c_86_05', 3335, 3344, 3372, 'Rh', { legs: 0, aim: [[0, .6, .8], [0, -.8, .7]] }],
    m1: ['c_111_33', 397, 407, 438, 'Rh'] } },
  // Upright and in no hurry: fences with the bolt as with a cane, then brings the sky down.
  Zeus: { idle: ['s_Proud_ID', { rest: [-.12, 1, .1] }], run: ['s_Proud_FR+c_09_01', 1.62, { rest: [-.1, .5, -.85] }], moves: {
    l1: ['c_02_08', 83, 111, 135, 'Rh', { aim: [[0, .25, 1], [0, 0, 1]] }],
    l2: ['a_E1_JabLeft', 60, 69, 93, 'Lh', { flip: true, aim: [[-.11, -.24, .96], [.01, .03, 1], [.11, .24, .97]] }],
    l3: ['c_02_09', 228, 254, 278, 'Rh', { aim: [[.82, -.40, .42], [-.12, .09, .99], [-.70, .54, .48]] }],
    l4: ['c_120_03', 169, 190, 220, 'Rh', { aim: [[-.37, .80, .48], [.06, -.10, .99], [.41, -.66, .63]] }],
    heavy: ['c_124_02', 517, 535, 550, 'Rh', { aim: [[-.3, .85, -.5], [0, .1, 1], [.4, -.7, .6]] }],
    smite: ['c_79_01', 165, 174, 211, 'Rh', { aim: [[-.09, .94, .32], [.02, -.15, .99], [.10, -.87, .48]] }],
    launch: ['c_54_16', 62, 74, 99, 'Rh', { aim: [[.05, -.88, .47], [-.01, .15, .99], [-.04, .88, .48]] }],
    a1: ['c_02_08', 231, 259, 283, 'Rh', { legs: 0, aim: [[-.92, 0, .39], [.14, .03, .99], [.86, .20, .48]] }],
    a2: ['c_86_04', 2720, 2729, 2753, 'Rh', { legs: 0, aim: [[-.74, .58, .34], [.13, -.07, .99], [.78, -.41, .48]] }],
    a3: ['c_80_71', 76, 85, 112, 'Rh', { legs: 0, aim: [[-.13, .94, .32], [.02, -.15, .99], [.15, -.87, .48]] }],
    m1: ['c_124_01', 207, 225, 251, 'Rh', { aim: [[-.41, .85, .32], [.08, -.13, .99], [.45, -.75, .48]] }],
    m3: ['c_54_16', 267, 280, 304, 'Lh', { flip: true, aim: [[-.05, -.88, .47], [.01, .15, .99], [.04, .88, .48]] }] } },
  // Long low stances, both hands on the shaft, the hips hauling as if against water.
  Poseidon: { idle: ['s_WalkingStickRight_ID', { rest: [-.1, 1, .16] }], run: ['s_LegsApart_FR+c_35_24', 1.80, { rest: [.2, .35, .9] }], moves: {
    l1: ['c_79_04', 210, 219, 243, 'Lh', { two: .26, aim: [[-.10, .94, .32], [.02, -.15, .99], [.12, -.87, .48]] }],
    l2: ['c_124_07', 161, 173, 197, 'Rh', { two: .2, aim: [[-.91, -.13, .40], [.14, .05, .99], [.82, .31, .48]] }],
    l3: ['c_02_07', 635, 657, 681, 'Lh', { two: .1, aim: [[-.90, .22, .37], [.15, 0, .99], [.88, -.02, .48]] }],
    l4: ['c_02_07', 418, 442, 472, 'Lh', { two: .24, aim: [[-.59, .72, .36], [.11, -.09, .99], [.64, -.57, .51]] }],
    heavy: ['c_79_04', 280, 289, 315, 'Lh', { two: .2, aim: [[-.08, .95, .32], [.01, -.15, .99], [.09, -.87, .48]] }],
    smite: ['c_80_71', 354, 366, 403, 'Lh', { two: .24, aim: [[.12, .94, .32], [-.02, -.15, .99], [-.14, -.87, .48]] }],
    launch: ['c_64_01', 147, 164, 189, 'Rh', { aim: [[-.77, .53, .35], [.14, -.06, .99], [.80, -.36, .48]] }],
    a1: ['c_80_19', 777, 821, 845, 'Lh', { legs: 0, aim: [[0, 0, 1], [0, -.3, 1]] }],
    a2: ['c_02_07', 777, 804, 828, 'Lh', { legs: 0, two: .2, aim: [[-.92, .12, .38], [.15, .02, .99], [.87, .09, .48]] }],
    a3: ['c_80_71', 246, 259, 286, 'Lh', { legs: 0, two: .22, aim: [[0, .95, .32], [0, -.15, .99], [-.01, -.88, .48]] }],
    m1: ['c_120_03', 354, 377, 405, 'Lh', { aim: [[-.3, .6, .6], [-.4, .9, .2]] }],
    m2: ['c_80_71', 410, 424, 450, 'Rh', { aim: [[0, 1, .1], [0, 1, .3]], two: 0 }] } },
  // Two tempers: small idle flourishes, then a turn that ends somewhere else.
  Janus: { idle: ['s_Strutting_ID', { rest: [-.05, -1, .1] }], run: ['s_Elated_FR+c_16_46', 2.16, { rest: [-.3, .5, -.85] }], moves: {
    l1: ['c_86_04', 1203, 1225, 1249, 'Rh', { aim: [[-.28, .04, .96], [.03, -.01, 1], [.27, -.04, .96]] }],
    l2: ['c_02_09', 106, 122, 131, 'Rh', { aim: [[.61, -.05, .79], [-.14, .04, .99], [-.55, .27, .79]] }],
    l3: ['c_88_04', 448, 461, 476, 'Rh', { aim: [[-.61, .06, .79], [.15, .03, .99], [.57, .17, .80]] }],
    l4: ['c_55_03', 784, 819, 847, 'Rh', { aim: [[.60, .15, .78], [-.15, .01, .99], [-.59, .08, .80]] }],
    heavy: ['c_55_03', 95, 131, 155, 'Rh', { aim: [[-.58, -.21, .79], [.13, .07, .99], [.49, .43, .76]] }],
    smite: ['c_135_10', 858, 867, 901, 'Lh', { flip: true, aim: [[-.33, -.58, .74], [.07, .13, .99], [.24, .71, .66]] }],
    launch: ['c_55_03', 1206, 1224, 1248, 'Rh', { aim: [[-.59, .23, .78], [.15, 0, .99], [.59, .00, .81]] }],
    a1: ['c_55_03', 232, 261, 285, 'Lh', { flip: true, legs: 0, aim: [[-.61, -.03, .79], [.14, .04, .99], [.56, .25, .79]] }],
    a2: ['a_E12_BackfistRight', 41, 55, 66, 'Rh', { legs: 0, aim: [[.27, -.36, .89], [-.05, .08, 1], [-.21, .60, .77]] }],
    a3: ['c_135_06', 865, 875, 900, 'Rh', { legs: 0, aim: [[.55, .36, .76], [-.15, -.02, .99], [-.58, -.12, .80]] }],
    m1: ['c_55_03', 840, 864, 888, 'Rh', { aim: [[-.61, .10, .79], [.15, .02, .99], [.58, .12, .80]] }] } },
  // Unhurried reaping: weight on the back foot, the long blade drawn through and left there.
  Anubis: { idle: ['s_ArmsBehindBack_ID', { rest: [-.12, 1, .04], right: 0 }], run: ['s_ArmsBehindBack_FR+c_35_22', 1.81, { rest: [-.16, 1, -.16], right: 0 }], moves: {
    l1: ['c_02_08', 383, 416, 440, 'Rh', { aim: [[-.56, -.26, .78], [.13, .08, .99], [.47, .48, .75]] }],
    l2: ['c_02_07', 900, 936, 960, 'Lh', { aim: [[-.59, -.14, .79], [.14, .06, .99], [.52, .37, .77]] }],
    l3: ['c_80_61', 318, 327, 351, 'Lh', { aim: [[.44, .55, .71], [-.13, -.07, .99], [-.52, -.34, .79]] }],
    l4: ['c_02_08', 544, 573, 602, 'Rh', { aim: [[-.58, -.21, .79], [.13, .07, .99], [.49, .43, .76]] }],
    heavy: ['c_02_07', 973, 996, 1021, 'Lh', { aim: [[.60, .13, .79], [-.15, .01, .99], [-.58, .09, .81]] }],
    smite: ['c_02_09', 355, 380, 416, 'Rh', { aim: [[.60, -.11, .79], [-.14, .05, .99], [-.53, .33, .78]] }],
    launch: ['c_64_02', 172, 186, 210, 'Rh', { aim: [[-.44, .56, .70], [.13, -.07, .99], [.51, -.35, .79]] }],
    a1: ['c_02_08', 157, 193, 217, 'Rh', { legs: 0, aim: [[.60, .15, .78], [-.15, .01, .99], [-.59, .08, .80]] }],
    a2: ['c_02_07', 710, 733, 757, 'Lh', { legs: 0, aim: [[.52, .42, .74], [-.14, -.04, .99], [-.57, -.19, .80]] }],
    a3: ['c_86_05', 3476, 3485, 3511, 'Rh', { legs: 0, aim: [[-.44, .55, .71], [.13, -.07, .99], [.52, -.34, .79]] }],
    m1: ['c_54_16', 189, 204, 229, 'Rh', { aim: [[-.15, .77, .62], [-.20, .76, .61]] }] } },
  // A cat: low, both paws, and the whole body thrown after them.
  Sekhmet: { idle: ['s_Crouched_ID', { arms: 0 }], run: ['s_OnToesBentForward_FR+c_16_45', 1.96], moves: {
    l1: ['a_E6_HookRight', 49, 66, 90, 'Rh'],
    l2: ['a_E9_BodyHookLeft', 62, 71, 95, 'Lh'],
    l3: ['a_G19_ReverseSpinCrescentLeft', 67, 84, 108, 'Lf'],
    l4: ['a_G7_Capoeira', 27, 45, 70, 'Lf'],
    heavy: ['c_90_06', 203, 226, 250, 'Lf'],
    smite: ['c_87_01', 104, 139, 171, 'Rf'],
    launch: ['a_Form_1', 734, 754, 778, 'Rf'],
    a1: ['a_E5_HookLeft', 49, 58, 82, 'Lh', { legs: 0 }],
    a2: ['a_E10_BodyHookRight', 25, 43, 67, 'Rh', { legs: 0 }],
    a3: ['c_88_06', 27, 36, 60, 'Lf'] } },
  // A wall that walks. Everything starts in the hips and arrives late.
  Cthulhu: { idle: ['s_Heavyset_ID'], run: ['s_PendulumHands_FR+c_35_18', 1.20], moves: {
    l1: ['c_80_49', 255, 291, 315, 'Rh'],
    l2: ['c_80_49', 348, 375, 399, 'Lh'],
    l3: ['c_79_01', 56, 65, 97, 'Rh'],
    heavy: ['c_13_17', 1215, 1224, 1251, 'Lh'],
    smite: ['c_80_49', 531, 560, 600, 'Rh'],
    launch: ['a_E7_UppercutLeft', 44, 53, 78, 'Lh'],
    a1: ['c_80_49', 398, 434, 458, 'Lh', { legs: 0 }],
    a2: ['c_80_49', 714, 723, 751, 'Rh', { legs: 0 }],
    m1: ['c_120_03', 523, 546, 575, 'Lh'],
    m3: ['c_54_12', 416, 427, 459, 'Rh'] } },
  // Kicks from joints that should not bend there, each from a side it did not start on.
  Nyarlathotep: { idle: ['s_OnToesCrouched_ID'], run: ['s_TwoFootJump_FR+c_127_06', 1.03], moves: {
    l1: ['a_G10_RoundhouseLeadingLeft', 31, 51, 75, 'Lf'],
    l2: ['a_G13_CrescentRight', 35, 57, 81, 'Rf'],
    l3: ['a_G12_CrescentLeft', 51, 73, 97, 'Lf'],
    l4: ['a_G4_SpinningBackKick', 52, 73, 97, 'Lf'],
    l5: ['a_G6_AxeKick', 84, 120, 144, 'Rf'],
    heavy: ['a_G1_SidekickLeadingLeft', 49, 66, 90, 'Lf'],
    smite: ['a_Extended_3', 1649, 1670, 1704, 'Rf'],
    launch: ['a_G2_FrontKick', 26, 46, 72, 'Rf'],
    a1: ['c_90_07', 335, 348, 372, 'Lf'],
    a2: ['c_90_05', 127, 139, 163, 'Lf'],
    a3: ['c_135_07', 363, 385, 409, 'Rf'] } },
  // No feet, no hurry. He points, and the sleeves do it.
  Hastur: { idle: ['s_GracefulArms_ID', { arms: .75, trunk: .7 }], moves: {
    l1: ['c_54_12', 220, 238, 262, 'Rh'],
    l2: ['c_54_12', 328, 338, 362, 'Lh'],
    l3: ['c_54_13', 493, 509, 539, 'Rh'],
    heavy: ['a_D9_Victory1', 379, 399, 424, 'Rh'],
    smite: ['c_55_03', 379, 398, 433, 'Lh'],
    launch: ['c_54_13', 553, 567, 591, 'Lh'],
    a1: ['c_54_13', 63, 98, 122, 'Rh', { legs: 0 }],
    a2: ['c_54_12', 684, 720, 746, 'Rh', { legs: 0 }],
    m1: ['c_54_10', 1351, 1387, 1412, 'Lh'],
    m2: ['a_D9_Victory1', 56, 100, 124, 'Lh'] } },
  // Never quite down: long arms thrown first, the rest catching up.
  Ithaqua: { idle: ['s_Dinosaur_ID', { legs: 0, trunk: .8 }], run: ['s_Dinosaur_FR+a_C3_Run', 1.80], moves: {
    l1: ['c_80_59', 220, 232, 256, 'Rh'],
    l2: ['c_80_59', 116, 125, 149, 'Lh'],
    l3: ['c_54_12', 378, 390, 414, 'Rh'],
    heavy: ['c_124_02', 517, 535, 559, 'Rh'],
    smite: ['c_90_19', 303, 319, 331, 'Lh'],
    launch: ['c_86_05', 1345, 1362, 1386, 'Rh'],
    a1: ['c_80_59', 586, 595, 619, 'Rh', { legs: 0 }],
    a2: ['c_80_59', 503, 515, 539, 'Lh', { legs: 0 }],
    a3: ['c_54_12', 598, 611, 635, 'Lh', { legs: 0 }],
    a4: ['c_86_05', 3610, 3620, 3645, 'Rh', { legs: 0 }],
    m1: ['c_54_13', 113, 128, 152, 'Rh'] } },
};
const mix = (a: number[], b: number[], u: number) => a.map((v, i) => v + (b[i] - v) * u), ss = (u: number) => { u = max(0, min(1, u)); return u * u * (3 - 2 * u); };
const from = (c: string, f: number, o: Still = {}): Worn => ({ a: { c, f, flip: o.flip, yaw: o.yaw }, arms: o.arms, trunk: o.trunk, right: o.right, legs: o.legs, low: o.low, aim: o.rest, two: o.two });
/** Two at once: standing into running. */
function both(a: Worn, b: Worn, u: number): Worn { if (u < .02) return a; if (u > .98) return b; const v = (x?: number, y?: number, d = 1) => (x ?? d) + ((y ?? d) - (x ?? d)) * u; return { ...b, a: a.a, b: b.a, u, arms: v(a.arms, b.arms), right: v(a.right, b.right), legs: v(a.legs, b.legs), trunk: v(a.trunk, b.trunk), low: v(a.low, b.low, 0), aim: a.aim && b.aim ? mix(a.aim, b.aim, u) : u > .5 ? b.aim : a.aim, loose: false, two: u > .5 ? b.two : a.two }; }
/** How long standing still takes to come round again, in frames. */
export const still = (g: GodId) => max(1, length(KITS[g].idle[0]));
/** How far the legs turn in a stride for each metre covered. */
export const strides = (g: GodId, tall: number) => 2 * PI / (tall * (KITS[g].run?.[1] ?? 2.05));
const stand = (g: GodId, t: number) => { const [c, o] = KITS[g].idle; return from(c, t % still(g), o); };
/** One stride, wherever in it the legs are. */
const stride = ([c, , o]: NonNullable<Kit['run']>, run: number, walks = true): Worn => ({ ...from(c, walks ? (((run / (2 * PI)) % 1 + 1) % 1) * length(c) : 0, o), loose: true });
/** Where in a recording a move is: through the wind-up and past the blow without ever stopping, slowest as it gathers and fastest as it lands, then at the pace it was recorded. All of it one smooth curve: speeds agree where the pieces meet. */
export function flow(t: number, H: number, T: number, s: number, w: number, b: number, e: number): number {
  const G = H * .45, after = (e - b) / (T - H), rise = (w - s) / G, fall = (b - w) / (H - G), slow = min(rise, fall) * .7, fast = min(3 * after, 2.2 * fall, max(after, fall)), P = [[0, s, rise * 1.6], [G, w, slow], [H, b, fast], [T, e, after * .5]];
  if (t <= 0) return s; if (t >= T) return e; const i = t < G ? 0 : t < H ? 1 : 2, [t0, x0, m0] = P[i], [t1, x1, m1] = P[i + 1], d = t1 - t0, u = (t - t0) / d, v = 1 - u; return x0 * v * v * (1 + 2 * u) + x1 * u * u * (3 - 2 * u) + d * (m0 * u * v * v - m1 * u * u * v); }
/** Taken on the head, on the body, from the side: a fighter's own ways of giving with a blow. */
const HURT: Row[] = [['a_E20_DodgeRight', 40, 62, 104, 'Rh'], ['a_E21_DuckLeft', 46, 68, 104, 'Lh'], ['a_E19_DodgeLeft', 38, 60, 100, 'Lh']];
const DEAD: Row = ['c_90_18', 32, 62, 104, 'Rf'], RISE: Row = ['c_77_16', 150, 200, 236, 'Lh'];
/** What is worn at this moment, or nothing: then the hand-made pose stands alone. */
export function worn(f: Fighter, t: number, run: number, speed: number, seed: number): Worn | undefined {
  const g = f.god, K = KITS[g], a = f.act, floats = g === 'Hastur';
  if (a === 'idle') { const k = min(1, speed / 3), s = stand(g, t); if (k < .02) return s; if (!K.run) return { ...s, arms: (s.arms ?? 1) * (1 - k * .5), trunk: (s.trunk ?? 1) * (1 - k * .5) }; return both(s, stride(K.run, run), k); }
  if (a === 'guard') return K.block && stride(K.block, run, speed > .4);
  if (a === 'hurt') { const [c, , b, e] = HURT[seed % 3]; return { a: { c: `${c}@${b}`, f: b - 12 + (e - b + 12) * (1 - (1 - min(1, (t + 3) / 36)) ** 2), flip: seed % 2 > 0 }, arms: .85, trunk: floats ? .7 : 1 }; }
  if (a === 'stagger') return { a: { c: 's_Drunk_FW', f: (t * .8) % length('s_Drunk_FW') }, arms: .7, loose: true };
  if (a === 'dead' && !floats) { const [c, w, b, e] = DEAD; return { a: { c: `${c}@${b}`, f: w + (e - w) * min(1, t / 58) } }; }
  if (a === 'down' && !floats && t > 9) { const [c, w, b, e] = RISE; return { a: { c: `${c}@${b}`, f: w + (e - w) * ss((t - 9) / 20), yaw: 55 }, arms: .8 }; }
  if (a === 'charge') { const s = K.moves.smite!; return from(`${s[0]}@${s[2]}`, s[1] - 12 * (1 - ss(t / 18)) + .9 * Math.sin(t * .9) * min(1, t / 30), { ...s[5], rest: s[5]?.aim?.[0] }); }
  const row = K.moves[a as MoveId], m = GODS[g].moves[a as MoveId]; if (!row || !m) return undefined; const [clip, w, b, e, , o = {}] = row, c = `${clip}@${b}`, air = a[0] === 'a', H = max(3, m.hits?.length ? min(...m.hits.map((h) => h.at)) : m.cast?.[0]?.at ?? 10), T = m.total;
  // a frame ahead of the blow, because joints on springs come after what they follow
  const out = max(0, min(1, (t - T + 13) / 13)), A = o.aim, aim = A && mix(mix(A[0], A[1], ss((t - H + 5) / 5)), A[2] ?? A[1], ss((t - H - 4) / 14));
  const x: Worn = { a: { c, f: flow(t + 1, H, T, max(first(c), w - 12), w, b, e), flip: o.flip, yaw: o.yaw }, arms: o.arms, trunk: o.trunk, right: o.right, legs: o.legs, low: o.low, aim, two: o.two }; if (air) { const k = 1 - ss(out); return { ...x, air: true, arms: k, trunk: k, legs: (o.legs ?? 1) * k, aim: out < .5 ? aim : undefined }; } return both(x, stand(g, 0), ss(out));
}
