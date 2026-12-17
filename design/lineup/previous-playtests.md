# Des of All Trades historical playtests

## Historical family edition · One deck, up to nine rounds

**3,456 simulations finished.** The four tactical approaches earned between 23.28% and 28.82% of the wins in direct competition. No single strategy dominated. The final move remains valuable, especially when it can break several connections or remove a multiplier.

The earlier test harness ran three seeded tournaments of 1,152 games each. Each rotates all 24 player assignments and the opening seat. A fresh random seat leads each later round. Tied winners share one win equally. The harness hides the deck and rivals’ hands from bots. It checks legal choices, the 60-card inventory, preview cancellation, DJ swaps, Bartender exchanges, blocking, Costco and Dinner draws, and winner selection. A separate scoring calculation covers seven edges and all twelve position conditions, including the three multipliers.

### Opening deal

Every one of the 13,824 opening hands contained one Crew, one Nightlife and one Sports card. The harness checked all 13,824 first turns. Each player chose a Des and a slot. Nobody needed a target, a defensive response, a swap or a draw choice in the first round. Dinner can safely open because the discard pile starts empty. The first attack is possible in round two.

### Competition

| Approach | Win share | Mean stars | Links | Position stars | Attack attempts |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 24.12% | 28.59 | 3.20 | 9.54 | 1.47 |
| Rush | 23.28% | 28.45 | 3.19 | 9.29 | 1.43 |
| Engine | 28.82% | 28.90 | 3.31 | 9.67 | 1.52 |
| Attack | 23.78% | 28.53 | 3.20 | 9.49 | 1.59 |

Engine led the table with the most links and position stars. In a separate tournament, Balanced won 41.70%, Rush 33.71%, a bot that led with its highest printed stars 24.46%, and random play 0.13%. The highest-star bot still used Balanced tactics for placement and defense.

### Four identical Balanced bots

Games averaged 7.98 rounds. 31 finished in round six, 341 in round seven, 398 in round eight and 382 in round nine. About 67% ended before the cap. About 13.9% ended in a tie.

- **Attacks.** Of 6,934 attempts, Defender blocked 2,342 from hand and 109 from the team. Ref removed 2,259 teammates and Curling stole 2,224. That makes 3.89 successful hits per game.
- **Swaps.** Players used DJ to move cards about 1.90 times per game, gaining about three immediate stars per completed swap. Bartender triggered 2,241 random exchanges, or 1.95 per game.
- **Position.** Players averaged 3.27 links and 9.59 position stars. Removing positional points from the same final boards changed at least one winner in 47.83% of games, counting ties. This measures how many results depended on the bonuses. Players might choose other placements under different rules.
- **Turn order.** Opening positions earned 24.12%, 25.07%, 25.15% and 25.66%. In the final round the shares were 23.23%, 21.14%, 25.56% and 30.07%. The last mover can attack after everyone else has finished. In a human playtest, watch whether players enjoy that swing and whether they save Defender for it.

The sections below describe superseded ten-round builds. Their recruitment, currency and free-swap rules do not apply to the family edition.

## Historical version 2 · Ten rounds with a market and free swaps

**4,608 games finished.** A free swap helped teams build connections and activate positional powers. Last-round sabotage still gives the final player an advantage.

The historical version 2 harness ran four seeded tournaments of 1,152 games each. It rotated all 24 seat assignments and the opener, then selected a random starting player in each later round. Ties split credit equally. The harness checks card conservation, legal moves, final winners and independent scoring of the seven edges and five positional bonuses. It hides other hands and personal decks from bots.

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

## Historical version 1 · Ten rounds with a market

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
