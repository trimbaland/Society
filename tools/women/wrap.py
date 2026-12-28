"""Mesh helpers for a head whose skin map runs the whole way round."""
import numpy as np
def finer(A,n,t,mark):
    """Split long edges once and round them (Phong tessellation). A: dict of per-vertex arrays with 'p'. mark: which edges."""
    p=A['p'];E=np.unique(np.sort(np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),axis=1),axis=0);E=E[mark(E)];M={tuple(e):len(p)+i for i,e in enumerate(E)};a,b=E.T
    m=(p[a]+p[b])/2;f=lambda k:m-((m-p[k])*n[k]).sum(1,keepdims=True)*n[k];B={k:np.concatenate([v,(v[a]+v[b])/2]) for k,v in A.items()};B['p'][len(p):]=m*.25+.75*(f(a)+f(b))/2
    q=n[a]+n[b];q/=np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-9);o=[]
    for r in t:
        e=[M.get((min(r[i],r[(i+1)%3]),max(r[i],r[(i+1)%3]))) for i in range(3)];c=sum(x is not None for x in e)
        if c==0:o.append(r);continue
        if c==3:o+=[(r[0],e[0],e[2]),(e[0],r[1],e[1]),(e[2],e[1],r[2]),(e[0],e[1],e[2])];continue
        while (e[0] is None) if c==1 else (e[2] is not None):r=np.roll(r,-1);e=e[1:]+e[:1]
        if c==1:o+=[(r[0],e[0],r[2]),(e[0],r[1],r[2])]
        else:o+=[(e[0],r[1],e[1]),(r[0],e[0],e[1]),(r[0],e[1],r[2])]
    return B,np.vstack([n,q]),np.array(o)
def seam(t,uv):
    """Give triangles that cross the back of the map their own vertices there. Returns triangles, source index, uv."""
    t=t.copy();u=uv[:,0];x=np.ptp(u[t],axis=1)>.4;v=np.unique(t[x]);v=v[u[v]<.5];m=np.full(len(uv),-1);m[v]=len(uv)+np.arange(len(v));s=t[x];t[x]=np.where(m[s]>=0,m[s],s)
    return t,np.r_[np.arange(len(uv)),v],np.vstack([uv,uv[v]+[1,0]])
