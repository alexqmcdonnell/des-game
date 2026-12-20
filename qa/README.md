# Regression checks

Run commands from the repository root with Node.js 24 or newer. Browser checks use the Playwright Node package and Chromium. Set `CHROMIUM_PATH` if Chromium is outside `/usr/bin/chromium`. Phone and tablet profiles emulate touch in Chromium. Check Safari separately on a device.

## One-screen decisions

Serve the project root on port 4180 with `python3 -m http.server 4180 --bind 127.0.0.1`. In another terminal, run `node qa/table-fit.cjs`. Set `ARTIFACTS=/tmp/des-screens` for screenshots. This uses six-player engine snapshots at six screen sizes to check 19 decisions and results for overflow. The API is stubbed for this layout test. Use the multiplayer suite below to cover the network.

## Rules and bot games

```sh
npm test
node lineup-test.mjs 24
node simulations/attack-check.mjs 2304
```

The first command covers card interactions, saves, recaps, motion and scoring. The second runs 24 seeded games per four-player lineup. For a specific table, try `node lineup-test.mjs 120 balanced,rush,attack`. The last command runs 2,304 games each at two, four and six seats.

Run `node qa/buffet.cjs` on port 4180 to play Chef then Dining. The old filename is retained. Expect the mandatory meal preview, a working Cancel, then a tucked edge and +1★ after confirmation. Use `node qa/explore.cjs` to feed Dining a three-Chef stack and a single teammate. Expect +4★ for the two picks, a 4★ loss warning on movement and all four cards restored on Undo.

## Online tables

Restart the local room server after edits. It reads assets at startup. Run `node qa/play-again.cjs` on port 4193 for a guest-first return to the lobby and a new deal.

Run `node qa/menu-links.cjs` against the static server on port 4180 for phone taps, dropped clicks, Back, scrolling and keyboard access. Set `BROWSER=webkit` for the iPhone browser profile.

Run `node qa/menu-route.cjs` against the local server on port 4193 to check the shared menu at 320 and 390 px, browser history, host reentry, an invite in a fresh browser, dealing and reconnection. Set `ARTIFACTS` to a directory to capture the forms.

From the project root, run `node online/local.mjs` in one terminal, then `node qa/multiplayer.cjs` in another. This checks a complete local two-seat game across separate browser contexts, guest recovery, private prompts, final scores, rematch, and a six-seat opening. Use `node --test online/*.test.mjs` for the room protocol and private-view tests. These tests never send data to the live room service.

## Browser suite

Start `python3 -m http.server 4180`. In another terminal, run the suite against the game at `/` and the review pages. To test another deployment, change the base URL and keep the trailing slash.

```sh
base=http://127.0.0.1:4180/
(set -e
for test in viewport hand-fans keyboard hand-gestures resume spectator closing family-e2e card-gallery review
do
  node "qa/$test.cjs" "$base"
done)
```

| Script | Deal seeds | What to check |
| --- | --- | --- |
| viewport | 0.315 × 2³² | First hand, team and prompt on screen at 12 sizes |
| keyboard | 5913 | Real keypresses, focus, FastPass, Step and hidden scores |
| hand-fans | 187, 1607 | Count Ruby’s hand before and after Costco, watch it close, then play Investor. Check mobile, desktop, six seats and reduced motion. |
| hand-gestures | 9046 | Costco, scrolling, hold to read, interruptions and drag placement |
| resume | 1835 | Refresh during Rally, defense, Dining and Final swap, then finish |
| spectator | 81 | Due Diligence and Rally ticker, secret throws and stable hands |
| closing | 45 and 465 from v31, 4045, 20159, 7, 5 from v32 | Six-seat checkpoints, Defender eligibility, swaps and Chef replacement |
| family-e2e | 0 by default | Mouse at two seats, touch at four, keyboard activation at six, scores, replay and rematch |
| card-gallery | — | `cards.html`, 20 roles, 90 copies, direct card selection, zoom and flips |
| review | — | `review.html`, `guide.html`, welcome screen and `report.html` puzzle at five widths |

After deck or bot changes, verify each seed still reaches the intended decisions. Only `family-e2e` accepts a custom unsigned 32-bit `SEED`. Pair any profile with two through six seats.

```sh
node qa/compact-hand.cjs "$base"
node qa/hand-gestures.cjs "$base" 320 568
node qa/spectator.cjs "$base" 768
node qa/closing.cjs "$base" 390
node qa/family-e2e.cjs "$base" small:2 tablet:3 landscape:5
PACE=Normal TRACE=1 SEED=0 node qa/family-e2e.cjs "$base" mouse:2
RECAP=1 node qa/family-e2e.cjs "$base" touch:4
LIVE=1 REDUCE=1 node qa/family-e2e.cjs "$base" keyboard:6
```

Full games default to Fast and use varied rivals. Use Normal or Learn for pacing, `TRACE` for choices, `RECAP` for turn summaries, `LIVE` for live scoring and `REDUCE` for reduced motion. Failure screenshots go to the system temporary directory. Set `ARTIFACTS` to an existing directory for full-game and review screenshots.

## Print and offline delivery

These checks need no server. Print preflight uses Python packages from `packaging/requirements.txt` and Chromium. The ZIP check requires `unzip`. Pass the actual exported paths.

```sh
python3 qa/print-preflight.py
node qa/card-gallery.cjs ../Des-of-All-Trades-Gallery.html
node qa/review-kit.cjs ../Des-of-All-Trades.zip
```

For the separate Easy Flip order, run `python3 packaging/check-mpc.py` from the repository root. See the [MPC archive](../print/mpc-v21/README.md) for print details.

Preflight checks the ordered deck, print book, family guide, box models in `boxes.html` and all seven wraps. The offline checks open the standalone gallery and test the recipient’s journey from `Start here.html` through a first play, guide, report, gallery, boxes and backs.


## Loading and hosting

Run `npm ci && npm run build && npm run check:worker` for release checks. The test imports the generated Worker, compares the served bytes with the original media, checks cache validation and rejects private paths. It limits the compressed Worker to 3 MiB and the full set of table thumbnails to one tenth the size of the print sources.

For a cold first deal comparison, serve revision `53fb4f4` on port 4240 and this revision on port 4180, both with Python’s static HTTP server. Run `node qa/first-deal.cjs http://127.0.0.1:4240/ http://127.0.0.1:4180/` with Playwright and Chromium available. It opens a fresh mobile browser context for each URL and checks that the four cards match. The returning-player flag skips onboarding in a fresh cache. The run used Defender, Jockey, Contractor and Chef.

| Browser response bodies through the first deal | Previous | v36 |
| --- | ---: | ---: |
| WebP images including cover | 3,472,340 B | 706,032 B |
| Recorded card sounds | 239,502 B | 0 B |
| Total | 4,222,139 B | 1,256,661 B |
| Requests with nonempty bodies | 78 | 82 |

These are local static response sizes without HTTP headers. Actual load times vary with hosting, caching, hardware and network speed. Recorded card sounds load on first use. All 16 thumbnails warm in the background in this measurement, with a maximum of two speculative requests at once. Data saver disables that work. The previous build loaded only the visible cards, at print resolution. Close-ups now use separate larger images.

Run `node qa/hand-focus.cjs` for an offline desktop and touch check of card close-ups, keyboard selection, cancel, play, and drag from the enlarged card.

Run `node qa/onboarding.cjs` against the static server on port 4180 for the first-time flow. It checks four viewport sizes, walkthrough replay and returning players. At 320px it also delays and fails artwork requests while checking that the inline placeholders remain visible.

Run `node qa/benchmark-server.mjs` to compare unchanged room polls at 2, 4 and 6 players. This measures the data passed from SQLite to the server. Browser polling responses were already small.
