"""Cut the owner's commissioned fabric sheet into repeating swatches: assets/characters/fabrics.js."""
import base64,json,pathlib,cv2,numpy as np
R=pathlib.Path(__file__).resolve().parents[1];S=cv2.imread(str(R/'assets/art-source/commission/fabrics.jpg'))[...,::-1].astype(np.float32)
def tile(x,y,w,h,m): # overlap the edges by m so the swatch repeats
    a=S[y:y+h+m,x:x+w+m].copy();t=np.linspace(0,1,m,dtype=np.float32);t=t*t*(3-2*t)
    a[:,:m]=a[:,:m]*t[None,:,None]+a[:,w:w+m]*(1-t[None,:,None]);a=a[:,:w];a[:m]=a[:m]*t[:,None,None]+a[h:h+m]*(1-t[:,None,None]);return a[:h]
def flat(a,s=40,k=1.): # take out the photographer's light, keep the weave
    b=np.pad(a,((160,160),(160,160),(0,0)),'wrap');l=cv2.GaussianBlur(b,(0,0),s)[160:-160,160:-160];return a-(l-l.mean((0,1)))*k
def to(a,rgb,gain=1.):m=a.mean((0,1));l=(a@np.float32([.3,.59,.11]))[...,None];l=1+(l/l.mean()-1)*gain;return np.clip(np.float32(rgb)*(l*.6+a/m*.4),0,255)
C={'velvet':to(flat(tile(20,20,500,500,48),30,.86),(66,26,74),.9),'embroidery':np.clip(tile(582,6,520,520,40)*1.28+4,0,255),'fans':np.clip(tile(1299,232,288,230,14)*1.35+3,0,255),
   'crepe':to(flat(tile(20,596,500,500,48)),(46,46,51)),'herringbone':to(flat(tile(596,596,500,500,48)),(40,50,72)),'barathea':to(flat(tile(1172,596,500,500,48)),(84,24,36))}
o={}
for k,a in C.items():
    s=(512,512) if k!='fans' else (512,408);a=cv2.resize(a,s,interpolation=cv2.INTER_CUBIC).clip(0,255);ok,b=cv2.imencode('.jpg',a[...,::-1],[1,86]);o[k]='data:image/jpeg;base64,'+base64.b64encode(b).decode()
f=R/'assets/characters/fabrics.js';f.write_text('// Commissioned for Society by its owner (AI-generated sheet, December 2026); cut by tools/pack_fabrics.py.\nexport const FABRICS='+json.dumps(o)+';\n');print(f.stat().st_size//1024,'KB')
