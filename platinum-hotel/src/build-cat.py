#!/usr/bin/env python3
"""build-cat.py WORKDIR OUT.mp4 - WORKDIR needs v1 v2 v3b v4 v5 .mp4, vo.mp3, mus.mp3, meow.mp3, ov/ (cat_overlays.js)"""
import subprocess as sp,sys,os,json
W,OUT=sys.argv[1],os.path.abspath(sys.argv[2]); os.chdir(W); D=38.5
# clip,start  (v1 and v5 are lip-synced to vo.mp3 at 0 and 25.8: do not shift them)
V=[("v1",0),("v2",7.85),("v3b",15.6),("v4",22.05),("v5",25.8)]
# overlay,start,end,rise px
O=[("top",0,33.75,0),("c1",5.6,7.8,0),("c2",9.6,15.4,0),("c3",16.2,21.9,0),("c4",22.4,25.65,0),("c5",26.3,30.9,0),
("endbg",33.55,D+1,0),("endlogo",33.7,D+1,30),("endtag",34.2,D+1,24),("endcta",34.6,D+1,24)]
inp=["-f","lavfi","-i",f"color=black:s=1080x1920:r=24:d={D}"];g=[];last="0:v";n=1
for i,(f,s) in enumerate(V):
    inp+=["-i",f+".mp4"]; fd=.4 if i==0 else .2; ex=",tpad=stop_mode=clone:stop_duration=6" if f=="v5" else ""
    g.append(f"[{n}:v]fps=24,scale=1098:1920:flags=lanczos,crop=1080:1920,setsar=1,unsharp=5:5:0.5:5:5:0{ex},format=yuva420p,fade=in:st=0:d={fd}:alpha=1,setpts=PTS-STARTPTS+{s}/TB[x{n}]")
    g.append(f"[{last}][x{n}]overlay=eof_action=pass:enable='gte(t,{s})'[y{n}]");last=f"y{n}";n+=1
for f,s,e,r in O:
    inp+=["-loop","1","-framerate","24","-t",f"{e-s:.3f}","-i",f"ov/{f}.png"]
    g.append(f"[{n}:v]format=yuva444p,fade=in:st=0:d=0.35:alpha=1,fade=out:st={e-s-.3:.3f}:d=0.3:alpha=1,setpts=PTS-STARTPTS+{s}/TB[x{n}]")
    y=f"'{r}*pow(1-min(1,max(0,(t-{s})/.6)),3)'" if r else "0"
    g.append(f"[{last}][x{n}]overlay=0:{y}:eof_action=pass:enable='between(t,{s},{e})'[y{n}]");last=f"y{n}";n+=1
g.append(f"[{last}]format=yuv420p,fade=out:st={D-.5}:d=0.5[v]")
sp.run(["ffmpeg","-nostdin","-v","error","-y"]+inp+["-filter_complex",";".join(g),"-map","[v]","-t",str(D),"-c:v","libx264","-preset","medium","-crf","17","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","pic.mp4"],check=True)
a=[f"[0]aresample=48000,aformat=channel_layouts=stereo,highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,apad,atrim=0:{D},asplit[vo][sc]",
f"[1]atrim=0.5:{D+.5},asetpts=PTS-STARTPTS,aresample=48000,volume=-3dB,equalizer=f=2200:t=q:w=1:g=-3,afade=in:d=0.3,afade=out:st={D-.6}:d=0.6[m]",
"[m][sc]sidechaincompress=threshold=0.03:ratio=5:attack=60:release=600[md]",
"[2]aresample=48000,aformat=channel_layouts=stereo,volume=0dB,adelay=33300:all=1[mw]",
"[vo][md][mw]amix=3:normalize=0:duration=longest,alimiter=limit=.9[o]"]
sp.run(["ffmpeg","-nostdin","-v","error","-y","-i","vo.mp3","-i","mus.mp3","-i","meow.mp3","-filter_complex",";".join(a),"-map","[o]","-t",str(D),"mix.wav"],check=True)
r=sp.run(["ffmpeg","-nostdin","-i","mix.wav","-af","loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json","-f","null","-"],capture_output=True,text=True).stderr
j=json.loads(r[r.rindex("{"):r.rindex("}")+1])
sp.run(["ffmpeg","-nostdin","-v","error","-y","-i","pic.mp4","-i","mix.wav","-map","0:v","-map","1:a","-c:v","copy","-af",f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample=48000","-c:a","aac","-b:a","256k","-t",str(D),"-movflags","+faststart",OUT],check=True)
