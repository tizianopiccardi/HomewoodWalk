"""Fetch aerial references at map scale, and sample the ground camera track.
Reference inputs stay outside the distribution.
"""
import io,math,struct,zlib,zipfile,json
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

root=Path("references/exterior")
root.mkdir(exist_ok=True)
data=json.loads(Path('public/data/campus.json').read_text())
lon,lat=data['origin']; kx,kz=data['scale']
def get(url,**kw):
    with requests.Session() as session:
        session.mount("https://",HTTPAdapter(max_retries=Retry(total=3,backoff_factor=1,status_forcelist=(429,502,503,504))))
        r=session.get(url,timeout=45,**kw)
        r.raise_for_status()
        return r
def ortho(origin):
    x,z=origin
    dst=root/f'maryland-{x}-{z}.jpg'
    if dst.exists():return
    endpoint='https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/ImageServer/exportImage'
    box=[lon+x/kx,lat-(z+450)/kz,lon+(x+450)/kx,lat-z/kz]
    opts=dict(bbox=','.join(f'{t:.9f}' for t in box),bboxSR=4326,imageSR=4326,size='3000,3000',adjustAspectRatio='false',format='jpg',compressionQuality=94,f='image')
    raw=get(endpoint,params=opts).content
    if raw[:2]!=b'\xff\xd8': raise RuntimeError(raw[:230])
    dst.write_bytes(raw)
    print(dst,len(raw),flush=True)
def ground(item):
    label,frame=item
    dst=root/(label+'-%03d.jpg'%frame)
    if dst.exists():return
    key=f'JHU-ULTRA-360/{label}/perspective/gf/{label[:2]}-gf-{frame:06d}.jpg'
    f=archive.getinfo(key)
    url='https://huggingface.co/datasets/pc4653/JHU-ULTRA-360/resolve/main/JHU_ULTRA_360_images.zip'
    a=f.header_offset
    resp=get(url,headers={'Range':f'bytes={a}-{a+f.compress_size+512}'},stream=True)
    if resp.status_code!=206 or not resp.headers['content-range'].startswith(f'bytes {a}-'):raise RuntimeError('Archive range unavailable')
    payload=resp.content
    offset=30+sum(struct.unpack_from('<HH',payload,26))
    image=payload[offset:offset+f.compress_size]
    if f.compress_type:image=zlib.decompress(image,-15)
    assert zlib.crc32(image)==f.CRC
    dst.write_bytes(image);print(dst,len(image),flush=True)
class Tail(io.BytesIO):
    def tell(self):return super().tell()+43664990972-len(self.getbuffer())
    def seek(self,n,w=0):super().seek(n if w else n-43664990972+len(self.getbuffer()),w);return self.tell()
if __name__=='__main__':
    import sys
    with ThreadPoolExecutor(max_workers=4) as pool:
        if 'map' in sys.argv:
            list(pool.map(ortho,[(x,z) for z in [-695,-245,205] for x in [-474,-24]]))
        else:
            archive=zipfile.ZipFile(Tail(Path('/tmp/hfdir').read_bytes()))
            work=[(part.split(':')[0],int(n)) for part in sys.argv[1:] for n in part.split(':')[1].split(',')]
            list(pool.map(ground,work))
