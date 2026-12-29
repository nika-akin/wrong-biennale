"""Slims each landscape to TRI triangles and bakes its own colours and fine surface into two images."""
import sys,numpy as np,time,io
from meshes import *
import xatlas
from scipy.spatial import cKDTree
from PIL import ImageFilter
TRI,T=24000,1024
def bake(i):
    v,c,f=load(f'repo/models/tmp{i}.glb');lo,hi=v.min(0),v.max(0)
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);vn=np.zeros_like(v)
    for k in range(3):np.add.at(vn,f[:,k],fn)
    vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-20
    v2,f2=fs.simplify(v.astype('f4'),f,target_count=min(TRI,len(f)))
    at=xatlas.Atlas();at.add_mesh(v2,f2.astype('u4'));po=xatlas.PackOptions();po.resolution=T;po.padding=3;po.bruteForce=False;co=xatlas.ChartOptions();co.max_iterations=1;co.max_cost=8
    at.generate(co,po);vm,f3,uv=at[0]
    W,H=at.width,at.height;uvp=uv*[T-1,T-1];P=np.zeros((T,T,3),'f4');M=np.zeros((T,T),bool);p3=v2[vm]
    a,b_,d=uvp[f3[:,0]],uvp[f3[:,1]],uvp[f3[:,2]]
    for t in range(len(f3)):
        A,B,Cc=a[t],b_[t],d[t];x0,y0=np.floor(np.minimum(np.minimum(A,B),Cc)-1).astype(int).clip(0);x1,y1=(np.ceil(np.maximum(np.maximum(A,B),Cc)+1).astype(int)).clip(0,T-1)
        g,h=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));e=(B[0]-A[0])*(Cc[1]-A[1])-(Cc[0]-A[0])*(B[1]-A[1])
        if abs(e)<1e-9:continue
        u=((g-A[0])*(Cc[1]-A[1])-(Cc[0]-A[0])*(h-A[1]))/e;w=((B[0]-A[0])*(h-A[1])-(g-A[0])*(B[1]-A[1]))/e;s=(u>-.35)&(w>-.35)&(u+w<1.35)
        inside=(u>=0)&(w>=0)&(u+w<=1);s&=inside|~M[h,g]
        q=p3[f3[t]];P[h[s],g[s]]=q[0]+(q[1]-q[0])*u[s][:,None]+(q[2]-q[0])*w[s][:,None];M[h[s],g[s]]=True
    idx=cKDTree(v).query(P[M],k=3,workers=-1)[1]
    # COLOR_0 is linear light; images are sRGB
    lin=np.zeros((T,T,3),'f4');lin[M]=c[idx].mean(1).clip(0,1);s=np.where(lin<=.0031308,lin*12.92,1.055*np.maximum(lin,1e-6)**(1/2.4)-.055)
    nn=np.zeros((T,T,3),'f4');nn[...,2]=1;nn[M]=vn[idx[:,0]]
    from scipy.ndimage import distance_transform_edt as edt
    y,x=edt(~M,return_distances=False,return_indices=True);s=s[y,x];nn=nn[y,x]   # no black between the patches
    Image.fromarray((s*255).round().astype('u1')).save(f'ex/c{i}.jpg',quality=84);Image.fromarray(((nn*.5+.5)*255).round().astype('u1')).save(f'ex/n{i}.jpg',quality=80)
    np.savez(f'ex/land{i}.npz',v=p3,f=f3,uv=uv);return M.mean(),W,H,len(p3)
for i in range(1,16):
    if i==11:continue
    t=time.time();print(i,*bake(i),'%.0fs'%(time.time()-t),flush=True)
