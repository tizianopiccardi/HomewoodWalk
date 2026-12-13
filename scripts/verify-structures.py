"""Match the OSM building inventory against the packed scene by stable ID.
Use the same OSM XML snapshot and bounds as scripts/site-walls.py.
"""
from pathlib import Path
from xml.etree import ElementTree as ET
import json, sys, hashlib
from shapely.geometry import Polygon,LineString
from shapely.ops import polygonize,unary_union

path=Path(sys.argv[1])
root=ET.parse(path)
def read(path):
    return json.loads(Path(path).read_text())
data=read('public/data/campus.json')
boundary=Polygon(read('public/data/border.json')).buffer(0)
lon,lat=data['origin']
kx,kz=data['scale']
nodes={a.get('id'):((float(a.get('lon'))-lon)*kx,(lat-float(a.get('lat')))*kz) for a in root.findall('node')}
ways={w.get('id'):[nodes[p.get('ref')] for p in w.findall('nd')] for w in root.findall('way')}
packed={b[7]:'building' for b in data['buildings']}
packed.update({b[1]:'canopy' for b in data['canopies']})
packed.update({b[7]:'part' for group in data['parts'].values() for b in group})
packed.update({p[0]:'greenhouse part' for p in read('src/greenhouse-parts.json')})
for key in ('w1025008793','w1025008794','w1025008800'):
    packed[key]='Gilman custom tower or entrance'
rows={}
for element in root.findall('way')+root.findall('relation'):
    t={v.get('k'):v.get('v') for v in element.findall('tag')}
    ident=element.get('id')
    key=element.tag[0]+ident
    if 'building' not in t and 'building:part' not in t and key!='w180508462':
        continue
    if element.tag=='way':
        ring=ways[ident]
        if len(ring)<3:continue
        shape=Polygon(ring).buffer(0)
    else:
        def rings(role):
            outlines=[LineString(ways[a.get('ref')]) for a in element.findall('member')
                      if a.get('type')=='way' and a.get('role')==role and a.get('ref') in ways]
            return unary_union(list(polygonize(outlines)))
        shape=rings('outer').difference(rings('inner'))
    if shape.area<1 or shape.intersection(boundary).area<.5*shape.area:continue
    state=packed.get(key,'unmatched')
    if t.get('location')=='underground':state='underground'
    if key=='w180508462' and state=='building':state='AMR I restored'
    rows[key]=state
out={'osmSHA256':hashlib.sha256(path.read_bytes()).hexdigest(),'records':rows,
     'onlyInModel':sorted(set(packed)-rows.keys())}
Path('references/exterior/footprints.json').write_text(json.dumps(out,indent=2)+'\n')
from collections import Counter
print(Counter(rows.values()),'only in model',out['onlyInModel'])
if 'unmatched' in rows.values() or out['onlyInModel']:sys.exit(1)
