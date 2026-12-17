# Des of All Trades · 72-card count tournament

The tournament covered **290,736 completed bot games**. Two exploratory screens ran 48,384 and 104,112 games. The original deck and three finalists then played 82,944 fresh mixed-style games and 55,296 games with the default opponents. Deck variants differ in card frequency only. All comparisons use the rules, scores and bots from [c4bc2bf](https://github.com/alexqmcdonnell/des-game/commit/c4bc2bf13a2911d59c32a7657d2cb110a55344e1).

**Use one Spreadsheet and four DJs.** Replacing the second Spreadsheet with a DJ shortens large games. This keeps the 72-card deck, the full cast and all existing powers. Audit still makes big plays but opens fewer gaps across several teams at once. DJ can break a scoring combination by trading into an occupied spot. The victim gets a replacement, and Defender can stop the trade.

| Copies | Deses |
|---:|---|
| 8 | Chef |
| 7 | Defender |
| 6 | Pickle |
| 5 | Disney, Jockey, Contractor, Skipper |
| 4 | DJ, Ref, Dinner, Bartender, Captain, Hiker |
| 3 | Doctor, Costco |
| 1 | Spreadsheet |

## What changed in fresh games?

The following tables compare the original **two Spreadsheets, three DJs** with **one Spreadsheet, four DJs**. The held-out test used 6,912 matched deals per size with mixed bot styles. No placement, block, scoring or endgame rules changed.

| Seats | Mean turns | 95th percentile | Contact turns | Turns with a 3★ hit | Combo breaks per 100 turns |
|---:|---:|---:|---:|---:|---:|
| 2 | 13.51 → 13.32 | 19 → 19 | 50.18% → 50.39% | 19.19% → 19.04% | 12.29 → 12.38 |
| 4 | 31.92 → 30.67 | 43 → 42 | 53.32% → 53.28% | 27.62% → 27.19% | 18.60 → 18.26 |
| 6 | 53.72 → 50.61 | 72 → 68 | 52.69% → 52.41% | 28.86% → 28.26% | 21.00 → 20.33 |

**Six seats saw the largest improvement.** The first draw pile ran out in 37.15% → 21.93% of games. A reshuffle was necessary in 31.29% → 18.16%. Scoring-only gap filling fell from 1.84% to 0.33%. No two- or four-seat game in this comparison exhausted the deck.

A single Audit stole from at least two players in 48.19% → 25.62% of four-seat games and 86.91% → 62.28% of six-seat games. Games in which one seat took at least four separate hits of three or more stars fell from 43.66% to 37.11% at four seats and 74.07% to 64.76% at six. Repeated losses remain common enough to watch at a real table.

### How certain are those changes?

Paired differences below are new minus original, with approximate 95% margins. Rate changes are percentage points. Differences use unrounded values.

| Seats | Mean turns | Contact | 3★ hit | Combo breaks per 100 turns |
|---:|---:|---:|---:|---:|
| 2 | −0.20 ± 0.03 | +0.21 ± 0.12 | −0.15 ± 0.12 | +0.10 ± 0.11 |
| 4 | −1.25 ± 0.12 | −0.04 ± 0.12 | −0.43 ± 0.13 | −0.34 ± 0.13 |
| 6 | −3.11 ± 0.27 | −0.28 ± 0.12 | −0.59 ± 0.12 | −0.67 ± 0.13 |

At six seats reshuffles fell **13.14 ± 1.29 points**. Emergency gap filling fell **1.50 ± 0.34 points**. Some sabotage is lost, but the impact on strong hits is less than one percentage point at each size.

### Decisions and replayability

| Seats | Tactical placements per 100 turns | Final gain per seat | Final adjustment changed winner | Effective winning builds |
|---:|---:|---:|---:|---:|
| 2 | 29.31 → 29.07 | 2.10 → 2.08★ | 9.09% → 8.88% | 6.90 → 6.92 |
| 4 | 33.55 → 33.35 | 2.14 → 2.10★ | 17.16% → 18.08% | 6.01 → 6.02 |
| 6 | 36.32 → 36.30 | 2.02 → 1.97★ | 21.63% → 21.60% | 5.70 → 6.00 |

At six seats the effective number of winning builds rose by **0.30 ± 0.14**. Chef stacks appeared in 10.82% → 12.66% of winning teams. A double still contributed stars to 89.83% of winners, down from 90.89%. The change helps variety a little and leaves doubling central.

There are tradeoffs. At six seats, turns offering at most one playable name rose from 5.40% to 5.88% and mean distinct playable names slipped from 3.34 to 3.21. DJ rearrangements rose from 2.99 to 3.70 per game. Time the rearrangement at a human table before translating fewer turns into minutes saved.

### Who won?

| Seats | First player | Balanced | Rush | Attack | Engine |
|---:|---:|---:|---:|---:|---:|
| 2 | 50.55% → 50.50% | 50.90% → 50.65% | 47.09% → 46.77% | 50.45% → 50.64% | 51.56% → 51.94% |
| 4 | 23.76% → 23.66% | 25.10% → 25.13% | 24.03% → 23.98% | 25.48% → 25.33% | 25.39% → 25.57% |
| 6 | 15.77% → 15.34% | 16.25% → 15.76% | 15.91% → 15.96% | 16.99% → 17.11% | 17.51% → 17.83% |

Every strategy's per-seat win rate moved less than half a point. Rush remains weaker in duels. The last player at six seats won 17.91% with the proposed deck. Rotate the opening player across games. In games where the changed physical card was dealt at the start, its recipient's paired win-rate changes were +1.46 ± 4.94 points at two seats, −2.15 ± 3.08 at four and −0.89 ± 2.16 at six. The sample cannot distinguish a small effect from chance.

### Default opponents

A separate 4,608 matched deals per deck at each size used only the digital game's default Balanced bots. The same pattern held, including a small decline in hard hits at six.

| Seats | Mean turns | Contact | Turns with a 3★ hit | Games with a multi-victim Audit | First-seat wins |
|---:|---:|---:|---:|---:|---:|
| 2 | 13.62 → 13.39 | 51.16% → 51.43% | 20.17% → 19.99% | 0% → 0% | 51.13% → 50.85% |
| 4 | 31.82 → 30.67 | 53.95% → 53.77% | 28.10% → 27.83% | 51.65% → 28.58% | 23.59% → 23.40% |
| 6 | 53.79 → 50.55 | 52.96% → 52.45% | 29.29% → 28.61% | 88.22% → 65.65% | 15.16% → 16.16% |

Six-seat reshuffles fell from 31.90% to 17.36% (−14.54 ± 1.59 points) and scoring-only gap filling from 1.84% to 0.20%. The mean duration difference was −3.24 ± 0.33 turns.

### Why DJ over the other finalists?

In the mixed validation games, replacing **Pickle with DJ** kept both Spreadsheets. This was a good way to reduce six-seat Rallies from 7.82 to 6.42 per game. But reshuffles still occurred in 24.29% of games and 85.95% had a multi-victim Audit. Replacing **Spreadsheet with Bartender** came closer to the chosen version. Six-seat turns averaged 50.58, reshuffles reached 18.07% and 28.23% of turns caused a 3★ hit. I prefer DJ because he offers a rearrangement and a trade, and his trade returns a card to hand. At most one name was playable on 5.88% of turns with the extra DJ versus 6.25% with the extra Bartender. The default bots showed the same tradeoff at six seats (5.74% versus 6.14%).

## What the first trials ruled out

The first screen tested 28 allocations with 576 games each at two, four and six seats. The table shows six seats, where both deck pressure and Spreadsheet's potential reach are greatest. The figures are exploratory.

| Candidate | Turns | Reshuffle | Gap fill | Contact | 3★ hit | Winning Chef stack |
|---|---:|---:|---:|---:|---:|---:|
| Original | 53.36 | 31.4% | 2.1% | 53.0% | 28.9% | 10.3% |
| Four or five of every Des | 56.89 | 58.0% | 12.5% | 54.2% | 29.8% | 3.0% |
| Four more scoring roles | 48.23 | 7.8% | 0% | 46.9% | 25.1% | 13.0% |
| Defender → DJ | 54.09 | 32.6% | 2.3% | 54.0% | 30.1% | 10.0% |
| Spreadsheet → Doctor | 50.07 | 12.2% | 0.3% | 51.0% | 27.6% | 13.9% |
| Spreadsheet → DJ | 50.55 | 17.4% | 0% | 52.4% | 28.2% | 11.0% |

An even mix makes Spreadsheet twice as common and cuts Chef from eight to five. Score-only gap filling becomes common and stacked winning teams become scarce. The scoring-heavy deck adds Hiker, Captain, Ref and Jockey in place of Spreadsheet, Pickle, Skipper and Defender. It trades away too many interactive turns. These are results for specific recipes, so no single change explains all of either effect.

### Every possible one-card swap

The second screen ran all 240 ordered one-card substitutions and an unchanged control on 144 different shuffles per size. All 15 ways to cut Spreadsheet to one copy reduced six-player reshuffles. They ranged from 11.8% to 24.3%, with a median of 17.4%. The control was 29.9% and the other 225 substitutions had a median of 31.9%. These short trials help identify patterns rather than distinguish closely matched decks.

At six seats the games in which one Audit stole from at least two rivals ranged from 59.7% to 66.7% after cutting a Spreadsheet, compared with 81.3% to 96.5% for every other substitution. That leaves room for a memorable sweep. [The separate opening tests](FAIR-START.md) cover how often a player suffered a second Audit in the same game.

## What the numbers mean

- **Turns** include scoring-only gap fills. FastPass extras belong to the active turn. Every player gets the same final adjustment, excluded from turns. A reshuffle is the game's one normal recycle. Gap fill means a game reached the emergency scoring-only phase. Running out exactly as all teams fill requires neither.
- **Contact** is the share of turns with an actual rival choice or board target, including blocked attacks and a correctly guessed Audit with a stealable target. Choosing a rival for a Rally counts even if no prize is available. A **3★ hit** is a completed rival board move that immediately reduces the victim's score by three or more. The rate counts at most one hit per turn, even for multiple victims. A Rally can hit the challenger. A **combo break** is an individual hit that also strips at least two stars beyond printed values, including lost doubles, stacks and adjacency bonuses. A hand steal can matter without ever counting as a board hit.
- **Optimization** measures legal placements with at least two stars between the worst and best immediate scores, and how much the final adjustment gains. The finale changed the winner when none of the pre-finale leaders won even a share. Each tactical placement counts once, including extra plays, and excludes scoring-only gap fills. Humans may weigh future powers, difficulty and speed differently.
- **Winning builds** group final teams by four independent flags. Was a positive double active? Was there a Chef stack? Was Jockey present? Was Hiker present? The effective number of builds is one divided by the sum of squared shares across those 16 groups. Six equally common builds give a value of six. This is one coarse view of replayability. Split all tied wins equally.
- Bots see their own hand, public table and log, and information revealed by a legal prompt. The first player rotates. Mixed games rotate Balanced, Rush, Attack and Engine. Every style gets equal seat exposure. A six-player game repeats two styles. Each game checks card conservation, completed boards and winners.

### Paired design

The [runner](https://github.com/alexqmcdonnell/des-game/blob/main/simulations/night-deck.mjs) loads isolated copies of the pinned engine in temporary directories. It changes counts and preserves each physical card's pre-shuffle index, so a one-copy change affects exactly one position in a paired shuffled deck. It uses the same random stream through the deal. Later decisions may consume randomness differently. Comparisons use whole matched games as observations. The [report](https://github.com/alexqmcdonnell/des-game/blob/main/simulations/night-deck-report.mjs) computes approximate 95% intervals from the standard error of paired differences. For percentages of turns it uses the paired linearization of the ratio of totals. Intervals describe one comparison at a time, without adjustment for multiple comparisons. They quantify simulation noise under these bots. They cannot quantify how much a family enjoys a game.

## Reproduction

Use Node 22+ with the pinned commit in local Git history. In these scripts `current` always means the original deck at that commit. `auditDJ` is the recommended mix. The arguments are deck selection, games per size, first seed index, seat counts, policy mix and random generator. Raw JSON Lines include the exact count vector in card ID order, prompt counts and outcomes per game. The original screening stream matches the game's earlier LCG convention. Later runs use xoshiro128** with SHA-256 initialization and separate seed ranges. Two processes can run different deck lists independently.

```sh
node simulations/night-deck.mjs all 576 0 > /tmp/recipes.jsonl
node simulations/night-deck-report.mjs /tmp/recipes.jsonl

mkdir -p /tmp/one-copy
for source in current from-doctor from-dj from-costco from-disney from-ref from-defender from-jockey from-contractor from-pickle from-dinner from-skipper from-bartender from-spreadsheet from-chef from-captain from-hiker
do
  node simulations/night-deck.mjs "$source" 144 1440 2,4,6 mixed fresh > "/tmp/one-copy/$source.jsonl"
done
node simulations/night-deck-report.mjs /tmp/one-copy/*.jsonl

decks=current,auditDJ,pickleDJ,auditGift
node simulations/night-deck.mjs "$decks" 6912 14400 2,4,6 mixed fresh > /tmp/mixed.jsonl
node simulations/night-deck.mjs "$decks" 4608 28800 2,4,6 balanced fresh > /tmp/default.jsonl
node simulations/night-deck-report.mjs /tmp/mixed.jsonl
node simulations/night-deck-report.mjs --paired /tmp/mixed.jsonl
node simulations/night-deck-report.mjs --fields=empty,dogpile,tactical,final,stack,double,first,last,balanced,rush,attack,engine,recipientWin /tmp/mixed.jsonl
node simulations/night-deck-report.mjs --fields=turns,refill,closing,contact,hit,broken,hard /tmp/default.jsonl
```
