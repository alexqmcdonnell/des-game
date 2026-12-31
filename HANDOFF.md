# Picking up Des of All Trades

**Puzzles.** Enter from home or a friends lobby. The first visit uses a separate three-slide How to Play tour. Puzzles uses the same final-input.mjs, drag.mjs, final.mjs previews and final-review.mjs Coach replay as the match. In Puzzles the better move plays inline beneath Coach. The post-game replay still opens on tap. Keep those interactions shared. Deal six teammates in reading order and fan three hand cards after the tour and on each new puzzle. Skip the entrance for reduced motion. Keep, swap and replacement use the same final move enumeration and scoring as Coach Des. Reject deals and saved puzzles unless exactly one legal move scores highest. The current streak, best and pending puzzle are browser-local. A game starting closes the warmup and retains the pending puzzle. Run node --test practice.test.mjs and NODE_PATH set to the Playwright installation with node qa/practice.cjs.

**Testing only, rules 57.** New deals use the shared Riff Off moves and immediate Gamemaster option. Earlier deals retain their original choices. Check a mixed lobby for Riff Off chat, then play Gamemaster into slot six and test both replacement and keeping for Final Optimization. Captain is limited to one per team. See TESTING.md for comparison data.

**Expansion release gate.** Production still deals 90 cards under rules 28. Only promote the 100-card build after separate approval. Keep the original scoring tables for saved deals, room replays and historical leaderboard entries. Before release, check a rules 28 room and a saved solo game, a fresh 57 friends deal and a spectator. An older tab can finish its existing game and should refresh before the new deal. Verify the Updates link, artwork, sounds and cached offline restart with the production build. Run npm test, node online/build.cjs and node online/check-worker.mjs from a complete checkout. Keep the testing route separate.

**Pickle Rally.** Both human seats choose immediately. A private lock survives reload. Commit the pair in attacker / defender order for existing replays. Only the two players poll every 250 ms during a point. Test with NODE_PATH set to your Playwright installation and node qa/rally-pair.cjs. Unfinished legacy points complete normally.

**Invites.** Copy link uses the host name for message previews and keeps the room code in the fragment. From home, join an open lobby, invite an AI player or spectate a friends game. Already seated players can also invite instead of switching. Confirm switches and claim the new seat before releasing the original one. Verify host handoff with qa/join-lobby.cjs. Open the same lobby through Copy link or a saved seat. Keep pending invitations in the online popup until guests join. Test the guest and host flows with qa/online-list.cjs. Only an active solo results screen signals Joining soon. Run qa/invites.cjs and qa/spectate.cjs against local tables after changes to presence, lobby or results. Check the join button after a real final score and the roster during a deal.

**Game menu.** Keep one list with How to play as the only instructions entry. Pace belongs to solo games. Keep the game action last. Verify touch and keyboard dismissal with qa/table-menu.cjs.

**Main menu.** Open the 3D box gallery through About. Check the top-right menu with qa/menu-entrance.cjs.
**Christmas Spirit.** Only giver and recipient see the gift. Apply eventFor before rendering solo or online logs and spectator calls. New solo games use bot policy 3. Preserve old policies for deterministic saves and leaderboard checks. Verify with qa/santa.cjs and the server privacy test.
**Guest roster.** Show one status per guest. A pencil beside the local guest’s name indicates the editable seat. Check Waiting, Ready and Undo with `node qa/social-lobby.cjs`.

**Chat.** Use the same inset popup, Bitter heading and outside dismissal in game, in the lobby and after scoring. Ticker and history share viewer-relative wording. Check an attack against your own Bartender and the same play as a spectator.

**Lobby chat.** Keep the lobby visible around the popup, use Bitter for its heading and allow a tap outside to dismiss it while the keyboard is open. Verify with `node qa/chat.cjs`. Preserve the in-game and results chat layouts.

**Final edition · maintenance only**
**Social play.** Tap the ticker for a chronological mix of public calls and chat. Thinking states and private choices stay out. Lobby and results share a chat thread through Play Again. A fresh rematch clears it. Check with `node qa/chat.cjs` and `node qa/winner-room.cjs`. Confirming a swap or Remix that loses Lawn Care or Dining tucks requires a second confirmation. Test with `node qa/lawn-warning.cjs`.

**Rules 23 · Multipliers stack.** Reward the setup of surrounding one eligible teammate. Add personal bonuses first, then apply every qualifying Ref and vertical Captain independently. Recheck Ref–Pickle–Ref above Contractor–Ref–Yoga after a change. Pickle scores 24★, the team scores 29★ and three ×2 markers point inward. Rules 22 and earlier keep their original single double for deterministic replays.

**Contractor · Home Inspection.** Keep the opponent’s private hand in a horizontal scroll area. A swipe only browses. A tap lifts that exact card for review. Closing keeps the scroll position and only Take sends a move. Check a five-card hand with `node qa/attack-picker.cjs`.

**Rules 22 · Optimize your team.** Finishing early earns more chances to improve. Draw on every regular turn. With six teammates, swap two positions or play a replacement with its power. Only Final Optimization silences play powers and stops draws. Preserve the old draw and choice order for saves through v21.

Run `node simulations/optimize.mjs 1000` for matched seeds at two, four and six players. At six, mean turns rose from 52.1 to 53.7. In 1,000 new games the deck emptied 110 times, 102 games needed a discard reshuffle and two needed the scoring-only fallback. Every team finished full. Neither smaller format ran out. Watch six-player pacing in human games.

**Rules 21 · Deck mix.** Slot 47 changes from Dining to Skipper. Four Dining cards occupy 43–46 and six Skippers occupy 47–52. Rules 20 saves retain five of each.

**Rules 20 · Deck mix.** Slot 11 changes from Disney to Costco in both formats. Four Costco cards occupy 08–11 and three Disney cards occupy 12–14. Keep older deals on their original counts before shuffling, so replays and active rooms retain their hands. Check both counts and saved seeds when rebuilding.

The artwork, mechanics and card wording are approved. The [release baseline](https://github.com/alexqmcdonnell/des-game/tree/d43e8ba) includes the nighttime Security art and in-place results selection. Future work is bug fixes and UI polish. Keep existing saves and older game replays working. The [Minuteman PDFs](print/README.md) are the production masters. Run `sha256sum -c print/SHA256SUMS` from the root to verify both without rebuilding.

Use the [design system](DESIGN-SYSTEM.md) for UI decisions. Attack pickers now keep team selection local and expand the chosen six slots. Rally leaves the board still and offers a return control only after dismissal.

Read this first. The [design bible](GAME-DESIGN.md) describes the experience, the [art bible](ART-BIBLE.md) shows what to preserve, and [lineup.md](lineup.md) is the current rulebook. Use `git status -sb` and `git log -5 --oneline` to see what changed since this note. Check the deployment for the relevant commit before saying a change is live.

## Where we left off

**Rules 19 · FastPass.** Playing Disney from an otherwise empty hand still earns the draw. Do not offer the drawn card as an extra play. Voluntarily skipping an available play still forfeits its draw. Keep older games on their original rules.

**Rules 18 · Dining and the endgame.** Count occupied slots immediately after placement, before eating. At six, keep Dining at 2★ and skip the meal permanently for that play, including replacements and FastPass. Otherwise eat from up to two adjacent occupied slots. A stack of three Chefs uses one slot and gives +3★, leaving the other pick free. A team that fills later keeps existing meals. Use ordinary confirmation with a warning for skipped meals. Preserve earlier rules on resume and start rematches on the current rules.

The aim is to prevent late Dining from opening two holes while keeping the pancake combo. In 2,400 paired six-player bot deals, average turns before Final Optimization fell from 55.66 to 50.62. Games lasting more than ten rounds fell from 29.8% to 12.1%. Watch whether people still make time for pancakes. Verify the final slot, a full-team replacement, cancel and prior rules with `node qa/dining-choice.cjs`.

Hosted solo play installs a versioned offline copy. Keep the cache list limited to playable assets in `online/build.cjs` before the library gets added. The service worker in `online/solo-sw.js` leaves rooms and API requests on the network. Check a built release with `node qa/offline.cjs https://desgame.ca/` and verify a cold launch on iOS from the Home Screen after the menu says “Offline ready”.

How to play, step 2, opens with Jockey in the top-left slot for Inside Rail. Save DJ for a team with cards to rearrange. Check the landing with normal and reduced motion in `node qa/onboarding.cjs`.

How to play, step 3, shows two real power panels so players can find the instructions on a card. Keep both examples short and check the tilted crops at 320px with `node qa/onboarding.cjs`.

On step 4, center Skipper and Security together. Let the cards and existing explanation introduce attacks without a result pill.

**Weekly Mowing.** The joke is how much of your hand the lawn consumes. Each time you choose to mow, you give up a playable card. Keep that repeated decision and the face-down sacrifice visible. “Weekly” is the theme. The action stays optional once per turn. Each committed tuck starts the Lawn Care clip, including repeat mows and Explore. Online rivals receive a public sound cue without the sacrifice or slot. Check the real audio starts with `node qa/mowing.cjs`.

**Hand order and motion.** Grouping is visual. Keep the original hand indices for decisions, including DJ exchanges and duplicate removals. Check that new groups arrive on the right and existing groups stay put. Use 500 ms ease-in-out for layout changes, even when a prompt stays the same height. Test with `qa/cue-shift.cjs`, `qa/final-handoff.cjs` and `qa/ready.cjs` through the last turn, other seats, Ready and results. The ticker keeps its own rhythm.

**Final standings.** The highlight tracks the lineup on display, initially yours. Check the name, final move and total all switch teams in place without opening a dialog.

**Security Des · Fort Knox.** Formerly Defender, still role 5 with seven copies. The laser X makes the block readable at a glance. Keep the camera below the title and crossed arms above both Fort Knox paragraphs. Check those landmarks in print and in a six-player phone game. Security played from hand in any empty spot stops the current sword attack. The choice of spot determines who stays protected afterward. Test Skipper targeting top middle while Security lands bottom right. The target survives but remains exposed next time. Keep the sword and accent only on “attacked”.

**Dining and Chef · build a stack of pancakes, then feed it to Dining.** This is a deliberate combo. You spend turns building pancakes and give up two occupied spots to concentrate their value on Dining. Always distinguish the number of picks from the points earned. A stack uses ONE of the two adjacent picks. Every Chef in it goes under Dining and earns +1★. Three Chefs plus a single teammate use both picks, put four cards under Dining and make him worth 6★ before any double. Keep every layer in the preview, confirmation, scoring, discard and Undo. A former meal or lawn still falls off its host. Keep the rules 16 balance data because this preserves that exact scoring. Rules 17 clarify the wording and retain the save version used during the correction.

**Play of the Game belongs to the player who made the move.** Preserve the whole public table and the order of the hits. The camera starts at that player’s seat so a Skipper Takeout travels away from the viewer and a stolen card comes back toward them. Each score change includes lost or gained synergies. Keep the controls steady while the table moves. Check a six-seat Takeout at 320px, an Investor targeting several teams, and a Jockey swap with reduced motion. On the live board, the hand fan already identifies the draw, so show just the number beside it.

**Skipper buys time.** A player who is behind near the finish can deliberately knock a card out of a rival’s full team to earn another trip around the table. Keep that tactical choice available late. A player should see the exact full card, owner, spot and stack before committing the Takeout. Security can still stop it.

**Six-player pacing · decision.** Keep everyone’s team full at the finish and leave most players room for ordinary turns after reaching six. A cut-off when the first team fills would miss that goal. In 350 matched deals, an extra first-turn draw and play saved roughly one trip around the table and preserved full-team opportunities. Six bonus actions still cost time. A simultaneous scoring-only setup saved more turns but reduced those opportunities. The final edition keeps ordinary turns until every team is full.

**Who is playing.** Keep the owner’s name and face anchored at the top left of the play area. The teal turn pill needs only the words. Animate the face in place. On phones a decision that needs the full row takes priority. Opponents’ names stay left and their hand fans stay right so the art remains visible.

**Rules 16 · Inside Rail.** Jockey competes for the two left spots. That makes his racing theme matter and leaves the middle for Concert. Jockey starts at 1★, scores 3★ on the left and reaches 6★ with one double or 12★ with two. Hiker counts his 1★ base everywhere. Left +2 appeared on 38.6% of simulated winners, close to the old 38.8%. The +3 alternative reached 48.8%. Look for interesting choices when both left spots are taken. Saved games through rules 15 retain Photo Finish.

**Rules 15 · Lawn Care.** A player one spot short of finishing could keep feeding their only draw to Lawn Care. The deck eventually forced a finish, but the table could stall. Stop the action at four cards under each Lawn Care. The 1★ base plus 4★ can still become 10★ with Captain. Each team may mow only once per turn. Replays keep their original limits. During the round-three handoff, show a private acknowledgement over the rivals and let local bots wait until Got it. Preserve a silent experience when sound is off.

**[Playtest reports](simulations/dashboard.md).** Keep the current rules and the Jockey experiment separate. Inside Rail is live. Keep the historical comparison anchored to Photo Finish. Watch the Captain and Concert combination at a human table.

**Rules 14 · Dining and Lawn Care.** The 37★ screenshot was the turning point. A carried six-card meal under Captain scored 24★ by itself. Keep the excitement of setting up a big meal while making the spot matter. Dining starts at 2★, eats from up to two adjacent spots on play, earns 1★ per physical card eaten and loses the meal if moved. Moving a fed Dining under Captain gives 4★. Eating two singles and placing Captain across from him afterward gives 8★. Dining now qualifies for Concert.

- **Timing matters.** When a meal is available, confirm the placement and mandatory meal together, including Disney’s extra play. Use dining-preview.mjs in matches and Explore. Select one or two adjacent teammates automatically. With three, tap two to eat. Store the spared slot for replay compatibility. Cancel must never leave Dining in play without the meal. An isolated Dining remains at 2★. A move, gift, recovery directly onto the team, gap fill or Final Optimization never triggers a meal.
- **One teammate per spot.** Concert sees a Chef stack as one 2★ neighbor. Dining eats the whole stack, earning +3★ for three Chefs that previously scored 6★. Old meals and Lawn Care tucks go to discard when their host moves or is eaten. Only a bare 2★ Dining enters a thief’s hand. A fresh play can eat again.
- **Player trust.** A misplaced drop can decide a game. Confirm team placements, including empty spots and Doctor recoveries. Preview the loss before a swap or replacement. On full teams, drag straight to an eligible lawn to preview mowing. Replace… opens a separate confirmation. Run `node qa/full-lawn.cjs` for both paths. Keep the card faces concise and use the same movement footnote on Lawn Care. Use “Mow +1★” on its confirmation. In Explore, return discarded cards to the deck and restore the exact counts on Undo.
- **Saves.** Keep ID 9 and links to Diner. Dining describes the activity. Gluten-Free Menu matches the GF illustration. Reserve “Special” for Special Attacks. Preserve the uncapped 0★ version with traveling meals for rules 13 and optional Buffet for rules 12. Rematches start with current rules.
- **Design check.** See the [playtests](simulations/dining.md). Watch whether people hold Dining to clear weak neighbors or routinely play him alone. Track the final gap when someone could finish but eats instead. A chance to catch up has value, but so does a quick finish.
- **Print.** Match the gallery, Explore, scoring, booklet, review fronts and Minuteman deck. Keep the approved 32.5 mm box die. No new order has been placed. Registration and corner cutting still need a physical proof.

**Regression checks.** Test all three steals in `online/engine.test.mjs`, then check the flight with `node qa/dining-steal.cjs`. Verify a three-neighbor placement by tap and drag with `node qa/dining-choice.cjs`. Test movement warnings and the Mow action at phone widths. Physical iPhone testing and a paper proof remain unverified.

**Previous work.** Play Again returns to the same friends lobby or solo setup. Players may finish reading results while the host prepares another deal. Resume is for unfinished games. Final Optimization previously stalled on the handoff to Ruby and showed oversized cards. When changing animations, test both keeping a team and replacing a card, then let the next AI act without refreshing.

## Decisions to carry forward

- **Human play sets the pace.** Solo is a way to test the multiplayer experience. Keep opponents' timing, card movement, Ready, scoring and tiebreaks comparable. Explore is a single-team scoring sandbox. It should answer “what if?” with placement, movement and undo.
- **Cards come first.** Keep the team positions and bottom hand steady. A proposed replacement stays under the player's finger until confirmed or cancelled. Let steals and knockouts register. Keep the small fan beside a rival's name so it never hides a card. Navy grounds the table, warm paper holds decisions and DJ turquoise calls attention to available actions.
- **Ticker = commentator. Play area = private coach.** Public actions and spectator reactions belong in the ticker. Reserve the serif instruction for a choice this player must make. A defense choice isn't a turn. Keep the ticker's single light sans line, upward exit and five-second chat priority. The chat pill temporarily covers the private prompt so public calls stay visible. Check an incoming message and a turn change mid-draft on two phones with `node qa/chat.cjs`.
- **Reward observation.** Two opening rounds let people build before anyone can attack. A team with fewer than two occupied spots cannot be challenged. Losing a Rally you started still costs you a card. Investor rewards watching hand sizes, so resolve one guess and its consequence before moving to the next rival.
- **Reward discovery.** Concert works naturally beside DJ or another Concert by looking left and right at the stars on the cards. Keep the copy short. Put rare interactions in the rules and tests. The final count is a shared, linear reveal. Leave deeper inspection and replay for results.

## What to check next time

1. Check the decision being changed against the examples above. Historical simulation reports, including LINEUP-MATRIX.md, describe earlier decks. Don't infer current powers from those tables.
2. For bug fixes that affect saved games, check [replay compatibility](GAME-DESIGN.md#replaying-older-deals). With Node 24 run `npm test`. Against a static server on 4180, `node qa/buffet.cjs` checks mandatory Dining confirmation. Also run `node qa/explore.cjs` and `node qa/card-gallery.cjs`. Test real room flows locally with [the online checks](qa/README.md#online-tables).
3. Only rebuild the [Minuteman files](print/README.md) if an approved change affects print. Before shipping run `npm run build && npm run check:worker`. Follow [release verification](GAME-DESIGN.md#verify-and-ship).
4. Refresh this note when the direction changes. Record the decision, the player experience it protects, what it supersedes, the check that would catch a regression and any work left open. Keep release status in Git and Cloudflare.

### Final Optimization review

Coach Des appears only on results. Show the entire navy cap as he looks down to call a play, holding the sheet. The selected team already shows card scores, so skip the separate top scorer summary. Use bundled Inter across devices for consistent text metrics. The avatar has an open blue sky and a ring-free sheet. Keep the review focused on the ticker and verdict. Use “Perfect final move!” or “Better final move available!”. The football theme stays in the portrait. For a perfect move, draw a noninteractive white circled check in the same spot and size as the Play button. Only a better move makes the panel tappable. Keep the two featured replays only. At the end of the scroll, the full team must clear Play Again. Check both verdicts at phone size.

A finished seat gets its own pre-decision row, hand and actual score. The client checks that position once using the same ordered options as live play. Preserve this ordering for saves and keep private hands out of shared history. Run `node --test final-review.test.mjs` and, with the site served on port 4180, `node qa/final-review.cjs`. Browser fixtures use intercepted table requests.

Regular and final rallies share a scoreboard and point timing. Human vs bot throws resolve in one update, preserving the order of recorded moves. Keep the ordinary dismissal and spectator behavior. Check with `node qa/rally.cjs`, `node qa/rally-solo.cjs` and `node qa/showdown.cjs`.

**Leaderboard.** The hamburger opens the top five at /index.html?leaderboard. Des’s 32★ finish is a historical candidate. Four labeled AI examples fill vacancies until beaten. Human scores win ties with AI. Friends games write via migration 0008 when the room finishes. Solo submissions are replayed against the matching bot policy. Only the top five human finishes persist in des_leaders, without hands, moves or invite codes. Verify six-seat finishes, duplicate submissions, and the results banner before a release.

**Spectating.** Joining an active invite renders the ordinary game board, ticker and animations with the first team featured. Use the server’s publicView projection without private hands, prompts or chat. Phase announcements dismiss automatically. Run MOTION=1 node qa/spectate.cjs to test the count and rematch. Watching does not consume a turn or revision. The server seats active viewers in arrival order when Play Again reopens the lobby or a seat opens. Never evict an existing player. A seat is not guaranteed at six. Run `node qa/spectate.cjs` for late arrival, reload and rematch.
