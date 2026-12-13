"""Clip OpenStreetMap walls to the same parcel as the tour.
Pass an OSM XML extract covering -76.628,39.322,-76.615,39.338.
"""
import json,sys
from pathlib import Path
from xml.etree import ElementTree as ET
import shapely as s
root=Path('public/data')
read=lambda n:json.loads((root/(n+'.json')).read_text())
d=read('campus')
border=s.Polygon(read('border')).buffer(0)
lon,lat=d['origin']
dx,dz=d['scale']
osm=ET.parse(sys.argv[1])
nodes={n.get('id'):((float(n.get('lon'))-lon)*dx,(lat-float(n.get('lat')))*dz) for n in osm.findall('node')}
# Parts already covered by Clark, Hackerman, and South Garage. Trim the
# Garland returns so that the curved entrance walls meet their ends.
special={992559746,992559747,1059678000,1059678001,455591637,455591638,455591639}
walls=[]
for e in osm.findall('way'):
    tags={k.get('k'):k.get('v') for k in e.findall('tag')}
    kind=tags.get('barrier')
    if kind not in ('wall','retaining_wall'):continue
    oid=int(e.get('id'))
    if oid in special:continue
    p=[nodes[n.get('ref')] for n in e.findall('nd')]
    if oid==1012592024:p=p[1:]
    if oid==1012592025:p=p[:-1]
    for g in s.get_parts(s.LineString(p).intersection(border)):
        if g.length<.4:continue
        height=.86 if kind=='retaining_wall' else .59
        if oid in [1059677998,1059677999]:height=.49
        if oid in [1012592024,1012592025,1012592026,1012592027]:height=.83
        walls.append([oid,[[round(x,3),round(z,3)] for x,z in g.coords],height])
(root/'walls.json').write_text(json.dumps(walls,separators=(',',':')))
print(len(walls),'wall runs',round(sum(s.LineString(p).length for i,p,h in walls)),'m')
