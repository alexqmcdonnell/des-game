# Des of All Trades · Game design bible

**Build the best team of six.** A satisfying turn starts with noticing a possible combination, lifting a card and seeing exactly where it will land. Protect that sequence. A player returning after a distraction should recognize whose turn it is, what changed and what they can touch.

| Replace or pass | Read and place | Choose a rival card |
| --- | --- | --- |
| ![Full team with a quiet Pass action](design/mobile/replace.jpg) | ![Lifted card and rules, six live destinations, hand below](design/mobile/read.jpg) | ![Rivals expand in position, keeping your team below](design/mobile/target.jpg) |

These are 390 × 844 browser captures with sample players. Use them as visual references alongside the behavior checks below. [Illustration and packaging standards](ART-BIBLE.md) cover the face, art and print files.

## The game players are learning

- **2–6 players, 90 cards, 20 roles.** Deal three each. Draw one at the start of a regular turn unless your team is full and you already have two or more cards. Fill a spot or stack a Chef. A full team can replace or pass. Holding only Defenders also permits a pass.
- **Read the grid.** Two rows of three in stable row-major order. Neighbors share an edge. A Captain helps the opposite row in the same column. A Defender protects neighbors. Preserve those relationships through inspection, motion and scoring.
- **Opening.** Everyone gets two safe turns. A player may place an attack card. Confirm a dormant attack only when attempted. Show one announcement when attacks go live in round three. DJ can rearrange from the start.
- **Finish.** Check for full teams after the whole turn resolves. In Final Optimization each player can swap two teammates, replace one from hand, stack a Chef or keep. Keeping earns each Yoga +3★. Resolve placement bonuses before doubling. Score once at the end. Show ties and the math for all six spots.

Use [lineup.md](lineup.md) for the complete rules, including deck exhaustion and unusual interactions. [lineup-cards.mjs](lineup-cards.mjs) owns card copy, deck counts and score math. [lineup.mjs](lineup.mjs) owns legal choices and transitions. [online/engine.mjs](online/engine.mjs) owns seat views. A client displays authorized options and sends a choice. Never infer permission from a visible card or alter game state to simplify a screen. Test older saves under their original rules.

## Start with the phone

Spend about 90% of design and review time on mobile. Start at 390 × 844 with five rivals. Prove the same interaction at 320 × 568, 375 × 600 and 667, 430 × 932 and 460 × 710. Then turn the phone sideways and check desktop.

1. **Orient.** Show the round through round three, then leave the center clear until Final Optimization. Keep the menu on the right. Highlight the active seat with a tint and dot. Never use colored edge brackets or uneven inset strokes. Keep every rival's name, slot pattern and printed stars visible. With five rivals, use three above and two centered below in portrait.
2. **Tell one story.** The [center bar](design/mobile/narrator.jpg) separates the rivals from your play area. Name the active player and report the latest public action with matching avatar tags. Roll updates up from below in 210 ms. Replace instantly for reduced motion. Use sky blue for your turn. The paper area holds your cards and decisions. Keep the deck and discard off the board. Only Doctor opens discarded cards during recovery. History lives in the game menu.
3. **Spend space where the decision is.** Collapse the unused hand row. Expand the hand for a gift and the rivals for an attack. Keep empty rival formations compact before the first play. On short phones a one- or two-card hand can sit alongside the team. Keep legal destinations stationary during selection.
4. **Keep the hand within reach.** Fan from the lower edge. Keep each card's name, printed value and a distinct tap area exposed. Let long hands scroll locally. A live move should fit without scrolling the page. Results and the booklet may scroll.
5. **Expand on desktop.** Let the same hand, team and actions sit alongside one another. Preserve mouse hover, visible keyboard focus, tap and drag. Keep all outcomes reachable without dragging.

## What a player can know

- Announce committed actions. Keep AI plans, explanations, private passes and unrevealed cards out of the narrator, History and replays. Give people time to see the play. A bot taking a decision needs no dialogue or extra reading pause.
- During a rival’s turn, fan countable backs over the formation with no change to any slot’s size or position. Leave stars visible and let taps pass through. Fold away at the handoff and clear all fans immediately for Spreadsheet’s guess. Observing the fan is part of the game. Never leave a persistent hand count.
- Carry the same unique monochrome player faces from lobby to seats, narration and results. Give AI players faces from the same set. Seat rotation and reloading a game must preserve identity.

## First impression

Play the entrance once per browser. Open the first visit on five moving rows of unlettered art. The cards part from the center, the six-person Headliner cover rises, then the title lands and the actions enter. Aim for about 1.2 seconds of motion. Use the actual menu elements. Keep the hero visible above two equally sized play modes. Keep How to play and AI settings within reach. Cards, 3D boxes and Instruction booklet live in the top-right menu.

Tap or press a key to settle immediately. A returning player with a saved game, an invite link or reduced motion should get straight to the controls. Keep the lobby’s slow drift separate from the entrance. Check [intro.mjs](intro.mjs) and [welcome.css](welcome.css) together.

## Interaction contract

| Moment | What changes | What stays clear |
| --- | --- | --- |
| Inspect | Tap a hand card to lift it. On a phone, tap another to compare. Hold or hover for temporary detail. | Original hand order, the gap left behind, legible power and legal spots. Closing costs nothing. |
| Place | Tap a legal spot directly from the reader, tap Play then a spot, or drag from hand or reader. | Each route chooses the same card and slot. Reveal irreversible consequences before confirmation. |
| Defend | Show the threatened card, who attacked and the consequence of allowing it. | Empty slots indicate where Defender can land. Locks stay clear of the printed values. |
| Remix | Lift and tilt the first teammate. Move the pair together. Then distinguish choosing one card to give from choosing one to take. | The second step is an attack. Show both identities before commitment. Allow changing the offered card. |
| Careful Growth | Tap **Mow?** on Lawn Care, then a hand card. Flip it face down under the mower. Show the count. | Once per turn, before or after play. Each tuck is +1★ regardless of face. Moving Lawn Care discards its tucks. Warn on preview. Cancel keeps the stack. |
| Rival choice | Expand equal-sized seats in the same order. Center an incomplete row. When choosing a team, the whole seat is one target. Enable individual cards only for a card choice. Dim and disable unrelated cards. Raise the selected target. | Keep teams recognizable. For Contractor, reveal only the authorized hand and remove those faces after selection. Keep private choices out of history and spectator views. |
| Final Optimization | Preview the exchange, replacement or stack where it lands. Offer Keep and mark Yoga. | Keep a path back before committing. Preserve team order for the final totals, score explanation and replay. |

**Copy test.** Read just the heading and the visible choices. “Replace a teammate” alongside “Pass” tells the whole story. Add a line only if it identifies a target, a cost or an exception that changes the choice. Use “game” in the lobby. Use “Final Optimization” everywhere players see the last phase.

## Visual and motion standards

- [ui.css](ui.css) owns controls. Bitter bold at 17–22 px carries the current action. Bitter also carries readable rules. System sans at 14–15 px carries labels and controls. Reserve Bungee for display lettering, card titles and stars. Use the supplied SVG icons.
- Navy **#10243b** on paper **#fffaf1** anchors the board. Use a navy primary with white type on paper. Invert on a navy reader with sky **#a8dcff** and navy lettering for Play. Use an outlined close control. Pale blue **#e1effb** signals a quieter alternative. Keep orange out of the interface. Keep the rich color in the art.
- Aim for 44 × 44 CSS px or larger for actions. Start with 8 px inner padding, 6 px between regions and 5–9 px between team cards. At short heights use 6 px padding and 4 px gaps before shrinking cards. Check safe areas and text wrapping. Use position, outline, shape and words as well as color. Check 4.5:1 text contrast and 3:1 control boundaries against their actual surroundings.
- [tabletop.css](tabletop.css), [rival.css](rival.css) and [hand-feel.css](hand-feel.css) own the play areas. [arcade.mjs](arcade.mjs) renders decisions. [prompts.mjs](prompts.mjs) names the action. [longpress.mjs](longpress.mjs) lifts cards. Reuse the same face and rule content across sizes.
- Measure the visible card before layout changes. Animate from that pose to its new slot. Preserve rotation and scale if interrupted. Reference timings in [table-motion.mjs](table-motion.mjs) and the reader are 270 ms to lift, 190 ms to return, 275 ms to settle the fan and 310–355 ms for draws and transfers. Fast mode shortens travel. Reduced motion keeps the outcome, focus and selection without travel. Sound reinforces the visible result.

## Verify and ship

Use Node 24, the lockfile, Playwright and Chromium. Set CHROMIUM_PATH for the browser checks that support an override. Serve the source locally in a separate terminal with `python3 -m http.server 4180 --bind 127.0.0.1` for the browser checks.

```sh
npm test
npm run build && npm run check:worker
ARTIFACTS=/tmp/des-phones node qa/menu-entrance.cjs
ARTIFACTS=/tmp/des-phones node qa/mobile-board.cjs
ARTIFACTS=/tmp/des-phones node qa/table-fit.cjs
node qa/narrator.cjs
node qa/hand-fans.cjs
node qa/phone-reader.cjs
node qa/compact-hand.cjs
node qa/hand-reflow.cjs
node qa/mowing.cjs
node qa/remix-motion.cjs
node qa/final-play.cjs
node qa/spectator.cjs
```

Review captures at actual size. Check readable stars under locks, a full team with Pass, a block, swapping twice, an empty hand and returning after a disconnect. Compare two and six seats. Try rapid taps and a canceled drag. Check a physical phone for thumb reach, browser bars, audio and background recovery when available. Record what was actually tested.

Cloudflare builds **main** at [desgame.ca](https://desgame.ca/). Both modes share the client. After an authorized release, match the successful build to the commit, compare the served JS and both stylesheets with the build, and play through a move on the public site. Versioned links in the built HTML take precedence over cached assets.
