import sys,glob,os,json
import numpy as np
from PIL import Image
from scipy import ndimage
res={}
for f in sorted(glob.glob('cut0/*.jpg')):
    a=np.asarray(Image.open(f).convert('L'),dtype=np.float32)
    H,W=a.shape
    lap=np.abs(ndimage.laplace(ndimage.gaussian_filter(a,0.8)))
    # ignore dark (background) pixels
    m=a>60
    rows=np.array([lap[y][m[y]].mean() if m[y].sum()>W*0.2 else 0 for y in range(H)])
    rs=ndimage.uniform_filter1d(rows,60)
    cols=np.array([lap[:,x][m[:,x]].mean() if m[:,x].sum()>H*0.2 else 0 for x in range(0,W,4)])
    cs=ndimage.uniform_filter1d(cols,30)
    mx=rs.max(); band=np.where(rs>=0.8*mx)[0]
    cb=np.where(cs>=0.8*cs.max())[0]*4
    k=os.path.basename(f)[:-4]
    res[k]=dict(peak=int(rs.argmax()),y0=int(band.min()),y1=int(band.max()),x0=int(cb.min()),x1=int(cb.max()),H=H,W=W)
    print(k, 'frame y band %d-%d peak %d | x band %d-%d (frame %dx%d)'%(band.min(),band.max(),rs.argmax(),cb.min(),cb.max(),W,H))
json.dump(res,open('focus.json','w'))
