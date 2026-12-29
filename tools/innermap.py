"""The inner map: a diffusion map of all pieces, from the network's last layer."""
import numpy as np,pickle,json
from layers import *
D,E,meta=pickle.load(open('ex/layers.pkl','rb'));meta=np.array(meta);n=len(E)
X=E/np.linalg.norm(E,axis=1,keepdims=True);d2=((X[:,None]-X[None])**2).sum(-1)
K0=10;s=np.sqrt(np.sort(d2,1)[:,K0]);K=np.exp(-d2/(s[:,None]*s[None]))            # each piece has its own bandwidth: the distance to its 10th neighbour
q=K.sum(1);K=K/(q[:,None]*q[None])                                                 # alpha=1: the shape of the surface, not how densely it was sampled
r=K.sum(1);P=K/r[:,None];A=K/np.sqrt(r[:,None]*r[None]);w,V=np.linalg.eigh(A);w=w[::-1];V=V[:,::-1];psi=V/V[:,:1]
print('pieces',n,'eigenvalues',w[:9].round(3));Y=psi[:,1:4]*w[1:4]
land=meta[:,0];nn=np.argsort(d2,1)[:,1:6];same=(land[nn]==land[:,None]).mean();rnd=np.mean([(land==l).mean() for l in land]);print('of the 5 nearest pieces, from the same landscape: %.0f %% (by chance %.0f %%)'%(same*100,rnd*100))
order=[int(l) for l in dict.fromkeys(land)]
C={l:Y[land==l].mean(0) for l in order};M=np.array([[np.linalg.norm(C[a]-C[b]) for b in order] for a in order]);np.fill_diagonal(M,9)
for a in order: print(a,'closest to',order[M[order.index(a)].argmin()],end='; ')
print();print('extent',np.ptp(Y,0).round(2),'median nn dist in map',np.median(np.sort(np.linalg.norm(Y[:,None]-Y[None],axis=-1),1)[:,1]).round(4))
np.savez('ex/innermap.npz',Y=Y,P=P,w=w,meta=meta)
from PIL import ImageDraw
im=Image.new('RGB',(1800,900),(8,8,8))
for k,(a,b) in enumerate([(0,1),(0,2)]):
    lo,hi=Y.min(0),Y.max(0);d=ImageDraw.Draw(im);pos=((Y-lo)/(hi-lo)*[780,780,780]+50)
    for i in range(n):
        for j in np.argsort(-P[i])[1:4]: d.line([(pos[i,a]+k*900,pos[i,b]),(pos[j,a]+k*900,pos[j,b])],fill=(60,60,60))
    for i in range(n):
        l,y,x=meta[i];t=Image.fromarray((D[l]['s'][y:y+176,x:x+176]*255).astype('u1')).resize((34,34));im.paste(t,(int(pos[i,a]+k*900-17),int(pos[i,b]-17)))
im.save('innermap.png')
# the walkable form: potential distance between the pieces' diffusion probabilities (PHATE; Moon et al. 2019), laid out in three dimensions
def mds(Dm):
    n=len(Dm);J=np.eye(n)-1/n;B=-.5*J@(Dm**2)@J;w,V=np.linalg.eigh(B);o=np.argsort(-w)[:3];Z=V[:,o]*np.sqrt(w[o])
    for _ in range(300):                                                            # metric MDS (SMACOF)
        d=np.linalg.norm(Z[:,None]-Z[None],axis=-1);R=np.where(d>1e-9,Dm/np.maximum(d,1e-9),0);B=-R;np.fill_diagonal(B,0);np.fill_diagonal(B,-B.sum(1));Z=B@Z/n
    d=np.linalg.norm(Z[:,None]-Z[None],axis=-1);return Z,np.sqrt(((d-Dm)**2).sum()/(Dm**2).sum())
def lay(T):
    U=-np.log(np.linalg.matrix_power(P,T)+1e-7);pd=np.sqrt(np.maximum((U**2).sum(1)[:,None]+(U**2).sum(1)[None]-2*U@U.T,0));Z,st=mds(pd);Z-=(Z.max(0)+Z.min(0))/2;Z/=np.abs(Z).max();return Z,st
nx=np.argsort(d2,1)[:,1:11];tried={}
for T in (1,2,3,4,6):
    Z,st=lay(T);a=np.argsort(np.linalg.norm(Z[:,None]-Z[None],axis=-1),1)[:,1:11];tried[T]=(np.mean([len(set(p)&set(q))/10 for p,q in zip(a,nx)]),st,Z);print('diffusion time',T,'near pieces kept %.0f %%'%(tried[T][0]*100),'stress %.2f'%st,'extent',np.ptp(Z,0).round(2))
T=max(tried,key=lambda t:tried[t][0]);stress,Z=tried[T][1:]
nz=np.argsort(np.linalg.norm(Z[:,None]-Z[None],axis=-1),1)[:,1:11];nx=np.argsort(d2,1)[:,1:11];keep=np.mean([len(set(a)&set(b))/10 for a,b in zip(nz,nx)])
far=np.array([len({(int(meta[j][0])) for j in nx[i]}-{int(land[i])}) for i in range(n)]);print('PHATE stress %.2f, of the 10 nearest pieces %.0f %% stay near in the map'%(stress,keep*100),'pieces with a neighbour from another land %.0f %%'%((far>0).mean()*100),'extent',np.ptp(Z,0).round(2))
np.savez('ex/innermap.npz',Y=Y,Z=Z,P=P,w=w,meta=meta)
im=Image.new('RGB',(1800,900),(8,8,8))
for k,(a,b) in enumerate([(0,1),(0,2)]):
    d=ImageDraw.Draw(im);pos=(Z*[1,-1,1]+1)*410+40
    for i in range(n):
        for j in np.argsort(-P[i])[1:4]: d.line([(pos[i,a]+k*900,pos[i,b]),(pos[j,a]+k*900,pos[j,b])],fill=(70,70,70))
    for i in range(n):
        l,y,x=meta[i];t=Image.fromarray((D[l]['s'][y:y+176,x:x+176]*255).astype('u1')).resize((30,30));im.paste(t,(int(pos[i,a]+k*900-15),int(pos[i,b]-15)))
im.save('innermap.png')
