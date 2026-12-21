# Des of All Trades

<a href="https://desgame.ca/boxes.html"><img align="right" width="155" src="design/boxes/headliner/front.jpg" alt="DJ Des and five teammates on the Headliner cover"></a>

Des is a man of many talents. But what is the optimal combination of his skills?

DJ, diagnose, and defend your way to total Des optimization.

**2–6 players · 90 cards · 20 Deses**

[**Play vs friends**](https://desgame.ca/online.html) · [**Play vs AI**](https://desgame.ca/index.html) · [Print with Minuteman](#printing-with-minuteman) · [Review the family edition](https://desgame.ca/review.html) · [Browse the cards](https://desgame.ca/cards.html) · [Rotate the box](https://desgame.ca/boxes.html?box=headliner)

Put Jockey in the left column and he earns three stars. Place Ref beside him and he earns six. Find the best combination of six Deses before everyone fills their team.

<br clear="right">

## Final edition

Artwork, rules and card copy are final. Maintenance focuses on bug fixes and UI polish. See the [design system](DESIGN-SYSTEM.md) for interaction patterns and the [QA guide](qa/README.md) for regression checks.

[Session handoff](HANDOFF.md) · [Game design bible](GAME-DESIGN.md) · [Art bible](ART-BIBLE.md) · [Rules](lineup.md)

[90-card playtest dashboard · Rules 16](https://desgame.ca/playtest.html) · [Inside Rail experiment](https://desgame.ca/jockey.html) · [Simulation methods](simulations/dashboard.md)

## Current game

Tap a card in your hand for a closer look. On a phone, tap a different hand card to compare powers. Tap a highlighted spot directly, use **Play** first or drag the card straight onto your team from the close-up or your hand. Tap **×** to put it back. You can also hold a card to read it on a phone or hover with a mouse. When asked to choose a rival, tap anywhere on their team. When asked to pick a Des, tap a highlighted card.

The center bar shows whose turn it is and what just happened. Watch the cards fan out on each rival’s turn to help with Investor’s Due Diligence. Open **Menu → History** to catch up. The top-right menu keeps rules, sound and viewing options within reach.

**Offline AI on a phone** — Open [desgame.ca](https://desgame.ca/) while connected. On iPhone, use Safari → Share → Add to Home Screen, then open that icon while still online. Check the ☰ menu for **Offline ready** before disconnecting. Reopen from the same icon to play or resume. Friends and the web library require internet. If the browser clears site data, reconnect to download again. Existing solo saves expire after a week.

Choose **Play vs friends** or **Play vs AI**. For a solo game, select one to five AI opponents and tap **Begin**. The first deal opens six illustrated scenes covering the goal, placement, powers, attacks and Final Optimization. Swipe or tap Next. Choose **How to play** to replay them. Follow the highlighted cards to make a choice.

Open **Menu → Explore** to try a team of six. Dining eats two adjacent teammates when played, or one if only one is available. With three neighbors, select two to eat. Confirm the meal before it resolves. Feed Dining a pancake stack with one pick for +1★ per Chef. Moving Dining or Lawn Care discards the cards underneath. Drop Chef on Chef to stack pancakes, tuck cards under Lawn Care, or select Yoga and choose **Hold**. Drag a teammate back to the deck to return it. Hover or press and hold to read a card’s ability.

**Rally** keeps both players in one window. Pick a throw in secret. The first to win two points gets to steal a Des if there’s an eligible target.

**Everyone gets two safe turns.** Play any Des as usual, attack cards included. Their attacks and Investor’s Due Diligence don’t trigger in rounds one and two, even on a FastPass. DJ can rearrange your team. From round three, you can attack teams with at least two occupied spots.

**Expansion · 90 cards.** Santa, Concert, Yoga and Lawn Care join the deck. The [deck-size pass](simulations/expansion/README.md) explains the counts. [Artwork and audio notes](ART-NOTES.md). Saved solo games and online tables from the 72-card deck can't be resumed.

[Read the instruction booklet](https://desgame.ca/guide.html) · [Game rules](lineup.md) · [Multiplayer hosting](online/README.md#deploy-the-worker) · [Run with Node or Docker](online/SELF-HOSTING.md) · [Performance checks](qa/README.md#loading-and-hosting)

Both game modes can run from a single host with local art, sounds and fonts. The repository includes the room service, database migrations, web artwork, print originals and release scripts. It excludes live tables, credentials and private seat keys. The v32 playtest reports and tagged offline archives predate the new opening rule.

## Play with friends

The public lobby and solo game use the same 90-card deck. Pushes to main deploy the game to Cloudflare. Tables and saved seats from the previous host stay on that host.

Open the [public lobby](https://desgame.ca/) on your phone or computer. Each player just needs a browser and an internet connection. You can play from different networks without an account or download.

1. Choose **Host**, enter a nickname and tap **Create**.
2. Share the invite link or show the QR code to 1–5 friends. Anyone with the link or ten-character code can join before the deal.
3. The host can fill empty seats with **Add AI**. Check the names, then tap **Start game**.

Lost your connection? Reopen the invite in the same browser on the same device. [How to join, reconnect and play again](online/README.md)

## Family edition

[Swipe through the cards](https://desgame.ca/swipe.html) · [Two-column mobile grid](https://desgame.ca/swipe.html#grid) · [20 fronts PDF](design/lineup/review-20.pdf)

[**Open the complete set**](https://desgame.ca/review.html) · [Read the booklet](https://desgame.ca/guide.html) · [72-card playtest archive](https://desgame.ca/report.html) · [Historical report PDF](design/lineup/playtest-report.pdf)

Watch each rival’s cards fan out on their turn. Count the backs before they fold to plan an Investor steal.

Open **Menu → History** to see what happened while you waited. Results open on your team. Tap any standings row to view that team. The trophy stays with the winner. Open **Match replay** and tap a card to see how it scored on any turn. A resumed game keeps its original bot behaviour.

## Around the table

Start with the [instruction booklet](https://desgame.ca/guide.html). Keep the [full rules](lineup.md) handy for card powers and attack timing.

1. **[Setup](lineup.md#set-up-the-table)** · Shuffle all 90 cards. Deal three each and leave room for two rows of three per player.
2. **[Main gameplay](lineup.md#take-a-turn)** · Draw one at the start of each regular turn, or two if your hand is empty. Fill a gap. Stack extra Chefs for free on your turn. With six teammates, optimize by swapping two positions or playing a replacement from hand. A new card uses its power. You may also pass with a full team. Play Security normally or play him into any empty spot when attacked to block a sword Attack.
3. **[Final Optimization](lineup.md#final-optimization)** · When a turn ends with all teams full, each player can swap two teammates, replace one or keep their team, then [score the six spots](lineup.md#scoring).

To try a round on screen, choose a table size. Hover over a played card or tap it to read the power. Team totals stay hidden through Final Optimization. The final count reveals each team’s score.

## Printing with Minuteman

[**90 cards · PDF**](print/Des-Minuteman-90-Cards.pdf) · [**Tuck box · PDF**](print/Des-Minuteman-Tuck-Box.pdf) · [Finishing instructions](print/README.md)

Use the two files above at 100% scale. The 180 deck pages alternate fronts and matching backs. Trim to 2½ × 3½ inches and round the corners. For the box, **print page 1 only**. Page 2 is the cutting and scoring guide. Page 3 is the reference template.

The deck follows the current card gallery. Card changes regenerate the Minuteman PDF with the same trim, bleed and Lattice backs.

## Design and playtesting

These studies capture earlier decisions, including the 72-card game. Start with the [session handoff](HANDOFF.md) and [current rules](lineup.md) when resuming development.

- [Lead changes](simulations/swings.mjs) measures rival contact, upsets and comebacks over [72,000 games](simulations/swings.jsonl). The [round-by-round study](simulations/standings/README.md) follows early leaders and losing positions.
- [When to use Security](simulations/defender/README.md) compares blocking and letting each attack through on the same deal.
- [Rally testing](simulations/RALLY-COOLDOWN.md) explains why bots vary their challenges. [Target choice](simulations/targeting/README.md) compares three ways to pick a prize.
- [Testing two card changes](simulations/count-confirmation/README.md) compares the family deck with a more aggressive mix.

- [Deck comparison](NIGHT-DECK.md) covers 290,736 simulated games. Moving one copy from Investor to DJ cut the six-player reshuffle rate from 31.3% to 18.2% with mixed bots. Roughly 52% of turns still involved another player. See [seat order and repeated attacks](FAIR-START.md) and the [table diary](TABLE-DIARY.md).
- [Play notes](PLAYNOTES.md) walk through decisions at the table. [Attack simulations](ATTACKS.md) report results for v30. Bot results describe the strategies tested and may differ from family play.
- The [historical matchup guide](LINEUP-MATRIX.md) documents earlier combinations. See the [current 20 faces](design/lineup/review-20.pdf) for today’s powers.
- [Cards and scoring](lineup-cards.mjs), [turn rules](lineup.mjs) and [bot decisions](lineup-ai.mjs) drive the digital game. See [sound credits](sounds/CREDITS.md) for sources and licenses.

## Run and verify

See the [build instructions](packaging/README.md) to regenerate the physical game, offline edition and review ZIP.

Use Node.js 24 and `npm ci`, then run `npm test` and `npm run build && npm run check:worker`. For solo and gallery checks, run `python3 -m http.server 4180 --bind 127.0.0.1`. For local multiplayer, run `node online/local.mjs` on port 4193 and restart it after source edits. See the [browser playtests](qa/README.md) and [handoff](HANDOFF.md) for focused checks. To make a portable offline copy, run `python3 build-lineup.py ../Des-of-All-Trades.html`.

The [art notes](ART-NOTES.md) document the approved assets. Historical reports and archived exports are for reference.
