# What does FastPass buy?

**FastPass gets cards on the table sooner. Its effect on winning is uncertain.** At four players, using the extra play filled the team 3.14 table turns sooner on average. After three turns the player had 0.73 more spots filled and 0.62 fewer cards in hand. In both versions the win differences for using FastPass versus skipping it were inconclusive at every player count. The bots used 3,310 of 3,312 offered extra plays. The experiment did not test a policy that holds Disney for a stronger follow-up.

## v27 · Final swap or substitution

- **What if I draw Disney?** Compare a guaranteed Disney first draw with an ordinary draw from the same shuffled deck. This includes the opportunity cost of losing whatever else was on top.
- **What if I use FastPass?** Compare the guaranteed Disney with the same card and placement, forcing the bot to skip just that copy’s extra play. The 2★ stay on the team either way.

v27 allows each player to replace one teammate from hand during the final swap. The replacement only scores. Across both versions we ran 20,736 games, using the same 1,152 deals per player count, three runs per deal per version. A tie splits win credit equally. Differences are percentage points of win credit for the focal player, with approximate paired 95% intervals in brackets.

| Players | Ordinary draw | Disney | Disney, skip | Disney − ordinary | Disney − skip |
|---|---:|---:|---:|---:|---:|
| 2 | 51.48% | 46.96% | 46.70% | -4.51 [-7.67, -1.36] | +0.26 [-2.93, +3.45] |
| 4 | 25.09% | 21.75% | 24.36% | -3.33 [-6.33, -0.33] | -2.61 [-5.62, +0.40] |
| 6 | 15.52% | 16.09% | 16.94% | +0.57 [-2.06, +3.21] | -0.85 [-3.42, +1.72] |

In v27, drawing Disney instead of a random card lowered win credit by about 4.5 percentage points at two players and 3.3 at four. Six-player results showed no clear change. Because the opening draw also changes which other card is available, these differences cannot be attributed to FastPass alone.

## What changes on the table?

The averages below compare **Disney − skip** across all matched deals. Hand and team size are measured after the focal player’s third turn. Time to first fill counts all players’ turns until the focal team is full at the end of a turn. Negative values mean earlier completion. The last column restricts the win comparison to deals where the bot used the tracked extra play.

| Players | Used / offered | Hand cards | Occupied spots | Turns to first fill | Final stars | Win difference when used (pp) |
|---|---:|---:|---:|---:|---:|---:|
| 2 | 1101 / 1101 | -0.70 | +0.88 | -1.88 | -0.22 | +0.27 [-3.07, +3.61] |
| 4 | 1101 / 1102 | -0.62 | +0.73 | -3.14 | -0.26 | -2.73 [-5.88, +0.42] |
| 6 | 1108 / 1109 | -0.61 | +0.71 | -4.52 | -0.06 | -0.89 [-3.56, +1.79] |

## v26 · Swapping two teammates only

| Players | Ordinary draw | Disney | Disney, skip | Disney − ordinary | Disney − skip |
|---|---:|---:|---:|---:|---:|
| 2 | 50.00% | 48.09% | 46.09% | -1.91 [-5.02, +1.20] | +2.00 [-1.14, +5.13] |
| 4 | 24.32% | 22.17% | 24.23% | -2.15 [-5.15, +0.86] | -2.05 [-5.16, +1.05] |
| 6 | 15.65% | 16.18% | 18.34% | +0.53 [-2.05, +3.10] | -2.16 [-4.84, +0.53] |

The same deals gave identical hand sizes, team sizes and turn counts before the finale. Subtracting v27 final hand sizes from v26 gives the frequency of replacing from hand. Only this final action spends a card. The figures below are approximate because hand sizes were rounded to three decimals.

| Players | Substitution with Disney | Substitution with Disney, skip | Disney − skip final stars v26 | Disney − skip final stars v27 |
|---|---:|---:|---:|---:|
| 2 | 52.4% | 59.8% | +0.02 | -0.22 |
| 4 | 57.4% | 59.6% | -0.15 | -0.26 |
| 6 | 58.0% | 58.8% | -0.03 | -0.06 |

## Reproduce

Run `node simulations/disney-value.mjs 1152` with the v27 engine. The experiment rotates the starting seat, focal seat and four bot styles. All arms use the same seed and begin with identical dealt hands. The script checks that the state still matches at the focal player’s first draw, even when other players have already acted.

On 85, 87 and 72 ordinary draws at two, four and six players respectively, Disney was already on top. Otherwise the test swaps the drawn card with one Disney from the remaining deck before the bot acts. Every deal had an available Disney.

The script follows the drawn copy until it leaves the hand. Other Disneys and later recoveries keep their powers. A bot that never uses that copy’s extra play must have identical normal and skip outcomes. The bot makes its placement expecting FastPass, so this measures the effect of using the power on that play. A bot that knew the power was unavailable could choose a different placement or card.

Intervals use the mean within-deal difference ±1.96 standard errors. They describe sampling variation under these bots, with no adjustment for multiple comparisons. A different style of play could produce different results.

To reproduce the v26 comparison, run from the repository root with the v26 commit available locally.

```sh
trial=$(mktemp -d)
git archive 0cd6a9d lineup.mjs lineup-cards.mjs lineup-ai.mjs | tar -x -C "$trial"
mkdir "$trial/simulations"
cp simulations/disney-value.mjs "$trial/simulations/"
node "$trial/simulations/disney-value.mjs" 1152
```
