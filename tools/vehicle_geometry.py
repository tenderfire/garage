"""Geometry and materials for Garage vehicles. Use in a clean Blender process."""
import math
from math import cos, sin, pi, tau
from pathlib import Path
from collections import defaultdict

import bpy
import bmesh
from mathutils import Vector as V, Euler

ROOT = Path(__file__).resolve().parents[1]
assert bpy.app.background and not bpy.data.filepath, "Run with --background --factory-startup"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.fps = 30
bpy.context.preferences.filepaths.save_version = 0


def xyz(v):
    x, y, z = v
    return V((x, -z, y))


def material(name, color, metal=0, rough=.42, alpha=1):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF').inputs
    rgb = [(int(color[i:i+2],16)/255)**2.2 for i in (0,2,4)]
    m.diffuse_color = (*rgb,alpha)
    for k,v in [('Base Color',(*rgb,1)),('Roughness',rough),('Metallic',metal),('Alpha',alpha)]:
        p[k].default_value = v
    if alpha < 1:
        m.surface_render_method = 'BLENDED'
    return m


ivory = material('Porcelain','f2ebd6',.18,.29)
trim = material('Basalt','29333b',.18,.38)
black = material('Gasket','10171c',0,.52)
void = material('Intake','080d12',0,.76)
glass = material('Solar','244453',.17,.13,.47)
steel = material('Satin','adb9bb',.74,.29)
alloy = material('Forged','d9deda',.68,.22)
graphite = material('Graphite','505c62',.62,.31)
rim = material('Bronze','cd9960',.63,.32)
rubber = material('Tyre','1c2024',0,.79)
lug = material('Tyre_lug','262b30',0,.65)
orange = material('Signal','ff6827',.19,.28)
amber = material('Amber','ffad28',.32,.19)
red = material('Garnet','94162a',.19,.21)
ruby = material('Stop','ff333c',.16,.19)
led = material('DRL','f4ffff',.12,.18)
lens = material('Projector','90c8e1',.47,.14)
mirror = material('Mirror','849aa4',.82,.12)
cognac = material('Cognac','bb6d43',0,.58)
leather = material('Saddle','803f29',0,.55)
carpet = material('Felt','343337',0,.91)
screen = material('Display','123342',.22,.19)
cyan = material('LCD','49dfed',.06,.32)
spring = material('Spring','e69028',.36,.33)
shock = material('Shock','96422e',.27)
battery = material('Battery_case','414e55')
bottle = material('Reservoir','dedbc5')
blue = material('Washer','238edb')
green = material('Coolant','63c773')
yellow = material('Oil','f9c926')

origins = {}
batches = defaultdict(lambda: ([],[]))


def joint(name, pos=(0,0,0), parent=None, deg=None):
    obj = bpy.data.objects.new(name, None)
    scene.collection.objects.link(obj)
    obj.empty_display_size = .08
    obj.parent = parent
    origins[obj] = V(pos)
    obj.location = xyz(V(pos)-origins.get(parent,V((0,0,0))))
    if deg is not None:
        obj['serviceDeg'] = deg
    return obj


def mesh(part, mat, verts, faces, bevel=0):
    points, polys = batches[part, mat, bevel]
    start = len(points)
    points.extend(xyz(V(v)-origins[part]) for v in verts)
    polys.extend(tuple(i+start for i in face) for face in faces)


def bridge(n, layers, closed=False):
    return [(j*n+i,j*n+(i+1)%n,((j+1)%layers)*n+(i+1)%n,((j+1)%layers)*n+i)
            for j in range(layers if closed else layers-1) for i in range(n)]


def loft(part, mat, rows, b=0, close=False):
    n = len(rows[0])
    faces = bridge(n,len(rows),close)
    if not close:
        k = n*(len(rows)-1)
        faces += [list(range(n)), list(range(k,k+n))]
    mesh(part,mat,[p for row in rows for p in row],faces,b)


def box(part, mat, pos, size, b=0, rot=(0,0,0)):
    q = Euler(rot,'YXZ').to_matrix()
    x,y,z = [d*.5 for d in size]
    loft(part,mat,[[V(pos)+q@V((i*x,j*y,k*z)) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                   for k in (-1,1)],b)


def tube(part, mat, points, r, n=10, loop=False):
    path = list(map(V,points))
    rows = []
    u = None
    for i,p in enumerate(path):
        a = path[i-1] if i or loop else p
        d = (path[(i+1)%len(path)] if i+1<len(path) or loop else p)-a
        d.normalize()
        u = d.orthogonal().normalized() if u is None else (u-u.dot(d)*d).normalized()
        v = d.cross(u)
        rows.append([p+r*(cos(t*tau/n)*u+sin(t*tau/n)*v) for t in range(n)])
    loft(part,mat,rows,close=loop)


def cyl(part, mat, pos, r, length, axis=1, n=20):
    d = V((0,0,0))
    d[axis] = length/2
    tube(part,mat,[V(pos)-d,V(pos)+d],r,n)


def lathe(part, mat, pos, profile, axis=0, n=56):
    def point(a,r,t):
        u,v = r*cos(t),r*sin(t)
        return V(pos)+V(((a,u,v),(v,a,u),(u,v,a))[axis])
    loft(part,mat,[[point(a,r,i*tau/n) for i in range(n)] for a,r in profile],close=True)


def ring(part, mat, pos, r, w, depth, axis=2, n=40):
    lathe(part,mat,pos,[(-depth/2,r-w),(-depth/2,r),(depth/2,r),(depth/2,r-w)],axis,n)


def side(part, mat, s, outline, x, thick, b=0, taper=0):
    loft(part,mat,[[(s*(x+d-max(0,y-1.25)*taper),y,z) for z,y in outline]
                   for d in (-thick,0)],b)


def finish(model):
    # Keep one mesh per material per joint, including a separate transparent pass.
    groups = {}
    for (part,mat,b), (verts,faces) in batches.items():
        data = groups.setdefault((part,mat),bmesh.new())
        vs = [data.verts.new(p) for p in verts]
        fs = [data.faces.new([vs[i] for i in f]) for f in faces]
        bmesh.ops.recalc_face_normals(data, faces=fs)
        if b:
            edges = {e for f in fs for e in f.edges if e.calc_face_angle(0)>.55}
            bmesh.ops.bevel(data,geom=list(edges),offset=b,segments=3 if b>=.02 else 1 if b==.003 else 2,
                            affect='EDGES',clamp_overlap=True)
    for (part,mat),bm in groups.items():
        bm.normal_update()
        for e in bm.edges:
            e.smooth = e.calc_face_angle(0)<.93
        for f in bm.faces:
            f.smooth = True
        name = part.name+'_'+mat.name
        data = bpy.data.meshes.new(name)
        bm.to_mesh(data)
        bm.free()
        data.materials.append(mat)
        obj = bpy.data.objects.new(name,data)
        scene.collection.objects.link(obj)
        obj.parent = part
        mod = obj.modifiers.new('Panel highlights','WEIGHTED_NORMAL')
        mod.keep_sharp = True
        mod.weight = 55
    bpy.context.view_layer.update()
    (ROOT/'.tmp').mkdir(exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'.tmp'/f'{model}.blend'),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'assets/models'/f'{model}.glb'),
        export_format='GLB',export_apply=True,export_extras=True,export_yup=True,
        export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)
