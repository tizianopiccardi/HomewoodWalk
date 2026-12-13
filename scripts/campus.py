"""Package just the features touching the Homewood parcel."""
from pathlib import Path
import json
from shapely.geometry import Polygon, LineString, Point
from shapely.prepared import prep

out=Path('public/data')
campus=json.loads(Path('references/gis/campus.json').read_text())
area=Polygon(json.loads((out/'border.json').read_text())).buffer(0)
parcel=prep(area)
def touches(record):
    return len(record[0])>=3 and parcel.intersects(Polygon(record[0]).buffer(0))
campus['buildings']=[b for b in campus['buildings'] if any(parcel.contains(Point(p)) for p in b[0])]
campus['land']=[r for r in campus['land'] if touches(r)]
campus['canopies']=[r for r in campus['canopies'] if touches(r)]
campus['paths']=[r for r in campus['paths'] if len(r[0])>1 and parcel.intersects(LineString(r[0]).buffer(r[1]/2))]
del campus['trees']
print('Buildings',len(campus['buildings']),'paths',len(campus['paths']),'land',len(campus['land']))
(out/'campus.json').write_text(json.dumps(campus,separators=(',',':')))
