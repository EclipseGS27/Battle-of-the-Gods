# weapons: every drawing is a clean side view, so its outline is swelled into a solid: shafts round, blades to an edge, shields flat. Paint is the drawing itself.
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from build import *;from skimage.measure import marching_cubes
# file: drawing, box in the drawing (0..1), turn (the top of the drawing must end up +y), length in god heights, grip (0..1 of the length from the top), triangles, thickest half depth as part of the length, how round
A={
'Zeus-weapon':('ZEUS-WEAPON',None,0,1.12,.5,6000,.013,1.),'Anubis-weapon':('ANUBIS-WEAPON',None,0,1.0,.42,9000,.024,1.),'Poseidon-weapon':('POSEIDON-WEAPON',None,0,1.15,.5,8000,.05,1.),
'Mars-weapon':('MARS-WEAPON-B',None,1,1.2,.5,6000,.014,1.),'Mars-shield':('MARS-WEAPON-A',None,0,.66,.5,6000,.026,.75),'Janus-weapon':('JANUS-WEAPON',None,1,1.1,.55,8000,.018,1.),
'Sekhmet-claw':('SEKHMET-WEAPON-A',(0,0,1,.5),1,.46,.62,7000,.12,1.),'Sekhmet-ring':('SEKHMET-WEAPON-B',None,0,.5,.98,9000,.028,1.)}
def make(n):
    f,box,tn,ln,grip,tris,cap,rd=A[n];im=cv2.imread(f'{S}cut/{f}.png',-1)
    if box: h,w=im.shape[:2];im=im[int(box[1]*h):int(box[3]*h),int(box[0]*w):int(box[2]*w)]
    if tn: im=np.rot90(im,-1).copy() if n not in('Sekhmet-claw',) else np.rot90(im,1).copy()
    a=im[...,3]>128;ys,xs=np.where(a);p=6;im=cv2.copyMakeBorder(im[ys.min():ys.max()+1,xs.min():xs.max()+1],p,p,p,p,cv2.BORDER_CONSTANT,value=(0,0,0,0));h,w=im.shape[:2];sc=640/h
    m=cv2.resize(im[...,3],(max(8,int(w*sc)),640),interpolation=cv2.INTER_AREA).astype(np.float32)/255;H_,W_=m.shape;up=2;M_=cv2.resize(m,(W_*up,H_*up),interpolation=cv2.INTER_CUBIC);ins=M_>.5
    d=cv2.distanceTransform(ins.astype(np.uint8),cv2.DIST_L2,5)/up;do=cv2.distanceTransform((~ins).astype(np.uint8),cv2.DIST_L2,5)/up
    ridge=ins&(d>=nd.maximum_filter(d,3)-1e-3);py_,px_=np.where(ridge);o=np.argsort(d[ridge]);R_=np.zeros_like(d);r_=d[ridge]
    for i in o: cv2.circle(R_,(int(px_[i]),int(py_[i])),int(np.ceil(r_[i]*up))+2,float(r_[i]),-1)
    wt=(R_>0).astype(np.float32);R_=cv2.GaussianBlur(R_,(0,0),5*up)/(cv2.GaussianBlur(wt,(0,0),5*up)+1e-6);R_=np.maximum(R_,d+.01)
    cp=cap*640;z=np.sqrt(np.maximum(0,R_**2-(R_-d)**2))*rd;z=cp*np.tanh(z/cp);lum=cv2.resize(cv2.cvtColor(im[...,:3],cv2.COLOR_BGR2GRAY),(W_*up,H_*up)).astype(np.float32)/255
    z=cv2.GaussianBlur(np.where(ins,z,0),(0,0),1.2);z=z[::up,::up];sd=(d-do)[::up,::up];D=int(cp*1.05)+4;k=np.arange(-D,D+1)[None,None]
    F=np.minimum(z[...,None]-np.abs(k),sd[...,None]*1.);v,f_,_,_=marching_cubes(F.astype(np.float32),0.,gradient_direction='descent')
    v,f_=parts(v.astype(np.float32),f_.astype(np.int32),.002);v,f_=fs.simplify(v,f_,target_count=tris);uv=np.c_[(v[:,1]+.5)/W_,(v[:,0]+.5)/H_]
    P=np.c_[v[:,1]-W_/2,H_*grip-v[:,0],v[:,2]-D]/(H_-2*p*sc)*ln;P=P.astype(np.float32);P[:,0]-=(P[:,0].max()+P[:,0].min())/2
    if n in('Zeus-weapon','Poseidon-weapon','Anubis-weapon','Mars-weapon','Janus-weapon'): # the shaft, not the middle of the picture, goes through the hand
        s_=np.abs(P[:,1])<.05;P[:,0]-=np.median(P[s_,0])
    vol=np.einsum('ij,ij->i',P[f_[:,0]],np.cross(P[f_[:,1]],P[f_[:,2]])).sum()
    if vol<0: f_=f_[:,::-1]
    # colour bled past the edge
    al=im[...,3]>200;rim=cv2.distanceTransform(al.astype(np.uint8),cv2.DIST_L2,5);ink=nd.binary_dilation(im[...,:3].max(-1)<48,iterations=2);_,(iy,ix)=nd.distance_transform_edt(~(al&(rim>2)&~(ink&(rim<max(im.shape)*.011+4))),return_indices=True);T=im[iy,ix,:3][...,::-1];t=Image.fromarray(T);q=1024/max(t.size);t=t.resize((max(1,int(t.width*q)),max(1,int(t.height*q))),Image.LANCZOS);o=io.BytesIO();t.save(o,'WEBP',quality=88,method=6)
    N_=vnorm(P,f_.astype(np.int32));buf=bytearray();bv=[]
    def add(b):
        while len(buf)%4: buf.append(0)
        bv.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(b)});buf.extend(b);return len(bv)-1
    I=f_.reshape(-1).astype(np.uint16);ac=[{'bufferView':add(P.tobytes()),'componentType':5126,'count':len(P),'type':'VEC3','min':P.min(0).tolist(),'max':P.max(0).tolist()},{'bufferView':add(N_.astype(np.float32).tobytes()),'componentType':5126,'count':len(P),'type':'VEC3'},{'bufferView':add(uv.astype(np.float32).tobytes()),'componentType':5126,'count':len(P),'type':'VEC2'},{'bufferView':add(I.tobytes()),'componentType':5123,'count':len(I),'type':'SCALAR'}];iv=add(o.getvalue())
    while len(buf)%4: buf.append(0)
    js={'asset':{'version':'2.0','generator':'Battle of the Gods'},'extensionsUsed':['EXT_texture_webp'],'extensionsRequired':['EXT_texture_webp'],'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':n,'mesh':0}],'meshes':[{'name':n,'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'TEXCOORD_0':2},'indices':3,'material':0}]}],'materials':[{'name':n,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.8}}],'textures':[{'sampler':0,'extensions':{'EXT_texture_webp':{'source':0}}}],'images':[{'mimeType':'image/webp','bufferView':iv}],'samplers':[{'magFilter':9729,'minFilter':9987}],'accessors':ac,'bufferViews':bv,'buffers':[{'byteLength':len(buf)}]}
    j=json.dumps(js,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(f'{S}gen/{n}.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+bytes(buf));log(n,len(f_),'triangles',len(buf)>>10,'KB')
    # look
    out=[];T=np.asarray(t).astype(float)
    for yaw in(0,50,90):
        c_,s_=np.cos(np.radians(yaw)),np.sin(np.radians(yaw));R3=np.array([[c_,0,-s_],[0,1,0],[s_,0,c_]]);q3=P@R3.T;n3=N_@R3.T;k_=300/ (P[:,1].max()-P[:,1].min()) if (P[:,1].max()-P[:,1].min())>0 else 1;q3=np.c_[q3[:,0]*k_+110,310-(q3[:,1]-P[:,1].min())*k_,q3[:,2]*k_].astype(np.float32);zz,i,b=rast(q3,f_.astype(np.int32),220,320);mm=i>=0;tt=f_[i[mm]];bb=np.c_[1-b[mm].sum(1),b[mm]][...,None];u=(uv[tt]*bb).sum(1);nn=(n3[tt]*bb).sum(1);g_=np.full((320,220,3),120.);g_[mm]=T[np.clip((u[:,1]*T.shape[0]).astype(int),0,T.shape[0]-1),np.clip((u[:,0]*T.shape[1]).astype(int),0,T.shape[1]-1)]*(.55+.45*np.clip(nn@[.4,.5,.75],0,1))[:,None];out.append(g_)
    return np.hstack(out)
if __name__=='__main__':
    im=[make(n) for n in (sys.argv[1:] or A)]
    while len(im)%4: im.append(im[-1]*0)
    Image.fromarray(np.vstack([np.hstack(im[i:i+4]) for i in range(0,len(im),4)]).astype(np.uint8)).save(f'{S}gen/arms.jpg',quality=90)
