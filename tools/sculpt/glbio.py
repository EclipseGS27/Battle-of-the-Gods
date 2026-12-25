# Reads the pieces of a .glb: its skin, joints and picture.
import json,struct,io,numpy as np
from PIL import Image
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[28+n:]
def acc(j,B,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c=NC[a['type']];d=CT[a['componentType']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
    st=v.get('byteStride')
    if st and st!=c*np.dtype(d).itemsize: return np.lib.stride_tricks.as_strided(np.frombuffer(B,d,offset=o,count=(a['count']-1)*st//np.dtype(d).itemsize+c),(a['count'],c),(st,np.dtype(d).itemsize)).copy()
    return np.frombuffer(B,d,a['count']*c,o).reshape(a['count'],c).copy()
def img(j,B): v=j['bufferViews'][j['images'][0]['bufferView']];return Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
def mesh(p):
    j,B=load(p);q=j['meshes'][0]['primitives'][0];A={k:acc(j,B,i) for k,i in q['attributes'].items()};return j,B,A,acc(j,B,q['indices']).reshape(-1,3).astype(int)
def joints(j,B):
    s=j['skins'][0];m=acc(j,B,s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);return [j['nodes'][i]['name'] for i in s['joints']],np.linalg.inv(m)[:,:3,3]
