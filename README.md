# Des of All Trades

<a href="https://desgame.ca/boxes.html"><img align="right" width="155" src="design/boxes/headliner/front.jpg" alt="DJ Des and five teammates on the Headliner cover"></a>

Des is a man of many talents. But what is the optimal combination of his skills?

DJ, diagnose, and defend your way to total Des optimization.

**2–6 players · 90 cards · 20 Deses**

[**Play vs friends**](https://desgame.ca/online.html) · [**Play vs AI**](https://desgame.ca/index.html) · [Review the family edition](https://desgame.ca/review.html) · [Browse the cards](https://desgame.ca/cards.html) · [Rotate the box](https://desgame.ca/boxes.html?box=headliner)

Give Jockey three adjacent cards and he earns three stars. Make one of them Ref and he earns six. Find the best combination of six Deses before everyone fills their team.

<br clear="right">

## Design references

[Game design bible](GAME-DESIGN.md) · [Art bible](ART-BIBLE.md) · [Rules](lineup.md)

## Current game

Tap a card in your hand for a closer look. On a phone, tap a different hand card to compare powers. Tap a highlighted spot directly, use **Play** first or drag the card straight onto your team from the close-up or your hand. Tap **×** to put it back. You can also hold a card to read it on a phone or hover with a mouse. When asked to choose a rival, tap anywhere on their team. When asked to pick a Des, tap a highlighted card.

The center bar shows whose turn it is and what just happened. Watch the cards fan out on each rival’s turn to help with Investor’s Audit. Open **Menu → History** to catch up. The top-right menu keeps rules, sound and viewing options within reach.

Choose **Play vs friends** or **Play vs AI**. For a solo game, select one to five AI opponents and tap **Begin**. The first deal opens five illustrated cards covering the goal, placement, powers, attacks and Final Optimization. Swipe or tap Next. Choose **How to play** to replay them. Follow the highlighted cards to make a choice.

**Rally** keeps both players in one window. Pick a throw in secret. The first to win two points gets to steal a Des if there’s an eligible target.

**Everyone gets two safe turns.** Play any Des as usual, attack cards included. Their attacks and Investor’s Audit don’t trigger in rounds one and two, even on a FastPass. DJ can rearrange your team. Attacks start in round three.

**Expansion · 90 cards.** Santa, Concert, Yoga and Lawn Care join the deck. The [deck-size pass](simulations/expansion/README.md) explains the counts. [Artwork and audio notes](ART-TODO.md). Saved solo games and online tables from the 72-card deck can't be resumed.

[Read the instruction booklet](design/lineup/instruction-booklet.pdf) · [Game rules](lineup.md) · [Multiplayer hosting](online/README.md#deploy-the-worker) · [Run with Node or Docker](online/SELF-HOSTING.md) · [Performance checks](qa/README.md#loading-and-hosting)

Both game modes can run from a single host with local art, sounds and fonts. The repository includes the room service, database migrations, web artwork, print originals and release scripts. It excludes live tables, credentials and private seat keys. The v32 playtest reports and tagged offline archives below predate the new opening rule.

## Play with friends

The public lobby and solo game use the same 90-card deck. Pushes to main deploy the game to Cloudflare. Tables and saved seats from the previous host stay on that host.

Open the [public lobby](https://desgame.ca/) on your phone or computer. Each player just needs a browser and an internet connection. You can play from different networks without an account or download.

1. Choose **Host**, enter a nickname and tap **Create**.
2. Share the invite link or show the QR code to 1–5 friends. Anyone with the link or ten-character code can join before the deal.
3. Check the names, then tap **Deal the cards**.

Lost your connection? Reopen the invite in the same browser on the same device. [How to join, reconnect and play again](online/README.md)

## Family edition

[Swipe through the cards](https://desgame.ca/swipe.html) · [Two-column mobile grid](https://desgame.ca/swipe.html#grid) · [20 fronts PDF](design/lineup/review-20.pdf)

[**Open the complete set**](https://desgame.ca/review.html) · [Read the booklet](https://desgame.ca/guide.html) · [Playtest report and puzzles](https://desgame.ca/report.html) · [Two-page report](design/lineup/playtest-report.pdf) · [Offline ZIP](https://github.com/alexqmcdonnell/des-game/archive/refs/tags/family-kit-v32.4.zip)

Watch each rival’s cards fan out on their turn. Count the backs before they fold to plan an Investor steal.

Open **Menu → History** to see what happened while you waited. After the count, open **Match replay** and tap a card to see how it scored on any turn. A resumed game keeps its original bot behaviour.

## Around the table

Start with the [instruction booklet](design/lineup/instruction-booklet.pdf). Keep the [full rules](lineup.md) handy for card powers and attack timing.

1. **[Setup](lineup.md#set-up-the-table)** · Shuffle all 90 cards. Deal three each and leave room for two rows of three per player.
2. **[Main gameplay](lineup.md#take-a-turn)** · Draw one unless your team is full and you hold at least two cards. Play a Des into a gap and use his power. Defender can be played anytime or kept to block attacks.
3. **[Final Optimization](lineup.md#final-optimization)** · When a turn ends with all teams full, each player can swap two teammates, replace one, stack a Chef or keep their team, then [score the six spots](lineup.md#scoring).

To try a round on screen, choose a table size. Hover over a played card or tap it to read the power. Scores stay hidden until the end by default. Turn on live scoring to see how each placement changes your team.

## Print a family copy

[**Original 72-card print book**](design/lineup/print-all.pdf) · [Compare card backs](https://desgame.ca/backs.html) · [All seven box designs](design/lineup/cover-book.pdf)

Headliner puts DJ Des up front with Chef, Pickle, Doctor, Contractor and Jockey. The deck uses the Lattice back. Turn the card back upside down and its sixteen role symbols line up again.

The [book](design/lineup/print-all.pdf) mixes page sizes. Pick the pages for your printer.

| Pages | Contents |
| --- | --- |
| 1–144 | One card per page with its matching reverse on the next page |
| 145 | Clean Headliner wrap on the PrintVie 72-card template |
| 146–147 | Foldable guide and scoring example. Print double-sided and flip on the long edge. |
| 148 | Scorepad |
| 149–164 | The same deck on eight double-sided US Letter sheets. Flip on the long edge. |


Use US Letter paper at **100% actual size**. Test one sheet before printing the full set.

| File | What to print |
| --- | --- |
| [Card fronts](design/lineup/cards.pdf) | One set of ten sheets, nine cards per sheet. Trim each to 2½ × 3½ inches. |
| [Matching backs](design/lineup/home-backs.pdf) | Use the same reversible Lattice design behind every sheet of fronts. For single-sided prints, use opaque sleeves. |
| [Instruction booklet](design/lineup/instruction-booklet.pdf) | [Print and fold](design/lineup/booklet-letter.pdf) on two landscape Letter sheets. Flip on the short edge. |
| [Scorepad](design/lineup/scorepad.pdf) | One sheet for up to four players, two for five or six. Bring a pencil. |

### For a print shop

Send the [90-card deck](design/lineup/deck-90.pdf) and [Headliner box](design/lineup/printvie-90.pdf) at actual size. Each of the 90 fronts is followed by the same Lattice back. The 300 ppi cards have square navy edges at 2½ × 3½ inches with no extra bleed. Ask the shop to confirm bleed requirements and round the corners after cutting.

The 19 × 13-inch PrintVie sheet includes box bleed for a 32.5 mm stack. Confirm the thickness of the chosen stock. Check the [position proof](design/lineup/printvie-90-proof.pdf) for the folds, thumb notch and front guide. Keep the proof out of the print run. The archived 72-card wraps fit a thinner stack.

## Design and playtesting

- [Lead changes](simulations/swings.mjs) measures rival contact, upsets and comebacks over [72,000 games](simulations/swings.jsonl). The [round-by-round study](simulations/standings/README.md) follows early leaders and losing positions.
- [When to use Defender](simulations/defender/README.md) compares blocking and letting each attack through on the same deal.
- [Rally testing](simulations/RALLY-COOLDOWN.md) explains why bots vary their challenges. [Target choice](simulations/targeting/README.md) compares three ways to pick a prize.
- [Testing two card changes](simulations/count-confirmation/README.md) compares the family deck with a more aggressive mix. The [optional sleeve sheet](design/lineup/test-pair.pdf) stays separate from the 72-card print book.

- [Deck comparison](NIGHT-DECK.md) covers 290,736 simulated games. Moving one copy from Investor to DJ cut the six-player reshuffle rate from 31.3% to 18.2% with mixed bots. Roughly 52% of turns still involved another player. See [seat order and repeated attacks](FAIR-START.md) and the [table diary](TABLE-DIARY.md).
- [Play notes](PLAYNOTES.md) walk through decisions at the table. [Attack simulations](ATTACKS.md) report results for v30. Bot results describe the strategies tested and may differ from family play.
- The [matchup guide](LINEUP-MATRIX.md) lists copy counts, scoring combinations, tradeoffs and worked examples. [All 20 faces](design/lineup/card-lineup.png) fit on one reference image.
- [Cards and scoring](lineup-cards.mjs), [turn rules](lineup.mjs) and [bot decisions](lineup-ai.mjs) drive the digital game. See [sound credits](sounds/CREDITS.md) for sources and licenses.

## Run and verify

See the [build instructions](packaging/README.md) to regenerate the physical game, offline edition and review ZIP.

From the repository root, run `python3 -m http.server 4173` and open [localhost:4173](http://localhost:4173/). The browser loads the modules directly. To make a portable offline copy, run `python3 build-lineup.py ../Des-of-All-Trades.html`.

With Node.js 22 or newer, run the rules and interface tests, then reproduce the seeded simulation at tables of two, four and six.

```sh
node --test lineup-scenarios.mjs *.test.mjs
node simulations/attack-check.mjs 2304
```

Run `node lineup-matrix.mjs` to regenerate the matchup guide. See the [browser playtests](qa/README.md) for drag, touch, keyboard, recovery and full-game checks.

For future card art, start with the [Des portrait references](artwork/canon/README.md) and [artwork instructions](ART-TODO.md).
