"""Finds moments in the music where something happens after something quieter, and cuts them out as single sounds."""
import numpy as np,subprocess,base64,json,sys
R=22050;x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','new/sound/pas-normales.mp3','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,'<f4').copy()
H=512;W=2048;n=(len(x)-W)//H;win=np.hanning(W);S=np.abs(np.stack([np.fft.rfft(x[i*H:i*H+W]*win) for i in range(n)]));E=np.sqrt((S**2).sum(1));dB=20*np.log10(E/E.max()+1e-6);fr=np.fft.rfftfreq(W,1/R);C=(S*fr).sum(1)/(S.sum(1)+1e-9)
flux=np.maximum(np.diff(np.log1p(S*10),axis=0),0).sum(1);t=np.arange(n)*H/R
print('loudness dB percentiles',np.percentile(dB,[5,25,50,75,95]).round(1),'centroid',np.percentile(C,[5,50,95]).round())
k=int(1.5*R/H);sc=np.zeros(n)
for i in range(k,n-4*k): sc[i]=(dB[i:i+k//3].max()-np.median(dB[i-k:i]))+.02*flux[i-1]/np.median(flux)*10
sc[dB<np.percentile(dB,35)]*=.6;pick=[]
for i in np.argsort(-sc):
    if all(abs(t[i]-t[p])>14 for p in pick): pick.append(i)
    if len(pick)==14: break
pick.sort(key=lambda i:C[i:i+2*k].mean());out={}
for q,i in enumerate(pick):
    a=max(0,int(t[i]*R-.06*R));L=int((4.2 if q%3 else 6)*R);y=x[a:a+L].copy();y[:int(.03*R)]*=np.linspace(0,1,int(.03*R));e=np.ones(L);m=int(L*.35);e[m:]=(.5+.5*np.cos(np.linspace(0,np.pi,L-m)))**1.5;y*=e;y*=.6/np.abs(y).max()
    b=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-b:a','80k','-f','mp3','-'],input=y.tobytes(),capture_output=True).stdout;out[q]=base64.b64encode(b).decode();print(q,'at %.0f s'%t[i],'rise %.0f dB'%sc[i],'brightness %.0f Hz'%C[i:i+2*k].mean(),len(b)//1024,'KB')
open('new/data/sounds.js','w').write('window.SOUNDS='+json.dumps([out[i] for i in range(len(out))])+';\n')
