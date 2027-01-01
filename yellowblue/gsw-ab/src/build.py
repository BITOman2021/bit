#!/usr/bin/env python3
"""build.py WORKDIR OUT.mp4 - WORKDIR/ov from overlays.js (with src/subs.json copied to WORKDIR)"""
import subprocess as sp,sys,os,json
H=os.path.dirname(os.path.abspath(__file__));A=H+'/../assets/';W,OUT=map(os.path.abspath,sys.argv[1:3]);os.chdir(W)
P2=15.08;END=30.0;D=33.9
S=json.load(open(H+'/subs.json'))
O=[(f's{i}',a,b) for i,(a,b,*_) in enumerate(S)]+[('quiz',4.9,6.95),('phone',24.77,29.17),('end',END,D+1)]
inp=['-i',A+'part1.mp4','-i',A+'part2.mp4'];sc='fps=24,scale=1098:1920:flags=lanczos,crop=1080:1920,setsar=1,unsharp=5:5:0.5:5:5:0,setpts=PTS-STARTPTS'
g=[f'[0:v]{sc},trim=0:{P2}[a]',f'[1:v]{sc},tpad=stop_mode=clone:stop_duration=5[b]','[a][b]concat=n=2:v=1[y0]']
for i,(n,s,e) in enumerate(O):
    inp+=['-loop','1','-framerate','24','-t',f'{e-s:.3f}','-i',f'ov/{n}.png']
    g.append(f"[{i+2}:v]format=yuva444p,fade=in:d={.3 if n=='end' else .12}:alpha=1{'' if n=='end' else f',fade=out:st={e-s-.12:.3f}:d=0.12:alpha=1'},setpts=PTS-STARTPTS+{s}/TB[o{i}];[y{i}][o{i}]overlay=eof_action=pass:enable='between(t,{s},{e})'[y{i+1}]")
g.append(f'[y{len(O)}]format=yuv420p[v]')
k=len(O)+2;f='aresample=48000,aformat=channel_layouts=stereo'
g+=[f'[0:a]{f},atrim=0:{P2},afade=in:d=0.03,afade=out:st={P2-.04}:d=0.04[p]',f'[1:a]{f},afade=in:d=0.05,afade=out:st={END-P2-.1}:d=0.35,adelay={int(P2*1000)}:all=1[q]',
 f'[{k}:a]atrim=35:39,asetpts=PTS-STARTPTS,{f},volume=-6dB,afade=in:d=0.25,adelay={int((END-.1)*1000)}:all=1[m]',f'[p][q][m]amix=3:normalize=0:duration=longest,apad,atrim=0:{D},afade=out:st={D-.4}:d=0.4[x]']
sp.run(['ffmpeg','-nostdin','-v','error','-y']+inp+['-i',A+'end-music.mp3','-filter_complex',';'.join(g),'-map','[v]','-map','[x]','-t',str(D),'-c:v','libx264','-preset','medium','-crf','18','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','pcm_s16le','tmp.mov'],check=True)
r=sp.run(['ffmpeg','-nostdin','-i','tmp.mov','-vn','-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr
j=json.loads(r[r.rindex('{'):r.rindex('}')+1])
sp.run(['ffmpeg','-nostdin','-v','error','-y','-i','tmp.mov','-c:v','copy','-af',f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']},aresample=48000",'-c:a','aac','-b:a','192k','-movflags','+faststart',OUT],check=True)
