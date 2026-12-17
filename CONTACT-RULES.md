# Rival contact in Des of All Trades

**Prototype Dinner with the rival choosing the fallback card.** At two seats this raised contact from 36.6% to 43.2% of turns and cut quiet opening rounds from 32.6% to 17.4%. Mean game length stayed close to 14 turns. Random selection produced nearly identical contact. Giving the rival a choice keeps the named request meaningful and lets them protect a valuable card.

The cost is early pressure. With either Dinner fallback, 8.9% of two-player seats lost a hand card before their first turn, up from 3.8%. At a physical table, watch whether the person going second still feels they have a useful first move and whether choosing a giveaway slows play. These simulations measure frequency, not enjoyment.

Suggested wording for a playtest follows.

> Name a Des. A rival gives you that Des if they have it. Otherwise they give you one card of their choice. Skip an empty hand.

Standard Defender timing still applies after naming the Des. No gameplay changes are included here.

## Results

Each row covers 576 games. The denominator includes regular turns, passes and closing turns. A FastPass sequence remains one turn. Endgame adjustments are excluded. Contact requires an actual hand transfer, a board change against a rival, a block or a Rally, including one with no prize. Multiple contacts on one turn count once. A failed request by itself does not count.

| Seats | Rule | Contact turns / turns | Contact % | Turns per game | Games entering closing % | Quiet first round % | Longest quiet run, P90 |
|---:|---|---:|---:|---:|---:|---:|---:|
| 2 | Current | 3,005 / 8,216 | 36.6 | 14.26 | 0.0 | 32.6 | 8 |
| 2 | Dinner random | 3,529 / 8,202 | 43.0 | 14.24 | 0.0 | 17.4 | 7 |
| 2 | Dinner choice | 3,514 / 8,134 | 43.2 | 14.12 | 0.0 | 17.4 | 7 |
| 2 | DJ rival swap | 3,145 / 8,202 | 38.3 | 14.24 | 0.0 | 32.6 | 7 |
| 2 | Redraw | 3,493 / 8,576 | 40.7 | 14.89 | 0.0 | 23.6 | 7 |
| 4 | Current | 7,427 / 18,508 | 40.1 | 32.13 | 0.2 | 6.8 | 9 |
| 4 | Dinner random | 8,192 / 18,548 | 44.2 | 32.20 | 0.0 | 1.4 | 8 |
| 4 | Dinner choice | 8,192 / 18,480 | 44.3 | 32.08 | 0.0 | 1.4 | 8 |
| 4 | DJ rival swap | 7,974 / 18,640 | 42.8 | 32.36 | 0.0 | 6.8 | 8 |
| 4 | Redraw | 8,508 / 19,215 | 44.3 | 33.36 | 0.2 | 1.9 | 8 |
| 6 | Current | 11,762 / 28,363 | 41.5 | 49.24 | 46.2 | 1.6 | 9 |
| 6 | Dinner random | 12,661 / 28,426 | 44.5 | 49.35 | 48.4 | 0.2 | 9 |
| 6 | Dinner choice | 12,680 / 28,461 | 44.5 | 49.41 | 48.1 | 0.2 | 8 |
| 6 | DJ rival swap | 12,588 / 28,485 | 44.2 | 49.45 | 48.8 | 1.6 | 8 |
| 6 | Redraw | 13,074 / 29,260 | 44.7 | 50.80 | 56.1 | 0.2 | 10 |

## Who participates?

Percentages below are per player per game. Incoming and outgoing track the target and initiator even if an attack gets blocked or a Rally reverses the outcome. A seat with neither had no contact at all. Early loss tracks losing a hand card to Contractor or Dinner before taking a first turn.

| Seats | Rule | No incoming % | No outgoing % | Neither % | Early loss % | Hand transfers per game |
|---:|---|---:|---:|---:|---:|---:|
| 2 | Current | 6.60 | 6.60 | 0.87 | 3.8 | 0.62 |
| 2 | Dinner random | 3.56 | 3.56 | 0.00 | 8.9 | 1.33 |
| 2 | Dinner choice | 3.65 | 3.65 | 0.00 | 8.9 | 1.36 |
| 2 | DJ rival swap | 5.73 | 5.73 | 0.69 | 3.8 | 0.60 |
| 2 | Redraw | 3.39 | 3.39 | 0.17 | 4.2 | 0.75 |
| 4 | Current | 3.13 | 3.08 | 0.09 | 2.3 | 1.96 |
| 4 | Dinner random | 2.34 | 2.08 | 0.00 | 5.7 | 3.00 |
| 4 | Dinner choice | 2.26 | 2.04 | 0.00 | 5.7 | 3.01 |
| 4 | DJ rival swap | 3.04 | 2.08 | 0.17 | 2.3 | 1.95 |
| 4 | Redraw | 2.04 | 1.00 | 0.00 | 3.3 | 2.40 |
| 6 | Current | 1.85 | 1.42 | 0.00 | 2.2 | 3.55 |
| 6 | Dinner random | 1.39 | 1.01 | 0.00 | 4.4 | 4.77 |
| 6 | Dinner choice | 1.36 | 1.07 | 0.00 | 4.4 | 4.74 |
| 6 | DJ rival swap | 1.62 | 1.19 | 0.00 | 2.2 | 3.53 |
| 6 | Redraw | 1.04 | 0.55 | 0.00 | 2.7 | 4.13 |

At six seats, redraw had the widest spread of participation but 56.1% of games entered closing, up from 46.2%. The increase in closing is largely a late-game issue. Closing turns comprised 1.9% of all six-player redraw turns and 1.6% under current rules. The DJ alternative improved midgame contact without raising early losses, but it changed none of the opening-round rates. A rival needs at least two different teammates before the swap is useful.

## What was tested

All 8,640 games used the v27 single shuffle, current 72-card deck, no hand limit and the final adjustment including hand replacement. Each comparison changed just one rule. The original simulator rotates starting seats and mixed bot styles, using the same starting seeds in each condition. Later choices can consume randomness differently. Differences of a few tenths of a point are too small to rank confidently at this sample size.

- **Dinner random** transfers one random card from a nonempty hand on a miss. **Dinner choice** lets the target pick instead, using the bot’s existing discard preference. Defender holders weigh the possible fallback in both versions. The attacking bots retain their existing priorities.
- **DJ rival swap** offers a single exchange of two different occupied spots on one rival’s team instead of rearranging your own team. The rival may block with Defender, keeping both targeted spots intact. Bots compare immediate score damage against improving their own team, with a preference for targeting the leader. Both cards stay on the team. No powers fire.
- **Redraw** allows one optional full redraw before turn one if the opening three contain none of Contractor, Pickle, Dinner, Skipper, Bartender or Spreadsheet. For this trial all eligible bots accepted. Starting with the leader and moving clockwise, set each returned hand aside, draw three, then put all returns under the deck after every redraw. This tests universal acceptance. A human might prefer to keep a strong scoring hand.

## Reproduce

Run from the repository root with Git history containing commit `b1bcc49`. Each process prints one JSON record per table size, including raw turn counts and contact by role. The wrapper applies the experimental rules in memory using the engine and [interaction counter](simulations/interaction.mjs) from that frozen v27 revision.

```sh
for rule in plain random give dj redraw
do
  node simulations/contact-rules.mjs "$rule" 576 2,4,6
done
```
