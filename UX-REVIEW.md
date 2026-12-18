# Des of All Trades play experience

## The board is the reference point

The two rows of three stay in the same order. A player should be able to follow a card from hand to team to final score. The hand, teams and piles give each movement a recognizable start and end.

## Interaction rules

- **Read.** Tap a hand card to see its rules or hold for a temporary close-up. With a mouse, choose a legal spot while the card is open. Dragging and the Play button remain available.
- **Pick up.** Tilt and lift a selected card. Changing the selection moves the emphasis and leaves the deal untouched. Keep the chosen card identifiable when shifting focus to another team.
- **Commit.** Simple plays land directly. Keep consequential choices beside the board. Show what will leave and where it will go. Cancel restores the same hand and team. On the opening turns explain a suppressed attack only when the player tries to play it.
- **Move.** Use the actual card positions. Routine rival plays turn face up from the player's seat. A successful Remix moves the two cards together. Final replacements preview in their destination and can be changed before confirmation.
- **Reveal.** Contractor fans the authorized hand across the dimmed teams. Doctor fans out from Discard. Hidden cards stay face down for everyone else. Never retain a private face after the selection ends.
- **Mow.** Tap Mow? on Lawn Care, then a highlighted hand or team card. The card turns face down and tucks under Lawn Care. The badge counts cards. One card adds one star at scoring. New games have no growth ceiling.
- **Motion preferences.** Reduced motion keeps the selected state, destination and outcome visible. Learn and Step can still explain the move. Keep animations interruptible and never let a visual preview submit a second action.

## Remaining opportunities

Give special public plays the same direct path as routine plays when both destinations are visible. Retain the exact six lineup positions across count, replay and standings. Test real mobile audio after screen lock and browser backgrounding.

## Regression checks

Run the game locally on port 4180. Use the following checks with Chromium and Playwright.

| Area | Checks |
| --- | --- |
| Menu and hand | `qa/cover.cjs`, `qa/hand-gestures.cjs` |
| Tuck, attack and swap | `qa/mowing.cjs`, `qa/remix-motion.cjs`, `qa/final-play.cjs` |
| Four screen shapes and six seats | `qa/table-fit.cjs` |
| Real match | `qa/family-e2e.cjs` |
| Multiple browsers against the local multiplayer server | `qa/multiplayer.cjs`, `qa/room-recovery.cjs` |
