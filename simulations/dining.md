# Dining Des playtest · Rules 14

**Keep the new version for human testing.** The striking change was the loss of runaway scores. Across the same 12,000 shuffled deals, 576 games with the old rule had a Dining worth 12★ or more at scoring. Only one game did with the new rule. The highest individual Dining fell from 36★ to 12★. Those are observed peaks.

| Measure | Previous 0★, +2 per card | New 2★, +1 per card from up to two spots, discard if moved |
| --- | ---: | ---: |
| Opening win share (7,699 seats, 25.10% expected) | 27.05% | 23.36% |
| Played in round one when dealt | 0.77% | 63.92% |
| Plays without a meal | 1.19% | 67.16% |
| Average turns per game | 34.47 | 33.52 |
| Four players, average / 95th percentile turns | 33.61 / 50 | 32.64 / 46 |

Opening win share fell by 3.69 percentage points (approximate paired 95% interval 2.59–4.79). Games were 0.95 turns shorter (0.77–1.13). The 16,417 new plays include 11,026 isolated plays, 1,389 eating one spot and 4,002 eating two spots. Sixty-six ate more than two physical cards because of Chef stacks. The immediate team gain averaged 1.69★ including isolated plays. Watch how often humans voluntarily skip the meal.

**Late play.** On 5,000 additional deals, 844 qualified for the paired near-finish test below. In 589 of them the alternative ended normal play immediately. Playing Dining won 31.2% versus 10.0% after the alternative, adding 2.31 laps on average (95% interval 2.18–2.43) or 9.67 extra turns in the four-player subset. In 234 of the 5,000 deals (4.7%) the choice added at least three laps, down from 397 (7.9%) under the old rule. This describes positions the bots selected. Someone already losing has a strong reason to delay.

Run `node simulations/dining.mjs rules14 deals` and `node simulations/dining.mjs rules14 late` on Node 24 for the new observations. The historical command name `current` below always means the frozen rules 13 baseline. Each ruleset uses the same starting hands and dealer order. Tied leaders split win credit. These tests do not measure human decision time.

---

# Historical playtest · Rules 13

**Keep 0★ and +2★ per card for now. Watch the final gap in human play.** A big meal usually looks more impressive than its immediate value. The surprising advantage comes later. A player who would lose by finishing gets several more draws, opportunities to rebuild and a chance to put Captain across from a big meal.

## Three menus on the same 12,000 deals

Each version ran 2,400 games at each size from two to six players. The same 7,699 seats started with Dining in each version. Their expected share of wins based on table size was 25.10%. Ties split credit before the tiebreak. The bots made decisions using public information and their own hand.

| Dining rule | Win share if dealt Dining | Played round 1 if dealt | Plays eating nothing | Turns per game | Four-player turns, mean / 95th percentile |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0★ +2 per card, all neighbors | 27.05% | 0.77% | 1.19% | 34.47 | 33.61 / 50 |
| 3★ +1 per card, all neighbors | 25.68% | 95.82% | 67.10% | 33.93 | 32.98 / 48 |
| 0★ +2 per card, up to two neighbors | 27.58% | 0.77% | 1.09% | 34.24 | 33.39 / 48 |

The two-neighbor version eats one when only one is adjacent. With three, the bot chooses the pair leaving the highest team score. Stacks stay together. An occupied spot can supply several cards. The cap saved 0.23 turns per game on average (paired 95% interval 0.13–0.33). The change in opening win share was +0.52 percentage points (approximately −0.04 to +1.08, grouped by deal). There is little evidence of a nerf. A human would also spend time choosing the pair.

Both uncapped versions turn three plain Chefs into 6★. The 3★ version rewards small meals and reduces the payoff above three cards. It also turns an isolated Dining into a strong opener. With the current rules, 6,744 regular and extra plays ate an average of 2.50 cards, worth about 5★. The net team change averaged only +1.03★ after lost cards, replacements and broken combinations.

## How much does a late meal cost?

On 5,000 additional deals per menu, replay the first regular play where a bot picked Dining with another card available and every team had at least five spots filled. Compare with the same seat taking its preferred alternative, including a legal pass. It can still play Dining later. One lap means one turn per seat. These numbers count turns through the end of regular play, excluding Final Optimization and real-world decision time.

| Menu | Eligible deals | Other move ends game that turn | Mean extra laps when used late | Games with ≥3 extra laps, out of 5,000 | Four-player mean extra turns |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current | 943 | 684 | 2.74 | 397 (7.9%) | 11.5 |
| 3★ +1 | 832 | 508 | 2.28 | 299 (6.0%) | 9.0 |
| Up to two | 1,057 | 675 | 2.21 | 300 (6.0%) | 9.6 |

With the current menu the player won 42.5% of the late branches against 11.1% after the alternative. Bots deliberately avoid finishing when behind. This measures a comeback opportunity in selected positions. It does not mean the card adds 31 points of win probability in a random hand. The cap shortened the longest delays but gave players more playable opportunities. Across the 5,000 deals the number adding at least two laps was nearly identical, 752 under the current rules and 754 under the cap.

A separate test forced the first legal meal of at least two occupied spots with another card available, choosing the best immediate team score. On 3,625 current-rule pairs, playing Dining won 39.0% against 27.6% for the other move and added 0.64 laps on average. The two-neighbor cap had a similar advantage (38.4% against 27.8% in 3,627 pairs). The 3★ version won 38.9% against 32.1% in 3,125 pairs. Bots usually play the 3★ version before this opportunity arises. Each menu produces its own opportunities, so compare branches within a row.

## Other cards and human checks

The opening-hand screen compares a seat's win credit with 1 divided by the number of players. On the current deck, Hiker and Investor were both +2.6 percentage points, Captain +2.2, Concert +2.1, Dining +2.0, Yoga −0.6 and Lawn Care −1.6. This is an exploratory screen across 20 cards. Investor deserves a six-player human test. On active plays it averaged 2.51 hits on 4.87 guesses at six seats versus 0.72 on one guess in a duel. A human tracking hands may outperform the bots' limited memory.

At the next human table, note the first time someone could fill the last gap but plays Dining instead. Track both time until scoring and whether the extra turns feel like a comeback or a delay. Check whether players notice that a stolen Dining returns to 0★, leaves the old meal in discard and can eat again on a fresh play.

## Reproduction

Run `node simulations/dining.mjs current deals` from the repository root with Node 24 and Git history. Replace `current` with `three` or `two`, and `deals` with `late` or `first`. An optional third argument sets deals per table size. Output is one JSON record per deal or qualifying pair. The frozen engine predates the rename. The tests keep its 90 cards and use the default uncapped hand. The starting seat and the offset for the four bot styles are randomized. The paired runs replay the same moves and verify identical hands, boards and deck before branching. Holding the prefix fixed allows later choices and attacks to differ. These are simulations, and no human response times were sampled.
