# What the final hand replacement changes

[Rules](lineup.md) · [Study code](simulations/styles.mjs) · [Previous strategy study](STRATEGIES-26.md)

**The new finale rewarded planning ahead at four players.** With the same hands and boards, Engine went from 24.0% to 27.1% of win credit. Rush fell from 26.1% to 22.1%. Balanced and Attack both finished near 25%. The four turn positions stayed close, from 24.6% to 25.3%.

Engine arrived with 3.46 cards in hand on average, compared with 3.09 for Rush. Engine improved on its best board swap by replacing from hand almost 70% of the time. Rush did so about half the time. The study cannot separate hand size from the quality of the cards held back.

**In duels, alternate the starting player.** The starter earned 53.0% of win credit. Engine led and Rush trailed under both rules. Their individual changes in duels were small relative to the uncertainty.

**Six players had the closest mix of styles.** Win shares ranged from 16.4% to 17.0%. The finale still had a large effect on individual games. In 18.6%, none of the v26 winners retained even a share of the win.

## How often one card changed the result

A player can keep the current team, swap two teammates or replace one teammate with a card from hand. Replacements only score. The bots chose a replacement only when it strictly beat both other approaches.

A **changed result** includes changes to a tie. **All winners new** means no original winner still had a share of the win. The denominator for each of those columns is games.

| Players | Seats replacing % | Games with a replacement % | Changed result % | All winners new % | Tied finish v26 → v27 % |
| --- | --- | --- | --- | --- | --- |
| 2 | 58.03 | 81.85 | 17.5 | 5.69 | 8.47 → 7.87 |
| 4 | 61.35 | 97.92 | 37.5 | 13.61 | 17.92 → 16.3 |
| 6 | 59.54 | 99.54 | 43.8 | 18.56 | 19.91 → 18.66 |

## Win share by style

A tie divides one win equally among all winners. The reference rates for an even split are 50%, 25% and 16.7%. Brackets show approximate 95% confidence intervals.

| Players | Style | v26 % | v27 % | Paired change in percentage points |
| --- | --- | --- | --- | --- |
| 2 | Balanced | 52.2 [49.37, 55.07] | 53.0 [50.15, 55.87] | 0.8 [-0.93, 2.51] |
| 2 | Rush | 44.1 [41.25, 46.90] | 43.3 [40.52, 46.15] | -0.7 [-2.56, 1.08] |
| 2 | Attack | 49.6 [46.77, 52.49] | 48.9 [46.01, 51.77] | -0.7 [-2.40, 0.92] |
| 2 | Engine | 54.1 [51.23, 56.92] | 54.8 [51.92, 57.61] | 0.7 [-1.11, 2.50] |
| 4 | Balanced | 24.2 [22.49, 25.87] | 25.4 [23.71, 27.17] | 1.3 [-0.04, 2.56] |
| 4 | Rush | 26.1 [24.33, 27.79] | 22.1 [20.50, 23.76] | -3.9 [-5.22, -2.64] |
| 4 | Attack | 25.7 [24.00, 27.47] | 25.4 [23.62, 27.10] | -0.4 [-1.68, 0.94] |
| 4 | Engine | 24.0 [22.35, 25.70] | 27.1 [25.30, 28.84] | 3.0 [1.75, 4.34] |
| 6 | Balanced | 16.6 [15.43, 17.66] | 16.5 [15.38, 17.62] | -0.1 [-0.92, 0.82] |
| 6 | Rush | 18.3 [17.18, 19.48] | 16.4 [15.31, 17.57] | -1.9 [-2.76, -1.01] |
| 6 | Attack | 16.2 [15.14, 17.36] | 16.8 [15.64, 17.90] | 0.5 [-0.39, 1.43] |
| 6 | Engine | 15.5 [14.45, 16.63] | 17.0 [15.83, 18.09] | 1.4 [0.52, 2.32] |

## How each style reached the finale

**Hand** is the mean number of cards available at the final decision. **Replaced** and **kept** are the percentages of v27 seats that replaced from hand or made no change. The rest swapped two teammates. **Gain** averages extra stars over the best v26 choice, including zeroes.

**Attack** counts selection of Skipper, Bartender or Spreadsheet when one was available. **Different** compares the bot’s regular card pick with Balanced on the same hand, board, public history and random state. We count only turns with multiple distinct options, including passing. This excludes placement choices.

| Players | Style | Hand | Replaced % | Kept % | Gain ★ | Final ★ v26 → v27 | Attack % | Different % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | Balanced | 3.19 | 58.52 | 21.94 | 1.19 | 15.36 → 16.55 | 46.54 | 0 |
| 2 | Rush | 3.09 | 49.17 | 23.7 | 1.01 | 15.19 → 16.2 | 34.35 | 18.56 |
| 2 | Attack | 3.17 | 59.91 | 21.76 | 1.18 | 15.33 → 16.51 | 56.35 | 3.76 |
| 2 | Engine | 3.35 | 64.54 | 17.5 | 1.31 | 15.49 → 16.8 | 48.91 | 9.61 |
| 4 | Balanced | 3.24 | 64.12 | 19.54 | 1.28 | 15.46 → 16.75 | 57.54 | 0 |
| 4 | Rush | 3.09 | 49.77 | 23.43 | 0.95 | 15.6 → 16.55 | 43.03 | 18.63 |
| 4 | Attack | 3.25 | 61.76 | 19.4 | 1.26 | 15.55 → 16.81 | 67.49 | 3.25 |
| 4 | Engine | 3.46 | 69.77 | 14.63 | 1.48 | 15.43 → 16.9 | 57.99 | 9.19 |
| 6 | Balanced | 3.22 | 60.86 | 19.44 | 1.26 | 15.49 → 16.74 | 59.36 | 0 |
| 6 | Rush | 3.05 | 49.63 | 22.56 | 0.98 | 15.61 → 16.59 | 44.79 | 19.33 |
| 6 | Attack | 3.21 | 60.83 | 18.7 | 1.25 | 15.47 → 16.72 | 72.09 | 3.08 |
| 6 | Engine | 3.4 | 66.85 | 15.56 | 1.42 | 15.35 → 16.77 | 61.23 | 9.67 |

## Two-player matchups

The first named style’s share combines both starting positions.

| Matchup | v26 % | v27 % | Paired change in percentage points |
| --- | --- | --- | --- |
| Balanced vs Rush | 56.5 [51.68, 61.37] | 56.7 [51.80, 61.53] | 0.1 [-2.78, 3.06] |
| Balanced vs Attack | 51.7 [46.69, 56.64] | 52.4 [47.34, 57.38] | 0.7 [-2.15, 3.54] |
| Balanced vs Engine | 48.5 [43.52, 53.42] | 50.0 [45.04, 54.96] | 1.5 [-1.63, 4.69] |
| Rush vs Attack | 46.9 [42.02, 51.87] | 44.4 [39.53, 49.36] | -2.5 [-5.55, 0.55] |
| Rush vs Engine | 41.8 [36.92, 46.69] | 42.2 [37.37, 47.07] | 0.4 [-3.06, 3.89] |
| Attack vs Engine | 47.5 [42.56, 52.44] | 43.5 [38.53, 48.41] | -4.0 [-6.70, -1.35] |

## Starting position

A positive gap favors the starting player. Seats are listed clockwise from the starter.

| Players | Rules | Clockwise win shares % | First minus last, percentage points |
| --- | --- | --- | --- |
| 2 | v26 | 54.1, 45.9 | 8.2 [4.17, 12.22] |
| 2 | v27 | 53.0, 47.0 | 5.9 [1.88, 9.97] |
| 4 | v26 | 23.8, 24.9, 26.0, 25.3 | -1.5 [-4.30, 1.23] |
| 4 | v27 | 24.8, 25.3, 25.3, 24.6 | 0.2 [-2.58, 3.01] |
| 6 | v26 | 15.8, 16.4, 17.0, 17.4, 16.7, 16.7 | -0.9 [-3.17, 1.31] |
| 6 | v27 | 15.1, 17.2, 17.0, 17.4, 16.0, 17.3 | -2.2 [-4.44, 0.08] |

## Method

We played 2,160 paired deals at each table size for 12,960 games in total. Each seed ran once with v26 (`0cd6a9d`) and once with v27. The checks required the same hands and board positions before each seat’s final decision. The first 16 options remained unchanged. The new hand replacements followed those options. The bot took the first highest-scoring choice, keeping the existing team on ties whenever possible.

The bots used the same policies for both versions. Rush prioritizes immediate stars. Attack puts extra weight on damage. Engine looks furthest ahead on the next play. Balanced trades off those objectives. They also remember different amounts of public history when estimating rival hand sizes. No style reads hidden hands. These results isolate the effect of the new final decision under existing strategies. People who deliberately save cards for the finale could play differently.

- Each duel pairing met 360 times per version, with 180 starts apiece. All 24 four-player orders ran 90 times each.
- At six players, each table used all four styles plus a second copy of two styles. All 1,080 distinct clockwise orders ran twice. Every style got equal exposure to every position.
- Rates use win credit divided by seat count. Confidence intervals use whole games as clusters to keep repeated styles and seat comparisons together. Version changes use paired differences in the same game-level contributions. The intervals describe simulation uncertainty, without adjustment for multiple comparisons.

The v26 column uses the same 2,160 seeds per table as v27. The [earlier report](STRATEGIES-26.md) used twice as many seeds, so estimates will differ.

## Reproduce

From the v27 checkout with Node and Git history including `0cd6a9d`, run the following commands. The script temporarily reads the v26 modules from Git and uses the active checkout for v27.

```sh
for size in 2 4 6; do
  node simulations/styles.mjs "$size" 2160
done
```

JSON interval arrays list the estimate, lower bound and upper bound. Changes use unrounded rates.
