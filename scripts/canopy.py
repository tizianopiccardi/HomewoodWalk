"""Estimate crown peaks from multiple returns above local ground. Input USGS MD_4County_D24 tiles."""
import numpy as np, shapely as s, json,laspy,glob
from scipy import ndimage as nd
from pyproj import Transformer
d=json.load(open('references/gis/campus.json'))
border=s.Polygon(json.load(open('public/data/border.json')))
buildings=s.union_all([s.Polygon(a,b).buffer(1.3) for a,b,*_ in d['buildings']])
paths=s.union_all([s.LineString(a).buffer(w*.49) for a,w,*_ in d['paths'] if len(a)>1])
allowed=border.difference(buildings).difference(paths)
s.prepare(allowed)
high=np.zeros((1500,1000),np.float32)
low=np.full_like(high,200)
multi=np.zeros_like(high)
origin=d['origin']
project=Transformer.from_crs(26918,4326,always_xy=True)
# Local affine transform of the UTM grid near Gilman
def local(x,z):
 lon,lat=project.transform(x,z)
 return np.array([(lon-origin[0])*d['scale'][0],(origin[1]-lat)*d['scale'][1]])
a=local(360000,4355000)
b=(local(361000,4355000)-a)/1000
c=(local(360000,4356000)-a)/1000
files=glob.glob('/tmp/??????.laz.full')
assert len(files)==4
for file in files:
 with laspy.open(file) as f:
  print(file,flush=True)
  for las in f.chunk_iterator(500000):
   u=las.x-360000;v=las.y-4355000
   x=np.floor(a[0]+u*b[0]+v*c[0]+500).astype(int)
   z=np.floor(a[1]+u*b[1]+v*c[1]+800).astype(int)
   y=np.array(las.z)
   ok=(x>=0)&(x<1000)&(z>=0)&(z<1500)&(las.classification!=7)&(las.classification!=18)
   g=ok&(las.classification==2)
   np.minimum.at(low,(z[g],x[g]),y[g])
   np.maximum.at(high,(z[ok],x[ok]),y[ok])
   m=ok&(las.number_of_returns>1)
   np.add.at(multi,(z[m],x[m]),1)
low=low[tuple(nd.distance_transform_edt(low==200,return_distances=False,return_indices=True))]
h=high-nd.gaussian_filter(low,1.5)
h[(h>38)|(h<0)]=0
density=nd.gaussian_filter(multi,1.8)
tops=nd.gaussian_filter(nd.maximum_filter(h,2),1)
peaks=np.argwhere((tops==nd.maximum_filter(tops,7))&(tops>4)&(density>.45))
trees=[]
for x,z in d['trees']:
 if border.contains(s.Point(x,z)) and not buildings.contains(s.Point(x,z)):
  i,j=round(z)+800,round(x)+500
  h0=float(tops[i-2:i+3,j-2:j+3].max())
  trees.append([x,z,round(h0,1) if h0>4 else 9,'osm'])
print('mapped',len(trees),'peaks',len(peaks))
for i,j in sorted(peaks,key=lambda ij:-tops[tuple(ij)]):
 x,z=float(j)-500,float(i)-800
 if not s.contains_xy(allowed,x,z):continue
 height=float(tops[i,j])
 if any((x-u)**2+(z-v)**2<max(4,.33*max(height,k))**2 for u,v,k,_ in trees):continue
 trees.append([x,z,round(height,1),'lidar'])
print('trees',len(trees),[t for t in trees if 0<t[0]<70 and 32<t[1]<110])
json.dump(trees,open('references/gis/trees.json','w'))
# Record a low roof percentile relative to the terrain around each wall.
roof={}
for ring,holes,old,name,*_,id in d['buildings']:
 p=s.Polygon(ring,holes).buffer(-1.6)
 if not name or p.is_empty or not border.contains(p.centroid):continue
 left,top,right,bottom=p.bounds
 x,z=np.meshgrid(np.arange(int(left),int(right)+1),np.arange(int(top),int(bottom)+1))
 keep=s.contains_xy(p,x+.5,z+.5)
 levels=high[z[keep]+800,x[keep]+500]
 levels=levels[levels>0]
 if len(levels)<30:continue
 ground=np.median([low[round(v)+800,round(u)+500] for u,v in ring])
 estimate=float(np.percentile(levels,23)-ground)
 roof[id]=[name,old,round(estimate,1)]
json.dump(roof,open('public/data/roofs.json','w'),indent=1)
