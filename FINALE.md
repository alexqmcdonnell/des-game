# Final swap or a card from hand?

**The hand option made the finale matter more, with a measurable advantage for larger hands.** In 1,152 four-player games the percentage of seats keeping their exact team dropped from 68% to 19%. Replacing a teammate beat the best swap for 61% of seats. Those replacements gained about two stars apiece.

The winner list changed in 440 of those games. Ties explain many changes. In 154 games no previous winner remained. The share of win credit earned by teams with an active double rose from 86% to 90%. Jockey came in most often and Defender went out most often at all three table sizes.

**Watch the last few turns in human tests.** A player with five or more cards left at four seats gained five percentage points of win share from the new rule. A player holding just one lost 4.5 points on average. Bots that played Costco typically had more options than bots that played Disney. Check whether players now hold back strong cards to keep them safe from attacks.

## Paired comparison

The study covers 3,456 v27 games using the official shuffled deck. It compares three scores on the **same** endgame in each game.

- Before the finale, take the six teammates as they stand.
- Under v26, pick the best of keeping them or swapping one pair.
- Under v27, also consider substituting one hand card for a teammate. The displaced card or entire Chef stack goes to the discard pile. No play powers fire. A player cannot both swap and replace.

The best score wins each decision. Ties favor keeping the team, then swapping, then replacing. These choices affect only the deciding player’s team. The script verifies that every v27 decision maximizes points, that the game moves the chosen hand card and discards the correct teammate, and that the live winners match the recomputed set.

## Use and points

| Seats | Have a card | Replace | Games with replacement | Best replacement ties | Before ★ | v26 ★ | v27 ★ | Gain per replacement | Keep v26 | Keep v27 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 97.4% | 57.5% | 82.6% | 22.1% | 14.79 | 15.38 | 16.53 | 2.00 | 67.9% | 20.8% |
| 4 | 98.0% | 60.7% | 97.4% | 20.1% | 15.01 | 15.59 | 16.82 | 2.02 | 68.2% | 19.0% |
| 6 | 97.9% | 60.2% | 99.7% | 20.6% | 14.82 | 15.40 | 16.64 | 2.05 | 67.6% | 19.7% |

Stars are per team. Gain per replacement compares the chosen replacement against the best keep or swap on the same board. Other percentages use all seats unless labeled games. A tied replacement loses to the earlier option, so replacements count only strict improvements.

## Who wins?

| Seats | Before → v26 | Before → v27 | v26 → v27 | No shared winner | Sole winner flips | v26 ties | v27 ties |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2 | 14.0% | 21.4% | 16.1% | 5.3% | 5.3% | 8.7% | 7.9% |
| 4 | 28.6% | 41.9% | 38.2% | 13.4% | 11.4% | 20.0% | 16.5% |
| 6 | 33.9% | 47.3% | 44.5% | 17.6% | 14.3% | 20.7% | 19.0% |

Each column uses all games as denominator. The first three count any change in the set of winners, including joining or breaking a tie. “No shared winner” means none of the v26 winners won under v27. “Sole winner flips” requires a single different winner on each side.

## Dependence on doubling

| Seats | Rule | Boost ★ / team | Boost share of points | Teams with boost | Wins with boost | Win rate with boost | Win rate without boost | Wins with both roles |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | v26 | 2.62 | 17.0% | 59.3% | 75.4% | 63.5% | 30.3% | 14.7% |
| 2 | v27 | 2.95 | 17.8% | 64.3% | 78.9% | 61.3% | 29.6% | 19.3% |
| 4 | v26 | 2.62 | 16.8% | 61.6% | 86.2% | 35.0% | 9.0% | 20.5% |
| 4 | v27 | 3.03 | 18.0% | 67.2% | 90.3% | 33.6% | 7.4% | 27.1% |
| 6 | v26 | 2.46 | 16.0% | 60.3% | 90.0% | 24.9% | 4.2% | 22.7% |
| 6 | v27 | 2.88 | 17.3% | 65.7% | 93.5% | 23.7% | 3.2% | 28.4% |

An active boost means Captain or Ref actually added points. Overlapping multipliers double only once. “Wins with boost” measures the share of all win credit earned by boosted teams. “Win rate with boost” divides that credit by the number of boosted teams. Both roles means Captain and Ref are present, whether or not they contributed.

## Bot styles

| Seats | Policy | Observations | Mean hand | Replace | Added ★ | v26 win | v27 win | Change (pp) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | balanced | 576 | 3.24 | 58.2% | 1.12 | 51.7% | 51.8% | 0.09 |
| 2 | rush | 576 | 2.95 | 48.3% | 0.95 | 46.8% | 46.3% | -0.52 |
| 2 | attack | 576 | 3.20 | 60.4% | 1.24 | 50.3% | 50.3% | 0.09 |
| 2 | engine | 576 | 3.32 | 63.0% | 1.29 | 51.2% | 51.6% | 0.35 |
| 4 | balanced | 1152 | 3.27 | 61.6% | 1.20 | 25.3% | 24.7% | -0.65 |
| 4 | rush | 1152 | 3.11 | 51.5% | 1.01 | 25.0% | 23.6% | -1.36 |
| 4 | attack | 1152 | 3.27 | 62.2% | 1.30 | 25.5% | 25.0% | -0.43 |
| 4 | engine | 1152 | 3.41 | 67.4% | 1.40 | 24.2% | 26.7% | 2.45 |
| 6 | balanced | 1728 | 3.24 | 61.1% | 1.26 | 16.6% | 16.5% | -0.15 |
| 6 | rush | 1728 | 3.09 | 50.1% | 1.00 | 16.2% | 15.1% | -1.11 |
| 6 | attack | 1728 | 3.18 | 61.1% | 1.23 | 18.2% | 17.7% | -0.47 |
| 6 | engine | 1728 | 3.41 | 68.5% | 1.46 | 15.7% | 17.4% | 1.73 |

## Cards left in hand

Hand size immediately before the finale. It reflects play decisions and attacks throughout the game.

| Seats | Hand size | Observations | Mean hand | Replace | Added ★ | v26 win | v27 win | Change (pp) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 0 | 61 | 0.00 | 0.0% | 0.00 | 48.4% | 34.4% | -13.93 |
| 2 | 1 | 265 | 1.00 | 32.5% | 0.59 | 42.1% | 39.6% | -2.45 |
| 2 | 2 | 540 | 2.00 | 53.7% | 1.04 | 47.8% | 46.4% | -1.39 |
| 2 | 3 | 555 | 3.00 | 59.6% | 1.21 | 49.0% | 48.3% | -0.72 |
| 2 | 4 | 433 | 4.00 | 71.4% | 1.51 | 49.1% | 52.1% | 3.00 |
| 2 | 5+ | 450 | 5.73 | 68.4% | 1.36 | 59.7% | 62.7% | 3.00 |
| 4 | 0 | 90 | 0.00 | 0.0% | 0.00 | 17.6% | 8.3% | -9.26 |
| 4 | 1 | 443 | 1.00 | 39.3% | 0.67 | 22.4% | 17.8% | -4.53 |
| 4 | 2 | 958 | 2.00 | 55.2% | 0.99 | 22.6% | 20.5% | -2.06 |
| 4 | 3 | 1219 | 3.00 | 60.0% | 1.17 | 22.2% | 20.7% | -1.53 |
| 4 | 4 | 989 | 4.00 | 68.7% | 1.44 | 26.2% | 28.3% | 2.12 |
| 4 | 5+ | 909 | 5.59 | 75.1% | 1.72 | 31.9% | 37.0% | 5.04 |
| 6 | 0 | 148 | 0.00 | 0.0% | 0.00 | 9.6% | 3.8% | -5.74 |
| 6 | 1 | 686 | 1.00 | 31.3% | 0.52 | 12.2% | 8.5% | -3.71 |
| 6 | 2 | 1568 | 2.00 | 49.6% | 0.90 | 14.6% | 12.0% | -2.59 |
| 6 | 3 | 1757 | 3.00 | 62.2% | 1.26 | 17.2% | 17.0% | -0.23 |
| 6 | 4 | 1384 | 4.00 | 69.7% | 1.45 | 16.7% | 18.6% | 1.82 |
| 6 | 5+ | 1369 | 5.61 | 81.2% | 1.87 | 21.2% | 25.1% | 3.90 |

## Disney and Costco

Dealt means the initial three cards, before the first turn draw. Played means at least one actual play before closing, including FastPass, excluding gifts. Groups overlap.

| Seats | Role group | Observations | Mean hand | Replace | Added ★ | v26 win | v27 win | Change (pp) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | Disney dealt | 435 | 2.61 | 51.3% | 1.01 | 46.2% | 46.0% | -0.23 |
| 2 | Disney played | 1352 | 2.88 | 52.6% | 1.02 | 47.8% | 46.3% | -1.52 |
| 2 | Costco played | 374 | 4.19 | 71.4% | 1.52 | 43.2% | 46.5% | 3.34 |
| 2 | Costco dealt | 377 | 3.82 | 63.1% | 1.23 | 48.1% | 48.3% | 0.13 |
| 4 | Disney played | 2937 | 3.03 | 56.3% | 1.10 | 22.8% | 22.0% | -0.84 |
| 4 | Costco dealt | 729 | 3.82 | 65.7% | 1.33 | 22.1% | 23.2% | 1.09 |
| 4 | Costco played | 799 | 3.95 | 71.3% | 1.46 | 21.3% | 21.9% | 0.57 |
| 4 | Disney dealt | 905 | 2.89 | 57.3% | 1.13 | 22.2% | 21.8% | -0.40 |
| 6 | Disney played | 4489 | 3.00 | 57.1% | 1.13 | 15.5% | 15.1% | -0.43 |
| 6 | Disney dealt | 1346 | 2.94 | 57.1% | 1.14 | 16.5% | 17.1% | 0.58 |
| 6 | Costco dealt | 1089 | 3.78 | 63.4% | 1.33 | 15.2% | 15.6% | 0.38 |
| 6 | Costco played | 1194 | 3.92 | 72.2% | 1.56 | 14.3% | 16.2% | 1.92 |

## Who enters and leaves?

Every pair of numbers gives teammates coming in from hand / teammates going to the discard pile. A Chef stack counts as one outgoing teammate.

| Role | 2 players | 4 players | 6 players |
|---|---:|---:|---:|
| Doctor | 27 / 148 | 34 / 302 | 59 / 449 |
| DJ | 87 / 68 | 144 / 187 | 176 / 238 |
| Costco | 44 / 96 | 97 / 193 | 115 / 305 |
| Disney | 19 / 99 | 30 / 218 | 39 / 400 |
| Ref | 161 / 5 | 331 / 24 | 500 / 44 |
| Defender | 1 / 467 | 1 / 744 | 2 / 1032 |
| Jockey | 260 / 6 | 540 / 7 | 837 / 13 |
| Contractor | 32 / 117 | 54 / 297 | 66 / 426 |
| Pickle | 150 / 5 | 362 / 25 | 601 / 23 |
| Dinner | 99 / 16 | 253 / 43 | 384 / 66 |
| Skipper | 18 / 79 | 16 / 188 | 23 / 265 |
| Bartender | 20 / 48 | 25 / 164 | 32 / 258 |
| Spreadsheet | 10 / 96 | 3 / 250 | 1 / 405 |
| Chef | 185 / 63 | 391 / 134 | 544 / 196 |
| Captain | 65 / 4 | 170 / 12 | 268 / 25 |
| Hiker | 146 / 7 | 346 / 9 | 514 / 16 |

## Turn order

Win shares by starting position, clockwise from first. The player who completes the last turn makes the final choice.

| Seats | v26 | v27 |
|---:|---|---|
| 2 | 49.5 / 50.5 | 49.0 / 51.0 |
| 4 | 25.5 / 23.3 / 25.2 / 26.1 | 25.3 / 23.3 / 25.1 / 26.3 |
| 6 | 17.5 / 16.7 / 16.1 / 18.2 / 16.0 / 15.6 | 18.1 / 17.1 / 15.1 / 18.1 / 16.0 / 15.6 |

## Reproduce

Run `node simulations/finale.mjs 1152 2,4,6` with Node 22 or newer from the repository root. The command prints one JSON record per table size. Each size uses 1,152 games with mixed strategies, rotating starting seats and the same seeds as [the interaction study](INTERACTION.md). Games overlap that study. Bots see only their hand and public state.

Policies differ during ordinary play. Each uses the same optimal finale. The study isolates the scoring consequence of adding the hand option while holding earlier actions fixed. It does not model how people may adapt their strategy or how long they will take to compare options. Small differences in subgroup win rates can be sampling noise.
