# Does an extra DJ keep Pickle in circulation?

**Keep the extra DJ if the aim is fewer repeat Audits.** Trading one Spreadsheet for one DJ showed little risk of extra Pickle loops. Average Rallies and the share of games with a quick rematch both fell in all 18 comparisons. Some differences were tiny, including just one fewer rematch game in 2,880 Rush duels.

**Player preference mattered much more.** One player who always chose Pickle pushed three-Rally chains from about 1 in 60 duels to 1 in 7 on either deck. That player won 50.9% → 50.1% of duels against Balanced, with ties split. If rematches grow tiresome, try taking a different Rally prize when available.

## What happened at the table

Results run from **3 DJ and 2 Spreadsheet → 4 DJ and 1 Spreadsheet**. The second mix matches the v31 deck. Both use the same v30 rules and 72 cards including six Pickles. Balanced is the default bot. Fan means one seat always plays Pickle when legal and takes Pickle as a Rally prize whenever possible. All other decisions stay Balanced.

| Table, seats | Rallies per game | Quick rematch | Chain of 3+ | Prize rematch | Names in first 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced, 2 | 1.77 → 1.73 | 13.0% → 12.3% | 1.6% → 1.6% | 2.7% → 2.4% | 4.32 → 4.32 |
| Balanced, 4 | 4.78 → 4.65 | 36.9% → 35.2% | 5.8% → 5.1% | 10.1% → 9.1% | 4.26 → 4.26 |
| Balanced, 6 | 7.65 → 7.45 | 39.2% → 36.1% | 3.3% → 3.4% | 7.7% → 7.4% | 4.26 → 4.27 |
| Fan, 2 | 2.42 → 2.37 | 43.3% → 42.6% | 14.4% → 14.1% | 36.5% → 35.8% | 4.23 → 4.22 |
| Fan, 4 | 5.35 → 5.18 | 44.7% → 42.5% | 9.1% → 8.6% | 18.1% → 16.7% | 4.21 → 4.22 |
| Fan, 6 | 8.28 → 7.94 | 44.0% → 41.0% | 5.2% → 5.0% | 11.7% → 10.8% | 4.24 → 4.24 |

Percentages include all games. A Rally starts with the first throw. Defender blocks never count. A **quick rematch** is another Rally between the same two players in either direction within one lap. A **chain** requires that spacing at every step, even if others play between Rallies.

A **prize rematch** means a winner took Pickle, chose Pickle at their next play decision and actually faced the same opponent again. This tracks names. Even requiring the prize to be the only Pickle in hand, with no later card spent or second Pickle added before that choice, fan duels still showed 33.2% → 32.1% versus 1.7% → 1.6% with Balanced.

**Shorter games explain part of the drop.** With six Balanced seats there were 1.43 → 1.46 Rallies per ten regular turns. The extra DJ did little to change the pace of challenges. Games where someone took Pickle via DJ or Spreadsheet and chose Pickle at their next play decision went from 22.4% to 21.9% at that size.

**Variety held up early.** Across all comparisons, the average number of different names in a player's first five plays moved by less than 0.02. Over a whole game, tables saw 0.12–0.31 fewer distinct names played. Six Balanced seats made 58.9 → 56.1 plays and saw 14.55 → 14.42 names. These counts include FastPass plays and exclude passes, reactions and scoring-only fills. The first-five average gives each table equal weight and includes seats reaching five plays, over 99% in every test.

## What if the family plays differently?

Each row shows the share of games with a quick rematch. One guest joins Balanced opponents, except in the last row where two guests join. Casual switches to a different legal name at random on one third of non-pass play decisions with alternatives. Attack and Rush use the built-in strategies.

| Guest | 2 seats | 4 seats | 6 seats |
| --- | ---: | ---: | ---: |
| Casual | 14.1% → 13.9% | 34.4% → 33.2% | 39.0% → 34.8% |
| Attack | 12.4% → 12.3% | 36.5% → 34.9% | 38.8% → 35.1% |
| Rush | 14.2% → 14.1% | 37.8% → 36.1% | 40.4% → 37.8% |
| Casual + fan | 40.9% → 40.2% | 42.1% → 41.3% | 43.3% → 39.5% |

For six Balanced seats the estimated rematch change was −3.1 percentage points (approximate paired 95% margin ±1.9). For two with a fan it was −0.7 points (±0.7). These are individual comparisons. The scenarios reuse deals and model preferences, so human playtests are still needed to judge whether rematches feel exciting or repetitive.

## Reproduce

Run [the script](https://github.com/alexqmcdonnell/des-game/blob/main/simulations/family-mix.mjs) with `node simulations/family-mix.mjs 2880` from a checkout containing v30 commit `c4bc2bf`. Each of six profiles and three sizes uses 2,880 matched shuffles on two decks for **103,680 games**. The first seat and guest positions rotate independently. Only one physical card changes before shuffling. Each bot gets its own hand and the public state. All final decks are checked against the expected inventory.

Output arrays give original mean, trial mean, paired difference, 1.96 times its standard error and matched count. One Rush duel pair lacked an eligible table for the first-five metric only. See [the opening tests](FAIR-START.md) for repeat Audit exposure and [the duel tests](RALLY.md) for the bot's existing Pickle preferences.
