#!/usr/bin/env python3
"""build.py WORKDIR OUT.mp4 [en] - ("en" = English on-screen text, same Arabic voices) one recorded voice per character; picture is re-timed phrase by phrase so mouths follow it.
WORKDIR needs font/ (see overlays.js)."""
import subprocess as sp,sys,os,json,cv2,numpy as np
from multiprocessing import Pool
H=os.path.dirname(os.path.abspath(__file__));A=H+'/../assets/';W,OUT=map(os.path.abspath,sys.argv[1:3])
CAT,MAN=1.13,1.05; SR=48000; FPS=24; P1=362/24; o2=-15.1+2.875-2.58333+P1; c2=P1
# voice, source start/end, picture start/end (joined clips), caption, caption group
L=[('cat',0,.95,.14,.90,0),('cat',1.27,2.40,1.12,1.88,0),('cat',2.71,5.72,2.24,4.58,1),('cat',6.05,6.98,4.94,5.66,-1),('cat',7.14,8.09,5.92,6.70,-1),
('man',0,.66,7.16,7.92,2),('man',.89,4.20,8.32,11.84,2),('man',4.62,6.36,12.20,13.62,3),('man',6.54,7.96,13.92,15.02,3),
('cat',8.49,9.42,c2+.18,c2+1.04,4),('cat',9.67,11.32,c2+1.22,c2+2.64,4),
('man',8.34,10.58,o2+17.80,o2+20.14,5),('man',10.88,11.99,o2+20.54,o2+21.40,6),('man',12.10,13.30,o2+21.66,o2+22.62,6),('man',13.37,14.91,o2+22.86,o2+24.24,6),
('man',15.09,15.91,o2+24.52,o2+25.32,-2),('man',16.01,17.00,o2+25.72,o2+26.50,-2),('man',17.08,18.15,o2+26.90,o2+27.74,-2),('man',18.24,19.21,o2+28.10,o2+28.84,-2)]
T=["نَفْسُ الْبَلَاطِ، وَنَفْسُ الشَّكْلِ!","أَيُّ حَمَّامٍ سَيَحْتَاجُ<br>إِلَى إِصْلَاحٍ بَعْدَ سَنَةٍ؟","الثَّانِي! لِأَنَّ مَوَاسِيرَهُ لَمْ تُفْحَصْ<br>بِالضَّغْطِ قَبْلَ التَّرْكِيبِ","التَّسْرِيبُ يَبْدَأُ صَغِيرًا<br>ثُمَّ يَكْسِرُ الْبَلَاطَ","اِفْحَصِ الْعَمَلَ<br>قَبْلَ أَنْ تُغْلِقَ مَكَانَهُ!","شَرِكَةُ الْجَنَاحِ الثَّلْجِيِّ الْعَالَمِيَّةُ","صَوِّرْ حَمَّامَكَ، وَاكْتُبْ مِنْطَقَتَكَ<br>وَأَرْسِلْهَا عَبْرَ وَاتْسَاب"]
EN=sys.argv[3:]==['en']
if EN:T=["Same tiles, same look!","Which bathroom will need<br>repairs in a year?","The second! Its pipes weren't<br>pressure tested before tiling","A leak starts small,<br>then it breaks the tiles","Check the work<br>before you close it up!","Global Snow Wing","Photograph your bathroom, add<br>your area, send it on WhatsApp"]
def pcm(f,af='anull'):
    return np.frombuffer(sp.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'f4').copy()
def frames():
    F=[]
    for p in('part1.mp4','part2.mp4'):
        c=cv2.VideoCapture(A+p)
        while 1:
            ok,f=c.read()
            if not ok:break
            F.append(f)
    return F
def work(a):
    n,ts=a;F=frames();d=cv2.DISOpticalFlow_create(1);p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','768x1344','-r','24','-i','pipe:','-c:v','libx264','-crf','10','-preset','veryfast','-threads','2','-pix_fmt','yuv420p',f'{W}/r{n}.mkv'],stdin=sp.PIPE)
    g=lambda f:cv2.cvtColor(f,cv2.COLOR_BGR2GRAY);Y,X=np.mgrid[:1344,:768].astype('f4');cache=[-1,None,None]
    for t in ts:
        x=float(min(max(t*24,0),len(F)-1));i=int(x);r=x-i;j=min(i+1,len(F)-1)
        if r<.12:o=F[i]
        elif r>.88:o=F[j]
        elif np.abs(cv2.resize(F[i],(48,84),interpolation=3).astype(int)-cv2.resize(F[j],(48,84),interpolation=3)).mean()>14:o=F[i]  # cut
        else:
            if cache[0]!=i:cache=[i,d.calc(g(F[i]),g(F[j]),None),d.calc(g(F[j]),g(F[i]),None)]
            f,b=cache[1],cache[2]
            o=cv2.addWeighted(cv2.remap(F[i],X-r*f[...,0],Y-r*f[...,1],1,borderMode=1),1-r,cv2.remap(F[j],X-(1-r)*b[...,0],Y-(1-r)*b[...,1],1,borderMode=1),r,0)
        p.stdin.write(o.tobytes())
    p.stdin.close();p.wait()
if __name__=='__main__':
    os.chdir(W);V={}
    for k,f,t in(('cat','voice-cat.mp3',CAT),('man','voice-man.mp3',MAN)):
        x=pcm(A+f,'highpass=f=70,aresample=48000,'+(f'asetrate={int(48000*1.16)},aresample=48000,atempo={t/1.16}' if k=='cat' else f'atempo={t}'));V[k]=x/np.sqrt(np.mean(x[np.abs(x)>.02]**2))*.14
    o=.14;pv=.14;an=[(0,0)];C={};mix=np.zeros(SR*50,'f4')
    for v,s,e,a,b,g in L:
        t={'cat':CAT,'man':MAN}[v]
        o+=max(a-pv,.0)
        x=V[v][int(s/t*SR):int(e/t*SR)].copy();n=int(.012*SR);x[:n]*=np.linspace(0,1,n);x[-n:]*=np.linspace(1,0,n)
        i=int(o*SR);mix[i:i+len(x)]+=x;an+=[(o,a),(o+len(x)/SR,b)]
        q=C.setdefault(g,[o,0]);o+=len(x)/SR;q[1]=o;pv=b
    END=o+1.15;D=END+3.9;ve=pv+1.15;an.append((END+.6,min(ve+.6,len(frames())/24)));an.append((D,an[-1][1]))
    N=round(D*24);ts=np.interp(np.arange(N)/24,*zip(*an));cut=int((END+.5)*24);print('END',round(END,2),'D',round(D,2),{k:[round(z,2) for z in v] for k,v in C.items()})
    S=[[max(C[g][0]-.06,.05),C[g][1]+.1,T[g]]+([372] if g==3 else []) for g in range(7)]
    json.dump(S,open('subs.json','w'),ensure_ascii=False);R=[sp.Popen(['node',H+'/overlays.js',W]+(['en'] if EN else []))]
    with Pool(4) as po:po.map(work,[(i,c) for i,c in enumerate(np.array_split(ts,4))])
    assert R[0].wait()==0
    # drip in the clue shot
    cu=np.interp(169/24-.55,*zip(*[(b,a) for a,b in an[:-1]]));tt=np.arange(int(.12*SR))/SR;dr=np.sin(2*np.pi*(900*tt+5200*tt**2))*np.exp(-tt*38)*.22;i=int(cu*SR);mix[i:i+len(dr)]+=dr
    import wave
    w=wave.open('voice.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(mix[:int(D*SR)],-1,1)*32767).astype('<i2').tobytes());w.close()
    Q=[(f's{i}',a,b) for i,(a,b,*_) in enumerate(S)]+[('quiz',C[-1][0],C[-1][1]+.35),('phone',C[-2][0]-.05,C[-2][1]+.35),('end',END,D+1)]
    open('j.txt','w').write(''.join(f"file 'r{i}.mkv'\n" for i in range(4)))
    inp=['-f','concat','-safe','0','-i','j.txt'];g=['[0:v]scale=1098:1920:flags=lanczos,crop=1080:1920,setsar=1,unsharp=5:5:0.5:5:5:0[y0]']
    for i,(n,s,e) in enumerate(Q):
        inp+=['-loop','1','-framerate','24','-t',f'{e-s:.3f}','-i',f'ov/{n}.png'];en=n=='end'
        g.append(f"[{i+1}:v]format=yuva444p,fade=in:d={.3 if en else .12}:alpha=1{'' if en else f',fade=out:st={e-s-.12:.3f}:d=0.12:alpha=1'},setpts=PTS-STARTPTS+{s}/TB[o{i}];[y{i}][o{i}]overlay=eof_action=pass:enable='between(t,{s},{e})'[y{i+1}]")
    k=len(Q)+1;g.append(f'[y{len(Q)}]format=yuv420p[v]')
    st=max(39.0-D,0)
    g.append(f"[{k}:a]asplit[a][sc];[{k+1}:a]aresample=48000,atrim={st:.2f},asetpts=PTS-STARTPTS,volume=-9dB,afade=in:d=0.4[m];[m][sc]sidechaincompress=threshold=0.02:ratio=5:attack=40:release=500[d];[a]aformat=channel_layouts=stereo[aa];[aa][d]amix=2:normalize=0,apad,atrim=0:{D:.3f},afade=out:st={D-.6:.3f}:d=0.6[x]")
    sp.run(['ffmpeg','-nostdin','-v','error','-y']+inp+['-i','voice.wav','-i',A+'end-music.mp3','-filter_complex',';'.join(g),'-map','[v]','-map','[x]','-t',f'{D:.3f}','-c:v','libx264','-preset','fast','-crf','18','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','pcm_s16le','tmp.mov'],check=True)
    r=sp.run(['ffmpeg','-nostdin','-i','tmp.mov','-vn','-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr;j=json.loads(r[r.rindex('{'):r.rindex('}')+1])
    sp.run(['ffmpeg','-nostdin','-v','error','-y','-i','tmp.mov','-c:v','copy','-af',f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']},aresample=48000",'-c:a','aac','-b:a','192k','-movflags','+faststart',OUT],check=True)
