# Opening hands in Des of All Trades

[Rules](lineup.md) · [Opening simulation](simulations/opening.mjs) · [Strategy results](STRATEGIES.md)

**Keep the full shuffle for the next playtest.** Deal three cards to each player, then draw one at the start of every regular turn. This gives players many more possible opening hands. At four players, a rival interaction occurred in round one in 98.8% of games, up from 72.4% with separate piles. Nearly 98% of first decisions still offered at least three different roles.

There are two tradeoffs. Starter piles guaranteed a scoring combination. With the shuffle, fewer than half the starting hands have one before the first draw. And despite more varied hands, bots concentrated their opening moves on Disney, Pickle and Dinner. Together they accounted for 55.5% of first plays at four players.

**Watch the first Rally.** At four players, the opening seat chose Pickle 19.3% of the time with the full shuffle. Winning that Rally earns nothing because the rival has no teammate to steal. Losing still risks Pickle. Try allowing the challenge only when the rival has a teammate. This study kept the original Rally rule.

## Three cards before anyone acts

These are exact probabilities for one seat at any table size. The old piles use the current v26 card counts and values, so this comparison isolates the deal.

| Property of the three cards | Starter piles | One shuffled deck |
| --- | ---: | ---: |
| Possible hands by role, ignoring order | 18 | 815 |
| Repeated role | 0% | 16.40% |
| At least two different roles with printed stars | 87.04% | 90.46% |
| No printed stars | 0% | 0.37% |
| Holds Defender | 46.67% | 26.76% |
| Holds Skipper, Bartender or Spreadsheet | 0% | 33.42% |
| Holds two or more of those attack cards | 0% | 3.94% |
| Has a draw, extra play or hand interaction | 53.33% | 65.08% |
| Can earn an adjacency bonus with two cards | 100% | 44.70% |
| Can earn at least two extra stars with two cards | 88.89% | 30.38% |
| Best two-card score reaches five stars | 25% | 36.46% |
| Average best two-card score | 4.38 | 4.32 |

The draw, extra play and hand interaction group is Doctor, Costco, Disney, Contractor and Dinner. These powers have something to do even before any rival builds a team. A Dinner request can still miss, and a rival may block. A card worth zero on its own can still score with a neighbor or stop an attack.

For each possible hand, we scored each pair vertically with the real rules. A vertical edge allows every possible two-card adjacency bonus, including Captain’s double. A Chef stack was also considered. The pair score uses only those two cards, before any draw, power or rival intervention.

## First decision after the draw

Each seat draws one on its turn. Earlier players may already have taken a card from a later seat or caused it to use Defender. These averages include every seat’s first regular choice. The final column shows the actual team score after two full rounds, including attacks and blocks.

| Players | Deal | Distinct roles | Any duplicate % | Under 3 roles % | 2+ positive roles % | Bonus pair % | Best pair ★ | After round two ★ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | Piles | 3.81 | 18.84 | 0.2 | 97.69 | 99.68 | 5.11 | 4.96 |
| 2 | Shuffle | 3.66 | 31.08 | 3.1 | 97.77 | 57.62 | 4.93 | 4.14 |
| 4 | Piles | 3.84 | 16.14 | 0.11 | 97.8 | 99.7 | 5.09 | 4.48 |
| 4 | Shuffle | 3.66 | 30.74 | 2.62 | 97.77 | 57.78 | 4.91 | 3.47 |
| 6 | Piles | 3.86 | 14.1 | 0.08 | 98.24 | 99.8 | 5.08 | 4.18 |
| 6 | Shuffle | 3.66 | 30.89 | 2.41 | 97.77 | 57.92 | 4.9 | 3.15 |

## What could the player do?

All cards can enter an empty spot. A weak hand and a power without a target are different problems.

- **Low options** flags fewer than two distinct roles that offer an immediate action or at least two printed stars. We count Doctor, Costco, Disney, Contractor and Dinner as immediate actions. We also count Skipper, Bartender and Spreadsheet with a possible target. We exclude Pickle without a potential prize and a team attack that cannot resolve. This is a rough measure of immediate choices. It misses longer-term setups such as playing Ref for a later Jockey.
- A **stalled attack** is Skipper, Bartender or Spreadsheet with no rival teammate available, or Bartender without a gift. The holds and plays columns use all first decisions as the denominator. **No-prize Rally** counts picking Pickle when every rival team is empty. These cards still score.
- **Interaction** counts games with at least one rival hand choice, Rally challenge or team target in round one, including extra plays and blocked attempts. A challenge counts even if there is no prize. **Blocks** are actual Defender reactions that round. **Top three** is the share of first choices taken by the three most popular roles for that deal and table size.

| Players | Deal | Low options % | Holds stalled attack % | Plays stalled attack % | No-prize Rally % | Interaction % | Blocks per game | Top three % |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | Piles | 27.01 | 6.94 | 2.43 | 5.22 | 37.55 | 0.12 | 52.58 |
| 2 | Shuffle | 20.8 | 22.84 | 4.22 | 12.21 | 83.29 | 0.14 | 58.01 |
| 4 | Piles | 24.38 | 3.93 | 1.28 | 2.47 | 72.41 | 0.36 | 48.76 |
| 4 | Shuffle | 14.97 | 11.92 | 2.27 | 5.75 | 98.77 | 0.44 | 55.45 |
| 6 | Piles | 22.79 | 2.99 | 1.1 | 1.8 | 90.07 | 0.72 | 44.94 |
| 6 | Shuffle | 12.61 | 7.84 | 1.43 | 3.6 | 99.95 | 0.8 | 55.52 |

## Which Des did the bots play first?

Each row gives the share of regular first plays in percent, from starter piles → full shuffle. This includes each seat once per game. It excludes extra plays and defensive reactions.

| Des | 2 players | 4 players | 6 players |
| --- | --- | --- | --- |
| Doctor | 14.76 → 5.07 | 14.43 → 4.94 | 13.66 → 4.71 |
| DJ | 2.2 → 3.7 | 2.62 → 3.47 | 2.99 → 3.34 |
| Costco | 8.82 → 2.01 | 8.36 → 1.8 | 7.88 → 1.8 |
| Disney | 7.21 → 22.79 | 7.63 → 23.05 | 8.89 → 23.29 |
| Ref | 0.73 → 0.25 | 0.68 → 0.22 | 0.64 → 0.22 |
| Defender | 0 → 0.05 | 0 → 0.02 | 0 → 0.01 |
| Jockey | 0 → 0.03 | 0 → 0.05 | 0 → 0.02 |
| Contractor | 3.47 → 5.28 | 4.24 → 4.92 | 4.75 → 4.88 |
| Pickle | 8.67 → 21.28 | 9.28 → 19.16 | 9.75 → 18.52 |
| Dinner | 5.83 → 13.94 | 6.64 → 13.23 | 7.01 → 13.71 |
| Skipper | 2.67 → 4.91 | 2.86 → 4.25 | 3.51 → 4.04 |
| Bartender | 2.47 → 3.61 | 3.51 → 5.38 | 4.21 → 5.75 |
| Spreadsheet | 1.17 → 3.48 | 2.25 → 6.57 | 3.01 → 7.4 |
| Chef | 18.69 → 8.72 | 17.35 → 7.86 | 16.1 → 7.23 |
| Captain | 19.13 → 3.81 | 16.97 → 3.97 | 15.18 → 3.98 |
| Hiker | 4.18 → 1.06 | 3.17 → 1.12 | 2.43 → 1.1 |

## Reproduce

Run `node simulations/opening.mjs 4320` from the v26 checkout. The script enumerates every physical three-card combination, 2,160 with the three piles and 59,640 with one deck. Different copies of a role count separately for probability. The distinct-hand count groups copies together and ignores order.

For the play test the script runs 4,320 paired openings at each table size, or 25,920 two-round simulations. Starting seats rotate. Each pair starts from the same seeded shuffle. The live setup deals three clockwise laps. For the comparison the script reconstructs the deck before dealing and distributes one card from each old group.

1. Costco, Defender or Doctor
2. Ref, Jockey or Chef
3. Captain or Hiker

All remaining cards are reshuffled for that comparison. Balanced bots use the same strategy and start at the same random-stream position in each version. Their choices diverge as the cards and board change. Results reflect these bots’ opening preferences. Human players may value a block, future combination or risky Rally differently.
