"""Build per-model compact visual reviews from actual browser screenshots."""
import sys,json
from pathlib import Path
from PIL import Image,ImageDraw
root=Path(sys.argv[1]);w,h=400,250
for folder in root.iterdir():
 if not folder.is_dir() or not (folder/'report.json').exists(): continue
 groups={}
 for p in sorted(folder.glob('*.jpg')):
  if p.name.startswith('contact-'):continue
  key=p.stem.split('-mid-',1)[0].split('-phase-',1)[0].removesuffix('-end')
  groups.setdefault(key,[]).append(p)
 for page,start in enumerate(range(0,len(groups),8)):
  rows=list(groups.items())[start:start+8]
  out=Image.new('RGB',(3*w,(h+28)*len(rows)),'#eae9e5');d=ImageDraw.Draw(out)
  for i,(key,paths) in enumerate(rows):
   mids=[p for p in paths if '-mid-' in p.name];phases=[p for p in paths if '-phase-' in p.name];end=next((p for p in paths if p.name.endswith('-end.jpg')),paths[-1])
   chosen=([next((p for p in phases if 'raised-support' in p.name),phases[0])] if phases else [])+mids[:1]
   if len(chosen)<2 and len(phases)>1:chosen.append(phases[-1])
   chosen=chosen[:2]+[end]
   d.text((8,i*(h+28)+4),key,fill='black')
   for j,p in enumerate(chosen):
    im=Image.open(p).convert('RGB');im.thumbnail((w-8,h-20));x=j*w+(w-im.width)//2;y=i*(h+28)+22
    out.paste(im,(x,y));d.text((j*w+6,i*(h+28)+h+8),p.name.split('-')[-1],fill='black')
  out.save(folder/f'contact-{page:02}.jpg',quality=84)
