"""Assets shared by the offline game and card gallery."""
from pathlib import Path
import base64
import json
import mimetypes
import re

ROOT = Path(__file__).resolve().parent
# Accept nested stylesheets as well as versioned root-level links.
STYLE = re.compile(r'''<link\b[^>]*href=["']([\w./-]+\.css)(?:\?[^'"]*)?["'][^>]*>''', re.I)
FONT_TYPES = {'.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf', '.otf':'font/otf'}
def read(name):
    return (ROOT / name).read_text(encoding='utf-8')

def uri(name):
    mime = FONT_TYPES.get(Path(name).suffix.lower()) or mimetypes.guess_type(name)[0] or 'application/octet-stream'
    data = base64.b64encode((ROOT / name).read_bytes()).decode('ascii')
    return f'data:{mime};base64,{data}'

def inline(value):
    return json.dumps(value, ensure_ascii=False).replace('</', r'<\/')

def dream_art():
    # Use the same path keys as the web client. Missing roles fail at build time.
    paths = [f'dream/{i}.webp' for i in range(20)] + [f'sounds/{i}.mp3' for i in [*range(16),17,18,19]]
    paths.append('packaging/posters/headliner.webp')
    return {path: uri(path) for path in paths}

def css(name):
    def embed(match):
        path=match[2].strip()
        if path.startswith(('data:', '#')):
            return match[0]
        asset = re.split('[?#]', path)[0]
        base = ROOT if asset.startswith('/') else (ROOT / name).parent
        path = (base / asset.lstrip('/')).resolve().relative_to(ROOT).as_posix()
        return 'url("'+uri(path)+'")'
    return re.sub(r'''url\(\s*(['"]?)([^)'"]+)\1\s*\)''', embed, read(name), flags=re.I)

def page(name):
    html = read(name)
    body = html.split('<body>', 1)[1].split('<script', 1)[0]
    styles = STYLE.findall(html)
    if name=='index.html' and (ROOT/'turn.css').is_file() and 'turn.css' not in styles:
        styles.append('turn.css')
    return dict(body=body,styles=styles)
