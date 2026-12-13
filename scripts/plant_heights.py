"""Height above ground and low-return envelope on the Homewood metre grid."""
import numpy as np, laspy, glob, json
from pyproj import Transformer
from scipy import ndimage as nd
d=json.load(open('references/gis/campus.json'))
project=Transformer.from_crs(26918,4326,always_xy=True)
def local(x,z):
    return (np.array(project.transform(x,z))-d['origin'])*d['scale']*[1,-1]
a=local(360000,4355000)
b=(local(361000,4355000)-a)/1000
c=(local(360000,4356000)-a)/1000
files=glob.glob('/tmp/??????.laz.full')
assert len(files)==4
low=np.full((1500,1000),200,np.float32)
top=np.zeros_like(low)
under=np.zeros_like(low)
for file in files:
 with laspy.open(file) as f:
  for las in f.chunk_iterator(600000):
   u=las.x-360000;v=las.y-4355000
   x=np.floor(a[0]+u*b[0]+v*c[0]+500).astype(int)
   z=np.floor(a[1]+u*b[1]+v*c[1]+800).astype(int)
   y=np.array(las.z)
   ok=(x>=0)&(z>=0)&(x<1000)&(z<1500)
   g=ok&(las.classification==2)
   np.minimum.at(low,(z[g],x[g]),y[g])
   np.maximum.at(top,(z[ok],x[ok]),y[ok])
   valid=ok&(las.number_of_returns>1)
   np.maximum.at(under,(z[valid],x[valid]),y[valid])
low=low[tuple(nd.distance_transform_edt(low==200,return_distances=False,return_indices=True))]
np.savez('/tmp/hw-plant-height.npz',top=top-low,returns=under-low)
