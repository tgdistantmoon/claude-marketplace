# pts.py TAG LAYER x,y x,y ... -> main->SO for each point
import sys,numpy as np
t,ln=sys.argv[1],sys.argv[2]
def H(src,dst):
    A=[]
    for (x,y),(u,v) in zip(src,dst):
        A.append([x,y,1,0,0,0,-u*x,-u*y,-u]);A.append([0,0,0,x,y,1,-v*x,-v*y,-v])
    _,_,V=np.linalg.svd(np.array(A,float));h=V[-1].reshape(3,3);return h/h[2,2]
for line in open('corners_%s.txt'%t).read().strip().split('\n'):
    name,w,hh,c=line.split('|')
    if name!=ln: continue
    w=int(w);hh=int(hh);c=list(map(int,c.split(',')))
    main=[(c[0],c[1]),(c[2],c[3]),(c[4],c[5]),(c[6],c[7])];so=[(0,0),(w,0),(w,hh),(0,hh)]
    inv='-i' in sys.argv
    h=H(so,main) if inv else H(main,so)
    for p in sys.argv[3:]:
        if p=='-i': continue
        x,y=map(float,p.split(',')); q=h@[x,y,1]; print(p,'->',round(q[0]/q[2]),round(q[1]/q[2]))
