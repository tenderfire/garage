"""Original civilian future vehicles for Garage. Metres, +Z nose,+Y up.
Run from repo root: blender -b --factory-startup -P tools/future/build.py -- MODEL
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
 'aero-cargo-lifter':('5aa6bf',.71,2.12,.91,.32,(('F',1.43),('R',-1.45)),.62,1.76),
 'abyss-ocean-lab':('e8b938',.67,1.98,.85,.39,(('F',1.42),('R',-1.36)),.60,1.94),
 'canopy-rescue-carrier':('91b154',.70,2.29,.94,.46,(('F',1.67),('R',-1.65)),.60,2.10),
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
front=joint('Service_Hood',(0,FLOOR+.34,CABFRONT+.09),deg=-75)
rear=joint('Service_Door_REAR',(0,FLOOR+.51,-L+.055),deg=95)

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

# Separate hood; service bay has physical battery, electric motor and reservoirs under it.
hy=FLOOR+.35
poly_shell(front,PNT,[(CABFRONT+.095,W-.035,hy,hy+.075),(L-.35,W-.065,hy-.03,hy+.04),(L-.08,W*.78,hy-.14,hy-.075)])
for s in (-1,1):
    tube(front,trim,[(s*.46,hy+.078,CABFRONT+.21),(s*.46,hy+.045,L-.42)],.012)
    for i in range(4):box(front,graphite,(s*.30,hy+.045,L-.43+i*.07),(.14,.012,.026),.005)
poly_shell(body,contrast,[(CABFRONT+.10,W-.02,FLOOR,FLOOR+.06),(L-.10,W*.80,FLOOR,FLOOR+.15)])
for s in (-1,1):
    box(body,trim,(s*(W-.09),FLOOR+.16,CABFRONT+.43),(.12,.30,.68),.02)
    # Nose LED and projector on fixed bumper.
    box(body,trim,(s*W*.52,FLOOR+.06,L-.02),(.26,.17,.14),.025)
    box(body,led,(s*W*.52,FLOOR+.065,L+.055),(.21,.045,.02),.01)
    cyl(body,lens,(s*W*.52,FLOOR+.117,L+.057),.043,.018,2,24)
    cyl(body,ruby,(s*W*.82,FLOOR+.095,-L-.016),.045,.019,2,24)
box(body,trim,(0,FLOOR-.045,L-.01),(W*1.68,.145,.16),.025)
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
    loft(cabin,blueglass,[[(s*.025,Y0+.30,doorF+.13+dz),(s*(C-.05),Y0+.30,doorF+.13+dz),(s*(C-.11),Y1,doorF-.11+dz),(s*.025,Y1,doorF-.11+dz)] for dz in (-.014,.014)],.008)
    box(cabin,seats,(s*.27,Y0+.03,.34),(.39,.14,.38),.047)
    box(cabin,seats,(s*.27,Y0+.29,.13),(.36,.47,.12),.046,(.12,0,0))
    box(cabin,contrast,(s*.27,Y0+.53,.085),(.23,.15,.13),.036)
    tube(cabin,trim,[(s*.27,Y0-.10,.43),(s*.27,Y0-.02,.43)],.032)
box(cabin,trim,(0,Y0+.27,.77),(1.05,.14,.28),.045);box(cabin,screen,(.25,Y0+.35,.68),(.29,.026,.13),.013)
for i in range(4):box(cabin,cyan,(.16+i*.06,Y0+.365,.68),(.014,.005,.075),.003)
tube(cabin,steel,[(.24,Y0+.37,.66),(.24,Y0+.37,.56)],.027);ring(cabin,trim,(.24,Y0+.42,.54),.112,.022,.025,2,32)
# A distinct sloped capsule canopy on Abyss, tall rectangular rover cabin, rounded Aero roof.
poly_shell(cabin,PNT,[(doorR-.10,C-.015,Y1,TOP-.06),(doorR+.10,C-.012,Y1,TOP),(doorF-.19,C-.09,Y1,TOP),(doorF-.08,C-.13,Y1,TOP-.08)],.035)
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

# Real articulated civilian tools. All mounts bolt directly into the cargo roof.
MY=FLOOR+.59; MZ=-.83 if not RESCUE else -.80
if ROVER or RESCUE or ABYSS:
    # Atlas has sample manipulator; Abyss two-axis ocean sampler; Canopy lift/grapple.
    scale=.7 if ABYSS else 1.0; span=.83*scale; boomLen=.66*scale
    base=joint('Future_Turret',(0,MY+.09,MZ));cyl(body,graphite,(0,MY+.035,MZ),.23,.07,1,36)
    cyl(base,contrast,(0,MY+.105,MZ),.20,.12,1,32)
    shoulder=(0,MY+.22,MZ); arm=joint('Future_Boom',shoulder,base)
    elbow=(0,MY+.22+span*.85,MZ-span*.53);stick=joint('Future_Stick',elbow,arm)
    end=(0,elbow[1]-.08,elbow[2]-boomLen);claw=joint('Future_Claw',end,stick)
    for s in (-1,1):
        cyl(base,steel,(s*.13,shoulder[1],shoulder[2]),.11,.07,0,26)
        tube(arm,PNT,[(s*.095,shoulder[1],shoulder[2]),(s*.095,elbow[1],elbow[2])],.078,12)
        tube(arm,steel,[(s*.17,shoulder[1]+.06,shoulder[2]),(s*.17,elbow[1]-.10,elbow[2]+.06)],.025,12)
        cyl(stick,alloy,(s*.11,elbow[1],elbow[2]),.085,.06,0,20)
        tube(stick,contrast,[(s*.066,elbow[1],elbow[2]),(s*.066,end[1],end[2])],.051,12)
        tube(stick,black,[(s*.12,elbow[1],elbow[2]),(s*.12,end[1]+.04,end[2]+.06)],.014)
    box(claw,graphite,end,(.24,.15,.21),.029)
    for s,k in ((1,'L'),(-1,'R')):
        pos=(s*.106,end[1]-.04,end[2]);jaw=joint('Future_Jaw_'+k,pos,claw)
        tube(jaw,alloy,[pos,(s*.175,end[1]-.18,end[2]),(s*.13,end[1]-.31,end[2]-.01),(s*.047,end[1]-.32,end[2]-.01)],.041,12)
        cyl(jaw,steel,pos,.043,.076,2,20)
    if ABYSS:
        # Distinct ocean-going capsule: pressure ribs, air tanks, twin recovery thrusters.
        for s in (-1,1):
            P=(s*.85,MY+.06,-1.30);cyl(body,contrast,P,.155,.65,2,36);ring(body,graphite,(P[0],P[1],P[2]-.327),.159,.038,.045,2,40)
            pp=joint('Future_Prop_'+('L' if s==1 else 'R'),(P[0],P[1],P[2]-.327));cyl(pp,steel,(P[0],P[1],P[2]-.33),.045,.055,2,24)
            for j in range(5):
                a=j*tau/5;box(pp,alloy,(P[0]+.077*cos(a),P[1]+.077*sin(a),P[2]-.33),(.135,.045,.026),.009,(0,0,a))
            tube(body,trim,[(s*.58,MY-.12,-1.15),(s*.85,MY-.10,-1.15)],.045)
    if RESCUE:
        for s in (-1,1):
            tube(body,contrast,[(s*.58,FLOOR+.1,.9),(s*.58,TOP+.04,.7),(s*.58,TOP+.04,-.2),(s*.58,FLOOR+.1,-.38)],.032)
            for z in (.25,-.08):cyl(body,amber,(s*.49,TOP+.055,z),.06,.08,1,24)
else:
    # Ground-support wheels remain real; twin tilting ducted fans are inspection/demo equipment (not flight claim).
    for s,k in ((1,'L'),(-1,'R')):
        x=s*1.19;y=MY+.21; z=-.92
        tube(body,graphite,[(s*.53,MY+.05,z),(s*.91,MY+.05,z),(x,y,z)],.073)
        tilt=joint('Future_Duct_'+k,(x,y,z));ring(tilt,PNT,(x,y,z),.34,.075,.195,1,56)
        ring(tilt,alloy,(x,y+.108,z),.335,.025,.02,1,48);ring(tilt,trim,(x,y-.108,z),.335,.035,.02,1,48)
        fan=joint('Future_Fan_'+k,(x,y,z),tilt);cyl(fan,alloy,(x,y,z),.095,.12,1,24)
        for j in range(7):
            a=j*tau/7;box(fan,graphite,(x+.172*cos(a),y,z+.172*sin(a)),(.21,.027,.059),.011,(0,-a+.25,.13))
        for j in range(4):
            a=j*tau/4;tube(tilt,contrast,[(x+.10*cos(a),y-.086,z+.10*sin(a)),(x+.264*cos(a),y-.086,z+.264*sin(a))],.012)
    # Freight cockpit side stripes, roof pod and rear stabilising handles.
    for s in (-1,1):
        box(body,contrast,(s*(W+.018),FLOOR+.20,-.61),(.024,.09,.48),.007)
        tube(body,steel,[(s*.48,MY,-1.61),(s*.48,MY+.12,-1.61),(s*.26,MY+.12,-1.61),(s*.26,MY,-1.61)],.025)

# Physical roof mounting plate for a small accessory, forward of the working apparatus.
box(cabin,graphite,(0,TOP+.018,.46),(.34,.048,.29),.014)
for s in (-1,1):cyl(cabin,steel,(s*.125,TOP+.046,.46),.026,.018,1,12)
finish(MODEL,instances)
