"""Original Shaman 8×8 game model. Y up, +Z forward. See docs/vehicle-authoring.md."""
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from vehicle_geometry import *

paint = material('garage_paint_Shaman','197697',.33,.26)
carbon = material('Carbon','1b282e',.27,.35)
dusk = material('Slate','40515a',.31,.34)
snow = material('Ice','e9eee6',.18,.26)
gold = material('Lion','fca42c',.3,.28)
amber_glass = material('Smoke','324e5d',.25,.12,.43)
body = joint('Shaman')
cab = joint('Cabin')
hull = joint('Service_Underbody')
hood = joint('Service_Hood',(0,1.698,2.218),deg=-68)
tail = joint('Service_Door_REAR',(.746,1.61,-3.007),deg=-103)
bench = joint('Service_RearSeat',(0,1.44,-1.799))
sides = [(-1,'R'),(1,'L')]
axles = [('F',2.205),('F2',.81),('R2',-.81),('R',-2.205)]

# A rounded flotation carcass with interlocking shoulder blocks, split rim
# and a protected inflation valve. Four linked copies per side.
def tyre(part,s,pos):
    def at(a,r,t):
        return V(pos)+V((a*s,r*cos(t),r*sin(t)))
    def turn(m,profile):
        lathe(part,m,pos,[(s*a,r) for a,r in profile],0,56)
    def disc(m,a,r,d,n=36):
        cyl(part,m,at(a,0,0),r,d,0,n)
    profile = [(.223,.247),(.267,.27),(.29,.322),(.302,.411),(.282,.496),
               (.244,.542),(.175,.559),(.081,.565),(0,.566)]
    turn(rubber,profile+[(-a,r) for a,r in reversed(profile[:-1])])
    for i in range(28):
        t = i*tau/28
        for sign in (-1,1):
            rows = []
            for a,r,skew in [(-.017,.565,.064),(.086,.561,.018),(.185,.551,-.035),
                             (.232,.53,-.021),(.273,.49,-.031),(.288,.44,-.061)]:
                f = max(0,(a-.18)/.108)
                rows.append([at(sign*(a+u*f),r+u*(1-f),t+sign*.042+skew+w)
                             for u,w in [(-.014,-.058),(.035,-.044),(.035,.044),(-.014,.058)]])
            loft(part,lug,rows,.004)
        box(part,lug,at(.298,.411,t),(.017,.041,.013),.003,(t,0,0))
    for a,r in [(.29,.34),(.3,.373),(.302,.392)]:
        turn(lug,[(a-.008,r-.007),(a+.006,r-.004),(a+.006,r+.004),(a-.008,r+.007)])
    turn(graphite,[(-.252,.224),(-.252,.275),(.253,.275),(.269,.244),(.246,.223)])
    turn(alloy,[(.243,.244),(.264,.274),(.28,.281),(.292,.268),(.292,.241)])
    turn(black,[(.282,.231),(.283,.244),(.297,.248),(.294,.232)])
    disc(black,.107,.235,.047)
    disc(steel,.143,.206,.025)
    disc(carbon,.168,.182,.047)
    disc(graphite,.22,.134,.086)
    disc(black,.268,.108,.021,12)
    disc(gold,.281,.073,.018,12)
    disc(carbon,.298,.05,.024,12)
    for i in range(16):
        t = i*tau/16
        cyl(part,black,at(.294,.259,t),.011,.012,0,6)
        if i%2: continue
        box(part,dusk,at(.235,.18,t),(.064,.151,.087),.018,(t,0,s*.269))
        cyl(part,steel,at(.285,.091,t),.013,.018,0,6)
        cyl(part,black,at(.162,.191,t+.196),.014,.012,0,8)
    tube(part,steel,[at(.308,.032,0),at(.31,.1,0),at(.262,.212,0)],.008)

instances = {}
for s,lr in sides:
    for end,z in axles:
        k = end+lr
        pos = (s*.952,.6,z)
        wheel = joint('Wheel_'+k,pos)
        if end=='F':
            tyre(wheel,s,pos)
            template = wheel
            instances[template] = []
        else:
            instances[template].append(wheel)
        arm = joint('Service_Suspension_'+k,(s*.557,.6,z))
        cyl(arm,graphite,(s*.625,.6,z),.151,.131,0)
        cyl(arm,trim,(s*.628,.6,z),.08,.56,0)
        for dz in (-.188,.188):
            tube(arm,graphite,[(s*.453,.539,z+dz),(s*.628,.567,z)],.032)
            cyl(arm,steel,(s*.522,.538,z+dz),.041,.096,0,10)
        anchor = (s*.58,.924,z)
        damper = joint('Service_Shock_'+k,anchor,arm)
        coil = joint('Service_Spring_'+k,anchor,arm)
        for y,r,h,m in [(.815,.039,.232,shock),(1.028,.02,.22,steel),(.741,.069,.035,trim),(1.119,.069,.039,trim)]:
            cyl(damper,m,(s*.58,y,z),r,h,1,14)
        tube(coil,spring,[(s*.58+.054*cos(i*tau/13),.754+.351*i/65,z+.054*sin(i*tau/13))
                          for i in range(66)],.01,7)
        box(hull,carbon,(s*.504,1.179,z),(.259,.107,.218),.021)
    for end,z in [('F',.27),('R',-.27)]:
        box(hull,graphite,(s*.462,.488,z),(.215,.091,.224),.018)
        joint('Service_Jack_'+end+lr,(s*.462,.4425,z))

# Welded boat hull tapers under the overhangs.
side(hull,carbon,1,[(-2.992,1.29),(3.036,1.29),(3.015,1.013),(2.479,.481),
                    (-2.464,.481),(-2.992,.921)],.529,1.058,.056)
for i in range(-2,3):
    box(hull,graphite,(i*.166,.475,0),(.077,.043,4.827),.015)
for z in (-2.731,2.739):
    box(hull,graphite,(0,.741,z),(.977,.063,.732),.03,(-math.copysign(.779,z),0,0))
    for i in range(-3,4):
        box(hull,trim,(i*.128,.707,z*1.011),(.045,.018,.411),.006,(-math.copysign(.779,z),0,0))
box(body,carbon,(0,1.266,.005),(2.316,.099,5.973),.043)
box(cab,carpet,(0,1.323,-.377),(2.098,.041,5.106),.017)
for s,lr in sides:
    # Broken chine, angular arch brows and the centre boarding steps.
    for end,z in axles:
        outline = [(z+dz,y) for dz,y in [(-.684,1.048),(-.423,1.226),(.423,1.226),
                   (.684,1.048),(.684,1.226),(.512,1.343),(-.512,1.343),(-.684,1.226)]]
        side(body,carbon,s,outline,1.247,.594,.021)
        tube(body,dusk,[(s*1.249,1.129,z-.656),(s*1.249,1.292,z-.462),
                        (s*1.249,1.292,z+.462),(s*1.249,1.129,z+.656)],.019)
        for dz in (-.45,.45):
            cyl(body,steel,(s*1.252,1.249,z+dz),.011,.017,0,6)
    for y in (.679,.958,1.237):
        box(hull,dusk,(s*.925,y,0),(.829,.041,.326),.014)
        for j in range(5):
            box(hull,black,(s*(1.053+.057*j),y+.021,0),(.027,.015,.309),.004)
    for z in (-.145,.145):
        tube(hull,carbon,[(s*.502,.669,z),(s*1.291,.669,z),(s*1.291,1.239,z)],.023)

# Window belt with radiused, chamfered apertures. Build surrounds as a ring,
# leaving a real hole in the panel even when the pane is transparent.
def pane(part,s,outline):
    cz = sum(z for z,y in outline)/len(outline)
    cy = sum(y for z,y in outline)/len(outline)
    inner = [(cz+(z-cz)*.882,cy+(y-cy)*.846) for z,y in outline]
    def row(x,points):
        return [(s*x,y,z) for z,y in points]
    loft(part,carbon,[row(1.046,outline),row(1.126,outline),row(1.126,inner),
                      row(1.046,inner)],.011,True)
    # Infill each clipped corner without putting an opaque face behind the pane.
    if len(outline)==8:
        for i in [0,2,4,6]:
            a,b = outline[i:i+2]
            c = (a[0],b[1]) if i in (0,4) else (b[0],a[1])
            side(part,carbon,s,[a,b,c],1.111,.056)
    tube(part,black,row(1.121,inner),.014,8,True)
    side(part,amber_glass,s,inner,1.103,.021,.005)

def window(z,w):
    a,b = z-w/2,z+w/2
    return [(a,1.913),(a+.069,1.829),(b-.089,1.829),(b,1.918),
            (b,2.447),(b-.09,2.54),(a+.078,2.54),(a,2.452)]

for s,lr in sides:
    box(body,carbon,(s*1.082,1.311,-.314),(.171,.106,5.324),.024)
    box(body,paint,(s*1.077,1.581,-1.682),(.112,.464,2.51),.027)
    box(body,paint,(s*1.078,1.581,1.513),(.113,.464,1.267),.026)
    for z in (-1.005,-2.116):
        pane(body,s,window(z,1.112))
        box(body,graphite,(s*1.108,2.187,z-.135),(.029,.593,.026),.008)
        box(body,black,(s*1.121,1.978,z-.094),(.024,.068,.084),.01)
    box(body,carbon,(s*1.082,2.146,-2.809),(.096,.817,.294),.018)
    for j in range(10):
        box(body,dusk,(s*1.147,1.876+j*.06,-2.812),(.046,.026,.228),.009,(0,0,s*.389))
    for z in (-.438,.885):
        box(body,carbon,(s*1.076,1.949,z),(.105,1.211,.064),.016)
    box(body,carbon,(s*1.083,1.813,1.545),(.072,.048,1.315),.009)
    pane(body,s,[(.888,1.82),(2.261,1.82),(1.682,2.542),(.888,2.542)])
    # Full depth packing under the raked A-pillar.
    side(body,carbon,s,[(2.103,1.634),(2.287,1.634),(2.287,1.824),(2.098,1.824)],1.125,.178,.009)
    box(body,trim,(s*1.1,2.568,-.643),(.126,.08,4.633),.019)
    box(body,graphite,(s*1.12,1.812,-1.695),(.055,.059,2.486),.016)
    for z in (-2.737,-.558,1.943):
        box(body,trim,(s*1.141,1.43,z),(.042,.078,.164),.016)
        box(body,amber,(s*1.164,1.43,z),(.022,.048,.12),.009)
    # Contrasting expedition stripe and an inset 8×8 emblem.
    for i,m in enumerate([snow,gold,gold]):
        z = -2.467+i*.151
        side(body,m,s,[(z,1.387),(z+.091,1.387),(z+.298,1.778),(z+.207,1.778)],1.14,.008)
    box(body,carbon,(s*1.137,1.58,-1.517),(.022,.259,.637),.011)
    for z in (-1.719,-1.321):
        for y in (1.535,1.626):
            ring(body,snow,(s*1.156,y,z),.061,.019,.013,0,14)
    for tilt in (-.77,.77):
        box(body,gold,(s*1.157,1.58,-1.52),(.014,.204,.026),.005,(tilt,0,0))
    tube(body,black,[(s*1.123,1.619,-.488),(s*1.229,1.666,-.488),
                     (s*1.229,2.159,-.488),(s*1.119,2.207,-.488)],.022)
    door = joint('Service_Door_F'+lr,(s*1.152,1.57,.839),deg=-75*s)
    box(door,paint,(s*1.081,1.589,.221),(.113,.457,1.218),.024)
    pane(door,s,window(.221,1.219))
    box(door,carbon,(s*1.078,1.818,.221),(.083,.041,1.213),.008)
    box(door,carbon,(s*1.136,1.405,.221),(.023,.055,1.159),.009)
    box(door,black,(s*1.143,1.716,-.206),(.034,.091,.239),.016)
    box(door,steel,(s*1.171,1.729,-.206),(.036,.033,.184),.012)
    box(door,dusk,(s*1.009,1.588,.218),(.056,.311,1.078),.019)
    box(door,trim,(s*.936,1.634,.194),(.123,.057,.532),.016)
    for y in (1.497,1.766,2.44):
        box(door,graphite,(s*1.137,y,.782),(.051,.069,.129),.009)
        cyl(door,trim,(s*1.166,y,.834),.023,.095)
        for z in (.749,.788):
            cyl(door,alloy,(s*1.166,y,z),.009,.014,0,6)
    for y in (1.923,2.309):
        tube(body,carbon,[(s*1.081,y,1.82),(s*1.269,y,1.886),(s*1.351,2.109,1.738)],.021,12)
    box(body,carbon,(s*1.36,2.081,1.727),(.216,.414,.106),.043)
    box(body,mirror,(s*1.36,2.131,1.67),(.185,.268,.017),.008)
    box(body,mirror,(s*1.36,1.948,1.668),(.185,.079,.017),.008)
    box(body,amber,(s*1.36,2.041,1.784),(.16,.026,.021),.008)

# Raked panorama and faceted wedge nose, with two recessed headlamp clusters.
box(body,carbon,(0,1.737,2.22),(2.225,.17,.169),.026)
box(body,amber_glass,(0,2.174,1.977),(2.115,.984,.027),.011,(-.675,0,0))
for s,_ in sides:
    box(body,carbon,(s*1.064,2.173,1.977),(.122,1.083,.113),.021,(-.675,0,0))
    box(body,black,(s*.497,1.94,2.213),(.861,.036,.03),.009,(-.675,0,-s*.079))
    tube(body,graphite,[(s*.261,1.788,2.333),(s*.356,1.859,2.28),(s*.511,1.94,2.211)],.013)
    cyl(body,trim,(s*.26,1.794,2.328),.032,.04,2)
    # Each wing narrows independently toward the leading edge.
    loft(body,paint,[[(s*.626,y,z),(s*w,y,z),(s*w,top,z),(s*.626,top,z)]
                     for z,w,y,top in [(2.131,1.138,1.301,1.813),(2.388,1.162,1.302,1.738),
                                      (2.828,1.127,1.206,1.637),(3.029,1.005,1.238,1.584)]],.027)
    side(body,carbon,s,[(2.293,1.386),(2.723,1.373),(2.663,1.557),(2.293,1.658)],1.164,.052,.009)
    for i in range(5):
        box(body,dusk,(s*1.166,1.514-i*.012,2.354+i*.064),(.023,.179-i*.012,.029),.006,(-.22,0,0))
    box(body,carbon,(s*.814,1.403,3.027),(.454,.282,.112),.048)
    for x,r in [(.722,.086),(.918,.077)]:
        cyl(body,black,(s*x,1.418,3.08),r+.014,.049,2,28)
        ring(body,alloy,(s*x,1.418,3.109),r,.01,.021)
        cyl(body,lens,(s*x,1.418,3.122),r-.012,.019,2,32)
        ring(body,led,(s*x,1.418,3.135),r-.016,.011,.014,2,24)
        cyl(body,mirror,(s*x,1.418,3.134),.033,.013,2)
    box(body,led,(s*.811,1.286,3.088),(.326,.023,.023),.008)
    box(body,amber,(s*1.042,1.421,3.003),(.031,.153,.076),.014)
    tube(body,black,[(s*.849,1.706,2.392),(s*.849,1.785,2.458),
                     (s*.849,1.718,2.741),(s*.849,1.621,2.803)],.019)
box(body,carbon,(0,1.378,2.989),(1.254,.384,.132),.026)
box(body,void,(0,1.386,3.062),(1.104,.285,.027),.013)
for j in range(-10,11):
    box(body,graphite,(j*.05,1.389,3.089),(.026,.241,.029),.009)
for y in (1.296,1.376,1.456):
    box(body,trim,(0,y,3.093),(1.105,.016,.018),.005)
box(body,carbon,(0,1.395,3.116),(.463,.108,.028),.012)
# Stamped Cyrillic badge.
letters = [[(-1,1),(-1,-1),(0,-1),(0,1),(0,-1),(1,-1),(1,1)],
           [(-1,-1),(0,1),(1,-1)], [(-1,-1),(-1,1),(0,0),(1,1),(1,-1)],
           [(-1,-1),(0,1),(1,-1)], [(-1,-1),(-1,1),(-1,0),(1,0),(1,1),(1,-1)]]
def badge(parent,y,z,sign,scale):
    for i,strokes in enumerate(letters):
        if i in (1,3): strokes = strokes+[None,(-.56,-.22),(.56,-.22)]
        for a,b in zip(strokes,strokes[1:]):
            if a is None or b is None: continue
            u,v = a
            j,k = b
            x = sign*((i-2)*.085+(u+j)*.014)*scale
            dy,dx = .033*(k-v),sign*.028*(j-u)
            box(parent,snow,(x,y+.0165*(v+k)*scale,z),((math.hypot(dx,dy)+.009)*scale,.009*scale,.009),.002,(0,0,math.atan2(dy,dx)))
badge(body,1.395,3.136,1,1)
box(body,carbon,(0,1.108,3.009),(1.951,.195,.251),.043)
box(body,dusk,(0,1.115,3.132),(1.182,.168,.083),.027)
box(body,alloy,(0,1.114,3.185),(.473,.115,.046),.017)
box(body,black,(0,1.114,3.212),(.372,.053,.022),.009)
for s,_ in sides:
    ring(body,orange,(s*.403,1.02,3.155),.076,.023,.048)
    box(body,graphite,(s*.403,1.097,3.172),(.086,.048,.104),.009)
    box(body,black,(s*.773,1.106,3.133),(.199,.108,.039),.014)
    box(body,amber,(s*.773,1.106,3.156),(.143,.056,.021),.01)

box(hood,paint,(0,1.648,2.624),(1.234,.076,.801),.026,(.152,0,0))
box(hood,carbon,(0,1.611,2.618),(1.133,.023,.708),.011,(.152,0,0))
for s,_ in sides:
    box(hood,paint,(s*.455,1.699,2.624),(.074,.029,.663),.014,(.152,0,0))
    box(hood,carbon,(s*.423,1.754,2.301),(.148,.036,.122),.013,(.152,0,0))
    cyl(hood,graphite,(s*.423,1.763,2.252),.021,.17,0)
compact_diesel(snow,(0,-.396,1.036))

# Flush roof hatches, ribs, visor and four work lamps.
box(body,carbon,(0,2.594,-.633),(2.251,.071,4.771),.032)
box(body,dusk,(0,2.647,-.646),(2.197,.084,4.698),.041)
box(body,carbon,(0,2.599,1.724),(2.252,.079,.304),.038)
for x in (-.88,-.791,.791,.88):
    box(body,dusk,(x,2.689,-.656),(.044,.018,4.244),.008)
for z in (-2.425,1.007):
    box(body,black,(0,2.697,z),(1.184,.049,.736),.022)
    box(body,dusk,(0,2.735,z),(1.136,.055,.691),.026)
    for x in (-.375,.375):
        cyl(body,steel,(x,2.748,z+.334),.022,.195,0)
for s,_ in sides:
    for x in (.563,.846):
        box(body,trim,(s*x,2.633,1.866),(.235,.096,.083),.021)
        for i in range(-2,3):
            box(body,snow,(s*x+.039*i,2.636,1.913),(.029,.053,.019),.007)
    for z in (-2.682,-.577,1.378):
        box(body,black,(s*.998,2.717,z),(.089,.081,.176),.02)
    tube(body,graphite,[(s*.998,2.689,-2.841),(s*.998,2.79,-2.69),
                         (s*.998,2.79,1.381),(s*.998,2.689,1.497)],.024,12)
    box(body,amber,(s*1.094,2.638,1.631),(.051,.051,.157),.018)
# Intake and cap with a row of ribs.
tube(body,carbon,[(-1.06,1.665,1.063),(-1.212,1.763,1.063),
                  (-1.212,2.546,1.063),(-1.086,2.764,1.063)],.061,16)
for j in range(7):
    cyl(body,trim,(-1.212,1.875+j*.033,1.063),.067,.014)
cyl(body,carbon,(-1.086,2.789,1.063),.112,.105)
cyl(body,dusk,(-1.086,2.854,1.063),.135,.038)

# Stern with service hatch, recessed steps, tail lamps and defroster.
for s,_ in sides:
    box(body,paint,(s*.926,1.932,-2.91),(.359,1.276,.142),.044)
    box(body,carbon,(s*.924,1.955,-2.989),(.201,.983,.061),.026)
    for i,m in enumerate([red,amber,led,ruby]):
        y=1.647+.207*i
        cyl(body,black,(s*.924,y,-3.029),.093,.044,2,24)
        cyl(body,m,(s*.924,y,-3.053),.079,.024,2,24)
        ring(body,m,(s*.924,y,-3.074),.061,.012,.021,2,24)
    box(body,black,(s*.699,1.19,-2.973),(.702,.172,.252),.032)
    box(body,ruby,(s*.815,1.197,-3.107),(.216,.066,.021),.009)
box(tail,paint,(0,1.624,-2.924),(1.468,.538,.101),.032)
box(tail,amber_glass,(0,2.212,-2.939),(1.311,.574,.022),.009)
for y in (1.903,2.515):
    box(tail,carbon,(0,y,-2.923),(1.457,.093,.1),.023)
for s,_ in sides:
    box(tail,carbon,(s*.682,2.212,-2.923),(.101,.702,.1),.026)
for i in range(6):
    box(tail,graphite,(0,2.012+i*.069,-2.954),(1.27,.004,.004))
box(tail,carbon,(0,1.635,-2.981),(.875,.174,.025),.012)
badge(tail,1.635,-3.002,-1,1.81)
box(tail,black,(-.579,1.752,-2.994),(.182,.088,.056),.013)
box(tail,alloy,(-.579,1.763,-3.023),(.146,.035,.017),.008)
for y in (1.493,1.89,2.47):
    box(tail,graphite,(.669,y,-2.99),(.166,.058,.051),.009)
    cyl(tail,black,(.747,y,-3.006),.026,.111)
    cyl(tail,alloy,(.622,y,-3.022),.011,.011,2,6)
box(body,ruby,(0,2.595,-3.024),(.6,.039,.043),.011)
for x in (-.349,.349):
    tube(hull,graphite,[(x,1.227,-2.921),(x,1.227,-3.121),
                         (x,.594,-3.121),(x,.594,-2.464)],.031)
for y in (.615,.917,1.219):
    box(hull,carbon,(0,y,-3.11),(.779,.053,.186),.019)
    for j in range(3):
        box(hull,steel,(0,y+.028,-3.048-j*.057),(.726,.009,.023),.004)

# Central steering position with two banks of gauges, six passenger seats.
for j in range(-6,7):
    box(cab,trim,(j*.107,1.347,-2.366),(.033,.014,1.046),.004)
def seat(x,z,back):
    box(cab,trim,(x,1.407,z),(.483,.122,.42),.038)
    box(cab,dusk,(x,1.496,z),(.53,.104,.468),.041)
    box(back,carbon,(x,1.766,z-.255),(.513,.516,.153),.064,(-.115,0,0))
    box(back,dusk,(x,1.759,z-.189),(.373,.462,.071),.032,(-.115,0,0))
    for j in range(4):
        box(back,carbon,(x,1.649+j*.071,z-.136-.008*j),(.316,.011,.012),.003)
    for sign in (-1,1):
        box(back,gold,(x+sign*.168,1.763,z-.147),(.018,.403,.016),.005,(-.115,0,0))
        cyl(back,steel,(x+sign*.072,2.037,z-.294),.011,.118,1,10)
    box(back,carbon,(x,2.118,z-.31),(.321,.178,.128),.05)
    box(back,dusk,(x,2.111,z-.25),(.253,.136,.04),.019)

seat(0,1.378,cab)
for s,_ in sides:
    for z in (.514,-.492,-1.546):
        seat(s*.557,z,bench if z< -1 else cab)
    box(cab,carbon,(s*.917,1.491,-2.354),(.242,.303,1.011),.029)
    box(cab,dusk,(s*.917,1.651,-2.354),(.262,.031,1.016),.012)
    box(cab,carbon,(s*.387,1.551,1.479),(.208,.427,.684),.034)
    for j in range(5):
        box(cab,amber if j==0 else graphite,(s*.387,1.768,1.308+j*.094),(.112,.034,.057),.008)
box(cab,carbon,(0,1.575,2.067),(2.113,.51,.223),.066)
box(cab,dusk,(0,1.765,1.947),(1.897,.184,.236),.041)
for x in (-.642,-.326,.326,.642):
    box(cab,black,(x,1.771,1.832),(.274,.215,.059),.021)
    if abs(x)>.4:
        box(cab,screen,(x,1.771,1.796),(.241,.172,.014),.006)
        for i in range(6):
            box(cab,cyan,(x-.09+i*.036,1.769,1.785),(.019,.037+i*.014,.011))
    else:
        cyl(cab,carbon,(x,1.771,1.79),.093,.029,2)
        ring(cab,steel,(x,1.771,1.772),.087,.009,.017)
        box(cab,orange,(x,1.787,1.762),(.009,.077,.009),0,(0,0,x*2))
tube(cab,graphite,[(0,1.689,1.942),(0,1.776,1.631)],.046)
tube(cab,black,[(.184*cos(t*tau/44),1.776+.175*sin(t*tau/44),1.631+.056*sin(t*tau/44))
                for t in range(44)],.021,12,True)
for t in (0,pi,pi*1.5):
    tube(cab,graphite,[(0,1.776,1.631),(.174*cos(t),1.776+.167*sin(t),1.631+.054*sin(t))],.025)
box(cab,carbon,(0,1.776,1.617),(.15,.128,.057),.026)
finish('shaman-8x8',instances)
