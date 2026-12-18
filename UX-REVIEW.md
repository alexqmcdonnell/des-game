# Des of All Trades play experience

[Game design bible](GAME-DESIGN.md) · [Art bible](ART-BIBLE.md)

## The board is the reference point

The two rows of three stay in the same order. A player should be able to follow a card from hand to team to final score. The hand, teams and piles give each movement a recognizable start and end.

## Interaction rules

- **Read.** Tap a hand card to see its rules or hold for a temporary close-up. Tap or click a legal spot while the card is open. Dragging and the Play button remain available.
- **Pick up.** Tilt and lift a selected card. Changing the selection moves the emphasis and leaves the deal untouched. Keep the chosen card identifiable when shifting focus to another team.
- **Commit.** Simple plays land directly. Keep consequential choices beside the board. Show what will leave and where it will go. Cancel restores the same hand and team. On the opening turns explain a suppressed attack only when the player tries to play it.
- **Move.** Use the actual card positions. Routine rival plays turn face up from the player's seat. A successful Remix moves the two cards together. Final replacements preview in their destination and can be changed before confirmation.
- **Reveal.** Contractor fans the authorized hand across the dimmed teams. Doctor fans out from Discard. Hidden cards stay face down for everyone else. Never retain a private face after the selection ends.
- **Careful Growth.** Tap Mow? on Lawn Care, then a highlighted hand card. Moving Lawn Care discards all tucked cards when the move is confirmed. The card turns face down and tucks under Lawn Care. The badge counts cards. One card adds one star at scoring. New games have no growth ceiling.
- **Motion preferences.** Reduced motion keeps the selected state, destination and outcome visible. Learn and Step can still explain the move. Keep animations interruptible and never let a visual preview submit a second action.

## Interface conventions

Keep card lettering on the art. Use Bitter for the current action and system sans for player names and controls. On a dark reader, Play uses light blue with navy text. Use navy for the main action, white for alternatives, and light blue for the lifted card. Show the target, then name the consequence once. Tapping a selected rival card again releases it. Use the same strip to change or confirm a choice. Avoid repeating an ability below its card.

Keep the player's rows visible during a gift, replacement or discard. Keep the inspected hand beside its Take control. Use direct movement for public swaps, replacements, stacks, recoveries and steals in Normal and Fast play. Preserve the teaching pace in Learn and Step.

## Remaining opportunities

Retain the exact six lineup positions across count, replay and standings. Test real mobile audio after screen lock and browser backgrounding.

## Regression checks

Run the game locally on port 4180. Use the following checks with Chromium and Playwright.

| Area | Checks |
| --- | --- |
| Menu and hand | `qa/cover.cjs`, `qa/compact-hand.cjs`, `qa/hand-gestures.cjs` |
| Tuck, attack and swap | `qa/mowing.cjs`, `qa/remix-motion.cjs`, `qa/final-play.cjs` |
| Four screen shapes and six seats | `qa/table-fit.cjs` |
| Real match | `qa/family-e2e.cjs` |
| Multiple browsers against the local multiplayer server | `qa/multiplayer.cjs`, `qa/room-recovery.cjs` |
