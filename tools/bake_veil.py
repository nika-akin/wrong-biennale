import numpy as np
from PIL import Image
s=open('bake_colours.py').read().split('for i in range(1,16):')[0];exec(s)
def load(_):
    v=np.fromfile('ex/n6_POSITION.f32','<f4').reshape(-1,3);f=np.fromfile('ex/n6_I.u32','<u4').reshape(-1,3).astype('i4');uv=np.fromfile('ex/n6_TEXCOORD_0.f32','<f4').reshape(-1,2)
    t=np.asarray(Image.open('ex/img5').convert('RGB'))/255.;h,w=t.shape[:2];c=t[(uv[:,1]%1*(h-1)).astype(int),(uv[:,0]%1*(w-1)).astype(int)]
    c=np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4).astype('f4')
    k,inv=np.unique(np.round(v,5),axis=0,return_inverse=True);C=np.zeros((len(k),3),'f4');C[inv.ravel()]=c;g=inv.ravel()[f];g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2])]
    return k.astype('f4'),C,g.astype('i4')
print(bake(106))
