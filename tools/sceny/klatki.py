"""PNG z Blendera → WebP dla modułu planner-scene (podloga-d).
Użycie: python3 klatki.py ../../assets/sceny/podloga-d"""
import os, sys
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__))
src = os.environ.get('SRC', os.path.join(H, 'out-podloga'))
dst = sys.argv[1]
os.makedirs(dst, exist_ok=True)
n = 0
for f in sorted(os.listdir(src)):
    if not f.endswith('.png'): continue
    out = os.path.join(dst, f[:-4] + '.webp')
    if os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(os.path.join(src, f)): continue
    Image.open(os.path.join(src, f)).convert('RGB').save(out, 'WEBP', quality=60, method=6)
    n += 1
print('zapisano', n)
