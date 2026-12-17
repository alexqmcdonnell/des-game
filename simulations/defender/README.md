# Should I play Defender?

**In a duel, think twice before blocking a Rally.** If you like what you could steal, a challenge gives you a second way to attack between turns. In these trials, taking the first blockable Rally in a duel earned the defending player a 46.6% win share. Blocking it earned 34.2%. Against DJ the result went the other way. Blocking helped by 3.5 percentage points.

**At four seats, save a late block for a bad trade.** On the first chance to block from round five onward, stopping Bartender earned 34.2% of a win on average, compared with 25.7% for letting him swap in a replacement. Against DJ it was 28.2% versus 22.5%. For Dinner and Pickle, letting the attack through did better. A card taken from your hand can hurt less than having to score a zero. Think about what you could still play.

You have to give up a spot to play Maximum Security. The protected neighbours can be worth it. On your last empty spot, check whether you would rather keep playing or trigger the finale. If the board is about to close, you may only have the final swap left to fix a weak spot.

## A fork in the same game

In each study, we dealt 36,864 independent games for each of two, four and six players. We split the game at the first chance anyone actually had to play Defender. One version played Defender in the bot’s preferred legal spot. The other allowed the attack. The bot played both versions normally from then on, including any later chances to defend.

Only deals that reached the decision enter the comparisons. These win shares belong to **the player under attack**. Ties split the win equally. Attacks aren’t distributed evenly, so the two percentages for a matchup needn’t add to 100. A negative difference favours letting the attack through.

## First chance to block

| Players | Decisions | Block | Let through | Difference |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 28,988 | 42.20% | 45.76% | −3.55 ± 0.67 |
| 4 | 35,121 | 21.60% | 23.24% | −1.64 ± 0.55 |
| 6 | 36,607 | 14.42% | 15.08% | −0.66 ± 0.47 |

Change in win share for blocking, in percentage points. The last two rows group the same choices by available space.

| Threat or board state | 2 players | 4 players | 6 players |
| --- | ---: | ---: | ---: |
| Pickle | −12.38 ± 1.17 | −3.86 ± 0.93 | −1.86 ± 0.79 |
| DJ | +3.49 ± 1.85 | −0.43 ± 1.46 | +0.74 ± 1.20 |
| Skipper | −6.23 ± 1.67 | −2.88 ± 1.48 | −1.24 ± 1.29 |
| Bartender | −1.54 ± 2.39 | +0.93 ± 1.93 | +0.04 ± 1.64 |
| Contractor | +4.39 ± 2.11 | +1.06 ± 1.88 | −1.07 ± 1.53 |
| Dinner | +3.57 ± 1.48 | +0.18 ± 1.22 | +0.77 ± 1.05 |
| One spot left | −5.13 ± 2.11 | −3.41 ± 2.29 | −1.72 ± 2.97 |
| Two or more spots left | −3.42 ± 0.71 | −1.55 ± 0.57 | −0.64 ± 0.47 |

## First chance from round five on

Here, everyone plays normally through round four, including blocks. We look for the first live chance to block after that point. Some teams will already be full, and a full team can’t play Defender.

| Players | Decisions | Block | Let through | Difference |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 10,182 | 35.57% | 42.66% | −7.09 ± 0.99 |
| 4 | 15,826 | 26.89% | 29.38% | −2.48 ± 0.82 |
| 6 | 21,025 | 18.28% | 20.09% | −1.81 ± 0.64 |

Change in win share for blocking, in percentage points. The last two rows group the same choices by available space.

| Threat or board state | 2 players | 4 players | 6 players |
| --- | ---: | ---: | ---: |
| Pickle | −18.21 ± 1.99 | −6.89 ± 1.47 | −5.36 ± 1.14 |
| DJ | +6.75 ± 2.56 | +5.72 ± 2.16 | +4.70 ± 1.62 |
| Skipper | −7.05 ± 2.21 | −2.21 ± 2.06 | −2.16 ± 1.66 |
| Bartender | +3.24 ± 2.73 | +8.42 ± 2.67 | +2.34 ± 2.04 |
| Contractor | −8.26 ± 2.80 | −3.55 ± 2.35 | −1.99 ± 1.96 |
| Dinner | −9.15 ± 2.36 | −6.71 ± 1.88 | −2.07 ± 1.51 |
| One spot left | −9.72 ± 1.37 | −2.70 ± 1.09 | −1.70 ± 0.83 |
| Two or more spots left | −4.57 ± 1.43 | −2.23 ± 1.24 | −1.94 ± 1.00 |

## What we can infer

The difference is the average change in the defender’s win share, in percentage points. Each margin is an approximate 95% interval half-width computed from paired differences. This is a set of exploratory comparisons. Small advantages should be checked again. Don’t compare an attack’s raw win share directly to another attack’s. They come up in different situations.

Both continuations share the same shuffle, starter and history up to the choice. Both spend the same random draws at the fork. Different actions can change all later decisions, including which random numbers are used for future throws. Every seat uses the standard v32 Balanced bot, public history and its own hand. The test assumes random rock paper scissors throws. A family that can read each other may see very different results.

## Reproduce

Run from the repository root. The second study has a separate seed stream.

```sh
node simulations/defender/choice.mjs 36864 1 > simulations/defender/first.jsonl
node simulations/defender/choice.mjs 36864 5 > simulations/defender/late.jsonl
```

[Decision code](choice.mjs) · [First chance](first.jsonl) · [Round five onward](late.jsonl)
