"""Opt-in synthetic small toy figurine; separate holdout from real Natowi flowerpot.
Rendered GSO Rhino, not real input photographs. CC BY 4.0, Google LLC and cstr.
"""
import concurrent.futures,pathlib,urllib.request
from PIL import Image
REV='2750d56747b0956c4dd678fbd514ff57ea4cfab8'
BASE='https://huggingface.co/datasets/cstr/gso-turntable-photos'
folder=pathlib.Path('fixture/48');folder.mkdir(parents=True,exist_ok=True)
def get(i):
 url=f'{BASE}/resolve/{REV}/rhino/rgb/rhino_{i}_rgb.png'
 with urllib.request.urlopen(url,timeout=60) as f:
  im=Image.open(f);im.thumbnail((1200,1200));im.convert('RGB').save(folder/f'{i:02}.jpg',quality=92)
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as w:list(w.map(get,[round(i*72/48) for i in range(48)]))
with pathlib.Path('fixture/ATTRIBUTION.txt').open('a') as f:
 f.write(f'\nSynthetic holdout: cstr/gso-turntable-photos, Rhino figurine rendered from Google Scanned Objects, Copyright 2020 Google LLC, CC BY 4.0. {BASE}/tree/{REV}. Changes: 48 evenly spaced views of 72, long side 1200 px, JPEG. Source ground-truth model is not redistributed.\n')
