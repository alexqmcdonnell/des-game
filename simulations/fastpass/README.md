# FastPass playtest

Run from the repository root with Python 3 and Node. Use a fresh temporary directory for the isolated builds.

```
scripts="$PWD/simulations/fastpass"
cd "$(mktemp -d)"
cp "$scripts/run.mjs" .
python3 "$scripts/setup.py"
for n in 2 4 6; do
  node run.mjs "$n" 1152 > "$n.jsonl"
done
python3 "$scripts/summarize.py"
```

The scripts use one all-balanced table. In each block of n² deals, every seat acts as focal player with every starting player exactly once. Each seed runs six games. Every version has its own balanced AI module and caches to avoid cross-contaminating scores.

- Standard Disney has one star and up to one extra play.
- Extra has one star and up to two extra plays. Passing ends FastPass. Playing another Disney during FastPass grants no extra plays. The second extra cannot be Chef if the first was Chef.
- Star has two stars and up to one extra play. This changes the card's Hiker interaction as well as its score. Captain can still double it.

Each version runs with a natural shuffled draw order, then again forcing Disney on one focal seat's first normal draw. If Disney is already next, leave it alone. Otherwise swap the top card with one of the remaining Disney cards chosen by a separate seeded value. All three starter cards and previous draws are unchanged in each pair. This intervention changes the remaining deck, so the estimates are for early access instead of an ordinary random draw. It does not add a fifth Disney or guarantee it will be played. The same deck and seed are used across versions, but play choices can diverge with the rule change.

The natural metrics track all team seats. "Offer" is at least one Disney available to activate on a regular play, whether received from a natural draw, a card power or a trade. "Use" is activating FastPass at least once. "Final" is retaining at least one Disney at scoring. Win rates for these groups split ties and divide by the number of matching player-games. These are descriptive and reflect strategy, opponent attacks and selection effects. The stronger comparisons use the focal player in randomized vs forced first-draw pairs. Report percentage-point changes with approximate 95% intervals from paired standard errors. Multiple comparisons are exploratory.

The same bot is used across versions. It scores real board values and chooses each extra play individually, but its original decision to prioritize playing Disney still looks ahead just one extra action. "Turns" counts normal turns and closing placements. "Actions" counts Des plays including FastPass and closing placements, excluding defense and swaps. Use per game counts activations. Second-use percentage is over all activations, even those that lacked a second eligible card.
