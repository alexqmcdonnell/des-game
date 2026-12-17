# Des of All Trades · 72-card balance pass

**Proposed for the next family test.** Keep 72 cards. Give Disney 2★ and one extra play, Jockey 0★ and Chef 2★. Add two Defenders and one Disney. Remove two Bartenders and one Spreadsheet. Keep all other powers and stars, including both doubles. Costco still draws two extra cards, which carry over until spent or taken.

This report used the [v25 code](https://github.com/alexqmcdonnell/des-game/tree/1e2e4b2). The proposed values are now live. The [v26 tests](PLAYTEST-26.md) also use a single shuffled deck for the opening deal.

| Des | Current | Proposed | Why |
|---|---|---|---|
| Disney | 1★, 4 copies | 2★, 5 copies | FastPass spends a second card to get ahead. A second printed star offsets the slot cost. |
| Jockey | 1★ | 0★ | A central Jockey goes from 4 to 3 before doubling, from 8 to 6 afterward. |
| Chef | 1★ | 2★ | One Chef scores 2 and a pair scores 4. The stack no longer qualifies for Hiker. |
| Defender | 5 copies | 7 copies | Offer more chances to respond to late attacks. |
| Bartender | 5 copies | 3 copies | Can erase a big scorer without opening a spot for its owner to refill. |
| Spreadsheet | 3 copies | 2 copies | Steals per activation rose from 0.48 at two players to 1.82 at six. |

## Testing Disney

For each table size, 1,152 seeds × three rules × two draws gave **20,736 games across all sizes**. The table shows the win rate for a designated player receiving Disney on their first regular draw, rotating that player and the starter independently. Each rule also ran with a normal shuffled draw for comparison. Ties split win credit.

| Players | Current 1★ + one play | 1★ + up to two plays | 2★ + one play | Second play used when allowed |
|---|---:|---:|---:|---:|
| 2 | 41.54% | 45.05% | 49.13% | 84.80% |
| 4 | 18.59% | 17.92% | 23.54% | 85.86% |
| 6 | 12.65% | 10.70% | 13.98% | 86.26% |

At four players, the additional star improved the forced Disney draw by 4.95 percentage points over current Disney. The approximate paired 95% interval was +1.92 to +7.98. At six players the estimate was +1.33 points with a wider interval spanning zero. The last column uses all activations in ordinary shuffled games. Bots evaluate the next extra play when choosing Disney. They may miss strong combinations that require planning two cards ahead. See the [FastPass method](simulations/fastpass/README.md) and [full results](simulations/fastpass/results.txt).

## All changes together

We replayed the same 576 seeds per size with the revised counts and all three printed values, including Disney at 2★. In this run, play powers and the final swap stayed the same.

| Players | Mean turns | Successful team attacks | Games with late loss ≥5★ | Games requiring final fill | Disney play win credit |
|---|---:|---:|---:|---:|---:|
| 2 | 13.00 | 1.78 | 1.74% | 0% | 45.14% |
| 4 | 29.91 | 5.89 | 9.90% | 0% | 21.97% |
| 6 | 47.51 | 11.91 | 14.24% | 48.61% | 14.64% |

At six, this removes about five successful attacks per game. At two, only 1.78 remain. If duels feel too quiet, test the printed values first with the current counts. At four players the two printed changes to Jockey and Chef alone also increased ties from 15.8% to 19.1% in a separate Balanced-bot run.

See [all 16 roles](ROLE-TESTS.md), [the multiplier tests](MULTIPLIERS.md) and [seven different star combinations](simulations/stars/summary.md). Lowering Captain from 2★ to 1★ lets him feed Hiker. At four players this increased the portion of all points supplied by doubles from 18.79% to 22.50%. Prioritizing doubles whenever available produced no clear win advantage in the matched trials.

## Isolating the deck changes

**Before raising Disney to 2★**, we compared deck counts alone and in combination with the changes to Jockey and Chef. At six players, games that required final fill fell from 75% to 49%. Games with a late loss of at least five stars fell from 24% to 13%. Changing the stars brought Jockey and Chef closer to the average win share at all three table sizes. The tradeoff was fewer successful attacks.

- **Original** uses the v24 deck with 5 Bartenders, 3 Spreadsheets, 5 Defenders and 4 Disneys. Jockey and Chef each start at 1★.
- **Counts** uses 3 Bartenders, 2 Spreadsheets, 7 Defenders and 5 Disneys. Starter piles contain 15, 18 and 8 cards.
- **Both** also gives Jockey 0★ and Chef 2★. Each extra Chef still adds 2★. A Chef or stack no longer qualifies for Hiker’s bonus. Captain and Disney retain their original stars and powers.

## Pace and endgame

| Players | Measure | Original | Counts | Both |
|---|---|---:|---:|---:|
| 2 | Turns per game | 13.58 | 12.90 | 13.00 |
| 2 | Successful team attacks | 2.45 | 1.79 | 1.78 |
| 2 | Late loss ≥5★ | 3.47% | 3.13% | 1.91% |
| 4 | Turns per game | 31.90 | 28.94 | 29.77 |
| 4 | Successful team attacks | 8.32 | 5.50 | 5.85 |
| 4 | Late loss ≥5★ | 21.70% | 11.63% | 9.38% |
| 6 | Turns per game | 50.68 | 46.81 | 48.13 |
| 6 | Successful team attacks | 16.82 | 11.34 | 12.11 |
| 6 | Late loss ≥5★ | 24.48% | 13.37% | 12.67% |
| 6 | Reached final fill | 74.65% | 46.70% | 49.31% |
| 6 | Fill turns when needed | 2.39 | 1.66 | 1.85 |
| 6 | Single-choice fill | 19.27% | 9.20% | 7.81% |

Turns include final fill and exclude bonus plays and swaps. Attacks count unblocked team removals, steals and replacements per game. Late loss counts games where one attack cost at least five stars after the victim’s last turn, before any recovery from the final swap. Single-choice fill counts games where at least one player had just one distinct role to play during final fill. No two- or four-player game reached final fill.

## Role outcomes

Each cell lists **2 / 4 / 6 players**. Each play from hand outside final fill receives its player’s eventual win credit, split for ties. Repeat plays count separately. These are associations, since bots choose when to play each role.

| Measure | Original | Counts | Both |
|---|---:|---:|---:|
| Jockey win credit (%) | 57.9 / 30.1 / 20.7 | 60.3 / 31.6 / 21.8 | 50.5 / 26.1 / 17.6 |
| Chef win credit (%) | 38.5 / 20.5 / 10.5 | 36.0 / 21.2 / 11.5 | 44.7 / 21.7 / 15.0 |
| Disney win credit (%) | 37.3 / 19.5 / 11.1 | 38.9 / 17.8 / 13.2 | 40.0 / 19.1 / 12.5 |
| Extra plays used per 100 Disney plays | 95.9 / 98.6 / 98.5 | 96.1 / 97.1 / 97.8 | 96.6 / 97.2 / 98.1 |

Disney’s denominator includes Disney played as a bonus, which cannot chain. Check with human players whether the extra play feels worth the card cost. In two-player tests the first seat took 54.6% of win credit with both changes. Alternate starts in rematches.

## Reproduce

Run from the repo root with the v24 engine and bot. The script changes card data only in its own process. Each variant uses the same 576 seeds per size, rotating the opening seat and the balanced, rush, engine and attack strategies. Including the Disney variant gives 6,912 games in total. Bots see only their own hands. Small differences of a few percentage points may be sampling noise.

```sh
for variant in original counts both disney; do
  node simulations/deck-pass.mjs "$variant" 576
done
```
