# How each god moves, and who they were studied from

About 1,700 pictures of fighting-game moves were collected for this (three characters per god, listed below) and 631 of them looked at on contact sheets, next to 147 recorded clips. The pictures belong to their owners and are not in this repository: the links lead to the pages they were seen on. What was taken from them is the habit of a kind of fighter (where the weight sits, what starts a blow, what is left hanging after it), never a move copied frame by frame.

The movement itself is recorded human motion from [Meshy](https://www.meshy.ai): 105 clips from its library and 42 made from a written description for one god each. `client/moves.ts` says, for every blow, which clip, and which three frames of it are the wind-up, the hit and the rest. The game keeps its own timing: a blow winds up early, crosses in three frames, lands on the frame the simulation says, holds, and lets go.

| God | Studied from | What was taken | So here |
|---|---|---|---|
| Mars | [Captain America](https://wiki.supercombo.gg/w/UMVC3/Captain_America), [Wagner](https://mizuumi.wiki/w/Under_Night_In-Birth/UNI2/Wagner), [Sophitia](https://wiki.supercombo.gg/w/Soulcalibur_VI/Sophitia); hoplites and legionaries | The shield is the first weapon and stays between him and them. Feet drive, shoulders square, short thrusts from behind the rim | Bash, thrust, shove, overhead stab, then a boot. The shield is held by its bar, out in front of the arm, and faces where his chest does |
| Zeus | [JP](https://wiki.supercombo.gg/w/Street_Fighter_6/JP), [Thor](https://wiki.supercombo.gg/w/UMVC3/Thor) | An upright old man who fences as with a cane and hardly moves his feet; then a god who lifts his arm and the sky answers | Jab, open palm, cut, cast. Heavy and smite are whole-body slams from full height |
| Poseidon | [Falke](https://wiki.supercombo.gg/w/Street_Fighter_V/Falke), [Nova](https://wiki.supercombo.gg/w/UMVC3/Nova) | Long low stances behind a staff, both hands on it, the hips turning first | Everything hauled from the hips as if through water: thrust, sweep, low swing. Both hands really hold the shaft |
| Janus | [Doctor Strange](https://wiki.supercombo.gg/w/UMVC3/Doctor_Strange), [Squigly](https://mizuumi.wiki/w/Skullgirls/Squigly), [Vatista](https://mizuumi.wiki/w/Under_Night_In-Birth/UNI2/Vatista) | Small precise hands, spins that end facing somewhere else, two stances that do not agree | A flick, a turn of the key, a sidestep, a spin. The other face looks out while he does it |
| Anubis | [Gordeau](https://mizuumi.wiki/w/Under_Night_In-Birth/UNI2/Gordeau), [Menat](https://wiki.supercombo.gg/w/Street_Fighter_V/Menat), [Anakaris](https://wiki.supercombo.gg/w/Darkstalkers_3/Anakaris) | A reaper's reach: weight on the back foot, the blade drawn through and left where it ends | Long unhurried cuts, a level stride instead of a run |
| Sekhmet | [Felicia](https://wiki.supercombo.gg/w/UMVC3/Felicia), [Ms. Fortune](https://mizuumi.wiki/w/Skullgirls/Ms._Fortune), [Eliza](https://mizuumi.wiki/w/Skullgirls/Eliza) | Low, both paws, the body thrown after the hands, blows that run into each other | Rake, low rake, flip, sweep, flying knee. She sprints flat out |
| Cthulhu | [Shuma-Gorath](https://wiki.supercombo.gg/w/UMVC3/Shuma-Gorath), [Double](https://mizuumi.wiki/w/Skullgirls/Double), [Zangief](https://wiki.supercombo.gg/w/Street_Fighter_6/Zangief) | A grappler's mass and a thing without bones | Everything starts in the hips and arrives late: swipe, elbow, two-handed smash |
| Nyarlathotep | [Merkava](https://mizuumi.wiki/w/Under_Night_In-Birth/UNI2/Merkava), [Dhalsim](https://wiki.supercombo.gg/w/Street_Fighter_6/Dhalsim), [Byakuya](https://mizuumi.wiki/w/Under_Night_In-Birth/UNI2/Byakuya) | Limbs too long, bending where they should not, a twitch between stillnesses | Kicks and whips, each from the side the last one did not end on |
| Hastur | [Hilda](https://mizuumi.wiki/w/Under_Night_In-Birth/UNI2/Hilda), [Dormammu](https://wiki.supercombo.gg/w/UMVC3/Dormammu), [G](https://wiki.supercombo.gg/w/Street_Fighter_V/G) | He does not come to you. One raised hand, a wide gesture, contempt | Points, opens his arms, and the sleeves do the rest. Nothing trails from him but the robe |
| Ithaqua | [Waldstein](https://mizuumi.wiki/w/Under_Night_In-Birth/UNI2/Waldstein), [Sasquatch](https://wiki.supercombo.gg/w/Darkstalkers_3/Sasquatch), [Blanka](https://wiki.supercombo.gg/w/Street_Fighter_6/Blanka) | Huge claws on long arms, a hunched beast that leaps | Arms thrown first, the rest catching up; never quite standing straight |

## Standing and walking say who it is

A library run is a human jogging, whoever wears it, so gods whose body or temper is not a jogger's stand and travel in movement made by hand (`own` in `client/moves.ts`; `gait` in `client/posing.ts` keeps each foot on its spot while it carries weight).

| God | Looked at | What was taken | So here |
|---|---|---|---|
| Cthulhu | [Potemkin](https://www.dustloop.com/w/GGACR/Potemkin), walking, then what looked wrong on him: arms held out, heels kicked up, a bobbing squat and flapping wings are all comic signs | Mass shows in what does not move | He stalks: level and upright, wings folded round him like a cloak, claws hanging by the thighs, feet barely off the ground. Only the shoulders roll |
| Ithaqua | His own fight: three jumps, two dashes in the air | He belongs above the ground | He hangs a hand over it, toes trailing, long arms drifting; now and then the head snaps round |
| Sekhmet | A cat about to spring (her weapons are gone) | Stillness in the head, weight rolling from paw to paw | Low, open claws up in front |
| Janus | [A.B.A](https://www.dustloop.com/w/GGACR/A.B.A), who fights with a giant key, standing and running | The key stands upright beside her at rest and rides on the shoulder in long leaps | The key is his cane at rest and lies over his shoulder when he runs |
| Anubis | [Slayer](https://www.dustloop.com/w/GGST/Slayer), standing and walking | Dead upright, composed, nothing bounces | A judge at a funeral: level head, long even stride, one hand behind his back |
| Nyarlathotep | How goats gallop: both hind legs work together as springs | Hocks stay bent, the hooves land almost together, the back folds and opens | He bounds, never strides; standing, he paws the ground and jerks as if on strings |
| Mars | Legionaries on the march | Knees up, boots flat, the shield never leaves the front | A heavy charge behind the shield, no heel thrown up into the cape |

Throws, the wind-up and blow of each Super, what they do in its cinematic (`client/film.ts`), entrances, victories and most dashes are still posed by hand in `client/poses.ts` and `client/pantheon.ts`.

## Nothing goes through anything

1. `client/hull.ts` samples the god's real skin and what is held, wherever the pose has bent them.
2. `node tools/fit.mjs` plays every act of every god and searches, moment by moment, for the smallest change of wrists, elbows and grip at which nothing touches, agreeing with the moments before and after. The answer is `client/public/fits.bin`, a few numbers per moment. Run it again after any change to a pose, a clip, a model or a weapon.
3. `client/settle.ts` puts that on while the game runs and deals with what no table can know, such as a cut from one move into another.
4. `node tools/clip.mjs` judges it: it bends every triangle by itself and looks for edges of a weapon, or of an arm, that cross one.

To see a clip on a god as it was recorded: `look.html?god=Mars&clips=mars_bash,m_spartan_kick`. To add clips: put them in a folder, run `python3 tools/motion/bake.py FOLDER`, name them in `client/moves.ts`, run the fit.

## How much still touches

Measured in real fights between computers (`tools/clip.mjs all 5173 "&every=10&fight=900"`, 360 moments a god): how often a weapon or shield is more than 2% of a body's height inside it. Zeus 1.7%, Poseidon 2.2%, Janus 2.8%, Mars 6.4% (it was 1.4% before his new body and cape), Anubis 6.9%, Sekhmet 13.6%. Lighter grazes come on top: 3 to 14%. What is left is mostly the first few frames of going from one move to another, which no table can know. The table is made in two steps: `fit.mjs` with a quick measure, then `&mend=1` with the true one in `cross.ts`.
