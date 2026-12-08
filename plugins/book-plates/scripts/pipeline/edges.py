import sys,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
im=Image.open(sys.argv[1]).convert('L'); W,H=im.size; s=1000/max(W,H)
a=np.asarray(im.resize((int(W*s),int(H*s))),float)
thr=float(sys.argv[2]) if len(sys.argv)>2 else 0.85
r=a.mean(1); c=a.mean(0)
def span(v):
    base=np.median(np.r_[v[:15],v[-15:]]); m=v<base*thr; i=np.where(m)[0]; return (i.min(),i.max()) if len(i) else (0,len(v)-1)
y0,y1=span(r); x0,x1=span(c)
print('size',W,H,'content x %d-%d y %d-%d'%(x0/s,x1/s,y0/s,y1/s))
print('row profile', ' '.join('%d'%v for v in r[::25]))
print('col profile', ' '.join('%d'%v for v in c[::25]))
