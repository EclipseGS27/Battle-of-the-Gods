# retouch.py God : lays out the texture with the place on the body of every texel, then repaints by rule. Works on the finished GLB.
import json,struct,sys,io,numpy as np,cv2
from PIL import Image
M=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../client/public/models/')
def load(g):
    d=open(M+g+'.glb','rb').read(); n=struct.unpack('<I',d[12:16])[0]; return json.loads(d[20:20+n]),bytearray(d[28+n:])
def acc(j,b,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];T={5126:np.float32,5123:np.uint16,5125:np.uint32,5121:np.uint8,5122:np.int16,5120:np.int8}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or np.dtype(T).itemsize*c
    raw=np.frombuffer(bytes(b),np.uint8)[o:o+st*(a['count']-1)+np.dtype(T).itemsize*c]; ix=np.arange(a['count'])[:,None]*st+np.arange(np.dtype(T).itemsize*c); q=raw[ix].tobytes(); x=np.frombuffer(q,T).reshape(a['count'],c).astype(np.float64)
    if a.get('normalized'): x/=np.iinfo(T).max
    return x
def lay(g):
    j,b=load(g); assert 'extensionsRequired' not in j or 'EXT_meshopt_compression' not in j['extensionsRequired'],j['extensionsRequired']
    p=j['meshes'][0]['primitives'][0];P=acc(j,b,p['attributes']['POSITION']);U=acc(j,b,p['attributes']['TEXCOORD_0']);I=acc(j,b,p['indices']).astype(int).reshape(-1,3)
    im=j['images'][j['textures'][j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']].get('source',0)] if 'source' in j['textures'][0] else j['images'][0]
    v=j['bufferViews'][im['bufferView']];o=v.get('byteOffset',0);A=np.array(Image.open(io.BytesIO(bytes(b[o:o+v['byteLength']]))).convert('RGB'));H,W=A.shape[:2]
    lab=np.full((H,W),-1,np.int32); t=(U[I]*[W,H]); 
    for k,q in enumerate(np.round(t).astype(np.int32)): cv2.fillConvexPoly(lab,q,int(k)); cv2.polylines(lab,[q],True,int(k),2)
    C=P[I].mean(1); X=np.where(lab[...,None]>=0,C[np.maximum(lab,0)],99.); return j,b,im,A,X,lab
def save(g,j,b,im,A):
    f=io.BytesIO(); mt=im.get('mimeType','image/webp'); Image.fromarray(A).save(f,{'image/webp':'WEBP','image/jpeg':'JPEG','image/png':'PNG'}[mt],quality=90,**({'method':6} if 'webp' in mt else {})); new=f.getvalue(); k=im['bufferView']; out=bytearray()
    for i,v in enumerate(j['bufferViews']):
        o=v.get('byteOffset',0); c=new if i==k else bytes(b[o:o+v['byteLength']]); out+=b'\0'*(-len(out)%4); v['byteOffset']=len(out); v['byteLength']=len(c); out+=c
    out+=b'\0'*(-len(out)%4); j['buffers'][0]['byteLength']=len(out); h=json.dumps(j,separators=(',',':')).encode(); h+=b' '*(-len(h)%4)
    open(M+g+'.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(h)+len(out))+struct.pack('<II',len(h),0x4E4F534A)+h+struct.pack('<II',len(out),0x004E4942)+out)
if __name__=='__main__':
    for g in sys.argv[1:]:
        j,b,im,A,X,lab=lay(g); print(g,A.shape,im.get('mimeType'),j.get('extensionsRequired'),[ (round(X[lab>=0][:,i].min(),2),round(X[lab>=0][:,i].max(),2)) for i in range(3)],len(j['meshes']))
