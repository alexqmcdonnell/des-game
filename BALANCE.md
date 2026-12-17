# Race to six · playtest notes

Run `node test.mjs 12000` from the repository root. This runs two tournaments of 12,000 games each in the same engine used by the browser. Seed 1729 drives shuffles and random choices. Each of the 24 seat arrangements runs 500 times per tournament.

## Who wins?

| Policy | Win rate | Preference |
| --- | ---: | --- |
| Balanced | 24.62% | Take extra plays and protect progress |
| Attack (Miles) | 24.66% | Slow down leaders |
| Guard (Vera) | 26.07% | Set up Officer early |
| Race (Ruby) | 24.66% | Add new types quickly |

Games ended in round 5.51 on average. The longest lasted eight rounds. The four strategies stayed close. Watch Officer in human games, especially whether opponents feel they have enough ways to get through the shield. These policies share a scoring function. A strong tactic outside that function could still beat every bot here.

A separate control replaced one of four balanced bots with a player choosing uniformly among legal options. The random player won 3.03% of games. Choosing moves matters against these opponents. This says little about the difficulty for a first-time human player.

## Why start with different hand sizes?

| Cards dealt | Seat 1 | Seat 2 | Seat 3 | Seat 4 |
| --- | ---: | ---: | ---: | ---: |
| 3 / 4 / 4 / 5 | 24.66% | 28.05% | 24.64% | 22.65% |
| 3 / 3 / 4 / 5 | 24.89% | 24.73% | 26.43% | 23.95% |

The second seat had too much choice for how early it plays. Cutting one card brought the spread down to 2.48 percentage points. Bots break equal attack scores toward earlier seats. Human targeting may produce different results. To reproduce the first row, change the opening extras in `create` to `[1,2,2,3]` in a local copy and rerun the tournament.

## Is buying a round worthwhile?

Among 15,329 Bartender plays in the four-strategy tournament, the two drinks left after the guest picked offered a new type 74.2% of the time. Including the extra blind draw raised that to 86.3%. After trimming to four, the bartender still held a new type in 85.9% of plays. The guest took a new type 81.4% of the time. Here “new” means absent from both the player's team and their hand immediately before choosing drinks.

The extra draw gives the host a reason to play the card. The guest still gets real value. Offer it to a trailing rival, especially one who already has the type you want. These numbers measure options, not the effect on final win rate.

## Checks and next questions

Every game checks both opening commons, every decision's legality, completion within 99 rounds and a single winner with at least six types. The first 200 games per tournament also check all 70 cards at every choice, including the serving tray, unique teams and dialogue availability.

In live tests, ask whether the initial choice was interesting, whether a bounced card felt worth replaying and whether a five-to-six round game leaves time to react. Keep an eye on DJ and Curling. Bots use them infrequently because they value keeping a strong hand and rarely fall far behind.
