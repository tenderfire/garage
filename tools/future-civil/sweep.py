"""GLB triangle intersection sweep for independent work and service poses."""
import bpy,sys,math
from mathutils import Quaternion,Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
src=Path(sys.argv[sys.argv.index('--')+1]);bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete();bpy.ops.import_scene.gltf(filepath=str(src))
aero=src.stem.startswith('aero');abyss=src.stem.startswith('abyss')
names=['Future_Duct_L','Future_Duct_R','Future_Fan_L','Future_Fan_R'] if aero else ['Future_Turret','Future_Boom','Future_Stick','Future_Claw','Future_Jaw_L','Future_Jaw_R']+(['Future_Prop_L','Future_Prop_R'] if abyss else ['Future_Load'])
r={n:bpy.data.objects[n] for n in names}
def under(o,n):
 while o:
  if o==r[n]:return True
  o=o.parent
 return False
def tree(o):
 m=o.data;return BVHTree.FromPolygons([o.matrix_world@v.co for v in m.vertices],[tuple(p.vertices) for p in m.polygons],all_triangles=True)
moving=[o for o in bpy.context.scene.objects if o.type=='MESH' and any(under(o,n) for n in names)]
fixed=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in moving]
hold={o.name:tree(o) for o in fixed};rest={n:o.rotation_quaternion.copy() for n,o in r.items()};positions={n:o.location.copy() for n,o in r.items()}
def ramp(p,a,b):
 x=max(0,min(1,(p-a)/(b-a)));return x*x*(3-2*x)
AX={'x':(1,0,0),'y':(0,0,1),'z':(0,-1,0)}
def setq(n,axis,theta):
 r[n].rotation_mode='QUATERNION';r[n].rotation_quaternion=rest[n]@Quaternion(AX[axis],theta)
def pose(p):
 if aero:
  a=(ramp(p,.05,.38)-ramp(p,.67,.99))*math.pi*.33
  for k in ('L','R'):setq('Future_Duct_'+k,'x',a);setq('Future_Fan_'+k,'y',(1 if k=='L' else -1)*10*math.pi*ramp(p,0,1))
 elif not abyss:
  a=.38 if src.stem.startswith('atlas') else .31
  swing=ramp(p,.16,.34)-ramp(p,.66,.84)
  raise_=ramp(p,.09,.16)-ramp(p,.34,.43)+ramp(p,.57,.66)-ramp(p,.84,.93)
  open_=(1-ramp(p,.03,.09))+(ramp(p,.43,.48)-ramp(p,.52,.57))+ramp(p,.93,.97)-ramp(p,.97,1)
  setq('Future_Turret','y',a*swing);setq('Future_Boom','x',.20*raise_);setq('Future_Jaw_L','z',.30*open_);setq('Future_Jaw_R','z',-.30*open_)
  load=r['Future_Load'];load.location=positions['Future_Load'];load.rotation_quaternion=rest['Future_Load']
  bpy.context.view_layer.update()
  if .09<=p<=.43 or .57<=p<=.93:
   world=r['Future_Claw'].matrix_world@Vector((0,0,-.22))
   load.location=load.parent.matrix_world.inverted()@world if load.parent else world
   setq('Future_Load','y',a*swing)
  elif .43<p<.57:
   pivot=positions['Future_Turret'];load.location=pivot+Quaternion((0,0,1),a)@(positions['Future_Load']-pivot);setq('Future_Load','y',a)
 else:
  side=(ramp(p,.04,.30)-ramp(p,.69,.99))*math.pi*.22;reach=ramp(p,.20,.43)-ramp(p,.70,.99)
  grasp=ramp(p,.08,.23)-ramp(p,.48,.61)+ramp(p,.76,.88)-ramp(p,.9,.99)
  for n,a,t in [('Future_Turret','y',side),('Future_Boom','x',-reach*.20),('Future_Stick','x',reach*.24),('Future_Claw','x',-reach*.18),('Future_Jaw_L','z',grasp*.28),('Future_Jaw_R','z',-grasp*.28)]:setq(n,a,t)
  if abyss:
   setq('Future_Prop_L','z',10*math.pi*ramp(p,0,1));setq('Future_Prop_R','z',-10*math.pi*ramp(p,0,1))
 bpy.context.view_layer.update()
def collisions(p):
 pose(p)
 out={}
 for m in moving:
  mt=tree(m)
  for f in fixed:
   pairs=mt.overlap(hold[f.name])
   if pairs:out[(m.name,f.name)]=len(pairs)
 return out
base=collisions(0);bad={}
for i in range(1,25):
 q=collisions(i/24)
 for k,v in q.items():
  if k not in base or v>base[k]+20:bad[k]=max(bad.get(k,0),v)
print('WORK BASE',base);print('WORK NEW',bad)
pose(0)
# Test each door/hood against static mesh, allowing the rest seam contacts only.
for name,axis,deg in [('Service_Door_FL','y',-66),('Service_Door_FR','y',66),('Service_Door_REAR','x',95),('Service_Hood','x',90 if abyss else -90)]:
 r={name:bpy.data.objects[name]};rest={name:r[name].rotation_quaternion.copy()}
 moving=[o for o in bpy.context.scene.objects if o.type=='MESH' and under(o,name)]
 fixed=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in moving];hold={o.name:tree(o) for o in fixed}
 def qpose(p):
  setq(name,axis,math.radians(deg)*p);bpy.context.view_layer.update()
  out={}
  for m in moving:
   mt=tree(m)
   for f in fixed:
    if mt.overlap(hold[f.name]):out[(m.name,f.name)]=len(mt.overlap(hold[f.name]))
  return out
 base=qpose(0);badp={}
 for i in range(1,17):
  q=qpose(i/16)
  for k,v in q.items():
   if k not in base or v>base[k]+20:badp[k]=max(badp.get(k,0),v)
 print(name,'BASE',base,'NEW',badp);qpose(0)
