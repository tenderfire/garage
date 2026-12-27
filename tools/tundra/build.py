"""Original Tundra 6×6. Garage axes are +Z forward and +Y up, in metres."""

import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from vehicle_geometry import *

MODEL = 'tundra-6x6'
SIDES = ((1, 'L'), (-1, 'R'))
AXLES = (('F', 1.94), ('R2', -.49), ('R', -2.04))
TYRE_RADIUS = .704

paint = material('garage_paint_Tundra', 'bddc29', .23, .29)
pine = material('Deep_pine', '203439', .3, .32)
jade = material('Mineral_teal', '287a73', .31, .29)
snow = material('Polar_white', 'f2f6e8', .2, .28)
mesh_dark = material('Radiator', '161e20', .23, .7)
seat_fabric = material('Moss_fabric', '526057', .02, .76)
can = material('Expedition_red', 'ad3420', .16, .45)

body = joint('Tundra')
frame = joint('Service_Underbody')
cab = joint('Cabin')
hood = joint('Service_Hood', (0, 1.999, 1.806), deg=-68)
gate = joint('Service_Door_REAR', (.866, 1.63, -2.805), deg=-100)
bench = joint('Service_RearSeat', (0, 1.62, .225))


def build_tyres():
    instances = {}
    for s, side_key in SIDES:
        for i, (axle_key, z) in enumerate(AXLES):
            key = axle_key + side_key
            pos = (s*1.022, TYRE_RADIUS, z)
            wheel = joint('Wheel_' + key, pos)
            if i == 0:
                template = wheel
                instances[template] = []
                build_tyre(wheel, s, pos)
            else:
                instances[template].append(wheel)
            build_suspension(key, s, z)
    return instances


def build_tyre(part, s, center):
    def at(axial, radius, angle):
        return V(center) + V((s*axial, radius*cos(angle), radius*sin(angle)))

    def turn(mat, profile):
        lathe(part, mat, center, [(s*a, r) for a, r in profile], n=64)

    shoulder = [(.224,.258),(.297,.288),(.348,.351),(.366,.435),(.357,.516),
                (.329,.579),(.28,.627),(.195,.657),(.09,.664),(0,.666)]
    turn(rubber, shoulder + [(-a,r) for a,r in reversed(shoulder[:-1])])
    for i in range(26):
        t = i*tau/26
        for sign in (-1, 1):
            # Two interleaved sweeping paddles leave a central drainage seam.
            rows = []
            for a,r,k,h in [(.028,.662,.071,.04),(.129,.655,.038,.043),
                            (.23,.639,-.025,.046),(.293,.60,-.076,.042),
                            (.333,.545,-.081,.031),(.354,.479,-.063,.022)]:
                shoulder_wrap = max(0, (a-.22)/.134)
                rows.append([at(sign*(a+v*shoulder_wrap), r+v*(1-.78*shoulder_wrap), t+k+sign*.055+u)
                             for v,u in [(-.009,-.071),(h,-.043),(h,.049),(-.009,.07)]])
            loft(part, lug, rows, .004)
        box(part, lug, at(.365,.447,t+.08), (.016,.025,.048), .004, (t,0,0))
    turn(trim, [(-.245,.23),(-.245,.275),(.252,.275),(.281,.242),(.281,.226)])
    turn(alloy, [(.24,.257),(.254,.284),(.286,.285),(.307,.268),(.303,.253)])
    turn(jade, [(.301,.24),(.305,.264),(.317,.265),(.322,.247)])
    cyl(part, black, at(.188,0,0), .246,.035,0,40)
    cyl(part, graphite, at(.254,0,0), .129,.127,0,36)
    cyl(part, pine, at(.327,0,0), .091,.039,0,12)
    cyl(part, snow, at(.349,0,0), .049,.011,0,16)
    for i in range(16):
        t = i*tau/16
        cyl(part, steel, at(.32,.254,t), .012,.013,0,6)
        if i%2 == 0:
            box(part, graphite, at(.259,.177,t), (.074,.141,.064), .014, (t,0,0))
            cyl(part, steel, at(.321,.111,t), .013,.013,0,6)
    tube(part, steel, [at(.355,.028,.4), at(.356,.138,.4), at(.303,.218,.4)], .007)


def build_suspension(key, s, z):
    pivot = joint('Service_Suspension_' + key, (s*.52, .704, z))
    box(pivot, graphite, (s*.625,.71,z), (.22,.23,.208), .04)
    cyl(pivot, steel, (s*.707,.704,z), .078,.219,0,18)
    for dz in (-.235, .235):
        tube(pivot, graphite, [(s*.43,.573,z+dz),(s*.62,.606,z),(s*.736,.707,z)], .032)
    anchor = (s*.57,1.05,z)
    shock_part = joint('Service_Shock_' + key, anchor, pivot)
    coil = joint('Service_Spring_' + key, anchor, pivot)
    cyl(shock_part, shock, (s*.57,.917,z), .041,.253,1,16)
    cyl(shock_part, alloy, (s*.57,1.154,z), .024,.253,1,16)
    for y in (.806,1.278):
        cyl(shock_part, trim, (s*.57,y,z), .073,.043,1,16)
    tube(coil, spring, [(s*.57+.059*cos(i*tau/14), .811+.464*i/98, z+.059*sin(i*tau/14))
                        for i in range(99)], .012,8)
    jack_z = {'F':.96, 'R2':-.25, 'R':-1.42}[key[:-1]]
    box(frame, graphite, (s*.412,.526,jack_z), (.18,.097,.225), .018)
    joint('Service_Jack_' + key, (s*.412,.4775,jack_z))


def hull():
    side(frame, pine, 1, [(-2.78,1.51),(2.711,1.51),(2.6,.95),(1.98,.52),
                         (-2.05,.52),(-2.77,.87)], .52,1.04,.037)
    for x in (-.34,-.17,0,.17,.34):
        box(frame, graphite, (x,.51,-.03), (.087,.045,4.24), .017)
    for _,z in AXLES:
        cyl(frame, trim, (0,.681,z), .079,1.19,0,20)
    box(body, pine, (0,1.529,.041), (2.03,.099,5.495), .036)
    box(cab, carpet, (0,1.597,.943), (1.84,.045,2.273), .018)
    for s,_ in SIDES:
        # Full-length modular fenders follow the silhouette of the three tyres.
        for axle,z in AXLES:
            outline = [(z+dz,y) for dz,y in [(-.79,1.36),(-.65,1.51),(-.5,1.58),
                       (.47,1.58),(.64,1.531),(.765,1.38),(.681,1.36),(.566,1.453),
                       (.47,1.479),(-.51,1.479),(-.622,1.433),(-.702,1.328)]]
            side(body, pine, s, outline, 1.418,.483,.016)
            box(body, jade, (s*1.416,1.532,z), (.021,.047,.961), .009)
            for dz in (-.417,.417):
                cyl(body, steel, (s*1.431,1.532,z+dz), .013,.009,0,8)
        tube(frame, pine, [(s*.49,.88,1.074),(s*1.28,.88,1.037),
                          (s*1.28,.88,.25),(s*.49,.88,.221)], .041)
        for y in (.886,1.152,1.419):
            box(frame, graphite, (s*1.087,y,.638), (.441,.06,.432), .017)
            for dz in (-.14,0,.14):
                box(frame, steel, (s*1.134,y+.033,.638+dz), (.298,.017,.024), .005)
        tube(body, pine, [(s*1.042,1.57,.289),(s*1.234,1.499,.368),
                          (s*1.262,1.19,.405),(s*1.309,1.09,.446)], .026)


def greenhouse():
    box(body, paint, (0,2.783,.805), (2.041,.103,2.011), .044)
    box(body, pine, (0,2.713,.759), (1.962,.078,2.08), .031)
    box(body, paint, (0,2.812,1.593), (2.088,.116,.414), .038)
    box(body, pine, (0,2.791,1.792), (2.102,.085,.081), .014)
    for s,_ in SIDES:
        # Accessory feet sit directly on these raised rails.
        box(body, jade, (s*.64,2.855,.926), (.104,.058,1.673), .017)
        for z in (.401,1.46):
            box(body, jade, (s*.64,2.85,z), (.155,.069,.178), .019)
        box(body, amber, (s*.879,2.801,1.831), (.122,.031,.011), .006)
        box(body, paint, (s*.941,1.676,.814), (.16,.2,2.141), .032)
        box(body, glass, (s*.945,2.426,.095), (.038,.49,.453), .009)
        for z in (-.153,.325):
            box(body, pine, (s*.944,2.433,z), (.11,.562,.07), .014)
        box(body, pine, (s*.943,2.157,.092), (.111,.073,.507), .01)
        box(body, paint, (s*.941,1.945,.099), (.12,.344,.495), .026)
        tube(body, graphite, [(s*1.001,1.834,.231),(s*1.076,1.863,.231),
                             (s*1.076,2.127,.231),(s*1.001,2.151,.231)], .018)
        door(s)
        # Raked split windscreen with aluminum pantograph blades and dark seals.
        loft(body, glass, [[(s*x,y,z+dz) for x,y,z in
                           [(.036,2.088,1.838),(.941,2.088,1.838),
                            (.933,2.716,1.619),(.036,2.716,1.619)]] for dz in (-.024,0)], .008)
        tube(body, pine, [(s*.963,2.06,1.834),(s*.953,2.736,1.605)], .043)
        tube(body, black, [(s*.311,2.128,1.841),(s*.449,2.207,1.822),(s*.687,2.241,1.813)], .013)
        tube(body, graphite, [(s*.461,2.208,1.822),(s*.853,2.264,1.795)], .012)
    tube(body, pine, [(0,2.06,1.851),(0,2.743,1.615)], .036)
    box(body, pine, (0,2.049,1.811), (1.97,.112,.167), .029)
    for y in (2.179,2.701):
        box(body, pine, (0,y,-.169), (1.959,.095,.075), .017)
    for x in (-.875,.875):
        box(body, pine, (x,2.443,-.176), (.106,.501,.074), .014)
    box(body, glass, (0,2.451,-.202), (1.643,.447,.025), .012)
    box(body, paint, (0,1.889,-.18), (1.929,.46,.089), .032)


def door(s):
    name = 'Service_Door_FL' if s > 0 else 'Service_Door_FR'
    part = joint(name, (s*1.004,1.852,1.854), deg=-74*s)
    side(part, paint, s, [(.373,1.746),(1.827,1.746),(1.837,2.103),(.371,2.149)], 1.003,.102,.018)
    profile = [(.381,2.151),(1.819,2.111),(1.626,2.699),(.381,2.699)]
    side(part, glass, s, profile, .976,.031,.008)
    for (z,y),(next_z,next_y) in zip(profile,profile[1:]+profile[:1]):
        tube(part, pine, [(s*.978,y,z),(s*.978,next_y,next_z)], .032)
    box(part, pine, (s*.961,2.411,1.287), (.047,.541,.041), .009)
    side(part, jade, s, [(.395,1.752),(.691,1.752),(1.141,2.082),(.906,2.074)], 1.008,.01,.003)
    side(part, snow, s, [(.669,1.752),(.713,1.752),(1.165,2.084),(1.124,2.08)], 1.013,.009,.003)
    box(part,pine,(s*1.016,2.035,.541),(.036,.073,.221),.015)
    box(part,steel,(s*1.042,2.049,.541),(.042,.027,.169),.008)
    box(part,trim,(s*.891,1.942,1.018),(.048,.258,1.177),.021)
    box(part,seat_fabric,(s*.846,1.993,.971),(.077,.071,.604),.02)
    for y in (1.819,2.021):
        cyl(part, graphite, (s*1.019,y,1.825), .029,.086,1,12)
    for y in (2.192,2.38):
        tube(part, pine, [(s*.992,y,1.618),(s*1.265,y,1.69),(s*1.324,2.302,1.606)], .019)
    box(part, pine, (s*1.32,2.316,1.576), (.223,.265,.123), .049)
    box(part, mirror, (s*1.32,2.318,1.507), (.179,.221,.012), .018)


def nose():
    side(body, paint, 1, [(1.798,1.574),(2.592,1.574),(2.65,1.786),(2.561,1.958),
                         (2.337,2.01),(1.802,2.069)], .997,.344,.027)
    side(body, paint, -1, [(1.798,1.574),(2.592,1.574),(2.65,1.786),(2.561,1.958),
                          (2.337,2.01),(1.802,2.069)], .997,.344,.027)
    box(hood, paint, (0,1.983,2.224), (1.315,.096,.804), .035,(.23,0,0))
    for s,_ in SIDES:
        box(hood, jade, (s*.485,2.039,2.219), (.068,.018,.591), .008,(.23,0,0))
        box(body, pine, (s*.752,1.79,2.598), (.432,.234,.103), .046)
        cyl(body, graphite, (s*.746,1.798,2.655), .091,.039,2,36)
        ring(body, led, (s*.746,1.798,2.678), .077,.014,.017,2,40)
        cyl(body, lens, (s*.746,1.798,2.675), .06,.025,2,40)
        box(body, amber, (s*.898,1.798,2.638), (.071,.031,.027), .01)
        tube(body, pine, [(s*.947,1.719,2.534),(s*.981,1.741,2.415),(s*.981,1.741,2.277)], .014)
    box(body, pine, (0,1.731,2.569), (1.189,.303,.126), .037)
    box(body, mesh_dark, (0,1.723,2.638), (.991,.199,.026), .025)
    for i in range(-9,10):
        box(body, graphite, (i*.048,1.718,2.658), (.017,.145,.024), .005,(0,0,-.17))
    tube(body, snow, [(-.126,1.72,2.672),(-.066,1.804,2.672),(0,1.774,2.672),
                     (.074,1.816,2.672),(.129,1.72,2.672)], .012,8)
    box(frame, pine, (0,1.258,2.521), (2.083,.251,.298), .054)
    box(frame, graphite, (0,1.273,2.667), (.966,.155,.077), .026)
    box(frame, mesh_dark, (0,1.273,2.716), (.456,.072,.032), .019)
    for s,_ in SIDES:
        box(frame, jade, (s*.807,1.258,2.652), (.309,.08,.063), .019)
        ring(frame, orange, (s*.612,1.068,2.626), .087,.028,.049,2,24)
        tube(frame, graphite, [(s*.789,1.294,2.664),(s*.937,1.401,2.678),
                               (s*.969,1.569,2.61)], .031)
    box(frame, graphite, (0,.97,2.324), (1.103,.083,.696), .027,(-.86,0,0))
    compact_diesel(snow,(0,-.014,.583))


def utility_bed():
    box(body, pine, (0,1.583,-1.47), (1.974,.106,2.647), .038)
    box(body, graphite, (0,1.648,-1.482), (1.541,.039,2.563), .023)
    for i in range(-6,7):
        box(body, trim, (i*.1,1.678,-1.49), (.032,.026,2.538), .008)
    for s,_ in SIDES:
        outline = [(-2.775,1.591),(-.216,1.591),(-.216,2.193),(-.666,2.193),
                   (-1.354,1.972),(-2.664,1.972),(-2.78,1.878)]
        side(body, paint, s, outline, 1.023,.197,.025)
        side(body, jade, s, [(-2.722,1.695),(-.279,1.695),(-.279,1.762),(-2.722,1.762)], 1.032,.021,.005)
        tube(body, pine, [(s*.946,2.163,-.222),(s*.946,2.206,-.659),
                          (s*.946,1.993,-1.361),(s*.946,1.993,-2.671)], .03)
        for z in (-.41,-.906,-1.43,-1.95,-2.505):
            box(body, pine, (s*1.034,1.877,z), (.034,.052,.143), .012)
            box(body, steel, (s*1.057,1.879,z), (.022,.021,.096), .004)
        box(body, pine, (s*.947,1.796,-2.79), (.23,.431,.129), .032)
        for y,mat in [(1.675,red),(1.78,ruby),(1.89,amber)]:
            box(body, mat, (s*.945,y,-2.861), (.142,.065,.028), .016)
        # Angled tubes serve as both headboard and roof access grab holds.
        tube(body, pine, [(s*.85,1.638,-.476),(s*.897,2.408,-.383),(s*.791,2.71,-.273),
                           (s*.663,2.734,-.157)], .044)
        tube(body, jade, [(s*.837,2.51,-.326),(s*.918,2.487,-.492),(s*.958,1.876,-1.26)], .037)
        box(body, trim, (s*.615,1.818,-.734), (.381,.323,.536), .036)
        box(body, graphite, (s*.615,1.992,-.734), (.396,.053,.545), .018)
        for dz in (-.15,.15):
            box(body, alloy, (s*.615,2.017,-.734+dz), (.115,.024,.044), .008)
        # A small inset drive badge follows the rear bed shoulder.
        six = [(1,1),(-1,1),(-1,-1),(1,-1),(1,0),(-1,0)]
        for offset in (-.11,.11):
            tube(body, pine, [(s*1.044,1.878+.041*v,-2.208+s*(offset+.035*u))
                              for u,v in six], .007,6)
        for direction in (-1,1):
            tube(body, pine, [(s*1.044,1.879+.024*direction,-2.233),
                              (s*1.044,1.879-.024*direction,-2.183)], .007,6)
    for y in (1.93,2.19,2.45):
        tube(body, pine, [(-.864,y,-.435),(.864,y,-.435)], .026)
    box(gate, paint, (0,1.803,-2.781), (1.687,.343,.122), .036)
    box(gate, pine, (0,1.821,-2.851), (1.246,.129,.036), .019)
    for x in (-.681,.681):
        box(gate, graphite, (x,1.787,-2.863), (.098,.149,.055), .016)
        box(gate, steel, (x,1.82,-2.898), (.066,.034,.033), .008)
    box(frame, pine, (0,1.275,-2.749), (1.97,.181,.235), .036)
    box(frame, graphite, (0,1.274,-2.883), (.617,.125,.095), .02)
    box(frame, black, (0,1.274,-2.935), (.126,.072,.04), .012)
    for s,_ in SIDES:
        ring(frame, orange, (s*.634,1.081,-2.772), .078,.024,.046,2,24)
        box(body, can, (s*.817,1.832,-1.315), (.157,.3,.305), .023)
        box(body, trim, (s*.817,1.99,-1.315), (.086,.05,.22), .014)


def interior():
    for s,_ in SIDES:
        x = s*.534
        z = .796
        box(cab, pine, (x,1.669,z), (.508,.141,.493), .034)
        box(cab, seat_fabric, (x,1.773,z), (.526,.103,.513), .045)
        box(cab, pine, (x,2.006,z-.244), (.533,.482,.149), .045,(-.11,0,0))
        box(cab, seat_fabric, (x,2.015,z-.165), (.396,.408,.092), .047,(-.11,0,0))
        box(cab, pine, (x,2.33,z-.282), (.271,.169,.145), .032)
        for y in (1.895,1.991,2.087):
            box(cab, jade, (x,y,z-.111), (.264,.012,.013), .003)
        box(cab, ruby, (x-s*.293,1.807,z-.07), (.045,.073,.052), .009)
        box(cab, seat_fabric, (x,1.711,.027), (.621,.102,.434), .034)
        box(bench, seat_fabric, (x,1.975,-.121), (.623,.414,.111), .034,(-.12,0,0))
    box(cab, trim, (0,1.956,1.561), (1.891,.227,.403), .047)
    box(cab, pine, (0,2.052,1.487), (1.797,.11,.286), .037)
    box(cab, black, (.115,2.013,1.343), (.464,.134,.034), .012)
    box(cab, screen, (.115,2.016,1.32), (.416,.101,.017), .006)
    for i in range(7):
        box(cab, cyan if i<4 else amber, (-.021+.042*i,2.02,1.311), (.022,.04,.008), .003)
    for x in (-.754,-.569,.494,.679):
        cyl(cab, black, (x,2.014,1.335), .062,.035,2,24)
        ring(cab, alloy, (x,2.014,1.316), .06,.007,.015,2,28)
    tube(cab, graphite, [(.527,1.936,1.468),(.527,2.033,1.21)], .036)
    tube(cab, black, [(.527+.165*cos(t*tau/44),2.033+.158*sin(t*tau/44),
                      1.21+.047*sin(t*tau/44)) for t in range(44)], .018,10,True)
    box(cab, graphite, (.527,2.033,1.198), (.274,.06,.044), .018)
    box(cab, trim, (0,1.748,.993), (.33,.29,.878), .036)
    for x in (-.075,.075):
        cyl(cab, steel, (x,1.919,1.119), .013,.145,1,16)
        box(cab, pine, (x,1.996,1.119), (.057,.046,.069), .015)


instances = build_tyres()
hull()
greenhouse()
nose()
utility_bed()
interior()
finish(MODEL, instances)
