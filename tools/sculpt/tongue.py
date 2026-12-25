# Nyarlathotep's tongue: tapered to a long point that curls, and dark at the tip. Run once on the model (it was); then shade.py Nyarlathotep.
import json,struct,io,numpy as np
from PIL import Image,ImageFilter
from glbio import load,acc
from r3d import rast,vnorm
from shade import DIR
P=DIR+'Nyarlathotep.glb';j,B=load(P);B=bytearray(B[:j['buffers'][0]['byteLength']]);q=j['meshes'][0]['primitives'][0];A=q['attributes'];p=acc(j,B,A['POSITION']);n0=acc(j,B,A['NORMAL']);uv=acc(j,B,A['TEXCOORD_0']);f=acc(j,B,q['indices']).reshape(-1,3).astype(int)
# the tongue is everything joined to the highest point, down to the root in the mouth
_,w=np.unique(np.round(p*20000).astype(int),axis=0,return_inverse=True);w=w.ravel();y=p[:,1];top=y.max();cut=.80;keep=np.zeros(w.max()+1,bool);keep[w[y.argmax()]]=True;e=np.r_[f[:,:2],f[:,1:],f[:,::2]];e=e[(y[e]>cut).all(1)];e=w[e]
while True:
    m=keep.sum();keep[e[keep[e[:,0]],1]]=True;keep[e[keep[e[:,1]],0]]=True
    if keep.sum()==m: break
t=keep[w];print('tongue points',t.sum(),'box',p[t].min(0),p[t].max(0))
ys=np.linspace(cut,top,40);mid=np.array([p[t&(abs(y-s)<.012)].mean(0) for s in ys]);
for _ in range(6): mid[1:-1]=(mid[:-2]+2*mid[1:-1]+mid[2:])/4
u=np.clip((y[t]-cut)/(top-cut),0,1);C=np.c_[np.interp(y[t],ys,mid[:,0]),y[t],np.interp(y[t],ys,mid[:,2])];k=np.interp(u,[0,.25,.6,.85,1],[1,.92,.62,.34,.06]);new=C+(p[t]-C)*k[:,None]
new[:,1]+=.03*u**3;new[:,2]+=.075*np.sin(u*np.pi*1.15)*u;new[:,0]+=.03*np.sin(u*6.5)*u # it curls like a whip
p2=p.copy();p2[t]=new;N=np.zeros((w.max()+1,3));Q=np.zeros_like(N);Q[w]=p2;N=vnorm(Q,w[f]);n=n0.copy();n[t]=N[w][t]
for name,a in (('POSITION',p2),('NORMAL',n)):
    a=a.astype(np.float32);c=j['accessors'][A[name]];v=j['bufferViews'][c['bufferView']];o=v.get('byteOffset',0)+c.get('byteOffset',0);s=v.get('byteStride') or 12
    for i in np.flatnonzero(t): B[o+i*s:o+i*s+12]=a[i].tobytes()
    if name=='POSITION': c['min'],c['max']=a.min(0).tolist(),a.max(0).tolist()
# its colour: raw red at the root, near black at the tip
i=j['textures'][j['materials'][q['material']]['pbrMetallicRoughness']['baseColorTexture']['index']];i=i.get('source',i.get('extensions',{}).get('EXT_texture_webp',{}).get('source'));v=j['bufferViews'][j['images'][i]['bufferView']];o=v.get('byteOffset',0);im=Image.open(io.BytesIO(bytes(B[o:o+v['byteLength']]))).convert('RGB');S=im.width;U=np.zeros(len(p));U[t]=u;F=f[t[f].all(1)]
_,id_,bc=rast(np.c_[uv*S,np.zeros(len(p))],F,S,S);ok=id_>=0;T=F[id_[ok]];b=bc[ok];g=np.zeros((S,S));g[ok]=U[T[:,0]]*(1-b.sum(1))+U[T[:,1]]*b[:,0]+U[T[:,2]]*b[:,1];M=np.asarray(Image.fromarray((ok*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))).astype(bool);g=np.where(ok,g,np.asarray(Image.fromarray((g*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)))/255.)
a=np.asarray(im).astype(float);l=a.mean(2,keepdims=True)/170;s=np.clip(g*1.15,0,1)[...,None]**1.3;col=(np.array([176,28,58])*(1-s)+np.array([44,12,58])*s)*np.clip(l,.55,1.35);a=np.where(M[...,None],col,a);z=io.BytesIO();Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save(z,'WEBP',quality=90,method=6);z=z.getvalue()
B+=b'\0'*(-len(B)%4);j['bufferViews'].append({'buffer':0,'byteOffset':len(B),'byteLength':len(z)});B+=z;j['images'][i]['bufferView']=len(j['bufferViews'])-1
# leave the old picture out
B=bytes(B);R=bytearray();used=sorted({x['bufferView'] for x in j['accessors']}|{x['bufferView'] for x in j['images']});V=[]
for x in used: v=j['bufferViews'][x];R+=b'\0'*(-len(R)%4);o=v.get('byteOffset',0);v=dict(v,byteOffset=len(R));R+=B[o:o+v['byteLength']];V.append(v)
for x in j['accessors']+j['images']: x['bufferView']=used.index(x['bufferView'])
j['bufferViews']=V;R+=b'\0'*(-len(R)%4);j['buffers'][0]['byteLength']=len(R);J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4);open(P,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(J)+len(R))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(R),b'BIN\0')+R)
