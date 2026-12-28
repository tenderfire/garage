"""Actual exported triangle surface overlap of moving parts against obstacles."""
import bpy,sys,math,pathlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree
id=sys.argv[-1];root=pathlib.Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(root/'assets/models'/f'{id}.glb'))
scene=bpy.context.scene
def get(n): return bpy.data.objects[n]
def meshes(obj):return [o for o in obj.children_recursive if o.type=='MESH']
def bv(o):
    v=[o.matrix_world@x.co for x in o.data.vertices]
    f=[tuple(p.vertices) for p in o.data.polygons]
    return BVHTree.FromPolygons(v,f)
def merged(objects):
    vs=[];fs=[]
    for o in objects:
      n=len(vs);vs.extend(o.matrix_world@x.co for x in o.data.vertices);fs.extend(tuple(n+i for i in p.vertices) for p in o.data.polygons)
    return BVHTree.FromPolygons(vs,fs)
def clamp(p):return max(0,min(1,p))
def ramp(p,a,b):
 t=clamp((p-a)/(b-a));return t*t*(3-2*t)
def cycle(p,a,b,c,d):return ramp(p,a,b)-ramp(p,c,d)
# moving component vs unrelated static groups; attachment surfaces deliberately not compared.
if id=='tunnel-borer':
 tests=[('Work_DrillSlide',['Cabin','Service_Hood','Service_Battery','Vehicle','TrackAssembly']),('Work_DrillHead',['DrillFrame'])]
elif id=='field-robot-lab':
 tests=[('Work_LabElbow',['Cabin','Vehicle','Service_Hood','Service_Battery']),('Work_LabShoulder',['Cabin','Service_Hood','Service_Battery']),('Work_LabWrist',['Cabin','Vehicle','Service_Hood','Service_Battery'])]
else:tests=[('Service_Door_REAR',['Vehicle','Cabin','Service_Underbody','Wheel_RL','Wheel_RR'])]
# actual GLB named nodes and bounding volume hierarchies. preserve intentional attachment overlap.
bpy.context.view_layer.update()
obstacles={(a,b):merged(meshes(get(b))) for a,bs in tests for b in bs}
moving={a:meshes(get(a)) for a,bs in tests}
names=['Work_DrillSlide','Work_DrillHead'] if id=='tunnel-borer' else ['Work_LabYaw','Work_LabShoulder','Work_LabElbow','Work_LabWrist','Work_Jaw_L','Work_Jaw_R'] if id=='field-robot-lab' else ['Work_LiftGate','Service_Door_REAR']
base={n:(get(n).location.copy(),get(n).rotation_quaternion.copy()) for n in names}
# Imported GLB uses Quaternion transform; set relative rotations around converted axis.
from mathutils import Quaternion
def rot(n,axis,deg):
 get(n).rotation_mode='QUATERNION';get(n).rotation_quaternion=base[n][1]@Quaternion(axis,math.radians(deg))
hits={}
for i in range(65):
 p=i/64
 for n,(loc,q) in base.items():get(n).location=loc;get(n).rotation_quaternion=q
 if id=='tunnel-borer':
  get('Work_DrillSlide').location.y-=.48*cycle(p,.04,.29,.74,.98);rot('Work_DrillHead',(0,-1,0),1440*ramp(p,.26,.76))
 elif id=='field-robot-lab':
  a=cycle(p,.04,.27,.68,.98);rot('Work_LabYaw',(0,0,1),42*a);rot('Work_LabShoulder',(1,0,0),-12*a);rot('Work_LabElbow',(1,0,0),30*a);rot('Work_LabWrist',(1,0,0),-18*a);j=cycle(p,.30,.45,.58,.72);rot('Work_Jaw_L',(0,-1,0),-10*j);rot('Work_Jaw_R',(0,-1,0),10*j)
 else:
  rot('Service_Door_REAR',(1,0,0),-90*cycle(p,.03,.22,.79,.98));get('Work_LiftGate').location.z-=1.07*cycle(p,.26,.46,.58,.77)
 bpy.context.view_layer.update()
 for a,bs in tests:
  M=merged(moving[a])
  for b in bs:
   k=(a,b);h=len(M.overlap(obstacles[k]))
   if h:hits.setdefault(k,[]).append((i,h))
 if id=='field-robot-lab':
  h=len(merged(meshes(get('Work_Jaw_L'))).overlap(merged(meshes(get('Work_Jaw_R')))))
  if h:hits.setdefault(('Work_Jaw_L','Work_Jaw_R'),[]).append((i,h))
print('COLLISIONS',id,[(k,len(v),max(n for i,n in v),v[:5])for k,v in hits.items()])
assert not hits,id+' unrelated part collision'
# Actual wheel meshes against chassis/cab/painted body; suspension hub mating ignored.
if id!='tunnel-borer':
 for k in ['FL','FR','RL','RR']:
  W=merged(meshes(get('Wheel_'+k)));counts=[(n,len(W.overlap(merged(meshes(get(n))))))for n in ['Vehicle','Cabin','Service_Underbody']]
  print('WHEEL',k,counts);assert not any(n for _,n in counts),(k,counts)
  if k.startswith('F'):
   pivot=get('Wheel_'+k).matrix_world.translation
   vs=[];fs=[]
   for o in meshes(get('Wheel_'+k)):
    off=len(vs);vs.extend(o.matrix_world@v.co for v in o.data.vertices);fs.extend(tuple(off+i for i in f.vertices) for f in o.data.polygons)
   for angle in [-32,32]:
    q=Quaternion((0,0,1),math.radians(angle))
    W=BVHTree.FromPolygons([pivot+q@(v-pivot) for v in vs],fs)
    counts=[(n,len(W.overlap(merged(meshes(get(n))))))for n in ['Vehicle','Cabin','Service_Underbody']]
    print('STOCK STEER',k,angle,counts);assert not any(n for _,n in counts),(k,angle,counts)
if id!='tunnel-borer':
 import json
 variants=json.load(open('/tmp/'+id+'-replacement.json'))
 bodies={n:merged(meshes(get(n))) for n in ('Vehicle','Cabin','Service_Underbody')}
 for kind,m in variants.items():
  for corner in ['FL','FR','RL','RR']:
   s=1 if corner[-1]=='L' else -1;z=1.36 if corner[0]=='F' else -1.36
   p0=Vector((s*.83,-z,.48))
   for angle in ([0,-32,32] if corner[0]=='F' else [0]):
    q=Quaternion((0,0,1),math.radians(angle))
    verts=[p0+q@(Vector((s*x,y+(1.36-z),h))-p0) for x,y,h in m['verts']]
    W=BVHTree.FromPolygons(verts,m['faces'])
    counts=[(n,len(W.overlap(tree)))for n,tree in bodies.items()]
    print('VARIANT',kind,corner,angle,counts)
    assert not any(n for _,n in counts),(kind,corner,angle,counts)
if id=='tunnel-borer':
    X,Y,Z,R=1.13,.50,1.48,.44
    L=2*Z;P=2*L+2*math.pi*R
    def track(d):
     d=d%P
     if d<L:return Y-R,-Z+d,0
     d-=L
     if d<math.pi*R:
      a=d/R;return Y-R*math.cos(a),Z+R*math.sin(a),-a
     d-=math.pi*R
     if d<L:return Y+R,Z-d,-math.pi
     d-=L;a=d/R;return Y+R*math.cos(a),-Z-R*math.sin(a),-math.pi-a
    neighborHits=0;worstY=100;count=0
    for lr,side in [('L',1),('R',-1)]:
     shoes=[get(f'TrackShoe_{lr}_{i:02}') for i in range(64)]
     for shift in range(8):
      for i,o in enumerate(shoes):
       y,z,a=track(i*P/64+shift*P/512)
       o.location=(side*X,-z,y);o.rotation_mode='QUATERNION';o.rotation_quaternion=Quaternion((1,0,0),a)
      bpy.context.view_layer.update()
      for i,o in enumerate(shoes):
       s=meshes(o);neighbor=meshes(shoes[(i+1)%64])
       neighborHits+=len(merged(s).overlap(merged(neighbor)));count+=1
       for m in s:
        worstY=min(worstY,min((m.matrix_world@v.co).z for v in m.data.vertices))
    print('TRACK ADJACENCY',count,'triangle intersections',neighborHits,'minfloor',worstY)
    assert neighborHits==0 and worstY>=-.004
if id=='cargo-shuttle':
 import json
 rot('Service_Door_REAR',(1,0,0),-95)
 bpy.context.view_layer.update()
 static=merged(meshes(get('Work_LoadPlatform'))+meshes(get('Vehicle'))+meshes(get('Cabin'))+meshes(get('Service_Hood')))
 checked=0
 for key,g in json.load(open('/tmp/cargo-shuttle-cargo.json')).items():
  for p in g['poses']:
   W=BVHTree.FromPolygons([Vector(v)+Vector(p) for v in g['verts']],g['faces'])
   hit=len(W.overlap(static));assert hit==0,(key,p,hit)
   checked+=1
 print('CARGO PATHS',checked,'no intersections')
hood=get('Service_Hood');baseq=hood.rotation_quaternion.copy();hgroup=meshes(hood)
ob_names=['Cabin','Service_Battery']+(['Work_DrillSlide'] if id=='tunnel-borer' else ['Work_LabYaw'] if id=='field-robot-lab' else ['Work_LoadPlatform'])
obstacle={n:merged(meshes(get(n)))for n in ob_names}
hh={}
for i in range(33):
 hood.rotation_mode='QUATERNION';hood.rotation_quaternion=baseq@Quaternion((0,-1,0) if id=='tunnel-borer' else (1,0,0),math.radians((78 if id=='tunnel-borer' else -78)*i/32));bpy.context.view_layer.update()
 H=merged(hgroup)
 for n,t in obstacle.items():
  hit=len(H.overlap(t))
  if hit:hh.setdefault(n,[]).append((i,hit))
print('HOOD',id,[(n,len(h),max(x[1] for x in h))for n,h in hh.items()])
assert not hh,id+' hood interference'
