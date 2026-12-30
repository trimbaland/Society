"""Collect only the files the VR library scene loads, as a small static site for a headset test.

The files are copied unchanged from the committed sources. The rest of the game, its full
recording and the artwork sources are left out. The output still needs a trusted HTTPS address; this script hosts nothing.
"""
import pathlib,re,shutil,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
IMPORT=re.compile(r"""(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]""")
LOCAL=re.compile(r"""(?:src|href)="\./([^"]+\.(?:js|css|svg))\"""")
AUDIO=re.compile(r"'\./(assets/audio/[^']+)'")
STUB='<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=./library.html"><title>Society</title><a href="./library.html">Open the library scene</a>\n'
def files():
    found=[];todo=LOCAL.findall((ROOT/'library.html').read_text())
    while todo:
        rel=todo.pop()
        if rel in found:continue
        found.append(rel)
        if rel.startswith(('src/','story/')) and rel.endswith('.js'):
            source=(ROOT/rel).read_text();todo+=AUDIO.findall(source)
            for dep in IMPORT.findall(source):
                todo.append((ROOT/rel).parent.joinpath(dep).resolve().relative_to(ROOT).as_posix())
    return sorted(found+['vendor/LICENSE-three.txt','docs/MODEL_CREDITS.md','docs/MATERIAL_CREDITS.md','docs/CHARACTER_CREDITS.md'])
def build(output):
    if output.exists() and any(output.iterdir()):raise SystemExit(f'{output} is not empty')
    for rel in files():
        (output/rel).parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/rel,output/rel)
    html=(ROOT/'library.html').read_text()
    (output/'library.html').write_text(html.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta name="robots" content="noindex">',1))
    for name in ('index.html','text.html'):(output/name).write_text(STUB)
    (output/'.nojekyll').write_text('')
    print(f"{sum(p.stat().st_size for p in output.rglob('*') if p.is_file())/1e6:.1f} MB in {output}")
if __name__=='__main__':build(pathlib.Path(sys.argv[1] if len(sys.argv)>1 else ROOT/'dist'/'quest-test').resolve())
