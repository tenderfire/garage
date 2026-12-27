"""CC BY-SA 4.0 dataset_flowerpot, Natowi. Reduce resolution for local-only test."""
import concurrent.futures,json,pathlib,urllib.request,shutil
from PIL import Image
REV='bfef9dc6642da5f5b3cc0fdae5816d4bfd5d59b5'
BASE='https://github.com/natowi/dataset_flowerpot'
tree=json.load(urllib.request.urlopen('https://api.github.com/repos/natowi/dataset_flowerpot/git/trees/'+REV+'?recursive=1',timeout=30))
src=sorted(x['path'] for x in tree['tree'] if x['path'].startswith('full_dataset/') and x['path'].lower().endswith('.jpg'))
assert len(src)==81,len(src)
# Same original frames and 1200px as QA1. Compare every third vs every second.
root=pathlib.Path('fixture');cache=root/'source';cache.mkdir(parents=True,exist_ok=True)
sets={27:list(range(0,81,3)),41:list(range(0,81,2))}
def get(i):
 p=src[i]
 with urllib.request.urlopen('https://raw.githubusercontent.com/natowi/dataset_flowerpot/'+REV+'/'+p, timeout=60) as f:
  im=Image.open(f);im.thumbnail((1200,1200));im.convert('RGB').save(cache/f'{i:02}.jpg',quality=92)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as w:list(w.map(get,sorted(set().union(*sets.values()))))
for n,indices in sets.items():
 target=root/str(n);target.mkdir(parents=True,exist_ok=True)
 for i in indices:shutil.copy(cache/f'{i:02}.jpg',target/f'{i:02}.jpg')
(root/'ATTRIBUTION.txt').write_text(f'Photographs: Natowi, dataset_flowerpot, CC BY-SA 4.0, {BASE}/tree/{REV}. Changes: downsampled to max 1200px, every third (27) or every second (41) photograph, original order. Source credits Samantha Porter scale marker. Do not publish user photographs.\n'+str(sets))
shutil.rmtree(cache)
