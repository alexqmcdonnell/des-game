# Rebuild Des of All Trades

Run these commands from the repository root. Use Python 3.11 or newer, Node.js 22 or newer, npm, Chromium or Google Chrome, and `unzip` for the offline check.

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
| `--cards` | Card copy, counts, face layout or guide changed. Rebuild the print materials and kit using existing backs and box assets. |
| `--package-only` | Only the digital game or review notes changed. Reuse existing print files and faces to assemble the offline kit. |
| `--output PATH` | Choose a different ZIP destination in any mode. Generated assets still go into the repository. |

Choose at most one shortcut. The full build also runs `packaging/test-pair.py` to create `design/lineup/test-pair.pdf`. This optional single-sided US Letter insert stays separate from the 72-card deck and print book. To regenerate just the insert from existing faces, run `python3 packaging/test-pair.py`.

## Edit the sources

- **Cards** — Edit `data` and `copies` in `lineup-cards.mjs`. Keep the 16 role IDs stable and counts totaling 72. Faces use `dream/<id>.webp`, `dream-face.mjs` and `lineup.css`. For a rule change, update `lineup.mjs`, `lineup-ai.mjs` and the relevant scenarios too.
- **Covers** — Replace the matching `artwork/posters/<slug>.png`. Adjust colors, crops and panel layout in `packaging/edition.cjs`. Supporting portraits use `artwork/tall/<id>.png`. Each cover features six of seven approved roles, with each role omitted once across the set. Keep rosters in sync with `packaging/build-models.py` and `qa/print-preflight.py`.
- **Guide** — Edit the printed rules and examples in `packaging/family-guide.py`. Check the same rules in `lineup.md`, `guide.mjs` and `intro.mjs`. Edit the score sheet in `design/lineup/scorepad.py`.

## Verify before sharing

```sh
node --test lineup-scenarios.mjs *.test.mjs
python3 qa/print-preflight.py
node qa/review-kit.cjs ../Des-of-All-Trades.zip
```

Pass the actual ZIP path if you changed the destination. See [the QA guide](../qa/README.md) for gallery, keyboard and touch checks. Inspect the longest abilities in `design/lineup/card-lineup.png` and the folds on each changed wrap. Print a front and back at actual size with long-edge duplex on US Letter. Check alignment and measure a trimmed card at 2½ × 3½ inches, equivalent to 750 × 1050 pixels at 300 dpi.
