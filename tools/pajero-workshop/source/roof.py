from kit import *
from scipy.interpolate import PchipInterpolator
# Airfoil, in longitudinal stations. Width is the half-width at the parting line.
D=np.array([[-1065,150,129,159],[-1050,229,100,172],[-1010,294,60,205],[-949,341,24,235],[-876,375,0,263],[-745,393,0,310],[-500,406,0,363],[-255,413,0,401],[0,415,0,419],[69,415,0,420],[217,415,0,417],[500,411,0,393],[754,406,0,363],[895,397,0,355],[980,376,25,353],[1030,344,60,346],[1054,304,87,333],[1065,250,124,297]])
profile=PchipInterpolator(D[:,0],D[:,1:])
seq=np.unique(np.r_[np.linspace(-1065,1065,100),D[:,0]])
def section(y,top):
 w,f,h=profile(y)
 s=143
 if top:
    outer=[(w-1,s),(w-2,s+6),(w-9,s+12),(w-16,s+13)]
    for q in np.linspace(.952,0,45):
        up=math.sqrt(max(0,1-(q/.98)**3.1))
        # Two longitudinal ribs and a slightly recessed valley on the tail.
        dent=(np.exp(-((q-.58)/.043)**2)*9+np.exp(-((q-.8)/.028)**2)*4)
        depression=np.clip((y-680)/300,0,1)*(1-min(1,max(0,(q-.28)*9)))*24
        z=s+12+(h-s-12)*up-(dent+depression)*min(1,(h-155)/80)
        outer.append((q*w,z))
 else:
    outer=[(w,s-1),(w,s-8),(w-4,s-13),(w-13,s-15)]
    for q in np.linspace(.96,0,31):
        z=s-15-(s-15-f)*(1-(q/.968)**7)**.3
        outer.append((q*w,z))
 path=outer[:-1]+[(-x,z) for x,z in outer[::-1]]
 skin=np.array([[x,y,z] for x,z in path])
 inside=skin.copy()
 inside[:,0]*=1-5/w
 inside[:,1]*=.995
 inside[:,2]+=-5 if top else 5
 inside[0,2]=inside[-1,2]=skin[0,2]
 return np.vstack([skin,inside[::-1]])
def shell(upper):
 rows=np.array([section(y,upper) for y in seq])
 loft(rows,'#282e3a' if upper else 'coal',False,False)
 n=len(rows[0]);f=[]
 for j in range(n//2-1):f.append((j,j+1,n-2-j,n-1-j))
 for row in (rows[0],rows[-1]):
    mesh(row,f,'black')
    edge=row[n//2:, [0,2]]
    y=row[-1,1]
    poly(edge,min(y,y-np.sign(y)*5),max(y,y-np.sign(y)*5),'#282e3a' if upper else 'coal','Y')
def build():
 assembly('R00','Аврора 560 · бокс','Габарит по каталогу 2130 × 830 × 420 мм. Удлинённый нос направлен к −Y. Стыковочная плоскость Z = 0.')
 part('R01','Нижняя ванна','Боковые стенки и дно. Прорези под скобы добавить по осям A05–A08.')
 shell(False)
 for x in (-282,-131,0,131,282):
    box((x,8,14),(24,1590,10),'dark',4)
 part('R02','Верхняя крышка','Шарнир на +X для доступа с −X. Для второго борта переключить активную ось.',(402,0,143),'Y')
 shell(True)
 for x in (-1,1):
    for y in (-766,-681,682,769):
        w=profile(y)[0]
        cyl((x*(w-20),y,172),(x*(w-10),y,172),4,'steel')
 part('R03','Уплотнитель по периметру','Профиль по линии разъёма половин.')
 for s in (-1,1):
    tube([(s*(profile(y)[0]-4),y,142.5) for y in seq if abs(y)<1064],3.8,'black',10)
 for y in (-1060,1060):
    w=profile(y)[0]-3
    cyl((-w,y,141),(w,y,141),4,'black')
 for i,s in enumerate((-1,1)):
    part('R0'+str(4+i),'Замок на борту '+str(i+1),'Сердцевина поворачивается после закрытия.',(s*398,0,87),'X','R04' if i else None)
    cyl((s*381,0,87),(s*403,0,87),24,'black')
    cyl((s*403,0,87),(s*407,0,87),16,'silver')
    box((s*408,0,87),(2,5,21),'rubber',.8)
    for y in (-68,68):cyl((s*386,y,87),(s*400,y,87),4,'silver')
    part('R0'+str(6+i),'Планка боковой петли '+str(i+1),'При открытии крышки на другом борту сохраняет соосность.',(s*402,0,143),'Y','R06' if i else None)
    for y in (-362,362):
        box((s*387,y,137),(18,100,50),'dark',4)
        cyl((s*402,y-44,143),(s*402,y+44,143),7,'steel')
 for i,y in enumerate((-776,775)):
    part('R0'+str(8+i),'Складной упор '+str(i+1),'Схема сложенного рычага. Плечи при открытии решить по двум шарнирам.',(125,y,76),'Y','R08' if i else None)
    for a,b in [((125,y,76),(-91,y,108)),((-91,y,108),(109,y,203))]:
        cyl(a,b,10,'dark')
        for x,t,z in [a,b]:cyl((x,y-14,z),(x,y+14,z),10,'silver')
 part('R10','Ключ','Съёмная деталь в замке со стороны −X.',(-406,0,87),'X')
 box((-414,0,87),(24,4,13),'steel',1)
 box((-436,0,87),(24,13,28),'black',4)
 ring((-441,-8,83),(-441,-6,83),8,5,'silver')
 # The key is an accessory, stored inside for the catalogue exterior envelope.
 a=assemblies[-1]['parts'][-1]
 for v,_,_ in a['meshes']:v+=np.array([380,245,-54])
 a['pivot']=(-26,245,33)
 a['note']='В транспортном положении внутри. Цель ключа в левой по листу личинке (−406, 0, 87).'
 assembly('A00','Поперечины и четыре скобы','Посадка R00 в той же системе без смещения. Шаг 1000 мм принят по геометрии игрового автомобиля.')
 for i,y in enumerate((-500,500)):
    part('A0'+str(i+1),'Поперечина '+str(i+1),'Тыльная и передняя балки. Концы выступают за опоры.',(0,y,-15),'X','A01' if i else None)
    pts=[(y+36*cos(t),-15+14*sin(t)) for t in np.arange(32)*2*pi/32]
    poly(pts,-596,596,'silver','X')
    box((0,y,-1),(1142,21,2),'rubber',.9)
    for s in (-1,1):poly(pts,min(s*596,s*606),max(s*596,s*606),'black','X')
    part('A0'+str(i+3),'Опоры поперечины '+str(i+1),'Разная высота компенсирует уклон рейлингов. Центры на X ±520 мм.')
    h=-79 if i==0 else -66
    for s in (-1,1):
        poly([(y-61,h+5),(y-53,h+28),(y-30,-26),(y+30,-26),(y+53,h+28),(y+61,h+5)],520*s-33,520*s+33,'coal','X')
        box((520*s,y,h+3),(72,128,10),'rubber',4)
        box((520*s,y,-27),(74,61,23),'black',5)
        cyl((s*550,y,h+22),(s*557,y,h+22),9,'silver',6)
        for t in (-1,1):box((s*520+t*29,y,h-12),(8,73,28),'rubber',2)
 for i,(x,y) in enumerate([(x,y) for y in (-500,500) for x in (-239,239)]):
    part('A0'+str(i+5),'Скоба U '+str(i+1),'Проходит под поперечиной. Межосевое расстояние ножек 92 мм, игровое.',(x,y,-38),'Z','A05' if i else None)
    tube([(x,y-46,41),(x,y-46,-38),(x,y+46,-38),(x,y+46,41)],4,'silver',16)
    box((x,y,-34),(18,65,10),'rubber',3)
    part('A%02d'%(9+i),'Прижимная пластина '+str(i+1),'Две барашковые гайки затягиваются изнутри.',(x,y,13),'Z','A09' if i else None)
    box((x,y,13),(36,128,6),'steel',2)
    for t in (-1,1):
        v=y+46*t
        cyl((x,v,16),(x,v,34),12,'black')
        box((x,v,32),(41,9,16),'dark',3)
