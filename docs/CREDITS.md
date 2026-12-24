# Where everything came from

| What | From |
|---|---|
| Models of Cthulhu, Nyarlathotep, Hastur and Ithaqua, their portraits, the four monuments | Elder Front |
| `client/vfx.ts`, `client/post.ts`, `client/gltf.ts`, smoke and splash sheets in `fx/` | Elder Front, changed for this game |
| `battle.mp3` | Elder Front |
| Drawings of the gods in `art/gods/` | Made by the owner of this game with ChatGPT |
| Portraits of the six gods in `client/public/models` | Cut from the same drawings |
| Their weapons (`*-weapon.glb`, shield, claw, ring) | Swelled from the outline of those drawings by our own `tools/sculpt/arms.py` |
| Models of Zeus, Anubis, Poseidon, Mars, Janus and Sekhmet | Shapes made from those drawings with [TripoSG](https://github.com/VAST-AI-Research/TripoSG) (MIT licence), run on our own machine. Fitting, paint, skeleton and Idle by our own code in `tools/sculpt` |
| Drawn effects in `tn/` | [TsubuNova](https://github.com/HarukiExplorer/tsubunova) by HarukiExplorer, MIT licence (`client/public/tn/LICENSE`) |
| Stone textures in `env/` | [Poly Haven](https://polyhaven.com), CC0 |
| Sounds in `sfx/` | Recorded, none generated. Epidemic Sound and Freesound CC0. Each file has the same name as in Elder Front, where `tools/sfx.md` lists every source |
| Animation | Written by hand in `client/poses.ts` and `client/pantheon.ts` |
| Mountain, sea monster, doors, scales, legionaries, wolf, lioness, coffin, sun and the other things the six gods call up | Built in code in `client/forms.ts` and `client/miracles.ts`. No files, nothing taken from elsewhere |
