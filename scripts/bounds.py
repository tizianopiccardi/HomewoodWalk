from xml.etree import ElementTree as et
import shapely as s,json
d=json.load(open('references/gis/campus.json'))
root=et.parse('/tmp/bound.osm')
nodes={e.get('id'):[round((float(e.get('lon'))-d['origin'][0])*d['scale'][0],2),round((d['origin'][1]-float(e.get('lat')))*d['scale'][1],2)] for e in root.findall('node')}
ways={e.get('id'):s.LineString([nodes[n.get('ref')] for n in e.findall('nd')]) for e in root.findall('way')}
polys=list(s.polygonize([ways[m.get('ref')] for m in root.findall('relation/member') if m.get('role')=='outer']).geoms)
print([(p.area,p.bounds) for p in polys])
p=max(polys,key=lambda p:p.area)
json.dump(list(p.exterior.coords),open('public/data/border.json','w'))
print([n for a,_,_,n,*r in d['buildings'] if n and p.contains(s.Polygon(a).centroid)])
