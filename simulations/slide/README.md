# After Skipper’s Takeout

**Keep Takeout as printed.** The slide lets a player salvage a combo. It gives back about two stars on average when used, but it adds several pauses at larger tables, makes the biggest hits rarer and helps players who were ahead stay ahead. There is little evidence it makes the game drag by adding turns or opens up new winning builds. If families dislike losing a well-placed teammate, this is a reasonable optional rule to try.

> After Skipper discards a teammate, the player who lost that Des may move one teammate into the gap. Move a stack together. Don’t replay a power.

Consider duel 52, round six. The victim has **Pickle · Pickle · Ref** across the top and Dinner alone in the middle below. The middle Pickle scores six beside Ref. Skipper removes him. Moving the left Pickle into the hole puts him beside Ref, restoring three stars. The team drops from 13 to 10 instead of 7. There’s still a hole to fill.

## How often would anyone use it?

Each row compares 4,320 matched pairs of games. The slide column counts only moves that raise the victim’s score. A decision window is a successful Takeout with at least one teammate left to move. The rule would require a pause even when moving is a poor idea.

| Seats | Games with a slide | With two or more | Windows per game | Slides per game | Stars regained per slide |
|---:|---:|---:|---:|---:|---:|
| 2 | 20.4% | 2.8% | 0.90 | 0.23 | 1.96 |
| 4 | 53.4% | 18.1% | 2.30 | 0.76 | 2.00 |
| 6 | 78.6% | 44.3% | 3.85 | 1.47 | 2.05 |

## Does Takeout still hurt?

For this comparison only, freeze each successful Takeout in the **current rules** games. Score the victim immediately before removal, immediately after, and with the best possible slide on that same board. This isolates what a slide saves before anyone draws or makes another play. A late save means a sole leader who would have dropped out of the lead in round five or later stays at least tied.

| Seats | Hits | Mean loss, current → slide | Hits losing 5+ stars | Loss fully recovered or better | Late leads saved |
|---:|---:|---:|---:|---:|---:|
| 2 | 4,574 | 3.64 → 3.20 | 1,159 → 796 | 1.0% | 145/515 (28%) |
| 4 | 10,976 | 4.29 → 3.68 | 4,406 → 3,039 | 0.7% | 414/2,543 (16%) |
| 6 | 18,100 | 4.60 → 3.87 | 8,635 → 5,861 | 0.8% | 618/4,528 (14%) |

Of 33,650 hits, just 273 lost their entire scoring impact or left the victim ahead of where they started. Yet **31.7% of hits costing at least five stars fell below that threshold**, from 14,200 to 9,696. The slide softens the most dramatic swings in particular. Hits costing at least three stars fell only 7.6%, from 28,701 to 26,512.

## What changes over a full game?

These are separate full playthroughs with and without the option. A lead change requires completely different leaders at two successive turn ends. Joining or leaving a tie with a leader still in front doesn’t count. A turn includes FastPass and reactions. Final adjustments count toward winning teams and scores only.

| Seats | Mean turns | 95th percentile turns | Lead changes | Distinct roles played | Different roles on winning team |
|---:|---:|---:|---:|---:|---:|
| 2 | 13.48 → 13.49 | 19 → 20 | 3.44 → 3.36 | 9.01 → 9.00 | 5.17 → 5.17 |
| 4 | 30.73 → 30.62 | 42 → 41 | 10.17 → 9.91 | 12.99 → 13.00 | 5.09 → 5.11 |
| 6 | 50.72 → 50.58 | 67 → 67 | 15.80 → 15.43 | 14.39 → 14.40 | 5.07 → 5.08 |

Six-player games exceeded 72 turns 108 times under current rules and 102 with slides. Both variants entered scoring-only gap filling in 11 six-player games and never at smaller tables. The mean difference at six seats was −0.14 turns (95% interval −0.37 to +0.09). That leaves very little room for a length increase in turns. Time spent considering a slide remains unmeasured.

Compare the **first** victim who could improve in each deal with that same player in the control. That board is identical in both games. Ties split wins equally. The changes in eventual win share are small compared with the immediate stars recovered.

| Seats | Matched victims | Mean final score change | Win share change in percentage points (95% interval) |
|---:|---:|---:|---:|
| 2 | 880 | +0.05 | +1.48 (−0.92 to +3.88) |
| 4 | 2,308 | +0.13 | +1.87 (+0.02 to +3.72) |
| 6 | 3,394 | +0.07 | +1.24 (−0.24 to +2.73) |

## How to reproduce

Run `node simulations/slide/paired.mjs > simulations/slide/results.jsonl` from the repository root with commit `45c0aab` in local Git history. The default is 4,320 pairs per table size, 12,960 pairs in all. For a quick smoke test use `node simulations/slide/paired.mjs 48 2,4,6`. It runs one game at a time, with all changes made in memory.

Each pair has the same deck, first seat, style assignment and seeded random stream. Seeds come from the first four bytes of SHA-256 of `slide-v1:{seats}:{zero-based deal}`, read little-endian. The first player rotates. The four policies (balanced, attack, engine and rush) cycle through all permutations, using the first two at two seats and repeating the first two at six. The regular 72-card deck, three-card deal, public-information bot view, uncapped hands, Defender and final swap remain in force. A blocked Takeout never triggers a slide.

The test observes each successful Takeout just after the Des leaves. The control never moves a card. The trial moves one remaining teammate, including a whole Chef stack, from **any** occupied spot into the vacated spot only for a strict increase in the victim’s current score. Among equally good improvements it chooses the first source in reading order. The slide leaves a new gap. No draws, stacking, replay, extra randomness or other changes. The code checks all 72 cards, every final adjustment, calculated winners, matching first opportunities and identical outcomes on deals with no beneficial slide.

These bots optimize the slide for immediate stars. They don’t adjust their targeting or blocking in anticipation, make a zero-point move for future protection or model how long a family would spend deciding. Scoring stays hidden during normal play, so people may miss some of the simulated opportunities. Once play diverges, later random choices can diverge too. Paired differences describe the whole rule’s effect on a game. They don’t prove a particular endgame swing came directly from the first slide. Approximate 95% intervals use the sample standard error of within-deal differences.
