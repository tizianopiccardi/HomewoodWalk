"""Extract the original CC0 lawn material from ambientCG without resampling."""
from pathlib import Path
import requests, zipfile, tempfile, shutil
for size,channel,name in [('4K','Color','lawn'),('2K','NormalGL','lawn_normal')]:
    dest=Path('references/materials')/(name+'.jpg')
    if dest.exists():continue
    base=f'Grass005_{size}-JPG'
    with tempfile.TemporaryFile() as file:
        r=requests.get('https://ambientcg.com/get?file='+base+'.zip',stream=True,timeout=60)
        r.raise_for_status()
        for block in r.iter_content(262144):file.write(block)
        with zipfile.ZipFile(file) as archive:
            src=base+'_'+channel+'.jpg'
            with archive.open(src) as data, dest.with_suffix('.part').open('wb') as out:
                shutil.copyfileobj(data,out)
            dest.with_suffix('.part').replace(dest)
            print(dest,flush=True)
