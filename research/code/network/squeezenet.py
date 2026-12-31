"""SqueezeNet 1.1 (Iandola et al., 2016) in plain numpy: reads the published weights, runs forward, returns every layer."""
import sys; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from common import EXTERNAL, DATA
import numpy as np,struct,re,json,glob
from numpy.lib.stride_tricks import sliding_window_view as sw
def _v(r):
    out=[];v=s=0
    for c in r:
        v|=(c&127)<<s;s+=7
        if c<128:out.append(v);v=s=0
    return out
def fields(b):
    i=0;n=len(b)
    while i<n:
        k=s=0
        while True:
            c=b[i];i+=1;k|=(c&127)<<s;s+=7
            if c<128:break
        f,w=k>>3,k&7
        if w==0:
            v=s=0
            while True:
                c=b[i];i+=1;v|=(c&127)<<s;s+=7
                if c<128:break
            yield f,v
        elif w==2:
            l=s=0
            while True:
                c=b[i];i+=1;l|=(c&127)<<s;s+=7
                if c<128:break
            yield f,b[i:i+l];i+=l
        elif w==5: yield f,b[i:i+4];i+=4
        elif w==1: yield f,b[i:i+8];i+=8
P={}
for f,v in fields(memoryview(open(EXTERNAL / 'SqueezeNet/SqueezeNet_v1.1/squeezenet_v1.1.caffemodel', 'rb').read())):
    if f!=100: continue
    name=None;bl=[]
    for g,u in fields(v):
        if g==1:name=bytes(u).decode()
        if g==7:
            sh=[];d=None;old={}
            for h,q in fields(u):
                if h==5:d=np.frombuffer(q,'<f4') if len(q)>4 or d is None else d
                if h==7:
                    for a,r in fields(q):
                        if a==1:
                            if isinstance(r,int):sh.append(r)
                            else: sh+=list(dict(enumerate(_v(r))).values())
                if h in(1,2,3,4):old[h]=q
            bl.append(d.reshape(sh or [old.get(k,1) for k in(1,2,3,4)]))
    if bl:P[name]=bl
def conv(x,n,stride=1,pad=0):
    w,b=P[n][0],P[n][1].ravel();x=np.pad(x,((0,0),(pad,pad),(pad,pad)));k=w.shape[-1];s=sw(x,(k,k),axis=(1,2))[:,::stride,::stride]
    return np.maximum(np.tensordot(w,s,axes=([1,2,3],[0,3,4]))+b[:,None,None],0)
def pool(x):
    c,h,w=x.shape;H=int(np.ceil((h-3)/2))+1;Wd=int(np.ceil((w-3)/2))+1;x=np.pad(x,((0,0),(0,max(0,(H-1)*2+3-h)),(0,max(0,(Wd-1)*2+3-w))),constant_values=-1e9);return sw(x,(3,3),axis=(1,2))[:,::2,::2].max((3,4))
def fire(x,n):
    s=conv(x,n+'/squeeze1x1');return np.concatenate([conv(s,n+'/expand1x1'),conv(s,n+'/expand3x3',1,1)])
def run(rgb):
    x=(rgb[...,::-1].astype('f4')*255-np.array([104,117,123],'f4')).transpose(2,0,1);o={}
    o['conv1']=x=conv(x,'conv1',2);x=pool(x)
    for n in range(2,10):
        x=fire(x,f'fire{n}');o[f'fire{n}']=x
        if n in(3,5):x=pool(x)
    x=conv(x,'conv10');z=x.mean((1,2));p=np.exp(z-z.max());return o,p/p.sum()
LAB = json.load(open(DATA / 'imagenet_labels.json'))
