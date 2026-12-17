# FastPass trial · Draw after the extra play

**Trial text.** You may play one more Des. If you do, resolve his power, then draw one card. Another Disney gives no extra play.

**Try this at two or four players before changing the shared rule.** The extra draw reduced turns with only one or two cards to choose from at every table size. In duels it raised win credit for seats dealt Disney by about five percentage points. At four players it gave those seats about one more card for the finale, while the effect on wins remained uncertain.

The cost showed up at six players. The scoring-only finish rose from 50% to 75% of games. Seats dealt Disney earned essentially the same win credit under both rules. In 103 cases the extra play resolved after the deck had run out, so the promised draw could not happen.

## Does the deal give anyone an edge?

Each arrow reads **v27 → draw after FastPass**. Groups are fixed when the first three cards are dealt, before the normal turn draw. Seats without Disney can still acquire him later. Tied winners split one win equally.

| Players | Disney in first three | Seats per rule | Win % | Paired change in points [95% CI] | Final hand | Final stars |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | Yes | 857 | 47.55 → 52.51 | +4.96 [+1.03, +8.89] | 2.67 → 3.76 | 16.13 → 16.89 |
| 2 | No | 3463 | 50.61 → 49.38 | -1.23 [-2.20, -0.25] | 3.34 → 3.83 | 16.7 → 16.88 |
| 4 | Yes | 1706 | 22.64 → 23.87 | +1.23 [-1.17, +3.63] | 2.87 → 3.89 | 16.59 → 17.01 |
| 4 | No | 6934 | 25.58 → 25.28 | -0.30 [-0.89, +0.29] | 3.36 → 3.98 | 16.9 → 17.21 |
| 6 | Yes | 2552 | 15.16 → 15.07 | -0.09 [-1.78, +1.60] | 2.92 → 3.87 | 16.54 → 16.53 |
| 6 | No | 10408 | 17.04 → 17.06 | +0.02 [-0.39, +0.44] | 3.29 → 3.75 | 16.69 → 16.62 |

The gap subtracts the win rate of seats without Disney from those with Disney. Values are percentage points.

| Players | v27 gap [95% CI] | Trial gap [95% CI] | Change in gap [95% CI] |
| --- | --- | --- | --- |
| 2 | -3.06 [-6.68, +0.56] | +3.13 [-0.51, +6.77] | +6.19 [+1.28, +11.09] |
| 4 | -2.94 [-5.03, -0.84] | -1.41 [-3.58, +0.77] | +1.53 [-1.46, +4.53] |
| 6 | -1.87 [-3.38, -0.37] | -1.99 [-3.50, -0.47] | -0.11 [-2.22, +1.99] |

## Pace and card supply

Short hands count the mean number of regular turns per game with only one or two cards to choose from after drawing. **Empty deck** includes a final draw that immediately ends regular play. **Closing** counts games that need the scoring-only finish. **Replacement** counts seats using a card from hand at the finale.

| Players | Turns | Short hands | Final hand | Empty deck % | Closing % | Replacement % |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | 14.27 → 14.21 | 0.95 → 0.34 | 3.21 → 3.82 | 0 → 0 | 0 → 0 | 58.59 → 64.61 |
| 4 | 32.07 → 32 | 2.28 → 0.6 | 3.26 → 3.96 | 0 → 0.32 | 0 → 0.23 | 60.56 → 66.38 |
| 6 | 49.59 → 47.27 | 3.65 → 0.99 | 3.22 → 3.77 | 54.81 → 78.89 | 49.95 → 74.68 | 59.5 → 66 |

In the trial, a FastPass activation can yield no play if the hand is empty or if the player declines. A completed extra play can still yield no draw if the deck has run out.

| Players | Activations | No card left in hand | Declined | Extras played | Cards drawn | Deck empty at reward |
| --- | --- | --- | --- | --- | --- | --- |
| 2 | 3460 | 2 | 73 | 3385 | 3385 | 0 |
| 4 | 7905 | 4 | 88 | 7813 | 7812 | 1 |
| 6 | 11963 | 7 | 76 | 11880 | 11777 | 103 |

## Strategy and seat effects

| Players | Balanced % | Rush % | Attack % | Engine % | Starting player % |
| --- | --- | --- | --- | --- | --- |
| 2 | 51.2 → 53.29 | 42.59 → 43.06 | 52.13 → 49.86 | 54.07 → 53.8 | 52.71 → 51.5 |
| 4 | 25.2 → 25.42 | 23.03 → 24.85 | 25.71 → 24.92 | 26.07 → 24.81 | 25.57 → 23.97 |
| 6 | 15.6 → 17.14 | 15.78 → 15.52 | 17.5 → 16.85 | 17.79 → 17.16 | 17.32 → 15.88 |

At four players the trial put all four styles between 24.8% and 25.5%. At every table size the paired 95% interval for each individual style’s change included zero. No policy was retuned for the trial.

## Method

The [reproducible script](simulations/fastpass-draw.mjs) runs v27 against a temporary copy of its engine. The script checks the source before inserting a single reward after the extra play and its power finish. It verifies bonus draw attempts against actual completed extras. Directed checks cover skipping, no card to play, an extra Disney, Costco and deck exhaustion.

Each player count had 2,160 paired deals for 12,960 full games overall. Each pair started from identical hands, deck order, starting seat and style assignment. Every ordered pairing in duels, every four-style order at four players, and all 1,080 six-player orders containing all styles with two repeated appeared equally often. The trial kept the existing policies, including their valuations of Disney. Bots could react to the extra card but did not anticipate a new reward when choosing Disney.

Win rates count each seat once. Approximate 95% intervals use whole deals as clusters and compare matching deal seeds. They are exploratory and unadjusted for multiple comparisons. Assignment to the two groups follows the natural deal. Comparisons between those groups include the opportunity cost of getting Disney instead of another card. The [guaranteed-first-draw study](DISNEY-VALUE.md) asks a different question.

Run from the v27 checkout with Node. The trial uses five copies of two-star Disney, three cards dealt from one shuffled deck, normal start-of-turn draws and a final replacement option.

```sh
for size in 2 4 6; do
  node simulations/fastpass-draw.mjs "$size" 2160
done
```
