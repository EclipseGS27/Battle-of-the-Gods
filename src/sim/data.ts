// Every number of the fight. Distances in units (a god is about 2 tall, the arena 30 across), times in frames (60 a second).
export const RULES = {
  hp: 1000, arena: 15, body: .55, run: 7.2, gravity: 30, jump: 11, jump2: 10.5,
  divinity: 100, regen: 100 / 300, dash: 25, blink: 50, parryPays: 25,
  dashFrames: 20, dashSafe: 12, dashSpeed: 19, perfect: 7,
  aegisFrom: 0, aegisFor: 13, aegisTotal: 34, stagger: 48,
  /** Block: Divinity for a point of damage held off, how much of the usual comes back meanwhile, how fast you walk, and the least time it stays up. */
  guardCost: .21, guardRegen: .2, guardWalk: .38, guardLeast: 8,
  /** Frames to break out of a grab by grabbing back. */
  tech: 18,
  /** Frames after getting up in which nobody can take hold of you again. */
  slip: 60,
  tap: 14, smiteFrom: 30, smiteMax: 75,
  /** Worship for a point of damage dealt, and for one suffered: gods are watched when they bleed too. */
  praise: .085, pity: .05,
  /** Hastur: letters in the Name, frames between two, frames until one fades, and from the last letter to the word. */
  letters: 6, letterGap: 16, letterFade: 420, spoken: 18,
  /** Cthulhu: Dread for a point of damage suffered and dealt, and how long he stays awake. */
  dreadTaken: .16, dreadDealt: .1, awake: 420,
  /** Ithaqua: how much each blow in the air adds to the next, and frames on the ground before the wind drops. */
  gale: .04, galeDrop: 45,
  /** Frames a god can be kept in one combo before they burst free, and how long nobody can touch them after. */
  leash: 130, /** The same inside a Wrath. */ leashWrath: 190, burstSafe: 60,
  omen: 48, rebirth: 180, rebirthSafe: 120, war: 4 * 60 * 60, credit: 480, wallHurt: 30,
};
/** What a blow does. f, up, side: where, from the feet of the attacker. kb: shove a second. lift: up a second. w: weight, 0 to 1, which drives freeze, shake and sound. */
export interface Hit { at: number; len?: number; f?: number; up?: number; r: number; dmg: number; stun: number; kb: number; lift?: number; w: number; /** Breaks an Aegis, or a block. */ breaks?: boolean; /** Drags in instead of pushing off. */ pull?: boolean; /** Sends a flying body down. */ spike?: boolean; sure?: boolean; /** Takes hold instead of hurting: no block and no Aegis stops it, only not being there, or hitting first. */ seize?: boolean }
export type ShotKind = 'wave' | 'grasp' | 'orb' | 'rag' | 'sign' | 'hali' | 'gust' | 'spikes' | 'tide' | 'pillar' | 'maw' | 'star' | 'funnel' | 'swell' | 'double';
/** Anything let loose in the arena. arm: frames of warning before it can hurt. every: frames between blows on the same god (0: once). */
export interface Shot { arm?: number; life: number; r: number; grow?: number; speed?: number; home?: number; follow?: boolean; tall?: number; pull?: number; pullR?: number; every?: number; trap?: boolean; slow?: number; drain?: number; hard?: boolean; hit?: Omit<Hit, 'at'>; end?: Omit<Hit, 'at'> }
export interface Cast { at: number; k: ShotKind; f?: number; /** Under the target, or under every enemy. */ on?: 'target' | 'all' | 'near'; /** Turned this way: cosine and sine. */ turn?: [number, number] }
export interface Move { name?: string; total: number; hits?: Hit[]; cast?: Cast[]; cost?: number; /** Rush: from frame, to frame, speed. home: towards the target. */ rush?: [number, number, number]; /** From here a landed blow can become something else, or a missed one can go on to the next in the string. */ next?: number; leap?: number; /** Appear behind the target at this frame. */ behind?: number; safe?: [number, number]; carry?: boolean;
  /** Lighter blows do not stop it, from frame, to frame. */ armor?: [number, number]; /** A dash before this frame calls it off: it was a lie. */ feint?: number; /** Light after it lands goes up with them. */ rise?: boolean; /** Landing it throws you back up, free to act. */ bounce?: boolean; /** Nyarlathotep: a waiting double joins in (or all of them). */ calls?: 'one' | 'all';
  /** A throw: where the one held is carried, as frame, in front, up. Then the blow that lets go. */ toss?: { path: [number, number, number][]; hit: Hit } }
/** What every god has, under a name of its own or not. */
export type Core = 'l1' | 'l2' | 'l3' | 'heavy' | 'smite' | 'launch' | 'a1' | 'a2' | 'dive' | 'm1' | 'm2' | 'm3' | 'wrath' | 'grab' | 'throw';
/** What only some have. */
export type Own = 'l4' | 'l5' | 'a3' | 'a4' | 'surface';
export type MoveId = Core | Own;
/** sink: under the floor, and up again with a blow. step: gone, and there. glide: long and low. gust: fast, and free in the air. */
export interface Dash { kind: 'sink' | 'step' | 'glide' | 'gust'; frames: number; safe: number; speed: number; cost: number; /** Free ones each time in the air. */ free?: number }
export type GodId = 'Cthulhu' | 'Nyarlathotep' | 'Hastur' | 'Ithaqua';
export interface God { name: string; title: string; about: string; color: string; run: number; weight: number; /** 1 easy, 3 hard */ ease: number; tall: number; /** The rule nobody else has. full: where its count ends. */ rule: { name: string; about: string; full: number }; string: MoveId[]; air: MoveId[]; jumps: number; hover?: boolean; dash: Dash; /** How far off it likes to stand. */ likes: number; moves: Record<Core, Move> & Partial<Record<Own, Move>> }

export const SHOTS: Record<ShotKind, Shot> = {
  wave: { life: 62, r: 1.25, grow: .012, speed: 13, tall: 2.6, hit: { r: 0, dmg: 78, stun: 34, kb: 9, lift: 8, w: .7 } },
  grasp: { arm: 24, life: 44, r: 1.5, tall: 2.6, hit: { r: 0, dmg: 60, stun: 58, kb: 0, w: .7 } },
  orb: { life: 160, r: 1, speed: 3.2, home: .04, tall: 2.4, pull: 5, pullR: 4.5, every: 26, hit: { r: 0, dmg: 14, stun: 20, kb: 1, w: .25, pull: true }, end: { r: 2.4, dmg: 55, stun: 34, kb: 9, lift: 8, w: .7 } },
  rag: { life: 40, r: .5, speed: 23, tall: 2, hit: { r: 0, dmg: 22, stun: 22, kb: 4, w: .3 } },
  sign: { arm: 26, life: 600, r: 1.5, tall: 2.4, trap: true, hit: { r: 0, dmg: 78, stun: 40, kb: 3, lift: 11, w: .75 } },
  hali: { life: 260, r: 3.2, tall: 3, follow: true, slow: .55, drain: .55, every: 24, hit: { r: 0, dmg: 8, stun: 0, kb: 0, w: .1 } },
  gust: { life: 34, r: 1.1, grow: .03, speed: 20, tall: 2.6, hit: { r: 0, dmg: 84, stun: 30, kb: 17, lift: 5, w: .7 } },
  swell: { life: 34, r: 1.1, grow: .012, speed: 12, tall: 2, hit: { r: 0, dmg: 45, stun: 30, kb: 8, lift: 8, w: .55 } },
  double: { arm: 15, life: 24, r: 1.25, tall: 4.5, hit: { r: 0, dmg: 42, stun: 38, kb: 4, lift: 7.4, w: .5 } },
  spikes: { arm: 2, life: 22, r: 2.4, tall: 2.2, hit: { r: 0, dmg: 66, stun: 34, kb: 5, lift: 9, w: .7 } },
  pillar: { arm: 34, life: 60, r: 1.7, tall: 5, hard: true, hit: { r: 0, dmg: 62, stun: 38, kb: 2, lift: 10, w: .8, sure: true } },
  tide: { arm: 40, life: 70, r: 6.5, tall: 4, hard: true, hit: { r: 0, dmg: 130, stun: 50, kb: 15, lift: 12, w: 1, sure: true } },
  maw: { arm: 20, life: 190, r: 2.6, tall: 6, pull: 7.6, pullR: 30, hard: true, every: 24, hit: { r: 0, dmg: 24, stun: 26, kb: 2, w: .4, pull: true, sure: true }, end: { r: 5, dmg: 140, stun: 50, kb: 16, lift: 12, w: 1, sure: true } },
  star: { arm: 42, life: 54, r: 2.1, tall: 6, hard: true, hit: { r: 0, dmg: 47, stun: 40, kb: 6, lift: 10, w: .9, sure: true } },
  funnel: { arm: 14, life: 220, r: 1.5, speed: 5.4, home: .035, tall: 6, hard: true, every: 22, hit: { r: 0, dmg: 26, stun: 28, kb: 1.5, lift: 5, w: .4, sure: true }, end: { r: 2.6, dmg: 60, stun: 44, kb: 11, lift: 10, w: .9, sure: true } },
};

/** A blow in front: when it lands, how long it all takes, how far and wide, how hard. The rush carries the god to it. */
const blow = (at: number, total: number, f: number, r: number, dmg: number, hit: Partial<Hit> = {}, more: Partial<Move> = {}): Move => ({ total, next: at + 4, rush: [2, at, 12], hits: [{ at, len: 3, f, up: 1, r, dmg, stun: 24, kb: 3.4, w: .3, ...hit }], ...more });
const air = (at: number, total: number, f: number, r: number, dmg: number, hit: Partial<Hit> = {}, more: Partial<Move> = {}): Move => blow(at, total, f, r, dmg, { len: 4, stun: 28, kb: 2, lift: 4.6, ...hit }, { rush: [1, at, 13], ...more });
/** The same blow all along a line, for arms that are longer than they should be. */
const along = (m: Move, ...fs: number[]): Move => ({ ...m, hits: fs.map((f) => ({ ...m.hits![0], f })) });
const seize = (at: number, total: number, f: number, r: number, rush: [number, number, number]): Move => ({ total, rush, hits: [{ at, len: 4, f, up: 1, r, dmg: 0, stun: 0, kb: 0, w: .4, seize: true }] });
const drop = (r: number, dmg: number, hit: Partial<Hit> = {}, more: Partial<Move> = {}): Move => ({ total: 60, hits: [{ at: 8, len: 40, f: .3, up: .5, r, dmg, stun: 32, kb: 7, lift: 7, w: .6, ...hit }], ...more });

export const GODS: Record<GodId, God> = {
  Cthulhu: { name: 'Cthulhu', title: 'The Dreamer in the Deep', about: 'Slow, huge and hard to stop. Take the blows, keep coming, and wake up.', color: '#1fd68c', run: .88, weight: 1.25, ease: 1, tall: 2.45, likes: 1.7,
    rule: { name: 'Dread', about: 'Every blow you take or land wakes you a little. Awake, you grow, and nothing light can stop you.', full: 100 },
    string: ['l1', 'l2', 'l3'], air: ['a1', 'a2'], jumps: 2, dash: { kind: 'sink', frames: 24, safe: 20, speed: 14, cost: 30 }, moves: {
    l1: blow(12, 32, 1.2, 1.25, 30, { stun: 27, w: .4 }), l2: blow(11, 32, 1.2, 1.3, 38, { stun: 30, w: .42 }), l3: blow(17, 48, 1.3, 1.8, 82, { kb: 14, lift: 8, w: .78, stun: 38, len: 4 }),
    heavy: blow(22, 47, 1.5, 1.4, 76, { kb: 12, lift: 6, w: .75, stun: 38, len: 4 }, { rush: [8, 22, 15], armor: [0, 22] }),
    smite: { total: 48, rush: [0, 8, 15], next: 18, armor: [0, 8], hits: [{ at: 8, len: 5, f: 1.6, up: 1, r: 1.7, dmg: 112, stun: 48, kb: 14, lift: 9, w: 1, breaks: true }], cast: [{ at: 9, k: 'swell', f: 1.4 }] },
    launch: blow(10, 34, 1.1, 1.45, 62, { stun: 46, kb: 1, lift: 13.4, w: .62, len: 4 }), a1: air(8, 28, 1, 1.45, 44, { w: .42, stun: 32 }), a2: air(11, 38, 1, 1.6, 76, { spike: true, kb: 5, lift: -19, w: .8, stun: 40 }), dive: drop(1.8, 70, { w: .8, lift: 9 }), surface: { total: 26, next: 10, hits: [{ at: 3, len: 4, f: .2, up: .8, r: 1.7, dmg: 40, stun: 32, kb: 5, lift: 9, w: .5 }] },
    grab: seize(14, 44, 1.5, 1, [3, 14, 9]), throw: { name: 'Down to Him', total: 74, toss: { path: [[0, 1.3, 0], [14, 1, 1.5], [40, .95, 1.9], [47, 1.5, 0]], hit: { at: 47, r: 0, dmg: 125, stun: 40, kb: 4, lift: 9, w: .95 } } },
    m1: { name: 'The Deep Rises', total: 46, cost: 35, cast: [{ at: 18, k: 'wave', f: 1.2 }] },
    m2: { name: "Grasp of R'lyeh", total: 40, cost: 40, cast: [{ at: 10, k: 'grasp', on: 'target' }] },
    m3: { name: 'Bad Dreams', total: 52, cost: 45, hits: [{ at: 22, len: 5, f: 0, up: 1, r: 4.2, dmg: 70, stun: 46, kb: 7, lift: 2, w: .75 }] },
    wrath: { name: "R'lyeh Rises", total: 236, safe: [0, 236], cast: [{ at: 4, k: 'pillar', on: 'all' }, { at: 46, k: 'pillar', on: 'all' }, { at: 88, k: 'pillar', on: 'all' }, { at: 130, k: 'pillar', on: 'all' }, { at: 160, k: 'tide', on: 'near' }] } } },
  Nyarlathotep: { name: 'Nyarlathotep', title: 'The Crawling Chaos', about: 'Quick and dishonest. Never alone, never where you hit, and half his attacks are lies.', color: '#5a6bff', run: 1.08, weight: 1, ease: 2, tall: 2.2, likes: 1.5,
    rule: { name: 'Doubles', about: 'Each Miracle hides a double. Your next big blow calls it, and it strikes from the other side.', full: 3 },
    string: ['l1', 'l2', 'l3', 'l4', 'l5'], air: ['a1', 'a2', 'a3'], jumps: 2, dash: { kind: 'step', frames: 13, safe: 11, speed: 4.6, cost: 25 }, moves: {
    l1: blow(5, 19, .95, 1, 24), l2: blow(5, 19, .95, 1, 24), l3: blow(6, 21, .95, 1.05, 26, { stun: 28 }), l4: blow(9, 26, .9, 1.1, 30, { stun: 26 }, { behind: 4 }), l5: blow(9, 33, 1, 1.2, 60, { kb: 14, lift: 7.4, w: .6, stun: 38, len: 4 }, { calls: 'one' }),
    heavy: blow(21, 41, 1.2, 1.2, 70, { kb: 8, lift: 4, w: .58, stun: 36, len: 4 }, { rush: [8, 21, 18], feint: 19, calls: 'one' }),
    smite: { total: 40, rush: [0, 6, 26], next: 14, calls: 'all', hits: [{ at: 6, len: 5, f: 1.2, up: 1, r: 1.35, dmg: 88, stun: 50, kb: 8, lift: 8, w: .85, breaks: true }] },
    launch: blow(8, 30, .95, 1.15, 40, { stun: 44, kb: 1, lift: 13, w: .58, len: 4 }, { calls: 'one' }), a1: air(5, 18, .8, 1.2, 28), a2: air(5, 18, .8, 1.2, 28), a3: air(8, 32, .8, 1.25, 56, { spike: true, kb: 6, lift: -17, w: .62, stun: 36 }, { calls: 'one' }), dive: drop(1.3, 55),
    grab: seize(9, 34, .9, .7, [2, 9, 16]), throw: { name: 'Change Partners', total: 46, toss: { path: [[0, 1, 0], [10, .7, .5], [19, -.2, 2.3], [27, -1.5, .5]], hit: { at: 27, r: 0, dmg: 92, stun: 38, kb: 13, lift: 8, w: .7 } } },
    m1: { name: 'The Red Tongue', total: 40, cost: 30, hits: [{ at: 15, len: 5, f: 3.6, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 17, w: .5, pull: true }, { at: 13, len: 5, f: 1.9, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 9, w: .5, pull: true }, { at: 17, len: 5, f: 5.4, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 23, w: .5, pull: true }] },
    m2: { name: 'A Thousand Masks', total: 38, cost: 40, behind: 14, safe: [4, 18], hits: [{ at: 21, len: 4, f: .9, up: 1, r: 1.4, dmg: 75, stun: 38, kb: 9, lift: 6, w: .65 }] },
    m3: { name: 'Hole in the World', total: 40, cost: 50, cast: [{ at: 18, k: 'orb', f: 1.4 }] },
    wrath: { name: 'The Court of Azathoth', total: 224, safe: [0, 224], cast: [{ at: 6, k: 'maw', on: 'target' }] } } },
  Hastur: { name: 'Hastur', title: 'He Who Is Not to Be Named', about: 'Keeps you at arm\'s length, and his arms are very long. Do not let him finish the word.', color: '#ffb21a', run: 1, weight: 1, ease: 1, tall: 2.3, likes: 3.3,
    rule: { name: 'The Name', about: 'Each blow writes a letter of your name over them. At the sixth it is spoken, and every Sign goes off.', full: 6 },
    string: ['l1', 'l2', 'l3'], air: ['a1', 'a2'], jumps: 2, hover: true, dash: { kind: 'glide', frames: 28, safe: 12, speed: 16.5, cost: 25 }, moves: {
    l1: along(blow(9, 28, 0, .8, 28, { kb: 2.4, w: .32 }, { rush: [2, 9, 6] }), 1, 2.3, 3.3), l2: along(blow(9, 29, 0, .8, 32, { kb: 2.4, stun: 29, w: .34 }, { rush: [2, 9, 6] }), 1, 2.3, 3.3), l3: blow(13, 42, 0, 2.9, 62, { kb: 15, lift: 6, w: .62, stun: 34, len: 4 }, { rush: [2, 13, 6] }),
    heavy: along(blow(21, 44, 0, .8, 64, { kb: 7, lift: 3, w: .6, stun: 34, len: 4 }, { rush: [6, 12, 6] }), 1.2, 2.5, 3.8, 5.1),
    smite: { total: 42, rush: [0, 7, 9], next: 16, hits: [1.2, 2.6].map((f) => ({ at: 7, len: 5, f, up: 1, r: 1.3, dmg: 92, stun: 48, kb: 4, lift: 9, w: .9, breaks: true })), cast: [{ at: 9, k: 'sign', on: 'target' }] },
    launch: along(blow(9, 32, 0, 1.2, 68, { stun: 46, kb: 1, lift: 13, w: .58, len: 4 }, { rush: [2, 10, 10] }), .9, 2.3), a1: along(air(6, 23, 0, 1.1, 44, { stun: 32 }), .8, 2.1), a2: air(8, 34, .8, 1.6, 88, { spike: true, kb: 8, lift: -17, w: .66, stun: 36 }), dive: drop(1.3, 55),
    grab: { ...seize(13, 42, 0, .75, [2, 8, 4]), hits: [.9, 2.1, 3.1].map((f) => ({ ...seize(13, 0, f, .75, [0, 0, 0]).hits![0] })) }, throw: { name: 'Winding Sheet', total: 62, toss: { path: [[0, 1.6, .3], [16, 1.1, .8], [36, 1.1, 1], [42, 1.4, .6]], hit: { at: 42, r: 0, dmg: 84, stun: 36, kb: 19, lift: 7.5, w: .65 } } },
    m1: { name: 'Tatters of the King', total: 38, cost: 30, cast: [{ at: 14, k: 'rag', f: .9 }, { at: 14, k: 'rag', f: .9, turn: [.985, .174] }, { at: 14, k: 'rag', f: .9, turn: [.985, -.174] }, { at: 14, k: 'rag', f: .9, turn: [.94, .342] }, { at: 14, k: 'rag', f: .9, turn: [.94, -.342] }] },
    m2: { name: 'The Yellow Sign', total: 34, cost: 35, cast: [{ at: 14, k: 'sign', f: 2.4 }] },
    m3: { name: 'Mists of Hali', total: 36, cost: 45, cast: [{ at: 14, k: 'hali' }] },
    wrath: { name: 'Carcosa Comes', total: 240, safe: [0, 240], cast: [{ at: 4, k: 'star', on: 'all' }, { at: 30, k: 'star', on: 'near' }, { at: 44, k: 'star', on: 'all' }, { at: 66, k: 'star', on: 'near' }, { at: 84, k: 'star', on: 'all' }, { at: 104, k: 'star', on: 'near' }, { at: 124, k: 'star', on: 'all' }, { at: 146, k: 'star', on: 'near' }, { at: 164, k: 'star', on: 'all' }] } } },
  Ithaqua: { name: 'Ithaqua', title: 'The Wind-Walker', about: 'Three jumps, free dashes in the air. Pick them up, and do not come down.', color: '#7fd8ff', run: 1.14, weight: 1, ease: 3, tall: 2.4, likes: 1.6,
    rule: { name: 'Never Land', about: 'Each blow struck in the air makes the next one harder. Touch the ground and the wind drops.', full: 5 },
    string: ['l1', 'l2', 'l3'], air: ['a1', 'a2', 'a3', 'a4'], jumps: 3, dash: { kind: 'gust', frames: 16, safe: 11, speed: 23, cost: 25, free: 2 }, moves: {
    l1: blow(6, 19, 1.15, 1.3, 38), l2: blow(6, 21, 1.15, 1.3, 32), l3: blow(8, 30, 1.1, 1.35, 46, { stun: 44, kb: 1.5, lift: 12, w: .5, len: 4 }, { rise: true }),
    heavy: blow(21, 39, 1.3, 1.5, 88, { kb: 12, lift: 5, w: .58, stun: 34, len: 4 }, { rush: [8, 21, 22] }),
    smite: { total: 42, rush: [0, 7, 30], next: 14, hits: [{ at: 6, len: 5, f: 1.4, up: 1, r: 1.5, dmg: 100, stun: 48, kb: 18, lift: 11, w: .9, breaks: true }] },
    launch: blow(8, 30, 1.05, 1.25, 32, { stun: 46, kb: 1, lift: 13.6, w: .58, len: 4 }), a1: air(6, 20, .9, 1.2, 15), a2: air(6, 20, .9, 1.2, 15), a3: air(7, 23, .9, 1.3, 18, { w: .4, lift: 5.4 }), a4: air(10, 34, .9, 1.3, 26, { spike: true, kb: 6, lift: -20, w: .7, stun: 38 }), dive: drop(1.5, 46, { lift: 6, kb: 2, stun: 36, w: .5 }, { bounce: true }),
    grab: seize(8, 36, 1, .75, [2, 8, 20]), throw: { name: 'Up With Me', total: 40, toss: { path: [[0, 1, 0], [10, .9, .1], [16, .8, .9]], hit: { at: 16, r: 0, dmg: 48, stun: 56, kb: .5, lift: 15.4, w: .6 } } },
    m1: { name: 'White Silence', total: 38, cost: 30, cast: [{ at: 15, k: 'gust', f: 1 }] },
    m2: { name: 'Taken Up', total: 64, cost: 45, rush: [8, 22, 21], carry: true, hits: [{ at: 12, len: 11, f: .8, up: 1, r: 1.35, dmg: 24, stun: 70, kb: 0, lift: 0, w: .5 }] },
    m3: { name: 'Footfall', total: 56, cost: 40, leap: 13, safe: [6, 16], cast: [{ at: 40, k: 'spikes' }] },
    wrath: { name: 'The Long Cold', total: 200, safe: [0, 200], cast: [{ at: 6, k: 'funnel', f: 2 }, { at: 22, k: 'funnel', f: 2, turn: [-.5, .866] }, { at: 38, k: 'funnel', f: 2, turn: [-.5, -.866] }] } } },
};
export const GOD_IDS = Object.keys(GODS) as GodId[];
