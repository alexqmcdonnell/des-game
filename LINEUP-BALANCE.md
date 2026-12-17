# Des Dream Team playtest

[Play this edition](https://alexqmcdonnell.github.io/des-game/?game=lineup) · [Rules](lineup.md) · [Earlier editions](design/lineup/previous-playtests.md)

## v18 · 16 roles, 80 cards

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

Run `node lineup-test.mjs 960` for three tournaments of 960 games each. Each rotates the starting seat and all 24 strategy assignments. Tied winners split the credit. The mixed table produced these results.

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

Run `node lineup-audit.mjs 960` to replay the third table. Its games overlap the tournament above. Alternative guesses are scored afterward, without changing subsequent play. The groups below count trips around the table, including the last partial trip.

| Trips | Audits | Mean stars guessing three | Mean stars with Balanced memory |
| --- | ---: | ---: | ---: |
| 1–3 | 681 | 3.26 | 4.51 |
| 4–6 | 973 | 1.97 | 2.74 |
| 7+ | 338 | 1.48 | 2.04 |
| All | 1,992 | 2.33 | 3.22 |

Guessing three for every rival earned zero in 521 Audits and all six stars in 159. Balanced remembers 12 public events. Perfect recall of public hand changes reconstructed all 5,976 counts, a potential advantage for dedicated counters at a physical table.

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
