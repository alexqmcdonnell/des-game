# How many Chefs belong in Des of All Trades?

**Keep nine Chefs in the 72-card deck for the next playtest.** At four players, five copies produced a stack in just under half of games. Nine copies brought that to 88%, with 38.5% of players building at least one stack. Going from eight to nine let another six players per hundred build a stack without materially changing game length.

The opening deal showed little advantage for Chef holders. With nine copies, players dealt a Chef won 48.2% at two players, 24.2% at four and 16.2% at six. The equal-share benchmarks are 50%, 25% and 16.7%. Players who eventually built stacks did a little better than that in the larger games. Watch whether human opponents can counter stacks as easily as the bots did, particularly under Captain.

## What happened in 10,800 games

Each row covers 1,200 games with the v21 rules and default unlimited hands. A stack means at least two Chefs in one spot. Access means a player had two Chefs in hand, or one in hand and a Chef on the board, at a play decision before closing. Builders and access are percentages of all player seats. The two win columns average individual win credit conditional on building a stack or starting with a Chef. Tied winners split the credit.

| Players | Chefs | Games with a stack | Access | Builders | Builder wins | Opening Chef wins | Stars per surviving stack | Turns per game | Closing games |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 5 | 26.17% | 18.67% | 14.13% | 45.13% | 46.45% | 3.90 | 12.93 | 0 |
| 2 | 8 | 52.17% | 37.67% | 31.33% | 48.01% | 47.22% | 4.31 | 13.12 | 0 |
| 2 | 9 | 57.83% | 43.58% | 35.79% | 49.13% | 48.24% | 4.54 | 13.05 | 0 |
| 4 | 5 | 48.83% | 19.15% | 14.23% | 24.72% | 23.46% | 4.05 | 28.80 | 0 |
| 4 | 8 | 84.08% | 41.52% | 32.52% | 26.16% | 23.86% | 3.98 | 29.17 | 1 |
| 4 | 9 | 88.42% | 47.63% | 38.50% | 27.34% | 24.23% | 4.17 | 29.19 | 2 |
| 6 | 5 | 63.50% | 17.15% | 12.88% | 17.59% | 14.96% | 3.76 | 43.95 | 643 |
| 6 | 8 | 93.58% | 37.00% | 28.60% | 19.08% | 15.77% | 3.81 | 44.01 | 702 |
| 6 | 9 | 96.75% | 44.08% | 34.65% | 17.98% | 16.16% | 3.88 | 43.96 | 687 |

At four players and nine Chefs, the tallest stack was two in 655 games, three in 353, four in 46, five in six and six in one. In 139 games nobody stacked. Stack scoring includes Captain’s double. Games with a stack still present at the finish made up 76.17% of this sample.

**Six-player tables frequently emptied the draw pile.** With nine Chefs, 687 of 1,200 games entered the scoring-only closing phase. Reducing the Chef count to five still left a majority of games reaching that phase. Test the feel of this ending separately.

## Method and limits

Every game used the same Balanced policy for all players. The bots could see their own hands and public events. They bundled all available copies when starting a stack. Adding one Chef to an existing stack cost a later play. Games used the same seed sequence per configuration and rotated the first player. The script verified the inventory of each role and six occupied spots per player at every finish.

The five-copy comparison uses the earlier deck mix with the current powers and printed stars. To reach eight, replace one Hiker, Captain and DJ with Chefs. For nine, also replace one Ref. These substitutions change the availability of other combos. Players who draw more cards or get more turns may also have more chances to build stacks. The win rates describe what these bots did and cannot isolate the effect of one card.

Run each allocation in a separate Node process so DJ’s cached arrangements use the correct deck size.

```sh
node lineup-chef.mjs 5 1200
node lineup-chef.mjs 8 1200
node lineup-chef.mjs 9 1200
```
