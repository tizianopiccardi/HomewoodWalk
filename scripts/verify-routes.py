"""Check both directions between the map snapshot and the exported campus.
Usage: python scripts/verify-routes.py survey.osm stair-levels.json
"""
from pathlib import Path
from xml.etree import ElementTree as ET
import json, sys, hashlib
from shapely.geometry import Polygon, LineString
from collections import Counter

def read(name):
    return json.loads(Path('public/data/'+name+'.json').read_text())
data=read('campus')
parcel=Polygon(read('border')).buffer(0)
lon,lat=data['origin']
kx,kz=data['scale']
source=Path(sys.argv[1])
root=ET.parse(source)
nodes={a.get('id'):((float(a.get('lon'))-lon)*kx,(lat-float(a.get('lat')))*kz) for a in root.findall('node')}
ways={'w'+w.get('id'):([nodes[n.get('ref')] for n in w.findall('nd')],{v.get('k'):v.get('v') for v in w.findall('tag')}) for w in root.findall('way')}
levels=json.loads(Path(sys.argv[2]).read_text())
routes={r[3]:r for r in data['paths']}
assert len(routes)==len(data['paths'])
areas={r[3]:r for r in data['land']}
conditions=Counter()
report={}
steps={}
for key,(line,tags) in ways.items():
    if len(line)<2:continue
    src=LineString(line)
    if key in routes:
        exported=LineString(routes[key][0])
        deviation=exported.hausdorff_distance(src)
        if deviation>.02 or abs(src.length-exported.length)>.25:raise ValueError((key,deviation))
        state='Centreline matches source within 2 cm'
        if routes[key][2]=='steps':
            assert tags['highway']=='steps'
            steps[key]=[int(tags.get('step_count',0)),tags.get('incline',''),tags.get('handrail',''),tags.get('surface',''),*levels.get(key,[None,None])]
    elif 'highway' not in tags or src.intersection(parcel).length<=.01:
        continue
    elif key in areas:
        assert areas[key][2]=='plaza'
        state='Mapped as a plaza'
    elif key=='w193901039':
        state='Separate Gilman Tunnel model'
    elif tags.get('level')=='-1':
        state='Underground service or garage passage'
    elif tags['highway']=='construction':
        state='Construction excluded'
    else:
        raise ValueError(('Missing way',key,tags))
    conditions[state]+=1
    info=[state,tags.get('name',''),tags.get('surface','')]
    if key not in routes and key not in areas:
        info.append([[round(x,2),round(z,2)] for x,z in line])
    report[key]=info
assert set(routes)-set(report)=={'bloomberg-charles-approach','bloomberg-charles-steps'}
for key,p,w in read('walls'):
    way='w'+str(key)
    original=LineString(ways[way][0])
    if max(LineString([a,b]).distance(original) for a,b in zip(p,p[1:]))>.02:raise ValueError(key)
    if LineString(p).difference(original.buffer(.02)).length>.01:raise ValueError(key)
    report[way]=['Wall run on source line','','']
out=Path('references/exterior')
result={'sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'counts':dict(conditions),'ways':report,'steps':steps}
(out/'routes.json').write_text(json.dumps(result,separators=(',',':'))+'\n')
print(conditions,'stairs with counts',sum(bool(v[0]) for v in steps.values()),'walls',len(read('walls')))
