import re,sys,json,collections
x=open(sys.argv[1],encoding="utf-8",errors="ignore").read()
objs={}
for m in re.finditer(r'^\t<(\w+) Object(U?)ID="([^"]+)"[^>]*>(.*?)^\t</\1>',x,re.M|re.S):
    objs[m.group(3)]=(m.group(1),m.group(4))
def ref(body,tag):
    m=re.search(r'<'+tag+r' Object(?:U)?Ref="([^"]+)"',body); return m.group(1) if m else None
IMG=re.compile(r'\.(jpe?g|png|tiff?|webp|gif|bmp|psd)$',re.I)
def media_of(ti):
    b=objs.get(ti,("",""))[1]; sc=ref(b,"SubClip"); 
    if not sc: return None
    cl=ref(objs.get(sc,("",""))[1],"Clip")
    src=ref(objs.get(cl,("",""))[1],"Source")
    sb=objs.get(src,("",""))[1]; md=ref(sb,"Media")
    mb=objs.get(md,("",""))[1]
    m=re.search(r'<ActualMediaFilePath>(.*?)</ActualMediaFilePath>',mb) or re.search(r'<FilePath>(.*?)</FilePath>',mb)
    return m.group(1) if m else None
# tracks -> items
track_items={}
for oid,(cls,b) in objs.items():
    if cls=="VideoClipTrack":
        track_items[oid]=re.findall(r'<TrackItem Index="\d+" ObjectRef="([^"]+)"',b)
# sequences
out=collections.defaultdict(list)
for oid,(cls,b) in objs.items():
    if cls!="Sequence": continue
    name=re.search(r'<Name>(.*?)</Name>',b); name=name.group(1) if name else oid
    for g in re.findall(r'<Second ObjectRef="([^"]+)"',b):
        gc,gb=objs.get(g,("",""))
        if gc!="VideoTrackGroup": continue
        for idx,t in re.findall(r'<Track Index="(\d+)" ObjectURef="([^"]+)"',gb):
            for ti in track_items.get(t,[]):
                p=media_of(ti)
                if p and IMG.search(p): out[p].append(f"{name}|V{int(idx)+1}")
json.dump(out,open(sys.argv[2],"w"),indent=1)
print(len(out),"image files on timelines")
