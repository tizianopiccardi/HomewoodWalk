"""Original linear Radiance environments from Poly Haven, CC0."""
from materials import requests, hashlib, concurrent
from pathlib import Path
out=Path("references/skies")
out.mkdir(parents=True,exist_ok=True)
def sky(name):
 rec=requests.get('https://api.polyhaven.com/files/'+name,timeout=20).json()['hdri']['2k']['hdr']
 path=out/(name+'.hdr')
 if path.exists() and path.stat().st_size==rec['size']:return
 r=requests.get(rec['url'],timeout=100)
 r.raise_for_status()
 assert hashlib.md5(r.content).hexdigest()==rec['md5']
 path.write_bytes(r.content)
 print(path,flush=True)
with concurrent.futures.ThreadPoolExecutor(3) as pool:
 list(pool.map(sky,['kloofendal_38d_partly_cloudy_puresky','lonely_road_afternoon_puresky','kloofendal_28d_misty_puresky','belfast_sunset_puresky']))
