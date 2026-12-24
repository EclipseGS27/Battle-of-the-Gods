import numpy as np,ctypes,os
L=ctypes.CDLL(os.path.dirname(os.path.abspath(__file__))+'/rast.so');P=lambda a:a.ctypes.data_as(ctypes.c_void_p)
def rast(p,f,w,h):
    p=np.ascontiguousarray(p,np.float32);f=np.ascontiguousarray(f,np.int32);z=np.empty((h,w),np.float32);i=np.empty((h,w),np.int32);b=np.zeros((h,w,2),np.float32)
    L.rast(P(p),P(f),len(f),w,h,P(z),P(i),P(b));return z,i,b
def vnorm(v,f):
    a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);n=np.zeros_like(v)
    for k in range(3): 
        for c in range(3): n[:,c]+=np.bincount(f[:,k],a[:,c],len(v))
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def view(v,f,yaw,size,col=None,scale=.92,centre=None,pitch=0):
    # v: Y up, facing +Z. yaw 0 = front seen by camera on +Z
    a=np.radians(yaw);c,s=np.cos(a),np.sin(a);R=np.array([[c,0,-s],[0,1,0],[s,0,c]])
    b=np.radians(pitch);cb,sb=np.cos(b),np.sin(b);R=np.array([[1,0,0],[0,cb,-sb],[0,sb,cb]])@R
    q=v@R.T;n=vnorm(v,f)@R.T;H=size;W=int(size*.8);k=H*scale/ (v[:,1].max()-v[:,1].min());m=np.array([0,(v[:,1].max()+v[:,1].min())/2,0]) if centre is None else centre
    m=R@m;p=np.c_[(q[:,0]-m[0])*k+W/2,H/2-(q[:,1]-m[1])*k,q[:,2]*k]
    z,i,bc=rast(p,f,W,H);ok=i>=0;t=f[i[ok]];b=bc[ok];w=np.c_[1-b.sum(1),b]
    N=(n[t]*w[...,None]).sum(1);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    l=np.clip(N@np.array([.4,.6,.69]),0,1)*.75+.25
    out=np.full((H,W,3),235.);base=np.array([200.,200,205]) if col is None else (col[t]*w[...,None]).sum(1)
    out[ok]=base*(l[:,None] if col is None else (.6+.4*l[:,None]));return out.astype(np.uint8)
