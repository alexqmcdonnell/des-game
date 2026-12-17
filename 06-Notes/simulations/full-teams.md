# When your team fills early

**Keep “To my move” optional and stop for every reaction.** At six players, half the seats start at least two turns with a full team. Those turns still matter. On the second and later full turns, bots raise their own score 73% of the time and target a rival 38% of the time. A turn can do both.

## How often does it happen?

A full turn starts with all six spots occupied and the option to pass. Count repeat starts even if a rival opened a gap in between. Exclude extra plays, emergency gap filling and the finale. The original mix had two Spreadsheets and three DJs. The current mix has one Spreadsheet and four DJs.

| Seats | Players with 2+ full turns, original → current | Change, points ± 95% margin | 4+ now | 95th percentile now | Games where anyone gets 2+ now |
|---:|---:|---:|---:|---:|---:|
| 2 | 18.3% → 18.0% | −0.29 ± 0.47 | 3.4% | 3 | 36.0% |
| 4 | 36.4% → 34.3% | −2.11 ± 0.94 | 6.1% | 4 | 73.6% |
| 6 | 52.7% → 50.1% | −2.61 ± 1.15 | 13.6% | 5 | 92.7% |

## What can players still do?

Each entry below compares original → current **on second and later full turns**. An immediate gain means at least one legal placement scores higher, including stacking a Chef, before any power. An actual gain compares the player's score at turn start with the score after all powers and reactions.

| Seats | Repeat turns now | Immediate gain available | Actually gained | Passed |
|---:|---:|---:|---:|---:|
| 2 | 2,203 | 84.3% → 83.3% | 68.8% → 68.4% | 7.4% → 8.0% |
| 4 | 8,152 | 88.1% → 87.3% | 74.1% → 73.7% | 6.6% → 7.1% |
| 6 | 21,001 | 86.7% → 85.0% | 73.8% → 72.6% | 7.9% → 9.3% |

## Where skipping helps

After ending any turn full, **77.9% of four-player seats and 90.3% of six-player seats** encounter at least one wait in which two or more opponents start turns before the player's next prompt. Among nonempty waits, the median number of bot prompts at 2 / 4 / 6 seats is **3 / 8 / 15**, climbing to **5 / 20 / 32** at the 95th percentile. Cut each wait off at the first personal prompt, including a reaction, or when the finale begins. This measures opportunities to skip, not clicks or elapsed seconds.

Run `node simulations/full-teams.mjs 3456` from the repository root. The [runner](full-teams.mjs) uses Balanced bots, unlimited hands and rules pinned to `45c0aab7`. Each size uses 3,456 matched deals per deck, rotating the first player and replacing just one physical card. The 20,736 games are separate from the [count tournament](../NIGHT-DECK.md). Margins use the standard error of paired differences by game so seats at one table stay together.
