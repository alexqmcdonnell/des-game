# Which 72 should we print?

**Print the family deck.** Use the [two-card sheet](../../design/lineup/test-pair.pdf) if your family wants a tougher second game. Slip Hiker over one Costco and Skipper over one Contractor. Use identical opaque sleeves for the whole deck. The sleeve test is optional and separate from the 72 official printings.

The swaps made it easier to knock a leader off the top. They cost a little rival contact overall, and at six seats they made the deck run dry a little more often. That trade is worth trying if you want a sharper hit each time someone picks a fight.

## What changed in 331,776 games

In each row, the first number uses the family deck and the second uses both swaps. The bots use the v32 Rally preferences. All players follow the same rules at every size.

| Bots and seats | Rival contact per 100 turns | Lead knockouts per 100 late turns | Games with a lead knockout | Placements with a 2+ star choice | Turns per game | Games needing refill |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Balanced 2 | 51.04 → 50.52 | 6.80 → 7.20 | 29.85 → 31.65% | 26.70 → 27.62% | 13.40 → 13.54 | 0 → 0% |
| Balanced 4 | 52.71 → 52.24 | 12.73 → 13.45 | 82.49 → 84.76% | 30.75 → 31.17% | 30.62 → 30.86 | 0 → 0% |
| Balanced 6 | 51.83 → 51.37 | 12.90 → 13.55 | 96.03 → 97.06% | 33.58 → 34.17% | 50.63 → 51.31 | 17.53 → 18.40% |
| Mixed 2 | 50.47 → 50.04 | 6.60 → 7.10 | 29.24 → 31.45% | 26.36 → 27.22% | 13.36 → 13.49 | 0 → 0% |
| Mixed 4 | 52.46 → 52.05 | 12.47 → 13.14 | 81.34 → 83.64% | 30.30 → 30.80% | 30.67 → 30.86 | 0 → 0% |
| Mixed 6 | 51.56 → 51.11 | 12.47 → 13.17 | 95.54 → 96.53% | 33.34 → 33.81% | 50.59 → 51.05 | 17.14 → 17.75% |

A leader knockout here means a sword Attack in round five or later directly dropped the sole leader below first. Another player may have benefited. The main report also counts Audit in its broader late-hit measure and uses an independent set of deals. The two rates answer different questions.

A placement choice counted when legal spots for the same Des differed by at least two stars immediately. This measures how often the layout matters right now. Opponents may then break the combination. Across four-player Balanced tables, the share of games with at least one change of sole leader between complete rounds from round four onward rose from 61.31% to 62.53%. The share of winning teams earning a double fell from 85.91% to 84.52%.

## Why try both changes at once?

- **Only add Skipper.** Replace one Contractor. More knockouts and more turns touching a rival, but gaps take time to fill. Six-player Balanced refills jumped from 17.53% to 21.96%, and games averaged 51.61 turns. This is the clearest option for players who love attacking and tolerate a reshuffle.
- **Only add Hiker.** Replace one Costco. Six-player Balanced refills fell to 14.47% and placement choices rose to 34.43%. Rival contact fell to 51.04%. The knockout rate stayed close to the original. Try this first if a reshuffle feels like a second ending.
- **Both together.** In four-player Balanced games the extra lead knockouts per 100 late turns measured +0.72 ± 0.15. At six, the paired change in refill frequency was +0.86 ± 0.84 percentage points for Balanced and +0.61 ± 0.82 for mixed strategies. The direction of that small refill difference is less certain than the increase in leader knockouts.

Play the first game with the family deck. Try the inserts with the same group, then reverse the order at the next sitting. Mark the game you would replay. Record whether anyone who got hit had an interesting way back in. If people remember the huge hit but its target sat through another lap with nothing to do, the hit rate alone missed something important.

## Methods

For each of three table sizes and two sets of bot preferences, we matched 13,824 shuffles across four decks. Each swap changes the identity of one physical copy in the same shuffled position. Following choices can diverge and change future random events. Balanced gives everyone the standard policy. Mixed rotates Balanced, Rush, Attack and Engine across seats. Contact includes targeting a rival even when blocked. We counted one turn for a play and its extra plays and reactions.

The [earlier count experiment](../swing-decks/README.md) explored more combinations. This follow-up measures the chosen pair and each change in isolation using the engine in [4617145](https://github.com/alexqmcdonnell/des-game/commit/46171455cc0724da300d332a6dd72a516420923d). Run from the root of a Git checkout that includes that commit.

```sh
node simulations/count-confirmation/confirm.mjs 13824 balanced > /tmp/balanced.jsonl
node simulations/count-confirmation/confirm.mjs 13824 mixed > /tmp/mixed.jsonl
```

[Balanced data](balanced.jsonl) · [Mixed data](mixed.jsonl). Each alternative reports its estimate, paired difference and approximate 95% margin for that difference. The margins cover sampling within the specified bot model. They cannot say which game a family will enjoy.

## Could one less Pickle solve the duel loop?

We ran another 82,944 games using mixed bot strategies. For each table size we dealt the same 9,216 starts with each of three decks. A quick rematch means the same two players started another Rally within one trip around the table, in either direction. Repeated throws in a tied Rally count as one encounter.

| Deck | Duels with a quick rematch | Rallies per four-player game | Hits of 3+ per 100 turns at four seats | Six-player games needing a reshuffle |
| --- | ---: | ---: | ---: | ---: |
| Family deck | 9.64% | 4.29 | 26.57 | 16.96% |
| One Pickle becomes Bartender | 7.24% | 3.58 | 25.38 | 11.65% |
| One Pickle becomes Skipper | 7.28% | 3.60 | 25.83 | 14.93% |

**Keep six Pickles for the first session.** In duels each change prevents about one quick rematch game in 42. In a group, fewer Rallies also mean fewer big hits. If the family dislikes rematches and the six-seat reshuffle, try the Bartender swap first. Test this separately from the two-card sheet so you can tell which change helped.

[Matched results](pickle.jsonl) include estimates and paired uncertainty. Reproduce with the following command.

```sh
node simulations/count-confirmation/confirm.mjs 9216 mixed rallies > /tmp/pickle.jsonl
```
