"""fix_logo.py IN.mp4 OUT.mkv - put the real GSW mark on the cat's helmet where the clip drew 'GSN' (video only)"""
import sys,os,cv2,numpy as np,subprocess as sp
A=os.path.dirname(os.path.abspath(__file__))+'/../assets/'
c=cv2.VideoCapture(sys.argv[1]);F=[]
while 1:
    ok,f=c.read()
    if not ok:break
    F.append(f)
L=cv2.imread(A+'gsw-primary.png',-1)[:246];a=L[...,3]>40;ys,xs=np.where(a);L=L[ys.min():ys.max()+1,xs.min():xs.max()+1]
K=3
def logomask(f,r):
    """coloured/dark mark on white helmet inside box r, largest group"""
    x0,y0,x1,y1=r;p=f[y0:y1,x0:x1].astype(int);h=cv2.cvtColor(f[y0:y1,x0:x1],cv2.COLOR_BGR2HSV)
    m=((h[...,2]<165)|((h[...,1]>110))).astype('u1')*255;o=np.zeros(f.shape[:2],'u1');o[y0:y1,x0:x1]=m;return o
def run(s,e,ref,box,minm):
    R=F[ref];m=logomask(R,box);ys,xs=np.where(m>0);bx=[xs.min(),ys.min(),xs.max()+1,ys.max()+1];print('ref box',bx)
    g=lambda f:cv2.resize(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY),None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC)
    sift=cv2.SIFT_create(contrastThreshold=.01);rm=np.zeros(R.shape[:2],'u1');p=int((bx[3]-bx[1])*.35);rm[bx[1]-p:bx[3]+p,bx[0]-p:bx[2]+p]=255
    k0,d0=sift.detectAndCompute(g(R),cv2.resize(rm,None,fx=K,fy=K));M={};n={}
    for i in range(s,e):
        k,d=sift.detectAndCompute(g(F[i]),None);q=[x for x,y in cv2.BFMatcher().knnMatch(d0,d,k=2) if x.distance<.75*y.distance]
        if len(q)<4:n[i]=0;continue
        T,inl=cv2.estimateAffine2D(np.float32([k0[x.queryIdx].pt for x in q])/K,np.float32([k[x.trainIdx].pt for x in q])/K,ransacReprojThreshold=1.5)
        n[i]=int(inl.sum()) if T is not None else 0
        if n[i]>=minm:M[i]=T
    print('tracked',len(M),'of',e-s,'min inliers',min(n.values()),'missing',[i for i in range(s,e) if i not in M])
    idx=sorted(M);al=range(idx[0],e)
    P=np.array([[np.interp(i,idx,[M[j].ravel()[q] for j in idx]) for q in range(6)] for i in al])
    w=np.array([1,2,3,2,1.])/9;PP=np.pad(P,((2,2),(0,0)),'edge');P=np.array([np.convolve(PP[:,q],w,'valid') for q in range(6)]).T
    lh,lw=L.shape[:2];bw,bh=bx[2]-bx[0],bx[3]-bx[1];cx,cy=(bx[0]+bx[2])/2,(bx[1]+bx[3])/2
    # logo sheared like the drawn mark: follow slope of its bottom/top edge
    col=[np.where(m[:,x]>0)[0] for x in range(bx[0],bx[2])];mid=np.polyfit(np.arange(len(col)),[q.mean() if len(q) else cy for q in col],1)[0]
    W=bw*1.06;s_=W/lw;B=np.array([[s_,0,cx-W/2],[mid*s_,s_*.98,cy-s_*lh/2-mid*W/2]])
    dk=cv2.dilate(m,np.ones((9,9),'u1') if bw>80 else np.ones((5,5),'u1'))
    for i,T in zip(al,P):
        T=T.reshape(2,3);f=F[i];h,wd=f.shape[:2];dm=cv2.warpAffine(dk,T,(wd,h));dm=(dm>60).astype('u1')*255
        yy,xx=np.where(dm>0);a0,a1,b0,b1=max(yy.min()-60,0),yy.max()+60,max(xx.min()-60,0),xx.max()+60
        o=f.astype(float);o[a0:a1,b0:b1]=cv2.inpaint(f[a0:a1,b0:b1],dm[a0:a1,b0:b1],5,cv2.INPAINT_TELEA)
        light=np.ones(f.shape[:2]+(1,));light[a0:a1,b0:b1,0]=np.clip(cv2.GaussianBlur(o[a0:a1,b0:b1],(0,0),12).mean(2)/225,.6,1.05)
        C=(np.vstack([T,[0,0,1]])@np.vstack([B,[0,0,1]]))[:2];SS=4;U=np.diag([SS,SS,1.]);Cs=(U@np.vstack([C,[0,0,1]]))[:2]
        pr=L.astype(np.float32).copy();pr[...,:3]*=pr[...,3:]/255
        # warp at 4x around the mark, then area-downsample
        b=np.array([[0,0,1],[lw,0,1],[0,lh,1],[lw,lh,1]])@C.T;X0,Y0=np.floor(b.min(0)).astype(int)-3;X1,Y1=np.ceil(b.max(0)).astype(int)+3
        Cs=Cs.copy();Cs[:,2]-=[X0*SS,Y0*SS];big=cv2.warpAffine(pr,Cs,((X1-X0)*SS,(Y1-Y0)*SS),flags=cv2.INTER_AREA);sm=cv2.resize(big,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA)
        y0,y1,x0,x1=max(Y0,0),min(Y1,h),max(X0,0),min(X1,wd);sm=sm[y0-Y0:y1-Y0,x0-X0:x1-X0];al_=sm[...,3:]/255
        o[y0:y1,x0:x1]=o[y0:y1,x0:x1]*(1-al_)+sm[...,:3]*light[y0:y1,x0:x1]
        F[i]=np.clip(o,0,255).astype('u1')
run(0,142,108,(278,438,460,522),8)
run(312,len(F),343,(441,961,488,988),5)
h,w=F[0].shape[:2];p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','24','-i','pipe:','-c:v','libx264','-crf','10','-preset','fast','-pix_fmt','yuv420p',sys.argv[2]],stdin=sp.PIPE)
for f in F:p.stdin.write(f.tobytes())
p.stdin.close();p.wait()
