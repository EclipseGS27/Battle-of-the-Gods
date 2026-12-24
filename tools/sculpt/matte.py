# cut each figure out of its flat grey backdrop -> RGBA, cropped to nothing (same canvas)
import sys,glob,os,numpy as np,cv2
from scipy import ndimage as N
src,out=sys.argv[1:3];os.makedirs(out,exist_ok=True)
for f in sys.argv[3:]:
    im=cv2.imread(f'{src}/{f}.png').astype(np.float32);h,w=im.shape[:2]
    b=np.concatenate([im[:8].reshape(-1,3),im[-8:].reshape(-1,3),im[:,:8].reshape(-1,3),im[:,-8:].reshape(-1,3)])
    # smooth backdrop: fit a plane to border colours
    yy,xx=np.mgrid[0:h,0:w];ed=np.zeros((h,w),bool);ed[:8]=ed[-8:]=1;ed[:,:8]=ed[:,-8:]=1
    A=np.c_[xx[ed]/w,yy[ed]/h,np.ones(ed.sum())];c,*_=np.linalg.lstsq(A,im[ed],rcond=None)
    bg=(np.stack([xx/w,yy/h,np.ones((h,w))],-1)@c)
    d=np.abs(cv2.GaussianBlur(im,(3,3),0)-bg).max(-1);cand=d<9
    lab,n=N.label(cand);edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    back=np.isin(lab,list(edge));sz=np.bincount(lab.ravel());
    holes=[]
    for i in np.where(sz>350)[0]:
        if i and i not in edge:
            m=lab==i
            if d[m].mean()<4: back|=m;holes.append(int(sz[i]))
    fg=~back;fg=N.binary_opening(fg,iterations=2);l,n=N.label(fg);s=np.bincount(l.ravel());s[0]=0;fg=np.isin(l,np.where(s>3000)[0])
    a=cv2.GaussianBlur((fg*255).astype(np.uint8),(3,3),0)
    ys,xs=np.where(fg);print(f,'bbox',xs.min(),ys.min(),xs.max(),ys.max(),'holes',holes)
    cv2.imwrite(f'{out}/{f}.png',np.dstack([im.astype(np.uint8),a]))
