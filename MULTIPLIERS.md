# Des of All Trades · Are Ref and Captain too strong?

**Keep both for the next physical test.** In four-player games, teams finishing with both multipliers earned 36.51% win credit per team. Teams dealt both earned 27.86%. Giving either card automatic priority while filling a team produced no clear advantage. The strongest reason to watch these roles is how often the doubles decide close finishes, particularly at six seats.

These are v24 simulations at revision `3905eb5`, using unlimited hands, a rotating starter and Balanced bots. Each game awards one win split equally among tied leaders. An average seat therefore earns 50% at two players, 25% at four and 16.67% at six. The four tests below use separate seed ranges. Their groups overlap within each test, so individual rows should not be added together.

## Who finished with a multiplier?

Win credit per team **after the Final swap**, from 1,200 games at each table size. “Only” excludes the other multiplier. Each team counts once regardless of duplicate copies.

| Players | Neither | Ref only | Captain only | Both | At least one |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2 | 34.78% | 57.90% | 52.54% | 61.03% | 55.46% |
| 4 | 13.92% | 29.08% | 27.33% | 36.51% | 29.54% |
| 6 | 7.46% | 20.12% | 21.24% | 29.32% | 22.11% |

At four seats, 3,406 of 4,800 teams held at least one multiplier. Those teams earned 83.83% of all win credit. Placement and survival matter. A player who can keep a Jockey beside Ref may also have protected other high scorers. Looking only at the finish cannot tell us whether to play Ref first.

## What if you start with one?

Win credit by **random three-card deal**, before the first draw, from 2,400 games per size. Count the seat even if it never plays the card. Ref competes with Jockey and Chef in one starter pile. Captain competes with Hiker in another. The first three role columns include any partner. The last column requires both named cards.

| Players | Ref | Captain | Jockey | Ref + Captain |
| --- | ---: | ---: | ---: | ---: |
| 2 | 51.32% | 49.29% | 55.98% | 48.40% |
| 4 | 25.92% | 26.44% | 27.98% | 27.86% |
| 6 | 16.83% | 17.93% | 19.30% | 17.71% |

Captain starts look modestly favorable at four and six. Opening with Jockey was stronger at all three sizes. At four seats, 1,069 players started with both multipliers. Their 27.86% estimate has an approximate 95% margin of ±2.44 percentage points, accounting for players sharing a table.

## Should you play a multiplier whenever you can?

For each table size, 2,304 matched sets replayed the same deal four ways. The control used Balanced throughout. In the other three runs, one seat prioritized Ref, Captain or either whenever it had an open spot. This included FastPass and closing plays. Balanced still chose between eligible cards, chose the spot and handled all other decisions. The trial seat and starter rotated independently. Decisions could change later draws.

The control column gives the trial seat’s win rate. Other columns give **changes in percentage points** with approximate 95% intervals, calculated from the differences within each set before rounding.

| Players | Control | Ref first | Captain first | Either first |
| --- | ---: | ---: | ---: | ---: |
| 2 | 50.78% | 0.00 [−1.51, +1.51] | −0.54 [−2.04, +0.96] | −1.32 [−3.25, +0.61] |
| 4 | 25.26% | +0.33 [−1.10, +1.76] | +0.34 [−1.14, +1.82] | +1.17 [−0.71, +3.04] |
| 6 | 18.00% | −0.08 [−1.39, +1.23] | +0.40 [−0.97, +1.76] | −0.54 [−2.20, +1.12] |

Prioritizing either card changed at least one choice in 70.5% of four-player games. The win rate moved from 25.26% to 26.43%. All nine exploratory intervals include zero. Small benefits or costs are still plausible. This tests playing a multiplier early against bots that already value strong placements.

## How often did doubles decide a result?

In another 1,152 games per size, freeze all teams after the Final swap. Recalculate with one or both doubling powers disabled, keeping printed stars, neighbor bonuses and Chef stacks intact. A second source still doubles the same card once. The first three result columns count **any change in winners**, including a tie gained or broken. The last counts only games where every original winner lost after both powers were disabled.

| Players | Ref off | Captain off | Both off | Both off, no original winner left |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16.8% | 26.4% | 31.2% | 16.8% |
| 4 | 39.1% | 42.6% | 58.5% | 37.2% |
| 6 | 40.8% | 46.6% | 65.8% | 44.3% |

At four seats, disabling Ref cost 3.37 stars per copy on the table and disabling Captain cost 2.93. Ref had no positive target 19.9% of the time, compared with 0.1% for Captain. Captain’s reliability makes him worth watching. The positions reflect choices made **with** these powers. Players could build different teams under a revised rule.

For the next physical test, ask players which moves they gave up to protect a multiplier. Track whether a player with neither card can still see a path to winning before the Final swap.

## Reproduce the results

The four tests ran 41,904 games, including the matched replays. Use Node.js 22+, Python 3 and a clean checkout of the v24 engine. Run from the repository root. Output goes to a temporary directory.

```sh
cd simulations/multipliers
out=$(mktemp -d)
node lineup-multipliers.mjs 2400 > "$out/open.jsonl"
node mult-counter.mjs 1152 > "$out/counter.json"
for n in 2 4 6
do
  node mult-outcomes.mjs "$n" 1200 > "$out/outcomes-$n.json"
  node mult-strategy.mjs "$n" 2304 gaps > "$out/priority-$n.jsonl"
done
python3 mult-strategy-summary.py "$out/priority"
echo "$out"
```

Use `group` in the outcomes files for final teams, `stats` in the opening file for dealt hands and `results` in the counterfactual file for scoring changes. To pool final teams with at least one multiplier, sum their win credits and divide by their combined number of teams.
