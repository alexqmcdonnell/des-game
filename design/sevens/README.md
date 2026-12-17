# Three Sevens playtest materials

[Play online](https://alexqmcdonnell.github.io/des-game/) · [Current rules and card list](../../DESIGN.md) · [Current print deck](current.pdf)

Print all **11 US Letter sheets** of the current deck at **100%** or **Actual size**. Pages 1–8 hold 72 Deses, page 9 holds nine Food cards, and pages 10–11 hold 18 Tricks. Check that a cut card measures **2½ × 3½ inches**. Keep the numbered Deses and the Tricks in separate decks. Sleeve each deck with opaque, identical backs so nobody can identify a card from the reverse.

## Historical proposal

These files preserve the first tabletop proposal. Some card powers and rules have since changed. Use the current deck and current rules together for playtesting.

| Historical file | Contents |
| --- | --- |
| [Original proposal](Des-Sevens.pdf) · [HTML](Des-Sevens.html) | Early rules, examples, sources and design comparisons |
| [Original deck](Des-Sevens-Cards.pdf) | 72 Deses and 18 Tricks in their first printing |
| [Pocket references](Des-Sevens-Reference.pdf) | Four copies of the original turn summary |
| [Original card list](kit.json) | Illustration ID, name, number, quantity, power and instruction for each early design |

## Historical experiments

Run these scripts with Node.js from this folder. They use fixed seeds and model the numbers alone. They omit powers, Tricks, defenses, the round cap and discard recycling.

- `node seven.mjs` allows any three sums of seven and ends on the first finish.
- `node seven-distinct.mjs` requires three different sums and finishes the round.
- `node seven-three.mjs` adds the three-card starting hand.

The first two experiments used five-card starting hands. All three measure the ease of making sets under simplified rules. Use a full game to evaluate the effects of sabotage and defense.
