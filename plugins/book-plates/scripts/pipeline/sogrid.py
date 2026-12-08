# sogrid.py TAG LAYER [step] -> plate photo (with sharpness heat) + SO grid lines labelled in SO px -> sogrid_TAG_LAYER.jpg
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage
t,ln=sys.argv[1],sys.argv[2]; step=int(sys.argv[3]) if len(sys.argv)>3 else 250
def H(src,dst):
    A=[]
    for (x,y),(u,v) in zip(src,dst):
        A.append([x,y,1,0,0,0,-u*x,-u*y,-u]);A.append([0,0,0,x,y,1,-v*x,-v*y,-v])
    _,_,V=np.linalg.svd(np.array(A,float));h=V[-1].reshape(3,3);return h/h[2,2]
for line in open('corners_%s.txt'%t).read().strip().split('\n'):
    name,w,hh,c=line.split('|')
    if name==ln: break
w=int(w);hh=int(hh);c=list(map(int,c.split(',')))
main=[(c[0],c[1]),(c[2],c[3]),(c[4],c[5]),(c[6],c[7])];so=[(0,0),(w,0),(w,hh),(0,hh)]
h=H(so,main)
P=(__import__("os").environ.get("BP_VFX") or exit("set BP_VFX (book-plates.json vfxRoot)"))+"/BC_Plates/B-Roll/%s.tif"%t
im=Image.open(P).convert('RGB'); S=0.25; im=im.resize((int(7680*S),int(4320*S)))
a=np.asarray(im.convert('L'),dtype=np.float32)
e=np.abs(a-ndimage.gaussian_filter(a,1.0)); sm=ndimage.uniform_filter(e,40)/np.maximum(ndimage.uniform_filter(a,40),1)
sm[a<40]=0; v=np.clip(sm/np.percentile(sm[a>40],99),0,1)
heat=np.zeros(a.shape+(3,),np.uint8); heat[...,0]=(v*255).astype(np.uint8)
im=Image.blend(im,Image.fromarray(heat),0.35)
d=ImageDraw.Draw(im)
try: f=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',18)
except: f=None
def m(x,y): q=h@[x,y,1]; return (q[0]/q[2]*S,q[1]/q[2]*S)
for y in list(range(0,hh+1,step))+[hh]:
    d.line([m(x,y) for x in np.linspace(0,w,30)],fill=(0,255,255),width=1); d.text(m(0,y),str(y),fill=(255,255,0),font=f)
for x in list(range(0,w+1,step*2))+[w]:
    d.line([m(x,y) for y in np.linspace(0,hh,30)],fill=(0,200,255),width=1); d.text(m(x,0),str(x),fill=(255,128,0),font=f)
im.save('sogrid_%s_%s.jpg'%(t,ln.replace(' ','')))
