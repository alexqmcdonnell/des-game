# Pickle rematches and the cost of a pause

**Give the bots a mild preference for variety.** Keep every printed rule, the v31 prize evaluations, Defender decisions and random throws. Use 3.5 points in the bot's move rating. This never changes a card's stars or forbids a move.

- **Two seats.** Discount playing Pickle if either the table's most recent play or the bot's own most recent play was Pickle. This raises the existing 1.5 to 3.5. Keep the existing one-point discount for taking Pickle as a prize.
- **Three to six seats.** Discount playing Pickle only if the last table play was Pickle. When choosing whom to challenge, also discount each rival this bot actually faced within one lap by 3.5. Include both directions. A blocked challenge never counts. Continue to prefer a rival with a legal prize to one with none.

Use the last regular or FastPass play for the play check. Ignore passes, blocks and automatic placements. The opponent check needs only public history. Keep the current regular turn number and the turn of the last actual Rally per pair. Count a rematch when the difference is at most the number of seats.

## Did it stop loops?

Results show **published v31 policy → recommendation**. One guest keeps playing Balanced or acts like a fan who always plays Pickle and takes Pickle as a Rally prize whenever possible. Only the other bots change policy.

| Seats, guest | 3 plays | Quick rematch | 3 Rallies | Rallies per game |
| --- | ---: | ---: | ---: | ---: |
| 2, Balanced | 0.30% → 0.01% | 13.2% → 11.6% | 1.7% → 1.1% | 1.73 → 1.72 |
| 2, fan | 3.19% → 0.50% | 42.2% → 41.7% | 14.9% → 13.3% | 2.37 → 2.32 |
| 3, Balanced | 9.60% → 0.27% | 36.0% → 19.8% | 8.3% → 2.1% | 3.40 → 3.13 |
| 3, fan | 15.96% → 0.36% | 43.5% → 27.8% | 15.8% → 5.0% | 3.96 → 3.62 |
| 4, Balanced | 8.54% → 0.07% | 34.7% → 15.1% | 5.5% → 1.1% | 4.60 → 4.33 |
| 4, fan | 12.34% → 0.21% | 41.4% → 22.4% | 8.2% → 2.5% | 5.13 → 4.76 |
| 5, Balanced | 9.38% → 0.13% | 36.6% → 14.7% | 3.6% → 1.0% | 5.96 → 5.58 |
| 5, fan | 12.67% → 0.04% | 41.3% → 18.2% | 6.1% → 1.9% | 6.47 → 6.05 |
| 6, Balanced | 11.23% → 0.09% | 36.4% → 12.0% | 3.4% → 0.5% | 7.41 → 7.01 |
| 6, fan | 14.08% → 0.07% | 41.1% → 16.8% | 4.6% → 1.0% | 7.94 → 7.39 |

Percentages include every game. **3 plays** means three consecutive Pickle choices across the table, including blocked attempts. A pass or different choice breaks the run. A **quick rematch** counts the same pair facing off twice within one lap. **3 Rallies** requires that spacing twice in succession for that pair, even if others play between them. Each Rally starts at the first throw.

In fan duels, runs of three plays dropped from **441 games to 69** out of 13,824. Three-Rally chains fell by 1.66 percentage points (approximate paired 95% margin ±0.22). The player can still choose Pickle repeatedly. With six seats and a Balanced guest, quick rematches fell by 24.38 points (±1.28).

## Did the table stay competitive?

| Seats, guest | Guest wins | Game ties | Other conflicts | Big reversals |
| --- | ---: | ---: | ---: | ---: |
| 2, Balanced | 50.3% → 50.1% | 10.0% → 10.0% | 4.05 → 4.05 | 1.44 → 1.44 |
| 2, fan | 50.1% → 49.9% | 10.2% → 10.2% | 4.03 → 4.04 | 1.48 → 1.48 |
| 3, Balanced | 33.3% → 31.8% | 14.5% → 15.2% | 6.88 → 6.90 | 3.03 → 2.96 |
| 3, fan | 33.8% → 33.0% | 14.3% → 14.3% | 6.82 → 6.88 | 3.14 → 3.07 |
| 4, Balanced | 24.5% → 24.8% | 16.8% → 17.5% | 10.03 → 10.12 | 4.28 → 4.24 |
| 4, fan | 24.3% → 24.8% | 16.6% → 17.2% | 10.01 → 10.09 | 4.40 → 4.30 |
| 5, Balanced | 21.3% → 19.9% | 19.2% → 19.9% | 13.66 → 13.67 | 5.58 → 5.43 |
| 5, fan | 20.2% → 19.6% | 17.9% → 18.8% | 13.67 → 13.72 | 5.65 → 5.54 |
| 6, Balanced | 16.6% → 16.7% | 20.8% → 19.7% | 17.32 → 17.39 | 6.74 → 6.64 |
| 6, fan | 17.7% → 17.1% | 20.7% → 20.6% | 17.33 → 17.40 | 6.82 → 6.70 |

Guest wins split credit for tied winners. Game ties count any shared first place. **Other conflicts** count successful non-Rally steals, hand transfers, removals, replacements and trades, one per target. **Big reversals** count regular turns where someone started at least three stars behind the high score and ended in sole first place. Include blocks and FastPass effects, then stop before scoring-only play or the final swaps. Both counts are averages per game.

Big reversals fell by at most 2.8% across these comparisons. Extra passes averaged under 0.07 per game. About a third of throw pairs tied (33.1–33.7%). The largest guest win change was at three seats with a Balanced guest, down 1.46 percentage points (±1.38). That smaller sample warrants another look if three-player balance becomes a concern.

## Why this mix?

A five-point penalty for both playing and taking Pickle reduced rematches but also reduced successful exchanges. In 3,456 exploratory fan duels, those exchanges fell from 6.13 to 5.98. Pushing Defender harder on rematches gave the fan an extra 1.2 percentage points of win credit. A separate screen put 3.5 and 5 close together on repeat plays, so we tested the smaller change on fresh deals.

For larger tables, a simpler option applies the duel's repeat-play check with no change of rival. Here is **that simpler option → recommendation**, on the same fresh deals. Both preserve the original prize logic for larger tables.

| Seats, guest | Quick rematch | 3 Rallies | Rallies per game | Big reversals |
| --- | ---: | ---: | ---: | ---: |
| 3, Balanced | 22.5% → 19.8% | 2.3% → 2.1% | 3.07 → 3.13 | 2.97 → 2.96 |
| 3, fan | 30.2% → 27.8% | 5.6% → 5.0% | 3.47 → 3.62 | 3.04 → 3.07 |
| 4, Balanced | 20.3% → 15.1% | 1.6% → 1.1% | 4.20 → 4.33 | 4.22 → 4.24 |
| 4, fan | 26.6% → 22.4% | 3.2% → 2.5% | 4.60 → 4.76 | 4.26 → 4.30 |
| 5, Balanced | 20.6% → 14.7% | 0.9% → 1.0% | 5.39 → 5.58 | 5.39 → 5.43 |
| 5, fan | 24.5% → 18.2% | 2.2% → 1.9% | 5.81 → 6.05 | 5.50 → 5.54 |
| 6, Balanced | 18.3% → 12.0% | 0.8% → 0.5% | 6.66 → 7.01 | 6.54 → 6.64 |
| 6, fan | 22.6% → 16.8% | 1.6% → 1.0% | 7.05 → 7.39 | 6.60 → 6.70 |

## Reproduce

The [simulation](rally-cooldown.mjs) loads revision `45c0aab` from Git into memory. It changes only move ratings. Each bot receives its own hand, the current legal choices and public information. The first player and guest positions rotate independently. The script checks the complete physical inventory after every game. In the commands, `medium` uses the duel repeat check and `rotate` uses the larger-table rule. The bot rating adjustments are at lines 17–26. Lines 76–81 and 95–105 handle the public pair history.

These three commands produce **151,416 held-out games** using 29,844 seeded starts. Each start is reused for all policies and both guest profiles at its size. Output arrays give the mean, paired change from base and 1.96 times the standard error of that change. The intervals are for individual comparisons. This tests behavior under controlled choices. How often a family enjoys a rematch still needs a table test.

```sh
node simulations/rally-cooldown.mjs 13824 2 base,medium holdout
node simulations/rally-cooldown.mjs 5760 4,6 base,medium,rotate holdout
node simulations/rally-cooldown.mjs 2250 3,5 base,medium,rotate holdout
```

<details>
<summary>Earlier exploratory comparisons on separate seeds</summary>

```sh
node simulations/rally-cooldown.mjs 3456 2 base,play,prize,both,block,guard
node simulations/rally-cooldown.mjs 1440 4,6 base,soft,play,both
node simulations/rally-cooldown.mjs 1440 2 base,medium,guarded,middle,play tune
node simulations/rally-cooldown.mjs 1152 4,6 base,medium,light,spread,hybrid,soft,table,rotate tune
```

</details>

## Three-player follow-up

**Analysis plan recorded before running the follow-up, 17 December 2026 UTC.** Use 55,296 fresh matched deals per guest, with independent rotation of guest and starting seat. Use the current game's built-in policies. Keep the guest on policy 1 in both tests. Switch the other two seats together from policy 1 to policy 2. Repeat with the same guest forced to choose Pickle when playing or selecting a Rally prize, on the same deals.

The single primary outcome is the Balanced guest's share of wins, splitting ties. Estimate policy 2 minus policy 1 with a two-sided paired 95% interval (mean difference ± 1.96 standard errors). A difference of one percentage point means one win per hundred games. Use that as the practical threshold. Call the effect small only if the entire interval lies between −1 and +1 points. Separately report whether the interval excludes zero. The earlier holdout suggested a 0.28-point margin at this sample size.

Secondary outcomes are games with a quick rematch and big reversals per game, defined above. Fan results are a sensitivity check. No pooling with earlier runs, interim tests, sample extensions or discarded outcomes. Use distinct 32-bit seeds from SHA-256 with prefix `third-seat-check-2026-12-17-v1/`, excluding prior three-seat holdout seeds.

### Result

**The earlier 1.46-point dip did not repeat.** Across 221,184 games the Balanced guest's win share changed by −0.002 percentage points. The paired 95% interval of −0.284 to +0.280 includes zero and lies entirely within the one-point threshold. There is no reason from this test to give three-player tables a special bot policy.

| Guest and outcome | Original bots | Updated bots | Change (paired 95% interval) |
| --- | ---: | ---: | ---: |
| Balanced win share | 33.341% | 33.340% | −0.002 pp (−0.284 to +0.280) |
| Balanced quick rematch | 35.11% | 19.55% | −15.57 pp (−15.90 to −15.24) |
| Balanced big reversals | 3.021 | 2.946 | −0.075 (−0.085 to −0.064) |
| Fan win share | 33.11% | 32.85% | −0.25 pp (−0.55 to +0.05) |
| Fan quick rematch | 42.93% | 27.69% | −15.23 pp (−15.56 to −14.91) |
| Fan big reversals | 3.134 | 3.025 | −0.109 (−0.121 to −0.097) |

For a Balanced guest, every 100 games saw about 16 fewer games with a quick rematch and seven to eight fewer big reversals in total. Changes use unrounded estimates. “pp” means percentage points. Secondary intervals are descriptive.

Run [the three-player check](rally-three.mjs) with `node simulations/rally-three.mjs`. The test used the production engine, both built-in policies and the same public information filter and random generator as revision `4617145`. The history recorder was added during the run. Its code is outside those helpers and the script loads only the two helpers it uses.
