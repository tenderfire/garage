"""CC BY-SA 4.0 dataset_flowerpot, Natowi. Reduce resolution for local-only test."""
import concurrent.futures,json,pathlib,urllib.request,shutil
from PIL import Image
REV='bfef9dc6642da5f5b3cc0fdae5816d4bfd5d59b5'
BASE='https://github.com/natowi/dataset_flowerpot'
tree=json.load(urllib.request.urlopen('https://api.github.com/repos/natowi/dataset_flowerpot/git/trees/'+REV+'?recursive=1',timeout=30))
src=sorted(x['path'] for x in tree['tree'] if x['path'].startswith('full_dataset/') and x['path'].lower().endswith('.jpg'))
assert len(src)==81,len(src)
folder=pathlib.Path('fixture/27');folder.mkdir(parents=True,exist_ok=True)
subset=src[::3]
def get(item):
 i,p=item
 with urllib.request.urlopen('https://raw.githubusercontent.com/natowi/dataset_flowerpot/'+REV+'/'+p, timeout=60) as f:
  im=Image.open(f);im.thumbnail((1200,1200));im.convert('RGB').save(folder/f'{i:02}.jpg',quality=92)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as w:list(w.map(get,enumerate(subset)))
eight=pathlib.Path('fixture/8');eight.mkdir(parents=True,exist_ok=True)
selected=[round(i*26/7) for i in range(8)]
for i in selected:shutil.copy(folder/f'{i:02}.jpg',eight/f'{i:02}.jpg')
pathlib.Path('fixture/ATTRIBUTION.txt').write_text(f'Photographs: Natowi, dataset_flowerpot, CC BY-SA 4.0, {BASE}/tree/{REV}. Changes: downsampled to max 1200px, every third photograph; 8 evenly drawn from 27. The source repository credits Samantha Porter scale marker. Do not publish user photographs.\n27: {subset}\n8: {selected}\n')
