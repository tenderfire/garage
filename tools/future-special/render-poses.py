"""Render actual runtime poses from GLTFLoader matrices exported by pose-render-data.mjs."""
import bpy,sys,pathlib,json
from mathutils import Vector, Matrix
args=sys.argv[sys.argv.index('--')+1:];root=pathlib.Path(args[0]);out=pathlib.Path(args[1]);poses=json.load(open(args[2]));out.mkdir(parents=True,exist_ok=True)
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));Ci=C.inverted()
for id,frames in poses.items():
 for p,records in frames.items():
  bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=str(root/'assets/models'/f'{id}.glb'))
  scene=bpy.context.scene
  for r in records:
   ob=bpy.data.objects.get(r['name'])
   if not ob:continue
   ob.matrix_world=C@Matrix([r['m'][i:i+4] for i in range(0,16,4)]).transposed()@Ci
   if not r['visible']:
    ob.hide_render=True
    for ch in ob.children_recursive:ch.hide_render=True
   bpy.context.view_layer.update()
  verts=[ob.matrix_world@Vector(v) for ob in scene.objects if ob.type=='MESH' and not ob.hide_render for v in ob.bound_box]
  lo=Vector(tuple(min(v[i] for v in verts) for i in range(3)));hi=Vector(tuple(max(v[i] for v in verts) for i in range(3)));dim=hi-lo;center=(lo+hi)*.5
  floor=bpy.data.meshes.new('Floor');floor.from_pydata([(-12,-12,-.02),(12,-12,-.02),(12,12,-.02),(-12,12,-.02)],[],[(0,1,2,3)])
  plane=bpy.data.objects.new('Floor',floor);scene.collection.objects.link(plane);mat=bpy.data.materials.new('Slate');mat.diffuse_color=(.17,.20,.23,1);floor.materials.append(mat)
  camera_data=bpy.data.cameras.new('Studio');camera=bpy.data.objects.new('Studio',camera_data);scene.collection.objects.link(camera)
  direction=Vector((1.45,-1.7,.92) if id!='rescue-engineering-rover' else (1.45,1.7,.90))
  camera.location=center+direction*max(dim);camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
  camera.data.type='ORTHO';camera.data.ortho_scale=max(dim)*1.32;scene.camera=camera
  for i,(loc,power,size) in enumerate([((-2,-3,6),1300,5),((4,-1,4),950,4),((1,5,6),1800,5)]):
   light=bpy.data.lights.new('Softbox'+str(i),'AREA');light.energy=power*(max(dim)/5)**2;light.shape='DISK';light.size=size
   ob=bpy.data.objects.new(light.name,light);scene.collection.objects.link(ob);ob.location=center+Vector(loc);ob.rotation_euler=(center-ob.location).to_track_quat('-Z','Y').to_euler()
  scene.world=bpy.data.worlds.new('Studio World');scene.world.color=(.2,.2,.2);scene.render.engine='CYCLES';scene.cycles.samples=32;scene.cycles.use_denoising=False
  scene.render.resolution_x=560;scene.render.resolution_y=400;scene.render.resolution_percentage=100
  scene.render.image_settings.file_format='PNG';scene.render.filepath=str(out/f'{id}-{p}.png');bpy.ops.render.render(write_still=True)
