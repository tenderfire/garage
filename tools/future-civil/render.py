"""Reopen the exact original authored GLB in Blender and render a catalog preview.
    The GLB is the retained geometry source; original generator did not survive
    the cloud workspace reset. Optionally save an editable .blend using --blend.
    blender -b -t 2 -P tools/fantasy/render.py -- MODEL.glb PREVIEW.png [--blend FILE.blend]
"""
import bpy, math, sys, pathlib
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
src=pathlib.Path(args[0]).resolve(); png=pathlib.Path(args[1]).resolve()
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(src))
verts=[o.matrix_world@Vector(v) for o in bpy.context.scene.objects if o.type=='MESH' for v in o.bound_box]
lo=Vector(tuple(min(v[i] for v in verts) for i in range(3)));hi=Vector(tuple(max(v[i] for v in verts) for i in range(3)));size=hi-lo;center=(lo+hi)/2
if '--blend' in args:
 bpy.ops.wm.save_as_mainfile(filepath=str(pathlib.Path(args[args.index('--blend')+1]).resolve()))
# Blender imports glTF +Z toward -Y; hydro back camera shows its genuine propellers.
direction=Vector((.85, .95 if 'hydro' in src.stem or '--rear' in args else -1.0, .66)).normalized()
bpy.ops.object.camera_add(location=center+direction*max(size)*2.8)
cam=bpy.context.object;cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO'
q=cam.rotation_euler.to_quaternion().inverted();screen=[q@(v-center) for v in verts]
width=max(v.x for v in screen)-min(v.x for v in screen);height=max(v.y for v in screen)-min(v.y for v in screen)
cam.data.ortho_scale=max(width,height*1.6)*1.12
scene=bpy.context.scene;scene.camera=cam;scene.render.engine='CYCLES';scene.cycles.samples=40;scene.cycles.use_denoising=False
scene.world.color=(0.45,.45,.45)
def light(name,position,energy,size):
 bpy.ops.object.light_add(type='AREA',location=center+Vector(position)*max(size_dims))
 lamp=bpy.context.object;lamp.name=name;lamp.data.energy=energy*max(size_dims)**2;lamp.data.shape='DISK';lamp.data.size=size*max(size_dims);lamp.rotation_euler=(center-lamp.location).to_track_quat('-Z','Y').to_euler()
size_dims=size
light('Key',(1.5,-1.0,1.8),75,1.5);light('Fill',(-1.3,-.25,1.2),45,1.5);light('Rim',(.1,1.7,1.1),85,1.4)
scene.render.resolution_x=384;scene.render.resolution_y=240;scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA';scene.render.filepath=str(png)
bpy.ops.render.render(write_still=True)
