import sys
from PIL import Image
import numpy as np
Image.MAX_IMAGE_PIXELS=None
for p in sys.argv[1:]:
    im=Image.open(p); im.load(); a=np.asarray(im)
    print(p.split("/")[-1], im.size, im.mode, "alpha>0 frac %.3f"%((a[...,3]>0).mean() if a.shape[-1]==4 else 1))
    t=im.convert("RGBA"); bg=Image.new("RGBA",t.size,(120,120,120,255)); bg.alpha_composite(t); bg=bg.convert("RGB"); bg.thumbnail((1600,1600)); bg.save(p.replace(".png","_chk.jpg"),quality=80)
