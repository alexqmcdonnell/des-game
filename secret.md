# Secret Des

[Play Secret Des](https://alexqmcdonnell.github.io/des-game/?game=secret)

This four-seat deduction game borrows the tension of a private hand and a public accusation from *Love Letter*. Everybody stays at the table. Getting caught means a new identity and a chance to mislead the same detective again.

## Set up

Make eight numbered identity cards, one per role in the table below. Deal one face down to each player. The four spares form a hidden reserve. Nobody has a matching identity. Then shuffle the separate 35-card lead deck, deal three leads to each player and leave the rest in a draw pile. Keep identities and leads separate throughout. Print both sets at 2.5 × 3.5 inches with distinct backs for the two decks.

| Number | Role | Lead copies | Effect |
|---|---|---:|---|
| 1 | Doctor | 4 | Check 1, 4, 5 or 8 |
| 2 | DJ | 5 | Shuffle your identity into the reserve and take one back. Then guess any rival. |
| 3 | Costco | 4 | Check 1, 2, 5 or 6 |
| 4 | Ref | 5 | Guess twice against the same rival. Stop on a hit. |
| 5 | Jockey | 4 | Check 1, 3, 5 or 7 |
| 6 | Home Inspector | 5 | Privately look at a rival’s identity. Make no guess this turn. |
| 7 | Dinner | 4 | Check 1, 2, 3 or 4 |
| 8 | Spreadsheet | 4 | Check 1, 2, 7 or 8 |

## Play

On your turn, play one lead face up, choose a rival, and resolve the lead. For a numbered check, the rival privately tells you whether their identity is in the printed group. At a physical table the rival can show you the matching answer from a pair of Yes and No cards. Guess one identity aloud after the check. Everyone hears the accusation and whether it was right. All leads except Home Inspector include a guess.

A hit earns one solved case. The exposed player records one mark against them, shuffles their identity into the four-card reserve and takes one back. A miss rules out that suspect for everyone. Refill your leads to three at turn end, shuffling played leads when the pile runs out.

Finish the round when a player reaches three solved cases or after 12 rounds. Most cases wins. Break ties by fewest times exposed, then share the win if still tied.

## Reading the table

If you hold Doctor and Dinner confirms a rival is in the first four, your suspects are DJ, Costco and Ref. A Jockey check next turn that says yes leaves only Costco. You can also eliminate numbers ruled out by public misses. If two other players can only be DJ and Ref, those numbers are unavailable to a third rival.

The digital notebook applies those exclusions automatically. When a player draws a fresh identity, clear their column and retain valid deductions about the others. The old number may come straight back. If someone uses Home Inspector against you, DJ can erase their certainty before they score. A lead’s printed number never tells you anything about its owner.

## Simulation evidence

Run `node secret-test.mjs` for two seeded sets of 5,000 matches each. First seat and strategy assignments rotate. Shared wins are split equally. The test checks legal choices and, during the first hundred games of each set, deck conservation, hand sizes and whether every true identity survives all notebook exclusions.

| Policy | Win share, mixed table |
|---|---:|
| Detective, the default | 32.91% |
| Rush, immediate odds | 27.49% |
| Peek, prefers Home Inspector | 28.41% |
| Random legal choice | 11.19% |

Bots enumerate assignments consistent with their own notebook and weigh suspects by how often each fits. The default bot balances the immediate chance to score against the future value of seeing a secret or changing a compromised identity. It cannot inspect rival hands, secrets or notebooks. The assignment weights are estimates and do not model every opponent’s play history.

At a table of four detectives, win share by turn position was 24.82%, 24.60%, 25.14% and 25.44%. Games averaged 4.67 rounds. None reached the round cap. Before the exposure tiebreak, 29.16% of these games had shared winners. Replaying the same seed with the tiebreak reduced that to 10%. Hiding well now matters in a close finish. Ref scored on 62% of its plays compared with 44–45% for the five clue leads. Players select Ref situationally, so this does not measure the effect of adding a Ref to a random hand.

For human testing, track whether repeated accusations feel earned, how often DJ foils an Inspector, and whether seeing all remaining candidates leaves enough deduction for the player.
