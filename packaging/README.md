# Rebuild Des of All Trades

**For printing, use the [current Minuteman files](../print/README.md).** Card builds refresh the production deck. Box proofs and historical archives stay separate from the approved 32.5 mm tuck box.

Run these commands from the repository root. Use Python 3.11 or newer, Node.js 24 or newer, npm, Chromium or Google Chrome, and `unzip` for the offline check.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r packaging/requirements.txt
npm install --no-save --package-lock=false playwright
python3 packaging/rebuild.py
```

If the browser is outside your search path, set `CHROMIUM_PATH` to its executable before building. The builder starts a temporary loopback server for the card gallery. It reads the local Bungee and Bitter fonts from `fonts/samples/title/bungee.woff2`, `fonts/samples/body/bitter.woff2` and `fonts/samples/body/bitter-bold.woff2`. Keep these files with the artwork.

## Choose a build

The full build refreshes print files in `design/lineup/`, models in `design/boxes/` and the offline review kit at `../Des-of-All-Trades.zip`. Use it after changing a cover, card back or shared artwork.

| Flag | When to use it |
| --- | --- |
| `--boxes` | Refresh all seven 90-card 3D mockups, the 90-card Headliner wrap, original 72-card PrintVie wraps, guides and comparison sheets without changing the archived print book. |
| `--minuteman` | Regenerate the gallery PNGs, swipe review, 20-front PDF and Minuteman deck from the game. Verify the deck without rebuilding with `python3 packaging/minuteman.py --check`. |
| `--cards` | Card copy, counts, face layout or guide changed. Rebuild the 90-card faces, PDFs, guide and gallery sheet. The 72-card box and archive kit remain separate. |
| `--package-only` | Only the digital game or review notes changed. Reuse existing print files and faces to assemble the offline kit. |
| `--output PATH` | Choose a different ZIP destination in any mode. Generated assets still go into the repository. |

Choose at most one shortcut. The full build also runs `packaging/test-pair.py` to create `design/lineup/test-pair.pdf`. This optional single-sided US Letter insert stays separate from the 72-card deck and print book. To regenerate just the insert from existing faces, run `python3 packaging/test-pair.py`.

## Review the card fronts

Run `python3 packaging/swipe.py` after exporting the 20 printed faces. This builds `swipe.html` and `design/lineup/review-20.pdf` in a shared review order. The page layout lives in `packaging/swipe-template.html`. The physical deck order and card counts stay independent. Run `node qa/swipe.cjs` with the local server on port 4180 to check both modes.

## Edit the sources

- **Cards** — Edit `data` and `copies` in `lineup-cards.mjs`. Keep the 20 role IDs stable and counts totaling 90. Faces use `dream/<id>.webp`, `dream-face.mjs` and `lineup.css`. For a rule change, update `lineup.mjs`, `lineup-ai.mjs` and the relevant scenarios too.
- **Covers** — Headliner uses `artwork/posters/headliner.png` and its matching `packaging/posters/headliner.webp` in the guides. The six other editions and all supporting portraits use the current card art in `dream/<id>.webp`. Adjust colors, crops and panel layout in `packaging/edition.cjs`. The 3D models are visual mockups. For the 90-card box, run `EDITION=headliner node packaging/edition.cjs /tmp/press90 --print90` followed by `python3 packaging/printvie90.py --input /tmp/press90/headliner`. Use the supplied 32.5 mm template in `templates/printvie-poker-90.pdf` at its native position. Only the proof contains guides. Keep 72-card wraps separate. Each cover features six of seven approved roles, with each role omitted once across the set. Keep rosters in sync with `packaging/build-models.py` and `qa/print-preflight.py`.
- **Guide** — Edit the printed rules and examples in `packaging/family-guide.py`. Check the same rules in `lineup.md`, `guide.mjs` and `intro.mjs`. Edit the score sheet in `design/lineup/scorepad.py`.

## Verify before sharing

```sh
node --test lineup-scenarios.mjs *.test.mjs
python3 qa/print-preflight.py
node qa/review-kit.cjs ../Des-of-All-Trades.zip
```

Pass the actual ZIP path if you changed the destination. See [the QA guide](../qa/README.md) for gallery, keyboard and touch checks. Inspect the longest abilities in `design/lineup/card-lineup.png` and the folds on each changed wrap. Print a front and back at actual size with long-edge duplex on US Letter. Check alignment and measure a trimmed card at 2½ × 3½ inches, equivalent to 750 × 1050 pixels at 300 dpi.

## One download for the whole set

The review page links to a GitHub tag archive. Its root contains the contents of the review ZIP so the recipient unzips just once. The source code stays on main. For a new release, use a new kit tag in both the review page and the main README. Build and check the local ZIP first. The following commands create a separate local snapshot without switching branches or staging any changes.

```sh
tree=$(python3 packaging/kit-tree.py ../Des-of-All-Trades.zip)
kit=$(git commit-tree "$tree" -m "Family kit built from $(git rev-parse HEAD)")
git tag family-kit-vNN "$kit"
```

Once the tag is published, download the link in the review page. GitHub gives the folder a different name. Verify every file inside, then test the extracted version offline.

```sh
python3 packaging/kit-tree.py ../Des-of-All-Trades.zip --verify /tmp/download.zip
node qa/review-kit.cjs /tmp/download.zip
```

### Printable instructions

Run `python3 packaging/booklet.py` with PyMuPDF and the archived MPC booklet PNGs present. This builds the one-sheet Letter Z-fold, the six-panel reading PDF and the cover thumbnail under `design/lineup`. The web guide keeps its extended card reference. Verify the folded size is 2½ × 3½ inches and the reading order is cover, then steps 1–5. Leave the MPC originals unchanged.
