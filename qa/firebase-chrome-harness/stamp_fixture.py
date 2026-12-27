"""Add deterministic accessibility identity timestamps to public scanner fixtures.
No image re-encoding: insert a minimal EXIF APP1 and verify decoded pixel equality.
"""
from pathlib import Path
import datetime as dt
import hashlib
import io
import struct
from PIL import Image

SOURCE=Path("fixture/41")
OUT=Path("app/src/androidTest/assets/fixture")
OUT.mkdir(parents=True,exist_ok=True)
BASE=dt.datetime(2000,2,29,12,0,tzinfo=dt.timezone.utc)
def h(x): return hashlib.sha256(x).hexdigest()
def entry(tag,kind,count,value):
    inline=struct.pack("<I",value) if isinstance(value,int) else value.ljust(4,b"\0")
    assert len(inline)==4
    return struct.pack("<HHI",tag,kind,count)+inline

def stamp(original,timestamp):
    assert original[:2]==b"\xff\xd8" and b"Exif\0\0" not in original[:65536]
    date=timestamp.strftime("%Y:%m:%d %H:%M:%S").encode("ascii")+b"\0"
    zone=b"+00:00\0"
    exif_ifd=8+2+2*12+4
    data0=exif_ifd+2+5*12+4
    data=[date,date,date,zone,zone]
    offsets=[]
    p=data0
    for v in data: offsets.append(p);p+=len(v)
    tiff=b"II"+struct.pack("<HI",42,8)
    tiff+=struct.pack("<H",2)+entry(0x0132,2,len(date),offsets[0])+entry(0x8769,4,1,exif_ifd)+struct.pack("<I",0)
    assert len(tiff)==exif_ifd
    tiff+=struct.pack("<H",5)
    tiff+=entry(0x9000,7,4,b"0231")
    tiff+=entry(0x9003,2,len(date),offsets[1])+entry(0x9004,2,len(date),offsets[2])
    tiff+=entry(0x9011,2,len(zone),offsets[3])+entry(0x9012,2,len(zone),offsets[4])+struct.pack("<I",0)
    assert len(tiff)==data0
    tiff+=b"".join(data)
    payload=b"Exif\0\0"+tiff
    app1=b"\xff\xe1"+struct.pack(">H",len(payload)+2)+payload
    stamped=original[:2]+app1+original[2:]
    assert stamped[2+len(app1):]==original[2:]  # all original JPEG segments, including SOS unchanged
    with Image.open(io.BytesIO(original)) as a, Image.open(io.BytesIO(stamped)) as b:
        pa,pb=a.convert("RGB").tobytes(),b.convert("RGB").tobytes()
        assert a.size==b.size and pa==pb
        tags=b.getexif().get_ifd(0x8769)
        assert tags[0x9003]==date[:-1].decode("ascii") and tags[0x9011]=="+00:00",tags
        return stamped,h(pa)

files=sorted(SOURCE.glob("*.jpg"))
assert len(files)==41
report=["filename\tdate_utc\toriginal_jpeg_sha256\tstamped_jpeg_sha256\tdecoded_rgb_sha256"]
for i,p in enumerate(files):
    timestamp=BASE-dt.timedelta(minutes=i)
    original=p.read_bytes()
    stamped,pixelsha=stamp(original,timestamp)
    (OUT/p.name).write_bytes(stamped)
    report.append("\t".join((p.name,timestamp.isoformat(),h(original),h(stamped),pixelsha)))
(OUT/"FIXTURE_IDENTITY.tsv").write_text("\n".join(report)+"\n")
print("FIXTURE_CI_VERIFIED=41 decoded RGB identical; original JPEG segments/SOS bytes identical; EXIF UTC minutes validated")
