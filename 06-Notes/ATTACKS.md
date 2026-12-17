# Des of All Trades · Attacks and balance · v30

**Players targeted a rival on half of all turns in duels and about 53% at larger tables.** In 1,152 four-player games, just one table made it through the first lap without anyone targeting a rival.

| Players | Mean turns per game | Turns with contact | Quiet first laps | Defender blocks / attacks | Block rate |
|---:|---:|---:|---:|---:|---:|
| 2 | 13.53 | 50.36% | 106 | 1,331 / 7,436 | 17.90% |
| 4 | 32.27 | 53.52% | 1 | 2,566 / 18,716 | 13.71% |
| 6 | 53.80 | 52.64% | 0 | 3,991 / 30,458 | 13.10% |

A turn counts once for contact when someone targets a rival, even if Defender blocks, Rally awards no prize, or FastPass leads to another attack. A correct Audit guess also counts when it leads to a target. A quiet first lap means no contact in the first turn around the table.

## What Defender can stop

[Six Deses](https://github.com/alexqmcdonnell/des-game/blob/main/cards.html) have sword-marked attacks. DJ, Contractor, Pickle, Dinner, Skipper and Bartender made **56,610 attacks**. Defender blocked 7,888 from hand. The denominator includes attacks when a player had no Defender or no empty spot. It excludes targets already off limits because a Defender was beside them.

**Spreadsheet bypasses both defenses.** Each correct hand-size guess lets the player take one teammate from that rival if available. A single Audit can hit several teams.

| Players | Audits played | Teammates stolen | Steals per Audit | Steals beside Defender |
|---:|---:|---:|---:|---:|
| 2 | 567 | 411 | 0.72 | 56 |
| 4 | 1,417 | 2,053 | 1.45 | 371 |
| 6 | 2,351 | 5,099 | 2.17 | 946 |

At six seats, Audit took over twice as many teammates per play as a successful single-target steal. Watch whether this feels fair at a live table, especially when several players have built around Defender.

## Who won?

Each percentage is the win rate per seat with that bot strategy or starting position. Tied winners split credit equally.

| Players | Balanced | Rush | Attack | Engine | First seat |
|---:|---:|---:|---:|---:|---:|
| 2 | 50.61% | 44.36% | 51.22% | 53.82% | 49.78% |
| 4 | 22.64% | 24.78% | 25.04% | 27.53% | 23.52% |
| 6 | 16.03% | 17.31% | 16.07% | 17.26% | 15.53% |

Engine led at two and four seats. At six, Rush and Engine finished within 0.05 percentage points of each other. At four seats, players dealt Doctor won 17.00% of the time and players dealt Hiker won 31.85%. Opening hands overlap, so this gap warrants a controlled test before changing either card.

## Why Pickle is still a legal Rally prize

Duel bots now prefer another similarly valuable prize and are less likely to play Pickle twice in a row. Across the same 1,152 duel seeds, completed Rallies fell from 2.38 to 1.72 per game. See the [Rally tests](RALLY.md) for the bot changes.

In a separate trial with the earlier bots and 576 matched duels per rule, banning Pickle as a prize cut the share of games with a rematch within two turns from 41.3% to 21.9%. The cost was more Rally wins with no legal prize, up from 10.7% to 27.7%.

## Reproduce

Run `node simulations/attack-check.mjs 1152` from the v30 checkout. The [simulation](https://github.com/alexqmcdonnell/des-game/blob/main/simulations/attack-check.mjs) rotates starting seats and strategies across 3,456 seeded games, limits bots to their own hand and public information, and checks winners and all 72 cards. These results describe bot play. [Earlier interaction trials](https://github.com/alexqmcdonnell/des-game/blob/main/INTERACTION.md) used historical rules.
