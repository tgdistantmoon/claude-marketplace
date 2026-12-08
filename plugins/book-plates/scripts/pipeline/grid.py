import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
out=sys.argv[1]; files=sys.argv[2:]; W=int(os.environ.get("GW",300));H=int(W*0.87);cols=int(os.environ.get("GC",8))
rows=(len(files)+cols-1)//cols
im=Image.new('RGB',(cols*W,rows*H),'white');d=ImageDraw.Draw(im)
try: font=ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',16)
except: font=None
for i,f in enumerate(files):
    t=Image.open(f).convert('RGB');t.thumbnail((W-8,H-30))
    x=(i%cols)*W;y=(i//cols)*H;im.paste(t,(x+4,y+4))
    d.text((x+4,y+H-24),os.path.basename(f)[:34],fill='red',font=font)
im.save(out,quality=85)
