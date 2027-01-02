"""B: installed front module; N: bumper dolly. All dimensions in mm.
For game design only. In B, Z=0 is the winch mounting surface.
The winch envelope/bases use WARN 103253 as a dimensional reference.
All other vehicle interface geometry is a provisional design."""
from kit import *
import cadquery as cq

def _cad(s, color):
    if isinstance(s,cq.Workplane): s=s.val()
    assert s.isValid(), "invalid CAD geometry"
    v,f=s.tessellate(.22, .29)
    # Weld the shared vertices of separately triangulated BRep faces.
    uniq,idx=np.unique(np.round([p.toTuple() for p in v],6),axis=0,return_inverse=True)
    tf=idx[np.asarray(f)]
    mesh(uniq,tf[(tf[:,0]!=tf[:,1])&(tf[:,1]!=tf[:,2])&(tf[:,2]!=tf[:,0])],color)

def _bore(a,b,r):
    a,b=np.array(a),np.array(b)
    return cq.Solid.makeCylinder(r,float(np.linalg.norm(b-a)),tuple(a),tuple(b-a))

def _slot(x,z,length,width,depth=-220,angle=0):
    return cq.Workplane("XZ",origin=(x,depth,z)).slot2D(length,width,angle).extrude(-75).val()

def _fast(a,b,r):
    a=np.array(a,dtype=float); b=np.array(b,dtype=float); d=b-a; d=d/np.linalg.norm(d)
    cyl(a,a+2*d,1.30*r,'silver',24)
    cyl(a+2*d,b,r,'steel',6)
    cyl(b,b+0.6*d,r*0.49,'dark',6)

def _shell():
    part("B01","Оболочка силового бампера","Ширина 1840 мм. Профиль крыльев и монтажные отверстия требуют примерки к кузову.")
    # Each rib defines the section of a folded, open-back steel shell.
    def rib(x,y,lo,hi,rear_y):
        p=[(rear_y,lo-47),(y+59,lo-47),(y,lo),(y,hi),(y+31,hi+22),(y+55,hi+22),
           (y+55,hi+17),(y+33,hi+17),(y+5,hi-2),(y+5,lo+2),(y+61,lo-42),(rear_y,lo-42)]
        return cq.Wire.makePolygon([(x,a,b) for a,b in p],close=True)
    rs=[(450,-170,-16,145,98),(520,-149,-11,173,110),(840,-72,52,191,163),(920,5,68,194,225)]
    shell=cq.Solid.makeLoft([rib(-x,*p) for x,*p in rs[::-1]]+[rib(*s) for s in rs],ruled=True)
    cutters=[_slot(0,43,222,48)]
    for s in (1,-1):
        for x,z,r in [(127,43,6.6),(413,119,8.0)]:
            cutters.append(_bore((s*x,-181,z),(s*x,-153,z),r))
        for x in (216,274):
            cutters.append(_slot(s*x,86,80,22,angle=90+30*s))
        cutters.append(cq.Workplane().box(34,30,58).translate((s*365,-168,30)).val())
        loc,dirn=_light_point(s)
        cutters.append(_bore(loc-dirn*22,loc+dirn*21,64))
    shell=shell.cut(*cutters)
    _cad(shell,'dark')
    for s in (-1,1):
        # End returns and boxed-in side profile, welded at the fold.
        poly([(10,70),(10,192),(38,211),(225,211),(225,26),(66,26)],min(s*915,s*920),max(s*915,s*920),'dark','X')
        _fast((s*413,-170,119),(s*413,-181,119),12)
        # rear struts on bumper's inner face, aligned with the frame receiver
        poly([(-165,103),(114,103),(114,135),(-165,135)],s*413-16,s*413+16,'coal','X')
        for x in [220,280,340]:
            box((s*x,-15,-54),(20,147,4),'coal',1)
        # The cheek plate ties the shackle lug into the lower return.
        poly([(-135,-31),(-101,-58),(93,-58),(93,7),(-135,7)],s*365-5,s*365+5,'dark','X')

def _light_point(s):
    k=77/320
    return np.array([s*645.,-149+125*k,102.]),np.array([s*k,-1,0])/math.sqrt(1+k*k)

def _lamps():
    for s,n,name in [(-1,2,"правая"),(1,3,"левая")]:
        p,d=_light_point(s)
        part("B%02d"%n,"Противотуманная фара • "+name,"Оптическая ось следует наклону внешней панели. Посадка Ø128 мм.",pivot=tuple(p.tolist()),axis='Z')
        def P(a): return tuple(p+d*a)
        cyl(P(-66),P(-8),59,'coal',48)
        cone(P(-84),P(-66),32,56,'dark',48)
        cyl(P(-100),P(-84),20,'black',32)
        ring(P(-10),P(0),63,51,'black',48)
        ring(P(0),P(7),69,56,'rubber',64)
        ring(P(-4),P(5),56,49,'silver',64)
        cyl(P(-8),P(1),49,'glass',64)
        ring(P(1),P(3),46,44,'steel',48)
        cyl(P(1),P(3),19,'silver',32)
        cyl(P(3),P(6),12,'paper',24)
        normal=np.array([-d[1],d[0],0])
        for h in (-1,1):
            for a in range(-2,3):
                x=h*31
                z=10*a
                center=np.array(P(1.1))+normal*x+np.array((0,0,z))
                cyl(center-6*normal,center+6*normal,1,'silver',6)
        for t in (0,pi/2,pi,pi*1.5):
            k=normal*52*cos(t)+np.array([0,0,52*sin(t)])
            cyl(np.array(P(-67))+k,np.array(P(-59))+k,4,'steel',6)

def _tray():
    part("B04","Площадка лебёдки","Верхняя плоскость Z = 0. Сетка отверстий 254 × 114,3 мм по WARN 103253. Интеграция условная.")
    tray=cq.Workplane('XY').box(700,218,10).translate((0,0,-5)).edges('|Z').fillet(8).val()
    cuts=[_bore((s*127,t*57.15,-15),(s*127,t*57.15,5),6.5) for s in (-1,1) for t in (-1,1)]
    for x in (-238,0,238):
        cuts.append(cq.Workplane('XY',origin=(x,0,-20)).slot2D(92,30).extrude(30).val())
    _cad(tray.cut(*cuts),'coal')
    for s in (-1,1):
        box((s*339,0,19),(11,209,38),'dark',2)
        box((s*339,0,39),(11,206,2),'yellow',.7)
        for y in (-83,83):
            _fast((s*344.5,y,19),(s*351.4,y,19),9)
    box((0,103,10),(657,12,20),'coal',1)
    box((0,-103,7),(657,12,14),'coal',1)
    part("B05","Стыковочные опоры кузова","Две условные опоры. Межосевое расстояние 826 мм уточнить на игровой машине.")
    for s in (-1,1):
        x=s*413
        block=cq.Workplane("XY").box(105,30,167).translate((x,129,72)).edges("|Y").fillet(10).val()
        cuts=[_bore((x,107,k),(x,146,k),9) for k in [23,119]]
        _cad(block.cut(*cuts),'dark')
        ring((x,144,72),(x,152,72),30,22,'steel')
        for z in (23,119): _fast((x,144,z),(x,160,z),14)
    part("B06","Крепёж лебёдки • четыре точки","Центры по X = ±127 мм, Y = ±57,15 мм. Крепёж для графического макета.")
    for s in (-1,1):
        for t in (-1,1):
            x=s*127; y=t*57.15
            cyl((x,y,-10),(x,y,19),5.5,'steel',24)
            _fast((x,y,-10),(x,y,-22),9.7)

def _rope_drum():
    part('B07','Барабан с намоткой','Ось X. Основа Ø63,5 × 228,6 мм по дюймовым значениям каталога WARN. Показан верхний слой.',(0,0,90),'X')
    cyl((-114.3,0,90),(114.3,0,90),31.75,'dark',64)
    for s in (-1,1):
        cyl((s*111,0,90),(s*114.3,0,90),74,'dark',64)
        cyl((s*114.3,0,90),(s*120,0,90),31,'steel',32)
    ring((-109,0,90),(109,0,90),58,31.75,'#21497A',64)
    # The outer visible layer is represented by profiled grooves, not a fully wound rope.
    profile=[(58.,-109.9)]
    for i in range(-11,12):
        c=i*9.525
        for t in range(7):
            a=pi*(t/6-.5)
            if t==0 and i!=-11: continue
            profile.append((61+4.7625*cos(a),c+4.7625*sin(a)))
    profile+=[(58.,109.9)]
    lathe((0,0,90),profile,'#336AA1','X',64)
    part('B08','Щёки с опорными лапами','Межосевое расстояние 254 мм. Верхняя стяжка служит основанием для блока управления.')
    for s in (-1,1):
        x=s*127
        leg=cq.Workplane().box(24,165.14,168).translate((x,0,84)).edges('|X').fillet(15).val()
        _cad(leg.cut(_bore((x-20,0,90),(x+20,0,90),32),*[_bore((x,t*57.15,-1),(x,t*57.15,25),6) for t in (1,-1)]),'dark')
        for t in (1,-1):
            for z in (26,147): _fast((x,t*82.57,z),(x,t*89.57,z),8)
    box((0,0,172),(278,108,8),'dark',2)
    for y in (-66,66): cyl((-115,y,154),(115,y,154),6,'steel',24)
    part('B09','Электромотор лебёдки','Кожух и контакты разработаны для игры. Вал направлен вдоль X.')
    cyl((-260,0,90),(-139,0,90),63,'dark',48)
    cyl((-266.7,0,90),(-259,0,90),55,'coal',48)
    for x in [-253,-158]:
        cyl((x-5,0,90),(x+5,0,90),66,'black',48)
    for t in range(6):
        a=t*pi/3
        y,z=46*cos(a),90+46*sin(a)
        cyl((-266.7,y,z),(-266,y,z),4,'steel',6)
    for i,y in enumerate((-21,21)):
        cyl((-205,y,146),(-205,y,162),9,'red' if i==0 else 'coal',24)
        cyl((-205,y,162),(-205,y,167),7,'steel',6)
    part('B10','Редуктор','Три ступени обозначены внешним профилем. Внутренние шестерни не моделируются.')
    cyl((139,0,90),(249,0,90),69,'dark',48)
    for x in (149,180,212,242):
        cyl((x-3,0,90),(x+3,0,90),71,'coal',48)
    cone((249,0,90),(260,0,90),68,52,'dark',48)
    cyl((260,0,90),(266.7,0,90),34,'coal',48)
    for t in range(8):
        a=t*pi/4
        y,z=44*cos(a),90+44*sin(a)
        cyl((258,y,z),(263,y,z),4.5,'silver',6)
    cyl((192,0,155),(192,0,170),13,'steel',24)
    part('B11','Рычаг свободной размотки','Поворот вокруг оси Z.',(192,0,170),'Z')
    cyl((192,0,170),(192,0,182),12,'silver',32)
    box((217,0,178),(54,17,11),'dark',4)
    cyl((239,0,177),(239,0,195),9,'orange',24)
    part('B12','Блок управления лебёдки','Верхняя отметка Z = 256,54 мм. Форма кожуха игровая.')
    box((0,0,214),(174,102,76),'coal',8)
    box((0,0,251.27),(178,106,10.54),'dark',4)
    box((0,-51,215),(152,5,54),'dark',2)
    for x in (-67,67):
        for z in (196,234): _fast((x,-53.5,z),(x,-57.5,z),3.7)
    for y in (-21,21):
        cyl((-94,y,215),(-86,y,215),9,'rubber',20)
    ring((85,0,214),(98,0,214),16,11,'steel')
    cyl((91,0,214),(96,0,214),10,'black')
    for z in (198,211,224):
        box((0,52,z),(128,4,5),'black',1.8)
    part('B13','Перемычки электромотора','Короткие силовые линии между блоком управления и мотором. Трасса до АКБ задаётся после примерки.')
    for y,col in ((-21,'red'),(21,'black')):
        tube([(-94,y,215),(-138,y,215),(-165,y,211),(-184,y,202),(-198,y,187),(-205,y,171),(-205,y,166)],5,col)

def _hawse():
    part('B14','Полированный клюз','Толщина 25,4 мм по WARN 100334. Окно 204 × 34 мм, шаг винтов 254 мм заданы для макета.')
    pts=[(-159,30),(-152,18),(-125,0),(125,0),(152,18),(159,30),
         (159,56),(152,68),(125,86),(-125,86),(-152,68),(-159,56)]
    block=cq.Workplane("XZ",origin=(0,-170,0)).polyline(pts).close().extrude(25.4).edges('|Y').fillet(9)
    block=block.edges('not |Y').fillet(3).val().cut(_slot(0,43,204,34))
    edges=[e for e in block.Edges() if abs(e.Center().x)<104 and abs(e.Center().z-43)<19 and e.BoundingBox().ylen<1e-4]
    block=block.fillet(9,edges)
    for x in (-127,127):
        block=block.cut(_bore((x,-206,43),(x,-165,43),6.5),_bore((x,-197,43),(x,-185,43),13))
        cyl((x,-185,43),(x,-157,43),5.5,'steel',16)
        _fast((x,-185,43),(x,-194,43),9)
    _cad(block,'silver')

def _recovery():
    for s,k in ((-1,15),(1,18)):
        x=s*365
        part("B%02d"%k,"Силовая проушина","Палец проходит по X. Межосевое расстояние пары проушин 730 мм.",ref='B15' if s>0 else None)
        support=cq.Workplane('YZ',origin=(x-13.,0,0)).polyline(
           [(-206,7),(114,7),(114,53),(-206,53)]).threePointArc((-229,30),(-206,7)).close().extrude(26).val()
        _cad(support.cut(_bore((x-20,-206,30),(x+20,-206,30),11.5)),'coal')
        part("B%02d"%(k+1),"Такелажная скоба","Поворот вокруг оси поперечного пальца.",(x,-206,30),'X',ref='B16' if s>0 else None)
        for t in (1,-1):
            ring((x+t*14,-206,30),(x+t*36,-206,30),17,10.8,'orange',32)
        path=[(x-25,-206,19),(x-25,-206,-1)]
        for t in np.linspace(pi,2*pi,18):
            path.append((x+32*cos(t),-206,-25+32*sin(t)))
        path.extend([(x+25,-206,-1),(x+25,-206,19)])
        tube(path,10,'orange',16)
        part("B%02d"%(k+2),"Палец скобы","Вынимается по X.",(x,-206,30),'X',ref='B17' if s>0 else None)
        cyl((x-42,-206,30),(x+39,-206,30),10.5,'steel')
        cyl((x-47,-206,30),(x-36,-206,30),13,'silver',6)
        cyl((x+36,-206,30),(x+47,-206,30),14,'silver',6)

def _hook():
    part('B21','Рабочая ветвь троса','Ø9,525 мм. Путь от нижней касательной намотки через окно к крюку. Анимировать кривой.')
    path=[(0,0,24.2375),(0,-20,24.2375),(0,-96,33),(0,-152,42),(0,-188,43),(0,-206,41),(0,-221,34),(0,-232,20),(0,-237,4),(0,-237,-16)]
    tube(path,4.7625,'#2A63A4',16)
    cyl((0,-237,-5),(0,-237,-18),7,'steel',24)
    tube([(0,-237,-16),(0,-247,-23)]+[(0,-237+17*cos(t),-47+25*sin(t)) for t in np.linspace(pi*.8,2.2*pi,22)]+[(0,-237,-16)],4.7625,'blue',16)
    part('B22','Крюк с проушиной','Глазок входит в петлю троса. Покачивание по X относительно петли.',(0,-237,-67),'X')
    torus((0,-237,-73),15,6.8,'orange','Y',40,14)
    # variable-section forging, rounded throat, tapered point
    nodes=[(0,-88,10),(-1,-101,12),(-8,-114,13),(-21,-126,14)]
    nodes += [(29*cos(t),-146+29*sin(t),14-(t-2.59)*1.25) for t in np.linspace(2.59,6.28,23)]
    nodes.extend([(30,-137,7.5),(35,-128,5),(40,-121,1.8)])
    rows=[]
    for i,(x,z,r) in enumerate(nodes):
        dx,dz=np.subtract(nodes[min(len(nodes)-1,i+1)][:2],nodes[max(0,i-1)][:2])
        l=math.hypot(dx,dz)
        rows.append([(x+r*dz/l*cos(a),-237+r*.87*sin(a),z-r*dx/l*cos(a)) for a in np.arange(16)*pi/8])
    loft(rows,'orange')
    part('B23','Защёлка зева крюка','Поворот внутрь зева по Y.',(1,-237,-102),'Y')
    cyl((1,-252,-102),(1,-222,-102),5.5,'steel',24)
    cyl((1,-253,-102),(1,-252,-102),3,'black',12)
    poly([(3,-95),(35,-126),(29,-131),(-2,-105)],-242,-232,'silver','Y')

def _dolly():
    assembly("N00","Тележка для снятия бампера","Отдельная сцена. Плоскость опор Z = 260 мм. Для примерки совместить центры и поднять B00 на 323 мм.")
    part('N01','Рама передвижной тележки','Положение подушек согласовано с плоской частью нижней полки B01.')
    for s in (-1,1):
        box((s*507,0,158),(88,588,64),'teal',5)
        for t in (-1,1):
            box((s*507,t*294,158),(85,6,56),'black',2)
            _fast((s*507,t*233,190),(s*507,t*233,202),11)
        box((0,s*178,158),(926,70,64),'teal',4)
        box((s*457,0,201),(145,240,22),'teal',4)
        box((s*407,0,216),(80,202,8),'dark',2)
    for i,s in enumerate((-1,1)):
        x=s*407
        part('N%02d'%(2+i),'Опорная подушка','Высота с резиновой накладкой 40 мм.',ref='N02' if i else None)
        box((x,0,235),(80,188,30),'yellow',4)
        box((x,0,254),(73,181,8),'rubber',2)
        for y in range(-84,85,12):
            box((x,y,258),(68,7,4),'black',1.8)
    for i,(x,y) in enumerate([(507,-233),(-507,-233),(507,233),(-507,233)]):
        part('N%02d'%(4+i*2),'Поворотная вилка ролика','Вертикальная ось через шкворень.',(x,y,126),'Z',ref='N04' if i else None)
        box((x,y,121),(79,79,10),'steel',3)
        cyl((x,y,102),(x,y,116),31,'dark',32)
        box((x,y+8,99),(64,74,7),'silver',2)
        for t in (-1,1):
            poly([(y-28,98),(y+44,98),(y+44,39),(y+31,31),(y+8,31)],x+t*27-4,x+t*27+4,'steel','X')
        cyl((x-32,y+22,48),(x+32,y+22,48),7,'steel',24)
        _fast((x-31,y+22,48),(x-38,y+22,48),11)
        _fast((x+31,y+22,48),(x+38,y+22,48),11)
        part('N%02d'%(5+i*2),'Колесо тележки','Ось X в исходном положении вилки.',(x,y+22,48),'X',ref='N05' if i else None)
        ring((x-20,y+22,48),(x+20,y+22,48),48,23,'rubber',40)
        ring((x-22,y+22,48),(x+22,y+22,48),23,7.5,'dark',32)
        for t in (-1,1): ring((x+t*21,y+22,48),(x+t*23,y+22,48),15,8,'silver',32)
    # loose tool on front cross rail; handle lies horizontally at the top face
    part('N12','Трещотка с приводным квадратом','Рабочая ось по Z. Инструмент хранится на передней поперечине.',(-121,-178,203),'Z')
    cyl((-121,-178,190),(-121,-178,216),24,'steel',36)
    cyl((-121,-178,216),(-121,-178,220),17,'dark',32)
    box((-121,-178,226),(12.7,12.7,12.7),'silver',.8)
    box((-24,-178,202),(160,20,13),'steel',5)
    box((84,-178,202),(129,30,24),'black',9)
    for t in range(41,127,13):
        box((t,-178,202),(4,30.5,24),'coal',1)
    box((135,-178,202),(7,30,24),'orange',3)
    part('N13','Торцевая головка','Квадрат 12,7 мм. Внутренний шестигранник 17 мм по граням.',(-121,-178,220),'Z')
    socket=cq.Workplane('XY',origin=(-121,-178,220)).circle(14).extrude(41).edges().fillet(1.7)
    lower=cq.Workplane('XY',origin=(-121,-178,219)).rect(13,13).extrude(15)
    upper=cq.Workplane('XY',origin=(-121,-178,244)).polygon(6,17/math.cos(pi/6)).extrude(19)
    _cad(socket.cut(lower).cut(upper),'silver')
    ring((-121,-178,233),(-121,-178,237),14.6,14,'steel')

def build():
    assembly('B00','Силовой бампер с лебёдкой','X по ширине. Начало на плоскости опор лебёдки. Габариты и посадка B07–B13 по WARN VR EVO 10-S.')
    _shell(); _lamps(); _tray(); _rope_drum(); _hawse(); _recovery(); _hook(); _dolly()
