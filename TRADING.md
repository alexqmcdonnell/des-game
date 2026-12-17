# DJ and Dinner playtest

> The v29 rows here isolate the DJ and Dinner changes before Disney gained a draw, full teams skipped some draws, and Defender required an empty spot. See [the current report](BALANCE-29.md) for the complete game.

We ran 576 games per row with the same 72 cards, starting seats, deals and style rotation. In v28 DJ could rearrange his own team. Dinner needed a correct request to take a card. In v29 DJ may first trade any teammate for an exposed rival teammate. On a Dinner miss the rival chooses a card to give. **Self** keeps the v29 rules but DJ may only offer the DJ just played. Passing and rearranging remain legal.

**DJ looks too strong as a late trade, especially at two players.** In matched replays, a player who tried a late trade won 70.79% of the available win credit at two players versus 35.64% when forced to skip that trade. The advantage also appeared at four and six players. Opening-hand results were less consistent. At four players, a player dealt DJ won just 21.55% of the available credit.

**Offering DJ himself reduces the point swing but leaves the win advantage intact.** At four players this cut the average late swing from 8.29 stars to 6.68 while preserving contact. A next test could let DJ either trade or rearrange, so the player has to choose between removing a rival’s strong fit and optimizing their own board.

## Contact and pacing

Each contact turn includes at least one steal, replacement, knockout, trade, Dinner transfer, block or Rally. A failed request alone does not count. Disney’s extra play belongs to the current turn. The denominator includes passes and closing turns, excluding final adjustments. Early theft means someone lost a hand card before their first turn. Empty means the deck ran out. Closing means further turns were needed afterward.

| Players | Rules | Contact turns % | Turns/game | Early theft, games % | Empty % | Closing % |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 2 | v28 | 41.9 | 14.56 | 7.99 | 0 | 0 |
| 2 | v29 | 51.75 | 14.49 | 18.58 | 0 | 0 |
| 2 | self | 51.58 | 14.52 | 18.58 | 0 | 0 |
| 4 | v28 | 45.12 | 32.49 | 13.02 | 0.35 | 0.35 |
| 4 | v29 | 53.56 | 32.31 | 26.39 | 0 | 0 |
| 4 | self | 53.55 | 32.26 | 26.39 | 0 | 0 |
| 6 | v28 | 45.67 | 50.58 | 15.45 | 57.99 | 52.78 |
| 6 | v29 | 53.58 | 50.65 | 25.35 | 57.99 | 54.34 |
| 6 | self | 53.55 | 50.69 | 25.35 | 57.12 | 53.65 |

At four players, contact rose from 45.12% to 53.56% of turns. The price was more early hand theft. Games in which somebody lost a card before their first turn climbed from 13.02% to 26.39%. The comparison changes both powers and bot logic together.

## Dinner outcomes

The donor chooses a substitute only on a miss. Each row counts requests, including any triggered on an extra play.

| Players | Rules | Requests | Named card given | Substitute given | Blocked | No card, no block |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 2 | v28 | 719 | 112 | 0 | 52 | 555 |
| 2 | v29 | 665 | 129 | 376 | 160 | 0 |
| 2 | self | 665 | 130 | 372 | 163 | 0 |
| 4 | v28 | 1541 | 551 | 0 | 226 | 764 |
| 4 | v29 | 1516 | 596 | 525 | 395 | 0 |
| 4 | self | 1512 | 581 | 534 | 397 | 0 |
| 6 | v28 | 2284 | 1047 | 0 | 381 | 856 |
| 6 | v29 | 2251 | 1095 | 547 | 609 | 0 |
| 6 | self | 2232 | 1056 | 561 | 615 | 0 |

## Trades and score swings

Late means DJ’s team and the chosen rival each had at least five occupied spots after DJ landed. Swing is the trader’s gain plus the target’s loss from that point through the end of Remix. It includes rearranging, excludes the placement itself and precedes final adjustments. Means, 90th percentiles and win shares are per completed trade. The same player can trade more than once.

| Players | Rules | All attempted | All completed | Late attempted | Late blocked | Late completed | Late gain | Late loss | Late swing | 90th percentile | Late trader win % |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | v29 | 353 | 279 | 107 | 21 | 86 | 3.81 | 3.1 | 6.92 | 10 | 80.23 |
| 2 | self | 327 | 256 | 94 | 21 | 73 | 3.42 | 2.25 | 5.67 | 8 | 80.14 |
| 4 | v29 | 968 | 764 | 354 | 64 | 290 | 4.42 | 3.87 | 8.29 | 12 | 45.09 |
| 4 | self | 950 | 745 | 345 | 66 | 279 | 3.8 | 2.88 | 6.68 | 10 | 47.13 |
| 6 | v29 | 1559 | 1247 | 532 | 112 | 420 | 4.87 | 3.81 | 8.69 | 12 | 28.75 |
| 6 | self | 1538 | 1229 | 518 | 110 | 408 | 4.21 | 3.01 | 7.23 | 10 | 29.86 |

### What if the same player skipped the trade?

In each eligible game we replayed the first late attempt from the same seed, verified the acting player and board at the choice, and declined only that trade. The player still used Remix. The attempt group includes blocked trades. The last column gives the paired difference in trader win share and an approximate 95% margin in percentage points.

| Players | Rules | Games replayed | Attempt % | Skip % | Difference (pp) |
| ---: | --- | ---: | ---: | ---: | ---: |
| 2 | v29 | 101 | 70.79 | 35.64 | 35.15 ± 9.31 |
| 2 | self | 86 | 69.19 | 31.4 | 37.79 ± 9.98 |
| 4 | v29 | 284 | 38.12 | 18.84 | 19.28 ± 5.47 |
| 4 | self | 282 | 42.26 | 19.65 | 22.61 ± 5.72 |
| 6 | v29 | 397 | 24.98 | 12.66 | 12.32 ± 4.34 |
| 6 | self | 391 | 24.19 | 10.59 | 13.6 ± 4.33 |

These replays measure opportunities the bots chose. Changing that decision can also change subsequent choices and random draws. The variants can select different targets and games, so their paired effects are not a direct comparison against each other.

### Can DJ steal the win on the last turn?

These counts require all teams full when DJ chooses a target. A leader raid is a completed trade against a current leader when DJ’s player trails. The next columns count raids that immediately put the DJ player alone in first after Remix, and raids where that player finished as sole winner after everyone’s final adjustments. A temporary lead can still be lost.

| Players | Rules | Attempted | Completed | Leader raids | Took sole lead | Final sole wins |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 2 | v29 | 24 | 15 | 8 | 7 | 5 |
| 2 | self | 23 | 13 | 8 | 7 | 7 |
| 4 | v29 | 33 | 30 | 15 | 12 | 11 |
| 4 | self | 34 | 31 | 18 | 16 | 13 |
| 6 | v29 | 16 | 7 | 6 | 4 | 4 |
| 6 | self | 17 | 12 | 8 | 6 | 5 |

Across 1,728 unrestricted v29 games there were 29 successful last-turn trades against a leader from behind. The trader took sole first immediately in 23 and won outright in 20. The self-only test recorded 34 such trades, 29 immediate leads and 25 outright wins. These situations were rare, so the small counts do not establish a difference between the variants.

## Win shares

Ties split one win. Opening shares count players dealt the named card among their initial three, once per player. Seat percentages start with the first player and proceed clockwise. Styles are Balanced, Rush, Attack and Engine, in that order. Small differences can be sampling noise.

| Players | Rules | DJ dealt % | Dinner dealt % | Clockwise seats % | Styles % |
| ---: | --- | ---: | ---: | ---: | ---: |
| 2 | v28 | 48.51 | 51.65 | 53.47 / 46.53 | 52.6 / 38.72 / 53.65 / 55.03 |
| 2 | v29 | 59.7 | 57.14 | 54.43 / 45.57 | 50 / 39.41 / 53.99 / 56.6 |
| 2 | self | 56.72 | 59.34 | 52.95 / 47.05 | 49.83 / 38.37 / 54.17 / 57.64 |
| 4 | v28 | 21.77 | 27.57 | 24.58 / 27.47 / 23.42 / 24.52 | 25.68 / 22.21 / 23.31 / 28.8 |
| 4 | v29 | 21.55 | 28.41 | 26.55 / 24.55 / 23.6 / 25.3 | 25.04 / 23.42 / 24.75 / 26.78 |
| 4 | self | 26.6 | 28.99 | 26.59 / 23.09 / 25.38 / 24.94 | 23.32 / 24.68 / 24.07 / 27.92 |
| 6 | v28 | 13.41 | 15.7 | 17.56 / 15.97 / 18.32 / 16.06 / 17.87 / 14.22 | 18.05 / 16.91 / 15.1 / 16.61 |
| 6 | v29 | 17.92 | 18.83 | 14.83 / 22.15 / 15.91 / 16.75 / 14.57 / 15.78 | 17.92 / 15.72 / 15.74 / 17.28 |
| 6 | self | 18.04 | 18.9 | 17.77 / 18.55 / 18.55 / 16.57 / 13.86 / 14.71 | 15.43 / 17 / 16.98 / 17.26 |

## Reproduce

The comparison includes 5,184 games and 1,541 paired replays. Run `node simulations/trading.mjs 576 2,4,6` in a checkout containing Git revisions `a3147ae` and `880f637`. The simulation loads each release in isolation, hides rival hands from the acting bot and checks card conservation. The self-only test filters the available outgoing trade choices before the bot selects one. Other bot heuristics are unchanged. Human judgment and enjoyment were not measured.
