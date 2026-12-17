"""Build the portable, full-art Dream Team game.

Run python3 build-lineup.py [output.html] [--six] from any directory. No dependencies.
"""
from pathlib import Path
import re
import sys
from bundle import css, dream_art, inline, page, read

ROOT = Path(__file__).resolve().parent
LIVE = "https://alexqmcdonnell.github.io/des-game/"
IMPORT = re.compile(r"""from\s*['"]\./([\w-]+)\.mjs(?:\?[^'"]*)?['"]""")


def client():
    js = read("arcade.mjs")
    # Preserve the client's art helpers. Only replace game selection and routing.
    js = re.sub(r"^const key=new URLSearchParams\(location\.search\).*", "const key='lineup'", js, flags=re.M)
    if "--six" in sys.argv:
        js = re.sub(r"^ const six=.*", " const six=true", js, flags=re.M)
    start = js.index("if(!Object.hasOwn(catalog,key))")
    launch = js.index("function launch(", start)
    return js[:start] + "import * as game from './lineup.mjs'\nlaunch(game)\n" + js[launch:]


def modules():
    # Same local module strategy as bundle.py. Dependencies precede consumers.
    sources = {}
    pending = set()

    def collect(name):
        if name in sources:
            return
        if name in pending:
            raise ValueError(f"Circular import at {name}.mjs")
        pending.add(name)
        js = client() if name == "arcade" else read(name + ".mjs")
        for dep in IMPORT.findall(js):
            collect(dep)
        sources[name] = js
        pending.remove(name)

    collect("arcade")
    return sources


def build(output):
    body = read("index.html").split("<body>", 1)[1].split("<script", 1)[0]
    body = body.replace('href="./"', f'href="{LIVE}"')
    if LIVE not in body:
        raise ValueError("Game navigation changed. Check the Games link.")
    styles = "\n".join(css(name) for name in page("index.html")["styles"] if name != "shelf.css")
    sources = inline(modules())
    html = """<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>Des of All Trades • Des Decisions</title>
<style>""" + styles + "</style></head><body>" + body + """
<script>
const art = """ + inline(dream_art()) + """
window.artURL = path => art[path]
const sources = """ + sources + r"""
const urls = Object.create(null)
for (const [name, source] of Object.entries(sources)) {
  const js = source.replace(/from\s*['"]\.\/([\w-]+)\.mjs(?:\?[^'"]*)?['"]/g,
    (_, id) => 'from "' + urls[id] + '"')
  urls[name] = URL.createObjectURL(new Blob([js], {type: 'text/javascript'}))
}
import(urls.arcade)
</script></body></html>
"""
    output.write_text(html, encoding="utf-8")
    print(f"{output} • Des of All Trades • {output.stat().st_size:,} bytes")


if __name__ == "__main__":
    paths = [arg for arg in sys.argv[1:] if arg != "--six"]
    filename = "Des-of-All-Trades-Six.html" if "--six" in sys.argv else "Des-of-All-Trades.html"
    build(Path(paths[0]) if paths else ROOT.parent / filename)
