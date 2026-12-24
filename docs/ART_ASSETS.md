# The Battle of the Gods: Art Assets

What the game looks like, which pictures are needed, and how to get them out of ChatGPT. How the game plays is in [GAME_DESIGN.md](GAME_DESIGN.md).

## 1. 3D or pixel art? 3D.

| | 3D models | Pixel art |
|---|---|---|
| Free camera in a round arena | Works from every angle | Every pose must be drawn from 8 directions |
| Work per god | One model, one skeleton, about 45 animations | 45 animations x 8 directions x about 8 frames = **about 2,900 drawings** |
| New move later | One new animation | About 64 more drawings that all have to match |
| Feeling fifty metres tall | Real camera, real scale | Hard to sell |
| What we already have | Working path from picture to animated model, plus effects code, from Cthulhu Wars | Starting over |

It is also the easier one for me. I can write 3D animation in code and check it on film. Keeping thousands of AI-drawn frames consistent is where pixel art falls apart.

And it is how **Guilty Gear** does it: 3D models, made to look hand-drawn.

### How a picture becomes a fighter

| Step | Who | Tool |
|---|---|---|
| 1. Draw the god from front, back and both sides | You | ChatGPT |
| 2. Check the pictures against section 7 | Both | |
| 3. Turn the pictures into a 3D model | Me | Tripo (connected here, uses your credits) |
| 4. Reduce to about 40,000 triangles, clean the surface, add a skeleton | Me | Tripo and Blender |
| 5. Animate | Me | Code and Blender, by hand |
| 6. Anime look, outlines, effects | Me | Three.js |

**What ChatGPT should not make:** animation frames, explosions, smoke, lightning, repeating ground textures, or menus. I build those in code, where they can move and react.

## 2. The look

**Gods as rock legends.** Real mythology, worn with attitude. Think album cover, not museum.

The rules below follow how Guilty Gear designs characters. The designs themselves are ours. **Do not ask ChatGPT for "Guilty Gear style" or for any existing character.** You would get a copy. The prompts describe the qualities instead.

1. **Never the expected version.** If the design looks like a museum statue or a Halloween costume, push it further.
2. **One enormous weapon.** As tall as the god, a shape nobody else has.
3. **Known by shadow alone.** Fill the god in black. You should still know who it is, in half a second, at thumbnail size.
4. **Uneven.** One sleeve, one shoulder guard, one odd boot. Left and right should differ.
5. **Clothes that serve the fight.** Arms, legs and weapon always visible. No full-length cloaks hiding the body.
6. **Three main colours and one glow.** The glow colour belongs to that god only.
7. **Big, simple shapes.** Chunky hair locks, thick belts, clear edges. Fine lace, thin chains and loose strands turn to mush in 3D.
8. **Attitude.** Each one stands like they already won.

### Who owns what

With four gods fighting at once, colour alone is not enough. Everything a god does also uses their shapes.

| God | Glow | Main colours | Shapes | Silhouette in one line |
|---|---|---|---|---|
| **Zeus** | Electric blue `#4FB3FF` | Storm grey, white, bronze | Forks, zigzags | Huge cloud mane, long torn coat, jagged bolt |
| **Poseidon** | Sea green `#12C7A5` | Wet navy, rust, bone | Curls, spirals | Rope hair, coral arm, anchor trident |
| **Mars** | Crimson `#E0263C` | Iron, black leather, brass | Straight lines, ranks | Mohawk crest, giant notched shield |
| **Janus** | Violet `#9B5DE5` | Half ivory, half black | Doorways, mirrored halves | Split coat, two faces, giant key |
| **Anubis** | Pale gold `#FFE08A` | Obsidian, linen white, gold | Tall verticals, balance | Long ears, narrow coat, hanging scales |
| **Sekhmet** | Sun orange `#FF6B1A` | Tawny, red ochre, black | Claw rakes, sunbursts | Wild mane, claws, spiked sun disc |

### Three material worlds

| | Greek | Roman | Egyptian |
|---|---|---|---|
| Made of | Marble, bronze, storm and sea | Iron, leather, brick, brass | Basalt, linen, lapis, gold |
| Cut like | Torn, windblown | Tight, armoured, military | Sharp, tailored, geometric |
| Damage cracks | Gold, all gods | Gold, all gods | Gold, all gods |

## 3. How to use ChatGPT for this

1. Start a new chat and **upload this file**.
2. Say: *"Read this. I will ask for assets by ID. Follow the shared rules and that god's sheet exactly. Make one image at a time."*
3. Say: *"Make ZEUS-FRONT."*
4. When you like it, keep it. It is now the **master**. For every other picture of that god, attach the master and say: *"Same character as this image, exactly the same design. Make ZEUS-BACK."*
5. One chat per god. Long chats drift.
6. If it ignores the file, paste the shared rules, the god's sheet and the view recipe yourself, as in the worked example in section 5.

**Tips**
- Ask for the largest portrait size it offers. PNG.
- It mixes up left and right. Say "on the left side **of the picture**".
- Change one thing per message: "Same image, but make the coat shorter."
- If a design is close but boring, say: *"Too expected. Give me three wilder versions of the same idea."*

**Where files go:** drop them in `art/incoming/` in this project, or send them to me in chat. Name each file by its ID, for example `ZEUS-FRONT.png`.

## 4. The shared rules and view recipes

### SHARED RULES (apply to every character image)

```text
Original character design for a 3D anime arena fighting game. Bold Japanese anime
fighting-game character art: clean confident black linework, flat cel shading with
one lit tone and one shadow tone, strong shapes, rock-album attitude. Heroic adult
proportions, about 8 heads tall, slightly large hands and feet.
Big chunky readable forms. Hair in thick solid locks. No thin strands, no lace, no
tiny chains, no transparent parts.
Asymmetrical costume. Arms and legs clearly visible.
No text, no logo, no watermark, no border, no other characters.
```

### View recipes

**FRONT** (the master, most important picture of all)
```text
Full body, straight front view, standing in a relaxed A-pose: arms held away from
the body at about 45 degrees, hands open and empty, fingers slightly spread, feet
shoulder-width apart. Entire figure in frame from the top of the hair to the soles,
with empty space on all sides. No perspective, like a technical model sheet.
Plain light grey background, no ground, no cast shadow.
Even neutral light. No glow, no lightning, no effects, no weapon.
Hair and clothing hang still, not blowing. Clothing does not touch the arms.
Portrait format.
```

**BACK:** as FRONT, but seen exactly from behind. Same pose, same height in the picture, same design.

**LEFT / RIGHT:** as FRONT, but an exact side profile, the body facing the left (or right) edge of the picture. Arms slightly forward so the body outline is visible.

**WEAPON:** the weapon alone, full length, flat side view, plain light grey background, no hands, no glow, no effects.

**ACTION:** full body in the god's signature fighting pose with weapon and glow, dramatic low camera, simple dark background. *For mood, posing and menus. Not used for the 3D model.*

**PORTRAIT:** head and shoulders, three-quarter view, strong expression, dark background with the god's glow colour behind. Square.

**EMBLEM:** a simple flat symbol, pure white on pure black, thick shapes, readable at 32 pixels. No shading. Square.

**TRUEFORM:** as FRONT, but the Ascended body described in the god's sheet.

## 5. God sheets

### Worked example: ZEUS-FRONT, complete

This is what a finished prompt looks like. If the file upload works, you never need to put one together yourself.

```text
Original character design for a 3D anime arena fighting game. Bold Japanese anime
fighting-game character art: clean confident black linework, flat cel shading with
one lit tone and one shadow tone, strong shapes, rock-album attitude. Heroic adult
proportions, about 8 heads tall, slightly large hands and feet. Big chunky readable
forms. Hair in thick solid locks. No thin strands, no lace, no tiny chains, no
transparent parts. Asymmetrical costume. Arms and legs clearly visible. No text, no
logo, no watermark, no border, no other characters.

Zeus reimagined as an ageing rock legend. Powerful, broad, in his sixties, amused
and dangerous. Enormous white and storm-grey mane and full beard shaped like a
thundercloud, in thick swept-back locks. A bronze laurel wreath worn low across the
eyes like a visor, faint electric blue eyes behind it. Branching lightning scars in
pale blue across his bare chest and one arm. A long storm-grey military coat worn
open, ending at the knee, split into three stiff panels; the sleeve on the right side
of the picture is torn off at the shoulder. On the left side of the picture, a bronze
shoulder guard shaped like an eagle's head. Wide leather belt with a round bronze
buckle. Dark fitted trousers, heavy boots with bronze sandal straps.
Main colours: storm grey, white, bronze. Accent: electric blue #4FB3FF.

Full body, straight front view, standing in a relaxed A-pose: arms held away from
the body at about 45 degrees, hands open and empty, fingers slightly spread, feet
shoulder-width apart. Entire figure in frame from the top of the hair to the soles,
with empty space on all sides. No perspective, like a technical model sheet. Plain
light grey background, no ground, no cast shadow. Even neutral light. No glow, no
lightning, no effects, no weapon. Hair and clothing hang still, not blowing. Clothing
does not touch the arms. Portrait format.
```

### ZEUS

```text
DESIGN: Zeus reimagined as an ageing rock legend. Powerful, broad, in his sixties,
amused and dangerous. Enormous white and storm-grey mane and full beard shaped like a
thundercloud, in thick swept-back locks. A bronze laurel wreath worn low across the
eyes like a visor, faint electric blue eyes behind it. Branching lightning scars in
pale blue across his bare chest and one arm. A long storm-grey military coat worn
open, ending at the knee, split into three stiff panels; the sleeve on the right side
of the picture (front view) is torn off at the shoulder. On the left side of the
picture (front view), a bronze shoulder guard shaped like an eagle's head. Wide
leather belt with a round bronze buckle. Dark fitted trousers, heavy boots with
bronze sandal straps.
COLOURS: storm grey, white, bronze. Accent electric blue #4FB3FF.
WEAPON: "Keraunos", a double-ended thunderbolt as tall as he is. Jagged bronze blades
at both ends, a leather-wrapped grip in the middle, like a lightning bolt crossed with
a microphone stand.
ACTION POSE: leaning back like a singer hitting the last note, bolt planted, one arm
pointing at the sky.
TRUE FORM: his body is dark storm cloud in thick solid shapes, with bright blue
lightning running through it like bones. Only the bronze visor and beard stay.
EMBLEM: a forked bolt inside a broken laurel ring.
```

### ANUBIS

```text
DESIGN: Anubis reimagined as the undertaker of the gods. Very tall, lean, perfectly
still, elegant. A sleek angular obsidian-black jackal head with very long sharp ears,
gold lining inside the ears, narrow pale gold eyes. Smooth black skin. A long, sharply
tailored high-collared coat made from wide overlapping bands of linen wrapping, off-
white at the collar fading to black at the hem, fitted at the waist, open at the front
from the hip down so the legs show. One arm fully wrapped in linen bandages, the other
bare with thick gold rings. A broad gold and lapis collar. Slim black trousers, pointed
gold-tipped shoes. In the middle of the chest, a round gold window with an empty dark
hollow where a heart would be.
COLOURS: obsidian black, linen white, gold, a little lapis blue. Accent pale gold #FFE08A.
WEAPON: a giant pair of scales used as a flail. A black staff as tall as he is, a gold
crossbeam at the top, and a heavy bladed gold bowl hanging from each end on thick,
chunky chain links.
ACTION POSE: upright, one hand held out palm up as if asking for your heart, scales
swinging behind him.
TRUE FORM: a towering jackal-headed giant of solid black stone, wrapped in floating
bands of linen, with a burning gold heart in the chest window.
EMBLEM: a jackal head in profile above a level balance beam.
```

### POSEIDON

```text
DESIGN: Poseidon reimagined as the captain of every ship that ever sank. Tall, wiry,
sun-dark, relaxed grin. Long thick dreadlocks like wet ship's rope, tied with brass
rings and bits of shell. Short pointed beard. A heavy sailcloth coat in wet navy with
rolled sleeves, short at the front and longer at the back in two stiff tails. The arm on
the left side of the picture (front view) is overgrown with rust-red coral and
barnacles from hand to shoulder, larger than the other arm. A thick rope belt with an
iron ship's wheel as a buckle. Loose trousers cut at the shin, bare feet.
COLOURS: wet navy, rust red, bone white. Accent sea green #12C7A5.
WEAPON: a trident made from a broken ship's mast, with a huge iron anchor as its head,
the flukes sharpened into three points. Wrapped in thick rope. Taller than he is.
ACTION POSE: surfing stance, trident resting across his shoulders.
TRUE FORM: a giant body of solid dark green water, with a crown of coral and broken ship
masts, both arms coral.
EMBLEM: an anchor whose points form a trident, with one wave curl.
```

### MARS

```text
DESIGN: Mars reimagined as the leader of the toughest legion ever to march. Massive,
square, calm, about forty. An iron Roman helmet with open face; its crest is a tall
stiff crimson mohawk that continues down his back. Short dark beard, a scar through one
eyebrow. Roman banded armour cut like a cropped biker jacket in iron and black leather,
brass studs, one shoulder with three stacked iron plates, the other bare with a wolf's
head tattoo. A short crimson military cloth hanging from one hip only. Studded leather
strap skirt over dark trousers, heavy hobnailed boots.
COLOURS: iron grey, black leather, brass. Accent crimson #E0263C.
WEAPON A: a tower shield nearly as tall as he is, shaped like a figure eight with a deep
curved bite out of each long side, iron with a brass wolf's head in the centre.
WEAPON B: a long heavy spear with a broad iron blade and a crimson cloth tied below it.
ACTION POSE: shield slammed into the ground, spear levelled over the top.
TRUE FORM: an iron colossus, seams glowing crimson, a wall of Roman standards rising from
his back like wings.
EMBLEM: a wolf's head on a figure-eight shield.
```

### JANUS

```text
DESIGN: Janus reimagined as the greatest showman in Rome. Slim, androgynous, theatrical.
One head with two faces: on the front a smooth young face with a sly smile, on the back
of the same head an old lined face with closed eyes. Hair parted exactly down the middle,
ivory white on one half and black on the other, forming a stiff collar shape between the
faces. A tailcoat split exactly down the middle: one half ivory with short clean lines,
the other half black, longer and tattered. One white glove, one black glove. High-waisted
trousers with the colours swapped. Tall boots, one with a heel and one flat. A ring of
heavy old keys at the hip.
COLOURS: ivory, black, touches of brass. Accent violet #9B5DE5.
WEAPON: a brass key two metres long, used like a halberd. The teeth are a heavy axe
blade, the handle is a ring shaped like an archway.
ACTION POSE: a deep stage bow, key behind the back, the old face looking straight at us.
TRUE FORM: two full bodies joined back to back, one ivory and young, one black and old,
four arms.
EMBLEM: two profiles facing away from each other, with a keyhole between them.
NOTE FOR BACK VIEW: the old face looks straight out of the picture.
```

### SEKHMET

```text
DESIGN: Sekhmet reimagined as an unbeatable pit fighter. A powerful, muscular adult
woman with the head of a lioness, tawny fur, black markings under the eyes, one torn ear,
a wild swept-up mane in thick red-ochre locks shaped like flames. Forearms wrapped in red
fighter's tape. A sturdy sleeveless armoured vest of gold and black scales covering the
torso, wide loose black trousers tied at the ankle, a red sash knotted at one side. One
gold knee guard. Bare clawed feet. A short tufted tail. A squat clay beer jar on a thick
strap at one hip.
COLOURS: tawny gold, red ochre, black. Accent sun orange #FF6B1A.
WEAPON A: a pair of heavy gold gauntlets, each with three long curved blades.
WEAPON B: a jagged sun disc one metre wide, like a gold circular saw blade with a cobra
at the top. It floats behind her back and is modelled separately.
ACTION POSE: crouched low, one claw on the ground, mid-roar.
TRUE FORM: a taller lioness-headed fighter of white-hot sun, with a mane of solid flame
shapes and black claws.
EMBLEM: a roaring lioness inside a saw-toothed sun.
```

### Second wave, short briefs

Full sheets come once the first six work.

| God | Direction | Weapon | Glow |
|---|---|---|---|
| **Hades** | Owner of an underground club nobody leaves. Fur collar made of smoke, face hidden by the helm | Two-pronged spear with chains to three hounds | Cold white |
| **Athena** | Chess champion in riot gear. Owl-feather cape on one shoulder, cracked helmet pushed back | A mirror shield with Medusa's face, short spear | Olive green |
| **Vulcan** | One leg replaced by a forge piston, welding mask, apron of cooled lava | A hammer with a working furnace inside | Lava red |
| **Bellona** | Road-warrior charioteer, helmet with torn plume | A whip and a torch, chariot wheel as shield | Hot pink |
| **Ra** | An old king in the morning, a young one by noon. Falcon head, coat lined with sky | A boat's steering oar with a sun blade | White gold |
| **Set** | Smiling con man in a sand-coloured suit. The strange long-snouted, square-eared Set animal's head | A was-sceptre broken into a two-part staff | Rust and black |

## 6. Everything to make, in order

### Batch 1: the test. **Start here, 3 pictures.**

| ID | What | Why |
|---|---|---|
| `ZEUS-FRONT` | As in the worked example | The master picture |
| `ZEUS-BACK` | View recipe, with the front attached | Checks that ChatGPT can keep a design |
| `ZEUS-FRONT-SOFT` | Say: *"Same image, same design and pose, but as a clean 3D render with soft even shading instead of cel shading. No linework."* | Flat drawings can confuse 3D conversion, because it reads depth from shading. We try both and use whichever makes the better model for every god |

**Stop there and send them to me.** I turn them into a model before you spend time on the rest.

### Batch 2: the first two gods

| ID | Needed for |
|---|---|
| `ZEUS-LEFT`, `ZEUS-RIGHT` | Model |
| `ZEUS-WEAPON` | Model |
| `ZEUS-ACTION`, `ZEUS-PORTRAIT`, `ZEUS-EMBLEM` | Posing, menus, health bar |
| `ANUBIS-FRONT`, `-BACK`, `-LEFT`, `-RIGHT` | Model |
| `ANUBIS-WEAPON` | Model |
| `ANUBIS-ACTION`, `-PORTRAIT`, `-EMBLEM` | Posing, menus, health bar |
| `ZEUS-TRUEFORM`, `ANUBIS-TRUEFORM` | Ascension, last |

### Batch 3: the Giza arena

Shared rule for props:

```text
Single object, three-quarter view from slightly above, whole object in frame, plain light
grey background, no ground, no cast shadow, even neutral light. Bold stylised anime game
art with big chunky shapes and clean edges. No text, no people.
```

| ID | What |
|---|---|
| `GIZA-MOOD-1` | Wide landscape painting. Two gods fifty metres tall fight between the pyramids at sunset, seen from low behind one of them. Tiny houses at their feet, thousands of torches in rings around them. Mood only |
| `GIZA-MOOD-2` | The same place at night, the desert floor draining away into a glowing river below |
| `GIZA-MOOD-3` | A gigantic golden sun barque crossing a black underground river, a colossal serpent coiled in the dark around it |
| `GIZA-PYRAMID` | Stepped limestone pyramid with smooth casing left near the gold tip |
| `GIZA-SPHINX` | Great sphinx, nose and paint intact |
| `GIZA-OBELISK` | Granite obelisk with a gold cap |
| `GIZA-TEMPLE` | Small pylon temple gate with two towers and flagpoles |
| `GIZA-HOUSES` | Cluster of five mudbrick houses, tiny |
| `GIZA-PALMS` | Clump of four palm trees with thick chunky leaves |
| `GIZA-STATUE` | Seated pharaoh statue |
| `GIZA-BARQUE` | Ra's sun barque, side view |
| `GIZA-APEP` | Head and neck of the serpent Apep, mouth open, black scales, side view |

### Batch 4: effects shapes and icons

These are stamps that I animate and light in code. Rule: **pure white on pure black, flat, thick shapes, no glow, no shading, square, centred.**

| ID | What |
|---|---|
| `FX-ZEUS` | Circular seal of forked lightning and laurel leaves |
| `FX-ANUBIS` | Circular seal built from a balance scale, a feather and rows of simple invented Egyptian-looking signs |
| `FX-FEATHER` | A single upright ostrich feather, the feather of Maat |
| `FX-HEART` | A stylised Egyptian heart shaped like a small jar with two handles |
| `FX-CRACKS` | Branching cracks spreading from the centre, like broken porcelain |
| `ICON-ZEUS-1`, `-2`, `-3` | A thrown bolt. A figure turning into lightning. A cloud with a bolt under it |
| `ICON-ANUBIS-1`, `-2`, `-3` | Reaching linen bands. A closed sarcophagus. A jackal sinking into a shadow |
| `ICON-SPARK`, `ICON-CROWN`, `ICON-BLINK`, `ICON-SOUL` | A star-shaped shard. A cracked crown. A figure dissolving. A small winged flame |

### Batch 5: the title

| ID | What |
|---|---|
| `LOGO` | The words "THE BATTLE OF THE GODS" as a rock-band logo, letters carved like cracked marble with gold in the cracks, black background |
| `KEYART` | All six gods facing off over a burning horizon. Make this last, with all six masters attached |

### Batch 6 and later

- `POSEIDON`, `MARS`, `JANUS`, `SEKHMET`: the same set as Zeus.
- **Rome:** Colosseum (whole), aqueduct piece, triumphal arch, temple of Janus with open doors, warship, tenement block, legion standard, three mood paintings (torchlight, flood, fire).
- **Olympus:** Parthenon-like temple (whole and ruined), broken column set, bronze gate, throne, olive tree, floating rock, three mood paintings (clear, storm, abyss).

**Count for the first playable version:** 3 + 16 + 12 + 15 = **46 pictures** (batches 1 to 4).

## 7. Checklist before you send a picture

**Model pictures (FRONT, BACK, LEFT, RIGHT)**
- [ ] Whole body in frame, hair and feet included, with space around it
- [ ] Arms clearly away from the body, and you can see background between arm and torso
- [ ] Five fingers on each hand, hands empty
- [ ] No glow, wind, dust, ground shadow or weapon
- [ ] Straight view, not from above, below or at an angle
- [ ] Same clothes, colours and height as the master
- [ ] The torn sleeve or shoulder guard is on the correct side (it swaps sides in the BACK picture)

**The design itself**
- [ ] Still recognisable filled in black
- [ ] Not the museum version
- [ ] Not a character that already exists

One wrong detail is fine, tell me and I may be able to fix it in 3D. A cropped foot or an arm glued to the body is not: ask ChatGPT again.

## 8. Technical targets

For me, or for anyone else who joins.

| Item | Target |
|---|---|
| God model | About 40,000 triangles. Guilty Gear Xrd used about the same |
| Weapon | 3,000 to 8,000, separate model attached to the hand |
| Large landmark | 8,000 to 15,000, in 3 to 5 breakable pieces |
| Small prop | 500 to 3,000, drawn many times at once |
| God textures | Two: the **lit** colours and the **shadow** colours. 2K each, compressed for the web |
| Shading | One hard step between light and shadow. Each god has their own light, separate from the arena, so they always read clearly |
| Shadow colours | Chosen per material, never plain darker. Skin goes to red, white goes to blue, gold goes to brown |
| Outline | A slightly larger dark copy of the model turned inside out. Thickness controlled per area |
| Surface cleanup | Smooth out the bumps AI models have, by hand on faces and chests. Hard-edged shading shows every one of them as a blotch |
| Skeleton | Human base, plus chains for hair, coat, ears, tail and weapon parts. Limbs must be able to scale for exaggerated poses |
| Size in engine | God 2 units tall, feet at 0, facing +Z |
| Format | GLB |
| Files | `art/incoming/` for your pictures, `art/source/` for working files, `public/models/` for the game |

**Animations per god, about 45:** idle, run in 4 directions, dash in 4, jump, double jump, fall, land, light 1 to 4 with 3 different endings, heavy, Smite charge and release, 3 air attacks, Aegis, Aegis success, 3 Miracles, Omen, Wrath, Ascend, 4 hurt, launched, knocked down, get up, stagger, shattered, rebirth, intro, win, taunt.

Run cycles, hurts and falls can start from a shared base and get adjusted. Attacks are always made for that god alone.

**Effects:** each god's effects use the glow colour, a near-white core, a smoke colour and a **dark**, plus their shapes from section 2. Hits are drawn as a few hand-shaped frames, never plain rings or round glows.

## 9. Sources

- [GDC 2015: Guilty Gear Xrd's Art Style, Junya Motomura](https://gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The), read through [this summary](https://videohighlight.com/v/yhGjCzxJV3E): triangle count, two colour textures, per-character light, outlines, held poses
- Design notes on [I-No](https://en.wikipedia.org/wiki/I-No), [Baiken](https://en.wikipedia.org/wiki/Baiken), [Faust](https://en.wikipedia.org/wiki/Faust_(Guilty_Gear)), [Bridget](https://en.wikipedia.org/wiki/Bridget_(Guilty_Gear))
- [ChatGPT mixing up left and right limbs, OpenAI community](https://community.openai.com/t/developing-sprite-sheets-with-gpt-image-2/1379831)
- Shield of Mars: [Ancile](https://en.wikipedia.org/wiki/Ancile). Key and staff of [Janus](https://en.wikipedia.org/wiki/Janus). [Sekhmet and the beer](https://en.wikipedia.org/wiki/Sekhmet). [Weighing of the heart](https://en.wikipedia.org/wiki/Anubis)
