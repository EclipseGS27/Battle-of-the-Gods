import cv2,numpy as np
S=__import__('os').environ['SCULPT']+'/'
for g in ['ZEUS','ANUBIS','POSEIDON','MARS','JANUS','SEKHMET']:
    a=cv2.imread(f'{S}cut/{g}-FRONT.png',-1);b=cv2.imread(f'{S}cut/{g}-FRONT-SOFT.png',-1)
    ia=a[...,3]>128;ib=b[...,3]>128;print(g,'iou',(ia&ib).sum()/(ia|ib).sum())
    if g=='ZEUS': b[...,3]=np.maximum(b[...,3],cv2.erode(a[...,3],np.ones((3,3))));cv2.imwrite(f'{S}cut/{g}-FRONT-SOFT.png',b)
