"""Build walk borders, planting areas and tree anchors in local metres.
Inputs: plant_sources.py, plant_heights.py, campus and border from the tour.
"""
from pathlib import Path
import sys,json,math,numpy as np,shapely as s
from shapely.geometry import shape
from scipy.spatial import cKDTree
from scipy.ndimage import maximum_filter
out=Path('public/data')
read=lambda n:json.loads((out/(n+'.json')).read_text())
write=lambda n,v:(out/(n+'.json')).write_text(json.dumps(v,separators=(',',':')))
d=json.loads(Path('references/gis/campus.json').read_text())
boundary=s.Polygon(read('border')).buffer(0)
walls=s.union_all([s.Polygon(p,h).buffer(0) for p,h,*_ in d['buildings']])
def entries(name):
    for f in json.load(open('/tmp/Homewood-'+name+'.json')):
        if not f['geometry']:continue
        g=s.transform(shape(f['geometry']),lambda xy:(xy-d['origin'])*d['scale']*[1,-1])
        if g.intersects(boundary):yield f['properties']['FEATURE_CODE'],g
def polygons(g,tol=.035,area=.04):
    for p in s.get_parts(g):
        if p.geom_type!='Polygon' or p.area<area:continue
        p=p.simplify(tol)
        ring=lambda r:np.round(r.coords[:-1],3).tolist()
        yield [ring(p.exterior),[ring(r) for r in p.interiors if s.Polygon(r).area>.01]]
# Gilman G350 / G410. The two brick cutouts face the walk with refuse bins
# at the opposite end. Outer benches are approximate, aligned with the paths.
benches=[[14.23,56.34,1.615],[15.89,90.23,1.615],[24,102.12,-3.092],[24,42.74,.05],[53,100.66,-3.092],[52,41.36,.05],[-32.81,406.8,3.192],[-21.66,406.21,3.192]]
bins=[[14.15,z] for z in [55.03,54.22,53.41]]+[[16.01,z] for z in [91.58,92.39,93.2]]
extra=[[[[1,73.68],[16.8,72.95]],12.8,'brick','gilman-landing','Gilman Hall'],
       [[[78,302],[78.75,321]],14,'brick','shriver-landing','Shriver Hall']]
for i,(x,z,r) in enumerate(benches):
    point=lambda t:[x+math.cos(r)*t+.14*math.sin(r),z-math.sin(r)*t+.14*math.cos(r)]
    a,b=[-1.32,3.37] if i==0 else [-3.37,1.32] if i==1 else [-1.27,1.27]
    extra.append([[point(a),point(b)],1.61,'brick','pad'+str(i),None])
extra.append([[[-34.48,406.79],[-20.04,406.06]],1.93,'brick','mason-entry','Mason Hall'])
widths={'w992080905':2.55,'w992080906':2.68,'w455610477':2.55,'w22975983':2.65}
paved=[]
import subprocess
adjusted=json.loads(subprocess.check_output(['node','scripts/entry-paths.mjs'],input=json.dumps(d['paths']+extra).encode()))
for p,w,k,id,_ in adjusted:
    if len(p)<2:continue
    w=widths.get(id,w)
    g=s.LineString(p).buffer(w/2,cap_style='flat',join_style='mitre',mitre_limit=2)
    if not g.intersects(boundary):continue
    paved.append(g)
paths=s.union_all(paved)
# The browser uses the same non-overlapping paved surface for all quads.
write('walkways',dict(benches=benches,bins=bins,extra=extra,widths=widths))
subprocess.run([sys.executable,'scripts/paving.py'],check=True)
# Preserve the survey polygons including internal openings. Never plant across
# a building or the visible face of a walk, even if the surveys differ.
hedges=[];beds=[]
for kind,g in entries('Vegetation'):
    if kind==726:beds.append(g.buffer(0))
    if kind==727:hedges.append(g.buffer(0))
blocked=paths.union(walls)
free=boundary.difference(blocked.buffer(.09))
hedge=s.union_all(hedges).intersection(free)
beds=s.union_all(beds).intersection(free)
# Hedge walls visible on either side of Shriver's central marble stair.
for start in (67.7,88.6):
    hedge=hedge.union(s.LineString([(start,311.5),(start+.45,322.2)]).buffer(1.02).intersection(free))
rng=np.random.default_rng(81531)
def plants(g):
    for p in s.get_parts(g):
        if p.geom_type!='Polygon' or p.area<.1:continue
        minx,minz,maxx,maxz=p.bounds
        height=rng.uniform(.72,1.07)
        if 300<minz<322 and 61<minx<98:height=1.35
        if 45<minz<103 and 5<minx<16:height=.86
        if 110<minz<170 and maxx<105:height=1.65
        coords=[]
        inner=p.buffer(-.23)
        if inner.is_empty:inner=p
        for z in np.arange(minz+.23,maxz,.78):
            for x in np.arange(minx+.23,maxx,.78):
                if s.contains_xy(inner,x,z):coords.append([x,z])
        if not coords:coords=[list(p.representative_point().coords[0])]
        # Include the ends of narrow and angled hedgerows.
        for line in s.get_parts(inner):
            if line.geom_type!='Polygon':continue
            for t in np.arange(0,line.exterior.length,.75):
                xy=line.exterior.interpolate(t).coords[0]
                if all(math.dist(xy,c)>.64 for c in coords):coords.append(xy)
        for x,z in coords:
            yield [round(x,2),round(z,2),round(height*rng.uniform(.95,1.055),2),0]
shrubs=list(plants(hedge))
# Low plantings either side of the entrance in 54-gf-000037.
for side in [-1,1]:
    for i in range(12):
        x=-27.24+(7.42+.681*i)*side
        shrubs.append([round(x,2),round(406.29-(x+27.24)*.05,2),round(.68+.22*math.sin(i*.84),2),2])
height=np.load('/tmp/hw-plant-height.npz')
h=height['returns']
h[(h>36)|(h<0)]=0
near=maximum_filter(h,5)
old=json.loads(Path('references/gis/trees.json').read_text())
treelist=[]
treeclear=boundary.difference(walls.buffer(.42)).difference(paths.buffer(-.07))
for code,p in entries('Tree'):
    x,z=p.coords[0]
    if code==701:
        if free.contains(p) and not hedge.contains(p):shrubs.append([round(x,2),round(z,2),round(rng.uniform(.56,1.19),2),1])
        continue
    if code!=700 or not treeclear.contains(p):continue
    j,i=int(500+x),int(800+z)
    crown=float(near[i,j])
    if crown<2.6:continue
    # Avoid treating a few elevated building returns as an entire crown.
    if np.sum(h[i-2:i+3,j-2:j+3]>1.8)<2:continue
    treelist.append([round(x,2),round(z,2),round(crown,1),'JHFRE'])
# Reconcile gaps (primarily wooded ravines) with surveyed lidar crown peaks.
treeindex=cKDTree([t[:2] for t in treelist])
for x,z,h0,src in old:
    if treeindex.query((x,z))[0]>max(4,h0*.39) and treeclear.contains(s.Point(x,z)):
        treelist.append([x,z,h0,src])
# Multistem ornamental trees fronting Gilman and rhododendrons near the steps
# are distinct from the high canopy. Positions estimated from G350/G360/G410.
for x,z,h0 in [(10.25,54.4,4.1),(10.5,59.72,3.36),(11.48,92.6,4.4),(12.2,85.35,3.55)]:
    if all(math.hypot(x-u,z-v)>1.8 for u,v,*_ in treelist):treelist.append([x,z,h0,'photo'])
for x,z,r in [(10,62,1.12),(10.8,63.3,.95),(11.7,63,.71),(12,82.8,.81),(10.65,83.4,1.13),(10.4,89.7,.78)]:
    shrubs.append([x,z,r,2])
print('plants',len(treelist),len(shrubs),'JHU',sum(t[-1]=='JHFRE' for t in treelist))
print('Gilman',[(x,z,h0) for x,z,h0,_ in treelist if -2<x<25 and 43<z<102])
# Irregular bark mulch wells under the ornamentals in G350 / G410 and
# smaller avenue trees at Decker. Leave the broad, established lawn intact.
wells=[]
for x,z,h0,src in treelist:
    if src!='photo' and not (-90<x<50 and 288<z<410 and h0<12.5):continue
    r=.69 if src=='photo' else .96
    points=[]
    for t in np.linspace(0,math.tau,22,endpoint=False):
        a=r*rng.uniform(.90,1.08)
        points.append([x+a*math.cos(t),z+a*math.sin(t)])
    wells.append(s.Polygon(points))
surface=beds.union(hedge).union(s.union_all(wells).intersection(free))
write('planting',dict(trees=treelist,shrubs=shrubs,beds=list(polygons(surface,.052,.2))))
