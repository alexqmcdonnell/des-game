# Des of All Trades · Who gets to play first?

**Try one Spreadsheet and four DJs.** At six seats, the share of games where a player lost teammates to Audit twice or more fell from **58.6% to 3.9%**. The change did little to prevent opening hand thefts, and playing first showed no clear advantage.

This is a check of the [v30 rules](lineup.md) with the default digital opponents. The sample covers **41,472 games**, with 6,912 per deck at each table size. The 72-card baseline has two Spreadsheets and three DJs. The trial changes just one physical Spreadsheet to a DJ. Both decks use unlimited hands. “1 Audit” refers to the number of copies. A player can recover and replay that copy.

## Who loses a card before playing?

A loss means giving a card from hand to Contractor or Dinner before your first turn. A Defender spent blocking an attack is excluded. “Any loss” is the fraction of games with at least one such transfer. Seats are numbered in play order. The last two columns compare players who did not start, grouped by whether they lost a card. A choice is a distinct playable Des name after the opening draw. Defender is excluded.

| Seats | Deck | Any loss | Loss by seat, first to last (%) | ≤1 choice after loss | ≤1 choice otherwise |
| ---: | --- | ---: | ---: | ---: | ---: |
| 2 | Base | 20.0% | 0.0 / 20.0 | 1.5% | 0.8% |
| 2 | 1 Audit | 19.8% | 0.0 / 19.8 | 1.6% | 0.8% |
| 4 | Base | 23.0% | 0.0 / 6.9 / 7.7 / 8.4 | 1.6% | 0.7% |
| 4 | 1 Audit | 22.7% | 0.0 / 6.8 / 7.5 / 8.4 | 1.6% | 0.7% |
| 6 | Base | 24.0% | 0.0 / 3.7 / 5.1 / 4.6 / 5.1 / 5.6 | 1.0% | 0.6% |
| 6 | 1 Audit | 23.8% | 0.0 / 3.7 / 5.0 / 4.6 / 5.1 / 5.5 | 1.2% | 0.6% |

Across 9,218 affected openings, 130 left the player with one or zero playable names. No player lost two hand cards before acting. In baseline duels the second player won **44.4%** after an early loss and **51.6%** otherwise. Starting hands, targets and successful blocks differ between those groups, so the gap cannot establish the effect of a theft by itself.

## Does going first help?

Tied winners split one win. The gap is the starter’s win share minus the mean for everyone else, in percentage points. The ± value is an approximate 95% margin for that single difference, using one contrast per game.

| Seats | Deck | Win shares, first to last (%) | Starter gap (points) |
| ---: | --- | ---: | ---: |
| 2 | Base | 49.9 / 50.1 | -0.29 ± 2.24 |
| 2 | 1 Audit | 49.5 / 50.5 | -1.01 ± 2.24 |
| 4 | Base | 24.5 / 24.5 / 25.0 / 26.0 | -0.72 ± 1.27 |
| 4 | 1 Audit | 23.5 / 25.1 / 25.4 / 26.0 | -1.98 ± 1.25 |
| 6 | Base | 15.9 / 16.1 / 17.3 / 16.5 / 18.0 / 16.2 | -0.96 ± 0.96 |
| 6 | 1 Audit | 15.6 / 16.6 / 16.4 / 17.1 / 17.3 / 17.0 | -1.23 ± 0.96 |

The single-Spreadsheet deck warrants a check for a small **first-seat disadvantage** at four and six. The estimates compare seats within each deck. They do not establish that changing the deck caused the gap. Rotate the starter on rematches. If the opening feels harsh, try a bot preference for targeting players who have already acted when there is a choice. That would not address duels.

## How often does Spreadsheet come back?

Each percentage counts games out of **all games** at that size. “Within a lap” means two Audits separated by at most the table size in turns. “Hit twice” means at least one player actually lost a teammate to Audit more than once. Correct guesses against empty teams do not count as losses.

| Seats | Deck | At least one | Two or more | Three or more | Within a lap | Hit twice |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 2 | Base | 43.3% | 8.4% | 1.2% | 2.6% | 3.0% |
| 2 | 1 Audit | 24.8% | 1.5% | 0.0% | 0.0% | 0.2% |
| 4 | Base | 82.2% | 38.6% | 6.6% | 12.2% | 22.0% |
| 4 | 1 Audit | 58.5% | 3.4% | 0.1% | 0.0% | 1.8% |
| 6 | Base | 98.1% | 84.3% | 19.9% | 25.5% | 58.6% |
| 6 | 1 Audit | 88.3% | 6.3% | 0.3% | 0.0% | 3.9% |

At six seats, **39.0%** of trial games still included a single Audit that took at least three teammates, down from **63.7%** at baseline. Average teammate losses to Audit fell from 4.57 to 2.16 per game. Each stack counts as one lost spot.

## Can a bot see the answer?

**The balanced bot counts public events.** In the [v30 browser code](https://github.com/alexqmcdonnell/des-game/blob/main/arcade.mjs), the bot receives the game object. To test what the policy actually needs, the test withheld the draw pile and would fail immediately if the bot tried to read another player’s hand. Contractor’s legal inspection still worked through the choices the game supplies. All Audit questions offered the same numbers, 0 to 72. The percentages below measure accuracy per rival guessed. “Always guess 3” uses the same revealed counts for comparison.

The [bot](https://github.com/alexqmcdonnell/des-game/blob/main/lineup-ai.mjs) looks at the last 20 game events, skipping table talk. It starts from three cards unless a previous public Audit in that window revealed a more recent count. It then accounts for the rival’s plays, draws and transfers. The [engine](https://github.com/alexqmcdonnell/des-game/blob/main/lineup.mjs) reveals actual counts only after every guess is in. Thus a recent public count or a complete history from the deal gives the bot a reliable starting point. Changes before that window can fool it.

| Seats | Deck | Guesses | First lap | Later turns | Overall | Always guess 3 |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 2 | Base | 3,668 | 100.0% | 69.0% | 74.2% | 42.0% |
| 2 | 1 Audit | 1,817 | 100.0% | 67.9% | 73.8% | 45.1% |
| 4 | Base | 26,685 | 99.0% | 51.4% | 61.9% | 42.2% |
| 4 | 1 Audit | 12,861 | 99.0% | 49.1% | 61.0% | 44.9% |
| 6 | Base | 71,710 | 94.6% | 46.2% | 57.3% | 44.0% |
| 6 | 1 Audit | 32,790 | 94.1% | 46.2% | 58.9% | 47.6% |

Replaying public action text and earlier revealed counts reproduced **all 149,531 guesses**. The 36,010 guesses with a known starting point were all correct. Without one, accuracy fell to **46.5%**. A player can follow the same clues, but the bot keeps an exact tally through busy turns. Explain that briefly during Audit and give the bots only the information they need, as this test does. No evidence here supports adding random mistakes.

## Reproduce

Run from the repository root with Node.js 22+ and Git history containing `c4bc2bf`.

```sh
node simulations/fair-start.mjs 6912 base,auditDJ 2,4,6
```

The [script](https://github.com/alexqmcdonnell/des-game/blob/main/simulations/fair-start.mjs) loads the published engine and bot at that commit. For both decks it reuses the same physical shuffle positions, rotates the opening seat, and keeps every opponent on the browser’s balanced policy. Play can diverge after a changed draw. Each game checks total inventory, win credit and individual Audit results. These results describe the balanced policy. Human decisions and mixed bot styles may produce different outcomes.
