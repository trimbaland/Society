"""Carves the great hall's stone, leather, oak and carpet as height fields, and packs them for the game.
Everything here is original: leaves, stems and mouldings are drawn from formulas, then shaded by how deep each point lies.
Usage: python3 tools/build_hall_art.py [folder for previews]   (writes assets/estate/hall.js)
Where the owner has supplied a sheet (assets/art-source/commission/hall-*.jpg), sheets() cuts it up and it takes the place of the drawn one."""
import base64,io,json,pathlib,sys
import cv2,numpy as np
from PIL import Image
R=pathlib.Path(__file__).resolve().parents[1];out={};PI=np.pi;SS=2
class Relief:
    """A height field in which leaves, stems and bosses are laid over one another. Units: pixels of the finished picture."""
    def __init__(s,w,h,wrapx=False,wrapy=False):s.w,s.h,s.wx,s.wy=w,h,wrapx,wrapy;s.z=np.zeros((h*SS,w*SS),np.float32);s.id=np.zeros_like(s.z);s.tag=0
    def lay(s,x0,y0,x1,y1,f,tag=0):
        for ox in ((-s.w,0,s.w) if s.wx else (0,)):
            for oy in ((-s.h,0,s.h) if s.wy else (0,)):
                a,b,c,d=[int(v) for v in (max(0,(x0+ox)*SS),max(0,(y0+oy)*SS),min(s.w*SS,(x1+ox)*SS+1),min(s.h*SS,(y1+oy)*SS+1))]
                if a>=c or b>=d:continue
                Y,X=np.mgrid[b:d,a:c].astype(np.float32);z=f((X+.5)/SS-ox,(Y+.5)/SS-oy);q=s.z[b:d,a:c];m=z>q;q[m]=z[m];s.id[b:d,a:c][m]=tag
    def leaf(s,x,y,a,l,w,z=1.,lobes=3.5,curl=0.,base=.0,tag=1):
        """An acanthus or oak leaf: lobed edge, raised midrib, veins, and a tip that lifts. curl bends it sideways."""
        c,n=np.cos(a),np.sin(a);r=l*1.15+w
        def f(X,Y):
            u=((X-x)*c+(Y-y)*n)/l;v=(-(X-x)*n+(Y-y)*c)/w;v=v-curl*u*u*l/w
            t=np.clip(u,0,1);e=np.sin(PI*np.power(t,.72))**.8*(1-.42*np.abs(np.sin(PI*lobes*(t-.10*np.abs(v))))**2.2)+1e-3
            q=np.abs(v)/e;d=np.sqrt(np.clip(1-q*q,0,1));vein=.13*np.cos(2*PI*lobes*(t-.25*np.abs(v)))*np.clip(q*2,0,1);rib=.32*np.exp(-(v/.10)**2)*(1-t)
            return np.where((u>0)&(u<1)&(q<1),base+z*(d*(.55+.30*t)+vein*d+rib*d),-9)
        s.lay(x-r,y-r,x+r,y+r,f,tag)
    def ball(s,x,y,r,z=1.,base=0.,tag=1,flat=1.):s.lay(x-r,y-r,x+r,y+r,lambda X,Y:np.where((X-x)**2+(Y-y)**2<r*r,base+z*np.power(np.clip(1-((X-x)**2+(Y-y)**2)/r/r,0,1),.5*flat),-9),tag)
    def stem(s,pts,r0,r1=None,z=1.,base=0.,tag=2):
        r1=r0 if r1 is None else r1;p=np.asarray(pts,np.float32);n=len(p)-1
        for i in range(n):
            a,b=p[i],p[i+1];d=b-a;L=max(1e-6,float(d@d));ra,rb=r0+(r1-r0)*i/n,r0+(r1-r0)*(i+1)/n;m=max(ra,rb)+1
            def f(X,Y):
                t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1])/L,0,1);q=np.hypot(X-a[0]-t*d[0],Y-a[1]-t*d[1])/(ra+(rb-ra)*t);return np.where(q<1,base+z*np.sqrt(np.clip(1-q*q,0,1)),-9)
            s.lay(min(a[0],b[0])-m,min(a[1],b[1])-m,max(a[0],b[0])+m,max(a[1],b[1])+m,f,tag)
    def scroll(s,x,y,r,turn,way,z=1.,leaves=6,w=None,tag=1,stem=2):
        """A vine volute winding inwards, throwing leaves outwards and ending in a berry cluster."""
        w=w or r*.10;q=[]
        for i in range(41):t=i/40;a=turn+way*t*7.2;k=r*(1-.80*t**.85);q.append((x+np.cos(a)*k,y+np.sin(a)*k,a,k))
        for i in range(leaves):
            X,Y,a,k=q[int(3+i*30/max(1,leaves))];s.leaf(X,Y,a+way*.75,k*.62,k*.26,z*.9,2.5,way*.18,tag=tag);s.leaf(X,Y,a+PI-way*.5,k*.40,k*.17,z*.8,2.0,-way*.15,tag=tag)
        s.stem([v[:2] for v in q],w,w*.5,z,tag=stem);X,Y=q[-1][:2]
        for i in range(6):s.leaf(X,Y,i*PI/3,r*.24,r*.10,z,1.5,base=.1*z,tag=tag)
        s.ball(X,Y,r*.10,z*.8,.35*z,tag=stem)
    def rosette(s,x,y,r,n=6,z=1.,turn=0.,tag=1):
        for k,m in ((1,0),(.68,.5)):
            for i in range(n):s.leaf(x,y,turn+(i+m)*2*PI/n,r*k,r*.30*k,z,1.5,base=(1-k)*.8*z,tag=tag)
        s.ball(x,y,r*.2,.6*z,.75*z,tag=tag)
    def bar(s,x0,y0,x1,y1,z,bevel=2.,base=0.,tag=0):
        def f(X,Y):
            d=np.minimum(np.minimum(X-x0,x1-X),np.minimum(Y-y0,y1-Y));return np.where(d>0,base+z*np.clip(d/bevel,0,1)**.6,-9)
        s.lay(x0,y0,x1,y1,f,tag)
    def frame(s,m,w,z):
        for b in ((m,m,s.w-m,m+w),(m,s.h-m-w,s.w-m,s.h-m),(m,m,m+w,s.h-m),(s.w-m-w,m,s.w-m,s.h-m)):s.bar(*b,z,w*.45)
    def arch(s,x,y0,y1,half,rad,w,z,base=0.,tag=0):
        """A pointed arch standing on y1 (down the picture) with its springing at y0; rad is the radius of each side."""
        q=[(x-half,y1),(x-half,y0)];th=np.arccos((rad-half)/rad);L=[(x-half+rad-rad*np.cos(t),y0-rad*np.sin(t)) for t in np.linspace(0,th,14)];q+=L;q+=[(2*x-a,b) for a,b in L[::-1]]+[(x+half,y1)];s.stem(q,w,w,z,base,tag)
        return y0-rad*np.sin(th)
    def height(s):return s.z
def noise(w,h,cell,seed,wrap=True):
    r=np.random.default_rng(seed);n,m=max(2,round(h/cell)),max(2,round(w/cell));a=r.random((n,m)).astype(np.float32);a=np.pad(a,2,mode='wrap')
    k=cv2.resize(a,((m+4)*w//m,(n+4)*h//n),interpolation=cv2.INTER_CUBIC);x,y=2*w//m,2*h//n;return k[y:y+h,x:x+w]-.5
def shade(z,depth=14.,wrap=False):
    """How open each point is to the sky, at three sizes of hollow, with a little light from above."""
    b=cv2.BORDER_WRAP if wrap else cv2.BORDER_REPLICATE;o=np.ones_like(z)
    def blur(a,s):
        p=int(s*3)+1;q=cv2.copyMakeBorder(a,p,p,p,p,b if wrap and p<min(a.shape) else cv2.BORDER_REPLICATE);return cv2.GaussianBlur(q,(0,0),s)[p:-p,p:-p]
    for s,k in ((1.5,.45),(4.5,.55),(13,.50),(30,.28)):o-=k*np.clip(blur(z,s*SS)-z,0,1.2)
    y=cv2.Sobel(z,cv2.CV_32F,0,1,ksize=3)*depth/8/SS;x=cv2.Sobel(z,cv2.CV_32F,1,0,ksize=3)*depth/8/SS;lit=(1+y*.35)/np.sqrt(1+x*x+y*y)
    return np.clip(o,.12,1.1)*np.clip(.62+.42*lit,.35,1.25)
def small(a):return cv2.resize(a,(a.shape[1]//SS,a.shape[0]//SS),interpolation=cv2.INTER_AREA)
def save(n,a,q=88):
    a=np.clip(a,0,255).astype(np.uint8);b=io.BytesIO();Image.fromarray(a).save(b,'WEBP',quality=q,method=6,exact=True);out[n]=b.getvalue();print(n,a.shape,len(out[n])//1024,'KB')
    if len(sys.argv)>1:Image.fromarray(a).save(pathlib.Path(sys.argv[1])/(n+'.png'))
STONE=np.array([212,201,176],np.float32)
def stone(r,depth=14.,seed=1,wrap=False,cut=None):
    z=r.height();H,W=z.shape;s=shade(z,depth,wrap);g=1+.10*noise(W,H,90*SS,seed)+.07*noise(W,H,14*SS,seed+1)+.07*noise(W,H,2.2*SS,seed+2);c=STONE*(s*g)[...,None]
    warm=np.clip(1-s,0,1)[...,None];c=c*(1-warm*np.array([.02,.10,.22],np.float32))
    c=small(c)
    if cut is not None:on=cv2.dilate((z>cut).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)));c=np.dstack([c,small(on.astype(np.float32))*255]) # a rim of shaded ground goes with it
    return c
def carvings():
    # The front of the gallery: spears and banners crossed among oak leaves, the middle left plain for a painted shield.
    r=Relief(768,256);cx,cy=384,128
    for a in (-.30,-.14,.14,.30):
        for q in (-1,1):
            c,n=np.cos(a)*q,np.sin(a);r.stem([(cx-c*60,cy-n*60),(cx+c*330,cy+n*330)],5,5,.75);r.leaf(cx+c*318,cy+n*318,np.arctan2(n,c),52,13,1.1,.5,tag=2)
            if abs(a)>.2:
                for k in range(3):r.leaf(cx+c*(215-k*36),cy+n*(215-k*36),np.arctan2(n,c)+q*np.sign(a)*(1.15+.1*k),60,20,.62,1.0,.25*q)
    for q in (-1,1):
        r.scroll(cx+q*150,cy-52,50,PI/2-q*.6,q,1.15,6,5);r.scroll(cx+q*150,cy+54,50,-PI/2+q*.6,-q,1.15,6,5);r.scroll(cx+q*262,cy,46,PI/2*(1-q)+.4,q,1.1,6,4.5)
        for k in range(5):r.leaf(cx+q*(190+k*28),cy+(-1)**k*70,(0 if q>0 else PI)+(-1)**k*.55*q,58,21,1.0,3,.12)
        for y in (-1,1):r.rosette(cx+q*338,cy+y*84,25,5,1.1);r.leaf(cx+q*80,cy+y*92,(PI/2*y),30,15,.9)
    r.frame(0,12,1.7);r.frame(14,5,1.1);save('hallPanel',stone(r,16,3))
    # A running vine for the string courses. It repeats along its length.
    r=Relief(512,96,wrapx=True);t=np.linspace(-.05,1.05,140);r.stem(np.stack([t*512,48+17*np.sin(t*2*PI*2)],1),5.5,5.5,1.0)
    for i in range(8):
        x=(i+.5)*64;y=48+17*np.sin(x/512*4*PI);k=(-1)**i
        for a,l in ((-1.0,46),(-.2,50),(.75,44)):r.leaf(x,y+k*2,-PI/2*k+a*.95,l,19,1.15,2.5,.10*k)
        for a in range(3):r.ball(x+22+9*a%18,y-k*(16+7*(a//2)),6.5,.7,.6)
    r.bar(0,0,512,7,1.5,3);r.bar(0,89,512,96,1.5,3);save('hallVine',stone(r,14,7,True))
    # Leaves standing round a capital or a corbel, in two tiers. It repeats round the column.
    r=Relief(512,256,wrapx=True)
    for i in range(8):r.leaf(i*64+32,250,-PI/2,168,44,1.0,3.5)
    for i in range(8):r.leaf(i*64,256,-PI/2,212,42,1.25,3.5,.05);r.scroll(i*64+15,54,24,PI,1,1.35,3,4);r.scroll(i*64-15,54,24,0,-1,1.35,3,4)
    for i in range(8):r.leaf(i*64+32,258,-PI/2,104,40,1.6,3)
    r.bar(0,0,512,22,2.0,7);r.bar(0,246,512,256,1.6,4);save('hallLeaves',stone(r,18,11,True))
    # Between two arches of the arcade: a star in a ring among vines, broad above and narrow below.
    r=Relief(512,512);cx=256;r.stem([(cx+118*np.cos(a),150+118*np.sin(a)) for a in np.linspace(0,2*PI,60)],10,10,1.3)
    r.stem([(cx+98*np.cos(a),150+98*np.sin(a)) for a in np.linspace(0,2*PI,60)],4,4,.9)
    for i in range(6):a=i*PI/3-PI/2;r.stem([(cx+88*np.cos(a),150+88*np.sin(a)),(cx+48*np.cos(a+PI/6),150+48*np.sin(a+PI/6)),(cx+88*np.cos(a+PI/3),150+88*np.sin(a+PI/3))],5,5,1.0);r.leaf(cx,150,a,80,19,1.1,2.5)
    r.rosette(cx,150,34,6,1.3)
    for q in (-1,1):
        r.scroll(cx+q*188,66,54,PI/2+q*1.2,q,1.1,6,6);r.scroll(cx+q*150,282,46,-PI/2,-q,1.1,6,5)
        r.leaf(cx+q*130,216,PI/2-q*.9,74,24,1,3)
        for k in range(4):r.leaf(cx+q*8,300+k*46,PI/2-q*(.75-.1*k),82-k*13,24-k*3,1.1,3,.1*q)
    r.stem([(cx,268),(cx,500)],6,3,1.2);save('hallSpandrel',stone(r,16,13,cut=.10),86)
    # The family's achievement: an ash tree on a shield under a coronet, two stags' heads of leaves for supporters, a blank ribbon.
    r=Relief(512,512);sh=lambda X,Y,m=0:np.where((np.abs(X-256)<82-m)&(Y>150+m)&(Y<(345-m)-np.maximum(0,np.abs(X-256)-14)**2/62),1.,-9)
    for q in (-1,1):
        for k in range(6):r.leaf(256+q*(72+6*k),365-k*34,(0 if q>0 else PI)-q*(1.15-.16*k),118-5*k,34,1.0+.05*k,3.5,-.18*q)
        r.scroll(256+q*150,150,52,PI/2,-q,1.3,7,7);r.scroll(256+q*172,318,44,-PI/2,q,1.2,6,6)
        for k in range(4):r.leaf(256+q*(20+k*16),118,-PI/2+q*(.25+.3*k),66,17,1.1,2.5,.2*q)
    r.lay(160,140,352,360,lambda X,Y:sh(X,Y)*1.55);r.lay(160,140,352,360,lambda X,Y:np.where(sh(X,Y,10)>0,1.35,-9))
    m=(sh(*np.meshgrid((np.arange(512*SS)+.5)/SS,(np.arange(512*SS)+.5)/SS),10)>0);r.z[m]=1.15
    r.stem([(256,325),(256,220)],8,5,.75,1.0)
    for i in range(9):a=-PI/2+(i-4)*.36;r.stem([(256,262),(256+46*np.cos(a),228+46*np.sin(a)*.9)],3.5,2,.5,1.05);r.leaf(256+38*np.cos(a),232+38*np.sin(a)*.9,a,30,12,.7,1.5,base=1.05)
    r.bar(182,112,330,136,1.6,6,.1)
    for i in range(5):x=196+i*30;r.leaf(x,116,-PI/2,46 if i%2==0 else 30,13,1.5,1.5,base=.2);r.ball(x,124,6,.6,1.5)
    r.stem([(96+i*8,404+20*np.sin(i/40*PI)) for i in range(41)],25,25,1.2,.1);r.stem([(96,404),(60,380),(48,410)],17,8,.9);r.stem([(416,404),(452,380),(464,410)],17,8,.9)
    save('hallCrest',stone(r,18,17,cut=.10),88)
    # Blind tracery: two lights and a quatrefoil under a pointed head, with a sprig at the foot.
    r=Relief(192,320);r.frame(2,13,1.5);r.arch(96,128,330,70,92,8,1.2)
    for q in (-1,1):r.arch(96+q*35,178,330,32,44,5,.9);r.leaf(96+q*78,24,PI/2+q*.7,62,22,1,3)
    for i in range(4):a=i*PI/2+PI/4;r.stem([(96+17*np.cos(a)+15*np.cos(b),104+17*np.sin(a)+15*np.sin(b)) for b in np.linspace(a-1.9,a+1.9,14)],4,4,.9)
    r.scroll(62,268,24,0,1,1.0,4,4);r.scroll(130,268,24,PI,-1,1.0,4,4);r.leaf(96,300,-PI/2,70,20,1.1,3);save('hallTracery',stone(r,16,19))
SHIELDS=[('#24407e','#d9b659'),('#8e2a2a','#e0d6bd'),('#1f5140','#d9b659'),('#c9a043','#22365f'),('#e6dcc3','#8e2a2a'),('#26262b','#d9b659')]
def shields():
    # Six painted coats for the house and the families it married. All invented.
    W,H=192,224;sheet=np.zeros((H*2,W*3,3),np.float32);col=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
    Y,X=np.mgrid[0:H*SS,0:W*SS].astype(np.float32);X=(X+.5)/SS;Y=(Y+.5)/SS
    for i,(f,c) in enumerate(SHIELDS):
        r=Relief(W,H);m=np.zeros_like(X,bool)
        if i==0:  # an ash tree
            r.stem([(96,200),(96,90)],8,5);[r.stem([(96,150-abs(k)*9),(96+k*18,66+abs(k)*13)],4,3) for k in range(-3,4)];[r.leaf(96+k*18,72+abs(k)*13,-PI/2+k*.28,44,15,1,1.5) for k in range(-3,4)];[r.leaf(96+k*24,112+abs(k)*6,-PI/2+k*.7,34,13,1,1.5) for k in (-2,-1,1,2)]
        elif i==1:  # a bend between two rosettes
            m=np.abs(X*.9-(Y-14))<20;r.rosette(140,62,32,5);r.rosette(56,150,32,5)
        elif i==2:  # a chevron and three leaves
            m=np.abs(Y-(92+np.abs(X-96)*.75))<16;[r.leaf(x,y,PI/2,50,18,1,2.5) for x,y in ((50,28),(142,28),(96,146))]
        elif i==3:m=((Y//32).astype(int)%2==1)&(Y>30);[r.ball(x,17,9) for x in (50,96,142)]
        elif i==4:m=(np.abs(X-96)<17)|(np.abs(Y-92)<17);[r.leaf(x,y,PI/2,38,14,1,1.5) for x,y in ((44,24),(148,24),(48,120),(144,120))]
        else:m=np.abs(np.abs(X-96)-np.abs(Y-100)*.80)<13
        z=r.height();on=(z>.05)|m;s=1+.07*noise(W*SS,H*SS,34,40+i)+.08*noise(W*SS,H*SS,5,60+i);a=np.where(on[...,None],col(c)*(.72+.34*np.clip(z,0,1)+.18*m)[...,None],col(f)*.92)*s[...,None];y,x=divmod(i,3);sheet[y*H:y*H+H,x*W:x*W+W]=small(a)
    save('hallShields',sheet,90)
def leather():
    # Embossed and gilded leather: ribbons of old gold winding up a near-black ground, with leaves, fruit and flowers between.
    W=H=640;r=Relief(W,H,True,True);t=np.linspace(-.04,1.04,120)
    for x0,ph in ((160,0),(480,PI)):
        p=np.stack([x0+74*np.sin(t*2*PI+ph),t*H],1);r.stem(p,31,31,.75,tag=2);r.stem(p,15,15,.55,.62,tag=3)
        for s in (-1,1):r.stem(p+[s*27,0],4,4,1.15,tag=2)
        for i in range(8):
            v=i/8;x=x0+74*np.sin(v*2*PI+ph);y=v*H
            for q in (-1,1):r.leaf(x+q*24,y,(0 if q>0 else PI)+q*(.7 if i%2 else -.6),84,27,1.05,3.5,.16*q,tag=1)
        for i in range(12):v=(i+.5)/12;r.rosette(x0+74*np.sin(v*2*PI+ph),v*H,12,6,.5,tag=2)
    for x,y,k in ((320,160,0),(0,480,0),(0,160,1),(320,480,1)):
        if k==0:
            r.rosette(x,y,62,8,1.15,tag=4)
            for q in (-1,1):r.scroll(x+q*34,y+104,34,PI if q>0 else 0,-q,1.0,5,5,tag=1);r.scroll(x+q*34,y-104,34,PI if q>0 else 0,q,1.0,5,5,tag=1)
        else:
            for i in range(9):a=i*2.4;r.ball(x+7.5*i**.5*np.cos(a)*1.8,y+7.5*i**.5*np.sin(a)*2.0,13,.8,.3,tag=5)
            for i in range(6):a=i*PI/3+.5;r.leaf(x+24*np.cos(a),y+30*np.sin(a),a,58,21,.95,3,.1,tag=1)
            for q in (-1,1):r.leaf(x,y+q*52,q*PI/2,76,24,1.1,3.5,tag=1)
    z=r.height();s=shade(z,16,True);tag=r.id;pal=np.array([[62,44,30],[134,108,62],[160,130,76],[104,76,46],[136,88,62],[116,78,56]],np.float32);c=pal[tag.astype(int)]
    Y,X=np.mgrid[0:H*SS,0:W*SS]/SS;dots=((np.hypot((X+4*((Y//8)%2))%8-4,Y%8-4))<1.7)&(z<.05);c=np.where(dots[...,None],c*1.45,c)
    worn=noise(W*SS,H*SS,120,5)+.6*noise(W*SS,H*SS,24,6)+.5*noise(W*SS,H*SS,5,7);k=np.clip(.92+.55*worn,.45,1.35);c=c*(k*(.35+.85*s))[...,None];c=np.where((worn<-.42)[...,None]&(tag[...,None]>0),c*.55+pal[0]*.5,c)
    crack=np.abs(noise(W*SS,H*SS,38,8))<.006;c=np.where(crack[...,None],c*.6,c);save('hallLeather',small(c),88)
def oak():
    # Linenfold: cloth hung in folds, carved in oak. One panel, with the rails that frame it, repeats both ways.
    W,H=256,512;r=Relief(W,H,True,True);Y,X=np.mgrid[0:H*SS,0:W*SS].astype(np.float32);X=(X+.5)/SS;Y=(Y+.5)/SS;u=(X-128)/92
    fold=.55*np.abs(np.cos(u*PI*2.5))**.7+.35*np.clip(1-np.abs(u),0,1);edge=34+16*np.abs(np.sin(u*PI*2.5))+10*np.cos(u*PI);inside=(np.abs(u)<1)&(Y>edge)&(Y<H-edge);z=np.where(inside,.35+fold*.8,0.)
    rail=np.minimum(np.minimum(X-0,256-X),np.minimum(Y,H-Y));z=np.where(rail<20,1.35-.25*np.clip((rail-13)/7,0,1),z);r.z=z.astype(np.float32);s=shade(r.z,20,True)
    g=noise(W*SS,H*SS,40,21)+.0;grain=cv2.resize(noise(W*SS,(H*SS)//14,3.2,22),(W*SS,H*SS),interpolation=cv2.INTER_CUBIC)+.6*cv2.resize(noise(W*SS,(H*SS)//30,9,23),(W*SS,H*SS),interpolation=cv2.INTER_CUBIC)
    c=np.array([150,104,62],np.float32)*(s*np.where(inside,.62+.42*np.abs(np.cos(u*PI*2.5))**.8+.10*np.sin(u*PI*5),1)*(1+.26*grain+.16*g))[...,None];save('hallOak',small(c),88)
    # Plain oak with an upright grain for mouldings, stiles and doors.
    W=H=384;grain=cv2.resize(noise(W,H//14,2.2,31),(W,H),interpolation=cv2.INTER_CUBIC)+.8*cv2.resize(noise(W,H//40,11,32),(W,H),interpolation=cv2.INTER_CUBIC);c=np.array([146,101,60],np.float32)*(1+.30*grain+.12*noise(W,H,60,33))[...,None];save('hallGrain',c,86)
def carpet():
    # One whole carpet: a close vine in ivory, blue and sage on faded madder, inside a blue-green border.
    W,H=1240,1840;f=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
    red,ivory,blue,sage,green,coral,ink=[f(h) for h in ('#93453f','#d6c8a8','#8ba0a3','#8c9273','#56716b','#b87663','#4a342d')];rng=np.random.default_rng(1909)
    def paint(r,cols,back):
        z,t=r.height(),r.id.astype(int);on=z>.02;c=np.where(on[...,None],np.array(cols,np.float32)[t]*(.84+.18*np.clip(z,0,1))[...,None],back);edge=cv2.dilate(on.astype(np.uint8),np.ones((5,5),np.uint8))-on.astype(np.uint8);return np.where(edge[...,None]>0,ink*.55+back*.45,c)
    def palmette(r,x,y,a,s,tag):
        for k in range(-3,4):r.leaf(x,y,a+k*.42,s*(1-.07*abs(k)),s*.21,1,1.5,tag=tag)
        for k in range(-2,3):r.leaf(x,y,a+k*.45,s*.58,s*.15,1,1,base=.6,tag=4 if tag!=4 else 5)
        r.ball(x,y,s*.13,.6,1.3,tag=5)
    r=Relief(W,H);cols=[red,ivory,blue,sage,coral,ivory];m=150;rows=11;dy=(H-2*m)/rows
    for q in (-1,1):
        X=lambda v:W/2+q*v
        for c,v in enumerate((82,248,414)):
            r.stem([(X(v+46*np.sin(t*PI/dy+c*PI)),m+t) for t in np.linspace(0,H-2*m,160)],4,4,.8,tag=3)
            for j in range(rows):
                y=m+(j+.5)*dy;w=q*(-1)**(j+c);x=X(v)+(-1)**(j+c)*46*q
                if (j+c)%2:palmette(r,x,y,PI/2*(1+(-1)**(j//2)*1)-PI/2 if j%4<2 else PI/2,46,(1,2,4)[(j+c)%3])
                else:r.rosette(x,y,33,8,1.2,tag=(4,1,2)[(j*2+c)%3]);r.rosette(x,y,17,6,1.0,.2,tag=5)
                r.scroll(X(v)-(-1)**(j+c)*40*q,y+8,36,-PI/2 if w>0 else PI/2,w,1,5,3,tag=(3,1,2)[j%3],stem=3)
                for a,l,t in ((.7,50,3),(2.4,46,1),(3.9,48,3),(5.4,42,2)):r.leaf(x,y,a*w+.3*c,l,15,.8,2.5,.2,tag=t)
                r.rosette(X(v)+(rng.random()-.5)*50,y+dy/2,13,5,tag=(4,1)[j%2])
    for j in range(rows+1):r.rosette(W/2,m+j*dy,26,8,1.2,tag=(1,4)[j%2]);[r.leaf(W/2,m+(j+.5)*dy,s*PI/2,44,15,1,2.5,tag=(2,3)[j%2]) for s in (-1,1)]
    field=paint(r,cols,red);r=Relief(W,H);cb=[green,ivory,coral,sage,ivory,coral]
    for vert in (0,1):
        L=(H if vert else W)-150;n=round(L/112)
        for side in (0,1):
            for i in range(n+1):
                t=75+L*i/n;e=75 if side==0 else (W if vert else H)-75;at=(lambda a,b:(b,a)) if vert else (lambda a,b:(a,b));x,y=at(t,e);r.rosette(x,y,36,8,1.2,tag=(1,2)[i%2]);r.rosette(x,y,18,6,1,.2,tag=4)
                if i<n:
                    p=[at(t+L/n*u,e+(24 if i%2 else -24)*np.sin(u*PI)) for u in np.linspace(0,1,12)];r.stem(p,3.5,3.5,.6,tag=3);x,y=p[6]
                    for k in range(4):r.leaf(x,y,k*PI/2+.5,40,14,1,2.5,.2,tag=(3,1)[k%2])
                    r.rosette(*at(t+L/n/2,e+(-26 if i%2 else 26)),13,5,tag=2)
    border=paint(r,cb,green);Y,X=np.mgrid[0:H*SS,0:W*SS]/SS;d=np.minimum(np.minimum(X,W-X),np.minimum(Y,H-Y));along=np.where(np.minimum(X,W-X)<np.minimum(Y,H-Y),Y,X);c=np.where((d<140)[...,None],border,field)
    for a,b in ((8,24),(124,140)):q=(d>=a)&(d<b);c=np.where(q[...,None],np.where(((along//13)%2==0)[...,None],ivory*.9,coral*.85),c);e=(np.abs(d-a)<1.8)|(np.abs(d-b)<1.8);c=np.where(e[...,None],ink,c)
    c=np.where((d<7)[...,None],red*.7,c);w=1+.16*noise(W*SS,H*SS,220,51)+.10*noise(W*SS,H*SS,24,52);streak=1+.10*cv2.resize(noise(16,H*SS,10,53),(W*SS,H*SS));save('hallCarpet',cv2.resize(small(c*(w*streak)[...,None]).astype(np.float32),(704,1044),interpolation=cv2.INTER_AREA),84)
def seam(a,x=True,y=True,b=28):
    """Hides the join of a tile that is one repeat of a larger pattern: a holds b more pixels than the tile on each repeating side."""
    if x:t=np.linspace(0,1,b,dtype=np.float32)[None,:,None];n=a.shape[1]-b;a=np.concatenate([a[:,:b]*t+a[:,n:]*(1-t),a[:,b:n]],1)
    if y:t=np.linspace(0,1,b,dtype=np.float32)[:,None,None];n=a.shape[0]-b;a=np.concatenate([a[:b]*t+a[n:]*(1-t),a[b:n]],0)
    return a
def sheets():
    """Four sheets made by the owner with an image generator from prompts written for this project."""
    src=lambda n:np.asarray(Image.open(R/f'assets/art-source/commission/hall-{n}.jpg').convert('RGB')).astype(np.float32)
    fit=lambda a,w,h:cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA if w<a.shape[1] else cv2.INTER_CUBIC);STONEWARE=np.array([190,175,146],np.float32)
    s=src('stone');green=s[...,1]-np.maximum(s[...,0],s[...,2]);solid=np.clip(1-(green-12)/60,0,1);s[...,1]=np.minimum(s[...,1],np.maximum(s[...,0],s[...,2])*.98)
    body=solid>.95;s=s*(STONEWARE/s[body].mean(0));solid=cv2.erode(solid,np.ones((3,3)));near=cv2.erode(body.astype(np.float32),np.ones((3,3)));w=cv2.GaussianBlur(near,(0,0),6)+1e-4;fill=cv2.GaussianBlur(s*near[...,None],(0,0),6)/w[...,None];far=cv2.GaussianBlur(near,(0,0),6)<.02;fill[far]=STONEWARE*.7;s=np.where(near[...,None]>0,s,fill)
    save('hallPanel',fit(s[91:341,34:716],640,236),88);save('hallSquare',fit(s[826:1190,793:1156],256,256),88)
    half=s[476:748,371:476];save('hallLeaves',np.tile(fit(np.concatenate([half,half[:,::-1]],1),128,256),(1,4,1)),88)
    cut=lambda y0,y1,x0,x1:np.dstack([s,solid*255])[y0:y1,x0:x1]
    c=cut(24,394,772,1187);save('hallSpandrel',fit(np.concatenate([c[:,::-1],c],1),640,286),88);save('hallCrest',fit(cut(808,1210,84,658),640,448),88)
    o=src('oak');o=o*np.array([.80,.80,.88],np.float32);t=o[37:150,1223:1312];save('hallOak',fit(t,176,224),90);save('hallDoor',fit(o[276:1016,120:434],320,752),88);save('hallSpray',fit(o[196:304,55:180],256,220),88)
    g=o[236:880,602:932];g=g/(cv2.GaussianBlur(g,(0,0),60)/g.mean((0,1)));save('hallGrain',fit(seam(g,b=60),288,584),86)
    save('hallLeather',fit(seam(src('leather')[300:300+627+24,40:40+627+24],b=24),640,640),88);c=src('carpet')[4:1532,4:1020];c=c+(c.mean(2,keepdims=True)-c)*.24+6;save('hallCarpet',fit(c,832,1248),84) # sixty years of feet and sun
    for n in ('hallPanel','hallOak','hallGrain','hallLeather','hallCarpet','hallDoor','hallSquare'):print(n,'#%02x%02x%02x'%tuple(int(v) for v in np.asarray(Image.open(io.BytesIO(out[n])).convert('RGB')).mean((0,1))))
carvings();shields();sheets()
(R/'assets/estate/hall.js').write_text("// The great hall's carving, leather, oak and carpet; original, made by tools/build_hall_art.py.\nexport const HALL="+json.dumps({k:'data:image/webp;base64,'+base64.b64encode(v).decode() for k,v in out.items()},separators=(',',':'))+';\n')
print(sum(map(len,out.values()))//1024,'KB')
