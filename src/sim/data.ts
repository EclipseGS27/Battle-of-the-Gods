// Every number of the fight. Distances in units (a god is about 2 tall, the arena 30 across), times in frames (60 a second).
export const RULES = {
  hp: 1000, arena: 15, body: .55, run: 7.2, gravity: 30, jump: 11, jump2: 10.5,
  divinity: 100, regen: 100 / 300, dash: 25, blink: 50, parryPays: 25,
  dashFrames: 20, dashSafe: 12, dashSpeed: 19, perfect: 7,
  aegisFrom: 3, aegisFor: 10, aegisTotal: 34, stagger: 48,
  tap: 14, smiteFrom: 30, smiteMax: 75,
  /** Frames a god can be kept in one combo before they burst free, and how long nobody can touch them after. */
  leash: 150, burstSafe: 60,
  /** Zeus: charges on one enemy, how long they last, what each is worth, how far it jumps. */ static: { max: 3, last: 420, dmg: 15, jump: 5.5, share: .7 },
  /** Poseidon: how long water lies, how much of it, and what standing in it gives him. */ tide: { max: 7, run: 1.32, reach: 1.16, force: 1.1 },
  /** Mars: how many follow him, what each adds to a heavy, how far in front they strike, what one saves him. */ legion: { max: 12, dmg: 4.2, f: 2.3, r: 1.5, shield: .62, cost: 2 },
  /** Janus: frames saved by the young face, force added by the old one. */ faces: { early: 3, late: 1.3, past: 180 },
  /** Anubis: how much harder he hits somebody who has dealt a whole life of damage. */ heart: { most: .42, full: 900 },
  /** Sekhmet: thirst a blow, how long it holds, how fast it fades, what it gives, and what it costs when full. */ thirst: { hit: 7, hold: 150, fade: .12, run: .2, force: .2, burn: .3 },
  plague: .11,
  omen: 48, rebirth: 180, rebirthSafe: 120, war: 4 * 60 * 60, credit: 480, wallHurt: 30,
};
/** What a blow does. f, up, side: where, from the feet of the attacker. kb: shove a second. lift: up a second. w: weight, 0 to 1, which drives freeze, shake and sound. */
export interface Hit { at: number; len?: number; f?: number; up?: number; r: number; dmg: number; stun: number; kb: number; lift?: number; w: number; /** Breaks an Aegis. */ breaks?: boolean; /** Drags in instead of pushing off. */ pull?: boolean; /** Sends a flying body down. */ spike?: boolean; /** Goes through an Aegis. */ sure?: boolean; /** Lands again on somebody this move has already hit. */ again?: boolean }
export type ShotKind = 'wave' | 'grasp' | 'orb' | 'rag' | 'sign' | 'hali' | 'gust' | 'spikes' | 'tide' | 'pillar' | 'maw' | 'star' | 'funnel'
  | 'bolt' | 'cloud' | 'chains' | 'etna' | 'pool' | 'breaker' | 'fissure' | 'sea' | 'ketos' | 'pilum' | 'wolf' | 'hasta' | 'march'
  | 'gate' | 'echo' | 'temple' | 'linen' | 'tomb' | 'scales' | 'ammit' | 'arrow' | 'spill' | 'sun' | 'lioness';
/** Anything let loose in the arena. arm: frames of warning before it can hurt. every: frames between blows on the same god (0: once). */
export interface Shot { arm?: number; life: number; r: number; grow?: number; speed?: number; home?: number; follow?: boolean; tall?: number; pull?: number; pullR?: number; every?: number; trap?: boolean; /** Spent on the first god it hits. */ once?: boolean; /** Seconds of plague it leaves, in frames. */ plague?: number; slow?: number; drain?: number; hard?: boolean; hit?: Omit<Hit, 'at'>; end?: Omit<Hit, 'at'> }
export interface Cast { at: number; k: ShotKind; f?: number; /** Under the target, or under every enemy. */ on?: 'target' | 'all' | 'near'; /** Turned this way: cosine and sine. */ turn?: [number, number]; /** Only if the blow landed. */ landed?: boolean; /** Only with this many legionaries. */ need?: number; /** From behind him, at the edge. */ back?: boolean }
export interface Move { name?: string; total: number; hits?: Hit[]; cast?: Cast[]; cost?: number; /** Rush: from frame, to frame, speed. home: towards the target. */ rush?: [number, number, number]; /** From here a landed blow can become something else, or a missed one can go on to the next in the string. */ next?: number; leap?: number; /** Appear behind the target at this frame. */ behind?: number; safe?: [number, number]; carry?: boolean;
  /** The rush goes straight through people. */ through?: boolean; /** Held down, it waits at this frame, for this long, and hits harder. */ hold?: [number, number]; /** Nothing gets past from the front between these frames: the shield wall stops it, the door sends it back. */ guard?: [number, number]; /** Walks on at this speed while it lasts. */ walk?: number; /** Goes back to where he was three seconds ago. */ back?: number; /** Drinks at this frame: heals, and the thirst is gone. */ drink?: number; /** How far off a computer player likes to use it. */ when?: [number, number] }
export type MoveId = 'l1' | 'l2' | 'l3' | 'l4' | 'heavy' | 'smite' | 'launch' | 'a1' | 'a2' | 'a3' | 'dive' | 'm1' | 'm2' | 'm3' | 'wrath';
export type GodId = 'Cthulhu' | 'Nyarlathotep' | 'Hastur' | 'Ithaqua' | 'Zeus' | 'Poseidon' | 'Mars' | 'Janus' | 'Anubis' | 'Sekhmet';
export interface God { name: string; title: string; about: string; /** What nobody else has. */ rule?: { name: string; about: string }; color: string; run: number; weight: number; /** 1 easy, 3 hard */ ease: number; tall: number; /** Everything he does, times this. Found by tools/balance.test.ts. */ might: number; moves: Record<MoveId, Move> }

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
  // Zeus
  bolt: { life: 34, r: .6, speed: 36, tall: 2.8, once: true, hit: { r: 0, dmg: 74, stun: 32, kb: 10, lift: 4, w: .7 } },
  cloud: { arm: 26, life: 290, r: 2.3, tall: 7, every: 52, hit: { r: 0, dmg: 24, stun: 26, kb: 1, w: .45 } },
  chains: { arm: 16, life: 26, r: 3, tall: 7, hard: true, hit: { r: 0, dmg: 45, stun: 130, kb: 0, w: .7, sure: true } },
  etna: { arm: 86, life: 104, r: 6.2, tall: 9, hard: true, hit: { r: 0, dmg: 255, stun: 60, kb: 13, lift: 12, w: 1, sure: true } },
  // Poseidon
  pool: { life: 560, r: 1.9 },
  breaker: { life: 58, r: 1.7, grow: .01, speed: 11.5, tall: 3, hit: { r: 0, dmg: 80, stun: 38, kb: 17, lift: 5, w: .75 } },
  fissure: { life: 34, r: .95, speed: 20, tall: 1.4, hit: { r: 0, dmg: 66, stun: 44, kb: 1.5, lift: 13, w: .7 } },
  sea: { life: 240, r: 40, tall: 1.2, slow: .5 },
  ketos: { arm: 66, life: 82, r: 3, tall: 8, hard: true, speed: 4.4, home: .06, hit: { r: 0, dmg: 165, stun: 60, kb: 5, lift: 17, w: 1, sure: true } },
  // Mars
  pilum: { life: 34, r: .5, speed: 27, tall: 2.4, once: true, hit: { r: 0, dmg: 23, stun: 24, kb: 5, w: .35 } },
  wolf: { life: 130, r: .85, speed: 12.5, home: .13, tall: 2, once: true, hit: { r: 0, dmg: 58, stun: 62, kb: 1, w: .7 } },
  hasta: { arm: 32, life: 60, r: 1.7, tall: 7, hard: true, hit: { r: 0, dmg: 48, stun: 34, kb: 3, lift: 6, w: .7, sure: true } },
  march: { life: 104, r: 4.4, speed: 17, tall: 3.4, hard: true, every: 11, hit: { r: 0, dmg: 40, stun: 30, kb: 9, lift: 4, w: .6, sure: true } },
  // Janus
  gate: { arm: 12, life: 520, r: 1.15, tall: 3, hit: { r: 0, dmg: 40, stun: 30, kb: 7, lift: 6, w: .5 } },
  echo: { arm: 24, life: 34, r: 2, tall: 5, hard: true, hit: { r: 0, dmg: 34, stun: 32, kb: 5, lift: 6, w: .75, sure: true } },
  temple: { life: 236, r: 1 },
  // Anubis
  linen: { life: 19, r: .75, speed: 25, tall: 2.6, once: true, hit: { r: 0, dmg: 38, stun: 46, kb: 20, w: .5, pull: true } },
  tomb: { arm: 24, life: 34, r: 1.9, tall: 4, hit: { r: 0, dmg: 58, stun: 42, kb: 8, lift: 10, w: .9, sure: true } },
  scales: { arm: 24, life: 150, r: 2.6, tall: 7, hard: true, pull: 8, pullR: 30, every: 26, hit: { r: 0, dmg: 15, stun: 34, kb: .5, w: .35, pull: true, sure: true }, end: { r: 3.4, dmg: 110, stun: 60, kb: 1, lift: 4, w: .9, sure: true } },
  ammit: { arm: 34, life: 46, r: 3.6, tall: 7, hard: true, hit: { r: 0, dmg: 118, stun: 50, kb: 12, lift: 14, w: 1, sure: true } },
  // Sekhmet
  arrow: { life: 90, r: .5, speed: 21, home: .07, tall: 4, once: true, plague: 90, hit: { r: 0, dmg: 8, stun: 15, kb: 1.5, w: .25 } },
  spill: { arm: 10, life: 420, r: 2.1, tall: 1.2, trap: true, hit: { r: 0, dmg: 20, stun: 56, kb: 1, w: .4 } },
  sun: { life: 240, r: 1 },
  lioness: { life: 60, r: 2.1, speed: 27, tall: 4.5, hard: true, hit: { r: 0, dmg: 104, stun: 44, kb: 13, lift: 10, w: 1, sure: true } },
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
  Cthulhu: { name: 'Cthulhu', title: 'The Dreamer in the Deep', about: 'Slow, huge and hard to stop. Holds you still, then drops the sea on you.', color: '#1fd68c', run: .88, weight: 1.25, ease: 1, tall: 2.45, might: 1.11, moves: { ...basics({ quick: 1.12, reach: 1.18, force: 1.12 }),
    m1: { name: 'The Deep Rises', total: 46, cost: 35, when: [2, 9], cast: [{ at: 18, k: 'wave', f: 1.2 }] },
    m2: { name: "Grasp of R'lyeh", total: 40, cost: 40, when: [1.5, 9], cast: [{ at: 10, k: 'grasp', on: 'target' }] },
    m3: { name: 'Bad Dreams', total: 52, cost: 45, when: [0, 3.4], hits: [{ at: 22, len: 5, f: 0, up: 1, r: 4.2, dmg: 70, stun: 46, kb: 7, lift: 2, w: .75 }] },
    wrath: { name: "R'lyeh Rises", total: 236, safe: [0, 236], cast: [{ at: 4, k: 'pillar', on: 'all' }, { at: 46, k: 'pillar', on: 'all' }, { at: 88, k: 'pillar', on: 'all' }, { at: 130, k: 'pillar', on: 'all' }, { at: 160, k: 'tide', on: 'near' }] } } },
  Nyarlathotep: { name: 'Nyarlathotep', title: 'The Crawling Chaos', about: 'Quick and dishonest. Drags you in, steps behind you, leaves a hole in the world.', color: '#5a6bff', run: 1.06, weight: .95, ease: 3, tall: 2.2, might: 0.958, moves: { ...basics({ quick: .96, reach: 1, force: .93 }),
    m1: { name: 'The Red Tongue', total: 40, cost: 30, when: [2, 6], hits: [{ at: 15, len: 5, f: 3.6, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 17, w: .5, pull: true }, { at: 13, len: 5, f: 1.9, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 9, w: .5, pull: true }, { at: 17, len: 5, f: 5.4, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 23, w: .5, pull: true }] },
    m2: { name: 'A Thousand Masks', total: 38, cost: 40, when: [2, 11], behind: 14, safe: [4, 18], hits: [{ at: 21, len: 4, f: .9, up: 1, r: 1.4, dmg: 75, stun: 38, kb: 9, lift: 6, w: .65 }] },
    m3: { name: 'Hole in the World', total: 40, cost: 50, when: [0, 8], cast: [{ at: 18, k: 'orb', f: 1.4 }] },
    wrath: { name: 'The Court of Azathoth', total: 224, safe: [0, 224], cast: [{ at: 6, k: 'maw', on: 'target' }] } } },
  Hastur: { name: 'Hastur', title: 'He Who Is Not to Be Named', about: 'Fights from afar. Fills the ground with signs you must not step on.', color: '#ffb21a', run: .97, weight: 1, ease: 2, tall: 2.3, might: 1.147, moves: { ...basics({ quick: .98, reach: 1.12, force: .98 }),
    m1: { name: 'Tatters of the King', total: 38, cost: 30, when: [2, 9], cast: [{ at: 14, k: 'rag', f: .9 }, { at: 14, k: 'rag', f: .9, turn: [.985, .174] }, { at: 14, k: 'rag', f: .9, turn: [.985, -.174] }, { at: 14, k: 'rag', f: .9, turn: [.94, .342] }, { at: 14, k: 'rag', f: .9, turn: [.94, -.342] }] },
    m2: { name: 'The Yellow Sign', total: 34, cost: 35, when: [1, 8], cast: [{ at: 14, k: 'sign', f: 2.4 }] },
    m3: { name: 'Mists of Hali', total: 36, cost: 45, when: [0, 3], cast: [{ at: 14, k: 'hali' }] },
    wrath: { name: 'Carcosa Comes', total: 240, safe: [0, 240], cast: [{ at: 4, k: 'star', on: 'all' }, { at: 30, k: 'star', on: 'near' }, { at: 44, k: 'star', on: 'all' }, { at: 66, k: 'star', on: 'near' }, { at: 84, k: 'star', on: 'all' }, { at: 104, k: 'star', on: 'near' }, { at: 124, k: 'star', on: 'all' }, { at: 146, k: 'star', on: 'near' }, { at: 164, k: 'star', on: 'all' }] } } },
  Ithaqua: { name: 'Ithaqua', title: 'The Wind-Walker', about: 'Fast, light and at home in the air. Carries you up and lets go.', color: '#7fd8ff', run: 1.14, weight: .88, ease: 2, tall: 2.4, might: 1.13, moves: { ...basics({ quick: .9, reach: 1.12, force: .98 }),
    m1: { name: 'White Silence', total: 38, cost: 30, when: [1.5, 9], cast: [{ at: 15, k: 'gust', f: 1 }] },
    m2: { name: 'Taken Up', total: 64, cost: 45, when: [2, 6], rush: [8, 22, 21], carry: true, hits: [{ at: 12, len: 11, f: .8, up: 1, r: 1.2, dmg: 30, stun: 70, kb: 0, lift: 0, w: .5 }] },
    m3: { name: 'Footfall', total: 56, cost: 40, when: [0, 8], leap: 13, safe: [6, 16], cast: [{ at: 40, k: 'spikes' }] },
    wrath: { name: 'The Long Cold', total: 200, safe: [0, 200], cast: [{ at: 6, k: 'funnel', f: 2 }, { at: 22, k: 'funnel', f: 2, turn: [-.5, .866] }, { at: 38, k: 'funnel', f: 2, turn: [-.5, -.866] }] } } },
  Zeus: { name: 'Zeus', title: 'Father of the Sky', about: 'He does not chase you. The sky does. Charge them up, then set them off.', rule: { name: 'Static', about: 'Light hits charge them. A heavy sets it off, and it jumps.' }, color: '#4f9dff', run: .93, weight: 1.1, ease: 1, tall: 2.42, might: 1.1, moves: { ...basics({ quick: 1.07, reach: 1.14, force: 1 }),
    m1: { name: 'Keraunos', total: 42, cost: 30, hold: [13, 45], cast: [{ at: 17, k: 'bolt', f: 1.1 }], when: [3, 13] },
    m2: { name: 'Stormstep', total: 36, cost: 35, rush: [9, 15, 58], through: true, safe: [5, 12], hits: [{ at: 9, len: 7, f: -.4, up: 1, r: 1.5, dmg: 62, stun: 38, kb: 3, lift: 8, w: .65 }], when: [2, 6] },
    m3: { name: 'Thunderhead', total: 38, cost: 45, cast: [{ at: 16, k: 'cloud', on: 'target' }], when: [1, 10] },
    wrath: { name: "Typhon's Grave", total: 214, safe: [0, 214], cast: [{ at: 6, k: 'chains', on: 'all' }, { at: 58, k: 'etna', on: 'target' }] } } },
  Poseidon: { name: 'Poseidon', title: 'Captain of the Drowned', about: 'Wherever he stands becomes the sea. Keep him off his water.', rule: { name: 'Tide', about: 'His blows leave water. On it he is faster, longer and stronger.' }, color: '#14bccb', run: .92, weight: 1.12, ease: 2, tall: 2.42, might: 1.106, moves: { ...basics({ quick: 1.06, reach: 1.18, force: .98 }),
    m1: { name: 'Breaker', total: 44, cost: 35, cast: [{ at: 17, k: 'breaker', f: 1.3 }], when: [1.5, 8] },
    m2: { name: 'Earthshaker', total: 42, cost: 30, cast: [{ at: 15, k: 'fissure', f: 1.2 }], when: [1.5, 9] },
    m3: { name: 'Hippocampus', total: 56, cost: 45, rush: [11, 40, 17], through: true, safe: [8, 14], hits: [{ at: 11, len: 30, f: .5, up: 1, r: 1.6, dmg: 78, stun: 42, kb: 11, lift: 10, w: .75 }], when: [2, 9] },
    wrath: { name: 'Drown the Plain', total: 236, safe: [0, 236], cast: [{ at: 2, k: 'sea' }, { at: 40, k: 'ketos', on: 'all' }, { at: 142, k: 'ketos', on: 'all' }] } } },
  Mars: { name: 'Mars', title: 'Father of Rome', about: 'You are not fighting a man. You are fighting Rome. Slow, and never alone.', rule: { name: 'Legion', about: 'Hits raise the dead of Rome. They strike with him and shield him.' }, color: '#ff3b45', run: .86, weight: 1.22, ease: 1, tall: 2.38, might: 0.94, moves: { ...basics({ quick: 1.08, reach: 1.16, force: .98 }),
    m1: { name: 'Pilum', total: 40, cost: 30, cast: [{ at: 16, k: 'pilum', f: .9 }, { at: 17, k: 'pilum', f: .9, turn: [0.988, 0.156] }, { at: 18, k: 'pilum', f: .9, turn: [0.988, -0.156] }, { at: 16, k: 'pilum', f: .9, turn: [0.951, 0.309], need: 3 }, { at: 17, k: 'pilum', f: .9, turn: [0.951, -0.309], need: 3 }, { at: 18, k: 'pilum', f: .9, turn: [0.891, 0.454], need: 6 }, { at: 16, k: 'pilum', f: .9, turn: [0.891, -0.454], need: 6 }, { at: 17, k: 'pilum', f: .9, turn: [0.788, 0.616], need: 9 }, { at: 18, k: 'pilum', f: .9, turn: [0.788, -0.616], need: 9 }], when: [2, 10] },
    m2: { name: 'Testudo', total: 62, cost: 30, guard: [4, 44], walk: 4.4, hits: [{ at: 46, len: 5, f: 1.1, up: 1, r: 1.5, dmg: 72, stun: 40, kb: 15, lift: 5, w: .8, breaks: true }], when: [1, 4] },
    m3: { name: 'She-Wolf', total: 40, cost: 40, cast: [{ at: 16, k: 'wolf', f: 1.2 }], when: [2.5, 12] },
    wrath: { name: 'Mars Vigila', total: 236, safe: [0, 236], cast: [{ at: 4, k: 'hasta', on: 'all' }, { at: 14, k: 'hasta', on: 'near' }, { at: 26, k: 'hasta', on: 'near' }, { at: 38, k: 'hasta', on: 'all' }, { at: 50, k: 'hasta', on: 'near' }, { at: 62, k: 'hasta', on: 'near' }, { at: 74, k: 'hasta', on: 'all' }, { at: 128, k: 'march', back: true }] } } },
  Janus: { name: 'Janus', title: 'Keeper of Every Door', about: 'Two faces, two tempers. Every door is his, and he knows where you will come out.', rule: { name: 'Two Faces', about: 'Every Miracle turns his head. The young face is quick, the old one final.' }, color: '#a855ff', run: 1.02, weight: .96, ease: 3, tall: 2.32, might: 0.885, moves: { ...basics({ quick: 1, reach: 1.16, force: .95 }),
    m1: { name: 'Gate', total: 34, cost: 25, cast: [{ at: 12, k: 'gate', f: 1.7 }, { at: 13, k: 'gate', on: 'target' }], when: [2.5, 11] },
    m2: { name: 'Turn the Key', total: 34, cost: 30, safe: [2, 16], back: 12, hits: [{ at: 8, len: 4, f: 0, up: 1, r: 2.3, dmg: 58, stun: 36, kb: 9, lift: 7, w: .65 }], when: [0, 2.6] },
    m3: { name: 'Threshold', total: 40, cost: 35, guard: [3, 24], hits: [{ at: 14, len: 5, f: 1.5, up: 1, r: 1.5, dmg: 74, stun: 40, kb: 14, lift: 4, w: .8 }], when: [0, 3.2] },
    wrath: { name: 'Gates of War', total: 236, safe: [0, 236], cast: [{ at: 2, k: 'temple' }, { at: 40, k: 'echo', on: 'all' }, { at: 56, k: 'echo', on: 'near' }, { at: 70, k: 'echo', on: 'all' }, { at: 84, k: 'echo', on: 'near' }, { at: 97, k: 'echo', on: 'all' }, { at: 109, k: 'echo', on: 'near' }, { at: 120, k: 'echo', on: 'all' }, { at: 130, k: 'echo', on: 'near' }, { at: 139, k: 'echo', on: 'all' }, { at: 147, k: 'echo', on: 'near' }, { at: 154, k: 'echo', on: 'all' }, { at: 160, k: 'echo', on: 'near' }] } } },
  Anubis: { name: 'Anubis', title: 'Weigher of Hearts', about: 'He does not hate you. He is weighing you. The more you have hurt, the more it will hurt.', rule: { name: 'Weight of the Heart', about: 'The more damage you have dealt, the harder he hits you.' }, color: '#e9bd4a', run: .96, weight: 1.05, ease: 2, tall: 2.46, might: 0.95, moves: { ...basics({ quick: 1.04, reach: 1.2, force: .96 }),
    m1: { name: 'Linen', total: 38, cost: 30, cast: [{ at: 14, k: 'linen', f: 1 }], when: [2.6, 8] },
    m2: { name: 'Seal the Tomb', total: 60, cost: 45, rush: [6, 14, 14], hits: [{ at: 14, len: 4, f: 1.1, up: 1, r: 1.15, dmg: 36, stun: 58, kb: 0, w: .6, sure: true }], cast: [{ at: 20, k: 'tomb', on: 'target', landed: true }], when: [0, 2.6] },
    m3: { name: 'Walk Between', total: 46, cost: 40, behind: 22, safe: [5, 24], hits: [{ at: 27, len: 5, f: .9, up: 1.2, r: 1.45, dmg: 66, stun: 46, kb: 1, lift: 13, w: .7 }], when: [2, 12] },
    wrath: { name: 'The Weighing', total: 236, safe: [0, 236], cast: [{ at: 4, k: 'scales', on: 'target' }, { at: 164, k: 'ammit', on: 'target' }] } } },
  Sekhmet: { name: 'Sekhmet', title: 'The Red Lady', about: 'Fast, close and always thirsty. She gets better the longer it goes on, until it eats her.', rule: { name: 'Bloodlust', about: 'Every hit makes her faster and stronger. Full, she burns until she drinks.' }, color: '#ff7a1f', run: 1.12, weight: .92, ease: 2, tall: 2.26, might: 0.791, moves: { ...basics({ quick: .88, reach: .98, force: .97 }),
    m1: { name: 'Pounce', total: 46, cost: 30, rush: [8, 20, 25], hits: [{ at: 11, len: 10, f: .8, up: 1, r: 1.15, dmg: 22, stun: 30, kb: 1, w: .4 }, { at: 26, len: 3, f: 1, up: 1, r: 1.5, dmg: 22, stun: 30, kb: 1, w: .4, again: true }, { at: 33, len: 4, f: 1.1, up: 1, r: 1.6, dmg: 34, stun: 40, kb: 10, lift: 9, w: .7, again: true }], when: [1.5, 6] },
    m2: { name: 'Seven Arrows', total: 46, cost: 40, cast: [{ at: 14, k: 'arrow', f: .8, turn: [0.500, -0.866] }, { at: 17, k: 'arrow', f: .8, turn: [0.500, 0.866] }, { at: 20, k: 'arrow', f: .8, turn: [0.766, -0.643] }, { at: 23, k: 'arrow', f: .8, turn: [0.766, 0.643] }, { at: 26, k: 'arrow', f: .8, turn: [0.940, -0.342] }, { at: 29, k: 'arrow', f: .8, turn: [0.940, 0.342] }, { at: 32, k: 'arrow', f: .8, turn: [1.000, 0.000] }], when: [3, 12] },
    m3: { name: 'Red Beer', total: 46, cost: 35, drink: 22, cast: [{ at: 24, k: 'spill', f: 1.4 }], when: [0, 9] },
    wrath: { name: 'Eye of Ra', total: 236, safe: [0, 236], cast: [{ at: 2, k: 'sun' }, { at: 62, k: 'lioness', f: 1 }, { at: 114, k: 'lioness', f: 1 }, { at: 166, k: 'lioness', f: 1 }] } } },
};
export const GOD_IDS = Object.keys(GODS) as GodId[];
