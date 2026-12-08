import sys, itertools
sys.path.insert(0,__import__('os').path.join(__import__('os').path.dirname(__file__),'..','..','quotes'))
import plan_text as p
def taper(text, n, cap=2300, tol=40, k=3):
    W=text.split(); out=[]
    for cuts in itertools.combinations(range(1,len(W)),n-1):
        b=(0,)+cuts+(len(W),); L=[" ".join(W[b[i]:b[i+1]]) for i in range(n)]
        w=[p.px(l) for l in L]
        if max(w)>cap: continue
        if any(len(l.split())>1 and p.weak_end(l) for l in L[:-1]): continue
        if len(L[-1].split())<3: continue
        if any(w[i+1]>w[i]+tol for i in range(n-1)): continue   # each line no longer than the one above
        if w[-1]>min(w[:-1]): continue
        steps=[w[i]-w[i+1] for i in range(n-1)]
        cost=sum(s*s for s in steps) + (cap-w[0])*2   # gentle, even taper, top line near the cap
        out.append((cost,L,w))
    out.sort(key=lambda x:x[0]); return out[:k]
T={'17a':'…they had to be hardworking in order to replace what nature refused them; just, in order to live among the barbarian nations that were to make their prosperity;',
'17b':'moderate, in order for their government always to be tranquil; finally, of frugal mores, in order to live always by a commerce that they would the more surely preserve the less it was advantageous to them.',
'18a':'The liberty of commerce is not a faculty granted to traders to do what they want; this would instead be the servitude of commerce. That which hampers those who engage in commerce does not for all that hamper commerce.',
'18b':'It is in countries of liberty that the trader finds innumerable obstacles; the laws never thwart him less than in countries of servitude.',
'22a':'It would not be impossible for there to be in this nation people who had no religion and who would not, for all that, want to be obliged to change the one they would have if they had one,',
'22b':'for they would immediately feel that life and goods are no more theirs than their way of thinking, and that he who can rob them of the one can even more easily take away the other.'}
for key,t in T.items():
    for n in (3,4,5):
        r=taper(t,n)
        for c,L,w in r:
            print(key,n,int(c)); [print('    %5d %s'%(x,l)) for x,l in zip(w,L)]
