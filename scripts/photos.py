import io,zipfile,collections,os
os.makedirs("references/views",exist_ok=True)
class Tail(io.BytesIO):
 def tell(self):return super().tell()+43664990972-len(self.getbuffer())
 def seek(self,n,w=0):super().seek(n if w else n-43664990972+len(self.getbuffer()),w);return self.tell()
zf=zipfile.ZipFile(Tail(open('/tmp/hfdir','rb').read()))
import requests,concurrent.futures,struct,zlib,os
def grab(group):
 i=group[0];last=group[-1]
 path='references/views/'+i.filename.split('/')[1]
 if os.path.exists(path+('.jpg' if len(group)==1 else '3.jpg')):return
 a=i.header_offset;b=last.header_offset+last.compress_size+512
 for retry in range(3):
  r=requests.get('https://huggingface.co/datasets/pc4653/JHU-ULTRA-360/resolve/main/JHU_ULTRA_360_images.zip',headers={'Range':f'bytes={a}-{b}'},stream=True,timeout=60)
  if r.status_code==206 and r.headers['content-range'].startswith(f'bytes {a}-'):break
 else:print(path,r.status_code);return
 data=r.content
 for j,f in enumerate(group):
  off=f.header_offset-a; start=off+30+sum(struct.unpack_from('<HH',data,off+26))
  raw=data[start:start+f.compress_size]
  if f.compress_type: raw=zlib.decompress(raw,-15)
  assert zlib.crc32(raw)==f.CRC
  open(path+('' if len(group)==1 else str(j))+'.jpg','wb').write(raw)
 print(path,flush=True)
groups={}
for i in zf.infolist():
 if ('/panorama/ps/' in i.filename or '78_Shriver/panorama/pw/' in i.filename) and not i.is_dir():groups.setdefault(i.filename.split('/')[1],[]).append(i)

for name,g in groups.items():
 if name!='78_Shriver':grab(g[:4])
for key,prefix,indices in [('30_Gilman','G',[340,350,360,370,380,390,410]),('78_Shriver','S',[30])]:
 for k in indices:
  g=groups[key][4*k:4*k+4]
  for i in g:i.filename=i.filename.replace(key,prefix+str(k))
  grab(g)

# Ground-level architectural references only, never packaged by Vite.
for index in (0,36,108,252):
 image=[i for i in zf.infolist() if '54_Mason/perspective/gf/' in i.filename and i.filename.endswith('.jpg')][index]
 image.filename='JHU-ULTRA-360/Mason_%03d/frame'%index
 grab([image])
