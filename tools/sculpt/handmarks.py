# finds the five tips and four webs of each drawn hand on its outline. Hand order: thumb, index, middle, ring, little.
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import cv2,numpy as np;from marks import M;from scipy import ndimage as nd
S=__import__('os').environ['SCULPT']+'/';K=1024/600;GG=('ZEUS','ANUBIS','POSEIDON','MARS','JANUS','SEKHMET')
def find(g,view,s):
    """s: the god's own side. Returns pixel points in that drawing: tips[5], webs[4] and the palm's middle and wrist"""
    im=cv2.imread(f'{S}cut/{g}-{view}.png',-1);a=(im[...,3]>128).astype(np.uint8);F=cv2.imread(f'{S}cut/{g}-FRONT.png',-1)[...,3]>128
    kn,wr,ti=[np.array(M[g][n+s],float)*K for n in('kn','wr','ti')]
    if view=='BACK':
        yy=np.where(a.any(1))[0];xx=np.where(a.any(0))[0];fy=np.where(F.any(1))[0];fx=np.where(F.any(0))[0];k=(yy.max()-yy.min())/(fy.max()-fy.min())
        mp=lambda p:np.array([(xx.min()+xx.max())/2-(p[0]-(fx.min()+fx.max())/2)*k,yy.max()-(fy.max()-p[1])*k]);kn,wr,ti=map(mp,(kn,wr,ti))
    # the palm: the fattest place near the knuckles
    d=cv2.distanceTransform(a,cv2.DIST_L2,5);y,x=np.mgrid[:a.shape[0],:a.shape[1]];w=(np.hypot(x-kn[0],y-kn[1])<60)&(np.hypot(x-wr[0],y-wr[1])>38);i=np.argmax(np.where(w,d,0));pm=np.array([i%a.shape[1],i//a.shape[1]],float)
    c,_=cv2.findContours(a,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=max(c,key=len)[:,0].astype(float);r=np.hypot(*(c-pm).T);sr=nd.gaussian_filter1d(r,3,mode='wrap')
    dn=(pm-wr)/np.linalg.norm(pm-wr)
    ok=r<190;j=np.where((sr>=nd.maximum_filter1d(sr,31,mode='wrap'))&(sr>75)&(sr<185)&(((c-pm)@dn>-75)))[0];j=np.array([q for q in j if q==j[np.abs(j-q)<12][0]])
    ang=np.degrees(np.arctan2(dn[0]*(c[j]-pm)[:,1]-dn[1]*(c[j]-pm)[:,0],(c[j]-pm)@dn));j=j[np.abs(ang)<140];n=len(c)
    # thumb and four fingers follow one another along the outline: best run of five
    best=None
    j=np.sort(j)
    for q in range(len(j)):
        run=[j[(q+u)%len(j)] for u in range(5)]
        if len(set(run))<5: continue
        gap=[(run[u+1]-run[u])%n for u in range(4)]
        if max(gap)>420: continue
        v=[run[u]+np.argmin(sr[(np.arange(run[u],run[u]+gap[u]))%n]) for u in range(4)];dep=[min(sr[run[u]],sr[run[u+1]])-sr[v[u]%n] for u in range(4)]
        sc=sum(gap)-3*min(dep)
        if min(dep)>12 and (best is None or sc<best[0]): best=(sc,run,[x_%n for x_ in v])
    if best is None: return im,a,pm,wr,c[j],None
    T=c[best[1]];V=c[best[2]]
    # the thumb is the one with the widest gap beside it
    if np.linalg.norm(T[0]-T[1])<np.linalg.norm(T[4]-T[3]): T=T[::-1];V=V[::-1]
    return im,a,pm,wr,T,V
if __name__=='__main__':
    R=[]
    for g in GG:
        r=[]
        for v in('FRONT','BACK'):
            for s in'RL':
                im,a,pm,wr,T,V=find(g,v,s);k=im[...,3:]/255.;q=(im[...,:3]*k+150*(1-k)).astype(np.uint8).copy();cv2.circle(q,tuple(pm.astype(int)),4,(255,0,255),-1);cv2.circle(q,tuple(wr.astype(int)),4,(0,255,255),-1)
                for i,t in enumerate(T): cv2.circle(q,tuple(t.astype(int)),5,(0,0,255),-1);cv2.putText(q,str(i),tuple(t.astype(int)+[6,0]),0,.6,(0,0,255),2)
                if V is not None:
                    for t in V: cv2.circle(q,tuple(t.astype(int)),4,(0,255,0),-1)
                else: print(g,v,s,'not found',len(T))
                x,y=np.clip(pm.astype(int),150,[1024-150,1536-150]);r.append(q[y-150:y+150,x-150:x+150])
        R.append(np.hstack(r))
    cv2.imwrite(S+'gen/hands.jpg',np.vstack([np.hstack(R[i:i+2]) for i in(0,2,4)]))
