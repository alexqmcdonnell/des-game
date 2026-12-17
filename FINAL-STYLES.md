# v28 · Which strategies and cards won?

[Game rules](lineup.md) · [Simulation](simulations/final-styles.mjs) · [Previous strategy test](STRATEGIES.md)

**Planning ahead paid off most with four players.** Engine earned 28.5% of win credit and Rush earned 22.0%. Six players had the closest mix of styles. In duels the starter earned 53.2%, so alternate starts in a series.

**Doubling mattered in close finishes.** At four players, doubling supplied 16.7% of all stars but teams using a double earned 86.6% of win credit. Hiker scored the most stars per occupied spot. Ref and Captain contributed much of their value through other cards. For a physical playtest, watch how often players can break a strong pairing before the finale and how often the final substitution restores it.

These results show which combinations succeeded on finished teams. They cannot establish that chasing multipliers from the start is the best strategy.

## Who won?

Each percentage is win credit divided by seats for that style. Ties split one win equally. Brackets show approximate 95% confidence intervals. Equal shares would be 50%, 25% and 16.7%.

| Players | Balanced % | Rush % | Attack % | Engine % |
| --- | --- | --- | --- | --- |
| 2 | 52.0 [49.2, 54.9] | 45.4 [42.6, 48.2] | 49.5 [46.7, 52.4] | 53.0 [50.2, 55.9] |
| 4 | 25.3 [23.6, 27.0] | 22.0 [20.4, 23.7] | 24.2 [22.5, 25.9] | 28.5 [26.7, 30.3] |
| 6 | 16.3 [15.2, 17.4] | 15.8 [14.7, 16.9] | 17.5 [16.4, 18.7] | 17.0 [15.9, 18.1] |

| Players | Win shares clockwise from starter % | First minus last, points [95% CI] | Tie % | Mean turns | Closing % |
| --- | --- | --- | --- | --- | --- |
| 2 | 53.19, 46.81 | +6.39 [+2.38, +10.40] | 9.17 | 14.49 | 0 |
| 4 | 23.9, 26.33, 25.67, 24.1 | -0.19 [-2.94, +2.56] | 15.69 | 32.7 | 0 |
| 6 | 14.94, 17.3, 16.72, 18.9, 17, 15.14 | -0.20 [-2.35, +1.96] | 18.61 | 50.23 | 52.13 |

Closing means the draw pile ran out before all teams filled and at least one scoring-only turn was needed. Mean turns excludes extra plays and the final swap.

## How much did doubling matter?

A team counted as boosted if it earned at least one extra star from Ref or Captain. Winner credit uses the same split for ties. To check how much the result relied on doubling, we removed those extra stars from every final score and recalculated the winners. All boards and decisions stayed fixed. A changed result includes a new tie or a tie broken. The last column counts games where no original winner remained on top.

This measures the scoring effect on the layouts the bots chose. A game played from the start without doubles could produce different layouts.

| Players | Teams boosted % | Win credit on boosted teams % | Stars from doubling % | Changed result % | All winners new % |
| --- | --- | --- | --- | --- | --- |
| 2 | 62.2 | 76.23 | 17.3 | 39.49 | 24.35 |
| 4 | 62.64 | 86.6 | 16.7 | 69.35 | 48.8 |
| 6 | 60.61 | 90.83 | 16.12 | 79.07 | 59.72 |

## What each Des contributed

Each cell shows **stars on that spot / stars the team would lose if that spot were empty**. Values are averages over occupied spots after the finale. The second figure includes support for other Deses, such as a Captain doubling his teammate or a Defender feeding Hiker’s bonus. A Chef stack counts as one spot. The loss figures overlap and cannot be added. This comparison excludes the value of powers and blocks earlier in play.

| Role | 2 players | 4 players | 6 players |
| --- | --- | --- | --- |
| Doctor | 1.02 / 2.41 | 1.01 / 2.54 | 1.01 / 2.6 |
| DJ | 2.1 / 2.51 | 2.14 / 2.61 | 2.12 / 2.6 |
| Costco | 1.02 / 2.46 | 1.01 / 2.67 | 1.02 / 2.68 |
| Disney | 2.13 / 2.55 | 2.12 / 2.57 | 2.1 / 2.55 |
| Ref | 1.01 / 5.84 | 1.01 / 5.79 | 1.01 / 5.67 |
| Defender | 0 / 1.66 | 0 / 1.87 | 0 / 1.96 |
| Jockey | 3.91 / 4.85 | 3.89 / 4.87 | 3.87 / 4.81 |
| Contractor | 1.02 / 2.41 | 1.01 / 2.56 | 1.01 / 2.55 |
| Pickle | 4.39 / 4.66 | 4.25 / 4.55 | 4.17 / 4.45 |
| Dinner | 3.54 / 3.96 | 3.53 / 3.95 | 3.51 / 3.92 |
| Skipper | 2.75 / 3.05 | 2.7 / 3 | 2.69 / 3 |
| Bartender | 2.12 / 2.48 | 2.12 / 2.53 | 2.12 / 2.54 |
| Spreadsheet | 1.02 / 2.29 | 1.01 / 2.39 | 1.02 / 2.53 |
| Chef | 2.88 / 3.26 | 2.96 / 3.38 | 2.88 / 3.33 |
| Captain | 2.11 / 5.28 | 2.1 / 5.28 | 2.1 / 5.27 |
| Hiker | 5.44 / 6.62 | 5.4 / 6.57 | 5.37 / 6.46 |

## Reproduce

We ran 2,160 games at each size using the v28 72-card deck with eight Chefs, Defender protection, one shuffled deck and final hand replacements. The four policies prioritize a mix of goals, immediate stars, attacks or planning ahead. Each decision uses the acting seat’s hand and public information. See the [policy study](STRATEGIES-26.md) for the weights.

All 12 ordered duel pairings ran 180 times, all 24 four-player orders ran 90 times, and all 1,080 six-player orders ran twice. Each six-player game includes every style and a second copy of two styles. Every style had equal exposure to each position. Intervals treat a whole game as one independent observation, including when a style appears twice. These exploratory intervals describe simulation noise and do not predict human win rates.

From the v28 checkout run the [simulation](simulations/final-styles.mjs) with Node.

```sh
for size in 2 4 6; do
  node simulations/final-styles.mjs "$size" 2160
done
```
