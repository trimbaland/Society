"""Generate deterministic irradiance atlas from the genuine runtime mesh.  No browser/GPU necessary."""
import base64,hashlib,io,json,pathlib,subprocess,tempfile,sys,re
ROOT=pathlib.Path(__file__).resolve().parents[1]
INPUTS=['src/room.js','src/decor.js','src/surfaces.js','src/lighting.js','src/models.js','src/static-bake.js','assets/materials/period.js','tools/export_bake.mjs','tools/bake_room.cpp','tools/bake_room.py']+[p.relative_to(ROOT).as_posix() for p in sorted((ROOT/'assets/cc0').glob('*.js'))]
sig=hashlib.sha256()
for f in INPUTS:sig.update(f.encode()+b'\0'+(ROOT/f).read_bytes())
signature=sig.hexdigest()
dest=ROOT/'assets/materials/light-bake.js'
if '--check' in sys.argv:
 assert signature in dest.read_text(),'Stale light bake; rerun tools/bake_room.py'
 print('Baked input signature verified',signature);sys.exit()
from PIL import Image,ImageFilter
with tempfile.TemporaryDirectory() as tmp:
 tmp=pathlib.Path(tmp);bin=tmp/'scene.bin';raw=tmp/'light.raw';exe=tmp/'baker';samples=tmp/'samples.bin';keys=tmp/'keys.json';vertex=tmp/'vertex.raw';lights=tmp/'lights.bin'
 subprocess.run(['node',str(ROOT/'tools/export_bake.mjs'),str(bin),str(samples),str(keys),str(lights)],check=True)
 subprocess.run(['g++','-O3','-std=c++17',str(ROOT/'tools/bake_room.cpp'),'-o',str(exe)],check=True)
 N=160;subprocess.run([str(exe),str(bin),str(raw),str(N),str(samples),str(vertex),str(lights)],check=True)
 data=raw.read_bytes();assert len(data)==N*N*3*6
 maps={}
 for i,name in enumerate(['floor','north','south','west','east','ceiling']):
    im=Image.frombytes('RGB',(N,N),data[i*N*N*3:(i+1)*N*N*3]);im=im.filter(ImageFilter.GaussianBlur(.65));buf=io.BytesIO();im.save(buf,'PNG',optimize=True)
    maps[name]='data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()
    print(name,im.getextrema())
 layout=json.loads(keys.read_text());rgb=vertex.read_bytes();assert len(rgb)==sum(int(x.split(':')[0])*3 for x in layout)
 furnishings={'keys':layout,'rgb':base64.b64encode(rgb).decode()}
 dest.write_text('// Generated offline by tools/bake_room.py; linear diffuse irradiance: architecture and static furnishings.\nexport const BAKE='+json.dumps({'signature':signature,'maps':maps,'furnishings':furnishings},separators=(',',':'))+';\n')
 print('Bake written',dest.stat().st_size,signature)
