"""Stage the small Wi-Fi edition using the exact browser and server sources."""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = Path(sys.argv[1]).resolve()
if DEST.exists() and any(DEST.iterdir()):
    raise SystemExit("Choose an empty output directory")

files = set()
def add(name):
    if name in files:
        return
    files.add(name)
    path = ROOT / name
    dst = DEST / name
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(path, dst)
    if path.suffix == '.mjs':
        for src in re.findall(r"""(?:from\s*|import\()['"](\.\.?/[^?'"]+)""", path.read_text()):
            add((path.parent / src).resolve().relative_to(ROOT).as_posix())
    if path.suffix == '.html':
        for src in re.findall(r'href="([^?"]+\.css)',path.read_text()):
            add(src)
    if path.suffix == '.css':
        for src in re.findall(r'''url\(['"]?([^?'")]+)''',path.read_text()):
            if src.startswith('data:'):
                continue
            add(src[1:] if src.startswith('/') else (path.parent / src).resolve().relative_to(ROOT).as_posix())

for name in ('index.html','online.html','arcade.mjs','online/local.mjs','online/drizzle/0000_rooms.sql',
             'online/node.mjs','online/README.md','packaging/posters/headliner.webp','sounds/CREDITS.md','Anton-OFL.txt',
             'BarlowCondensed-OFL.txt','barlow.txt','fonts/samples/body/bitter-OFL.txt','fonts/samples/title/bungee-OFL.txt'):
    add(name)
for i in range(20):
    add(f'dream/{i}.webp')
    if i != 16: add(f'sounds/{i}.mp3')

if (ROOT / 'dream/web/cover.webp').exists():
    add('dream/web/cover.webp')
    for i in range(20):
        add(f'dream/web/{i}.webp')
        add(f'dream/web/large/{i}.webp')

(DEST / 'START HERE.txt').write_text("""Des of All Trades  ·  Home Wi-Fi edition

On one computer, install Node.js 24 from https://nodejs.org/
Connect all players to the same trusted home Wi-Fi.

Windows   Double-click Host.cmd
Mac       Run bash Host.command in this folder
Linux     Run node online/local.mjs --lan in this folder

Open the address shown in the window. Choose a name and create a table.
Copy the invitation link to the other players. Their phones only need a browser.
Keep this window open. Closing it ends all games.
""")
(DEST / 'Host.cmd').write_bytes(b'@echo off\r\ncd /d "%~dp0"\r\nnode online/local.mjs --lan\r\npause\r\n')
launcher = DEST / 'Host.command'
launcher.write_text('#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nnode online/local.mjs --lan\n')
launcher.chmod(0o755)
print(len(files), 'game files')
