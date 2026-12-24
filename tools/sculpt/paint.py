# unwrap, paint from the four drawings, write the .glb (skeleton with the game's joint names, standing Idle made by hand)
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from build import *;import xatlas
from scipy.spatial.transform import Rotation as Ro
def remap(im,x,y,how): # OpenCV takes at most 32767 to a row
    n=len(x);h=-(-n//16384);px=lambda v:np.pad(v,(0,h*16384-n)).reshape(h,16384).astype(np.float32);r=cv2.remap(im,px(x),px(y),how);return r.reshape(h*16384,*r.shape[2:])[:n]
nd_ok=lambda c:c[:,2]-c[:,0]<30 # not gold (blue, green, red)
def coarse(fn,st=8): # a smooth offset field, worked out every few pixels
    gx,gy=np.meshgrid(np.arange(0,W+st,st),np.arange(0,H+st,st));o=fn(np.c_[gx.ravel(),gy.ravel()].astype(float)).reshape(*gx.shape,2).astype(np.float32)
    return lambda p:remap(o,p[:,0]/st,p[:,1]/st,cv2.INTER_LINEAR)
def bake(g,size=2048):
    d=np.load(f'{S}gen/{g}-hand.npz');c=G[g];P,f=d['P'],d['f'];px=d['px'];head=d['head'];hh,foot,cx=float(d['hh']),float(d['foot']),float(d['cx']);refs=json.loads(str(d['refs']))
    n=vnorm(P.astype(np.float32),f);e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);LL=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(P),)*2).tocsr();LL.data[:]=1;ns=n.copy()
    for i in range(8): ns=np.where((head|(i<3))[:,None],ns+LL@ns/np.asarray(LL.sum(1)).ravel()[:,None],ns);ns/=np.linalg.norm(ns,axis=1,keepdims=True)+1e-9
    at=xatlas.Atlas()
    fh=head[f].all(1);hnd=d['hand'];sc=np.where(head,c.get('headres',1.7),np.where((hnd==1)|(hnd==2),1.9,1.))[:,None]
    at.add_mesh((P*sc).astype(np.float32),f.astype(np.uint32),n.astype(np.float32));co=xatlas.ChartOptions();co.max_cost=4.;co.max_iterations=1;po=xatlas.PackOptions();po.resolution=size;po.padding=3;po.bilinear=True;po.create_image=False;at.generate(co,po)
    vm,F,uv=at[0];F=F.astype(np.int32);log('unwrapped',len(vm),'charts',at.chart_count,at.width,at.height)
    uvp=np.c_[uv*size,np.zeros(len(uv))].astype(np.float32);_,fi,bc=rast(uvp,F,size,size);on=fi>=0;t=F[fi[on]];b=bc[on];w=np.c_[1-b.sum(1),b][...,None]
    X=(P[vm][t]*w).sum(1);Nn=(n[vm][t]*w).sum(1);Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)+1e-9;Q=(px[vm][t]*w).sum(1);Hd=head[vm][t[:,0]];cl=d['cloth'][vm][t[:,0]];Hn=hnd[vm][t].max(1);Hn[(hnd[vm][t]==0).any(1)&(Hn>0)]=0;QF=(d['HF'][vm][t]*w).sum(1);QB=(d['HB'][vm][t]*w).sum(1)
    col=np.zeros((len(X),3));tot=np.zeros(len(X));up=np.c_[px[:,0],-px[:,1],px[:,2]] # y up pixels
    A=alpha(f'{g}-FRONT');inks=np.zeros(len(X));isH=np.zeros(len(X),bool)
    if 'hair' in c: isH=Hd&(~cv2_poly(c['face'],Q[:,:2])|((Q[:,2]<np.median(px[head,2])+c.get('facez',0))&(Q[:,1]<c.get('jaw',130)*K)))
    ruled=[q_(X) for q_,_ in c.get('rules',[])] # parts that may only take some colours: a tail is not a sash
    for view in ('FRONT','BACK','LEFT','RIGHT'):
        im=alpha(f'{g}-{view}').astype(np.float32);a=im[...,3];side=view in('LEFT','RIGHT')
        if view=='FRONT': pr=lambda p:np.c_[p[:,0],p[:,1],p[:,2]]
        elif view=='BACK':
            yy=np.where((a>128).any(1))[0];xx=np.where((a>128).any(0))[0];kk=(yy.max()+1-yy.min())/hh;fx=np.where((A[...,3]>128).any(0))[0];mid=(fx.min()+fx.max())/2;mb=(xx.min()+xx.max())/2
            pr=lambda p:np.c_[mb-(p[:,0]-mid)*kk,yy.max()+1-(foot-p[:,1])*kk,-p[:,2]]
        else:
            kk,sy,dx=refs[view];s=-1 if view=='LEFT' else 1;pr=lambda p:np.c_[s*p[:,2]*kk+dx,sy-(foot-p[:,1])*kk,-s*(p[:,0]-cx)]
        q=pr(px).astype(np.float32);z,i,_=rast(q,f,W,H);m=i>=0
        if view=='FRONT': ap=lambda p:np.zeros_like(p)
        elif view=='BACK': ap=coarse(warp_field(m,a))
        else: # the side drawings hold their arms differently: line up the head, and the legs below the hands
            yn=sy-(foot-c['neck']*K)*kk;yl=sy-(foot-c.get('legs',520)*K)*kk;zh,ih,_=rast(q,f[fh],W,H);ah=a.copy();ah[int(yn):]=0;mh=ih>=0;mh[int(yn):]=False
            f1=warp_field(mh,ah,(0,0,W,yn-8),reach=90);al=a.copy();al[:int(yl)]=0;ml=m.copy();ml[:int(yl)]=False;f2=warp_field(ml,al,(0,yl+8,W,H))
            f1,f2=coarse(f1),coarse(f2);ap=lambda p:np.where((p[:,1]<yn+20)[:,None],f1(p),f2(p))
        e=pr(Q);off=ap(e[:,:2]);x,y=e[:,0],e[:,1];xi=np.clip(x.astype(int),0,W-1);yi=np.clip(y.astype(int),0,H-1)
        zz=np.where(m,z,-1e5);hi=nd.maximum_filter(zz,5);step=(hi-nd.minimum_filter(np.where(m,z,1e5),5));seen=e[:,2]>zz[yi,xi]-5;edge=(hi[yi,xi]-e[:,2]>16)
        ax={'FRONT':Nn[:,2],'BACK':-Nn[:,2],'LEFT':Nn[:,0],'RIGHT':-Nn[:,0]}[view] # LEFT drawing shows the side at +x
        safe=cv2.distanceTransform((a>200).astype(np.uint8),cv2.DIST_L2,5)
        mx=(x+off[:,0]).astype(np.float32);my=(y+off[:,1]).astype(np.float32);inn=remap(safe,mx,my,cv2.INTER_LINEAR)
        sam=remap(im[...,:3],mx-.5,my-.5,cv2.INTER_CUBIC)
        w_=ss(.12,.55,ax)*seen*~edge*ss(3.,6.,inn)
        if side: w_*=np.where(Hd,c.get('sidehead',1.),(y>yl+15)*.8*(cl<c.get('sidecloth',.05)))*ss(.45,.8,ax)
        rgb=im[...,2::-1];ink=(im[...,:3].max(-1)<c.get('ink',58));nk=remap(cv2.GaussianBlur(ink.astype(np.float32),(0,0),1.5),mx,my,cv2.INTER_LINEAR)
        if 'hair' in c: # hair takes only hair colour
            hm=(c['hair'](rgb)&(a>200)).astype(np.uint8);hm=cv2.morphologyEx(cv2.morphologyEx(hm,cv2.MORPH_OPEN,np.ones((3,3))),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)));w_*=np.where(isH,remap(hm.astype(np.float32),mx,my,cv2.INTER_LINEAR)>.5,1.)
        for m_,(_,ok_) in zip(ruled,c.get('rules',[])): w_*=np.where(m_,remap(cv2.erode(ok_(rgb).astype(np.float32),np.ones((3,3))),mx,my,cv2.INTER_LINEAR)>.5,1.)
        for y0,y1,ok_ in c.get('legsonly',[]): # what hangs in front of the legs must not print on them
            w_*=np.where(~Hd&(cl<.5)&(Q[:,1]>y0*K)&(Q[:,1]<y1*K),remap(cv2.erode(ok_(rgb).astype(np.float32),np.ones((5,5))),mx,my,cv2.INTER_LINEAR)>.5,1.)
        inks+=nk*w_**3;w_=w_**3*(c.get('viewgain',{}).get(view,1.));col+=sam.reshape(-1,3)*w_[:,None];tot+=w_
    tot0=tot.copy();ok=tot>.02;col[ok]/=tot[ok,None];tot[ok]=1;log('painted directly',round(ok.mean(),3))
    # hands: palm from the front drawing, knuckles and nails from the back one, both read a little inside their ink outline
    hm_=(Hn==1)|(Hn==2)
    if hm_.any():
        def rd(view,q):
            im=alpha(f'{g}-{view}').astype(np.float32);ins=cv2.distanceTransform((im[...,3]>200).astype(np.uint8),cv2.DIST_L2,5)>c.get('handink',6);_,(iy,ix_)=nd.distance_transform_edt(~ins,return_indices=True);return remap(im[iy,ix_][...,:3],q[:,0]-.5,q[:,1]-.5,cv2.INTER_CUBIC).reshape(-1,3)
        kf=ss(-.3,.1,Nn[hm_][:,2])[:,None];col[hm_]=rd('FRONT',QF[hm_])*kf+rd('BACK',QB[hm_])*(1-kf);tot[hm_]=1;inks[hm_]=1
    col[Hn==3]=(26,22,24);tot[Hn==3]=1;inks[Hn==3]=1
    # unseen places take the paint of the nearest seen place that faces the same way
    st=np.array([1,2.2,1.6]);kind=Hd.astype(int)+isH
    for i,m_ in enumerate(ruled): kind[m_]=3+i
    ok=tot>.02;clean=(inks/np.maximum(tot0,1e-9)<.15)&(Hn==0) # and never from an ink line
    for hd in range(3+len(ruled)):
        a_=np.where(ok&(kind==hd)&clean)[0];b_=np.where(~ok&(kind==hd))[0]
        if hd==0 and 'lining' in c: # the inside of a coat and the trousers are never the colour of the trim
            y0,y1=c['lining'];in_=(Q[b_,1]>y0*K)&(Q[b_,1]<y1*K);bb_=b_[in_];b_=b_[~in_];aa_=a_[nd_ok(col[a_])&(Q[a_,1]>y0*K-20)&(Q[a_,1]<y1*K+20)][::3];r,i=cKDTree(np.c_[X[aa_]*st,Nn[aa_]*.02]).query(np.c_[X[bb_]*st,Nn[bb_]*.02],k=6,workers=-1);wq=1/(r+1e-4)**2;col[bb_]=(col[aa_][i]*wq[...,None]).sum(1)/wq.sum(1)[:,None]
        if len(b_) and len(a_):
            a_=a_[::3];tr=cKDTree(np.c_[X[a_]*st,Nn[a_]*.05]);r,i=tr.query(np.c_[X[b_]*st,Nn[b_]*.05],k=6,workers=-1);wq=1/(r+1e-4)**2;col[b_]=(col[a_][i]*wq[...,None]).sum(1)/wq.sum(1)[:,None]
    T=np.zeros((size,size,3),np.float32);T[on]=col.clip(0,255);_,(iy,ix_)=nd.distance_transform_edt(~on,return_indices=True);T=T[iy,ix_];im=Image.fromarray(T[...,::-1].astype(np.uint8));im.save(f'{S}gen/{g}-tex.png')
    np.savez(f'{S}gen/{g}-uv.npz',vm=vm,F=F,uv=uv,n=ns[vm]);log('painted');return vm,F,uv,n[vm],im
R=lambda x=0,y=0,z=0:Ro.from_euler('YXZ',[y,x,z],degrees=True)  # same meaning as Body.turn: x tips forward, y turns to its left, z rolls to its right
def idle(names,c,n=25,T=1.5):
    """six seconds at quarter speed: breath, a slow shift of weight, a look that holds and moves"""
    tt=np.linspace(0,1,n);o={}
    a=c.get('arms',{});lowL,lowR=a.get('L',14),a.get('R',14);tw=a.get('twist',62)
    s=lambda k,p=0:np.sin(2*np.pi*(k*tt+p))-np.sin(2*np.pi*p)
    look=(ss(.3,.36,tt)-ss(.62,.7,tt));br=s(2)
    def put(nm,x=0.,y=0.,z=0.): o[nm]=[R(*(np.broadcast_to(v,(n,))[i] for v in(x,y,z))) for i in range(n)]
    put('Waist',.5*br,0,.8*s(1));put('Spine01',-.7*br,.6*s(1,.1),-.5*s(1));put('Spine02',-1.2*br,.8*s(1,.15),-.6*s(1));put('NeckTwist01',.5*s(2,.1),4*look,0);put('Head',.8*s(2,.15)+2*look,7*look,2.5*look)
    for sd,m,low in(('L',1,lowL),('R',-1,lowR)):
        put(sd+'_Clavicle',0,0,m*.9*br)
        # lower the drawn A-pose, then turn the palms from the viewer to the thighs, a third at each joint
        def tws(ax,deg): return Ro.from_rotvec(np.radians(deg)*ax/np.linalg.norm(ax))
        o[sd+'_Upperarm']=[R(1.5*b,0,-m*(low-.8*b)) for b in br]
        o[sd+'_Forearm']=[R(-8-1.2*b,0,0)*tws(o['ax'+sd] if 'ax'+sd in o else np.array([m*.4,-.9,0]),m*tw*.55) for b in s(2,.08)]
        o[sd+'_Hand']=[R(-2-1.5*b,0,0)*tws(np.array([m*.4,-.9,0]),m*tw*.45) for b in s(2,.14)]

    hip=np.c_[.004*s(1),.0025*(s(2,.05)),0*tt]
    return tt*T,o,hip
def glb(g,out,q=88,tex=2048):
    d=np.load(f'{S}gen/{g}-hand.npz');u=np.load(f'{S}gen/{g}-uv.npz');vm,F,uv,n=u['vm'],u['F'],u['uv'],u['n'];names=[str(x) for x in d['names']];jo,par=d['j'],d['par'];c=G[g]
    buf=bytearray();bv=[];ac=[]
    def add(a,typ,ct,tg=None,mm=False):
        while len(buf)%4: buf.append(0)
        bv.append({'buffer':0,'byteOffset':len(buf),'byteLength':a.nbytes,**({'target':tg} if tg else {})});buf.extend(a.tobytes());x={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':typ}
        if mm: x['min']=np.atleast_1d(a.min(0)).tolist();x['max']=np.atleast_1d(a.max(0)).tolist()
        ac.append(x);return len(ac)-1
    fl=np.float32;P=d['P'][vm].astype(fl);w8=np.round(d['w'][vm]*65535).astype(np.int64);w8[:,0]+=65535-w8.sum(1)
    at={'POSITION':add(P,'VEC3',5126,34962,True),'NORMAL':add(n.astype(fl),'VEC3',5126,34962),'TEXCOORD_0':add(uv.astype(fl),'VEC2',5126,34962),'JOINTS_0':add(d['jt'][vm].astype(np.uint8),'VEC4',5121,34962),'WEIGHTS_0':add((d['w'][vm]/d['w'][vm].sum(1,keepdims=True)).astype(fl),'VEC4',5126,34962),'_SOFT':add(d['soft'][vm].astype(fl),'SCALAR',5126,34962),'_SWAY':add(d['sway'][vm].astype(fl),'SCALAR',5126,34962)}
    # how much ink outline each spot may carry: none down in a fold, where it would stab out through the other side
    P0=d['P'].astype(float);f0=d['f'];n0=vnorm(d['P'].astype(np.float32),f0);tr=cKDTree(P0);ink=np.ones(len(P0))
    for l_ in(.004,.007,.011): q_=P0+n0*l_;r_,i_=tr.query(q_,k=4);in_=(np.einsum('ijk,ijk->ij',q_[:,None]-P0[i_],n0[i_])<-.0003)&(np.einsum('ik,ijk->ij',n0,n0[i_])<.2);ink=np.minimum(ink,np.where(in_.any(1),{.004:.0,.007:.15,.011:.5}[l_],1.))
    e_=np.vstack([f0[:,[0,1]],f0[:,[1,2]],f0[:,[2,0]]]);L_=coo_matrix((np.ones(len(e_)*2),(np.r_[e_[:,0],e_[:,1]],np.r_[e_[:,1],e_[:,0]])),shape=(len(P0),)*2).tocsr();L_.data[:]=1;dg_=np.maximum(np.asarray(L_.sum(1)).ravel(),1)
    for _ in range(3): ink=np.minimum(ink,.5*ink+.5*(L_@ink)/dg_)
    h_=d['hand'];ink=np.where((h_==1)|(h_==2),np.minimum(ink,.72),ink);print('outline thinned on',round(float((ink<.6).mean()),3))
    at['_INK']=add(ink[vm].astype(fl),'SCALAR',5126,34962)
    ind=add(F.reshape(-1).astype(np.uint32),'SCALAR',5125,34963);ib=np.tile(np.eye(4,dtype=fl),(len(names),1,1));ib[:,3,:3]=-jo;ibm=add(ib.reshape(-1,16),'MAT4',5126)
    nodes=[{'name':x,'translation':(jo[i]-(jo[par[i]] if par[i]>=0 else 0)).tolist(),'children':[k for k in range(len(names)) if par[k]==i]} for i,x in enumerate(names)]
    for x in nodes:
        if not x['children']: del x['children']
    k=len(names);nodes+=[{'name':g,'mesh':0,'skin':0},{'name':'Rig','children':[0,k]}]
    tt,rot,hip=idle(names,c);ti=add(tt.astype(fl),'SCALAR',5126,None,True);sa=[];ch=[]
    for nm in names:
        r=np.array([x.as_quat() for x in rot[nm]]) if nm in rot else np.tile([0,0,0,1.],(len(tt),1));sa.append({'input':ti,'output':add(r.astype(fl),'VEC4',5126),'interpolation':'LINEAR'});ch.append({'sampler':len(sa)-1,'target':{'node':names.index(nm),'path':'rotation'}})
    hi=names.index('Hip');sa.append({'input':ti,'output':add((hip+jo[hi]-jo[par[hi]]).astype(fl),'VEC3',5126),'interpolation':'LINEAR'});ch.append({'sampler':len(sa)-1,'target':{'node':hi,'path':'translation'}})
    im=Image.open(f'{S}gen/{g}-tex.png');o=io.BytesIO();im.resize((tex,tex),Image.LANCZOS).save(o,'WEBP',quality=q,method=6);im_b=o.getvalue()
    while len(buf)%4: buf.append(0)
    bv.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(im_b)});buf.extend(im_b)
    while len(buf)%4: buf.append(0)
    js={'asset':{'version':'2.0','generator':'Battle of the Gods'},'extensionsUsed':['EXT_texture_webp'],'extensionsRequired':['EXT_texture_webp'],'scene':0,'scenes':[{'nodes':[k+1]}],'nodes':nodes,'meshes':[{'name':g,'primitives':[{'attributes':at,'indices':ind,'material':0}]}],'skins':[{'joints':list(range(k)),'inverseBindMatrices':ibm,'skeleton':0}],
        'materials':[{'name':g,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.9}}],'textures':[{'sampler':0,'extensions':{'EXT_texture_webp':{'source':0}}}],'images':[{'mimeType':'image/webp','bufferView':len(bv)-1}],'samplers':[{'magFilter':9729,'minFilter':9987}],'animations':[{'name':'Idle','samplers':sa,'channels':ch}],'accessors':ac,'bufferViews':bv,'buffers':[{'byteLength':len(buf)}]}
    j=json.dumps(js,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+bytes(buf));log('wrote',out,len(buf)>>10,'KB')
def shot(g,out,size=900,zoom=None):
    d=np.load(f'{S}gen/{g}-hand.npz');u=np.load(f'{S}gen/{g}-uv.npz');T=np.asarray(Image.open(f'{S}gen/{g}-tex.png')).astype(float);v=d['P'][u['vm']];o=[]
    for yaw in (0,40,90,180,270):
        a=np.radians(yaw);R3=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);q=v@R3.T;n=u['n']@R3.T;y0,y1=(0,1) if not zoom else zoom;k=size*.94/(y1-y0);w=int(size*(.75 if not zoom else .95))
        z,i,b=rast(np.c_[q[:,0]*k+w/2,size*.97-(q[:,1]-y0)*k,q[:,2]*k],u['F'],w,size);m=i>=0;t=u['F'][i[m]];bb=np.c_[1-b[m].sum(1),b[m]][...,None];uvp=(u['uv'][t]*bb).sum(1)*len(T);nn=(n[t]*bb).sum(1);L=.8+.2*ss(-.1,.5,nn@[.4,.5,.75])
        im=np.full((size,w,3),120.);im[m]=T[np.clip(uvp[:,1].astype(int),0,len(T)-1),np.clip(uvp[:,0].astype(int),0,len(T)-1)]*L[:,None];o.append(im)
    Image.fromarray(np.hstack(o).astype(np.uint8)).save(out,quality=90)
if __name__=='__main__':
    g=sys.argv[1]
    if 'bake' in sys.argv: main(g)
    if 'glb' in sys.argv: glb(g,f'{S}gen/{g}.glb');sys.exit()
    import hands;hands.graft(g)
    bake(g);shot(g,f'{S}gen/{g}-paint.jpg');shot(g,f'{S}gen/{g}-face.jpg',560,(.72,1.0));glb(g,f'{S}gen/{g}.glb')
