"""Rebuild mapped site furniture from the same OSM extract as the route atlas."""
import sys,json
import xml.etree.ElementTree as ET
import shapely as s

def read(k):
    return json.load(open('public/data/'+k+'.json'))
d=read('campus')
parcel=s.Polygon(read('border'))
lon,lat=d['origin']
dx,dz=d['scale']
features={'street_lamp':'lights','waste_basket':'bins','fire_hydrant':'hydrants','bench':'benches'}
out={k:[] for k in features.values()}
for node in ET.parse(sys.argv[1]).iterfind('node'):
    tags={i.get('k'):i.get('v') for i in node}
    k=features.get(tags.get('amenity') or tags.get('emergency') or tags.get('highway'))
    if not k:continue
    x=round((float(node.get('lon'))-lon)*dx,2)
    z=round((lat-float(node.get('lat')))*dz,2)
    if parcel.contains(s.Point(x,z)):out[k].append([x,z,node.get('id')])
json.dump(out,open('references/exterior/objects.json','w'),indent=1)
print({k:len(v) for k,v in out.items()})
