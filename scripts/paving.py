"""Bake one continuous brick surface. Shapely >= 2.1 with GEOS >= 3.10."""
import json
import subprocess
from pathlib import Path
import shapely as s
import numpy as np

def bake(records, boundary):
    lines, crossings, ends = [], [], {}
    for p,w,k,*_ in records:
        if len(p)<2:continue
        g=s.LineString(p).buffer(w/2,cap_style='flat',join_style='mitre',mitre_limit=2)
        if not g.intersects(boundary):continue
        if k=='brick':
            lines.append(g)
            for a,b in zip(p,p[1:]):
                for start,end in [(a,b),(b,a)]:
                    d=np.subtract(end,start)
                    length=np.linalg.norm(d)
                    if length>.001:ends.setdefault(tuple(start),[]).append((w,d/length,length))
        elif k not in ('steps','trail'):crossings.append(g)
    # Close the triangular notches between butt ends at shared junctions.
    # Flat ends at building thresholds and road crossings stay flat.
    for p,arms in ends.items():
        if len(arms)<2:continue
        widths=[a[0] for a in arms]
        if max(widths)-min(widths)<.02 and len(arms)==2:
            if np.dot(arms[0][1],arms[1][1])>-.999:lines.append(s.Point(p).buffer(min(widths)/2,quad_segs=5))
            continue
        # A short taper between the actual edges of unequal-width arms.
        # Include through paths when a branch joins an interior vertex.
        points=[]
        for width,d,length in arms:
            normal=np.array([-d[1],d[0]])*(width/2)
            q=p+d*min(length*.7,1.9,.84+.68*(max(widths)-width))
            points.extend([p+normal,p-normal,q+normal,q-normal])
        lines.append(s.MultiPoint(points).convex_hull)
    def simplify(g):
        return s.set_precision(g,.001)
    brick=s.union_all(lines).intersection(boundary)
    brick=simplify(brick.buffer(.27,quad_segs=3).buffer(-.45,quad_segs=3).buffer(.18,quad_segs=3).simplify(.024))
    # The brick changes at the entrance to Decker, under the Hackerman
    # passage. Keep the entire winding path past Latrobe in herringbone.
    deck=s.Polygon([(-120,265),(-31,265),(2.97,266.78),(17.8,266.05),(27.1,445),(-115,453)])
    core=s.Polygon([(-27,-8),(155,-19),(168,309),(36,341),(-3,207)])
    mask=simplify(core.difference(s.union_all(crossings).buffer(.05)).difference(deck))
    def inset(w):
        return simplify(brick.buffer(-w,join_style='mitre',mitre_limit=2))
    inner=inset(.111)
    band=inner.difference(inset(.306)).intersection(mask)
    for a,b in [(52.94,57.7),(88.88,93.58)]:
        band=band.union(simplify(s.LineString([(15.44+.0428*(z-44.94)-1.13,z) for z in [a,b]]).buffer(.0985,cap_style='flat')).intersection(brick))
    header=brick.difference(inner).intersection(mask).difference(band)
    field=brick.difference(band).difference(header)
    running=field.intersection(simplify(deck))
    areas=dict(brick=field.difference(running), running=running, course=header, edging=band)
    # Constrained triangles cannot jump across concave edges, planting
    # islands or holes. Bake indices once, sharing the exact seam vertices.
    vertices={}
    mesh={}
    for kind,area in areas.items():
        faces=s.get_parts(s.constrained_delaunay_triangles(area))
        assert abs(s.area(faces).sum()-area.area)<.002,kind
        coords=np.rint(s.get_coordinates(faces)*1000).astype(int).reshape(-1,4,2)
        mesh[kind]=[vertices.setdefault(tuple(v),len(vertices)) for f in coords for v in f[:3]]
    assert abs(sum(a.area for a in areas.values())-brick.area)<.05
    assert header.buffer(-.10).area<.01
    # Only the compact vertex table and index lists go into the web build.
    print('Walk mesh',len(vertices),'vertices',sum(len(f)//3 for f in mesh.values()),'triangles',round(brick.area),'m²')
    return dict(vertices=np.asarray(list(vertices)).tolist(),faces=mesh)

if __name__=='__main__':
    root=Path('public/data')
    file=root/'walkways.json'
    w=json.loads(file.read_text())
    records=json.loads((root/'campus.json').read_text())['paths']+w['extra']
    for p in records:p[1]=w['widths'].get(p[3],p[1])
    records=json.loads(subprocess.check_output(['node','scripts/entry-paths.mjs'],input=json.dumps(records).encode()))
    w.pop('headers',None);w.pop('bands',None)
    w['paving']=bake(records,s.Polygon(json.loads((root/'border.json').read_text())).buffer(0))
    file.write_text(json.dumps(w,separators=(',',':')))
