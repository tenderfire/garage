"""Reopen the original Garage GLBs in Blender as editable geometry and render
transparent catalogue previews. The GLBs are the preserved authoring sources;
the original procedural generator was lost when the workspace restarted."""
import bpy, sys, pathlib, math
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
root=pathlib.Path(args[0]); out=pathlib.Path(args[1]); mode=args[2] if len(args)>2 else 'thumb'
out.mkdir(parents=True,exist_ok=True)
ids=['atlas-crane','port-container-lifter','rescue-engineering-rover']
for id in ids:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(root/'assets/models'/f'{id}.glb'))
 scene=bpy.context.scene
 for ob in scene.objects:
  if ob.name.startswith(('Work_Container','Work_RescueLoad')):ob.hide_render=True
 verts=[ob.matrix_world@Vector(v) for ob in scene.objects if ob.type=='MESH' for v in ob.bound_box]
 lo=Vector(tuple(min(v[i] for v in verts) for i in range(3)));hi=Vector(tuple(max(v[i] for v in verts) for i in range(3)));dim=hi-lo;center=(lo+hi)*.5
 if mode=='blend':
  bpy.ops.wm.save_as_mainfile(filepath=str(out/f'{id}.blend'));continue
 camera_data=bpy.data.cameras.new('Studio');camera=bpy.data.objects.new('Studio',camera_data);scene.collection.objects.link(camera)
 # Blender glTF import: vehicle nose is -Y. Frame front left at a useful 3/4 angle.
 camera.location=center+Vector((-1.15,-1.45,.90))*max(dim);camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
 camera.data.type='ORTHO';camera.data.ortho_scale=max(dim)*1.25;scene.camera=camera
 for i,(p,power,size) in enumerate([((-2,-3,6),1300,5),((4,-1,4),950,4),((1,5,6),1800,5)]):
  light=bpy.data.lights.new('Softbox'+str(i),'AREA');light.energy=power*(max(dim)/5)**2;light.shape='DISK';light.size=size
  ob=bpy.data.objects.new(light.name,light);scene.collection.objects.link(ob);ob.location=center+Vector(p);ob.rotation_euler=(center-ob.location).to_track_quat('-Z','Y').to_euler()
 scene.world=bpy.data.worlds.new('Studio World');scene.world.color=(.2,.2,.2);scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
 scene.render.resolution_x=384;scene.render.resolution_y=240;scene.render.resolution_percentage=100
 scene.render.film_transparent=True;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.filepath=str(out/f'{id}.png')
 bpy.ops.render.render(write_still=True)
