# A regular swap on a full team

**Offline experiment.** A player starting a normal turn with all six spots occupied can spend that turn swapping two teammates. They may still replace, stack a Chef or pass. A swap keeps the hand, moves whole stacks and recalculates Defender protection. It triggers no play powers. It is unavailable on FastPass or emergency gap fills. Every player still gets the usual final adjustment.

**Keep swaps for the finale.** The new choice helps when a hand offers no upgrade, but that is uncommon. In six-player games, 91% of regular swaps displaced a card play the bot would otherwise have made. The extra option moves some optimization earlier, reduces interaction and does little for comebacks. It does reduce reshuffling, so it could suit a group that enjoys rearranging its own team.

## How often does a swap help?

The main trial used 6,912 matched deals each at two, four and six seats. All players used Balanced bots, the one-Spreadsheet deck and unlimited hands. Each arrow compares the normal rules with the experimental rule.

| Seats | Games using a regular swap | Seats using one | Full starts spent swapping | Mean stars gained on a swap | Swaps that displaced a pass |
|---:|---:|---:|---:|---:|---:|
| 2 | 9.49% | 4.75% | 7.62% | 2.15 | 8.85% |
| 4 | 27.05% | 7.72% | 6.59% | 2.30 | 8.44% |
| 6 | 49.73% | 11.48% | 7.08% | 2.27 | 8.94% |

At six seats almost half the tables tried it, yet only about one player in nine used it. To identify what a swap displaced, the bot first picked its ordinary action **in the same position**. In 34% of six-seat swaps that action would have played an attack-capable card or Spreadsheet. Such plays do not guarantee a successful attack.

| Seats | Hand alone could improve | Only a swap could improve | Full turns actually gaining stars | Full turns targeting a rival | Full turns passing |
|---:|---:|---:|---:|---:|---:|
| 2 | 89.74% | 2.37% | 77.35% → 79.68% | 40.70% → 38.02% | 4.73% → 3.82% |
| 4 | 92.42% | 1.69% | 80.30% → 81.95% | 41.17% → 38.84% | 4.01% → 3.35% |
| 6 | 90.33% | 2.52% | 78.75% → 81.03% | 38.95% → 36.54% | 5.58% → 4.49% |

The first two columns evaluate the same original full starts, before introducing the rule. At six seats, the paired increase in turns gaining stars was **2.28 ± 0.26 percentage points**, while contact fell **2.41 ± 0.20 points**. Across all turns contact fell by 0.22, 0.35 and 0.44 points at two, four and six seats. Six-seat hard hits fell from 28.67% to 28.45% of turns.

## Does the finish change?

| Seats | Any last-lap lead change | Comeback possible | Finale upset | Final adjustment used to swap | Average final gain |
|---:|---:|---:|---:|---:|---:|
| 2 | 40.35% → 41.13% | 24.38% → 24.22% | 9.45% → 9.24% | 19.73% → 17.96% | 2.11 → 2.09★ |
| 4 | 74.49% → 74.09% | 47.38% → 47.01% | 17.17% → 16.71% | 18.74% → 15.34% | 2.10 → 2.05★ |
| 6 | 81.52% → 81.31% | 54.93% → 53.10% | 21.15% → 20.91% | 20.16% → 15.24% | 1.98 → 1.92★ |

In duels, games with a last-lap lead change increased by 0.78 ± 0.41 points. At six seats the change was −0.22 ± 0.81 points and finale upsets changed by −0.25 ± 0.85 points. The six-seat finale still rewarded planning, but more players chose a hand replacement (60.88% → 64.12%) and fewer swapped. Mean winning scores changed by less than 0.01★ at every size.

The clearest pacing benefit was six-seat reshuffles dropping from **18.45% to 15.49%** (−2.95 ± 0.66 points). Regular swaps spend no hand card. Games averaged 50.59 → 50.29 turns and scoring-only gap fills stayed at 0.25%. Counting turns misses the human time needed to consider up to 15 pairs.

## Does the recommendation depend on bot behavior?

The three sensitivity policies replayed the first 2,304 baseline deals per size. Together with the main comparison this totals **62,208 games**, excluding checks. Margins below are paired percentage-point changes at six seats.

| Swap preference | Full starts swapping at 2 / 4 / 6 seats | Full turns gaining stars at 6 | Full turns targeting a rival at 6 |
|---|---:|---:|---:|
| Only when otherwise passing | 1.06% / 0.75% / 0.94% | +1.05 ± 0.20 | +0.06 ± 0.07 |
| Cautious | 2.68% / 2.31% / 2.64% | +1.00 ± 0.31 | −0.81 ± 0.23 |
| Balanced | 7.62% / 6.59% / 7.08% | +2.28 ± 0.26 | −2.41 ± 0.20 |
| Eager | 12.28% / 11.15% / 10.90% | +3.11 ± 0.51 | −4.00 ± 0.41 |

Cautious requires an extra point of estimated benefit. Eager accepts a scoring swap rated up to 0.70 points below a normal play. In the pass-only check the bot considers a swap only after choosing to pass, and still requires an estimated gain. Even the eager preference changed the six-seat chance of any late lead change by just +0.04 ± 1.61 points. None of these bots deliberately gives up immediate stars to reposition a Defender or prepare for a later turn. A human might.

## What the tests measure

- A full start means a regular turn beginning with a full board. A scoring opportunity compares all legal hand placements and all 15 slot pairs against the current team, before powers. Actual improvement measures the player's score after the whole turn.
- Contact counts each turn that picks a rival or targets their board, even if blocked. A hard hit requires at least one completed move reducing a victim's score by at least three stars. A Rally can hurt the challenger.
- The last lap means the last 2, 4 or 6 turns before the finale, including scoring-only fills. A lead change displaces every previous leader after a turn. Joining a tie is insufficient. A finale upset means no pre-finale leader still wins, even in a tie.
- Comeback potential is the share of games in which a trailing player could beat the pre-finale leading score with one legal final adjustment. Leaders can also improve. These measures describe visible stakes. They cannot establish how much suspense people feel.

## Reproduce

The [model](model.mjs) loads [45c0aab7](https://github.com/alexqmcdonnell/des-game/commit/45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc) from Git in memory. Baseline games run the unmodified engine. The trial adds the regular swap and scores it using the Balanced bot's own formula for keeping a team, including protection and future hand potential. Only swaps raising current stars qualify. The best must beat the ordinary choice by over 0.05 bot points. The bot evaluates regular actions first with the original random tie break. Evaluating swaps consumes no randomness. Each pair of games uses the same initial shuffle and rotating starter. Decisions can later change the random stream.

Use Node 22+ at the repository root. Seven [fixtures](check.mjs) cover legal options, stacks, shielding and the finale. Offering the choice with selection disabled reproduced every baseline metric on 216 test deals. These commands run serially. The [runner](run.mjs) checks all 72 cards and winners, and that each swap keeps the hand intact. The [report](report.mjs) compares policies to the matching baseline seeds. With `--paired`, columns show original / trial / difference / approximate 95% margin. The margin uses paired whole games and linearizes ratios such as hits per turn. Swap-only entries give the treatment and its own margin.

```sh
node simulations/late-swap/check.mjs
node simulations/late-swap/run.mjs 6912 2,4,6 base,balanced 3600 > /tmp/late-main.jsonl
node simulations/late-swap/run.mjs 2304 2,4,6 cautious,passOnly,eager 3600 > /tmp/late-policies.jsonl
node simulations/late-swap/run.mjs 72 2,4,6 off 3600 > /tmp/late-off.jsonl
node simulations/late-swap/report.mjs /tmp/late-main.jsonl /tmp/late-policies.jsonl /tmp/late-off.jsonl --fields=move,anyMove,improved,fullContact,lateChange,finalTurnover --paired
```
