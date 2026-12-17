# Des of All Trades playtest

[Play this edition](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=23) · [Rules](lineup.md) · [Earlier editions](design/lineup/previous-playtests.md) · [Dinner trials](DINNER-TEST.md) · [Chef counts](CHEF-TEST.md)

## v23 · Spreadsheet rewards each correct guess

We played 1,728 seeded games with unlimited hands across three table sizes. Each size had 576 deals with a mix of Balanced, Rush, Attack and Engine bots. All 100 directed scenarios passed. The game records the hand sizes together before resolving any steals. A matched rival with no teammate offers no target. Defender can stop one attempt without affecting later rivals.

| Players | Mean turns | Audits | At least one right | All right | Steals after blocks | Scoring-only finish |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 12.99 | 300 | 68.00% | 68.00% | 116 | 0 of 576 |
| 4 | 30.58 | 858 | 78.79% | 29.60% | 894 | 1 of 576 |
| 6 | 46.31 | 1,453 | 82.45% | 13.56% | 2,240 | 455 of 576 |

**Try four players first.** In 422 of the 858 Audits the player got some counts right and missed others. Those plays now generate real choices. Of 1,392 correct guesses, six found an empty team and 492 were blocked. In duels, the opening seat earned 55.56% of win credit. Rotate the starter.

At six seats the closing phase now appears in 79% of games, up from about 57% in the earlier large sample. It adds an average of 2.56 scoring-only turns when triggered. Watch whether that ending feels abrupt after a late steal. This edition also changes how bots value Spreadsheet, so the difference cannot be attributed solely to the rule.

Reproduce with `node lineup-size.mjs 576 2,4,6 unlimited mixed` and `node --test lineup-scenarios.mjs`.

## v22 · Historical results with all-or-nothing Audit

**Try four players first.** On fresh deals the four-player games averaged 29 turns. In 576 games the draw pile always lasted to the end, and no bot style earned more than 27.14% win credit per seat. Alternate the starter in a duel. At six players, explain the closing rule before starting.

Pickle and Skipper are the new names for Pickleball and Curling. The powers remain Rally and Takeout. The older reports retain the names used during those tests.

### What changed with the number of players?

Each column covers 576 fresh games with unlimited hands. Two, four and six seats mixed Balanced, Rush, Attack and Engine bots. Three and five seats used all Balanced bots. Different policies can affect comparisons across table sizes. A turn includes any extra Disney play.

| Measure | 2 | 3 | 4 | 5 | 6 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mean turns | 13.24 | 20.86 | 29.10 | 37.78 | 44.09 |
| Turns by which 95% finished | 18 | 27 | 38 | 48 | 50 |
| Mean winning stars | 17.58 | 18.15 | 18.60 | 18.45 | 18.38 |
| Games with a stack of 2+ Chefs | 56.42% | 79.34% | 86.63% | 94.27% | 96.70% |
| Defender blocks per game | 1.01 | 1.72 | 2.28 | 3.02 | 3.37 |
| Perfect Audits / attempts | 205 / 295 | 279 / 588 | 249 / 826 | 277 / 1,209 | 216 / 1,413 |
| Perfect Audit rate | 69.49% | 47.45% | 30.15% | 22.91% | 15.29% |
| Successful Audit thefts | 118 | 328 | 447 | 631 | 647 |
| Games that emptied the draw pile | 0 | 0 | 0 | 56 | 361 |
| Games needing the closing phase | 0 | 0 | 0 | 46 | 333 |
| Tied finishes | 11.63% | 14.58% | 17.88% | 21.35% | 18.92% |

An Audit theft counts one target after blocks. A stolen stack may move several physical cards. At six seats, perfect Audits were rare, yet those 216 hits took 647 teammates across the table. Ask players whether remembering five hand sizes feels worth that payoff. The 333 six-player games that needed the closing phase averaged 1.95 extra turns. The 46 five-player games that needed it averaged 1.39.

### Did one strategy dominate?

Win credit splits evenly among tied winners. Rates below divide a style’s credit by the number of seats it occupied. At two seats, the test rotates all pairings. At six, it rotates which two styles appear twice. Only the four-player rows have one seat per style in every game.

| Seats and deal set | Balanced | Rush | Attack | Engine |
| --- | ---: | ---: | ---: | ---: |
| 2 · original | 54.69% | 39.58% | 50.35% | 55.38% |
| 2 · fresh | 48.44% | 47.74% | 51.74% | 52.08% |
| 4 · original | 27.66% | 24.10% | 24.88% | 23.35% |
| 4 · fresh | 25.17% | 23.23% | 24.45% | 27.14% |
| 6 · original | 17.38% | 16.72% | 16.71% | 15.85% |
| 6 · fresh | 16.20% | 16.16% | 17.11% | 17.20% |

**No strategy led consistently.** Engine moved from last to first at both four and six seats. Rush earned the least credit in both duel samples, but its rate rose by 8.16 percentage points on fresh deals. The larger concern in duels is turn order. Identical Balanced bots split win credit **56.64% to 43.36%** in favor of the starter across 3,456 replayed duels. Try a pair of games with each player opening once.

### Reproduce these checks

The v22 check ran **8,064 games**. Of those, **2,880 used fresh seeds**. Replaying the earlier 1,728 mixed games and 3,456 Balanced duels reproduced the published results. Those 5,184 runs check reproducibility and add no new deals. The simulator hides other hands from each bot, checks legal choices, full teams, winners and all 72 cards, and tests a forced finish separately.

Run the original seeds with Node.js from the repository root.

```sh
node lineup-size.mjs 576 2,4,6 unlimited mixed
node lineup-size.mjs 3456 2 unlimited balanced
```

For the fresh deals, use Bash to change only the random seed offset in the script passed to Node. The source file stays unchanged.

```bash
for n in 2 3 4 5 6
do
  mode=mixed
  if (( n % 2 ))
  then
    mode=balanced
  fi
  sed "s/k+800813/k+$((5000000+n*10000))/" lineup-size.mjs | node --input-type=module - 576 "$n" unlimited "$mode"
done
```

## Historical · v21 · 2–6 players, 72 cards

**Four players looks like the best starting point for a physical test.** At that size the bots averaged 29 turns, built a Chef stack in 89% of games and never needed the deck exhaustion rule. The four strategies earned 23–28% of wins each. Two-player games favored the starter. Six-player games often needed the short closing phase.

### Mixed strategies

Each column covers **576 games** with unlimited hands, rotating starts and a mix of Balanced, Rush, Attack and Engine bots. Ties split win credit. A turn includes any extra Disney play. Run `node lineup-size.mjs 576 2,4,6 unlimited mixed`.

| Measure | 2 players | 4 players | 6 players |
| --- | ---: | ---: | ---: |
| Mean turns | 12.99 | 29.25 | 44.11 |
| Turns by which 95% finished | 18 | 38 | 49 |
| Mean winning stars | 17.71 | 18.72 | 18.26 |
| Games with a stack of 2+ Chefs | 56.25% | 89.06% | 95.66% |
| Defender blocks per game, including hand attacks | 1.00 | 2.38 | 3.28 |
| Perfect Audits | 207 / 303 | 255 / 828 | 207 / 1,406 |
| Teammates stolen through Audit after blocks | 118 | 446 | 623 |
| Games needing the closing phase | 0 | 0 | 330 |
| Tied finishes | 10.07% | 16.84% | 22.57% |

- **Two players.** In a larger check with identical bots, the starter earned 56.64% of wins across 3,456 games. Alternate starts across rematches. Run `node lineup-size.mjs 3456 2 unlimited balanced`.
- **Four players.** Balanced earned 27.66%, Rush 24.10%, Attack 24.88% and Engine 23.35%. The spread is small enough to keep testing all four. At two players Rush earned 39.58%, so check whether people also struggle with that approach.
- **Six players.** The deck ran out in 363 games. Of those, 33 already had full teams and 330 needed an average of 1.9 more turns. Keep the simple finish and teach it up front. Fill gaps clockwise, one card at a time, with scoring only.

### Audit and hand size

A separate check used 192 Balanced games per size. Guessing three for every rival worked 31.37%, 1.08% and 0.21% of the time at two, four and six seats. The bots’ limited memory succeeded 81.37%, 31.41% and 16.53%. **Recording every public hand change solved every Audit.** Test whether players naturally track counts and how a five-target steal feels at six seats. The bots cannot tell us how enjoyable that swing is.

In 192 paired deals per size, uncapped hands exceeded six cards at a regular turn start in 34, 94 and 87 games respectively. A strict cap required discards in 40, 105 and 112 games. It changed mean duration by less than a quarter turn at every size. Keep the limit optional while testing whether fewer choices justify the cleanup.

Run `node lineup-audit.mjs 192 4` and `node lineup-limit.mjs 192 4`. Change the last number to 2 or 6 for the other sizes. These checks reuse seeds and should not be added to the main sample as independent games.

### Verification

`node --test lineup-scenarios.mjs` checks opening hands, score order, attack timing, stack handling and closing. `node lineup-test.mjs 192 balanced,balanced,balanced,balanced` runs the tournament with only public data and the acting player’s hand available to the bot. Use one style per player. In 192 games each at two, four and six seats, removing bonuses from the same final teams changed at least one winner in 51%, 81% and 86% of games, including changes to ties. The comparison keeps the moves fixed. It does not predict play under different scoring rules.

## Historical · v20 with 72 cards

Commands below refer to the versions tested at the time.

**The smaller deck kept the pace steady.** Four Balanced bots averaged 29.34 turns against 29.36 with 80 cards. The median stayed at 29 turns and the 95th percentile at 37. Just one of 2,880 games required the deck exhaustion rule.

Run `node lineup-test.mjs 960` for three uncapped tournaments of 960 games each. Starting seats and all 24 strategy assignments rotate. Ties share win credit. These results measure bot behavior. Small differences between strategies may reflect the deals.

| Strategy | v20 win share | v19 win share | v20 mean stars |
| --- | ---: | ---: | ---: |
| Balanced | 27.23% | 23.69% | 15.70 |
| Rush | 26.99% | 27.13% | 15.75 |
| Engine | 22.66% | 25.36% | 15.39 |
| Attack | 23.12% | 23.83% | 15.47 |

With two simpler rivals, Balanced earned 39.26%, Rush 36.22%, highest printed stars 21.52% and random play 2.99%.

### Four Balanced bots

- Clockwise win shares from the starting seat were 25.46%, 23.62%, 25.76% and 25.16%. First to six earned 24.04%. Removing positional bonuses changed the winning set in 75.31% of games.
- Defenders stopped 1,369 of 6,827 attacks, up from 1,282 of 6,897. Players passed on 69 of 3,203 eligible turns.
- `node lineup-audit.mjs 960` replays these games. Bots guessed all three hands in 380 of 1,236 Audits (30.74%, previously 29.20%). Defenders blocked 134, leaving 246 steals. Always guessing three would have succeeded just 3.32% of the time.

### Six-card limit trial

Run `node lineup-limit.mjs 768` for 768 paired deals. Uncapped, 885 of 22,414 turns began above six cards (3.95%). This affected 37.11% of games, up from 32.55%. The largest hand at a turn start held 12 cards.

Enforcing six across all hands after each turn eliminated those large starts. It required 543 cleanups in 364 games (47.40%), including 107 off-turn cleanups. Average turns went from 29.19 to 29.14, winning stars from 18.83 to 18.79, and perfect Audits from 30.07% to 29.59%. The main tradeoff is fewer choices versus extra discards.

## Historical · v19 with 80 cards

The commands and card descriptions below refer to the source versions tested at the time.

**Four Balanced bots averaged 29.36 turns.** Half the games finished by turn 29 and 95% by turn 37. The first player to place a sixth teammate earned 22.74% of shared wins. The final score comes from the six cards and their position bonuses. These tournaments use uncapped hands.

Run `node lineup-test.mjs 960` for three tournaments of 960 games. The starting seat and all 24 assignments of opponents rotate, and ties split the credit. Bots receive their own cards and public information, plus any private choices allowed by a card. The harness verifies placements, blocks, transfers, card counts and scores independently of the bot strategy.

| Strategy | Win share | Mean stars | Position stars | Attacks per player | Perfect Audits |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 23.69% | 14.85 | 5.29 | 1.75 | 84 / 294 |
| Rush | 27.13% | 15.28 | 5.56 | 1.56 | 8 / 181 |
| Engine | 25.36% | 15.07 | 5.43 | 1.84 | 128 / 297 |
| Attack | 23.83% | 15.06 | 5.4 | 1.93 | 85 / 309 |

The second table included two simpler policies. Balanced earned 35.28%, Rush 35.56%, highest printed stars first 25.83% and random choices 3.33%. The highest-star bot still uses Balanced tactics to place cards and resolve powers.

### Four Balanced bots

- **Seats.** Players in clockwise order from the starting seat earned 24.13%, 24.2%, 26.48%, 25.19%. Ties occurred in 20.63% of games.
- **Placement.** Removing all position bonuses from the same final teams changed at least one winner in 75.21% of games, including changes to ties.
- **Passing.** Players passed 63 times in 3,293 regular turns with a full team (1.91%). Skipping an extra Disney play is separate.
- **Defense.** Of 6,897 attacks, 1,380 offered a legal Defender play. Players filled 806 empty spots, replaced 476 teammates and declined 98 blocks. Another 950 attacks found a Defender in hand but no legal adjacent spot.
- **Transfers.** 1,756 Bartender gifts landed. Rally winners stole 1,894 teammates. Gifts and steals never fire play powers.

### Why change the deck?

The goal was to give players more reasons to choose utility cards and reduce the pull of Curling and Jockey. Run `node lineup-tune.mjs baseline 2048` and `node lineup-tune.mjs plus 2048` separately to compare five copies of each role against the current 80-card mix. Both runs used four Balanced bots and the six-card limit. Each percentage counts how often a bot selected the role when it was in hand at a play prompt, including FastPass.

| Role | Previous printed stars | Current printed stars | Previous pick rate | Current pick rate |
| --- | ---: | ---: | ---: | ---: |
| Curling | 3 | 2 | 93.45% | 74.38% |
| Jockey | 2 | 1 | 64.31% | 37.88% |
| Dinner | 2 | 3 | 20.61% | 46.79% |
| Costco | 0 | 1 | 8.48% | 24.90% |
| Spreadsheet | 0 | 1 | 52.11% | 52.55% |

Curling still led when offered. Dinner became a three-star neighbor for Hiker, and Costco gained a permanent point even when the draw was less useful. Spreadsheet dropped to three copies to keep hand-counting interruptions infrequent. Average attacks per game went from 7.19 to 7.13 and blocks held at 1.33. Discards for the hand limit rose from 0.31 to 0.69 per game. These trials changed several values and copy counts together, so they cannot isolate any single card’s effect.

### Role mix and results

The table returns to the uncapped tournament of 960 games with four Balanced bots. Each final team counts once per role, even with duplicates. A play means a card chosen from hand on a normal or FastPass play. Blocking with Defender, moving teammates and receiving gifts are separate actions. A dash indicates a role outside the starter piles.

| Des | Copies | Printed stars | Plays | Final teams | Win share if retained | Previous share if retained | Win share if dealt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Doctor | 5 | 1 | 1773 | 1365 | 18.5% | 18.0% | 22.4% |
| DJ | 6 | 2 | 1593 | 1302 | 21.5% | 19.1% | — |
| Costco | 4 | 1 | 1367 | 1077 | 20.7% | 14.5% | 24.9% |
| Disney | 5 | 1 | 1670 | 1069 | 18.1% | 18.8% | — |
| Ref | 6 | 1 | 1835 | 1505 | 28.5% | 28.6% | 22.1% |
| Defender | 5 | 0 | 53 | 780 | 19.7% | 23.2% | 27.7% |
| Jockey | 5 | 1 | 2920 | 1432 | 37.3% | 39.7% | 29.1% |
| Home Inspector | 5 | 1 | 897 | 791 | 16.2% | 19.6% | — |
| Pickleball | 5 | 3 | 2337 | 1101 | 34.7% | 30.3% | — |
| Dinner | 5 | 3 | 1821 | 1160 | 32.8% | 19.0% | — |
| Curling | 5 | 2 | 2087 | 1514 | 24.4% | 35.9% | — |
| Bartender | 6 | 2 | 2187 | 1647 | 20.9% | 18.2% | — |
| Spreadsheet | 3 | 1 | 1130 | 822 | 15.7% | 12.5% | — |
| Pancake | 4 | 1 | 2265 | 1081 | 32.2% | 32.9% | 24.5% |
| Cruise | 5 | 2 | 3067 | 2014 | 27.1% | 25.2% | 26.6% |
| Hiker | 6 | 2 | 2700 | 1730 | 24.6% | 25.4% | 23.7% |

The previous column uses the same seed schedule with five copies of each role. Win share here is conditional. A card can be useful even when its owner would prefer to replace it before scoring. Successful teams may also have protected their strongest scorers.

### Spreadsheet · all three guesses must match

At the Balanced table, 330 of 1,130 Audits (29.2%) unlocked a steal. Players targeted 330 cards. Defender blocked 109, leaving **221 successful steals** (19.56% of all Audits). A partial match earns nothing.

Run `node lineup-audit.mjs 960` to replay the same Balanced games. The table measures how often all three guesses matched, before any block. The alternative guesses are evaluated afterward so they cannot change subsequent play. Trips count turns around the table, including the last partial trip.

| Trips | Audits | Always guess three | Balanced | Perfect public recall |
| --- | ---: | ---: | ---: | ---: |
| 1–3 | 348 | 7.76% | 69.83% | 100% |
| 4–6 | 551 | 2.18% | 12.16% | 100% |
| 7+ | 231 | 0.87% | 8.66% | 100% |
| All | 1,130 | 3.63% | 29.2% | 100% |

Balanced counts the most recent public events and uses recent reveals. Counting from three and applying every public hand change reconstructed all three counts in every observed Audit. Watch whether visible hand sizes make this too easy in physical play.

### Trial · six cards in hand

Run `node lineup-limit.mjs 768` for 768 paired deals, or 1,536 games. The same four Balanced bots play each opening deal twice with the same starting seat. In the trial, after the active player draws, everyone above six discards face up until they hold six. The game skips cleanup if everyone has finished. Bots prefer scoring opportunities, useful powers and keeping different roles.

| Measure | Uncapped | Six-card limit |
| --- | ---: | ---: |
| Regular turns | 22,480 | 22,501 |
| Turns starting above six | 700 (3.11%) | 0 |
| Games with a turn starting above six | 250 (32.55%) | 0 |
| Largest starting hand on a turn | 9 | 6 |
| Games requiring cleanup | 0 | 333 (43.36%) |
| Mean turns per game | 29.271 | 29.298 |
| Mean winning score | 18.352 | 18.296 |
| Audits unlocking a steal | 276 / 881 (31.33%) | 278 / 880 (31.59%) |
| Audit steals after blocks | 184 | 184 |

The limit added 488 hand cleanups, including 93 by someone other than the active player. Players discarded 532 cards in total. Only 37 cleanups involved multiple cards. The limit kept normal turn starts at six or fewer with little change in average game length. These simulations count choices, so human playtests are still needed to measure how long those choices take.

## Earlier trial · five copies of each role with Audit theft

Before changing the mix of cards, four Balanced bots averaged 29.86 turns across 960 games. They unlocked 665 steals in 1,755 Audits (37.89%) and completed 509. The mixed table gave Balanced 24.95%, Rush 27.48%, Engine 24.72% and Attack 22.85%. These runs used the same seed schedule. Changing the deck changes later draws and choices.

## Historical · v18 with permanent Audit stars

**Four Balanced bots averaged 28.97 turns.** Half the games ended by turn 28 and 95% by turn 37. The shortest took 21 turns and the longest took 49. The first team to fill its sixth spot did so around turn 19 and earned 26.82% of shared wins.

Each Des adds his own position bonuses before any multiplier. A Jockey with three neighbors scores five stars, or ten with a Ref beside him. A second multiplier cannot double him again. The harness independently recalculates each position. Jockey has two printed stars, Curling three and Defender zero.

The deck contains five copies of each of 16 roles. Defender remains the hand reaction. Pickleball is the only way to steal a Des from a rival team. Players move clockwise from one starting player. A player with a full team can replace a teammate or pass and draw one card. All four teams must still be full after powers, blocks, bonus plays and the end draw. If the deck runs out first, finish the turn and fill remaining holes clockwise with scoring only. None of the 2,880 tournament games needed this fallback.

**Only playing a Des from hand onto your own team triggers a play power.** Gifts, steals and rearrangements never trigger one. A stolen Des can use his power later if played from hand. Position bonuses still apply. Defender only blocks from hand. The tournament checks that transfers lead directly to the next turn or the end of the game. It also checks Rally, Remix and Audit counts against eligible plays.

### How often do players pass?

At the Balanced table, players passed 87 times in 3,020 normal turns on a full team (2.88%). Of 960 games, 858 offered a chance to pass and 83 included at least one pass. Skipping an optional Disney play is counted separately. The harness checks that passing leaves every team unchanged, preserves the hand and adds one card.

| Strategy at the mixed table | Full-team turns | Passes | Pass rate |
| --- | ---: | ---: | ---: |
| Balanced | 732 | 15 | 2.0% |
| Rush | 766 | 16 | 2.1% |
| Engine | 700 | 22 | 3.1% |
| Attack | 795 | 25 | 3.1% |

### Strategy and seat checks

The previous version ran three tournaments of 960 games each. Each rotates the starting seat and all 24 strategy assignments. Tied winners split the credit. The mixed table produced these results.

| Strategy | Win share | Mean stars | Position stars | Audit stars | Attacks attempted |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 23.80% | 15.93 | 5.93 | 1.71 | 1.51 |
| Rush | 25.03% | 15.96 | 6.07 | 1.21 | 1.43 |
| Engine | 25.94% | 16.13 | 5.81 | 2.09 | 1.61 |
| Attack | 25.23% | 15.87 | 5.89 | 1.59 | 1.54 |

The four strategies finished within 0.26 stars of each other on average. The bots use different memory windows, so this run cannot isolate the value of planning ahead. At the second table, Balanced earned 36.77%, Rush 33.92%, highest printed stars first 26.25% and random choices 3.06%.

At the third table all four bots used Balanced.

- **Opening order.** Starting seats earned 25.66%, 25.40%, 24.60% and 24.34% of wins. Ties occurred in 13.33% of games.
- **Positioning.** Removing position bonuses from the same final teams changed at least one winner in 61.98% of games, including changes to ties.
- **Bartender.** Of 1,701 targeted gifts, 1,377 landed. Bots delivered 453 Costcos and 335 Refs, both worth zero printed stars. A gifted Costco gives no draws. Ref still doubles adjacent Jockey, Pickleball and Curling, so the bots look for spots where that bonus is wasted.

### Defender · where to block

Defender must enter from hand beside the target, sharing an edge. Use an empty space if any remain on the team. Only a full team can replace a neighbor. Defender stays for zero printed stars and cannot block again.

Of 5,888 attacks at the Balanced table, the targeted player held Defender 2,102 times. In 920 of those cases the team had gaps, but none beside the target. The other 1,182 offered a legal block. Players filled 558 gaps, replaced 526 teammates and passed 98 times.

**Where to place Defender mattered more often than whether to block.** Bots had multiple legal placements 823 times. In 490 cases every legal block would reduce their score. They accepted that cost 402 times to save the target. The bots also consider their best follow-up play from hand. They passed up a better immediate score 83 times.

In earlier trials of 960 Balanced games per value, lowering Defender from two stars to zero increased the number of decisions where every block cost stars from 243 to 455. Bots still used 97.4% of legal blocks at zero stars and 98.8% at two. Those tests doubled printed stars only, used a three-star Jockey and two-star Curling, and evaluated defense without looking one play ahead. They isolate the cost of Defender under that earlier scoring system.

Bots see their own hand, public events and the choices the rules permit, including private Inspection results. They score gifts using printed stars and position bonuses, check for winning finishes and can let an attack through to keep the game going. In the closing phase they value only scoring. Run `node --test lineup-scenarios.mjs` for focused rules checks.

### Spreadsheet

The previous simulator replayed the third table. Its games overlap the tournament above. Alternative guesses are scored afterward, without changing subsequent play. The groups below count trips around the table, including the last partial trip.

| Trips | Audits | Mean stars guessing three | Mean stars with Balanced memory |
| --- | ---: | ---: | ---: |
| 1–3 | 681 | 3.26 | 4.51 |
| 4–6 | 973 | 1.97 | 2.74 |
| 7+ | 338 | 1.48 | 2.04 |
| All | 1,992 | 2.33 | 3.22 |

Guessing three for every rival earned zero in 521 Audits and all six stars in 159. Balanced remembers 12 public events. Perfect recall of public hand changes reconstructed all 5,976 counts, a potential advantage for dedicated counters at a physical table.

### Trial · six cards in hand

The earlier trial used 768 paired deals, or 1,536 games. Four Balanced bots replay each opening deal with the same starting player. One game has no cap. In the other, after the active player draws, everyone above six chooses discards face up until they have six. A game that has already ended skips cleanup. The bots favor scoring opportunities, useful powers and keeping different roles.

| Measure | Uncapped | Six-card limit |
| --- | ---: | ---: |
| Regular turns | 22,041 | 22,003 |
| Turns starting above six | 279 (1.27%) | 0 |
| Games with a turn starting above six | 129 (16.8%) | 0 |
| Largest starting hand on a turn | 9 | 6 |
| Games requiring a discard for the limit | 0 | 161 (21.0%) |
| Mean turns per game | 28.70 | 28.65 |
| Mean winning score | 20.16 | 20.16 |
| Mean stars per Audit | 3.33 | 3.35 |

The cap removed occasional large choices with little change to average game length or winning score. It added 201 hand cleanups across 768 games. Players discarded one card in 192 cleanups and two or three in the other nine. Of the 201 cleanups, 48 belonged to someone other than the active player. A rival can gain a card by winning a Rally, so checking only the active hand would leave some oversized hands.

Hand sizes were measured at normal turn starts after any empty-hand draw. Players may temporarily hold more than six while resolving powers. The simulation counts decisions, not how long a person needs to make them.

## Earlier experiments · different deck and rules

The previous four-Balanced tournament of 960 games averaged 31.09 turns, with a median of 30 and 95% completed by turn 40. The first team to reach six earned 28.35% of shared wins. The same seed schedule was used in v18. Rule and strategy changes alter subsequent draws and choices, so the comparison does not isolate the effect of passing alone.

### Experiments behind the rule change

These exploratory runs allowed gifts to trigger powers. They used a temporary version of v15 with four Balanced bots, a continuing lookahead instead of a nine-round clock, and reshuffling when necessary. The final bots now account for immediate finishes. The current tournament above is the reproducible benchmark.

First, 960 games per rule used a random lead after the first round and checked for full teams at round end. Requiring empty spots first cut the mean from 11.39 to 8.34 rounds. Games lasting more than 12 rounds fell from 29.79% to 2.92%. The first team to fill earned about 26% of wins either way.

Next, 2,880 games per rule required empty spots first. Seats are listed in opening order. The recycle column counts games that needed a fresh draw pile.

| End check | Starting player | Mean turns | Seat win shares | Recycles |
| --- | --- | ---: | --- | ---: |
| After each turn | Fixed | 30.48 | 27.72 / 23.96 / 22.96 / 25.36% | 0 |
| After each round | Fixed | 33.45 | 19.12 / 20.26 / 25.49 / 35.14% | 4 |
| After each round | Pass left | 33.82 | 26.01 / 24.29 / 25.06 / 24.64% | 8 |

Passing left gave the closest seat shares. Checking after each turn removed the need to track a round leader, saved about three turns and reduced the fixed round’s last-seat advantage.

### Larger 2, 4 and 6 player check

We played another 3,456 mixed-policy matches per size with unlimited hands. Seed offsets were 12,200,000, 12,400,000 and 12,600,000. Wins split equally on ties. An attack attempt counts even if blocked and includes hand attacks and Rally challenges.

| Players | Mean turns | Attacks per game | First seat win credit | Balanced | Rush | Attack | Engine |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 13.15 | 3.79 | 55.70% | 53.27% | 44.94% | 49.62% | 52.17% |
| 4 | 28.90 | 9.87 | 23.71% | 24.34% | 25.31% | 25.10% | 25.25% |
| 6 | 43.99 | 15.94 | 13.76% | 16.87% | 16.28% | 17.10% | 16.42% |

Four seats remain the strongest starting point for a family playtest. In duels the first player still has an edge. At six seats the closing rule activated in 56.97% of matches, with an average of 1.89 extra turns when it did. Watch for players losing interest during those last turns. These simulations measure what the bots did. They cannot tell us how enjoyable those turns were.
