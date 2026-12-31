"""Cut and drape period dress over the posed figure."""
import numpy as np
from body import *
from scipy.ndimage import gaussian_filter,gaussian_filter1d
def weld_sub(t):
    """Midpoint-subdivide: returns new triangles and, per new vertex, its two parents."""
    e={};par=[];ids=np.unique(t);mp={int(v):k for k,v in enumerate(ids)};par=[(v,v) for v in ids];o=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in e:e[k]=len(par);par.append(k)
        return e[k]
    for a,b,c in t:
        x,y,z=mid(a,b),mid(b,c),mid(c,a);A,B,C=mp[int(a)],mp[int(b)],mp[int(c)];o+=[(A,x,z),(x,B,y),(z,y,C),(x,y,z)]
    return np.array(o),np.array(par)
def relax(p,t,n,k=.5,pin=None):
    E=np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);E=np.vstack([E,E[:,::-1]])
    c=np.bincount(E[:,0],minlength=len(p)).astype(float)[:,None]
    for _ in range(n):
        s=np.zeros_like(p);np.add.at(s,E[:,0],p[E[:,1]]);d=(s/np.maximum(c,1)-p)*k;p=p+(d if pin is None else d*(1-pin[:,None]))
    return p
def clip(t,A,f):
    """Keep the part of the mesh where f>=0. A is a dict of per-vertex arrays."""
    A={k:list(v) for k,v in A.items()};f=list(f);e={};o=[]
    def cut(a,b):
        k=(min(a,b),max(a,b))
        if k not in e:
            u=f[a]/(f[a]-f[b]);e[k]=len(f);f.append(0.)
            for n in A:A[n].append(A[n][a]*(1-u)+A[n][b]*u)
        return e[k]
    for q in t:
        q=[int(x) for x in q];s=[f[x]>=0 for x in q]
        if all(s):o.append(q);continue
        if not any(s):continue
        r=[]
        for i in range(3):
            a,b=q[i],q[(i+1)%3]
            if f[a]>=0:r.append(a)
            if (f[a]>=0)!=(f[b]>=0):r.append(cut(a,b))
        o+=[(r[0],r[i],r[i+1]) for i in range(1,len(r)-1)]
    o=np.array(o);u=np.unique(o);m=np.zeros(len(f),int);m[u]=np.arange(len(u));return m[o],{k:np.array(v)[u] for k,v in A.items()}
NA,NY=192,260
def drape(q,b,arm):
    """Radial cloth profile R(angle,height) round the figure, from armpit to floor."""
    p=b['p'];t=T['helper-tights'];keep=(arm[t].max(1)<.35);t=t[keep];cz=-.045;Y0_,Y1_=.0,1.50
    a=np.arctan2(p[:,2]-cz,p[:,0])/(2*np.pi)%1;r=np.hypot(p[:,0],p[:,2]-cz);R=np.zeros((NY,NA))
    tt=t[(np.ptp(a[t],axis=1)<.5)];ta=t[(np.ptp(a[t],axis=1)>=.5)];V=[];K=[]
    for s in (-1,0,1):K.append(tt+len(V)*len(p));V.append(np.c_[(a+s)*NA,(p[:,1]-Y0_)/(Y1_-Y0_)*NY,r])
    aw=a.copy();aw[a<.5]+=1
    for s in (-1,0):K.append(ta+len(V)*len(p));V.append(np.c_[(aw+s)*NA,(p[:,1]-Y0_)/(Y1_-Y0_)*NY,r])
    _,z,_i=raster(np.vstack(K),np.vstack(V),np.ones((len(V)*len(p),1)),NA,NY);R=np.where(z>0,z,0)
    ang=(np.arange(NA)+.5)/NA*2*np.pi;d=np.c_[np.cos(ang),np.sin(ang)]
    for j in range(NY): # stretch the cloth across hollows: convex support function, then back to radius
        if R[j].max()<=0:continue
        P=d*R[j][:,None];S=(P@d.T).max(0);R[j]=np.min(S[None,:]/np.maximum(d@d.T,1e-3)+(d@d.T<.05)*9,axis=1)
    y=(np.arange(NY)+.5)/NY*(Y1_-Y0_)+Y0_
    return ang,y,R,cz
def sample(ang,y,R,A,Yv):
    u=(A/(2*np.pi)*len(ang)-.5)%len(ang);v=np.clip((Yv-y[0])/(y[1]-y[0]),0,len(y)-1.001);i=u.astype(int)%len(ang);j=v.astype(int);f=u-np.floor(u);g=v-j;i2=(i+1)%len(ang)
    return (R[j,i]*(1-f)+R[j,i2]*f)*(1-g)+(R[j+1,i]*(1-f)+R[j+1,i2]*f)*g
def dress(q,b):
    S=q['dress'];p=b['p'];w=b['w'];arm=arms(w);rng=np.random.default_rng(q['seed'])
    ang,y,R,cz=drape(q,b,arm);C=R.copy();hip=p[np.unique(T['helper-tights'])];
    top=np.searchsorted(y,1.30);seam=S['seam'];hem=S['hem']
    # Cloth falls from the bust and hips; how closely depends on the cut.
    dy=y[1]-y[0]
    for j in range(top,-1,-1):
        ease=np.interp(y[j],[hem,seam-.02,seam+.02,1.15,1.30,1.40],S['ease']);C[j]=np.maximum(R[j]+ease if R[j].max()>0 else 0,C[j+1]-dy*np.interp(y[j],[0,seam-.05,seam,1.12,1.30],S['cling'])) if j<top else R[j]+ease
    C=gaussian_filter(C,(3.0,2.0),mode=('nearest','wrap'))
    th=ang[None,:];ph=rng.uniform(0,6.28,8);drop=np.clip((seam-y)/(seam-hem),0,1)[:,None]
    fold=sum(np.cos(th*n+ph[k]+1.6*drop*np.sin(th*2+ph[k+3]))/ (1+.5*k) for k,n in enumerate(S['folds']))
    fold=fold-.30*fold*fold+.25 # round ridges, narrow valleys
    C=C+drop**.8*S['flare']*smooth(0,.12,drop)+drop**.55*S['fold']*fold*smooth(0,S.get('gather',.12),drop)
    C+=S['wr']*smooth(seam-.02,seam+.05,y)[:,None]*smooth(1.27,1.18,y)[:,None]*(np.sin(y[:,None]*95+3*np.sin(th*2+1)+1.5*np.sin(th*5))*.6+np.sin(y[:,None]*61+4*np.cos(th*3)))
    if S.get('blouse'):C+=S['blouse']*np.exp(-((y[:,None]-seam-.035)/.030)**2) # fullness gathered over the belt
    # Bodice and sleeves from the figure's own surface.
    t0=T['helper-tights'];t,par=weld_sub(t0);A=(p[par[:,0]]+p[par[:,1]])/2;ww=(w[par[:,0]]+w[par[:,1]])/2;am=arms(ww);A=relax(A,t,2,.5);n=normals(A,t)
    lower=arms(ww)-ww[:,[3,6]].sum(1);upper=ww[:,[3,6]].sum(1)
    sl=S['sleeve'];along=np.where(am>.0,np.clip((1.42-A[:,1])/(1.42-.95),0,1),0)
    off=np.interp(along,[0,.15,.45,.75,.93,1],sl)*smooth(.25,.75,am)+S['ease'][-1]*(1-smooth(.25,.75,am))
    off=off+smooth(.4,.9,am)*S['wr']*1.6*(np.sin(A[:,1]*130+A[:,2]*60)+.7*np.sin(A[:,1]*83-A[:,2]*110+1))*np.interp(along,[0,.3,.5,.7,1],[.2,.6,1.2,.7,.2])
    B=A+n*off[:,None];a=np.arctan2(A[:,2]-cz,A[:,0]);rr=sample(ang,y,C,a,A[:,1]);k=smooth(1.36,1.25,A[:,1])*(1-smooth(.12,.40,am))
    flat=np.c_[np.cos(a)*rr,A[:,1],np.sin(a)*rr+cz];B=B*(1-k[:,None])+flat*k[:,None];B=relax(B,t,S.get('soft',3),.45,pin=smooth(.55,.9,am)*.6)
    data=dict(p=B,w=ww,am=am,al=along);t,data=clip(t,data,np.maximum(data['am']-.5,(data['p'][:,1]-(seam-.012))/.1))
    x,yy,zz=data['p'].T;nk=S['neck'];line=np.where(zz>cz,nk['front']+nk['curve']*np.abs(x)**nk['pow'],nk['back']+nk['curveb']*np.abs(x)**2);t,data=clip(t,data,line-yy)
    if S.get('armhole') is not None:t,data=clip(t,data,S['armhole']-data['am'])
    else:t,data=clip(t,data,(S['cuff']-data['al'])+(data['am']<.5)*1.)
    # Over the hips the bodice moves as the sash and skirt do, not as the thighs beneath it.
    near_=smooth(seam+.17,seam+.03,data['p'][:,1])*(1-smooth(.02,.15,data['am']));hang=np.zeros_like(data['w']);hang[:,1]=smooth(.86,1.10,data['p'][:,1]);hang[:,0]=1-hang[:,1];data['w']=data['w']*(1-near_[:,None])+hang*near_[:,None]
    # Skirt.
    rows=np.r_[np.linspace(seam+.012,seam-.05,5)[:-1],np.linspace(seam-.05,hem,S.get('rows',16))];na=108;aa=np.arange(na+1)/na*2*np.pi;P=[];UV=[]
    for r in rows:
        Hm=S.get('dip',0)*smooth(seam,hem,r)*np.cos(aa*S.get('dipn',4));rad=sample(ang,y,C,aa%(2*np.pi-1e-9),np.full(na+1,r))-.0015;P.append(np.c_[np.cos(aa)*rad,np.full(na+1,r)+Hm,np.sin(aa)*rad+cz])
    P=np.concatenate(P);m=len(rows);I=np.array([(i*(na+1)+j,(i+1)*(na+1)+j,i*(na+1)+j+1,i*(na+1)+j+1,(i+1)*(na+1)+j,(i+1)*(na+1)+j+1) for i in range(m-1) for j in range(na)]).reshape(-1,3)[:,::-1]
    sw=np.zeros((len(P),NB));g=smooth(seam-.02,.45,P[:,1])*S.get('leg',.18);side=smooth(-.09,.09,P[:,0]);sw[:,9]=g*(1-side);sw[:,11]=g*side;s_=smooth(.86,1.10,P[:,1])*(1-g);sw[:,1]=s_;sw[:,0]=1-g-s_
    def tubes(level,h,out,m=4,wf=None): # a belt, sash or band lying on the cloth
        aa=np.arange(73)/72*2*np.pi;Q=[]
        for k in range(m+1):
            v=k/m;yy=level+h*(1-2*v)/1;rad=sample(ang,y,C,aa%(2*np.pi-1e-9),np.full(73,yy))+out*np.sin(np.pi*np.clip(v*.96+.02,0,1))**.45+.0006;Q.append(np.c_[np.cos(aa)*rad,np.full(73,yy),np.sin(aa)*rad+cz])
        return np.concatenate(Q),np.array([(i*73+j,(i+1)*73+j,i*73+j+1,i*73+j+1,(i+1)*73+j,(i+1)*73+j+1) for i in range(m) for j in range(72)]).reshape(-1,3)[:,::-1]
    sash=tubes(*S['sash']) if S.get('sash') else None
    return dict(bodice=(t,data),skirt=(I,P,sw),sash=sash,cz=cz,profile=(ang,y,C),na=na)
