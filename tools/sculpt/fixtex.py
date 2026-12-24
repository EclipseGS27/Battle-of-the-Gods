import sys; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from retouch import *
def soft(m,A,B,r=2.0):
    k=cv2.GaussianBlur(m.astype(np.float32),(0,0),r)[...,None]; k=np.maximum(k,m[...,None]); return np.clip(A*(1-k)+B*k,0,255).astype(np.uint8)
j,b,im,A,X,lab=lay('Janus'); L=A.mean(2); x,y,z=X[...,0],X[...,1],X[...,2]; m=np.zeros(L.shape,bool)
for y0 in np.arange(.25,.35,.01):
    s=(abs(y-y0)<.012)&(x>0)&(x<.2); w=s&(A.min(2)>170); cx,cz=np.median(x[w]),np.median(z[w]); k=(y0-.25)/.09; cx=.082-.027*k; cz=-.004+.012*k; r=.056; q=s&(abs(y-y0)<=.0051)&(np.hypot(x-cx,z-cz)<r*1.25)&(L<175); m|=q; print(round(y0,2),round(cx,3),round(cz,3),round(r,3),int(q.sum()),end=' | ')
t=np.clip(L/160,0,1)[...,None]; B=np.array([196,186,204])*(1-t)+np.array([244,238,228])*t; save('Janus',j,b,im,soft(m,A,B))
j,b,im,A,X,lab=lay('Poseidon'); A=A.astype(float); L=A.mean(2); x,y,z=X[...,0],X[...,1],X[...,2]; R,G,Bl=A[...,0],A[...,1],A[...,2]
pale=(L>125)&(Bl>95)&(R-Bl<125); zone=((x>.10)&(y>.705)&(y<.9))|((x<-.10)&(y>.79)&(y<.9))|((z<-.03)&(y>.74)&(y<.99)); m=pale&zone; m=cv2.dilate(m.astype(np.uint8),np.ones((3,3)))>0; print('\nPos',int(m.sum()))
t=np.clip((L-60)/170,0,1)[...,None]; B=np.array([74,42,36])*(1-t)+np.array([128,78,62])*t; save('Poseidon',j,b,im,soft(m,A,B,1.5))
