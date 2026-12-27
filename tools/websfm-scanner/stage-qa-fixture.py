"""Stage ONLY the public licensed benchmark photos and verify exact QA3 source bytes."""
import csv, hashlib, json, shutil, sys
from pathlib import Path
src, identity, out=map(Path,sys.argv[1:])
rows=list(csv.DictReader(identity.open(),delimiter="\t"))
expected=[f"{i*2:02}.jpg" for i in range(41)]
assert [r["filename"] for r in rows]==expected
assert sorted(p.name for p in src.glob("*.jpg"))==expected
out.mkdir(parents=True,exist_ok=True)
files=[]
for row in rows:
    p=src/row["filename"]
    sha=hashlib.sha256(p.read_bytes()).hexdigest()
    assert sha==row["original_jpeg_sha256"], f"pinned fixture bytes differ: {p.name}"
    shutil.copyfile(p,out/p.name)
    files.append({"name":p.name,"sha256":sha})
manifest={"id":"natowi-pot-41","source":"https://github.com/natowi/dataset_flowerpot/tree/bfef9dc6642da5f5b3cc0fdae5816d4bfd5d59b5","license":"CC BY-SA 4.0","files":files}
(out/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n")
(out/"ATTRIBUTION.txt").write_text("Natowi dataset_flowerpot, CC BY-SA 4.0.\n"+manifest["source"]+"\nPhotos resized to <=1200px, JPEG quality 92, sorted every second frame from 81-photo pinned dataset.\nExact source hashes verified against previously built physical QA3 fixture.\n")
print("QA_FIXTURE_STAGE_VERIFIED=41 exact ordered public JPEGs; total",sum((out/f).stat().st_size for f in expected),"bytes")
