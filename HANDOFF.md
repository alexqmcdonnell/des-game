# Picking up Des of All Trades

Read this first. The [design bible](GAME-DESIGN.md) describes the experience, the [art bible](ART-BIBLE.md) shows what to preserve, and [lineup.md](lineup.md) is the current rulebook. Use `git status -sb` and `git log -5 --oneline` to see what changed since this note. Check the deployment for the relevant commit before saying a change is live.

## Where we left off

**Dining Des** was called Diner. The new name describes his activity and avoids confusion with a restaurant. The chosen three-line face keeps Gluten-Free Menu and two short lines of instructions so the menu and pointing hand remain visible. Use the old ID 9 for saves. Stolen Dining arrives at 0★. The old meal is discarded. A new hand play triggers the power again. Check all three steals in `online/engine.test.mjs` and the flight with `node qa/dining-steal.cjs`.

**[Playtest results](simulations/dining.md).** The 3★ base and two-neighbor cap are experiments only. The first makes Dining a near-automatic opener for the bots. The second trims long delays but rarely changes overall game length. Check the final gap in human games. The intended tension is the timing of the meal versus the cost of rebuilding. A player behind can also use those gaps to buy extra draws.

**Rules 13 · Dining and reprints.** The decision is *when and where to play Dining*. Wait for a bigger meal and you risk losing the right spot. Eat too late and you may break a valuable pair or leave gaps you can't refill. The old tap-to-eat action let players park Dining and defer that decision. It belongs only to saved games. The name **Gluten-Free Menu** matches the GF menu illustration. Reserve “Special” and the bolt for unblockable Special Attacks.

- Consume edge neighbors on a committed play, including a Disney extra play. No neighbors means no meal. Rearranging, gifting, recovering onto the board, gap filling and Final Optimization never trigger it. A card returned to hand can activate on a fresh play.
- **One teammate per spot.** Concert sees a Chef stack as one 2★ neighbor. Dining counts the physical cards he actually takes, including every Chef and any earlier meal. Lawn Care sheds its tucks. A three-Chef stack gives Dining +6★ but already scored 6★. The bonus on the card and the team's net gain are different numbers.
- The gallery, Explore, scoring, review fronts, booklet and Minuteman deck should agree. Keep the 90-card box on its approved 32.5 mm die. No new print order has been placed. Registration and corner cutting still need a physical proof on the next run.

**Last checks.** All 363 tests passed, including replay of old games and the same placement from both online seats. Chromium touch checks covered 320, 390 and 430 px widths with motion and reduced motion. In Explore, check that moving a fed Dining leaves his meal intact and Undo returns the right copies. The rebuilt print deck passed the 180-page preflight. Physical iPhone testing and a paper proof remain unverified.

**Previous work.** Play Again returns to the same friends lobby or solo setup. Players may finish reading results while the host prepares another deal. Resume is for unfinished games. Final Optimization previously stalled on the handoff to Ruby and showed oversized cards. When changing animations, test both keeping a team and replacing a card, then let the next AI act without refreshing.

## Decisions to carry forward

- **Human play sets the pace.** Solo is a way to test the multiplayer experience. Keep opponents' timing, card movement, Ready, scoring and tiebreaks comparable. Explore is a single-team scoring sandbox. It should answer “what if?” with placement, movement and undo.
- **Cards come first.** Keep the team positions and bottom hand steady. A proposed replacement stays under the player's finger until confirmed or cancelled. Let steals and knockouts register. Keep the small fan beside a rival's name so it never hides a card. Navy grounds the table, warm paper holds decisions and DJ turquoise calls attention to available actions.
- **Ticker = commentator. Play area = private coach.** Public actions and spectator reactions belong in the ticker. Reserve the serif instruction for a choice this player must make. A defense choice isn't a turn. Keep the ticker's single light sans line, upward exit and three-second chat priority. Avoid extra confirmations and repeated explanations.
- **Reward observation.** Two opening rounds let people build before anyone can attack. A team with fewer than two occupied spots cannot be challenged. Losing a Rally you started still costs you a card. Investor rewards watching hand sizes, so resolve one guess and its consequence before moving to the next rival.
- **Reward discovery.** Concert works naturally beside DJ or another Concert by looking left and right at the stars on the cards. Keep the copy short. Put rare interactions in the rules and tests. The final count is a shared, linear reveal. Leave deeper inspection and replay for results.

## What to check next time

1. Check the decision being changed against the examples above. Historical simulation reports, including LINEUP-MATRIX.md, describe earlier decks. Don't infer current powers from those tables.
2. For new rules, check [replay compatibility](GAME-DESIGN.md#replaying-older-deals). With Node 24 run `npm test`. Against a static server on 4180, `node qa/buffet.cjs` checks automatic Dining despite its old filename. Also run `node qa/explore.cjs` and `node qa/card-gallery.cjs`. Test real room flows locally with [the online checks](qa/README.md#online-tables).
3. After card changes, follow the [Minuteman steps](print/README.md). Check the updated card at phone and print size. Before shipping run `npm run build && npm run check:worker`. Follow [release verification](GAME-DESIGN.md#verify-and-ship).
4. Refresh this note when the direction changes. Record the decision, the player experience it protects, what it supersedes, the check that would catch a regression and any work left open. Keep release status in Git and Cloudflare.
