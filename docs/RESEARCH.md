# What makes these games work, and what ours is missing

Second round of research, December 2026. The first round is in [GAME_DESIGN.md, section 2](GAME_DESIGN.md#2-what-the-research-says) and is not repeated here.

**The question changed.** The people who will play this are your friends, and for most of them it is their **first fighting game**. So this looks at two things: what makes a beginner feel powerful in the first five minutes, and what keeps the game interesting after that.

**How far to trust this.** I read about these games, I did not play them. Points marked † come from search excerpts, because the full page would not open. The numbers about our own game come from scripted players, not people (`npm run beginner`). They show what the rules do. They cannot show whether it is fun.

> **Built since this was written:** Package A, and 1 to 3 of Package B. What follows describes the game *before* that, and is kept as the reason for the changes. Measured the same way:
>
> | | Before | Now |
> |---|---|---|
> | Only pressing Light, against a Normal computer | wins 92% | wins 43% |
> | Only pressing Heavy, against a Normal computer | wins 0% | wins 38% |
> | Pressing at random, first Wrath ready | 38 s | 22 s |
> | Wraths each in a match | 0.6 | 1.2 |
> | Raising Aegis 15 frames after a Heavy begins | too late | works against all four |
> | Random against random, longest helpless stretch | 4.1 s | 5.1 s |
>
> Since block and grab went in: only Light wins 55% against Normal, only Heavy 32%, random against random is helpless for 5.0 s at worst. Somebody who only blocks wins 0% against Normal, and somebody who only grabs wins 0%.
>
> The helpless line got worse and needs watching. Only holding Smite still wins 2%. Still missing: Sparks and Ascension, an arena that takes part, and playing from separate homes.

## The short answer

Our controls are already simple enough. Someone pressing random buttons gets something for it. What we lack is everything around that:

1. **The gods fight too much alike.** All four share 11 of their 15 moves, with only speed, reach and force changed. This is the most common complaint about the whole genre.
2. **The big moment comes too late, or never.** The first Wrath is ready after about 38 seconds, in a match that lasts about 57.
3. **There is no show around the fight.** Gods do not arrive, do not pose when they win, do not speak, and the final blow is only slow motion.
4. **Nothing teaches you.** There is a list of buttons on the menu, and nothing explains why you just got hit.
5. **"Hard to master" is not true yet.** Pressing only Light wins 40% of matches against our Hard computer. The parry is too fast to use on reaction.

## 1. What other games do

### For beginners

| Game | What it does | What we take from it |
|---|---|---|
| **Guilty Gear Strive** | One critic argues it is easy "not so much by making things simple as it does by making them clear". A big hit slows the victim while you keep moving, a "clear sign" to go in. A very simple string does "respectable" damage. Every beginner system has a second use for experts | Clear beats simple. The game should show you when it is your turn |
| **Dragon Ball FighterZ** | Super Dash flies you straight at the opponent. Light alone gives a good-looking combo. Both can be punished † | One button that gets you into the fight, with an answer to it |
| **Marvel Tokon** | Goal: "even a five-year-old would be able to sit down, just press buttons". You start with two characters and gain more. The director: "Complex controls are not equivalent to difficulty in the game" | Difficulty should come from choices, never from fingers |
| **Smash Bros.** | Sakurai: random buttons should make something amazing happen †. He tunes for players in the middle, not for experts | Mashing is a valid way to play your first evening |
| **DNF Duel** | Supers and specials on one button. Even complicated characters look great at once † | We already do this |
| **Street Fighter 6** | Modern controls: one-button specials, throw and auto combos †. One mode lets the computer pick the move for you † | We already have the first. We do not need the second |
| **Granblue Versus: Rising** | A silly party mode beside the serious one, meant as "stress relief" † | War should be the mode for a mixed group |
| **Sparking! Zero** | Meant to be easy, then an early story boss beat so many people that they asked for a patch. The publisher answered "Lower Difficulty and Retry" † | The first opponent must be beatable |

### For the arena

| Game | What works | What goes wrong | What we take from it |
|---|---|---|---|
| **Gundam Extreme Vs** | Players often name it as the arena fighter with real depth †. Four main buttons. The depth is in **movement**: a boost dash cancels almost anything, but emptying the bar leaves you stuck when you land | Overwhelming at first † | Moving well should be a skill in itself |
| **The Strongest Battlegrounds** (Roblox) | Among the most played fighting games on Roblox. Hold one button for four hits, then four skills. A full bar **swaps your whole set for four stronger moves** | Free-for-alls suffer from teaming up and kill stealing | Being powered up should last a while, not just be one big attack |
| **Naruto Storm 4** | Awakening opens when you have **lost** health † | | The losing player gets the exciting tool |
| **Power Stone 2** | Four players, objects to throw, arenas that change around you † | Camera trouble † | Weaker players can win through the arena |
| **Hunter x Hunter: Nen x Impact** | Combos flow easily † | Oversimplified, few characters, little to do † | Simple controls do not save a thin game |
| **My Hero Academia: All's Justice** | A strong roster and voices † | Automatic combos make it "quite button-mashy", and it gets better when they are switched off † | Never let the automatic option be the best one |
| **Hinokami Chronicles 2** | Smooth, accessible, good-looking † | "Rarely surprises" † | Looks alone run out |
| **Dissidia NT** | Exciting in groups of three † | Confusing screen and systems, unfriendly to newcomers † | Show less on screen |

**The warning from 2026:** Riot is ending development of 2XKO this month. In their words, the most dedicated tag fans "loved 2XKO, but most other fighting game players struggled to find reasons to stick with the game" †. Getting people to try it was not the problem.

### Helping the weaker player without insulting them

A 2024 study built a competitive game with seven ways to help whoever is behind †:

- Holding the leader back was called unfair by some players. A forced handbrake scored poorly for both fairness and fun.
- Help felt fair when it was an **opportunity you still had to use**, not a free boost.
- Help that switches on right at the end makes the result feel unearned.

A design writer adds that beginners "feel deflated when feeling they only won cause of a handicap". The makers of Ultimate Chicken Horse let the stronger player **choose** a handicap for themselves.

This speaks for Sparks and for a Wrath that charges when you are hurt. It is a mild warning about our Hubris crown: making the leader worth more is fine, making the leader weaker is not.

## 2. How our game does

I wrote scripted beginners and had each play 60 duels. "Random" wanders towards the opponent and presses about four random buttons a second. With 60 matches, differences under about 12 points mean little.

### What beginners can do

| Player | against Random | against Easy | against Normal | against Hard |
|---|---|---|---|---|
| **Random** buttons | 55% | 100% | 65% | 25% |
| Only **Light** | 75% | 100% | 92% | 40% |
| Only **Heavy** | 0% | | 3% | |
| Only **Smite** | 0% | | 0% | |
| Only **Miracles** | 0% | | 3% | |

- **Good:** a beginner beats Easy every time and has a real chance against Normal.
- **Bad:** Light is far too good compared with the big moves. A new player who loves the big hits, which are the ones that look best, loses every match.
- **Bad:** Miracles are the coolest thing we have. Someone who presses only those is refused about 40 times a match for lack of Divinity.

### What a match feels like

| | Random against Random | Hard against Hard |
|---|---|---|
| Length of a match | 57 s | 61 s |
| Time spent unable to act | 32% | 30% |
| Longest stretch unable to act | 4.1 s | 4.0 s |
| First Wrath ready | 38 s | 35 s |
| Wraths each player gets off in a match | 0.6 | 0.9 |
| First to drop below half health still wins the round | 20% | 26% |

- **A third of the match is spent being hit.** The usual stretch is under a second, which is fine. Four seconds is long for someone who does not know that Dash gets them out.
- **Falling behind mostly means losing.** One round in five is turned around.
- **War is kinder.** With one Hard computer and three Random players, the strong one wins 9 of 12 but the others still take 6 to 7 souls each. Everyone gets kills. A mixed group should start there.

### The parry

A script that taps Aegis on the first frame of a blow beats the Light player 100% of the time. The same script reacting a quarter of a second later, about as fast as a person, wins **0%** and parries almost nothing. Light lands after 7 frames and Heavy after 14. A person needs about 15 just to react.

So today the parry is a guess against everything quick, and Smite, the one slow attack you could react to, breaks it. That leaves only the slower Miracles. The design doc called it a timing skill. It is not, yet.

### What is missing

| What makes these games work | Ours |
|---|---|
| Simple buttons, no commands | **Yes** |
| Big, readable hits | **Yes** in film. Not yet felt by a person |
| A way out of combos | **Yes**, Blink and the burst. Nothing tells you about it |
| Every character fights differently | **Partly.** Different Miracles and Wraths. Same blows, same rhythm, and no rule of their own |
| A power-up state | **No.** Ascension is designed, not built |
| Hope when you are losing | **No** |
| Entrances, win poses, voices, a finishing shot | **No** |
| Learning by playing | **No.** A list of buttons |
| Knowing why you lost | **No** |
| Arena that takes part | **No.** Only walls you bounce off |
| Movement as a skill | **Partly.** Dash and double jump, no cancels |
| Something for a mixed group | **Partly.** War works, but one strong player wins most of it |
| Playing from separate homes | **No** |

## 3. What to build, in order

### Package A: The first night *(recommended next)*

Everything here is for the first hour with friends who have never played.

| | What | Why | Size |
|---|---|---|---|
| 1 | **A one-minute first fight.** No text pages. A weak opponent, one instruction at a time, and the next comes when you have done it: four Lights, launch and follow, get out of a combo, Wrath | Nothing teaches you | Medium |
| 2 | **Prompts in the fight.** "Dash: get out" while being hit, a large "WRATH" when it is ready. Each disappears for good once you have used it a few times | Those who most need Blink do not know it exists | Small |
| 3 | **Being hurt also fills Worship.** The gods are watched when they suffer too | Hope when losing, and more big moments. Tested below | Small |
| 4 | **The show.** An entrance for each god, a win pose, and a finishing shot for the blow that ends the match. Animated by hand. Any voice or roar is a recording | Beginners come for the characters | Large |
| 5 | **Big moves worth pressing.** Faster approach on Heavy, a Smite that shrugs off one Light while charging | Light alone should not beat everything | Small, needs care |
| 6 | **After the match, one sentence.** "Hastur hit you with The Yellow Sign 6 times. Jump over it." | Knowing why you lost | Medium |

**I tried number 3 on a copy of the game.** Every point of damage taken gave 0.08 Worship:

| Random against Random | Now | With it |
|---|---|---|
| First Wrath ready | 38 s | 18 s |
| Wraths each player gets off in a match | 0.6 | 1.5 |
| First below half health still wins the round | 20% | 32% |

Between two Hard computers the same turnaround went from 26% to 32%, so skill still decides. The catch: Ithaqua became too strong, winning 63 to 88% of his matches, so the Wraths need new numbers. The change is **not** in the game.

### Package B: Hard to master

| | What | Why | Size |
|---|---|---|---|
| 1 | **One rule for each god**, and their own Light string | The biggest weakness of the genre, and ours. Ideas below | Large |
| 2 | **A parry you can really time.** Longer wind-up on Heavy with a clear glint, about 22 frames | Turns a guess into a skill | Small |
| 3 | **Dash out of your own blow that landed**, for Divinity | Movement as the place where skill lives, as in Gundam. Beginners never need to know | Medium |
| 4 | **Sparks and Ascension** | The power-up state everybody fights over. Also the best help for the weakest player, because it must be earned | Large |

Rules to try on the gods we have:

- **Cthulhu, Dread:** the closer you stay, the darker your screen edge gets. At full Dread his next Heavy cannot be interrupted.
- **Nyarlathotep, Masks:** after each Miracle his next blow comes from the opposite side.
- **Hastur, the Name:** his hits write his name over you, letter by letter. When it is finished, every Sign on the ground goes off at once.
- **Ithaqua, Never Land:** each hit in the air makes the next one stronger until his feet touch the ground.

### Package C: Playing apart

Online play. It is needed only if your friends will not be in the same room.

### Not worth doing

- **A mode where the computer fights for you.** Our controls are already simpler than that.
- **Longer combos.** Nobody is asking for them, and they mean more time unable to act for the other player.
- **Hidden help for the weaker player.** If they find out, the win is worth nothing. A handicap you can see and choose is fine.

## 4. What to watch for when people play

Better than any of my numbers. Sit beside someone new and say nothing.

1. How long until they laugh or shout?
2. Do they ever press Dash while being hit?
3. Do they use a Wrath in their first match?
4. Which god do they pick the second time, and why?
5. When they lose, can they say what beat them?
6. Do they ask for another match?

## 5. Sources

**Read in full**
- [What does Guilty Gear Strive do right?](https://gamesoftrobo.substack.com/p/what-does-guilty-gear-strive-do-right)
- Marvel Tokon interviews: [Geek Culture](https://geekculture.co/marvel-tokon-fighting-souls-interview/), [Player2](https://www.player2.net.au/2026/09/bringing-tokon-fighting-souls-to-life-an-interview-with-takeshi-yamanaka-and-kazuto-sekine/)
- [Sakurai on balance, Game Developer](https://www.gamedeveloper.com/design/the-secrets-of-i-smash-bros-i-play-balance-from-masahiro-sakurai)
- [Anime and arena fighters, Unwinnable](https://unwinnable.com/2025/01/08/anime-and-arena-fighters-an-unbeatable-combo/)
- [Gundam Maxi Boost ON beginner's guide](https://toomuchgaming.net/blog-news/gundam-maxiboost-on-beginners-guide)
- [The Strongest Battlegrounds, RoWatcher](https://rowatcher.com/news/the-strongest-battlegrounds-how-one-punch-man-sparked-roblox-s-anime-fighter-revolution) (its dates do not add up, so take it lightly)
- [Fighting game difficulty and casual players, Game Developer](https://www.gamedeveloper.com/design/thoughts-on-fighting-game-difficulty-and-casual)
- [Ultimate Chicken Horse: choosing your own handicap](https://www.cleverendeavourgames.com/blog/2016/8/25/self-skill-balancing-with-our-new-handicap-feature)

**Search excerpts only (†)**
- [The Trick is to Stay Behind?, CHI 2024](https://dl.acm.org/doi/10.1145/3613904.3642441), the study on helping players who are behind
- Smash and random buttons: [Iwata Asks](https://iwataasks.nintendo.com/interviews/wii/ssbb/3/2)
- FighterZ: [PCGamesN](https://www.pcgamesn.com/dragon-ball-fighterz/dragon-ball-fighterz-combat-gameplay). DNF Duel: [Push Square](https://www.pushsquare.com/reviews/ps5/dnf-duel)
- Street Fighter 6: [Dynamic controls, VGC](https://www.videogameschronicle.com/news/street-fighter-6-has-a-button-mashing-control-scheme-that-lets-ai-perform-moves/), [review with the Modern controls](https://marcelvaloir.substack.com/p/quarterly-reviews-street-fighter)
- Granblue: [Gematsu interview](https://www.gematsu.com/2023/08/granblue-fantasy-relink-and-versus-rising-interview-with-tetsuya-fukuhara-and-yasuyuki-kaji)
- Sparking! Zero difficulty: [GamesRadar](https://gamesradar.com/games/fighting/dragon-ball-sparking-zero-publisher-says-just-lower-difficulty-and-retry-to-fighting-fans-getting-demolished-by-great-ape-vegeta-but-players-say-thats-absolutely-not-an-option)
- Gundam: [ResetEra thread](https://www.resetera.com/threads/unpopular-opinion-i-like-3d-anime-arena-fighting-games-more-than-traditional-fighting-games.920343/), [TechRaptor](https://techraptor.net/gaming/reviews/mobile-suit-gundam-extreme-vs-maxi-boost-on)
- Battlegrounds controls: [Sportskeeda](https://sportskeeda.com/roblox-news/the-strongest-battlegrounds-a-beginner-s-guide). Storm 4 awakenings: [Gameranx](https://gameranx.com/updates/id/36413/article/naruto-shippuden-ultimate-ninja-storm-4-every-awakening-in-the-game/)
- Power Stone 2: [GameRevolution](https://www.gamerevolution.com/review/340259-power-stone-2-review)
- Nen x Impact: [GamingTrend](https://gamingtrend.com/reviews/hunter-x-hunter-nen-x-impact-review-thriving-in-the-food-chain), [Push Square](https://www.pushsquare.com/reviews/ps5/hunter-x-hunter-nen-x-impact)
- All's Justice: [Video Chums](https://videochums.com/review/my-hero-academia-alls-justice). Hinokami 2: [reviews collected here](https://www.pushsquare.com/reviews/ps5/demon-slayer-kimetsu-no-yaiba-the-hinokami-chronicles-2)
- Dissidia NT: [Digital Trends](https://www.digitaltrends.com/gaming/dissidia-final-fantasy-review/)
- 2XKO: [Engadget](https://www.engadget.com/2241224/riot-is-ending-active-development-of-2xko-in-december/), [Kotaku](https://kotaku.com/riot-will-end-active-development-on-2xko-at-the-end-of-the-year-2000726270)
