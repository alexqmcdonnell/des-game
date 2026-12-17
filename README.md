# Des Decisions • Game Night

[**Open the game shelf**](https://alexqmcdonnell.github.io/des-game/)

Eight card games share the same cast of Deses. Des of All Trades seats 2–6 players. The other games seat four. Pick a game to start with three cards against the bots. Read the short introduction and select **Start playing**. Each game has its own deck, so check **Rules** to see what a familiar face does this time.

## Des of All Trades · v29

Des is a man of many talents. But what is the most optimal combination of his skills?

DJ, diagnose, and defend your way to Des domination. Minutes to learn, a lifetime to optimize.

[Play with unlimited hands](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=29) · [Try a six-card hand limit](https://alexqmcdonnell.github.io/des-game/?game=lineup&limit=6&ui=29) · [Browse all 16 Deses](https://alexqmcdonnell.github.io/des-game/cards.html?ui=29.4) · [See all 16 faces together](design/lineup/card-lineup.png) · [Compare type specimens](https://alexqmcdonnell.github.io/des-game/type.html) · [Compare boxes and backs](https://alexqmcdonnell.github.io/des-game/packaging.html?ui=29) · [Read the family rules](lineup.md) · [Print the deck](design/lineup/cards.pdf) · [Print the scorepad](design/lineup/scorepad.pdf)

Choose [2](https://alexqmcdonnell.github.io/des-game/?game=lineup&players=2&ui=29), [4](https://alexqmcdonnell.github.io/des-game/?game=lineup&players=4&ui=29) or [6](https://alexqmcdonnell.github.io/des-game/?game=lineup&players=6&ui=29) players on the welcome screen. Three and five also work. Rematches rotate the starting player. See [earlier Chef count tests](CHEF-TEST.md) and [earlier Final swap tests](FINAL-SWAP.md).

Des of All Trades is designed for a physical table. Pick a spot using the stars and powers printed on the cards. The default **physical scoring** mode highlights legal moves and keeps totals hidden until the end. Switch to **live scoring** to see current totals and score changes as you play.

**Fan through the cards.** Doctor shows every discard, newest first. Contractor reveals the chosen hand. Dinner shows the full cast so you can ask for a name without seeing the rival’s cards. Swipe, drag, use the arrows or tap a portrait, then confirm on the button below the card. Closing the fan lets you check the table before choosing.

**Watch the final count.** After the last player decides, each team scores one spot at a time, with yours last. Listen for each Des, follow the highlighted neighbors and watch doubles land after additions. A Chef stack scores as one spot. Switch between 1× and 2×, mute, or skip to the standings. **Replay count** repeats the locked result. With reduced motion enabled, use Replay count to start it manually.

See the [v29 balance report](BALANCE-29.md) for the current rules. The earlier [v26 and v27 playtest report](PLAYTEST-26.md) compares the two finishes. In v26 you could swap two teammates or keep your layout. Starting with v27 you can also replace one teammate from your hand. Earlier tests cover the [72-card rebalance](BALANCE-PASS.md), [multipliers](MULTIPLIERS.md) and [all 16 Deses](ROLE-TESTS.md).

**Try both hand rules.** In the standard game you keep every extra card. In the trial, if the game continues after a regular turn, anyone over six chooses discards after all powers resolve. Even a rival who won a Rally may have to discard. Watch how this changes what Doctor can recover and how easy it is to track hands for Spreadsheet.

The live gallery uses the same card faces as the game. Bungee sets the names and stars. Bitter Bold sets the powers and regular Bitter sets the instructions. Pickle plays Rally and Skipper plays Takeout. Switch between **Cards**, **Hand** and **Board** to check readability at each size. Tap a card to see its power and copy count. Use the arrows to browse the deck.

## Pick a game

| Play online | What you're trying to do | Rules and bot results |
| --- | --- | --- |
| [Des of All Trades](https://alexqmcdonnell.github.io/des-game/?game=lineup&ui=29) | Draw one unless your team is full and you hold at least two cards. Fill two rows of three. With a full team, replace a teammate, stack a Chef or pass. When a turn ends with every team full, each player can swap two teammates, replace one from hand or keep their team. Then the highest score wins. | [Rules](lineup.md) · [Matchups](LINEUP-MATRIX.md) · [v29 tests](BALANCE-29.md) |
| [Des Club Deal](https://alexqmcdonnell.github.io/des-game/?game=deal) | Complete three different clubs by pairing teammates. Collect rent, protect your pairs and raid a rival’s loose cards. | [Club Deal](deal.md) |
| [Des Double Trouble](https://alexqmcdonnell.github.io/des-game/?game=match) | Empty your hand twice. Match a color or number on either pile, then decide whether to reverse a rally or end it. | [Double Trouble](match.md) |
| [Des Double Dare](https://alexqmcdonnell.github.io/des-game/?game=flip) | Bank the most points over four heats. Flip for a bonus duo, or stop before a repeat role wipes out your run. | [Double Dare](flip.md) |
| [Party Crash](https://alexqmcdonnell.github.io/des-game/?game=boom) | Bank applause while avoiding the cake. When someone reaches eight, finish the round. Highest score wins. | [Party Crash](boom.md) |
| [Secret Des](https://alexqmcdonnell.github.io/des-game/?game=secret) | Score three correct accusations. Combine private clues with public guesses. A rival who gets caught takes a new identity. | [Secret Des](secret.md) |
| [Des After Hours](https://alexqmcdonnell.github.io/des-game/?game=draft) | Pick one card in secret and pass two. Build the highest-scoring lineups over three rounds. Matching another player’s pick earns you both an Encore. | [After Hours](draft.md) |

**Bonus game · [Three Sevens](https://alexqmcdonnell.github.io/des-game/sevens.html)**

Bank **1 + 2 + 4**, **1 + 3 + 3** and **2 + 2 + 3** once each. Play a Des to join your team and use his power immediately. You may also use one Food card and one shared Trick. Rivals can target your live team, but banked cards stay safe.

[Three Sevens design bible and rules](DESIGN.md) · [Bot results](SEVEN-BALANCE.md) · [Print the 99-card deck](design/sevens/current.pdf)

## At the digital table

- **Check for a draw.** Shuffle all 72 cards once. Starting with the first player, deal one card at a time clockwise until everyone has three. At the start of each regular turn, draw one unless your team is full and you have at least two cards in hand. Even with a full team, draw one if you hold zero or one card. The opening player chooses from four cards. There’s no automatic draw at turn end. Playing Costco activates **Buy in Bulk** and draws two additional cards.
- In Des of All Trades, tap a Des and then a legal spot, or drag him into place. Fill empty spots first unless adding to a Chef stack. On a regular turn with all six spots filled, replace a teammate, add one Chef to a stack or choose **Pass**. If you have only Defenders, pass even with empty spots. Passing keeps your team and hand intact.
- **Disney’s FastPass.** Play one extra Des other than Defender from hand, resolve his power, then draw one card. Skip the extra play and you skip the draw. FastPass works once per turn, even if your second Des is another Disney.
- **DJ’s Remix.** You may trade any teammate, even DJ himself, for an unprotected rival teammate. Exchange their spots, keeping stacks intact. Neither card uses a play power. Whether you trade, skip or get blocked, rearrange your own team without a timer. Choose **Finish Remix** when you’re happy with the layout. With live scoring on, tap a score to check which bonuses are active.
- **Chef’s Pancake Stack.** Start with one Chef. On a later turn, use your play to add one more, even if you still have empty spots. Each stack scores 2 plus 2 per extra Chef. It counts as one neighbor with 2 printed stars. Hiker earns 2 per neighbor showing 0 or 1. Move a stack together, then separate the cards if they reach a hand or the discard pile.
- **Refill once.** If you need to draw from an empty deck, shuffle the discards once into a new draw pile and finish drawing. Also do this if the deck is empty at turn end and any team still has gaps. If all teams are full at turn end, go straight to Final swap.
- **If the deck is still empty** at turn end because there are no discards or you’ve used the refill, fill any gaps clockwise with any card, including Defender, one per turn. Skip full teams, play powers and stacking. Draw only if your hand is empty.
- **Final swap.** When a turn ends with every team full, go clockwise once, starting to the left of the player whose turn just ended. Swap two of your teammates, replace one with a card other than Defender from your hand, or keep your team. Move stacks intact when swapping. If replacing, discard the entire outgoing spot. No stacking, draws or play powers. Score after everyone decides.
- **Score each spot in any order.** Add its neighbor or stack bonus to its printed stars. Double that subtotal last, at most once. Always check neighbors by their printed stars. Sum the six spot scores. In the [worked example](lineup.md#scorepad-example), all 720 scoring orders give 20.
- **Dinner’s Gluten-free Menu.** Ask a rival who has cards in hand for one Des by name. A block ends the request. If they don’t block, they must give you one copy if they have it or a card of their choice if they don’t.
- **Spreadsheet’s Audit.** Guess each rival’s hand size, then reveal all counts together. Resolve correct guesses in order. For each hit, choose one Des from that rival’s team to take into your hand. Skip empty teams. Each rival with an open spot can block separately. A miss only protects that rival.
- **Play powers trigger when you play a Des on your own team during a regular turn, including FastPass.** Bartender’s gifts score normally. A gifted Disney gives no extra play or draw. A gifted Defender protects his new neighbors. Moving a teammate with DJ or taking a card into hand never triggers a play power.
- **Protect teammates.** Defender joins your team when he blocks, arrives as a gift or comes through a trade. While on the team, he keeps rivals from targeting teammates directly above, below, left or right. Defenders themselves are always fair targets, even beside each other.
- **Block from hand.** During regular play, Defender is a reaction only. Place him in any empty spot to stop an attack on your hand or team. A full team cannot block. Block Contractor before showing your hand, Dinner before answering and Pickle before the first throw. For DJ, block after both teammates are named. For Skipper and each Audit theft, block when the target is named. For Bartender, choose the target first, then show the replacement. The rival can block before either card moves. Defender stays on the team with zero printed stars. Each new block needs another Defender from hand.
- After you play, follow the card to its destination. Short sounds mark draws, plays, passes and blocks. Live scoring also calls attention to score changes. The **Sound** button saves your preference on this device. Open **Rules** and expand **Card guide** to read any of the 16 Deses.
- Hover over a card or tap it to read it. Choose a highlighted hand card to see the available plays. Other choices appear below the turn prompt.
- When asked to discard, select a card and confirm. Close the confirmation to reconsider. A discarded card leaves your hand without using its power.
- Watch the reveal to see the card and its effect. Tap to skip ahead. Read the game feed for the bots’ intentions and open **Log** to review moves. Des of All Trades runs locally. Its [bot code](lineup-ai.mjs) chooses a move, then builds a line from the game situation and the chosen action. There are no language model calls.
- Under **Pace**, choose **Learn** for more reading time or **Fast** for quicker turns. **Step** waits for you to advance each bot decision and dismiss each reveal.
- Choose **Games** to return to the shelf or **Restart** for a fresh deal.

## Play at a physical table

**For a print shop**, use the [72-card deck](design/lineup/deck-72.pdf). Each odd page is a front, followed by its matching Double Take back. All 144 pages are 2½ × 3½ inches at trim, with no added bleed. The [PrintVie box artwork](design/lineup/printvie-72.pdf) uses the vendor’s original 19 × 13-inch sheet for a 26.5 mm stack. Keep it at 100% scale. Use the [separate proof](design/lineup/printvie-proof.pdf) to review the traced cut, fold and bleed lines. Leave the proof out of the print job.

Print **one copy** of the eight-page [Des of All Trades deck](design/lineup/cards.pdf) at 100% on US Letter. The [72-card list](LINEUP-MATRIX.md#card-key) ranges from two Spreadsheets to eight Chefs. The 4 × 4 [gallery](cards.html) and contact sheet show one example of each of the 16 designs.

Trim each card to **2½ × 3½ inches**. Use opaque sleeves for single-sided prints or print the same [back](design/lineup/backs.pdf) behind every page. [Print the scorepad](design/lineup/scorepad.pdf) and bring a pencil. Leave space for two rows of three per player. Follow the [setup instructions](lineup.md#set-up-the-table) to deal three cards each from one shuffled deck. The rest form a shared draw pile. For two through six players, that leaves 66, 63, 60, 57 or 54 cards respectively. Print a second scorepad for five or six players.

Each game’s report above lists its setup and deck requirements. The [printable Three Sevens deck](design/sevens/current.pdf) uses 11 US Letter sheets. Print at actual size and check that each card trims to **2½ × 3½ inches**. Des After Hours uses just the 72 numbered cards on pages 1–8 with [different scoring](draft.md). Other games have their own card lists.

## Run locally

From the repository root, serve the files over HTTP and open [localhost:4173](http://localhost:4173/).

```sh
python3 -m http.server 4173
```

The browser loads JavaScript modules directly. No build step is required. GitHub Pages serves the root of the `gh-pages` branch.

## Reproduce the simulations

Run any of these commands from the repository root with Node.js. The current v29 rules use one shuffled deck, a draw when you start a regular turn with an empty spot or fewer than two cards in hand, and a Final swap before scoring. With reaction-only Defender, only eight of 2,880 timing simulations needed the scoring-only finish. All eight were at six seats. The [v23 playtests](LINEUP-BALANCE.md) used a turn-end draw. The reports linked above describe the matchups, scoring and tradeoffs. The tests use seeded deals to compare bot policies and check rules. A strong result against these particular bots doesn’t predict how a person will play.

```sh
node --test lineup-scenarios.mjs
node lineup-test.mjs 192
node lineup-size.mjs 576 2,4,6 unlimited mixed
node lineup-size.mjs 3456 2 unlimited balanced
node lineup-limit.mjs 768
node simulations/duration.mjs current 576 2,3,4,5,6
node lineup-audit.mjs 960
node lineup-matrix.mjs
node deal-test.mjs 5008
node match-test.mjs 5000
node flip-test.mjs 5000
node boom-test.mjs
node secret-test.mjs
node draft-test.mjs 6000
node seven-test.mjs 12000
```

The hand-limit comparison plays each of 768 seeded deals twice with the same bot policy, once with unlimited hands and once with the six-card limit. Compare the number of turns, discards and Audit thefts.

In [After Hours](draft.md), watch whether players give up points to keep a useful card away from their neighbor. In [Three Sevens](SEVEN-BALANCE.md), the last seat won more often than the first. Try switching seats between games.

Build either standalone version from the repository root. The second command enables the six-card hand limit.

```sh
python3 build-lineup.py ../Des-of-All-Trades.html
python3 build-lineup.py ../Des-of-All-Trades-Six.html --six
```

Open [the local card gallery](http://localhost:4173/cards.html) to review card faces without starting a match. Run `python3 build-gallery.py` to export the standalone gallery and 4 × 4 contact sheet.

Run `python3 bundle.py` to create one self-contained HTML file in the parent folder. All eight games run offline.

To regenerate the full eight-page Des of All Trades deck with Node.js 22+, Playwright and Chromium installed, run `node print-dream.cjs` with the local server running on port 4173. Set `CHROMIUM_PATH` to use a system Chromium binary. The [source illustrations](artwork/tall/) are packed as WebP textures by `sh dream/export.sh` with ImageMagick. The browser sets the live type and 5∶7 frame.

## Repository guide

- [arcade.mjs](arcade.mjs) and [arcade.css](arcade.css) power the shelf and shared table. Each variant has its own rules, bot policies and player view. Des of All Trades separates [cards and scoring](lineup-cards.mjs) from its [bots](lineup-ai.mjs).
- [intro.mjs](intro.mjs) shows the opening instructions. [reveal.mjs](reveal.mjs) shows played cards and their effects.
- Three Sevens has a separate [table](table.mjs), [card list](roles.mjs), [rules engine](seven-engine.mjs) and [bot policies](seven-ai.mjs).
- [Artwork](artwork/), [rendered faces](faces/) and [the print generator](faces.py) support physical prototyping. [Earlier Three Sevens proposals](design/sevens/) are retained for comparison.

### Packaging and printing

The current pairing is **01 Premiere** with **01 Six Stars**. [View the box proof](design/lineup/printvie-proof.pdf) or use the [clean box artwork](design/lineup/printvie-72.pdf) and the [72-card alternating deck](design/lineup/deck-72.pdf). Bungee sets the box titles, Bitter sets the rear text and Bitter Bold sets the player and card counts. The box exporter needs fontTools and Brotli to embed the same fonts as the digital cards.

[Compare the ensemble covers](https://alexqmcdonnell.github.io/des-game/packaging.html?ui=29). Try 11 illustrations, three reversible backs and 16 alternate names alongside the working title, Des of All Trades. The [earlier packaging gallery](packaging-archive.html) and [type specimens](type.html) remain available for comparison.

For home printing, use the earlier gallery’s designs. The [box templates](design/lineup/boxes.pdf) and [card backs](design/lineup/backs.pdf) use matching page numbers. For a double-sided deck, print one chosen back page eight times, once behind each sheet of Deses. Print a single test sheet first to check alignment. Print one box page at 100%. Check the thickness of your stack of 72 unsleeved cards before cutting the box.

Play on desktop with hover, touch and hold to read on a phone, or tap a played Des. With live scoring on, the small board face shows the current score. The enlarged card shows its printed value. During Remix the board shows printed stars only until you lock the layout. The interactive example in Rules explains the distinction.

### Export the physical playtest pack

Run the gallery and print builds above. Copy the deck and scorepad PDFs from `design/lineup/` to the parent folder using the filenames listed in `extras` in [the export script](export-cards.cjs). With the same local server running, use `node export-cards.cjs --url http://localhost:4173/cards.html`. It packages the deck, scorepad, offline card gallery, contact sheet and the individual 750 × 1050 PNGs, including a card back. The safe area is ⅛ inch inside the trim on every edge.

For the ensemble editions, start a server on port 4175 with `python3 -m http.server 4175`. From another terminal in the repository root, run the following commands.

```sh
node export-cards.cjs --url http://localhost:4175/cards.html --png-only --dir ../output/posters
node packaging/poster-export.cjs
python3 packaging/poster-print.py
```

The default output folder is `../output/posters/`. Each edition includes a cover, a poker-size back, a PrintVie box file and a separate proof with guides. Send only the clean box file for production. The export uses the default title. The comparison page lets you preview alternatives.

For the archived designs, with the server on port 4175, run `node packaging/tuck.cjs`, `node packaging/backs.cjs` and `node packaging/sheet.cjs` to regenerate the packaging assets before running `node export-cards.cjs`. Set `CHROMIUM_PATH` for a custom Chromium install.

For the print shop files, run `node export-cards.cjs --png-only`, then `python3 packaging/print-deck.py` and `python3 packaging/printvie.py`. For custom input and output folders, use `python3 packaging/printvie.py --cards path/to/Cards --output path/to/folder`. The scripts use Pillow, ReportLab, pypdf and PyMuPDF. The deck goes to `design/lineup/deck-72.pdf`. The box and its proof go to `../output/pdf/`.

### Portrait framing

Keep the whole head and hat visible below the title and inside the print border. Check each portrait in the gallery, on the player’s board and on a rival’s board. Keep signature props visible above the ability panel. Use the five soft drinks for Bartender and the wide warehouse shot with the whole cart for Costco.

### Audio

Each role has its own [licensed sound](sounds/CREDITS.md). Open a card in the gallery and choose **Listen** to preview it. Public plays and blocks use the full cue. During the final count, each card plays a short excerpt as its stars are counted. Steals, gifts and discards have separate table cues. Use the speaker in the header to mute everything. The offline versions include the audio.
