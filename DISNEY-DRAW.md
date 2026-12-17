# Should FastPass replace the card it spends?

**Try drawing one after using FastPass.** At four players that restored the hand to 3.15 cards after the selected player’s third turn, almost exactly the 3.16 cards with an ordinary opening draw. The player still occupied 3.60 spots against 2.92. With the current power the player had 2.43 cards and occupied 3.51 spots.

Drawing after the extra play increased two-player win credit by 6.38 percentage points compared with current Disney. The four- and six-player estimates were smaller and inconclusive. Neither draw timing had a clear win advantage over an ordinary draw, or over the other timing.

Drawing first changed the follow-up in 872 of 3,456 deals. That gives players a wider choice. Drawing afterward rewards spending a card and leaves the original choice intact. At six players, check deck exhaustion before adopting either rule across all copies. The after-draw variant reached scoring-only closing play in 53.9% of games, up from 48.1% with current Disney, even though the experiment changed only one copy per game.

## Four runs per deal

Each player count uses 1,152 matched deals with the v27 hand substitution finale. The 3,456 deals produced 13,824 game runs. The ordinary and Disney runs reproduce the v27 controls from [the FastPass comparison](DISNEY-VALUE.md). The chosen player’s first turn draw is the only card under test.

- **Ordinary** keeps the normal random draw, which can already be Disney.
- **Disney** guarantees Disney with the current FastPass power.
- **After** guarantees Disney. If the player uses that FastPass, draw one after the extra play and all its effects. Skipping gives no draw.
- **Before** guarantees Disney. Draw one before choosing the extra play. Keep the draw even if skipping. This can supply a card to an otherwise empty hand.

Only the tracked copy gets the experimental power and only on a regular play by its original recipient. All other copies, recovered cards and transferred cards keep normal rules. A further Disney played via FastPass cannot trigger another play. All draws take from the shared deck and may run short.

## Win credit

| Players | Ordinary draw | Disney | After | Before |
|---|---:|---:|---:|---:|
| 2 | 51.48% | 46.96% | 53.34% | 53.08% |
| 4 | 25.09% | 21.75% | 23.52% | 23.47% |
| 6 | 15.52% | 16.09% | 16.77% | 16.57% |

Each entry below gives a paired difference in percentage points with an approximate 95% interval. A positive number favors the first rule named.

| Players | Disney − ordinary | After − ordinary | Before − ordinary |
|---|---:|---:|---:|
| 2 | -4.51 [-7.67, -1.36] | +1.87 [-1.96, +5.69] | +1.61 [-2.32, +5.53] |
| 4 | -3.33 [-6.33, -0.33] | -1.57 [-4.92, +1.78] | -1.61 [-4.99, +1.77] |
| 6 | +0.57 [-2.06, +3.21] | +1.26 [-1.55, +4.07] | +1.05 [-1.75, +3.85] |

| Players | After − Disney | Before − Disney | Before − after |
|---|---:|---:|---:|
| 2 | +6.38 [+2.65, +10.11] | +6.12 [+2.38, +9.86] | -0.26 [-3.41, +2.89] |
| 4 | +1.76 [-1.37, +4.90] | +1.72 [-1.41, +4.85] | -0.04 [-3.15, +3.06] |
| 6 | +0.68 [-2.01, +3.38] | +0.48 [-2.32, +3.28] | -0.21 [-2.84, +2.43] |

## Cards, team size and tempo

| Players | Rule | Hand after turn 3 | Spots after turn 3 | Turns to full | Cards before finale | Final stars | Game turns | Closing |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | Ordinary | 3.02 | 3.02 | 12.17 | 3.21 | 16.69 | 14.30 | 0.0% |
| 2 | Disney | 2.29 | 3.78 | 10.65 | 2.61 | 15.97 | 13.45 | 0.0% |
| 2 | After | 3.12 | 3.86 | 10.25 | 3.25 | 16.55 | 13.40 | 0.0% |
| 2 | Before | 3.07 | 3.84 | 10.43 | 3.16 | 16.58 | 13.44 | 0.0% |
| 4 | Ordinary | 3.16 | 2.92 | 24.21 | 3.36 | 16.96 | 32.29 | 0.0% |
| 4 | Disney | 2.43 | 3.51 | 21.80 | 2.86 | 16.40 | 31.16 | 0.0% |
| 4 | After | 3.15 | 3.60 | 21.26 | 3.36 | 16.66 | 31.17 | 0.2% |
| 4 | Before | 3.08 | 3.61 | 21.34 | 3.36 | 16.66 | 31.09 | 0.2% |
| 6 | Ordinary | 3.21 | 2.81 | 36.48 | 3.33 | 16.57 | 49.54 | 50.4% |
| 6 | Disney | 2.58 | 3.38 | 33.14 | 2.90 | 16.63 | 49.26 | 48.1% |
| 6 | After | 3.30 | 3.47 | 32.80 | 3.45 | 16.69 | 49.19 | 53.9% |
| 6 | Before | 3.31 | 3.43 | 32.78 | 3.46 | 16.67 | 48.77 | 48.4% |

Hand and occupied spots are measured after the selected player’s own third turn. Turns to full counts turns by everyone until that team is first full at a turn boundary. Cards before finale is the hand size available to the final swap or substitution. Closing measures how often the deck emptied before every team filled.

## How often does the draw happen?

| Players | Naturally Disney | Disney played | After draws | Before draws | Different follow-up | After − Disney when used (pp) |
|---|---:|---:|---:|---:|---:|---:|
| 2 | 85 | 1101 | 1101 | 1101 | 286 | +6.68 [+2.77, +10.58] |
| 4 | 87 | 1102 | 1101 | 1102 | 281 | +1.85 [-1.44, +5.13] |
| 6 | 72 | 1109 | 1108 | 1109 | 305 | +0.71 [-2.09, +3.51] |

The last column is restricted to deals in which the bot used the tracked FastPass under the normal rule. The bot chooses the same follow-up under After. Different follow-up counts deals where Before changed the chosen role or whether a second play occurred. A larger choice set also changes the bot’s random tie-breaking stream.

## Method and limits

Run `node simulations/disney-draw.mjs 1152 2,4,6` against the v27 engine. The script instruments the draw timing in memory. It leaves game files unchanged. The starting player, selected seat and four bot styles rotate. All arms match the opening deal, random state and public board at the selected player’s first draw. If the top card is different, the script exchanges it with a Disney at a deterministic location in the remaining deck and updates the materialized menu before the bot decides. No deal was excluded. The card is tracked by its index as other cards enter or leave the hand.

Bots choose whether to play Disney using the current policy. They do not anticipate the extra draw. Under After, the script verifies that the bot picks exactly the same follow-up as in the current game. Under Before, the bot evaluates the enlarged hand. Taking a card from the shared deck changes what rivals can draw, so the estimates include those downstream effects.

Wins split ties equally. Intervals use the within-deal mean difference plus or minus 1.96 standard errors without a multiple-testing adjustment. They reflect sampling variation under these bots. No inference about a game where every copy draws a card follows directly from the single-copy comparison.
