# Des Dream Team playtest

[Play this edition](https://alexqmcdonnell.github.io/des-game/?game=lineup) · [Rules](lineup.md) · [Earlier editions](design/lineup/previous-playtests.md)

## v16 · Fill empty spots first and score after the turn

**Four Balanced bots averaged 31.09 turns.** Half the games ended by turn 30 and 95% by turn 40. The shortest took 19 turns and the longest took 53. The first team to fill its sixth spot did so around turn 20 and earned 28.35% of shared wins.

Each Des adds his own position bonuses before any multiplier. A Jockey with three neighbors scores five stars, or ten with a Ref beside him. A second multiplier cannot double him again. The harness independently recalculates each position. Jockey has two printed stars, Curling three and Defender zero.

Players move clockwise from one starting player. A full team can replace a teammate. All four teams must still be full after powers, blocks, bonus plays and the end draw. If the deck runs out first, finish the turn and fill remaining holes clockwise with scoring only. None of the 2,880 tournament games needed this fallback.

**Only playing a Des from hand onto your own team triggers a play power.** Gifts, steals and rearrangements never trigger one. A stolen Des can use his power later if played from hand. Position bonuses still apply. Defender only blocks from hand. The tournament checks that transfers lead directly to the next turn or the end of the game. It also checks Rally, Remix and Audit counts against eligible plays.

### Strategy and seat checks

Run `node lineup-test.mjs 960` for three tournaments of 960 games each. Each rotates the starting seat and all 24 strategy assignments. Tied winners split the credit. The mixed table produced these results.

| Strategy | Win share | Mean stars | Position stars | Audit stars | Attacks attempted |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 23.53% | 14.60 | 5.30 | 1.59 | 2.10 |
| Rush | 23.17% | 14.58 | 5.41 | 1.05 | 1.86 |
| Engine | 26.87% | 14.90 | 5.30 | 1.93 | 2.16 |
| Attack | 26.43% | 14.64 | 5.26 | 1.46 | 2.17 |

The four strategies finished within 0.32 stars of each other on average. The bots use different memory windows, so this run cannot isolate the value of planning ahead. At the second table, Balanced earned 38.07%, Rush 33.23%, highest printed stars first 26.77% and random choices 1.93%.

At the third table all four bots used Balanced.

- **Opening order.** Starting seats earned 25.89%, 24.86%, 23.44% and 25.82% of wins. Ties occurred in 13.85% of games.
- **Positioning.** Removing position bonuses from the same final teams changed at least one winner in 61.98% of games, including changes to ties.
- **Bartender.** Of 1,651 targeted gifts, 1,366 landed. Bots delivered 449 Costcos and 353 Refs, both worth zero printed stars. A gifted Costco gives no draws. Ref still doubles adjacent Jockey, Pickleball and Curling, so the bots look for spots where that bonus is wasted.

### Defender · where to block

Defender must enter from hand beside the target, sharing an edge. Use an empty space if any remain on the team. Only a full team can replace a neighbor. Defender stays for zero printed stars and cannot block again.

Of 7,891 attacks at the Balanced table, the targeted player held Defender 2,662 times. In 1,190 of those cases the team had gaps, but none beside the target. The other 1,472 offered a legal block. Players filled 718 gaps, replaced 661 teammates and passed 93 times. Of those passes, 89 came on full teams.

**Where to place Defender mattered more often than whether to block.** Bots had multiple legal placements 1,017 times. In 516 cases every legal block would reduce their score. They accepted that cost 434 times to save the target. The bots also consider their best follow-up play from hand. They passed up a better immediate score 74 times.

In earlier trials of 960 Balanced games per value, lowering Defender from two stars to zero increased the number of decisions where every block cost stars from 243 to 455. Bots still used 97.4% of legal blocks at zero stars and 98.8% at two. Those tests doubled printed stars only, used a three-star Jockey and two-star Curling, and evaluated defense without looking one play ahead. They isolate the cost of Defender under that earlier scoring system.

Bots see their own hand, public events and the choices the rules permit, including private Inspection results. They score gifts using printed stars and position bonuses, check for winning finishes and can let an attack through to keep the game going. In the closing phase they value only scoring. Run `node --test lineup-scenarios.mjs` for focused rules checks.

### Spreadsheet

Run `node lineup-audit.mjs 960` to replay the third table. Its games overlap the tournament above. Alternative guesses are scored afterward, without changing subsequent play. The groups below count trips around the table, including the last partial trip.

| Trips | Audits | Mean stars guessing three | Mean stars with Balanced memory |
| --- | ---: | ---: | ---: |
| 1–3 | 635 | 3.16 | 4.38 |
| 4–6 | 829 | 1.85 | 2.69 |
| 7+ | 463 | 1.28 | 1.91 |
| All | 1,927 | 2.14 | 3.06 |

Guessing three for every rival earned zero in 568 Audits and all six stars in 136. Balanced remembers 12 public events. Perfect recall of public hand changes reconstructed all 5,781 counts, a potential advantage for dedicated counters at a physical table.

### Experiments behind the rule change

These exploratory runs allowed gifts to trigger powers. They used a temporary version of v15 with four Balanced bots, a continuing lookahead instead of a nine-round clock, and reshuffling when necessary. The final bots now account for immediate finishes. The current tournament above is the reproducible benchmark.

First, 960 games per rule used a random lead after the first round and checked for full teams at round end. Requiring empty spots first cut the mean from 11.39 to 8.34 rounds. Games lasting more than 12 rounds fell from 29.79% to 2.92%. The first team to fill earned about 26% of wins either way.

Next, 2,880 games per rule required empty spots first. Seats are listed in opening order. The recycle column counts games that needed a fresh draw pile.

| End check | Starting player | Mean turns | Seat win shares | Recycles |
| --- | --- | ---: | --- | ---: |
| After each turn | Fixed | 30.48 | 27.72 / 23.96 / 22.96 / 25.36% | 0 |
| After each round | Fixed | 33.45 | 19.12 / 20.26 / 25.49 / 35.14% | 4 |
| After each round | Pass left | 33.82 | 26.01 / 24.29 / 25.06 / 24.64% | 8 |

Passing left gave the closest seat shares. Checking after each turn removed the need to track a round leader, saved about three turns and reduced the fixed round’s last-seat advantage.

## Historical v15 · Bartender gifts activate · nine-round limit

**Bots delivered 302 gifts in 192 games at the all-Balanced table.** Defender blocked 106 of 408 attempts. Bots gave Ref 104 times and Costco 90 times, together 64% of delivered gifts. Ref adds no printed stars and can be placed away from the roles he doubles. Costco adds no printed stars either, but hands the recipient three cards.

The recipient gets the power after the displaced card enters the discard pile. Bots estimate what that power is worth when considering Bartender, choosing the gift and target, and deciding whether to block. They search all DJ arrangements, including empty spaces. On defense they can evaluate Disney against their own hand. They estimate rivals’ extra plays and follow-up attacks using public events. A nested gift prompts another decision.

- **Follow-up effects.** The Balanced table delivered 30 DJs, 19 Doctors and six more Bartenders. Nobody gave away Disney or Spreadsheet there. The table with a random player delivered four Disneys and seven Spreadsheets.
- **Pacing.** Balanced games averaged 8.77 rounds. Of 192 games, 158 reached round nine and 19 ended in a tie. Removing position bonuses from the same final teams changed at least one winner in 53.65% of games.
- **Last move.** The final round’s first through fourth players earned 23.35%, 21.09%, 22.57% and 32.99% of shared wins. Watch whether the last player can remove a key teammate too easily after rivals lose the chance to repair their teams.

### Strategy checks

The v15 harness ran three seeded tournaments of 192 games each. Each rotates the starting seat and all 24 strategy assignments. Tied winners split the credit. The first tournament produced these averages.

| Strategy | Win share | Mean stars | Position stars | Audit stars | Attacks attempted |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 27.26% | 15.97 | 5.58 | 1.58 | 2.49 |
| Rush | 23.18% | 15.51 | 5.73 | 0.96 | 2.26 |
| Engine | 28.73% | 16.16 | 5.05 | 2.82 | 2.42 |
| Attack | 20.83% | 15.51 | 5.82 | 1.19 | 2.60 |

Engine earned 1.24 more Audit stars than Balanced but led by just 0.19 stars overall. The strategies have different memory windows. These results do not establish that planning farther ahead is stronger. At the second table Balanced earned 39.15%, Rush 32.47%, highest printed stars first 27.69% and random choices 0.69%. The third table used four Balanced bots.

### Spreadsheet · is three a safe guess?

In 960 Balanced games, guessing three for all rivals earned **2.06 of six stars** per Audit. It earned zero in 725 of 2,282 Audits (31.8%) and all six in 160 (7.0%). Three becomes less reliable as extra draws, gifts and thefts accumulate.

| Rounds | Audits | Hands with three | All rivals had three | Mean stars guessing three | Mean stars with Balanced memory |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1–3 | 647 | 53.8% | 19.5% | 3.23 | 4.49 |
| 4–6 | 857 | 29.6% | 3.0% | 1.78 | 2.59 |
| 7–9 | 778 | 23.6% | 1.0% | 1.42 | 2.02 |
| All | 2,282 | 34.4% | 7.0% | 2.06 | 2.93 |

The v15 harness ran 960 Audit games. The first 192 games overlap the third tournament. Balanced remembers 12 public events. The other guesses are scored after play and cannot change later decisions. Full recall reconstructed all 6,846 hand sizes from public changes. Players who track every card movement can still score six reliably.

The v15 harness included 46 focused checks, including gift chains, blocked gifts and recipient decisions.

## Historical results · before gifts activated

The following runs used a rule where a gift only changed the board. They do not measure the current Bartender power.

### Restored 3×2 layout · 17 roles

The earlier harness included 37 focused tests. They cover all six placements on empty, partial and full teams, fixed neighbors and DJ moving teammates into empty spaces. All passed. The three verification tournaments in `node lineup-test.mjs 96` also completed, with 96 games per table. Four Balanced bots averaged 8.75 rounds.

#### Earlier Spreadsheet results

In 960 games with four Balanced bots, Spreadsheet triggered 2,216 Audits. Guessing three for everyone earned **2.13 out of six stars** on average. It earned zero in 679 Audits (30.6%) and the full six in 165 (7.4%). The shortcut works best early.

| Rounds | Audits | Hands with three | All rivals had three | Mean stars guessing three | Mean stars with Balanced memory |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1–3 | 637 | 54.7% | 19.5% | 3.28 | 4.50 |
| 4–6 | 836 | 30.7% | 3.2% | 1.84 | 2.60 |
| 7–9 | 743 | 24.4% | 1.9% | 1.46 | 2.15 |
| All | 2,216 | 35.5% | 7.4% | 2.13 | 3.00 |

| Cards in hand | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hands observed | 2 | 273 | 980 | 2,359 | 1,730 | 799 | 382 | 91 | 28 | 4 |

**Perfect counting is the bigger concern.** Starting at three and applying every public hand change reconstructed all 6,648 hand sizes exactly. At a physical table players may even see card counts. A future test could ask which rival holds the most printed stars, with ties counting as correct.

The earlier Audit analysis compared guesses at the same moments in play. Balanced remembers 12 public events. Alternative guesses are scored afterward, so they cannot change later decisions. The first 96 games overlap the Balanced verification games above.

## Fixed 3×2 baseline · v14

These larger tournaments used the same fixed board and card powers before the layout experiment. The role names below match the current deck. The latest bot implementation may make different decisions. Run `node lineup-test.mjs 1152` for a comparison.

**3,456 games with the 85-card deck and 1,152 games with two fewer Officers.** At tables of four Balanced bots the standard deck produced 2.25 Officer plays and 2.69 Pickleball Rallies per game. Players who moved last in the final round won 29.63% of the time, compared with 20.65% for the first mover.

The previous simulator ran three tournaments of 1,152 games each. Each tournament rotates the opening seat and all 24 assignments of opponents. Later rounds have a random starting player. Tied winners share one win equally. Bots receive their own hand and public information, including the play log. They cannot read hidden hands or deck order. Spreadsheet bots estimate counts from a limited window of recent public events.

| Strategy | Win share | Mean stars | Position stars | Audit stars | Attacks attempted |
| --- | ---: | ---: | ---: | ---: | ---: |
| Balanced | 25.66% | 16.17 | 5.91 | 1.60 | 2.29 |
| Rush | 24.40% | 16.07 | 6.11 | 1.18 | 2.16 |
| Engine | 27.28% | 16.33 | 5.45 | 2.31 | 2.39 |
| Attack | 22.66% | 15.72 | 5.59 | 1.48 | 2.41 |

Engine planned ahead and remembered the most events for Spreadsheet. Its average Audit advantage over Rush exceeded its total score margin. To isolate the value of forward planning in the next run, give all bots the same memory window.

In a second tournament, Balanced earned 40.21%, Rush 35.08%, highest printed stars first 23.84%, and random choices 0.87%. The highest-star bot still used Balanced tactics for placement, defense and powers.

### Four identical Balanced bots

- **Opening and pacing.** All 13,824 opening hands across the three standard tournaments had one card from each starter pile. Nobody could attack in round one. Balanced tables averaged 8.78 rounds. Of 1,152 games, six finished in round six, 46 in seven, 143 in eight and 957 in nine. About 10% ended in a tie.
- **Positioning.** Recalculating the same final boards without position bonuses changed at least one winner in 52.95% of games, including changes to ties. Players made 989 DJ rearrangements, gaining 2.13 stars per completed rearrangement on average. Disney produced 2,200 extra plays.
- **Attacks.** Officer detained 1,837 teammates directly. Pickleball winners stole 2,369 more. Curling removed 1,993 and Bartender replaced 1,706. Defender stopped the remaining 2,866 attacks. Only 25 blocks used a teammate. Test whether the visible protection rule is worth teaching if human players also prefer the surprise block.
- **Rallies.** The 3,097 Rallies took 3.71 paired throws each on average, counting ties. Watch for downtime for the two players outside each Rally.
- **Audits.** The bots got 3,941 of 7,920 individual guesses right, about 50%. A previous full-memory bot could reconstruct every hand count from public actions.
- **Turn order.** Opening positions earned 24.51%, 23.52%, 26.01% and 25.95% of the wins. Final positions earned 20.65%, 24.48%, 25.25% and 29.63%. The last mover can disrupt a rival after their last chance to repair the team.

The [test harness](lineup-test.mjs) checks card totals, placement cancellation, bonus plays, Defender adjacency, gifts and steals, hidden throws, Rally winners, Audit points and end conditions. It independently scores all six positions. Simulations measure these policies and do not predict human enjoyment.

### Officer frequency

The alternate deck used three Officers. The harness removes two randomly chosen Officers after the opening deal, preserving starting hands and the relative order of the remaining deck. Rates are per game across all four players.

| Officers | Detain attempts | Successful detentions | Rallies | Mean rounds | Reached round 9 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 2.25 | 1.59 | 2.69 | 8.78 | 83.1% |
| 3 | 1.38 | 0.99 | 2.71 | 8.68 | 76.6% |

Keep five for a simple setup. Three copies would cut successful detentions by about 38% if human players feel they lose too much progress. Neither count made a large difference to Rally frequency.

### All 17 roles

These figures cover the 1,152 standard games with four Balanced bots. Plays include repeats after theft or recovery. Discarding a Defender to block does not count as a play. Final teams count each player once per role, even with duplicates. The last two columns show shared win credit conditional on the card being present at the end or in the opening hand. A dash means the role never starts in hand.

| Des | Plays | Plays per game | Final teams | Win share if retained | Win share if dealt |
| --- | ---: | ---: | ---: | ---: | ---: |
| Doctor | 2,550 | 2.21 | 1,461 | 22.1% | 24.5% |
| DJ | 1,483 | 1.29 | 1,055 | 19.6% | — |
| Costco | 1,098 | 0.95 | 328 | 16.1% | 25.0% |
| Disney | 2,379 | 2.07 | 1,442 | 20.8% | — |
| Ref | 1,372 | 1.19 | 1,191 | 26.3% | 25.4% |
| Defender | 441 | 0.38 | 291 | 23.3% | 25.5% |
| Jockey | 5,925 | 5.14 | 1,609 | 43.4% | 22.2% |
| Home Inspector | 1,659 | 1.44 | 1,076 | 21.6% | — |
| Pickleball | 3,097 | 2.69 | 1,475 | 33.2% | — |
| Dinner | 1,487 | 1.29 | 1,186 | 21.0% | — |
| Curling | 2,749 | 2.39 | 1,895 | 25.8% | — |
| Bartender | 2,404 | 2.09 | 1,510 | 19.8% | — |
| Spreadsheet | 2,640 | 2.29 | 820 | 23.9% | — |
| Pancake | 3,520 | 3.06 | 1,895 | 27.7% | 27.7% |
| Cruise | 3,824 | 3.32 | 2,700 | 24.7% | 25.7% |
| Hiker | 3,436 | 2.98 | 2,431 | 25.5% | 24.3% |
| Officer | 2,596 | 2.25 | 773 | 21.0% | — |

### Earlier Jockey experiments · 16 roles before Officer

In each of four experimental decks, four Balanced bots played 672 games. The same seed schedule and opponent policy were used for all four. The other 15 roles each had five copies. An opening hand could contain at most one Jockey. Shared victories split the credit evenly.

| Jockey copies | Stars per neighbor | Opening hands with Jockey | Win share if dealt | Final teams with Jockey | Win share if on final team |
| --- | ---: | ---: | ---: | ---: | ---: |
| 5 | 2 | 912 | 23.5% | 856 | 51.8% |
| 5 | 1 | 912 | 22.2% | 977 | 42.9% |
| 2 | 2 | 438 | 22.9% | 320 | 70.2% |
| 2 | 1 | 438 | 24.8% | 401 | 53.2% |

Dealing a Jockey gave no obvious starting advantage. Keeping one on the board was strongly associated with winning, especially with two copies and two stars per neighbor. Players can steal, discard and replace Jockey, so the last column also reflects timing, successful defense and the strength of the surrounding team. It cannot isolate the effect of the card alone.

The tested deck used five copies and one star per neighbor. That combination had the lowest win share among teams that retained Jockey. In the larger fixed-board run, teams that started with Jockey earned 22.2% and teams that finished with him earned 43.4%. Watch whether players deliberately hold him for the final turn.
