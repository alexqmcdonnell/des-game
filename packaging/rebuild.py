"""Regenerate all current physical and digital deliverables from the repository.

Run python3 packaging/rebuild.py. Pass --minuteman for the production deck and swipe proofs,
or --package-only when only gameplay or notes have changed since printing.
Neither mode publishes, commits, or installs anything.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Thread

ROOT = Path(__file__).resolve().parents[1]
PRINT = ROOT/'design/lineup'
PY = sys.executable


class LocalFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(*cmd, **env):
    print('+', *cmd, flush=True)
    subprocess.run(cmd, cwd=ROOT, env={**os.environ, **env}, check=True)


def build(stage, args):
    if not args.package_only:
        if not args.cards and not args.boxes and not args.minuteman:
            run('node', 'packaging/trades-back.mjs')
            run(PY, 'packaging/print-backs.py')
        if not args.cards and not args.minuteman:
            art = stage/'panels'
            run('node', 'packaging/edition.cjs', art)
            run(PY, 'packaging/build-models.py', '--variants', art)
            run('node', 'packaging/edition.cjs', stage/'press90', '--print90', EDITION='headliner')
            run(PY, 'packaging/printvie90.py', '--input', stage/'press90'/'headliner')
            # The original printer panels use a smaller die and different cast.
            legacy = stage/'panels-72'
            run('node', 'packaging/edition.cjs', legacy, '--72')
            run(PY, 'packaging/box-wrap.py', '--input', legacy)
        # Loopback only. The print export reads the real gallery with local fonts.
        handler = partial(LocalFiles, directory=str(ROOT))
        with ThreadingHTTPServer(('127.0.0.1',0), handler) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            base = f'http://127.0.0.1:{server.server_port}/'
            try:
                if not args.boxes:
                    run('node', 'export-cards.cjs', '--url', base+'cards.html', '--png-only', '--dir', stage)
                    shutil.copytree(stage/'Cards', PRINT/'faces',dirs_exist_ok=True)
                    run(PY, 'packaging/swipe.py')
                    run(PY, 'packaging/minuteman.py')
                    if args.minuteman:
                        return
                run('node','packaging/overview.cjs',base)
                run('node','packaging/booklet.cjs',base+'guide.html')
                run(PY,'packaging/booklet.py')
            finally:
                server.shutdown()
        if args.boxes:
            run(PY, 'packaging/cover-book.py')
            run(PY, 'packaging/family-guide.py')
            return
        run(PY, 'packaging/print-deck.py', '--cards', stage/'Cards', '--letter-backs', PRINT/'home-backs.pdf')
        run(PY, "packaging/family-guide.py")
        run('node', 'print-dream.cjs', EXPORTED_CARDS=str(stage/'Cards'))
        if args.cards:
            run(PY, "build-gallery.py", stage)
            shutil.copyfile(stage/"Des-of-All-Trades-Sheet.png", PRINT/"card-lineup.png")
            return
        run(PY, 'packaging/cover-book.py', '--back', stage/'Cards/Card Back.png')
        run(PY, 'design/lineup/scorepad.py')
        run(PY, 'packaging/book.py')
        run(PY, 'packaging/test-pair.py')
        run(PY, 'packaging/report.py')
        run('node', 'lineup-matrix.mjs')
    else:
        shutil.copytree(PRINT/'faces', stage/'Cards')
    run(PY, 'build-lineup.py', stage/'lineup.html')
    run(PY, 'build-gallery.py', stage, DES_KIT='1')
    shutil.copyfile(stage/'Des-of-All-Trades-Sheet.png', PRINT/'card-lineup.png')
    run(PY,'packaging/offline-boxes.py',stage)
    run(PY,'packaging/review-pack.py',stage,'--output',args.output.resolve())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    version = parser.add_mutually_exclusive_group()
    version.add_argument('--boxes', action='store_true')
    version.add_argument('--minuteman', action='store_true')
    version.add_argument('--cards', action='store_true')
    version.add_argument('--package-only', action='store_true')
    parser.add_argument('--output', type=Path, default=ROOT.parent/'Des-of-All-Trades.zip')
    args = parser.parse_args()
    if 'CHROMIUM_PATH' not in os.environ:
        binary = shutil.which('chromium') or shutil.which('google-chrome')
        if not binary:
            parser.error('Point CHROMIUM_PATH to an installed Chromium or Google Chrome executable.')
        os.environ['CHROMIUM_PATH'] = binary
    with TemporaryDirectory() as tmp:
        build(Path(tmp),args)
