# crops.py BC_XX x1,x2 y1,y2,... -> 100% crops 360x240 tiled (rows=y, cols=x), contrast-stretched, crops_BC_XX.jpg
import sys,numpy as np
from PIL import Image,ImageDraw,ImageOps
n=sys.argv[1]; xs=[int(v) for v in sys.argv[2].split(',')]; ys=[int(v) for v in sys.argv[3].split(',')]
im=Image.open((__import__("os").environ.get("BP_VFX") or exit("set BP_VFX (book-plates.json vfxRoot)"))+"/BC_Plates/B-Roll/%s.tif"%n).convert('L')
W,H=360,240; out=Image.new('L',(W*len(xs),H*len(ys)),255); d=ImageDraw.Draw(out)
for j,y in enumerate(ys):
  for i,x in enumerate(xs):
    c=ImageOps.autocontrast(im.crop((x-W//2,y-H//2,x+W//2,y+H//2)),cutoff=1); out.paste(c,(i*W,j*H)); d.text((i*W+4,j*H+4),'%d,%d'%(x,y),fill=255)
out.save('crops_%s.jpg'%n)
