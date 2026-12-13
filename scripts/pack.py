"""Encode browser-ready mip sources, keeping the CC0 originals outside dist."""
import subprocess,concurrent.futures
from pathlib import Path
src=Path('references/materials')
dest=Path('public/assets')
def encode(p):
    name=p.stem
    if name.startswith('brick_pavement'):return
    full=name in ('lawn','red_brick_03','herringbone_pavement','jolcham_oak_bark_01')
    smaller=name.startswith(('concrete_tiles','asphalt','roof','white_sandstone','white_plaster','wood_chips'))
    width=1024 if smaller else 2048
    args=[] if full else ['-resize',str(width),'0']
    target=dest/(name+'.webp')
    subprocess.run(['cwebp','-quiet','-m','4','-q','85' if 'normal' in name else '81',*args,str(p),'-o',str(target)],check=True)
with concurrent.futures.ThreadPoolExecutor(3) as pool:
    list(pool.map(encode,src.glob('*.jpg')))
