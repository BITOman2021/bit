#!/usr/bin/env python3
"""build.py WORKDIR OUT.mp4 — needs shots/, ov/, vo.mp3, mus.mp3 in WORKDIR"""
import subprocess as sp,sys,os
W,OUT=sys.argv[1:3]; os.chdir(W); D=60.0
V=[("01_ext",0,4.6),("02_ext2",3.6,2.4),("03_night",5.4,4.4),("04_door",9.2,5.4),("05_hall",14.2,3.2),("06_piano",17.0,2.4),("07_coffee",19.0,2.7),("08_recep",21.3,4.6),("09_terrace",25.5,3.7),("10_view",28.8,2.6),("11_sip",31.1,3.4),("12_room",34.3,4.1),("13_window",37.9,2.9)]
# overlay: name,start,end,rise px
O=[("frame",0,5.8,0),("frame",9.2,40.8,0),("c1",1.5,5.05,0),("c2",5.5,9.1,0),("c3",9.7,12.7,0),("c4",12.95,16.5,0),("c5",17.1,19.3,0),("c12",19.4,21.5,0),("c6",21.75,25.6,0),("c7",26.35,29.5,0),("c8",29.75,31.9,0),("c9",32.05,34.3,0),("c10",34.95,37.2,0),("c11",37.4,40.2,0),
("locbg",40.4,47.9,0),("lochead",40.9,47.7,24),("loc1",42.7,47.7,40),("loc2",44.0,47.7,40),("loc3",45.75,47.7,40),("endlogo",47.8,D+1,0),("endtag",51.0,D+1,24),("endcta",53.3,D+1,24)]
def part(i,a,b):
    inp=["-f","lavfi","-i",f"color=black:s=1080x1920:r=30:d={b-a}"]; g=[];last="0:v";n=1
    items=[("v",)+v for v in V if v[1]<b and v[1]+v[2]>a]+[("o",)+o for o in O if o[1]<b and o[2]>a]
    for it in items:
        if it[0]=="v":
            _,nm,s,d=it; inp+=["-i",f"shots/{nm}.mp4"]; y=0 if nm=="03_night" else 150
            fd=0.9 if s==0 else 0.4
            g.append(f"[{n}:v]fps=30,format=yuva420p,fade=in:st=0:d={fd}:alpha=1,setpts=PTS-STARTPTS+({s-a})/TB[x{n}]"); ys=str(y); en=f"between(t,{s-a},{s+d-a-.02})"
        else:
            _,nm,s,e,r=it; inp+=["-loop","1","-framerate","30","-t",f"{e-s:.3f}","-i",f"ov/{nm}.png"]
            fi=1.0 if nm=="endlogo" else (0.01 if nm=="frame" and s>0 else 0.45); fo=f",fade=out:st={e-s-.4:.3f}:d=0.4:alpha=1" if nm!="frame" or 1 else ""
            g.append(f"[{n}:v]format=yuva444p,fade=in:st=0:d={fi}:alpha=1{fo},setpts=PTS-STARTPTS+({s-a})/TB[x{n}]")
            ys=f"'{r}*pow(1-min(1,max(0,(t-({s-a}))/.6)),3)'" if r else "0"; en=f"between(t,{s-a},{e-a})"
        g.append(f"[{last}][x{n}]overlay=0:{ys}:eof_action=pass:enable='{en}'[y{n}]"); last=f"y{n}"; n+=1
    tail=f",fade=out:st={D-a-.9}:d=0.9" if b>=D else ""
    g.append(f"[{last}]format=yuv420p{tail}[v]")
    return sp.Popen(["ffmpeg","-v","error","-y"]+inp+["-filter_complex",";".join(g),"-map","[v]","-t",str(b-a),"-r","30","-c:v","libx264","-preset","medium","-crf","18","-threads","2","-video_track_timescale","15360","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",f"part{i}.mp4"])
ps=[part(i,i*15.,(i+1)*15.) for i in range(4)]
# --- audio: narration split at sentence pauses with breathing room, music ducked
S=[(0,7.6,1.4),(7.6,14.57,9.45),(14.57,23.4,16.87),(23.4,31.58,26.15),(31.58,37.15,34.78),(37.15,43.57,40.8),(43.57,51.23,47.67)]
g=[f"[0]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=in:d=0.02,afade=out:st={b-a-.03:.3f}:d=0.03,adelay={int(t*1000)}:all=1[a{i}]" for i,(a,b,t) in enumerate(S)]
g.append("".join(f"[a{i}]" for i in range(7))+f"amix=7:normalize=0,aresample=48000,aformat=channel_layouts=stereo,highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,apad,atrim=0:{D},asplit[vo][sc]")
g.append(f"[1]atrim=3:{3+D},asetpts=PTS-STARTPTS,aresample=48000,volume=-3dB,equalizer=f=2200:t=q:w=1:g=-3,afade=in:d=0.5,afade=out:st={D-2}:d=2[m]")
g.append("[m][sc]sidechaincompress=threshold=0.03:ratio=5:attack=60:release=700[md];[vo][md]amix=2:normalize=0,alimiter=limit=.9[o]")
sp.run(["ffmpeg","-v","error","-y","-i","vo.mp3","-i","mus.mp3","-filter_complex",";".join(g),"-map","[o]","mix.wav"],check=True)
import json,re
r=sp.run(["ffmpeg","-i","mix.wav","-af","loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json","-f","null","-"],capture_output=True,text=True).stderr
j=json.loads(r[r.rindex("{"):r.rindex("}")+1])
for p in ps: assert p.wait()==0
open("l.txt","w").write("".join(f"file 'part{i}.mp4'\n" for i in range(4)))
sp.run(["ffmpeg","-v","error","-y","-f","concat","-i","l.txt","-i","mix.wav","-map","0:v","-map","1:a","-c:v","copy","-af",f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample=48000","-c:a","aac","-b:a","256k","-t",str(D),"-movflags","+faststart",OUT],check=True)
