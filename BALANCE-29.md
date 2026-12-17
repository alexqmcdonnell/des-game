# Des of All Trades • v29 playtest report

[Play with four](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=29&players=4) · [Two](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=29&players=2) · [Six](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=29&players=6) · [Physical rules](lineup.md) · [All 256 matchups](LINEUP-MATRIX.md) · [72-card PDF](design/lineup/deck-72.pdf)

**Four players is the best first test.** Expect about 31 turns, 25 minutes and 17 turns involving a rival. All four bot strategies won between 23.9% and 26.2% of the available win credit. The next design question is whether players can afford to fill their sixth spot. At six seats, the first team to fill earned only 10.6% of win credit. Filling early gives rivals more chances to break your layout and you lose the ability to block from hand.

**Keep one ruleset for everyone.** Shuffle 72 cards together, deal three each and draw one at the start of your turn. Skip that draw only with a full team and two or more cards already in hand. Reshuffle the discards once if needed. Once all teams are full, each player gets one final adjustment. No starter piles, player-count exceptions or points to track between turns.

## Pace and conflict

| Players | Total turns, median (10th–90th) | Rounds, median | Minutes, median (10th–90th) | Deliberate table, median min | Turns involving a rival |
|---|---:|---:|---:|---:|---:|
| 2 | 14 (10–19) | 7 | 11.4 (8.8–15.6) | 15.1 | 52.3% ±1.0 |
| 3 | 23 (18–29) | 8 | 18.1 (14.5–23.1) | 24.2 | 53.6% ±0.7 |
| 4 | 31 (26–41) | 8 | 24.9 (20.7–31.6) | 33.5 | 53.9% ±0.6 |
| 5 | 42 (34–53) | 9 | 33.1 (27.1–40.2) | 44.7 | 53.4% ±0.5 |
| 6 | 53 (43–68) | 9 | 41.4 (34.7–50.3) | 56.0 | 52.8% ±0.4 |

The [duration study](DURATION.md) used 576 games per size. Minutes are estimates from simulated decisions, including setup, final adjustments and counting. No family games were timed. A regular choice takes 14 seconds in the model, placement 8 seconds and a handoff 3 seconds. The deliberate pace adds 40% to decision times. Teaching, jokes and interruptions could add more.

The [contact study](simulations/table-check.mjs) used a separate 720 games per size. A turn counts once if it includes a block, Rally, actual hand transfer, removal, replacement, steal or trade. A missed Audit alone does not count. FastPass belongs to the original turn. Passes and emergency fill turns count in the denominator. Final adjustments do not. The ± figures are approximate 95% margins in percentage points, grouping turns by game.

### What happens during an average game?

| Players | Contact turns | Team → hand steals | Hand → hand transfers | Skipper removals | Bartender replacements | DJ trades | Blocks | Rallies |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 2 | 7.44 | 2.18 | 1.46 | 1.07 | 0.65 | 0.51 | 1.32 | 2.21 |
| 3 | 12.44 | 4.08 | 2.33 | 1.87 | 1.30 | 0.95 | 1.99 | 3.60 |
| 4 | 17.54 | 5.98 | 3.39 | 2.70 | 1.85 | 1.38 | 2.77 | 4.87 |
| 5 | 22.81 | 8.42 | 4.28 | 3.61 | 2.41 | 1.86 | 3.60 | 6.26 |
| 6 | 28.85 | 11.19 | 5.54 | 4.44 | 3.08 | 2.40 | 4.54 | 7.83 |

Events overlap. For example, a Rally can end in a steal. Taking a whole stack counts as one move. At four players the earlier build averaged 45.1% contact turns. The [paired trial of DJ and Dinner](TRADING.md) raised that to 53.6% before the other updates. Nearly all players now experience at least one block or direct change to their hand or team. Only 0.38% of four-player seats escaped all three.

**The opening is busier than the finish.** At four players contact fell from 67.2% in rounds 1–2 to 53.5% in rounds 3–5 and 45.7% thereafter. At six players it fell from 68.3% to 43.7%. In 22.4% of four-player games someone lost a hand card before their first turn. More attack cards could make that first impression worse. Keep the current counts for a live test.

## Do players benefit from paying attention?

We replayed 576 deals per size four ways, rotating the test seat and starter. All other bots stayed balanced. The table gives the change in that seat’s win credit in percentage points relative to normal play, with approximate paired 95% margins.

| Choice changed | 2 players | 4 players | 6 players |
|---|---:|---:|---:|
| Choose legal rivals and targets randomly | −9.2 ±3.6 | −6.2 ±3.9 | −4.8 ±3.3 |
| Avoid attacks when possible and skip DJ trades | −19.0 ±4.6 | −9.4 ±3.8 | −8.4 ±3.1 |
| Guess three on every Audit and ignore history for hand requests and hand targets | +0.3 ±1.9 | +0.6 ±3.1 | −1.4 ±3.2 |

**Board reading pays.** A four-player bot choosing targets randomly lost around six percentage points. Avoiding conflict cost even more, although it also restricts which cards can be played. These are policy comparisons. They cannot tell us the value of a single attack.

The value of tracking hidden hands is less clear. Remembering play history increased four-player Audit accuracy from 41.9% to 57.5%. The win effect remained uncertain. With only two Spreadsheets in the deck, keep counting as an occasional reward. [Attention experiment](simulations/attention.mjs)

## Which plans win?

| Players | Balanced | Immediate score | Attack | Plan next play | First team full |
|---|---:|---:|---:|---:|---:|
| 2 | 53.06% | 44.58% | 50.93% | 51.44% | 49.81% |
| 4 | 23.85% | 24.59% | 25.37% | 26.18% | 19.94% |
| 6 | 16.86% | 17.18% | 15.65% | 16.98% | 10.59% |

The [mixed strategy study](PACE-STYLES.md) used 2,160 games per size. Each percentage is win credit per seat using that policy. Ties split credit. Four-player tables had one of each bot, duels paired different styles and six-player tables repeated two styles. All bots understand positioning. They differ in how strongly they value disruption and future plays. The last column describes games where one team filled first and another turn followed. It is an observed outcome, with selection effects. The immediate-score policy does not always fill first.

- **Four players** showed the most even mix of strategies and starting positions. Clockwise seat shares were 25.32%, 24.35%, 25.81% and 24.52%.
- **Two players** punished short-term scoring. A rival can spend every attack on you. Decide which high-value teammate you can expose and whether you want to keep a spot open for Defender.
- **Six players** produced similar returns across strategies. The last seat earned 18.61% versus the starter’s 15.35%. In an independent run of 2,160 games with identical balanced bots, the last seat earned 18.11% versus 15.79% for the starter. At three players the same check gave the last seat 35.52% versus 32.08%. Track starting seat in human tests and rotate who starts between games.

### Multipliers and the finale

| Players | All teams with an active double | Winners with an active double | Winners with an additive bonus | Winners with a Chef stack | Final adjustment displaced every prior leader |
|---|---:|---:|---:|---:|---:|
| 2 | 60.4% | 75.5% | 78.1% | 9.0% | 7.8% |
| 3 | 61.5% | 82.6% | 77.8% | 12.3% | 12.8% |
| 4 | 58.1% | 85.9% | 80.1% | 12.0% | 15.1% |
| 5 | 58.8% | 87.5% | 82.0% | 13.3% | 14.7% |
| 6 | 59.8% | 90.8% | 82.8% | 13.9% | 20.3% |

A double counts only when it added points. Bonuses overlap. These are final boards, after swaps, gifts, theft and replacements. Strong boards often combine a flat bonus and a double. Chasing Ref or Captain indiscriminately raised the chance of playing one by 4.48 percentage points but changed win credit by −1.08 points, with a 95% interval from −3.35 to +1.19. [Multiplier experiment](MULT-BIAS.md)

**Keep the one-double ceiling.** Add each Des’s own bonuses, then double his subtotal at most once. A Jockey with three neighbors scores 3, or 6 with Ref, even if Captain also points at him. Two Chefs score 2 + 2 = 4 before Captain. The number badge on that stack counts cards. It never multiplies points.

## Which cards reward timing?

We compared playing a specific Des now against the bot’s preferred alternative from the same hand and board. Early means rounds 1–2. Late means round 5 onward with at least four spots filled. [All 15 playable roles and intervals](TIMING.md) cover 8,640 paired comparisons. Defender is a reaction. Many branches reuse the same deals, so these are exploratory estimates.

| Four-player card | Early difference in win credit | Late difference | What to try at the table |
|---|---:|---:|---|
| Jockey | +11.5 pp | +2.6 pp | Reserve the middle slot early and build around him. |
| Disney | +3.4 pp | −6.9 pp | Use the second play to establish a pair. Draw after the extra Des resolves. |
| Costco | +2.6 pp | +1.9 pp | Use the two cards for options. An early advantage remains uncertain. |
| Captain | −9.5 pp | −0.4 pp | Wait until you know what you can double vertically. |
| Pickle | −4.9 pp | +7.8 pp | A late Rally has larger prizes and a larger downside. |
| DJ | −1.0 pp | +1.8 pp | Trade for an exposed scorer and rearrange around him. |

**Timing still needs work.** None of the four-player early-to-late differences clearly excluded zero. DJ had the most consistent direction across sizes. In duels his estimate moved from −16.7 points early to +6.8 late. At four players a DJ played onto an already full team gained about five stars for its owner on average, including placement and Remix. The opponent can lose points too. Keep him at three copies while watching last-turn reversals.

We also tested [giving Costco repeat draws](COSTCO-TIME.md) in an earlier build. Only 5 of 671 forced opening Costcos paid a bonus on the very next turn. The hand-size condition mostly helped full teams later. Keep the simple two-card draw.

## Deck pressure and defensive choices

In the 576-game timing sample at each size, two through four players never reshuffled. Five players needed four reshuffles across all games. Six players reshuffled in 195 games (33.9%) and needed the scoring-only fallback in eight (1.4%). The independent 2,160-game six-seat strategy study found 24 fallback games (1.1%). **The first pile still runs out in roughly one game in three at six seats.** The universal refill keeps powers and attacks available in almost all of them.

Forcing full teams to survive on one card reduced choices sharply. Letting those teams draw with zero or one card avoided most of that problem. See the [eight supply alternatives](SUPPLY.md) and [final draw comparisons](PACE-STYLES.md). Full teams cannot block from hand. A Defender already on the board keeps shielding orthogonal neighbors, except other Defenders. A hand of only Defenders forces a pass in regular play. In the 720-game sample, that happened 0.08 times per four-player game and 0.24 times per six-player game.

## Recommended next tests, in order

1. **Reward finishing without another score token.** Try letting a full team that passes exchange one hand card for the top discard, when available. The player can prepare a final replacement or deny a rival a recovery. Test for repeated exchanges, win credit of the first full team, added minutes and the number of genuinely useful options. This would also give a player holding only Defenders a way out.
2. **Give one early play a lasting payoff.** Try a Costco that draws one on arrival, then lets you draw one whenever you fill an adjacent empty spot from hand. A corner has two possible future bonuses, the middle has three. Replacements and gifts earn nothing. This uses the visible empty spots to indicate future opportunities. Watch for abuse after removals and the impact on deck supply. Keep the current version until tested.
3. **Preserve a late choice.** If DJ repeatedly decides the winner after a full team loses its ability to block, test choosing between the trade and a free rearrangement. Keep the current combined power for the first physical session. Record both players’ point changes.
4. **Time a family session.** Record shuffle-to-score time, waits between turns, opening thefts, forced passes, and whether a player knowingly delayed filling the last spot. Ask each player which rival play changed their plan. Bot results measure opportunities and outcomes. Only people can tell us which felt satisfying.

## Reproduce the current results

Use a checkout with Git history through engine revision `c05f2d1`. The pinned scripts load the matching bot and physical deck. The current reports use separate samples. Replays share deals, so adding every report’s game count would overstate independent evidence.

```sh
node simulations/table-check.mjs 720 2,3,4,5,6
node simulations/table-check.mjs 2160 3,6 balanced
node simulations/attention.mjs 576 2,4,6
node simulations/duration.mjs current 576 2,3,4,5,6
for players in 2 4 6; do
  node simulations/pace-styles.mjs "$players" 2160 reaction
  node simulations/timing.mjs "$players"
  node simulations/mult-bias.mjs "$players" 432
done
node --test lineup-scenarios.mjs table-motion.test.mjs score-count.test.mjs final.test.mjs
```

[Earlier design decisions](PLAYTEST-26.md) · [Physical deck](lineup.md) · [Raw contact and attention results](simulations/results-v29.json)
