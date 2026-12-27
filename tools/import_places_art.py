"""Bring the owner's own Places materials, paintings, cut-outs and CC0 furniture into Society.
Usage: python3 tools/import_places_art.py <clone of trimbaland/Places>
Writes assets/estate/*.webp (unchanged tiles) and assets/estate/furniture.js (geometry only; maps beside it)."""
import base64,io,json,pathlib,re,subprocess,sys
from PIL import Image
P=pathlib.Path(sys.argv[1]);O=pathlib.Path(__file__).resolve().parents[1]/'assets/estate';O.mkdir(exist_ok=True)
TILES={
 '45_country_tex_data.js':'damask parquet velvetO brocade needle brick charlog embers fireplace rug gilt cornice rose books china bluew pEarl pLady pVic pLand photos book news',
 '36_lib_tex_data.js':'mahog velvet brass leather burl marble linen meadow bark',
 '76_lb_tex_data.js':'gilding cartouche corner railing blueDam roseVel aubusson runner hydW hydP hedge lawn bigTree capital fringe pleat portrait pastoral stillLife statue border bough limestone globe cmarble flags books:books2',
 '91_vn_tex_data.js':'damask:damaskGold damaskG emper balus lime plaster calac grime',
 '250_vg_tex_data.js':'red:marbleRed green:marbleGreen parquet:parquetV gravel:gravelV'}
kb=0
for f,names in TILES.items():
    s=(P/'src'/f).read_text()
    for n in names.split():
        a,_,b=n.partition(':');m=re.search(r"(?<![A-Za-z0-9_])"+a+r"\s*:\s*['\"]data:image/webp;base64,([^'\"]+)",s);assert m,(f,a);d=base64.b64decode(m.group(1));(O/f'{b or a}.webp').write_bytes(d);kb+=len(d)//1024
# id: level of detail, map size
MODELS={'delft':(1,384),'ewer':(1,256),'vasewhite':(1,256),'candle1':(1,256),'candle3':(1,256),'chess':(1,384),'cushion1':(1,384),'cushion2':(1,0),'goblet':(1,256),'fern':(1,512),'plantstand':(1,256),'fauteuil':(0,512),'easychair':(1,512),'horse':(1,256),'burlbowl':(1,256),'vaseflowers':(1,384),'pomegranate':(1,256),'lemon':(1,192),'wickerbasket':(1,384),'specs':(1,192),'sugar':(1,0),'teaplate':(1,0),'brasspot':(1,256),'geranium':(1,512),'camera':(1,256)}
out={}
for k,(lod,size) in MODELS.items():
    s=(P/'models'/f'{k}.js').read_text();d,_=json.JSONDecoder().raw_decode(s[s.index('{"'):]);assert d['licence']=='CC0',k
    mats=[]
    for m in d['mats']:
        q=dict(name=m['name'],ref=m.get('ref'))
        if m.get('map') and size:
            im=Image.open(io.BytesIO(base64.b64decode(m['map'].split(',',1)[1])));im.thumbnail((size,size),Image.LANCZOS);n=f'm_{k}'+('_'+m['name'] if len(d['mats'])>1 else '');im.save(O/(n+'.webp'),'WEBP',quality=84,method=6);q['map']=n;kb+=(O/(n+'.webp')).stat().st_size//1024
        mats.append(q)
    out[k]=dict(dim=d['dim'],flames=d.get('flames'),mats=mats,slots=d['lods'][lod]['slots'])
# Grand pieces (CC0-derived geometry, materials bound here)
s=subprocess.run(['node','-e',"globalThis.modelsData=d=>process.stdout.write(JSON.stringify(d.pieces));eval(require('fs').readFileSync(process.argv[1],'utf8'))",str(P/'src/136_ge_models_data.js')],capture_output=True,text=True,check=True).stdout
g=json.loads(s)
for k,lod in (('club_chair',1),('bergere',1),('commode',1),('chandelier_salon',1)):
    out[k]=dict(dim=None,grand=True,mats=[dict(name=q['slot']) for q in g[k][lod]['slots']],slots=g[k][lod]['slots'],bounds=g[k][lod]['bounds'])
(O/'furniture.js').write_text('// CC0 furniture geometry (Poly Haven), repacked from the owner\'s Places project by tools/import_places_art.py.\nexport const FURNITURE='+json.dumps(out,separators=(',',':'))+';\n')
print('textures KB',kb,'geometry KB',(O/'furniture.js').stat().st_size//1024,len(list(O.glob('*.webp'))),'files')
