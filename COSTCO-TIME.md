# When should Costco pay out?

> This experiment used the FastPass reward and full-team draw threshold before the reshuffle and Defender changes. See [the current report](BALANCE-29.md) for the complete game.

**Keep the immediate two-card draw if the goal is to reward playing Costco early.** Only 5 of 671 forced openers received a bonus on their next turn. In ordinary four- and six-player games, 638 of 870 bonus draws arrived after a full team skipped its normal draw. The experiment found no clear win advantage for opening with Costco under Supply.

A typical player starts with three cards, draws one and plays Costco. Supply puts them back at four. They would have to lose at least two cards before the next regular draw to qualify for a bonus at that point.

Both versions use the 72-card deck, the FastPass draw after an extra play and the same normal draw rule. A full team holding at least two cards skips the normal draw.

- **Now** gives two cards when played.
- **Supply** gives one when played. On each later regular turn, after taking or skipping the normal draw, draw one extra if Costco is on your team and you have fewer than four cards. Multiple copies give only one extra draw together. A gifted Costco can supply future draws. There are no supply draws on extra plays or in closing.

## Opening hands and timing

Each size uses 576 paired deals. The first comparison tracks every player dealt Costco in the starting three, even if they never play it. Win credit splits ties. The difference is Supply minus Now, with an approximate paired 95% margin in percentage points, grouping seats from the same deal.

| Seats | Players dealt Costco | Now win % | Supply win % | Change (pp) | ± margin |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 139 | 50.36 | 49.28 | -1.08 | 5.86 |
| 4 | 258 | 26.74 | 24.77 | -1.97 | 5.41 |
| 6 | 396 | 14.81 | 16.41 | 1.60 | 3.85 |

We then selected the first player in clockwise order who both started with Costco and still had one on their first turn under both rules. We forced that player to play Costco first in each version. The last two columns compare playing Costco first against the bot’s preferred alternative under Supply, restricted to cases where the bot originally chose another card.

| Seats | Pairs | Now forced win % | Supply forced win % | Change (pp) | ± margin | Alternative pairs | Costco first vs alternative (pp ± margin) |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 127 | 57.48 | 55.51 | -1.97 | 11.72 | 118 | +5.93 ± 12.38 |
| 4 | 226 | 28.84 | 27.77 | -1.07 | 7.35 | 216 | +2.47 ± 7.58 |
| 6 | 318 | 17.71 | 14.75 | -2.96 | 5.08 | 299 | -2.26 ± 5.16 |

These are the forced opening players’ subsequent supply draws, including any from a later copy. One repeat matches the two cards drawn by Now. It arrives later.

| Seats | Bonus on next turn % | No repeats % | Two or more repeats % | Mean repeats |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 1.57 | 83.47 | 0.79 | 0.17 |
| 4 | 0.44 | 59.29 | 14.16 | 0.64 |
| 6 | 0.63 | 67.61 | 16.67 | 0.55 |

## Deck pressure and interaction

Contact means a turn included a transfer, removal, block or Rally. Disney’s extra play belongs to the same turn. Empty counts games that exhausted the deck. Closing counts games requiring additional turns after exhaustion. Early theft counts games where a player lost a hand card before their first turn.

| Seats | Rule | Turns/game | Contact turns % | Empty % | Closing % | Early theft % | Costco plays | Immediate draws | Repeats | After skipped draw |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | Now | 14.26 | 52.56 | 0 | 0 | 18.58 | 130 | 260 | 0 | 0 |
| 2 | Supply | 14.38 | 52.64 | 0 | 0 | 18.58 | 134 | 134 | 99 | 37 |
| 4 | Now | 32.33 | 53.21 | 0 | 0 | 22.74 | 321 | 642 | 0 | 0 |
| 4 | Supply | 32.56 | 53.42 | 0 | 0 | 22.74 | 327 | 327 | 366 | 256 |
| 6 | Now | 51.83 | 53.45 | 36.11 | 28.30 | 22.57 | 503 | 985 | 0 | 0 |
| 6 | Supply | 51.79 | 53.66 | 36.46 | 28.82 | 22.57 | 482 | 479 | 504 | 382 |

## Available choices

These are averages at the regular play prompt after all draws. Distinct roles ignore duplicate cards. One role means there was only one card type available, even if the player could pass or choose a different placement.

| Seats | Rule | Cards | Distinct roles | Roles when team full | One role % | Over six cards % | Pass % |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | Now | 4.16 | 3.69 | 3.17 | 2.12 | 4.88 | 0.90 |
| 2 | Supply | 4.15 | 3.69 | 3.20 | 2.08 | 4.73 | 0.83 |
| 4 | Now | 4.02 | 3.55 | 2.74 | 1.72 | 3.58 | 0.89 |
| 4 | Supply | 4.02 | 3.55 | 2.80 | 1.59 | 3.47 | 0.82 |
| 6 | Now | 4.01 | 3.54 | 2.72 | 1.66 | 3.49 | 1.08 |
| 6 | Supply | 4.01 | 3.54 | 2.76 | 1.58 | 3.21 | 1.05 |

## Reproduce

Run `node simulations/costco-time.mjs 576 2,4,6` with Git revision `dad2589` available locally. The script loads both rules in memory, checks identical starting hands and verifies every card after play. It rotates the first seat and the Balanced, Rush, Attack and Engine styles. The same bots use the existing Costco valuation in both variants. They can react to different hands but do not plan around future supply draws. Changing play can alter later choices and random draws. These tests cannot establish what a human would prefer.
