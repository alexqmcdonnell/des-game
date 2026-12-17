# Defender protection test

**Keep every Defender targetable.** A Defender played from hand still blocks one attack. While on a team, Defender shields teammates sharing an edge from rival team moves, except other Defenders. Removing Defender immediately exposes teammates unless another Defender covers them. Hand attacks work as before.

This changes which cards a rival can pick without making interaction much rarer. At four players, protection narrowed 31.6% of team target lists and contact fell just 0.26 percentage points. At six players it narrowed 39.1% and contact fell 0.54 points. Defenders themselves were selected 466 times in six-player games, up from 81 under v27.

## Why exclude other Defenders?

Place two Defenders in the centre column. Together they cover all four corners. If they also protect each other, even a perfect Audit has no legal steal from this team. Leaving the two Defenders exposed gives rivals a way through.

Each row below covers 1,152 games. A lock means a nonempty team had no legal targets at the start of a rival’s regular turn. Full locks are the subset where all six spots were occupied. A lock can change whom a rival targets without preventing the attack altogether.

| Players | Protection | Games with a lock | Games with a full lock | No legal target / checks | Caused by shielding |
|---|---|---:|---:|---:|---:|
| 2 | None | 0 | 0 | 377 / 4,906 | 0 |
| 2 | Mutual | 11 | 8 | 377 / 4,867 | 0 |
| 2 | Defenders exposed | 0 | 0 | 377 / 4,866 | 0 |
| 4 | None | 0 | 0 | 304 / 12,178 | 0 |
| 4 | Mutual | 59 | 26 | 305 / 12,012 | 1 |
| 4 | Defenders exposed | 0 | 0 | 304 / 11,978 | 0 |
| 6 | None | 0 | 0 | 304 / 20,257 | 0 |
| 6 | Mutual | 106 | 39 | 312 / 19,870 | 8 |
| 6 | Defenders exposed | 0 | 0 | 304 / 19,876 | 0 |

Checks include Skipper and Bartender looking across all rivals, a Rally winner checking the loser’s team, and each correct Audit against an occupied team. Empty teams already cause some moves to fail. The last column counts checks where targets existed but every one was protected.

## Interaction and wins

Attempt and contact are percentages of turns, including final fill. A challenge, hand attack or selected board target counts as an attempt. Contact includes successful moves, blocks and Rallies, even if no prize is available. A missed Dinner request alone does not count. FastPass plays share the original turn. Moves count successful team replacements, removals and steals per game.

| Players | Protection | Attempt | Contact | Moves | Dealt Defender win | Other hands win | First seat win |
|---|---|---:|---:|---:|---:|---:|---:|
| 2 | None | 43.22% | 36.57% | 3.30 | 47.55% | 50.89% | 49.00% |
| 2 | Mutual | 43.08% | 36.42% | 3.26 | 49.02% | 50.35% | 49.48% |
| 2 | Defenders exposed | 43.07% | 36.41% | 3.26 | 49.02% | 50.35% | 49.48% |
| 4 | None | 44.54% | 40.00% | 8.75 | 23.51% | 25.54% | 25.30% |
| 4 | Mutual | 44.25% | 39.76% | 8.58 | 26.18% | 24.57% | 25.93% |
| 4 | Defenders exposed | 44.23% | 39.74% | 8.55 | 26.38% | 24.50% | 26.01% |
| 6 | None | 44.45% | 41.36% | 14.87 | 16.73% | 16.65% | 18.10% |
| 6 | Mutual | 43.95% | 40.82% | 14.41 | 16.96% | 16.56% | 16.18% |
| 6 | Defenders exposed | 43.95% | 40.82% | 14.41 | 16.89% | 16.58% | 16.62% |

With exposed Defenders, win credit in clockwise order from the first player was 49.48 / 50.52% at two players, 26.01 / 24.45 / 24.26 / 25.27% at four, and 16.62 / 15.58 / 17.55 / 16.68 / 16.57 / 17.00% at six. Starting with a Defender showed no consistent advantage across sizes. Opening hands containing at least one Defender numbered 611, 1,234 and 1,841 respectively per variant. Ties split one win equally.

## Reproduce

The study runs 10,368 games with matched seeds, rotating starting seats and mixed styles from `simulations/interaction.mjs`. The script loads the v27 engine, bot and card data at commit `b1bcc49` using Git and changes target checks in memory only. Bots account for protected targets when evaluating attacks. They were not trained to build locks, so deliberate play could produce more locks. Small win differences may be sampling variation.

```sh
for v in ordinary mutual exposed; do
  node simulations/protect.mjs "$v" 1152
done
```
