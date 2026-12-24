from PIL import Image
S=__import__('os').environ['SCULPT']+'/'
# square boxes on the FRONT-SOFT picture (x0,y0,size): head, hair and collar
H={'ZEUS':(262,0,510),'ANUBIS':(312,0,400),'POSEIDON':(262,8,560),'MARS':(330,0,360),'JANUS':(320,10,360),'SEKHMET':(240,0,520)}
t=Image.new('RGB',(6*400,800),(120,160,120))
for i,(g,(x,y,s)) in enumerate(H.items()):
    for r,v in enumerate(('FRONT-SOFT','BACK')):
        im=Image.open(f'{S}cut/{g}-{v}.png');xx=x if r==0 else 1024-x-s
        c=im.crop((xx,y,xx+s,y+s));c.save(f'{S}cut/{g}-HEAD{"" if r==0 else "-BACK"}.png');q=c.resize((400,400));t.paste(q,(i*400,r*400),q)
t.save(S+'heads.jpg')
