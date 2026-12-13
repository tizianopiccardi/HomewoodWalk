"""Read Homewood stair landings from the same UTM 18N returns as the roof survey.
Usage: python scripts/stair-levels.py /path/to/*.laz.full > /tmp/stair-levels.json
"""
import sys, json, laspy
import numpy as np
from pyproj import Transformer
from scipy.spatial import cKDTree

data=json.load(open('public/data/campus.json'))
lon,lat=data['origin']
dx,dz=data['scale']
project=Transformer.from_crs(4326,26918,always_xy=True)
points=[]
for line,w,k,ident,_ in data['paths']:
    if k!='steps' or len(line)!=2: continue
    a,b=np.array(line)
    offset=.65*(b-a)/np.linalg.norm(b-a)
    for point in (a-offset,b+offset):
        points.append((ident,project.transform(lon+point[0]/dx,lat-point[1]/dz)))
xy=np.array([p for k,p in points])
samples=[[] for _ in points]
for path in sys.argv[1:]:
    with laspy.open(path) as f:
        rows=np.where(((xy>=f.header.mins[:2]-1)&(xy<=f.header.maxs[:2]+1)).all(axis=1))[0]
        if not len(rows):continue
        for c in f.chunk_iterator(500000):
            mask=(c.classification!=18)&(c.classification!=7)
            coords=np.c_[np.asarray(c.x)[mask],np.asarray(c.y)[mask]]
            if not len(coords):continue
            near=((xy[rows]>=coords.min(0)-1)&(xy[rows]<=coords.max(0)+1)).all(axis=1)
            if not near.any():continue
            tree=cKDTree(coords); h=np.asarray(c.z)[mask]-55
            for i,ids in zip(rows[near],tree.query_ball_point(xy[rows[near]],.8)):
                samples[i].extend(h[ids])
def level(values):
    if len(values)<3:return None
    return round(float(np.percentile(values,20)),3)
print(json.dumps({points[i][0]:list(map(level,samples[i:i+2])) for i in range(0,len(points),2)}))
