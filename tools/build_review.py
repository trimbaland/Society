"""Build two portable, offline review pages directly from the committed app sources.

No network dependency or package installation. The small, deliberately strict module
wrapper supports the named imports/exports this project uses; unsupported syntax
fails the build. The production website remains unmodified.
"""
import pathlib,re,sys,zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
IMPORT=re.compile(r"^import\s+\{([^}]+)\}\s+from\s+['\"]([^'\"]+)['\"];\s*$",re.M)
EXPORT=re.compile(r"^export\s+(const|let|var|(?:async )?function|class)\s+([A-Za-z_$][\w$]*)",re.M)
def js_bundle(entry):
    modules={}
    def load(rel):
        if rel in modules:return
        source=(ROOT/rel).read_text()
        dependencies=[]
        def imp(m):
            dep=(ROOT/rel).parent.joinpath(m[2]).resolve().relative_to(ROOT).as_posix()
            dependencies.append(dep)
            return f"const {{{m[1]}}}=__modules[{dep!r}];"
        source=IMPORT.sub(imp,source)
        names=[]
        def exp(m):
            names.append(m[2]);return f"{m[1]} {m[2]}"
        source=EXPORT.sub(exp,source)
        if re.search(r"^\s*(?:import|export)\s+",source,re.M):raise ValueError(f"Unsupported module syntax: {rel}")
        for d in dependencies:load(d)
        modules[rel]=f"__modules[{rel!r}]=(()=>{{\n{source}\nreturn {{{','.join(names)}}};\n}})();"
    load(entry)
    return "(()=>{const __modules=Object.create(null);\n"+"\n".join(modules.values())+"\n})();"
def inline_tag(value,tag):
    # Avoid literal HTML-script terminators inside inlined assets.
    return re.sub(r'</'+tag,r'<\\/'+tag,value,flags=re.I)
def build(output):
    output.mkdir(parents=True,exist_ok=True)
    names={'text.html':'Society-Phone-Review.html','library.html':'Society-Library-Review.html'}
    css=(ROOT/'src/style.css').read_text()
    vendor=(ROOT/'vendor/three.min.js').read_text()
    # Original module graph and original UI, not a separate mock story.
    for source,entry in [('text.html','src/app.js'),('library.html','src/library.js')]:
        html=(ROOT/source).read_text().replace('<html lang="en-GB">','<html lang="en-GB" data-review="portable">')
        html=re.sub(r'<link\s+[^>]*(?:rel="manifest"|rel="icon")[^>]*>','',html)
        html=html.replace('<link rel="stylesheet" href="./src/style.css">','<style>'+inline_tag(css,'style')+'</style>')
        if source=='library.html':
            html=html.replace('<script src="./vendor/three.min.js"></script>','<script>'+inline_tag(vendor,'script')+'</script>')
        code=js_bundle(entry)
        for old,new in names.items():
            code=code.replace('./'+old,'./'+new)
            html=html.replace('./'+old,'./'+new)
        html=html.replace(f'<script type="module" src="./{entry}"></script>','<script>'+inline_tag(code,'script')+'</script>')
        if 'type="module" src=' in html or './src/style.css' in html:raise ValueError('External runtime dependency left in '+source)
        (output/names[source]).write_text(html)
    notes='''Society portable review: open Society-Phone-Review.html or Society-Library-Review.html directly in a modern browser. Keep both files together for navigation. No internet connection or installation is needed for the flat preview. Browser file-origin storage varies; the two files may not share local saves, and either may refuse storage. WebXR immersive mode requires serving the regular repository build on trusted HTTPS; this portable package is not a native Quest app. No commercial or public release.'''
    (output/'README.txt').write_text(notes+'\n')
    with zipfile.ZipFile(output.parent/'Society-Portable-Review.zip','w',zipfile.ZIP_DEFLATED,compresslevel=9) as archive:
        for name in [*names.values(),'README.txt']:archive.write(output/name,name)
if __name__=='__main__':build(pathlib.Path(sys.argv[1] if len(sys.argv)>1 else ROOT/'evidence'/'portable').resolve())
