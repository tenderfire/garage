"""Build the original Taiga expedition wagon in a clean background Blender."""
import math
from math import cos, sin, pi, tau
from pathlib import Path
from collections import defaultdict

import bpy
import bmesh
from mathutils import Vector as V, Euler

ROOT = Path(__file__).resolve().parents[2]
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


paint = material('garage_paint_Taiga','168784',.32,.26)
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


def finish():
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
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'.tmp/taiga-4x4.blend'),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'assets/models/taiga-4x4.glb'),
        export_format='GLB',export_apply=True,export_extras=True,export_yup=True,
        export_animations=False,export_texcoords=False,export_cameras=False,export_lights=False)


body = joint('Taiga')
cab = joint('Cabin')
frame = joint('Service_Underbody')
hood = joint('Service_Hood',(0,1.235,.945),deg=-63)
tail = joint('Service_Door_REAR',(.767,1.13,-2.32),deg=-100)
bench = joint('Service_RearSeat',(0,.82,-1.03))
axles = [('F',1.45),('R',-1.46)]
sides = [(-1,'R'),(1,'L')]

# Stepped pressed roof and windscreen, rain gutter, flush longitudinal runners.
box(body,trim,(0,1.866,-.82),(1.83,.083,2.875),.04)
box(body,ivory,(0,1.923,-.815),(1.864,.116,2.93),.055)
box(cab,carpet,(0,1.831,-.8),(1.68,.027,2.72),.012)
for i in range(-3,4):
    box(body,ivory,(i*.18,1.98,-.84),(.052,.021,2.32),.01)
for s,_ in sides:
    for z in (-1.88,-.77,.25):
        box(body,trim,(s*.736,1.998,z),(.089,.062,.17),.018)
    box(body,graphite,(s*.736,2.033,-.81),(.059,.046,2.38),.021)
    tube(body,black,[(s*.86,1.227,.973),(s*.792,1.849,.574)],.054,12)
    tube(body,paint,[(s*.901,1.207,.958),(s*.828,1.87,.557)],.044,12)
loft(body,glass,[[(-.868,1.23,.968+d),(.868,1.23,.968+d),(.803,1.847,.58+d),(-.803,1.847,.58+d)]
                 for d in (0,.012)])
box(body,trim,(0,1.225,.976),(1.78,.057,.154),.022)
for x in (-.72,.035):
    tube(body,black,[(x,1.236,1.001),(x+.16,1.284,.965),(x+.38,1.304,.954)],.012)
    box(body,trim,(x+.413,1.303,.95),(.63,.024,.021),.006,(0,.032,.054))
box(cab,trim,(0,1.734,.55),(.254,.083,.045),.018)
tube(cab,black,[(0,1.73,.55),(0,1.808,.596)],.018)

# Bonnet cross sections, raised centre pressing and recessed louvres.
def bonnet(z,y,w):
    return [(x*w,y+h,z) for x,h in [(-1,-.078),(-1,-.028),(-.945,0),(-.64,.008),
            (-.54,.034),(.54,.034),(.64,.008),(.945,0),(1,-.028),(1,-.078)]]
loft(hood,paint,[bonnet(z,y,w) for z,y,w in [(.973,1.238,.805),(1.1,1.245,.804),
                  (1.87,1.224,.793),(2.14,1.205,.769),(2.245,1.162,.742)]],.012)
box(hood,trim,(0,1.163,1.54),(1.337,.035,.985),.015,(.034,0,0))
for s,_ in sides:
    box(hood,black,(s*.595,1.255,1.366),(.138,.018,.383),.008,(.026,0,0))
    for j in range(7):
        box(hood,graphite,(s*.595,1.263-j*.001,1.244+j*.041),(.117,.012,.018),.004,(.24,0,0))
    for z in (1.19,1.89):
        tube(hood,graphite,[(s*.64,1.15,z),(s*.22,1.142,z+.09),(0,1.14,z+.09)],.018)

# Continuous wheel housings cut from the fixed front and rear wings.
for s,lr in sides:
    for end,z in axles:
        arc = [(z+.49*cos(t*pi/20),.416+.49*sin(t*pi/20)) for t in range(21)]
        if end=='F':
            outline = [(.93,.46),(.93,1.232),(1.92,1.205),(2.19,1.154),(2.241,1.025),
                       (2.24,.473)]+arc
        else:
            outline = [(-2.223,.47),(-2.223,1.25),(-1.07,1.25),(-1.07,.91),
                       (-.899,.684),(-.899,.458)]+arc
        side(body,paint,s,outline,.976,.166,.012)
        arch = [(z+.49*cos(t*pi/24),.416+.49*sin(t*pi/24)) for t in range(25)]
        outer = [(z+.564*cos(t*pi/24),.416+.564*sin(t*pi/24)) for t in range(25)]
        side(body,trim,s,arch+outer[::-1],1.054,.116,.012)
        side(body,black,s,[(z+.486*cos(t*pi/24),.416+.486*sin(t*pi/24)) for t in range(25)]+[(z+.51*cos(t*pi/24),.416+.51*sin(t*pi/24)) for t in range(24,-1,-1)],.961,.39)
        tube(body,graphite,[(s*1.05,y,q) for q,y in outer],.009,8)
        # Dark tub recedes behind the tyre and hides the back of the far wing.
        side(body,black,s,arch,.607,.042)
        for t in range(1,24,4):
            q,y = [(a+b)/2 for a,b in zip(arch[t],outer[t])]
            cyl(body,steel,(s*1.055,y,q),.008,.007,0,6)
        box(body,black,(s*.886,.37,z-.497),(.27,.26,.034),.011,(.11,0,0))
    box(body,trim,(s*.914,.473,.015),(.145,.145,1.87),.026)
    box(frame,graphite,(s*.956,.37,.012),(.222,.091,1.818),.031)
    for i in range(19):
        box(frame,black,(s*1.008,.411,-.792+i*.088),(.094,.012,.051),.005)
    box(body,black,(s*.87,1.187,-.065),(.098,1.32,.068),.012)
    box(body,trim,(s*.864,1.55,-1.086),(.097,.592,.073),.014)
    side(body,black,s,[(-2.213,1.225),(-2.17,1.865),(-1.995,1.865),(-1.995,1.225)],.965,.145,.019,.136)
    side(body,glass,s,[(-2.015,1.237),(-1.994,1.837),(-1.09,1.837),(-1.09,1.236)],.936,.012,0,.136)
    box(body,trim,(s*.951,1.237,-1.636),(.053,.038,1.148),.012)
    for i in range(3):
        box(body,graphite,(s*.96,1.304+i*.057,-2.113),(.028,.021,.118),.007)
    # Fuel filler, pressed quarter, belt trim and inset enamel trail badge.
    if s == -1:
        cyl(body,trim,(s*.983,1.089,-1.785),.089,.018,0,36)
        cyl(body,paint,(s*.993,1.089,-1.785),.08,.014,0,36)
        box(body,black,(s*1.001,1.09,-1.835),(.006,.041,.013),.002)
    box(body,paint,(s*.976,1.134,-1.297),(.018,.055,.447),.008)
    for row,start,end,top in [('F',.919,-.061,.544),('R',-.073,-1.058,-.073)]:
        door = joint('Service_Door_'+row+lr,(s*.966,1.21,start),deg=-s*67)
        shape = [(start,.53),(start,1.229),(end,1.229)]
        if row=='R':
            shape += [(end,.916),(-.884,.68),(-.884,.53)]
        else:
            shape += [(end,.53)]
        side(door,paint,s,shape,.972,.091,.012)
        side(door,trim,s,[(start-.021,.55),(start-.021,1.203),(end+.022,1.203),
             (end+.022,.948),(end+(.202 if row=='R' else .022),.55)],.896,.057,.012)
        win = [(start,1.229),(top,1.85),(end,1.85),(end,1.229)]
        side(door,glass,s,win,.933,.012,0,.136)
        for a,b in zip(win,win[1:]+win[:1]):
            tube(door,black,[(s*(.94-(y-1.23)*.136),y,z) for z,y in (a,b)],.03,8)
        mid = (start+end)/2
        box(door,trim,(s*.974,1.224,mid),(.04,.04,start-end-.016),.011)
        box(door,steel,(s*.991,1.22,mid),(.009,.012,start-end-.04),.003)
        box(door,paint,(s*.974,1.134,mid),(.022,.055,start-end-.009),.01)
        stop = end+(.181 if row=='R' else .009)
        box(door,trim,(s*.973,.625,(start+stop)/2),(.045,.127,start-stop-.019),.017)
        box(door,graphite,(s*.998,.657,(start+stop)/2),(.012,.017,start-stop-.05),.005)
        box(door,black,(s*.976,1.039,end+.175),(.027,.071,.214),.013)
        box(door,graphite,(s*1.006,1.045,end+.175),(.052,.036,.186),.015)
        box(door,alloy,(s*1.031,1.05,end+.175),(.007,.013,.147),.003)
        box(door,leather,(s*.841,.955,mid),(.041,.153,.659),.02)
        box(door,trim,(s*.806,.915,mid),(.094,.066,.542),.022)
        box(door,steel,(s*.815,1.061,mid+.182),(.022,.028,.113),.009)
        cyl(door,black,(s*.834,.728,start-.185),.083,.019,0)
        ring(door,graphite,(s*.823,.728,start-.185),.081,.009,.01,0)
        box(door,rim,(s*.976,.734,mid),(.009,.011,start-end-.027),.003)
        if row=='R':
            for j in range(3):
                side(door,[rim,ivory,orange][j],s,[(end+.23+j*.066,.75),(end+.28+j*.066,.75),
                     (end+.217+j*.066,.842),(end+.167+j*.066,.842)],.979,.008)
        if row=='F':
            box(door,black,(s*.977,.827,start-.193),(.019,.087,.234),.009)
            for a,h in [(.053,.038),(.0,.055),(-.052,.035)]:
                tube(door,ivory,[(s*.99,.805,start-.193+a-.041),(s*.99,.805+h,start-.193+a),
                      (s*.99,.805,start-.193+a+.041)],.005,6)
            tube(door,trim,[(s*.921,1.255,.786),(s*1.067,1.285,.758),(s*1.131,1.33,.744)],.033)
            box(door,trim,(s*1.12,1.37,.749),(.235,.144,.123),.045)
            box(door,paint,(s*1.12,1.389,.787),(.231,.11,.08),.035)
            box(door,mirror,(s*1.12,1.368,.687),(.199,.105,.018),.008)
            box(door,amber,(s*1.184,1.352,.811),(.08,.013,.012),.005)
    for i in range(3):
        box(body,black,(s*.977,1.057,1.032+i*.081),(.024,.102,.049),.011,(.21,0,0))
    box(body,amber,(s*.979,1.027,2.078),(.019,.046,.128),.009)
    box(body,trim,(s*.974,.575,-2.117),(.089,.178,.225),.022)


# High intake hugs the fixed A-pillar, clear of the mirror and bonnet.
tube(body,trim,[(-.976,1.072,1.41),(-1.013,1.115,1.279),(-1.014,1.184,1.162),
                (-.991,1.238,1.083),(-.946,1.406,.961),(-.901,1.793,.713),
                (-.888,1.879,.699),(-.888,1.939,.717)],.048,16)
box(body,trim,(-.888,1.944,.728),(.153,.132,.197),.038)
box(body,black,(-.888,1.946,.827),(.126,.096,.018),.008)
for i in range(-2,3):
    box(body,graphite,(-.888+i*.022,1.946,.836),(.008,.08,.011),.003)
for y,z in [(1.313,1.021),(1.736,.752)]:
    tube(body,black,[(-.84,y,z-.087),(-.959 if y<1.4 else -.904,y,z)],.021)
# Recessed mask with twin projector optics and grille vanes.
box(body,paint,(0,.883,2.184),(1.916,.568,.207),.071)
box(body,black,(0,.938,2.276),(1.831,.393,.12),.056)
box(body,graphite,(0,.948,2.324),(1.782,.348,.056),.027)
box(body,void,(0,.948,2.341),(1.746,.313,.046),.022)
for i in range(-10,11):
    box(body,trim,(i*.046,.933,2.365),(.018,.226,.025),.006)
for y in (.844,.933,1.022):
    box(body,graphite,(0,y,2.381),(.964,.014,.024),.006)
# Inlaid compass emblem on the grille and stitched into the rear trim.
def crest(part,x,y,z,k):
    cyl(part,black,(x,y,z),k*.107,.023,2,36)
    ring(part,alloy,(x,y,z+.014),k*.102,k*.009,.016,2)
    for s in (-1,1):
        tube(part,ivory,[(x+s*k*.069,y-k*.041,z+.024),(x,y+k*.064,z+.024)],k*.011,8)
    tube(part,orange,[(x-k*.028,y-k*.039,z+.023),(x,y+.003,z+.023),
                      (x+k*.028,y-k*.039,z+.023)],k*.009,8)
crest(body,0,.933,2.395,1)
for s,_ in sides:
    x = s*.644
    for r,z,m in [(.161,2.36,trim),(.145,2.369,alloy),(.133,2.381,black),(.106,2.389,graphite),
                  (.089,2.397,black),(.069,2.4,mirror),(.055,2.404,lens)]:
        cyl(body,m,(x,.945,z),r,.019,2,48)
    ring(body,led,(x,.945,2.4),.128,.021,.017,2,48)
    ring(body,steel,(x,.945,2.411),.071,.008,.01,2)
    box(body,led,(x,.932,2.418),(.145,.013,.012),.005)
    for j in range(4):
        box(body,amber,(s*.831,.87+j*.049,2.371),(.047,.031,.023),.008)
    box(body,paint,(s*.885,1.154,1.58),(.209,.104,1.214),.04,(.041,0,0))
    box(body,trim,(s*.874,.538,2.168),(.242,.194,.389),.046)
    box(body,trim,(s*.874,.537,-2.156),(.242,.188,.384),.041)
    # Fixed corner posts leave the cargo opening clear.
    side(body,paint,s,[(-2.272,.497),(-2.272,1.855),(-2.059,1.855),(-2.059,.497)],.973,.209,.029,.108)
    box(body,trim,(s*.869,1.158,-2.27),(.177,.592,.076),.037)
    for y,m in [(.971,ruby),(1.153,amber),(1.335,ruby)]:
        box(body,red,(s*.869,y,-2.308),(.149,.172,.051),.024)
        box(body,black,(s*.869,y,-2.331),(.102,.125,.014),.006)
        for i in range(3):
            box(body,m,(s*.869,y+.033*(i-1),-2.343),(.094,.021,.018),.008)
for sign in (-1,1):
    z = sign*2.293
    box(body,trim,(0,.565,z),(1.912,.255,.233),.067)
    box(body,graphite,(0,.506,z+sign*.076),(1.758,.125,.125),.035)
    box(body,steel,(0,.426,z+sign*.011),(.965,.168,.237),.036,(sign*.35,0,0))
    for j in range(-3,4):
        box(body,trim,(j*.111,.419,z+sign*.138),(.06,.069,.021),.009,(sign*.35,0,0))
    for s,_ in sides:
        x = s*.599
        box(body,black,(x,.553,z+.114*sign),(.173,.122,.079),.025)
        tube(body,orange,[(x-.044,.573,z+sign*.158),(x-.044,.514,z+sign*.202),
             (x-.028,.471,z+sign*.209),(x+.028,.471,z+sign*.209),(x+.044,.514,z+sign*.202),
             (x+.044,.573,z+sign*.158)],.019,12)
        for r,m,d in [(.072,black,.116),(.056,steel,.136),(.044,led if sign>0 else ruby,.143)]:
            cyl(body,m,(s*.803,.581,z+d*sign),r,.03,2,28)
# A rear plate on its own recess, below the spare.
box(body,black,(0,.602,-2.426),(.414,.11,.031),.013)
box(body,ivory,(0,.604,-2.445),(.374,.088,.011),.005)
for i in range(-4,5):
    box(body,trim,(i*.034,.605,-2.453),(.015,.05,.009),.003)
box(body,void,(0,.651,2.405),(.966,.115,.045),.018)
for i in range(-9,10):
    box(body,trim,(i*.049,.651,2.431),(.021,.087,.011))
box(body,black,(0,.591,2.447),(.413,.095,.025),.009)

# Geometric lettering, no external font or decal files.
glyphs = {'T':[[(-1,1),(1,1)],[(0,1),(0,-1)]],
          'A':[[(-1,-1),(0,1),(1,-1)],[(-.6,-.25),(.6,-.25)]],
          'I':[[(-.55,1),(.55,1)],[(0,1),(0,-1)],[(-.55,-1),(.55,-1)]],
          'G':[[(.9,.76),(.5,1),(-.58,1),(-1,.52),(-1,-.54),(-.58,-1),(.9,-1),(.9,-.08),(0,-.08)]]}
def badge(part,y,z,k,sign):
    for i,c in enumerate('TAIGA'):
        for line in glyphs[c]:
            tube(part,ivory,[(sign*k*((i-2)*.079+x*.024),y+h*k*.027,z) for x,h in line],.0045*k,8)
badge(body,.591,2.462,.94,1)
badge(body,1.091,2.374,1.38,1)

# Hinged rear gate, recessed spare mount, parcel opening and defroster.
box(tail,paint,(0,1.023,-2.22),(1.493,.626,.113),.041)
box(tail,trim,(0,1.037,-2.163),(1.431,.564,.052),.024)
box(tail,glass,(0,1.564,-2.222),(1.394,.512,.018),.008)
for x in (-.717,.717):
    box(tail,trim,(x,1.56,-2.223),(.064,.55,.074),.027)
for i in range(7):
    box(tail,graphite,(0,1.372+i*.058,-2.233),(1.37,.003,.003))
box(tail,black,(0,1.813,-2.226),(1.458,.067,.068),.021)
box(body,ivory,(0,1.892,-2.248),(1.642,.066,.195),.03)
box(body,ruby,(0,1.856,-2.327),(.512,.036,.027),.012)
box(tail,trim,(-.605,1.15,-2.296),(.166,.054,.06),.021)
box(tail,black,(0,1.151,-2.308),(.505,.367,.12),.033)
box(tail,black,(-.205,1.743,-2.262),(.674,.023,.025),.01,(0,0,-.058))
tube(tail,trim,[(.115,1.787,-2.249),(.04,1.761,-2.26),(-.189,1.746,-2.269)],.013)
for y in (.832,1.219):
    box(tail,graphite,(.693,y,-2.294),(.156,.068,.054),.013)
    cyl(tail,trim,(.772,y,-2.301),.028,.105)
    for x in (.64,.728):
        cyl(tail,steel,(x,y,-2.325),.011,.012,2,6)

# Box-section frame, exhaust, transmission and transfer case.
box(cab,carpet,(0,.572,-.151),(1.687,.108,2.18),.034)
box(cab,carpet,(0,.696,-1.647),(1.579,.128,1.154),.029)
box(body,trim,(0,.704,-2.215),(1.534,.071,.165),.021)
for i in range(-7,8):
    box(cab,trim,(i*.092,.761,-1.687),(.03,.012,.942),.004)
for s,lr in sides:
    box(frame,trim,(s*.572,.391,0),(.125,.151,4.282),.017)
    for z in (-.719,.719):
        box(frame,graphite,(s*.711,.388,z),(.397,.092,.146),.01)
        box(frame,black,(s*.694,.324,z),(.181,.044,.168),.009)
        joint('Service_Jack_'+('F' if z>0 else 'R')+lr,(s*.694,.302,z))
    box(cab,trim,(s*.734,.798,-1.482),(.212,.353,.93),.051)
    box(cab,trim,(s*.764,.963,-1.842),(.132,.435,.657),.042)
for z in (-2.032,-1.05,-.16,.957,2.039):
    box(frame,trim,(0,.406,z),(1.221,.105,.114),.015)
box(frame,graphite,(0,.404,.431),(.41,.234,.669),.063)
for i in range(7):
    box(frame,steel,(0,.374,.207+i*.071),(.426,.185,.021),.009)
cyl(frame,graphite,(0,.398,-.164),.064,2.66,2)
box(frame,trim,(-.305,.437,-.523),(.401,.239,.837),.057)
for z in (-.804,-.237):
    box(frame,steel,(-.305,.43,z),(.411,.247,.043),.02)
tube(frame,steel,[(.241,.45,1.4),(.38,.388,.882),(.365,.371,-.904),(.381,.556,-1.43),
                  (.414,.407,-1.788),(.66,.341,-2.073),(.66,.331,-2.302)],.036,14)
cyl(frame,graphite,(.372,.379,-.405),.103,.632,2)
cyl(frame,void,(.66,.33,-2.305),.029,.01,2)

# A wheel is a single detachable assembly. Local radial profiles also form the spare.
def wheel(k,s,z):
    spare = k is None
    pos = (0,1.163,-2.51) if spare else (s*.874,.414,z)
    part = joint('Spare_Wheel' if spare else 'Wheel_'+k,pos,tail if spare else None)
    if spare:
        part.rotation_euler.z = pi/2
    def turn(m,profile,n=56):
        lathe(part,m,pos,[(s*a,r) for a,r in profile],0,n)
    def disk(m,a,r,d,n=36):
        cyl(part,m,V(pos)+V((a*s,0,0)),r,d,0,n)
    def radial(m,t,a,r,size,b=0,skew=0):
        box(part,m,V(pos)+V((s*a,cos(t)*r,sin(t)*r)),size,b,(t,skew,0))
    turn(rubber,[(-.093,.218),(-.126,.238),(-.139,.30),(-.132,.36),(-.109,.395),
                 (.109,.395),(.132,.36),(.139,.30),(.126,.238),(.093,.218)])
    for i in range(48):
        t = i*tau/48
        for sign in (-1,1):
            radial(lug,t+sign*.016,.091*sign,.395,(.084,.034,.045),.003,sign*.156)
            radial(lug,t+sign*.032,.034*sign,.4,(.073,.028,.034),.003,-sign*.45)
            radial(lug,t,.126*sign,.36,(.022,.052,.03))
    for r in (.251,.269,.337):
        turn(lug,[(.134,r-.005),(.144,r),(.134,r+.006)])
    for i in range(36):
        radial(lug,i*tau/36,.139,.306,(.008,.029,.009),0,.1)
    turn(graphite,[(-.112,.207),(-.112,.23),(.129,.23),(.129,.207)])
    turn(rim,[(.103,.196),(.105,.235),(.126,.239),(.139,.226),(.139,.196)])
    turn(alloy,[(.131,.224),(.14,.226),(.14,.234),(.131,.234)])
    disk(black,.011,.197,.025)
    disk(steel,.033,.171,.021)
    disk(graphite,.048,.105,.045)
    disk(rim,.091,.087,.082)
    disk(black,.14,.054,.022)
    disk(alloy,.153,.033,.012)
    for i in range(8):
        t = i*tau/8
        for skew in (-1,1):
            radial(rim,t+skew*.096,.104,.147,(.061,.138,.028),.008)
        for a,r,m,radius in [(.144,.071,alloy,.01),(.143,.212,steel,.007),(.046,.146,trim,.007)]:
            cyl(part,m,V(pos)+V((s*a,r*cos(t),r*sin(t))),radius,.014,0,6)
    if not spare:
        box(part,orange,V(pos)+V((s*.062,.008,-.15)),(.066,.133,.05),.018)
wheel(None,1,0)
for end,z in axles:
    cyl(frame,graphite,(0,.414,z),.053,1.612,0)
    cyl(frame,trim,(0,.414,z),.143,.251,0)
    for s,lr in sides:
        k = end+lr
        wheel(k,s,z)
        arm = joint('Service_Suspension_'+k,(s*.552,.43,z))
        for dz in (-.245,.245):
            tube(arm,graphite,[(s*.448,.356,z+dz),(s*.769,.34,z)],.033)
            cyl(arm,steel,(s*.448,.356,z+dz),.044,.088,2)
        for j in range(5):
            cyl(arm,black,(s*(.634+j*.023),.414,z),.069-j*.004,.015,0)
        anchor = (s*.631,.59,z+.097)
        damper = joint('Service_Shock_'+k,anchor,arm)
        coil = joint('Service_Spring_'+k,anchor,arm)
        for y,r,h,m in [(.505,.049,.294,shock),(.718,.028,.186,alloy),(.4,.086,.029,trim),(.797,.086,.035,trim)]:
            cyl(damper,m,(s*.631,y,z+.097),r,h)
        tube(coil,spring,[(s*.631+.074*cos(j*tau/17),.414+.36*j/102,z+.097+.074*sin(j*tau/17))
                          for j in range(103)],.012,8)


# Cabin, seats with piped bolsters, dash, steering and console.
for s,_ in sides:
    for row in (0,1):
        x,z = s*(.416 if not row else .36),.284 if not row else -.736
        back = bench if row else cab
        box(cab,trim,(x,.692,z),(.51,.155,.473),.045)
        box(cab,cognac,(x,.785,z),(.531,.124,.482),.06)
        box(back,leather,(x,1.067,z-.314),(.52,.562,.139),.064,(-.111,0,0))
        box(back,cognac,(x,1.067,z-.252),(.368,.473,.064),.031,(-.111,0,0))
        for i in range(-2,3):
            box(back,leather,(x+i*.056,1.067,z-.216),(.008,.354,.009),.003,(-.111,0,0))
        for sign in (-1,1):
            box(back,cognac,(x+sign*.214,1.067,z-.231),(.108,.489,.144),.049,(-.111,0,0))
            cyl(back,alloy,(x+sign*.069,1.365,z-.345),.011,.133)
        box(back,cognac,(x,1.463,z-.365),(.299,.197,.138),.064,(-.11,0,0))
        box(cab,ruby,(x-s*.279,.804,z-.108),(.054,.09,.045),.011)
box(cab,trim,(0,.926,.849),(1.758,.604,.165),.04)
box(cab,trim,(0,1.112,.747),(1.722,.183,.327),.052)
box(cab,cognac,(0,1.111,.586),(1.629,.081,.037),.016)
box(cab,black,(0,1.168,.534),(.396,.248,.063),.023)
box(cab,screen,(0,1.168,.501),(.36,.213,.008))
for j in range(6):
    box(cab,cyan if j!=4 else amber,(-.14+j*.055,1.149,.495),(.027,.031+j*.012,.005))
for x in (-.705,-.298,.313,.709):
    cyl(cab,black,(x,1.117,.555),.061,.034,2)
    ring(cab,alloy,(x,1.117,.535),.065,.009,.012,2)
    for i in range(3):
        box(cab,graphite,(x,1.096+i*.021,.528),(.08,.009,.012))
for x in (.46,.58):
    cyl(cab,black,(x,1.216,.559),.065,.044,2)
    ring(cab,steel,(x,1.216,.534),.06,.006,.02,2)
    box(cab,orange,(x,1.23,.52),(.006,.039,.007),0,(0,0,.49))
tube(cab,trim,[(.462,1.048,.648),(.462,1.142,.403)],.049)
tube(cab,black,[(.462+.169*cos(t*tau/44),1.142+.163*sin(t*tau/44),.403+.046*sin(t*tau/44))
                for t in range(44)],.021,12,True)
for t in (0,pi,pi*1.5):
    tube(cab,graphite,[(.462,1.142,.403),(.462+.164*cos(t),1.142+.159*sin(t),.403+.045*sin(t))],.022)
box(cab,trim,(.462,1.141,.387),(.145,.116,.065),.031)
box(cab,trim,(0,.776,.225),(.238,.296,.756),.039)
box(cab,leather,(0,.938,.023),(.227,.075,.327),.035)
cyl(cab,alloy,(0,.962,.406),.016,.134)
box(cab,black,(0,1.036,.397),(.067,.076,.085),.031)
for x in (-.066,.066):
    ring(cab,steel,(x,.928,.257),.048,.007,.012,1,24)

# Engine bay. Service parts stay separate from the fixed wiring and tray.
motor = joint('Engine')
box(motor,trim,(0,.693,1.546),(1.588,.116,1.179),.03)
box(motor,graphite,(0,.841,1.551),(.581,.349,.817),.05)
box(motor,black,(0,1.025,1.527),(.472,.136,.716),.062)
box(motor,steel,(0,1.093,1.498),(.168,.025,.594),.012)
for i in range(6):
    z = 1.262+i*.099
    for s,_ in sides:
        tube(motor,graphite,[(s*.185,1.016,z),(s*.307,1.006,z),(s*.349,.941,z),(s*.349,.837,z)],.037,12)
        box(motor,trim,(s*.133,1.084,z),(.135,.025,.042),.011)
    box(motor,black,(0,1.108,z),(.085,.01,.026))
box(motor,trim,(0,.928,2.067),(1.354,.356,.104),.023)
for i in range(-13,14):
    box(motor,steel,(i*.045,1.108,2.068),(.019,.016,.081),.004)
for s,_ in sides:
    tube(motor,black,[(s*.263,.86,1.257),(s*.401,1.036,1.285),(s*.417,1.036,1.941),
                      (s*.366,.937,2.021)],.032,12)
    for j in range(9):
        cyl(motor,graphite,(s*(.402+j*.0017),1.036,1.313+.03*j),.037,.013,2)
    box(motor,black,(s*.637,.803,1.5),(.316,.112,.934),.032)
cell = joint('Service_Battery',(-.597,.937,1.655))
box(cell,battery,(-.597,.935,1.655),(.288,.202,.375),.019)
box(cell,black,(-.597,1.046,1.655),(.306,.04,.392),.013)
box(cell,ivory,(-.597,1.068,1.664),(.149,.006,.139))
box(cell,blue,(-.597,1.074,1.689),(.117,.006,.041))
for s,_ in sides:
    cyl(cell,ruby if s==1 else steel,(-.597+s*.092,1.08,1.53),.025,.039)
    tube(motor,black,[(-.597+s*.092,1.073,1.527),(-.597+s*.11,1.069,1.391),(-.62,.959,1.342)],.009)
for name,x,z,y,m in [('Coolant',-.569,1.215,1.046,green),('Oil',.159,1.742,1.096,yellow),
                      ('Washer',.613,1.781,1.025,blue),('Brake',.565,1.215,1.049,amber)]:
    if name!='Oil':
        box(motor,bottle,(x,y-.095,z),(.205,.173,.238),.041)
        cyl(motor,m,(x,y-.051,z),.106,.013)
    cyl(motor,trim,(x,y,z),.048,.041)
    cap = joint('Service_'+name+'Cap',(x,y+.033,z))
    cyl(cap,m,(x,y+.033,z),.062,.037,1,24)
    for i in range(12):
        t = i*tau/12
        cyl(cap,m,(x+.061*cos(t),y+.033,z+.061*sin(t)),.006,.032,1,6)
    box(cap,black,(x,y+.054,z),(.069,.008,.012),.003)
finish()
