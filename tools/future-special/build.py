"""Original civilian rescue, crane and container machines. All dimensions in metres."""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from vehicle_geometry import *

ID=sys.argv[sys.argv.index('--')+1]
kind={'atlas-crane':0,'port-container-lifter':1,'rescue-engineering-rover':2}[ID]
paint=material('garage_paint_'+ID,['dca63b','1c857f','d44937'][kind],.28,.34)
accent=material('Equipment',['dd7132','eab83b','f4da78'][kind],.38,.35)
root=joint('Vehicle')
frame=joint('Service_Underbody')
W=[1.05,1.10,1.10][kind];Z=[3.42,3.22,3.12][kind]
F=[2.22,2.01,2.02][kind];A=[-2.20,-2.16,-2.10][kind]
R=[.51,.54,.56][kind];X=W-.065
cabR=.40 if kind==0 else .35 if kind==2 else -.25
cabF=2.10 if kind!=1 else 1.65
hoodY=1.46 if kind!=1 else 1.54
roofY=[2.53,2.95,2.48][kind]
front=Z-.13
floor=.92
# Integrated ladder frame; middle sill never crosses wheel envelopes.
for s in [-1,1]:
 box(frame,trim,(s*.59,.60,0),(.17,.18,2*Z-.45),.026)
 box(frame,graphite,(s*.61,.72,0),(.23,.095,2*Z-.50),.013)
 for z in [(F+A)/2+.78,(F+A)/2-.78]:
  box(frame,graphite,(s*.81,.60,z),(.39,.14,.18),.025)
  joint('Service_Jack_'+('F' if z>0 else 'R')+('L' if s>0 else 'R'),(s*.78,.53,z))
 box(root,trim,(s*W,.72,(F+A)/2),(.14,.20,F-A-1.42),.038)
 for i in range(13):
  box(root,graphite,(s*(W+.048),.827,A+.72+i*(F-A-1.44)/12),(.08,.013,.043),.004)
 for p,z in [('F',F),('R',A)]:
  # Raised arch mouldings and guards, entirely outside steering and tire envelopes.
  arc=[(z+(R+.16)*cos(i*pi/28),R+(R+.16)*sin(i*pi/28)) for i in range(29)]
  outer=[(z+(R+.24)*cos(i*pi/28),R+(R+.24)*sin(i*pi/28)) for i in range(29)]
  side(root,paint,s,arc+outer[::-1],W+.27,.22,.022)
  tube(root,trim,[(s*(W+.267),y,zz) for zz,y in outer],.025,10)
  for q in (-1,1):
   box(root,black,(s*W,.59,z+q*(R+.23)),(.32,.23,.05),.012)
for z in [F,A,-.7,.7]:
 box(frame,trim,(0,.63,z),(1.38,.15,.13),.017)
 cyl(frame,graphite,(0,R,z),.07,1.30,0)
box(frame,graphite,(0,.62,0),(.45,.24,.89),.06)
# Cab hull and angled windscreen with a genuinely empty aperture.
cab_batches={k:len(v[0]) for k,v in batches.items()}
box(root,trim,(0,.98,(cabF+cabR)/2),(W*1.79,.15,cabF-cabR+.04),.035)
if kind==2:
 rows=[]
 for z,w,h in [(cabR+.02,.86,roofY-.14),(cabR+.15,.94,roofY-.035),(cabF-.68,.90,roofY),(cabF-.33,.80,roofY-.14)]:
  rows.append([(-w,roofY-.18,z),(-w*.8,h,z),(w*.8,h,z),(w,roofY-.18,z)])
 loft(root,paint,rows,.044)
else:box(root,paint,(0,roofY-.075,(cabR+cabF-.26)/2),(W*1.90,.15,cabF-cabR-.20),.055)
box(root,trim,(0,roofY-.17,(cabR+cabF-.26)/2),(W*1.78,.054,cabF-cabR-.25),.025)
win=[(-W*.88,hoodY,cabF), (W*.88,hoodY,cabF),(W*.81,roofY-.18,cabF-.32),(-W*.81,roofY-.18,cabF-.32)]
loft(root,glass,[[ (x,y,z+d) for x,y,z in win] for d in (0,.018)])
for a,b in zip(win,win[1:]+win[:1]):tube(root,trim,[a,b],.043,12)
box(root,paint,(0,hoodY-.08,cabF),(1.82,.14,.17),.03)
box(root,paint,(0,1.47,cabR-.06),(1.88,.97,.11),.045)
box(root,glass,(0,2.16,cabR-.065),(1.56,.43,.028),.02)
box(root,trim,(0,roofY-.2,cabR-.04),(1.8,.085,.12),.018)
# independent cabin doors including attached mirrors.
for s,k in [(1,'L'),(-1,'R')]:
 d=joint('Service_Door_F'+k,(s*W*.92,hoodY,cabF-.02),deg=-s*67)
 z0=cabF-.06;z1=cabR+.035
 side(d,paint,s,[(z0,1.05),(z0,hoodY),(z1,hoodY),(z1,1.05)],W*.96,.083,.025)
 side(d,trim,s,[(z0-.03,1.10),(z0-.03,hoodY-.04),(z1+.03,hoodY-.04),(z1+.03,1.10)],W*.87,.062,.025)
 shape=[(z0,hoodY),(z0-.31,roofY-.16),(z1,roofY-.16),(z1,hoodY)]
 side(d,glass,s,shape,W*.93,.018,.01,.02)
 for a,b in zip(shape,shape[1:]+shape[:1]):
  tube(d,trim,[(s*W*.93,y,z) for z,y in (a,b)],.032,8)
 box(d,graphite,(s*(W*.96+.035),hoodY-.13,z1+.18),(.05,.06,.21),.02)
 tube(d,trim,[(s*W*.94,hoodY+.22,z0-.16),(s*(W+.19),hoodY+.24,z0-.25)],.042)
 box(d,trim,(s*(W+.20),hoodY+.28,z0-.26),(.17,.25,.13),.045)
 box(d,mirror,(s*(W+.20),hoodY+.28,z0-.334),(.13,.21,.019),.025)
 # textured seats and head rests
 box(root,graphite,(s*.43,1.18,cabR+.55),(.45,.44,.53),.08)
 box(root,cognac,(s*.43,1.45,cabR+.56),(.48,.16,.55),.072)
 box(root,cognac,(s*.43,1.83,cabR+.36),(.48,.69,.15),.067,(.10,0,0))
 box(root,trim,(s*.43,2.15,cabR+.31),(.26,.17,.12),.04)
 box(root,trim,(s*.43,1.49,cabF-.23),(.59,.19,.32),.054)
 box(root,cyan,(s*.43,1.59,cabF-.25),(.23,.016,.105),.012)
tube(root,trim,[(.43,1.50,cabF-.30),(.43,1.71,cabF-.49)],.037)
ring(root,black,(.43,1.74,cabF-.52),.18,.035,.035,1,40)
box(root,trim,(0,1.16,cabR+.58),(.29,.34,.57),.048)
box(root,cyan,(0,1.34,cabR+.65),(.16,.02,.22),.013)
# The port lifter has a narrow high single-driver offset cab and a wide
# industrial walkway opposite. This transforms actual aperture/door/mirror
# geometry consistently, not merely an exterior shell.
if kind==1:
 for (part,mat,b), (points,faces) in batches.items():
  start=cab_batches.get((part,mat,b),0)
  for v in points[start:]:
   v.x=v.x*.65+(-.28 if part==root else 0)
 for part in list(origins):
  if part.name.startswith('Service_Door_F'):
   part.location.x=part.location.x*.65-.28
 box(root,trim,(.68,1.03,(cabF+cabR)/2),(.58,.12,cabF-cabR),.031)
 for z in [cabR+.10,cabF-.13]:
  tube(root,accent,[(.94,1.07,z),(.94,1.59,z),(.79,1.62,z)],.036,12)
 tube(root,accent,[(.94,1.56,cabR+.10),(.94,1.56,cabF-.13)],.037,12)
# Motor bay below an independent hatch, true exposed targets.
hood=joint('Service_Hood',(0,hoodY,cabF+.035),deg=-65)
box(hood,paint,(0,hoodY,(cabF+front)/2),(1.69,.13,front-cabF-.09),.065)
for s in [-1,1]:
 box(hood,trim,(s*.56,hoodY+.068,(cabF+front)/2),(.20,.022,.45),.023)
 for i in range(5):box(hood,graphite,(s*.56,hoodY+.083,(cabF+front)/2-.14+i*.07),(.16,.011,.024),.003)
 box(root,paint,(s*.94,1.23,(cabF+front)/2),(.20,.42,front-cabF),.048)
box(root,paint,(0,1.12,front), (1.96,.52,.24),.076)
box(root,trim,(0,1.12,front+.137),(1.80,.34,.055),.035)
for x in [-.39,-.26,-.13,0,.13,.26,.39]:box(root,graphite,(x,1.12,front+.174),(.045,.23,.034),.006)
for s in [-1,1]:
 box(root,trim,(s*.72,1.21,front+.16),(.39,.22,.08),.035)
 for x in [.65,.79]:
  cyl(root,lens,(s*x,1.21,front+.208),.062,.025,2,24)
 box(root,led,(s*.72,1.31,front+.207),(.29,.025,.025),.01)
 box(root,amber,(s*.96,1.17,front+.143),(.055,.105,.05),.018)
box(root,trim,(0,.75,front+.12),(2.03,.22,.27),.06)
box(root,graphite,(0,.69,front+.28),(.70,.10,.045),.018)
if kind==2:
 box(root,trim,(0,.77,front+.265),(1.38,.22,.20),.065)
 cyl(root,steel,(0,.78,front+.39),.082,.46,0,24)
 for i in range(10):cyl(root,graphite,((i-4.5)*.032,.78,front+.39),.090,.015,0,24)
 tube(root,accent,[(.04,.78,front+.47),(.04,.65,front+.52),(.13,.65,front+.52),(.17,.73,front+.52)],.029)
 for s in [-1,1]:
  tube(root,trim,[(s*.99,.88,front+.24),(s*1.14,1.03,front+.12),(s*1.11,1.20,front-.05)],.064,12)
  box(root,led,(s*.75,1.38,front+.19),(.40,.036,.035),.012)
# engine proportions from common validated layout, positioned to align with hood.
compact_diesel(accent,(0,hoodY-2.02,(cabF+front)/2-1.60))
# Rear locker (hatch has no backing panel, access to two storage slots).
rear=-Z+.10;lockerfront=A-.12; deck=1.31
box(root,trim,(0,1.13,(rear+lockerfront)/2),(1.74,.22,lockerfront-rear),.035)
for s in [-1,1]:
 box(root,paint,(s*.91,1.38,(rear+lockerfront)/2),(.12,.58,lockerfront-rear),.045)
 box(root,ruby,(s*.98,1.02,rear-.025),(.12,.24,.05),.015)
box(root,paint,(0,1.67,(rear+lockerfront)/2),(1.94,.11,lockerfront-rear),.035)
box(root,trim,(0,1.39,lockerfront),(1.75,.46,.10),.018)
rearDoor=joint('Service_Door_REAR',(0,1.64,rear),deg=92)
box(rearDoor,paint,(0,1.39,rear),(1.77,.45,.085),.036)
box(rearDoor,trim,(0,1.39,rear-.05),(.26,.09,.04),.016)
box(root,trim,(0,.78,rear-.06),(2.04,.24,.22),.049)
box(root,graphite,(0,.64,rear-.12),(.52,.12,.19),.021)
# Detailed wheels, separate suspension and brake calipers.
inst={}
for s,k in [(1,'L'),(-1,'R')]:
 src=None
 for p,zz in [('F',F),('R',A)]:
  key=p+k;pos=(s*X,R,zz);wh=joint('Wheel_'+key,pos)
  if src is None:
   src=wh;inst[src]=[]
   ty=1.12 if kind==1 else 1.0
   lathe(wh,rubber,pos,[(a*ty,r) for a,r in [(-.13,R*.52),(-.19,R*.69),(-.185,R*.85),(-.147,R-.028),(.147,R-.028),(.185,R*.85),(.19,R*.69),(.13,R*.52)]],0,56)
   for i in range(56):
    t=i*tau/56
    for q in [-1,1]:
     box(wh,lug,(pos[0]+q*.09*ty,R+cos(t+q*.016)*(R-.019),zz+sin(t+q*.016)*(R-.019)),(.145*ty,.038,.058),.005,(t,.17*q,0))
   lathe(wh,graphite,pos,[(-.141,R*.51),(-.141,R*.57),(.135,R*.57),(.135,R*.51)],0)
   cyl(wh,black,(pos[0]+s*.08,R,zz),R*.51,.035,0,40)
   for i in range(8):
    t=i*tau/8
    box(wh,alloy,(pos[0]+s*.135,R+cos(t)*R*.35,zz+sin(t)*R*.35),(.042,R*.29,.065),.012,(t,0,0))
   cyl(wh,graphite,(pos[0]+s*.139,R,zz),R*.24,.039,0,32)
   cyl(wh,alloy,(pos[0]+s*.156,R,zz),R*.15,.022,0,32)
   for i in range(6):
    t=i*tau/6;cyl(wh,steel,(pos[0]+s*.175,R+cos(t)*R*.20,zz+sin(t)*R*.20),.022,.025,0,6)
  else:inst[src].append(wh)
  full=joint('Service_Suspension_'+key,(s*.56,R+.14,zz));spr=joint('Service_Spring_'+key,(s*.56,R+.14,zz),full);spr['garageReinforcedCoil']=True
  damper=joint('Service_Shock_'+key,(s*.56,R+.14,zz),full);cyl(damper,shock,(s*.56,R+.15,zz),.048,.30,1)
  tube(spr,steel,[(s*.56+.078*cos(i*tau/18),R+.025+i*.31/108,zz+.078*sin(i*tau/18)) for i in range(109)],.014,8)
  for y in [R+.025,R+.337]:cyl(spr,graphite,(s*.56,y,zz),.096,.037,1)
  cal=joint('Brake_'+key,(s*.65,R,zz))
  cyl(cal,steel,(s*.65,R,zz),R*.31,.07,0,32)
  box(cal,orange,(s*.65,R+.11,zz+.06),(.09,.15,.12),.028)

def supports():
 for s,k in [(1,'L'),(-1,'R')]:
  for p,z in [('F',A+.88),('R',A-.72)]:
   name=p+k;box(root,trim,(s*.51,.84,z),(.95,.19,.25),.025)
   o=joint('Work_Outrigger_'+name,(s*.70,.84,z))
   box(o,steel,(s*.78,.84,z),(.65,.12,.17),.022)
   cyl(o,graphite,(s*1.04,.60,z),.07,.45,1)
   foot=joint('Work_Foot_'+name,(s*1.04,.50,z),o)
   cyl(foot,steel,(s*1.04,.42,z),.039,.36,1)
   cyl(foot,graphite,(s*1.04,.23,z),.14,.055,1,24)
if kind==0:
 supports()
 # Stowed boom extends over the cab but clears roof.
 base=(0,2.68,-1.62);tur=joint('Work_Turret',(0,1.55,-1.62))
 cyl(root,graphite,(0,1.53,-1.62),.65,.18,1,40)
 cyl(tur,accent,(0,1.70,-1.62),.62,.25,1,40)
 box(tur,paint,(0,2.16,-1.68),(.78,.76,.98),.095)
 for s in [-1,1]:
  cyl(tur,steel,(s*.41,2.68,-1.62),.155,.10,0,28)
  box(tur,trim,(s*.42,2.15,-1.68),(.05,.36,.63),.025)
 boom=joint('Work_Boom',base,tur)
 box(boom,accent,(0,2.87,.05),(.40,.34,3.32),.047)
 box(boom,trim,(0,2.87,1.72),(.32,.27,.11),.03)
 for s in [-1,1]:
  box(boom,accent,(s*.22,2.70,-.84),(.13,.25,.23),.03)
  cyl(boom,steel,(s*.255,2.70,-.84),.07,.15,0,24)
 ext=joint('Work_Extension',(0,2.87,1.62),boom)
 box(ext,steel,(0,2.87,1.31),(.27,.22,2.15),.025)
 tip=joint('Work_Tip',(0,2.87,2.36),ext)
 box(tip,accent,(0,2.87,2.53),(.33,.31,.36),.035)
 for s in [-1,1]:cyl(tip,graphite,(s*.12,2.87,2.66),.12,.071,0,24)
 cable=joint('Work_Cable',(0,2.75,2.67),tip)
 tube(cable,steel,[(0,2.75,2.67),(0,2.27,2.67)],.018,10)
 hook=joint('Work_Hook',(0,2.27,2.67),cable)
 cyl(hook,graphite,(0,2.21,2.67),.076,.12)
 tube(hook,accent,[(0,2.16,2.67),(.055,2.06,2.67),(.12,2.08,2.67),(.145,2.17,2.67)],.035,12)
 # dual hydraulic cylinders anchored physically to the turret and boom.
 for s,k in [(1,'L'),(-1,'R')]:
  r=joint('Work_Ram_'+k,(s*.255,1.98,-1.34),tur)
  cyl(r,graphite,(s*.255,2.20,-1.34),.075,.44)
  rod=joint('Work_Rod_'+k,(s*.255,2.42,-1.34),r)
  cyl(rod,steel,(s*.255,2.64,-1.34),.046,.44)
elif kind==1:
 # Two side rails of mast clear the cabin and slide upward. Spreader grabs a real corrugated box.
 for s in [-1,1]:
  box(root,trim,(s*.91,2.02,front+.04),(.22,2.35,.24),.05)
  box(root,steel,(s*.91,2.02,front+.175),(.095,2.20,.06),.015)
  tube(root,black,[(s*.86,.92,front-.22),(s*.86,1.22,front+.19),(s*.86,3.04,front+.19)],.037,12)
  box(root,graphite,(s*.91,.72,front-.21),(.28,.28,.62),.041)
  for y in [1.01,2.94]:cyl(root,graphite,(s*.91,y,front+.21),.10,.09,0,24)
 carriage=joint('Work_Carriage',(0,1.15,front+.23))
 box(carriage,accent,(0,1.15,front+.23),(1.97,.24,.22),.035)
 for s in [-1,1]:
  box(carriage,graphite,(s*.88,1.15,front+.26),(.21,.41,.25),.04)
 reach=joint('Work_Reach',(0,1.15,front+.47),carriage)
 for s in [-1,1]:box(reach,steel,(s*.72,1.15,front+.80),(.17,.16,.97),.022)
 grab=joint('Work_Spreader',(0,1.15,front+1.23),reach)
 box(grab,accent,(0,1.15,front+1.23),(1.91,.16,.91),.035)
 for s in [-1,1]:
  for j in [-1,1]:
   box(grab,graphite,(s*.84,1.07,front+1.23+j*.36),(.15,.16,.15),.024)
 cargo=joint('Work_Container',(0,.52,front+1.52))
 box(cargo,accent,(0,.54,front+1.52),(1.78,1.02,.92),.04)
 for s in [-1,1]:
  for i in range(10):box(cargo,graphite,((i-4.5)*.167,.54,front+1.52+s*.464),(.045,.83,.025),.008)
  for x in [-.86,.86]:
   box(cargo,graphite,(x,.54,front+1.52+s*.44),(.07,1.04,.09),.012)
 for y in [.055,1.025]:box(cargo,trim,(0,y,front+1.52),(1.81,.06,.97),.012)
else:
 # Civilian rescue arm: replaces debris during activity; no weapons.
 supports()
 turret=joint('Work_Turret',(0,1.72,-.55))
 cyl(root,graphite,(0,1.78,-2.55),.50,.24,1,40)
 cyl(turret,accent,(0,1.83,-.55),.48,.20,1,40)
 box(turret,paint,(0,2.05,-.55),(.50,.45,.55),.075)
 arm=joint('Work_Boom',(0,2.28,-.55),turret)
 box(arm,accent,(0,2.28,-1.19),(.30,.28,1.30),.041)
 for s in [-1,1]:cyl(arm,steel,(s*.164,2.28,-1.80),.13,.052,0,24)
 fore=joint('Work_Elbow',(0,2.28,-1.80),arm)
 box(fore,paint,(0,2.28,-2.66),(.24,.23,1.74),.034)
 claw=joint('Work_Claw',(0,2.28,-2.80),fore)
 cyl(claw,graphite,(0,2.28,-2.84),.14,.18,2,24)
 for s,k in [(1,'L'),(-1,'R')]:
  jaw=joint('Work_Jaw_'+k,(s*.14,2.28,-2.91),claw)
  tube(jaw,accent,[(s*.14,2.28,-2.91),(s*.25,2.28,-3.11),(s*.14,2.28,-3.28)],.055,12)
  box(jaw,steel,(s*.125,2.28,-3.27),(.10,.12,.09),.027)
 # Rear turntable mounts to the reinforced locker deck. In transport
 # the arm folds forward above the cab, then rotates behind clear of the locker.
 turret.location += xyz((0,.265,-2.0));turret.rotation_euler.z=pi
 claw.location += xyz((0,0,-.74))
 arm.rotation_euler.x=.20
 # A rescue bundle on a work area, carried up and aside then replaced.
 debris=joint('Work_RescueLoad',(0,.24,-3.80))
 box(debris,graphite,(0,.24,-3.8),(.55,.48,.45),.05)
 for x in [-.21,.21]:box(debris,orange,(x,.24,-3.8),(.04,.50,.48),.012)
# Individual work-body silhouette and recessed vent/locker panels; no tyre intersection.
for s in [-1,1]:
 if kind==0:
  box(root,paint,(s*.82,1.29,-.45),(.19,.62,1.25),.049)
  for z in [-.84,-.63,-.42,-.21,.0]:box(root,trim,(s*.927,1.28,z),(.028,.32,.11),.014)
 elif kind==1:
  box(root,paint,(s*.72,1.27,-1.23),(.39,.66,1.18),.075)
  box(root,trim,(s*.931,1.27,-1.23),(.03,.46,.91),.02)
  for z in [-1.58,-1.43,-1.28,-1.13,-.98]:box(root,graphite,(s*.954,1.29,z),(.016,.33,.06),.007)
 else:
  box(root,paint,(s*.74,1.26,-.98),(.32,.68,1.50),.06)
  box(root,ivory,(s*.91,1.41,-.98),(.028,.11,1.18),.015)
  for z in [-1.34,-.65]:
   box(root,graphite,(s*.925,1.22,z),(.043,.10,.26),.023)
  box(root,trim,(s*.80,1.67,-1.08),(.20,.12,1.23),.032)
  for i in range(3):box(root,amber,(s*.876,1.74,-1.41+i*.31),(.045,.018,.13),.008)
# beacon mounting zones on cab roof (clear equipment).
for s in [-1,1]:
 cx=(s*.64*.65-.28 if kind==1 else s*.64)
 box(root,trim,(cx,roofY+.025,cabR+.20),(.15,.05,.22),.02)
 cyl(root,amber,(cx,roofY+.09,cabR+.20),.075,.115,1,24)
# Park optional demo meshes inside the chassis envelope before runtime hides them.
# Their geometry and local axes are unchanged; controller places them in the work area.
if kind==1:
 cargo.location += xyz((0,.93,-front-1.52+A-.47))
if kind==2:
 debris.location += xyz((0,.98,3.8+A-.42))
finish(ID,inst)
