"""Turns the face picture into a body: background away, volume from their outline and light."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G,distance_transform_edt as edt,binary_fill_holes,binary_opening,label,zoom
def grid(im,mask,H,step,back=None):
    h,w=mask.shape;ys=np.arange(0,h-1,step);xs=np.arange(0,w-1,step);Y,X=np.meshgrid(ys,xs,indexing='ij');a=len(ys);b=len(xs)
    on=mask[Y,X];S=h/2;P=np.stack([(X-w/2)/S,-(Y-h/2)/S,H[Y,X]],-1).reshape(-1,3);U=np.stack([X/w,Y/h],-1).reshape(-1,2)
    i=np.arange(a*b).reshape(a,b);q=on[:-1,:-1]&on[1:,:-1]&on[:-1,1:]&on[1:,1:];A,B,C,D=i[:-1,:-1][q],i[1:,:-1][q],i[:-1,1:][q],i[1:,1:][q];F=np.concatenate([np.stack([A,B,C],1),np.stack([C,B,D],1)])
    if back is not None: k=len(P);P=np.concatenate([P,P*[1,1,0]+np.stack([P[:,0]*0,P[:,1]*0,back[Y,X].ravel()],1)]);U=np.concatenate([U,U]);F=np.concatenate([F,F[:,::-1]+k])
    u,F2=np.unique(F,return_inverse=True);F2=F2.reshape(-1,3);P=P[u];U=U[u];n=np.zeros_like(P);fn=np.cross(P[F2[:,1]]-P[F2[:,0]],P[F2[:,2]]-P[F2[:,0]]);[np.add.at(n,F2[:,k],fn) for k in range(3)]
    return P.astype('f4'),F2,U.astype('f4'),(n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)).astype('f4')
# the face of veins: everything that is not sky
c=np.asarray(Image.open('ex/img2').convert('RGB')).astype(float)/255;h,w=c.shape[:2];r,g,b=c[...,0],c[...,1],c[...,2]
m=(r-b>-.02)|((r+g+b<.75)&(b-r<.10))|((np.minimum(np.minimum(r,g),b)>.72)&(b-r<.05));m=binary_opening(m,iterations=1);l,k=label(m);z=np.bincount(l.ravel());m=(z[l]>250)&m
full=binary_fill_holes(G(m.astype(float),5)>.3);Y,X=np.mgrid[:h,:w];k=h/900*0+h/1141;d=edt(full);inflate=np.sqrt(np.clip(d/(120*k),0,1)*(2-np.clip(d/(120*k),0,1)))
t=w/614;hx,hy,rx,ry=280*t,295*t,172*t,215*t;e=np.clip(1-((X-hx)/rx)**2-((Y-hy)/ry)**2,0,1);head=np.sqrt(e)
nose=np.exp(-((X-318*t)/(26*t))**2-((Y-325*t)/(52*t))**2);L=G(c.mean(2),1.2)-G(c.mean(2),14)
low=(Y>470*t);H=np.maximum(head*.52,inflate*.26)+.17*nose+.16*L+np.where(low,.06*np.sin(X/(38*t)+Y/(70*t)),0)
B=-np.maximum(head*.42,inflate*.18);H=G(H,1.2);P,F,U,N=grid(c,m,H,3,B);np.savez('ex/veins.npz',v=P,f=F,uv=U,n=N);print('veins',len(P),len(F),'share',m.mean().round(2));Image.fromarray((np.where(m[...,None],c,0)*255).astype('u1')).save('mask1.png')
