// Every number of the fight. Distances in units (a god is about 2 tall, the arena 30 across), times in frames (60 a second).
export const RULES = {
  hp: 1000, arena: 15, body: .55, run: 7.2, gravity: 30, jump: 11, jump2: 10.5, /** How much faster things come down than they went up: somebody who jumped, somebody who was hit. */ fall: [1.25, 1.35], /** What a blow's push keeps of itself each frame. */ skid: .82, /** Extra frames of pain for being caught swinging. */ counter: 5,
  divinity: 100, regen: 100 / 300, dash: 25, /** The combo breaker: how many a round, frames it takes, frames nobody can touch them, and how hard everybody is thrown back. It costs nothing else. */ breaker: 1, breakFrames: 26, breakSafe: 40, breakPush: 19, parryPays: 25,
  dashFrames: 20, dashSafe: 12, dashSpeed: 19, perfect: 7,
  aegisFrom: 0, aegisFor: 13, aegisTotal: 34, stagger: 48,
  /** Block: free. How fast you walk, and the least time it stays up. */
  guardWalk: .38, guardLeast: 8,
  /** One combo holds one launch and one slam that bounces. slam: how fast they come back up, and frames they stay helpless. spent: what a second launch keeps of its height, and how far it throws them instead. */
  slam: 8.2, slamStun: 62, /** How much of its pull the ground has on somebody bouncing: low and long, so there is time to choose what comes next. */ slamFloat: .55, spentLift: 7.5, spentKb: 13, /** After the slam each blow holds this much less than the one before. */ tire: .16, /** A Heavy, a dive or a Miracle used twice in one combo: how long it still holds, and what it still does. */ stale: .4, staleDmg: .6,
  /** Frames to break out of a grab by grabbing back. */
  tech: 18,
  /** Frames after getting up in which nobody can take hold of you again. */
  slip: 60,
  tap: 14, smiteFrom: 30, smiteMax: 75, /** Landing a charged Heavy: Energy back, blows after it that still do everything, and more frames for the combo. */ smitePays: 25, smiteFull: 3, smiteLeash: 50, /** And the dash out of it: free, this long, and how many frames each of the two spends in slow motion. */ chase: { frames: 14, self: 16, them: 44 },
  /** Worship for a point of damage dealt, and for one suffered: gods are watched when they bleed too. */
  praise: .085, pity: .05,
  /** Hastur: letters in the Name, frames between two, frames until one fades, and from the last letter to the word. */
  letters: 6, letterGap: 16, letterFade: 420, spoken: 18,
  /** Cthulhu: Dread for a point of damage suffered and dealt, and how long he stays awake. */
  dreadTaken: .16, dreadDealt: .1, awake: 420,
  /** Ithaqua: how much each blow in the air adds to the next, frames on the ground before the wind drops, and how fast he can fall while it holds. */
  gale: .04, galeDrop: 45, galeFall: 4.5,
  /** Frames a god can be kept in one combo before they burst free, and how long nobody can touch them after. */
  /** Each blow of a combo does this much less than the one before, down to the least. */ lessDmg: .08, leastDmg: .2,
  leash: 145, /** The same inside a Wrath. */ leashWrath: 220, burstSafe: 60,
  /** Zeus: charges on one enemy, how long they last, what each is worth, how far it jumps. */ static: { max: 3, last: 420, dmg: 15, jump: 5.5, share: .7 },
  /** Poseidon: how long water lies, how much of it, and what standing in it gives him. */ tide: { max: 7, run: 1.32, reach: 1.16, force: 1.1 },
  /** Mars: how many follow him, what each adds to a heavy, how far in front they strike, what one saves him. */ legion: { max: 12, /** From this many they follow his last Light too. */ last: 4, /** All twelve at once, and how many are left. */ allDmg: 120, left: 3, dmg: 5, f: 2.3, r: 1.5, shield: .62, cost: 2 },
  /** Janus: frames saved by the young face, force added by the old one. */ faces: { early: 3, late: 1.3, past: 180 },
  /** Anubis: how much harder he hits somebody who has dealt a whole life of damage. */ heart: { most: .42, full: 900 },
  /** Sekhmet: thirst a blow, how long it holds, how fast it fades, what it gives, and what it costs when full. */ thirst: { hit: 7, hold: 150, fade: .12, run: .2, force: .2, burn: .3 },
  plague: .11,
  /** A Super: frames everybody stands still while it starts, what a miss or a block leaves in the meter, how much further it reaches for somebody already in a combo, what each blow before it takes off its damage and the least that is left, and frames nobody can touch them afterwards. */ omen: 26, superBack: 50, superCatch: 1.1, superLess: .045, superLeast: .55, superSafe: 55, rebirth: 180, rebirthSafe: 120, war: 4 * 60 * 60, credit: 480, wallHurt: 30,
};
/** What a blow does. f, up, side: where, from the feet of the attacker. kb: shove a second. lift: up a second. w: weight, 0 to 1, which drives freeze, shake and sound. */
export interface Hit { at: number; len?: number; f?: number; up?: number; r: number; dmg: number; stun: number; kb: number; lift?: number; w: number; /** Breaks an Aegis, or a block. */ breaks?: boolean; /** Drags in instead of pushing off. */ pull?: boolean; /** Sends a flying body down. */ spike?: boolean; /** Goes through an Aegis. */ sure?: boolean; /** Lands again on somebody this move has already hit. */ again?: boolean; /** Takes hold instead of hurting: no block and no Aegis stops it, only not being there, or hitting first. */ seize?: boolean; /** Starts the cinematic of a Super. */ scene?: boolean }
export type ShotKind = 'wave' | 'grasp' | 'orb' | 'rag' | 'sign' | 'hali' | 'gust' | 'spikes' | 'tide' | 'pillar' | 'maw' | 'star' | 'funnel' | 'swell' | 'double'
  | 'bolt' | 'cloud' | 'chains' | 'etna' | 'pool' | 'breaker' | 'fissure' | 'sea' | 'ketos' | 'pilum' | 'wolf' | 'hasta' | 'march'
  | 'gate' | 'echo' | 'temple' | 'linen' | 'tomb' | 'scales' | 'ammit' | 'arrow' | 'spill' | 'sun' | 'lioness';
/** Anything let loose in the arena. arm: frames of warning before it can hurt. every: frames between blows on the same god (0: once). */
export interface Shot { arm?: number; life: number; r: number; grow?: number; speed?: number; home?: number; follow?: boolean; tall?: number; pull?: number; pullR?: number; every?: number; trap?: boolean; /** Spent on the first god it hits. */ once?: boolean; /** Seconds of plague it leaves, in frames. */ plague?: number; slow?: number; drain?: number; hard?: boolean; hit?: Omit<Hit, 'at'>; end?: Omit<Hit, 'at'> }
export interface Cast { at: number; k: ShotKind; f?: number; /** Under the target, or under every enemy. */ on?: 'target' | 'all' | 'near'; /** Turned this way: cosine and sine. */ turn?: [number, number]; /** Starts this far to the side, and flies straight at the target. */ side?: number; /** Only if the blow landed. */ landed?: boolean; /** Only with this many legionaries. */ need?: number; /** From behind him, at the edge. */ back?: boolean }
export interface Move { name?: string; /** What it does, in words anybody understands: no lore. */ does?: string; total: number; hits?: Hit[]; cast?: Cast[]; cost?: number; /** Rush: from frame, to frame, speed. home: towards the target. */ rush?: [number, number, number]; /** From here a landed blow can become something else, or a missed one can go on to the next in the string. */ next?: number; leap?: number; /** Appear behind the target at this frame. */ behind?: number; safe?: [number, number]; carry?: boolean;
  /** The rush goes straight through people. */ through?: boolean; /** Held down, it waits at this frame, for this long, and hits harder. */ hold?: [number, number]; /** Nothing gets past from the front between these frames: the shield wall stops it, the door sends it back. */ guard?: [number, number]; /** Walks on at this speed while it lasts. */ walk?: number; /** Goes back to where he was three seconds ago. */ back?: number; /** Drinks at this frame: heals, and the thirst is gone. */ drink?: number; /** How far off a computer player likes to use it. */ when?: [number, number]
  /** Lighter blows do not stop it, from frame, to frame. */ armor?: [number, number]; /** A dash before this frame calls it off: it was a lie. */ feint?: number; /** Light after it lands goes up with them. */ rise?: boolean; /** Landing it throws you back up, free to act. */ bounce?: boolean; /** Nyarlathotep: a waiting double joins in (or all of them). */ calls?: 'one' | 'all';
  /** A Super, once it has landed: how long the cinematic is, all its damage, and at which frames how large a part of it. client/film.ts shows it. */ scene?: { total: number; dmg: number; hits: [number, number][] };
  /** A throw: where the one held is carried, as frame, in front, up. Then the blow that lets go. */ toss?: { path: [number, number, number][]; hit: Hit } }
/** What every god has, under a name of its own or not. */
export type Core = 'l1' | 'l2' | 'l3' | 'heavy' | 'smite' | 'launch' | 'a1' | 'a2' | 'dive' | 'm1' | 'm2' | 'm3' | 'wrath' | 'grab' | 'throw';
/** What only some have. */
export type Own = 'l4' | 'l5' | 'a3' | 'a4' | 'surface';
export type MoveId = Core | Own;
/** sink: under the floor, and up again with a blow. step: gone, and there. glide: long and low. gust: fast, and free in the air.
 *  bolt: through them, and it leaves a charge. surf: rides his own water, and lays it. shield: behind it, nothing gets past from the front. door: in here, out behind whoever he was going for. shade: nobody can touch him nearly all the way. pounce: low, and she can strike out of it at once. */
export interface Dash { kind: 'sink' | 'step' | 'glide' | 'gust' | 'bolt' | 'surf' | 'shield' | 'door' | 'shade' | 'pounce'; frames: number; safe: number; speed: number; cost: number; /** Free ones each time in the air. */ free?: number }
export type GodId = 'Cthulhu' | 'Nyarlathotep' | 'Hastur' | 'Ithaqua' | 'Zeus' | 'Poseidon' | 'Mars' | 'Janus' | 'Anubis' | 'Sekhmet';
export interface God { name: string; title: string; about: string; color: string; run: number; weight: number; /** 1 easy, 3 hard */ ease: number; tall: number; /** The rule nobody else has. full: where its count ends. */ rule: { name: string; about: string; full: number }; string: MoveId[]; air: MoveId[]; jumps: number; hover?: boolean; dash: Dash; /** How far off it likes to stand. */ likes: number; /** Everything he does, times this. Found by tools/balance.test.ts. */ might: number; moves: Record<Core, Move> & Partial<Record<Own, Move>> }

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
  maw: { arm: 20, life: 190, r: 2.6, tall: 6, pull: 7.6, pullR: 30, hard: true, every: 24, hit: { r: 0, dmg: 27, stun: 26, kb: 2, w: .4, pull: true, sure: true }, end: { r: 5, dmg: 150, stun: 50, kb: 16, lift: 12, w: 1, sure: true } },
  star: { arm: 42, life: 54, r: 2.1, tall: 6, hard: true, hit: { r: 0, dmg: 53, stun: 40, kb: 6, lift: 10, w: .9, sure: true } },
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
  pilum: { life: 34, r: .5, speed: 27, tall: 2.4, once: true, hit: { r: 0, dmg: 17, stun: 26, kb: 2.5, w: .3 } },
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
  scales: { arm: 24, life: 150, r: 2.6, tall: 7, hard: true, pull: 8, pullR: 30, every: 26, hit: { r: 0, dmg: 15, stun: 34, kb: .5, w: .35, pull: true, sure: true }, end: { r: 3.4, dmg: 122, stun: 60, kb: 1, lift: 4, w: .9, sure: true } },
  ammit: { arm: 34, life: 46, r: 3.6, tall: 7, hard: true, hit: { r: 0, dmg: 146, stun: 50, kb: 12, lift: 14, w: 1, sure: true } },
  // Sekhmet
  arrow: { life: 90, r: .5, speed: 21, home: .07, tall: 4, once: true, plague: 90, hit: { r: 0, dmg: 8, stun: 15, kb: 1.5, w: .25 } },
  spill: { arm: 10, life: 420, r: 2.1, tall: 1.2, trap: true, hit: { r: 0, dmg: 20, stun: 56, kb: 1, w: .4 } },
  sun: { life: 240, r: 1 },
  lioness: { life: 60, r: 2.1, speed: 27, tall: 4.5, hard: true, hit: { r: 0, dmg: 104, stun: 44, kb: 13, lift: 10, w: 1, sure: true } },
};

/** A blow in front: when it lands, how long it all takes, how far and wide, how hard. The rush carries the god to it. */
const blow = (at: number, total: number, f: number, r: number, dmg: number, hit: Partial<Hit> = {}, more: Partial<Move> = {}): Move => ({ total, next: at + 4, rush: [2, at, 12], hits: [{ at, len: 3, f, up: 1, r, dmg, stun: 24, kb: 3.4, w: .3, ...hit }], ...more });
const air = (at: number, total: number, f: number, r: number, dmg: number, hit: Partial<Hit> = {}, more: Partial<Move> = {}): Move => blow(at, total, f, r, dmg, { len: 4, stun: 28, kb: 2, lift: 4.6, ...hit }, { rush: [1, at, 13], ...more });
/** The same blow all along a line, for arms that are longer than they should be. */
const along = (m: Move, ...fs: number[]): Move => ({ ...m, hits: fs.map((f) => ({ ...m.hits![0], f })) });
const seize = (at: number, total: number, f: number, r: number, rush: [number, number, number]): Move => ({ total, rush, hits: [{ at, len: 4, f, up: 1, r, dmg: 0, stun: 0, kb: 0, w: .4, seize: true }] });
/** The wind-up of a Super. Nothing stops it before it lands, but it can be blocked, and whoever misses stands there. */
const superb = (at: number, total: number, fs: number[], r: number, rush: [number, number, number], scene: Move['scene'], more: Partial<Move> = {}): Move => ({ total, rush, safe: [0, at + 5], scene, hits: fs.map((f) => ({ at, len: 4, f, up: 1, r, dmg: 0, stun: 30, kb: 7, w: .9, scene: true })), ...more });
const drop = (r: number, dmg: number, hit: Partial<Hit> = {}, more: Partial<Move> = {}): Move => ({ total: 60, hits: [{ at: 8, len: 40, f: .3, up: .5, r, dmg, stun: 32, kb: 7, lift: 7, w: .6, ...hit }], ...more });

export const GODS: Record<GodId, God> = {
  Cthulhu: { name: 'Cthulhu', title: 'Slow, heavy hitter', about: 'Hits hard and is hard to push back, but moves slowly.', color: '#1fd68c', run: .88, weight: 1.25, ease: 1, tall: 2.45, likes: 1.7, might: 0.994,
    rule: { name: 'Rage', about: 'Dealing and taking damage fills this meter. When it is full, Lights and other weak hits cannot interrupt him for 7 seconds.', full: 100 },
    string: ['l1', 'l2', 'l3'], air: ['a1', 'a2'], jumps: 2, dash: { kind: 'sink', frames: 24, safe: 20, speed: 14, cost: 30 }, moves: {
    l1: blow(12, 32, 1.2, 1.25, 30, { stun: 27, w: .4 }), l2: blow(11, 32, 1.2, 1.3, 38, { stun: 30, w: .42 }), l3: blow(17, 48, 1.3, 1.8, 82, { kb: 14, lift: 8, w: .78, stun: 38, len: 4 }),
    heavy: blow(22, 47, 1.5, 1.4, 76, { kb: 12, lift: 6, w: .75, stun: 38, len: 4 }, { rush: [8, 22, 15], armor: [0, 22] }),
    smite: { total: 48, rush: [0, 8, 15], next: 18, armor: [0, 8], hits: [{ at: 8, len: 5, f: 1.6, up: 1, r: 1.7, dmg: 138, stun: 48, kb: 14, lift: 9, w: 1, breaks: true }], cast: [{ at: 9, k: 'swell', f: 1.4 }] },
    launch: blow(10, 34, 1.1, 1.45, 62, { stun: 46, kb: 1, lift: 13.4, w: .62, len: 4 }), a1: air(8, 28, 1, 1.45, 44, { w: .42, stun: 32 }), a2: air(11, 38, 1, 1.6, 76, { spike: true, kb: 5, lift: -19, w: .8, stun: 40 }), dive: drop(1.8, 70, { w: .8, lift: 9 }), surface: { total: 26, next: 10, hits: [{ at: 3, len: 4, f: .2, up: .8, r: 1.7, dmg: 40, stun: 32, kb: 5, lift: 9, w: .5 }] },
    grab: seize(14, 44, 1.5, 1, [3, 14, 9]), throw: { name: 'Body Slam', does: 'Fills some Rage.', total: 74, toss: { path: [[0, 1.3, 0], [14, 1, 1.5], [40, .95, 1.9], [47, 1.5, 0]], hit: { at: 47, r: 0, dmg: 125, stun: 40, kb: 4, lift: 9, w: .95 } } },
    m1: { name: 'Wave', does: 'Sends a wave forward that knocks enemies into the air.', total: 46, cost: 35, when: [2, 9], cast: [{ at: 18, k: 'wave', f: 1.2 }] },
    m2: { name: 'Tentacle Hold', does: 'Tentacles rise under the enemy and hold them still. Follow up with any attack.', total: 40, cost: 40, when: [1.5, 9], cast: [{ at: 10, k: 'grasp', on: 'target' }] },
    m3: { name: 'Shockwave', does: 'Hits everyone close around you and stuns them.', total: 52, cost: 45, when: [0, 3.4], hits: [{ at: 22, len: 5, f: 0, up: 1, r: 4.2, dmg: 70, stun: 46, kb: 7, lift: 2, w: .75 }] },
    wrath: { ...superb(20, 62, [1.2, 2.4], 1.6, [6, 20, 19], { total: 236, dmg: 300, hits: [[4, 1], [72, 2], [98, 2], [124, 2], [176, 5]] }), name: 'Rising Pillars', does: 'Slams both arms down in front. If it hits, pillars and a huge wave crush the enemy.' } } },
  Nyarlathotep: { name: 'Nyarlathotep', title: 'Fast, tricky attacker', about: 'Quick strings of hits. Can cancel a Heavy to fool the enemy.', color: '#5a6bff', run: 1.08, weight: 1, ease: 2, tall: 2.2, likes: 1.5, might: .89,
    rule: { name: 'Clones', about: 'Each special stores a clone, up to 3. A Heavy, a launcher or the last hit of a string sends one clone to attack too. A charged Heavy sends all of them.', full: 3 },
    string: ['l1', 'l2', 'l3', 'l4', 'l5'], air: ['a1', 'a2', 'a3'], jumps: 2, dash: { kind: 'step', frames: 13, safe: 11, speed: 4.6, cost: 25 }, moves: {
    l1: blow(5, 19, .95, 1, 24), l2: blow(5, 19, .95, 1, 24), l3: blow(6, 21, .95, 1.05, 26, { stun: 28 }), l4: blow(9, 26, .9, 1.1, 30, { stun: 26 }, { behind: 4 }), l5: blow(9, 33, 1, 1.2, 60, { kb: 14, lift: 7.4, w: .6, stun: 38, len: 4 }, { calls: 'one' }),
    heavy: blow(21, 41, 1.2, 1.2, 70, { kb: 8, lift: 4, w: .58, stun: 36, len: 4 }, { rush: [8, 21, 18], feint: 19, calls: 'one' }),
    smite: { total: 40, rush: [0, 6, 26], next: 14, calls: 'all', hits: [{ at: 6, len: 5, f: 1.2, up: 1, r: 1.35, dmg: 114, stun: 50, kb: 8, lift: 8, w: .85, breaks: true }] },
    launch: blow(8, 30, .95, 1.15, 40, { stun: 44, kb: 1, lift: 13, w: .58, len: 4 }, { calls: 'one' }), a1: air(5, 18, .8, 1.2, 28), a2: air(5, 18, .8, 1.2, 28), a3: air(8, 32, .8, 1.25, 56, { spike: true, kb: 6, lift: -17, w: .62, stun: 36 }, { calls: 'one' }), dive: drop(1.3, 55),
    grab: seize(9, 34, .9, .7, [2, 9, 16]), throw: { name: 'Flip Throw', does: 'Stores a clone.', total: 46, toss: { path: [[0, 1, 0], [10, .7, .5], [19, -.2, 2.3], [27, -1.5, .5]], hit: { at: 27, r: 0, dmg: 92, stun: 38, kb: 13, lift: 8, w: .7 } } },
    m1: { name: 'Tongue Pull', does: 'A long tongue hits enemies in front and pulls them to you.', total: 40, cost: 30, when: [2, 6], hits: [{ at: 15, len: 5, f: 3.6, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 17, w: .5, pull: true }, { at: 13, len: 5, f: 1.9, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 9, w: .5, pull: true }, { at: 17, len: 5, f: 5.4, up: 1.1, r: 1, dmg: 40, stun: 40, kb: 23, w: .5, pull: true }] },
    m2: { name: 'Teleport Strike', does: 'Teleports behind the enemy and hits them.', total: 38, cost: 40, when: [2, 11], behind: 14, safe: [4, 18], hits: [{ at: 21, len: 4, f: .9, up: 1, r: 1.4, dmg: 75, stun: 38, kb: 9, lift: 6, w: .65 }] },
    m3: { name: 'Black Hole', does: 'A slow orb follows the enemy, pulls them in, hits several times and explodes.', total: 40, cost: 50, when: [0, 8], cast: [{ at: 18, k: 'orb', f: 1.4 }] },
    wrath: { ...superb(18, 56, [.9], 1.4, [14, 18, 14], { total: 240, dmg: 330, hits: [[4, 1], [44, 1.5], [56, 1.5], [68, 1.5], [132, 1], [152, 1], [172, 1], [196, 5]] }, { behind: 13 }), name: 'Giant Black Hole', does: 'Appears behind the enemy and grabs. If it hits, clones attack them and a black hole swallows them.' } } },
  Hastur: { name: 'Hastur', title: 'Long range', about: 'His attacks reach very far. Keep the enemy at a distance.', color: '#ffb21a', run: 1, weight: 1, ease: 1, tall: 2.3, likes: 3.3, might: .835,
    rule: { name: 'Curse', about: 'Each solid hit puts a mark on the enemy. The sixth mark explodes for big damage and sets off all your traps. Marks fade if you stop hitting.', full: 6 },
    string: ['l1', 'l2', 'l3'], air: ['a1', 'a2'], jumps: 2, hover: true, dash: { kind: 'glide', frames: 28, safe: 12, speed: 16.5, cost: 25 }, moves: {
    l1: along(blow(9, 28, 0, .8, 28, { kb: 2.4, w: .32 }, { rush: [2, 9, 6] }), 1, 2.3, 3.3), l2: along(blow(9, 29, 0, .8, 32, { kb: 2.4, stun: 29, w: .34 }, { rush: [2, 9, 6] }), 1, 2.3, 3.3), l3: blow(13, 42, 0, 2.9, 62, { kb: 15, lift: 6, w: .62, stun: 34, len: 4 }, { rush: [2, 13, 6] }),
    heavy: along(blow(21, 44, 0, .8, 64, { kb: 7, lift: 3, w: .6, stun: 34, len: 4 }, { rush: [6, 12, 6] }), 1.2, 2.5, 3.8, 5.1),
    smite: { total: 42, rush: [0, 7, 9], next: 16, hits: [1.2, 2.6].map((f) => ({ at: 7, len: 5, f, up: 1, r: 1.3, dmg: 120, stun: 48, kb: 4, lift: 9, w: .9, breaks: true })), cast: [{ at: 9, k: 'sign', on: 'target' }] },
    launch: along(blow(9, 32, 0, 1.2, 68, { stun: 46, kb: 1, lift: 13, w: .58, len: 4 }, { rush: [2, 10, 10] }), .9, 2.3), a1: along(air(6, 23, 0, 1.1, 44, { stun: 32 }), .8, 2.1), a2: air(8, 34, .8, 1.6, 88, { spike: true, kb: 8, lift: -17, w: .66, stun: 36 }), dive: drop(1.3, 55),
    grab: { ...seize(13, 42, 0, .75, [2, 8, 4]), hits: [.9, 2.1, 3.1].map((f) => ({ ...seize(13, 0, f, .75, [0, 0, 0]).hits![0] })) }, throw: { name: 'Wrap Throw', does: 'Adds a Curse mark.', total: 62, toss: { path: [[0, 1.6, .3], [16, 1.1, .8], [36, 1.1, 1], [42, 1.4, .6]], hit: { at: 42, r: 0, dmg: 84, stun: 36, kb: 19, lift: 7.5, w: .65 } } },
    m1: { name: 'Cloth Blades', does: 'Throws five blades in a fan.', total: 38, cost: 30, when: [2, 9], cast: [{ at: 14, k: 'rag', f: .9 }, { at: 14, k: 'rag', f: .9, turn: [.985, .174] }, { at: 14, k: 'rag', f: .9, turn: [.985, -.174] }, { at: 14, k: 'rag', f: .9, turn: [.94, .342] }, { at: 14, k: 'rag', f: .9, turn: [.94, -.342] }] },
    m2: { name: 'Trap', does: 'Puts a trap on the floor that launches the first enemy to touch it. Up to 3 at once.', total: 34, cost: 35, when: [1, 8], cast: [{ at: 14, k: 'sign', f: 2.4 }] },
    m3: { name: 'Slowing Mist', does: 'For 4 seconds, enemies near you move slower and lose Energy.', total: 36, cost: 45, when: [0, 3], cast: [{ at: 14, k: 'hali' }] },
    wrath: { ...superb(19, 58, [1.2, 2.6, 4, 5.2], 1, [4, 12, 8], { total: 238, dmg: 310, hits: [[4, 1], [100, 2], [120, 2], [140, 2], [184, 5]] }), name: 'Falling Stars', does: 'A long strip of cloth shoots forward. If it hits, it lifts the enemy up and stars fall on them.' } } },
  Ithaqua: { name: 'Ithaqua', title: 'Air fighter', about: 'Three jumps and two free dashes in the air. Each one lets him start his air Lights again.', color: '#7fd8ff', run: 1.14, weight: 1, ease: 3, tall: 2.4, likes: 1.6, might: 1.05,
    rule: { name: 'Air Power', about: 'Each hit you land in the air makes the next air hit stronger, up to 5 times. It is lost when you stay on the ground.', full: 5 },
    string: ['l1', 'l2', 'l3'], air: ['a1', 'a2', 'a3', 'a4'], jumps: 3, dash: { kind: 'gust', frames: 16, safe: 11, speed: 23, cost: 25, free: 2 }, moves: {
    l1: blow(6, 19, 1.15, 1.3, 38), l2: blow(6, 21, 1.15, 1.3, 32), l3: blow(8, 30, 1.1, 1.35, 46, { stun: 44, kb: 1.5, lift: 12, w: .5, len: 4 }, { rise: true }),
    heavy: blow(21, 39, 1.3, 1.5, 88, { kb: 12, lift: 5, w: .58, stun: 34, len: 4 }, { rush: [8, 21, 22] }),
    smite: { total: 42, rush: [0, 7, 30], next: 14, hits: [{ at: 6, len: 5, f: 1.4, up: 1, r: 1.5, dmg: 130, stun: 48, kb: 18, lift: 11, w: .9, breaks: true }] },
    launch: blow(8, 30, 1.05, 1.25, 32, { stun: 46, kb: 1, lift: 13.6, w: .58, len: 4 }), a1: air(6, 20, .9, 1.2, 15), a2: air(6, 20, .9, 1.2, 15), a3: air(7, 23, .9, 1.3, 18, { w: .4, lift: 5.4 }), a4: air(10, 34, .9, 1.3, 26, { spike: true, kb: 6, lift: -20, w: .7, stun: 38 }), dive: drop(1.5, 46, { lift: 6, kb: 2, stun: 36, w: .5 }, { bounce: true }),
    grab: seize(8, 36, 1, .75, [2, 8, 20]), throw: { name: 'Upward Throw', does: 'You jump after them, ready for an air combo.', total: 40, toss: { path: [[0, 1, 0], [10, .9, .1], [16, .8, .9]], hit: { at: 16, r: 0, dmg: 48, stun: 56, kb: .5, lift: 15.4, w: .6 } } },
    m1: { name: 'Ice Wind', does: 'A gust that blows enemies far away.', total: 38, cost: 30, when: [1.5, 9], cast: [{ at: 15, k: 'gust', f: 1 }] },
    m2: { name: 'Sky Slam', does: 'Rushes forward, carries the enemy into the air and slams them down.', total: 64, cost: 45, when: [2, 6], rush: [8, 22, 21], carry: true, hits: [{ at: 12, len: 11, f: .8, up: 1, r: 1.35, dmg: 24, stun: 70, kb: 0, lift: 0, w: .5 }] },
    m3: { name: 'Ice Stomp', does: 'Leaps at the enemy. Ice spikes hit everyone where you land.', total: 56, cost: 40, when: [0, 8], leap: 13, safe: [6, 16], cast: [{ at: 40, k: 'spikes' }] },
    wrath: { ...superb(17, 56, [1.1], 1.5, [7, 17, 33], { total: 234, dmg: 300, hits: [[4, 1], [58, 1.5], [74, 1.5], [90, 1.5], [106, 1.5], [168, 5]] }), name: 'Tornado', does: 'Flies forward, claws first. If it hits, he carries the enemy up a tornado and drops them on ice.' } } },
  Zeus: { name: 'Zeus', title: 'Strong up close and far away', about: 'Hits put charges on the enemy. Set them off for extra damage.', color: '#4f9dff', run: .93, weight: 1.1, ease: 1, tall: 2.42, likes: 1.8, might: 1.17,
    rule: { name: 'Charges', about: 'Each Light puts a charge on the enemy, up to 3. A Heavy on its own, or Special 1, sets them all off for extra damage and also hits enemies nearby.', full: 3 },
    string: ['l1', 'l2', 'l3', 'l4'], air: ['a1', 'a2', 'a3'], jumps: 2, dash: { kind: 'bolt', frames: 17, safe: 12, speed: 25, cost: 30 }, moves: {
    l1: blow(8, 26, 1.1, 1.1, 30), l2: blow(8, 26, 1.1, 1.15, 30), l3: blow(9, 29, 1.5, .95, 36, { w: .35, stun: 27 }), l4: blow(14, 43, 1.15, 1.35, 54, { kb: 15, lift: 6, w: .62, stun: 34, len: 4 }),
    heavy: blow(22, 45, 1.35, 1.45, 72, { kb: 9, lift: 4, w: .68, stun: 36, len: 4 }, { rush: [8, 22, 14] }),
    smite: { total: 44, rush: [0, 7, 15], next: 15, hits: [{ at: 7, len: 5, f: 1.3, up: 1, r: 2, dmg: 146, stun: 48, kb: 15, lift: 9, w: 1, breaks: true }] },
    launch: blow(10, 34, 1.1, 1.4, 45, { stun: 45, kb: 1, lift: 13.2, w: .6, len: 4 }), a1: air(6, 23, .95, 1.3, 28), a2: air(7, 24, .95, 1.3, 28), a3: air(10, 36, .95, 1.4, 58, { spike: true, kb: 5, lift: -18, w: .7, stun: 37 }), dive: drop(1.55, 62, { w: .65 }),
    m1: { name: 'Lightning Bolt', does: 'Throws a fast bolt. Hold the button to make it stronger.', total: 42, cost: 30, hold: [13, 45], cast: [{ at: 17, k: 'bolt', f: 1.1 }], when: [3, 13] },
    m2: { name: 'Lightning Dash', does: 'Dashes through the enemy and hits them. Attacks cannot hit you at the start of it.', total: 36, cost: 35, rush: [9, 15, 58], through: true, safe: [5, 12], hits: [{ at: 9, len: 7, f: -.4, up: 1, r: 1.5, dmg: 62, stun: 38, kb: 3, lift: 8, w: .65 }], when: [2, 6] },
    m3: { name: 'Storm Cloud', does: 'A cloud strikes the spot where the enemy stands, again and again for 4 seconds.', total: 38, cost: 45, cast: [{ at: 16, k: 'cloud', on: 'target' }], when: [1, 10] },
    grab: seize(12, 39, 1.1, .85, [3, 12, 12]), throw: { name: 'Shock Throw', does: 'Adds 2 charges.', total: 60, toss: { path: [[0, 1.1, 0], [13, .8, 1.5], [38, .8, 1.8]], hit: { at: 38, r: 0, dmg: 104, stun: 40, kb: 14, lift: 7, w: 0.9 } } },
    wrath: { ...superb(18, 60, [1.3], 1.6, [5, 18, 21], { total: 236, dmg: 270, hits: [[4, 1], [26, 1.5], [146, 6]] }), name: 'Volcano', does: 'Steps in and strikes with lightning. If it hits, he chains the enemy and drops a volcano on them.' } } },
  Poseidon: { name: 'Poseidon', title: 'Controls the floor', about: 'Leaves water on the floor and is stronger while standing in it.', color: '#14bccb', run: .92, weight: 1.12, ease: 2, tall: 2.42, likes: 2.4, might: 1.3,
    rule: { name: 'Water', about: 'Your hits and dashes leave water. Standing in it, you run faster, reach farther and hit harder.', full: 7 },
    string: ['l1', 'l2', 'l3', 'l4'], air: ['a1', 'a2', 'a3'], jumps: 2, dash: { kind: 'surf', frames: 25, safe: 11, speed: 17.5, cost: 25 }, moves: {
    l1: along(blow(8, 26, 0, .75, 28, { kb: 4 }), 1, 1.9, 2.7), l2: blow(8, 27, 1.2, 1.35, 30), l3: blow(9, 29, 1.1, 1.2, 36, { w: .36, stun: 28 }), l4: blow(14, 43, 1.25, 1.4, 52, { kb: 16, lift: 7, w: .6, stun: 34, len: 4 }),
    heavy: blow(21, 45, 0, 2.5, 68, { kb: 11, lift: 5, w: .62, stun: 35, len: 5 }, { rush: [8, 21, 13] }),
    smite: { total: 45, rush: [0, 8, 14], next: 16, hits: [{ at: 8, len: 5, f: .6, up: 1, r: 2.5, dmg: 124, stun: 48, kb: 17, lift: 10, w: .95, breaks: true }] },
    launch: blow(10, 34, 1.2, 1.35, 44, { stun: 45, kb: 1.4, lift: 13.3, w: .6, len: 4 }), a1: along(air(7, 24, 0, 1, 28), .9, 1.9), a2: air(7, 24, 1, 1.4, 27), a3: air(10, 36, 1, 1.4, 54, { spike: true, kb: 8, lift: -17, w: .66, stun: 36 }), dive: drop(1.6, 58, { lift: 9 }),
    m1: { name: 'Big Wave', does: 'A wave that pushes enemies far back.', total: 44, cost: 35, cast: [{ at: 17, k: 'breaker', f: 1.3 }], when: [1.5, 8] },
    m2: { name: 'Geyser', does: 'A crack runs forward and launches enemies into the air.', total: 42, cost: 30, cast: [{ at: 15, k: 'fissure', f: 1.2 }], when: [1.5, 9] },
    m3: { name: 'Horse Charge', does: 'Charges through enemies and knocks them into the air.', total: 56, cost: 45, rush: [11, 40, 17], through: true, safe: [8, 14], hits: [{ at: 11, len: 30, f: .5, up: 1, r: 1.6, dmg: 78, stun: 42, kb: 11, lift: 10, w: .75 }], when: [2, 9] },
    grab: { ...seize(13, 43, 0, .75, [3, 11, 7]), hits: [1, 2, 2.8].map((f) => ({ ...seize(13, 0, f, .75, [0, 0, 0]).hits![0] })) }, throw: { name: 'Drag Throw', does: 'Leaves water where they land.', total: 62, toss: { path: [[0, 1.5, 0], [10, 1.3, .6], [22, -1.4, .15], [34, 1.7, .3]], hit: { at: 36, r: 0, dmg: 98, stun: 40, kb: 9, lift: 10, w: 0.8 } } },
    wrath: { ...superb(18, 58, [1, 2.2, 3.4], 1.05, [5, 18, 17], { total: 240, dmg: 270, hits: [[4, 1], [122, 4], [139, 1.5], [194, 4]] }), name: 'Flood', does: 'A long thrust forward. If it hits, the arena floods and a sea monster bites the enemy.' } } },
  Mars: { name: 'Mars', title: 'Slow, fights with soldiers', about: 'Gathers soldiers who attack with him and protect him.', color: '#ff3b45', run: .86, weight: 1.22, ease: 1, tall: 2.38, likes: 1.8, might: 1.085,
    rule: { name: 'Soldiers', about: 'Each hit adds a soldier, up to 12. They attack after your Heavy, and from 4 soldiers after your last Light. With all 12, a Heavy sends everyone and throws the enemy into the air. They also reduce the damage you take, and each hit you take removes 2.', full: 12 },
    string: ['l1', 'l2', 'l3', 'l4'], air: ['a1', 'a2', 'a3'], jumps: 2, dash: { kind: 'shield', frames: 22, safe: 5, speed: 16, cost: 25 }, moves: {
    l1: blow(9, 27, 1, 1.15, 31, { kb: 4.4, w: .34 }), l2: along(blow(8, 27, 0, .75, 30), 1, 1.9, 2.8), l3: blow(10, 30, 1, 1.2, 36, { w: .4, stun: 29 }), l4: along(blow(15, 45, 0, .9, 56, { kb: 17, lift: 5, w: .66, stun: 35, len: 4 }), 1.1, 2.2, 3.1),
    heavy: along(blow(22, 46, 0, .95, 70, { kb: 13, lift: 3, w: .66, stun: 35, len: 4 }, { rush: [8, 22, 17] }), 1.2, 2.3, 3.4),
    smite: { total: 46, rush: [0, 8, 22], next: 16, armor: [0, 8], hits: [{ at: 8, len: 5, f: 1.7, up: 1, r: 1.65, dmg: 143, stun: 48, kb: 19, lift: 7, w: 1, breaks: true }] },
    launch: blow(10, 35, 1, 1.35, 46, { stun: 45, kb: 1, lift: 13.1, w: .62, len: 4 }), a1: air(7, 24, .9, 1.3, 30), a2: along(air(7, 25, 0, 1, 28), .9, 1.9), a3: air(11, 38, .95, 1.4, 58, { spike: true, kb: 6, lift: -19, w: .74, stun: 38 }), dive: drop(1.6, 66, { kb: 9, w: .72 }),
    m1: { name: 'Spear Volley', does: 'Throws 3 spears straight at the enemy, one after another. Soldiers throw too: 5 spears with 3 soldiers, 7 with 6, 9 with 9.', total: 44, cost: 30, cast: [{ at: 14, k: 'pilum', f: .9, side: .01 }, { at: 16, k: 'pilum', f: .9, side: 0.55 }, { at: 18, k: 'pilum', f: .9, side: -0.55 }, { at: 20, k: 'pilum', f: .9, side: 1.1, need: 3 }, { at: 22, k: 'pilum', f: .9, side: -1.1, need: 3 }, { at: 24, k: 'pilum', f: .9, side: 0.3, need: 6 }, { at: 26, k: 'pilum', f: .9, side: -0.3, need: 6 }, { at: 28, k: 'pilum', f: .9, side: 0.8, need: 9 }, { at: 30, k: 'pilum', f: .9, side: -0.8, need: 9 }], when: [2, 10] },
    m2: { name: 'Shield Wall', does: 'Walks forward behind shields that stop attacks from the front, then hits. The hit breaks a block.', total: 62, cost: 30, guard: [4, 44], walk: 4.4, hits: [{ at: 46, len: 5, f: 1.1, up: 1, r: 1.5, dmg: 72, stun: 40, kb: 15, lift: 5, w: .8, breaks: true }], when: [1, 4] },
    m3: { name: 'Wolf', does: 'A wolf chases the enemy and holds them for a second.', total: 40, cost: 40, cast: [{ at: 16, k: 'wolf', f: 1.2 }], when: [2.5, 12] },
    grab: seize(14, 43, 1.2, .95, [4, 14, 16]), throw: { name: 'Spear Lift', does: 'Adds 2 soldiers.', total: 66, toss: { path: [[0, 1.1, 0], [12, 1.1, 1.1], [40, 1.2, 1.2]], hit: { at: 40, r: 0, dmg: 112, stun: 40, kb: 16, lift: 5, w: 0.92 } } },
    wrath: { ...superb(17, 57, [1.1], 1.45, [4, 17, 25], { total: 240, dmg: 300, hits: [[4, 1], [74, 1.5], [88, 1.5], [102, 1.5], [166, 2.5], [178, 2.5]] }), name: 'Spear Rain', does: 'Charges with his shield. If it hits, spears rain on the enemy and soldiers run them over.' } } },
  Janus: { name: 'Janus', title: 'Portals and teleports', about: 'Moves through doors and switches between a fast and a strong face.', color: '#a855ff', run: 1.02, weight: .96, ease: 3, tall: 2.32, likes: 1.8, might: 0.989,
    rule: { name: 'Two Faces', about: 'Each special switches his face. Young face: Lights start faster. Old face: Heavies and the last hit of a string do 30% more damage.', full: 1 },
    string: ['l1', 'l2', 'l3', 'l4'], air: ['a1', 'a2', 'a3'], jumps: 2, dash: { kind: 'door', frames: 15, safe: 11, speed: 5.4, cost: 30 }, moves: {
    l1: blow(7, 23, 1.1, 1.1, 28), l2: blow(7, 24, 1.1, 1.2, 29), l3: blow(8, 27, 1.05, 1.15, 34, { w: .35, stun: 27 }), l4: blow(13, 40, .9, 1.65, 50, { kb: 15, lift: 6, w: .58, stun: 34, len: 4 }),
    heavy: blow(21, 42, 1.3, 1.3, 66, { kb: 10, lift: 3, w: .6, stun: 34, len: 4 }, { rush: [8, 21, 19] }),
    smite: { total: 41, rush: [0, 7, 21], next: 14, hits: [{ at: 7, len: 5, f: 1.8, up: 1, r: 1.45, dmg: 138, stun: 48, kb: 15, lift: 8, w: .92, breaks: true }] },
    launch: blow(9, 32, 1.1, 1.3, 43, { stun: 44, kb: 1, lift: 13, w: .58, len: 4 }), a1: air(6, 22, .95, 1.25, 27), a2: air(6, 23, .8, 1.4, 27), a3: air(9, 34, .9, 1.4, 52, { spike: true, kb: 6, lift: -17, w: .64, stun: 36 }), dive: drop(1.5, 56),
    m1: { name: 'Portals', does: 'Opens two linked doors, one by you and one at the enemy. Opening them hits. Anyone can walk or shoot through.', total: 34, cost: 25, cast: [{ at: 12, k: 'gate', f: 1.7 }, { at: 13, k: 'gate', on: 'target' }], when: [2.5, 11] },
    m2: { name: 'Rewind', does: 'Hits everyone around you, then puts you back where you stood 3 seconds ago.', total: 34, cost: 30, safe: [2, 16], back: 12, hits: [{ at: 8, len: 4, f: 0, up: 1, r: 2.3, dmg: 58, stun: 36, kb: 9, lift: 7, w: .65 }], when: [0, 2.6] },
    m3: { name: 'Door Shield', does: 'A door stops an attack from the front and throws the attacker back, then hits.', total: 40, cost: 35, guard: [3, 24], hits: [{ at: 14, len: 5, f: 1.5, up: 1, r: 1.5, dmg: 74, stun: 40, kb: 14, lift: 4, w: .8 }], when: [0, 3.2] },
    grab: seize(10, 35, 1.3, .7, [2, 9, 11]), throw: { name: 'Door Throw', does: 'Switches his face.', total: 54, toss: { path: [[0, 1.1, 0], [11, 1.6, .1], [14, 1.7, .1], [18, 1.7, 4.2], [31, 1.7, .1]], hit: { at: 31, r: 0, dmg: 90, stun: 40, kb: 6, lift: 8, w: 0.75 } } },
    wrath: { ...superb(19, 57, [1.2, 2.5], 1.2, [6, 19, 20], { total: 236, dmg: 310, hits: [[4, 1], [64, 1.5], [88, 1.5], [112, 1.5], [136, 1.5], [186, 5]] }), name: 'Echo Strikes', does: 'Kicks forward through a door. If it hits, the enemy falls from door to door while giant keys strike.' } } },
  Anubis: { name: 'Anubis', title: 'Strong against attackers', about: 'Hits harder against enemies who have dealt a lot of damage.', color: '#e9bd4a', run: .96, weight: 1.05, ease: 2, tall: 2.46, likes: 2, might: 0.811,
    rule: { name: 'Judgement', about: 'The more damage an enemy has dealt, the harder you hit them, up to 42% more.', full: 100 },
    string: ['l1', 'l2', 'l3', 'l4'], air: ['a1', 'a2', 'a3'], jumps: 2, dash: { kind: 'shade', frames: 27, safe: 23, speed: 11.5, cost: 30 }, moves: {
    l1: blow(7, 25, 1.25, 1.1, 29), l2: blow(8, 26, 1.25, 1.1, 29), l3: blow(9, 29, 1.2, 1.2, 34, { w: .36, stun: 28 }), l4: blow(14, 42, 1.25, 1.35, 50, { kb: 14, lift: 7, w: .6, stun: 35, len: 4 }),
    heavy: blow(21, 44, .5, 2.1, 67, { kb: 7, lift: 5, w: .62, stun: 37, len: 5 }, { rush: [8, 21, 14] }),
    smite: { total: 43, rush: [0, 7, 16], next: 15, hits: [{ at: 7, len: 5, f: 1.6, up: 1, r: 1.6, dmg: 138, stun: 50, kb: 12, lift: 11, w: .95, breaks: true }] },
    launch: blow(9, 33, 1.2, 1.3, 43, { stun: 46, kb: .8, lift: 13.4, w: .6, len: 4 }), a1: air(6, 23, 1, 1.35, 27), a2: air(6, 24, 1, 1.35, 27), a3: air(9, 35, 1, 1.4, 53, { spike: true, kb: 4, lift: -18, w: .66, stun: 38 }), dive: drop(1.55, 58, { kb: 4, lift: 9 }),
    m1: { name: 'Wrap Pull', does: 'Throws a bandage that pulls the enemy to you.', total: 38, cost: 30, cast: [{ at: 14, k: 'linen', f: 1 }], when: [2.6, 8] },
    m2: { name: 'Tomb', does: 'Grabs a close enemy, even through a block, then a coffin closes on them.', total: 60, cost: 45, rush: [6, 14, 14], hits: [{ at: 14, len: 4, f: 1.1, up: 1, r: 1.15, dmg: 36, stun: 58, kb: 0, w: .6, sure: true }], cast: [{ at: 20, k: 'tomb', on: 'target', landed: true }], when: [0, 2.6] },
    m3: { name: 'Shadow Step', does: 'Disappears, comes out behind the enemy and launches them.', total: 46, cost: 40, behind: 22, safe: [5, 24], hits: [{ at: 27, len: 5, f: .9, up: 1.2, r: 1.45, dmg: 66, stun: 46, kb: 1, lift: 13, w: .7 }], when: [2, 12] },
    grab: seize(12, 40, 1.6, .8, [3, 11, 11]), throw: { name: 'Stun Throw', does: 'Raises Judgement on them.', total: 72, toss: { path: [[0, 1.1, 0], [16, 1, 1.2], [46, 1, 1.35]], hit: { at: 46, r: 0, dmg: 88, stun: 54, kb: 2, lift: 5, w: 0.7 } } },
    wrath: { ...superb(20, 60, [1.1, 2.4, 3.7], 1.1, [5, 14, 11], { total: 240, dmg: 300, hits: [[4, 1], [36, 1.5], [184, 6]] }), name: 'Scales', does: 'Hooks the enemy with his staff. If it hits, their heart is weighed and a monster bites them.' } } },
  Sekhmet: { name: 'Sekhmet', title: 'Very fast, close range', about: 'Gets faster and stronger with every hit, but must not let the meter stay full.', color: '#ff7a1f', run: 1.12, weight: .92, ease: 3, tall: 2.26, likes: 1.3, might: .88,
    rule: { name: 'Blood Rage', about: 'Each hit makes you faster and stronger. While the meter is full you lose health and cannot perfect block. Special 3 empties it.', full: 100 },
    string: ['l1', 'l2', 'l3', 'l4'], air: ['a1', 'a2', 'a3'], jumps: 2, dash: { kind: 'pounce', frames: 17, safe: 10, speed: 21, cost: 20 }, moves: {
    l1: blow(6, 20, .9, 1, 28), l2: blow(6, 20, .9, 1.05, 28), l3: blow(7, 23, .9, 1.1, 34, { w: .35, stun: 27 }), l4: blow(11, 35, .8, 1.45, 50, { kb: 13, lift: 7, w: .58, stun: 34, len: 4 }),
    heavy: blow(21, 39, 1.05, 1.2, 64, { kb: 9, lift: 3, w: .56, stun: 34, len: 4 }, { rush: [8, 21, 24] }),
    smite: { total: 38, rush: [0, 6, 28], next: 13, hits: [{ at: 6, len: 5, f: 1.2, up: 1, r: 1.4, dmg: 135, stun: 48, kb: 14, lift: 8, w: .9, breaks: true }] },
    launch: blow(8, 30, .9, 1.25, 43, { stun: 44, kb: 1, lift: 13, w: .58, len: 4 }), a1: air(5, 20, .8, 1.15, 26), a2: air(5, 20, .8, 1.2, 26), a3: air(8, 31, .8, 1.35, 52, { spike: true, kb: 5, lift: -18, w: .66, stun: 36 }), dive: drop(1.4, 56, { kb: 5 }),
    m1: { name: 'Pounce', does: 'Leaps forward and hits three times.', total: 46, cost: 30, rush: [8, 20, 25], hits: [{ at: 11, len: 10, f: .8, up: 1, r: 1.15, dmg: 22, stun: 30, kb: 1, w: .4 }, { at: 26, len: 3, f: 1, up: 1, r: 1.5, dmg: 22, stun: 30, kb: 1, w: .4, again: true }, { at: 33, len: 4, f: 1.1, up: 1, r: 1.6, dmg: 34, stun: 40, kb: 10, lift: 9, w: .7, again: true }], when: [1.5, 6] },
    m2: { name: 'Homing Arrows', does: 'Fires seven arrows that chase the enemy and poison them.', total: 46, cost: 40, cast: [{ at: 14, k: 'arrow', f: .8, turn: [0.500, -0.866] }, { at: 17, k: 'arrow', f: .8, turn: [0.500, 0.866] }, { at: 20, k: 'arrow', f: .8, turn: [0.766, -0.643] }, { at: 23, k: 'arrow', f: .8, turn: [0.766, 0.643] }, { at: 26, k: 'arrow', f: .8, turn: [0.940, -0.342] }, { at: 29, k: 'arrow', f: .8, turn: [0.940, 0.342] }, { at: 32, k: 'arrow', f: .8, turn: [1.000, 0.000] }], when: [3, 12] },
    m3: { name: 'Healing Drink', does: 'Heals you and empties Blood Rage. A fuller meter heals more. Leaves a puddle that stuns.', total: 46, cost: 35, drink: 22, cast: [{ at: 24, k: 'spill', f: 1.4 }], when: [0, 9] },
    grab: seize(7, 33, .85, .7, [2, 7, 26]), throw: { name: 'Bite Throw', does: 'Heals you a little.', total: 54, toss: { path: [[0, .9, 0], [8, 1, .1], [32, .95, .1]], hit: { at: 32, r: 0, dmg: 78, stun: 38, kb: 11, lift: 7, w: 0.7 } } },
    wrath: { ...superb(16, 57, [1], 1.45, [7, 16, 32], { total: 236, dmg: 300, hits: [[4, 1], [92, 2], [126, 2], [160, 2], [202, 4]] }), name: 'Lion Charge', does: 'A long pounce. If it hits, she turns into a lion and charges through the enemy three times.' } } },
};
export const GOD_IDS = Object.keys(GODS) as GodId[];
