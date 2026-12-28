"""Original civilian vehicles, procedural source. Coordinates x right, y up, z forward."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from vehicle_geometry import *
from math import *
id=sys.argv[-1]
assert id in ('tunnel-borer','field-robot-lab','cargo-shuttle')
tunnel=id=='tunnel-borer';lab=id=='field-robot-lab'; cargo=id=='cargo-shuttle'
paint=material('garage_paint_shell','f5ad32' if tunnel else '488fb7' if lab else '1c9a83',.36,.32)
secondary=material('Accent','f2eddb',.25,.36)
dark=material('DeepTeal','172b35',.35,.43)
safety=material('Safety','ff7c38',.25,.3)
body=joint('Vehicle'); frame=joint('Service_Underbody'); cabin=joint('Cabin')
X=.89 if tunnel else .83; R=.44 if tunnel else .48; Z=1.48 if tunnel else 1.36; y=.50 if tunnel else R
deck=1.05 if tunnel else 1.04; w=.80; instances={}
# tapered chassis and true open side between axle housings
if tunnel:box(frame,dark,(0,.73,0),(1.3,.46,3.8),.065)
else:
 box(frame,dark,(0,.73,-.65),(1.08,.46,2.50),.06)
 box(frame,dark,(0,.73,1.22),(.64,.46,1.32),.06)
for s in [-1,1]:
 box(frame,graphite,(s*(.59 if tunnel else .48),.52,0 if tunnel else -.66),(.17 if tunnel else .13,.18,2.7 if tunnel else 2.0),.027)
 box(body,paint,(s*.80,deck,.0),(.18,.22 if tunnel else .10,3.6),.028)
 for dz in [-.29,.29]:
  box(frame,trim,(s*.78,.84,dz),(.24,.09,.19),.018)
# Wheel or articulated tread mechanisms
if tunnel:
 tr=joint('TrackAssembly')
 L=2*Z; P=2*L+2*pi*R
 for s,lr in [(-1,'R'),(1,'L')]:
  src=None
  for i in range(64):
   d=i*P/64
   if d<L: yy,zz,a=y-R,-Z+d,0
   elif d<L+pi*R:
    a=(d-L)/R; yy,zz,a=y-R*cos(a),Z+R*sin(a),-a
   elif d<2*L+pi*R: yy,zz,a=y+R,Z-(d-L-pi*R),-pi
   else:
    a=(d-2*L-pi*R)/R; yy,zz,a=y+R*cos(a),-Z-R*sin(a),-pi-a
   shoe=joint(f'TrackShoe_{lr}_{i:02}',(s*1.13,yy,zz),tr);shoe['trackDistance']=d
   # rotate original shoe via Blender x-axis (same axis as game)
   shoe.rotation_euler.x=a
   if src is None:
    src=shoe;instances[src]=[]
    box(shoe,graphite,(s*1.13,yy,zz),(.53,.085,P/64*.87),.013)
    box(shoe,trim,(s*1.13,yy-.043,zz),(.46,.036,P/64*.69),.006)
    for dx in [-.18,.18]:cyl(shoe,steel,(s*1.13+dx,yy-.041,zz),.027,.023,1,10)
   else: instances[src].append(shoe)
  for j,zz in enumerate([-Z,-.98,-.49,0,.49,.98,Z]):
   roll=joint(f'TrackRoll_{lr}_{j}',(s*1.13,y,zz),tr)
   rr=R-.055 if j in [0,6] else .32
   cyl(roll,rubber,(s*1.13,y,zz),rr,.35,0,40)
   cyl(roll,graphite,(s*1.36,y,zz),rr*.76,.035,0,40)
   cyl(roll,steel,(s*1.39,y,zz),.09,.035,0,20)
   for a in range(8):
    cyl(roll,alloy,(s*1.414,y+rr*.49*cos(a*tau/8),zz+rr*.49*sin(a*tau/8)),.026,.018,0,10)
  box(frame,graphite,(s*.91,.72,0),(.17,.25,3.04),.035)
else:
 for s,lr in [(-1,'R'),(1,'L')]:
  src=None
  for front,z in [('F',Z),('R',-Z)]:
   k=front+lr;p=(s*X,y,z);wheel=joint('Wheel_'+k,p)
   if src:
    instances[src].append(wheel)
   else:
    src=wheel;instances[src]=[]
    lathe(wheel,rubber,p,[(-.20,.29),(-.21,.38),(-.16,.445),(-.09,.458),(.09,.458),(.16,.445),(.21,.38),(.2,.29),(.12,.25),(-.12,.25)],0,56)
    for i in range(32):
     a=i*tau/32
     for dx in [-.10,.10]:
      box(wheel,lug,(p[0]+dx,y+.455*cos(a),z+.455*sin(a)),(.17,.047,.067),.006,(a,0,0))
    cyl(wheel,dark,(s*(X+.172),y,z),.267,.055,0,48)
    ring(wheel,alloy,(s*(X+.187),y,z),.254,.025,.025,0,48)
    for i in range(8):
     a=i*tau/8;box(wheel,steel,(s*(X+.185),y+.147*cos(a),z+.147*sin(a)),(.032,.19,.055),.016,(a,0,0))
    cyl(wheel,graphite,(s*(X+.201),y,z),.088,.034,0,24)
    for i in range(6):cyl(wheel,alloy,(s*(X+.219),y+.053*cos(i*tau/6),z+.053*sin(i*tau/6)),.012,.013,0,6)
   arm=joint('Service_Suspension_'+k,(s*.62,y,z))
   cyl(arm,graphite,(s*.65,y,z),.125,.22,0,24)
   tube(arm,steel,[(s*.40,.54,z-.20),(s*.62,.5,z),(s*.4,.54,z+.20)],.045)
   damper=joint('Service_Shock_'+k,(s*.58,.97,z),arm)
   coil=joint('Service_Spring_'+k,(s*.58,.97,z),arm);coil['garageReinforcedCoil']=True
   cyl(damper,shock,(s*.58,.65,z),.05,.26,1);cyl(damper,steel,(s*.58,.83,z),.026,.24,1)
   tube(coil,spring,[(s*.58+.078*cos(i*tau/14),.54+.43*i/84,z+.078*sin(i*tau/14)) for i in range(85)],.016,8)
   box(frame,black,(s*.48,.49,z*.40),(.18,.10,.19),.018);joint('Service_Jack_'+k,(s*.48,.44,z*.4))
 # curved fender arches, actual wheel clearances
 for s in [-1,1]:
  for z in [Z,-Z]:
   rows=[]
   for i in range(17):
    a=pi*i/16; yy=y+.57*sin(a);zz=z+.57*cos(a)
    rows.append([(s*.67,yy,zz),(s*1.10,yy,zz),(s*1.10,yy+.063,zz),(s*.67,yy+.063,zz)])
   loft(body,paint,rows,.012)
# structural floor and front/rear bumper 
box(body,paint,(0,deck,0),(1.68,.22 if tunnel else .10,3.96),.065)
for z in [1.95,-1.95]:
 box(body,dark,(0,deck-.13,z),(1.76,.18,.19),.048)
 for s in [-1,1]:
  box(body,led if z>0 else ruby,(s*.64,deck+.01,z+(.102 if z>0 else -.102)),(.19,.085,.033),.014)
  box(body,amber,(s*.81,deck+.01,z+(.102 if z>0 else -.102)),(.074,.085,.033),.01)
# cab placed at rear of drill, forward of other vehicles
c=-.78 if tunnel else 1.05; back=c-.61; front=c+(.82 if cargo else .62)
floor=deck+.13; belt=deck+.68; roof=deck+1.40
box(cabin,carpet,(0,floor,c),(1.44,.05,1.27),.02)
if cargo:
 # Transport shuttle's streamlined nose and panoramic windscreen taper into the roof.
 loft(cabin,paint,[[(-.78,belt-.37,front+.02),(.78,belt-.37,front+.02),(.70,belt-.06,front+.05),(-.70,belt-.06,front+.05)],[(-.78,belt-.36,front-.21),(.78,belt-.36,front-.21),(.70,belt,front-.21),(-.70,belt,front-.21)]],.027)
 loft(cabin,glass,[[(-.69,belt+.015,front+.012),(.69,belt+.015,front+.012),(.54,roof-.10,c+.23),(-.54,roof-.10,c+.23)],[(-.69,belt+.015,front-.025),(.69,belt+.015,front-.025),(.54,roof-.10,c+.193),(-.54,roof-.10,c+.193)]],.012)
 loft(cabin,paint,[[(-.78,roof-.15,back-.045),(.78,roof-.15,back-.045),(.58,roof-.11,c+.31),(-.58,roof-.11,c+.31)],[(-.71,roof+.01,back+.005),(.71,roof+.01,back+.005),(.52,roof+.01,c+.24),(-.52,roof+.01,c+.24)]],.035)
 box(cabin,dark,(0,belt-.055,front+.057),(1.28,.075,.035),.019)
 for ss in [-1,1]:
  box(cabin,led,(ss*.43,belt-.05,front+.080),(.45,.048,.030),.011)
  tube(cabin,dark,[(ss*.72,belt,front+.025),(ss*.56,roof-.085,c+.25)],.042,12)
else:
 box(cabin,dark,(0,belt-.19,front), (1.51,.38,.12),.05)
 box(cabin,paint,(0,roof,c),(1.66,.15,1.35),.065)
 box(cabin,glass,(0,(belt+roof)/2,front-.047),(1.42,roof-belt-.10,.036),.025,(.14,0,0))
box(cabin,glass,(0,(belt+roof)/2,back),(1.38,roof-belt-.12,.04),.022)
box(cabin,paint,(0,(belt+floor)/2,back),(1.48,belt-floor,.09),.02)
for s,lr in [(-1,'R'),(1,'L')]:
 for zz in ([back] if cargo else [back,front]):
  box(cabin,dark,(s*.79,(belt+roof)/2,zz),(.10,roof-belt,.12),.025)
 # doors start closed; hinge front, opens outward
 door=joint('Service_Door_F'+lr,(s*.82,floor+.10,front-.05),deg=-70*s)
 if cargo:
  # Glass, lower sculpted panel and framing are all children of the hinge.
  side(door,paint,s,[(back+.055,floor),(front-.08,floor),(front-.035,belt-.045),(back+.055,belt-.045)],.80,.105,.024)
  side(door,glass,s,[(back+.075,belt+.025),(front-.04,belt+.025),(c+.24,roof-.145),(back+.075,roof-.145)],.797,.03,.008,.16)
  tube(door,dark,[(s*.80,belt,back+.075),(s*.80,belt,front-.036),(s*.675,roof-.13,c+.242),(s*.675,roof-.13,back+.075),(s*.80,belt,back+.075)],.036,12)
 else:
  box(door,paint,(s*.80,(floor+belt)/2,c),(.106,belt-floor,1.10),.026)
  box(door,dark,(s*.80,belt,c),(.10,.09,1.10),.013)
  box(door,dark,(s*.80,roof-.09,c),(.10,.066,1.08),.014)
  for zz in [back+.09,front-.10]:box(door,dark,(s*.80,(belt+roof)/2,zz),(.10,roof-belt-.10,.09),.015)
  box(door,glass,(s*.80,(belt+roof)/2,c),(.028,roof-belt-.16,.90),.015)
 box(door,steel,(s*.862,belt-.14,back+.20),(.04,.053,.18),.017)
 tube(door,dark,[(s*.825,belt+.04,front-.18),(s*.97,belt+.12,front-.09)],.025)
 box(door,mirror,(s*.99,belt+.13,front-.08),(.20,.15,.07),.022)
 # seat and belts
 box(cabin,trim,(s*.38,floor+.15,c-.12),(.42,.23,.49),.065)
 box(cabin,cognac,(s*.38,floor+.45,c-.31),(.42,.48,.17),.058,(-.10,0,0))
 box(cabin,cognac,(s*.38,floor+.74,c-.33),(.27,.20,.14),.04)
 # roof lights
 box(cabin,dark,(s*.55,roof+(.057 if cargo else .07),c+(.06 if cargo else .31)),(.22,.10,.12),.024)
 box(cabin,lens,(s*.55,roof+(.057 if cargo else .07),c+(.13 if cargo else .38)),(.19,.075,.025),.01)
box(cabin,trim,(0,belt-.02,front-.18),(1.30,.16,.28),.035)
box(cabin,screen,(.25,belt+.065,front-.21),(.31,.10,.16),.015,(-.45,0,0))
ring(cabin,dark,(.39,belt-.025,front-.33),.16,.029,.035,2,36)
# pressed cab roof cap and window surrounds, distinct equipment fascia
for ss in [-1,1]:
 for zz in ([back+.09] if cargo else [back+.09,front-.09]):
  box(cabin,secondary,(ss*.77,roof-.11,zz),(.075,.12,.12),.018)
 box(body,secondary,(ss*.896,deck+.022,c),(.026,.073,1.10),.011)
 for i in range(3):box(body,graphite,(ss*.9,deck+(-.09 if tunnel else .11),c-.25+i*.25),(.026,.055,.16),.006)
# accessible power bay: behind cab / in front of rear cab, independent removable lids
bz=.02 if cargo else -1.05 if lab else .25; by=deck+.18
box(body,dark,(0,by-.04,bz),(1.53,.14,.67),.027)
for s in [-1,1]:box(body,paint,(s*.76,by+.14,bz),(.10,.42,.68),.018)
for zz in [bz-.35,bz+.35]:box(body,paint,(0,by+.14,zz),(1.52,.42,.08),.014)
hood=joint('Service_Hood',(-.77,by+.36,bz) if tunnel else (0,by+.36,bz-.34),deg=78 if tunnel else -78)
if tunnel:hood['serviceAxis']='Z'
box(hood,paint,(0,by+.39,bz+(.03 if tunnel else 0)),(1.56,.075,.60 if tunnel else .70),.03)
for i in range(8):box(hood,graphite,(-.35+i*.10,by+.433,bz+.06),(.04,.012,.43),.005)
cell=joint('Service_Battery',(-.42,by+.15,bz))
box(cell,battery,(-.42,by+.10,bz),(.43,.23,.39),.035)
box(cell,black,(-.42,by+.232,bz),(.45,.04,.41),.012)
for x,m in [(-.54,ruby),(-.30,steel)]:cyl(cell,m,(x,by+.27,bz),.036,.045)
for name,x,z,m in [('Coolant',.45,bz-.145,green),('Washer',.45,bz+.15,blue)]:
 box(body,bottle,(x,by+.10,z),(.23,.24,.25),.04)
 cap=joint('Service_'+name+'Cap',(x,by+.25,z));cyl(cap,m,(x,by+.25,z),.061,.05,1,20)
box(body,graphite,(0,by+.13,bz),(.32,.23,.5),.03)
for i in range(8):box(body,steel,(0,by+.26,bz-.21+i*.06),(.28,.023,.026),.005)
# machines unique working equipment
if tunnel:
 # open-air drilling carriage, sliding extension; rock sampling tool only
 pedestal=joint('DrillFrame')
 for s in [-1,1]:
  box(pedestal,dark,(s*.44,1.45,1.19),(.17,.20,1.20),.03)
  tube(pedestal,steel,[(s*.44,1.58,.65),(s*.44,1.58,1.80)],.047)
  box(pedestal,safety,(s*.44,1.51,1.73),(.25,.22,.15),.018)
 slide=joint('Work_DrillSlide',(0,1.55,1.22))
 box(slide,graphite,(0,1.55,1.25),(1.0,.22,.69),.07)
 cyl(slide,dark,(0,1.75,1.50),.235,.60,2,36)
 cyl(slide,steel,(0,1.75,1.94),.12,.40,2,28)
 drill=joint('Work_DrillHead',(0,1.75,2.17),slide)
 cyl(drill,graphite,(0,1.75,2.17),.41,.18,2,48)
 cyl(drill,steel,(0,1.75,2.29),.32,.09,2,48)
 for i in range(12):
  a=i*tau/12
  for r in [.17,.29,.39]:
   pos=(r*cos(a),1.75+r*sin(a),2.34)
   box(drill,alloy,pos,(.09,.095,.075),.014,(0,0,a))
  box(drill,safety,(.353*cos(a),1.75+.353*sin(a),2.22),(.11,.13,.17),.018,(0,0,a))
 cyl(drill,dark,(0,1.75,2.37),.085,.06,2,20)
 # side ventilation housings/step rail
 for s in [-1,1]:
  box(body,dark,(s*.85,1.33,-.1),(.12,.26,.95),.024)
  for j in range(7):box(body,steel,(s*.919,1.33,-.46+j*.12),(.018,.19,.05),.005)
elif lab:
 # turret and three nested actual articulated pivots, claw jaws
 box(body,dark,(0,1.40,-.08),(.67,.47,.65),.075)
 az=joint('Work_LabYaw',(0,1.40,-.08));cyl(az,graphite,(0,1.40,-.08),.31,.24)
 shoulder=joint('Work_LabShoulder',(0,1.56,-.08),az)
 box(shoulder,paint,(0,1.97,-.08),(.26,.83,.31),.075)
 for x in [-.18,.18]:cyl(shoulder,steel,(x,1.61,-.08),.13,.09,0)
 elbow=joint('Work_LabElbow',(0,2.38,-.08),shoulder)
 box(elbow,secondary,(0,2.38,-.49),(.23,.25,.83),.06)
 for x in [-.16,.16]:cyl(elbow,steel,(x,2.38,-.08),.125,.06,0)
 wrist=joint('Work_LabWrist',(0,2.38,-.92),elbow)
 cyl(wrist,graphite,(0,2.27,-.92),.15,.22,1)
 box(wrist,dark,(0,2.11,-.92),(.42,.14,.23),.035)
 for s,lr in [(-1,'R'),(1,'L')]:
  jaw=joint('Work_Jaw_'+lr,(s*.17,2.08,-.92),wrist)
  tube(jaw,steel,[(s*.17,2.08,-.92),(s*.19,1.93,-.92),(s*.10,1.86,-.92)],.055,12)
 az.location.z+=.34
 # removable equipment modules on sides, open service deck
 for s in [-1,1]:
  box(body,secondary,(s*.57,1.50,.02),(.31,.46,.54),.045)
  for z in [-.18,.22]:box(body,dark,(s*.57,1.50,z),(.35,.39,.033),.008)
 box(body,lens,(0,roof+.08,1.13),(.36,.09,.14),.02)
else:
 # load platform behind forward cab, raised rear hinge opening to reveal luggage deck
 platform=joint('Work_LoadPlatform',(0,1.15,-1.13))
 box(platform,secondary,(0,1.19,-1.37),(1.64,.15,1.56),.04)
 for i in range(11):box(platform,graphite,(0,1.277,-2.075+i*.145),(1.47,.021,.043),.006)
 for s in [-1,1]:
  box(platform,paint,(s*.77,1.42,-1.37),(.10,.34,1.56),.025)
  tube(platform,steel,[(s*.80,1.52,-.61),(s*.8,1.57,-1.76)],.025)
 for ss in [-1,1]:
  box(frame,graphite,(ss*.78,.76,-2.085),(.10,1.13,.14),.022)
  box(platform,dark,(ss*.78,1.48,-2.075),(.105,.61,.12),.025)
  box(platform,safety,(ss*.78,1.79,-2.075),(.112,.09,.13),.011)
  tube(platform,steel,[(ss*.78,1.74,-2.075),(ss*.78,1.74,-.70),(ss*.78,1.60,-.59)],.027)
  box(frame,steel,(ss*.78,.76,-2.17),(.042,1.07,.039),.008)
 liftgate=joint('Work_LiftGate',(0,1.28,-2.17),platform)
 ramp=joint('Service_Door_REAR',(0,1.28,-2.17),liftgate,deg=-95)
 box(ramp,paint,(0,1.60,-2.17),(1.49,.64,.10),.025)
 for i in range(5):box(ramp,graphite,(0,1.35+i*.12,-2.23),(1.43,.04,.025),.006)
 for ss in [-1,1]:
  box(liftgate,graphite,(ss*.78,1.28,-2.19),(.12,.15,.13),.014)
  cyl(liftgate,steel,(ss*.77,1.28,-2.22),.05,.11,0,20)
 cyl(frame,steel,(0,1.06,-1.13),.09,1.46,0)
finish(id,instances)
