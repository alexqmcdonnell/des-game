# Des of All Trades • Interface guide

Start a new screen by identifying the card a player is looking at, the decision they own and what everyone else may know. Protect the artwork and make that decision easy to reach with one thumb. A returning player should recognize the same six slots immediately.

Live now and the lobby share the avatar and Invite action in presence.mjs. Show one alphabetical list with activity below each name. Keep Invited, Finishing a game and Joining soon in the popup. The roster shows seated players only. Ready toggles in place to a pressed navy button with a checkmark and “You’re ready!” Keep How to play centered for guests. In the directory, Join lobby is primary from home. When seated, keep Invite primary and confirm a switch before leaving. Keep Copy link full-width and navy. Anyone in the lobby can open the online list and invite players. On solo results reuse the primary Play Again button for a deferred invitation. Verify with qa/invites.cjs.

Keep the ticker for gameplay and chat. During play, invitations drop down on white. Use a teal Join now button and plain navy After this game text. Check that both use 15px bold Inter on narrow and wide phones in `qa/invites.cjs`. A spectator arrival briefly replaces the round in the header. Both last five seconds and accept a swipe up. Reserve red for consequences such as a skipped attack. Ask twice only when moving a teammate loses its stack.

This is the implementation guide. [Game design](GAME-DESIGN.md) records the reasons, rules and exceptions. [Art direction](ART-BIBLE.md) defines likeness, image crops, print and iconography. Use [the handoff](HANDOFF.md) for current work. When a pattern changes, update its shared implementation, rationale and a test together.

## Choose the surface

| What happened | Where it belongs | How it behaves |
| --- | --- | --- |
| A public action, chat or another player thinking | [Ticker](turn.mjs) | White regular sans on navy. Share this type style with the caption above a spotlighted card, including Santa gifts. Reserve title lettering for the game and card names, and teal for actions and warnings. Use “Miles took a card from you” as the reference. One line, stable height, no spinner or new box. Name the responder with the shield or bolt while the turn stays with the actor. |
| Local decision | [Prompt](prompts.mjs) in the ivory play area | One short Bitter instruction. Add a helper only for a cost, consequence or exception. “Your team is full” with “Replace a teammate or pass.” Use the button to name the action. |
| Irreversible cost | In-place preview and paired buttons | Show the destination and what will be lost before committing. Cancel restores the exact prior state. Keep a warning beside the choice in regular Bitter. Quantify stack loss, including during the final swap. |
| A card lands or leaves | The actual card and its slot | Allow time to see what moved, especially for a loss. A takeover shows the played card without a second caption. The ticker tells the story. |
| A phase starts | [Announcement over opponents](final.css) | Attacks and Final Optimization use sound, motion and Got it. The latter says “No more powers will activate.” Acknowledgement belongs to this device. |
| A private contest or inspection | [Rally](rally.mjs) or [card reader](longpress.mjs) | Keep the background still. Use an understated X and restore focus. Controls inside the dialog own the interaction. Only show Return to Rally after dismissal, outside layout flow. Spectators follow the ticker. |

**Whose turn?** Keep the local avatar and name in a navy pill at top left of the play area. Yield that space to a necessary instruction. The active player alone gets the turn sound and shimmering “Your turn!” pill. Keep the white chat icon at the right. Compose across the top of the paper area in a navy pill with a teal up arrow. Temporarily hide the local identity and prompt without shifting cards. Keep the ticker live while typing. [Chat](table-chat.mjs) takes priority for five seconds, exits upward and releases queued events in order. Keep private choices out of public messages, history and replays.

## Use the existing visual language

[ui.css](ui.css) owns the values. Refer to its variables from feature styles so the menu, room and game stay together.

| Role | Use |
| --- | --- |
| Table, ink, neutral | `--ui-ink` for deep navy and `--ui-paper` for warm ivory. Keep the navy backing at narrow widths and through safe areas. Leave the hand directly on the paper. |
| Card bonuses | Use white numbers on black for the shared Lawn Care, Dining and Yoga bonus circles at every card size. |
| Attention | `--ui-accent` is the DJ shirt turquoise. Use navy text and icons on it. Reserve it for the next action, active turn and meaningful selection. Use `--ui-teal` for readable dark teal on paper. |
| Selection | `--ui-tint` with a check, outline or lift. In results, tint the local row and give the winner the trophy. Support color with shape or text. |
| Type | Bitter for player instructions, 17–22 px bold, and thin serif warnings. Locally hosted Inter for names, buttons, counts, helpers and commentary. Keep thinking at the same weight and size as other calls. Bungee belongs to card names, stars and display moments. |
| Primary | `.ui-primary` matches Play vs friends. Borderless teal, navy label, centered content and `--ui-lift`. Preserve the pressed state, keyboard focus and disabled state. Give the primary action one clear verb. |
| Other actions | `.ui-secondary` for reversible changes and paired Cancel. `.ui-quiet` for Pass or Skip. `.ui-danger` for a destructive confirmation. Keep the X separate from step navigation. |
| Spacing | Start at 8 px inset, 6 px between regions and 5–9 px card gaps. Tighten spacing first on short screens. Aim for at least 44 × 44 px tap targets. Match paired control heights and baselines. Keep icons centered with the label. |

Use the existing decision strip and native buttons. Prefer a single verb when the prompt gives enough context. Security uses “Allow” for every incoming attack, with the consequence in the accessible description. The engine option index belongs on the committing button. Intermediate choices stay local. Keep visible labels, accessible names and keyboard behavior in sync. Check both text contrast and focus against the actual surface. Avoid feature-specific paint overrides.

## Build one interaction and reuse it

### Choose a team, then a card

| Choose a team | Choose a card |
| --- | --- |
| ![Six-player Remix overview](design/mobile/team-choice.jpg) | ![The chosen team at full width](design/mobile/card-choice.jpg) |

[Target prompts](prompts.mjs) and [board rendering](arcade.mjs) share the same path for solo, mixed and human rooms. Preserve engine seat and slot indices, including gaps and duplicate cards.

1. **Team.** With an open target question, show the ordinary opponents grid. Three rivals stay in one row. Five use three above two in portrait. Each eligible team is one tap target. Dim unavailable seats. Show “No attacks on teams of less than 2.” only where it applies. Remix asks “Choose who to take from.” Other attacks ask “Choose who to attack.”
2. **Card.** Expand the chosen team across the upper board using `.cardTarget`. Retain the 3 × 2 formation, visible stars, stack counts and protection cues. Change team returns locally. A specified rival after a correct guess or won Rally goes straight here. Contractor uses a horizontal fan of the authorized hand instead.
3. **Commit.** Remix asks “Choose a card to take”, then asks which card to give. Confirm the exchange separately from the rearrangement. Skipper shows the exact card, owner, position and stack before Take out. Due Diligence resolves each guess and steal before the next rival. Keep a miss brief and avoid fractions in the ticker.

### Card handling

- Keep up to seven cards in the same angled fan, including during Optimize. Share the row count with the team layout. Single fans keep a 1.9 to 1 team-to-hand split with a capped touch minimum on short phones. Check both ends for clipping and touch access with `node qa/seven-card-hand.cjs`.
- Reuse [the card face](dream-face.mjs) and [miniature rules](rival.css) in flight, at rest, in Explore and in scoring. Keep the same crop and printed value. Hold or hover reveals full ability text. Inspecting has no gameplay cost.
- When a card changes hands, land it at the fan and show the incoming count once. Keep both names still so the card carries the action. Check steals and swaps with `node qa/card-loss.cjs`.
- Keep the game viewport steady during pinches and double taps. Preserve one-finger scrolling, dragging, hold-to-inspect and browser zoom on reading pages.
- A resting hand has no selection. Gate hover outlines, lifts and stacking changes with `@media (hover:hover) and (pointer:fine)`. Touch browsers can retain hover across turns. Keep open placement slots teal until an active drag targets one. Preserve visible keyboard focus and intentional previews.
- Show free actions on the eligible team card with the same teal outline and centered prompt. Use “Stack?” when another Chef is available and “Mow?” for Lawn Care. Keep the count visible below the prompt. Tapping the prompt and dropping a card both open a confirmation.
- Keep the hand at the bottom on phones, ordered by arrival with duplicates together. Preserve actual hand indices. Tap and drag lead to the same preview. A drop or slot tap previews the proposed play in place. Ask once before committing, even on an empty spot. Name both cards on replacements and show any lost bonus. If a full team can mow, make Mow the primary confirmation and Replace… a secondary path to its own preview.
- Use the shared orbit for optional actions. Security peeks from the hand during a block. Center Mow? in thin serif. Preview a tucked sacrifice and confirm Mow, with sound on commitment. Yoga signals the cost of changing the lineup. Dining requires confirmation and direct selection of two of three neighbors. If placement leaves six occupied slots, show the no-meal warning on the normal play or replacement confirmation and omit meal selection. See [the interaction contract](GAME-DESIGN.md#interaction-contract) for costs and exceptions.
- Use [layoutTiming](table-motion.mjs) for moving surfaces and handoffs, 500 ms ease-in-out. Match owner and slot before animating. Keep targets stable under the finger. Reduced motion goes to the settled state. Keep ticker timing independent. Restore audio after app switching without replaying old events.

### The rest of the loop

- Keep the cover steady through Home, Host and Join. Play vs friends leads in teal, Play vs AI in navy. Align Explore with its menu siblings. Use a consistent DJ face for the home-screen icon. Use the same monochrome stroke and weight for every lobby portrait, including the editable one. Bounce by moving and rotating the face without scaling its strokes. Keep [faces](faces.mjs) distinct in silhouette, eyes and mouth across seats and stable across scenes. Animate features without changing identity.
- Teach with real card values, a hand-to-team move and changing score connections. One bottom Back and one upper X. Use “Powers activate when the card is played.” Keep the gallery alphabetical and face-only. Explore is one free-build team with the same stacking, removal, inspection and scoring as the game.
- **Optimize your team** shares the two-slot preview, stack warnings, Undo and Confirm swap with Final Optimization. Keep regular turn cues and the normal hand-to-team confirmation so replacements use powers. Tapping Lawn Care still offers Mow. Start Swap first to move it instead. Reserve the fanfare and scoring-only announcement for the finale.
- Final Optimization uses the normal turn cues, a single heading and “Last chance to make a change.” Skip numbered turn strips. Ready shimmers under “Ready for final scoring?” Show each rival’s status in their seat. Keep AI and human pacing consistent.
- Reserve team totals, score changes and calculated card values for the final count and results. During play, show printed stars and stack markers only. This includes Optimize and Final Optimization.
- Scoring is a linear reveal. Keep playback controls, shortcuts and tappable seat replays out. Show connections in the gaps and bonuses fully inside their badges. Resolve ties after totals. Celebrate the confirmed winner once with their avatar, name, score, six scored cards and confetti. Respect reduced motion and skip this beat on a finished-game reconnect. Start results on your own team. Selecting any part of a standings row moves the teal highlight and updates the team in place. Reserve the trophy for the winner. Keep the results lineup stable as phone browser chrome moves. Place Play of the Game and Coach Des above the standings with equal top and side insets. Omit the winner banner and pin Play Again above the safe area with scroll clearance. Return to the lobby or AI setup after a completed game.

### Frame a first-person replay

Use [play-film.mjs](play-film.mjs) for the actor’s perspective. The actor faces the other teams from the bottom. Keep their relative order. Center the two groups together and limit seat height to the two card rows plus the label and gutters. Spare space belongs around the shot. Keep the full camera coordinate system for flights, impact and zoom. Reuse the same framing with motion reduced. Check a three-rival row on a tall phone with `node qa/film.cjs`.

## Review a change

Start with six players at 320 × 568, then 390 × 844, a tall phone, short landscape and desktop. Check three opponents separately. Compare before, during and after a choice. Verify tap, drag where supported, hold, keyboard, cancel, retry and reduced motion. Confirm that a waiting player and a spectator see only their own information. Check device Safari separately from Chromium emulation.

Run `npm test`. With the local server from [QA](qa/README.md), run the applicable scripts with `node qa/<name>.cjs`.

| Area | Browser checks |
| --- | --- |
| Controls, layout and motion | buffet, table-fit, cue-shift, viewport, hand-reflow, touch-hover, mobile-zoom |
| Team and card choices | team-order, attack-picker, decisions, remix-motion, skipper-confirm |
| Public and private feedback | rally, spectator, narrator, chat, audio-return |
| Card detail and art | hand-gestures, phone-reader, rival-art, instant-face, explore |
| Start and finish | cover, onboarding, final-handoff, ready, scoring-view, play-again |

For release, build and check the worker. Compare live asset versions with the tested build. Record any untested device or room conditions explicitly.

### Results coaching

Let the standings appear first. Ease Play of the Game and then Coach Des into place above them. Keep the table directly beside or above the selected team. Use “team” throughout player-facing text. Keep the portrait flush to the top, bottom and left with the full cap and headset visible. Both panels share a white Bungee heading and white regular-weight Inter detail text on one line where space allows. Shimmer “Checking your final move…” for three seconds, then roll the ticker into the verdict. Keep the panel height steady and the space below the verdict clear. Align both panels on the same artwork width, soft right-edge fade, title style and action column. For a perfect move, draw a noninteractive white circled check in the same spot and size as the Play button. Only a better option gets a circular teal arrow aligned with the play control. The whole panel then opens the replay. Keep this tied to the viewer even when they inspect another row. Reuse the scoring markers, respect reduced motion and preserve the selected row on close.

### Security reaction

Keep the first choice about intent. Show the incoming consequence with Allow and Deny, leaving empty spaces inactive. Deny plays the same full-screen Security card, shield, DENIED title and sound as the public reveal. Let the impact land once before unlocking placement. Canceling a placement preview returns to spot selection. Send only the confirmed slot to the game. Other seats see DENIED when it commits. No space means no reaction prompt.

### Rally rhythm

Both rallies use the same centered heading, player faces, teal score and simultaneous sign reveal. Keep the standard Rally dismissible. Show one short status line and keep the three throws still between points. Both normal-speed contests hold a point for 1.25 seconds and the winning point for 1.8 seconds. Resolve a human opponent’s AI counterpart in the same update without exposing either sign early.

### Protected targets

For Contractor, give the revealed hand the entire opponent area. Hide the seats. Center a large card with its neighbours visible at the edges. Swipe horizontally or use the arrows to browse in hand order. Show position and count. Tap to inspect the full card in the same dialog as Skipper. Take commits that exact hand slot. Closing returns to the same spot without submitting. Check with `node qa/attack-picker.cjs`.

During a specific rival card choice, tapping a locked card flashes the lock and DENIED on that slot. Leave the decision active and the other choices immediately usable. Hold to inspect remains intentional. Legal targets always take priority, including Due Diligence. Check with `node qa/protected-target.cjs`.
