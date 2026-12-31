"""cat_eyes.py IN.mp4 OUT.mp4 - pool shot: turn the mother cat's green irises back to blue (eye region only)"""
import sys,subprocess as sp,numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import label
W,H=768,1344; X0,X1,Y0,Y1=84,243,735,822
r=sp.Popen(['ffmpeg','-nostdin','-v','error','-i',sys.argv[1],'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=sp.PIPE)
w=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-c:v','libx264','-crf','12','-pix_fmt','yuv420p',sys.argv[2]],stdin=sp.PIPE)
while True:
    b=r.stdout.read(W*H*3)
    if len(b)<W*H*3: break
    f=np.frombuffer(b,'u1').reshape(H,W,3).copy(); c=f[Y0:Y1,X0:X1].astype(float)
    R,G,B=c[...,0],c[...,1],c[...,2]; mx=c.max(2); mn=c.min(2); s=(mx-mn)/np.maximum(mx,1)
    m=((((G>=R*.93)&(s>.22))|((G>=R*.82)&(s>.42)))&(G>B*1.15)&(mx>35)).astype('u1')*255
    L,_=label(m); m[np.isin(L,np.unique(np.r_[L[:,0],L[:,-1],L[0],L[-1]])[1:])]=0  # grass/pool touches the box edge, eyes never do
    m=np.asarray(Image.fromarray(m).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1)))/255.
    v=mx[...,None]; blue=np.concatenate([v*.22,v*.68,v*1.12],2)
    f[Y0:Y1,X0:X1]=np.clip(c*(1-m[...,None])+blue*m[...,None],0,255).astype('u1'); w.stdin.write(f.tobytes())
w.stdin.close(); w.wait()
