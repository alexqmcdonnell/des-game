# Am I still in it?

**At four players with these bots, the table is wide open after four rounds.** A player seven or more stars back at that point still took 24.8% of a win on average. After six rounds the same gap left a 17.1% share. By the time everyone had filled their team, a gap that large was almost impossible to close.

These are a player's prospects at the stated checkpoint. The main report asks a different question about the whole game. Did the eventual solo winner come from far behind?

## Midgame win share

Win shares include ties split equally. Each cell pools players across the games that reached that moment. Read across a row to compare players who were in different positions at the same stage. A smaller table can finish before round six, so the round-six group is more selective.

| Seats | Snapshot | Alone in first | Tied for first | 1–3 behind | 4–6 behind | 7+ behind |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 2 | After round 2 | 53.5% | 50.0% | 48.0% | 43.8% | 40.0% |
| 2 | After round 4 | 59.3% | 50.0% | 45.0% | 39.2% | 32.6% |
| 2 | After round 6 | 63.4% | 50.0% | 47.2% | 36.9% | 23.9% |
| 2 | Before final swaps | 85.3% | 50.0% | 22.8% | 4.2% | 0.1% |
| 4 | After round 2 | 23.9% | 24.0% | 24.8% | 26.2% | 27.5% |
| 4 | After round 4 | 26.8% | 25.0% | 24.5% | 24.2% | 24.8% |
| 4 | After round 6 | 35.1% | 27.8% | 24.7% | 20.2% | 17.1% |
| 4 | Before final swaps | 73.1% | 38.3% | 14.7% | 2.4% | 0.2% |
| 6 | After round 2 | 15.2% | 15.5% | 16.2% | 17.8% | 19.1% |
| 6 | After round 4 | 16.4% | 16.2% | 16.3% | 16.6% | 18.2% |
| 6 | After round 6 | 23.8% | 19.3% | 16.8% | 14.4% | 13.3% |
| 6 | Before final swaps | 67.3% | 33.6% | 11.5% | 1.9% | 0.2% |

The danger in a duel is letting one rival run away. At a larger table, a strong early score gives several other players a reason to go after you. Some lower-scoring openings also leave a better hand. These snapshots alone cannot establish that deliberately falling behind helps.

For a physical test, try building a protected pair early and keeping your best linking card in hand. In the next game, try putting the same kind of combination out as soon as possible. Notice how many turns it survives. You can count attacks by moving a coin for each hit. No live score tracking is needed.

## Who won?

These columns describe the final team of the winner. A team can be in several groups. Having a multiplier on a winning team can reflect a smart final move, an excellent draw, or the rest of a strong team. These percentages do not estimate the effect of being dealt a specific card.

| Share of wins | 2 seats | 4 seats | 6 seats |
| --- | ---: | ---: | ---: |
| Earned stars from a double | 75.3% | 86.0% | 90.2% |
| Doubled Pickle | 33.4% | 42.7% | 48.8% |
| Doubled Jockey | 25.5% | 31.4% | 34.9% |
| Doubled Hiker | 9.1% | 12.1% | 13.3% |
| Stacked two or more Chefs | 7.3% | 9.9% | 12.5% |
| Neither Hiker nor Jockey | 28.8% | 25.6% | 24.1% |

**Multipliers deserve attention.** One in seven four-player wins came without a double. Pickle was doubled in more winning teams than Jockey or Hiker. Keep the one-double limit. At the table, ask which card people felt they needed to draw. If everyone names the same Des, check whether it was his own score, his ability, or his partner that made him feel essential.

## Rotate the starter

The first player's win share was 49.5% in duels, 23.8% with four and 15.8% with six. The last seat by initial play order took 50.5%, 26.2% and 17.2%. Let another person start each game. The player making the last regular move depends on how the teams fill.

## Method

We ran 48,000 independently seeded Balanced games per size. Seat order rotated. Each checkpoint uses the first turn after that complete round, before playing the next Des. Games already in the finale do not contribute. There were 46,915 / 47,993 / 48,000 games at the round-four checkpoint and 26,105 / 41,277 / 46,514 at round six. Every game supplied a final-swap snapshot. The engine uses the same public view as the v32 client and the bot's own hand. We recorded the board without showing a live score to a person.

The [raw results](results.jsonl) include each group’s number of players, fractional wins, win share and approximate 95% error margin. The margins treat a game as one cluster because multiple players can belong to a group. For example, the four-seat, round-four group down seven or more included 24,103 player observations. Its win share was 24.76% ± 0.46 percentage points.

```sh
node simulations/standings/checkpoints.mjs 48000 > /tmp/standings.jsonl
```

## Does targeting the leader keep the game open?

**It helps the lead change hands more often.** It barely changed the odds that someone ahead after four rounds would hold on to win. Leave the regular targeting in place.

We played 18,432 paired deals per table size, or 110,592 games. In the second game of each pair, bots ignored the target’s current standing when choosing between rivals during rounds one to four. They still valued the damage, the card they could take and the risk of a block. From round five on, both games used the regular bot. The deck and rules stayed the same.

| Seats | Early attacks aimed at the highest rival | Changes of sole leader per game | Of those, from 3+ behind | Round-four sole leader’s final win share |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 100% → 100% | 3.47 → 3.47 | 1.46 → 1.46 | 58.59% → 58.59% |
| 4 | 78.1% → 64.9% | 8.31 → 7.98 | 3.88 → 3.69 | 26.83% → 26.61% |
| 6 | 70.2% → 54.4% | 11.63 → 10.98 | 5.58 → 5.22 | 16.83% → 16.47% |

Each pair shows the regular policy followed by the trial. For attack direction, count decisions with one highest-scoring rival at that instant. That rival can be behind the acting player or protected. Exclude Audit and the forced choice of a Rally loser. Duels give a useful check because both policies must pick the same rival. All duel results matched.

At four seats the change in lead switches was −0.33 ± 0.04 per game. The round-four leader’s win share moved by −0.22 ± 0.76 percentage points. Those are approximate paired 95% margins. The leader at the checkpoint can be a different person in each game. Later attacks, replacements and the final swap are still available to both tables. This test cannot tell us what happens if people ignore the leader all night.

[Matched results](pressure.jsonl) include denominators for both groups. Reproduce from the repository root.

```sh
node simulations/standings/pressure.mjs 18432 > /tmp/pressure.jsonl
```
