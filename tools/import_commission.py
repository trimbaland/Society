"""Prepares the seven pictures the owner commissioned (28 Dec 2026): keys out backgrounds, removes colour spill, crops, packs.
Usage: python3 tools/import_commission.py   (reads assets/art-source/commission, writes assets/estate/commission.js)"""
import base64,io,json,pathlib
import numpy as np
from PIL import Image,ImageFilter
R=pathlib.Path(__file__).resolve().parents[1];S=R/'assets/art-source/commission';out={}
def load(n):return np.asarray(Image.open(S/(n+'.jpg')).convert('RGB')).astype(np.float32)
def pack(n,im,q=88):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6,exact=True);out[n]=b.getvalue();print(n,im.size,len(b.getvalue())//1024,'KB')
def key(a,kind,lo,hi,keep=None,green=False):
    bg=np.median(a[:12,:].reshape(-1,3),0);m=(a[...,1]-np.maximum(a[...,0],a[...,2])) if kind=='green' else (np.minimum(a[...,0],a[...,2])-a[...,1])
    al=1-np.clip((m-lo)/(hi-lo),0,1);c=np.where(al[...,None]>.05,(a-(1-al[...,None])*bg)/np.maximum(al[...,None],.05),a)
    c=np.clip(c,0,255)
    if kind=='green':c[...,1]=np.minimum(c[...,1],np.maximum(c[...,0],c[...,2]))
    else:
        # Magenta spill lifts blue as well as red, which leaves and bark never do: take both back by the blue excess.
        al=np.clip((al-.30)/.70,0,1);edge=np.asarray(Image.fromarray((al*255).astype(np.uint8)).filter(ImageFilter.MinFilter(9)))<250
        x=np.maximum(0,c[...,2]-(keep or .72)*c[...,1])
        if keep:x=np.where(edge&(c[...,1]<150)&(c[...,0]>c[...,2]*.95),x,0)   # flowers: only the shaded rim, never the petals
        ratio=bg[0]/bg[2];red=np.maximum(np.minimum(c[...,0],c[...,1]*(.92 if not keep else 1.02)),c[...,0]-ratio*x);c[...,0]=np.where(x>0,red,c[...,0]);c[...,2]-=x
        if green:c[...,0]=np.where(edge,np.minimum(c[...,0],c[...,1]*1.04),c[...,0])   # no autumn tips in July
    # Spread the edge colour outwards so shrunken copies do not pick up the old background.
    solid=al>.6;fill=c*solid[...,None];w=solid.astype(np.float32);cur=np.where(solid[...,None],c,0)
    for r in (2,4,8,16):
        f=np.stack([np.asarray(Image.fromarray(fill[...,i].astype(np.uint8)).filter(ImageFilter.BoxBlur(r))) for i in range(3)],-1).astype(np.float32);k=np.asarray(Image.fromarray((w*255).astype(np.uint8)).filter(ImageFilter.BoxBlur(r))).astype(np.float32)/255
        need=(cur.sum(-1)==0)&(k>.02);cur[need]=np.clip(f[need]/k[need][:,None],0,255)
    rgb=np.where((al>.6)[...,None],c,cur);return np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8)
h=key(load('house'),'green',40,170);pack('houseFront',Image.fromarray(h[28:1022,212:1516]),90)
t=key(load('trees'),'magenta',50,130,green=True);pine=key(load('trees'),'magenta',50,130)
beech=key(load('trees'),'magenta',70,132,.95)
def cut(a,box,n,q=88):
    s=a[box[1]:box[3],box[0]:box[2]];ys,xs=np.where(s[...,3]>90);x0,x1,y0,y1=xs.min()-3,xs.max()+4,ys.min()-3,ys.max()+1;pack(n,Image.fromarray(s[max(0,y0):y1,max(0,x0):x1]),q)
for n,b,src in (('treeOak',(40,60,610,540),t),('treeLime',(680,30,1060,545),t),('treeCedar',(1150,50,1670,540),t),('treeBeech',(60,580,560,1100),beech),('treeChestnut',(620,580,1120,1100),t),('treePine',(1200,570,1620,1105),pine)):cut(src,b,n,86)
g=key(load('garden'),'magenta',55,122,green=True);gf=key(load('garden'),'magenta',70,122,.86)
for n,b in (('topiaryCone',(170,20,410,550)),('topiarySpiral',(710,20,980,550)),('topiaryBall',(1180,100,1620,520)),('urnGeranium',(50,600,530,1080)),('roseBush',(580,640,1100,1070)),('flowerBed',(1120,590,1680,1085))):cut(g if n.startswith('topiary') else gf,b,n,88)
p=load('park');top=p[:26].reshape(-1,3).mean(0);fade=np.clip(np.arange(p.shape[0])/150,0,1)[:,None,None]**.8;p=top+(p-top)*fade
pack('parkland',Image.fromarray(p.clip(0,255).astype(np.uint8)),86);sky='#%02x%02x%02x'%tuple(int(v) for v in top)
pack('drawingWall',Image.fromarray(load('drawing').astype(np.uint8)),88)
w=load('hall').astype(np.uint8);pack('hallWall',Image.fromarray(w[8:1152,22:1704]),88)
b=load('bookcases');b=np.clip(b*1.35,0,255).astype(np.uint8);pack('caseDoors',Image.fromarray(b[908:1120,362:664]),90);pack('casePilaster',Image.fromarray(b[20:893,1018:1060]),92);pack('caseFrieze',Image.fromarray(b[22:64,708:1022]),92)
(R/'assets/estate/commission.js').write_text('// Pictures commissioned by the owner for Ashbourne; prepared by tools/import_commission.py.\nexport const SKY='+json.dumps(sky)+';\nexport const COMMISSION='+json.dumps({k:'data:image/webp;base64,'+base64.b64encode(v).decode() for k,v in out.items()},separators=(',',':'))+';\n')
print(sum(map(len,out.values()))//1024,'KB',sky)
for n,v in out.items():(pathlib.Path('/tmp/w/com')/(n+'.webp')).write_bytes(v) if pathlib.Path('/tmp/w/com').exists() else None
