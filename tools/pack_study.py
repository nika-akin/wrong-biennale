"""The first space: one ground, five satellite pictures, one lake that can be moved, and what the model really guessed each time."""
import sys,json,base64,io,importlib,os
sys.path.insert(0,'study/research/code')
import numpy as np
from PIL import Image
from interventions import *
A=importlib.import_module('05_analyse');b64=lambda b:base64.b64encode(b).decode();y0,x0,N=(WINDOW[k] for k in('y0','x0','size'));M=96
def enc(a,q=90,mode='JPEG'):
    o=io.BytesIO();Image.fromarray((np.clip(a,0,1)*255).round().astype('u1')).save(o,mode,**({'quality':q} if mode=='JPEG' else {'optimize':True}));return f'data:image/{mode.lower()};base64,'+b64(o.getvalue())
def field(name,also=None):                                                              # guessed relief in per cent of the distance
    h=A.relief(name,0,also=also);return np.asarray(Image.fromarray(h.astype('f4')).resize((M,M),Image.BOX if False else Image.LANCZOS))
F=[field(f'date{i}') for i in DATES];P=[(0,0)]+positions();F.append(field('dry+compact'))
for q,mv in enumerate(positions()): F.append(field(f'position{q:02d}',np.roll(MASK[8],mv,(0,1))))
F=np.array(F);print(F.shape,'relief range %.1f to %.1f %%'%(F.min(),F.max()))
m=MASK[8];r=ring(m,6,25);s=I[8]*(I[6][r].mean(0)/I[8][r].mean(0));a=blur(m.astype('f4'),1.5);yy,xx=np.nonzero(a>.01);b=slice(yy.min(),yy.max()+1),slice(xx.min(),xx.max()+1)
d=dict(dates=list(DATES),names=[NAMES[i] for i in DATES],pictures=[enc(I[i][y0:y0+N,x0:x0+N]) for i in DATES],n=M,fields=b64(np.round(F*400).astype('<i2').tobytes()),scale=400,
 lake=enc(np.dstack([s[b],a[b]]),mode='PNG'),box=[round((xx.min()-x0)/N,5),round((yy.min()-y0)/N,5),round((xx.max()+1-xx.min())/N,5),round((yy.max()+1-yy.min())/N,5)],moves=[[round(x/N,5),round(y/N,5)] for y,x in P])
t='window.STUDY='+json.dumps(d,separators=(',',':'))+';\n';open('new/data/space/study.js','w').write(t);print(len(t)//1024,'KB',d['box'])
