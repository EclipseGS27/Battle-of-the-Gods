# TripoSG (MIT) shape model, written out from its weights for the processor.
import sys,time,math,numpy as np,torch,torch.nn.functional as F
from safetensors import safe_open
from PIL import Image
S=__import__('os').environ['SCULPT']+'/';R=S+'hf/triposg/';B=torch.bfloat16
def load(p,dt,filt=lambda k:True):
    f=safe_open(p,'pt');return {k:f.get_tensor(k).to(dt) for k in f.keys() if filt(k)}
def ln(x,w,k): return F.layer_norm(x.float(),(x.shape[-1],),w[k+'.weight'].float(),w[k+'.bias'].float(),1e-5 if 0 else 1e-6).to(x.dtype)
def lin(x,w,k): return F.linear(x,w[k+'.weight'],w.get(k+'.bias'))
def rms(x,g): return (x.float()*torch.rsqrt(x.float().pow(2).mean(-1,keepdim=True)+1e-6)*g.float()).to(x.dtype)
def attn(x,c,w,k,h):
    q,kk,v=[lin(a,w,f'{k}.to_{n}') for a,n in((x,'q'),(c,'k'),(c,'v'))]
    # weights are packed per head: heads are split first, then q/k/v (self) or k/v (cross)
    if x is c: q,kk,v=torch.cat([q,kk,v],-1).unflatten(-1,(h,-1)).chunk(3,-1)
    else: q=q.unflatten(-1,(h,-1));kk,v=torch.cat([kk,v],-1).unflatten(-1,(h,-1)).chunk(2,-1)
    q,kk,v=[t.transpose(1,2) for t in(q,kk,v)]
    if k+'.norm_q.weight' in w: q=rms(q,w[k+'.norm_q.weight']);kk=rms(kk,w[k+'.norm_k.weight'])
    return lin(F.scaled_dot_product_attention(q,kk,v).transpose(1,2).flatten(2),w,k+'.to_out.0')
def ff(x,w,k): return lin(F.gelu(lin(x,w,k+'.net.0.proj')),w,k+'.net.2')
def dit(x,t,c,w):
    d=2048;e=torch.exp(-math.log(10000)*torch.arange(d//2)/(d//2))*t
    e=torch.cat([e.sin(),e.cos()])[None,None].expand(x.shape[0],1,-1).to(B)
    e=lin(F.gelu(lin(e,w,'time_proj.linear_1')),w,'time_proj.linear_2')
    n=x.shape[1];x=torch.cat([e,lin(x.to(B),w,'proj_in')],1);sk=[]
    for i in range(21):
        k=f'blocks.{i}.'
        if i>10: x=ln(lin(torch.cat([sk.pop(),x],-1),w,k+'skip_linear'),w,k+'skip_norm')
        y=ln(x,w,k+'norm1');x=x+attn(y,y,w,k+'attn1',16)
        x=x+attn(ln(x,w,k+'norm2'),c,w,k+'attn2',16);x=x+ff(ln(x,w,k+'norm3'),w,k+'ff')
        if i<10: sk.append(x)
    return lin(ln(x,w,'norm_out'),w,'proj_out')[:,-n:].float()
def dino(ims):
    from transformers import Dinov2Model
    m=Dinov2Model.from_pretrained(R+'image_encoder_dinov2').eval().float();o=[]
    for im in ims:
        a=np.asarray(im.resize((256,256),Image.BICUBIC).crop((16,16,240,240)),np.float32)/255
        a=(a-[.485,.456,.406])/[.229,.224,.225];o.append(torch.tensor(a).permute(2,0,1).float())
    return m(torch.stack(o)).last_hidden_state
def prep(f):
    im=Image.open(f);a=np.asarray(im)[...,3]>128;y,x=np.where(a);b=(x.min(),y.min(),x.max()+1,y.max()+1)
    im=im.crop(b);n=int(max(im.size)/.8);o=Image.new('RGB',(n,n),(255,255,255));o.paste(im,((n-im.width)//2,(n-im.height)//2),im);return o
def decode(z,w,res=int(__import__('os').environ.get('RES','512'))):
    h=lin(z.to(B),w,'post_quant')
    for i in range(16):
        k=f'decoder.blocks.{i}.';y=ln(h,w,k+'norm1');h=h+attn(y,y,w,k+'attn1',8);h=h+ff(ln(h,w,k+'norm3'),w,k+'ff')
    k='decoder.blocks.16.';hc=ln(h,w,k+'attn2.norm_cross')
    fr=2.**torch.arange(8)
    def q(p):
        o=[]
        for c in p.split(60000):
            e=(c[...,None]*fr).flatten(-2);e=torch.cat([c,e.sin(),e.cos()],-1)[None].to(B)
            x=lin(e,w,'decoder.proj_query');x=x+attn(ln(x,w,k+'norm2'),hc,w,k+'attn2',8);x=x+ff(ln(x,w,k+'norm3'),w,k+'ff')
            o.append(lin(ln(x,w,'decoder.norm_out').float(),{a:v.float() for a,v in w.items() if 'proj_out' in a},'decoder.proj_out')[0,:,0])
        return torch.cat(o)
    B0=1.005;r=128;g=torch.linspace(-B0,B0,r+1);v=q(torch.stack(torch.meshgrid(g,g,g,indexing='ij'),-1).reshape(-1,3)).reshape(r+1,r+1,r+1)
    while r<res:
        r*=2;up=F.interpolate(v[None,None],size=(r+1,)*3,mode='trilinear',align_corners=True)[0,0]
        s=(v>0).float()[None,None];ed=(F.max_pool3d(s,3,1,1)!=-F.max_pool3d(-s,3,1,1)).float()
        ed=F.interpolate(ed,size=(r+1,)*3,mode='nearest');ed=F.max_pool3d(ed,3,1,1)[0,0]>0
        i=ed.nonzero();g=torch.linspace(-B0,B0,r+1);up[ed]=q(g[i]);v=up
    return v.numpy(),B0
@torch.inference_mode()
def main(out,seed,steps,cfg,files,weights):
    torch.set_num_threads(4);t0=time.time();c=dino([prep(f) for f in files]).to(B);print('dino',time.time()-t0,flush=True)
    w=load(R+'transformer/diffusion_pytorch_model.safetensors',B);print('loaded',time.time()-t0,flush=True)
    x=torch.randn(1,2048,64,generator=torch.Generator().manual_seed(seed));sg=torch.linspace(1,0,steps+1);wt=torch.tensor(weights)[:,None,None]
    for a,b in zip(sg[:-1],sg[1:]):
        n=len(files);v=dit(x.expand(n+1,-1,-1),a*1000,torch.cat([c,torch.zeros_like(c[:1])]),w);u=v[-1:];p=(v[:-1]*wt).sum(0,True)
        x=x+(a-b)*(u+cfg*(p-u))
    print('sampled',time.time()-t0,x.std().item(),flush=True);del w
    from skimage.measure import marching_cubes
    np.save(out.replace('.npz','_z.npy'),x.numpy())
    vol,B0=decode(x,load(R+'vae/diffusion_pytorch_model.safetensors',B,lambda k:not k.startswith('enc')))
    print('decoded',time.time()-t0,vol.min(),vol.max(),(vol>0).mean(),flush=True)
    s=1 if (vol[0]>0).mean()<.5 else -1
    V,Fc,_,_=marching_cubes(vol*s,0);V=V/(vol.shape[0]-1)*2*B0-B0
    np.savez(out,v=V.astype(np.float32),f=Fc[:,::-1].astype(np.int32));print(out,V.shape,Fc.shape,V.min(0),V.max(0),time.time()-t0)
if __name__=='__main__':
    a=sys.argv;fs=[x.split('=') for x in a[5:]];main(a[1],int(a[2]),int(a[3]),float(a[4]),[f[0] for f in fs],[float(f[1]) for f in fs])
