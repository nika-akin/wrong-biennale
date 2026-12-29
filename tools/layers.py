"""What a trained network (SqueezeNet 1.1, ImageNet) keeps of each landscape, how unsure it is, and its inner map of their pieces."""
import sys;sys.path.insert(0,'/home/claude/net')
import numpy as np,json
from net import *
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt,binary_closing
exec(open('colour.py').read().split('def shot')[0])
G=512;ID=[1,2,3,4,5,6,7,8,9,10,12,13,14,15]
def front(i):
    """the landscape seen from the front, stretched to a square; the empty border is filled from the land, so its outline is not evidence"""
    v,c,f=load(f'repo/models/tmp{i}.glb');lo,hi=v.min(0),v.max(0);p=((v[:,:2]-lo[:2])/(hi-lo)[:2]*(G-1)).round().astype(int);o=np.argsort(v[:,2]);im=np.zeros((G,G,3),'f4');z=np.zeros((G,G),'f4');m=np.zeros((G,G),bool)
    y,x=G-1-p[o,1],p[o,0];im[y,x]=c[o];z[y,x]=((v[o,2]-(lo[2]+hi[2])/2)/(np.abs(v-(lo+hi)/2).max()));m[y,x]=True
    land=binary_closing(m,iterations=3);k=edt(~m,return_distances=False,return_indices=True);im=im[k[0],k[1]];z=z[k[0],k[1]]
    s=np.where(im<=.0031308,im*12.92,1.055*np.maximum(im,1e-6)**(1/2.4)-.055).clip(0,1);return s.astype('f4'),z,land,(hi-lo)/2/np.abs(v-(lo+hi)/2).max()
fit=lambda a,S=227:np.asarray(Image.fromarray((a*255).round().astype('u1')).resize((S,S),Image.LANCZOS)).astype('f4')/255
if __name__=='__main__':
    L=['conv1','fire3','fire5','fire9'];D={};E=[];meta=[]
    for i in ID:
        s,z,land,half=front(i);o,p=run(fit(s));H=float(-(p*np.log2(p+1e-12)).sum());t=np.argsort(-p)[:4];D[i]=dict(s=s,z=z,land=land,half=half,bits=H,p=p[t].tolist(),words=[LAB[k].split(',')[0] for k in t],maps={l:np.sqrt((o[l]**2).mean(0)) for l in L});print(i,'%.1f bits'%H,[(LAB[k].split(',')[0],round(float(p[k]),2)) for k in t],'land %.2f'%land.mean(),flush=True)
        w=176
        for a in range(6):
            for b in range(6):
                y,x=int(a*(G-w)/5),int(b*(G-w)/5)
                if land[y:y+w,x:x+w].mean()<.8: continue
                o,_=run(fit(s[y:y+w,x:x+w]));E.append(o['fire9'].mean((1,2)));meta.append((i,y,x))
    s=np.asarray(Image.open('ex/img7').convert('RGB').resize((G,G),Image.LANCZOS)).astype('f4')/255;o,p=run(fit(s));t=np.argsort(-p)[:4];H=float(-(p*np.log2(p+1e-12)).sum());D['rivers']=dict(bits=H,p=p[t].tolist(),words=[LAB[k].split(',')[0] for k in t],maps={l:np.sqrt((o[l]**2).mean(0)) for l in L});print('rivers %.1f'%H,D['rivers']['words'],p[t].round(2))
    import pickle;pickle.dump((D,np.array(E),meta),open('ex/layers.pkl','wb'));print('pieces',len(E))
