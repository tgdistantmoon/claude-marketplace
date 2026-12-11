import sys
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS=None
ps=open("cands.txt").read().split("\n")
W,H,cols,per=360,240,8,48
font=ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc",22)
for s in range(0,len(ps),per):
    chunk=ps[s:s+per]; rows=(len(chunk)+cols-1)//cols
    sh=Image.new("RGB",(cols*W,rows*H),"white"); d=ImageDraw.Draw(sh)
    for i,p in enumerate(chunk):
        try:
            im=Image.open(p); im.draft("RGB",(W*2,H*2)); im=im.convert("RGB"); im.thumbnail((W-6,H-30))
            sh.paste(im,((i%cols)*W+3,(i//cols)*H+3))
        except Exception as e: pass
        d.text(((i%cols)*W+5,(i//cols)*H+H-27),str(s+i),fill="red",font=font)
    sh.save(f"sheet_{s//per}.jpg",quality=80)
print("ok")
