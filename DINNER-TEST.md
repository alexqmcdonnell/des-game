# Dinner Des • Gluten-free Menu

**Keep the named request at 3★ for this playtest.** The card has a dependable score. Its power rewards remembering public pickups, especially at larger tables. At two players the request often misses.

## Can I know what to ask for?

Suppose Ruby takes Captain from the discard pile with Doctor. You see which card she took. If she draws a card and keeps both, ask for Captain. A play, gift, discard or other loss makes the clue less reliable. Rally and Audit also put a publicly visible teammate into a hand. A successful Dinner reveals the requested card. Only the inspector gets to see a full hand during Home Inspection.

A bot uses the latest public pickup it remembers since that rival last lost a card. Otherwise it guesses based on the cards it wants. It never reads the rival’s actual hand to decide. A human may remember a card longer.

## How often does the request work?

Run `node lineup-dinner.mjs 1200` for 1,200 games per size with balanced bots, unlimited hands and rotating starts. Each count below is one request. Six-player games included 197 additional Dinner placements after the deck ran out, when play powers are off.

| Players | Games with a Dinner play | Requests | With a tracked pickup | Received with clue | Received without tracked clue | All requests paid |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 553 | 731 | 86 | 55 / 86 | 111 / 645 | 22.7% |
| 4 | 996 | 1,780 | 531 | 401 / 531 | 303 / 1,249 | 39.6% |
| 6 | 1,182 | 2,958 | 1,170 | 940 / 1,170 | 414 / 1,788 | 45.8% |

All tracked pickups matched before Defender. In four-player games, 366 clues came from Rally or Audit, 93 from Doctor and 72 from Dinner. Defender stopped 130 of those 531 requests. The counts capture what the bot used, not all information a human could infer.

## Alternatives tested separately

A second trial compared the original with taking any one card from the draw pile into hand and shuffling the rest. Each variant ran 600 deals per size. Search bots valued the strongest likely future placement and attack options. They could see the available roles only after playing Dinner. The original bot gives no explicit pre-play value to a request. Selection frequency therefore reflects both the rule and the bot’s evaluation. It does not prove a win advantage.

| Dinner | 2 players | 4 players | 6 players |
| --- | ---: | ---: | ---: |
| 3★ request | 31.72% | 30.66% | 32.61% |
| 1★ search | 29.95% | 29.68% | 27.01% |
| 2★ search | 39.58% | 39.11% | 35.4% |
| 3★ search | 70.97% | 65.01% | 63.6% |

These percentages measure how often the bot played Dinner when holding it at a regular power-enabled decision, including bonus plays. A deck search at 3★ crowded out other plays. Even at 2★, it pushed the six-player closing phase from 55% to 69.2%. It also creates a physical search and shuffle. If testing a search at the table, start at 2★.

A third trial ran 384 games per size and variant. In four-player games, giving one draw on a genuine miss raised the share of requests that produced a card from 36.9% to 88.1%. Choosing one of the top three cards on a miss reached 89.4%. Defender still stopped the whole request. Both fallbacks can reward intentionally missing. The playable edition keeps the original request without a fallback.
