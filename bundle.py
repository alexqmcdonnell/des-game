"""Build one self-contained, solo-only HTML page, with no external dependencies.
Run python3 bundle.py [path/to/Des-Game-Night.html] from any working directory.
"""
from pathlib import Path
import base64
import json
import mimetypes
import re
import sys

ROOT = Path(__file__).resolve().parent
# Accept nested stylesheets as well as versioned root-level links.
STYLE = re.compile(r'''<link\b[^>]*href=["']([\w./-]+\.css)(?:\?[^'"]*)?["'][^>]*>''', re.I)
FONT_TYPES = {'.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf', '.otf':'font/otf'}
OUTPUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / 'Des-Game-Night.html'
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
    paths = [f'dream/{i}.webp' for i in range(16)] + [f'sounds/{i}.mp3' for i in range(16)]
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
    if name=='sevens.html' and (ROOT/'sevens.css').is_file() and 'sevens.css' not in styles:
        styles.append('sevens.css')
    return dict(body=body.replace('href="./"', 'href="#shelf"'), styles=styles)

def client(name):
    js = read(name+'.mjs')
    # Keep all table navigation within the local document.
    js = js.replace('href="?game=', 'href="#game=')
    js = js.replace('href="sevens.html"', 'href="#game=seven"')
    js = js.replace('new URLSearchParams(location.search)', 'new URLSearchParams(location.hash.slice(1))')
    js = re.sub(r"""import\(['"]\./['"]\s*\+\s*key\s*\+\s*['"]\.mjs[^'"]*['"]\)""",
                'import(window.soloModules[key])',js)
    js = re.sub(r'(&nbsp; / &nbsp; )?<a href="design/sevens/current.pdf".*?</a>', '',js)
    # The two UIs use template literals and string concatenation respectively.
    js = js.replace("'faces/art'+id+'.webp'","window.artURL('faces/art'+id+'.webp')")
    js = js.replace("""src="cards/p'+(i-1)+'.webp" """,
                    """src="'+window.artURL('cards/p'+(i-1)+'.webp')+'" """)
    js = re.sub(r'src="((?:faces|cards)/[^"]+\.webp)"',
                lambda m: 'src="${window.artURL(`'+m[1]+'`)}"',js)
    return js

def build():
    modules = {}
    pending = set()
    pages = {'arcade': page('index.html'), 'table': page('sevens.html')}
    styles = {name:css(name) for name in sorted({s for p in pages.values() for s in p['styles']})}
    arcade = client('arcade')
    keys = re.findall(r'^\s*(\w+)\s*:\s*\[', arcade.split('const $=',1)[0],re.M)
    if not keys or 'window.soloModules[key]' not in arcade:
        raise ValueError('Game catalog or loader changed. Update the offline routing.')
    def collect(name):
        if name in modules:
            return
        if name in pending:
            raise ValueError(f'Circular import in {name}.mjs')
        pending.add(name)
        js = client(name) if name in pages else read(name+'.mjs')
        for dep in re.findall(r"""from\s*['"]\./([\w-]+)\.mjs""", js):
            collect(dep)
        pending.remove(name)
        modules[name] = js
    for name in [*keys,*pages]:
        collect(name)
    art={f.relative_to(ROOT).as_posix():uri(f.relative_to(ROOT).as_posix())
         for f in sorted([*(ROOT/'faces').glob('*.webp'), *(ROOT/'cards').glob('p[0-2].webp')])}
    art.update(dream_art())
    art['packaging/posters/premiere.webp']=uri('packaging/posters/premiere.webp')
    html="""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'">
<title>Des Decisions • Game Night</title>
<style id="theme"></style></head>
<body><script>
""" + 'const pages='+inline(pages)+', css='+inline(styles)+', sources='+inline(modules)+', art='+inline(art)+';\n' + r"""
const route=new URLSearchParams(location.hash.slice(1)).get('game')==='seven'?'table':'arcade'
const page=pages[route]
document.getElementById('theme').textContent=page.styles.map(name=>css[name]).join('\n')
document.body.innerHTML=page.body
if(route==='table')document.title='Des Decisions • Three Sevens'
window.artURL=path=>art[path]
const urls=window.soloModules=Object.create(null)
for(const [name,source] of Object.entries(sources)){
 const module=source.replace(/from\s*['"]\.\/([\w-]+)\.mjs(?:\?[^'"]*)?['"]/g,(_,id)=>'from "'+urls[id]+'"')
 urls[name]=URL.createObjectURL(new Blob([module],{type:'text/javascript'}))
}
window.addEventListener('hashchange',()=>location.reload())
import(urls[route])
</script></body></html>
"""
    OUTPUT.write_text(html,encoding='utf-8')
    print(f'{OUTPUT} • {len(keys)+1} games • {OUTPUT.stat().st_size:,} bytes')

if __name__=='__main__':
    build()
