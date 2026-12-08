# motion_from_dump.py dump.json -> motion.json {"NAME_START": [scale_fraction, posx, posy]} for every book-track clip (keys match pr_frames/focus.py)
import json,sys
d=json.load(open(sys.argv[1])); d=d.get('result',d); out={}
for c in d['book']:
    m=c.get('motion',{}); s=float(m.get('Scale',100))/100; p=m.get('Position',[0.5,0.5])
    out['%s_%d'%(c['name'],round(c['start']))]=[s,p[0],p[1]]
json.dump(out,open('motion.json','w'),indent=0); print(len(out),'clips;',sum(1 for v in out.values() if abs(v[0]-1)>1e-3 or abs(v[1]-.5)>1e-3 or abs(v[2]-.5)>1e-3),'not at 100% centred')
