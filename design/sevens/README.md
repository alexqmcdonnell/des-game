# Des Decisions • Three Sevens

[Design and rules](Des-Sevens.pdf) · [Print the deck](Des-Sevens-Cards.pdf) · [Four pocket references](Des-Sevens-Reference.pdf) · [Card list](kit.json)

This is a tabletop proposal. The browser game still uses its earlier rules. Use this folder alone for the Sevens test.

Start each player with **exactly three Des cards**. Reveal three Tricks in the middle. Play one Des and optionally use one shared Trick on either side of the play. At turn end you can bank one trio. Bank 1+2+4, 1+3+3 and 2+2+3 once each. Banked cards are safe. Defender can be spent from hand or from the live team, never from a banked trio.

Print the card PDF at actual size, US Letter. Sleeve over opaque cards. Each entry in kit.json lists illustration ID, name, number (zero for a Trick), quantity, power and text.

## Reproduce the design comparisons

Run the following with Node.js from this directory. Each script uses a fixed seed. The five-card starts are historical comparisons only.

- `node seven.mjs` tests any three sums of seven with a sudden finish.
- `node seven-distinct.mjs` tests three different sums, finishing the round.
- `node seven-three.mjs` tests the latter with the required three-card starting hand.

These are number-only experiments. They omit card powers, Tricks, defenses, the round cap and discard recycling. Do not infer final game balance from their results.
