# Should the rivals play differently?

**Offer varied rivals as a choice. Keep Balanced as the default.** Players can respond to different priorities across the table, but the differences are modest. Rush favors immediate points, Engine values its next play and Attack puts more weight on disrupting a rival. The test does not show broader winning strategies. A duel against Rush is also easier than one against the other two styles.

## Same deal, different opponents

Each arrow goes from all Balanced to varied rivals. The player's seat always uses Balanced. Tied leaders split the win.

| Seats | Player win rate | Change ± 95% margin, points | Contact turns | Turns with a 3★ hit | Mean turns |
|---:|---:|---:|---:|---:|---:|
| 2 | 49.69 → 50.82% | +1.13 ± 0.64 | 50.92 → 50.60% | 19.75 → 19.31% | 13.42 → 13.41 |
| 4 | 24.70 → 24.28% | −0.42 ± 1.20 | 53.69 → 53.50% | 27.84 → 27.27% | 30.90 → 30.82 |
| 6 | 16.85 → 16.41% | −0.44 ± 1.10 | 52.50 → 52.21% | 28.77 → 28.18% | 50.66 → 50.69 |

No two- or four-player game needed a reshuffle. At six seats, reshuffles occurred in 18.10% → 17.56% of games (−0.54 ± 1.23 points). Emergency gap filling stayed rare, 0.27% → 0.26%.

In duels the player won 53.28% against Rush, 49.84% against Engine and 49.34% against Attack. For the same Rush deals, the player won 49.41% against Balanced. That's a paired change of +3.86 ± 1.37 percentage points.

## What changes at the table?

At four seats, Rush, Engine and Attack targeted rivals on 51.39%, 54.16% and 54.56% of their turns. Their respective win rates were 23.80%, 25.78% and 26.14%. At six, those styles targeted rivals on 50.26%, 52.74% and 53.37% of turns and won 16.54%, 16.95% and 16.66% per seat.

| Seats | Effective opponent openings | Effective winning builds | Winner set differed on the same deal |
|---:|---:|---:|---:|
| 2 | 7.04 → 7.12 | 7.03 → 6.99 | 21.34% |
| 4 | 6.95 → 7.03 | 6.13 → 5.96 | 71.04% |
| 6 | 7.27 → 7.31 | 5.85 → 5.92 | 84.87% |

Changing opponents often changes who wins a particular deal, especially with more seats. It adds little variety across many games. The effective number of different opening plays (each opponent’s first Des or pass) moved by less than 0.1. Winning build counts moved in both directions. Show each rival’s priority if offering the option so a player can anticipate their behavior.

## Method

Run `node simulations/mixed-table.mjs 6912` from the repository root. The [runner](mixed-table.mjs) uses the engine, bot evaluator, unlimited hand and public information filter from `45c0aab7`. It compares 13,824 paired duel deals (4,608 per opponent) and 6,912 pairs each at four and six seats, totaling 55,296 games. Rotate the first player and the starting position of a repeating Rush, Engine, Attack sequence independently, so every offset meets each starting seat equally. Identical shuffles begin each pair. Subsequent choices may consume randomness differently. Output arrays give the baseline, variant, paired difference and approximate 95% margin using games as independent units.

A turn counts once for contact when a rival is selected, even if blocked. A 3★ hit requires at least one completed move reducing a rival board by three or more. An extra play belongs to its original turn. Build groups record whether a positive double, a Chef stack, a Hiker and a Jockey are present. Effective counts equal one divided by the sum of squared shares. This measures variety across outcomes. It cannot establish what human players find fun.
