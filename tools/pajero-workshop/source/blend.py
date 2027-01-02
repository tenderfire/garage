"""Convert the metric mesh buffers into an editable, multi-scene Blender file."""

import json
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np


def main():
    if not bpy.app.background or '--' not in sys.argv:
        raise RuntimeError('Run in background Blender with -- BUFFERS OUTPUT')
    source, output = (Path(arg).resolve() for arg in sys.argv[sys.argv.index('--') + 1:])
    if output.exists():
        raise FileExistsError(output)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with np.load(source, allow_pickle=False) as buffers:
        for index, record in enumerate(json.loads(str(buffers['index']))):
            code = record['code']
            scene = bpy.data.scenes.new(code) if index else bpy.context.scene
            scene.name = code
            scene.unit_settings.system = 'METRIC'
            scene.unit_settings.length_unit = 'MILLIMETERS'
            for part in record['parts']:
                key = part['key']
                mesh = bpy.data.meshes.new(key)
                mesh.from_pydata(buffers[f'{key}_vertices'].tolist(), [], buffers[f'{key}_faces'].tolist())
                for name in part['materials']:
                    mesh.materials.append(bpy.data.materials.get(name) or bpy.data.materials.new(name))
                mesh.polygons.foreach_set('material_index', buffers[f'{key}_materials'])
                mesh.validate(clean_customdata=False)
                mesh.update()
                bm = bmesh.new()
                bm.from_mesh(mesh)
                bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-8)
                bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
                bm.to_mesh(mesh)
                bm.free()
                mesh.update()
                obj = bpy.data.objects.new(f'{part["code"]} {part["title"]}', mesh)
                scene.collection.objects.link(obj)
                obj.location = np.asarray(part['pivot_mm']) / 1000
                obj['ref_id'] = part['code']
                obj['ref_group'] = code
                obj['ref_axis'] = part['axis'] or ''
                obj['ref_template'] = part['ref'] or ''
                obj['reference_notes'] = part['note']
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)


if __name__ == '__main__':
    main()
