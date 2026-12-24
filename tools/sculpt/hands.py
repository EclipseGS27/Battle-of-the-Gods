# takes the generated mittens off a rigged god and sews on real hands: five jointed fingers, knuckles, a thumb that can meet them. Shape and paint follow the drawn hands.
import sys;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from build import *;import handmarks;from scipy.interpolate import RBFInterpolator;from skimage.measure import marching_cubes
FN=['Thumb','Index','Mid','Ring','Pinky'];un=lambda v:v/(np.linalg.norm(v)+1e-9)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def cone(p,a,b,ra,rb,flat=1.):
    ab=b-a;u=np.clip(((p-a)@ab)/(ab@ab),0,1);q=p-a-u[...,None]*ab
    if flat!=1.: q=q*np.array([1,1,1/flat])
    return np.sqrt((q*q).sum(-1))-(ra+(rb-ra)*u)
def ball(p,c,r): q=(p-c)/r;return (np.sqrt((q*q).sum(-1))-1)*min(r)
def marks2(g,s):
    """landmarks of the finished hand on the front sheet, and where each lies on the front and the back drawing"""
    _,_,pf,wf,TF,VF=handmarks.find(g,'FRONT',s);_,_,pb,wb,TB,VB=handmarks.find(g,'BACK',s);fl=np.array([-1.,1.])
    A=np.vstack([VB,pb[None]])*fl;B=np.vstack([VF,pf[None]]);ca,cb=A.mean(0),B.mean(0);U,D,Vt=np.linalg.svd((A-ca).T@(B-cb));Rm=U@Vt;sc=D.sum()/((A-ca)**2).sum();to=lambda q:((q*fl-ca)@Rm)*sc+cb
    mix=lambda f,b:f*.4+to(b)*.6;return dict(T=mix(TF,TB),V=mix(VF,VB),pm=mix(pf,pb)),dict(T=TF,V=VF,pm=pf),dict(T=TB,V=VB,pm=pb)
def axes(m,out=None):
    """finger centre lines from tips and webs, in the plane of the drawing"""
    T,V,pm=m['T'],m['V'],m['pm'];hw=(np.linalg.norm(V[1]-V[2])+np.linalg.norm(V[2]-V[3]))/4;B=np.zeros((5,2));B[2]=(V[1]+V[2])/2;B[3]=(V[2]+V[3])/2
    for i,v,o in((1,V[1],V[2]),(4,V[3],V[2])):
        d=un(T[i]-v);p=np.array([-d[1],d[0]]);p*=np.sign(p@(v-o));B[i]=v+p*hw*1.02
    side=un(B[1]-B[4]);dn=un((B[2]+B[3])/2-pm);B[0]=V[0]+un(np.array(-dn))*hw*.95+side*hw*.2
    return B,hw,side,dn
def digits(m,claw):
    B,r,side,dn=axes(m);T=m['T'];o=[]
    for i in range(1,5):
        d=T[i]-B[i];L=np.linalg.norm(d)*(1.12);e=un(d);t=B[i]+e*L;end=t if not claw else B[i]+e*L*.74
        dd=np.linalg.norm(end-B[i]);root=B[i]-un(e*.65+dn*.35)*dd*(.34 if i in(2,3) else .3);o.append([root,B[i]+e*dd*.27,B[i]+e*dd*.64,end-e*r*.55,t])
    # the thumb: ball of the thumb by the wrist, then out past the web
    t=T[0];e=un(t-B[0]);L=np.linalg.norm(t-B[0]);end=t if not claw else B[0]+e*L*.74;cm=m['pm']-dn*r*1.5+side*r*1.15;o.insert(0,[cm,B[0]-e*r*.2,B[0]+un(end-B[0])*np.linalg.norm(end-B[0])*.5,end-e*r*.6,t]);return np.array(o),r,side,dn
def sculpt(g,s,z0,loop,back=0.):
    claw=g=='SEKHMET';m,mf,mb=marks2(g,s);D,r,side,dn=digits(m,claw);J=np.zeros((5,5,3));J[...,:2]=D
    J[1:,1,2]=.10*r;J[1:,2,2]=.42*r;J[1:,3,2]=.85*r;J[1:,4,2]=1.0*r+(.7*r if claw else 0);J[1,:,2]+=.15*r;J[4,:,2]+=.3*r;J[1:,0,2]-=.12*r;J[0,0,2]=.55*r;J[0,1,2]=.95*r;J[0,2,2]=1.1*r;J[0,3,2]=1.25*r;J[0,4,2]=1.3*r+(.4*r if claw else 0)
    size=np.array([1.08,.98,1.03,.97,.86])*r*.91
    lc,lr,ld=loop # wrist: middle, half widths across and through, direction
    wr=np.array([lc[0],lc[1],0.]);hd=np.array([dn[0],dn[1],0.]);sd=np.array([side[0],side[1],0.])
    lo=np.r_[np.minimum(D.min((0,1)),lc[:2])-(3+back)*r,-4*r];hi=np.r_[np.maximum(D.max((0,1)),lc[:2])+(3+back)*r,5*r];st=1.6;n=np.ceil((hi-lo)/st).astype(int);gx=np.stack(np.meshgrid(*[lo[i]+st*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).astype(np.float32)
    F=np.full(gx.shape[:3],1e3,np.float32)
    # palm: four long bones and the wrist
    for i in range(1,5):
        a=wr+hd*r*.6+sd*r*(.75-.5*(i-1))*1.0;q=cone(gx,a,J[i,0]+[0,0,.1*r],r*1.25,size[i]*1.22,.98);F=smin(F,q,r*.9) if i>1 else q
    F=smin(F,ball(gx,(J[0,0]+J[0,1])/2-hd*0+[0,0,.25*r]+np.r_[(J[2,0]-J[0,0])[:2]*.12,0],np.array([1.5,1.5,1.3])*r),r*.9)  # ball of the thumb
    F=smin(F,ball(gx,wr*.42+J[4,0]*.58+[0,0,.55*r]-sd*r*.1,np.array([1.3,1.3,1.2])*r),r*.9)
    F=smin(F,ball(gx,(J[2,0]+J[3,0])/2+[0,0,.55*r]-hd*r*.1,np.array([2.2,1.0,.95])*r),r*.6)   # pads under the fingers
    # wrist: as wide and deep as the arm it is sewn to
    ld3=np.array([ld[0],ld[1],0.]);ax=np.array([-ld[1],ld[0],0.]);p=gx-wr;al=p@ld3;ac=p@ax;az=p[...,2];rx=lr[0]+(1.7*r-lr[0])*np.clip(al/(3*r),0,1);rz=lr[1]+(.75*r-lr[1])*np.clip(al/(3*r),0,1);e=(np.sqrt((ac/rx)**2+(az/rz)**2)-1)*np.minimum(rx,rz);e=np.maximum(e,al-3.2*r);F=smin(F,e,r*1.0)
    seg=[]
    full=gx
    for i in range(5):
        i0=np.clip(np.floor((J[i].min(0)-2.6*r-lo)/st).astype(int),0,n-1);i1=np.clip(np.ceil((J[i].max(0)+2.6*r-lo)/st).astype(int),1,n);bx=tuple(slice(a_,b_) for a_,b_ in zip(i0,i1));gx=full[bx]
        k=size[i];rad=[k*1.0,k*1.0,k*.93,k*.80];f=None
        for a in range(3):
            q=cone(gx,J[i,a],J[i,a+1],rad[a]*(1.12 if i==0 and a==0 else 1),rad[a+1],.93);f=q if f is None else smin(f,q,k*.22)
            if a: f=smin(f,ball(gx,J[i,a]-[0,0,k*.12],np.array([1.,1.,.95])*k*(.98 if a==1 else .88)),k*.3)  # joints a little thicker than the bones between
            f=smin(f,ball(gx,(J[i,a]+J[i,a+1])/2+[0,0,k*.3],np.array([.78,.78,.7])*k),k*.35)              # soft pads on the palm side
        if claw:
            t=J[i,4];b=J[i,3];mid=(b+t)/2+[0,0,-.25*k];c1=np.minimum(cone(gx,b+(mid-b)*.25,mid,k*.6,k*.42),cone(gx,mid,t,k*.42,k*.06));f=np.minimum(f,c1)
        z_=np.full(full.shape[:3],1e3,np.float32);z_[bx]=f;seg.append(z_)
    gx=full
    for i in range(1,5): F=smin(F,ball(gx,J[i,0]-[0,0,size[i]*.75],np.array([.75,.75,.6])*size[i]),r*.5)   # knuckles
    fin=seg[1]
    for i in(2,3,4): fin=smin(fin,seg[i],r*.05)
    F=smin(F,fin,r*.26);F=smin(F,seg[0],r*.7);F=np.maximum(F,-(al+back*r))
    v,f,_,_=marching_cubes(nd.gaussian_filter(F,.6),0.,gradient_direction='ascent');v=(v*st+lo).astype(np.float32);f=f.astype(np.int32);v,f=parts(v,f,.2)
    v,f=fs.simplify(v,f,target_count=5200);v,f=v.astype(np.float32),f.astype(np.int32)
    vol=np.einsum('ij,ij->i',v[f[:,0]]-v.mean(0),np.cross(v[f[:,1]]-v.mean(0),v[f[:,2]]-v.mean(0))).sum()
    return v,f,J,r,size,(m,mf,mb),vol
def open_at(v,f,c,d,seed=None,near=None):
    """cut a surface with a plane, drop what lies beyond (or behind, for the hand) and lay the edge on the plane. Returns the edge as one ordered ring"""
    s=(v-c)@d;gone=s>0
    if seed is not None:
        n=len(v);k=gone[f].sum(1)>=1;ff=f[k];g_=coo_matrix((np.ones(len(ff)*3),(np.r_[ff[:,0],ff[:,1],ff[:,2]],np.r_[ff[:,1],ff[:,2],ff[:,0]])),shape=(n,n)).tocsr();sel=gone.copy();sub_=g_[sel][:,sel];_,l=connected_components(sub_,directed=False);id_=np.where(sel)[0];o=np.linalg.norm(v[id_]-seed,axis=1).argmin();gone=np.zeros(n,bool);gone[id_[l==l[o]]]=True
    f=f[~gone[f].any(1)];e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);key=lambda q:np.sort(q,1)[:,0].astype(np.int64)*len(v)+np.sort(q,1)[:,1];ks=key(e);u,inv,ct=np.unique(ks,return_inverse=True,return_counts=True);b=e[ct[inv]==1];nx={}
    for a_,b_ in b: nx.setdefault(a_,[]).append(b_)
    rings=[]
    while nx:
        a_=next(iter(nx));r_=[a_]
        while r_[-1] in nx:
            q=nx[r_[-1]].pop()
            if not nx[r_[-1]]: del nx[r_[-1]]
            if q==r_[0]: break
            r_.append(q)
        rings.append(r_)
    good=[r_ for r_ in rings if len(r_)>8 and np.abs((v[r_]-c)@d).max()<30];ring=max(good,key=lambda r_:len(r_)) if near is None else min(good,key=lambda r_:np.linalg.norm(v[r_].mean(0)-near)-len(r_));v=v.copy();rg=np.array(ring);v[rg]-=np.outer((v[rg]-c)@d,d);return v,f,rg,gone
def graft(g):
    d=dict(np.load(f'{S}gen/{g}-rig.npz'));names=[str(x) for x in d['names']];c=G[g];hh,foot,cx=float(d['hh']),float(d['foot']),float(d['cx']);px=d['px'].astype(float);f=d['f'];J0=d['j'].copy();W_=np.zeros((len(px),len(names)+30));np.put_along_axis(W_,d['jt'],d['w'],1)
    par=list(d['par'])
    for s in'LR':
        for i,n in enumerate(FN):
            for k in(1,2,3):
                nm=f'{s}_{n}{k}'
                if nm not in names: names.append(nm);J0=np.vstack([J0,[0,0,0]]);par.append(-1)
        for i,n in enumerate(FN):
            for k in(1,2,3): par[names.index(f'{s}_{n}{k}')]=names.index(f'{s}_Hand') if k==1 else names.index(f'{s}_{n}{k-1}')
    ix={n:i for i,n in enumerate(names)};N=len(names);W_=W_[:,:N]
    for s in'LR':
        for n in('Mid1','Mid2'): W_[:,ix[f'{s}_Hand']]+=W_[:,ix[f'{s}_{n}']];W_[:,ix[f'{s}_{n}']]=0
    ex={k:d[k].astype(float) for k in('soft','sway','head','cloth')};hand=np.zeros(len(px),int);HF=np.zeros((len(px),2));HB=np.zeros((len(px),2));rad={}
    for s in'LR':
        m,_,_=marks2(g,s);w0=np.array(M[g]['wr'+s],float)*K;B,r,side,dn=axes(m);at=c.get('wrist',{}).get(s,1.0) # how many finger widths behind the palm's middle the arm is cut
        cp=np.r_[m['pm']-dn*r*(1.9+at),0];ld=un(cp[:2]-w0) if False else un(dn*.75+un(m['pm']-np.array(M[g]['el'+s],float)*K)*.25);n3=np.r_[ld,0]
        nearv=np.linalg.norm(px[:,:2]-cp[:2],axis=1)<2.5*r;z0=np.percentile(px[nearv,2],[4,96]).mean();cp[2]=z0
        px,f,ring,gone=open_at(px,f,cp,n3,np.r_[m['pm']+dn*2*r,z0],cp)
        q=px[ring];lc=q.mean(0);lc-=n3*((lc-cp)@n3);ax=np.array([-ld[1],ld[0],0.]);lr=[np.percentile(np.abs((q-lc)@ax),90),np.percentile(np.abs(q[:,2]-lc[2]),90)];print(g,s,'finger half width',round(r,1),'wrist',np.round(lr,1),'ring',len(ring),'cut',int(gone.sum()))
        cuff=s in c.get('cuff','')
        lr=[1.75*r,1.45*r] if cuff else [min(lr[0],3.2*r),min(lr[1],2.6*r)]
        v,hf,J,r,size,mk,vol=sculpt(g,s,z0,((lc[0],lc[1]),lr,ld),1.6 if cuff else 0.);v=v.astype(float)
        if vol>0: hf=hf[:,::-1]
        gap=.55*r if not cuff else -1.5*r;hc=np.array([lc[0],lc[1],0.])+n3*gap;v,hf,hr,_=(v,hf,None,None) if cuff else open_at(v,hf,hc,-n3,None,hc)
        # which finger, how far along: weights
        u_=np.zeros((len(v),N));dist=np.zeros((len(v),5));t1=[]
        for i in range(5): dist[:,i]=np.min([cone(v,J[i,a],J[i,a+1],size[i],size[i]*.85) for a in range(3)],0)
        far=np.exp(-np.clip(dist-dist.min(1,keepdims=True),0,None)/(.16*r));far/=far.sum(1,keepdims=True);palm=np.zeros(len(v))
        for i in range(5):
            k=size[i];d1,d2,d3=[un(J[i,a+1]-J[i,a]) for a in range(3)];a1=ss(-.8*k,(1.1 if i else 1.6)*k,(v-J[i,0])@d1);a2=ss(-.62*k,.62*k,(v-J[i,1])@un(d1+d2));a3=ss(-.55*k,.55*k,(v-J[i,2])@un(d2+d3));a1=np.maximum(a1,a2);a2=np.maximum(a2,a3)
            u_[:,ix[f'{s}_{FN[i]}1']]=far[:,i]*(a1-a2);u_[:,ix[f'{s}_{FN[i]}2']]=far[:,i]*(a2-a3);u_[:,ix[f'{s}_{FN[i]}3']]=far[:,i]*a3
        al=(v-np.array([lc[0],lc[1],0.]))@n3;fo=.5*ss(2.2*r,-.5*r,al);rest=1-u_.sum(1);u_[:,ix[f'{s}_Hand']]=rest*(1-fo);u_[:,ix[f'{s}_Forearm']]=rest*fo
        v[:,2]+=z0;J[...,2]+=z0
        # where each spot is painted on the two drawings
        def land(q): B_,r_,sd_,dn_=axes(q);D_,_,_,_=digits(q,g=='SEKHMET');o=[D_[i,a] for i in range(5) for a in range(1,5)]+[x for x in q['V']]+[q['pm'],q['pm']-dn_*r_*2.4,q['pm']-dn_*r_*2.4+sd_*r_*2,q['pm']-dn_*r_*2.4-sd_*r_*2,q['pm']-dn_*r_*5];return np.array(o)
        A_=land(mk[0]);tf=RBFInterpolator(A_,land(mk[1]),kernel='thin_plate_spline',smoothing=20)(v[:,:2]);tb=RBFInterpolator(A_,land(mk[2]),kernel='thin_plate_spline',smoothing=20)(v[:,:2])
        # sew: walk both rings together
        if cuff: # the sleeve is open: its edge turns in to a dark hollow and the wrist comes out of it
            o=len(px);cn=np.array([lc[0],lc[1],z0]);R0=np.array(ring);v0=px[R0];rm=[cn+(v0-cn)*k_-n3*z_*r for k_,z_ in((.90,.0),(.84,.5),(.5,1.2))];nr_=len(R0);pts=np.vstack(rm+[(cn-n3*1.4*r)[None]]);idx=[R0]+[o+i_*nr_+np.arange(nr_) for i_ in range(3)];Z=[]
            for a_,b_ in zip(idx,idx[1:]):
                for i_ in range(nr_): j_=(i_+1)%nr_;Z+=[(a_[j_],a_[i_],b_[i_]),(a_[j_],b_[i_],b_[j_])]
            for i_ in range(nr_): Z.append((idx[-1][(i_+1)%nr_],idx[-1][i_],o+3*nr_))
            u0=W_[R0].mean(0);px=np.vstack([px,pts]);W_=np.vstack([W_,np.vstack([W_[R0]]*3+[u0[None]])]);hand=np.r_[hand,np.full(len(pts),3)];HF=np.vstack([HF,np.zeros((len(pts),2))]);HB=np.vstack([HB,np.zeros((len(pts),2))]);f=np.vstack([f,np.array(Z)])
            for k in ex: ex[k]=np.r_[ex[k],np.zeros(len(pts))]
            o=len(px);cen=cn;px=np.vstack([px,v]);W_=np.vstack([W_,u_]);hand=np.r_[hand,np.full(len(v),1 if s=='R' else 2)];HF=np.vstack([HF,tf]);HB=np.vstack([HB,tb]);f=np.vstack([f,hf+o])
            for k in ex: ex[k]=np.r_[ex[k],np.zeros(len(v))]
            tw=lambda q:np.array([(q[0]-cx)/hh,(foot-q[1])/hh,q[2]/hh])
            for i in range(5):
                for a in range(3): J0[ix[f'{s}_{FN[i]}{a+1}']]=tw(J[i,a])
            J0[ix[f'{s}_Hand']]=tw(cen-n3*r*.2);rad[s]=[r/hh,float(((J[2,0]+J[3,0])/2-cen)@n3)/hh];continue
        o=len(px);cen=np.array([lc[0],lc[1],z0]);an=lambda q:np.arctan2(q[:,2]-z0,(q-cen)@ax)
        ra,rb=list(ring),list(hr);aa,ab=an(px[ring]),an(v[hr])
        if np.unwrap(aa)[-1]<np.unwrap(aa)[0]: ra=ra[::-1];aa=aa[::-1];fl_=True
        else: fl_=False
        if np.unwrap(ab)[-1]<np.unwrap(ab)[0]: rb=rb[::-1];ab=ab[::-1]
        i0=int(np.argmin(aa));ra=ra[i0:]+ra[:i0];aa=np.unwrap(np.r_[aa[i0:],aa[:i0]]);i0=int(np.argmin(np.abs(np.angle(np.exp(1j*(ab-aa[0]))))));rb=rb[i0:]+rb[:i0];ab=np.unwrap(np.r_[ab[i0:],ab[:i0]]);ab+=2*np.pi*np.round((aa[0]-ab[0])/(2*np.pi));ra.append(ra[0]);aa=np.r_[aa,aa[0]+2*np.pi];rb.append(rb[0]);ab=np.r_[ab,ab[0]+2*np.pi]
        i=k=0;Z=[]
        while i<len(ra)-1 or k<len(rb)-1:
            if k==len(rb)-1 or (i<len(ra)-1 and aa[i+1]<=ab[k+1]): t=(ra[i],ra[i+1],rb[k]+o);i+=1
            else: t=(ra[i],rb[k+1]+o,rb[k]+o);k+=1
            Z.append(t[::-1] if fl_ else t)
        Z=np.array(Z,np.int64);allp=np.vstack([px,v]);nz=np.cross(allp[Z[:,1]]-allp[Z[:,0]],allp[Z[:,2]]-allp[Z[:,0]]);out=allp[Z].mean(1)-cen;out-=np.outer(out@n3,n3)
        if np.einsum('ij,ij->i',nz,out).sum()>0: Z=Z[:,::-1]
        px=allp;f=np.vstack([f,hf+o,Z]).astype(np.int32);W_=np.vstack([W_,u_]);hand=np.r_[hand,np.full(len(v),1 if s=='R' else 2)];HF=np.vstack([HF,tf]);HB=np.vstack([HB,tb])
        for k in ex: ex[k]=np.r_[ex[k],np.zeros(len(v))]
        # melt the seam
        n=len(px);e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);L=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(n,n)).tocsr();L.data[:]=1;dg=np.maximum(np.asarray(L.sum(1)).ravel(),1)[:,None]
        s_=(px-cen)@n3;nr=np.linalg.norm(px-cen,axis=1)<4.5*r;ws=(ss(1.5*r,.3*r,np.abs(s_-gap/2))*nr)[:,None]
        for _ in range(14): px=px+.55*ws*((L@px)/dg-px)
        for _ in range(8): W_=W_*(1-.6*ws)+.6*ws*(L@W_)/dg
        tw=lambda q:np.array([(q[0]-cx)/hh,(foot-q[1])/hh,q[2]/hh])
        for i in range(5):
            for a in range(3): J0[ix[f'{s}_{FN[i]}{a+1}']]=tw(J[i,a])
        J0[ix[f'{s}_Hand']]=tw(np.array([lc[0],lc[1],z0])-n3*r*.2);rad[s]=[r/hh,float(((J[2,0]+J[3,0])/2-cen)@n3)/hh]
    use=np.zeros(len(px),bool);use[f]=True;mp=np.cumsum(use)-1;f=mp[f].astype(np.int32);px=px[use];W_=W_[use];W_/=W_.sum(1,keepdims=True)+1e-9;o=np.argsort(-W_,1)[:,:4];wt=np.take_along_axis(W_,o,1);wt/=wt.sum(1,keepdims=True)
    P=np.c_[(px[:,0]-cx)/hh,(foot-px[:,1])/hh,px[:,2]/hh].astype(np.float32);d.update(P=P,f=f,px=px.astype(np.float32),j=J0,names=np.array(names),par=np.array(par),w=wt,jt=o,hand=hand[use],HF=HF[use],HB=HB[use],soft=ex['soft'][use],sway=ex['sway'][use],head=ex['head'][use]>.5,cloth=ex['cloth'][use],grip=json.dumps(rad))
    np.savez(f'{S}gen/{g}-hand.npz',**d);log('hands on',len(f),'triangles')
def view(gs):
    from r3d import rast
    R=[]
    for g in gs:
        d=np.load(f'{S}gen/{g}-hand.npz');px,f=d['px'].astype(float),d['f'];nn=vnorm((px*[1,-1,1]).astype(np.float32),f);row=[]
        for h in(1,2):
            c=px[d['hand']==h].mean(0);k=1.35
            for yaw in(0,180,90 if h==1 else -90):
                a=np.radians(yaw);Q=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);q=(px-c)@Q.T;m=nn@Q.T;z,i,b=rast(np.c_[q[:,0]*k+170,q[:,1]*k+190,q[:,2]*k].astype(np.float32),f,340,380);on=i>=0;t=f[i[on]];w=np.c_[1-b[on].sum(1),b[on]][...,None];N_=(m[t]*w).sum(1);im=np.full((380,340,3),90.);im[on]=(np.array([225,190,165])*(.35+.65*np.clip(N_@[.35,.5,.79],0,1))[:,None]);row.append(im)
        R.append(np.hstack(row))
    Image.fromarray(np.vstack(R).astype(np.uint8)).save(S+'gen/handview.jpg',quality=90)
if __name__=='__main__':
    if sys.argv[1]=='view': view(sys.argv[2:])
    else: graft(sys.argv[1])
