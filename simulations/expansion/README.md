# Expansion deck pass (20 roles)

`node simulations/expansion/run.mjs 500` plays 500 Balanced-bot games per table size (2, 4, 6) for each deck, with a rotating first player. `results.json` keeps per-role numbers.

**Pick: E · 90 cards.** Doctor 3, DJ 4, Costco 3, Disney 4, Ref 4, Defender 7, Jockey 5, Contractor 6, Pickle 6, Diner 5, Skipper 5, Bartender 4, Spreadsheet 2, Chef 7, Captain 4, Hiker 4, Santa 4, Concert 5, Yoga 4, Lawn Care 4.

| Deck | Contact (2/4/6p) | Late swing (2/4/6p) | Final-swap swing (2/4/6p) | Seat spread (pts) |
| --- | --- | --- | --- | --- |
| Classic 72 (16 roles) | 38.7 / 40.4 / 40.5% | 21.6 / 45.4 / 54.4% | 9.4 / 20.6 / 20.2% | 7.6 / 4.8 / 3.9 |
| A 72 (20 roles) | 38.2 / 38.5 / 38.9% | 19.8 / 44.2 / 52.2% | 6.6 / 18.0 / 18.4% | 6.0 / 5.6 / 4.7 |
| C 90 (classic + 18 new) | 37.5 / 39.0 / 38.6% | 24.4 / 40.0 / 53.0% | 8.6 / 17.6 / 20.2% | 3.0 / 6.7 / 6.8 |
| **E 90 (attack-leaning)** | **39.8 / 42.0 / 41.7%** | **20.6 / 43.4 / 54.6%** | **9.2 / 15.8 / 22.2%** | **0.2 / 5.7 / 7.0** |

- **Deck size barely changes game length.** Teams fill long before the draw pile runs out (closing 0% in every deck), so 72, 84 and 90 all play about 6–7 turns per player. A bigger deck mainly buys room for 20 roles at 4–7 copies each.
- **The attack-leaning 90 gives the most contact** (turns that involve another player) while keeping late and final-swap swings at classic levels.
- **Contact** = a regular turn where someone chose a rival, targeted a rival card, swapped with a rival or received a gift. **Late swing** = the leader one full lap before the end doesn't win. **Final-swap swing** = the leader before the final swap doesn't win.

## New role tuning

| Role | Tested | Chosen | Avg ★ per card · win lift (2/4/6p) |
| --- | --- | --- | --- |
| Yoga · Hold the Pose | +1★ to adjacent cards vs +3★ for keeping the team in the final swap | Stillness (+3★) | 3.7·0.92 / 3.5·0.86 / 3.5·1.04 |
| Lawn Care · Curb Appeal | +1/max 3 with wilt, +2/max 4 with wilt, +1/max 4 no wilt | +2★ per mow, max +4, wilts 1★ when skipped | 2.5·0.80 / 2.8·0.91 / 2.7·0.83 |
| Santa · Christmas Spirit | Giver chooses vs random card | Giver chooses (as printed) | 2.1·0.94 / 2.1·0.64 / 2.1·0.46 |
| Concert · Deja Vu | 4 vs 5 copies | 5 copies | 2.8·0.84 / 2.8·0.86 / 2.8·0.88 |

Win lift is the role's win rate on a team divided by the table's even share. Santa plays like Contractor and Costco: a utility card that wins less often at big tables. Watch it in real games.
