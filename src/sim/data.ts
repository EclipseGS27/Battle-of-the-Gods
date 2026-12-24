// Every number of the fight. Distances in units (a god is about 2 tall, the arena 30 across), times in frames (60 a second).
export const RULES = {
  hp: 1000, arena: 15, body: .55, run: 7.2, gravity: 30, jump: 11, jump2: 10.5,
  divinity: 100, regen: 100 / 300, dash: 25, blink: 50, parryPays: 25,
  dashFrames: 20, dashSafe: 12, dashSpeed: 19, perfect: 7,
  aegisFrom: 3, aegisFor: 10, aegisTotal: 34, stagger: 48,
  tap: 14, smiteFrom: 30, smiteMax: 75,
  /** Frames a god can be kept in one combo before they burst free, and how long nobody can touch them after. */
  leash: 150, burstSafe: 60,
  omen: 48, rebirth: 180, rebirthSafe: 120, war: 4 * 60 * 60, credit: 480, wallHurt: 30,
};
/** What a blow does. f, up, side: where, from the feet of the attacker. kb: shove a second. lift: up a second. w: weight, 0 to 1, which drives freeze, shake and sound. */
export interface Hit { at: number; len?: number; f?: number; up?: number; r: number; dmg: number; stun: number; kb: number; lift?: number; w: number; /** Breaks an Aegis. */ breaks?: boolean; /** Drags in instead of pushing off. */ pull?: boolean; /** Sends a flying body down. */ spike?: boolean; sure?: boolean }
export type ShotKind = 'wave' | 'grasp' | 'orb' | 'rag' | 'sign' | 'hali' | 'gust' | 'spikes' | 'tide' | 'pillar' | 'maw' | 'star' | 'funnel';
/** Anything let loose in the arena. arm: frames of warning before it can hurt. every: frames between blows on the same god (0: once). */
export interface Shot { arm?: number; life: number; r: number; grow?: number; speed?: number; home?: number; follow?: boolean; tall?: number; pull?: number; pullR?: number; every?: number; trap?: boolean; slow?: number; drain?: number; hard?: boolean; hit?: Omit<Hit, 'at'>; end?: Omit<Hit, 'at'> }
export interface Cast { at: number; k: ShotKind; f?: number; /** Under the target, or under every enemy. */ on?: 'target' | 'all' | 'near'; /** Turned this way: cosine and sine. */ turn?: [number, number] }
export interface Move { name?: string; total: number; hits?: Hit[]; cast?: Cast[]; cost?: number; /** Rush: from frame, to frame, speed. home: towards the target. */ rush?: [number, number, number]; /** From here a landed blow can become something else, or a missed one can go on to the next in the string. */ next?: number; leap?: number; /** Appear behind the target at this frame. */ behind?: number; safe?: [number, number]; carry?: boolean }
export type MoveId = 'l1' | 'l2' | 'l3' | 'l4' | 'heavy' | 'smite' | 'launch' | 'a1' | 'a2' | 'a3' | 'dive' | 'm1' | 'm2' | 'm3' | 'wrath';
export type GodId = 'Cthulhu' | 'Nyarlathotep' | 'Hastur' | 'Ithaqua';
export interface God { name: string; title: string; about: string; color: string; run: number; weight: number; /** 1 easy, 3 hard */ ease: number; tall: number; moves: Record<MoveId, Move> }

export const SHOTS: Record<ShotKind, Shot> = {
  wave: { life: 62, r: 1.25, grow: .012, speed: 13, tall: 2.6, hit: { r: 0, dmg: 85, stun: 34, kb: 9, lift: 8, w: .7 } },
  grasp: { arm: 24, life: 44, r: 1.5, tall: 2.6, hit: { r: 0, dmg: 60, stun: 58, kb: 0, w: .7 } },
  orb: { life: 160, r: 1, speed: 3.2, home: .04, tall: 2.4, pull: 5, pullR: 4.5, every: 26, hit: { r: 0, dmg: 14, stun: 20, kb: 1, w: .25, pull: true }, end: { r: 2.4, dmg: 55, stun: 34, kb: 9, lift: 8, w: .7 } },
  rag: { life: 40, r: .5, speed: 23, tall: 2, hit: { r: 0, dmg: 22, stun: 22, kb: 4, w: .3 } },
  sign: { arm: 26, life: 600, r: 1.5, tall: 2.4, trap: true, hit: { r: 0, dmg: 90, stun: 40, kb: 3, lift: 11, w: .75 } },
  hali: { life: 260, r: 3.2, tall: 3, follow: true, slow: .55, drain: .55, every: 24, hit: { r: 0, dmg: 8, stun: 0, kb: 0, w: .1 } },
  gust: { life: 34, r: 1.1, grow: .03, speed: 20, tall: 2.6, hit: { r: 0, dmg: 70, stun: 30, kb: 17, lift: 5, w: .7 } },
  spikes: { arm: 2, life: 22, r: 2.4, tall: 2.2, hit: { r: 0, dmg: 45, stun: 34, kb: 5, lift: 9, w: .7 } },
  pillar: { arm: 34, life: 60, r: 1.7, tall: 5, hard: true, hit: { r: 0, dmg: 62, stun: 38, kb: 2, lift: 10, w: .8, sure: true } },
  tide: { arm: 40, life: 70, r: 6.5, tall: 4, hard: true, hit: { r: 0, dmg: 130, stun: 50, kb: 15, lift: 12, w: 1, sure: true } },
  maw: { arm: 20, life: 190, r: 2.6, tall: 6, pull: 7.6, pullR: 30, hard: true, every: 24, hit: { r: 0, dmg: 24, stun: 26, kb: 2, w: .4, pull: true, sure: true }, end: { r: 5, dmg: 140, stun: 50, kb: 16, lift: 12, w: 1, sure: true } },
  star: { arm: 42, life: 54, r: 2.1, tall: 6, hard: true, hit: { r: 0, dmg: 85, stun: 40, kb: 6, lift: 10, w: .9, sure: true } },
  funnel: { arm: 14, life: 220, r: 1.5, speed: 5.4, home: .035, tall: 6, hard: true, every: 22, hit: { r: 0, dmg: 26, stun: 28, kb: 1.5, lift: 5, w: .4, sure: true }, end: { r: 2.6, dmg: 60, stun: 44, kb: 11, lift: 10, w: .9, sure: true } },
};

/** The part every god shares: three quick blows and a finisher, tuned by reach, quickness and force. */
function basics(o: { quick: number; reach: number; force: number }): Record<Exclude<MoveId, 'm1' | 'm2' | 'm3' | 'wrath'>, Move> {
  const t = (n: number) => Math.max(5, Math.round(n * o.quick)), d = (n: number) => Math.round(n * o.force), R = o.reach;
  const blow = (at: number, total: number, dmg: number, more: Partial<Hit> = {}): Move => ({ total: t(total), next: t(at) + 5, rush: [2, t(at), 11], hits: [{ at: t(at), len: 3, f: .95 * R, up: 1, r: .95 * R, dmg: d(dmg), stun: 24, kb: 3.4, w: .3, ...more }] });
  const air = (at: number, total: number, dmg: number, more: Partial<Hit> = {}): Move => ({ total: t(total), next: t(at) + 4, rush: [1, t(at), 12], hits: [{ at: t(at), len: 4, f: .8 * R, up: 1, r: 1.15 * R, dmg: d(dmg), stun: 28, kb: 2, lift: 4.6, w: .3, ...more }] });
  return {
    l1: blow(7, 24, 30), l2: blow(7, 24, 30), l3: blow(8, 27, 36, { w: .35, stun: 27 }), l4: { ...blow(13, 40, 52, { kb: 15, lift: 6, w: .6, stun: 34, r: 1.15 * R }) },
    heavy: { total: 36, rush: [6, 14, 12], next: 20, hits: [{ at: 14, len: 4, f: 1.1 * R, up: 1, r: 1.15 * R, dmg: d(60), stun: 32, kb: 10, lift: 3, w: .55 }] },
    smite: { total: 40, rush: [0, 7, 17], next: 14, hits: [{ at: 6, len: 5, f: 1.25 * R, up: 1, r: 1.4 * R, dmg: d(110), stun: 48, kb: 16, lift: 8, w: .9, breaks: true }] },
    launch: { total: 32, rush: [2, 9, 12], next: 12, hits: [{ at: 9, len: 4, f: .95 * R, up: 1.2, r: 1.2 * R, dmg: d(45), stun: 44, kb: 1, lift: 13, w: .6 }] },
    a1: air(6, 22, 28), a2: air(6, 22, 28), a3: air(9, 34, 55, { spike: true, kb: 6, lift: -17, w: .65, stun: 36 }),
    dive: { total: 60, hits: [{ at: 8, len: 40, f: .3, up: .5, r: 1.3 * R, dmg: d(60), stun: 32, kb: 7, lift: 7, w: .6 }] },
  };
}

export const GODS: Record<GodId, God> = {
  Cthulhu: { name: 'Cthulhu', title: 'The Dreamer in the Deep', about: 'Slow, huge and hard to stop. Holds you still, then drops the sea on you.', color: '#1fd68c', run: .88, weight: 1.25, ease: 1, tall: 2.45, moves: { ...basics({ quick: 1.12, reach: 1.18, force: 1.12 }),
    m1: { name: 'The Deep Rises', total: 46, cost: 35, cast: [{ at: 18, k: 'wave', f: 1.2 }] },
    m2: { name: "Grasp of R'lyeh", total: 40, cost: 40, cast: [{ at: 10, k: 'grasp', on: 'target' }] },
    m3: { name: 'Bad Dreams', total: 52, cost: 45, hits: [{ at: 22, len: 5, f: 0, up: 1, r: 4.2, dmg: 70, stun: 46, kb: 7, lift: 2, w: .75 }] },
    wrath: { name: "R'lyeh Rises", total: 236, safe: [0, 236], cast: [{ at: 4, k: 'pillar', on: 'all' }, { at: 46, k: 'pillar', on: 'all' }, { at: 88, k: 'pillar', on: 'all' }, { at: 130, k: 'pillar', on: 'all' }, { at: 160, k: 'tide', on: 'near' }] } } },
  Nyarlathotep: { name: 'Nyarlathotep', title: 'The Crawling Chaos', about: 'Quick and dishonest. Drags you in, steps behind you, leaves a hole in the world.', color: '#5a6bff', run: 1.06, weight: .95, ease: 3, tall: 2.2, moves: { ...basics({ quick: .96, reach: 1, force: .93 }),
    m1: { name: 'The Red Tongue', total: 40, cost: 30, hits: [{ at: 15, len: 5, f: 3.6, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 17, w: .5, pull: true }, { at: 13, len: 5, f: 1.9, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 9, w: .5, pull: true }, { at: 17, len: 5, f: 5.4, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 23, w: .5, pull: true }] },
    m2: { name: 'A Thousand Masks', total: 38, cost: 40, behind: 14, safe: [4, 18], hits: [{ at: 21, len: 4, f: .9, up: 1, r: 1.4, dmg: 75, stun: 38, kb: 9, lift: 6, w: .65 }] },
    m3: { name: 'Hole in the World', total: 40, cost: 50, cast: [{ at: 18, k: 'orb', f: 1.4 }] },
    wrath: { name: 'The Court of Azathoth', total: 224, safe: [0, 224], cast: [{ at: 6, k: 'maw', on: 'target' }] } } },
  Hastur: { name: 'Hastur', title: 'He Who Is Not to Be Named', about: 'Fights from afar. Fills the ground with signs you must not step on.', color: '#ffb21a', run: .97, weight: 1, ease: 2, tall: 2.3, moves: { ...basics({ quick: .98, reach: 1.12, force: .98 }),
    m1: { name: 'Tatters of the King', total: 38, cost: 30, cast: [{ at: 14, k: 'rag', f: .9 }, { at: 14, k: 'rag', f: .9, turn: [.985, .174] }, { at: 14, k: 'rag', f: .9, turn: [.985, -.174] }, { at: 14, k: 'rag', f: .9, turn: [.94, .342] }, { at: 14, k: 'rag', f: .9, turn: [.94, -.342] }] },
    m2: { name: 'The Yellow Sign', total: 34, cost: 35, cast: [{ at: 14, k: 'sign', f: 2.4 }] },
    m3: { name: 'Mists of Hali', total: 36, cost: 45, cast: [{ at: 14, k: 'hali' }] },
    wrath: { name: 'Carcosa Comes', total: 240, safe: [0, 240], cast: [{ at: 4, k: 'star', on: 'all' }, { at: 30, k: 'star', on: 'near' }, { at: 44, k: 'star', on: 'all' }, { at: 66, k: 'star', on: 'near' }, { at: 84, k: 'star', on: 'all' }, { at: 104, k: 'star', on: 'near' }, { at: 124, k: 'star', on: 'all' }, { at: 146, k: 'star', on: 'near' }, { at: 164, k: 'star', on: 'all' }] } } },
  Ithaqua: { name: 'Ithaqua', title: 'The Wind-Walker', about: 'Fast, light and at home in the air. Carries you up and lets go.', color: '#7fd8ff', run: 1.14, weight: .88, ease: 2, tall: 2.4, moves: { ...basics({ quick: .9, reach: 1.12, force: .98 }),
    m1: { name: 'White Silence', total: 38, cost: 30, cast: [{ at: 15, k: 'gust', f: 1 }] },
    m2: { name: 'Taken Up', total: 64, cost: 45, rush: [8, 22, 21], carry: true, hits: [{ at: 12, len: 11, f: .8, up: 1, r: 1.2, dmg: 30, stun: 70, kb: 0, lift: 0, w: .5 }] },
    m3: { name: 'Footfall', total: 56, cost: 40, leap: 13, safe: [6, 16], cast: [{ at: 40, k: 'spikes' }] },
    wrath: { name: 'The Long Cold', total: 200, safe: [0, 200], cast: [{ at: 6, k: 'funnel', f: 2 }, { at: 22, k: 'funnel', f: 2, turn: [-.5, .866] }, { at: 38, k: 'funnel', f: 2, turn: [-.5, -.866] }] } } },
};
export const GOD_IDS = Object.keys(GODS) as GodId[];
