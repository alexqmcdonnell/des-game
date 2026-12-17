# Des Dream Team playtest

## Version 2 · Position powers and free swaps

**4,608 games finished.** A free swap helped teams build connections and activate positional powers. Last-round sabotage still gives the final player an advantage.

Run `node lineup-test.mjs` from the repository root. The script plays four seeded tournaments of 1,152 games each. It rotates all 24 seat assignments and the opener, then selects a random starting player in each later round. Ties split credit equally. The harness checks card conservation, legal moves, final winners and independent scoring of the seven edges and five positional bonuses. It hides other hands and personal decks from bots.

### What changed on the board

| Four Balanced bots | Mean stars | Links per team | Position stars | Swaps per player | Attacks per game |
| --- | ---: | ---: | ---: | ---: | ---: |
| Version 1 | 19.65 | 4.47 | 0 | 0.34 | 7.07 |
| Version 2, decline non-DJ swaps | 21.73 | 3.32 | 3.71 | 0.25 | 7.52 |
| Version 2, all swaps available | 23.92 | 4.10 | 4.51 | 3.08 | 7.55 |

Version 1 counted opportunities to swap with DJ, including passes. Both version 2 rows count completed swaps. The control used the same Balanced policy and seeds but declined all swaps except DJ’s. That policy still plans for swaps, so a player adapting to a stricter rule could perform differently. With free swaps, teams gained **0.78 more links and 2.19 more stars** on average. Compared with version 1, teams made fewer links as they pursued other bonuses.

On 51.82% of final boards, removing positional stars changed at least one winner, including ties. This rescores the same layouts. Players might build different teams without bonuses. Of the cards still on the board, Doctor earned his bonus 83% of the time, Disney 90%, Jockey 96%, Home Inspector 86% and Pickleball 97%. Jockey and Pickleball’s conditions may be too easy to meet. Try watching whether anyone has to sacrifice a link to earn those bonuses.

### Strategy and sabotage

| Strategy | Win share | Mean score | Links | Position stars | Attacks |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 25.56% | 24.05 | 3.97 | 4.67 | 1.75 |
| Rush | 28.54% | 24.14 | 3.93 | 4.96 | 1.66 |
| Engine | 25.71% | 24.04 | 4.09 | 4.49 | 1.61 |
| Attack | 20.18% | 23.62 | 4.32 | 4.17 | 2.95 |

Rush led the mixed field while pursuing positional stars. Attack made the most links and finished last. In a separate field, Rush earned 47.14%, Balanced 40.84%, the highest-star buyer 12.02% and random choices 0%.

The four Balanced bots launched 8,700 attacks. They blocked 5,731 from hand and 76 from the board. The remaining 2,893 attacks landed, about 2.51 per game versus 2.24 in version 1. Final-round win shares by turn order were 21.71%, 24.23%, 24.53% and 29.54%. The randomly assigned last player can still break a formation without retaliation. Keep testing whether that final swing feels earned.

## Version 1 · Historical baseline

**6,048 ten-round games finished.** No tested specialist ran away with the game. Final turn order still matters. Attacks stay live through round ten for the first human playtest.

The historical run used three seeded tournaments of 2,016 games. Each uses all 24 permutations of the four competitors, rotates the opening player, and randomizes the starting seat each subsequent round. Tied leaders split one win equally. Win shares below are specific to each lineup.

### Strategies at the same table

| Approach | Win share | Mean stars | Mean links | Recruits per game | Attacks per game |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 27.12% | 19.85 | 4.46 | 4.19 | 1.71 |
| Rush | 23.36% | 19.48 | 4.32 | 2.83 | 1.51 |
| Engine | 26.60% | 19.83 | 4.58 | 5.43 | 1.40 |
| Attack | 22.92% | 19.48 | 4.51 | 4.75 | 3.04 |

The attack specialist targeted rivals twice as often as Rush for essentially the same average score. Engine bought nearly twice as many cards as Rush. The half-point gap in win share between Engine and Balanced is too small to call a clear favorite.

In a second tournament, Balanced earned 44.01%, Rush 40.91%, a greedy buyer 15.04% and random choices 0.04%. The greedy buyer uses Balanced tactics except when shopping, always buying the highest printed stars it can afford and preferring the lower price on ties. It bought 8.94 cards per game. This tests that entire shopping policy, so it cannot isolate whether volume, price or ignoring links hurt most.

### Seating and attacks

Four identical Balanced bots shared the third tournament. They tied in 21.92% of games and filled about 93% of final boards.

| Turn position | First | Second | Third | Fourth |
| --- | ---: | ---: | ---: | ---: |
| Opening round win share | 26.03% | 25.03% | 24.26% | 24.68% |
| Final round win share | 20.60% | 24.64% | 24.26% | 30.50% |
| Mean stars by final order | 19.30 | 19.56 | 19.67 | 20.04 |

An early fixed-order build gave the last player 35.38% against 17.77% for first over 1,248 games. Bot tuning and a fresh starting player each round reduced the opening-seat disparity. The last move is still valuable because a rival cannot rebuild after the final attack.

A separate experiment suppressed attacks only in round ten without retraining the bots. Over 2,016 games the final-position spread shrank to 23.45–26.32%. Almost every board finished full. Keep this option in reserve if players find last-minute losses frustrating.

### What to watch

- **Recruit variety.** Balanced bots took DJ in 88.2% of purchase decisions where he was affordable, versus Costco in 1.4%. They already start with two Costcos. Check whether players leave too many unwanted cards in the market.
- **Defense.** Of 14,262 attacks in the identical-bot tournament, 9,443 were blocked from hand and 300 from the board. Does giving up a live Defender feel worth the cost?
- **Pacing.** The opening round averaged just 0.53 purchases across the whole table of identical bots. Watch whether saving feels deliberate or forced.

The [test harness](lineup-test.mjs) masks rivals’ hands, decks and discards, sorts each bot’s draw pile to hide draw order, checks legal decisions and card counts, and independently scores all seven edges. It samples intermediate states for score, hand, market and message checks. Simulations measure outcomes under these policies. Human pacing, legibility and enjoyment still need table tests.
