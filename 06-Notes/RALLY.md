# Pickle in two-player games

**One adjusted bot cut long Pickle runs from 444 games to 33 in 3,600 matched duels.** Its win share moved from 50.83% to 50.69%. The estimated change was −0.14 percentage points with an approximate paired 95% interval of −1.23 to +0.95. This sample shows no clear competitive penalty. Both players were bots, so human reactions still need playtesting.

Pickle scores three stars and winning a Rally can put another Pickle right back into the winner’s hand. The Balanced bot likes the damage from taking him and the chance to score those stars itself. That combination made another immediate Rally common.

In duels, the bot now discounts playing Pickle by 1.5 rating points if the most recent play at the table or its own most recent play was Pickle. It also discounts taking Pickle as a Rally prize by one rating point. Stronger tactical reasons can outweigh either preference. All printed scores and legal moves stay the same. These preferences are off with three or more players.

## Matched results

| Measure | Original bots | One adjusted | Both adjusted |
| --- | ---: | ---: | ---: |
| Games with a run of 3+ Pickle plays | 444 (12.33%) | 33 (0.92%) | 4 (0.11%) |
| Games with a run of 4+ | 205 | 5 | 0 |
| Games where a player repeated Pickle | 896 | 427 | 134 |
| Pickle prizes when another role was available | 2,315 / 3,270 | 1,314 / 2,793 | 688 / 2,536 |
| Share of those prizes | 70.80% | 47.05% | 27.13% |
| Rallies per game | 2.33 | 1.96 | 1.75 |
| Rock, paper, scissors rounds per game | 8.76 | 7.35 | 6.57 |
| Turns per game | 14.10 | 13.81 | 13.65 |

A run counts consecutive play choices across both seats. A repeat counts successive Pickle choices by one player, regardless of the other player’s move. Passes and other plays interrupt the count. A blocked Pickle counts as a play but starts no Rally. Each throw pair counts as one round, including ties. Extra plays count as plays within a turn.

Run [the simulation](https://github.com/alexqmcdonnell/des-game/blob/main/simulations/rally-duel.mjs) with `node simulations/rally-duel.mjs 3600` on the v30 build. Each deal runs three times for 10,800 games. The starting player and test seat rotate independently. Only the test seat changes policy in the middle run. All players use Balanced, see their own hand and share public information. Ties split win credit. The interval uses 1.96 times the standard error of within-deal win differences. The sample overlaps the exploratory tuning games.
