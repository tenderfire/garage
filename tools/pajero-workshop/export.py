"""Export the named interactive assemblies from the Pajero workshop atlas."""

import argparse
import math
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


ASSEMBLIES = (
    'F00', 'J00', 'W20', 'W40', 'W10', 'W00', 'T00', 'D00',
    'E00', 'S00', 'B00', 'N00', 'L00', 'C00', 'A00', 'R00',
)
# Target ratios for the most tessellated surfaces. The distance guards may
# retain more triangles to preserve fits, relief and the exterior envelope.
SIMPLIFY = {
    'R01': (.29, .00065), 'R02': (.29, .00065),
    'B07': (.42, .00045), 'W01': (.50, .00055), 'W11': (.50, .00055),
    'T13': (.45, .00045), 'W47': (.52, .00040),
    'W43': (.52, .00040), 'W48': (.52, .00040),
    'E15': (.55, .00045), 'S15': (.52, .00040),
}
AXES = {'X': (1, 0, 0), 'Y': (0, 0, -1), 'Z': (0, 1, 0)}

# Colors are authored in display sRGB. Roughness and metallic are linear factors.
PALETTE = {
    'steel': ('8e9ba8', .39, .82),
    'silver': ('c8d3dd', .29, .86),
    'dark': ('3d4953', .46, .42),
    'black': ('242a30', .64, .02),
    'rubber': ('25282d', .88, 0),
    'coal': ('363b42', .72, 0),
    'white': ('e5e9e9', .37, 0),
    'red': ('b9362d', .39, .06),
    'orange': ('f07829', .43, .04),
    'yellow': ('f5bd27', .42, .04),
    'blue': ('2579b5', .48, .05),
    'teal': ('267d84', .46, .07),
    'bronze': ('bd8d56', .34, .76),
    'glass': ('97becc', .21, .19),
    'paper': ('e8dfc7', .83, 0),
}


def linear(value):
    return value / 12.92 if value <= .04045 else ((value + .055) / 1.055) ** 2.4


def prepare_materials():
    for material in bpy.data.materials:
        tag = material.name
        color, roughness, metallic = PALETTE.get(tag, (tag.removeprefix('#'), .57, .02))
        if tag not in PALETTE and not tag.startswith('#'):
            continue
        rgba = tuple(linear(channel / 255) for channel in bytes.fromhex(color)) + (1,)
        material.diffuse_color = rgba
        material.use_nodes = True
        shader = material.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = rgba
        shader.inputs['Roughness'].default_value = roughness
        shader.inputs['Metallic'].default_value = metallic
        material.use_backface_culling = True


def prepare_mesh(mesh):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-8, edges=list(bm.edges))
    # Collapse coplanar triangulation and straight perimeter segments without
    # crossing material boundaries or moving the vertices of a working surface.
    bmesh.ops.dissolve_limit(
        bm, angle_limit=math.radians(.01), verts=list(bm.verts),
        edges=list(bm.edges), delimit={'NORMAL', 'MATERIAL'},
    )
    bm.normal_update()
    for face in bm.faces:
        face.smooth = True
    for edge in bm.edges:
        edge.smooth = edge.is_manifold and edge.calc_face_angle(0) < math.radians(38)
    bm.to_mesh(mesh)
    bm.free()
    mesh.validate(clean_customdata=False)
    mesh.update()


def points(mesh):
    return [v.co.copy() for v in mesh.vertices]


def envelope(vertices):
    return [Vector(f(v[i] for v in vertices) for i in range(3)) for f in (min, max)]


def surface(mesh, vertices):
    return BVHTree.FromPolygons(vertices, [p.vertices[:] for p in mesh.polygons])


def inside_tolerance(reference, candidate, tolerance):
    before = points(reference)
    after = points(candidate)
    if max((a - b).length for a, b in zip(envelope(before), envelope(after))) > .00035:
        return False
    for tree, samples in ((surface(reference, before), after), (surface(candidate, after), before)):
        for sample in samples:
            if tree.find_nearest(sample, tolerance)[0] is None:
                return False
    return True


def simplify(part):
    spec = SIMPLIFY.get(part.name)
    if spec is None:
        return
    target, tolerance = spec
    original = part.data
    modifier = part.modifiers.new('Workshop polygon budget', 'DECIMATE')
    modifier.use_collapse_triangulate = True
    graph = bpy.context.evaluated_depsgraph_get()
    for ratio in (target, (target + 1) / 2, .85):
        modifier.ratio = ratio
        graph.update()
        candidate = bpy.data.meshes.new_from_object(part.evaluated_get(graph))
        if inside_tolerance(original, candidate, tolerance):
            part.data = candidate
            bpy.data.meshes.remove(original)
            break
        bpy.data.meshes.remove(candidate)
    part.modifiers.remove(modifier)
    part.data.name = f'{part.name}_geometry'


def mesh_signature(mesh):
    # Compare oriented polygons, materials and vertices in part-local space.
    # Rounding removes the translation round-trip noise in duplicated hardware.
    xyz = [tuple(round(c / .000005) for c in v.co) for v in mesh.vertices]
    faces = []
    for face in mesh.polygons:
        vertices = tuple(xyz[index] for index in face.vertices)
        start = vertices.index(min(vertices))
        faces.append((face.material_index, vertices[start:] + vertices[:start]))
    return tuple(m.name for m in mesh.materials), tuple(sorted(faces))


def share_references(parts):
    by_code = {part.name: part for part in parts}
    candidates = {}
    for part in parts:
        reference = part['ref_template']
        if reference:
            candidates.setdefault(reference, []).append(part)
    for reference, copies in candidates.items():
        original = by_code.get(reference)
        if original is not None:
            copies.insert(0, original)
        equivalents = {}
        for part in copies:
            signature = mesh_signature(part.data)
            if signature in equivalents:
                mesh = part.data
                part.data = equivalents[signature]
                bpy.data.meshes.remove(mesh)
            else:
                equivalents[signature] = part.data


def copy_part(source, scene):
    code = source['ref_id']
    transform = source.matrix_world.copy()
    mesh = source.data.copy()
    mesh.name = f'{code}_geometry'
    # Bake any source orientation/scale into the geometry around the same pivot.
    local = transform.to_3x3().to_4x4()
    if local != Matrix.Identity(4):
        mesh.transform(local)
        if local.determinant() < 0:
            mesh.flip_normals()
    part = bpy.data.objects.new(code, mesh)
    scene.collection.objects.link(part)
    part.location = transform.translation
    for key in ('ref_id', 'ref_group', 'ref_axis', 'ref_template'):
        part[key] = source[key]
    if source['ref_axis'] in AXES:
        part['axis'] = AXES[source['ref_axis']]
    return part


def export_assembly(code, output):
    source = bpy.data.scenes[code]
    bpy.context.window.scene = source
    bpy.context.view_layer.update()
    export_scene = bpy.data.scenes.new(f'Workshop_{code}')
    objects = sorted(source.objects, key=lambda obj: obj.get('ref_id', ''))
    if not objects or any(obj.type != 'MESH' or obj.get('ref_group') != code for obj in objects):
        raise ValueError(f'Unexpected source objects in {code}')
    if len({obj['ref_id'] for obj in objects}) != len(objects):
        raise ValueError(f'Duplicate part code in {code}')
    parts = [copy_part(obj, export_scene) for obj in objects]
    bpy.context.window.scene = export_scene
    bpy.context.view_layer.update()
    for part in parts:
        simplify(part)
        prepare_mesh(part.data)
    share_references(parts)
    meshes = {part.data for part in parts}
    path = output / f'.{code}.pending.glb'
    try:
        status = bpy.ops.export_scene.gltf(
            filepath=str(path), export_format='GLB', export_yup=True,
            use_active_scene=True, export_animations=False, export_extras=True,
            export_texcoords=False, export_attributes=False,
        )
        if status != {'FINISHED'}:
            raise RuntimeError(f'GLB export failed for {code}: {status}')
        path.replace(output / f'{code}.glb')
    finally:
        path.unlink(missing_ok=True)
        bpy.context.window.scene = source
        for obj in list(export_scene.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.scenes.remove(export_scene)
        for mesh in meshes:
            bpy.data.meshes.remove(mesh)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[2] / 'assets/pajero-workshop')
    parser.add_argument('assembly', nargs='*', metavar='ASSEMBLY')
    args = parser.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    if not bpy.app.background or not bpy.data.filepath:
        raise RuntimeError('Open Pajero-IV.blend in background Blender before running this file')
    if set(args.assembly).difference(ASSEMBLIES):
        parser.error(f'Known assemblies: {", ".join(ASSEMBLIES)}')
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    prepare_materials()
    for code in args.assembly or ASSEMBLIES:
        export_assembly(code, output)


if __name__ == '__main__':
    main()
