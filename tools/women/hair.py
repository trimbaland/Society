"""Hair as combed surfaces: each strand line runs along v, so one strand texture lights correctly."""
import numpy as np
from body import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
class Skull:
    def __init__(s,b,ey):
        p=b['p'];ear=sum(np.linalg.norm(target(f'ears/{a}-ear-scale-incr'),axis=1) for a in 'lr');s.C=np.array([0,ey+.036,-.020]);e_=np.where(ear>1e-5)[0];far=(ear<1e-5)|(np.abs(p[:,0])<.0752);k=np.where((np.arange(len(p))<13380)&(p[:,1]>ey-.10)&far)[0]
        t=T['body'];t=t[np.isin(t,k).all(1)];q=[p[t]@np.ones(3)*0] ;q=np.concatenate([p[k],p[t].mean(1),*[(p[t[:,i]]+p[t[:,(i+1)%3]])/2 for i in range(3)]]);d=q-s.C;r=np.linalg.norm(d,axis=1);s.K=cKDTree(d/r[:,None]);s.r=r
        s.B=lambda u:np.stack([u[:,0]**i*u[:,1]**j*u[:,2]**k for i in range(7) for j in range(7-i) for k in (0,1)],1);X=s.B(d/r[:,None]);s.fit=np.linalg.solve(X.T@X+np.eye(X.shape[1])*1e-3*len(X)/100,X.T@r)
    def R(s,d):
        D,i=s.K.query(d,k=14);w=np.exp(-(D/.075)**2)+1e-9;r=s.r[i];hi=r.max(1,keepdims=True);w=w*np.exp((r-hi)/.004);near=(w*r).sum(1)/w.sum(1);g=smooth(.05,.16,D[:,0]);return near*(1-g)+(s.B(d)@s.fit)*g # smooth skull where the ear was
def unit(v):return v/np.linalg.norm(v,axis=-1,keepdims=True)
def wavy(rng,n,k,per=True):
    a=np.arange(n)/n*2*np.pi;o=np.zeros(n)
    for f in range(k//2,k*2):o+=rng.normal()*np.cos(a*f+rng.uniform(0,6.28))/f**.5
    return o/np.abs(o).max()
class Out:
    def __init__(s):s.p=[];s.uv=[];s.e=[];s.i=[];s.n=0
    def grid(s,P,U,V,E,flip=False):
        r,c=P.shape[:2];s.p.append(P.reshape(-1,3));s.uv.append(np.stack([np.broadcast_to(U,(r,c)),np.broadcast_to(V,(r,c))],2).reshape(-1,2));s.e.append(np.broadcast_to(E,(r,c)).reshape(-1))
        a=np.arange(r*c).reshape(r,c);q=np.stack([a[:-1,:-1],a[1:,:-1],a[:-1,1:],a[:-1,1:],a[1:,:-1],a[1:,1:]],2).reshape(-1,3);s.i.append((q[:,::-1] if flip else q)+s.n);s.n+=r*c
    def done(s):return np.concatenate(s.p),np.concatenate(s.uv),np.concatenate(s.e),np.concatenate(s.i)
def arc(P,ax=0):
    d=np.linalg.norm(np.diff(P,axis=ax),axis=2);return np.concatenate([np.zeros_like(np.take(d,[0],ax)),np.cumsum(d,axis=ax)],ax)
def rope(o,path,rad,seg=10,twist=0.,squash=1.,u0=0.):
    path=np.asarray(path);t=unit(np.gradient(path,axis=0));up=unit(np.cross(t,np.array([.3,.2,1.])));b=np.cross(t,up);a=np.arange(seg+1)/seg*2*np.pi;L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]
    r=np.broadcast_to(rad,(len(path),))[:,None,None];A=a[None,:]+twist*L[:,None]
    P=path[:,None]+r*(np.cos(A)[...,None]*up[:,None]+squash*np.sin(A)[...,None]*b[:,None]);o.grid(P,u0+a[None,:]/(2*np.pi)*2.0,L[:,None]/.20,1.)
def hair(q,b,ey,ly):
    rng=np.random.default_rng(q['seed']+50);S=Skull(b,ey);H=q['hairline'];o=Out();C=S.C;st=q['style']
    az=lambda P:np.arctan2(np.abs(P[...,0]),P[...,2]+.02)
    def skin(d,th):
        sh=d.shape;f=d.reshape(-1,3);r=S.R(f).reshape(sh[:-1]);return C+d*(r+th)[...,None]
    def polar(pole,n,m,thick,swirl=0,lock=.0018,k=30):
        pole=unit(np.array(pole,float));ex=unit(np.cross(pole,[1,0,0]));e1=unit(np.cross(ex,pole));a=np.arange(n+1)/n*2*np.pi;ring=np.cos(a)[:,None]*np.array([1.,0,0])+np.sin(a)[:,None]*np.cross(pole,[1.,0,0])
        B=np.linspace(.02,2.9,220);D=np.cos(B)[:,None,None]*pole+np.sin(B)[:,None,None]*ring;P=skin(D,np.zeros(D.shape[:2]));out=P[...,1]<H(az(P));j=np.argmax(out,axis=0);end=B[j];end[:-1]=gaussian_filter1d(end[:-1],1.2,mode='wrap');end[-1]=end[0]
        v=np.linspace(0,1,m)[:,None];v=v**1.0;bt=end*(1-v)+.05*v;aa=a[None,:]+swirl*v;R2=np.cos(aa)[...,None]*np.array([1.,0,0])+np.sin(aa)[...,None]*np.cross(pole,[1.,0,0]);D=np.cos(bt)[...,None]*pole+np.sin(bt)[...,None]*R2
        lk=wavy(rng,n,k);lk=np.r_[lk,lk[0]];th=thick(v,D)+lock*lk*smooth(.04,.25,v);P=skin(D,th);L=arc(P);o.grid(P,a[None,:]/(2*np.pi)*10,L/.20,np.clip(L/.012,0,1),flip=False);return P
    if st=='pompadour':
        def th(v,D):
            fr=smooth(-.55,.55,D[...,2]);up=smooth(-.35,.25,D[...,1]);roll=np.sin(np.pi*np.clip(v,0,1)**.62)**.85
            return -.0010+smooth(0,.10,v)*.006+roll*(.005+.019*fr*up+.009*up)
        polar([0,.86,-.52],116,40,th,swirl=.30,lock=.0036,k=22)
        pole=unit(np.array([0,.86,-.52]));e1=np.array([1.,0,0]);e2=np.cross(pole,e1);base=skin(pole[None],np.array([.012]))[0]
        for k,(r0,r1,h0,h1,rad,ph) in enumerate(((.040,.036,.000,.008,.0165,0),(.030,.022,.017,.026,.0165,2.2),(.012,.002,.031,.040,.0150,4.0))):
            a=np.linspace(0,2*np.pi*1.06,56);r=np.linspace(r0,r1,56);h=np.linspace(h0,h1,56);rope(o,base+pole*h[:,None]+(np.cos(a+ph)*r)[:,None]*e1+(np.sin(a+ph)*r)[:,None]*e2,rad*np.sin(np.linspace(.35,np.pi-.35,56))**.35,12,twist=22,u0=k*.3)
    elif st=='bun':
        bun=unit(np.array([0,-.33,-.94]));K=unit(np.array([0,.93,-.37]))
        def hl(n): # hairline from the forehead, over the ear, to the nape
            A=np.linspace(0,np.radians(177),200);P=[]
            for a in A:
                E=np.linspace(-1.2,1.2,90);D=np.stack([np.cos(E)*np.sin(a),np.sin(E),np.cos(E)*np.cos(a)],1);Q=skin(D,np.zeros(len(D)));P.append(D[np.argmax(Q[:,1]>H(az(Q)))])
            P=np.array(P);P=gaussian_filter1d(P,3,axis=0,mode='nearest');P[0,0]=0;P=np.vstack([P,bun]);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];t=np.linspace(0,L[-1],n);return unit(np.stack([np.interp(t,L,P[:,i]) for i in range(3)],1))
        sl=lambda A,B,t:unit(A*(1-t[:,None])+B*t[:,None]);m,n=52,38;t=np.linspace(0,1,m);s_=np.linspace(0,1,n)
        Hc=hl(m);front=Hc[0];an=lambda D:np.arctan2(D[1],D[2]);a0,a1=an(front),np.pi-np.arctan2(K[1],-K[2]);part=np.stack([0*s_,np.sin(a0+(a1-a0)*s_),np.cos(a0+(a1-a0)*s_)],1);a2=np.pi+np.arctan2(-bun[1],-bun[2]);mid=np.stack([0*t,np.sin(a1+(a2-a1)*t),np.cos(a1+(a2-a1)*t)],1)
        T_,S_=t[:,None,None],s_[None,:,None];D=(1-S_)*Hc[:,None]+S_*mid[:,None]+(1-T_)*part[None]+T_*bun-((1-T_)*(1-S_)*front+(1-T_)*S_*part[-1]+T_*bun);D=unit(D)
        bulge=np.sin(np.pi*t)[:,None];side=np.clip(np.abs(np.where(True,D[...,0],0)),0,1)
        lk=np.interp(np.linspace(0,1,n),np.linspace(0,1,200),wavy(rng,200,16))
        for sg in (1,-1):
            E=D*np.array([sg,1,1.]);ty,sx=t[:,None],s_[None,:];th=.0008+smooth(0,.10,ty)*.0085*smooth(0,.10,sx+.0)+.0075*bulge*smooth(.0,.35,sx)*(.4+side)+.0014*lk[None,:]*smooth(.05,.2,ty)*smooth(0,.15,sx)
            P=skin(E,th);L=arc(P);W=arc(P,1);o.grid(P,W.max(0,keepdims=True)/.055+sg*.21,L/.20,np.clip(np.minimum(L/.0025+.45,W/.012+.02),0,1),flip=sg<0)
        base=skin(bun[None],np.array([.012]))[0];e1=np.array([1.,0,0]);e2=np.cross(bun,e1)
        for k,(r,h,rad,ph) in enumerate(((.030,.008,.0165,0),(.016,.021,.0150,2.5),(.003,.030,.0125,4))):
            a=np.linspace(0,2*np.pi*1.08,48);rr=np.linspace(r,r*.8,48);rope(o,base+bun*h+(np.cos(a+ph)*rr)[:,None]*e1+(np.sin(a+ph)*rr)[:,None]*e2,rad*np.sin(np.linspace(.4,np.pi-.4,48))**.3,11,twist=26,u0=k*.37)
    else: # a waved bob, parted at the side
        n,m=128,54;A=np.arange(n+1)/n*2*np.pi;pole=unit(np.array([.20,.97,.05]));e1=unit(np.cross(pole,[0,0,1.]));e2=np.cross(e1,pole)
        jaw=ly+.004;ear_y=ey-.002;back=ly-.012;rows=[]
        lk=wavy(rng,n,24);lk=np.r_[lk,lk[0]]
        for a in A:
            B=np.linspace(.015,2.6,260);ring=np.sin(a)*np.array([1.,0,0])+np.cos(a)*np.array([0,0,1.]);ring=unit(ring-pole*(ring@pole));D=np.cos(B)[:,None]*pole+np.sin(B)[:,None]*ring
            P=skin(D,np.full(len(B),.0));h=np.degrees(abs((a+np.pi)%(2*np.pi)-np.pi));cover=smooth(44,58,h)
            f=np.linspace(0,1,len(B));side=smooth(40,75,h);P=skin(D,.0045+.0085*smooth(.0,.5,B)*(.45+.75*side)*(1-.80*np.exp(-((D[:,1]*.095+C[1]-(ey+.052-.024*(1-np.cos(a))/2))/.015)**2)));j=int(np.argmax(P[:,1]<ear_y));hemh=H(np.radians(h));hem=hemh*(1-cover)+(jaw+(back-jaw)*smooth(100,160,h))*cover
            if P[:,1].min()<hem and hem>=ear_y:Q=P[:np.argmax(P[:,1]<hem)+1]
            else:
                Q=P[:j+1];last=Q[-1];rad=np.array([last[0],0,last[2]+.02]);L=np.linalg.norm(rad);rad/=L;yy=np.linspace(last[1],hem,40)[1:];g_=(last[1]-yy)/(last[1]-jaw);fwd=np.array([0,0,.010])*side*(h<100)
                Q=np.vstack([Q,np.stack([np.array([0,0,-.02])+rad*(L+.003*np.sin(np.pi*min(1,g*1.0))-(.006+.012*smooth(85,150,h))*max(0,g)**2.2)+np.array([0,y_,0])+fwd*g**1.5 for g,y_ in zip(g_,yy)])])
            L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))];t=np.linspace(0,L[-1],m);rows.append(np.stack([np.interp(t,L,Q[:,i]) for i in range(3)],1))
        P=np.stack(rows,1);P[:,:-1]=gaussian_filter1d(P[:,:-1],1.0,axis=1,mode='wrap');P[:,-1]=P[:,0];Lc=arc(P);v=np.linspace(0,1,m)[:,None]
        phase=P[...,1]*2*np.pi/.043+.9*np.cos(A)[None,:]+.5;amp=smooth(.10,.32,Lc/.20)*smooth(0,.10,1-v);nr=unit(P-np.array([0,ey+.0,-.02]));nr[...,1]*=.3
        P=P+nr*(.0040*np.sin(phase)*amp+.0016*lk[None,:]*smooth(.03,.15,v))[...,None];tot=Lc[-1:];e=np.where(Lc<.02,1,np.clip((tot-Lc)/.010,0,1));hq=np.degrees(np.abs((A+np.pi)%(2*np.pi)-np.pi))[None,:]
        o.grid(P,A[None,:]/(2*np.pi)*11+.16*np.cos(phase)*amp,Lc/.20,np.where(hq<46,e,np.clip(e*2.2,0,1)),flip=True)
    return o.done()
