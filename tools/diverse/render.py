"""Render thumbnails or reimport the retained original meshes as an editable .blend.
Run from Garage root:
  blender -b --python tools/diverse/render.py -- formula-electric --output /tmp/formula.png
  blender -b --python tools/diverse/render.py -- formula-electric --editable /tmp/formula.blend
"""
import bpy, sys, pathlib, argparse
from mathutils import Vector
parser=argparse.ArgumentParser()
parser.add_argument("id",choices=["formula-electric","airport-tug","parcel-trike","alpine-snowcat"])
parser.add_argument("--root",default=".")
parser.add_argument("--output")
parser.add_argument("--editable")
arg=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(pathlib.Path(arg.root).resolve()/"assets"/"models"/(arg.id+".glb")))
if arg.editable:
    bpy.ops.wm.save_as_mainfile(filepath=str(pathlib.Path(arg.editable).resolve()))
if not arg.output: sys.exit()
pts=[o.matrix_world@Vector(v) for o in bpy.context.scene.objects if o.type=="MESH" for v in o.bound_box]
lo=Vector([min(p[k] for p in pts) for k in range(3)])
hi=Vector([max(p[k] for p in pts) for k in range(3)])
mid=(lo+hi)*.5
extent=hi-lo
bpy.ops.object.camera_add(location=mid+Vector((7,-10,5.1)).normalized()*max(extent)*2.5)
camera=bpy.context.object
camera.rotation_euler=(mid-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.type="ORTHO"
# fit actual projected extent at 384x240.
q=camera.rotation_euler.to_quaternion().inverted()
uv=[q@(p-mid) for p in pts]
span_x=2*max(abs(p.x) for p in uv)
span_y=2*max(abs(p.y) for p in uv)
camera.data.ortho_scale=max(span_x,span_y*384/240)*1.12
s=bpy.context.scene
s.camera=camera
def area(pos,power,size):
    bpy.ops.object.light_add(type="AREA",location=mid+Vector(pos)*max(extent)/4)
    o=bpy.context.object
    o.rotation_euler=(mid-o.location).to_track_quat("-Z","Y").to_euler()
    o.data.energy=power*(max(extent)/4)**2
    o.data.shape="DISK";o.data.size=size*max(extent)/4
area((2,-4,5),1100,5)
area((-4,-1,3),650,5)
area((1,5,4),950,4)
s.world=bpy.data.worlds.new("Studio")
s.world.use_nodes=True;s.world.node_tree.nodes["Background"].inputs[0].default_value=(.20,.20,.20,1);s.world.node_tree.nodes["Background"].inputs[1].default_value=.65
s.render.engine="CYCLES";s.cycles.samples=40;s.cycles.use_denoising=False
s.render.threads_mode="FIXED";s.render.threads=2
s.render.resolution_x=384;s.render.resolution_y=240;s.render.resolution_percentage=100
s.render.film_transparent=True;s.render.image_settings.file_format="PNG";s.render.image_settings.color_mode="RGBA"
s.render.filepath=str(pathlib.Path(arg.output).resolve())
bpy.ops.render.render(write_still=True)
