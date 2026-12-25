# Paints the light into a body: how much sky each point sees, and whether it sits in a crease or on an edge. Kept on the model as _SHADE (one byte each) and used by skinMaterial in body.ts.
# python3 tools/sculpt/shade.py            every model        python3 tools/sculpt/shade.py Zeus Mars        only these
# Run it again after anything that writes a model (wear.py, fixsoft.py, fixtex.py). Needs rast.so: gcc -O3 -shared -fPIC rast.c -o rast.so -lm
import sys,json,struct,glob,os,numpy as np
from glbio import load,acc
from r3d import rast,vnorm
DIR=os.path.dirname(os.path.abspath(__file__))+'/../../client/public/models/'
def weld(p):
    _,i=np.unique(np.round(p/np.ptp(p,axis=0).max()*20000).astype(np.int64),axis=0,return_inverse=True);return i.ravel()
def sky(p,n,f,dirs=160,size=640):
    c=(p.max(0)+p.min(0))/2;r=np.linalg.norm(p-c,axis=1).max();k=size*.49/r;see=np.zeros(len(p));tot=np.zeros(len(p))
    for i in range(dirs):
        y=1-2*(i+.5)/dirs;a=i*2.399963;s=np.sqrt(1-y*y);d=np.array([np.cos(a)*s,y,np.sin(a)*s]);u=np.cross(d,[0,0,1] if abs(d[2])<.9 else [1,0,0]);u/=np.linalg.norm(u);v=np.cross(d,u);w=n@d
        w=np.clip(w,0,1);q=(p-c);P=np.c_[q@u*k+size/2,q@v*k+size/2,q@d*k];z,_,_=rast(P,f,size,size);o=P+np.c_[n@u,n@v,n@d]*2.2
        X=np.clip(o[:,0].astype(int),0,size-1);Y=np.clip(o[:,1].astype(int),0,size-1);w=w*(1+.5*d[1]);see+=w*(o[:,2]>z[Y,X]-1.2);tot+=w
    return see/np.maximum(tot,1e-6)
def spread(x,e,n,times):
    for _ in range(times):
        s=np.bincount(e[:,0],x[e[:,1]],n)+np.bincount(e[:,1],x[e[:,0]],n);c=np.bincount(e[:,0],minlength=n)+np.bincount(e[:,1],minlength=n);x=.5*x+.5*s/np.maximum(c,1)
    return x
def shade(p,f):
    w=weld(p);n=w.max()+1;q=np.zeros((n,3));q[w]=p;g=w[f];g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2])];N=vnorm(q,g)
    e=np.unique(np.sort(np.r_[g[:,:2],g[:,1:],g[:,::2]],axis=1),axis=0);see=spread(sky(q,N,g),e,n,1)
    d=q[e[:,1]]-q[e[:,0]];l=np.linalg.norm(d,axis=1)+1e-9;b=((N[e[:,1]]-N[e[:,0]])*d).sum(1)/l # above 0: an edge, below: a crease
    c=(np.bincount(e[:,0],b,n)+np.bincount(e[:,1],b,n))/np.maximum(np.bincount(e[:,0],minlength=n)+np.bincount(e[:,1],minlength=n),1);c=spread(c,e,n,1)+.8*spread(c,e,n,5);c/=np.percentile(np.abs(c),92)
    return see[w],np.clip(c*.5+.5,0,1)[w]
def write(path):
    j,B=load(path);B=bytes(B[:j['buffers'][0]['byteLength']])
    if any('_SHADE' in q['attributes'] for m in j['meshes'] for q in m['primitives']): # replace the old numbers where they lie
        old=True
    else: old=False
    B=bytearray(B)
    for m in j['meshes']:
        for q in m['primitives']:
            p=acc(j,B,q['attributes']['POSITION']).astype(float);f=acc(j,B,q['indices']).reshape(-1,3).astype(int);a,c=shade(p,f);D=np.zeros((len(p),4),np.uint8);D[:,0]=a*255+.5;D[:,1]=c*255+.5
            if '_SHADE' in q['attributes']: v=j['bufferViews'][j['accessors'][q['attributes']['_SHADE']]['bufferView']];B[v['byteOffset']:v['byteOffset']+v['byteLength']]=D.tobytes();continue
            B+=b'\0'*(-len(B)%4);j['bufferViews'].append({'buffer':0,'byteOffset':len(B),'byteLength':D.nbytes,'target':34962});B+=D.tobytes();j['accessors'].append({'bufferView':len(j['bufferViews'])-1,'componentType':5121,'normalized':True,'count':len(p),'type':'VEC4'});q['attributes']['_SHADE']=len(j['accessors'])-1
    j['buffers'][0]['byteLength']=len(B);J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4);B+=b'\0'*(-len(B)%4)
    open(path,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(J)+len(B))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(B),b'BIN\0')+B);print(os.path.basename(path),len(p),'sky',np.round(np.percentile(a,[5,50,95]),2),flush=True)
if __name__=='__main__':
    for n in sys.argv[1:] or [os.path.basename(x)[:-4] for x in sorted(glob.glob(DIR+'*.glb')) if 'signature' not in x]: write(DIR+n+'.glb')
