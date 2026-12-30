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
    H=np.zeros((N,N),np.float32) # where hair is painted on the head: it takes a different light
    # Pores and texture.
    pore=noise(rng,N,5,1);pore=np.minimum(pore,0)+.35*noise(rng,N,11,2);bump+=.16*pore*(1-.6*m)*(front*.7+.3)+.25*cre*m*.6
    c*=(1+.012*pore)[...,None].astype(np.float32)
    base=np.float32(q['skin'])*np.float32([.985,.965,.95]);th_=np.abs((np.arange(N)+.5)/N-.5)[None,:]*2*TH;fade=np.maximum(smooth(1.455,1.410,y),smooth(1.40,1.72,th_)*(y<ey+.02))[...,None].astype(np.float32);c=c*(1-fade)+base*fade;bump*=1-fade[...,0]
    if b.get('head'): # a real portrait instead of paint
        c2,b2=b['head'].paint(q,b,o);k=smooth(1.395,1.445,y);edge=(k*RIM*cv2.GaussianBlur(smooth(0,1,b['head'].conf).astype(np.float32),(0,0),14))[...,None].astype(np.float32);base=np.float32(q['skin'])*np.float32([.985,.965,.95]);c=c2*edge+base*(1-edge);bump=b2*edge[...,0]
        dn=.022 if q['face'] in ('vivienne','marlowe','clementine') else 0;back=smooth(1.75,2.3,th_)*smooth(-.075-dn,-.095-dn,y-ey);c=c*(1-back[...,None])+base*back[...,None];c=c.astype(np.float32)
        A=(.55+.45*A)*edge[...,0]+(.30+.70*A)*(1-edge[...,0]) # the portrait brings its own shade; the neck below it does not
        H=getattr(b['head'],'hairy',H);H=np.maximum(H,back)
        if q.get('temple'):c,bump,H=temples(c,bump,H,(y>ey+.012)&(th_<2.0),q['temple'],rng)
    occ=np.clip(A,0,1);c*=shade_(occ).astype(np.float32)
    col=np.clip(cv2.resize(c.astype(np.float32),(2048,1536),interpolation=cv2.INTER_AREA),0,255).astype(np.uint8)
    b_=cv2.resize(bump.astype(np.float32),(1024,1024),interpolation=cv2.INTER_AREA);rough=cv2.resize((.62-.20*m-.10*g(x,0,.012)*g(y,ey-.022,.024)*front-.09*g(x,0,.034)*g(y,ey+.040,.022)*front-.06*g(x,0,.016)*g(y,ly-.026,.010)*front+.05*g(ax,ex+.012,.020)*g(y,ey-.045,.020)-.12*rim*near).astype(np.float32),(1024,1024),interpolation=cv2.INTER_AREA)
    orm=np.dstack([np.clip(128+b_*52,0,255),np.clip(rough*255,0,255),np.clip(cv2.resize(H.astype(np.float32),(1024,1024),interpolation=cv2.INTER_AREA)*255,0,255)]).astype(np.uint8)
    return col,orm
def temples(c,bump,H,where,r,rng):
    """The hairline turns the corner at the temple in a curve, and thins into the skin. New hair is the hair beside it, mirrored across the old edge."""
    px=N/(Y1-Y0);d=int(2*r*px)|1;skin_=(H<.5).astype(np.uint8);wide=cv2.copyMakeBorder(skin_,0,0,d,d,cv2.BORDER_WRAP);open_=cv2.morphologyEx(wide,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(d,d)))[:,d:-d]
    new=((skin_>0)&(open_==0)&where).astype(np.uint8);new=cv2.morphologyEx(new,cv2.MORPH_OPEN,np.ones((5,5)));soft=cv2.GaussianBlur(new.astype(np.float32),(0,0),7)
    solid=(H>.92).astype(np.uint8);dist,lab=cv2.distanceTransformWithLabels(1-solid,cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);yy,xx=np.where(solid>0);at=np.zeros(lab.max()+1,int);at[lab[yy,xx]]=np.arange(len(yy));k=at[lab]
    Y,X=np.mgrid[0:N,0:N];my=np.clip(2*yy[k]-Y,0,N-1);mx=(2*xx[k]-X)%N;good=H[my,mx]>.9;my=np.where(good,my,yy[k]);mx=np.where(good,mx,xx[k]);fill=c[my,mx].astype(np.float32);fb=bump[my,mx]
    hair_=np.maximum(H,soft);fine=cv2.GaussianBlur(rng.standard_normal((N,N)).astype(np.float32),(0,0),1.3);fine/=fine.std()
    w=smooth(.30,.70,soft+.10*fine*(4*soft*(1-soft)))*(skin_>0)*where;w=cv2.GaussianBlur(w.astype(np.float32),(0,0),.8)
    seam_=cv2.GaussianBlur((cv2.dilate(new,np.ones((41,41)))*(H>.45)*(H<.995)*where).astype(np.float32),(0,0),2)*(H>.35);w=np.maximum(w,np.clip(seam_*1.4,0,1).astype(np.float32)) # the pale old edge, now inside the hair
    H2=np.maximum(H,w);far=cv2.distanceTransform((H2<.5).astype(np.uint8),cv2.DIST_L2,5)/px;thin=np.exp(-far/.0050)*(H2<.5)*np.clip(.60+.35*fine,0,1)*.62*where # scalp seen through the first thin hairs
    w=np.maximum(w,cv2.GaussianBlur(thin.astype(np.float32),(0,0),.8))[...,None];return (c*(1-w)+fill*w).astype(np.float32),bump*(1-w[...,0])+fb*w[...,0],H2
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
    out=np.zeros((1024,1024,3),np.float32);out[:]=im;w=np.minimum(*[np.hypot(xx-x,yy-y) for x,y in PU])>122;out[w]=np.clip(out[w]*np.array([1.02,.985,.95]),0,222)
    return v,vt,t,u,cv2.resize(out.clip(0,255).astype(np.uint8),(512,512),interpolation=cv2.INTER_AREA)
def margin(b,key,s):
    """The edge of a lid as a smooth line from the nose outwards or back, and how it moves in a blink."""
    p=b['p'];ids=np.unique(T[key]);q=p[ids];e=(p[T['helper-l-eye' if s>0 else 'helper-r-eye']].reshape(-1,3));c=(e.min(0)+e.max(0))/2;d=np.linalg.norm(q-c,axis=1);o=np.argsort(q[:,0]*s);q=q[o];d=d[o];mm=b['m']['blink'][ids][o]
    X=np.linspace(q[0,0],q[-1,0],15);root=[];mor=[]
    for k in range(14):
        w=np.where((q[:,0]*s>=min(X[k]*s,X[k+1]*s)-.0012)&(q[:,0]*s<=max(X[k]*s,X[k+1]*s)+.0012))[0];j=w[np.argmin(d[w])];root.append(q[j]);mor.append(mm[j])
    root=np.array(root);mor=np.array(mor);kk=np.linspace(0,13,60);R=np.stack([np.convolve(np.pad(np.interp(kk,range(14),root[:,a]),3,'edge'),np.ones(7)/7,'valid') for a in range(3)],1);Q=np.stack([np.interp(kk,range(14),mor[:,a]) for a in range(3)],1)
    return R,Q
def lashes(b,length=.0082,n=46,seed=3,low=0):
    """Tapered lashes on both lid margins, with the lid's own blink."""
    rng=np.random.default_rng(seed);P=[];M=[];I=[]
    for key,s,n,length,up in [(f'helper-{c}-eyelashes-2',s,n,length,1) for c,s in (('l',1),('r',-1))]+[(f'helper-{c}-eyelashes-1',s,low,length*.42,-.7) for c,s in (('l',1),('r',-1))]:
        if not n:continue
        R,Q=margin(b,key,s)
        for h in range(n):
            t=(h+.5+rng.normal(0,.25))/n*57+1;j=int(np.clip(t,0,58));f=t-j;r=R[j]*(1-f)+R[j+1]*f;m=Q[j]*(1-f)+Q[j+1]*f;u=t/59;out=np.array([s*(u-.42)*.95,.10*up,1.]);out/=np.linalg.norm(out);L=length*(.55+.55*np.sin(np.pi*min(1,.12+u*.80)))*(.85+.3*rng.random());tan=R[min(j+2,59)]-R[max(j-1,0)];tan/=max(np.linalg.norm(tan),1e-9)
            for a in range(4):
                g_=a/3;c_=r+out*L*g_*(1-.18*g_)+np.array([0,1,0])*L*.62*up*g_**1.8;w=(.00033 if up>0 else .00020)*(1-g_)+.00003
                P+= [c_-tan*w,c_+tan*w];M+=[m+np.array([0,-L*.75*g_*(up>0),0])]*2
            z=len(P)-8;I+=[[z+2*a+x for x in y] for a in range(3) for y in ((0,1,2),(1,3,2))]
    return np.array(P),np.array(M),np.array(I)
def waterline(b):
    """The wet edge of the lower lid: a narrow strip that shines like the eye it lies against."""
    P=[];M=[];I=[]
    for c,s in (('l',1),('r',-1)):
        R,Q=margin(b,f'helper-{c}-eyelashes-1',s);e=b['p'][T[f'helper-{c}-eye']].reshape(-1,3);o=(e.min(0)+e.max(0))/2;n=len(P)
        for r,m in zip(R[::4],Q[::4]):
            i=(o-r)/np.linalg.norm(o-r);P+=[r+[0,-.0003,.0002],r+i*.0016+[0,.0006,.0005]];M+=[m,m]
        k=len(R[::4])
        for a in range(k-1):q=n+2*a;I+=[[q,q+2,q+1],[q+1,q+2,q+3]] if s>0 else [[q,q+1,q+2],[q+1,q+3,q+2]]
    return np.array(P),np.array(M),np.array(I)
def lids(b,at):
    """How the lids frame the right eye, about its own middle: inner and outer corner, their heights, and the rise and fall of the lids between."""
    U,_=margin(b,'helper-l-eyelashes-2',1);L,_=margin(b,'helper-l-eyelashes-1',1);U=U-at;L=L-at;x0=min(U[:,0].min(),L[:,0].min());x1=max(U[:,0].max(),L[:,0].max());y0=(U[0,1]+L[0,1])/2;y1=(U[-1,1]+L[-1,1])/2;f=lambda V:V[len(V)//2,1]-np.interp(V[len(V)//2,0],[x0,x1],[y0,y1])
    return [round(float(v),5) for v in (*at,x0,x1,y0,y1,f(U),-f(L))]
WHITE=(.29,.45) # a plain part of the eye's picture
def strands(b,face,col,orm,bob,seed=8,edge=300,loose=170):
    """Single hairs: short ones that feather the hairline, longer ones that break up the outline. They lie the way the portrait's hair is combed and take its colour."""
    from scipy.spatial import cKDTree
    rng=np.random.default_rng(seed);p=face['p'];n=face['n0'];t=face['t'];uv_=face['uv'];ey=(b['p'][14598:14670,1].min()+b['p'][14598:14670,1].max())/2;H=cv2.GaussianBlur(orm[...,2].astype(np.float32)/255,(0,0),4.5);kd=cKDTree(p)
    G=cv2.GaussianBlur((col.astype(np.float32)@np.float32([.3,.59,.11])),(0,0),1.2);gx=cv2.Sobel(G,cv2.CV_32F,1,0);gy=cv2.Sobel(G,cv2.CV_32F,0,1);J=[cv2.GaussianBlur(a,(0,0),9) for a in (gx*gx,gy*gy,gx*gy)]
    look=lambda im,u:im[np.clip(((1-u[...,1])*im.shape[0]).astype(int),0,im.shape[0]-1),np.clip((u[...,0]%1*im.shape[1]).astype(int),0,im.shape[1]-1)]
    c=p[t];area=np.linalg.norm(np.cross(c[:,1]-c[:,0],c[:,2]-c[:,0]),axis=1);area*=(c[:,:,1].mean(1)>ey-.055)&(np.ptp(uv_[t][:,:,0],axis=1)<.2);k=rng.choice(len(t),60000,p=area/area.sum());q=rng.dirichlet((1,1,1),len(k));q=q[:,:,None];X=(c[k]*q).sum(1);U=(uv_[t][k]*q).sum(1);N_=unit_((n[t][k]*q).sum(1));h=look(H,U)
    def comb(X,N_,U): # along the hair, on the surface
        a,b_,c_=[look(j,U) for j in J];th=.5*np.arctan2(2*c_,a-b_)+np.pi/2;coh=np.hypot(a-b_,2*c_)/(a+b_+1e-3);r=np.hypot(X[:,0],X[:,2]);az=np.arctan2(X[:,0],X[:,2]);et=np.c_[np.cos(az),0*az,-np.sin(az)];ev=np.array([0,YK+.25,-.02])-X;ev=unit_(ev-N_*(ev*N_).sum(1)[:,None])
        d=et*(np.cos(th)*2*np.pi*r/2048)[:,None]-ev*(np.sin(th)*(Y1-Y0)/1536)[:,None];d=unit_(d);w=np.where((X[:,1]>ey+.03)[:,None],[0,.35,-1.],[0,-.35,-1.]) if not bob else np.tile([0,-1.,-.35],(len(X),1));w=unit_(w-N_*(w*N_).sum(1)[:,None]);d*=np.sign((d*w).sum(1))[:,None]+1e-9;g=np.clip((coh-.25)/.3,0,1)[:,None];return unit_(d*g+w*(1-g))
    P=[];I=[];C=[];s_=look(col,U[h>.95]).astype(float);deep=np.median(s_,0) # the hair's own colour
    for want,count,(l0,l1),wd,lift in ((np.where((h>.22)&(h<.70))[0][:edge],edge,(.007,.014),.00020,.0007),(np.where(h>.90)[0][:loose],loose,(.016,.036),.00011,.0030)):
        for i in want:
            x=X[i];m=N_[i];u=U[i];L=rng.uniform(l0,l1);d=comb(x[None],m[None],u[None])[0];d=unit_(d+.22*rng.normal(size=3));pts=[x-m*.0004];tone=(-1,None)
            for s_ in range(1,4):
                y=x+d*L/3;j=kd.query(y)[1];y=y-n[j]*((y-p[j])@n[j]);x=y;m=n[j];pts.append(y+m*(.0003+lift*(s_/3)**1.5*rng.uniform(.3,1.)));h_=look(H,uv_[j][None])[0]
                if h_>tone[0]:tone=(h_,uv_[j])
                d=unit_(d-m*(d@m))
            cc=look(col,tone[1][None])[0].astype(float);lum=cc@[.3,.59,.11];cc=(cc if tone[0]>.8 and lum<1.5*deep.mean() else deep)*rng.uniform(.62,1.02);v=unit_(np.cross(d,m));z=len(P)
            for a,y in enumerate(pts):w=wd*(1-(a/3)**2*.85);P+=[y-v*w,y+v*w];C+=[cc,cc]
            I+=[[z+2*a+e for e in f] for a in range(3) for f in ((0,1,2),(1,3,2))]
    return np.array(P),np.array(I),np.array(C)
unit_=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
