# Working on this game

- `src/sim`: the fight. 60 steps a second, no screen, must repeat exactly: only + - * /, sqrt, floor, min, max, abs, Math.imul. No Math.random, sin or cos here. All numbers are in `data.ts`.
- `client`: reads the simulation and its events, never changes it. `stage.ts` effects and camera, `poses.ts` animation, `body.ts` springs and shading, `hud.ts`.
- Stages: `stages.ts` lists them. `arena.ts` says what each must do, and holds the Drowned Temple; `lake.ts`, `field.ts`, `plaza.ts` and `ice.ts` are the open-air ones, sharing `vista.ts` (sun, lanterns, mirror floor), `gothic.ts` (churches, towers, houses, bridges for the last two) and `toon.ts` (flat-colour shading, ink, water and grass that remember footsteps, shapes). `python3 tools/sculpt.py` remakes the stone hand, the hooded statue and the skies. Nothing in a stage changes the fight: every one is the same 15-unit circle.
- `npm test`, `npm run typecheck`, `npm run balance` (computers fight every pairing; keep everyone between 40 and 60%), `npm run build`.
- Look before calling anything good: with `npm run dev` running, `node tools/film.mjs out.png "look.html?god=Hastur&acts=l1,l2"` films poses, `"shoot.html?gods=Cthulhu,Hastur&do=wrath&at=30,60,90"` films the real fight. Add `stage=hand|field|temple`, `turn=90` to see the other side of a stage, `bare=1` for no fighters. Several pairs in one call run side by side.
- Animate by hand. Recorded sounds only, never generated. Write every new asset into `docs/CREDITS.md`.
