import json,struct,numpy as np,sys,time
import fast_simplification as fs
from PIL import Image,ImageDraw
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};N={'SCALAR':1,'VEC3':3,'VEC4':4}
def load(f):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);o=28+n
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d=np.dtype(CT[a['componentType']]);k=N[a['type']];s=o+v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or d.itemsize*k
        r=np.frombuffer(b,'u1',count=st*(a['count']-1)+d.itemsize*k,offset=s);r=np.lib.stride_tricks.as_strided(r,(a['count'],d.itemsize*k),(st,1)).copy()
        x=r.view(d).reshape(-1,k).astype('f4');return x/np.iinfo(d).max if a.get('normalized') else x
    V=[];C=[];F=[];q=0
    for m in j['meshes']:
        for p in m['primitives']:
            v=acc(p['attributes']['POSITION']);c=acc(p['attributes']['COLOR_0'])[:,:3];f_=acc(p['indices']).astype('i8') if 0 else None
            a=j['accessors'][p['indices']];bv=j['bufferViews'][a['bufferView']];ix=np.frombuffer(b,CT[a['componentType']],a['count'],o+bv.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,3).astype('i4')
            V.append(v);C.append(c);F.append(ix+q);q+=len(v)
    return np.concatenate(V),np.concatenate(C),np.concatenate(F)
def shot(v,c,f,S=380):
    p=v-(v.max(0)+v.min(0))/2;p=p/np.abs(p).max();a,e=.55,.35
    R=np.array([[1,0,0],[0,np.cos(e),-np.sin(e)],[0,np.sin(e),np.cos(e)]])@np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
    p=p@R.T;im=Image.new('RGB',(S,S),(8,8,8));d=ImageDraw.Draw(im);t=p[f];s=(t[:,:,:2]*[1,-1]*.72+1)*S/2;o=np.argsort(t[:,:,2].mean(1));k=(np.clip(c[f].mean(1),0,1)*255).astype(int)
    for i in o: d.polygon([tuple(x) for x in s[i]],fill=tuple(k[i]))
    return im
