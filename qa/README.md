# Browser playtests

Use Node.js 22+, Playwright and Chromium. Start the site from the repository root with `python3 -m http.server 4180`. In a second terminal, from the same directory, run the following checks.

```sh
node qa/keyboard.cjs
node qa/hand-gestures.cjs
node qa/resume.cjs
node qa/family-e2e.cjs
```

Each script accepts the site URL as its first argument. Set `CHROMIUM_PATH` for a custom browser executable. Otherwise the scripts use system Chromium on Linux if available, then Playwright’s installed browser.

- **Keyboard** uses only keypresses. It checks the deal, arrow navigation, cancellation, FastPass, Step mode, score visibility and return focus after reading a card.
- **Hand gestures** sends touch events through Chromium. A Costco play fills the hand beyond the screen width. The test checks native scrolling, hold to read, interrupted gestures, selection and a drag to a specific spot. The optional width and height follow the URL.
- **Resume** reloads a two-player game after the first Rally point, at a Defender decision, during Dinner’s request and after choosing a provisional Final swap. It compares each restored decision, then confirms the swap, checks the final score and verifies the completed game disappears from the welcome screen.
- **Full games** runs a two-player mouse game, a four-player phone game and a six-player desktop game using keyboard activation. It checks private hand sizes, enlarged rival targeting when offered, final swap, standings, the arithmetic of each team’s score, replay and another deal. Keyboard activation focuses the intended control programmatically. The separate keyboard test checks actual navigation. On failure, look for a screenshot in the system temporary directory or set `ARTIFACTS` to another existing directory.

To try other tables, use any profile with two through six players. These examples show a small phone, tablet and landscape phone.

```sh
node qa/hand-gestures.cjs http://localhost:4180/ 320 568
node qa/family-e2e.cjs http://localhost:4180/ small:2 tablet:3 landscape:5
PACE=Normal TRACE=1 SEED=0 node qa/family-e2e.cjs http://localhost:4180/ mouse:2
LIVE=1 REDUCE=1 node qa/family-e2e.cjs http://localhost:4180/ touch:6
```

`PACE` accepts `Fast` (default), `Normal` or `Learn`. `TRACE=1` prints choices. `LIVE=1` enables live scoring and `REDUCE=1` requests reduced motion. `SEED` sets the first deal, defaulting to zero. After changing the deck, verify that the scripted deals still exercise the expected choices.

Phone and tablet tests emulate screen sizes and touch in Chromium. Physical devices and Safari may behave differently. These scripted players exercise the interface. Use the separate simulations for game balance.
