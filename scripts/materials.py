"""Fetch original CC0 Poly Haven material maps, verifying hashes before use."""
import requests,hashlib,concurrent.futures,pathlib
out=pathlib.Path('references/materials')
out.mkdir(parents=True,exist_ok=True)
def fetch(pair):
 name,size=pair
 files=requests.get('https://api.polyhaven.com/files/'+name,timeout=25).json()
 for channel,res,suffix in [('Diffuse',size,''),('nor_gl','1k' if name=='jolcham_oak_bark_01' else '2k','_normal')]:
  if channel not in files:print(name,files.keys());continue
  record=files[channel][res]['jpg']
  p=out/(name+suffix+'.jpg')
  if p.exists() and p.stat().st_size==record['size']:continue
  r=requests.get(record['url'],timeout=100)
  r.raise_for_status()
  assert hashlib.md5(r.content).hexdigest()==record['md5']
  p.write_bytes(r.content);print(p,flush=True)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(4) as pool:
  list(pool.map(fetch,[(s,'4k') for s in ('red_brick_03',)]+[(s,'2k') for s in ('jolcham_oak_bark_01','concrete_tiles','roof_slates_02','white_sandstone_blocks_02','bark_brown_02','asphalt_02')]))
