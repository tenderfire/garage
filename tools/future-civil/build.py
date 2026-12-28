"""Original civilian future vehicles for Garage. Metres, +Z nose,+Y up.
Run from repo root: blender -b --factory-startup -P tools/future-civil/build.py -- MODEL
No external assets. Source uses shared Garage geometry helpers.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from vehicle_geometry import *

SPECS={
 # id: colour, width (body half), half length, wheel x, radius, axle centres, cabin, height
 'atlas-planet-lab':('dbb571',.66,2.38,.90,.41,(('F',1.65),('R2',0.0),('R',-1.65)),.61,2.13),
 'aero-cargo-lifter':('5aa6bf',.82,2.12,1.02,.32,(('F',1.43),('R',-1.45)),.70,1.76),
 'abyss-ocean-lab':('e8b938',.74,1.98,.86,.39,(('F',1.42),('R',-1.36)),.65,2.13),
 'canopy-rescue-carrier':('d96841',.76,2.29,.96,.46,(('F',1.67),('R',-1.65)),.69,2.39),
}
MODEL=sys.argv[sys.argv.index('--')+1]
color,W,L,TX,R,AXLES,CAB,TOP=SPECS[MODEL]
ROVER=MODEL.startswith('atlas'); AERO=MODEL.startswith('aero'); ABYSS=MODEL.startswith('abyss'); RESCUE=MODEL.startswith('canopy')
D=2*R+.18; FLOOR=D+.07; CY=TOP-.13; CABREAR=-.39; CABFRONT=.97 if not AERO else 1.04
PNT=material('garage_paint_Hull',color,.31,.3)
contrast=material('Accent', 'e4e9e9' if not AERO else 'dce6db',.25,.25)
blueglass=material('Canopy_glazing','2b5b75',.40,.17,.55)
seats=material('Seat_fabric','5d6c6d',.02,.58)
body=joint('Hull'); frame=joint('Service_Underbody'); cabin=joint('Cabin')
front=joint('Service_Hood',(0,FLOOR+.23,L-.10) if ABYSS else (0,FLOOR+.425,CABFRONT+.09),deg=90 if ABYSS else -90)
rear=joint('Service_Door_REAR',(0,FLOOR+.51,-L+.055),deg=95); rear['serviceAxis']='X'

def poly_shell(part,mat,rows,b=.018):
    # Closed, panelled eight-sided section in X/Y; taper fore/aft.
    layers=[]
    for z, hw,lo,hi in rows:
        h=hi-lo; r=min(.09,hw*.18,h*.22)
        layers.append([(x,y,z) for x,y in [(-hw+r,lo),(hw-r,lo),(hw,lo+r),(hw,hi-r),(hw-r,hi),(-hw+r,hi),(-hw,hi-r),(-hw,lo+r)]])
    loft(part,mat,layers,b)

# Solid central backbone at least .16m inside extreme tyre envelope.
poly_shell(frame,trim,[(-L+.12,W*.68,D-.18,D+.04),(-L+.4,W*.70,D-.31,D+.04),(L-.38,W*.70,D-.31,D+.04),(L-.10,W*.65,D-.20,D+.04)])
box(body,PNT,(0,D+.035,0),(2*W,.13,2*L-.13),.04)
for s in (-1,1):
    # Lower side cladding: above wheel envelope, never runs through tyre.
    box(body,contrast,(s*(W-.018),D+.13,0),(.07,.135,2*L-.32),.025)
    for z in (-L+.20,L-.20):
        box(body,trim,(s*(W-.075),D+.24,z),(.15,.16,.28),.018)
        for a in range(3): box(body,alloy,(s*(W+.005),D+.19+a*.04,z),(.016,.017,.19),.002)
    for z in [-L+.33,L-.35]:
        tube(frame,graphite,[(s*.45,D-.065,z),(s*.62,D-.065,z)],.04)

# Three or two actual axles. Wheels remain independent, replicated mesh buffers.
instances={}
for s,k in ((1,'L'),(-1,'R')):
    for i,(ax,z) in enumerate(AXLES):
        key=ax+k; c=(s*TX,R,z); w=joint('Wheel_'+key,c)
        if i==0:
            src=w; instances[w]=[]
            width=.17 if not ABYSS else .20
            # tyre carcass, rounded shoulder, bead, sculpted tread blocks
            prof=[(-width*.73,R*.53),(-width,R*.65),(-width,R*.85),(-width*.86,R*.94),(-width*.62,R*.975),(width*.62,R*.975),(width*.86,R*.94),(width,R*.85),(width,R*.65),(width*.73,R*.53)]
            lathe(w,rubber,c,prof,n=56)
            for j in range(32):
                ang=j*tau/32
                for sign in (-1,1):
                    for row in (0,1):
                        t=ang+sign*(.055 if row else -.04); x=c[0]+sign*(.05+row*.085)
                        p=(x,c[1]+(R-.012)*cos(t),z+(R-.012)*sin(t))
                        box(w,lug,p,(.10 if row else .085,.024,.062),.004,(t,0,sign*.15))
            lathe(w,graphite,c,[(-width*.78,R*.53),(-width*.78,R*.60),(width*.82,R*.60),(width*.82,R*.53)],n=48)
            cyl(w,black,(c[0]+s*(width-.04),R,z),R*.49,.04,0,40)
            for j in range(8 if ROVER or RESCUE else 6):
                t=j*tau/(8 if ROVER or RESCUE else 6)
                box(w,alloy,(c[0]+s*(width-.02),R+R*.32*cos(t),z+R*.32*sin(t)),(.065,R*.34,.065),.012,(t,0,0))
                cyl(w,steel,(c[0]+s*(width+.004),R+R*.17*cos(t),z+R*.17*sin(t)),.012,.013,0,8)
            cyl(w,trim,(c[0]+s*(width-.023),R,z),R*.18,.055,0,24)
            cyl(w,contrast,(c[0]+s*(width+.007),R,z),R*.12,.010,0,20)
        else: instances[src].append(w)
        p=joint('Service_Suspension_'+key,(s*(TX-.26),R,z))
        cyl(p,graphite,(s*(TX-.22),R,z),R*.16,.28,0,20)
        for dz in (-.16,.16):tube(p,steel,[(s*.39,R+.07,z+dz),(s*(TX-.23),R,z)],.025)
        sh=joint('Service_Shock_'+key,(s*.49,(R+D)/2,z),p); co=joint('Service_Spring_'+key,(s*.49,(R+D)/2,z),p)
        cyl(sh,shock,(s*.49,R+.10,z),.045,.21,1,18);cyl(sh,alloy,(s*.49,(R+D)/2+.11,z),.025,D-R-.21,1,18)
        tube(co,spring,[(s*.49+.068*cos(i*tau/14),R+.025+(D-R-.08)*i/84,z+.068*sin(i*tau/14)) for i in range(85)],.013,8)
        zp=z-.40 if ax=='F' else z+.38
        box(frame,graphite,(s*.40,D-.30,zp),(.22,.075,.22),.012);joint('Service_Jack_'+key,(s*.40,D-.3375,zp))

# Sculpted upper mudguards: a continuous curved wheel-hugging shield with
# a physical clearance from the widest rolling tyre. Different surface treatment.
for s in (-1,1):
    for ax,z in AXLES:
        rad=R*1.075+.024; thick=.036 if ROVER else .048
        x1=s*(TX-.205); x2=s*(TX+.18)
        n=22
        rows=[]
        for i in range(n+1):
            a=.21+(pi-.42)*i/n
            rows.append([(x,R+rr*sin(a),z+rr*cos(a)) for x,rr in [(x1,rad),(x2,rad),(x2,rad+thick),(x1,rad+thick)]])
        loft(body,contrast if AERO or ABYSS else PNT,rows,.011)
        # Outer gasket and visible fasteners.
        tube(body,trim,[(x2+s*.005,R+(rad+thick*.60)*sin(.26+(pi-.52)*i/n),z+(rad+thick*.60)*cos(.26+(pi-.52)*i/n)) for i in range(n+1)],.014,8)
        for zz in (-.20,.20):
            y=R+math.sqrt(max(.01,rad**2-zz**2));cyl(body,steel,(x2+s*.009,y,z+zz),.013,.018,0,8)
# Separate hood; service bay has physical battery, electric motor and reservoirs under it.
hy=FLOOR+.35
poly_shell(front,PNT,[(CABFRONT+(.25 if ABYSS else .095),W-.035,hy,hy+.075),(L-.35,W-.065,hy-.03,hy+.04),(L-.08,W*.78,hy-.14,hy-.075)])
for s in (-1,1):
    tube(front,trim,[(s*.46,hy+.078,CABFRONT+(.31 if ABYSS else .21)),(s*.46,hy+.045,L-.42)],.012)
    for i in range(4):box(front,graphite,(s*.30,hy+.045,L-.43+i*.07),(.14,.012,.026),.005)
poly_shell(body,contrast,[(CABFRONT+.10,W-.02,FLOOR,FLOOR+.06),(L-.10,W*.80,FLOOR,FLOOR+.15)])
for s in (-1,1):
    box(body,trim,(s*(W-.09),FLOOR+.16,CABFRONT+.43),(.12,.30,.68),.02)
    # Nose LED and projector on fixed bumper.
    box(body,trim,(s*W*.52,FLOOR+.06,L-.02),(.26,.17,.14),.025)
    box(body,led,(s*W*.52,FLOOR+.065,L+.055),(.21,.045,.02),.01)
    cyl(body,lens,(s*W*.52,FLOOR+.117,L+.057),.043,.018,2,24)
    cyl(rear,ruby,(s*W*.82,FLOOR+.095,-L-.009),.045,.019,2,24)
box(body,trim,(0,FLOOR-.045,L-.01),(W*1.68,.145,.16),.025)
if ABYSS:
    # Rounded bow bumper and pressure-hull style nose cheeks, clear of the service hatch.
    tube(body,contrast,[(-W*.80,FLOOR+.04,L-.22),(-W*.52,FLOOR-.02,L+.07),(0,FLOOR-.05,L+.17),(W*.52,FLOOR-.02,L+.07),(W*.80,FLOOR+.04,L-.22)],.067,16)
    for x in (-W*.67,W*.67):ring(body,steel,(x,FLOOR+.14,L-.016),.081,.018,.026,2,36)
elif AERO:
    # Broad swept nose with integrated central airflow grille.
    poly_shell(body,contrast,[(L-.22,W*.90,FLOOR-.12,FLOOR+.055),(L+.055,W*.67,FLOOR-.08,FLOOR+.085),(L+.15,W*.45,FLOOR-.035,FLOOR+.045)],.029)
    box(body,screen,(0,FLOOR+.023,L+.141),(.44,.082,.026),.019)
    for i in range(7):box(body,trim,(-.18+i*.06,FLOOR+.026,L+.158),(.018,.056,.018),.003)
elif ROVER:
    # High-visibility science navigation array on front fixed crossbar.
    for x in (-.14,0,.14):
        box(body,trim,(x,FLOOR+.15,L-.01),(.09,.09,.13),.014)
        cyl(body,lens,(x,FLOOR+.15,L+.06),.032,.018,2,24)
elif RESCUE:
    tube(body,trim,[(-W*.79,FLOOR-.01,L-.10),(-W*.64,FLOOR+.16,L+.08),(W*.64,FLOOR+.16,L+.08),(W*.79,FLOOR-.01,L-.10)],.043,14)
    box(body,graphite,(0,FLOOR-.03,L+.08),(.30,.12,.19),.021)
    cyl(body,steel,(0,FLOOR-.03,L+.19),.045,.033,2,28)
for s in (-1,1): ring(body,alloy,(s*.27,FLOOR-.055,L+.085),.05,.017,.026,2,20)
eng=joint('Engine'); box(eng,graphite,(.12,FLOOR+.095,CABFRONT+.56),(.37,.16,.44),.025)
for j in range(6):box(eng,alloy,(.12,FLOOR+.185,CABFRONT+.40+j*.055),(.30,.02,.025),.006)
for s in (-1,1):tube(eng,orange,[(.12+s*.12,FLOOR+.16,CABFRONT+.77),(.12+s*.13,FLOOR+.16,CABFRONT+.86),(-.23,FLOOR+.11,CABFRONT+.86)],.015)
bat=joint('Service_Battery',(-.34,FLOOR+.105,CABFRONT+.54));box(bat,battery,(-.34,FLOOR+.105,CABFRONT+.54),(.24,.17,.31),.018);box(bat,contrast,(-.34,FLOOR+.197,CABFRONT+.54),(.25,.023,.32),.007)
for s in (-1,1):cyl(bat,ruby if s==1 else steel,(-.34+s*.07,FLOOR+.224,CABFRONT+.43),.022,.035,1,16)
for name,x,z,m in [('Coolant',.39,CABFRONT+.37,green),('Washer',.38,CABFRONT+.72,blue)]:
    box(eng,bottle,(x,FLOOR+.087,z),(.15,.145,.16),.022)
    cap=joint('Service_'+name+'Cap',(x,FLOOR+.188,z));cyl(cap,m,(x,FLOOR+.188,z),.043,.027,1,24)
    for j in range(10):cyl(cap,m,(x+.042*cos(j*tau/10),FLOOR+.188,z+.042*sin(j*tau/10)),.005,.027,1,6)

# True cabin opening: no closed hull behind independent doors.
Y0=FLOOR+.16; Y1=TOP-.18; doorF=.87; doorR=-.19; C=CAB
for s,k in ((1,'L'),(-1,'R')):
    box(cabin,trim,(s*C,Y0-.055,.35),(.11,.12,1.46),.018)
    tube(cabin,trim,[(s*C,Y0,doorR-.04),(s*(C-.065),Y1,doorR-.04),(s*(C-.065),Y1,doorF-.04),(s*C,Y0,doorF+.07)],.039)
    # Separate door, hinge and window, integrated handle.
    d=joint('Service_Door_F'+k,(s*C,Y0,doorF+.04),deg=-66*s)
    side(d,PNT,s,[(doorR,Y0+.025),(doorF,Y0+.025),(doorF-.055,Y0+.34),(doorR,Y0+.34)],C+.025,.053,.025)
    side(d,blueglass,s,[(doorR+.035,Y0+.38),(doorF-.083,Y0+.38),(doorF-.10,Y1-.04),(doorR+.035,Y1-.04)],C-.035,.027,.008)
    tube(d,contrast,[(s*(C+.01),Y0+.35,doorR),(s*(C-.055),Y1-.035,doorR),(s*(C-.055),Y1-.035,doorF-.10),(s*(C+.01),Y0+.35,doorF-.055)],.027)
    box(d,trim,(s*(C+.048),Y0+.27,doorR+.15),(.03,.07,.15),.012)
    tube(d,steel,[(s*(C+.067),Y0+.271,doorR+.10),(s*(C+.067),Y0+.271,doorR+.20)],.014)
    tube(d,trim,[(s*(C+.03),Y0+.39,doorF-.08),(s*(C+.14),Y0+.43,doorF-.04)],.025)
    box(d,contrast,(s*(C+.15),Y0+.45,doorF-.04),(.13,.12,.19),.031)
    box(d,mirror,(s*(C+.149),Y0+.45,doorF-.145),(.10,.09,.014),.012)
    # transparent angled windshield (no filler)
    if not ABYSS:
        loft(cabin,blueglass,[[(s*.025,Y0+.30,doorF+.13+dz),(s*(C-.05),Y0+.30,doorF+.13+dz),(s*(C-.11),Y1,doorF-.11+dz),(s*.025,Y1,doorF-.11+dz)] for dz in (-.014,.014)],.008)
    box(cabin,seats,(s*.27,Y0+.03,.34),(.39,.14,.38),.047)
    box(cabin,seats,(s*.27,Y0+.29,.13),(.36,.47,.12),.046,(.12,0,0))
    box(cabin,contrast,(s*.27,Y0+.53,.085),(.23,.15,.13),.036)
    tube(cabin,trim,[(s*.27,Y0-.10,.43),(s*.27,Y0-.02,.43)],.032)
box(cabin,trim,(0,Y0+.27,.77),(1.05,.14,.28),.045);box(cabin,screen,(.25,Y0+.35,.68),(.29,.026,.13),.013)
for i in range(4):box(cabin,cyan,(.16+i*.06,Y0+.365,.68),(.014,.005,.075),.003)
tube(cabin,steel,[(.24,Y0+.37,.66),(.24,Y0+.37,.56)],.027);ring(cabin,trim,(.24,Y0+.42,.54),.112,.022,.025,2,32)
# A distinct sloped capsule canopy on Abyss, tall rectangular rover cabin, rounded Aero roof.
if ABYSS:
    # Forward hemispherical viewing dome. Continuous flange around pressure frame.
    cz=doorF-.04; cy=(Y0+Y1)/2+.11; rx=C-.065; ry=(Y1-Y0)*.46; rz=.36
    layers=[]
    for i in range(13):
        a=(pi*.5-.035)*i/12
        layers.append([(rx*cos(a)*cos(j*tau/48),cy+ry*cos(a)*sin(j*tau/48),cz+rz*sin(a)) for j in range(48)])
    vs=[v for row in layers for v in row];faces=bridge(48,len(layers));faces.append(list(range(len(vs)-48,len(vs))))
    mesh(cabin,blueglass,vs,faces)
    tube(cabin,steel,[(rx*cos(j*tau/64),cy+ry*sin(j*tau/64),cz) for j in range(64)],.035,12,loop=True)
    for a in (0,pi/2,pi,3*pi/2):
        tube(cabin,trim,[(rx*cos(t)*cos(a),cy+ry*cos(t)*sin(a),cz+rz*sin(t)) for t in [i*pi/2/16 for i in range(17)]],.018,8)
    # Capsule crown with rounded elliptical section, not rectangular truck cab.
    rows=[]
    for z,hw,h in [(doorR-.15,C*.70,.09),(doorR-.04,C*.91,.15),(.20,C*.96,.18),(.52,C*.9,.17),(doorF-.09,C*.75,.10)]:
        rows.append([(hw*cos(a),Y1+.035+h*sin(a),z) for a in [i*tau/32 for i in range(32)]])
    loft(cabin,PNT,rows,.015)
    # Porthole surrounds move with the doors; solid side panel below circular glass.
    for side,k in ((1,'L'),(-1,'R')):
        d=next(o for o in origins if o.name=='Service_Door_F'+k)
        ring(d,alloy,(side*(C-.008),Y0+.42,.29),.215,.024,.031,0,44)
        for j in range(8):
            ang=j*tau/8;cyl(d,steel,(side*(C+.01),Y0+.42+.202*cos(ang),.29+.202*sin(ang)),.011,.016,0,8)
elif ROVER:
    # Sloped faceted observation greenhouse above the angular panoramic cab.
    poly_shell(cabin,PNT,[(doorR-.17,C*.91,Y1-.045,TOP-.05),(doorR+.04,C,Y1-.02,TOP+.04),(.37,C*.93,Y1,TOP+.08),(doorF-.08,C*.79,Y1-.02,TOP-.04)],.025)
    for s in (-1,1):
        loft(cabin,blueglass,[[(s*(C-.065+d),Y1-.035,.13),(s*(C-.09+d),Y1-.035,.65),(s*(C-.16+d),TOP+.018,.46),(s*(C-.12+d),TOP+.02,.13)] for d in (0,.013)],.004)
        tube(cabin,trim,[(s*(C-.066),Y1-.035,.13),(s*(C-.12),TOP+.02,.13),(s*(C-.16),TOP+.018,.46),(s*(C-.09),Y1-.035,.65)],.02)
else:
    poly_shell(cabin,PNT,[(doorR-.16,C-.04,Y1-.04,TOP-.09),(doorR+.10,C-.012,Y1,TOP),(doorF-.19,C-.09,Y1,TOP),(doorF-.08,C-.13,Y1,TOP-.08)],.045)
for s in (-1,1):
    box(cabin,contrast,(s*.35,TOP-.001,.14),(.09,.041,.65),.014)
    box(cabin,trim,(s*.35,TOP-.004,.44),(.13,.05,.14),.01)
    box(cabin,trim,(s*.35,TOP-.004,-.08),(.13,.05,.14),.01)
# Cargo compartment, actual open aperture and floor. Only the hatch occupies its back.
back=-L+.16; mid=(back+CABREAR)/2; dep=CABREAR-back
box(body,trim,(0,FLOOR+.012,mid),(W*1.8,.032,dep),.015)
for s in (-1,1):
    box(body,PNT,(s*(W-.04),FLOOR+.27,mid),(.10,.48,dep),.025)
    box(body,contrast,(s*(W+.018),FLOOR+.32,mid),(.024,.18,dep-.17),.014)
    for i in range(4):box(body,graphite,(s*(W+.035),FLOOR+.32,back+.20+i*.17),(.016,.11,.025),.003)
    tube(body,alloy,[(s*.53,FLOOR+.52,back),(s*.53,FLOOR+.52,CABREAR-.10)],.027)
box(body,trim,(0,FLOOR+.023,CABREAR-.01),(2*W-.10,.05,.10),.01)
box(body,PNT,(0,FLOOR+.54,mid),(2*W-.06,.07,dep),.025)
box(rear,PNT,(0,FLOOR+.28,-L+.045),(2*W-.09,.46,.085),.025)
box(rear,trim,(0,FLOOR+.12,-L-.008),(2*W-.15,.05,.025),.009)
box(rear,contrast,(0,FLOOR+.33,-L-.006),(.20,.11,.023),.013)
for s in (-1,1):box(rear,steel,(s*.20,FLOOR+.41,-L-.02),(.12,.045,.04),.009)

# Distinct external modules around cargo enclosure (openable rear still clear).
if ABYSS:
    for s in (-1,1):
        tube(body,contrast,[(s*(W-.15),FLOOR+.52,back+.10),(s*W,FLOOR+.52,back+.10),(s*W,FLOOR+.52,CABREAR-.10)],.045,14)
        for z in (back+.26,back+.66):
            ring(body,alloy,(s*(W+.024),FLOOR+.30,z),.14,.025,.035,0,32)
            cyl(body,blueglass,(s*(W+.045),FLOOR+.30,z),.116,.016,0,32)
elif AERO:
    for s in (-1,1):
        # Swept aerodynamic side pods, entirely above wheel arch.
        poly_shell(body,PNT,[(back+.04,W-.03,FLOOR+.43,FLOOR+.56),(mid,W+.035,FLOOR+.44,FLOOR+.60),(CABREAR-.06,W-.03,FLOOR+.44,FLOOR+.56)],.028)
        for i in range(3):box(body,led,(s*(W+.055),FLOOR+.40,mid+i*.16),(.013,.025,.12),.007)
elif ROVER:
    for s in (-1,1):
        box(body,graphite,(s*(W+.035),FLOOR+.24,mid-.08),(.045,.15,.47),.019)
        for z in (mid-.24,mid+.06):
            cyl(body,contrast,(s*(W+.064),FLOOR+.245,z),.064,.028,0,28)
        tube(body,steel,[(s*.45,FLOOR+.55,back+.19),(s*.45,FLOOR+.64,back+.19),(s*.45,FLOOR+.64,CABREAR-.19)],.018,10)
else:
    for s in (-1,1):
        # Side equipment cassettes with recessed latches; cargo remains reachable from rear.
        for z in (mid-.35,mid+.35):
            box(body,graphite,(s*(W+.04),FLOOR+.28,z),(.11,.29,.49),.028)
            box(body,contrast,(s*(W+.101),FLOOR+.28,z),(.018,.21,.42),.016)
            box(body,steel,(s*(W+.113),FLOOR+.28,z-.10),(.019,.04,.10),.004)
# Real articulated civilian tools. All mounts bolt directly into the cargo roof.
MY=FLOOR+.59; MZ=-.83 if not RESCUE else -.80
if ROVER or RESCUE or ABYSS:
    # Atlas has sample manipulator; Abyss two-axis ocean sampler; Canopy lift/grapple.
    scale=.72 if ABYSS else 1.0; span=(1.03 if RESCUE else .83)*scale; boomLen=(.69 if RESCUE else .66)*scale
    base=joint('Future_Turret',(0,MY+.09,MZ));cyl(body,graphite,(0,MY+.035,MZ),.23,.07,1,36)
    cyl(base,contrast,(0,MY+.105,MZ),.20,.12,1,32)
    shoulder=(0,MY+.22,MZ); arm=joint('Future_Boom',shoulder,base)
    elbow=(0,MY+.22+span*.85,MZ-span*.53);stick=joint('Future_Stick',elbow,arm)
    end=(0,elbow[1]-(.08 if ABYSS else .45),elbow[2]-boomLen);claw=joint('Future_Claw',end,stick)
    for s in (-1,1):
        cyl(base,steel,(s*.13,shoulder[1],shoulder[2]),.11,.07,0,26)
        tube(arm,PNT,[(s*.095,shoulder[1],shoulder[2]),(s*.095,elbow[1],elbow[2])],.10 if RESCUE else .078,12)
        tube(arm,steel,[(s*.17,shoulder[1]+.06,shoulder[2]),(s*.17,elbow[1]-.10,elbow[2]+.06)],.025,12)
        cyl(stick,alloy,(s*.11,elbow[1],elbow[2]),.085,.06,0,20)
        tube(stick,contrast,[(s*.066,elbow[1],elbow[2]),(s*.066,end[1],end[2])],.051,12)
        tube(stick,black,[(s*.12,elbow[1],elbow[2]),(s*.12,end[1]+.04,end[2]+.06)],.014)
    box(claw,graphite,end,(.24,.15,.21),.029)
    for s,k in ((1,'L'),(-1,'R')):
        pos=(s*.106,end[1]-.04,end[2]);jaw=joint('Future_Jaw_'+k,pos,claw)
        tube(jaw,alloy,[pos,(s*.175,end[1]-.15,end[2]),(s*.128,end[1]-.23,end[2]-.01),(s*.067,end[1]-.23,end[2]-.01)],.032,12)
        cyl(jaw,steel,pos,.043,.076,2,20)
    if not ABYSS:
        # Two real docking stations. The gripper contacts a model payload,
        # lifts it out of its nest, transfers it, returns it to its original nest.
        # Coordinates exactly match the controller's terminal turret yaw.
        ang=.38 if ROVER else .31; grip=V((0,end[1]-.22,end[2]))
        off=grip-V((0,MY+.09,MZ)); dst=V((off.z*sin(ang),grip.y,MZ+off.z*cos(ang)))
        load=joint('Future_Load',grip)
        if ROVER:
            cyl(load,steel,grip,.073,.15,1,24);cyl(load,contrast,(grip.x,grip.y+.06,grip.z),.075,.035,1,24)
            box(load,orange,(grip.x,grip.y,grip.z-.071),(.084,.07,.015),.007)
        else:
            box(load,contrast,grip,(.145,.145,.16),.017)
            box(load,orange,(grip.x,grip.y+.06,grip.z),(.151,.04,.166),.009)
            box(load,ruby,(grip.x,grip.y,grip.z-.084),(.035,.09,.012),.003)
            box(load,ruby,(grip.x,grip.y,grip.z-.086),(.09,.035,.012),.003)
        for q in (grip,dst):
            y=q.y-.08; z=q.z; x=q.x
            box(body,graphite,(x,(MY+y)/2,z),(.11,y-MY,.11),.014)
            box(body,steel,(x,y-.02,z),(.205,.04,.225),.013)
            for dx in (-.089,.089):box(body,trim,(x+dx,y-.016,z),(.025,.012,.20),.005)
    if ABYSS:
        # Distinct ocean-going capsule: pressure ribs, air tanks, twin recovery thrusters.
        for s in (-1,1):
            P=(s*.93,MY+.04,-1.13);cyl(body,contrast,P,.23,1.10,2,48);ring(body,graphite,(P[0],P[1],P[2]-.635),.255,.03,.055,2,44);cyl(body,trim,(P[0],P[1],P[2]+.55),.20,.12,2,36);ring(body,alloy,(P[0],P[1],P[2]+.38),.235,.028,.04,2,44);ring(body,alloy,(P[0],P[1],P[2]-.32),.235,.028,.04,2,44)
            cyl(body,graphite,(P[0],P[1],P[2]-.573),.037,.09,2,24)
            for sd in (-1,1):tube(body,steel,[(P[0]+sd*.23,P[1],P[2]-.49),(P[0]+sd*.24,P[1],P[2]-.635)],.018,10)
            pp=joint('Future_Prop_'+('L' if s==1 else 'R'),(P[0],P[1],P[2]-.635));cyl(pp,steel,(P[0],P[1],P[2]-.635),.045,.055,2,24)
            for j in range(5):
                a=j*tau/5;box(pp,alloy,(P[0]+.098*cos(a),P[1]+.098*sin(a),P[2]-.635),(.14,.052,.025),.009,(0,0,a))
            tube(body,trim,[(s*.67,MY-.12,-1.15),(s*.93,MY-.08,-1.15)],.045)
    if RESCUE:
        for s in (-1,1):
            tube(body,contrast,[(s*.58,FLOOR+.1,.9),(s*.58,TOP+.04,.7),(s*.58,TOP+.04,-.2),(s*.58,FLOOR+.1,-.38)],.032)
            for z in (.25,-.08):cyl(body,amber,(s*.49,TOP+.055,z),.06,.08,1,24)
            tube(body,trim,[(s*.66,FLOOR+.16,CABREAR-.10),(s*.81,FLOOR+.71,CABREAR-.10),(s*.81,FLOOR+.71,-L+.18),(s*.66,FLOOR+.16,-L+.18)],.044,14)
            tube(body,contrast,[(s*.78,FLOOR+.18,-L+.35),(s*.81,FLOOR+.71,CABREAR-.52)],.029,12)
else:
    # Ground-support wheels remain real; twin tilting ducted fans are inspection/demo equipment (not flight claim).
    for s,k in ((1,'L'),(-1,'R')):
        x=s*1.49;y=MY+.30; z=-1.10
        tube(body,graphite,[(s*.65,MY+.05,z),(s*.93,MY+.05,z),(s*1.04,y,z)],.053);cyl(body,steel,(s*1.03,y,z),.065,.055,0,20)
        tilt=joint('Future_Duct_'+k,(x,y,z));ring(tilt,PNT,(x,y,z),.46,.10,.245,1,56)
        ring(tilt,alloy,(x,y+.135,z),.455,.035,.02,1,48);ring(tilt,trim,(x,y-.135,z),.455,.035,.02,1,48)
        fan=joint('Future_Fan_'+k,(x,y,z),tilt);cyl(fan,alloy,(x,y,z),.095,.12,1,24)
        for j in range(7):
            a=j*tau/7;box(fan,graphite,(x+.225*cos(a),y,z+.225*sin(a)),(.27,.036,.080),.011,(0,-a+.25,.13))
        for j in range(4):
            a=j*tau/4;tube(tilt,contrast,[(x+.10*cos(a),y-.086,z+.10*sin(a)),(x+.35*cos(a),y-.086,z+.35*sin(a))],.012)
    # Freight cockpit side stripes, roof pod and rear stabilising handles.
    for s in (-1,1):
        box(body,contrast,(s*(W+.018),FLOOR+.20,-.61),(.024,.09,.48),.007)
        tube(body,steel,[(s*.48,MY,-1.61),(s*.48,MY+.12,-1.61),(s*.26,MY+.12,-1.61),(s*.26,MY,-1.61)],.025)

# Physical roof mounting plate for a small accessory, forward of the working apparatus.
box(cabin,graphite,(0,TOP+(.078 if ROVER else .018),.46),(.34,.048,.29),.014)
for s in (-1,1):cyl(cabin,steel,(s*.125,TOP+(.106 if ROVER else .046),.46),.026,.018,1,12)
if ROVER:
    # The hood is a moving skin, not the engine-bay side wall.  Match its
    # tapered lower edge with fixed 22 mm cheeks, leaving a 10 mm panel seam.
    # A new final root preserves all existing scene-child paths and paint dabs.
    cheeks=joint('Atlas_BayCheeks')
    for sign in (-1,1):
        cheek_rows=[]
        for z,xb,xt,top in [
            (CABFRONT+.095,W-.018,W-.041,hy-.010),
            (L-.35,W-.077,W-.079,hy-.040),
            (L-.08,W*.78,W*.78-.003,hy-.150),
        ]:
            low=FLOOR+.033
            cheek_rows.append([(sign*xb,low,z),(sign*xt,top,z),
                               (sign*(xt-.022),top,z),(sign*(xb-.022),low,z)])
        loft(cheeks,PNT,cheek_rows,.005)
finish(MODEL,instances)
