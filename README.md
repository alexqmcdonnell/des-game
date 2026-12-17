# Des of All Trades

<a href="https://alexqmcdonnell.github.io/des-game/boxes.html"><img align="right" width="155" src="packaging/posters/premiere.webp" alt="Des and his many talents on the Premiere cover"></a>

Des is a man of many talents. But what is the most optimal combination of his skills?

DJ, diagnose, and defend your way to Des domination. Minutes to learn, a lifetime to optimize.

**2–6 players · 72 cards · 16 Deses**

[**Play against the bots**](https://alexqmcdonnell.github.io/des-game/) · [Review the family edition](https://alexqmcdonnell.github.io/des-game/review.html) · [Browse the cards](https://alexqmcdonnell.github.io/des-game/cards.html) · [Rotate the box](https://alexqmcdonnell.github.io/des-game/boxes.html)

Give Jockey three neighbors and he earns three stars. Make one of them Ref and he earns six. Find the best combination of six Deses before everyone fills their team.

<br clear="right">

## Around the table

Start with the [one-page family guide](design/lineup/family-guide.pdf). Keep the [full rules](lineup.md) handy for card powers and attack timing.

1. **[Setup](lineup.md#set-up-the-table)** · Shuffle all 72 cards. Deal three each and leave room for two rows of three per player.
2. **[Main gameplay](lineup.md#take-a-turn)** · Draw one unless your team is full and you hold at least two cards. Play a Des into a gap and use his power. Save Defender for attacks.
3. **[Finale](lineup.md#final-swap)** · When a turn ends with all teams full, each player can swap two teammates, replace one or keep their team, then [score the six spots](lineup.md#scoring).

To try a round on screen, choose a table size. Hover over a played card or tap it to read the power. Scores stay hidden until the end by default. Turn on live scoring to see how each placement changes your team.

## Print a family copy

Use US Letter paper at **100% actual size**. Test one sheet before printing the full set.

| File | What to print |
| --- | --- |
| [Card fronts](design/lineup/cards.pdf) | One set of eight sheets, nine cards per sheet. Trim each to 2½ × 3½ inches. |
| [Matching backs](design/lineup/home-backs.pdf) | Use the same Six Stars design behind every sheet of fronts. For single-sided prints, use opaque sleeves. |
| [Family guide](design/lineup/family-guide.pdf) | One sheet. Trim the outside edge and fold along the dotted lines to tuck it into the box. |
| [Scorepad](design/lineup/scorepad.pdf) | One sheet for up to four players, two for five or six. Bring a pencil. |

### For a print shop

The [72-card deck](design/lineup/deck-72.pdf) alternates each face with its back across 144 poker-size pages at trim, without added bleed. The [PrintVie box artwork](design/lineup/printvie-72.pdf) uses a 19 × 13-inch sheet for a 26.5 mm stack. Check the [box proof](design/lineup/printvie-proof.pdf) for cut, fold and bleed lines. Send only the clean artwork and deck for production.

## Design and playtesting

- [Play notes](PLAYNOTES.md) walk through decisions at the table. [Attack simulations](ATTACKS.md) report results for v30. Bot results describe the strategies tested and may differ from family play.
- The [matchup guide](LINEUP-MATRIX.md) lists copy counts, scoring combinations, tradeoffs and worked examples. [All 16 faces](design/lineup/card-lineup.png) fit on one reference image.
- [Cards and scoring](lineup-cards.mjs), [turn rules](lineup.mjs) and [bot decisions](lineup-ai.mjs) drive the digital game. See [sound credits](sounds/CREDITS.md) for sources and licenses.

## Run and verify

From the repository root, run `python3 -m http.server 4173` and open [localhost:4173](http://localhost:4173/). The browser loads the modules directly. To make a portable offline copy, run `python3 build-lineup.py ../Des-of-All-Trades.html`.

With Node.js 22 or newer, run the rules and interface tests, then reproduce the seeded simulation at tables of two, four and six.

```sh
node --test lineup-scenarios.mjs final.test.mjs score-count.test.mjs table-motion.test.mjs
node simulations/attack-check.mjs 1152
```

Run `node lineup-matrix.mjs` to regenerate the matchup guide. With the local server running and Playwright and Chromium installed, `node print-dream.cjs` regenerates the eight sheets of card fronts. The [family guide generator](packaging/family-guide.py) lists its Python dependencies.
