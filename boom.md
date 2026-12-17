# Party Crash

[Play Party Crash](https://alexqmcdonnell.github.io/des-game/?game=boom)

Everyone wants applause for the party. Someone keeps dropping the cake. After one required draw you can leave with your points or take a chance on another card. A Defender covers a required draw. When you choose to keep going, you’re on your own.

The dangerous shared deck takes inspiration from *Exploding Kittens*. Nobody sits out here. A crash hits your score, and a successful defense leaves a known hazard for the next player.

## Set up

Four players use 62 cards and a score pad. Set aside the 15 cakes. Give everyone a Defender and two random cards from the remaining powers. Shuffle the cakes into the remaining deck. Pick a starting player, go clockwise and begin at zero.

| Copies | Card | Effect |
| ---: | --- | --- |
| 15 | Cake Crash | End the turn. Lose the pot and 3 points, down to zero, unless defended. |
| 8 | Defender Des | Automatically discard one to block a required crash. Bank the pot and put the cake on top. |
| 4 | Doctor Des | Return one discarded Defender to your hand. |
| 4 | Disney Des | Skip drawing, score 1 and end the turn. |
| 5 | Ref Des | Reduce a rival’s positive score by 1. |
| 5 | Pickleball Des | Steal one random card from a rival’s hand. |
| 5 | DJ Des | Shuffle the draw pile. |
| 6 | Home Inspector Des | Privately inspect up to three cards from the top. You may move one to the bottom. |
| 5 | Jockey Des | Take every draw this turn from the bottom. |
| 5 | Costco Des | Start with 1 applause in the pot. All three draws become required and can be defended. |

## Play

1. With an empty hand, take one random discarded power other than Defender if available. You may play one power with a legal effect, then discard it. Defender stays in hand until needed.
2. Draw one card unless you played Disney. Show every draw. A safe draw enters your hand and adds one applause to your pot. Bank or draw again, up to three draws in total. Costco commits you to all three unless you crash.
3. A cake ends your turn. If it was your first draw or any Costco draw, use a Defender if you have one, even one just gained. Otherwise discard the cake, lose the whole pot and subtract 3 from your score, stopping at zero. Keep safe cards you drew.
4. Add any surviving applause to your score. Discard down to three cards. No refilling. When a draw requires an empty pile, shuffle the discarded cards into a new one.

Finish the round when a player banks 8 or more. Anyone who reached 8 is immune to attacks. Highest score wins, with ties shared.

**Example.** Ruby blocked a cake. You have 6 points, Jockey and a Defender. Play Jockey to draw from below and leave the cake on top. A safe card earns a point. Bank for 7 or draw from below again to try for 8. Crash on that voluntary draw and you drop to 3 despite the Defender.

## Bot tests

Run `node boom-test.mjs` for two seeded tournaments of 6,000 games each. Starting position rotates. The script checks legal choices, opening hands, card conservation and completion, and samples view payloads. Ties split credit. The tactical bot compares the value of banking against drawing again using cake counts, its hand, its own inspection and the scores.

| Four tactical bots | Result |
| --- | ---: |
| Win shares by starting position | 24.1%, 25.4%, 24.9%, 25.6% |
| Average rounds | 7.95 |
| Longest game | 28 rounds |
| Tied games | 358 |
| Crashes blocked | 49,442 of 107,115 |

In the mixed tournament the tactical bot earned 47.5%, always pushing earned 35.6%, always banking earned 11.4%, and random choices earned 5.5%. Push and bank use the same tactical bot except at the stop decision. Their relative seats are fixed, so these estimates include who follows whom.

Earlier tests found a loop when everyone could repeatedly recover the same Doctor. Random recovery broke that loop. Covering voluntary draws also made pushing almost as successful as tactical play in a previous mixed run (44.3% vs 44.6%). Restricting defense to required draws made the stop decision matter more. The next human playtest should ask whether losing 3 points feels too harsh, particularly after being handed a known cake.
