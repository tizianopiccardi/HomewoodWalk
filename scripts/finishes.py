"""Download original CC0 finishes used by the quad furniture and hardscape."""
from materials import fetch,concurrent
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    list(pool.map(fetch,[('rough_wood','2k'),('herringbone_pavement','4k'),('white_plaster_02','2k'),('wood_chips','2k')]))
