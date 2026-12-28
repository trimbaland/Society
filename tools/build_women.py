"""Build Lady Margaret, Vivienne Lang and Mrs Hale, and the heads of James, Lord Ashbourne and Thomas, from the CC0
MakeHuman base mesh and the owner's commissioned portraits (assets/art-source/commission).
Usage: MAKEHUMAN_DATA=<makehuman/makehuman/data> python3 tools/build_women.py [id ...]
Writes assets/characters/<id>.js. See docs/CHARACTER_CREDITS.md."""
import base64,io,json,pathlib,sys
ROOT=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(pathlib.Path(__file__).parent/'women'))
import cv2,numpy as np
from PIL import Image
from body import *;from skin import paint,eyes,lashes,shade_,uv as faceuv;from dress import dress,clip,weld_sub,sample,relax;from hair import hair,rope,unit;from who import WHO,MEN;from wrap import finer,seam
HEAD,SPINE=2,1
hexc=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
def one(n,j):
    w=np.zeros((n,13));w[:,j]=1;return w
def loops(t,p,f):
    """Ordered boundary loops of a mesh whose points satisfy f."""
    E={}
    for a,b_ in np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]):E[(a,b_)]=1
    nx={a:b_ for (a,b_) in E if (b_,a) not in E and f(p[a]) and f(p[b_])};o=[]
    while nx:
        s=next(iter(nx));L=[s];c=nx.pop(s)
        while c!=s and c in nx:L.append(c);c=nx.pop(c)
        if len(L)>12:o.append(L)
    return o
def even(P,n,s=2.):
    P=np.vstack([P,P[:1]]);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];t=np.linspace(0,L[-1],n);Q=np.stack([np.interp(t,L,P[:,i]) for i in range(3)],1)
    from scipy.ndimage import gaussian_filter1d
    Q[:-1]=gaussian_filter1d(Q[:-1],s,axis=0,mode='wrap');Q[-1]=Q[0];return Q
def even_(P,n):
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];t=np.linspace(0,L[-1],n);return np.stack([np.interp(t,L,P[:,i]) for i in range(3)],1)
def coarse(t):
    u,i=np.unique(t,return_inverse=True);return i.reshape(-1,3),np.c_[u,u]
class Ropes:
    def __init__(s):s.p=[];s.uv=[];s.i=[];s.n=0
    def grid(s,P,U,V,E,flip=False):
        r,c=P.shape[:2];s.p.append(P.reshape(-1,3));s.uv.append(np.stack([np.broadcast_to(U,(r,c)),np.broadcast_to(V,(r,c))],2).reshape(-1,2));a=np.arange(r*c).reshape(r,c);q=np.stack([a[:-1,:-1],a[1:,:-1],a[:-1,1:],a[:-1,1:],a[1:,:-1],a[1:,1:]],2).reshape(-1,3);s.i.append((q[:,::-1] if flip else q)+s.n);s.n+=r*c
def face_part(b,t,yl):
    """The whole head as one skin: long edges rounded, its map closed at the back."""
    p=b['p'];n=normals(p,T['body']);A,N,t=finer(dict(p=p,w=b['w'],**{'m_'+k:v for k,v in b['m'].items()}),n,t,lambda E:(np.linalg.norm(p[E[:,0]]-p[E[:,1]],axis=1)>.0052)&(p[E][:,:,1].min(1)>yl))
    t,i,u=seam(t,faceuv(A['p']));return dict(p=A['p'][i],t=t,uv=u,w=A['w'][i],m={k[2:]:v[i] for k,v in A.items() if k[:2]=='m_'},n0=N[i])
def eye_parts(q,b,parts):
    ev,evt,et,eu,etex=eyes(q,b);key=np.unique(np.c_[et.ravel(),eu.ravel()],axis=0,return_inverse=True);ids=key[0];parts['eyes']=dict(p=ev[ids[:,0]],t=key[1].reshape(-1,3),uv=evt[ids[:,1]],w=one(len(ids),HEAD))
    lp,lm,li=lashes(b);parts['lashes']=dict(p=lp,t=li,w=one(len(lp),HEAD),m=dict(blink=lm));return etex
def lipline(p):cp=np.linalg.norm(target(UNITS+'mouth-corner-puller'),axis=1);return p[np.argmax(cp*(np.arange(len(cp))<13380)),1]
def man(k):
    """A head to stand in Thomas's collar: aligned to his eyes and neck, tapered inside the linen."""
    q=MEN[k];b=build(q);p=b['p'];w=b['w'];ey=(p[14598:14670,1].min()+p[14598:14670,1].max())/2;arm=w[:,3:9].sum(1);body=np.arange(len(p))<13380
    plane=lambda p:1.497+np.clip(.028-p[:,2],-.02,.13)*.44
    nk=body&(np.abs(p[:,1]-(ey-.115))<.012)&(arm<.02);cz=(p[nk,2].min()+p[nk,2].max())/2;d=np.array([0,1.6465-ey,-.034-cz]);print(k,'shift',d.round(4),'neck half',np.abs(p[nk,0]).max().round(4),((p[nk,2].max()-p[nk,2].min())/2).round(4));p+=d
    h=p[:,1]-plane(p);k_=1-smooth(-.004,.030,h);r=np.hypot(p[:,0]/.0665,(p[:,2]+.034)/.0600);s=1/np.maximum(r,1);k_*=(p[:,1]<1.575)*body;k_=np.where(p[:,2]>.035,k_*smooth(.022,.0,h),k_) # the jaw stays; the neck slips inside the collar
    e_=np.maximum(.97/np.maximum(r,.6),1)-1;k2=(1-smooth(-.014,.020,h))*body*(r<1)*(r>.5) # and fills it
    for i in (0,2):c=-.034 if i else 0;p[:,i]=c+(p[:,i]-c)*(1+(s-1)*k_+e_*k2)
    b['head'].Y+=d[1];b['head'].zr+=d[2];b['w']=w=one(len(p),HEAD);g_=smooth(-.03,.02,h);w[:,HEAD]=g_;w[:,SPINE]=1-g_
    t=T['body'];t=t[((h[t]>-.085)&(arm[t]<.45)).all(1)];cav=cavity(p,lipline(p));inm=cav[t].sum(1)>1;inner=t[inm];t=t[~inm];parts=dict(face=face_part(b,t,1.50))
    mouth=np.vstack([T['helper-upper-teeth'],T['helper-lower-teeth'],T['helper-tongue'],inner]);vc=np.tile(np.float64([140,131,117]),(len(p),1))*.72;vc[13380:13606]=np.array([150,70,68])*.72;parts['skin']=dict(p=p,t=mouth,w=w,m=b['m'],c=vc)
    q['hairline']=None;etex=eye_parts(q,b,parts);finish(k,q,b,parts,etex,[],{},collar=lambda P:smooth(-.012,.012,P[:,1]-plane(P))*.6+.4)
def make(k):
    q=WHO[k];b=build(q);p=b['p'];w=b['w'];ey=(p[14598:14670,1].min()+p[14598:14670,1].max())/2;q['hairline']=None;hl_=q['hairline_rows'](ey);cp=np.linalg.norm(target(UNITS+'mouth-corner-puller'),axis=1);ly=p[np.argmax(cp*(np.arange(len(cp))<13380)),1]
    d=dress(q,b);S=q['dress'];parts={};arm=w[:,3:9].sum(1);ang,yy,C=d['profile'];cz=d['cz'];on=lambda a,y:sample(ang,yy,C,a%(2*np.pi-1e-9),y)
    # Skin that can be seen.
    t=T['body'];al=np.clip((1.42-p[:,1])/(1.42-.95),0,1)
    if k=='vivienne':vis=(arm>.12)|(p[:,1]>1.27)
    else:vis=((arm>.5)&(al>S['cuff']-.13))|((arm<.5)&(p[:,1]>(1.375 if k=='margaret' else 1.44)))
    vis&=(w[:,9:].sum(1)<.3);t=t[vis[t].all(1)];cav=cavity(p,ly);inm=cav[t].sum(1)>1;mouth=np.vstack([T['helper-upper-teeth'],T['helper-lower-teeth'],T['helper-tongue'],t[inm]]);t=t[~inm]
    onface=(p[:,1]>1.395)&(arm<.45);A_=onface[t].all(1)
    face=t[A_];rest=np.vstack([t[~A_],mouth])
    parts['face']=face_part(b,face,1.44);sk=np.array(q['skin'],float)*np.array([.985,.965,.95]);vc=np.tile(sk,(len(p),1));vc[14992:15128]=(140,131,117);vc[13380:13606]=(150,70,68)
    hd=w[:,[5,8]].sum(1);rng=np.random.default_rng(q['seed']);tip=np.zeros(len(p))
    for s in ('L','R'):
        for i in range(1,6):tip=np.maximum(tip,W[:,BN.index(f'finger{i}-3.{s}')]*.8);tip=np.maximum(tip,W[:,BN.index(f'finger{i}-2.{s}')]*.30)
    vc*=1-(hd*.10+tip*.12)[:,None]*np.array([.15,.9,.9]);parts['skin']=dict(p=p,t=rest,w=w,m=b['m'],c=vc)
    etex=eye_parts(q,b,parts);hp,hi=p,face
    if k=='hale': # the coil at the nape, where the portrait has it
        from hair import Out
        c,R_=b['head'].bun();o=Out()
        for r,z,rad,ph in ((R_*.60,.010,R_*.44,0),(R_*.36,-.006,R_*.40,2.5),(R_*.06,-.014,R_*.36,4)):
            a=np.linspace(0,2*np.pi*1.08,60);rope(o,c+np.stack([np.cos(a+ph)*r,np.sin(a+ph)*r,np.linspace(z,z-.004,60)],1),rad*np.sin(np.linspace(.4,np.pi-.4,60))**.3,14,twist=26,u0=ph*.3)
        P_,U_,E_,I_=o.done();parts['hair']=dict(p=P_,t=I_,uv=U_,w=one(len(P_),HEAD),e=E_)
    # Dress: patterned body, plain sleeves.
    bt,bd=d['bodice']
    if S.get('armhole') is None: # part the sleeves from the body along a clean seam
        t1,d1=clip(bt,bd,.5-bd['am']);t2,d2=clip(bt,bd,bd['am']-.5);bt=np.vstack([t1,t2+len(d1['p'])]);bd={n_:np.concatenate([d1[n_],d2[n_]]) for n_ in d1};slv=np.r_[np.zeros(len(t1),bool),np.ones(len(t2),bool)]
    else:slv=np.zeros(len(bt),bool)
    I,P,sw=d['skirt'];na=d['na'];top,bot=1.50,S['hem']-.02;cu=lambda x:np.arctan2(x[:,2]-cz,x[:,0])/(2*np.pi)%1
    B=bd['p'];u=cu(B);tt=bt[~slv];V=[B];U=[u];WW=[bd['w']];wrap=np.ptp(u[tt],axis=1)>.5;tb=tt.copy();n0=len(B);dup={}
    for r in np.where(wrap)[0]:
        for c in range(3):
            v=tt[r,c]
            if u[v]<.5:
                if v not in dup:dup[v]=n0+len(dup)
                tb[r,c]=dup[v]
    dk=np.array(list(dup),int);V.append(B[dk]);U.append(u[dk]+1);WW.append(bd['w'][dk]);o=n0+len(dk);V.append(P);U.append(np.tile(np.arange(na+1)/na,len(P)//(na+1)));WW.append(sw)
    V=np.vstack(V);U=np.concatenate(U);parts['dress']=dict(p=V,t=np.vstack([tb,I+o]),uv=np.c_[U,(V[:,1]-bot)/(top-bot)],w=np.vstack(WW),weld=True)
    cloth=hexc(q['cloth']);trim=hexc(q['trim']);X=[];
    def add(P_,t_,col,w_,e=0.):X.append((P_,t_,np.tile(col,(len(P_),1)) if np.ndim(col)==1 else col,w_,np.full(len(P_),e)))
    if slv.any():
        cut=S['cuff']-(.085 if k=='margaret' else .062);ta,da=clip(bt[slv],bd,cut-bd['al']);add(da['p'],ta,cloth*.87,da['w'],1.)
        tc,dc=clip(bt[slv],bd,bd['al']-cut);nc=normals(dc['p'],tc);add(dc['p']+nc*(.0030 if k=='hale' else .0016),tc,trim*(1 if k=='hale' else .85),dc['w'])
    from scipy.spatial import cKDTree
    kd=cKDTree(B);near=lambda P_:bd['w'][kd.query(P_)[1]]
    if d['sash']:sp,si=d['sash'];sy=sp[:,1];ws=np.zeros((len(sp),13));ws[:,1]=smooth(.86,1.10,sy);ws[:,0]=1-ws[:,1];add(sp,si,cloth*.70 if k=='vivienne' else cloth*.62 if k=='margaret' else np.array([12,12,13.]),ws)
    neck=[L for L in loops(bt,B,lambda x:x[1]>1.25) if k=='vivienne' or abs(B[L][:,0].mean())<.05];cuffs=[] if S.get('armhole') is not None else loops(bt,B,lambda x:x[1]<1.06 and abs(x[0])>.24)
    for L in neck:
        Q=even(B[L],84,1.2);r=Ropes()
        if k=='hale' : # a starched stand collar
            c=Q.mean(0);inw=unit((c-Q)*[1,0,1]);nk=np.stack([Q+inw*.0015,Q+inw*.0035+[0,.014,0],Q+inw*.0060+[0,.030,0],Q+inw*.0085+[0,.030,0],Q+inw*.0070+[0,.012,0]]);r.grid(nk,0,0,1)
            add(r.p[0],r.i[0],trim,near(r.p[0]));continue
        rope(r,Q,.0024 if k=='vivienne' else .0032,5);add(r.p[0],r.i[0],trim,near(r.p[0]))
    for L in cuffs:
        Q=even(B[L],48,1.);r=Ropes()
        rope(r,Q,.0030 if k=='hale' else .0034,7)
        w_=np.zeros((len(r.p[0]),13));w_[:,4 if Q[:,0].mean()<0 else 7]=.75;w_[:,5 if Q[:,0].mean()<0 else 8]=.25;add(r.p[0],r.i[0],trim,w_)
    if k=='margaret': # hem braid
        r=Ropes();a=np.arange(73)/72*2*np.pi
        for h,rr in ((.105,.0022),(.128,.0035)):rad=on(a,np.full(73,h));r2=Ropes();rope(r2,np.c_[np.cos(a)*rad,np.full(73,h),np.sin(a)*rad+cz],rr,4);w_=np.zeros((len(r2.p[0]),13));w_[:,0]=.86;g_=smooth(-.09,.09,r2.p[0][:,0]);w_[:,9]=.14*(1-g_);w_[:,11]=.14*g_;add(r2.p[0],r2.i[0],trim*.8,w_)
    # Shoes and stockings from the figure's own feet.
    t0=T['helper-tights'];t0=t0[(w[t0][:,:,[10,12]].sum(2)>.55).all(1)];ti,par=weld_sub(t0) if k=='vivienne' else coarse(t0);LP=(p[par[:,0]]+p[par[:,1]])/2;LW=(w[par[:,0]]+w[par[:,1]])/2;LP=relax(LP,ti,1,.4);n=normals(LP,ti)
    for s in (-1,1):
        m_=(LP[ti][:,:,0]*s>0).all(1);tk=ti[m_];Q=LP;foot=Q[np.unique(tk)];foot=foot[foot[:,1]<.09+q['heel']];z0,z1=foot[:,2].min(),foot[:,2].max();u=np.clip((Q[:,2]-z0)/(z1-z0),0,1);gy=q['heel']*(1-smooth(.1,.72,u));line=gy+np.interp(u,[0,.12,.35,.62,.72,1],[.062,.052,.034,.040,.090,.12])
        ts,ds=clip(tk,dict(p=Q+n*.0030,w=LW),line-Q[:,1]);add(ds['p'],ts,hexc(q['shoe']),ds['w'])
        if k=='vivienne':
            tl,dl=clip(tk,dict(p=Q+n*.0008,w=LW),np.minimum(Q[:,1]-line+.004,S['hem']+.05-Q[:,1]));add(dl['p'],tl,hexc(q['stocking']),dl['w'])
        hx=foot[foot[:,2]<z0+.03][:,0].mean();h=q['heel']+.010;r=Ropes();a=np.arange(13)/12*2*np.pi;lv=np.linspace(0,1,6);rr=np.interp(lv,[0,.2,.75,1],[.0105,.0095,.0165,.021]) if k=='vivienne' else np.interp(lv,[0,1],[.018,.024])
        r.grid(np.stack([np.c_[hx+np.cos(a)*R_,np.full(13,h*v),z0+.028-.004*(1-v)+np.sin(a)*R_] for v,R_ in zip(lv,rr)]),0,0,1,flip=True);w_=np.zeros((78,13));w_[:,10 if s<0 else 12]=1;add(r.p[0],r.i[0],hexc(q['shoe'])*.8,w_)
    n0=0;Pp=[];Tt=[];Cc=[];Wt=[];Ee=[]
    for P_,t_,c_,w_,e_ in X:Ee.append(e_);Pp.append(P_);Tt.append(np.asarray(t_)+n0);Cc.append(c_);Wt.append(w_);n0+=len(P_)
    parts['plain']=dict(p=np.vstack(Pp),t=np.vstack(Tt),c=np.vstack(Cc),w=np.vstack(Wt),e=np.concatenate(Ee))
    # Pearls: position, radius, bone.
    pearls=[]
    def string(path,r,bone):
        L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))];m=int(L[-1]/(2.02*r))
        for s in np.linspace(0,L[-1],m,endpoint=False):pearls.append([*[float(np.interp(s,L,path[:,i])) for i in range(3)],r,bone])
    nkv=np.where((np.arange(len(p))<13380)&(arm<(.6 if k=='vivienne' else .05))&(p[:,1]>1.36)&(p[:,1]<1.56))[0];Nd=p[nkv];a=np.linspace(-np.pi,np.pi,241)
    def lie(yf,out):
        tr=T['body'];tr=tr[np.isin(tr,nkv).all(1)];uu=np.arctan2(p[:,0],p[:,2]+.035)/(2*np.pi)+.5;tr=tr[np.ptp(uu[tr],axis=1)<.5];_,z_,_=raster(tr,np.c_[uu*240,(p[:,1]-1.36)/.2*200,np.hypot(p[:,0],p[:,2]+.035)],np.ones((len(p),1)),240,200);y_=yf(a);i=np.clip(((a/(2*np.pi)+.5)*240).astype(int),0,239);j=np.clip(((y_-1.36)/.2*200).astype(int),0,199);r_=z_[j,i];ok=r_>0;r_=np.interp(a,a[ok],r_[ok])
        from scipy.ndimage import gaussian_filter1d;r_=gaussian_filter1d(r_,3,mode='wrap')+out;return np.c_[np.sin(a)*r_,y_,np.cos(a)*r_-.035]
    if k=='margaret':
        for dy,r in ((0,.0042),(-.011,.0046)):string(lie(lambda a:1.478+dy-.018*np.cos(a),r*.9),r,SPINE)
    if k=='vivienne': # a long rope, falling over the dress
        ap=np.linspace(0,1,160);half=[]
        for s in (1,):
            xs=.070*(1-ap**3.2);ys=1.425-(1.425-1.075)*np.sin(ap*np.pi/2)**1.0;ys=np.interp(ap,[0,1],[1.43,1.075]);ys=np.interp(ap,[0,1],[1.462,1.085]);xs=np.interp(ap,[0,.12,.3,.6,.85,.95,1],[.064,.066,.064,.054,.034,.018,0]);xs[-1]=0;zs=[]
            tr=np.vstack([T['body'][(arm[T['body']]<.3).all(1)]]);_,zb,_=raster(tr,np.c_[(p[:,0]+.2)*1000,(p[:,1]-1.0)*1000,p[:,2]],np.ones((len(p),1)),400,520);_,zd,_=raster(bt,np.c_[(B[:,0]+.2)*1000,(B[:,1]-1.0)*1000,B[:,2]],np.ones((len(B),1)),400,520);zb=np.maximum(zb,zd)
            zs=np.array([zb[int(np.clip((y_-1.0)*1000,0,519)),int((x_+.2)*1000)] for x_,y_ in zip(xs,ys)]);zs=np.maximum.accumulate(zs[::1]) if False else zs
            from scipy.ndimage import gaussian_filter1d
            zs=gaussian_filter1d(zs,2.5)+.0040;half=np.c_[xs,ys,zs]
        L_=lie(lambda a:1.482-.012*np.cos(a),.0034);side=L_[(a>=.95)];e=side[0];u_=np.linspace(0,1,150)[1:];x_=e[0]*(1-u_**2.6)**.8;y_=e[1]+(1.085-e[1])*u_;z_=np.array([zb[int(np.clip((v-1.0)*1000,0,519)),int((x+.2)*1000)] for x,v in zip(x_,y_)])+.0040;z_=gaussian_filter1d(np.r_[e[2],z_],4)[1:];hang=np.c_[x_,y_,z_];string(gaussian_filter1d(even_(np.vstack([side[::-1],hang,(hang*[-1,1,1])[::-1],side*[-1,1,1]]),700),9,axis=0,mode='nearest')+[0,0,.0015],.0036,SPINE)
    ear=sum(np.linalg.norm(target(f'ears/{a}-ear-lobe-incr'),axis=1) for a in 'lr')
    if k!='hale':
        for s in (-1,1):
            c=np.where((ear>.3*ear.max())&(p[:,0]*s>0)&(np.arange(len(p))<13380))[0];j=c[np.argmin(p[c,1])];e=p[j]+[s*.0035,-.004,.004]
            pearls.append([*map(float,e),.0048,HEAD])
            if k=='vivienne':pearls+= [[*map(float,e-[0,.011,0]),.0038,HEAD],[*map(float,e-[0,.021,0]),.0056,HEAD]]
    finish(k,q,b,parts,etex,pearls,dict(dress=dict(top=top,bottom=bot,seam=S['seam'],hem=S['hem'])))
def finish(k,q,b,parts,etex,pearls,extra,collar=None):
    # Soft shadow from every direction.
    p=b['p']
    names=list(parts);off=0;AV=[];AT=[];AN=[]
    for n_ in names:
        P_=parts[n_];nn=normals(P_['p'],P_['t'])
        if P_.get('weld'):
            _,iv=np.unique(np.round(P_['p'],5),axis=0,return_inverse=True);iv=iv.ravel();acc=np.zeros((iv.max()+1,3));np.add.at(acc,iv,nn);nn=unit(acc[iv]+1e-12)
        P_['n']=nn;AV.append(P_['p']);AN.append(nn);AT.append(P_['t']+off);off+=len(P_['p'])
    # seams between the two halves of the skin share normals
    nb=normals(p,T['body']);parts['face']['n']=parts['face']['n0'];ns=parts['skin']['n'];ns[:13380]=nb[:13380];AN=[parts[n_]['n'] for n_ in names]
    AV=np.vstack(AV);AN=np.vstack(AN);keep=[i for i,n_ in enumerate(names) if n_!='lashes'];ATT=np.vstack([AT[i] for i in keep]);acc=np.zeros(len(AV));tot=np.full(len(AV),1e-6);N_=96
    for i in range(N_):
        yv=1-2*(i+.5)/N_*.93;ph=i*2.399963;D_=np.array([np.sqrt(1-yv*yv)*np.cos(ph),yv,np.sqrt(1-yv*yv)*np.sin(ph)]);ux=unit(np.cross(D_,[.01,.02,1.]));uy=np.cross(D_,ux);SV=np.c_[AV@ux*420+512,(AV@uy)*420+512-420*(np.array([0,.9,0])@uy),AV@D_];_,zb,_=raster(ATT,SV,np.zeros((len(AV),1)),1024,1024)
        O=AV+AN*.004;sx=np.clip((O@ux*420+512).astype(int),0,1023);sy=np.clip((O@uy*420+512-420*(np.array([0,.9,0])@uy)).astype(int),0,1023);vis_=(O@D_)+.004>zb[sy,sx];wt=np.clip(AN@D_,0,1)*(1.25 if yv>0 else .55);acc+=vis_*wt;tot+=wt
    ao=np.clip(acc/tot,0,1);off=0
    for n_ in names:parts[n_]['ao']=ao[off:off+len(parts[n_]['p'])];off+=len(parts[n_]['p'])
    if collar:parts['face']['ao']=parts['face']['ao']*collar(parts['face']['p'])
    col,orm=paint(q,b,parts['face']['ao'][:len(p)]);parts['skin']['c']=parts['skin']['c']*shade_(.55+.45*parts['skin']['ao'])
    ins=np.zeros(len(p),bool);ins[13380:]=True;parts['skin']['c'][ins]*=.72;cav=cavity(p,lipline(p));parts['skin']['c'][cav]=(58,18,18)
    if 'plain' in parts:P_=parts['plain'];P_['c']=np.where(P_['e'][:,None]>.5,255*(.52+.48*P_['ao'][:,None]),P_['c']*(.45+.55*P_['ao'][:,None]))
    for n_ in {'dress','hair'}&set(parts):parts[n_]['c']=np.tile(255*((.62 if n_=='hair' else .52)+(.38 if n_=='hair' else .48)*parts[n_]['ao'][:,None]),(1,3))
    out=dict(id=k,source='makehuman a8bc2d54 CC0',bones=b['bones'],parts={},pearls=[[round(x,5) for x in e] for e in pearls],**extra)
    for n_ in names:
        P_=parts[n_];u_,iv=np.unique(P_['t'],return_inverse=True);iv=iv.reshape(-1,3).astype('<u2');assert len(u_)<65536
        def qz(a):mn=a.min(0);r=np.maximum(a.max(0)-mn,1e-9);return b64(np.round((a-mn)/r*65535).astype('<u2')),np.r_[mn,r].round(7).tolist()
        o=dict(n=len(u_),idx=b64(iv));o['pos'],o['qp']=qz(P_['p'][u_]);o['nrm']=b64(np.round(P_['n'][u_]*127).astype('i1'))
        if 'uv' in P_:o['uv'],o['qu']=qz(P_['uv'][u_])
        if 'c' in P_:o['col']=b64(np.clip(P_['c'][u_],0,255).astype('u1'))
        if 'e' in P_:o['edge']=b64(np.clip(P_['e'][u_]*255,0,255).astype('u1'))
        w_=P_['w'][u_];ji=np.argsort(-w_,axis=1)[:,:4];jw=np.take_along_axis(w_,ji,1);jw/=jw.sum(1,keepdims=True);iw=np.round(jw*255).astype(int);iw[:,0]+=255-iw.sum(1);o['ji']=b64(ji.astype('u1'));o['jw']=b64(iw.astype('u1'))
        if 'm' in P_:
            o['morph']={}
            for mn_,a in P_['m'].items():
                a=a[u_];mx=float(np.abs(a).max())
                if mx>1e-6:o['morph'][mn_]=[round(mx,7),b64(np.round(a/mx*127).astype('i1'))]
        out['parts'][n_]=o
    def pic(a,qv,mode='RGB'):f=io.BytesIO();Image.fromarray(a,mode).save(f,'JPEG',quality=qv,subsampling=0 if qv>85 else 2);return 'data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()
    out['maps']=dict(face=pic(col,88),relief=pic(orm,84),eye=pic(etex,88))
    txt='export const DATA='+json.dumps(out,separators=(',',':'))+';\n';(ROOT/'assets/characters'/f"{q.get('file',k)}.js").write_text(txt);print(k,len(txt)//1024,'KB',{n_:len(P_['t']) for n_,P_ in parts.items()},'pearls',len(pearls))
if __name__=='__main__':
    for k in sys.argv[1:] or [*WHO,*MEN]:(man if k in MEN else make)(k)
