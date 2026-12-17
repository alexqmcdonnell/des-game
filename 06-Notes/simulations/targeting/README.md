# Does the victim’s layout matter?

The zero-star Jockey or one-star Ref can be the most valuable prize on a six-card team. To measure that decision we gave one player four different ways to choose which card to attack. In each game, the ordinary player chose whom to attack. Only the choice of a legal card on that same team could change.

## Chance of winning the game

| Spot selection | Two players | Four players | Six players |
|---|---:|---:|---:|
| Balanced, including what the attacker can use | 50.38% | 24.70% | 16.81% |
| Random legal target | 37.74% | 18.50% | 11.90% |
| Largest printed value | 43.18% | 21.30% | 13.06% |
| Most damage to this layout | 51.22% | 24.45% | 16.36% |

The clearest lesson is to **look at what else will lose its bonus**. In duels a player picking by printed stars gave up 7.20 percentage points of win share. A player hitting the most vulnerable spot did slightly better than Balanced. At larger tables the evidence for a difference between those two policies is much weaker.

| Difference against Balanced in percentage points, with approximate 95% margin | Two | Four | Six |
|---|---:|---:|---:|
| Random | −12.64 ± 0.72 | −6.20 ± 0.69 | −4.91 ± 0.63 |
| Printed | −7.20 ± 0.67 | −3.40 ± 0.62 | −3.75 ± 0.57 |
| Damage | +0.84 ± 0.52 | −0.26 ± 0.47 | −0.45 ± 0.43 |

A Balanced player got an average of 1.87, 2.54 and 2.91 decisions between multiple legal targets on a single team at two, four and six seats. In 0.79, 1.37 and 1.68 of those decisions the best and worst targets differed by at least three stars of immediate team damage.

## Protocol

Run `node simulations/targeting/study.mjs 14400`. See [results](results.jsonl). The test uses revision 45c0aab, after the 72-card recipe change and before the new Rally preferences. Each size used 14,400 new starts × four strategies for 172,800 games total. The starting player rotates and each group of four starts with the same shuffle. After the first different choice, later hands, draws and plays can diverge. Split ties equally. An independent random stream breaks ties in the special policies. Report the paired difference with 1.96 times its standard error. These are individual intervals without correction for multiple comparisons.

Only player zero changes. Everyone else uses Balanced. Pickle, Audit, Skipper, DJ and Bartender can have a choice of spots. The alternative policies never change which player is targeted at this decision. They do not choose which Des to play or change how anyone blocks. Damage is calculated before defence. It includes a proposed DJ gift. For Bartender it uses removal alone, because the replacement is chosen later. The printed policy reads just the visible card’s base, even on a Chef stack. Bluffs, social agreements and timing pressures are outside the simulation.
