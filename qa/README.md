# Regression checks

Run commands from the repository root with Node.js 22 or newer. Browser checks use the Playwright Node package and Chromium. Set `CHROMIUM_PATH` if Chromium is outside `/usr/bin/chromium`. Phone and tablet profiles emulate touch in Chromium. Check Safari separately on a device.

## Rules and bot games

```sh
node --test lineup-scenarios.mjs *.test.mjs
node lineup-test.mjs 24
node simulations/attack-check.mjs 2304
```

The first command covers card interactions, saves, recaps, motion and scoring. The second runs 24 seeded games per four-player lineup. For a specific table, try `node lineup-test.mjs 120 balanced,rush,attack`. The last command runs 2,304 games each at two, four and six seats.

## Online tables

From the project root, run `node online/local.mjs` in one terminal, then `node qa/multiplayer.cjs` in another. This checks a complete local two-seat game across separate browser contexts, guest recovery, private prompts, final scores, rematch, and a six-seat opening. Use `node --test online/*.test.mjs` for the room protocol and private-view tests. These tests never send data to the live room service.

## Browser suite

Start `python3 -m http.server 4180`. In another terminal, run the suite against the game at `/` and the review pages. To test another deployment, change the base URL and keep the trailing slash.

```sh
base=http://127.0.0.1:4180/
(set -e
for test in viewport hand-fans keyboard hand-gestures resume jump spectator closing family-e2e card-gallery review
do
  node "qa/$test.cjs" "$base"
done)
```

| Script | Deal seeds | What to check |
| --- | --- | --- |
| viewport | 0.315 × 2³² | First hand, team and prompt on screen at 12 sizes |
| keyboard | 2372 | Real keypresses, focus, FastPass, Step and hidden scores |
| hand-fans | 187, 1607 | Count Ruby’s hand before and after Costco, watch it close, then play Spreadsheet. Check mobile, desktop, six seats and reduced motion. |
| hand-gestures | 9046 | Costco, scrolling, hold to read, interruptions and drag placement |
| resume | 1835 | Refresh during Rally, defense, Dinner and Final swap, then finish |
| jump | 1835, 15, 136 | To my move stops for reactions, Dinner, Doctor and final scoring |
| spectator | 81 | Audit progress, paired bot throws, secret choices and stable controls |
| closing | 45 and 465 from v31, 4045, 20159, 7, 5 from v32 | Six-seat checkpoints, Defender eligibility, swaps and Chef replacement |
| family-e2e | 0 by default | Mouse at two seats, touch at four, keyboard activation at six, scores, replay and rematch |
| card-gallery | — | `cards.html`, 16 roles, 72 copies, attack filter, zoom and flips |
| review | — | `review.html`, `guide.html`, welcome screen and `report.html` puzzle at five widths |

After deck or bot changes, verify each seed still reaches the intended decisions. Only `family-e2e` accepts a custom unsigned 32-bit `SEED`. Pair any profile with two through six seats.

```sh
node qa/hand-gestures.cjs "$base" 320 568
node qa/jump.cjs "$base" desktop
node qa/spectator.cjs "$base" 768
node qa/closing.cjs "$base" 390
node qa/family-e2e.cjs "$base" small:2 tablet:3 landscape:5
PACE=Normal TRACE=1 SEED=0 node qa/family-e2e.cjs "$base" mouse:2
MIXED=1 RECAP=1 node qa/family-e2e.cjs "$base" touch:4
LIVE=1 REDUCE=1 node qa/family-e2e.cjs "$base" keyboard:6
```

Full games default to Fast. Use Normal or Learn for pacing, `TRACE` for choices, `MIXED` for varied rivals, `RECAP` for turn summaries, `LIVE` for live scoring and `REDUCE` for reduced motion. Failure screenshots go to the system temporary directory. Set `ARTIFACTS` to an existing directory for full-game and review screenshots.

## Print and offline delivery

These checks need no server. Print preflight uses Python packages from `packaging/requirements.txt` and Chromium. The ZIP check requires `unzip`. Pass the actual exported paths.

```sh
python3 qa/print-preflight.py
node qa/card-gallery.cjs ../Des-of-All-Trades-Gallery.html
node qa/review-kit.cjs ../Des-of-All-Trades.zip
```

Preflight checks the ordered deck, print book, family guide, box models in `boxes.html` and all seven wraps. The offline checks open the standalone gallery and test the recipient’s journey from `Start here.html` through a first play, guide, report, gallery, boxes and backs.
