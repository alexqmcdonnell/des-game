# Minuteman print order

Use these two PDFs together at **100% scale**. The deck follows the current game. The approved tuck box stays the same for this 90-card format.

| File | Production instructions |
| --- | --- |
| [90 cards](Des-Minuteman-90-Cards.pdf) · 180 pages | Print double-sided. Odd pages are fronts and each following even page is its Lattice back. Trim at the crop marks to 2½ × 3½ inches and round the corners after cutting. The 3¼ × 4¼ inch pages include the marks, ⅛ inch bleed and navy to the edges. |
| [Tuck box](Des-Minuteman-Tuck-Box.pdf) · 3 pages | **Print page 1 only.** Page 2 aligns to the artwork for cutting and scoring. Magenta means cut and cyan means score. Page 3 is the original template for reference only. The box fits a 32.5 mm stack. |

## Keeping the deck current

When a card changes, run `python3 packaging/rebuild.py --minuteman` from the repository root with the [packaging dependencies](../packaging/README.md). This exports the actual gallery, updates the swipe proofs, then verifies every printed side against the exported pixels and the game's copy counts. Use `python3 packaging/minuteman.py --check` to recheck the PDF against the saved PNGs. Check the new words visually at trim size. The [gallery](https://desgame.ca/cards.html) links to each card’s first page.

The [original order](https://github.com/alexqmcdonnell/des-game/tree/2d3dee8/print) is preserved in Git for matching a previous print run. Before changing the box, check the stack thickness and die. Send page 1 as artwork and keep pages 2–3 for finishing and reference.
