# Three Sevens bot playtest

The four policies had similar results. **Seat order had a much larger effect than strategy.** The last seat earned 33.23% of the win credit and the first earned 17.55%. Shared wins occurred in 4,001 of 12,000 games. Test this at a real table before treating the game as balanced.

## Full rules tournament

| Policy | Emphasis | Win credit |
| --- | --- | ---: |
| Balanced | Preserve useful numbers while breaking rival pairs | 25.00% |
| Ruby | Finish her own trios quickly | 26.04% |
| Miles | Disrupt a rival close to banking | 23.25% |
| Vera | Hold Defenders and protect live cards | 25.71% |

| First | Second | Third | Fourth |
| ---: | ---: | ---: | ---: |
| 17.55% | 22.12% | 27.10% | 33.23% |

The average game lasted 8.11 rounds. Every game ended with a completed set of three trios. A player who finishes cannot be attacked again, so later players can use more of their last turn to help themselves. Test rotating the starting seat between games and watch how often the last player wins by completing a late combo. The experiment did not isolate a single cause for the advantage.

- Defenders blocked 94,710 attacks, about 7.9 per game. Ask whether spending a visible 2 to block was a tough choice.
- Spreadsheet Des came into play 20,529 times. Bots estimated 46,885 of 61,587 rival hand counts correctly (76.1%). They start at three and count public plays, draws and exchanges from the two previous rounds and the current round. Earlier surplus cards and an exhausted deck can throw off the estimate.
- Rally bots pick rock, paper or scissors independently. They never see the opponent’s current throw before deciding.

A second tournament put three balanced policies against one random policy for 12,000 games. The random seat earned 0.29% of win credit. It could decline to bank, target the wrong card, or spend a Defender to prevent a minor inconvenience. This is a deliberately weak control. It does not predict the odds for a new human player. These four strategic policies also share a scoring function, so their similar results cannot rule out stronger approaches.

## Reproduce

Run `node seven-test.mjs 12000` in the repository root. A shorter check can use `node seven-test.mjs 24`. The number is games **per tournament**. A fixed seed of 1729 drives shuffling and bot randomness. Each arrangement of the four policies gets 500 games per full tournament. Shared wins split one unit of credit equally.

The harness passes public state, the acting player's hand and their legal prompt to each bot. No rival hands, rival hand sizes or future draws are supplied. An authorized inspection or reveal is part of the acting player's prompt. Each game checks the three-card opening, valid actions, bank combinations, card counts and turn limit. Every prompt type occurred in both tournaments. The first 60 games per tournament also check card conservation at each choice and exercise the dialogue.
