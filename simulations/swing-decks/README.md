# Des of All Trades · Late lead changes in a 72-card deck

**For v31, test A at a physical table.** Swap a Costco for a Hiker and a Contractor for a Skipper. A consistently raised the rate at which a late attack knocked the leader out of first. Gains in round-end lead changes were smaller, particularly at four. Expect slightly fewer turns involving contact, a higher share of damaging hits and fewer quick Rally rematches. At six seats the 95th percentile stayed within one turn of the original. The count change alone gives little reason to expect a larger reward for choosing the best empty spot.

This count-only study covers **733,968 completed games** across 52 alternative recipes and the control. Matched runs deliberately reuse a deal, including 248,832 games for the main placement test and 110,592 follow-up games. All findings apply to the pinned v31 bots.

## Three decks in the final comparison

All use [45c0aab](https://github.com/alexqmcdonnell/des-game/commit/45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc). No changes to powers, stars, turns, scoring, intelligence or deck size. The current deck in that revision has four DJs, six Pickles and a single Spreadsheet. Both challengers keep those counts.

| Recipe | Costco | Hiker | Contractor | Skipper | Dinner | Bartender |
|---|---:|---:|---:|---:|---:|---:|
| Current | 3 | 4 | 5 | 5 | 4 | 4 |
| A | 2 | 5 | 4 | 6 | 4 | 4 |
| B | 2 | 5 | 5 | 5 | 3 | 5 |

Each alternative swaps a Costco for a Hiker. Hiker rewards setting low-value teammates beside him. Reducing Costco also reduces extra draws. A replaces a hand inspection with a knockout that opens a gap. B replaces a hand request with a gift that keeps the targeted spot occupied.

## What happens at mixed tables?

Each row compares **13,824 paired deals per size** against the current deck. The first two columns of outcomes measure clear changes between complete rounds starting with round four versus round five. The last two isolate a Sword attack that immediately knocks the sole leader out of first in round five or later. All changes compare against the same-size control. The last column is a rate, so extra turns alone cannot improve it.

| Seats | Deck | Games with a switch | Switches per 100 round pairs | Games with a direct unseating | Direct unseatings per 100 late turns |
|---|---|---:|---:|---:|---:|
| 2 | Current | 26.91% | 13.18 | 28.99% | 6.60 |
| 2 | A | 28.20% | 13.56 | 31.34% | 7.11 |
| 2 | B | 27.44% | 13.53 | 30.04% | 6.88 |
| 4 | Current | 62.20% | 30.89 | 81.88% | 12.85 |
| 4 | A | 63.01% | 31.11 | 84.28% | 13.49 |
| 4 | B | 62.21% | 31.21 | 82.60% | 13.20 |
| 6 | Current | 72.58% | 34.72 | 95.84% | 12.95 |
| 6 | A | 75.17% | 35.60 | 96.79% | 13.55 |
| 6 | B | 73.31% | 35.04 | 96.40% | 13.43 |

**A's advantage is clearer for individual attacks than for round-end standings.** In four-player games, for example, an attack can unseat a leader only for that player to regain first by the end of the round. The estimated increase in round-end switches there is small enough to be sampling noise. The following are paired changes for A, each with its approximate 95% margin. The last column counts the subset of direct unseatings in which the victim lost at least five stars on the hit.

| Seats | Games with a switch, points | Switches per 100 round pairs | Direct unseatings per 100 late turns | Five-star unseatings per 100 late turns |
|---|---:|---:|---:|---:|
| 2 | +1.29 ± 0.60 | +0.37 ± 0.32 | +0.51 ± 0.15 | +0.43 ± 0.12 |
| 4 | +0.82 ± 0.91 | +0.23 ± 0.54 | +0.64 ± 0.15 | +0.72 ± 0.13 |
| 6 | +2.58 ± 0.97 | +0.88 ± 0.60 | +0.61 ± 0.13 | +0.61 ± 0.11 |

**Big plays.** Consider a player who starts a late turn at least three behind a clear leader, then ends in sole first after improving their margin over the best rival by at least six. With A, the share of games with such a turn rose from 31.83% to 34.69% at two, 59.72% to 62.23% at four and 72.83% to 74.83% at six. This includes the whole turn, so it can capture a strong placement, combo or FastPass as well as an attack.

### Cost in time and repeated attacks

| Seats | Deck | Mean turns | 95th / 99th | Reshuffle | Forced finish | Contact turns | Quick rematch | 3+ Pickle run |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 2 | Current | 13.38 | 19 / 22 | 0% | 0% | 50.50% | 13.26% | 0.18% |
| 2 | A | 13.51 | 19 / 23 | 0% | 0% | 50.06% | 12.87% | 0.18% |
| 2 | B | 13.37 | 19 / 22 | 0% | 0% | 49.18% | 13.23% | 0.20% |
| 4 | Current | 30.77 | 41 / 48 | 0% | 0% | 53.39% | 35.11% | 8.58% |
| 4 | A | 31.03 | 42 / 48 | 0% | 0% | 52.97% | 33.46% | 7.90% |
| 4 | B | 30.67 | 41 / 47 | 0% | 0% | 52.17% | 34.39% | 8.17% |
| 6 | Current | 50.74 | 68 / 78 | 18.76% | 0.30% | 52.33% | 37.88% | 10.78% |
| 6 | A | 51.09 | 68 / 78 | 18.85% | 0.25% | 51.89% | 35.08% | 9.82% |
| 6 | B | 50.35 | 67 / 77 | 16.13% | 0.17% | 51.22% | 36.41% | 10.62% |

At six, A changed the reshuffle rate by **+0.09 ± 0.84 points**. Games lasting at least 72 turns went from 2.84% to 2.80%. B buys a shorter game at the cost of fewer contacts. For A, contacts fell about 0.4 points at each size but hits costing the victim at least three stars rose by 0.70, 0.77 and 0.67 per 100 turns. A hit can be a steal or exchange as well as a knockout. The main cost in duels was a slight drop in opening interaction. Quiet first rounds rose from 10.03% to 10.63%.

**Choice and balance.** A raised the share of tactical placements from 26.48% to 27.36% at two, 30.02% to 30.59% at four and 33.05% to 33.43% at six. The share of turns with at most one playable name also rose by 0.24, 0.27 and 0.40 points. First-seat wins changed by +0.06, −0.05 and −0.57 points respectively. No mixed style moved by more than 0.7 points with A. Rush remains weaker at two, winning 45.59% versus 52.21% for Engine. See [all mixed results](mixed.jsonl).

## Do the default bots agree?

An independent [all-Balanced test](balanced.jsonl) used 13,824 fresh paired deals per size. The table shows changes versus the current deck with paired 95% margins. The first two outcome columns use percentage points.

| Seats | Deck | Games with a clear switch | Games with a direct unseating | Switches per 100 round pairs | Unseatings per 100 late turns |
|---|---|---:|---:|---:|---:|
| 2 | A | +1.16 ± 0.61 | +2.02 ± 0.63 | +0.37 ± 0.33 | +0.37 ± 0.16 |
| 2 | B | +0.54 ± 0.59 | +1.37 ± 0.61 | +0.37 ± 0.32 | +0.29 ± 0.15 |
| 4 | A | +0.83 ± 0.91 | +2.18 ± 0.68 | +0.52 ± 0.54 | +0.64 ± 0.15 |
| 4 | B | +0.02 ± 0.90 | +1.38 ± 0.67 | +0.53 ± 0.53 | +0.50 ± 0.15 |
| 6 | A | +1.50 ± 0.97 | +0.72 ± 0.40 | +0.56 ± 0.60 | +0.68 ± 0.13 |
| 6 | B | −1.18 ± 0.96 | +0.22 ± 0.40 | −0.02 ± 0.59 | +0.52 ± 0.13 |

At six, A increased average duration by 0.52 ± 0.19 turns. The 95th and 99th percentiles both went up one turn, to 68 and 78. Reshuffles went from 17.98% to 18.63% (+0.65 ± 0.84 points), and emergency finishes from 0.27% to 0.23%. Quick rematches fell from 36.89% to 33.91%. B lowered the refill rate to 16.26%, but it also reduced six-seat games with a clear switch. At two, A raised average duration by 0.13 turns and the 95th percentile by one, with quick rematches down from 12.62% to 11.92%. The study measures turns. Human thinking time remains unmeasured.

## Does thoughtful placement pay?

A [separate experiment](placement.jsonl) ran the same deal twice, with one seat rotating across all starting positions. In one game everyone used Balanced. In the other the test seat picked uniformly among legal empty spaces **only** when all its available placements were empty and there were at least two choices. It still picked its card, evaluated stack choices and replacements, defended, made trades, rearranged and used its last swap with the normal policy. Its alternate placement drew from an independent random stream. Every bot could react to the resulting position.

Each entry below is the normal bot's win share minus the altered seat's win share, in percentage points, on 13,824 new paired deals per size and deck. A positive gap favors the normal bot. The last column measures how much A changed that advantage, using the paired difference of the gaps.

| Seats | Current | A | B | A minus current |
|---|---:|---:|---:|---:|
| 2 | +2.05 ± 0.79 | +2.08 ± 0.80 | +2.52 ± 0.80 | +0.03 ± 0.71 |
| 4 | −1.40 ± 0.82 | −0.85 ± 0.82 | −0.70 ± 0.83 | +0.55 ± 1.00 |
| 6 | −0.64 ± 0.75 | −1.09 ± 0.76 | −1.09 ± 0.75 | −0.44 ± 1.03 |

The normal bot benefits in duels. The advantage disappears or reverses at larger tables. The estimated difference between A and the current deck is small compared with the uncertainty at every size. This tests one specific placement policy. It leaves the strategy in all other choices intact.

### Where does the early advantage go?

A [follow-up](pressure.jsonl) repeated the comparison on 9,216 additional pairs per size and recipe for the current deck and A. Each entry below is normal placement minus randomized placement for the same test seat. Early stars use the end of round four, or the pre-finale team if the game ended sooner. Target selections count opponents picking a spot on that seat’s team, including Rally prizes and Audits. Stars lost measures cumulative net damage across the entire game when those hits actually landed.

| Seats | Deck | Early stars | Extra targets | Extra stars lost | Stars before finale | Gain from last swap | Final stars | Win share difference, points |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 2 | Current | +0.73 | +0.04 | +0.67 | +0.45 | −0.27 | +0.18 | +1.33 ± 0.96 |
| 2 | A | +0.75 | +0.04 | +0.76 | +0.46 | −0.28 | +0.19 | +1.64 ± 0.97 |
| 4 | Current | +0.34 | +0.20 | +1.00 | +0.16 | −0.19 | −0.03 | −1.03 ± 1.02 |
| 4 | A | +0.37 | +0.22 | +1.09 | +0.13 | −0.15 | −0.02 | −1.17 ± 1.02 |
| 6 | Current | +0.21 | +0.24 | +1.04 | +0.05 | −0.13 | −0.09 | −1.36 ± 0.93 |
| 6 | A | +0.26 | +0.27 | +1.23 | +0.03 | −0.16 | −0.12 | −1.31 ± 0.92 |

The normal bot scores earlier and draws more fire. With six seats on A, its early edge is **+0.26 ± 0.04 stars**. Opponents target it 0.27 ± 0.03 more times and it suffers 1.23 ± 0.15 more stars of damage over the whole game. Its lead over the alternate policy shrinks to **+0.03 ± 0.06** before final adjustments. Both policies make smart final moves. The alternate seat has more room to recover and adds 2.12 stars versus 1.96, leaving the normal policy **0.12 ± 0.06 stars behind**. The pre-finale and adjustment differences add up to the final difference before rounding. Damage is cumulative and can be repaired. It cannot simply be subtracted from the early lead.

**At the table**, build early in a duel. With several rivals, check whether a valuable pairing is exposed. Protect it with an adjacent Defender if possible, or keep a final swap in mind. Moving a Captain above a Chef stack at the end can make the double count after opponents have used their attacks. The experiment changed where a bot placed cards. It cannot establish that deliberately staying behind works or isolate targeting as the only cause.

### Winning team variety

On the unchanged all-Balanced side of those pairs, classify each winning team by the presence of four features used in the [previous tournament](../../NIGHT-DECK.md) — a scoring double, a Chef stack, a Hiker and a Jockey. There are 16 combinations. The effective number of builds is one divided by the sum of squared frequencies. For example, four equally common builds score four. The effective number of roles uses the same formula across occupied winning spots, counting a stack as one Chef. Winners split credit.

| Seats | Effective builds, current → A | Effective roles, current → A | Hiker on winner, current → A | Scoring double, current → A |
|---|---:|---:|---:|---:|
| 2 | 7.04 → 7.20 | 12.88 → 12.63 | 42.74% → 48.26% | 75.05% → 74.76% |
| 4 | 6.06 → 6.15 | 11.71 → 11.53 | 46.10% → 51.58% | 85.58% → 84.58% |
| 6 | 5.86 → 5.98 | 10.94 → 10.85 | 47.16% → 53.82% | 89.94% → 88.74% |

A shows a small increase in effective builds (+0.15 ± 0.08, +0.09 ± 0.10, +0.13 ± 0.11). Individual role appearances became slightly more concentrated. The extra Hiker is itself part of how builds are classified. B gives a stronger gain in effective builds (+0.35, +0.26, +0.32) but sacrifices some interaction.

## How the tests work

The first [screen](screen.jsonl) paired the control with 40 substitutions on 432 mixed deals per size. These cover 38 distinct alternative recipes. Two recipes involving two swaps each were tried with both mappings from removed to replacement cards. The [second screen](screen2.jsonl) compared 20 alternatives with the control on 1,152 new mixed deals per size. Together they cover 52 distinct alternatives. The screens are exploratory. Among other options they tried adding more DJs, trimming Defenders and reducing Pickle. The search is selective.

A and B advanced because both were promising for direct late attacks and positional choices while avoiding a large increase in six-seat reshuffles. Both also had positive estimated changes in clear leader switches per comparable round at four and six seats in the second screen. Those are selection criteria. The finalists were fixed before drawing the confirmation samples.

**Independent deals and matching.** The scripts load the three game modules from the pinned Git revision into memory. [trial.mjs](trial.mjs) tracks the exact physical shuffle and changes only the selected copies before play, even if a changed copy is in the initial hands. The other 70 copies remain in the same positions. The simulation uses the original eight-Chef cap. At this revision the only role count the bot consults is that cap. Every completed run must account for every physical card, including those inside stacks.

The engine and bots use Mulberry32 with a 32-bit starting state derived from SHA-256 over phase, group, seats and pair number. A collision check found three repeated starting states across 156,816 same-size deal keys. Each overlap paired mixed confirmation with a different policy in a placement study. No screened starting state reappeared in confirmation, and the two placement studies had no starting state in common. Different plays can consume different numbers of random draws after the common deal. The first seat rotates. Mixed tables rotate Balanced, Rush, Attack and Engine, with all pairs at two seats, all four at four and the first pair repeated at six. The second group uses Balanced everywhere. Each bot sees its hand and the public board and event evidence. Only legal prompts expose a private inspection. Tied winners divide credit equally.

**Lead changes.** The first eligible pair compares scores after everyone has played four regular turns with scores after everyone has played five. Continue with five versus six, and so on. Every adjacent pair of completed normal rounds counts in the denominator. Only a change from one sole leader to a different sole leader scores a switch. A tie interrupts the sequence. Ignore partial rounds, forced gap filling and the finale. The game-level rate includes games that ended too early for a switch.

**Direct unseating.** Compare the board immediately before and after a resolved Sword attack in round five or later. The target must be the sole leader before the hit and strictly behind the highest score afterward. Dropping into a tie for first does not qualify. A tie between other players for the new lead does. This isolates the removal or exchange, including adjacent bonuses lost, from gains for playing the attacking Des or rearranging the attacker's team. A Rally counter-steal counts for its winner. DJ, Skipper, Bartender and Pickle can cause immediate board damage. Dinner and Contractor target hands. Spreadsheet bypasses defenses but has no Sword. Its effects are included separately in the broader `anyRaid` field. Rates per 100 late turns use all regular turns in rounds five onward, including passes. Extra plays count within their parent turn.

**Other measures.** Contact means choosing at least one rival for an attack or a successful Audit target, including attacks blocked afterward. A quick rematch means the same pair played another unblocked Rally within one table rotation, in either direction. A run means at least three consecutive Pickle play choices anywhere at the table, including blocked attempts. A pass or a different card interrupts the run. A tactical placement offers a spread of at least two immediate stars across legal positions for the chosen card, before its power. Reshuffle counts the engine's one regular discard refill. The long-game threshold is twelve turns per seat, counting all ordinary and forced gap-filling turns but no final adjustments.

**Inference.** The comparison files report each current value and, for alternatives, [estimate, change from current, approximate 95% half-width for the change]. Rates are percentages and changes are in percentage points. Means use paired differences by game. For ratios of sums the paired standard error uses the difference between the two linearized ratios per deal. The uncertainty ranges describe sampling in these bots and decks. They do not cover differences from human behavior or adjust for testing multiple outcomes. Turn percentiles use nearest ranks. The files have aggregates only.

## Reproduce

Use Node 24 with the pinned revision available in Git history. Run sequentially from this directory. `--single-threaded` disables V8 background tasks. Each command uses a single simulation worker.

```sh
node --single-threaded --test trial.test.mjs
node --single-threaded run.mjs screen mixed 432 screen > screen.jsonl
second='Costco-Skipper,Dinner-Bartender,Contractor-Skipper,Costco-Ref,Disney-DJ,Costco-DJ+Pickle-Skipper,Pickle-Skipper+Dinner-Bartender,Pickle-Skipper+Contractor-Skipper,Pickle-Skipper+Defender-DJ,Pickle-Skipper+Defender-Hiker,Pickle-Skipper+Disney-Bartender,Pickle-Skipper+Costco-Skipper,Costco-Skipper+Dinner-Bartender,Costco-Hiker+Contractor-Skipper,Costco-Hiker+Dinner-Bartender,Costco-Ref+Dinner-Bartender,Costco-Captain+Contractor-Skipper,Costco-Ref+Contractor-Skipper,Costco-Skipper+Disney-DJ,Costco-Bartender+Dinner-DJ'
node --single-threaded run.mjs screen2 mixed 1152 "$second" > screen2.jsonl
finalists='Costco-Hiker+Contractor-Skipper,Costco-Hiker+Dinner-Bartender'
node --single-threaded run.mjs confirm mixed 13824 "$finalists" > mixed.jsonl
node --single-threaded run.mjs confirm balanced 13824 "$finalists" > balanced.jsonl
node --single-threaded placement.mjs 13824 "$finalists" > placement.jsonl
node --single-threaded pressure.mjs 9216 > pressure.jsonl
```

In `run.mjs` and `placement.mjs`, write the removed role followed by the replacement role, joined by a hyphen. A plus joins two swaps. The default sizes are 2, 4 and 6. An optional final argument selects a comma-separated subset. The first screen stores estimates only. In the other results, `switch` and `oust` are the percentages of games with at least one event, `switchPct` and `oustPct` normalize by opportunities, and `switches` and `ousts` count events per game. `clearPct` conditions on clear leaders at both boundaries. `fromFour` asks if a unique leader after four rounds ever yields to a different unique leader at a later complete boundary, allowing an intervening tie.

The placement file also includes approximate 95% margins for the within-deck results under `halfWidths`. The variety comparisons use the paired linearized change in the effective number. The [diagnostic file](pressure.jsonl) gives [normal, randomized, normal minus randomized, margin for the difference].
