# Does chasing Ref and Captain win more games?

**A blanket preference made the bot play more multipliers without a clear win gain.** Across 1,296 matched deals, the chance of playing at least one rose by 4.48 percentage points. The chance of finishing with one fell by 0.54 points. Win share changed by −1.08 points, with an approximate 95% interval from −3.35 to +1.19.

I’d keep the current values on this evidence. The standard bot already recognizes strong doubling opportunities. This test asks whether it should prioritize these cards even more. It leaves open whether a specific pairing is too powerful or whether players feel constrained to build around multipliers.

## Win share for the same seat

| Players | Standard | Favor multipliers | Change in percentage points | 95% interval |
| --- | ---: | ---: | ---: | ---: |
| 2 | 49.31% | 49.07% | −0.23 | −4.27 to +3.81 |
| 4 | 27.10% | 24.79% | −2.31 | −6.33 to +1.70 |
| 6 | 17.23% | 16.54% | −0.69 | −4.46 to +3.07 |

## How often did the bot play and keep them?

Each cell shows standard → favored. Playing counts hand plays, including Disney’s extra play. The final team includes trades, thefts, gifts and final replacements. A card on the team may have no eligible partner.

| Players | Played either | Mean plays | Either on final team | Mean final stars |
| --- | ---: | ---: | ---: | ---: |
| 2 | 73.38% → 78.47% | 1.09 → 1.30 | 65.97% → 67.59% | 16.26 → 16.23 |
| 4 | 73.61% → 78.94% | 1.19 → 1.39 | 60.88% → 59.49% | 16.37 → 16.34 |
| 6 | 84.26% → 87.27% | 1.42 → 1.59 | 65.74% → 63.89% | 16.59 → 16.40 |

## Reproduce

Run [the simulation](simulations/mult-bias.mjs) in a Git checkout containing `c05f2d1`, the reaction-only Defender rules.

```sh
for players in 2 4 6; do
  node simulations/mult-bias.mjs "$players" 432
done
```

Each size uses 432 pairs, for 2,592 games overall. Each pair repeats the same seed, opening deal, deck, starting player and test seat. Both seats rotate through all starting-player and test-seat combinations equally. All bots use Balanced and see only their own hand. In the second game, the test seat gives Ref and Captain an extra two points in the rating used to choose which card to play. Actual stars, placements, attacks, blocks and final swap evaluation stay unchanged. Choices and subsequent draws may diverge.

Ties divide win credit equally. Each change uses unrounded paired results. Approximate 95% intervals use 1.96 times the standard error of the paired differences. Overall estimates average all three sizes equally, combining independent variances. These intervals describe simulation noise and cannot predict how human players would adapt.
