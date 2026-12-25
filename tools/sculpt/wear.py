"""Puts a god's skeleton into a new sculpt made from the same drawings: joints are moved to where the new body has them, and how the skin follows them is carried over from the old one.
python3 wear.py God old.glb new.glb out.glb"""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from glbio import *
from scipy.spatial import cKDTree;from scipy.sparse import coo_matrix;from scipy.spatial.transform import Rotation as Ro
G,old,new,out=sys.argv[1:5];un=lambda v:v/(np.linalg.norm(v)+1e-9);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
j,B,A,f0=mesh(old);nm,J0=joints(j,B);ix={n:i for i,n in enumerate(nm)};P0=A['POSITION'];W0=np.zeros((len(P0),len(nm)));np.add.at(W0,(np.arange(len(P0))[:,None],A['JOINTS_0'].astype(int)),A['WEIGHTS_0'])
nj,nB,C,f=mesh(new);P=C['POSITION'].astype(float);P*=(np.ptp(P0[:,1]) if G!='Mars' else 1.)/np.ptp(P[:,1]);P[:,1]-=P[:,1].min()
at=lambda n:J0[ix[n]].copy();up={}
for x in j['nodes']:
    for c in x.get('children',[]): up[j['nodes'][c]['name']]=x['name']
def mid(q,r=.022,V=None):
    V=P if V is None else V;k=np.hypot(V[:,0]-q[0],V[:,1]-q[1])<r;z=np.sort(V[k,2]);return np.nan if len(z)<4 else (z[:3].mean()+z[-3:].mean())/2
# how deep the body stands: the shins say it, cloth and hair do not reach them
dz=np.mean([at(s+'_Calf')[2]*.5+at(s+'_Foot')[2]*.5-mid(at(s+'_Foot')+[0,.05,0],.03) for s in'LR']);trunk={'Poseidon':.0,'Sekhmet':.0,'Janus':.0,'Mars':.0}[G]
P[:,2]+=dz;J=J0.copy();print(G,'depth',round(dz,3))
for s in'LR':
    for n in('Upperarm','Forearm','Hand','Calf','Foot'):
        m=mid(at(f'{s}_{n}'),.02);print(s,n,J0[ix[f'{s}_{n}']].round(3),round(m,3))
        if n in('Forearm','Hand','Foot'): J[ix[f'{s}_{n}'],2]=m
        elif n=='Calf': J[ix[f'{s}_{n}'],2]=np.clip(m,-.02,.04)
    J[ix[s+'_ToeBase'],2]=J[ix[s+'_Foot'],2]+at(s+'_ToeBase')[2]-at(s+'_Foot')[2]
    # the hand: the old one, laid into the new one as a whole
    fin=[i for i,n in enumerate(nm) if n[0]==s and n[-1] in'123' and 'Wing' not in n];hv=W0[:,fin+[ix[s+'_Hand']]].sum(1)>.6;H=P0[hv];w0=at(s+'_Hand');w1=J[ix[s+'_Hand']];fd=un(w1-J[ix[s+'_Forearm']])
    sx=1 if s=='L' else -1;N=P[(P[:,0]*sx>abs(w1[0])-.03)&(P[:,1]<w1[1]+.05)&(P[:,1]>w1[1]-.2)&(P[:,2]>w1[2]-.03)&(((P-w1)@fd)>.0)&(np.linalg.norm(P-w1,axis=1)<.22)];t=cKDTree(N)
    best=None
    for tilt in(0,20,40,60):
        R=Ro.from_euler('x',-tilt,degrees=True).as_matrix();sc=1.;T=w1-R@w0
        for it in range(40):
            q=sc*H@R.T+T;d,i=t.query(q);k=d<np.quantile(d,.85);a,b=H[k],N[i[k]];ca,cb=a.mean(0),b.mean(0);U,D,Vt=np.linalg.svd((b-cb).T@(a-ca));S=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]);R=U@S@Vt;sc=np.clip((D*np.diag(S)).sum()/((a-ca)**2).sum(),.75,1.15);T=cb-sc*R@ca
        e=np.quantile(d,.7)+np.quantile(cKDTree(q).query(N)[0],.7)
        if best is None or e<best[0]: best=(e,R,sc,T,tilt)
    e,R,sc,T,tl=best;print(s,'hand err',round(e,4),'size',round(sc,2),'tilt',tl,'turn',np.round(Ro.from_matrix(R).as_rotvec(degrees=True)))
    for i in fin: J[i]=sc*R@J0[i]+T
    J[ix[s+'_Hand']]=.5*J[ix[s+'_Hand']]+.5*(sc*R@w0+T)
    globals()['H'+s]=(sc*R,T)
for n in('Hip','BoneRoot','Pelvis'): 
    if n in ix: J[ix[n],2]=J0[ix[n],2]
# the old body bent into the new one's stance
kid={'Upperarm':'Forearm','Forearm':'Hand','Thigh':'Calf','Calf':'Foot','Foot':'ToeBase'};Q=np.zeros_like(P0,dtype=float)
for i,n in enumerate(nm):
    w=W0[:,i:i+1]
    if not w.any(): continue
    b=n[2:] if n[1]=='_' else ''
    if n[-1] in'123' and b or b=='Hand': M,T=globals()['H'+n[0]];q=P0@M.T+T
    elif b in kid: c=ix[n[:2]+kid[b]];R=Ro.align_vectors([un(J[c]-J[i])],[un(J0[c]-J0[i])])[0].as_matrix();q=(P0-J0[i])@R.T+J[i]
    else: q=P0+(J[i]-J0[i])
    Q+=w*q
def normals(p,f): c=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);o=np.zeros_like(p);[np.add.at(o,f[:,k],c) for k in range(3)];return o/(np.linalg.norm(o,axis=1,keepdims=True)+1e-12)
key=np.round(P*2e4).astype(np.int64);_,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();V=P[first];F=inv[f];NV=normals(V,F);NQ=normals(Q,f0)
d,i=cKDTree(Q).query(V,k=24);c=(NQ[i]*NV[:,None]).sum(-1);wt=np.exp(-(d/(d[:,:1]+.006))**2*1.5)*(.05+np.clip(c+.2,0,1));wt/=wt.sum(1,keepdims=True)
W=np.einsum('nk,nkj->nj',wt,W0[i]);ex={k:(wt*A[k][:,0][i]).sum(1) for k in('_SOFT','_SWAY','_INK') if k in A}
e=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);L=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr();L.data[:]=1;dg=np.maximum(np.asarray(L.sum(1)).ravel(),1)
im=img(nj,nB);tx=np.asarray(im)/255.;uv=C['TEXCOORD_0'][first]%1;col=tx[(uv[:,1]*(tx.shape[0]-1)).astype(int),(uv[:,0]*(tx.shape[1]-1)).astype(int)]
if G=='Mars': # the cape is new: it hangs from both shoulders, follows the back above and the hips below, and gives way to the legs a little
    r,g_,b=col.T;red=((r>.3)&(g_<r*.45)&(b<r*.55))|((r>.55)&(g_>.4)&(b<g_*.75));y=V[:,1];n_=lambda q:ix[q];far=cKDTree(Q[W0[:,[i for i,n in enumerate(nm) if n[1:] in('_Upperarm','_Forearm','_Hand')]].sum(1)>.5]).query(V)[0]
    cape=(red&(V[:,2]<-.028+.25*np.maximum(0,.5-y)*0)&(y<.845)&(y>.1)&(np.linalg.norm(V-J[ix['Head']],axis=1)>.1)).astype(float)
    a_=np.asarray(im).astype(float);q_=(a_[...,0]>28)&(a_[...,1]<a_[...,0]*.5)&(a_[...,2]<a_[...,0]*.62)&(a_[...,0]<150);a_[q_]*=np.clip(165/a_[q_][:,:1],1,2.6);im=Image.fromarray(np.clip(a_,0,255).astype(np.uint8)) # the lining is painted so dark that it reads as a hole
    for _ in range(6): cape=np.maximum(cape*.0,(L@cape)/dg*.5+cape*.5)
    cape=ss(.35,.65,cape)[:,None];t=np.zeros_like(W);up_=ss(.60,.80,y);mid_=ss(.42,.60,y)*(1-up_);low=1-up_-mid_;dn=ss(.5,.2,y);sd=ss(-.08,.08,V[:,0])
    t[:,n_('Spine02')]=up_;t[:,n_('Spine01')]=mid_;t[:,n_('Pelvis')]=low*(1-.45*dn);t[:,n_('L_Thigh')]=low*.45*dn*sd;t[:,n_('R_Thigh')]=low*.45*dn*(1-sd)
    W=W*(1-cape)+t*cape;c_=cape[:,0];ex['_SOFT']=ex['_SOFT']*(1-c_)+c_*.9*ss(.78,.3,y);ex['_SWAY']=ex['_SWAY']*(1-c_)+c_*.3*ss(.7,.2,y);print('cape',int(c_.sum()),'of',len(V))
# cloth that only hangs beside an arm is near it through the air but far from it along the skin: it stays with the body, or it stretches after the hand like a bat's wing
from scipy.sparse.csgraph import dijkstra
ln=np.linalg.norm(V[e[:,0]]-V[e[:,1]],axis=1)+1e-9;GE=coo_matrix((np.r_[ln,ln],(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(V),)*2).tocsr();GE.data=np.minimum(GE.data,1.)
trunk_=[n for n in('Pelvis','Waist','Spine01','Spine02') if n in ix]
def strip():
    global W
    for s in'LR':
        el,wr=J[ix[s+'_Forearm']],J[ix[s+'_Hand']];ax=el+(wr-el)*.75;src=np.where(np.linalg.norm(V-ax,axis=1)<.045)[0];g=dijkstra(GE,indices=src,min_only=True);u=np.clip((V-el)@(wr-el)/((wr-el)@(wr-el)),0,1);away=np.linalg.norm(V-el-u[:,None]*(wr-el),axis=1)
        fore=[i for i,n in enumerate(nm) if n[0]==s and n[1:2]=='_' and (n[2:] in('Forearm','Hand','Elbow') or n[-1] in'123') and 'Wing' not in n];hand=np.linalg.norm(V[:,None]-J[None,fore],axis=2).min(1)
        extra=g-1.35*np.linalg.norm(V-ax,axis=1);keep=(1-ss(.05,.09,extra))*(1-ss(.055,.08,np.minimum(away,hand)));keep[~np.isfinite(g)]=1.*(np.minimum(away,hand)<.05)[~np.isfinite(g)]
        palm=.5*wr+.5*J[ix[s+'_Mid1']];g2=dijkstra(GE,indices=np.where(np.linalg.norm(V-palm,axis=1)<.04)[0],min_only=True);past=ss(.8,1.,((V-el)@(wr-el))/((wr-el)@(wr-el)));isf=np.where(np.isfinite(g2),1-ss(.2,.26,g2),hand<.03);keep=keep*(1-past)+isf*past # past the wrist: a finger is a short walk from the palm, cloth is the whole way round by the shoulder
        lost=W[:,fore].sum(1)*(1-keep);W[:,fore]*=keep[:,None];ys=np.array([J[ix[n],1] for n in trunk_]);near=np.exp(-((V[:,1:2]-ys)/.05)**2)+1e-9;near/=near.sum(1,keepdims=True)
        up_a=W[:,ix[s+'_Upperarm']].copy();ka=ss(.02,.05,np.abs(V[:,0])-abs(J[ix[s+'_Upperarm'],0])+.03) # what the forearm lets go of goes to the upper arm only where the arm is
        isarm=(1-ss(.10,.16,g-np.linalg.norm(V-ax,axis=1)))*ka;W[:,ix[s+'_Upperarm']]+=lost*isarm;[W.__setitem__((slice(None),ix[n]),W[:,ix[n]]+lost*(1-isarm)*near[:,k]) for k,n in enumerate(trunk_)]
        print(s,'let go of',int((lost>.3).sum()))
strip()
for _ in range(5): W=.5*W+.5*(L@W)/dg[:,None]
for k in ex:
    for _ in range(3): ex[k]=.5*ex[k]+.5*(L@ex[k])/dg
o=np.argsort(-W,1)[:,:4];w4=np.take_along_axis(W,o,1);w4/=w4.sum(1,keepdims=True)
# --- write: the old file's skeleton and Idle, the new skin
im.save(bio:=io.BytesIO(),'WEBP',quality=88,method=5);blob=bytearray();bv=[];ac=[]
def add(a,typ,ct,tg=None,mm=False):
    while len(blob)%4: blob.append(0)
    v={'buffer':0,'byteOffset':len(blob),'byteLength':a.nbytes}; 
    if tg: v['target']=tg
    bv.append(v);blob.extend(a.tobytes());x={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':typ}
    if mm: x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
    ac.append(x);return len(ac)-1
fl=np.float32;at_={'POSITION':add(P.astype(fl),'VEC3',5126,34962,True),'NORMAL':add(normals(V,F)[inv].astype(fl),'VEC3',5126,34962),'TEXCOORD_0':add(C['TEXCOORD_0'].astype(fl),'VEC2',5126,34962),'JOINTS_0':add(o[inv].astype(np.uint8),'VEC4',5121,34962),'WEIGHTS_0':add(w4[inv].astype(fl),'VEC4',5126,34962)}
for k in ex: at_[k]=add(ex[k][inv].astype(fl)[:,None],'SCALAR',5126,34962)
fi=add(f.astype(np.uint16 if len(P)<65536 else np.uint32).reshape(-1,1),'SCALAR',5123 if len(P)<65536 else 5125,34963)
M=np.tile(np.eye(4,dtype=fl),(len(nm),1,1));M[:,:3,3]=-J;ibm=add(M.transpose(0,2,1).reshape(-1,16),'MAT4',5126)
pos={n:J[i] for i,n in enumerate(nm)}
for x in j['nodes']:
    if x.get('name') in pos: p=up.get(x['name']);x['translation']=(pos[x['name']]-(pos[p] if p in pos else 0)).tolist()
for a in j['animations']:
    for s_ in a['samplers']:
        for k in('input','output'):
            q=j['accessors'][s_[k]];s_[k]=add(acc(j,B,s_[k]).astype(fl),q['type'],5126,None,k=='input')
    for c in a['channels']:
        if c['target']['path']=='translation': print('moves',j['nodes'][c['target']['node']]['name'])
while len(blob)%4: blob.append(0)
bv.append({'buffer':0,'byteOffset':len(blob),'byteLength':len(bio.getvalue())});blob.extend(bio.getvalue());j['images']=[{'mimeType':'image/webp','bufferView':len(bv)-1}];j['skins'][0]['inverseBindMatrices']=ibm
q=j['meshes'][0]['primitives'][0];q['attributes']=at_;q['indices']=fi
while len(blob)%4: blob.append(0)
j['accessors']=ac;j['bufferViews']=bv;j['buffers']=[{'byteLength':len(blob)}];t=json.dumps(j,separators=(',',':')).encode();t+=b' '*(-len(t)%4);open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(t)+len(blob))+struct.pack('<I4s',len(t),b'JSON')+t+struct.pack('<I4s',len(blob),b'BIN\0')+bytes(blob));print(out,len(f),os.path.getsize(out))
