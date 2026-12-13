"""Sample the Homewood USGS MD_4County_D24 tiles. Heights in metres above the game's 55m datum.
Usage: python scripts/roof-levels.py /path/to/*.laz.full
"""
import json,sys
import laspy, shapely as s, numpy as np
from scipy.spatial import cKDTree
from pyproj import Transformer

data=json.load(open('public/data/campus.json'))
review=json.load(open('references/exterior/review.json'))
lon,lat=data['origin']
dx,dz=data['scale']
project=Transformer.from_crs(26918,4326,always_xy=True)
def local(u,v):
    a,b=project.transform(u,v)
    return np.array([(a-lon)*dx,(lat-b)*dz])
# Local linear transform within each 1km tile
points=[]
for file in sorted(sys.argv[1:]):
    with laspy.open(file) as f:
        u,v=f.header.mins[:2]+500
        p=local(u,v)
        a=(local(u+100,v)-p)/100
        b=(local(u,v+100)-p)/100
        for chunk in f.chunk_iterator(500000):
            ok=(chunk.number_of_returns==1)&~np.isin(chunk.classification,[2,7,18])
            i=np.asarray(chunk.x)[ok]-u
            j=np.asarray(chunk.y)[ok]-v
            x,z=(p[k]+i*a[k]+j*b[k] for k in (0,1))
            w,n,e,t=data['bounds']
            points.append(np.c_[x,z,np.asarray(chunk.z)[ok]-55][(x>w)&(x<e)&(z>n)&(z<t)])
points=np.concatenate(points)
tree=cKDTree(points[:,:2])
result={}
def profile(ring,holes):
    poly=s.Polygon(ring,holes)
    w,n,e,t=poly.bounds
    ids=tree.query_ball_point([(w+e)/2,(n+t)/2],np.hypot(e-w,t-n)/2)
    x,z,y=points[ids].T
    inside=s.contains_xy(poly.buffer(-.55),x,z)
    edge=y[inside&~s.contains_xy(poly.buffer(-1.75),x,z)]
    y=y[inside]
    if len(edge)<12:return None
    def levels(a,quantiles):
        return [round(float(h),2) for h in np.percentile(a,quantiles)]
    bins,idx=np.histogram(y,bins=np.arange(-55,130,.25))
    center=idx[np.argmax(np.convolve(bins,[1,1,1],'same'))]+.125
    peak=y[np.abs(y-center)<.4]
    return dict(count=len(y),edge=levels(edge,[20,50,80]),roof=levels(y,[10,50,90,99]),mode=levels(peak,[50])[0],share=round(len(peak)/len(y),2))
for ring,holes,_,name,_,_,_,ident in data['buildings']:
    if ident in review:
        result[ident]=profile(ring,holes)
        if ident in data['parts']:
            result[ident]['parts']=[profile(a,b) for a,b,*_ in data['parts'][ident]]
assert result.keys()==review.keys()
json.dump(result,open('references/exterior/roof-levels.json','w'),indent=1)
