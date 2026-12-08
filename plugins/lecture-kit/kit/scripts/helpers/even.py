import sys, itertools
sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__file__),'..','..','quotes'))
import plan_text as p
def even(text, n=None, width=p.MAX_CHARS):
    W=text.split(); n=n or len(p.balanced(text,width)); best=None
    for cuts in itertools.combinations(range(1,len(W)),n-1):
        b=(0,)+cuts+(len(W),); L=[" ".join(W[b[i]:b[i+1]]) for i in range(n)]
        if any(p.px(l)>width for l in L): continue
        if any(len(l.split())>1 and p.weak_end(l) for l in L[:-1]): continue
        if len(L[-1].split())<p.MIN_LAST_WORDS: continue
        w=[p.px(l) for l in L]; m=sum(w)/n
        cost=sum((x-m)**2 for x in w[:-1])
        if w[-1]>max(w[:-1]): cost+=(w[-1]-max(w[:-1]))**2*4
        if w[-1]<0.6*m: cost+=(0.6*m-w[-1])**2*4
        if best is None or cost<best[0]: best=(cost,L)
    return best[1]
if __name__=="__main__":
    import json
    for t in json.load(open(sys.argv[1])):
        txt=t["text"].replace("\n"," "); old=t["text"].split("\n"); new=even(txt,len(old))
        print(t["nest"],t["layer"]);
        for a in old: print("   OLD %5d  %s"%(p.px(a),a))
        for a in new: print("   NEW %5d  %s"%(p.px(a),a))
