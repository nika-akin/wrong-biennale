"""Packs the slimmed landscapes, the figure and the other objects for the open space."""
import numpy as np,base64,json,io,os,sys
from PIL import Image
OUT='new/data/space/';b64=lambda b:base64.b64encode(b).decode()
def jpg(im,s,q):
    im=im.convert('RGB');im=im.resize((s,s),Image.LANCZOS) if im.size!=(s,s) else im
    o=io.BytesIO();im.save(o,'JPEG',quality=q,optimize=True);return 'data:image/jpeg;base64,'+b64(o.getvalue())
def octa(n):
    n=n/(np.abs(n).sum(1,keepdims=True)+1e-9);return n
def write(name,v,f,uv,images,n=None,**x):
    c=(v.max(0)+v.min(0))/2;s=np.abs(v-c).max();q=np.round((v-c)/s*32767).astype('<i2')
    d=dict(p=b64(q.tobytes()),i=b64(f.astype('<u2' if len(v)<65536 else '<u4').tobytes()),wide=int(len(v)>=65536),half=[round(float(k),4) for k in (v.max(0)-v.min(0))/2/s],**images,**x)
    if uv is not None: 
        lo,hi=uv.min(0),uv.max(0);hi=np.maximum(hi,lo+1e-6);d['u']=b64(np.round((uv-lo)/(hi-lo)*65535).astype('<u2').tobytes());d['ub']=[*map(float,lo),*map(float,hi-lo)]
    if n is not None: d['n']=b64(np.round(n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)*127).astype('i1').tobytes())
    t=f'SPACE_DATA[{json.dumps(name)}]='+json.dumps(d,separators=(',',':'))+';\n';open(OUT+name+'.js','w').write('window.SPACE_DATA=window.SPACE_DATA||{};'+t);print(name,len(t)//1024,'KB',len(f),'triangles')
for i in range(1,16):
    if i==11: continue
    z=dict(np.load(f'ex/land{i}.npz'));F=z['f'].copy();t=np.asarray(Image.open(f'ex/n{i}.jpg')).astype(float)/127.5-1;m=(z['uv'][F].mean(1)*1023).astype(int).clip(0,1023)
    TC=lambda p:Image.fromarray((np.where((x:=np.asarray(Image.open(p).convert('RGB'))/255.)<=.04045,x/12.92,((x+.055)/1.055)**2.4)*255).round().astype('u1'))   # the true colours of the picture
    a,b,c=(z['v'][F[:,q]] for q in range(3));bad=(np.cross(b-a,c-a)*t[m[:,1],m[:,0]]).sum(1)<0;F[bad]=F[bad][:,::-1];z['f']=F;print(int(bad.sum()),'turned over',end='  ')
    write(f'land{i}',z['v'],z['f'],z['uv'],dict(colour=jpg(TC(f'ex/c{i}.jpg'),1024,84),fine=jpg(Image.open(f'ex/n{i}.jpg'),1024,70)))
g=lambda i,k,n:np.fromfile(f'ex/n{i}_{k}.f32','<f4').reshape(-1,n)
def obj(name,i,tex,size=1024,m=None,r=.55,a=0,**x):
    f=np.fromfile(f'ex/n{i}_I.u32','<u4').reshape(-1,3);write(name,g(i,'POSITION',3),f,g(i,'TEXCOORD_0',2),dict(colour=jpg(Image.open(f'ex/img{tex}'),size,82)),np.nan_to_num(g(i,'NORMAL',3)),metal=m,rough=r,**x)
obj('patch',0,0,m=.45,r=.58);obj('roots',4,2,m=.06);obj('eye',5,3,m=0);obj('cell',15,10,m=0);obj('skull',16,9,m=0)
q=np.array([[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]],'f4');F=np.array([[0,1,2],[0,2,3]]);U=np.array([[0,1],[1,1],[1,0],[0,0]],'f4');N=np.tile([0,0,1.],(4,1))
write('rivers',q,F,U,dict(colour=jpg(Image.open('ex/img7'),1024,86)),N,metal=0,rough=.55)
for k,i,q in (('veins',2,86),):
    z=np.load(f'ex/{k}.npz');im=Image.open(f'ex/img{i}');write(k,z['v'],z['f'],z['uv'],dict(colour=jpg(im,1024,q)),z['n'],metal=0,rough=.6)
z=np.load('ex/cave.npz');write('cave',z['v'],z['f'],z['uv'],dict(colour=jpg(Image.open('ex/c107.jpg'),2048,78),fine=jpg(Image.open('ex/n107.jpg'),2048,66)),None,metal=0,rough=.62,shade=b64(np.round(np.clip(z['ao'],0,1)*255).astype('u1').tobytes()))
# the figure keeps its original surface, relief and 21 bones
v=np.fromfile('a_v.bin','<f4').reshape(-1,3);J=np.fromfile('a_j.bin','<u2').reshape(-1,4);W=np.fromfile('a_w.bin','<f4').reshape(-1,4);W/=W.sum(1,keepdims=True)
# sew the seams: points that belong together get one place and one set of bone weights
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
v81=g(81,'POSITION',3);assert np.allclose(v,v81)
pr=cKDTree(v).query_pairs(.003,output_type='ndarray');k=connected_components(coo_matrix((np.ones(len(pr)),(pr[:,0],pr[:,1])),shape=(len(v),)*2))[1];cnt=np.bincount(k)[:,None]
c=np.zeros((k.max()+1,3));np.add.at(c,k,v);v=(c/cnt)[k].astype('<f4')
D=np.zeros((len(v),21));np.add.at(D,(np.arange(len(v))[:,None],J),W);c=np.zeros((k.max()+1,21));np.add.at(c,k,D);D=(c/cnt)[k];J=np.argsort(-D,1,kind='stable')[:,:4];W=np.take_along_axis(D,J,1);W/=W.sum(1,keepdims=True)
o=io.BytesIO();x=dict(raw=b64(v.tobytes()),j=b64(J.astype('u1').tobytes()),w=b64(np.round(W*255).astype('u1').tobytes()),metal=.47,rough=.70)
write('astronaut',v,np.fromfile('a_i.bin','<u4').reshape(-1,3),g(81,'TEXCOORD_0',2),dict(colour=jpg(Image.open('ex/img9'),2048,82),fine=jpg(Image.open('ex/img11'),1024,82)),g(81,'NORMAL',3),**x)
