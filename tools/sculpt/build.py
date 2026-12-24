# body + head shapes + the four drawings -> one painted, rigged god for the game
import sys,os,json,struct,time,io;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from fit import *;from marks import M;from gods import G;import fast_simplification as fs,trimesh
from scipy.spatial import cKDTree;from scipy import ndimage as nd
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import dijkstra,connected_components
from PIL import Image
S=__import__('os').environ['SCULPT']+'/';V=ctypes.CDLL(S+'py/vox.so');K=1024/600;W,H=1024,1536
T0=time.time();log=lambda *a:print(f'{time.time()-T0:5.0f}s',*a,flush=True)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def parts(v,f,keep=.004):
    n=len(v);c=coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(n,n));_,l=connected_components(c,directed=False)
    s=np.bincount(l);ok=s[l]>=keep*n;return sub(v,f,ok[f].all(1))
def sub(v,f,m): f=f[m];u,i=np.unique(f,return_inverse=True);return v[u],i.reshape(-1,3).astype(np.int32)
def raw(name,n,keep=.004):
    d=np.load(f'{S}gen/{name}.npz');v,f=parts(d['v'],d['f'],keep);a,b=fs.simplify(v,f,target_count=n);return parts(a.astype(np.float32),b.astype(np.int32),.001)
def alpha(name): return cv2.imread(f'{S}cut/{name}.png',-1)
def contour(m,step=5):
    c,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE);P=[];N=[]
    for q in c:
        q=q[:,0].astype(float)
        if len(q)<60: continue
        s=nd.gaussian_filter1d(q,4,axis=0,mode='wrap');t=np.roll(s,-3,0)-np.roll(s,3,0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9
        P.append(q[::step]);N.append(np.c_[t[:,1],-t[:,0]][::step])
    return np.vstack(P),np.vstack(N)
def warp_field(m,a,box=None,sig=(70,45,30),reach=55,amt=1.):
    """smooth displacement that carries the outline of m onto the outline of a; returns f(points)->offset"""
    qa,na=contour(a>128);st=[]
    def ap(p):
        o=np.zeros_like(p)
        for (c,d,s) in st:
            t=cKDTree(c);r,i=t.query(p+o,k=24);w=np.exp(-r**2/(2*s*s))+1e-9;o=o+(d[i]*w[...,None]).sum(1)/(w.sum(1)+.12)[:,None]*amt
        return o
    pm,nm=contour(m)
    if box is not None: k=(pm[:,0]>box[0])&(pm[:,0]<box[2])&(pm[:,1]>box[1])&(pm[:,1]<box[3]);pm,nm=pm[k],nm[k]
    for s in sig:
        p=pm+ap(pm);best=np.full(len(p),1e9);D=np.zeros_like(p);t=cKDTree(qa);r,i=t.query(p,k=60)
        ok=((na[i]*nm[:,None]).sum(-1)>.45)&(r<reach);c=np.where(ok,r,1e9);j=c.argmin(1);best=c[np.arange(len(p)),j];g=best<1e8
        D=qa[i[np.arange(len(p)),j]]-p;st.append((p[g],D[g],s));reach*=.7
    return ap
def mask(v,f,view,k,t): return sil(turn(v,view),f,k,t,W,H)[1]>=0
def warp_front(v,f,k,t,a,box=None):
    ap=warp_field(mask(v,f,'FRONT',k,t),a,box);p=np.c_[v[:,0]*k+t[0],t[1]-v[:,1]*k];o=ap(p);p+=o;return np.c_[p,v[:,2]*k].astype(np.float32) # pixels, y down, z in pixels
def inside(poly,p): return cv2_poly(poly,p)
def cv2_poly(poly,p):
    im=np.zeros((H,W),np.uint8);cv2.fillPoly(im,[(np.array(poly)*K).astype(np.int32)],255);x=np.clip(p.astype(int),0,[W-1,H-1]);return im[x[:,1],x[:,0]]>0
def cut(v,f,keep): return sub(v,f,keep[f].all(1))

def main(g):
    c=G[g];m={k:np.array(p,float)*K for k,p in M[g].items()};cx=m['pelvis'][0]
    af=alpha(f'{g}-FRONT');A=af[...,3];ys=np.where((A>128).any(1))[0];foot,top=ys.max()+1,ys.min();hh=foot-top
    v,f=raw(g,c.get('body',120000));k,t,iou=place(v,f,'FRONT',A);b=warp_front(v,f,k,t,A);log('body fits front',round(iou,3),len(f))
    mids=[np.percentile(b[(np.abs(b[:,0]-m[n][0])<25)&(np.abs(b[:,1]-m[n][1])<25),2],[2,98]).mean() for n in('chest','pelvis','kneeL','kneeR')];zc=np.average(mids,weights=c.get('midw',[2,2,1,1]));zc=c.get('zc',zc);log('middle of chest, hips, knees',np.round(mids),'->',round(float(zc)))
    b[:,2]-=zc
    full=(b.copy(),f.copy())
    # ---- head
    x0,y0,s=c['crop'];ha=np.zeros((H,W),np.uint8);ha[y0:min(H,y0+s),x0:x0+s]=A[y0:y0+s,x0:x0+s];hv,hf=raw(g+'-HEAD',c.get('head',100000),c.get('bits',.004))
    if c.get('yaw'): a=np.radians(c['yaw']);hv=hv@np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]],np.float32)
    k2,t2,iou=place(hv,hf,'FRONT',ha);bx=(x0+14,0,x0+s-14,y0+s-14);h=warp_front(hv,hf,k2,t2,ha,bx);log('head fits front',round(iou,3),len(hf))
    # depth of the head: from the side drawings, measured against the body's side outline below the hands
    def side_ref(view):
        a=alpha(f'{g}-{view}')[...,3];yy=np.where((a>128).any(1))[0];q=turn(np.c_[b[:,0],-b[:,1],b[:,2]],view);kk=(yy.max()+1-yy.min())/hh;sy=yy.max()+1
        lo=(b[:,1]>560*K);best=None
        def im(vv,ff,dx): q=turn(np.c_[vv[:,0],-vv[:,1],vv[:,2]],view);return rast(np.c_[q[:,0]*kk+dx,sy-(q[:,1]+foot)*kk,q[:,2]],ff,W,H)[1]>=0
        yb=int(sy-(foot-560*K)*kk);R=a>128;bl=[(-1,0)]
        for dx in range(300,720,6):
            z=im(b,f,dx)[yb:];bl.append(((z&R[yb:]).sum()/(z|R[yb:]).sum(),dx))
        return a,kk,sy,max(bl)[1],im
    offs=[]
    sg={'LEFT':-1,'RIGHT':1};refs={}
    for view in ('LEFT','RIGHT'):
        a,kk,sy,dx,im=side_ref(view);refs[view]=(kk,sy,dx);yc=int(sy-(foot-c['neck']*K)*kk);R=a>128;bl=[]
        zm=np.median(h[:,2])
        for d in range(-266,141,7):
            z=im(np.c_[h[:,:2],h[:,2]-zm+d],hf,dx)[:yc];bl.append(((z&R[:yc]).sum()/(z|R[:yc]).sum(),d))
        offs.append(max(bl)[1]);log(view,'head depth',max(bl),'body x',dx)
    h[:,2]+=np.mean(offs)-zm+c.get('dz',0)
    # ---- join
    PF,PB=c['front'],c['back'];zs=c.get('split',0)*K
    def region(p,grow,PF=PF,PB=PB):
        def ins(poly):
            im=np.zeros((H,W),np.uint8);cv2.fillPoly(im,[(np.array(poly)*K).astype(np.int32)],255);d=cv2.distanceTransform(im,cv2.DIST_L2,5)-cv2.distanceTransform(255-im,cv2.DIST_L2,5)
            x=np.clip(p[:,:2].astype(int),0,[W-1,H-1]);return d[x[:,1],x[:,0]]>-grow
        return np.where(p[:,2]>zs,ins(PF),ins(PB))
    # zip: near the cut the head's surface is drawn onto the body's, so no step shows
    for sg_,poly in ((1,PF),(-1,PB)):
        zb_=rast(np.c_[b[:,:2],sg_*b[:,2]],f,W,H)[0];zh_=rast(np.c_[h[:,:2],sg_*h[:,2]],hf,W,H)[0];ok_=(zb_>-1e5)&(zh_>-1e5);D=np.where(ok_,zb_-zh_,0);ok_&=np.abs(D)<c.get('zipmax',180);wk=ok_.astype(np.float32);D=cv2.GaussianBlur((D*wk).astype(np.float32),(0,0),7)/(cv2.GaussianBlur(wk,(0,0),7)+1e-3)
        im=np.zeros((H,W),np.uint8);cv2.fillPoly(im,[(np.array(poly)*K).astype(np.int32)],255);di=cv2.distanceTransform(im,cv2.DIST_L2,5);xi=np.clip(h[:,0].astype(int),0,W-1);yi=np.clip(h[:,1].astype(int),0,H-1);log('step',round(float(np.abs(D[(di>0)&(di<20)&ok_]).mean()),1))
        k_=((sg_*(h[:,2]-zs)>0)*ss(60,16,di[yi,xi])*ss(c.get('zipy',112)*K,(c.get('zipy',112)+14)*K,h[:,1])).astype(np.float32);h[:,2]+=sg_*D[yi,xi]*k_
    # ---- fuse: both become solid volumes, melt into each other across the border, and one closed skin is drawn round the lot
    sv=c.get('fine',.5);allv=np.vstack([b,h]);lo_=allv.min(0)-6;dm=np.ceil((allv.max(0)+6-lo_)*sv).astype(int)
    def solid(v_,f_):
        o_=np.zeros(dm,np.uint8);V.solid(P_(((v_-lo_)*sv).astype(np.float32)),P_(np.ascontiguousarray(f_,np.int32)),len(f_),*[int(x) for x in dm],P_(o_));return o_
    from concurrent.futures import ThreadPoolExecutor as TP
    with TP(2) as tp: OB,OH=tp.map(lambda a_:solid(*a_),[(b,f),(h,hf)])
    if c.get('close'): kz=int(c['close']);bs=nd.generate_binary_structure(3,1);OH=nd.binary_closing(np.pad(OH,kz+1),bs,iterations=kz)[kz+1:-kz-1,kz+1:-kz-1,kz+1:-kz-1].astype(np.uint8)
    if c.get('shave'): # a splinter in front of the face: cut back to the level of its surroundings
        x0_,y0_,x1_,y1_,r_=c['shave'];i0,i1=[int((q*K-lo_[0])*sv) for q in(x0_,x1_)];j0,j1=[int((q*K-lo_[1])*sv) for q in(y0_,y1_)]
        a_=OH[i0:i1,j0:j1];nz=a_.shape[2];top=np.where(a_.any(2),nz-1-a_[:,:,::-1].argmax(2),-1);md=nd.median_filter(top,size=int(r_)*4+1,mode='nearest');bad=nd.binary_dilation(top>md+3,iterations=2)&(md>0);log('shaved',int(bad.sum()),'columns of',bad.size)
        zi=np.arange(nz)[None,None];a_[bad[...,None]&(zi>md[...,None])]=0;a_[bad[...,None]&(zi<=md[...,None])&(zi>md[...,None]-6)]=1
    log('volumes',dm)
    gx,gy=np.meshgrid((np.arange(dm[0])+.5)/sv+lo_[0],(np.arange(dm[1])+.5)/sv+lo_[1],indexing='ij')
    def weight(poly):
        im=np.zeros((H,W),np.uint8);cv2.fillPoly(im,[(np.array(poly)*K).astype(np.int32)],255);d=cv2.distanceTransform(im,cv2.DIST_L2,5)-cv2.distanceTransform(255-im,cv2.DIST_L2,5);return ss(-10,10,cv2.remap(d,gx.astype(np.float32),gy.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE))
    wF,wB=weight(PF).astype(np.float32),weight(PB).astype(np.float32);O=np.empty(dm,np.float32)
    for k_ in range(dm[2]): u=float(ss(-12,12,(k_+.5)/sv+lo_[2]-zs));w_=wF*u+wB*(1-u);O[:,:,k_]=OB[:,:,k_]*(1-w_)+OH[:,:,k_]*w_
    if 'both' in c: # the body's own long hair stays under the new hair
        bw=(~cv2_poly(c['both'],np.c_[gx.ravel(),gy.ravel()])).reshape(gx.shape);
        for k_ in range(dm[2]): 
            if (k_+.5)/sv+lo_[2]<zs-10: O[:,:,k_]=np.maximum(O[:,:,k_],OB[:,:,k_]*~bw)
    del OB,OH;O=nd.gaussian_filter(O,.9,output=np.float32);from skimage.measure import marching_cubes
    vv,ff,_,_=marching_cubes(O,.5);vv=((vv+.5)/sv+lo_).astype(np.float32);ff=ff.astype(np.int32);del O;vv,ff=parts(vv,ff,.01);log('skin',len(ff))
    # more triangles where the eye looks: stretch the head before thinning, then let it back
    yn_=c['neck']*K;mg=c.get('headres',1.7);yy=np.linspace(-50,H+50,2000);sc_=1+(mg-1)*ss(yn_+40,yn_-20,yy);Y_=np.cumsum(sc_)*(yy[1]-yy[0]);sy_=np.interp(vv[:,1],yy,sc_)
    st_=np.c_[(vv[:,0]-cx)*sy_,np.interp(vv[:,1],yy,Y_),vv[:,2]*sy_].astype(np.float32);st_,ff=fs.simplify(st_,ff,target_count=c.get('tris',46000));y_=np.interp(st_[:,1],Y_,yy);sy_=np.interp(y_,yy,sc_)
    vv=np.c_[st_[:,0]/sy_+cx,y_,st_[:,2]/sy_].astype(np.float32);ff=ff.astype(np.int32)
    q_=np.clip(vv[:,:2].astype(int),0,[W-1,H-1]);ishead=np.where(vv[:,2]>zs,cv2_poly(PF,vv[:,:2]),cv2_poly(PB,vv[:,:2]))
    # calm the surface: the ink of the drawing carries the detail
    e=np.vstack([ff[:,[0,1]],ff[:,[1,2]],ff[:,[2,0]]]);L=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(vv),)*2).tocsr();L.data[:]=1;dg=np.asarray(L.sum(1)).ravel()[:,None]
    ee=np.sort(e,1);_,ei,ec=np.unique(ee[:,0].astype(np.int64)*len(vv)+ee[:,1],return_inverse=True,return_counts=True);free=np.ones((len(vv),1));free[ee[ec[ei]==1]]=0
    for _ in range(c.get('calm',4)):
        for u in (.5,-.53): vv=vv+u*free*((L@vv)/dg-vv)
    # and quite flat across the seam itself
    def rim(poly):
        im=np.zeros((H,W),np.uint8);cv2.fillPoly(im,[(np.array(poly)*K).astype(np.int32)],255);d=np.abs(cv2.distanceTransform(im,cv2.DIST_L2,5)-cv2.distanceTransform(255-im,cv2.DIST_L2,5));q_=np.clip(vv[:,:2].astype(int),0,[W-1,H-1]);return ss(34,10,d[q_[:,1],q_[:,0]])
    ws=np.where(vv[:,2]>zs,rim(PF),rim(PB))[:,None]*(vv[:,1:2]>c.get('zipy',112)*K)*c.get('iron',1.)
    for _ in range(25): dz=(L@vv)/dg-vv;dz[:,:2]*=.2;vv=vv+.6*ws*free*dz
    vv=vv.astype(np.float32);P=np.c_[(vv[:,0]-cx)/hh,(foot-vv[:,1])/hh,vv[:,2]/hh].astype(np.float32);log('joined',len(ff),'triangles')
    # ---- skeleton
    fb=np.c_[(full[0][:,0]-cx)/hh,(foot-full[0][:,1])/hh,full[0][:,2]/hh].astype(np.float32)
    zf,_,_=rast(np.c_[full[0][:,:2],full[0][:,2]],f,W,H);zb,_,_=rast(np.c_[full[0][:,:2],-full[0][:,2]],f,W,H)
    def J(n,dz=0,mid=True):
        x,y=m[n];xi,yi=int(x),int(y);w1=zf[yi-6:yi+7,xi-6:xi+7];w2=-zb[yi-6:yi+7,xi-6:xi+7];ok=(w1>-1e6);z=np.median(((w1+w2)/2)[ok]) if ok.any() and mid else 0.;return np.array([(x-cx)/hh,(foot-y)/hh,z/hh+dz])
    j={n:J(n) for n in m};zt=j['chest'][2]*0
    j['pelvis'][2]=-.005;j['chest'][2]=-.015;j['neck'][2]=-.02;j['head'][2]=-.01
    lerp=lambda a,b,u:a+(b-a)*u;Jt={};par={}
    def add(n,p,q): Jt[n]=np.array(q);par[n]=p
    add('Ground',None,[0,0,0]);add('BoneRoot','Ground',j['pelvis']);add('Hip','BoneRoot',j['pelvis']);add('Pelvis','Hip',j['pelvis']);add('Waist','Hip',lerp(j['pelvis'],j['chest'],.18));add('Spine01','Waist',lerp(j['pelvis'],j['chest'],.55));add('Spine02','Spine01',j['chest']);add('NeckTwist01','Spine02',j['neck']);add('Head','NeckTwist01',j['head'])
    ends={'Pelvis':(j['hiR'],j['hiL']),'Waist':(Jt['Waist'],Jt['Spine01']),'Spine01':(Jt['Spine01'],Jt['Spine02']),'Spine02':(j['chest'],lerp(j['chest'],j['neck'],.8)),'NeckTwist01':(j['neck'],j['head']),'Head':(j['head'],lerp(j['head'],np.array([j['head'][0],.97,j['head'][2]]),.8))}
    for s in 'LR':
        sh,el,wr,kn,ti,hi,ke,an,to=[j[a+s] for a in('sh','el','wr','kn','ti','hi','knee','an','to')]
        sh[2]=np.clip(sh[2],-.05,.02);hi[2]=-.005;an=an.copy();ke=ke.copy();ke[2]=max(ke[2],(hi[2]+an[2])/2+.018)
        add(s+'_Clavicle','Spine02',lerp(j['neck'],sh,.3)*[1,1,1]);add(s+'_Upperarm',s+'_Clavicle',sh);add(s+'_Forearm',s+'_Upperarm',el);add(s+'_Hand',s+'_Forearm',wr);add(s+'_Mid1',s+'_Hand',kn);add(s+'_Mid2',s+'_Mid1',lerp(kn,ti,.45))
        th=c['thumb'][s] if 'thumb' in c else None
        add(s+'_Thigh','Pelvis',hi);add(s+'_Calf',s+'_Thigh',ke);add(s+'_Foot',s+'_Calf',an);add(s+'_ToeBase',s+'_Foot',lerp(an,to,.55)*[1,0,1]+[0,.018,0])
        ends.update({s+'_Clavicle':(Jt[s+'_Clavicle'],lerp(Jt[s+'_Clavicle'],sh,.75)),s+'_Upperarm':(sh,el),s+'_Forearm':(el,wr),s+'_Hand':(wr,kn),s+'_Mid1':(kn,Jt[s+'_Mid2']),s+'_Mid2':(Jt[s+'_Mid2'],ti),s+'_Thigh':(hi,ke),s+'_Calf':(ke,an),s+'_Foot':(an,Jt[s+'_ToeBase']),s+'_ToeBase':(Jt[s+'_ToeBase'],to)})
    names=list(Jt);ix={n:i for i,n in enumerate(names)}
    # ---- weights: distance walked through the inside of the body
    N=190;lo=fb.min(0)-.02;dim=np.ceil((fb.max(0)+.02-lo)*N).astype(int);gr=np.zeros(dim,np.uint8);q=((fb-lo)*N).astype(np.float32);fi=np.ascontiguousarray(f,np.int32);V.solid(P_(q),P_(fi),len(f),*[int(x) for x in dim],P_(gr))
    tri=q[f];
    for w in ((1,0,0),(0,1,0),(0,0,1),(.5,.5,0),(.5,0,.5),(0,.5,.5),(.33,.33,.34)): i=(tri*np.array(w)[None,:,None]).sum(1).astype(int);gr[tuple(np.clip(i,0,dim-1).T)]=1
    log('solid',gr.mean());idx=-np.ones(dim,int);C=np.argwhere(gr);idx[tuple(C.T)]=np.arange(len(C));E=[]
    for d in [(x,y,z) for x in(-1,0,1) for y in(-1,0,1) for z in(-1,0,1) if (x,y,z)>(0,0,0)]:
        o=C+d;ok=((o>=0)&(o<dim)).all(1);a=np.where(ok)[0];b_=idx[tuple(o[ok].T)];k_=b_>=0;E.append((a[k_],b_[k_],np.full(k_.sum(),np.linalg.norm(d)/N)))
    gph=coo_matrix((np.concatenate([e[2] for e in E]),(np.concatenate([e[0] for e in E]),np.concatenate([e[1] for e in E]))),shape=(len(C),)*2).tocsr();tr=cKDTree((C+.5)/N+lo)
    dn=[n for n in names if n in ends];geo=np.full((len(C),len(dn)),9.,np.float32);euc=np.zeros((len(P),len(dn)),np.float32)
    for i,n in enumerate(dn):
        a,b_=ends[n];pt=a+(b_-a)*np.linspace(0,1,30)[:,None];r,src=tr.query(pt);src=np.unique(src[r<.03]) if (r<.03).any() else np.unique(src);geo[:,i]=dijkstra(gph,False,src,min_only=True)
        ab=b_-a;u=np.clip(((P-a)@ab)/(ab@ab+1e-9),0,1);euc[:,i]=np.linalg.norm(P-(a+u[:,None]*ab),axis=1)
    r,near=tr.query(P);gd=np.minimum(geo[near],3.)+r[:,None];log('distances')
    lone=[dn.index(n) for n in dn if 'Thigh' in n or 'Calf' in n]
    legd=euc[:,lone].min(1);cloth=ss(.02,.09,gd[:,lone].min(1)-legd)*ss(.62,.5,P[:,1])*(~ishead)
    band=np.full(len(dn),c.get('band',.05));d0=gd.min(1,keepdims=True);w=np.maximum(0,1-(gd-d0)/(.03+.5*d0+.0))**2
    # no arm on the trunk's far side, no left leg on the right
    side=np.sign(P[:,0]);
    for i,n in enumerate(dn):
        if n[1]=='_' : w[:,i]*=ss(-.02,.02,P[:,0]*(1 if n[0]=='L' else -1)) if ('Thigh' in n or 'Calf' in n or 'Foot' in n or 'Toe' in n) else 1
    w/=w.sum(1,keepdims=True)+1e-9
    # coat and skirts: hang from the hips, pushed along by the thigh beneath them
    cw=np.zeros_like(w);sx=ss(-.05,.05,P[:,0]);dwn=ss(j['pelvis'][1],j['kneeR'][1],P[:,1]);fol=c.get('follow',.62)*dwn*ss(.0,.06,np.abs(P[:,0]))+.18*dwn
    cw[:,dn.index('Pelvis')]=1-fol;cw[:,dn.index('L_Thigh')]=fol*sx;cw[:,dn.index('R_Thigh')]=fol*(1-sx)
    # keep hands and arms out of the cloth
    arm=[i for i,n in enumerate(dn) if any(a in n for a in('Upperarm','Forearm','Hand','Mid'))];ar=w[:,arm].sum(1);cloth*=1-ss(.3,.6,ar);w=w*(1-cloth[:,None])+cw*cloth[:,None]
    # head: the skull turns with the head, long hair hangs on to the back and shoulders
    hd=np.zeros_like(w);y=P[:,1];hy,ny=j['head'][1],j['neck'][1];u=ss(c.get('hang',ny-.06),hy+c.get('grip',.0),y);u2=ss(ny-.02,hy+.01,y)
    back=ss(.0,-.05,P[:,2]);uu=np.where(c.get('long',False),u*1.,u2)
    hd[:,dn.index('Head')]=uu;hd[:,dn.index('NeckTwist01')]=(1-uu)*ss(ny-.12,ny-.02,y);hd[:,dn.index('Spine02')]=1-hd.sum(1)
    # collar and bare chest that came along with the head stay with the body
    kc=np.zeros(len(P))
    if c.get('collar'): kc=collar(P,c,m,cx,foot,hh)*(vv[:,2]>c.get('collarz',-1e4))
    if 'static' in c: kc=np.maximum(kc,c['static'](vv[:,0]/K,vv[:,1]/K,vv[:,2]/K).astype(float))
    if 'hair' in c and 'beard' in c:
        hm=c['hair'](af[...,2::-1]).astype(np.uint8);hm=cv2.morphologyEx(cv2.morphologyEx(hm,cv2.MORPH_OPEN,np.ones((5,5))),cv2.MORPH_CLOSE,np.ones((11,11)));dh=cv2.distanceTransform(1-hm,cv2.DIST_L2,5);xi=np.clip(vv[:,0].astype(int),0,W-1);yi=np.clip(vv[:,1].astype(int),0,H-1);kc=np.maximum(kc,ss(2,9,dh[yi,xi])*cv2_poly(c['beard'],vv[:,:2])*(vv[:,2]>c.get('beardz',-20)))
    w[ishead]=(w*kc[:,None]+hd*(1-kc[:,None]))[ishead]
    pl=np.zeros(len(P))
    if 'plume' in c: # a crest that hangs down the back: held at the helmet, loose below
        pl=c['plume'](vv[:,0]/K,vv[:,1]/K,vv[:,2]/K).astype(float);u_=ss(ny-.16,hy+.02,y);pw=np.zeros_like(w);pw[:,dn.index('Head')]=u_;pw[:,dn.index('Spine02')]=1-u_;w=w*(1-pl[:,None])+pw*pl[:,None]
    # smooth weights over the surface a little
    e=np.vstack([ff[:,[0,1]],ff[:,[1,2]],ff[:,[2,0]]]);L=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(P),)*2).tocsr();L.data[:]=1;dg=np.asarray(L.sum(1)).ravel()
    for _ in range(4): w=.5*w+.5*(L@w)/dg[:,None]
    o=np.argsort(-w,1)[:,:4];wt=np.take_along_axis(w,o,1);wt/=wt.sum(1,keepdims=True);jt=np.array([ix[n] for n in dn])[o]
    soft=.75*cloth*ss(j['pelvis'][1],j['kneeR'][1]-.05,y);skull=np.linalg.norm(P-[j['head'][0],hy+c.get('skull',.05),-.01],axis=1)
    hair=ss(c.get('hair0',.08),c.get('hair0',.08)+.12,skull)*ishead*c.get('hairsoft',.6);soft=np.where(ishead,hair,soft)
    soft*=1-kc
    if c.get('tail'): soft=np.maximum(soft,.8*ss(.10,.24,-P[:,2])*ss(.62,.5,y)*(np.abs(P[:,0])<.4))
    soft=np.maximum(soft,pl*.75*ss(hy+.03,ny-.12,y))
    sway=.35*soft
    for _ in range(4): soft=.5*soft+.5*(L@soft)/dg
    np.savez(f'{S}gen/{g}-rig.npz',P=P,f=ff,j=np.array([Jt[n] for n in names]),names=names,par=[ix[par[n]] if par[n] else -1 for n in names],w=wt,jt=jt,soft=soft,sway=sway,head=ishead,cloth=cloth,px=vv,refs=json.dumps(refs,default=float),hh=hh,foot=foot,cx=cx);log('rigged')
def P_(a): return np.ascontiguousarray(a).ctypes.data_as(ctypes.c_void_p)
def collar(P,c,m,cx,foot,hh):
    poly=np.array(c['collar'],float)*K;q=np.c_[P[:,0]*hh+cx,foot-P[:,1]*hh];return cv2_poly(c['collar'],q).astype(float)
if __name__=='__main__': main(sys.argv[1])
