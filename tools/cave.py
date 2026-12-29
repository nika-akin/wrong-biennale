"""The cave: the pink sculpture with 90,000 triangles, its colours, its fine surface, and the darkness of its hollows."""
s=open('bake_veil.py').read().split('print(bake(106))')[0];exec(s)
TRI,T=90000,2048
import time;t=time.time();print(bake(107),time.time()-t,flush=True)
z=dict(np.load('ex/land107.npz'));v=z['v'];f=z['f']
fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n=np.zeros_like(v);[np.add.at(n,f[:,k],fn) for k in range(3)]
from scipy.spatial import cKDTree
_,k=np.unique(np.round(v,4),axis=0,return_inverse=True);k=k.ravel();m=np.zeros((k.max()+1,3));np.add.at(m,k,n);n=m[k];n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
# darkness: how much open air does each point see on both sides of the surface?
G=112;lo=v.min(0)-.02;st=(v.max(0)+.02-lo).max()/G;full,_,_=load(0);occ=np.zeros((G+1,)*3,bool);q=((full-lo)/st).astype(int).clip(0,G);occ[q[:,0],q[:,1],q[:,2]]=True
r=np.random.default_rng(1);D=r.normal(size=(72,3));D/=np.linalg.norm(D,axis=1,keepdims=True)
def seen(nn):
    a=np.zeros(len(v));w=np.zeros(len(v))
    for d in D:
        c=nn@d;u=c>.1;p=v[u]+nn[u]*st*2.2;free=np.ones(u.sum())
        for i in range(1,46):
            g=((p+d*st*i*1.0-lo)/st).astype(int);ok=((g>=0)&(g<=G)).all(1);h=np.zeros(len(p),bool);h[ok]=occ[g[ok,0],g[ok,1],g[ok,2]];free=np.where(h,np.minimum(free,i/46*.35),free)
        a[u]+=free*c[u];w[u]+=c[u]
    return a/np.maximum(w,1e-6)
A=np.maximum(seen(n),seen(-n)*.0+0);print('light',np.percentile(A,[5,25,50,75,95]).round(2),time.time()-t)
np.savez('ex/cave.npz',ao=A,n=n,**z)
