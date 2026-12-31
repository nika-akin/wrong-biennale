"""Packs what the network sees, how unsure it is, and its inner map."""
import numpy as np,pickle,json,sys
src=open('pack.py').read();exec(src.split('for i in range(1,16):')[0])
from layers import G,edt
D,E,meta=pickle.load(open('ex/layers.pkl','rb'));m=np.load('ex/innermap.npz');Z=m['Z'];P=m['P'];meta=m['meta'];n=len(Z)
LAYER={'conv1':[12,3,15,1,5],'fire5':[4,14,2,10],'fire9':['rivers']};S={}
for l,ids in LAYER.items():
    for i in ids:
        d=D[i];a=d['maps'][l];N=len(a);k=np.ones_like(a,bool)
        if 'land' in d: k=np.asarray(Image.fromarray(d['land']).resize((N,N)))
        lo,hi=np.percentile(a[k],[3,99]);p=np.array(d['p']);S['rivers' if i=='rivers' else f'land{i}']=dict(n=N,a=b64((((a-lo)/(hi-lo)).clip(0,1)*255).round().astype('u1').tobytes()),bits=round(d['bits'],2),p=(p/p.sum()).round(3).tolist(),words=d['words'],sure=p.round(3).tolist())
open(OUT+'seen.js','w').write('window.SEEN='+json.dumps(S,separators=(',',':'))+';\n')
# the map: every piece is a small bent sheet, lying along the surface its neighbours form
sys.path[:0]=['study/research/code/network','study/research/code'];import importlib.util as iu
R={};sp=iu.spec_from_file_location('land_','study/research/code/network/land.py');L_=iu.module_from_spec(sp);sp.loader.exec_module(L_);rec=iu.spec_from_file_location('rec','study/research/code/01_recover_images.py');RC=iu.module_from_spec(rec);rec.loader.exec_module(RC)
m=np.load('study/research/data/inner_map.npz');Z=m['position'].astype(float);P=m['step'].astype(float);meta=m['piece'];n=len(Z);G=512
for i in L_.ALL:
    im,_,(y,x)=L_.land(i);_,z=RC.pixels(*RC.load(f'repo/models/tmp{i}.glb'));z=z[y+(45 if i==15 else 0):,x:][:im.shape[0],:im.shape[1]];z=-np.nan_to_num(z,nan=float(np.nanmedian(z)));z=(z-np.median(z))/np.median(np.abs(z))
    R[i]=dict(s=np.asarray(Image.fromarray((im*255).astype('u1')).resize((512,512),Image.LANCZOS)).astype('f4')/255,z=np.asarray(Image.fromarray(z.astype('f4')).resize((512,512),Image.BILINEAR)))
D=R;ids=list(D);A=256;atlas=Image.new('RGB',(4*A,4*A))
for q,i in enumerate(ids): atlas.paste(Image.fromarray((D[i]['s']*255).astype('u1')).resize((A,A),Image.LANCZOS),(q%4*A,q//4*A))
g=11;w=176;V=[];F=[];U=[];Nn=[];nz=np.argsort(np.linalg.norm(Z[:,None]-Z[None],axis=-1),1);mid=Z.mean(0);normals=[]
for i in range(n):
    c=Z[nz[i,1:13]]-Z[i];_,_,R=np.linalg.svd(c-c.mean(0));z=R[2]
    ref=normals[np.argmin(np.linalg.norm(Z[:i]-Z[i],axis=1))] if i else np.array([0,0,1.])
    if z@ref<0:z=-z
    normals.append(z)
Q=np.array(normals)
for _ in range(3): Q=np.array([Q[nz[i,:9]].sum(0) if True else 0 for i in range(n)]);Q/=np.linalg.norm(Q,axis=1,keepdims=True)
Q*=np.sign(Q[Z[:,0].argmax(),2]) or 1                                                          # the side one arrives at
for i in range(n):
    l,y,x=meta[i];z=Q[i];e=np.cross([0,1,0],z);e/=np.linalg.norm(e)+1e-9;u=np.cross(z,e);t=np.linspace(0,1,g);a,b=np.meshgrid(t,t);H=D[l]['z'];h=H[(y+b*(w-1)).astype(int),(x+a*(w-1)).astype(int)];h=(h-np.median(h)).clip(-.2,.2)*.16
    r=.041;p=Z[i]+((a-.5)*2*r)[...,None]*e-((b-.5)*2*r)[...,None]*u+h[...,None]*z;k=i*g*g;V.append(p.reshape(-1,3));q=ids.index(l);U.append(np.stack([(q%4+(x+a*(w-1))/G*.996+.002)/4,(q//4+(y+b*(w-1))/G*.996+.002)/4],-1).reshape(-1,2))
    s=np.arange(g*g).reshape(g,g);T=np.concatenate([np.stack([s[:-1,:-1],s[1:,:-1],s[:-1,1:]],-1).reshape(-1,3),np.stack([s[:-1,1:],s[1:,:-1],s[1:,1:]],-1).reshape(-1,3)]);F.append(T+k)
    du=np.gradient(p,axis=1);dv=np.gradient(p,axis=0);no=np.cross(dv,du);Nn.append((no/(np.linalg.norm(no,axis=-1,keepdims=True)+1e-12)).reshape(-1,3))
V=np.concatenate(V).astype('f4');F=np.concatenate(F);c=(V.max(0)+V.min(0))/2;s=np.abs(V-c).max();at=(Z-c)/s
top=np.argsort(-(P-np.diag(np.diag(P))),1)[:,:6];pr=np.take_along_axis(P,top,1);pr/=pr.sum(1,keepdims=True);lines=sorted({(min(i,j),max(i,j)) for i in range(n) for j in top[i,:4].tolist()})
write('map',V,F,np.concatenate(U).astype('f4'),dict(colour=jpg(atlas,1024,86)),np.concatenate(Nn),metal=.25,rough=.7,graph=dict(at=at.round(4).ravel().tolist(),up=Q.round(3).ravel().tolist(),next=top.ravel().tolist(),chance=pr.round(3).ravel().tolist(),lines=np.array(lines).ravel().tolist()))
# are there dead ends? how far does a walk get in 60 steps?
r=np.random.default_rng(0);seen=[]
for _ in range(200):
    i=r.integers(n);v={int(meta[i][0])}
    for _ in range(60): i=r.choice(top[i],p=pr[i]);v.add(int(meta[i][0]))
    seen.append(len(v))
print('a walk of 60 steps visits',np.mean(seen).round(1),'landscapes')
