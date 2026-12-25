# From drawings to a fighter

Poseidon, Sekhmet, Janus, Mars and the legionary come from a newer way: the drawings go to Meshy (`multi-image-to-3d`, 30 credits each), and the sculpt that comes back is put on the skeleton the god already has, so every move, weapon and effect still fits.

- `python3 tools/sculpt/wear.py God old.glb sculpt.glb out.glb` lines the sculpt up with the old model, moves the joints into it, copies how the skin follows them and which parts are soft. Mars's cape is weighted by itself so it hangs from the shoulders.
- `python3 tools/sculpt/legionary.py` bends the soldier into his stance and gives him shield and spear.
- `glbio.py` reads `.glb` files for both.

Afterwards: `tools/fit.mjs` twice, then `tools/heroes.mjs` and `tools/heroes.py`.

# The older way (Zeus, Anubis, and the skeletons of the rest)

1. `matte.py`, `fixsoft.py`, `heads.py` cut the figures out of the drawings in `art/gods`.
2. `tsg.py` turns front and back into a shape with TripoSG (MIT, runs on the processor, about 8 minutes each). Body and head are made apart, so the face gets all the detail. The results are kept, thinned, in `shapes/`, so this step need not be repeated.
3. `build.py` pulls the shape onto the outline of the drawing, sets the head at the depth the side drawings show, melts head and body into one closed skin, places the game's joints (`marks.py`) and works out how the skin follows them.
4. `paint.py GOD bake` runs step 3, paints the skin from the four drawings, adds the standing Idle and writes the `.glb`.
5. `fixtex.py` paints out two smears (Janus's knee, Poseidon's hair) straight in the finished `.glb`; run it once after step 4. `retouch.py` tells it where on the body each dot of paint sits.

`gods.py` holds what differs per god. `SCULPT` is the folder with `cut/`, `gen/` (the shapes) and `py/rast.so`, `py/vox.so` (`cc -O3 -shared -fPIC`).
See it move: `node tools/film.mjs out.png "look.html?god=Hastur&skin=Zeus&acts=idle,l1&zoom=1.5"`
