"""Paint a face, in a cylindrical map round the head: 230 degrees by 41 cm."""
import cv2,numpy as np
from body import *;from wrap import seam
TH=np.pi;Y0,Y1=1.36,1.84;YK=1.64;Z0=-.005;N=2048
def high(p): # height, then distance over the crown, so the top of the head is not squeezed
    y=p[:,1];e=np.arctan2(y-YK,np.hypot(p[:,0],p[:,2]+.02));return np.where(y<YK,y,YK+.115*np.maximum(e,0))
axis=lambda y,cut:Z0-(.05*smooth(1.545,1.485,y) if cut=='margaret' else 0) # her throat sits further back than the others', so the map turns about a line behind it
def uv(p,cut=None):
    a=np.arctan2(p[:,0],p[:,2]-axis(p[:,1],cut))/(2*TH)+.5;return np.c_[a,np.clip((high(p)-Y0)/(Y1-Y0),.002,.998)]
g=lambda x,c,w:np.exp(-((x-c)/w)**2)
def noise(rng,n,s,oct=1):
    o=0
    for k in range(oct):
        m=max(2,int(n/(s/2**k)));o=o+cv2.resize(rng.standard_normal((m,m)).astype(np.float32),(n,n),interpolation=cv2.INTER_CUBIC)*.6**k
    return o/np.std(o)
shade_=lambda a:(.50+.50*a)[...,None]**np.array([.75,1.05,1.12])
p_arm=lambda b:b['w'][:,3:9].sum(1)
def paint(q,b,ao):
    p=b['p'];rng=np.random.default_rng(q['seed']);age=q['age'];body=T['body'];nrm=normals(p,body);U=uv(p,q.get('cut'));use=np.where(p[body][:,:,1].min(1)>Y0-.02)[0]
    lipw=np.linalg.norm(target('mouth/mouth-upperlip-volume-incr'),axis=1);lipl=np.linalg.norm(target('mouth/mouth-lowerlip-volume-incr'),axis=1)
    lip=np.maximum(lipw/lipw.max(),lipl/lipl.max())
    r=np.hypot(p[:,0],p[:,2]-axis(p[:,1],q.get('cut')));tt,src,U2=seam(body[use],U);at_=np.c_[p,nrm,lip,ao[:len(p)]][src];o,z,i=raster(tt,np.c_[U2[:,0]*N,(1-U2[:,1])*N,r[src]],at_,N,N)
    lft=tt[U2[tt][:,:,0].max(1)>1];o2,z2,i2=raster(lft,np.c_[(U2[:,0]-1)*N,(1-U2[:,1])*N,r[src]],at_,N,N);k=(i2>=0)&(z2>z);o[k]=o2[k];i[k]=0
    ok=(i>=0).astype(np.uint8)
    if (ok==0).any(): # fill the unmapped margin from the nearest painted texel
        _,lab=cv2.distanceTransformWithLabels(1-ok,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);yy,xx=np.where(ok>0);m=np.zeros(lab.max()+1,int);m[lab[yy,xx]]=np.arange(len(yy));k=m[lab];o=o[yy[k],xx[k]]
    rim=np.unique(body[((p[body][:,:,1]<1.40)|(p_arm(b)[body]>.45)).any(1)]);from scipy.spatial import cKDTree
    y_top=((np.arange(N)+.5)/N)[:,None];rd=cKDTree(p[rim]).query(p)[0];at_=rd[src][:,None];o3,_,i3=raster(tt,np.c_[U2[:,0]*N,(1-U2[:,1])*N,r[src]],at_,N,N);o4,_,i4=raster(lft,np.c_[(U2[:,0]-1)*N,(1-U2[:,1])*N,r[src]],at_,N,N);o3=np.where((i3<0)&(i4>=0),o4[...,0],np.where((i3<0)&(y_top<.5),1,o3[...,0])).astype(np.float32) # hair, not skin, where the back of the head wraps round
    RIM=smooth(.004,.040,cv2.GaussianBlur(o3,(0,0),6))
    x,y,zz=o[...,0],o[...,1],o[...,2];n=o[...,3:6];lm=o[...,6];A=o[...,7];ax=np.abs(x);front=smooth(.1,.55,n[...,2])*smooth(.02,.045,zz)
    eye=(p[14598:14670].min(0)+p[14598:14670].max(0))/2;ex,ey,ez=np.abs(eye[0]),eye[1],eye[2]
    li=np.where((lip>.35)&(np.arange(len(lip))<13380))[0];ly=(p[li,1].min()+p[li,1].max())/2;lz=p[li,2].max();lx=np.abs(p[li,0]).max()
    c=np.ones((N,N,3),np.float32)*np.array(q['skin'],np.float32)
    def tint(col,w):
        nonlocal c;w=np.clip(w,0,1)[...,None].astype(np.float32);c=c*(1-w)+np.float32(col)*w
    def mul(col,w):
        nonlocal c;w=np.clip(w,0,1)[...,None].astype(np.float32);c=c*(1-w+w*np.float32(col))
    c*=1+(.010*noise(rng,N,260,2)+.008*noise(rng,N,40,2))[...,None].astype(np.float32)
    mul([1.0,.955,.945],np.clip(.5*noise(rng,N,90,3)-.1,0,1)*.9*(.6+.5*age))
    cx=lx+.024;mul([1.0,.80,.79],q['rouge']*g(ax,cx+.003,.021)*g(y,ey-.033,.018)*smooth(.02,.045,zz)) # cheeks
    mul([1.0,.87,.86],.55*g(x,0,.012)*g(y,ey-.040,.012)*front*(.7+.5*age));mul([1,.92,.91],.5*g(x,0,.020)*g(y,ly-.028,.012)*front)
    mul([1.0,.985,.93],.5*smooth(ey+.03,ey+.06,y)*front);mul([.985,.965,.95],smooth(ly-.045,ly-.075,y)*.9)
    # Eyelids, sockets and the shadow below them.
    d=np.sqrt((ax-ex)**2+(y-ey)**2+(zz-ez)**2)-.0161;sock=np.hypot((ax-ex)/.024,(y-ey-.003)/.014)
    mul(q['lid'],np.clip(1.25-sock,0,1)*front*smooth(ey-.004,ey+.006,y)*.85);mul([.92,.85,.86],(.35+.45*age)*g(ax,ex-.003,.014)*g(y,ey-.0155,.0055)*front)
    rim=1-smooth(.0004,.0022,d);near=(np.hypot(ax-ex,(y-ey)*1.6)<.024)
    tint([88,48,40],rim*near*.55);up=rim*near*(y>ey+.0005+.10*(ax-ex)-.001);tint([28,17,15],up*q['liner'])
    tint([214,140,130],(1-smooth(.0,.0045,np.hypot(ax-(ex-.0158),y-(ey-.0012))))*front*.8)
    # Lips.
    cp=np.linalg.norm(target(UNITS+'mouth-corner-puller'),axis=1);co=p[np.argmax(cp*(p[:,0]>0)*(np.arange(len(cp))<13380))];mx=abs(co[0])+.0005;t_=np.clip((ax-lx*.62)/(mx-lx*.62),0,1);my=ly+(co[1]-ly)*t_**1.5
    m=np.maximum(smooth(.10,.34,lm),smooth(1.15,.85,np.abs(y-my)/np.maximum(.0088*np.sqrt(np.clip(1-t_,0,1)),1e-5))*(ax>lx*.62)*(ax<mx))*smooth(.0,.02,zz);cre=np.clip(noise(rng,N,14,2),-2,2);cre=cv2.GaussianBlur(cre.astype(np.float32),(1,31),7);cre/=cre.std()
    tint(q['lips'],cv2.GaussianBlur(m.astype(np.float32),(0,0),3.0)*q['lipmix']);c*=(1+.035*cre*m)[...,None].astype(np.float32);mul([.88,.78,.78],m*smooth(ly,ly+.004,y)*.55)
    # Fine lines.
    bump=np.zeros((N,N),np.float32);line=np.zeros((N,N),np.float32)
    def px(X,Yy):
        zf=np.interp(abs(X),[0,.03,.05,.065,.072],[.085,.075,.055,.02,-.01]);t=np.arctan2(X,zf-axis(Yy,q.get('cut')))/(2*TH)+.5;return (t*N*16,(1-(Yy-Y0)/(Y1-Y0))*N*16)
    def stroke(im,pts,w,v):cv2.polylines(im,[np.array([px(*t) for t in pts],np.int32)],False,float(v),max(1,int(w)),cv2.LINE_AA,4)
    if age>.05:
        for s in (-1,1):
            for k in range(4):
                a=(k-1.5)*.32+rng.normal(0,.04);L=.012*(.7+.5*rng.random());o0=(s*(ex+.021),ey-.001+(k-1.5)*.0035);stroke(line,[o0,(o0[0]+s*L*.5*np.cos(a),o0[1]+L*.5*np.sin(a)),(o0[0]+s*L*np.cos(a),o0[1]+L*np.sin(a*1.4))],2,.55*age)
            for k in range(3):stroke(line,[(s*(ex-.012+t*.024),ey-.017-.0035*k-.004*np.sin(t*np.pi)) for t in np.linspace(0,1,8)],2,.40*age)
            stroke(line,[(s*.0045,ey+.020),(s*.0050,ey+.030)],3,.55*age)
        for k,yy in enumerate((.045,.054,.063)):stroke(line,[(t,ey+yy+.0022*np.cos(t*70+k)+rng.normal(0,.0003)) for t in np.linspace(-.034,.034,16)],3,.42*age)
        for k in range(16):X=(k-7.5)/7.5*lx*.9;stroke(line,[(X,ly+.0115-abs(X)*.12),(X*1.04,ly+.0165-abs(X)*.12)],2,.22*age)
        for yy in (-.088,-.106):cv2.polylines(line,[np.array([((t/(2*TH)+.5)*N*16,(1-(ly+yy-.007*np.cos(t*1.3)-Y0)/(Y1-Y0))*N*16) for t in np.linspace(-1.1,1.1,24)],np.int32)],False,.30*age,4,cv2.LINE_AA,4)
    line=cv2.GaussianBlur(line,(0,0),1.6)+.5*cv2.GaussianBlur(line,(0,0),5);bump-=line*1.1;mul([.82,.70,.66],np.clip(line,0,1)*.75)
    # Brows: hair by hair.
    br=np.linalg.norm(target('eyebrows/eyebrows-trans-up'),axis=1);bi=np.where((br>.6*br.max())&(np.arange(len(br))<13380)&(p[:,0]>.008))[0]
    B=q['brow'];im=np.zeros((N,N),np.float32)
    for s in (-1,1):
        for k in range(B['n']):
            t=rng.random()**.9;X=.0125+t*.038;base=ey+B['y']-.0030*(1-t)**2+B['arch']*np.sin(np.pi*min(1,t*.88+.02))*.9-B['fall']*max(0,t-.62)**1.5;th=B['w']*(1-.70*smooth(.35,1,t))*smooth(-.04,.10,t);yy=base+rng.normal(0,.40)*th
            an=(1.05-1.15*smooth(0,.55,t)-.25*(yy-base)/max(th,1e-5)+rng.normal(0,.10));L=.0042*(1.1-.4*t)
            stroke(im,[(s*X,yy),(s*(X+L*.55*np.cos(an)),yy+L*.55*np.sin(an)),(s*(X+L*np.cos(an*.7)),yy+L*np.sin(an*.7))],1,.55+.4*rng.random())
    im=cv2.GaussianBlur(np.minimum(im,1),(0,0),.75);soft=cv2.GaussianBlur(im,(0,0),7);tint(B['c'],soft*.55);tint(np.array(B['c'])*.75,im*.85);bump+=im*.5
    if q.get('hairline') is not None: # colour the scalp under the hair
        hy=q['hairline'](np.arctan2(ax,zz+.02));tint(q['scalp'],smooth(.001,.010,y-hy+.0016*noise(rng,N,9,2))*.92)
    # Pores and texture.
    pore=noise(rng,N,5,1);pore=np.minimum(pore,0)+.35*noise(rng,N,11,2);bump+=.16*pore*(1-.6*m)*(front*.7+.3)+.25*cre*m*.6
    c*=(1+.012*pore)[...,None].astype(np.float32)
    base=np.float32(q['skin'])*np.float32([.985,.965,.95]);th_=np.abs((np.arange(N)+.5)/N-.5)[None,:]*2*TH;fade=np.maximum(smooth(1.455,1.410,y),smooth(1.40,1.72,th_)*(y<ey+.02))[...,None].astype(np.float32);c=c*(1-fade)+base*fade;bump*=1-fade[...,0]
    if b.get('head'): # a real portrait instead of paint
        c2,b2=b['head'].paint(q,b,o);k=smooth(1.395,1.445,y);edge=(k*RIM*cv2.GaussianBlur(smooth(0,1,b['head'].conf).astype(np.float32),(0,0),14))[...,None].astype(np.float32);base=np.float32(q['skin'])*np.float32([.985,.965,.95]);c=c2*edge+base*(1-edge);bump=b2*edge[...,0]
        dn=.022 if q['face'] in ('vivienne','marlowe','clementine') else 0;back=smooth(1.75,2.3,th_)*smooth(-.075-dn,-.095-dn,y-ey);c=c*(1-back[...,None])+base*back[...,None];c=c.astype(np.float32)
        A=.55+.45*A
    occ=np.clip(A,0,1);c*=shade_(occ).astype(np.float32)
    col=np.clip(cv2.resize(c.astype(np.float32),(2048,1536),interpolation=cv2.INTER_AREA),0,255).astype(np.uint8)
    b_=cv2.resize(bump.astype(np.float32),(1024,1024),interpolation=cv2.INTER_AREA);rough=cv2.resize((.60-.20*m-.07*g(x,0,.03)*front-.10*rim*near).astype(np.float32),(1024,1024),interpolation=cv2.INTER_AREA)
    orm=np.dstack([np.clip(128+b_*52,0,255),np.clip(rough*255,0,255),np.zeros_like(rough)]).astype(np.uint8)
    return col,orm
def eyes(q,b):
    p=b['p'];L=[l.split() for l in open(D+'eyes/high-poly/high-poly.mhclo')];H={l[0]:l[1:] for l in L if l and l[0].endswith('_scale')};k0=[n for n,l in enumerate(L) if l and l[0]=='verts'][0]
    sc=[abs(p[int(H[a+'_scale'][0]),i]-p[int(H[a+'_scale'][1]),i])/float(H[a+'_scale'][2]) for i,a in enumerate('xyz')];R=np.array([[float(x) for x in l] for l in L[k0+1:] if len(l)>=9])
    v=sum(p[R[:,i].astype(int)]*R[:,3+i:4+i] for i in range(3))+R[:,6:9]*sc;_,vt,G2=load_obj(D+'eyes/high-poly/high-poly.obj');f=next(iter(G2.values()));t,u=tris(f),tris(f,1);keep=np.hypot(vt[u][:,:,0]-.935,vt[u][:,:,1]-.067).min(1)>.075;t,u=t[keep],u[keep]
    im=cv2.imread(D+'eyes/materials/brown_eye.png')[...,::-1].astype(np.float32);yy,xx=np.mgrid[0:1024,0:1024]
    dark=cv2.connectedComponentsWithStats((cv2.GaussianBlur(im.max(2),(0,0),4)<14).astype(np.uint8));PU=sorted([(dark[2][k,4],*dark[3][k]) for k in range(1,dark[0])])[-2:];PU=[(x,y) for _,x,y in PU]
    for cx,cy in PU:
        d=np.hypot(xx-cx,yy-cy);lum=im.max(2);w=smooth(122,112,d)*smooth(33,40,d);ring=smooth(92,116,d);col=np.array(q['iris'],np.float32)*(1-.65*ring[...,None])*(.30+lum[...,None]/120.)*(1+.35*smooth(62,38,d)[...,None]*np.array([.8,.45,.1]))
        im=im*(1-w[...,None])+np.clip(col,0,255)*w[...,None]
        im[d<33]=[6,5,5]
    out=np.zeros((1024,1024,3),np.float32);out[:]=im;w=np.minimum(*[np.hypot(xx-x,yy-y) for x,y in PU])>122;out[w]=np.clip(out[w]*np.array([1.16,1.15,1.13])+6,0,236)
    return v,vt,t,u,cv2.resize(out.clip(0,255).astype(np.uint8),(512,512),interpolation=cv2.INTER_AREA)
def lashes(b,length=.0082,n=46,seed=3):
    """Tapered upper lashes on the lid margin, with the lid's own blink."""
    p=b['p'];rng=np.random.default_rng(seed);P=[];M=[];I=[]
    for key,s in (('helper-l-eyelashes-2',1),('helper-r-eyelashes-2',-1)):
        ids=np.unique(T[key]);q=p[ids];e=(p[T['helper-l-eye' if s>0 else 'helper-r-eye']].reshape(-1,3));c=(e.min(0)+e.max(0))/2;d=np.linalg.norm(q-c,axis=1);o=np.argsort(q[:,0]*s);q=q[o];d=d[o];mm=b['m']['blink'][ids][o]
        X=np.linspace(q[0,0],q[-1,0],15);root=[];mor=[]
        for k in range(14):
            w=np.where((q[:,0]*s>=min(X[k]*s,X[k+1]*s)-.0012)&(q[:,0]*s<=max(X[k]*s,X[k+1]*s)+.0012))[0];j=w[np.argmin(d[w])];root.append(q[j]);mor.append(mm[j])
        root=np.array(root);mor=np.array(mor);kk=np.linspace(0,13,60);R=np.stack([np.convolve(np.pad(np.interp(kk,range(14),root[:,a]),3,'edge'),np.ones(7)/7,'valid') for a in range(3)],1);Q=np.stack([np.interp(kk,range(14),mor[:,a]) for a in range(3)],1)
        for h in range(n):
            t=(h+.5+rng.normal(0,.25))/n*57+1;j=int(np.clip(t,0,58));f=t-j;r=R[j]*(1-f)+R[j+1]*f;m=Q[j]*(1-f)+Q[j+1]*f;u=t/59;out=np.array([s*(u-.42)*.95,.10,1.]);out/=np.linalg.norm(out);L=length*(.55+.55*np.sin(np.pi*min(1,.12+u*.80)))*(.85+.3*rng.random());tan=R[min(j+2,59)]-R[max(j-1,0)];tan/=max(np.linalg.norm(tan),1e-9)
            for a in range(4):
                g_=a/3;c_=r+out*L*g_*(1-.18*g_)+np.array([0,1,0])*L*.62*g_**1.8;w=.00033*(1-g_)+.00003
                P+= [c_-tan*w,c_+tan*w];M+=[m+np.array([0,-L*.75*g_,0])]*2
            z=len(P)-8;I+=[[z+2*a+x for x in y] for a in range(3) for y in ((0,1,2),(1,3,2))]
    return np.array(P),np.array(M),np.array(I)
