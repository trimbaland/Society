"""Pack the original neutral Thomas GLB into a compact, reproducible web mesh.
Supports this deliberately constrained single-node, embedded glTF 2.0 format.
The nine-bone skin is an authored procedural approximation, not a production rig.
"""
import base64, hashlib, io, json, pathlib, struct
import numpy as np
from PIL import Image

ROOT=pathlib.Path(__file__).resolve().parents[1]
src=ROOT/'assets/characters/source/Thomas-raw.glb'
raw=src.read_bytes()
magic,version,length=struct.unpack_from('<4sII',raw)
assert magic==b'glTF' and version==2 and length==len(raw)
chunks={}
offset=12
while offset<len(raw):
    size,kind=struct.unpack_from('<I4s',raw,offset);offset+=8
    chunks[kind]=raw[offset:offset+size];offset+=size
doc=json.loads(chunks[b'JSON']);binary=chunks[b'BIN\0']
assert not doc.get('extensionsRequired') and len(doc['meshes'])==1 and len(doc['nodes'])==1
node=doc['nodes'][0]
assert node['mesh']==0 and not any(k in node for k in ('matrix','translation','rotation','scale','skin'))
prim,=doc['meshes'][0]['primitives']
assert prim.get('mode',4)==4
def view(i):
    v=doc['bufferViews'][i];assert v['buffer']==0
    start=v.get('byteOffset',0);return binary[start:start+v['byteLength']]
def accessor(i,typ,component):
    a=doc['accessors'][i];assert a['type']==typ and a['componentType']==component and 'sparse' not in a
    dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2'}[component])
    dim={'SCALAR':1,'VEC2':2,'VEC3':3}[typ]
    v=doc['bufferViews'][a['bufferView']]
    b=view(a['bufferView']);off=a.get('byteOffset',0)
    stride=v.get('byteStride',dim*dt.itemsize)
    assert off+stride*(a['count']-1)+dim*dt.itemsize<=len(b)
    result=np.ndarray((a['count'],dim),dtype=dt,buffer=b,offset=off,strides=(stride,dt.itemsize)).copy()
    assert np.isfinite(result).all()
    return result
p=accessor(prim['attributes']['POSITION'],'VEC3',5126)
n=accessor(prim['attributes']['NORMAL'],'VEC3',5126)
uv=accessor(prim['attributes']['TEXCOORD_0'],'VEC2',5126)
idx=accessor(prim['indices'],'SCALAR',doc['accessors'][prim['indices']]['componentType']).ravel()
assert len(p)==len(n)==len(uv) and len(p)<65536 and len(idx)==60000 and idx.max()<len(p)
lo=p.min(0);hi=p.max(0);p=(p-np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]))*(1.77/(hi[1]-lo[1]))
n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-10)
def b64(a):return base64.b64encode(a.tobytes()).decode()
def quant(a):
    mn=a.min(0);r=a.max(0)-mn
    return b64(np.round(np.clip((a-mn)/np.maximum(r,1e-10),0,1)*65535).astype('<u2')),np.stack((mn,r),1).ravel().tolist()
pos,qp=quant(p);uvs,qu=quant(uv)
slot=dict(n=len(p),tris=len(idx)//3,pos=pos,qp=qp,nrm=b64(np.round(n*127).astype('i1')),uv=uvs,qu=qu,idx=b64(idx.astype('<u2')),i32=False)
# Anchor positions in actor local coordinates, glTF forward +Z, Y up. Parent indices.
bones=[dict(name='root',parent=-1,at=[0,0,0]),dict(name='spine',parent=0,at=[0,.99,-.015]),dict(name='head',parent=1,at=[0,1.52,-.035])]
for side in [-1,1]:
    prefix='left' if side<0 else 'right';base=len(bones)
    bones += [dict(name=prefix+'Upper',parent=1,at=[side*.176,1.435,-.015]),dict(name=prefix+'Lower',parent=base,at=[side*.285,1.176,.015]),dict(name=prefix+'Hand',parent=base+1,at=[side*.37,.954,.035])]
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
x,y,z=p.T;ax=np.abs(x)
# Near shoulders the weight transition follows the lateral silhouette; separately
# weighted hands and forearms keep coat tails and trouser legs attached to root.
threshold=.182+ .027*(1-smooth(1.13,1.42,y))
arm=smooth(threshold-.02,threshold+.032,ax)*smooth(.69,.77,y)*(1-smooth(1.46,1.51,y))
to_fore=1-smooth(1.10,1.25,y);to_hand=1-smooth(.91,1.02,y)
head=smooth(1.49,1.555,y);spine=smooth(.82,1.11,y)
w=np.zeros((len(p),len(bones)),dtype='f4')
w[:,0]=(1-arm)*(1-spine)
w[:,1]=(1-arm)*spine*(1-head)
w[:,2]=(1-arm)*spine*head
for side,start in [(-1,3),(1,6)]:
    a=arm*(x*side>0)
    w[:,start]=a*(1-to_fore);w[:,start+1]=a*to_fore*(1-to_hand);w[:,start+2]=a*to_fore*to_hand
order=np.argsort(-w,axis=1)[:,:4]
weights=np.take_along_axis(w,order,axis=1)
weights/=weights.sum(1,keepdims=True)
qw=np.floor(weights*255+.5).astype('i2')
qw[:,0]+=255-qw.sum(1)
assert qw.min()>=0 and qw.max()<=255 and (qw.sum(1)==255).all()
def packed_image(ref,maxsize,quality):
    t=doc['textures'][ref['index']];im=doc['images'][t['source']]
    assert 'bufferView' in im and 'uri' not in im
    with Image.open(io.BytesIO(view(im['bufferView']))) as image:
        image=image.convert('RGB');image.thumbnail((maxsize,maxsize),Image.Resampling.LANCZOS)
        buf=io.BytesIO();image.save(buf,'JPEG',quality=quality,subsampling=0,optimize=True)
        return 'data:image/jpeg;base64,'+base64.b64encode(buf.getvalue()).decode()
material=doc['materials'][prim['material']];pbr=material['pbrMetallicRoughness']
data=dict(id='thomas',source='rodin-v2.5',sourceHash=hashlib.sha256(raw).hexdigest(),
          slot=slot,bones=bones,joints=b64(order.astype('u1')),weights=b64(qw.astype('u1')),
          map=packed_image(pbr['baseColorTexture'],1024,94),
          normal=packed_image(material['normalTexture'],1024,94),
          orm=packed_image(pbr['metallicRoughnessTexture'],512,93))
target=ROOT/'assets/characters/thomas.js'
target.write_text('export const THOMAS='+json.dumps(data,separators=(',',':'))+';\n')
print(f'{target.name}: {target.stat().st_size:,} bytes, {len(p):,} vertices, {len(idx)//3:,} triangles, {len(bones)} bones; source {data["sourceHash"]}')
