"""signs.py WORKDIR - swap the gold letters for 1 / 2 in scene.png and make ov/signs.png patch for part 2's last shot (needs last.png)"""
import sys,os,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
A=os.path.dirname(os.path.abspath(__file__))+'/../assets/';W=sys.argv[1]
from fontTools.ttLib import TTFont
t=TTFont(W+'/font/node_modules/@fontsource/tajawal/files/tajawal-latin-700-normal.woff2');t.flavor=None;t.save(W+'/tj.ttf')
def gold(ch,h,ang):
    f=ImageFont.truetype(W+'/tj.ttf',h*3);b=f.getbbox(ch);w=b[2]-b[0];H=b[3]-b[1];k=h*3/H
    m=Image.new('L',(w+60,H+60));ImageDraw.Draw(m).text((30-b[0],30-b[1]),ch,font=f,fill=255)
    m=m.resize((round(m.width*k/3),round(m.height*k/3)),3).rotate(ang,3,expand=True)
    n=np.asarray(m).astype(float)/255;yy=np.linspace(0,1,n.shape[0])[:,None]
    c=np.array([214,172,92.])*(1.08-.22*yy[...,None])*np.ones(n.shape+(1,))
    e=np.asarray(m.filter(ImageFilter.GaussianBlur(1.5))).astype(float)/255;gx=np.roll(e,2,1)-np.roll(e,-2,1)
    c=c-gx[...,None]*90
    return Image.fromarray(np.dstack([np.clip(c,0,255),n*255]).astype('uint8'))
def swap(im,boxes):
    a=cv2.cvtColor(np.asarray(im),cv2.COLOR_RGB2BGR);m=np.zeros(a.shape[:2],'u1')
    for x0,y0,x1,y1,*_ in boxes: m[y0:y1,x0:x1]=255
    # panel is a smooth gradient: blend linearly between left and right edges of each box
    o=a.astype(float)
    for x0,y0,x1,y1,*_ in boxes:
        L=cv2.GaussianBlur(o[y0:y1,x0-8:x0],(1,31),0).mean(1);R=cv2.GaussianBlur(o[y0:y1,x1:x1+8],(1,31),0).mean(1);u=np.linspace(0,1,x1-x0)[None,:,None]
        o[y0:y1,x0:x1]=L[:,None]*(1-u)+R[:,None]*u
    r=Image.fromarray(cv2.cvtColor(np.clip(o,0,255).astype('u1'),cv2.COLOR_BGR2RGB)).convert('RGBA')
    for x0,y0,x1,y1,ch,h,ang in boxes:
        g=gold(ch,h,ang);x=(x0+x1-g.width)//2;y=(y0+y1-g.height)//2
        s=Image.new('RGBA',r.size);s.paste((90,70,45,110),(x+5,y+7),g.getchannel('A'));r.alpha_composite(s.filter(ImageFilter.GaussianBlur(4)));r.alpha_composite(g,(x,y))
    return r
sc=Image.open(A+'scene.png').convert('RGB');swap(sc,[(235,55,312,285,'1',165,-2),(830,212,1004,362,'2',125,-3)]).convert('RGB').save(A+'scene-12.png')
if os.path.exists(W+'/last.png'):
    la=Image.open(W+'/last.png').convert('RGB');B=[(205,55,300,285,'1',160,-2),(780,192,945,325,'2',118,-3)]
    r=swap(la,B);m=Image.new('L',r.size)
    for b in B: m.paste(255,b[:4])
    r.putalpha(m.filter(ImageFilter.GaussianBlur(2)));r.save(W+'/ov/signs.png')
    la=la.convert('RGBA');la.alpha_composite(r);la.save(W+'/last12.png')
