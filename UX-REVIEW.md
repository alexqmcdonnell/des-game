# Des of All Trades play experience

## What to preserve

A player should be able to follow a single card from hand to team to final score. Keep the two rows of three in the same order throughout. The team, hand, other players and piles are the landmarks. A card’s movement should explain a rule even with sound off.

## Next changes in priority order

| Priority | What interrupts play | Proposed change and acceptance check |
| --- | --- | --- |
| 1 | Choosing a rival enlarges their team. The inspector then hides other seats and replaces the selected team with its hand. See `arcade.mjs`, `tabletop.css` and `focusTransition` in `table-motion.mjs`. | Keep the opponent's name and team in position. Fan their cards out from the backs under that name. Keep other names visible at the edges. A chosen card lifts and slides into your hand. Verify that only the inspecting player sees the faces and the selected copy arrives once. |
| 2 | DJ's offer, target and confirmation use three different arrangements. Replacements and defensive reactions also use dialogs. See `placement`, `reviewPick` and `open` in `arcade.mjs`. | Hold the offered card above its original slot, bring the chosen card forward, then show Give and Take directly on those two cards. Confirm in the existing action area. On cancel, both settle back. On confirm they cross on opposing paths. Keep the server in charge of final positions. |
| 3 | Lawn Care asks for a sacrifice in a list, away from the team. See `chooseMow` in `arcade.mjs`. | Tap Lawn Care, then a valid card on your team or in your hand. Flip that card and slide it underneath. Increase the count by exactly one. Other players should see only the card back when it came from a hand. Test taking one Chef from a stack. |
| 4 | Bot moves and some multi-card plays use a full-screen spotlight for 1.62 or 2.2 seconds before landing. See `reveal.mjs`. | For normal play, move public cards between their actual positions and show a short caption near the destination. Keep Learn mode and replay for slower explanations. Allow a player to reread the last action from History. |
| 5 | The count, lineup and replay each lay out the same cards again. See `count-show.mjs`, `final.mjs` and `match-replay.mjs`. | Keep the six cards mounted as the last move locks. Show the earned bonuses in place, then move each total to its player's row. Selecting a player should show the same formation. Test a tied finish and a card with two possible doublers. |
| 6 | Wider screens accommodate both a close-up and the team, while narrow phones still need another step. | Try a smaller card preview docked over the hand. Leave the team available, keep Play and drag as equal alternatives, and make the entire 3×2 grid reachable on a 320px screen. |
| 7 | The sound preference can be on even when the device has suspended audio. | Use Test sound to distinguish playback from the saved preference. Test on an actual iPhone after locking the screen and after returning from a call. Browser audio meters cannot establish what is audible through a device speaker. |

## Verification for any motion change

Test keyboard, touch, mouse and reduced motion. Compare 320×568, 390×844, 844×390 and 1280×720. Repeat with six players, a stalled response and a resumed seat. No transition should submit a second action or expose hidden cards. With reduced motion, keep source and destination markings without a long flight. Run the browser scenarios in [the QA guide](qa/README.md) against a local game.
