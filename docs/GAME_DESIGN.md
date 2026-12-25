# The Battle of the Gods: Game Design

Arena fighter for 2 to 4 friends. Greek, Roman and Egyptian gods. Runs in the browser, so joining a match means opening a link.

**Who it is for:** you and your friends, most of whom have never played a fighting game. It has to look and feel amazing in the first five minutes, and still have something left to learn months later. What that means for the game is in [RESEARCH.md](RESEARCH.md).

Art direction, asset list and ChatGPT prompts are in [ART_ASSETS.md](ART_ASSETS.md).

**Where it stands:** the first playable fight exists, with ten gods: the six of the launch roster and four Great Old Ones from Elder Front. See [section 11](#11-build-order) for what is in and what is not. Numbers marked *built* are the ones in `src/sim/data.ts`; the rest are starting values. No human playtest yet, only computers fighting each other.

## 1. The game in one page

You are a god fifty metres tall. You fight other gods across real places: the Colosseum comes up to your forehead, the Parthenon to your knee. Thousands of mortals watch with torches, and the more spectacular you are, the more of them worship you. Worship fuels your ultimate.

**The look:** gods as rock legends. Guilty Gear attitude with real mythology underneath: one enormous weapon, one outrageous idea, a silhouette you know in half a second, and a theme song each.

**Four rules that decide everything else**

1. **You feel huge.** Scale comes from the world around you: tiny buildings, clouds at shoulder height, shockwaves crossing a city. The gods themselves move fast. Slow giants are not fun to control.
2. **Everyone can play in one minute, and there is still something to learn in month three.** Every god uses the same buttons. Depth comes from timing, spacing and each god's own rule.
3. **Four players is the main mode.** Every system is checked against "does this still work with three people hitting each other?"
4. **Nobody waits.** No long cutscenes mid-fight, no sitting out after dying, no lying on the floor.

**The three hooks**

| Hook | What it does |
|---|---|
| **Worship** | The crowd is your ultimate meter. Variety earns it, spamming one move bores them |
| **Ascension** | Grab three Sparks of Creation and become your True Form. Everyone wants them, and hitting a carrier knocks them loose |
| **Hubris** | Whoever is winning wears a crown and is worth double. The leader is always the target |

## 2. What the research says

This draws on reviews, official manuals and developer interviews. I read about these games, I did not play them. Some review sites blocked me from opening the full page, so a few points rest on search excerpts. Those are marked †. Links are in section 13.

| Game | What works | What goes wrong | What we take |
|---|---|---|---|
| **Naruto Storm 4** | Accessible, simple controls. Substitution (vanish out of a combo by spending a charge) is "arguably the most important part of fighting" | Reviewers find it shallow next to traditional fighting games † | Escape charges: our **Blink**. Spending one is a real decision |
| **Demon Slayer: Hinokami Chronicles** | A small, clear toolkit: light string, guard-breaking heavy, throw, parry, three skills. A bar spent on either a power-up or an ultimate | "Extremely basic fighting mechanics" (first game) †. The sequel plays "very much like the first game" | The same small toolkit for every character, three skills each |
| **Bleach: Rebirth of Souls** | Nine lives, and finishers that destroy several at once, so a losing player can turn a fight around | One reviewer found it "button mashy" with "very little room to outthink your opponent". Others tire of seeing the same finishers again and again † | Big swings, yes. Ultimates must not become a cutscene you have seen 40 times |
| **Dragon Ball: Sparking! Zero** | Momentum, power-up states, vanishing and counters | The tutorial lists buttons but does not explain how they connect. Tournament exploits | A short tutorial that teaches *situations*, not buttons |
| **Jujutsu Kaisen: Cursed Clash** (2v2) | Fun with friends, team attacks | OpenCritic average of 45. Slow and clunky with long recovery, damage that comes almost only from special moves, long knockdowns † | The warning list: **fast recovery, every hit does damage, short knockdowns** |
| **Power Stone 1 and 2** | Four players, three-gem transformation, interactive stages | The camera had trouble holding four fighters †| The closest model for us (below) |
| **Smash Bros. Ultimate** | Designed so four can fight at once. Tracks your last 9 moves and weakens repeats. Extra damage in 1v1 (x1.2) because there are fewer chances to land hits | The version of the ultimate meter that fills over time rewards stalling, and is banned in tournaments | Repeats earn less. Duels hit harder. **Meter never fills by itself** |

### The most useful source: Power Stone's producer

Takeshi Tezuka explained three choices that apply directly to a four-player arena:

- **They removed the block button.** He credits this, more than anything else, with breaking away from the traditional fighting game.
- **They made the transformation too strong on purpose.** If it is not strong, nobody bothers to collect the stones. A strong one also creates a second game: stopping other people from getting it.
- **Tactics come from the arena.** With free 3D movement, stage design matters more than high and low guarding.

### Guilty Gear: the reference for how gods look and move

Guilty Gear is a one-on-one 2D fighter, so our rules come from the games above. Its **character design and animation** are the model for ours.

- **Go past the expected version.** I-No began with a wizard-like silhouette. The team found it too plain for their world and made her a delinquent. A bearded man in a white robe is our "plain wizard". Every god has to go further than that.
- **Bend tradition.** Baiken's kimono exists to set her silhouette apart, and it was deliberately not a traditional one.
- **Clothes serve the fight.** Faust's outfit was made less fluttery so his weapon reads clearly. Bridget's cape hides movement on purpose, and bare feet keep the pose readable.
- **The song comes last and fits the character.** Every character has a theme written after the design is finished.
- **Held poses, not smooth motion.** They tried full animation, and it looked like 3D. They switched to "limited animation", where each frame is its own pose.
- **The 3D is hand-controlled.** About 40,000 triangles each, simple textures, separate lighting per character, and hand-corrected surfaces so the shadows fall in clean shapes.

We take the principles. All our gods are original designs.

### What this means

My conclusions from the above:

- **Spectacle gets people in, interaction keeps them.** Simple controls are fine. Running out of new situations is what kills these games. The answer is systems where players affect each other, more than longer combo lists.
- **Defence needs to be active.** Every defensive option should be a move you make at a moment, not a button you hold.
- **Being hit by three people must stay survivable.** This is the largest risk in the whole design. Section 5 is about it.

## 3. Controls

The same for every god. *(Built)*

| Action | Gamepad (Xbox) | Keyboard + mouse | Second player on the same keyboard |
|---|---|---|---|
| Move | Left stick | WASD | Arrows |
| Light | X | Left click or J | Num 1 |
| Heavy (hold for a **Smite**) | Y | Right click or K | Num 2 |
| Jump, double jump | A | Space | Num 0 |
| Dash. **While being hit: Blink** | B | Shift or L | Num 3 |
| **Block** (hold). Pressed just in time: **Aegis**, a parry | LB | Both clicks together, F or H | Num Enter |
| **Grab**, or break out of one | LT | C, N or middle click | Num 9 |
| Miracle 1, 2, 3 | RB + X, Y, B | Q, E, R or U, I, O | Num 4, 5, 6 |
| Wrath (ultimate) | RT | V or P | Num 8 |
| Change target | Right stick | Tab, wheel, or flick the mouse | Num 7 |

Every key can be changed on the first screen or while paused. Where these come from: [CONTROLS.md](CONTROLS.md).

No motion inputs, no command lists and **no camera you have to steer**: it frames the fight by itself, and the mouse can look round. A button pressed up to 10 frames early still counts.

## 4. Combat

**Easy to learn, hard to master.** The rule for every choice below: one button does the obvious thing, and the skill is in *when*.

### Learn it in a minute

1. Keep tapping Light. Every god has its own string: Hastur three long lashes, Nyarlathotep five quick cuts.
2. Press Heavy after any Light that lands. It launches them. Press Jump to follow, and keep tapping Light to slam them down.
3. Hold Block when they come at you. If *they* keep blocking, Grab.
4. Dash through attacks. If you are already being hit, the same button gets you out.
5. When the white bar is full, press Wrath.

### What there is to master

| Skill | What a good player gets |
|---|---|
| **Perfect dash** (in the first 7 frames) | The dash is free and earns Worship |
| **Aegis on time** (13 frames) | Attacker staggered, 25 Divinity back. Every Heavy glints as it begins and lands 21 or 22 frames in, so a person can react to it. Against Light it is still a guess |
| **Dash out of a blow that landed** | Spend Divinity to go on. Each god's dash makes it a different trick |
| **Your god's own rule** | See the test roster in [section 7](#7-the-gods) |
| **Reading a Blink** | The gold flicker shows where they will appear. Be ready and it costs them most of their bar for nothing |
| **Breaking a grab** | Press Grab in the first 18 frames of being held and nobody is hurt |
| **Grab out of a string** | A blow they block can be followed by a grab at once. They have to guess |
| **Smite as a read** | Beats a block and an Aegis. The charge shrugs off one Light, not two |
| **Walls** | A flying god who hits the edge bounces back for 30 more damage and another follow-up |
| **Variety** | A move that is not among your last three earns double Worship |
| **Spending** | Dash, Blink and Miracles share one bar. Every Miracle is an escape you no longer have |

### The triangle

| This | beats | because |
|---|---|---|
| **Attack** | Grab | every Light is quicker than every grab |
| **Grab** | Block | hands go round it, and round an Aegis too |
| **Block** | Attack | no harm done, and it is free |

Two finer edges on top of it. **Smite** breaks a block or an Aegis from further away than a grab, but two Lights stop the charge. **Aegis** is the first 13 frames of a block: the attacker is staggered and wide open, and you gain Divinity.

A Wrath can be blocked or dodged.

### Block *(built)*

- Blocking is free. Hold it and nothing but a grab, a charged Heavy and a few specials gets through, from any side. You can still walk, slowly.
- It never wears out. The answer to somebody who only blocks is the grab. In `npm run beginner`, a player who mostly blocks still loses to everybody.
- The yellow bar pays for specials and dashes.
- **Combo breaker:** Dash after the second hit of a combo. Free, once a round (once a life in a Brawl). It throws the attacker back and both start again about five units apart. It does not work against a Super.
- **Charged Heavy:** hard to land, so it pays: 25 Energy back, the next three hits do full damage, the combo may last longer, and a Dash out of it is free, always reaches them and slows the fight down for both.

### Combos *(built)*

Every combo has the same shape, so it can be learned once: **start, launch, air string, slam, bounce, ending.**

| Part | How | Limit |
|---|---|---|
| Start | Lights, a Heavy, a throw, a special, a charged Heavy | |
| Launch | Heavy after a Light that landed | Once. A second one knocks them away, which makes it an ending |
| Air string | Jump, Lights | The last one slams them down |
| Slam | They bounce low and slowly off the floor, for about a second. A special pressed early waits for the bounce | Once in a combo |
| Ending | Lights, Heavy, a special, the Super, or a dash to keep going | Each blow after the slam holds them 16% less than the one before |

What keeps it fair for the one being hit: every blow does 8% less than the one before (down to 20%), a big move used twice in one combo holds for 40% as long and does 60% of the damage, nobody is kept longer than about 2.4 seconds of movement (3.2 after a charged Heavy), and there is one combo breaker a round. The best trials take about half a life or less. In computer fights a player is helpless 32% of the time (30% before the longer bounce and the combo breaker).

A press made too early in your own blow is kept until the blow can be left, so nothing is eaten.

Where it comes from: Tekken 8 allows one [tornado](https://www.hotspawn.com/fgc/guides/tekken-8-beginner-series-how-to-juggle-combo) that keeps a juggle going before an ender; Killer Instinct's designer says long combos are a problem [when there is no way out](https://www.gamespot.com/features/fighting-games-symposium-2013-6411216/); 2XKO's director calls long stretches without control [undesirable](https://dashfight.com/news/2-xko-director-addresses-combo-lengths-and-touch-of-death-philosophy-6258). (Read as search excerpts, not in full.)

**Combo trials:** ten for each god in `src/sim/trials.ts`. A test plays all 100 against all ten gods, also with every press three and six frames late. The panel works out by itself where a player has to move toward the enemy (`walks`) and says so, and it waits for a key before the next trial.

### What players read

No lore and no invented words on screen. Code names stay as they are: Divinity is shown as Energy, a Miracle as a special, Wrath as Super, Aegis as perfect block, Smite as charged Heavy, Blink as escape, War as Brawl. What a move does is `does` in `data.ts`.

### Ten grabs *(built)*

A miss leaves the hands empty for about half a second. Nobody in the air, already hit or within a second of getting up can be grabbed, so nobody is thrown twice in a row.

| God | Grab | What it does | What it feeds |
|---|---|---|---|
| Cthulhu | **Down to Him** | The slowest and the strongest. Lifts them to his face, looks, and puts them through the floor | Dread |
| Nyarlathotep | **Change Partners** | Over his head and out behind him, so the two of you have changed places | A double |
| Hastur | **Winding Sheet** | The longest reach. Cloth winds round them and flings them across the arena | A letter |
| Ithaqua | **Up With Me** | The quickest and the weakest. Throws them at the sky and goes after them, ready for an air string | Wind |
| Zeus | **Lightning Rod** | Held up on one arm until the sky finds them | Two charges |
| Poseidon | **Keelhaul** | Hooked from far off, dragged round behind him under the water, and up again | His water |
| Mars | **Wall of Spears** | Held up on the shield for the dead to reach | Two legionaries |
| Janus | **Shown the Door** | Kicked in at one door, out of another above it | Turns his face |
| Anubis | **Last Rites** | By the throat, at arm's length, while he looks at their heart | Makes their heart heavier |
| Sekhmet | **First Blood** | Leaps on them and does not stop | Heals her a little |

### Moves *(built)*

No two gods share a blow. Startup in frames.

| | Cthulhu | Nyarlathotep | Hastur | Ithaqua |
|---|---|---|---|---|
| Light string | 3 huge blows | 5 quick cuts, the 4th from behind | 3 lashes with a long reach | 3, the last one lifts and he follows |
| First Light | 12 | 5 | 9 | 6 |
| Heavy | 22, Lights do not stop it | 21, can be called off with Dash | 21, the longest reach in the game | 21, rushes in |
| Smite | Sends a wave along the floor | Calls every double | Leaves a Yellow Sign | Knocks furthest |
| Air string | 2, heavy | 3 | 2, long | 4 |
| Heavy in the air | Crashes down | Dive | Dive | Bounces back up off them |
| Dash | Sinks, comes up under you hitting | Gone, and there | Long and low | Fast. Two free in the air |
| Jumps | 2 | 2 | 2, and floats | 3 |

Health is 1000. A launch and full air string does 110 to 330. After about 2.3 seconds in one combo you burst free, with a second of safety.

### Two bars

| Bar | Used for | Comes back by |
|---|---|---|
| **Divinity** (0 to 100) | Dash 25 (Cthulhu 30), Blink 60, Miracles 30 to 50 | By itself, 5 s from empty |
| **Worship** (0 to 100) | Wrath | Hits, being hurt, parries, perfect dashes. **Never by itself** |

**What was simplified from the first draft:** Blink no longer has its own charges. The fourth Light no longer changes with the stick. Heavy after a hit is always the launcher. Worship looks at your last three moves instead of six. The camera stick is gone. You hit who you point at.

### Worship

- Every hit earns it, and one of your last three moves earns half. Being hurt earns it too, a little slower. *(Built)*
- The lanterns on the horizon take the colours of the gods in proportion to the Worship they hold. *(Built)*
- Later: extra for a kill in the air, for two gods at once, for throwing someone through a monument.

### Wrath, the ultimate

On screen it is the Super. A wind-up, one blow, and, if the blow lands, a cinematic, as in Mortal Kombat 11 and Injustice 2.

1. **Wind-up.** Everybody stands still for 26 frames while the camera leans in, so there is time to react. Then the god strikes, 16 to 20 frames in, each with a blow of their own.
2. **Miss or block.** Nothing more happens. It is open to punishment, and half the meter stays. A combo breaker does not work against it.
3. **Hit.** It takes one enemy into a cinematic of about four seconds. The fight stands still for everybody, online too. The damage falls blow by blow, less after a long combo, and a knockout waits for the last picture. Then both stand clear of each other, and the victim is safe for 55 frames.

It also ends a combo: it reaches further for somebody who is already being hit.

The rules are in `superb` and `RULES` in `src/sim/data.ts` and in `begin` and `film` in `sim.ts`. The pictures are in `client/film.ts`, one film a god, played by `client/cinema.ts`.

**Clash** *(later)*. Two Wraths within a second of each other lock together: three timed presses, and the better timing pushes through.

### Ascension *(later)*

- After 45 s, and about every 40 s after that, three **Sparks of Creation** fall in different places.
- Three Sparks turn you into your **True Form** for 12 s: half again as tall, +40% damage, light hits no longer interrupt you.
- A Smite, launcher or Miracle that hits a carrier knocks one Spark loose.
- Killing an Ascended god earns a full Worship bar.

## 5. Making four players work

| Problem | Our answer |
|---|---|
| Stuck in a combo forever because two people take turns | **Hitstun budget.** After about 2.2 s of being hit without a break, from any number of attackers, you burst free with a shockwave and 1 s of protection *(built)* |
| Three against one | Being hit by two different gods within 3 s refills your Divinity twice as fast *(later)* |
| The best player always wins | **Hubris.** The leader wears a crown everyone can see and is worth 2 Souls instead of 1 |
| Hiding while others fight | Nothing fills up passively. Sparks fall in the open, and the arena shrinks near the end |
| Knocked out early and bored | In the default mode you are reborn after 3 s, dropping from the sky with a landing attack |
| Third player steals the kill | A Soul goes to whoever dealt the most damage in the last 8 s. An assist earns Worship |
| Cannot tell who is who | Every god owns a colour **and** a shape language (lightning forks, wave curls, straight ranks). Ground rings are numbered |
| Hit stop freezes the whole screen constantly | Only the two gods involved freeze. The world stops only for a Wrath Omen |

### Camera

This is the most common complaint about the genre, so it gets its own rules.

- **Online:** your own camera behind your god, pulling back to keep your target and any god about to hit you in frame. Attacks from off screen show as an arrow at the screen edge in that god's colour.
- **Same screen, 2 to 4 players:** one shared camera, high and angled, that zooms to fit everyone *(built)*. Split screen for two if the shared one gets in the way. The arena edge holds the zoom inside a readable range.
- Big buildings between you and the camera fade out.

## 6. Modes

| Mode | Players | Rules |
|---|---|---|
| **Pantheon War** (default) | 2 to 4, free for all | 4 minutes. Most Souls wins. Rebirth after 3 s. Last minute is **Twilight**: the arena crumbles inward and Sparks fall faster |
| **Duel** | 2 | Best of 3 rounds, one life each. All damage x1.15 |
| **Alliance** | 2v2 | Each team shares 6 Souls. Using Wrath together with your partner merges them into a joint attack |
| **Practice** | 1 | Bots, or a dummy with frame information |

Bots can also fill empty places in any mode.

## 7. The gods

Roman gods are easy to turn into copies of Greek ones, so the Roman side leads with what was particularly Roman: **Janus**, who has no Greek counterpart, and **Mars**, who for Romans was a protector of the state and father of Romulus, more than the bloodthirsty Greek Ares.

### Test roster: the Great Old Ones *(built)*

Models from Elder Front, already rigged. They let us test the fight before any new art exists, and can stay as guest fighters.

| God | Plays like | The rule nobody else has | Computers* | Beginners** |
|---|---|---|---|---|
| **Cthulhu**, green. Easy | A wall that walks at you | **Dread.** Blows taken and landed fill it. Full, he wakes for 7 s: larger, and Lights do not stop him | 48% | 68% |
| **Nyarlathotep**, indigo and red. Middle | A liar who is never alone | **Doubles.** Each Miracle hides one, up to three. The next big blow calls it, and it strikes from another side | 48% | 41% |
| **Hastur**, yellow. Easy | Keeps you at arm's length | **The Name.** Each blow writes a letter over you. At the sixth it is spoken: a heavy blow, and every Sign goes off. Letters fade if he leaves you alone | 49% | 66% |
| **Ithaqua**, ice blue. Hard | Picks you up and does not come down | **Never Land.** Each blow in the air makes the next harder. At five, the slam brings ice up. Touching the ground loses it | 48% | 44% |

*Hard computers, every pairing of the ten gods, 50 duels each. **Both sides pressing at random, 180 duels a god. Neither says who is best in human hands.

Each rule shows on the body as well as beside the health bar: he grows, masks circle him, letters hang over the victim, wind winds round him. Miracles and Wraths are as before.

Not ready yet: **Shub-Niggurath** (her model has no arms to fight with, so she needs her own way of moving). **Tsathoggua, Rhan-Tegoth and Yog-Sothoth** are in the Cthulhu Wars project and could follow.

### Launch roster: six *(built, except the True Forms)*

Everything but the True Forms is in the game: models, blows, rules, dashes, Miracles, Wraths, entrances, win poses and lessons.

| | Zeus | Poseidon | Mars | Janus | Anubis | Sekhmet |
|---|---|---|---|---|---|---|
| Light string | 4, the third a thrust | 4, the first a long jab | 4, two of them spear lines | 4 quick, ends in a spin | 4 with the scales as a flail | 4, the fastest |
| First Light | 8 | 8 | 9 | 7 | 7 | 6 |
| Heavy | 22, sets off the charges | 21, sweeps all round | 22, a long line, the legion strikes too | 21, slides in | 21, wide, holds them longest | 21, leaps in |
| Dash | Lightning: passes through and leaves a charge | Surfs and lays water | Behind the shield: blocks from the front | In at one door, out behind you | Shadow: untouchable nearly all the way, but slow | A pounce: she can strike almost at once, and it is cheap |
| Wins, computers* | 49% | 48% | 51% | 52% | 55% | 52% |
| Wins, beginners** | 70% | 67% | 58% | 48% | 53% | 21% |

Each god has one **rule** nobody else has. Learning a god means learning that rule.

#### Zeus (Greek) · blue · range and burst
*He does not chase you. The sky does.*

**Look:** ageing rock god. Storm-cloud mane, bronze laurel worn as a visor over glowing eyes, long coat with one sleeve torn off. Swings a jagged thunderbolt as tall as he is, like a microphone stand.

- **Rule, Static:** light hits put a charge on enemies, up to three. A heavy sets them off, and the lightning jumps to anyone nearby. Better the more crowded it is.
- **Keraunos:** throws a bolt. Hold to aim.
- **Stormstep:** turns into lightning and strikes through a line.
- **Thunderhead:** leaves a cloud that keeps striking below it.
- **Wrath, Typhon's Grave:** in myth he buried Typhon beneath Mount Etna. He pins you with lightning, tears up the mountain and drops it on you.
- **True Form:** a body of storm cloud with lightning for bones.
- **Weakness:** slow to recover up close.

#### Poseidon (Greek) · sea green · area control
*Wherever he stands becomes the sea.*

**Look:** captain of every ship that ever sank. Rope dreadlocks, sailcloth coat, one arm grown over with coral. His trident is a ship's mast with an anchor for a head.

- **Rule, Tide:** his attacks leave water on the ground. On water he is faster and his moves are bigger.
- **Breaker:** a wall of water that carries people away.
- **Earthshaker:** trident into the ground, a fissure races out and launches.
- **Hippocampus:** rides a sea horse of water through everything.
- **Wrath, Drown the Plain:** the sea rises over the arena. Under the target a shadow grows, and a ketos, the sea monster of Greek myth, comes up jaws first.
- **True Form:** a tidal giant with a crown of coral and shipwrecks.
- **Weakness:** weak on dry ground, so chase him off his water.

#### Mars (Roman) · crimson · steady front line
*You are not fighting a man. You are fighting Rome.*

**Look:** the Roman helmet crest is a red mohawk. Segmented armour cut like a biker jacket. A shield as tall as he is, shaped like the sacred ancile with a bite out of each side.

- **Rule, Legion:** his hits summon ghost legionaries behind him, up to twelve. They strike with his heavies, and each can take one hit for him.
- **Pilum:** the whole legion throws spears.
- **Testudo:** shields lock. Walk forward through projectiles.
- **She-Wolf:** the wolf of Rome runs the target down and pins them.
- **Wrath, Mars Vigila:** "Mars, awake", the words said while a spear was shaken in the Regia in wartime. Sacred spears rain down, then the full legion marches across the arena.
- **True Form:** an iron colossus carrying a wall of standards.
- **Weakness:** slowest on his feet, and starts every life with no legion.

#### Janus (Roman) · violet · trickster
*Every door is his.*

**Look:** two-faced showman. Young face in front, old face behind, coat split down the middle into two opposite outfits. Fights with a key two metres long.

- **Rule, Two Faces:** each Miracle flips which face looks forward. **Beginning** makes attacks start faster. **Ending** makes the last hit land harder.
- **Gate:** places two linked doors. Anyone, and any projectile, can go through.
- **Turn the Key:** returns to where he was 3 s ago, with the health he has now.
- **Threshold:** slams a door in front of him. What hits it comes out of his other door.
- **Wrath, Gates of War:** the doors of his temple stood open in wartime and closed in peace. They open, and every blow dealt in the arena in the last 5 s happens again, aimed at his enemies.
- **True Form:** both bodies at once, back to back, one young and one old.
- **Weakness:** low damage unless his setup works. Enemies can use his doors.

#### Anubis (Egyptian) · black and gold · grappler
*He does not hate you. He is weighing you.*

**Look:** undertaker. Sharp obsidian jackal head, long tailored coat made of linen wrappings. Fights with a huge pair of scales, swung as a chain flail.

- **Rule, Weight of the Heart:** the more damage **you** deal, the heavier your heart gets, and the harder he hits you. Your heart shows glowing in your chest.
- **Linen:** wrappings shoot out and drag someone in.
- **Seal the Tomb:** a sarcophagus closes on a nearby enemy. It goes through Aegis.
- **Walk Between:** sinks into shadow and rises behind his target.
- **Wrath, The Weighing:** giant scales rise. Your heart on one side, the feather of Maat on the other. The heavier your heart, the worse it is. Then Ammit, the devourer, takes what is left.
- **True Form:** a towering black jackal of the necropolis.
- **Weakness:** few ranged options. Fight him with distance and patience.

#### Sekhmet (Egyptian) · sun orange · rushdown
*Once she starts, she cannot stop.*

**Look:** lioness-headed punk brawler. Wild mane, taped fists, claw gauntlets, a jagged sun disc spinning behind her back like a saw blade.

- **Rule, Bloodlust:** every hit makes her faster and stronger. At full she can no longer parry and burns her own health until she kills or drinks.
- **Pounce:** leaps and rakes. Can bounce between two enemies.
- **Seven Arrows:** arrows of plague that tick damage.
- **Red Beer:** the gods stopped her slaughter by flooding the land with beer dyed red to look like blood. She drinks: Bloodlust resets, she heals, and the spill makes others stumble.
- **Wrath, Eye of Ra:** the sun comes down behind her and she becomes a burning lioness that charges across the arena three times.
- **True Form:** lioness of white-hot sun.
- **Weakness:** bait her past the edge and she beats herself.

### Second wave: six

| God | Idea |
|---|---|
| **Hades** (Greek) | Helm of invisibility, bident, Cerberus. The dead he beats fight for him |
| **Athena** (Greek) | Best parry in the game. Her shield bears Medusa's head and turns attackers to stone |
| **Vulcan** (Roman) | Builds forges, traps and automata. Volcano Wrath |
| **Bellona** (Roman) | Four-horse chariot, torch and whip. Hit and run |
| **Ra** (Egyptian) | Fights from the sun barque. Grows stronger as the match goes on, like the day |
| **Set** (Egyptian) | Sandstorms that hide him. Steals Miracles |

## 8. Arenas

**Built so far:** The Fettered Hand, The Yellow Field, The Gilded Lie, The Sleepless Ice and The Drowned Temple. All are the same 15-unit circle, picked in the menu. The places below are still ideas.

A god is 2 units tall in the engine and stands for 50 m. The fighting area is about 32 units across. Real sizes keep the scale honest:

| Landmark | Real height | Next to a god |
|---|---|---|
| Parthenon | 13.7 m | knee high |
| Colosseum | 48 m | almost head height |
| Great Pyramid | 146.6 m originally | three times as tall |

Every arena changes twice during a match, about 75 s and 150 s in. Landmarks break in stages, can be used to slam people into, and drop chunks you can throw.

1. **Giza → the Duat.** Sunset over the pyramids. Then night falls and the sand drains away. Finally you fight on Ra's barque crossing the underworld while the serpent Apep strikes from the dark. *Built first: simple shapes, instant sense of scale.*
2. **Rome.** The Colosseum and the Tiber in torchlight. Then it floods, with tiny warships fighting between your feet. (Ancient writers describe naval battles in the Colosseum. Historians still argue about how it was done.) Finally Rome burns.
3. **Olympus.** Marble terraces above the clouds. Then the storm breaks the terraces into floating islands. Finally the summit splits and Tartarus shows below.

## 9. Making it feel insane

"Insane effects" and "I can see what is happening" fight each other, especially with four players. The answer is contrast: small hits stay small, so that big ones can be enormous.

### Weight

Every attack has one number from 0 to 1. That number drives everything about the hit together, so nothing feels out of proportion.

| | Light (0.2) | Heavy (0.5) | Miracle (0.7) | Wrath (1.0) |
|---|---|---|---|---|
| Hit stop | 0.05 s | 0.07 s | 0.09 s | 0.11 s, plus Omen |
| Camera | nothing | small nudge | shake | shake, pull back, sky change |
| Ground | dust | cracks | crater | the arena changes |
| Air | sparks | shock ripple | ripple bends the picture | clouds split open |
| Mortals | torches flicker | nearest rows duck | rows fall over | the whole crowd goes dark, then roars |
| Sound | tap and cloth | slam | slam and low tail | silence, then everything |

### Signature details

- **Gods crack, they do not bleed.** Damage opens glowing gold cracks across the body, so you can read someone's health by looking at them. Greek gods bleed ichor instead of blood, and this is our version of it.
- **Every effect goes gather, blow, aftermath**, and the parts end at different times.
- **Darkness makes light.** Before a big flash the scene dims.
- **Launches cross the map.** You get thrown through a pyramid, and the hole stays there.
- **Rebirth.** You come back as a meteor.
- **Every god has a theme.** Heavy guitars, plus one instrument from their own world: Zeus with choir and low brass, Mars with war drums and cornu, Anubis with sistrum and breath. In a match, the theme of whoever is **leading** plays.
- **Sound effects** are recorded, never generated.
- **Settings:** shake, flash and effect density can each be turned down. Reduced motion is respected.

### Animation

Recorded human motion worn over hand-made poses, cut to the game's own timing. Who each god was studied from, and how weapons and arms are kept out of bodies, is in `ANIMATION.md`. Two things meet here.

**From Cthulhu Wars:** a wind-up that looks unlike the blow, a held pose after it, planted feet, hair and cloth that trail.

**From Guilty Gear:** attacks are shown as a series of strong held poses instead of smooth motion. Each pose stays for 2 to 4 frames, with one stretched smear on the way into the hit. Limbs and weapons are scaled up in the poses that need it, so a fist can be twice its size on the frame that lands.

- Moving around, the camera, effects and the game itself always run at a smooth 60. Only the body poses step.
- Hair and cloth step along with the body, or the illusion breaks.
- Cthulhu Wars attacks last 2 to 3 s. Here a player is waiting on the button, so light attacks take about 0.35 s and Smites about 0.9 s. Long theatrical timing is kept for Wraths.
- Guilty Gear has a mostly fixed camera and ours turns freely, so poses have to read from every side. We compare stepped and smooth versions on Zeus before committing.

## 10. Technology

| Part | Choice | Why |
|---|---|---|
| Runs on | Browser, Three.js, TypeScript | Friends join by link with nothing to install. The effects, lens and character code from Cthulhu Wars can be reused. I can film it and check it here |
| Simulation | Own code, fixed 60 steps a second, separate from graphics | Needed for good netcode, and it can be tested without a screen |
| Collision | Simple capsules, circles and a ground height map | Enough for a fighter, small and quick to rewind |
| Netcode | **Rollback**, peer to peer over WebRTC | Your own buttons respond at once. Delay-based netcode slows your inputs to wait for others |
| Debris, crowd, cloth | Visual only, each computer does its own | Never needs to match between players |

**How rollback works:** every player's computer runs the same simulation, guesses what others are pressing, and when a guess was wrong it rewinds a few steps and replays. This only works if every computer gets *exactly* the same result, so:

- No `Math.random` and no `Math.sin` or `Math.cos` inside the simulation. Browsers may give slightly different answers. We ship our own versions.
- A test runs the same recorded match twice and compares fingerprints of every step. A second test does it in different browsers. Both exist from the first week.
- Start with 2 frames of input delay and up to 8 frames of rewind.

**Risks, most serious first**

1. **Four-player rollback over home internet.** Four players need six connections, and one bad one affects everybody. Test with real friends early. Fallback: one player hosts and the rest connect to them.
2. **Some home networks block direct connections** and need a relay server. This is the one part that may cost a little money each month.
3. **Frame rate with four gods and full effects.** Target is 60 on an ordinary laptop with a budget of 40,000 triangles per god and automatic effect reduction. Unproven until tested on real machines.
4. **Matching Guilty Gear's polish.** Their talk mentions about two months of modelling and two more of animation per character, by specialists. AI-generated models have uneven surfaces, which this style shows up as blotchy shadows. We clean them, and we aim for the attitude and the punch, not a perfect copy. Zeus is the test.
5. **Readability in a four-way fight.** Judged from footage at the real game camera, never up close.

## 11. Build order

Each step ends with something you can play, and a question to answer before going on. **If the fight is not fun, effects will not save it.**

| Step | What gets built | Move on when |
|---|---|---|
| **1. First fight** *(built, needs people)* | Ten gods that each play differently. Entrances, win poses, a finishing shot, a lesson for each god in Practice, prompts in the fight, one tip after it. Movement, Light, Heavy, Smite, launcher, air string, dash, Blink, Aegis, Miracles, Wraths, computer opponents at three levels, Duel, War and Practice. Up to four on one machine with gamepads | You keep saying "one more" |
| **2. Four players properly** *(War mode works; the rest is to do)* | Hubris, Sparks and Ascension, Twilight, Alliance | Being ganged up on feels exciting instead of unfair |
| **3. Online** | Rollback, room links. The simulation already repeats exactly, which this needs | A match with a friend in another house feels like the same room |
| **4. The slice** *(gods built, Giza to do)* | **Zeus and Anubis** and the **Giza** arena, finished: models, animation, effects, Wraths, sound | Someone who has never seen it says "what the hell" |
| **5. Launch roster** *(gods built, arenas to do)* | Poseidon, Mars, Janus, Sekhmet, then Rome and Olympus | Nobody agrees on who the best god is |
| **6. Second wave** | Six more gods, joint Wraths | |


## 12. Left out on purpose

- **Story mode.** The game is for playing with friends.
- **A block with no cost, or one that only works facing the enemy.** The first makes hiding the best plan, the second is hard to read with four on the screen. Ours is above, in section 4.
- **Accounts, ranks, unlocks.** Every god is available from the start.
- **Items and weapons lying around.** Sparks and throwable rubble do that job with less clutter.
- **Phones.** Too many buttons, too little graphics power.

**A note on the name:** "Battle of Gods" is also a Dragon Ball Z film. Fine for playing with friends. Worth checking properly if you ever sell the game.

## 13. Sources

**Developers and manuals**
- [Power Stone, 1999 producer interview (translated)](https://shmuplations.com/powerstone/)
- [Hinokami Chronicles online manual, battle system](https://demonslayer-hinokami.sega.com/manual/uk/battle.html)
- [Bleach: Rebirth of Souls starter guide, Bandai Namco](https://en.bandainamcoent.eu/bleach/news/bleach-rebirth-of-souls-starter-guide) and [battle system overview, Automaton](https://automaton-media.com/en/news/bleach-rebirth-of-souls-reveals-battle-and-hp-system-mechanics-for-last-minute-match-reversals/)
- [Sakurai on hitstop](https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/) and [on designing Smash for four](https://sourcegaming.info/2016/04/09/sakurai-on-balance/) (fan translations)
- [Rapier physics: why Math.sin breaks determinism](https://rapier.rs/docs/user_guides/javascript/determinism)

**Guilty Gear**
- [GDC 2015 talk by Junya Motomura on the art of Guilty Gear Xrd](https://gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The), read through [this summary](https://videohighlight.com/v/yhGjCzxJV3E)
- [Ishiwatari interview: design before music](https://noisypixel.net/guilty-gear-strive-daisuke-ishiwatari-takeshi-yamanaka-interview/)
- Design notes on [I-No](https://en.wikipedia.org/wiki/I-No), [Baiken](https://en.wikipedia.org/wiki/Baiken), [Faust](https://en.wikipedia.org/wiki/Faust_(Guilty_Gear)), [Bridget](https://en.wikipedia.org/wiki/Bridget_(Guilty_Gear))

**Mechanics references**
- Smash: [1v1 multiplier](https://www.ssbwiki.com/1v1_multiplier), [stale moves](https://ssbwiki.com/Stale), [Final Smash meter](https://www.ssbwiki.com/FS_Meter), [hitlag](https://www.ssbwiki.com/Hitlag)
- Storm 4: [battle guide, Player.One](https://www.player.one/naruto-shippuden-ultimate-ninja-storm-4-battle-guide-secret-techniques-substitution-511035), [review, Push Square](https://www.pushsquare.com/reviews/ps4/naruto_shippuden_ultimate_ninja_storm_4)
- [Netcode, Wikipedia](https://en.wikipedia.org/wiki/Netcode)

**Reviews**
- Bleach: [CGMagazine](https://www.cgmagonline.com/review/game/bleach-rebirth-of-souls-ps5/), [Digitally Downloaded](https://digitallydownloaded.net/?p=68383)
- Demon Slayer: [Gamepressure](https://www.gamepressure.com/editorials/reviews/demon-slayer-kimetsu-no-yaiba-the-hinokami-chronicles-2-review-mo/z2792), [OpenCritic](https://opencritic.com/game/19013/view), [TechRaptor on the first game](https://techraptor.net/gaming/reviews/demon-slayer-kimetsu-no-yaiba-hinokami-chronicles-review)
- Sparking! Zero: [Inverse](https://www.inverse.com/gaming/dragon-ball-sparking-zero-review), [GamingTrend](https://gamingtrend.com/feature/reviews/dragon-ball-sparking-zero-review-when-limits-push-back/)
- Cursed Clash: [OpenCritic](https://opencritic.com/game/16234/jujutsu-kaisen-cursed-clash), [Push Square](https://www.pushsquare.com/reviews/ps5/jujutsu-kaisen-cursed-clash), [Game8](https://game8.co/articles/reviews/jujutsu-kaisen-cursed-clash-review), [Couch Soup](https://couchsoup.com/anime/jujutsu-kaisen-cursed-clash-review-its-not-great-but-its-a-bit-of-fun/)
- [Power Stone 2, Wikipedia](https://en.wikipedia.org/wiki/Power_Stone_2)

**Myth and places**
- [Typhon](https://en.wikipedia.org/wiki/Typhon), [Sekhmet](https://en.wikipedia.org/wiki/Sekhmet), [Anubis](https://en.wikipedia.org/wiki/Anubis), [Set](https://en.wikipedia.org/wiki/Set_(deity)), [Janus](https://en.wikipedia.org/wiki/Janus), [Mars](https://en.wikipedia.org/wiki/Mars_(mythology)), [Mars and Ares compared](https://greekreporter.com/2025/08/18/ares-mars-greek-roman-gods-war/), [Bellona](https://en.wikipedia.org/wiki/Bellona_(goddess)), [Ichor](https://en.wikipedia.org/wiki/Ichor)
- [Colosseum](https://en.wikipedia.org/wiki/Colosseum), [Naumachia](https://en.wikipedia.org/wiki/Naumachia), [Parthenon](https://en.wikipedia.org/wiki/Parthenon), [Great Pyramid](https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza)
