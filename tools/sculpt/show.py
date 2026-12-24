import sys,numpy as np,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from r3d import *;from PIL import Image
out,size,rx,*fs=sys.argv[1:];rows=[]
for F in fs:
    d=np.load(F);v,f=d['v'],d['f'];yaws=[0,45,90,180,270] 
    if rx!='0': a=np.radians(float(rx));c,s=np.cos(a),np.sin(a);v=v@np.array([[1,0,0],[0,c,-s],[0,s,c]]).T.astype(np.float32)
    rows.append(np.hstack([view(v,f,y,int(size),d['c'] if 'c' in d else None) for y in yaws]))
Image.fromarray(np.vstack(rows)).save(out)
