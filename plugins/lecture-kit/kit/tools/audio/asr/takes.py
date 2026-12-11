import wave,math,json,sys
W="/Volumes/TARS/00_Projects/Hillsdale/Online Courses/HOC_MON01 (Montisque)/00_ASSETS/SOUND/HOC_MON01/Edited/LECTURE 1_T1_Final.wav"
w=wave.open(W);sr=w.getframerate();ch=w.getnchannels();sw=w.getsampwidth()
FPS=24000/1001
def t(f): return 15.3487+(f-56)/FPS
def db(f):
    w.setpos(int(t(f)*sr)); b=w.readframes(int(sr/FPS)); n=len(b)//(sw*ch); acc=0
    for i in range(0,n,8):
        o=i*sw*ch; v=int.from_bytes(b[o:o+sw],"little",signed=True); acc+=v*v
    return 20*math.log10(math.sqrt(acc/max(1,n//8))/(2**(8*sw-1))+1e-9)
# (label, start, latest end)
T=[("INTRO 1 - opening, false start (flub ~5823)",3120,5830),
("INTRO 1b - opening pickup from Aristotle",6040,7000),
("INTRO 2 - opening, false start",7590,8560),
("INTRO 3 - opening as used in rough cut (runs into lecture)",8583,18154),
("INTRO 4 - series overview, false starts",90000,91300),
("INTRO 5 - series overview (three episodes)",91690,94360),
("INTRO 6 - full opening redo (Plato/Aristotle/Montesquieu)",95220,97660),
("INTRO 7 - Montesquieu + series overview, ends on name",98375,101225),
("INTRO 8 - name take 1 (used in rough cut)",101226,101600),
("INTRO 9 - name take 2",101605,102070),
("INTRO 10 - name take 3",102070,102740),
("INTRO 11 - cold open 'why do republics fail' (used in rough cut)",103040,103900),
("INTRO 12 - cold open 'why do republics fail' take 2",103975,105737),
("OUTRO 1 - as used in rough cut",79643,80743),
("OUTRO 2 - alternate ('join me in our next episode')",80945,83080)]
out=[]
for lab,s,e in T:
    if "rough cut" in lab and "INTRO 3" in lab or lab.startswith("OUTRO 1"): out.append((lab,s,e)); continue
    last=s
    for f in range(s,e,2):
        if db(f)>-40: last=f
    out.append((lab,s,min(e,last+18)))
for o in out: print(o)
json.dump(out,open(sys.argv[1],"w"))
