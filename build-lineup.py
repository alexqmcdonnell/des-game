"""Build the portable, icon-only Dream Team game.

Run python3 build-lineup.py [output.html] from any directory. No dependencies.
"""
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent
LIVE = "https://alexqmcdonnell.github.io/des-game/"
IMPORT = re.compile(r"""from\s*['"]\./([\w-]+)\.mjs(?:\?[^'"]*)?['"]""")


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def stylesheet(name):
    # Shared arcade styles also serve illustrated games with custom fonts.
    source = re.sub(r"@font-face\s*\{[^}]*\}", "", read(name))
    source = re.sub(r"(?<= )comic(?=\s*[;}])", "system-ui,sans-serif", source)
    source = re.sub(r"(?<= )bar(?=\s*[;}])", "system-ui,sans-serif", source)
    if re.search(r"@import|url\s*\(", source, re.I):
        raise ValueError(f"External asset in {name}")
    return source


def client():
    js = read("arcade.mjs")
    # Leave the shared UI intact but omit the game picker and dynamic router.
    start = js.index("const catalog=")
    controls = js.index("const $=", start)
    key = js.index("const key=", controls)
    launch = js.index("function launch(", key)
    return (js[:start] + js[controls:key] +
            "import * as game from './lineup.mjs'\nconst key='lineup'\n"
            "const url=()=>''\nlaunch(game)\n" + js[launch:])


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
    css = "\n".join(map(stylesheet, ("table.css", "arcade.css", "reveal.css", "lineup.css")))
    sources = json.dumps(modules(), ensure_ascii=False).replace("</", r"<\/")
    html = """<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>Des Dream Team • Des Decisions</title>
<style>""" + css + "</style></head><body>" + body + """
<script>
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
    print(f"{output} • Des Dream Team • {output.stat().st_size:,} bytes")


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT.parent / "Dream-Team.html")
