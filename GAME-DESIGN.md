# Des of All Trades · Game design bible

**Build the best team of six.** A satisfying turn starts with noticing a possible combination, lifting a card and seeing exactly where it will land. Protect that sequence. A player returning after a distraction should recognize whose turn it is, what changed and what they can touch.

| Replace or pass | Read and place | Choose a rival card |
| --- | --- | --- |
| ![Full team with a quiet Pass action](design/mobile/replace.jpg) | ![Lifted card and rules, six live destinations, hand below](design/mobile/read.jpg) | ![Rivals expand in position, keeping your team below](design/mobile/target.jpg) |

These are 390 × 844 browser captures with sample players. Use them as visual references alongside the behavior checks below. [Illustration and packaging standards](ART-BIBLE.md) cover the face, art and print files.

## The game players are learning

- **2–6 players, 90 cards, 20 roles.** Deal three each. Draw one at the start of a regular turn unless your team is full and you already have two or more cards. Fill a spot or stack a Chef. A full team can replace or pass. Holding only Defenders also permits a pass.
- **Read the grid.** Two rows of three in stable row-major order. Neighbors share an edge. A Captain helps the opposite row in the same column. A Defender protects neighbors. Preserve those relationships through inspection, motion and scoring.
- **Opening.** Attacks (sword) and Special Attacks (lightning bolt) both unlock in round 3. Either card can be played for its stars earlier. Defender blocks only sword Attacks. Investor’s Due Diligence also bypasses Defender protection. Starting with rules 9, only teams with two or more occupied spots can be attacked. Dim smaller teams in the picker. A Rally prize is still collected if the challenger loses with only Pickle. On the placement confirmation, warn that a skipped attack will never trigger from that play. Keep DJ’s rearrangement available. Show one announcement when attacks go live in round three. DJ can rearrange from the start.
- **Finish.** Check for full teams after the whole turn resolves. In Final Optimization each player can swap two teammates, replace one from hand, stack a Chef or keep. Keeping earns each Yoga +3★. Resolve placement bonuses before doubling. Score once at the end. Show just the winner in the results header. Show each card’s final stars on a common baseline. Center small bonus markers on the seams between cards, pointing toward the recipient. Use a two-way marker for equal mutual bonuses, show each double once and keep personal bonuses on their own card. Place replay controls below the standings. Pin Play Again to the bottom of the viewport with safe-area clearance and room to scroll the last controls above it.

Use [lineup.md](lineup.md) for the complete rules, including deck exhaustion and unusual interactions. [lineup-cards.mjs](lineup-cards.mjs) owns card copy, deck counts and score math. [lineup.mjs](lineup.mjs) owns legal choices and transitions. [online/engine.mjs](online/engine.mjs) owns seat views. A client displays authorized options and sends a choice. Never infer permission from a visible card or alter game state to simplify a screen. Test older saves under their original rules.

## Start with the phone

Spend about 90% of design and review time on mobile. Start at 390 × 844 with five rivals. Prove the same interaction at 320 × 568, 375 × 600 and 667, 430 × 932 and 460 × 710. Then turn the phone sideways and check desktop.

1. **Orient.** Center the round in the header on one white line. Show “Round 1 · No attacks” and “Round 2 · No attacks” during the opening. From round 3 until Final Optimization, show only “Round 3”, “Round 4” and so on. Announce the unlock separately once. Keep the menu on the right. Highlight the active seat with a tint and dot. Never use colored edge brackets or uneven inset strokes. Keep every rival's name, slot pattern and printed stars visible. With five rivals, use three above and two centered below in portrait.
2. **Tell one story.** The ticker is the commentator. The play area is a private coach for your decisions, warnings and confirmations. Announce Skipper knockouts, attacks unlocking and deck exhaustion in the ticker. Keep the collision itself on the board. The [center bar](design/mobile/narrator.jpg) separates the rivals from your play area. Keep one padded line at a stable 40–46 px height. Use “Miles took a card from you” as the reference. Lead with the player, say what changed in plain language and tag each person with their face. Roll the latest public play up from below in 205 ms, then settle on “Your turn!” on a compact turquoise label or “Alex is thinking…” in white. Both use the same 1.6-second shimmer. Move the blue background with its label so adjacent events keep their contrast. For a reply, name the attack, request or challenge on the responder’s screen. During a defense decision, show the responder’s thinking face and name with a shield on other screens. Keep the turn marker on the attacker. Never reveal options, unplayed cards or a pass in the log. Replace instantly and suppress motion for reduced motion. The paper area holds your cards and decisions. Keep the deck and discard off the board. Only Doctor opens discarded cards during recovery. History lives in the game menu.
   In both modes the white speech bubble sits at the right edge of the ticker. Compose a short message in place. Show the sender’s face, name and message for three seconds, then slide it up as the next call rises from below. Use the same motion on tap to dismiss. Restore the call instantly with reduced motion. Give chat priority across redraws. Catch up on public actions in order, then return to the live decision. Keep chat out of History, scoring, replays and the game revision. Solo messages stay on this device.
3. **Spend space where the decision is.** Collapse the unused hand row. Expand the hand for a gift and the rivals for an individual card choice. Keep empty rival formations compact before the first play. In portrait, keep the hand centered in the bottom row below the team, even with one or two cards, during turn handoffs and when browser controls change the height. Keep legal destinations stationary during selection.
4. **Keep the hand within reach.** Fan directly over the play surface. Use the cards’ own shadows for depth and leave the hand container transparent. Keep each card's name, printed value and a distinct tap area exposed. Let long hands scroll locally. Show the chosen rival’s cards in Home Inspection as a single horizontal fan with tap to select and a separate Take button. Pin the live mobile table to the viewport so swipes cannot scroll or bounce the page. Keep pinch zoom and scrolling inside dialogs available. Results and the booklet may scroll.
5. **Expand on desktop.** Let the same hand, team and actions sit alongside one another. Preserve mouse hover, visible keyboard focus, tap and drag. Keep all outcomes reachable without dragging. Desktop hover uses space outside the formations. Use a compact rule panel if a full face would cover a team. Its title and star number share a 14 or 16 px scale for every role.

## What a player can know

- Announce Final Optimization once as the last regular play lands, with a short fan of cards and a shared sound. Use “Last chance to make a change.” under the phase title until the player starts selecting.
- After Final Optimization show **Ready for results?** in both modes. Keep teams visible. Show Waiting or a turquoise check and Ready with each rival’s name. Keep only your own check-in in the play area. AI seats respond individually. Start the count in the same clockwise order only after the last vote. Keep the reveal and replay moving, including after a card tap. Center the player and running total above the cards. Keep the point changes on the cards, without extra controls, progress bars or a second score below. Keep explanations available to screen readers. Reduced motion takes the same votes and skips the count animation. Size the final lineup against the small viewport so scrolling the results never resizes the cards as browser controls hide.
- **Rally.** Use the same three icon-only buttons for both rallies. Keep accessible names for the controls and throws. Show the stakes, lock confirmation or result in a single line under the title so the controls stay still. When two other players Rally, show them only in the ticker. Keep the challenger on the left, reveal the throws together with the score and crown the winner. Leave the viewer’s team and hand in place.
- **One last rally** follows the completed count if leaders tie. Show the tied stars, two win markers per side and the three familiar throws. Reveal both signs together. Replay draws. With more than two leaders, pair the first two in turn order and send the winner to the back of the line. Continue until one player remains. Only the trophy and first place change. Preserve the star totals. Replaying the count never repeats the tiebreaker.
- **Play of the Game** sits just below the standings. Score a single action and its power using the change in the actor’s team total plus net rival losses, including effects on neighbors. On equal swings prefer conflict, then other multiplayer plays, then the later action. Show each changed lineup in slow motion with its old and new totals. Use only public board positions. Reduced motion cuts between positions.
- Announce committed actions. Keep AI plans, explanations, private passes and unrevealed cards out of the narrator, History and replays. Keep full-screen card reveals brief, with the action above the artwork and no helper line below it. Use the same visible sequence in solo and multiplayer. Normal pace gives a bot about 3–4 seconds to select and place a card, with shorter reactions and longer strategic choices. Keep timing independent of hidden cards and saved decisions. Fast is available for testing.
- During a rival’s turn, fan countable backs beside their name in the existing header row. Keep every card and star unobstructed and every slot in place. Let taps pass through. Fold away at the handoff and clear all fans immediately for Investor’s guess. Observing the fan is part of the game. Never leave a persistent hand count.
- Keep each player’s unique silhouette, eyes and mouth from the lobby through the seats, narration and results. In the ticker, only the current decision maker glances, blinks and tilts. Respect reduced motion. Give AI players icons from the same set. A tap in the lobby immediately cycles to a face whose silhouette, eyes and mouth are each unused by any other player. The server resolves competing picks and everyone sees the change. Seat rotation and reloading a game must preserve identity.

## First impression

Play the entrance once per browser. Open the first visit on five moving rows of unlettered art. The cards part from the center, the six-person Headliner cover rises, then the title lands and the actions enter. Aim for about 1.2 seconds of motion. Use the actual menu elements. Keep the hero visible above two equally sized play modes. Center the plain How to play link below them. Play vs AI opens a setup screen with 1–5 opponents, Begin and Back. Keep the hero still between these screens. Explore, Cards, 3D boxes and Instruction booklet live in the top-right menu.

Show the printed star values on all six cards in the first How to Play scene. In the second, deal three and move one into the team. With reduced motion show the settled two-card hand and one teammate. Keep the powers caption to “Powers activate when the card is played.” The last two scenes introduce Final Optimization and show a swap. Recalculate the points and connection markers using the results screen’s scoring code.

Keep Home, AI setup, Host, Join and the lobby on one page. Change the controls beneath the same cover and art wall. Keep the cover height steady from Home through Host and Join. Keep How to play and Play vs AI on Home. Preserve the player’s name between Host and Join. Back closes the active panel. When a player taps through faces and immediately deals, acknowledge the last face before starting. Keep the invitation URL usable in a new browser and restore the same seat on reload. On a shallow phone cover, set the title beside the cast so every face stays visible.

Explore is a private six-slot scoring table. Tap or drag from the deck to place a card, swap teammates, replace a card or undo. Use the same scoring rules and bonus arrows as results. Drop a Chef onto a Chef to combine stacks. Drop a deck card on Lawn Care to tuck it. Moving Lawn Care sheds its tucks. Toggle Hold on Yoga to test the whole team’s no-change bonus. Drag a teammate back to the deck to return the whole stack. Cancel a drag outside the team and deck. Undo restores the cards and their exact copy counts. Hover or hold for the full card and ability in Explore and during scoring. Use Bungee for card labels and stars at every size. Never trigger play powers or change an active or saved game.

Keep the card gallery simple. Show all 20 faces alphabetically beneath the title and count. Use the same order for gallery swipes, thumbnails and Diner’s card picker. Keep print order, discards and private hands in their original order. Tapping a card opens its full artwork, rules and swipe controls. Use light grid portraits and preserve full-resolution art for inspection and print.

Tap or press a key to settle immediately. A returning player with a saved game, an invite link or reduced motion should get straight to the controls. Keep the lobby’s slow drift separate from the entrance. Check [intro.mjs](intro.mjs) and [welcome.css](welcome.css) together.

## Interaction contract

| Moment | What changes | What stays clear |
| --- | --- | --- |
| Inspect | Tap a hand card to lift it. On a phone, tap another to compare. Hold or hover for temporary detail. | Original hand order, the gap left behind, legible power and legal spots. Closing costs nothing. |
| Place | Tap a legal spot directly from the reader, tap Play then a spot, or drag from hand or reader. | Each route chooses the same card and slot. Show the proposed card in its destination until confirmation. Hide the hand copy. Keep Cancel and the confirming action together on one row with 44 px touch targets on phones. Cancel restores the original order and team. |
| Doctor | Recover to hand or an empty spot. A full team can swap out any teammate. | Preview the incoming card and confirm before discarding the outgoing teammate and any stack or tucks. No play power or stacking on recovery. |
| Due Diligence | Each tap changes the guess by one. Confirm one guess per rival. | Show the guesser the actual count and hit or miss immediately. Everyone else watches the ticker only. Use a teal lightning bolt for Due Diligence and shimmer “Alex is calculating…” during a guess. On a hit, choose and take a teammate before the next guess. Skip teams below the minimum. Only completed counts are public. Preserve the batch order for saves through rules 7. |
| Defend | Pin “Miles attacks with Remix” or the matching attack to the defender’s ticker until they answer. Show the threatened card and what allowing the attack will cost. | Lift the first Defender in the fan and use the same optional-action orbit as Mow and Yoga. Highlight empty spots. Preview Defender in the selected spot until Block or Cancel. Tapping another empty spot moves the preview. Once a block succeeds, lift the card with a shield and **DEFENDED** alone. Land it in the chosen spot. Keep names in the ticker and locks clear of stars. |
| Remix | Lift and tilt the first teammate. Move the pair together. **Confirm** locks in the arrangement. For the optional attack, first lift an exposed rival teammate, then select the hand card to give. | The second step is an attack. Show both identities and use **Confirm** for the exchange. Allow changing either card. Preserve the original choice order when resuming games from rules 6 and earlier. |
| Careful Growth | Tap **Mow?** and tap or drag a hand card under Lawn Care. Preview it face down with the new count. Confirm the sacrifice or cancel. Direct drops also work unless the same drop would replace Lawn Care on a full team. | Once per turn, before or after play. Each tuck is +1★ regardless of face. Moving Lawn Care discards its tucks. Warn when selecting a grown Lawn Care. Show the exact lost bonus before confirming a swap, Remix or replacement, including in Final Optimization. Cancel keeps the stack. |
| Rival choice | When choosing a team, keep the normal grid fixed. Outline each eligible seat in teal and treat it as one target. Enable individual cards only for a card choice. Dim and disable unrelated cards. Raise the selected target. | Keep teams recognizable. For Contractor, reveal only the authorized hand and remove those faces after selection. Keep private choices out of history and spectator views. |
| Final Optimization | Preview the exchange, replacement or stack where it lands. Offer Keep and mark Yoga with “+3★ if no change”. | Keep a path back before committing. Preserve team order for the final totals, score explanation and replay. |

**Copy test.** Read just the heading and the visible choices. “Replace a teammate” alongside “Pass” tells the whole story. Add a line only if it identifies a target, a cost or an exception that changes the choice. Use “game” in the lobby. Use “Final Optimization” everywhere players see the last phase.

## Visual and motion standards

- [ui.css](ui.css) owns controls. The instruction answers “What do I do?” in bold Bitter at 17–22 px. The ticker answers “What’s happening?” in regular system sans at 14–16 px. Keep a single line and weight 400 throughout, including names, thinking, incoming attacks and Your turn. Show white text directly against the navy table. Reserve the turquoise label with dark ink for “Your turn!” A response to an attack or a passing event does not count as a turn. Keep names, counts, results, labels and controls in system sans. Printed card rules keep their own type. Reserve Bungee for display lettering, card titles and stars. Use the supplied SVG icons.
- Use navy **#0b1d36** for the table and ink, warm ivory **#fffaf1** for paper and DJ shirt turquoise **#20e1d2** for the next action. Put navy lettering and icons on turquoise. Play vs friends leads in turquoise, Play vs AI stays navy. Use dark teal **#00645f** on paper and a quiet mint **#ddf8f3** with a check or outline for confirmed selections. Let art supply the other saturated colours. Keep orange out of the interface.
- Aim for 44 × 44 CSS px or larger for actions. Start with 8 px inner padding, 6 px between regions and 5–9 px between team cards. At short heights use 6 px padding and 4 px gaps before shrinking cards. Check safe areas and text wrapping. Use position, outline, shape and words as well as color. Check 4.5:1 text contrast and 3:1 control boundaries against their actual surroundings.
- [tabletop.css](tabletop.css), [rival.css](rival.css) and [hand-feel.css](hand-feel.css) own the play areas. [arcade.mjs](arcade.mjs) renders decisions. [prompts.mjs](prompts.mjs) names the action. [longpress.mjs](longpress.mjs) lifts cards. Reuse the same face and rule content across sizes.
- Ease the team and hand together over 185 ms when the instruction row opens or closes. Measure the visible card before layout changes. Animate from that pose to its new slot. Preserve rotation and scale if interrupted. Reference timings in [table-motion.mjs](table-motion.mjs) and the reader are 270 ms to lift, 190 ms to return, 275 ms to settle the fan and 310–355 ms for draws and transfers. Fast mode shortens travel. Reduced motion keeps the outcome, focus and selection without travel. While Keep or Mow is available, trace the eligible Yoga or Lawn Care card with a soft turquoise light. Keep the outline still with reduced motion. Sound reinforces the visible result. Play the rising three-note chime once as “Your turn!” appears on the turn owner’s device. Keep the response cue distinct. Card selection, redraws and returning from a reaction must never replay the turn chime. Recover interrupted audio on return or the next gesture, respecting mute.

## Verify and ship

Use Node 24, the lockfile, Playwright and Chromium. Set CHROMIUM_PATH for the browser checks that support an override. Serve the source locally in a separate terminal with `python3 -m http.server 4180 --bind 127.0.0.1` for the browser checks.

```sh
npm test
npm run build && npm run check:worker
ARTIFACTS=/tmp/des-phones node qa/menu-entrance.cjs
ARTIFACTS=/tmp/des-phones node qa/mobile-board.cjs
ARTIFACTS=/tmp/des-phones node qa/table-fit.cjs
node qa/narrator.cjs
node qa/chat.cjs
node qa/decisions.cjs
node qa/explore.cjs
node qa/ready.cjs
node qa/hand-preview.cjs
node qa/hand-fans.cjs
node qa/phone-reader.cjs
node qa/compact-hand.cjs
node qa/hand-reflow.cjs
node qa/mowing.cjs
node qa/lawn-warning.cjs
node qa/optimization.cjs
node qa/showdown.cjs
node qa/remix-motion.cjs
node qa/final-play.cjs
node qa/spectator.cjs
```

Review captures at actual size. Check readable stars under locks, a full team with Pass, a block, swapping twice, an empty hand and returning after a disconnect. Compare two and six seats. Try rapid taps and a canceled drag. Check a physical phone for thumb reach, browser bars, audio and background recovery when available. Record what was actually tested.

Cloudflare builds **main** at [desgame.ca](https://desgame.ca/). Both modes share the client. After an authorized release, match the successful build to the commit, compare the served JS and both stylesheets with the build, and play through a move on the public site. Versioned links in the built HTML take precedence over cached assets.
