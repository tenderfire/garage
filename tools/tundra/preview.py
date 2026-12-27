"""Render a transparent catalogue view from the editable Tundra scene."""

from pathlib import Path
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = 720
scene.render.resolution_y = 516
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = str(root/'.tmp/tundra-preview.png')
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'

world = bpy.data.worlds.new('Overcast')
world.use_nodes = True
world.node_tree.nodes.get('Background').inputs[0].default_value = (.61,.74,.87,1)
world.node_tree.nodes.get('Background').inputs[1].default_value = .43
scene.world = world


def point_at(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()


def softbox(name, pos, color, watts, size):
    light = bpy.data.lights.new(name, 'AREA')
    light.energy, light.color, light.shape, light.size = watts, color, 'DISK', size
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = pos
    point_at(obj, (0,0,1.35))


softbox('Key', (1,-5,7), (1,.89,.73), 1400,5.1)
softbox('Side', (6,1,4.7), (.76,.88,1), 1150,5.1)
softbox('Rim', (-3,4,6), (.79,1,.94), 2200,4)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.013))
bpy.context.object.is_shadow_catcher = True
camera = bpy.data.cameras.new('Catalogue')
camera.type = 'ORTHO'
camera.ortho_scale = 6.35
obj = bpy.data.objects.new('Catalogue', camera)
scene.collection.objects.link(obj)
obj.location = (-9,-5.7,5.68)
point_at(obj, (0,.05,1.35))
scene.camera = obj
bpy.ops.render.render(write_still=True)

# Resize after rendering so the fine grille and tread retain anti-aliasing.
preview = bpy.data.images.load(scene.render.filepath)
preview.scale(320, 229)
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 89
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
preview.save_render(str(root/'assets/thumbs/tundra-6x6.webp'), scene=scene)
