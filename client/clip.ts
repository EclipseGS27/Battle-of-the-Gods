// Measures what no eye can check on every frame: does anything held go through the body? clip.html?god=Mars   The test itself is in cross.ts and
// knows nothing of settle.ts, which is what it judges. tools/clip.mjs runs it for everyone.
import { GODS, type GodId, type MoveId } from '../src/sim/data';
import { Fight, type Act } from '../src/sim/sim';
import { Body, load } from './body'; import { truth } from './cross'; import { pose, show } from './poses';
const p = new URLSearchParams(location.search), god = (p.get('god') ?? 'Mars') as GodId, every = +(p.get('every') ?? 4), only = p.get('acts')?.split(','), part = (p.get('part') ?? '0/1').split('/').map(Number);
void load(god).then((asset) => {
  const f = new Fight('war', [god, 'Cthulhu']).fs[0], M = GODS[god].moves, acts = only ?? [...Object.keys(M), 'idle', 'run', 'air', 'dash', 'aegis', 'guard', 'guardrun', 'charge', 'hurt', 'stagger', 'fly', 'down', 'dead', 'held', 'enter', 'win', 'dive'], rows: Record<string, unknown>[] = [];
  const look = truth(asset, god), pairs: number[][] = [], where: Record<string, number> = {};
  acts.forEach((name, row) => { if (row % part[1] !== part[0]) return; const act = (name === 'run' ? 'idle' : name === 'guardrun' ? 'guard' : name) as Act, sc = name === 'enter' || name === 'win', m1 = M[act as MoveId], T = sc ? 118 : m1?.total ?? 40, seeds = name === 'hurt' ? [0, 1, 2] : [0], speed = name === 'run' ? 7 : name === 'guardrun' ? 3 : 0; let frames = 0, bad = 0, most = 0, when = -1, armBad = 0, armMost = 0, armWhen = -1; const by: Record<string, number> = {};
    for (const seed of seeds) { const b = new Body(asset, GODS[god].tall, '#fff'); let run = 0;
      for (let t = -24; t <= T; t++) { run += speed / 60 / (GODS[god].tall * .62) * 1.9; Object.assign(f, { act: t < 0 ? (act[0] === 'a' && act !== 'aegis' ? 'air' : 'idle') : act, t, vy: act === 'fly' ? 3 : 0 }); b.tick(1 / 60, t < 0 || !sc ? pose(f, Math.max(0, t), run, speed, seed) : show(god, act as unknown as 'enter', t), false); if (t < 0 || t % every) continue; frames++; const { all, arm, by: B, where: w } = look(b); for (const k in B) by[k] = (by[k] ?? 0) + B[k]; for (const k in w) where[k] = (where[k] ?? 0) + w[k];
        const left = b.settle.left(GODS[god].tall, 0); if (all) { bad++; if (all > most) { most = all; when = t; } } (pairs as number[][]).push([all, left[0], arm, left[1]]); if (arm > 6) { armBad++; if (arm > armMost) { armMost = arm; armWhen = t; } } } }
    rows.push({ god, act: name, frames, bad, most, when, by, armBad, armMost, armWhen }); });
  if (rows[0]) Object.assign(rows[0], { where, pairs }); (window as unknown as { rows: unknown }).rows = rows; document.title = 'done'; });
