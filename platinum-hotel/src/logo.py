# end-card frame -> clean gold logo with alpha (same artwork, no redraw)
import sys; from PIL import Image, ImageFilter; import numpy as np
im=Image.open(sys.argv[1]).convert('RGB').crop((120,530,580,720))
im=im.resize((im.width*4,im.height*4),Image.LANCZOS)
L=np.asarray(im.filter(ImageFilter.GaussianBlur(1.5))).max(2)/255.
a=np.clip((L-.20)/(.42-.20),0,1); a=a*a*(3-2*a)
col=np.asarray(im).astype(float); m=col.max(2,keepdims=True)
col=np.where(m>0,col*np.maximum(1,130/np.maximum(m,1)),0)
o=np.dstack([np.clip(col,0,255),a*255]).astype('uint8')
o=Image.fromarray(o); o=o.crop(o.getchannel('A').point(lambda v:255*(v>40)).getbbox()); o.save(sys.argv[2]); print(o.size)
