import os,json,re,unicodedata
from PIL import Image, ImageFilter, ImageEnhance
Image.MAX_IMAGE_PIXELS=None
C=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"cands.txt")).read().split("\n")
OUT="/Volumes/TARS/00_Projects/Hillsdale/Online Courses/HOC_MON01 (Montisque)/06_Archival/TITLE CARD/Claude title swaps"
os.makedirs(OUT,exist_ok=True)
# clips from dump
clips={}
for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"dump.txt")):
    f=l.rstrip("\n").split("\t")
    if len(f)<12 or not f[0].startswith("V"): continue
    m=re.match(r"(\d+) x (\d+)",f[6]); 
    if not m: continue
    clips[(f[0],int(f[1]))]=dict(name=f[4],w=int(m[1]),h=int(m[2]),sc=float(f[7][3:]),pos=[float(x) for x in f[8][4:].split(",")])
# slot: (track,start used for window) -> (cand idx, fx, fy, zoom, tx, ty)
S=[("V11",11,114,.5,.45),("V10",15,26,.5,.5),("V11",19,2,.5,.35),("V10",23,80,.5,.5),("V4",27,36,.5,.25),
("V4",29,202,.5,.5),("V4",31,183,.5,.4),("V4",33,53,.5,.5),("V4",37,199,.5,.3),("V2",39,201,.5,.5),("V2",41,110,.5,.5),
("V10",60,23,.5,.5),("V9",81,157,.5,.5),("V1",101,0,.5,.5),("V8",161,176,.5,.5),("V9",168,184,.5,.5),("V9",175,28,.5,.5),
("V11",178,173,.5,.5),("V12",181,209,.5,.5),("V12",184,10,.5,.5),("V12",186,59,.5,.5),("V12",188,81,.5,.5),("V12",190,48,.5,.5),
("V12",192,66,.5,.5),("V12",194,13,.5,.3),("V8",196,192,.5,.5),("V6",198,193,.5,.5),("V6",200,112,.5,.45),("V11",127,223,.5,.5),
("V2",140,16,.5,.5),("V2",148,156,.5,.5),
("V4",23,7,.5,.5),("V4",25,96,.5,.5),("V5",13,103,.5,.5),("V5",17,107,.5,.5),("V5",19,109,.5,.5),("V5",21,132,.5,.5),("V6",196,169,.5,.5)]
EXTRA=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"extra.json"))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)),"extra.json")) else {}
res=[]
for tr,st,ci,fx,fy in S:
    c=clips[(tr,st)]; w,h,s=c["w"],c["h"],c["sc"]/100; px,py=c["pos"]
    ww,wh=3840/s,2160/s; L=w/2-px*3840/s; T=h/2-py*2160/s
    x0,y0,x1,y1=max(0,L),max(0,T),min(w,L+ww),min(h,T+wh)
    key=f"{tr}_{st}"; ex=EXTRA.get(key,{}); z=ex.get("z",1.0); tx,ty=ex.get("t",[.5,.5]); fx,fy=ex.get("f",[fx,fy])
    src=Image.open(C[ci]).convert("RGB"); sw,sh=src.size
    W_,H_=x1-x0,y1-y0
    k=max(W_/sw,H_/sh)*z
    dw,dh=sw*k,sh*k
    ox=x0+tx*W_-fx*dw; oy=y0+ty*H_-fy*dh
    ox=min(x0,max(x1-dw,ox)); oy=min(y0,max(y1-dh,oy))
    bg=src.resize((max(1,w//8),max(1,h//8))).filter(ImageFilter.GaussianBlur(6)).resize((w,h)); bg=ImageEnhance.Brightness(bg).enhance(.6)
    fg=src.resize((round(dw),round(dh)),Image.LANCZOS)
    bg.paste(fg,(round(ox),round(oy)))
    base=os.path.splitext(os.path.basename(C[ci]))[0]
    base=re.sub(r"[^A-Za-z0-9]+","_",unicodedata.normalize("NFKD",base).encode("ascii","ignore").decode())[:40].strip("_")
    fn=f"MONTS_{tr}_{st:03d}_{base}.jpg"
    bg.save(os.path.join(OUT,fn),quality=92)
    res.append(dict(track=tr,start=st,old=c["name"],new=fn,src=C[ci],upscale=round(k*s,2)))
    print(tr,st,fn,"src px per screen px:",round(1/(k*s),2))
json.dump(res,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"slots.json"),"w"),indent=1)
