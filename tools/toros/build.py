"""Toros 4×4. Coordinates in metres, +Z forward, Y up. Run in factory Blender."""
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from vehicle_geometry import *

paint = material('garage_paint_Toros','ff681a',.26,.28)
navy = material('Oilskin','213340',.27,.33)
chalk = material('Arctic','eee9d9',.23,.29)
ocean = material('Marine','275d70',.25,.25)
body = joint('Toros')
cab = joint('Cabin')
frame = joint('Service_Underbody')
tail = joint('Service_Door_REAR',(.751,1.95,-1.993),deg=-104)
hood = joint('Service_Hood',(0,1.986,1.216),deg=-67)
bench = joint('Service_RearSeat',(0,1.76,-.81))
sides = [(-1,'R'),(1,'L')]

# Low-pressure carcass. Swept hollow-centre paddles wrap around both shoulders.
def balloon(k,s,z):
    pos = (s*1.03,.79,z)
    wheel = joint('Wheel_'+k,pos)
    def turn(m,profile):
        lathe(wheel,m,pos,[(s*a,r) for a,r in profile],0,64)
    def disc(m,a,r,d,n=36):
        cyl(wheel,m,V(pos)+V((a*s,0,0)),r,d,0,n)
    def at(a,r,t):
        return V(pos)+V((s*a,r*cos(t),r*sin(t)))
    half = [(.284,.28),(.352,.302),(.4,.364),(.419,.45),(.414,.559),
            (.383,.632),(.322,.695),(.238,.723),(.116,.734),(0,.735)]
    turn(rubber,half+[(-a,r) for a,r in reversed(half[:-1])])
    for i in range(24):
        t = i*tau/24
        for sign in (-1,1):
            rows = []
            for a,r,skew,h in [(.008,.722,.079,.068),(.095,.72,.066,.069),
                                (.262,.698,-.022,.069),(.345,.65,-.049,.064),
                                (.4,.558,-.062,.051),(.423,.493,-.06,.023)]:
                # The last section turns onto the sidewall.
                f = max(0,(a-.26)/.163)
                rows.append([at(sign*(a+u*f),r+u*(1-f*.78),t+skew+w)
                             for u,w in [(0,-.061),(h,-.043),(h,.041),(0,.059)]])
            loft(wheel,lug,rows,.006)
        box(wheel,lug,at(.415,.43,t),(.019,.079,.034),.006,(t,0,0))
    for a,r in [(.393,.349),(.411,.389),(.419,.471),(.421,.487)]:
        turn(lug,[(a-.01,r-.009),(a+.004,r-.005),(a+.004,r+.005),(a-.01,r+.009)])
    turn(trim,[(-.33,.24),(-.33,.307),(.35,.307),(.372,.273),(.33,.24)])
    turn(orange,[(.348,.257),(.352,.307),(.38,.319),(.395,.31),(.395,.26)])
    turn(alloy,[(.386,.31),(.396,.31),(.396,.318),(.38,.318)])
    disc(black,.21,.25,.03)
    disc(graphite,.238,.222,.034)
    disc(trim,.287,.147,.106)
    disc(steel,.349,.12,.028)
    disc(navy,.378,.087,.049,12)
    disc(orange,.407,.05,.016,12)
    for i in range(16):
        t = i*tau/16
        cyl(wheel,black,at(.395,.286,t),.018,.012,0,12)
        cyl(wheel,alloy,at(.405,.286,t),.011,.016,0,6)
        if i%2: continue
        box(wheel,graphite,at(.323,.203,t),(.057,.158,.073),.014,(t,0,s*.23))
        cyl(wheel,black,at(.365,.104,t),.013,.018,0,6)
        cyl(wheel,steel,at(.264,.187,t+.196),.014,.016,0,8)

# Tapered hull with a ribbed skid plate, portal drives and four struts.
side(frame,navy,1,[(-1.93,1.65),(1.99,1.65),(1.94,1.05),(1.55,.59),
                   (-1.54,.59),(-1.92,.98)],.49,.98,.055)
box(frame,graphite,(0,.58,0),(.93,.083,3.04),.035)
for x in range(-2,3):
    box(frame,trim,(x*.164,.532,0),(.078,.042,2.77),.018)
for end,z in [('F',1.104),('R',-1.104)]:
    cyl(frame,graphite,(0,.79,z),.096,1.67,0)
    for s,lr in sides:
        k = end+lr
        balloon(k,s,z)
        arm = joint('Service_Suspension_'+k,(s*.5,.79,z))
        for dz in (-.26,.26):
            tube(arm,steel,[(s*.438,.651,z+dz),(s*.591,.76,z)],.037)
            cyl(arm,trim,(s*.5,.666,z+dz),.062,.09,0)
        cyl(arm,graphite,(s*.549,.79,z),.147,.113,0)
        for i in range(8):
            cyl(arm,alloy,(s*.611,.79+.121*cos(i*tau/8),z+.121*sin(i*tau/8)),.014,.018,0,6)
        anchor = (s*.537,1.16,z)
        damper = joint('Service_Shock_'+k,anchor,arm)
        coil = joint('Service_Spring_'+k,anchor,arm)
        for y,r,h,m in [(1.031,.04,.371,shock),(1.335,.023,.34,steel),(.92,.076,.04,trim),(1.443,.076,.04,trim)]:
            cyl(damper,m,(s*.537,y,z),r,h)
        tube(coil,spring,[(s*.537+.059*cos(i*tau/15),.934+.493*i/105,z+.059*sin(i*tau/15))
                          for i in range(106)],.011,8)
        box(frame,black,(s*.437,.559,z*.226),(.201,.12,.207),.016)
        joint('Service_Jack_'+k,(s*.437,.499,z*.226))
        box(frame,trim,(s*.488,1.495,z),(.23,.105,.296),.021)

# Catwalk, climbing rungs, press-formed sponsons and cabin floor.
box(body,trim,(0,1.635,.01),(2.28,.092,3.95),.038)
box(cab,carpet,(0,1.685,-.39),(2.059,.041,3.092),.016)
for s,lr in sides:
    for y in (.63,.93,1.23,1.53):
        box(frame,graphite,(s*.946,y,0),(.88,.054,.435),.016)
        for j in range(5):
            box(frame,black,(s*(1.025+j*.071),y+.029,0),(.027,.012,.39),.004)
    for z in (-.188,.188):
        tube(frame,trim,[(s*.444,.627,z),(s*1.333,.627,z),(s*1.333,1.625,z)],.031)
    for direction in (-1,1):
        outline = [(direction*z,y) for z,y in [(.24,1.598),(1.85,1.598),(1.996,1.654),
                                                (1.944,1.735),(.31,1.735),(.205,1.69)]]
        side(body,navy,s,outline,1.363,.45,.024)
        box(body,paint,(s*1.357,1.69,direction*1.084),(.035,.051,1.665),.013)
        for i in range(6):
            box(body,trim,(s*1.221,1.74,direction*(.435+i*.238)),(.209,.018,.08),.006)
        for z in (.38,1.8):
            cyl(body,steel,(s*1.376,1.69,direction*z),.015,.009,0,8)
    box(body,trim,(s*1.052,1.704,-.353),(.097,.104,3.176),.02)
    box(body,paint,(s*1.044,1.923,-1.116),(.103,.415,1.688),.025)
    box(body,navy,(s*1.04,2.163,-1.125),(.108,.105,1.68),.018)
    # Rear quarter glass and tall vented equipment lockers.
    box(body,glass,(s*1.047,2.497,-.814),(.024,.544,.942),.011)
    box(body,navy,(s*1.043,2.781,-.814),(.096,.071,1.046),.014)
    for z,w in [(-.299,.097),(-1.338,.12),(-.966,.028)]:
        box(body,navy,(s*1.046,2.493,z),(.093,.637,w),min(.023,w*.4))
    box(body,paint,(s*1.039,2.49,-1.672),(.114,.768,.586),.026)
    box(body,trim,(s*1.101,2.53,-1.675),(.035,.455,.393),.017)
    for j in range(7):
        box(body,graphite,(s*1.127,2.349+j*.059,-1.675),(.039,.032,.323),.008,(0,0,s*.39))
    # Three-colour mountain inlay at the lower belt line.
    for m,z,h,w in [(navy,-1.49,.292,.453),(chalk,-1.17,.239,.36),(ocean,-1.02,.16,.275)]:
        side(body,m,s,[(z-w,1.779),(z,1.779+h),(z+w,1.779)],1.099+(h<.28)*.003+(h<.2)*.003,.003)
    for z in (-.405,-.494,-.583):
        box(body,chalk,(s*1.099,1.868,z),(.007,.155,.041),0,(-.45,0,0))

    # Full-height cab door. Glazing sits between the rails, including the sloped A pillar.
    front = joint('Service_Door_F'+lr,(s*1.104,1.96,1.207),deg=-72*s)
    box(front,paint,(s*1.049,1.941,.472),(.102,.366,1.431),.024)
    box(front,navy,(s*1.05,2.156,.472),(.104,.086,1.427),.013)
    box(front,navy,(s*1.05,2.492,-.194),(.098,.646,.094),.015)
    side(front,glass,s,[(-.158,2.183),(1.095,2.183),(.792,2.805),(-.158,2.805)],1.067,.023,.007)
    for z in (.19,.223):
        box(front,trim,(s*1.058,2.478,z),(.047,.583,.016),.005)
    side(front,navy,s,[(1.063,2.171),(1.185,2.116),(.872,2.836),(.757,2.836)],1.104,.108,.014)
    box(front,navy,(s*1.048,2.799,.301),(.101,.064,1.079),.016)
    box(front,trim,(s*1.102,2.022,-.043),(.043,.092,.218),.018)
    box(front,steel,(s*1.131,2.044,-.043),(.033,.026,.173),.009)
    box(front,navy,(s*1.106,1.808,.472),(.015,.061,1.377),.005)
    box(front,trim,(s*.993,1.959,.442),(.057,.265,1.173),.024)
    box(front,leather,(s*.944,1.948,.366),(.089,.068,.546),.023)
    for y in (1.836,2.063):
        box(front,graphite,(s*1.107,y,1.124),(.045,.065,.158),.01)
        cyl(front,black,(s*1.133,y,1.198),.026,.111)
        cyl(front,alloy,(s*1.135,y,1.08),.012,.013,0,6)
    # Narrow handles tied to the window frame on the inside.
    tube(front,graphite,[(s*1.012,2.238,1.084),(s*.945,2.262,1.07),
                          (s*.945,2.552,.942),(s*1.014,2.576,.927)],.016)
    # Dual strut mirrors and grab bars.
    for y in (2.221,2.397):
        tube(front,trim,[(s*1.057,y,1.014),(s*1.324,y,1.049),(s*1.386,2.342,.956)],.018)
    box(front,navy,(s*1.389,2.379,.946),(.204,.304,.094),.045)
    box(front,mirror,(s*1.389,2.379,.898),(.171,.269,.017),.008)
    tube(body,trim,[(s*1.081,1.905,-.301),(s*1.208,1.935,-.301),
                    (s*1.208,2.331,-.301),(s*1.081,2.361,-.301)],.024)

# Split windscreen, pantograph blades and overhanging sun visor.
box(body,navy,(0,2.045,1.222),(2.163,.165,.141),.029)
for s,_ in sides:
    box(body,glass,(s*.506,2.452,1.089),(.968,.791,.028),.012,(-.421,0,0))
    box(body,navy,(s*1.011,2.457,1.09),(.084,.848,.112),.018,(-.421,0,0))
    box(body,black,(s*.533,2.237,1.222),(.778,.031,.034),.009,(-.42,0,-s*.102))
    tube(body,trim,[(s*.205,2.088,1.301),(s*.356,2.147,1.271),(s*.585,2.237,1.23)],.014)
    cyl(body,graphite,(s*.205,2.088,1.301),.033,.042,2)
box(body,navy,(0,2.455,1.089),(.061,.825,.088),.014,(-.421,0,0))
box(body,navy,(0,2.839,-.503),(2.23,.092,2.958),.041)
box(body,chalk,(0,2.909,-.461),(2.259,.109,3.073),.048)
for x in range(-3,4):
    box(body,chalk,(x*.203,2.965,-.475),(.064,.021,2.651),.009)
for s,_ in sides:
    for z in (-1.691,.731,-.48):
        box(body,trim,(s*.911,2.988,z),(.089,.087,.148),.017)
    tube(body,graphite,[(s*.911,2.94,-1.815),(s*.911,3.048,-1.681),
                         (s*.911,3.048,.73),(s*.911,2.94,.864)],.026,12)
    for z in (-1.916,.914):
        box(body,navy,(s*1.116,2.891,z),(.042,.065,.148),.015)
        box(body,red if z<0 else amber,(s*1.142,2.891,z),(.017,.042,.118),.008)
    for j in range(3):
        x = s*(.692+j*.149)
        box(body,navy,(x,2.899,1.071),(.118,.069,.042),.018)
        box(body,amber,(x,2.899,1.095),(.094,.047,.021),.01)

# Nose. Short bonnet between outboard lamp pods, slotted heat exchangers beneath.
box(body,navy,(0,1.712,1.956),(2.128,.316,.145),.032)
box(body,paint,(0,1.911,1.971),(2.097,.099,.108),.023)
for s,_ in sides:
    box(body,paint,(s*.847,1.847,1.572),(.487,.276,.744),.036)
    box(body,navy,(s*.816,1.766,2.036),(.514,.244,.079),.037)
    for j in range(2):
        x = s*(.711+.208*j)
        cyl(body,black,(x,1.764,2.084),.1,.048,2,32)
        ring(body,alloy,(x,1.764,2.11),.089,.01,.025)
        ring(body,led,(x,1.764,2.13),.077,.014,.017)
        cyl(body,lens,(x,1.764,2.124),.061,.026,2,32)
        cyl(body,mirror,(x,1.764,2.139),.031,.006,2,24)
    box(body,amber,(s*1.059,1.768,2.037),(.044,.161,.072),.02)
    box(body,trim,(s*.913,1.993,1.575),(.185,.027,.461),.012)
    for j in range(6):
        box(body,graphite,(s*.913,2.013,1.399+j*.067),(.16,.026,.034),.007)
    tube(body,trim,[(s*.695,1.96,1.783),(s*.695,2.048,1.733),
                    (s*.695,2.048,1.445),(s*.695,1.96,1.395)],.017)
box(body,void,(0,1.735,2.044),(1.055,.231,.05),.022)
for i in range(-10,11):
    box(body,graphite,(i*.046,1.74,2.076),(.017,.19,.031),.005)
# Snow peak badge.
for s,_ in sides:
    tube(body,chalk,[(s*.143,1.695,2.106),(s*.055,1.817,2.106),(-s*.041,1.695,2.106)],.016,8)
box(hood,paint,(0,1.976,1.599),(1.187,.076,.731),.027)
box(hood,navy,(0,1.937,1.599),(1.104,.008,.644),.015)
for s,_ in sides:
    box(hood,paint,(s*.46,2.015,1.601),(.067,.029,.551),.014)
    box(hood,trim,(s*.45,2.035,1.292),(.115,.046,.128),.012)
    cyl(hood,graphite,(s*.45,2.04,1.249),.027,.147,0)
box(frame,trim,(0,1.255,1.983),(1.082,.583,.182),.04)
box(frame,void,(0,1.369,2.082),(.921,.293,.036),.015)
for i in range(5):
    box(frame,graphite,(0,1.256+i*.056,2.107),(.904,.021,.044),.006)
box(frame,navy,(0,1.031,2.055),(1.161,.17,.265),.04)
box(frame,alloy,(0,1.047,2.192),(.463,.123,.051),.021)
box(frame,void,(0,1.047,2.221),(.359,.058,.027),.013)
for s,_ in sides:
    ring(frame,orange,(s*.421,.951,2.172),.087,.027,.061)
    box(frame,graphite,(s*.421,1.031,2.179),(.083,.068,.105),.013)
    cyl(frame,steel,(s*.421,1.031,2.234),.017,.012,2,6)
box(frame,graphite,(0,.807,1.777),(.963,.067,.622),.026,(-.83,0,0))
for i in range(-3,4):
    box(frame,black,(i*.118,.788,1.816),(.037,.022,.283),.008,(-.83,0,0))

# Stern. Narrow equipment bays flank a clear central hatch.
for s,_ in sides:
    box(body,paint,(s*.924,2.25,-1.916),(.334,1.117,.132),.026)
    box(body,navy,(s*.92,2.236,-1.991),(.212,.872,.051),.021)
    for i,m in enumerate([ruby,led,amber,red]):
        y=1.986+.163*i
        cyl(body,black,(s*.92,y,-2.029),.08,.043,2,24)
        cyl(body,m,(s*.92,y,-2.059),.062,.026,2,24)
        ring(body,m,(s*.92,y,-2.073),.049,.009,.01,2,24)
    for y in (1.865,2.598):
        cyl(body,steel,(s*.92,y,-2.02),.013,.014,2,6)
box(tail,paint,(0,1.956,-1.93),(1.492,.462,.094),.025)
box(tail,glass,(0,2.474,-1.947),(1.391,.528,.027),.012)
for x in (-.699,.699):
    box(tail,navy,(x,2.49,-1.939),(.099,.586,.083),.021)
for y in (2.19,2.743):
    box(tail,navy,(0,y,-1.94),(1.488,.079,.081),.017)
box(tail,navy,(-.564,2.042,-1.992),(.204,.076,.055),.016)
box(tail,steel,(-.564,2.056,-2.023),(.161,.031,.022),.009)
for y in (1.84,2.157,2.731):
    box(tail,graphite,(.682,y,-1.989),(.163,.054,.041),.009)
    cyl(tail,black,(.752,y,-1.999),.024,.089)
    cyl(tail,alloy,(.639,y,-2.014),.012,.012,2,6)
box(body,ruby,(0,2.828,-1.994),(.532,.042,.034),.012)
for x in (-.359,.359):
    tube(frame,graphite,[(x,1.62,-1.835),(x,1.583,-2.115),(x,.66,-2.115),
                         (x,.663,-1.538)],.029)
for y in (.675,.977,1.279,1.581):
    box(frame,trim,(0,y,-2.113),(.791,.059,.174),.017)
    for j in range(3):
        box(frame,steel,(0,y+.031,-2.063-j*.053),(.707,.011,.017),.004)
# Cut-metal TOROS lettering, on the moving tailgate.
glyphs = {'T':[[(-1,1),(1,1)],[(0,1),(0,-1)]],
          'O':[[(-1,-1),(-1,1),(1,1),(1,-1),(-1,-1)]],
          'R':[[(-1,-1),(-1,1),(1,1),(1,0),(-1,0)],[(0,0),(1,-1)]],
          'S':[[(1,1),(-1,1),(-1,0),(1,0),(1,-1),(-1,-1)]]}
for j,c in enumerate('TOROS'):
    for path in glyphs[c]:
        for (u,v),(a,b) in zip(path,path[1:]):
            x,y = (2-j)*.145-(u+a)*.024,1.963+(v+b)*.032
            dx,dy = (u-a)*.048,(b-v)*.064
            box(tail,navy,(x,y,-1.986),(math.hypot(dx,dy)+.019,.022,.021),.004,(0,0,math.atan2(dy,dx)))

# Four seats, folding backrest, driver's instruments and radios.
for j in range(-6,7):
    box(cab,trim,(j*.105,1.71,-1.385),(.036,.012,.937),.004)
for s,_ in sides:
    for row in (0,1):
        x,z = s*.482,.494 if not row else -.561
        back = bench if row else cab
        box(cab,navy,(x,1.766,z),(.536,.123,.458),.04)
        box(cab,leather,(x,1.849,z),(.55,.093,.463),.041)
        box(back,navy,(x,2.088,z-.275),(.547,.551,.128),.05,(-.119,0,0))
        box(back,cognac,(x,2.086,z-.206),(.374,.454,.059),.026,(-.119,0,0))
        for j in range(5):
            box(back,leather,(x,1.95+j*.071,z-.161-j*.008),(.337,.013,.011),.004)
        for sign in (-1,1):
            box(back,leather,(x+sign*.223,2.078,z-.206),(.105,.501,.137),.049,(-.119,0,0))
            cyl(back,steel,(x+sign*.077,2.404,z-.309),.011,.133)
        box(back,navy,(x,2.466,z-.323),(.303,.186,.126),.046)
        box(back,cognac,(x,2.464,z-.271),(.245,.144,.051),.021)
        box(cab,ruby,(x-s*.288,1.863,z-.092),(.046,.089,.059),.013)
    box(cab,navy,(s*.891,1.849,-1.361),(.242,.285,.941),.031)
    box(cab,graphite,(s*.891,1.993,-1.361),(.254,.031,.949),.012)
box(cab,navy,(0,1.933,1.127),(2.047,.486,.142),.038)
box(cab,trim,(0,2.112,1.035),(1.942,.192,.301),.041)
box(cab,black,(0,2.114,.889),(.474,.24,.055),.021)
box(cab,screen,(0,2.114,.856),(.418,.189,.016),.007)
for j in range(7):
    box(cab,cyan if j!=4 else amber,(-.161+j*.052,2.113,.845),(.03,.051+j*.01,.011))
for x in (.384,.554,-.718,-.535):
    cyl(cab,black,(x,2.119,.875),.077,.059,2)
    ring(cab,steel,(x,2.119,.846),.074,.008,.021)
    box(cab,orange,(x,2.138,.836),(.008,.047,.013),0,(0,0,x*2))
tube(cab,graphite,[(.465,2.048,.948),(.465,2.113,.719)],.044)
tube(cab,black,[(.465+.178*cos(t*tau/44),2.113+.169*sin(t*tau/44),.719+.052*sin(t*tau/44))
                for t in range(44)],.02,12,True)
for t in (0,pi,pi*1.5):
    tube(cab,graphite,[(.465,2.113,.719),(.465+.164*cos(t),2.113+.153*sin(t),.719+.047*sin(t))],.023)
box(cab,navy,(.465,2.113,.705),(.13,.116,.061),.026)
box(cab,trim,(0,1.857,.519),(.284,.284,.947),.034)
for x in (-.069,.069):
    cyl(cab,steel,(x,2.044,.611),.014,.133)
    box(cab,orange,(x,2.117,.611),(.061,.069,.056),.022)
    ring(cab,graphite,(x,2,.283),.056,.012,.021,1,24)

# Coaming, compact diesel and accessible service reservoirs.
motor = joint('Engine')
box(motor,trim,(0,1.717,1.571),(1.219,.08,.729),.02)
box(motor,graphite,(0,1.81,1.569),(.389,.156,.559),.029)
box(motor,black,(0,1.893,1.577),(.301,.048,.476),.022)
for j in range(4):
    z = 1.378+j*.122
    box(motor,alloy,(0,1.919,z),(.122,.012,.039),.005)
    for s,_ in sides:
        tube(motor,steel,[(s*.129,1.87,z),(s*.225,1.87,z),(s*.252,1.832,z),(s*.252,1.761,z)],.026)
for s,_ in sides:
    tube(motor,black,[(s*.249,1.79,1.312),(s*.317,1.858,1.334),(s*.317,1.858,1.812),
                      (s*.243,1.796,1.852)],.023)
    for j in range(7):
        cyl(motor,graphite,(s*.317,1.858,1.413+j*.041),.029,.015,2)
cell = joint('Service_Battery',(-.459,1.811,1.718))
box(cell,battery,(-.459,1.81,1.718),(.194,.134,.287),.014)
box(cell,black,(-.459,1.881,1.718),(.206,.028,.303),.009)
box(cell,chalk,(-.459,1.896,1.738),(.126,.006,.087))
box(cell,blue,(-.459,1.901,1.755),(.109,.006,.026))
for s,_ in sides:
    cyl(cell,ruby if s==1 else steel,(-.459+s*.064,1.9,1.617),.017,.026)
    tube(motor,black,[(-.459+s*.064,1.903,1.617),(-.459+s*.085,1.869,1.557),(-.41,1.799,1.526)],.008)
for name,x,z,m in [('Coolant',-.454,1.411,green),('Oil',.102,1.763,yellow),
                   ('Washer',.456,1.733,blue),('Brake',.448,1.417,amber)]:
    if name!='Oil':
        box(motor,bottle,(x,1.815,z),(.186,.134,.216),.024)
        cyl(motor,m,(x,1.854,z),.094,.013)
    cyl(motor,trim,(x,1.889,z),.043,.031)
    cap = joint('Service_'+name+'Cap',(x,1.913,z))
    cyl(cap,m,(x,1.913,z),.054,.031,1,24)
    for i in range(12):
        t = i*tau/12
        cyl(cap,m,(x+.053*cos(t),1.913,z+.053*sin(t)),.006,.028,1,6)
    box(cap,black,(x,1.931,z),(.059,.007,.012),.003)
finish('toros-4x4')
