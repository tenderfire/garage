# Apply from repository root. New last root preserves all existing index paths.
from pathlib import Path
p=Path('tools/future-civil/build.py')
s=p.read_text()
old='finish(MODEL,instances)'
assert s.count(old)==1
s=s.replace(old, """if ROVER:
    # The hood is a moving skin, not the engine-bay side wall.  Match its
    # tapered lower edge with fixed 22 mm cheeks, leaving a 10 mm panel seam.
    # A new final root preserves all existing scene-child paths and paint dabs.
    cheeks=joint('Atlas_BayCheeks')
    for sign in (-1,1):
        cheek_rows=[]
        for z,xb,xt,top in [
            (CABFRONT+.095,W-.018,W-.041,hy-.010),
            (L-.35,W-.077,W-.079,hy-.040),
            (L-.08,W*.78,W*.78-.003,hy-.150),
        ]:
            low=FLOOR+.033
            cheek_rows.append([(sign*xb,low,z),(sign*xt,top,z),
                               (sign*(xt-.022),top,z),(sign*(xb-.022),low,z)])
        loft(cheeks,PNT,cheek_rows,.005)
finish(MODEL,instances)""")
p.write_text(s)
