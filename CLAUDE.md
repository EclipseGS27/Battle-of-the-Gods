# Working on this game

- `src/sim`: the fight. 60 steps a second, no screen, must repeat exactly: only + - * /, sqrt, floor, min, max, abs, Math.imul. No Math.random, sin or cos here. All numbers are in `data.ts`.
- `client`: reads the simulation and its events, never changes it. `stage.ts` effects and camera, `poses.ts` and `pantheon.ts` animation (words in `posing.ts`), `miracles.ts` what the six newer gods call up, `forms.ts` its shapes and paints, `body.ts` springs and shading, `hud.ts`, `arena.ts`, `learn.ts` lessons, prompts and tips, `binds.ts` every key (never write a key's name anywhere else), `input.ts`.
- No two gods share a blow, a dash or a rule (`rule` in `data.ts`; a test checks the blows). A new god needs its own.
- `npm test`, `npm run typecheck`, `npm run balance` (computers fight every pairing; keep everyone between 40 and 60%), `npm run beginner` (scripted first-time players: the friends who will play are new to fighting games, see `docs/RESEARCH.md`), `npm run build`.
- Look before calling anything good: with `npm run dev` running, `node tools/film.mjs out.png "look.html?god=Hastur&acts=l1,l2"` films poses, `"shoot.html?gods=Cthulhu,Hastur&do=wrath&at=30,60,90"` films the real fight. Several pairs in one call run side by side.
- Animate by hand. Recorded sounds only, never generated. Write every new asset into `docs/CREDITS.md`.
