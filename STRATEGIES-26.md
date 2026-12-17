# How four strategies performed in Des of All Trades

[Game rules](lineup.md) · [Opening hands](OPENING.md) · [Archived simulation code](https://github.com/alexqmcdonnell/des-game/blob/74d5f68/simulations/styles.mjs) · [Current study](STRATEGIES.md)

**In duels, rotate the starting player.** The opener earned 53.4% of win credit in v26. Rush led early on stars but won only 45.4% overall. Its hardest matchup was Engine, which earned 55.9% against it.

**For mixed strategies, try four players.** Each v26 style earned between 24.3% and 25.9% of win credit. All four estimates were compatible with an even split. In v25 the range was 22.9% to 27.6%. The gap between starting and last seat also narrowed, while the average game stayed close to 32 turns.

Attack’s preference was visible when it held a direct attack. In four-player v26 games it chose those cards on 67.8% of opportunities, compared with 43.0% for Rush. Across regular turns with multiple options, Attack disagreed with Balanced only 3.2% of the time. Rush disagreed 19.0% of the time. To make the bots feel more distinct, test different target priorities or how long each bot holds Defender.

**At six players, explain the scoring-only finish before dealing.** It came up in 50.1% of v26 games, down from 74.3%. The first and last seats were much closer this time. Rush had the highest share at 17.7%, but its change from v25 is too small to distinguish from sampling noise.

The v26 update replaced the three starter piles with one full shuffle. It also added copies of Disney and Defender, removed copies of Bartender and Spreadsheet, and changed the printed stars on Disney, Chef and Jockey. See [Opening hands](OPENING.md) for a separate comparison holding the cards constant.

## Win share by style

| Players | Style | v25 % [95% CI] | v26 % [95% CI] | Change in percentage points [95% CI] |
| --- | --- | --- | --- | --- |
| 2 | Balanced | 51.2 [49.2, 53.2] | 51.3 [49.3, 53.4] | +0.2 [-2.6, 3.0] |
| 2 | Rush | 47.2 [45.2, 49.2] | 45.4 [43.3, 47.4] | -1.8 [-4.7, 1.0] |
| 2 | Attack | 51.2 [49.2, 53.2] | 50.3 [48.3, 52.3] | -0.9 [-3.8, 1.9] |
| 2 | Engine | 50.4 [48.4, 52.4] | 53.0 [51.0, 55.0] | +2.6 [-0.2, 5.4] |
| 4 | Balanced | 26.1 [24.8, 27.3] | 24.4 [23.2, 25.6] | -1.7 [-3.4, 0.0] |
| 4 | Rush | 27.6 [26.3, 28.8] | 25.9 [24.6, 27.1] | -1.7 [-3.5, 0.1] |
| 4 | Attack | 23.5 [22.3, 24.7] | 25.4 [24.2, 26.6] | +1.9 [0.2, 3.6] |
| 4 | Engine | 22.9 [21.7, 24.1] | 24.3 [23.1, 25.5] | +1.4 [-0.2, 3.1] |
| 6 | Balanced | 16.2 [15.4, 17.0] | 17.0 [16.2, 17.8] | +0.8 [-0.4, 1.9] |
| 6 | Rush | 18.4 [17.6, 19.2] | 17.7 [16.9, 18.5] | -0.7 [-1.8, 0.5] |
| 6 | Attack | 16.0 [15.2, 16.8] | 16.2 [15.4, 17.0] | +0.2 [-0.9, 1.4] |
| 6 | Engine | 16.1 [15.3, 16.9] | 15.8 [15.0, 16.6] | -0.3 [-1.4, 0.8] |

## Two-player matchups

Each result gives the share of wins earned by the first named style, combining both starting positions.

| First style vs second | First style v25 % [95% CI] | First style v26 % [95% CI] |
| --- | --- | --- |
| Balanced vs Rush | 53.0 [49.5, 56.5] | 54.0 [50.6, 57.5] |
| Balanced vs Attack | 50.8 [47.2, 54.3] | 51.7 [48.3, 55.2] |
| Balanced vs Engine | 49.8 [46.3, 53.3] | 48.3 [44.8, 51.8] |
| Rush vs Attack | 46.1 [42.6, 49.6] | 46.0 [42.5, 49.5] |
| Rush vs Engine | 48.4 [44.9, 51.9] | 44.1 [40.6, 47.6] |
| Attack vs Engine | 50.6 [47.0, 54.1] | 48.6 [45.1, 52.1] |

## What the bots did

Read each arrow as v25 → v26. Each percentage has its own denominator.

- **Different pick** compares the bot’s chosen card with Balanced on the same hand, board, public log and random state. Only regular turns with at least two different options count, including passes. Playing a duplicate of the same Des counts as agreement. This excludes placement choices.
- **Attack choice** is how often the bot chose Skipper, Bartender or Spreadsheet when at least one was in hand. These are the three direct attacks whose value changes with the style’s attack weight. This measures card selection even if an attack had no target or was blocked.
- **Audit guesses correct** counts individual guesses. **FastPass** is Disney’s share of plays. The attack and Disney figures include extra plays and exclude scoring-only turns.
- **Early stars** are the team score at the start of that seat’s third turn. **Final stars** include the last swap.

| Players | Style | Different pick % | Attack choice % | Audit guesses correct % | FastPass % | Early stars | Final stars |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | Balanced | 0 → 0 | 49.59 → 47.13 | 73.44 → 70.49 | 5.74 → 10.17 | 4.53 → 3.85 | 16.5 → 15.46 |
| 2 | Rush | 18.76 → 18.29 | 38.88 → 34.89 | 42.27 → 42.54 | 5.89 → 10.36 | 4.69 → 4.01 | 16.38 → 15.15 |
| 2 | Attack | 4.15 → 3.71 | 61.27 → 56.72 | 69.89 → 71.04 | 5.41 → 10 | 4.46 → 3.83 | 16.42 → 15.39 |
| 2 | Engine | 11.2 → 9.59 | 50.38 → 47.73 | 83.52 → 84.35 | 5.08 → 9.82 | 4.34 → 3.7 | 16.42 → 15.44 |
| 4 | Balanced | 0 → 0 | 59.7 → 57.57 | 58.5 → 62.42 | 5.76 → 10.21 | 3.72 → 3.21 | 15.73 → 15.46 |
| 4 | Rush | 20.64 → 19 | 44.83 → 43.03 | 38.53 → 41.34 | 6.32 → 10.37 | 3.6 → 3.22 | 15.85 → 15.61 |
| 4 | Attack | 4.24 → 3.17 | 75.75 → 67.76 | 53.13 → 60.47 | 5.67 → 10.39 | 3.64 → 3.21 | 15.54 → 15.53 |
| 4 | Engine | 10.53 → 9.3 | 60.09 → 57.66 | 64.85 → 68.58 | 5.09 → 9.59 | 3.56 → 3.09 | 15.48 → 15.44 |
| 6 | Balanced | 0 → 0 | 62.28 → 59.23 | 51.45 → 58.22 | 6.28 → 10.44 | 3.1 → 2.88 | 14.15 → 15.49 |
| 6 | Rush | 21.52 → 19.22 | 45.67 → 45.07 | 37.27 → 40.97 | 7 → 10.62 | 3.14 → 2.89 | 14.47 → 15.6 |
| 6 | Attack | 4.82 → 3.07 | 76.63 → 71.82 | 47.45 → 57.17 | 6.14 → 10.28 | 3.16 → 2.93 | 14.18 → 15.45 |
| 6 | Engine | 11.13 → 9.44 | 61.27 → 60.48 | 58.52 → 62.85 | 5.01 → 10 | 3.06 → 2.84 | 14.17 → 15.36 |

## Starting position

A positive gap favors the starter. Turn counts include scoring-only turns after deck exhaustion. Extra plays within a turn and the final swap do not count as turns.

| Players | Rules | Win % starting at the first player, clockwise | First minus last, points [95% CI] | Mean turns | Scoring-only finish % |
| --- | --- | --- | --- | --- | --- |
| 2 | v25 | 54.8, 45.2 | +9.7 [6.8, 12.5] | 13.49 | 0 |
| 2 | v26 | 53.4, 46.6 | +6.8 [3.9, 9.6] | 14.25 | 0 |
| 4 | v25 | 22.5, 25.2, 25.8, 26.5 | -4.0 [-6.0, -2.0] | 31.62 | 0.19 |
| 4 | v26 | 24.4, 24.7, 25.6, 25.3 | -0.9 [-2.9, 1.0] | 31.96 | 0.05 |
| 6 | v25 | 15.3, 15.9, 16.1, 16.4, 16.9, 19.5 | -4.2 [-5.9, -2.6] | 50.5 | 74.28 |
| 6 | v26 | 15.8, 16.6, 17.6, 17.3, 15.9, 16.6 | -0.8 [-2.4, 0.8] | 49.52 | 50.07 |

## How the strategies differ

All four bots use the same rules, public attack information, hand protection, placement search and final-swap solver. They differ in three weights when choosing what to play. Rush aims for immediate value. Attack values damage to a rival more highly. Engine looks for a good follow-up from the cards left in hand. Balanced gives weight to both. The memory window for Spreadsheet also varies. No style sees an unrevealed rival hand.

| Style | Weight on the next play | Weight on direct attacks | Public log entries remembered for Audit |
| --- | ---: | ---: | ---: |
| Balanced | 0.43 | 0.74 | 20 |
| Rush | 0 | 0.35 | 9 |
| Attack | 0.43 | 1.25 | 16 |
| Engine | 0.64 | 0.74 | 26 |

These weights affect ordinary decisions. A potential game-ending move, Disney's extra play or a defender reaction can use a different calculation. The bots all face the same uncertainty about blocks and Rock, Paper, Scissors.

## Method and limits

We ran 4,320 mixed games for each table size and version, 25,920 in all. For each seed we replayed the same style order, first seat and random-number seed against v25 (`1e2e4b2`) and v26. The decks and deal procedures differ, so an identical seed produces different hands. The comparison measures the whole update. It cannot isolate any one change to a card.

- In duels, each pair met 720 times per version and started 360 times each. Four-player games used all 24 orders 180 times each.
- Six-player games had all four styles plus a second seat for each of two styles. All 1,080 distinct clockwise orders appeared four times. Every style got the same number of games in each turn position.
- Each tied winner receives an equal fraction of one win. A style’s rate is its total win credit divided by its seats. Equal shares would be 50%, 25% and 16.7%.
- Brackets show approximate 95% confidence intervals. The unit for uncertainty is a whole game, keeping duplicate styles and both ends of a seat comparison together. Version changes use matched seeds. These are exploratory intervals without a correction for multiple comparisons. They describe variation among simulated deals, not population estimates for human play.

### Reproduce

Run from commit `74d5f68` with Node and Git history containing `1e2e4b2`. The script reads the older engine from Git into a temporary directory and removes it when done. It uses the working tree for the newer version. Use this v26 checkout to reproduce the published numbers.

```sh
for size in 2 4 6; do
  node simulations/styles.mjs "$size" 4320
done
```

Each JSON interval lists the estimate, lower bound and upper bound. The printed card list records stars and copies in ID order.
