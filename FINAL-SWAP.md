# Final swap playtest

A successful final swap earned about **two stars**. At four players, it changed who shared first place in roughly 30% of games. In about 8.5–11.3%, every previous leader fell behind.

These 3,456 games used the 72-card deck, three starting cards, one draw at the start of each regular turn and no hand limit. Each Chef costs one play, even when starting a stack. Bartender chooses the rival card before selecting its replacement. Costco draws two extra cards. Once all teams were full, every bot compared keeping its team against all 15 pairs of slots. It swapped only for a strictly higher score. A Chef stack moved as one unit.

## Results

Each row covers 576 games. The comparison uses the same teams immediately before and after the final phase.

| Bots | Players | Players gaining stars | Gain per player | Gain per swap | Games with changed leaders | Games with all leaders replaced |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mixed | 2 | 48.35% | 1.01 | 2.08 | 101 (17.5%) | 27 (4.7%) |
| Mixed | 4 | 44.10% | 0.87 | 1.96 | 181 (31.4%) | 65 (11.3%) |
| Mixed | 6 | 39.21% | 0.76 | 1.93 | 193 (33.5%) | 67 (11.6%) |
| Balanced | 2 | 46.18% | 0.94 | 2.04 | 99 (17.2%) | 26 (4.5%) |
| Balanced | 4 | 42.71% | 0.83 | 1.95 | 162 (28.1%) | 49 (8.5%) |
| Balanced | 6 | 37.38% | 0.70 | 1.88 | 190 (33.0%) | 72 (12.5%) |

Gain per player includes everyone who passed. Gain per swap counts only players who moved cards. A change in leaders includes a player joining or leaving a tie. The last column counts the subset where nobody who led before the swap won or shared the win afterward.

## Chef stacks

A stack means two or more Chefs in one spot. Each percentage counts games with at least one such stack, first at any time and then at scoring. The deck had nine Chefs.

| Players | Mixed, built | Mixed, at scoring | Balanced, built | Balanced, at scoring |
| --- | ---: | ---: | ---: | ---: |
| 2 | 14.41% | 12.33% | 13.37% | 10.94% |
| 4 | 33.33% | 26.22% | 35.59% | 28.30% |
| 6 | 49.13% | 39.24% | 47.92% | 37.50% |

At six players, stacks appeared in more games, but only 9.43% of individual Balanced players built one. Of the 276 six-player Balanced games with a stack, 208 topped out at two Chefs. More seats give each game more chances to see a stack. These frequencies alone cannot tell us whether spending a play on a stack is worthwhile.

## Costco and hand size

Reducing Costco’s extra draw from three to two roughly halved the frequency of large hands in two-player games. At six players, a large hand still appeared at least once in **82.6% of games**, despite accounting for only 8.71% of regular turns.

Each column uses the same 576 deals per size, Balanced bots and unlimited hands. We counted the active player’s cards after the regular draw and before choosing a play. A large hand holds seven or more cards. Extra plays, reactions and closing turns are excluded.

| Players | Draw 3, large hands / turns | Draw 2, large hands / turns | Games with a large hand, draw 3 → draw 2 |
| --- | ---: | ---: | ---: |
| 2 | 854/7,789 (10.96%) | 398/7,805 (5.10%) | 41.8% → 21.2% |
| 4 | 2,280/18,314 (12.45%) | 1,286/18,512 (6.95%) | 70.1% → 53.3% |
| 6 | 3,738/27,431 (13.63%) | 2,453/28,176 (8.71%) | 91.8% → 82.6% |

At six players, the largest observed hand fell from 16 to 14 cards. Mean game length rose from 49.91 to 50.83 turns, including closing turns. The observed maximum can change with different deals.

## Reproduce

```sh
node lineup-size.mjs 576 2,4,6 unlimited mixed
node lineup-size.mjs 576 2,4,6 unlimited balanced
node lineup-chef.mjs 9 576
```

The first two runs reuse seeds and rotate who starts. Mixed tables rotate Balanced, Rush, Attack and Engine strategies. The Chef command replays the Balanced games to check stack heights and individual builders. All bots use the same exhaustive final decision, so these gains represent the best available swap on the boards the bots built. Humans may miss opportunities. The test does not measure enjoyment, decision time or how players would build teams if the rule were removed.

For the Costco comparison, the following commands vary only the engine’s draw count in a temporary copy. Both versions use the same current bot strategy. Use the `uncapped` output from each run. Divide `overSix` by `turns` and `overGames` by `games`.

```sh
d=$(mktemp -d)
cp lineup.mjs lineup-ai.mjs lineup-cards.mjs lineup-limit.mjs "$d"
sed 's/if(c===2)draw(i,2)/if(c===2)draw(i,3)/' lineup.mjs > "$d/lineup.mjs"
for n in 2 4 6; do
  node "$d/lineup-limit.mjs" 576 "$n"
  node lineup-limit.mjs 576 "$n"
done
```
