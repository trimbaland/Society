"""Packs the estate images that the rooms use into one module, so a phone makes one request instead of a hundred."""
import base64,json,pathlib,re,sys
R=pathlib.Path(__file__).resolve().parents[1];O=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else R/'assets/estate'
code=(R/'src/kit3d.js').read_text()+(R/'src/rooms3d.js').read_text();used=set(re.findall(r"put\('(\w+)'",code))|{'candle1','candle3','lemon','pomegranate'}
fur=json.loads((R/'assets/estate/furniture.js').read_text().split('FURNITURE=',1)[1].rstrip(';\n'));fur={k:v for k,v in fur.items() if k in used or k.startswith(('bergere','commode'))}
maps={m['map'] for v in fur.values() for m in v['mats'] if m.get('map')};out={}
for f in sorted(O.glob('*.webp')):
    n=f.stem
    if n in maps or (not n.startswith('m_') and re.search(r"(?<![\w])"+n+r"(?![\w])",code)):out[n]='data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode()
(R/'assets/estate/furniture.js').write_text('// CC0 furniture geometry (Poly Haven), repacked from the owner\'s Places project by tools/import_places_art.py and pack_estate.py.\nexport const FURNITURE='+json.dumps(fur,separators=(',',':'))+';\n')
(R/'assets/estate/art.js').write_text('// The owner\'s photographic materials and paintings (Places), plus CC0 furniture maps; packed by tools/pack_estate.py.\nexport const ART='+json.dumps(out,separators=(',',':'))+';\n')
print(len(out),'images',sorted(fur),(R/'assets/estate/art.js').stat().st_size//1024,'KB; furniture',(R/'assets/estate/furniture.js').stat().st_size//1024)
