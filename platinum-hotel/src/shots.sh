#!/bin/bash
# usage: shots.sh SOURCE.mp4 NIGHT.jpg OUTDIR  -> clean graded shots 1080x1616@30
S=$1; N=$2; O=$3; mkdir -p $O
C="crop=720:1077:0:118"; G="scale=1080:1616:flags=lanczos,unsharp=5:5:0.6,eq=contrast=1.05:saturation=1.08,colorbalance=rm=.025:bm=-.03:rh=.015:bh=-.02,format=yuv420p"
X="-c:v libx264 -preset veryfast -crf 14 -an"
mv_(){ # name start dur speed outdur
 local f="null"; [ "$4" != 1 ] && f="setpts=PTS/$4,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1"
 ffmpeg -v error -y -ss $2 -t $3 -i $S -vf "$C,setpts=PTS-STARTPTS,$f,tpad=stop_mode=clone:stop_duration=1,$G" -t $5 -r 30 $X $O/$1.mp4; }
st_(){ # name time outdur zoomexpr yexpr   still push
 ffmpeg -v error -y -ss $2 -i $S -frames:v 1 -vf "$C,scale=2880:-2:flags=lanczos" $O/$1.png
 ffmpeg -v error -y -i $O/$1.png -vf "zoompan=z='$4':x='iw/2-iw/zoom/2':y='$5':d=$(python3 -c "print(int($3*30))"):s=1080x1616:fps=30,$G" $X $O/$1.mp4; }
st_ 01_ext  0.9  4.6 "1.0+on*0.0011" "(ih-ih/zoom)*0.25" &
st_ 02_ext2 1.8  3.2 "1.16-on*0.0012" "(ih-ih/zoom)*(1-on/96)" &
mv_ 04_door 2.75 2.5 0.5 5.4 &
mv_ 05_hall 7.5 1.8 0.6 3.2 &
wait
mv_ 06_piano 5.8 1.0 0.5 2.4 &
mv_ 07_coffee 24.85 2.1 0.8 2.7 &
mv_ 08_recep 9.95 2.05 0.46 4.6 &
mv_ 09_terrace 18.45 3.5 1 3.7 &
wait
mv_ 10_view 22.5 1.45 0.6 2.6 &
mv_ 11_sip 27.8 3.4 1 3.4 &
mv_ 12_room 42.8 2.3 0.6 4.1 &
st_ 13_window 45.8 2.8 "1.0+on*0.0012" "(ih-ih/zoom)*0.4" &
wait
# window shot: lift exposure
ffmpeg -v error -y -i $O/13_window.mp4 -vf "eq=gamma=1.35:contrast=1.02" $X $O/w.mp4 && mv $O/w.mp4 $O/13_window.mp4
