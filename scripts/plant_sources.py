"""Retrieve only public vegetation records in the Homewood bounding box."""
import requests,json
from pathlib import Path
def fetch(layer):
    origin = 'https://services1.arcgis.com/0MSEUqKaxRlEPj5g/arcgis/rest/services/'+layer+'_ExportFeatures/FeatureServer/0/query'
    out=Path('/tmp/Homewood-'+layer+'.json')
    features=[]
    while True:
        r=requests.get(origin, params=dict(where='1=1',geometry='-76.628,39.322,-76.615,39.338',
            geometryType='esriGeometryEnvelope',spatialRel='esriSpatialRelIntersects',
            inSR=4326,outSR=4326,outFields='*',returnGeometry='true',
            orderByFields='OBJECTID',resultOffset=len(features),resultRecordCount=1000,f='geojson'),timeout=45)
        r.raise_for_status()
        page=r.json()
        if 'features' not in page:raise RuntimeError(str(page)[:200])
        features+=page['features']
        if len(page['features'])<1000:break
    print(layer,len(features),features[0]['properties'] if features else '')
    out.write_text(json.dumps(features))
if __name__=='__main__':
    for layer in ['Tree','Vegetation']:fetch(layer)
