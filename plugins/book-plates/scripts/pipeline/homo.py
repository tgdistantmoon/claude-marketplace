# homo.py TAG  -> reads corners_TAG.txt + focus.json, prints visible region and focus band in each SO's coords
import sys,json,numpy as np
t=sys.argv[1]
F=json.load(open('focus.json'))
import os
MO=json.load(open('motion.json')) if os.path.exists('motion.json') else {}
fr=[(k,v) for k,v in F.items() if k.startswith(t+'_')]
def H(src,dst):
    A=[]
    for (x,y),(u,v) in zip(src,dst):
        A.append([x,y,1,0,0,0,-u*x,-u*y,-u]);A.append([0,0,0,x,y,1,-v*x,-v*y,-v])
    _,_,V=np.linalg.svd(np.array(A,float));h=V[-1].reshape(3,3);return h/h[2,2]
def ap(h,x,y):
    p=h@[x,y,1];return p[0]/p[2],p[1]/p[2]
for line in open('corners_%s.txt'%t).read().strip().split('\n'):
    name,w,hh,c=line.split('|');w=int(w);hh=int(hh);c=list(map(int,c.split(',')))
    main=[(c[0],c[1]),(c[2],c[3]),(c[4],c[5]),(c[6],c[7])]
    so=[(0,0),(w,0),(w,hh),(0,hh)]
    m2s=H(main,so)
    def f2m(X,Y,k):  # frame px (3840x2160 timeline) -> 8K nest/main px, using the clip's Motion (default 100% centred)
        s,px,py=MO.get(k,[1,.5,.5]); return 3840+(X-px*3840)/s, 2160+(Y-py*2160)/s
    k0=fr[0][0] if fr else ''
    vis=[ap(m2s,*f2m(x,y,k0)) for x,y in [(0,0),(3840,0),(3840,2160),(0,2160)]]
    print(name,'SO %dx%d'%(w,hh),'main corners',main)
    print('  visible frame -> SO: TL(%.0f,%.0f) TR(%.0f,%.0f) BR(%.0f,%.0f) BL(%.0f,%.0f)'%tuple(np.array(vis).ravel()))
    for k,f in fr:
        print('  [%s] motion %s'%(k,MO.get(k,'100% centred (assumed)')))
        for X in (0,1920,3840):
            a=ap(m2s,*f2m(X,f['y0'],k));b=ap(m2s,*f2m(X,f['peak'],k));e=ap(m2s,*f2m(X,f['y1'],k))
            print('  focus at frame x=%d: SO x %.0f  y %.0f / peak %.0f / %.0f'%(X,b[0],a[1],b[1],e[1]))
