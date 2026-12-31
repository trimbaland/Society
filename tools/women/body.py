"""Shape, pose and weight a woman from the CC0 MakeHuman base mesh. Metres, y up, facing +z."""
import ctypes,functools,json,os,pathlib,subprocess,tempfile
import numpy as np
HERE=pathlib.Path(__file__).parent;D=os.environ.get('MAKEHUMAN_DATA','/home/claude/ext/makehuman/makehuman/data')+'/'
_so=pathlib.Path(tempfile.gettempdir())/'society_raster.so'
subprocess.run(['gcc','-O3','-march=native','-shared','-fPIC','-o',str(_so),str(HERE/'raster.c'),'-lm'],check=True)
_L=ctypes.CDLL(str(_so));_P=lambda a,t:a.ctypes.data_as(ctypes.POINTER(t))
def raster(tri,v,a,w,h):
    """Rasterise triangles (x,y in pixels, larger z wins) carrying per-vertex attributes."""
    tri=np.ascontiguousarray(tri,np.int32);v=np.ascontiguousarray(v,np.float32);a=np.ascontiguousarray(a,np.float32);k=a.shape[1]
    o=np.zeros((h,w,k),np.float32);z=np.full((h,w),-1e9,np.float32);i=np.full((h,w),-1,np.int32)
    _L.raster(len(tri),_P(tri,ctypes.c_int),_P(v,ctypes.c_float),_P(tri,ctypes.c_int),_P(a,ctypes.c_float),k,w,h,_P(o,ctypes.c_float),_P(z,ctypes.c_float),_P(i,ctypes.c_int));return o,z,i
def load_obj(path):
    V=[];VT=[];G={};g='x'
    for l in open(path):
        s=l.split()
        if not s:continue
        if s[0]=='v':V.append([float(x) for x in s[1:4]])
        elif s[0]=='vt':VT.append([float(x) for x in s[1:3]])
        elif s[0]=='g':g=s[1]
        elif s[0]=='f':G.setdefault(g,[]).append([[int(y or 0)-1 for y in x.split('/')[:2]] for x in s[1:]])
    return np.array(V),np.array(VT),G
V0,VT,G=load_obj(D+'3dobjs/base.obj')
def tris(faces,k=0):return np.array([[f[0][k],f[i][k],f[i+1][k]] for f in faces for i in range(1,len(f)-1)])
T={k:tris(G[k]) for k in G if 'joint' not in k}
@functools.lru_cache(None)
def target(name):
    d=np.zeros_like(V0)
    for l in open(D+'targets/'+name+'.target'):
        s=l.split()
        if len(s)==4 and l[0]!='#':d[int(s[0])]=[float(x) for x in s[1:]]
    return d
def normals(v,t):
    n=np.zeros_like(v);f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    for k in range(3):np.add.at(n,t[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);d=a@b;K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);return np.eye(3)+K+K@K/(1+d)
def axis(ax,an):
    ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(an)*K+(1-np.cos(an))*K@K
RIG=json.load(open(D+'rigs/default.mhskel'));_w=json.load(open(D+'rigs/default_weights.mhw'))['weights']
BN=list(RIG['bones']);W=np.zeros((len(V0),len(BN)))
for b,l in _w.items():
    for v,w in l:W[v,BN.index(b)]=w
_none=np.where(W.sum(1)<1e-6)[0]
if len(_none): # helpers without weights take those of the nearest body vertex
    from scipy.spatial import cKDTree
    have=np.where(W.sum(1)>1e-6)[0];W[_none]=W[have[cKDTree(V0[have]).query(V0[_none])[1]]]
W/=W.sum(1,keepdims=True)
UNITS='expression/units/caucasian/'
def shape(q):
    v=V0.copy();wt=q['weight']
    for a,w in (('young',1-q['age']),('old',q['age'])):
        if w<=0:continue
        sx=q.get('sex','female');v+=w*target(f'macrodetails/caucasian-{sx}-'+a)
        for k,ww in (('averageweight',1-abs(wt)),('maxweight' if wt>0 else 'minweight',abs(wt))):
            v+=w*ww*(target(f'macrodetails/universal-{sx}-{a}-averagemuscle-{k}')+q['ideal']*target(f'macrodetails/proportions/{sx}-{a}-averagemuscle-{k}-idealproportions'))
    for k,x in q['d'].items():v+=x*target(k)
    if q.get('slim'): # lighter arms, calves and shoulders than the base mesh, which is broad for a woman of the twenties
        for k,x in {'hip/hip-scale-horiz-decr':.5,'torso/torso-scale-horiz-decr':.45,'torso/torso-vshape-decr':.5,**{f'armslegs/{h}-{n}-decr':x for h in 'lr' for n,x in {'upperarm-scale-horiz':.5,'upperarm-scale-depth':.6,'upperarm-fat':.5,'upperarm-shoulder-muscle':.8,'lowerarm-scale-horiz':.3,'lowerarm-scale-depth':.3,'lowerleg-scale-horiz':.4,'lowerleg-scale-depth':.4,'lowerleg-muscle':.4}.items()}}.items():v+=q['slim']*x*target(k)
    v-=.045*target(UNITS+'mouth-open')
    v+=q.get('lidrest',.13)*(target(UNITS+'eye-left-closure')+target(UNITS+'eye-right-closure'))+q.get('ease',.10)*target(UNITS+'mouth-corner-puller')
    return v
# The skeleton every figure shares. 0-12 trunk and limbs, 13-42 three joints for each of ten fingers (thumb first), then feet, eyes and the lower half of each forearm, which carries the turn of the wrist.
ORDER=['root','spine','head','leftUpper','leftLower','leftHand','rightUpper','rightLower','rightHand','leftThigh','leftShin','rightThigh','rightShin']+[f'{s}Finger{i}{k}' for s in ('left','right') for i in range(1,6) for k in (1,2,3)]+['leftFoot','rightFoot','leftEye','rightEye','leftTwist','rightTwist']
PARENT=[-1,0,1,1,3,4,1,6,7,0,9,0,11]+[h if k==0 else 13+g*15+i*3+k-1 for g,h in ((0,5),(1,8)) for i in range(5) for k in range(3)]+[10,12,2,2,4,7]
NB=len(ORDER);SHINS=[10,12,43,44];LEGS=[9,10,11,12,43,44]
arms=lambda w:w[...,3:9].sum(-1)+w[...,13:43].sum(-1)+w[...,47]+w[...,48]
hands=lambda w:w[...,5]+w[...,8]+w[...,13:43].sum(-1)
def build(q):
    """Return posed vertices, morphs, Society bone anchors and skin weights."""
    v=shape(q);J=lambda n:v[RIG['joints'][n]].mean(0);head=lambda b:J(RIG['bones'][b]['head']);tail=lambda b:J(RIG['bones'][b]['tail'])
    talk=.36*target(UNITS+'mouth-open')+.10*target(UNITS+'mouth-depression')
    smile=.42*target(UNITS+'mouth-corner-puller')+.16*(target(UNITS+'eye-left-slit')+target(UNITS+'eye-right-slit'))
    blink=(1-q.get('lidrest',.13))*(target(UNITS+'eye-left-closure')+target(UNITS+'eye-right-closure'));brow=target(UNITS+'eyebrows-left-inner-up')+target(UNITS+'eyebrows-right-inner-up')
    both=lambda n:target(UNITS+n%'left')+target(UNITS+n%'right')
    # Lips for speech, on top of the jaw: drawn forward (oo, w), drawn back (ee, s), pressed shut (m, b, p). Brows: raised outside, and drawn down.
    more=dict(round=.85*target(UNITS+'mouth-pursing')+.10*target(UNITS+'mouth-protusion'),wide=.75*target(UNITS+'mouth-retraction')+.35*target(UNITS+'mouth-upward-retraction')+.25*target(UNITS+'mouth-corner-puller'),press=.8*target(UNITS+'mouth-compression'),lift=both('eyebrows-%s-extern-up')+.5*both('eyebrows-%s-up'),frown=.6*both('eyebrows-%s-down')+.25*both('eye-%s-slit'))
    body=v[:13380];lo=body[:,1].min();scale=(1.77-q.get('heel',.02))/(body[:,1].max()-lo)
    ear=sum(np.linalg.norm(target(f'ears/{a}-ear-{k}'),axis=1) for a in 'lr' for k in ('scale-incr','lobe-incr'));ea=smooth(.02,.25,ear/ear.max());sx=np.sign(v[:,0]);at=(.745-.05*(q.get('tuck',.5)>.9))+0*sx;v[:,0]+=ea*(sx*np.minimum(np.abs(v[:,0]),at)-v[:,0])*q.get('tuck',.5)
    M={b:np.eye(4) for b in BN}
    def turn(bones,at,R):
        A=np.eye(4);A[:3,:3]=R;A[:3,3]=at-R@at
        for b in bones:M[b]=A@M[b]
    here=lambda b,p:(M[b]@np.r_[p,1])[:3]
    bones={};tips={}
    for s,x in (('.L',1),('.R',-1)):
        fingers=[f'finger{i}-{k}{s}' for i in range(1,6) for k in (1,2,3)]
        for i in (2,4,5): # draw the fingers together
            a=head(f'finger{i}-1{s}');di=tail(f'finger{i}-3{s}')-a;d3=tail(f'finger3-3{s}')-head(f'finger3-1{s}');R=rot(di,di/np.linalg.norm(di)*.22+d3/np.linalg.norm(d3)*.78);turn([f'finger{i}-{m}{s}' for m in (1,2,3)],a,R)
        # A relaxed hand: each joint folds towards the palm.
        kn=[head(f'finger{i}-1{s}') for i in (2,5)];wr=head('wrist'+s);palm=-np.cross(kn[0]-wr,kn[1]-wr)*x;palm/=np.linalg.norm(palm)
        for i in range(2,6):
            for k in (1,2,3):
                a=head(f'finger{i}-{k}{s}');d=tail(f'finger{i}-3{s}')-head(f'finger{i}-1{s}');ax=np.cross(d,palm);at=here(f'finger{i}-{k}{s}',a)
                turn([f'finger{i}-{m}{s}' for m in range(k,4)],at,axis(ax,q.get('curl',.10)*(1+.10*(i-2))*(1.0 if k<3 else .7)))
        hand=['wrist'+s]+[b for b in BN if b.startswith('metacarpal') and b.endswith(s)]+fingers;fore=['lowerarm01'+s,'lowerarm02'+s];up=['upperarm01'+s,'upperarm02'+s]
        sh,el,wr=head('upperarm01'+s),head('lowerarm01'+s),head('wrist'+s)
        R=rot(el-sh,np.array([x*.110,-.262,.020]));half=rot(np.eye(3)[1],R@np.eye(3)[1])
        turn(up+fore+hand,sh,R);turn(['shoulder01'+s],sh,axis(np.array([0,0,1.]),-x*.16))
        e=here(fore[0],el);w=here(fore[0],wr);R=rot(w-e,np.array([x*.085,-.222,.030]));turn(fore+hand,e,R)
        w=here('wrist'+s,wr);m=here('wrist'+s,tail('finger3-3'+s) if f'finger3-3{s}' in BN else wr);R=rot(m-w,np.array([x*.05,-.15,.045]));turn(hand,w,R)
        hip=head('upperleg01'+s);an=head('foot'+s);R=rot(an-hip,np.array([x*.012-0,-1,(an-hip)[2]/abs((an-hip)[1])]));leg=['upperleg01'+s,'upperleg02'+s,'lowerleg01'+s,'lowerleg02'+s];ft=[b for b in BN if (b.startswith('foot') or b.startswith('toe')) and b.endswith(s)]
        turn(leg+ft,hip,R);turn(ft,here('foot'+s,an),axis(np.array([1.,0,0]),q['heel']/.175)@axis(np.array([0,1.,0]),-x*.12)@R.T);turn([b for b in ft if b.startswith('toe')],here('toe2-1'+s,head('toe2-1'+s)),axis(np.array([1.,0,0]),-q['heel']/.175))
        k='left' if x<0 else 'right';bones[k+'Upper']=here('upperarm01'+s,sh);bones[k+'Lower']=here('lowerarm01'+s,el);bones[k+'Hand']=here('wrist'+s,wr);bones[k+'Foot']=here('foot'+s,an);bones[k+'Eye']=head('eye'+s);bones[k+'Twist']=(bones[k+'Lower']+bones[k+'Hand'])/2;
        for i in range(1,6):
            for m_ in (1,2,3):b_=f'finger{i}-{m_}{s}';bones[f'{k}Finger{i}{m_}']=here(b_,head(b_));tips[f'{k}{i}{m_}']=here(b_,tail(b_))
        bones[k+'Thigh']=here('upperleg01'+s,hip);bones[k+'Shin']=here('lowerleg01'+s,head('lowerleg01'+s))
    A=np.stack([M[b] for b in BN]);S=np.einsum('vb,bij->vij',W,A);p=np.einsum('vij,vj->vi',S[:,:3,:3],v)+S[:,:3,3];R3=S[:,:3,:3]
    bones['head']=(head('neck03')+head('head'))/2;bones['spine']=head('spine04')
    org=np.array([0,lo,(bones['head'][2])]);fz=.035
    to=lambda x:(x-org)*scale+np.array([0,q.get('heel',.02),-fz])
    out={k:np.einsum('vij,vj->vi',R3,d)*scale for k,d in dict(talk=talk,smile=smile,blink=blink,brow=brow,**more).items()}
    order=ORDER;par=PARENT
    anchors=[[0,0,0]]+[to(bones[k]).tolist() for k in order[1:]]
    idx={n:i for i,n in enumerate(order)};w13=np.zeros((len(v),NB));extra=flexion(bones,tips)
    for j,b in enumerate(BN):
        sd='left' if b.endswith('.R') else 'right';w=W[:,j]
        def put(n,f=1.):w13[:,idx[n]]+=w*f
        if b.startswith('finger'):put(f'{sd}Finger{b[6]}{b[8]}')
        elif b.startswith(('metacarpal','wrist')):put(sd+'Hand')
        elif b=='lowerarm02'+b[-2:]:put(sd+'Twist')
        elif b.startswith('lowerarm'):put(sd+'Lower')
        elif b.startswith('upperarm'):put(sd+'Upper')
        elif b.startswith('shoulder01'):put(sd+'Upper',.45);put('spine',.55)
        elif b.startswith('upperleg'):put(sd+'Thigh')
        elif b.startswith('lowerleg'):put(sd+'Shin')
        elif b.startswith(('foot','toe')):put(sd+'Foot')
        elif b.startswith(('pelvis','root','spine05')):put('root')
        elif b.startswith(('clavicle','breast','spine')):put('spine')
        elif b=='neck01':put('spine',.8);put('head',.2)
        elif b=='neck02':put('spine',.4);put('head',.6)
        elif b=='neck03':put('spine',.1);put('head',.9)
        else:put('head')
    P=to(p);head=None
    if q.get('face'): # shape the head to its portrait
        from likeness import Head
        head=Head(q['face'],P);P=P+head.warp(P);lo_=np.unique(np.r_[T['helper-lower-teeth'].ravel(),T['helper-tongue'].ravel()]);up_=np.unique(T['helper-upper-teeth']);P[up_]+=[0,-.0062,.0005];P[lo_]+=[0,-.0055,-.0055];P[np.r_[up_,lo_],0]*=.90;q['skin']=tuple(np.array(head.tone())*q.get('lift',1.06)/np.array([.985,.965,.95]))
    if q.get('face'): # the base figure has a deep split in the hollow of the throat: ease it
        t=T['body'];E=np.unique(np.sort(np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1),axis=0);y0=P[14598:14670,1].mean();k=(np.abs(P[:,0])<.045)&(P[:,1]<y0-.125)&(P[:,1]>y0-.27)&(P[:,2]>-.03);k[13380:]=False;k=k[:,None]*(smooth(.045,.020,np.abs(P[:,0]))*smooth(y0-.125,y0-.150,P[:,1])*smooth(y0-.27,y0-.24,P[:,1]))[:,None]
        for _ in range(14):
            s_=np.zeros_like(P);c_=np.zeros((len(P),1));np.add.at(s_,E[:,0],P[E[:,1]]);np.add.at(s_,E[:,1],P[E[:,0]]);np.add.at(c_,E.ravel(),1);P=P+.6*k*(s_/np.maximum(c_,1)-P)*(c_>0)
    return dict(tips={k:to(x) for k,x in tips.items()},p=P,head=head,m=out,bones=[dict(name=n,parent=q_,at=[round(c,5) for c in a],**extra.get(n,{})) for n,q_,a in zip(order,par,anchors)],w=w13,scale=scale)

def flexion(B,tips):
    """Which way each finger joint folds, and where the open hand points and faces, at rest."""
    un=lambda a:a/np.linalg.norm(a);o={}
    for k,x in (('left',-1),('right',1)):
        P=lambda i,m:B[f'{k}Finger{i}{m}'];wr=B[k+'Hand'];palm=un(-np.cross(P(2,1)-wr,P(5,1)-wr)*x);over=un(P(5,1)-P(2,1));r=lambda a:[round(float(c),4) for c in a]
        o[k+'Hand']=dict(aim=r(un(tips[f'{k}33']-wr)),palm=r(palm))
        for i in range(1,6):
            for m in (1,2,3):
                d=tips[f'{k}{i}{m}']-P(i,m);to=palm if i>1 else un(palm*.95+over*.45) if m==1 else un(over+palm*.45);o[f'{k}Finger{i}{m}']=dict(flex=r(un(np.cross(d,to))))
    return o

def cavity(p,ly):
    """Vertices of the inside of the mouth: hidden behind the face, and joined to the lips' inner edge."""
    t=T['body'];q=(p[:,1]>ly-.06)&(p[:,1]<ly+.06)&(np.abs(p[:,0])<.05);tt=t[q[t].all(1)];_,z,_=raster(tt,np.c_[(p[:,0]+.05)*5000,(p[:,1]-ly+.06)*5000,p[:,2]],np.ones((len(p),1)),500,600)
    i=np.clip(((p[:,0]+.05)*5000).astype(int),0,499);j=np.clip(((p[:,1]-ly+.06)*5000).astype(int),0,599);hid=q&(p[:,2]<z[j,i]-.0045)&(p[:,2]>-.03);hid[13380:]=False
    c=hid&(np.abs(p[:,1]-ly)<.007)&(p[:,2]>.02)
    for _ in range(40):
        n=c.copy();n[t[c[t].any(1)]]=True;n&=hid
        if (n==c).all():break
        c=n
    return c
