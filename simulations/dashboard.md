# Des playtests · Rules 16

[Current rules](https://desgame.ca/playtest.html) · [Jockey experiment](https://desgame.ca/jockey.html) · [Dining trials](dining.md)

These reports are frozen simulation snapshots. Never ship a scoring experiment through the playable deck until it has been chosen. There are no player accounts or human results in these files.

**Dining and Chef.** The reported deals use the same scoring as the corrected game. Each Chef stack uses one of two picks. Every Chef feeds Dining for +1★. Rules 17 clarify this interaction on the card. The brief one-star-per-stack build was a misunderstanding and is excluded from the data. The rules 16 deals and late decisions are pinned to `a00d4b2`.

## Reproduce

Use Node 24 at the revision containing these reports. Run from the repo root. Each numeric deal count is per table size.

```sh
node simulations/dining.mjs rules14 deals 2400 >/tmp/des-prior.jsonl
node simulations/dining.mjs rules16 late 1000 >/tmp/des-late.jsonl
node simulations/dining.mjs rules15 deals 2400 >/tmp/des-cap.jsonl
node simulations/dining.mjs rules16 deals 2400 >/tmp/des-main.jsonl
node simulations/strategies.mjs 600 >/tmp/des-strategies.json
node simulations/six.mjs 350 >/tmp/des-six.json
node simulations/dashboard.mjs /tmp/des-main.jsonl /tmp/des-strategies.json /tmp/des-prior.jsonl /tmp/des-late.jsonl /tmp/des-cap.jsonl /tmp/des-six.json >playtest-data.mjs
node simulations/dining.mjs slope deals 1200 >/tmp/des-slope.jsonl
node simulations/dining.mjs rail2 deals 1200 >/tmp/des-rail2.jsonl
node simulations/dining.mjs rail3 deals 1200 >/tmp/des-rail3.jsonl
node simulations/jockey.mjs /tmp/des-cap.jsonl /tmp/des-slope.jsonl /tmp/des-rail2.jsonl /tmp/des-rail3.jsonl >jockey-data.mjs
```

Use a static server on port 4180 and run `node qa/playtests.cjs`. The late-Dining paragraph uses a separate set of 5,000 deals under rules 16. See [Dining trials](dining.md) for the original experiment. The Lawn Care comparison reuses 12,000 matched pairs from rules 14 and 15 so Jockey stays constant. Update narrative observations when refreshing either report.

## How to read the numbers

- The score bars count every final team, or the highest score once per game when filtered to winners. The reference line is a normal density using that sample’s mean and population standard deviation, scaled to one-star bins. Median and quartiles use nearest ranks.
- The Lawn Care comparison checks identical openings and first seats under the previous rules and the cap. Count games with at least one stack above +4 at scoring in the uncapped run. A stack that already moved or was discarded will not be visible. Timing compares all paired deals, including games unaffected by the change.

- The main sample runs 2,400 deals for each size from two through six, with a randomized first seat and offset for the four bot styles. The bots see public information and their own hand. Every game awards one win, split among tied leaders before the rally.
- Card appearance on winners divides win credit for teams with that card by games. Win rate with a card divides the same credit by teams with it. Each card counts once per team, including duplicates. Per-spot stars count duplicates separately. Played means a normal or FastPass placement. Defender reactions, gifts and final swaps do not count as plays.
- Compare cards against their own table-size mix. Expected opening wins sum 1 / table size over seats dealt the card. Opening advantage is the difference from expectation divided by those seats. The 95% intervals use game-level residuals so multiple copies in one deal stay together. They are exploratory and unadjusted for multiple comparisons.
- Count a pair once per final team when a shared edge creates a positive bonus. Average points count individual edges. Direct additions go to their source edge. Doubling credits the increase on the recipient, split across qualifying doublers. Strong lineups are more likely to assemble certain pairs. Observed pair win rates cannot isolate the effect of a single move.
- Strategy tests use 600 independent deals per size. Shuffle the four policies, cycle that order over seats, and rotate through four runs so each seat sees every policy with the same starting hand. Opponents also rotate. Intervals group the four replays by deal. Different policy settings include memory, aggression and planning, so a style comparison measures the whole policy.
- For Jockey, replay the first 1,200 deals per size under each alternative. The 6,000 Left +2 games are already in the current sample. Photo Finish remains the rules 15 baseline. The current report and Jockey test therefore cover 42,000 distinct simulation runs including the 12,000 strategy runs. The later trials change point evaluation in memory for the AI and scoring. Check identical openings, correct column bonuses and doublers. The paired interval measures the change in opening win share compared with Photo Finish, grouped by deal. Values on a finished board are conditional on keeping the card.

## Six-player pacing

The independent comparison uses the first 350 six-player seeds and the same unmodified bot policies. Each variant follows the full-team finish rule. A full-team opportunity means a player starts a regular turn with six occupied spots. Count distinct players once, including those who choose to pass. The comparison includes the live control, a simultaneous opening placement from hand with scoring only, a bonus draw and play on each first turn, a bonus draw and play for trailing teams with two or more gaps once a rival is full, and an extra peaceful round. A shorter game in turns can still take longer in real time if individual turns get more complex. None of these alternatives has shipped.

## Decisions to revisit at a human table

Try to deny Captain a vertical connection with Concert. See whether rivals recognize the threat early enough to respond. Track whether late Dining feels like a comeback or a delay. Inside Rail is live at 1★ plus 2★ on the left. The +3★ version was common on winning teams. If the left slot feels automatic, the 3–2–1 gradient offers a second choice at the cost of the Hiker interaction.
