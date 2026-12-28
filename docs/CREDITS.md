# Where everything came from

| What | From |
|---|---|
| Models of Cthulhu, Nyarlathotep, Hastur and Ithaqua, their portraits, the four monuments | Elder Front |
| `client/vfx.ts`, `client/post.ts`, `client/gltf.ts`, smoke and splash sheets in `fx/` | Elder Front, changed for this game |
| `battle.mp3` | Elder Front |
| Drawings of the gods in `art/gods/` | Made by the owner of this game with ChatGPT |
| Portraits of the six gods in `client/public/models` | Cut from the same drawings |
| Their weapons (`*-weapon.glb`, shield) | Swelled from the outline of those drawings by our own `tools/sculpt/arms.py` |
| Shapes and paint of Poseidon, Sekhmet, Janus and Mars, and the legionary (`Legionary.glb`) | Made with the Meshy API and the owner's own account, from the drawings in `art/gods/`. Skeleton, cape and fitting by our own `tools/sculpt/wear.py` and `tools/sculpt/legionary.py` |
| `MARS-CAPE-FRONT`, `MARS-CAPE-BACK`, `LEGIONARY-FRONT` in `art/gods/` | Drawn over the owner's Mars drawings with Meshy's picture editor: the cape pinned to the shoulders, the crest cut short, a soldier to match |
| Models of Zeus and Anubis (and the skeletons the other four took over) | Shapes made from those drawings with [TripoSG](https://github.com/VAST-AI-Research/TripoSG) (MIT licence), run on our own machine. Fitting, paint, skeleton and Idle by our own code in `tools/sculpt` |
| Drawn effects in `tn/` | [TsubuNova](https://github.com/HarukiExplorer/tsubunova) by HarukiExplorer, MIT licence (`client/public/tn/LICENSE`) |
| Stone textures in `env/` | [Poly Haven](https://polyhaven.com), CC0 |
| Sounds in `sfx/` | Recorded, none generated. Epidemic Sound and Freesound CC0. Each file has the same name as in Elder Front, where `tools/sfx.md` lists every source |
| `hero/*.webp`, the full-body gods on the menu | Photographs of the game's own models, taken and cut out by `tools/heroes.mjs` and `tools/heroes.py` |
| Blows: `fist`, `fist2`, `fist3`, `ribs`, `crunch`, `blade`, `blade2`, `boom`, `shield` in `sfx/` | Recorded, from Epidemic Sound through Higgsfield, cut to length. `fist` Punch Low End (535cabb3-846d-447e-ba80-34dbc11c31e1); `fist2`, `fist3` Punch Body (9f1a15a8-6a87-4681-a423-b75f0cc4f125); `ribs` Heavy Punch Body Blow Ribs Crack (81d9cb21-85ef-4574-818e-f5ec85c7b632); `crunch` Heavy Face Punch Crunch (9cb850ff-f088-465b-9efa-fbf3bcafd697); `blade` Sword Swipe Hit Body Hard (d1794fb2-4a7f-4b30-80f7-be6eeda29b83); `blade2` Sword Body Hit Slash (3e408d2d-3dc5-43d2-b2ec-42360f81ebda); `boom` Boom Low Hit (6d82b75c-2d2f-40b3-9e1b-4d822c1173d5); `shield` Shield Hit 03 (ac1b0b7f-783d-4ace-8e41-82509dc81c65) |
| `wolf`, `jaw`, `pounce` in `sfx/` | Recorded, CC0, from Freesound, cut to length and leveled. `wolf` Barking 3 by Mrthenoronha (420448), lowered in pitch; `jaw` jawsingle1 by EcoDTR (27475); `pounce` Gritty woosh by Sadiquecat (737238) over Vent, Whoosh, Slow, Big, Flame by jaimage (269623) |
| The stone hand (`env/hand.glb`), the hooded statue (`env/warden.glb`) and the painted skies (`env/sky-*.webp`) | Made for this game by `tools/sculpt.py`: arithmetic only, no photographs, no picture generators |
| Trees, ruins, chains, swords, grass and water of the open-air stages | Made for this game, built in code: `client/toon.ts`, `client/lake.ts`, `client/field.ts` |
| Churches, towers, houses, bridges, clouds, marble, ice and the creature under it | Made for this game, built in code: `client/gothic.ts`, `client/plaza.ts`, `client/ice.ts`. The two stages answer the most loved kinds of place in the Souls games (a city of gods at sunset, a moonlit frozen city); no name, model, picture or layout is taken from them |
| Stage pictures in the menu (`env/stage-*.webp`) | Photographs of the game itself |
| Animation | Written by hand in `client/poses.ts` and `client/pantheon.ts` |
| Recorded motion in `motion.bin`, names beginning `a_` | Real motion capture: Open Motion Project by [ACCAD, The Ohio State University](https://accad.osu.edu/research/motion-lab/mocap-system-and-data), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Cut, retimed and fitted to other bodies |
| Names beginning `c_` | Real motion capture. The data used in this project was obtained from [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu). The database was created with funding from NSF EIA-0196217. BVH conversion by Bruce Hahne ([cgspeed.com](https://sites.google.com/a/cgspeed.com/cgspeed/motion-capture)). Cut, retimed and fitted to other bodies |
| Names beginning `s_` | Real motion capture: [100STYLE](https://zenodo.org/records/8127870) by Ian Mason, Sebastian Starke and Taku Komura ([paper](https://doi.org/10.1145/3522618)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Cut, retimed, fitted to other bodies, and for runs joined to the legs of a recording from the two above |
| Great effects: light column, sun, fire front, water spout, blade swarm, eye, dash strands, moths, afterimages, the ink frame | Built in code in `client/grand.ts`, `client/vfx.ts` and `client/post.ts`. The look was studied from two clips by Bluring ([one](https://x.com/Blueskygvuo/status/2137467538212831539), [two](https://x.com/Blueskygvuo/status/2137032437792469240)). No code, pictures or files were taken from them |
| `fits.bin` | Worked out by `tools/fit.mjs` |
| Mountain, sea monster, doors, scales, wolf, lioness, coffin, sun and the other things the six gods call up | Built in code in `client/forms.ts` and `client/miracles.ts`. No files, nothing taken from elsewhere |

## Online play

[PeerJS](https://peerjs.com) (MIT) and its free public meeting point, which only introduces players to each other.
Layout ideas for the menu, the choice of god and the fight display were studied in the [OpenGame UI database](https://opengame.io/gui): Rival Frequency, Five Bells Circuit, Arena Wall Pressure and The Last Iron Round. Nothing was copied from their pictures.
