"""Make a two-sheet, short-edge duplex booklet from the web instructions."""
from pathlib import Path
import fitz

dest = Path("design/lineup")
with fitz.open(dest / "instruction-booklet.pdf") as src, fitz.open() as out:
    assert len(src) == 8
    assert all(abs(p.rect.width - 396) < 1 and abs(p.rect.height - 612) < 1 for p in src)
    for pair in [(8, 1), (2, 7), (6, 3), (4, 5)]:
        sheet = out.new_page(width=792, height=612)
        for i, n in enumerate(pair):
            sheet.show_pdf_page(fitz.Rect(i * 396, 0, (i+1) * 396, 612), src, n-1)
    out.set_metadata({"title":"Des of All Trades | Print and fold on US Letter"})
    out.save(dest / "booklet-letter.pdf", garbage=4, deflate=True)
    src[0].get_pixmap(matrix=fitz.Matrix(1.5,1.5)).save(dest / "booklet-cover.png")
