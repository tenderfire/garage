"""Orthographic reference builder. Local axes in mm. See api.txt."""
import math, numpy as np
from math import cos,sin,pi,radians
from scipy.spatial import ConvexHull
from scipy.spatial.transform import Rotation
from functools import lru_cache
assemblies=[]
colors=dict(steel='#8596a7',silver='#c6d0dc',dark='#475567',black='#232d3b',rubber='#333b48',coal='#3a4655',white='#e1e9ed',red='#cb4839',orange='#ef762d',yellow='#f8b919',blue='#257ac3',teal='#087d82',bronze='#b88854',glass='#8abccf',paper='#f2e7cb')
def assembly(code,title,note=''):
    assemblies.append(dict(code=code,title=title,note=note,parts=[]))
def part(code,title,note='',pivot=None,axis=None,ref=None):
    assemblies[-1]['parts'].append(dict(code=code,title=title,note=note,pivot=pivot,axis=axis,ref=ref,meshes=[]))
def mesh(vertices,faces,color='steel'):
    vs=np.array(vertices,float).reshape((-1,3))
    if isinstance(faces,np.ndarray) and faces.shape[1]==3:
        fs=faces.astype(np.int32)
    else: fs=np.asarray([(f[0],f[i],f[i+1]) for f in faces for i in range(1,len(f)-1)],dtype=np.int32)
    assert np.isfinite(vs).all() and fs.min()>=0 and fs.max()<len(vs)
    assemblies[-1]['parts'][-1]['meshes'].append((vs,fs,color))
def xyz(v):return np.array(v,float)
def unit(v):return xyz(v)/max(np.linalg.norm(v),1e-14)
def ax(axis):return np.eye(3)['XYZ'.index(axis.upper())] if isinstance(axis,str) else unit(axis)
def hull(v,color):
    v=np.unique(np.round(v,9),axis=0)
    h=ConvexHull(v)
    f=h.simplices.copy()
    a,b,c=v[f].transpose(1,0,2)
    mask=(np.cross(b-a,c-a)*h.equations[:,:3]).sum(axis=1)<0
    f[mask]=f[mask][:,::-1]
    mesh(v,f,color)
def box(c,size,color='steel',r=0,rot=None):
    s=xyz(size)*.5
    k=min(r,min(s)*.999)
    signs=np.array([[a,b,d] for a in (-1,1) for b in (-1,1) for d in (-1,1)])
    if k>0:
        u=np.array([[i,j,3-i-j] for i in range(4) for j in range(4-i)])
        dirs=u/np.linalg.norm(u,axis=1)[:,None]
        v=((s-k+k*dirs[:,None,:])*signs[None,:,:]).reshape((-1,3))
    else:v=s*signs
    if rot is not None:v=Rotation.from_euler('xyz',rot,degrees=True).apply(v)
    hull(v+c,color)
@lru_cache(maxsize=256)
def quads(m,n,loop):
    ids=np.arange(m*n).reshape((m,n))
    a=ids if loop else ids[:-1]
    b=np.roll(ids,-1,axis=0) if loop else ids[1:]
    c=np.roll(b,-1,axis=1);d=np.roll(a,-1,axis=1)
    return np.stack((a,d,c,a,c,b),axis=-1).reshape((-1,3))
def loft(rows,color='steel',loop=False,caps=True):
    rows=np.asarray(rows,float)
    m,n=rows.shape[:2]
    faces=quads(m,n,loop)
    v=rows.reshape((-1,3))
    if not loop and caps:
        a=np.arange(n);b=np.roll(a,-1)
        faces=np.concatenate([faces,np.stack([a+n*(m-1),b+n*(m-1),a*0+m*n+1],axis=1),np.stack([b,a,a*0+m*n],axis=1)])
        v=np.vstack((v,rows[0].mean(0),rows[-1].mean(0)))
    mesh(v,faces,color)
def circle(axis,n):
    k=ax(axis)
    i=np.eye(3)[np.argmin(np.abs(k))]
    p=unit(i-i.dot(k)*k)
    q=np.cross(k,p)
    t=np.arange(n)*(2*np.pi/n)
    return np.cos(t[:,None])*p+np.sin(t[:,None])*q
def cone(a,b,r1,r2,color='steel',n=32):
    v=xyz(b)-a
    if np.linalg.norm(v)<1e-8:return
    q=circle(v,n)
    loft([a+q*r1,b+q*r2],color)
def cyl(a,b,r,color='steel',n=32):cone(a,b,r,r,color,n)
def ring(a,b,ro,ri,color='steel',n=48):
    if ri<=1.e-7:return cyl(a,b,ro,color,n)
    v=xyz(b)-a
    if np.linalg.norm(v)<1e-8:return
    q=circle(v,n)
    loft([a+q*ro,b+q*ro,b+q*ri,a+q*ri],color,True)
def lathe(c,profile,color='steel',axis='Z',n=64):
    z=ax(axis); q=circle(z,n)
    loft([c+z*h+q*r for r,h in profile],color,True)
def torus(c,R,r,color='steel',axis='Z',n=48,m=12):
    lathe(c,[(R+r*cos(a),r*sin(a)) for a in np.arange(m)*2*pi/m],color,axis,n)
def sphere(c,r,color='steel',n=16):
    q=circle('Z',n)
    loft([c+(q*cos(t)+np.array([0,0,sin(t)]))*r for t in np.linspace(-pi/2,pi/2,max(n//2+1,5))],color,False,False)
def tube(points,r,color='steel',n=12):
    pp=np.asarray(points,float)
    pp=pp[np.r_[True,np.linalg.norm(np.diff(pp,axis=0),axis=1)>1.e-7]]
    if len(pp)<2:return
    path=[pp[0]]
    for a,b,c in zip(pp,pp[1:],pp[2:]):
        if np.dot(unit(b-a),unit(c-b))<.945:
            s=min(r*1.6,.41*np.linalg.norm(a-b),.41*np.linalg.norm(c-b))
            p=b+s*unit(a-b);q=b+s*unit(c-b)
            path.extend([(1-t)**2*p+2*t*(1-t)*b+t*t*q for t in np.linspace(0,1,6)])
        else:path.append(b)
    path.append(pp[-1])
    rows=[]
    for i,b in enumerate(path):
        k=unit(path[min(len(path)-1,i+1)]-path[max(0,i-1)])
        if i==0: u=circle(k,n)[0]
        u=unit(u-u.dot(k)*k)
        if np.linalg.norm(u)<.01:u=circle(k,n)[0]
        t=np.arange(n)*2*pi/n
        rows.append(b+r*(u*np.cos(t[:,None])+np.cross(k,u)*np.sin(t[:,None])))
    loft(rows,color)
def poly(points,lo,hi,color='steel',axis='Z'):
    pts=np.asarray(points,float)
    if np.allclose(pts[0],pts[-1]):pts=pts[:-1]
    pts=pts[np.linalg.norm(pts-np.roll(pts,1,axis=0),axis=1)>1.e-7]
    n=len(pts)
    def cross(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
    if cross(pts,np.roll(pts,-1,axis=0)).sum()<0:pts=pts[::-1]
    vi=list(range(n));fs=[]
    while len(vi)>3:
        for i,j in enumerate(vi):
            x,y,z=vi[i-1],j,vi[(i+1)%len(vi)]
            a,b,c=pts[[x,y,z]]
            if cross(b-a,c-b)<=1.e-8:continue
            u=pts[[t for t in vi if t not in (x,y,z)]]
            if ((cross(b-a,u-a)>=-1.e-8)&(cross(c-b,u-b)>=-1.e-8)&(cross(a-c,u-c)>=-1.e-8)).any():continue
            fs.append([x,y,z]);vi.pop(i);break
        else:fs.extend([[vi[0],vi[i],vi[i+1]] for i in range(1,len(vi)-1)]);vi=[];break
    if len(vi)==3:fs.append(vi)
    fs=np.array(fs)
    v=np.concatenate([np.insert(pts,'XYZ'.index(axis),h,axis=1) for h in (lo,hi)])
    f=np.vstack((quads(2,n,False),fs[:,::-1],fs+n))
    mesh(v,f[:,::-1] if axis=='Y' else f,color)
