# Des Dream Team playtest

[Play this edition](https://alexqmcdonnell.github.io/des-game/?game=lineup) · [Rules](lineup.md) · [Earlier editions](design/lineup/previous-playtests.md)

## Current results · 17 roles

**3,456 games with the 85-card deck and 1,152 games with two fewer Pirates.** At tables of four Balanced bots the standard deck produced 2.25 Pirate plays and 2.69 Pickleball Rallies per game. Players who moved last in the final round won 29.63% of the time, compared with 20.65% for the first mover.

Run `node lineup-test.mjs` from the repository root to repeat three tournaments of 1,152 games each. Each tournament rotates the opening seat and all 24 assignments of opponents. Later rounds have a random starting player. Tied winners share one win equally. Bots receive their own hand and public information, including the play log. They cannot read hidden hands or deck order. Spreadsheet bots estimate counts from a limited window of recent public events.

| Strategy | Win share | Mean stars | Position stars | Audit stars | Attacks attempted |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 25.66% | 16.17 | 5.91 | 1.60 | 2.29 |
| Rush | 24.40% | 16.07 | 6.11 | 1.18 | 2.16 |
| Engine | 27.28% | 16.33 | 5.45 | 2.31 | 2.39 |
| Attack | 22.66% | 15.72 | 5.59 | 1.48 | 2.41 |

Engine planned ahead and remembered the most events for Spreadsheet. Its average Audit advantage over Rush exceeded its total score margin. To isolate the value of forward planning in the next run, give all bots the same memory window.

In a second tournament, Balanced earned 40.21%, Rush 35.08%, highest printed stars first 23.84%, and random choices 0.87%. The highest-star bot still used Balanced tactics for placement, defense and powers.

### Four identical Balanced bots

- **Opening and pacing.** All 13,824 opening hands across the three standard tournaments had one card from each starter pile. Nobody could attack in round one. Balanced tables averaged 8.78 rounds. Of 1,152 games, six finished in round six, 46 in seven, 143 in eight and 957 in nine. About 10% ended in a tie.
- **Positioning.** Recalculating the same final boards without position bonuses changed at least one winner in 52.95% of games, including changes to ties. Players made 989 DJ rearrangements, gaining 2.13 stars per completed rearrangement on average. Disney produced 2,200 extra plays.
- **Attacks.** Pirate stole 1,837 teammates directly. Pickleball winners stole 2,369 more. Curling removed 1,993 and Bartender replaced 1,706. Defender stopped the remaining 2,866 attacks. Only 25 blocks used a teammate. Test whether the visible protection rule is worth teaching if human players also prefer the surprise block.
- **Rallies.** The 3,097 Rallies took 3.71 paired throws each on average, counting ties. Watch for downtime for the two players outside each Rally.
- **Audits.** The bots got 3,941 of 7,920 individual guesses right, about 50%. A previous full-memory bot could reconstruct every hand count from public actions.
- **Turn order.** Opening positions earned 24.51%, 23.52%, 26.01% and 25.95% of the wins. Final positions earned 20.65%, 24.48%, 25.25% and 29.63%. The last mover can disrupt a rival after their last chance to repair the team.

The [test harness](lineup-test.mjs) checks card totals, placement cancellation, bonus plays, Defender adjacency, gifts and steals, hidden throws, Rally winners, Audit points and end conditions. It independently scores all six positions. Simulations measure these policies and do not predict human enjoyment.

### Pirate frequency

Run `PIRATES=3 node lineup-test.mjs 1152 balanced,balanced,balanced,balanced` for the alternative. The harness removes two randomly chosen Pirates after the opening deal, preserving starting hands and the relative order of the remaining deck. Rates are per game across all four players.

| Pirates | Plunders attempted | Plunders successful | Rallies | Mean rounds | Reached round 9 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 2.25 | 1.59 | 2.69 | 8.78 | 83.1% |
| 3 | 1.38 | 0.99 | 2.71 | 8.68 | 76.6% |

Keep five for a simple setup. Three copies would cut successful Pirate thefts by about 38% if human players feel they lose too much progress. Neither count made a large difference to Rally frequency.

### All 17 roles

These figures cover the 1,152 standard games with four Balanced bots. Plays include repeats after theft or recovery. Discarding a Defender to block does not count as a play. Final teams count each player once per role, even with duplicates. The last two columns show shared win credit conditional on the card being present at the end or in the opening hand. A dash means the role never starts in hand.

| Des | Plays | Plays per game | Final teams | Win share if retained | Win share if dealt |
| --- | ---: | ---: | ---: | ---: | ---: |
| Doctor | 2,550 | 2.21 | 1,461 | 22.1% | 24.5% |
| DJ | 1,483 | 1.29 | 1,055 | 19.6% | — |
| Costco | 1,098 | 0.95 | 328 | 16.1% | 25.0% |
| Disney | 2,379 | 2.07 | 1,442 | 20.8% | — |
| Ref | 1,372 | 1.19 | 1,191 | 26.3% | 25.4% |
| Defender | 441 | 0.38 | 291 | 23.3% | 25.5% |
| Jockey | 5,925 | 5.14 | 1,609 | 43.4% | 22.2% |
| Home Inspector | 1,659 | 1.44 | 1,076 | 21.6% | — |
| Pickleball | 3,097 | 2.69 | 1,475 | 33.2% | — |
| Dinner | 1,487 | 1.29 | 1,186 | 21.0% | — |
| Curling | 2,749 | 2.39 | 1,895 | 25.8% | — |
| Bartender | 2,404 | 2.09 | 1,510 | 19.8% | — |
| Spreadsheet | 2,640 | 2.29 | 820 | 23.9% | — |
| Pancake | 3,520 | 3.06 | 1,895 | 27.7% | 27.7% |
| Cruise | 3,824 | 3.32 | 2,700 | 24.7% | 25.7% |
| Hiker | 3,436 | 2.98 | 2,431 | 25.5% | 24.3% |
| Pirate | 2,596 | 2.25 | 773 | 21.0% | — |

## Earlier Jockey experiments · 16 roles before Pirate

In each of four experimental decks, four Balanced bots played 672 games. The same seed schedule and opponent policy were used for all four. The other 15 roles each had five copies. An opening hand could contain at most one Jockey. Shared victories split the credit evenly.

| Jockey copies | Stars per neighbor | Opening hands with Jockey | Win share if dealt | Final teams with Jockey | Win share if on final team |
| --- | ---: | ---: | ---: | ---: | ---: |
| 5 | 2 | 912 | 23.5% | 856 | 51.8% |
| 5 | 1 | 912 | 22.2% | 977 | 42.9% |
| 2 | 2 | 438 | 22.9% | 320 | 70.2% |
| 2 | 1 | 438 | 24.8% | 401 | 53.2% |

Dealing a Jockey gave no obvious starting advantage. Keeping one on the board was strongly associated with winning, especially with two copies and two stars per neighbor. Players can steal, discard and replace Jockey, so the last column also reflects timing, successful defense and the strength of the surrounding team. It cannot isolate the effect of the card alone.

The current deck uses five copies and one star per neighbor. That combination had the lowest win share among teams that retained Jockey. In the larger current run, teams that started with Jockey earned 22.2% and teams that finished with him earned 43.4%. Watch whether players deliberately hold him for the final turn.
