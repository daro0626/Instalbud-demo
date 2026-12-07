"""Przygotowanie lokalnych map z plików Poly Haven. Źródła i nazwy w f/README.md."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

src, out = map(Path, sys.argv[1:3])
out.mkdir(parents=True, exist_ok=True)
Image.MAX_IMAGE_PIXELS = 250_000_000

def photo(name):
    with Image.open(src / name) as im:
        im.draft("RGB", (4096, 2048))
        return im.convert("RGB")

forest = photo("niederwihl_forest.jpg")
w, h = forest.size
# Odwrotna projekcja walcowa: pionowe pnie zachowują proporcje także blisko korony.
width, height = 1536, 370
forest = forest.resize((width, h), Image.Resampling.LANCZOS)
slope = np.linspace(2.5, -.17, height)
rows = np.clip((h*(.5-np.arctan(slope)/np.pi)).astype(int), 0, h-1)
rgb = np.asarray(forest, dtype=float)[rows]
r, g, b = rgb.transpose(2, 0, 1)
sky = np.clip((b-r+3)/28,0,1)*np.clip((b-g+9)/24,0,1)
bright = np.clip((np.minimum.reduce([r,g,b])-135)/65,0,1)
alpha = 1-np.maximum(sky,bright)
y = np.linspace(0, 1, height)[:, None]
alpha = np.maximum(alpha,np.clip((y-.90)*10,0,1))*np.clip(y*12,0,1)
trees = Image.fromarray(np.uint8(np.clip(rgb*[1.21,1.10,.91],0,255)))
trees.putalpha(Image.fromarray(np.uint8(alpha*255)))
for name, width, quality in [('las', 1536, 65), ('las-maly', 896, 56)]:
    trees.resize((width,round(width*height/1536)),Image.Resampling.LANCZOS).save(out/(name+'.webp'),quality=quality,method=6,alpha_quality=53)

sky = photo('sunset_meadow_path.jpg')
w, h = sky.size
sky.crop((0, 0, w, int(h*.49))).resize((1536, 384), Image.Resampling.LANCZOS).save(out/'niebo.webp', quality=79, method=6)
for name, asset in [('trawa','grass_ground'), ('grunt','brown_mud_dry')]:
    image = photo(asset+'_diff.jpg').resize((512,512), Image.Resampling.LANCZOS)
    if name == 'trawa':
        rgb = np.asarray(image,dtype=float)*[.9,1.14,.91]
        image = Image.fromarray(np.uint8(np.clip(rgb,0,255)))
    image.save(out/(name+'.webp'),quality=60,method=6)
    normal = photo(asset+'_nor_gl.jpg').resize((256,256), Image.Resampling.LANCZOS)
    normal.save(out/(name+'-normal.webp'),quality=70,method=6)
