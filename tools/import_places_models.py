"""Repack already-authorised Places photoModel JSON into portable Society modules.
Input: one JSON per model from Places (full or near-only), no network access required.
The geometry remains the same near LOD; 512px normal/ORM maps reduce residency.
"""
import base64,io,json,pathlib,sys
from PIL import Image
source=pathlib.Path(sys.argv[1])
dest=pathlib.Path(__file__).resolve().parents[1]/'assets'/'cc0'
dest.mkdir(parents=True,exist_ok=True)
for ident in ('armchair','canape','cup','saucer','teapot','tilttop','bust','candelabra'):
    file=source/(ident+'.json')
    if not file.exists():continue
    raw=file.read_text().replace('\n','')
    data=json.loads(raw)
    assert data['id']==ident and data['licence']=='CC0' and data['credit']=='Poly Haven'
    data['lods']=data['lods'][1:2] if ident=='candelabra' else data['lods'][:1] if ident!='teapot' else []
    for mat in data['mats']:
        for key in ('nrm','orm'):
            if not mat.get(key):continue
            im=Image.open(io.BytesIO(base64.b64decode(mat[key].split(',',1)[1]))).convert('RGB')
            if max(im.size)>512:im.thumbnail((512,512),Image.Resampling.LANCZOS)
            buf=io.BytesIO();im.save(buf,'WEBP',quality=94,method=6)
            mat[key]='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
    text='// Poly Haven CC0; repacked from Places photoModel. See docs/MODEL_CREDITS.md.\nexport const '+ident.upper()+'='+json.dumps(data,separators=(',',':'))+';\n'
    (dest/(ident+'.js')).write_text(text)
    print(ident,len(text))
