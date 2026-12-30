"""Cut the owner's three later fabric sheets into repeating swatches: assets/characters/cloth-visitors.js, cloth-day.js and cloth-more.js.
Each cell's own repeat is found by sliding the cloth over itself, so that a printed pattern joins without a ghost."""
import base64,json,pathlib,cv2,numpy as np
R=pathlib.Path(__file__).resolve().parents[1]
TONE={'scarlet':(.74,.78,.86),'paisley':(.86,.86,.9)} # lamps and tone mapping push strong reds towards neon
def cell(S,c,r):return S[r*576+14:(r+1)*576-14,c*576+14:(c+1)*576-14] # clear of the neighbouring swatches
def step(a,lo,m): # the shift, along x, at which the cloth best matches itself, taking the longest of the good ones
    g=cv2.GaussianBlur(a,(0,0),2.5).mean(2);g=g-cv2.GaussianBlur(g,(0,0),40);W=g.shape[1];e=np.array([np.abs(g[:,:m]-g[:,w:w+m]).mean() for w in range(lo,W-m)]);good=np.where(e<=e.min()*1.06)[0];return lo+int(good[-1])
def flat(a,s=60):
    l=cv2.GaussianBlur(a,(0,0),s,borderType=cv2.BORDER_REFLECT);return a-(l-l.mean((0,1)))
def tile(a,m=36):
    w=step(a,250,m);h=step(a.transpose(1,0,2),250,m);t=np.linspace(0,1,m,dtype=np.float32);t=t*t*(3-2*t);b=a[:h+m,:w+m].copy()
    b[:,:m]=b[:,:m]*t[None,:,None]+a[:h+m,w:w+m]*(1-t[None,:,None]);b=b[:,:w];top=b[h:h+m].copy();b[:m]=b[:m]*t[:,None,None]+top*(1-t[:,None,None]);return b[:h]
def pack(sheet,names,out):
    S=cv2.imread(str(R/f'assets/art-source/commission/{sheet}.jpg'))[...,::-1].astype(np.float32);o={}
    for i,k in enumerate(names):
        a=tile(flat(cell(S,i%3,i//3)))*np.float32(TONE.get(k,(1,1,1)));print(k,a.shape[1],a.shape[0]);a=cv2.resize(a,(512,512*a.shape[0]//a.shape[1]),interpolation=cv2.INTER_AREA).clip(0,255);b=cv2.imencode('.jpg',a[...,::-1],[1,86])[1];o[k]='data:image/jpeg;base64,'+base64.b64encode(b).decode()
    f=R/f'assets/characters/{out}.js';f.write_text('// Commissioned for Society by its owner (AI-generated sheet, December 2026); cut by tools/pack_wardrobe.py.\nexport const FABRICS='+json.dumps(o)+';\n');print(out,f.stat().st_size//1024,'KB')
if __name__=='__main__':
    pack('colour-fabrics',['brocade','peacock','scarlet','paisley','beads','sprig'],'cloth-visitors')
    pack('day-fabrics',['tweed','flannel','linen','lilac','jade','ticking'],'cloth-day')
    pack('more-fabrics',['damask','aqua','camel','stripe','eyelet','livery'],'cloth-more')
