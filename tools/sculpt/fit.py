# Line a mesh up with a drawing: (scale, tx, ty) then a smooth warp of the drawing that brings outlines together.
import numpy as np,cv2,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from r3d import *
from scipy.optimize import minimize
R={'FRONT':(1,0),'BACK':(-1,0),'LEFT':(0,1),'RIGHT':(0,-1)}
def turn(v,view):
    # screen x (right), y up, depth toward the viewer. LEFT = body faces the left edge of the picture
    x,y,z=v.T
    return {'FRONT':np.c_[x,y,z],'BACK':np.c_[-x,y,-z],'LEFT':np.c_[-z,y,x],'RIGHT':np.c_[z,y,-x]}[view]
def sil(q,f,k,t,w,h):
    p=np.c_[q[:,0]*k+t[0],t[1]-q[:,1]*k,q[:,2]*k];return rast(p,f,w,h)
def place(v,f,view,alpha,free_scale=True):
    h,w=alpha.shape;a=alpha>128;q=turn(v,view);ys,xs=np.where(a);y0,y1=ys.min(),ys.max()+1
    k=(y1-y0)/(q[:,1].max()-q[:,1].min());t=np.array([(xs.min()+xs.max()+1)/2-k*(q[:,0].min()+q[:,0].max())/2,y1+k*q[:,1].min()])
    s=4;A=a[::s,::s]
    def cost(p):
        kk=k*(1+p[0]*.01);z,i,_=sil(q,f,kk/s,(t+p[1:]*4)/s,A.shape[1],A.shape[0]);m=i>=0;return 1-(m&A).sum()/(m|A).sum()
    r=minimize(cost,[0,0,0],method='Nelder-Mead',options=dict(initial_simplex=[[0,0,0],[2,0,0],[0,3,0],[0,0,3]],maxiter=70,xatol=.05,fatol=1e-4))
    return k*(1+r.x[0]*.01),t+r.x[1:]*4,1-r.fun
