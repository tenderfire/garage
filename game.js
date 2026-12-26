import * as THREE from 'three';
import {GLTFLoader} from './assets/three/GLTFLoader.js';
import {setupWorkshop} from './workshop.js?v=6';
import {DecalGeometry} from './assets/three/DecalGeometry.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const names=['off-road-4x4','pickup-truck','tractor','sedan','sports-car','suv','monster-truck','fire-truck','delivery-van','camper-van','forklift','classic-car','compact-car','convertible','coupe','dune-buggy','electric-car','golf-cart','ice-cream-truck','microcar','minivan','muscle-car','tuk-tuk','vintage-truck'];
const ru=['Джип','Пикап','Трактор','Седан','Спортивная машина','Внедорожник','Монстр-трак','Пожарная машина','Фургон','Дом на колёсах','Погрузчик','Ретро-автомобиль','Компактный автомобиль','Кабриолет','Купе','Багги','Электромобиль','Гольф-кар','Мороженое','Микромобиль','Минивэн','Маслкар','Тук-тук','Ретро-пикап'];
const labels=Object.fromEntries(names.map((n,i)=>[n,ru[i]]));
const palette=['#e44b43','#f2bd34','#3ca969','#358bd0','#9c70c9','#f08438','#f4f2e9','#454c59'];
const rimTypes=['cream','sport','mud','steel','gold','blue'];
const stickerKinds=['star','bolt','flame','mountain','paw','dino','checkered'];
const stickerLabels={star:'Звезда',bolt:'Молния',flame:'Пламя',mountain:'Горы',paw:'Лапка',dino:'Динозавр',checkered:'Гоночный флаг',eraser:'Снять наклейку'};

const truckModels=['off-road-4x4','pickup-truck','suv','monster-truck','dune-buggy','vintage-truck'];
const trailWheelTypes=['allterrain','mud','crawler','sand','beadlock','steel'];
const offroadWheelTypes=new Set(['allterrain','crawler','sand','beadlock','agri']);
function wheelChoices(){return truckModels.includes(state.name)?trailWheelTypes:state.name==='tractor'?['agri','mud','steel','cream','beadlock']:rimTypes;}
const extraLabels={rack:'Багажник на крышу',cargo:'Груз',light:'Мигалки',winch:'Лебёдка',plow:'Отвал',trailer:'Прицеп',flag:'Флажок',ladder:'Лестница на крышу',bullbar:'Защитные дуги',steelbumper:'Силовой бампер',spotlights:'Противотуманные фары',recovery:'Буксирные проушины',teardrop:'Прицеп-капля',expedition:'Экспедиционный прицеп-автодом',caravan:'Жилой прицеп',sparecarrier:'Калитка с большой запаской',rearladder:'Задняя лестница',jerrycans:'Канистры',towhitch:'Фаркоп',rearbumper:'Задний силовой бампер'};
const towTypes=['trailer','teardrop','expedition','caravan'];const frontExtras=['winch','plow','bullbar','steelbumper','spotlights','recovery'],rearExtras=[...towTypes,'sparecarrier','rearladder','jerrycans','towhitch','rearbumper'];
function extraZone(t){return frontExtras.includes(t)?'front':rearExtras.includes(t)?'rear':'roof';}
function extraSlot(t){if(['rack','light','flag','ladder','cargo'].includes(t))return 'roof';if(['bullbar','steelbumper','plow'].includes(t))return 'frontFrame';if(towTypes.includes(t))return 'trailer';return t;}

const extras=Object.keys(extraLabels);
const icon=(content,view='0 0 100 100')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" aria-hidden="true">'+content+'</svg>';
function stickerTile(k){
 if(!stickerArt.has(k)){
  let c=document.createElement('canvas');c.width=c.height=256;let x=c.getContext('2d');x.translate(28,28);x.scale(2,2);
  const draw=(d,fill,stroke='#263e45',width=2)=>{let path=new Path2D(d);x.lineJoin='round';x.lineCap='round';x.fillStyle=fill;x.fill(path);if(stroke){x.strokeStyle=stroke;x.lineWidth=width;x.stroke(path);}};
  const dot=(cx,cy,r,fill)=>{x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fillStyle=fill;x.fill();x.strokeStyle='#263e45';x.lineWidth=1.6;x.stroke()};
  if(k==='star')draw('M50 4 63 35 97 38 71 59 80 94 50 76 20 94 29 59 3 38 37 35Z','#ffd15e');
  if(k==='bolt')draw('M60 4 17 58 47 58 36 96 87 38 55 38 69 4Z','#ffd447','#39494c',2.4);
  if(k==='flame'){draw('M48 3Q40 30 55 42Q68 32 70 17Q90 50 88 71Q82 96 48 98Q12 93 13 68Q19 50 28 41Q26 57 39 61Q47 42 48 3Z','#ef6a46');draw('M48 48Q40 64 48 70Q55 67 62 57Q72 80 59 89Q41 99 32 81Q30 69 48 48Z','#ffd66a',null);}
  if(k==='mountain'){draw('M4 86 31 37 47 59 68 20 97 86Z','#5b9988');draw('M19 58 31 37 43 54 34 52 28 60Z','#f1f3df',null);draw('M54 43 68 20 82 48 70 42 64 50 62 43Z','#f1f3df',null);dot(23,21,10,'#f9ce69');}
  if(k==='paw'){dot(20,33,12,'#efca8c');dot(43,19,12,'#efca8c');dot(67,21,12,'#efca8c');dot(85,39,12,'#efca8c');draw('M49 38Q64 37 69 53 89 73 78 87 65 96 51 84 21 99 18 80 15 69 31 57 35 40 49 38Z','#efca8c');}
  if(k==='dino'){draw('M7 67 30 59 42 39 48 20Q55 8 73 12L94 18 92 32 75 37 67 34 58 58 71 69 88 82 78 91 61 85 51 76 45 93 32 93 39 68 23 72Z','#65b77c');dot(77,23,3,'#263e45');draw('M30 59 38 48 43 54 49 39 53 52','#a7d4a0',null);}
  if(k==='checkered'){draw('M17 7 28 90 18 93 8 9Z','#526869');draw('M19 13 92 8 96 62 26 67Z','#eef3e0');for(let iy=0;iy<3;iy++)for(let ix=0;ix<4;ix++)if((ix+iy)%2===0){let a=23+ix*17+iy*1.6,b=13+iy*17-ix*1.3;draw('M'+a+' '+b+'l17 -1.3 1.5 17 -17 1.3Z','#34444c',null)}}
  if(k==='eraser'){draw('M17 58 54 17Q60 11 67 17L87 36Q94 43 87 50L50 90 17 58Z','#e7a098');draw('M17 58 50 90 67 72 35 39Z','#e7e5df');draw('M53 91H95V85H59Z','#536c71',null)}
  let tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;stickerArt.set(k,{tex,uri:c.toDataURL()});
 }
 return stickerArt.get(k);
}
function stickerIcon(k){return '<img src="'+stickerTile(k).uri+'" alt="" draggable="false">'}
function wheelIcon(type='cream'){let r={cream:'#f2e3bf',sport:'#b6c4cd',mud:'#9eaa8e',steel:'#66757b',gold:'#e8b53e',blue:'#448cc3'}[type];let sp='';for(let i=0;i<6;i++)sp+='<path d="M50 50L50 22" stroke="'+r+'" stroke-width="'+(type==='sport'?7:9)+'" stroke-linecap="round" transform="rotate('+i*60+' 50 50)"/>';let tread='';for(let i=0;i<12;i++)tread+='<path d="M44 9h12" stroke="#718083" stroke-width="'+(type==='mud'?6:3)+'" transform="rotate('+i*30+' 50 50)"/>';return icon('<circle cx="50" cy="50" r="44" fill="#28353b" stroke="#13232a" stroke-width="2"/>'+tread+'<circle cx="50" cy="50" r="29" fill="#3c484e" stroke="'+r+'" stroke-width="5"/>'+sp+'<circle cx="50" cy="50" r="10" fill="'+r+'" stroke="#e5e9dd" stroke-width="2"/>');}
const icons={
car:icon('<path d="M12 61L18 40 31 36 42 21H69L83 38 94 44 96 69H7V63Z" fill="#47999c" stroke="#245464" stroke-width="4" stroke-linejoin="round"/><path d="M39 36l8-10h18l10 12Z" fill="#d9eff1" stroke="#245464" stroke-width="3"/><circle cx="26" cy="68" r="13" fill="#263e45"/><circle cx="26" cy="68" r="6" fill="#bfd0c5"/><circle cx="76" cy="68" r="13" fill="#263e45"/><circle cx="76" cy="68" r="6" fill="#bfd0c5"/>'),
jack:icon('<rect x="17" y="77" width="66" height="10" rx="4" fill="#374b4c"/><path d="M28 75L72 27M72 75L28 27" fill="none" stroke="#dc7539" stroke-width="13" stroke-linecap="round"/><path d="M21 25H79" stroke="#43565c" stroke-width="10" stroke-linecap="round"/><circle cx="50" cy="52" r="9" fill="#f3bd51" stroke="#8f783f" stroke-width="3"/><path d="M51 53L88 43 94 23" stroke="#314a4e" stroke-width="5" fill="none" stroke-linecap="round"/>'),
paint:icon('<path d="M23 33H77L70 88H30Z" fill="#e1a740" stroke="#896230" stroke-width="4"/><ellipse cx="50" cy="32" rx="27" ry="9" fill="#e96953" stroke="#896230" stroke-width="4"/><path d="M31 36c0 25 39 25 39 0" fill="none" stroke="#596b65" stroke-width="4"/><path d="M73 8l13 8L65 56 52 49Z" fill="#467e83" stroke="#31565b" stroke-width="3"/><path d="M51 48l14 7-5 14-14-2Z" fill="#f4d0a6" stroke="#996b47" stroke-width="2"/>'),
door:icon('<path d="M17 29L28 15H69l17 15v55l-65 3-4-10Z" fill="#4a99b6" stroke="#2d586a" stroke-width="4"/><path d="M27 29l8-9h29l11 12v18H27Z" fill="#c6e8ed" stroke="#2d586a" stroke-width="3"/><rect x="63" y="56" width="15" height="5" rx="3" fill="#28383d"/>'),
tools:icon('<rect x="12" y="39" width="76" height="46" rx="9" fill="#d09540" stroke="#895f30" stroke-width="4"/><path d="M35 40V26h30v14" fill="none" stroke="#8e6534" stroke-width="8"/><path d="M12 57H88" stroke="#805e32" stroke-width="4"/><rect x="40" y="55" width="20" height="12" rx="3" fill="#faeac4" stroke="#a97a40" stroke-width="3"/>'),
garage:icon('<path d="M12 40L50 10 88 40V89H12Z" fill="#dd9c50" stroke="#6b603f" stroke-width="4" stroke-linejoin="round"/><rect x="27" y="43" width="46" height="46" rx="3" fill="#415a60"/><path d="M34 75h32l-4-16H38Z" fill="#e4bd5f" stroke="#fdf1d5" stroke-width="3"/><circle cx="40" cy="76" r="5" fill="#dae4df"/><circle cx="60" cy="76" r="5" fill="#dae4df"/>'),
mission:icon('<rect x="19" y="16" width="62" height="73" rx="10" fill="#fff5ce" stroke="#a77f37" stroke-width="4"/><rect x="34" y="8" width="32" height="16" rx="7" fill="#477679"/><path d="M31 44l9 9 23-25M31 70l9 9 23-25" stroke="#58a263" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'),
test:icon('<circle cx="50" cy="50" r="38" fill="#405b62" stroke="#243f46" stroke-width="5"/><circle cx="50" cy="50" r="24" fill="#e4e6d9"/><path d="M18 45h64M50 52v31" stroke="#405b62" stroke-width="12"/><circle cx="50" cy="50" r="10" fill="#e9b64a"/>'),
save:icon('<rect x="18" y="13" width="64" height="76" rx="8" fill="#65ac88" stroke="#2d6d58" stroke-width="4"/><path d="M35 14v29h30V14" fill="#e1f1d9"/><rect x="31" y="60" width="38" height="20" rx="4" fill="#e1f1d9"/><path d="M43 69l6 6 10-12" stroke="#399263" stroke-width="5" fill="none" stroke-linecap="round"/>'),
check:icon('<circle cx="50" cy="50" r="39" fill="#64a974" stroke="#306a50" stroke-width="5"/><path d="M29 51l14 15 29-34" stroke="#fff9de" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
remove:icon('<circle cx="50" cy="50" r="39" fill="#f1d7b1" stroke="#bd8652" stroke-width="4"/><path d="M25 50h50" stroke="#bb6538" stroke-width="12" stroke-linecap="round"/>'),
sound:icon('<path d="M14 39H35L62 16V84L35 61H14Z" fill="#458889" stroke="#285862" stroke-width="4"/><path d="M72 32q22 18 0 36" stroke="#d39932" stroke-width="7" stroke-linecap="round" fill="none"/>'),
mute:icon('<path d="M14 39H35L62 16V84L35 61H14Z" fill="#458889" stroke="#285862" stroke-width="4"/><path d="M72 37l19 26M91 37L72 63" stroke="#c46a52" stroke-width="6" stroke-linecap="round"/>'),
lamp:icon('<path d="M20 20h40q24 30 0 60H20Z" fill="#d4dfe2" stroke="#647b83" stroke-width="4"/><path d="M69 30h25M74 50h23M69 70h25" stroke="#dfaf3e" stroke-width="6" stroke-linecap="round"/>'),
};
function paintIcon(c){return icon('<path d="M22 30h56l-7 58H29Z" fill="'+c+'" stroke="#526468" stroke-width="4"/><ellipse cx="50" cy="30" rx="28" ry="10" fill="'+c+'" stroke="#526468" stroke-width="4"/><path d="M27 32q0 39 46 0" stroke="#667d7b" stroke-width="4" fill="none"/><path d="M37 20v17q0 8 7 8v-9" fill="#fff" opacity=".45"/>');}
function extraIcon(t){let p={
rack:'<path d="M12 29h76v47H12Z" fill="#556a68" stroke="#283e40" stroke-width="4"/><path d="M23 29v47M41 29v47M59 29v47M77 29v47M12 42h76M12 63h76" stroke="#c1ccbe" stroke-width="5"/>',
cargo:'<rect x="16" y="28" width="68" height="56" rx="3" fill="#b98346" stroke="#85592e" stroke-width="4"/><path d="M16 45h68M16 66h68M20 31l60 49M80 31L20 80" stroke="#dfbc81" stroke-width="5"/>',
light:'<rect x="13" y="35" width="74" height="32" rx="8" fill="#394e56"/><rect x="19" y="40" width="28" height="22" rx="5" fill="#ee6156"/><rect x="53" y="40" width="28" height="22" rx="5" fill="#5cabe7"/><path d="M22 24l-8-9M40 23V10M75 23l8-11" stroke="#dfab4c" stroke-width="5" stroke-linecap="round"/>',
winch:'<rect x="13" y="34" width="54" height="42" rx="8" fill="#596b6e" stroke="#263b40" stroke-width="4"/><circle cx="40" cy="55" r="17" fill="#b9c9c4" stroke="#344b4d" stroke-width="4"/><path d="M48 53q39 1 36 22t-16 8" stroke="#3b4d4d" stroke-width="5" fill="none"/><path d="M68 73v9q10 10 16-2" stroke="#c19d61" stroke-width="6" fill="none"/>',
plow:'<path d="M11 33l45 11 31-12-10 45-52 8Z" fill="#e1a648" stroke="#a76b2d" stroke-width="4" stroke-linejoin="round"/><path d="M24 70l54-4M53 45v35" stroke="#9e732f" stroke-width="5"/>',
trailer:'<path d="M8 40h72v30H8Z" fill="#c59b67" stroke="#745c43" stroke-width="4"/><path d="M80 65h15" stroke="#344e52" stroke-width="6"/><circle cx="29" cy="72" r="12" fill="#263e45"/><circle cx="65" cy="72" r="12" fill="#263e45"/><circle cx="29" cy="72" r="5" fill="#c5cfc4"/><circle cx="65" cy="72" r="5" fill="#c5cfc4"/>',
flag:'<path d="M30 90V10" stroke="#40575c" stroke-width="7"/><path d="M31 11h49v37H31Z" fill="#e56b46"/><path d="M31 11h25v18H31Zm25 18h24v19H56Z" fill="#fff5dc"/>',
ladder:'<path d="M25 90L68 10M41 90L84 10" stroke="#768c8d" stroke-width="7" stroke-linecap="round"/><path d="M32 76l16 0M40 60h16M49 44h16M58 28h16" stroke="#a8bdba" stroke-width="7" stroke-linecap="round"/>'
}[t];return icon(p||'');}
const thumb=n=>'assets/thumbs/'+n+'.webp';
const pic=n=>'<img alt="" src="'+thumb(n)+'" draggable="false">';
const sceneEl=$('#scene'),canvas=$('#canvas'),tray=$('#tray'),modal=$('#modal');
let muted=false,audioCtx;
function sound(kind='click'){if(muted)return;try{audioCtx ||=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.type='sine';o.frequency.setValueAtTime(kind==='done'?490:kind==='start'?95:220,t);o.frequency.exponentialRampToValueAtTime(kind==='done'?730:kind==='start'?155:140,t+.14);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.0001,t+.19);o.connect(g).connect(audioCtx.destination);o.start();o.stop(t+.21);}catch{}}
let storage={};try{storage=JSON.parse(localStorage.getItem('garage-v1')||'{}')}catch{}
let state=storage.current||{}, collection=Array.isArray(storage.collection)?storage.collection:[], completed=storage.completed||[];
const makeState=n=>({name:n,color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[]});
const clean=s=>({...makeState(names.includes(s?.name)?s.name:names[0]),...s,wheels:{front:s?.wheels?.front||'original',rear:s?.wheels?.rear||'original'},extra:Array.isArray(s?.extra)?s.extra.filter(x=>extras.includes(x)):[],stickers:Array.isArray(s?.stickers)?s.stickers.filter(x=>stickerKinds.includes(x?.kind)&&typeof x.mesh==='string'&&[x.pos,x.normal].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))&&Number.isFinite(x.size)&&x.size>.05&&x.size<2).slice(0,24):[]});
state=clean(state.name?state:makeState(names[0])); if(!names.includes(state.name))state=makeState(names[0]);
function persist(nextCollection=collection,nextCompleted=completed){try{localStorage.setItem('garage-v1',JSON.stringify({current:state,collection:nextCollection,completed:nextCompleted}));return true;}catch(e){console.warn('garage storage',e);return false;}}
let renderer,world,camera,root,car,bounds,carBox,workshop,loaded='',loading=false,gen=0;
let wheelGroups={},wheelMeta={},door=null,doorOrigin=null,doorOriginal=[],paintSurface=[],paintPick=null,paintProgress=0,paintFrom=null,paintActive=false,paintLast=null,paintData=[],paintCoverage=null;
let mode='home',step=0,axle=null,lift=0,wheelFocus=0,working=false,drag=null,modeGeneration=0,activeMission=null,lights=false,accessoryObjects={},jack=null,hub=null,doorRemoved=false,detached=null,extraArea='front',stockSpare=[];
let animated=[],frameRequested=false,activeSpin=false,stickerPick=null,stickerMeshes=[],stickerArt=new Map();
const loader=new GLTFLoader(),lightColor=new THREE.Color(0xffffff);
const shadowTex=(()=>{let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(39,59,55,.52)');g.addColorStop(.45,'rgba(39,59,55,.32)');g.addColorStop(1,'rgba(39,59,55,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
let shadows=[],towShadow=null;
function makeCarShadows(){
 for(const o of shadows){o.removeFromParent();o.geometry.dispose();o.material.dispose();}shadows=[];
 let s=carBox.getSize(new THREE.Vector3()),c=carBox.getCenter(new THREE.Vector3());
 const add=(x,z,w,l,alpha)=>{let o=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:alpha,depthWrite:false,side:THREE.DoubleSide}));o.rotation.x=-Math.PI/2;o.position.set(x,.004,z);root.add(o);shadows.push(o)};
 add(c.x,c.z,s.x*1.35,s.z*1.14,.90);
 for(let m of wheelMeta.front.concat(wheelMeta.rear))add(m.pos.x,m.pos.z,m.width*2.35,m.r*1.55,.67);
 sceneEl.classList.add('real-shadow');
}
try{
 renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.7,devicePixelRatio||1));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
 world=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.05,140);workshop=setupWorkshop(THREE,world,renderer);
 root=new THREE.Group();world.add(root);
}catch(e){console.error(e);$('#fallback').hidden=false;$('#fallback').innerHTML=pic(state.name);canvas.hidden=true;$('#loading').hidden=true;$('#announce').textContent='Для интерактивной мастерской нужен браузер с WebGL.';}
function draw(){if(!renderer||!camera)return;workshop?.update(lights,car);renderer.render(world,camera);}
function schedule(){if(frameRequested)return;frameRequested=true;requestAnimationFrame(tick)}
function tick(t){frameRequested=false;animated=animated.filter(a=>{let p=Math.min(1,(t-a.start)/a.ms);a.fn(1-Math.pow(1-p,3));if(p===1){a.done?.();return false}return true});if(activeSpin){for(const k of Object.keys(wheelGroups))wheelGroups[k].forEach(w=>w.rotation.x+=.12)}draw();if(animated.length||activeSpin)schedule();}
function anim(ms,fn){return new Promise(done=>{animated.push({start:performance.now(),ms,fn,done});schedule()})}
let viewAngle=.68,viewElevation=.26,viewZoom=1,cameraMove=0,orbitGesture=null;
const views={home:[.45,.22,1],side:[0,.17,1.08],front:[1.14,.20,1.03],rear:[-1.24,.19,1.03],sideDoor:[-.18,.16,1.06],tow:[-.36,.19,1.02],roof:[-.44,.57,1.04]};
function applyCamera(){
 if(!renderer||!carBox)return;
 let rect=sceneEl.getBoundingClientRect(),aspect=Math.max(.2,rect.width/Math.max(1,rect.height)),framing=carBox.clone();
 for(const o of Object.values(accessoryObjects)){if(o.parent&&o.visible&&(mode!=='wheel'||!towTypes.includes(o.userData.extra))){let b=new THREE.Box3().setFromObject(o);b.translate(new THREE.Vector3(0,-lift,0));framing.union(b)}}
 const close=mode==='wheel'&&wheelFocus>0&&axle&&wheelMeta[axle]?.length;
 if(close){
   const meta=wheelMeta[axle].reduce((a,b)=>a.pos.x<b.pos.x?a:b),p=car.localToWorld(meta.pos.clone()),r=meta.r;
   let focusBox=new THREE.Box3(p.clone().add(new THREE.Vector3(-r*1.6,-r*1.6,-r*1.4)),p.clone().add(new THREE.Vector3(r*1.6,r*2.7,r*1.4)));
   if(detached)focusBox.union(new THREE.Box3().setFromObject(detached));framing.min.lerp(focusBox.min,wheelFocus);framing.max.lerp(focusBox.max,wheelFocus);
 }
 let sz=framing.getSize(new THREE.Vector3()),center=framing.getCenter(new THREE.Vector3());
 let width=Math.abs(Math.cos(viewAngle))*sz.z+Math.abs(Math.sin(viewAngle))*sz.x;
 let depth=Math.abs(Math.cos(viewAngle))*sz.x+Math.abs(Math.sin(viewAngle))*sz.z;
 let height=sz.y+Math.abs(Math.sin(viewElevation))*depth;
 let work=mode==='door'?Math.max(.7,sz.x*.38):mode==='test'?Math.max(.4,sz.z*.13):.2;
 let h=Math.max((height*1.16+.20+work*.24)/viewZoom,(width+(aspect<.85?.40:.72)+work)/(aspect*.90));
 let zCenter=center.z,yCenter=close?center.y:sz.y*.49+.18+lift*.28;
 if(mode==='door'&&viewAngle<-.65)zCenter-=sz.z*.09;
 if(mode==='test'&&viewAngle>.65){zCenter+=sz.z*.06;yCenter-=sz.y*.04;}
 let target=new THREE.Vector3(center.x,yCenter,zCenter);
 workshop.frame(camera,{target,angle:viewAngle,elevation:viewElevation,h,aspect,depth});
 // Fit actual projected volume rather than an orthographic approximation. Keeps big rigs
 // inside the viewport and gives small portrait vehicles every available pixel.
 camera.zoom=1;camera.updateProjectionMatrix();let maxX=0,maxY=0;
 for(let x of [framing.min.x,framing.max.x])for(let y of [framing.min.y,framing.max.y+lift])for(let z of [framing.min.z,framing.max.z]){let p=new THREE.Vector3(x,y,z).project(camera);maxX=Math.max(maxX,Math.abs(p.x));maxY=Math.max(maxY,Math.abs(p.y));}
 let maxZoom=mode==='door'?1.06:1.55;camera.zoom=Math.min(maxZoom,.95/Math.max(.01,maxX),.87/Math.max(.01,maxY));camera.updateProjectionMatrix();

}
function resize(){if(!renderer)return;let r=sceneEl.getBoundingClientRect();renderer.setSize(Math.max(r.width,1),Math.max(r.height,1),false);applyCamera();draw();}
function doorView(){if(!door)return 'side';let n=door.name.toLowerCase();return /rear_door|tailgate/.test(n)?'rear':/front_door|fork_carriage/.test(n)?'front':/roof_tent|ladder/.test(n)?'roof':'sideDoor';}
async function setView(which,instant=false){let v=(views[which]||views.side).slice(),id=++cameraMove,from=[viewAngle,viewElevation,viewZoom];if(which==='home'&&sceneEl.clientWidth<sceneEl.clientHeight){v[0]=.73;v[1]=.27;}v[0]=from[0]+Math.atan2(Math.sin(v[0]-from[0]),Math.cos(v[0]-from[0]));if(instant){[viewAngle,viewElevation,viewZoom]=v;applyCamera();draw();return;}
 if(Math.abs(from[0]-v[0])+Math.abs(from[1]-v[1])+Math.abs(from[2]-v[2])<.001){applyCamera();draw();return;}hand(null);await anim(620,p=>{if(id!==cameraMove)return;viewAngle=from[0]+(v[0]-from[0])*p;viewElevation=from[1]+(v[1]-from[1])*p;viewZoom=from[2]+(v[2]-from[2])*p;applyCamera();});if(id===cameraMove){viewAngle=Math.atan2(Math.sin(v[0]),Math.cos(v[0]));applyCamera();draw();}
}
new ResizeObserver(resize).observe(sceneEl);
function dispose(o){o?.traverse(x=>{if(x.isMesh){x.geometry?.dispose();(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>{if(!m)return;for(const k of Object.keys(m))if(m[k]?.isTexture)m[k].dispose();m.dispose()})}})}
function material(color,metal=0.1,rough=.52){return new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough})}
function box(w,h,d,c,x=0,y=0,z=0){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(c));m.position.set(x,y,z);return m}
function cyl(r1,r2,h,c,rad=24){return new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,rad),material(c,.15,.55))}
function wheelGeometry(r,width,type){
 let g=new THREE.Group(),color={cream:0xe5d6b7,sport:0xb8c6ce,mud:0x9ca78b,steel:0x66757c,gold:0xe7ad31,blue:0x438ab7,allterrain:0xb9c0c5,crawler:0x687a72,sand:0xd9a94f,beadlock:0xd1ae66,agri:0xe9c87a}[type]||0xd2c7af;
 const trail=['mud','allterrain','crawler','sand','beadlock','agri'].includes(type), rugged=type==='mud'||type==='crawler'||type==='agri',discR=type==='crawler'||type==='agri'?.52:type==='sand'?.57:.70;
 width*=({allterrain:1.13,mud:1.12,crawler:1.25,sand:1.28,beadlock:1.20,agri:1.06}[type]||1);
 let tire=cyl(r*(trail?.93:1),r*(trail?.93:1),width,0x222b2e,48);tire.rotation.z=Math.PI/2;g.add(tire);
 let edge=cyl(r*.89,r*.89,width*1.025,0x182226,48);edge.rotation.z=Math.PI/2;g.add(edge);
 for(let side of [-1,1]){
  let disc=cyl(r*discR,r*discR,width*.085,color,40);disc.rotation.z=Math.PI/2;disc.position.x=side*width*.53;g.add(disc);
  let inner=cyl(r*(discR-.085),r*(discR-.085),width*.1,type==='steel'||type==='agri'?0x566162:0x303c40,40);inner.rotation.z=Math.PI/2;inner.position.x=side*width*.60;g.add(inner);
  let spokes=type==='sport'?5:type==='crawler'?8:type==='allterrain'?10:type==='sand'?4:type==='steel'||type==='agri'?8:6;
  for(let i=0;i<spokes;i++){let a=i*2*Math.PI/spokes;
   if(type==='steel'||type==='agri'){let h=cyl(r*.053,r*.053,width*.08,0x273337,16);h.rotation.z=Math.PI/2;h.position.set(side*width*.665,Math.cos(a)*r*(discR-.15),Math.sin(a)*r*(discR-.15));g.add(h);}
   else{let sp=box(width*.15,r*(discR-.18),r*(type==='allterrain'?.05:type==='crawler'?.08:.11),color,side*width*.66,Math.cos(a)*r*(discR*.48),Math.sin(a)*r*(discR*.48));sp.rotation.x=a;g.add(sp)}
  }
  let cap=cyl(r*.18,r*.18,width*.15,color,24);cap.rotation.z=Math.PI/2;cap.position.x=side*width*.70;g.add(cap);
  if(type==='beadlock'||type==='crawler'){for(let i=0;i<12;i++){let a=i*Math.PI/6,bolt=cyl(r*.031,r*.031,width*.08,0xbcc4be,8);bolt.rotation.z=Math.PI/2;bolt.position.set(side*width*.66,Math.cos(a)*r*(discR-.018),Math.sin(a)*r*(discR-.018));g.add(bolt)}}
 }
 if(trail){let count=type==='sand'?12:type==='crawler'?14:type==='agri'?16:24;
  for(let i=0;i<count;i++){let a=i*2*Math.PI/count;
   if(type==='sand'){let lug=box(width*1.06,r*.105,r*.085,0x49514d,0,Math.cos(a)*r*.94,Math.sin(a)*r*.94);lug.rotation.x=a;g.add(lug)}
   else if(type==='agri'){for(let side of [-1,1]){let lug=box(width*.57,r*.11,r*.095,0x424e47,side*width*.23,Math.cos(a+side*.06)*r*.94,Math.sin(a+side*.06)*r*.94);lug.rotation.x=a;lug.rotateY(side*.64);g.add(lug)}}
   else for(let j of [-1,1]){let b=a+j*(type==='crawler'?.09:.04),lug=box(width*(type==='crawler'?.53:.46),r*(rugged?.16:.09),r*(type==='crawler'?.19:.115),rugged?0x435047:0x3c4748,j*width*.27,Math.cos(b)*r*.935,Math.sin(b)*r*.935);lug.rotation.x=b;lug.rotateY(j*(type==='crawler'?.30:.20));g.add(lug)}
  }
 }
 return g;
}
function replaceWheel(k,type){let arr=wheelGroups[k];if(!arr)return;for(let i=0;i<arr.length;i++){let og=arr[i],meta=wheelMeta[k][i];if(og.userData.replacement){og.removeFromParent();dispose(og)}else og.visible=false;
 if(type==='original'){meta.original.visible=true;wheelGroups[k][i]=meta.original;continue}let g=wheelGeometry(meta.r,meta.width,type);g.position.copy(meta.pos);g.position.x+=Math.sign(meta.pos.x)*meta.width*(({allterrain:.13,mud:.12,crawler:.25,sand:.28,beadlock:.20,agri:.06}[type]||0)/2);g.userData.replacement=true;g.userData.axle=k;og.parent?.add(g);car.add(g);wheelGroups[k][i]=g;}draw()}
function inspectModel(){wheelGroups={front:[],rear:[]};wheelMeta={front:[],rear:[]};door=null;doorOrigin=null;doorOriginal=[];doorRotation=null;doorStage=0;oldPanel=null;doorStand=null;paintSurface=[];stockSpare=[];let all=[];
 car.traverse(o=>{if(!o.isMesh)return;let n=o.name.toLowerCase();if(/wheel_(fl|fr|rl|rr|f)$/.test(n)){let k=/wheel_(fl|fr|f)$/.test(n)?'front':'rear';all.push([k,o]);}
 else if(/(sliding_door|front_door|rear_door|tailgate|roof_tent|ladder|fork_carriage)$/.test(n)&&!door){door=o;doorOrigin=o.position.clone()}
 else if(n.endsWith('_body')||state.name==='tuk-tuk'&&/handlebar/.test(o.parent?.name||n)&&/(^|_)paint_x$/i.test(o.material?.name||''))paintSurface.push(o);
 });
 for(const[k,o] of all){car.updateMatrixWorld(true);let bb=new THREE.Box3().setFromObject(o),s=bb.getSize(new THREE.Vector3());o.userData.axle=k;wheelGroups[k].push(o);wheelMeta[k].push({original:o,pos:o.position.clone(),r:Math.max(s.y,s.z)/2,width:Math.max(s.x,.12)});}
 // GLTFLoader can represent multi-primitive nodes as Groups. The named parent is the detachable object.
 for(const k of ['front','rear'])if(!wheelGroups[k].length){let nodes=[];car.traverse(o=>{if(/wheel_(fl|fr|rl|rr|f)$/.test(o.name.toLowerCase()) && ((/wheel_(fl|fr|f)$/.test(o.name.toLowerCase()))===(k==='front')))nodes.push(o)});for(const o of nodes){let s=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());o.userData.axle=k;wheelGroups[k].push(o);wheelMeta[k].push({original:o,pos:o.position.clone(),r:Math.max(s.y,s.z)/2,width:Math.max(s.x,.12)});}}
 if(!door){car.traverse(o=>{if(!door&&/(sliding_door|front_door|rear_door|tailgate|roof_tent|ladder|fork_carriage)$/.test(o.name.toLowerCase())){door=o;doorOrigin=o.position.clone()}})}
 if(door){doorRotation=door.rotation.clone();doorOriginal=[];if(state.name==='off-road-4x4')door.traverse(m=>{if(m.isMesh&&/tire|rim|hubcap|trim_charcoal/i.test(m.material?.name||''))stockSpare.push(m)});door.traverse(m=>{if(m.isMesh)doorOriginal.push([m,Array.isArray(m.material)?m.material.slice():m.material])});}if(!paintSurface.length)car.traverse(o=>{if(o.isMesh&&/body/.test(o.name))paintSurface.push(o)});
}
function dominant(data){let bins=Array(36).fill(0);for(let i=0;i<data.length;i+=16){let r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),df=max-min;if(df<.075||max<.19||data[i+3]<100)continue;let h=(max===r?(g-b)/df:max===g?2+(b-r)/df:4+(r-g)/df)/6;h=(h+1)%1;bins[Math.floor(h*36)]+=df;}return (bins.indexOf(Math.max(...bins))+.5)/36;}
function colorMask(r,g,b,hue){let max=Math.max(r,g,b)/255,min=Math.min(r,g,b)/255,d=max-min;if(d<.055||max<.19)return 0;let h=((max===r/255?(g-b)/(255*d):max===g/255?2+(b-r)/(255*d):4+(r-g)/(255*d))/6+1)%1;let diff=Math.abs(h-hue);diff=Math.min(diff,1-diff);return diff<.09?Math.min(1,d/.17):0}
let paintMaskImages=new Map();
async function setupPaint(token){
 const name=state.name;if(['golf-cart','tuk-tuk'].includes(name)&&!paintMaskImages.has(name)){try{let i=new Image();i.src='assets/paint/'+name+'.png?v=3';await i.decode();if(token!==gen)return;paintMaskImages.set(name,i);}catch(e){console.warn('paint mask',e)}}
 if(token!==gen)return;
 const exactMask=paintMaskImages.get(name);paintData=[];
for(const mesh of paintSurface){for(const mat of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){if(!mat?.map?.image){paintData.push({mat,base:mat.color?.clone()});continue;}try{let src=mat.map.image,w=Math.min(src.width||1024,1024),h=Math.min(src.height||1024,1024);let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,0,0,w,h);let base=ctx.getImageData(0,0,w,h),hue=dominant(base.data),mask=new Float32Array(w*h);if(exactMask&&mat.name===name+'_body_pbr'){let mc=document.createElement('canvas');mc.width=w;mc.height=h;let mx=mc.getContext('2d',{willReadFrequently:true});mx.drawImage(exactMask,0,0,w,h);let md=mx.getImageData(0,0,w,h).data;for(let i=0;i<mask.length;i++)mask[i]=md[i*4]/255;}
 else for(let i=0;i<mask.length;i++)mask[i]=colorMask(base.data[i*4],base.data[i*4+1],base.data[i*4+2],hue);let tex=new THREE.CanvasTexture(c);tex.flipY=mat.map.flipY;tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=mat.map.wrapS;tex.wrapT=mat.map.wrapT;mat.map=tex;mat.needsUpdate=true;paintData.push({mat,c,ctx,base,mask,tex,w,h,mesh});}catch{paintData.push({mat,base:mat.color?.clone()});}}}}
function mapPaintX(d){
 if(d.xmap||!d.mesh)return;let geo=d.mesh.geometry,pos=geo.attributes.position,uv=geo.attributes.uv,index=geo.index;
 if(!pos||!uv)return;let map=new Float32Array(d.w*d.h);map.fill(-1);let n=index?index.count:pos.count,min=carBox.min.z,max=carBox.max.z,span=Math.max(.01,max-min);
 let v=new THREE.Vector3(),zs=new Float32Array(pos.count);for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);d.mesh.localToWorld(v);car.worldToLocal(v);zs[i]=(v.z-min)/span}
 for(let i=0;i<n;i+=3){let ids=[index?index.getX(i):i,index?index.getX(i+1):i+1,index?index.getX(i+2):i+2];
 let a=ids.map(j=>[uv.getX(j)*(d.w-1),uv.getY(j)*(d.h-1)]);
 let [ax,ay]=a[0],[bx,by]=a[1],[cx,cy]=a[2],den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
 if(Math.abs(den)<.00001)continue;let x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(d.w-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(d.h-1,Math.ceil(Math.max(ay,by,cy)));
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let j=y*d.w+x;if(!d.mask[j])continue;let u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den,w=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den,q=1-u-w;if(u>=-.015&&w>=-.015&&q>=-.015)map[j]=Math.min(1,Math.max(0,u*zs[ids[0]]+w*zs[ids[1]]+q*zs[ids[2]]));}}
 d.xmap=map;
}
function paintTo(hex,p){if(!hex)return;let target=new THREE.Color(hex),rgb=[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
 for(const d of paintData){if(!d.ctx){if(d.mat.color&&d.base)d.mat.color.copy(d.base).lerp(target,p);continue;}let out=d.ctx.createImageData(d.w,d.h);let src=d.base.data,dst=out.data;dst.set(src);let old=paintFrom&&paintFrom!==hex?[parseInt(paintFrom.slice(1,3),16),parseInt(paintFrom.slice(3,5),16),parseInt(paintFrom.slice(5,7),16)]:null;
 for(let i=0;i<d.mask.length;i++){let m=d.mask[i];if(!m)continue;let x=d.xmap?.[i]??-1,coverage=p===1?1:paintCoverage&&x>=0?paintCoverage[Math.min(79,Math.floor(x*80))]:p;let lum=(src[4*i]*.21+src[4*i+1]*.72+src[4*i+2]*.07)/180+.20;lum=Math.min(1.3,Math.max(.45,lum));for(let j=0;j<3;j++){let v=old?old[j]*lum:src[4*i+j];dst[4*i+j]=v*(1-m*coverage)+rgb[j]*lum*m*coverage;}}
 d.ctx.putImageData(out,0,0);d.tex.needsUpdate=true;
 }draw()}
let doorRotation=null,doorStage=0,oldPanel=null,doorStand=null;
function panelTint(style){return {red:0xdb5148,blue:0x3c91c5,cream:0xefe1be,dark:0x4a5960}[style];}
function panelMaterial(m,style){let v=m.clone(),c=panelTint(style);if(c!==undefined&&!/glass|tire|trim|rim|hubcap|rubber|charcoal|handle|window|black/i.test(v.name)){v.color.setHex(c);v.map=null;v.needsUpdate=true;}return v;}
function doorStyle(style){if(!door)return;for(let [o,source] of doorOriginal){let current=Array.isArray(o.material)?o.material:[o.material],base=Array.isArray(source)?source:[source];for(let m of current)if(!base.includes(m))m.dispose();o.material=style==='original'?source:(Array.isArray(source)?base.map(m=>panelMaterial(m,style)):panelMaterial(base[0],style));}}
function doorCenter(){if(!door)return null;return new THREE.Box3().setFromObject(door).getCenter(new THREE.Vector3());}
function doorPose(open){let p=doorOrigin.clone(),r=doorRotation.clone(),n=door.name.toLowerCase();if(open){
 if(n.endsWith('rear_door'))r.y+=1.68;
 else if(n.endsWith('tailgate'))r.x-=1.12;
 else if(n.endsWith('sliding_door')){p.x-=.15;p.z-=.78;}
 else if(n.endsWith('front_door'))r.y-=.95;
 else if(n.endsWith('roof_tent'))r.x+=.37;
 else if(n.endsWith('ladder')){p.y+=.36;r.x-=.12;}
 else if(n.endsWith('fork_carriage'))p.y+=.46;
 }
 return {p,r};
}
function tweenPose(o,to,ms){let p=o.position.clone(),q=o.quaternion.clone(),target=new THREE.Quaternion().setFromEuler(to.r);return anim(ms,t=>{o.position.copy(p).lerp(to.p,t);o.quaternion.copy(q).slerp(target,t);});}
function removedPose(){let p=doorOrigin.clone(),r=doorRotation.clone(),n=door.name.toLowerCase(),s=carBox.getSize(new THREE.Vector3());
 // Maintain horizontal position on a real padded support next to the relevant end.
 if(/rear_door|tailgate/.test(n)){p.z-=Math.max(.75,s.z*.19);p.x+=s.x*.38;p.y=Math.max(.32,doorOrigin.y*.70);}
 else if(/front_door|fork_carriage/.test(n)){p.z+=Math.max(.75,s.z*.18);p.x-=s.x*.22;p.y=Math.max(.32,doorOrigin.y*.65);}
 else if(/roof_tent|ladder/.test(n)){p.x-=s.x*.86;p.y=Math.max(.28,doorOrigin.y*.20);}
 else {p.x-=Math.max(.6,s.x*.44);p.z-=s.z*.20;p.y=Math.max(.32,doorOrigin.y*.78);}
 return {p,r};
}
function removeStand(){if(doorStand){doorStand.removeFromParent();dispose(doorStand);doorStand=null}if(oldPanel){oldPanel.removeFromParent();oldPanel.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});oldPanel=null}}
function createStand(){if(!door)return;let b=new THREE.Box3().setFromObject(door),size=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());let w=Math.max(.32,Math.min(1.6,size.x+.2)),d=Math.max(.32,Math.min(2.6,size.z+.2)),height=Math.max(.16,b.min.y-.04);doorStand=new THREE.Group();doorStand.add(box(w,.10,d,0x405b5a,0,.05,0),box(w,.07,d,0x7d9690,0,height,0));for(let x of [-1,1])doorStand.add(box(.08,height,.08,0x506969,x*w*.35,height/2,0));doorStand.position.set(c.x,0,c.z);root.add(doorStand);}
async function openDoor(){if(working||!door||step!==0)return;working=true;hand(null);await setView(doorView());sound();await tweenPose(door,doorPose(true),530);doorStage=1;step=1;working=false;renderUI();hand(doorCenter());announce('Сними открытую деталь');}
async function removeDoor(){if(working||!door||step!==1)return;working=true;hand(null);sound();await tweenPose(door,removedPose(),620);createStand();oldPanel=door.clone(true);oldPanel.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()});door.parent.add(oldPanel);door.visible=false;doorRemoved=true;doorStage=2;working=false;step=2;renderUI();announce('Установи новую деталь');}
async function installDoor(style){if(working||!doorRemoved||step!==2)return;working=true;hand(null);sound();doorStyle(style);door.visible=true;let start=removedPose();door.position.copy(start.p);door.rotation.copy(start.r);
 // Old part rests on stand; move it out of the way as the replacement goes to the same mounting point.
 if(oldPanel){let old=oldPanel,oldPos=old.position.clone();anim(430,p=>{old.position.copy(oldPos).add(new THREE.Vector3(-p*.5,0,-p*.3));old.scale.setScalar(1-.8*p)});}
 await tweenPose(door,doorPose(true),650);removeStand();doorRemoved=false;doorStage=3;state.door=style;persist();working=false;step=3;renderUI();hand(doorCenter());announce('Закрой новую деталь');}
async function closeDoor(){if(working||!door||step!==3)return;working=true;hand(null);sound('done');await tweenPose(door,doorPose(false),530);doorStage=0;step=0;working=false;renderUI();burst();}
function legacyAttachPoint(t){let s=carBox.getSize(new THREE.Vector3()),cen=carBox.getCenter(new THREE.Vector3());let isPickup=['pickup-truck','vintage-truck'].includes(state.name);let roofY=s.y+(state.name==='off-road-4x4'?-.30:state.name==='fire-truck'?-.30:state.name==='camper-van'?-.16:0);
 let y=t==='winch'||t==='plow'?Math.max(.22,s.y*.22):t==='trailer'?.40:t==='cargo'&&isPickup?s.y*.48:roofY+.025;let z=t==='winch'||t==='plow'?carBox.max.z-.06:t==='trailer'?carBox.min.z-.05:t==='cargo'&&isPickup?carBox.min.z+s.z*.20:cen.z;
 return new THREE.Vector3(0,y,z);}
function legacyMakeExtra(t){let s=carBox.getSize(new THREE.Vector3()),g=new THREE.Group(),w=Math.min(s.x*.73,1.3),l=Math.min(s.z*.32,1.3),dark=0x465958;
 if(t==='rack'){g.add(box(w,.10,l,0x384849));for(let i=0;i<5;i++)g.add(box(w,.04,.055,0xaac0b9,0,.1,(i-2)*l/5));g.add(box(.07,.16,l,dark,-w/2,.12,0));g.add(box(.07,.16,l,dark,w/2,.12,0));g.add(box(w,.16,.07,dark,0,.12,-l/2));g.add(box(w,.16,.07,dark,0,.12,l/2))}
 if(t==='cargo'){let sz=Math.min(w*.8,.85);g.add(box(sz,.48,Math.min(l,.8),0xba864b,0,.24,0));for(let i of [-1,1])g.add(box(sz+.02,.05,Math.min(l,.8)+.02,0xd4ac70,0,.23+i*.15,0));}
 if(t==='light'){g.add(box(w*.73,.10,.27,0x364b53,0,.05,0));g.add(box(w*.30,.16,.25,0xf25a50,-w*.17,.19,0));g.add(box(w*.30,.16,.25,0x398fd0,w*.17,.19,0))}
 if(t==='winch'){g.add(box(w*.55,.26,.27,0x3f5154));let c=cyl(.12,.12,w*.37,0x9aa9a5);c.rotation.z=Math.PI/2;c.position.z=.19;g.add(c);g.add(box(.11,.12,.20,0xffd06a,0,-.08,.32))}
 if(t==='plow'){let p=box(w*1.05,.48,.12,0xdca749,0,-.02,.37);p.rotation.x=-.22;g.add(p);g.add(box(w*.84,.09,.42,0x5f6e68,0,-.20,.12))}
 if(t==='trailer'){g.add(box(w,.12,1.1,0x43504c,0,0,-.93));g.add(box(w,.42,1.05,0xb49468,0,.28,-.93));g.add(box(.10,.10,.5,0x576965,0,0,-.25));for(let sign of [-1,1]){let wh=wheelGeometry(.26,.16,'steel');wh.position.set(sign*w*.53,-.11,-1.02);g.add(wh)}}
 if(t==='flag'){g.add(box(.055,.65,.055,0x586968,-w*.3,.33,0));g.add(box(.04,.25,.42,0xec6a42,-w*.3,.53,.2));g.add(box(.045,.12,.20,0xf1dfae,-w*.3,.59,.1))}
 if(t==='ladder'){let ll=Math.min(s.z*.53,2);for(let x of [-.19,.19])g.add(box(.06,.07,ll,0x8caaa8,x,.10,0));for(let i=0;i<6;i++)g.add(box(.42,.055,.05,0xb9c9c3,0,.10,(i-2.5)*ll/6))}
 g.position.copy(attachPoint(t));g.userData.extra=t;return g;
}
// Model-space face/bumper coordinates from the author meshes. Front/rear attachment axes
// are deliberately independent of the model's total bounds (which may contain a spare or a rack).
const mounts={
 'off-road-4x4':{front:[.60,2.38],rear:[.58,-2.14],panel:[1.14,-2.055],roof:2.22,width:1.68},
 'pickup-truck':{front:[.56,2.57],rear:[.55,-2.62],panel:[1.22,-2.49],roof:1.94,width:1.66},
 'suv':{front:[.52,2.28],rear:[.49,-2.29],panel:[1.04,-2.19],roof:1.78,width:1.66},
 'monster-truck':{front:[1.05,2.24],rear:[1.02,-2.22],panel:[1.62,-2.20],roof:2.60,width:1.60},
 'dune-buggy':{front:[.43,1.55],rear:[.42,-1.62],panel:[.74,-1.52],roof:1.49,width:1.47},
 'vintage-truck':{front:[.54,2.63],rear:[.55,-2.67],panel:[1.16,-2.58],roof:1.98,width:1.56},
};
const detailedExtras=new Set(['bullbar','steelbumper','spotlights','recovery','sparecarrier','rearladder','jerrycans','towhitch','rearbumper']);
function tube(a,b,r,color=0x374245){
 let va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),d=vb.clone().sub(va),o=cyl(r,r,d.length(),color,14);o.position.copy(va.add(vb).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;
}
function ball(r,c,x=0,y=0,z=0){let m=new THREE.Mesh(new THREE.SphereGeometry(r,16,10),material(c,.3,.38));m.position.set(x,y,z);return m;}
function rails(g,points,r,c,round=true){for(let i=1;i<points.length;i++)g.add(tube(points[i-1],points[i],r,c));if(round)for(let p of points)g.add(ball(r,c,...p));}
function bolt(g,x,y,z,c=0xa9b8b8,dir=1){let o=cyl(.024,.024,.025,c,8);o.rotation.x=Math.PI/2;o.position.set(x,y,z+dir*.016);g.add(o);}
function mountAt(t){
 let m=mounts[state.name],s=carBox.getSize(new THREE.Vector3());
 if(!m)return legacyAttachPoint(t);
 if(['sparecarrier','rearladder','jerrycans'].includes(t))return new THREE.Vector3(0,m.panel[0],m.panel[1]);
 if(extraZone(t)==='rear')return new THREE.Vector3(0,m.rear[0],m.rear[1]);
 if(extraZone(t)==='front')return new THREE.Vector3(0,m.front[0],m.front[1]);
 return legacyAttachPoint(t);
}
function camperShell(profile,width,color){
 let shape=new THREE.Shape();profile(shape);
 let geo=new THREE.ExtrudeGeometry(shape,{depth:width-.06,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.03,bevelThickness:.03,curveSegments:18});
 geo.translate(0,0,-(width-.06)/2);geo.rotateY(Math.PI/2);
 return new THREE.Mesh(geo,material(color,.06,.47));
}
function makeTowVehicle(t,m,w){
 let g=new THREE.Group(),dark=0x344246,metal=0xa7bab8,boxColor=0x849b82,exp=t==='expedition',drop=t==='teardrop',van=t==='caravan';
 // Keep real camper dimensions relative to this vehicle, while independently solving
 // the hitch at the same mount and the wheel axle at its actual height above the ground.
 let vehicleWidth=carBox.getSize(new THREE.Vector3()).x;
 let bodyW=t==='trailer'?Math.min(w*.90,1.50):vehicleWidth*(van?1.08:exp?.96:.84);
 let r=exp?.39:van?.35:drop?.32:.27,wheelW=exp?.24:van?.20:.17;
 if(m.rear[0]>.80)r*=1.17;
 let y0=-m.rear[0],bed=y0+(exp?.71:van?.55:drop?.50:.44);
 let bodyFront=-.93,baseEnd=van?-2.76:drop?-2.51:exp?-2.53:-2.42,baseL=bodyFront-baseEnd;
 let lengthFactor=van?1.88:exp?1.75:drop?1.47:1,heightFactor=van?1.43:exp?1.31:drop?1.12:1;
 let bodyEnd=bodyFront-baseL*lengthFactor,L=bodyFront-bodyEnd,mid=(bodyFront+bodyEnd)/2,axleZ=bodyFront-L*.55;
 const cabinMid=(bodyFront+baseEnd)/2;
 // Both A-frame beams meet the vehicle's actual hitch ball at -0.48.
 for(let q of [-1,1]){g.add(tube([q*bodyW*.35,bed-.10,bodyFront-.12],[0,-.045,-.49],.045,dark),box(.09,.10,L,dark,q*bodyW*.35,bed-.08,mid))}
 g.add(box(bodyW*.85,.09,.13,dark,0,bed-.10,axleZ),box(.14,.12,.19,metal,0,-.045,-.53),box(.16,.05,.22,dark,0,.03,-.52));
 // The folding jack wheel and its clamp sit against one drawbar, not underneath as a floating prop.
 g.add(tube([-.23,bed-.04,-.83],[-.23,bed+.15,-.83],.04,metal),tube([-.23,bed+.15,-.83],[-.08,bed+.15,-.83],.024,dark));
 let jockey=wheelGeometry(.10,.055,'steel');jockey.position.set(-.23,bed-.07,-.83);g.add(jockey);
 g.add(box(bodyW,.12,L,dark,0,bed,mid));
 for(let q of [-1,1]){
  let x=q*(bodyW*.50+.05),wh=wheelGeometry(r,wheelW,exp?'crawler':'allterrain');wh.position.set(x,y0+r,axleZ);g.add(wh);
  // Individual steel fender with rounded arch, two mounting struts and a mud flap.
  for(let i=0;i<10;i++){let a=Math.PI*i/10,b=Math.PI*(i+1)/10,r2=r+.055;
   let y1=y0+r+Math.sin(a)*r2,z1=axleZ+Math.cos(a)*r2,y2=y0+r+Math.sin(b)*r2,z2=axleZ+Math.cos(b)*r2;
   let plate=box(wheelW+.12,.045,Math.hypot(y2-y1,z2-z1)+.018,dark,x,(y1+y2)/2,(z1+z2)/2);plate.rotation.x=-Math.atan2(y2-y1,z2-z1);g.add(plate)
  }
  g.add(box(wheelW+.09,.15,.035,0x263336,x,y0+r-.07,axleZ-r-.07));
 }
 if(t==='trailer'){
  // Open, visibly empty cargo bed, with distinct front/rear boards and folded corners.
  g.add(box(bodyW*.93,.04,L*.93,0xb0a895,0,bed+.07,mid));
  for(let q of [-1,1]){g.add(box(.07,.38,L,boxColor,q*(bodyW/2-.035),bed+.24,mid),box(.09,.065,L+.04,dark,q*(bodyW/2-.035),bed+.45,mid));
   for(let z of [bodyEnd+.04,mid,bodyFront-.04])g.add(box(.105,.38,.07,dark,q*(bodyW/2-.02),bed+.23,z));}
  for(let z of [bodyFront-.03,bodyEnd+.03]){g.add(box(bodyW,.37,.075,boxColor,0,bed+.23,z),box(bodyW,.055,.10,dark,0,bed+.43,z));}
  for(let q of [-1,1])g.add(box(.13,.04,.05,metal,q*bodyW*.31,bed+.32,bodyEnd-.035));
 }else{
  const cabin=new THREE.Group();cabin.scale.set(1,heightFactor,lengthFactor);cabin.position.set(0,bed*(1-heightFactor),bodyFront*(1-lengthFactor));g.add(cabin);
  const c=drop?0xe8c69a:exp?0x69887b:0xf2ead3,trim=drop?0x6e8d92:exp?0x374b47:0x669da2;
  let shell=camperShell(sh=>{let a=-bodyFront,b=-baseEnd,start=bed+.06;sh.moveTo(a,start);sh.lineTo(b,start);
   if(drop){sh.bezierCurveTo(b+.07,start+.25,b-.15,start+.78,b-.53,start+1.10);sh.bezierCurveTo(a+.72,start+1.23,a+.08,start+1.13,a-.02,start+.76);sh.lineTo(a,start);}
   else if(van){sh.lineTo(b,start+1.10);sh.quadraticCurveTo(b,start+1.39,b-.24,start+1.39);sh.lineTo(a+.23,start+1.39);sh.quadraticCurveTo(a-.13,start+1.30,a-.13,start+.90);sh.lineTo(a,start);}
   else{sh.lineTo(b,start+1.13);sh.lineTo(b-.13,start+1.32);sh.lineTo(a+.16,start+1.32);sh.lineTo(a-.08,start+1.06);sh.lineTo(a,start);}sh.closePath();},bodyW,c);cabin.add(shell);
  // Side door and actual dark window panels on both sides; no detached pictograms.
  for(let q of [-1,1]){
   let x=q*(bodyW*.50+.012),h=drop?.66:exp?.87:1.04,z=drop?-1.49:exp?-1.35:-1.34,dw=drop?.49:.49;
   cabin.add(box(.035,h,dw,trim,x,bed+.10+h/2,z),box(.041,h-.045,dw-.045,c,x+q*.018,bed+.10+h/2,z));
   cabin.add(box(.045,drop?.26:.31,dw*.75,0x354e53,x+q*.038,bed+.20+h*.68,z),box(.049,.02,dw*.72,0x78979a,x+q*.041,bed+.20+h*.68+.10,z));
   cabin.add(box(.065,.065,.09,metal,x+q*.045,bed+.10+h*.36,z-dw*.29));
   if(!drop)cabin.add(box(.043,.39,van?.60:.48,0x46676d,x,bed+.87,baseEnd+.43),box(.047,.031,van?.58:.46,0x8db7b5,x+q*.015,bed+1.03,baseEnd+.43),box(.045,.15,baseL-.08,trim,x,bed+.26,cabinMid));
   if(exp){cabin.add(box(.10,.54,.27,0xd18c52,x,bed+.49,baseEnd+.16),box(.13,.05,.29,dark,x,bed+.71,baseEnd+.16));}
  }
  if(exp){for(let q of [-1,1])cabin.add(box(.052,.15,baseL*.66,dark,q*bodyW*.43,bed+1.47,cabinMid));for(let i=0;i<4;i++)cabin.add(box(bodyW*.87,.046,.06,dark,0,bed+1.48,cabinMid+(i-1.5)*.24));let spare=wheelGeometry(.34,.21,'crawler');spare.rotation.y=Math.PI/2;spare.position.set(0,bed+.64*heightFactor,bodyEnd-.13);g.add(spare);}
  if(van)cabin.add(box(.46,.13,.48,0xd1d8cc,0,bed+1.53,cabinMid));
 }
 // Explicit bumper/tail lamps, front box and short drawbar chain.
 g.add(box(bodyW,.10,.10,dark,0,bed-.035,bodyEnd-.04));
 for(let q of [-1,1])g.add(box(.16,.09,.035,0xc35346,q*bodyW*.39,bed+.06,bodyEnd-.08));
 g.add(box(.23,.095,.03,0xd9d8c8,0,bed+.06,bodyEnd-.08));
 rails(g,[[-.079,-.055,-.49],[-.15,-.19,-.60],[-.28,bed-.08,-.83]],.014,metal);
 return g;
}
function gearModel(t){
 let m=mounts[state.name],g=new THREE.Group(),w=m?.width||1.5,dark=0x384447,black=0x293438,silver=0x9eaeae,amber=0xe6af4a;if(towTypes.includes(t)&&m){g=makeTowVehicle(t,m,w);g.position.copy(mountAt(t));g.userData.extra=t;return g;}
 if(t==='steelbumper'||t==='rearbumper'){
  let z=t==='rearbumper'?-1:1;
  g.add(box(w,.23,.22,dark,0,-.015,z*.13),box(w*.74,.08,.28,black,0,-.13,z*.10));
  for(let q of [-1,1]){let wing=box(w*.21,.19,.28,dark,q*w*.41,.025,z*.08);wing.rotation.y=-q*z*.18;g.add(wing,box(.075,.12,.19,silver,q*w*.35,-.06,z*.28));bolt(g,q*w*.30,.055,z*.245,silver,z)}
 }
 if(t==='bullbar'){
  // Full-width chassis mounts and continuous rounded guards, protected headlights remain visible.
  g.add(box(w*.95,.17,.12,black,0,-.06,.16));
  for(let q of [-1,1])g.add(box(.14,.20,.27,dark,q*w*.38,0,.03));
  let h=state.name==='monster-truck'?.46:state.name==='dune-buggy'?.34:.53;
  rails(g,[[-w*.47,.02,.22],[-w*.51,.18,.26],[-w*.43,h*.85,.23],[-w*.25,h,.20],[w*.25,h,.20],[w*.43,h*.85,.23],[w*.51,.18,.26],[w*.47,.02,.22]],.055,black);
  rails(g,[[-w*.37,.12,.27],[w*.37,.12,.27]],.046,silver);
  for(let q of [-1,1]){g.add(tube([q*w*.22,-.04,.23],[q*w*.22,h,.20],.04,dark));bolt(g,q*w*.38,-.03,.22)}
 }
 if(t==='winch'){
  g.add(box(w*.48,.12,.36,black,0,-.075,.18),box(w*.34,.21,.23,dark,0,.08,.20));
  let spool=cyl(.082,.082,w*.25,silver,24);spool.rotation.z=Math.PI/2;spool.position.set(0,.08,.35);g.add(spool);
  for(let i=0;i<9;i++){let c=cyl(.089,.089,.018,0x687979,22);c.rotation.z=Math.PI/2;c.position.set((i-4)*w*.024,.08,.35);g.add(c)}
  for(let q of [-1,1])g.add(box(.06,.22,.21,dark,q*w*.17,.08,.31));
  g.add(box(.30,.105,.065,silver,0,-.025,.43),box(.23,.044,.069,black,0,-.025,.467),tube([0,-.025,.49],[.08,-.14,.53],.021,amber));
  rails(g,[[.08,-.14,.53],[.08,-.23,.53],[.16,-.25,.53],[.21,-.19,.53]],.03,amber);
 }
 if(t==='spotlights'){
  let h=state.name==='monster-truck'?.41:state.name==='dune-buggy'?.25:.46;
  for(let q of [-1,1]){let x=q*w*.21;g.add(box(.13,.25,.19,black,x,h-.18,.10));let lamp=cyl(.135,.135,.11,black,32);lamp.rotation.x=Math.PI/2;lamp.position.set(x,h,.25);g.add(lamp);let lens=cyl(.11,.11,.022,0xf5df9a,32);lens.rotation.x=Math.PI/2;lens.position.set(x,h,.315);lens.userData.lightLens=true;g.add(lens);for(let dx of [-.043,.043])g.add(box(.011,.17,.012,0xc0ad76,x+dx,h,.332));}
 }
 if(t==='recovery'){
  for(let q of [-1,1]){let x=q*w*.39;g.add(box(.20,.10,.27,black,x,-.16,.11));rails(g,[[x-.06,-.12,.28],[x-.10,-.23,.35],[x,-.30,.36],[x+.10,-.23,.35],[x+.06,-.12,.28]],.031,0xc35b3f);bolt(g,x,-.10,.25)}
 }
 if(t==='sparecarrier'){
  // A rear swing-away assembly with chassis hinges and a wheel carrier. Keep the track
  // width compact so ladder and cans can coexist on the rear corners.
  let rr=Math.min(.52,(w-.63)*.48);g.add(box(w*.79,.12,.10,black,0,-.40,-.22));
  for(let q of [-1,1]){let x=q*w*.40;g.add(box(.14,.22,.30,dark,x,-.39,-.06));bolt(g,x,-.33,-.24,silver,-1)}
  rails(g,[[w*.40,-.42,-.22],[w*.40,.03,-.23],[.10,.16,-.23],[-w*.34,-.32,-.22]],.045,dark);
  g.add(box(.30,.27,.15,dark,0,0,-.28));
  let wh=wheelGeometry(rr,.28,'crawler');wh.rotation.y=Math.PI/2;wh.position.set(0,.02,-.46);g.add(wh);
  let pin=cyl(.045,.045,.30,silver,12);pin.position.set(w*.40,-.32,-.22);g.add(pin);
 }
 if(t==='rearladder'){
  let isPick=/pickup|vintage/.test(state.name),x=-w*.39,top=isPick?.26:Math.min(1.05,(m?.roof||2)-m.panel[0]+.02),bottom=isPick?-.83:-.69;
  // Short bed-access steps on pickups, taller vertical roof ladder on closed-body 4x4s.
  for(let q of [-1,1]){let xx=x+q*.145;rails(g,[[xx,bottom,-.33],[xx,bottom+.10,-.22],[xx,top-.10,-.22],[xx,top,-.08]],.035,silver);g.add(box(.08,.10,.32,dark,xx,bottom+.03,-.08),box(.08,.09,.19,dark,xx,top-.035,-.005))}
  let rungs=isPick?4:6;for(let i=0;i<rungs;i++){let y=bottom+.14+(top-bottom-.25)*i/(rungs-1);g.add(box(.28,.047,.085,dark,x,y,-.235));}
 }
 if(t==='jerrycans'){
  let x=w*.39,y=-.04,zc=-.18,c=0xc16d3e;g.add(box(.36,.09,.28,dark,x,y-.25,zc),box(.08,.50,.10,dark,x-.17,y,zc+.07),box(.08,.50,.10,dark,x+.17,y,zc+.07));
  g.add(box(.30,.43,.20,c,x,y,zc-.07),box(.28,.055,.21,c,x,y+.22,zc-.07));
  rails(g,[[x-.11,y+.21,zc-.07],[x-.11,y+.29,zc-.07],[x+.055,y+.29,zc-.07],[x+.055,y+.21,zc-.07]],.027,c);
  let cap=cyl(.045,.045,.055,black,16);cap.position.set(x+.105,y+.253,zc-.07);g.add(cap);
  for(let q of [-1,1]){let rib=box(.026,.29,.018,0x985032,x,y,zc-.177);rib.rotation.z=q*.60;g.add(rib);}
  g.add(box(.32,.048,.025,black,x,y-.14,zc-.178),box(.32,.043,.025,black,x,y+.11,zc-.178),box(.058,.09,.03,silver,x+.10,y+.11,zc-.197));
 }
 if(t==='towhitch'){
  g.add(box(w*.57,.09,.13,black,0,-.15,-.02),box(.17,.17,.19,dark,0,-.18,-.17),box(.10,.10,.32,silver,0,-.19,-.30));
  g.add(tube([0,-.19,-.43],[0,-.06,-.48],.049,silver),ball(.078,silver,0,-.04,-.48));for(let q of [-1,1])bolt(g,q*.068,-.16,-.27,silver,-1);
 }
 g.position.copy(mountAt(t));g.userData.extra=t;return g;
}
function allowedExtras(){
 let n=state.name,base=n==='off-road-4x4'?['light','flag']:['rack','light','flag'];
 if([...truckModels,'tractor','forklift'].includes(n))base.push('winch','plow','trailer');else if(!['sports-car','coupe','tuk-tuk','golf-cart'].includes(n))base.push('trailer');
 if(['pickup-truck','vintage-truck','tractor','off-road-4x4','camper-van','delivery-van','forklift'].includes(n))base.push('cargo');
 if(['fire-truck','delivery-van','pickup-truck'].includes(n))base.push('ladder');
 if(truckModels.includes(n)){
  base.push('bullbar','steelbumper','spotlights','recovery','towhitch','rearbumper');
  if(['off-road-4x4','suv','pickup-truck','vintage-truck'].includes(n))base.push('sparecarrier','rearladder','jerrycans','teardrop','expedition','caravan');
 }
 return base;
}
function attachPoint(t){return mounts[state.name]&&('winch'===t||detailedExtras.has(t)||t==='plow'||towTypes.includes(t))?mountAt(t):legacyAttachPoint(t);}
function makeExtra(t){if(detailedExtras.has(t)||mounts[state.name]&&(t==='winch'||towTypes.includes(t)))return gearModel(t);let o=legacyMakeExtra(t);o.position.copy(attachPoint(t));return o;}
function refreshExtras(){
 if(towShadow){towShadow.removeFromParent();towShadow.geometry.dispose();towShadow.material.dispose();towShadow=null;}
 for(let o of Object.values(accessoryObjects)){o.removeFromParent();dispose(o)}
 accessoryObjects={};
 // The four-wheel-drive's stock spare is genuinely removable, rather than a second tyre
 // visibly overlapping the replacement on its original rear door.
 for(let o of stockSpare)o.visible=!state.extra.includes('sparecarrier');
 if(mounts[state.name]&&state.extra.some(t=>towTypes.includes(t))&&!state.extra.includes('towhitch'))state.extra.push('towhitch');
 for(const t of state.extra.filter(t=>allowedExtras().includes(t))){let o=makeExtra(t);car.add(o);if(door&&state.name==='off-road-4x4'&&['sparecarrier','rearladder','jerrycans'].includes(t))door.attach(o);accessoryObjects[t]=o;}
 let tow=towTypes.map(t=>accessoryObjects[t]).find(Boolean);if(tow&&mounts[state.name]){tow.updateWorldMatrix(true,true);let bb=new THREE.Box3().setFromObject(tow),sz=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3());towShadow=new THREE.Mesh(new THREE.PlaneGeometry(sz.x*1.25,sz.z*1.06),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));towShadow.rotation.x=-Math.PI/2;towShadow.position.set(c.x,.005,c.z);root.add(towShadow)}
 draw();
}
async function loadCar(n,savedState=null){if(!renderer){$('#fallback').innerHTML=pic(n);return}let token=++gen;loading=true;$('#loading').hidden=false;clearStickers();stickerPick=null;working=false;animated=[];activeSpin=false;modeGeneration++;step=0;axle=null;wheelFocus=0;doorRemoved=false;doorStage=0;lift=0;mode='home';extraArea='front';clearCanvasGesture();cameraMove++;viewAngle=sceneEl.clientWidth<sceneEl.clientHeight?.73:.45;viewElevation=sceneEl.clientWidth<sceneEl.clientHeight?.27:.22;viewZoom=1;paintPick=null;paintProgress=0;paintActive=false;if(detached)detached.removeFromParent();detached=null;lights=false;sceneEl.classList.remove('headlights-on');lampMeshes=[];lampMaterials=[];oldPanel=null;doorStand=null;state=clean(savedState||((state.name===n)?state:makeState(n)));delete state.thumbnail;state.name=n;loaded='';removeStand();if(car){car.traverse(o=>{if(o.isMesh)for(let m of Array.isArray(o.material)?o.material:[o.material])if(m.emissiveMap&&Array.from(lampTextureCache.values()).includes(m.emissiveMap))m.emissiveMap=null;});root.remove(car);dispose(car)}if(jack){root.remove(jack);dispose(jack);jack=null}if(hub){hub.removeFromParent();hub=null}for(let o of [...root.children])root.remove(o);let asset;try{asset=await loader.loadAsync('assets/models/'+n+'.glb')}catch(e){if(token===gen){loading=false;$('#loading').hidden=true;$('#fallback').hidden=false;$('#fallback').innerHTML=pic(n);console.error(e);}return}
 if(token!==gen){dispose(asset.scene);return}$('#fallback').hidden=true;car=asset.scene;root.add(car);carBox=new THREE.Box3().setFromObject(car);inspectModel();makeCarShadows();await setupPaint(token);if(token!==gen)return;paintFrom=null;if(state.color)paintTo(state.color,1);for(const k of ['front','rear'])if(state.wheels[k]!=='original')replaceWheel(k,state.wheels[k]);if(state.door!=='original')doorStyle(state.door);refreshExtras();rebuildStickers();loaded=n;loading=false;$('#loading').hidden=true;persist();renderUI();resize();checkMission();}
function announce(t){$('#announce').textContent=t;}
function project(v){let r=sceneEl.getBoundingClientRect(),p=v.clone().project(camera);return {x:(p.x+1)*r.width/2,y:(1-p.y)*r.height/2};}
function hand(v){const h=$('#hand');if(!v){h.hidden=true;return}let p=project(v);h.style.left=(p.x+8)+'px';h.style.top=(p.y+10)+'px';h.hidden=false;}
function wheelPoint(k){let metas=wheelMeta[k]||[];if(!metas.length)return null;let m=metas.reduce((a,b)=>(a.pos.x-b.pos.x)*Math.cos(viewAngle)<0?a:b);return car.localToWorld(m.pos.clone())}
function closestAxle(x,y){let res=null,d=Infinity;for(let k of ['front','rear']){let p=wheelPoint(k);if(!p)continue;let s=project(p),radius=wheelMeta[k]?.[0]?.r||.25,upper=project(p.clone().add(new THREE.Vector3(0,radius,0)));let pad=Math.max(30,Math.min(64,Math.hypot(upper.x-s.x,upper.y-s.y)+16));let dst=Math.hypot(s.x-x,s.y-y);if(dst<=pad&&dst<d){d=dst;res=k}}return res}
function makeJack(){
 if(jack){jack.removeFromParent();dispose(jack)}jack=new THREE.Group();
 let s=carBox.getSize(new THREE.Vector3()),z=carBox.getCenter(new THREE.Vector3()).z;
 // Four linked arms, a base, a saddle and a turning handle; all move with the lift.
 let stand=box(.64,.10,.65,0x35484a,0,.05,0),plate=box(.50,.07,.45,0x536568,0,.25,0);
 jack.add(stand,plate);jack.userData.plate=plate;let arms=[];
 for(let i=0;i<4;i++){let arm=box(.085,1,.10,0xdc7935);jack.add(arm);arms.push(arm)}
 let pin=cyl(.075,.075,.36,0x49595a);pin.rotation.z=Math.PI/2;jack.add(pin);
 let rod=box(.10,.09,.75,0x606f70,0,.13,.20);jack.add(rod);
 let knob=box(.13,.21,.10,0xe5a34d,0,.19,.56);jack.add(knob);
 jack.position.set(-s.x*.38,0,z);root.add(jack);jack.userData.arms=arms;jack.userData.pin=pin;jack.userData.rod=rod;jack.userData.knob=knob;
 let rs=wheelMeta.front.concat(wheelMeta.rear).map(x=>x.r);
 // The sill normally lies slightly above a wheel centre. On high-clearance models the saddle is higher.
 let minR=rs.length?Math.min(...rs):s.y*.2;
 let bodyMin=new THREE.Box3();for(let m of paintSurface)bodyMin.union(new THREE.Box3().setFromObject(m));
 let base=Number.isFinite(bodyMin.min.y)?Math.max(minR*.70,bodyMin.min.y):minR;
 jack.userData.base=Math.max(.16,base);updateJack(0);draw();
}
function updateJack(h){
 if(!jack)return;let top=jack.userData.base+h,bot=.10,mid=(top+bot)/2,half=Math.max(.12,.37-(top-bot)*.22),yaxis=new THREE.Vector3(0,1,0);
 let pairs=[[bot,0,mid,-half],[mid,-half,top,0],[bot,0,mid,half],[mid,half,top,0]];
 pairs.forEach((v,i)=>{let x=(i<2?-.07:.07),a=new THREE.Vector3(x,v[0],v[1]),b=new THREE.Vector3(x,v[2],v[3]),d=b.clone().sub(a),arm=jack.userData.arms[i];arm.position.copy(a.add(b).multiplyScalar(.5));arm.quaternion.setFromUnitVectors(yaxis,d.clone().normalize());arm.scale.y=d.length()+.045});
 jack.userData.plate.position.y=top;jack.userData.pin.position.set(0,mid,-half);jack.userData.rod.position.set(0,mid,0);jack.userData.rod.scale.z=half*2/.75+.18;jack.userData.knob.position.set(0,mid+.07,half+.15);
}
function applyLift(h){
 car.position.y=h;
 let t=towTypes.find(x=>accessoryObjects[x]),o=t&&accessoryObjects[t];
 if(o){let base=attachPoint(t);if(mounts[state.name]){let pivot=new THREE.Vector3(0,-.045,-.49),theta=-Math.atan2(h,t==='caravan'?2.35:t==='expedition'?2.15:t==='teardrop'?1.80:1.30);o.rotation.x=theta;o.position.copy(base).add(pivot).sub(pivot.clone().applyAxisAngle(new THREE.Vector3(1,0,0),theta));}
 else{o.position.copy(base);o.position.y-=h;}}
}
async function raiseJack(){if(working||step!==0||!jack)return;working=true;hand(null);await setView('side');sound();let height=Math.max(.24,carBox.getSize(new THREE.Vector3()).y*.16);await anim(490,p=>{lift=height*p;applyLift(lift);updateJack(lift)});working=false;step=1;renderUI();announce('Выбери колесо, которое снять');hand(null);}
async function removeWheel(k){if(working||step!==1||!k||!wheelGroups[k]?.length)return;working=true;axle=k;hand(null);await setView('side');sound();let near=wheelGroups[k].reduce((a,b)=>a.position.x<b.position.x?a:b);let pos=near.position.clone(),clone=near.clone(true);clone.position.copy(pos);car.add(clone);for(let o of wheelGroups[k])o.visible=false;let r=wheelMeta[k][0].r;hub=new THREE.Group();let disk=cyl(r*.65,r*.65,.095,0x939b9e,40);disk.rotation.z=Math.PI/2;hub.add(disk);
 let face=cyl(r*.49,r*.49,.105,0xb7b9b9,40);face.rotation.z=Math.PI/2;face.position.x=-.02;hub.add(face);
 let center=cyl(r*.23,r*.23,.17,0x6f777a,24);center.rotation.z=Math.PI/2;center.position.x=-.045;hub.add(center);
 for(let i=0;i<5;i++){let a=i*2*Math.PI/5,b=cyl(r*.047,r*.047,.065,0xe3e1d7,8);b.rotation.z=Math.PI/2;b.position.set(-.148,Math.cos(a)*r*.34,Math.sin(a)*r*.34);hub.add(b);}
 let caliper=box(r*.22,r*.31,r*.38,0x745a4f,.02,r*.30,r*.42);hub.add(caliper);
 let ring=new THREE.Mesh(new THREE.TorusGeometry(r*.71,r*.018,8,48),new THREE.MeshBasicMaterial({color:0xffc64a}));ring.rotation.y=Math.PI/2;ring.position.x=-.083;hub.add(ring);hub.position.copy(pos);car.add(hub);await anim(470,p=>{clone.position.x=pos.x-p*.6;clone.position.z=pos.z+((k==='front'?carBox.max.z+r*.50:carBox.min.z-r*.50)-pos.z)*p;clone.position.y=pos.y-lift*p;clone.rotation.x=p*(k==='front'?4:-4);});root.attach(clone);detached=clone;draw();step=2;await anim(420,p=>{wheelFocus=p;applyCamera()});working=false;renderUI();announce('Поставь новое колесо');}
async function installWheel(type){if(working||step!==2||!axle)return;working=true;sound();let k=axle;replaceWheel(k,type);let near=wheelGroups[k].reduce((a,b)=>a.position.x<b.position.x?a:b),p0=near.position.clone();await anim(380,p=>{near.position.x=p0.x-(1-p)*.7;near.position.z=p0.z-(1-p)*.85;near.rotation.x=(1-p)*-2;});near.position.copy(p0);if(hub){hub.removeFromParent();dispose(hub);hub=null}state.wheels[k]=type;persist();step=3;await anim(380,p=>{wheelFocus=1-p;applyCamera()});wheelFocus=0;working=false;renderUI();announce('Опусти машину');hand(jack?.position);}
async function lowerJack(){if(working||step!==3)return;working=true;hand(null);let h=lift;sound('done');await anim(460,p=>{applyLift(h*(1-p));updateJack(h*(1-p))});lift=0;working=false;step=0;axle=null;if(detached){let old=detached,oldZ=old.position.z;detached=null;anim(320,p=>{old.position.z=oldZ+(oldZ>0?1:-1)*p;old.scale.setScalar(1-.6*p)}).then(()=>{old.removeFromParent();draw()})}burst();renderUI();checkMission();}
function choosePaint(c){paintPick=c;paintProgress=0;paintFrom=state.color;paintActive=false;paintLast=null;paintCoverage=new Float32Array(80);for(let d of paintData)if(d.ctx)mapPaintX(d);hand(null);renderUI();announce('Проведи пальцем по кузову');}
function paintAt(x,y,first=false){if(!paintPick||!car||!paintSurface.length)return;let rect=sceneEl.getBoundingClientRect(),p=new THREE.Vector2(x/rect.width*2-1,-y/rect.height*2+1),ray=new THREE.Raycaster();ray.setFromCamera(p,camera);let hit=ray.intersectObjects(paintSurface,true).length;if(!hit){ // broad forgiving region near actual body
 let c=project(carBox.getCenter(new THREE.Vector3())),b1=project(new THREE.Vector3(0,carBox.max.y,carBox.min.z)),b2=project(new THREE.Vector3(0,carBox.min.y,carBox.max.z));hit=x>Math.min(b1.x,b2.x)-12&&x<Math.max(b1.x,b2.x)+12&&y>Math.min(b1.y,b2.y)-12&&y<Math.max(b1.y,b2.y)+12;}
 if(!hit)return;let front=project(new THREE.Vector3(0,0,carBox.max.z)).x,back=project(new THREE.Vector3(0,0,carBox.min.z)).x;
 let nx=Math.max(0,Math.min(1,(x-back)/(front-back)));let oldX=paintLast?paintLast.nx:nx;
 for(let i=0;i<80;i++){let d=Math.max(0,Math.min(Math.abs(i/79-oldX),Math.abs(i/79-nx)));if(i/79>=Math.min(nx,oldX)&&i/79<=Math.max(nx,oldX))d=0;paintCoverage[i]=Math.max(paintCoverage[i],Math.min(1,Math.max(0,(.19-d)/.07)));}
 paintLast={x,y,nx};paintProgress=Array.from(paintCoverage).reduce((a,b)=>a+b,0)/80;if(paintProgress>.91)paintProgress=1;
 let brush=$('#brush');brush.hidden=false;brush.style.left=x+'px';brush.style.top=y+'px';brush.innerHTML=toolPhoto('spray',paintPick);
 if(paintProgress-(paintAt.last||0)>.010||paintProgress===1||first){paintAt.last=paintProgress;paintTo(paintPick,paintProgress);}
 if(paintProgress>=1){state.color=paintPick;paintPick=null;paintFrom=null;paintAt.last=0;paintActive=false;$('#brush').hidden=true;persist();sound('done');burst();renderUI();checkMission()}}
async function setExtra(t){
 if(working||!allowedExtras().includes(t)||t==='towhitch'&&state.extra.some(x=>towTypes.includes(x)))return;working=true;hand(null);sound();
 await setView(towTypes.includes(t)&&mounts[state.name]?'tow':extraZone(t));let existing=accessoryObjects[t],zone=extraZone(t),dir=zone==='front'?1:-1;
 const travel=(p)=>zone==='roof'?new THREE.Vector3(0,p*1.0,0):new THREE.Vector3(0,p*.14,dir*p*.85);
 if(existing){
  car.attach(existing);let p0=existing.position.clone();await anim(340,p=>{existing.position.copy(p0).add(travel(p));existing.scale.setScalar(1-.35*p)});
  state.extra=state.extra.filter(x=>x!==t);
 }else{
  let conflict=state.extra.find(x=>extraSlot(x)===extraSlot(t));
  // A snow plow occupies the bumper frame and obstructs a low winch, so clear it first.
  if(t==='plow'&&state.extra.includes('winch'))state.extra=state.extra.filter(x=>x!=='winch');
  if(t==='winch'&&state.extra.includes('plow'))state.extra=state.extra.filter(x=>x!=='plow');
  if(conflict){let old=accessoryObjects[conflict],p0=old?.position.clone();if(old)await anim(260,p=>{old.position.copy(p0).add(travel(p));old.scale.setScalar(1-.35*p)});state.extra=state.extra.filter(x=>x!==conflict)}
  refreshExtras();if(t==='sparecarrier')for(let o of stockSpare)o.visible=false;
  let o=makeExtra(t),dest=o.position.clone();car.add(o);accessoryObjects[t]=o;
  await anim(570,p=>{o.position.copy(dest).add(travel(1-p));o.scale.setScalar(.85+.15*p)});
  state.extra.push(t);
 }
 refreshExtras();working=false;persist();renderUI();resize();burst();checkMission();
}
function doorIcon(c){return icons.door.replace('#4a99b6',c||'#4a99b6')}
function burst(){let el=$('#spark');el.replaceChildren();let c=['#efb94e','#6ab58c','#e67552','#70b8cb'];for(let i=0;i<12;i++){let s=document.createElement('i');s.className='bit';s.style.left='50%';s.style.top='53%';s.style.background=c[i%4];let a=i*Math.PI/6;s.style.setProperty('--dx',Math.cos(a)*(60+Math.random()*65)+'px');s.style.setProperty('--dy',Math.sin(a)*(60+Math.random()*45)+'px');el.append(s)}setTimeout(()=>el.replaceChildren(),880)}
async function finishCurrentRepair(){
 if(working)return false;
 hand(null);
 if(mode==='wheel'&&lift){
  working=true;
  if(step===2&&axle){
    replaceWheel(axle,state.wheels[axle]);if(hub){hub.removeFromParent();dispose(hub);hub=null}
    if(detached){detached.removeFromParent();detached=null}
  }
  let h=lift;await anim(360,p=>{applyLift(h*(1-p));updateJack(h*(1-p))});applyLift(0);lift=0;working=false;
 }
 if(mode==='door'&&door&&doorStage>0){
   working=true;
   if(doorRemoved){doorStyle(state.door);door.visible=true;await tweenPose(door,doorPose(true),450);doorRemoved=false;removeStand();}
   await tweenPose(door,doorPose(false),440);doorStage=0;working=false;
 }
 if(detached){detached.removeFromParent();detached=null;}step=0;axle=null;wheelFocus=0;applyCamera();draw();return true;
}
async function changeMode(m){
 if(loading||working)return;
 if(mode===m){if(mode!=='home')await cancelRepair();return;}
 if(lift||doorStage>0){if(!await finishCurrentRepair())return;}
 if(mode==='paint'&&paintPick){if(state.color)paintTo(state.color,1);else{for(let d of paintData)if(d.ctx){d.ctx.putImageData(d.base,0,0);d.tex.needsUpdate=true;}else if(d.mat.color&&d.base){d.mat.color.copy(d.base);}draw()}}
 if(mode==='test'&&m!=='test'){setLightsOff();activeSpin=false;}
 clearCanvasGesture();mode=m;modeGeneration++;step=0;stickerPick=null;if(mode==='home')announce('');if(mode==='extra'&&!allowedExtras().some(t=>extraZone(t)===extraArea))extraArea=allowedExtras().some(t=>extraZone(t)==='front')?'front':'roof';paintPick=null;paintProgress=0;paintAt.last=0;paintLast=null;hand(null);
 if(jack){jack.removeFromParent();dispose(jack);jack=null;}
 if(mode==='wheel')makeJack();
 working=true;renderUI();await setView(mode==='home'?'home':mode==='door'?doorView():mode==='test'?'front':mode==='extra'?extraArea:'side');working=false;renderUI();
 if(mode==='wheel'&&jack)hand(jack.position);if(mode==='door'&&door)hand(doorCenter());
}
function button(content,label,on,cls='part',opts={}){let b=document.createElement('button');b.className=cls;b.innerHTML=content;b.setAttribute('aria-label',label);if(opts.disabled)b.disabled=true;if(opts.selected)b.classList.add('sel');b.onclick=()=>{if(!b.dataset.dragged)on?.();delete b.dataset.dragged;};if(opts.drag)draggable(b,opts.drag,on);return b}
function dragTarget(kind){if(kind==='wheel'&&axle){let v=wheelPoint(axle);return v?project(v):null}if(kind==='door'&&door){let p=door.position.clone(),q=door.quaternion.clone(),pose=doorPose(true);door.position.copy(pose.p);door.rotation.copy(pose.r);door.updateWorldMatrix(true,true);let v=doorCenter();door.position.copy(p);door.quaternion.copy(q);door.updateWorldMatrix(true,true);return project(v);}if(kind.startsWith('extra:'))return project(car.localToWorld(attachPoint(kind.split(':')[1])));return null}
function draggable(b,kind,on){b.addEventListener('pointerdown',e=>{if(working)return;e.preventDefault();b.setPointerCapture(e.pointerId);drag={b,kind,on,x:e.clientX,y:e.clientY,moved:false};});b.addEventListener('pointermove',e=>{if(drag?.b!==b)return;let d=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);if(d>9){drag.moved=true;let g=$('#ghost');g.hidden=false;g.innerHTML=b.innerHTML;g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';g.style.width='90px';g.style.height='90px';let dst=dragTarget(kind);let ring=$('#dropRing');if(dst){ring.hidden=false;ring.style.left=dst.x+'px';ring.style.top=dst.y+'px';}}});b.addEventListener('pointercancel',()=>{drag=null;$('#ghost').hidden=true;$('#dropRing').hidden=true});b.addEventListener('pointerup',e=>{if(drag?.b!==b)return;let prev=drag;drag=null;$('#ghost').hidden=true;$('#dropRing').hidden=true;b.dataset.dragged='1';setTimeout(()=>delete b.dataset.dragged,350);let r=sceneEl.getBoundingClientRect();if(!prev.moved){on?.();return}let inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;if(inside){if(kind.startsWith('sticker:')){let k=kind.split(':')[1];stickerPick=k;placeSticker(k,e.clientX-r.left,e.clientY-r.top);renderUI();return;}if(kind==='wheel'){let k=closestAxle(e.clientX-r.left,e.clientY-r.top);if(k!==axle)return;}else if(kind==='door'||kind.startsWith('extra:')){let p=dragTarget(kind);if(p&&Math.hypot(e.clientX-r.left-p.x,e.clientY-r.top-p.y)>Math.max(92,r.width*.21))return;}on?.()}else sound();});}
function bindShelfScroll(shelf){
 const vertical=()=>matchMedia('(max-height:500px) and (orientation:landscape)').matches;
 let start=null;
 // Swiping on the wooden ledge, a gap, or an inactive hitch scrolls the same shelf.
 shelf.addEventListener('pointerdown',e=>{if(e.target.closest('.work-part:not([disabled])')||e.button!==0)return;e.preventDefault();shelf.setPointerCapture(e.pointerId);start={id:e.pointerId,x:e.clientX,y:e.clientY};});
 shelf.addEventListener('pointermove',e=>{if(!start||start.id!==e.pointerId)return;if(vertical())shelf.scrollTop-=e.clientY-start.y;else shelf.scrollLeft-=e.clientX-start.x;start.x=e.clientX;start.y=e.clientY;});
 const end=e=>{if(start?.id===e.pointerId)start=null;};shelf.addEventListener('pointerup',end);shelf.addEventListener('pointercancel',end);shelf.addEventListener('lostpointercapture',end);
 shelf.addEventListener('wheel',e=>{if(vertical()||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;if(shelf.scrollWidth>shelf.clientWidth){shelf.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});
}
function bindWorkbenchPart(b,shelf,on,kind){
 let gesture=null;
 const vertical=()=>matchMedia('(max-height:500px) and (orientation:landscape)').matches;
 const stopGhost=()=>{$('#ghost').hidden=true;$('#dropRing').hidden=true;};
 const blockClick=()=>{b.dataset.dragged='1';setTimeout(()=>delete b.dataset.dragged,350);};
 b.addEventListener('pointerdown',e=>{if(working||b.disabled||e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,axis:vertical()?'y':'x',mode:null};});
 b.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;let q=gesture,dx=e.clientX-q.x,dy=e.clientY-q.y;
  if(!q.mode&&Math.hypot(dx,dy)>16){let along=q.axis==='x'?Math.abs(dx):Math.abs(dy),across=q.axis==='x'?Math.abs(dy):Math.abs(dx);q.mode=kind&&across>along*1.1?'drag':'scroll';}
  if(q.mode==='scroll'){if(q.axis==='x')shelf.scrollLeft-=e.clientX-q.lastX;else shelf.scrollTop-=e.clientY-q.lastY;}
  if(q.mode==='drag'){let g=$('#ghost');g.hidden=false;g.innerHTML=b.querySelector('img')?.outerHTML||b.innerHTML;g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';g.style.width='104px';g.style.height='104px';}
  q.lastX=e.clientX;q.lastY=e.clientY;
 });
 const end=(e,cancel=false)=>{if(!gesture||gesture.id!==e.pointerId)return;let q=gesture;gesture=null;stopGhost();blockClick();if(cancel||q.mode==='scroll')return;
  if(!q.mode){on();return;}let r=sceneEl.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
  let x=e.clientX-r.left,y=e.clientY-r.top;
  if(kind.startsWith('sticker:')){let k=kind.split(':')[1];stickerPick=k;placeSticker(k,x,y);renderUI();return;}
  if(kind==='wheel'&&closestAxle(x,y)!==axle)return;
  if(kind==='door'||kind.startsWith('extra:')){let p=dragTarget(kind);if(p&&Math.hypot(x-p.x,y-p.y)>Math.max(92,r.width*.21))return;}
  on();
 };
 b.addEventListener('pointerup',e=>end(e));b.addEventListener('pointercancel',e=>end(e,true));b.addEventListener('lostpointercapture',e=>end(e,true));
}
function steps(n){$('#stepdots').innerHTML=Array.from({length:n},(_,i)=>'<i class="'+(i<step?'done':i===step?'now':'')+'"></i>').join('');}
async function cancelRepair(){if(working)return;await finishCurrentRepair();await changeMode('home');}
const partCache=new Map();
function photographPart(obj,angle=0,large=false,elevation=null){
 let ss=new THREE.Scene(),cc=new THREE.OrthographicCamera(-1,1,1,-1,.01,30),light=new THREE.HemisphereLight(0xfffaf0,0x829caa,2.1),sun=new THREE.DirectionalLight(0xfff4dd,2.7);sun.position.set(-5,7,3);ss.add(light,sun,obj);obj.updateMatrixWorld(true);
 let bb=new THREE.Box3().setFromObject(obj),s=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3()),size=Math.max(s.x,s.y,s.z)*.65;
 cc.left=-size;cc.right=size;cc.top=size;cc.bottom=-size;cc.position.copy(c).add(elevation===null?new THREE.Vector3(-6*Math.cos(angle),2.3,6*Math.sin(angle)+.35):new THREE.Vector3(-6*Math.cos(angle)*Math.cos(elevation),6*Math.sin(elevation),6*Math.sin(angle)*Math.cos(elevation)));cc.lookAt(c);cc.updateProjectionMatrix();
 let n=large?192:112,rt=new THREE.WebGLRenderTarget(n,n,{depthBuffer:true});rt.texture.colorSpace=THREE.SRGBColorSpace;let old=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.clear();renderer.render(ss,cc);let pixels=new Uint8Array(n*n*4);renderer.readRenderTargetPixels(rt,0,0,n,n,pixels);renderer.setRenderTarget(old);rt.dispose();
 let c2=document.createElement('canvas');c2.width=c2.height=n;let ctx=c2.getContext('2d'),im=ctx.createImageData(n,n);for(let y=0;y<n;y++)im.data.set(pixels.subarray((n-1-y)*n*4,(n-y)*n*4),y*n*4);ctx.putImageData(im,0,0);
 if(!large)return c2.toDataURL();
 let minX=n,minY=n,maxX=-1,maxY=-1;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(im.data[(y*n+x)*4+3]>25){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 if(maxX<minX)return c2.toDataURL();
 let margin=7,minx=Math.max(0,minX-margin),miny=Math.max(0,minY-margin),maxx=Math.min(n,maxX+margin+1),maxy=Math.min(n,maxY+margin+1),out=document.createElement('canvas');out.width=maxx-minx;out.height=maxy-miny;out.getContext('2d').drawImage(c2,minx,miny,out.width,out.height,0,0,out.width,out.height);return out.toDataURL(); 
}
function partPhoto(kind,t){
 if(!renderer||!car)return '';let key=kind==='wheel'?kind+t:state.name+kind+t+(kind==='oldwheel'?axle:'');if(partCache.has(key))return partCache.get(key);
 let obj,uri='';
 try{if(kind==='wheel')obj=wheelGeometry(.48,.25,t);else if(kind==='oldwheel'&&detached){obj=detached.clone(true);obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.traverse(m=>{if(m.isMesh)m.material=Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone()})}else if(kind==='extra'){obj=makeExtra(t);obj.position.set(0,0,0)}else if(kind==='door'&&door){
 obj=door.clone(true);for(let o of [...obj.children])if(o.userData.extra)obj.remove(o);obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.visible=true;let originals=doorOriginal.map(x=>x[1]),i=0;obj.traverse(m=>{if(!m.isMesh)return;let src=originals[i++]||m.material;m.material=Array.isArray(src)?src.map(x=>panelMaterial(x,t)):panelMaterial(src,t);});}
 if(obj){uri=photographPart(obj,kind==='door'?(doorView()==='rear'?-1.35:doorView()==='front'?1.35:doorView()==='roof'?.15:0):kind==='extra'?(towTypes.includes(t)?-.40:extraZone(t)==='rear'?-1.10:extraZone(t)==='front'?1.10:.50):kind==='wheel'&&offroadWheelTypes.has(t)?-.58:0,true);if(kind!=='door'&&kind!=='oldwheel')dispose(obj);else obj.traverse(m=>{if(m.isMesh)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose())});}
 }catch(e){console.warn('part thumbnail',e);}
 let result=uri?'<img src="'+uri+'" alt="" draggable="false">':kind==='wheel'?wheelIcon(t):kind==='extra'?extraIcon(t):doorIcon('#4a99b6');partCache.set(key,result);return result
}
function snapshotCar(){let bg=world.background;try{workshop.group.visible=false;world.background=null;draw();let c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;let x=c.getContext('2d',{willReadFrequently:true});x.drawImage(canvas,0,0);let dat=x.getImageData(0,0,c.width,c.height).data,minX=c.width,minY=c.height,maxX=0,maxY=0;for(let y=0;y<c.height;y+=2)for(let i=0;i<c.width;i+=2){if(dat[(y*c.width+i)*4+3]>35){minX=Math.min(minX,i);minY=Math.min(minY,y);maxX=Math.max(maxX,i);maxY=Math.max(maxY,y);}}if(maxX<=minX||maxY<=minY)return null;let out=document.createElement('canvas');out.width=240;out.height=Math.ceil((maxY-minY)/(maxX-minX)*240);out.getContext('2d').drawImage(c,minX,minY,maxX-minX,maxY-minY,0,0,240,out.height);return out.toDataURL('image/webp',.88)}catch{return null}finally{workshop.group.visible=true;world.background=bg;draw()}}
function lampSwitch(on){return icon('<rect x="11" y="12" width="78" height="76" rx="15" fill="#435960" stroke="#2b4146" stroke-width="4"/><rect x="20" y="19" width="60" height="59" rx="10" fill="'+(on?'#547e6e':'#64787b')+'"/><path d="M29 40h18q13 10 0 20H29Z" fill="'+(on?'#fff5b6':'#b8c8c9')+'" stroke="#2d484e" stroke-width="2"/><path d="M55 42h17M55 50h17M55 58h17" stroke="'+(on?'#fff1a0':'#b3c5c6')+'" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="73" r="4" fill="'+(on?'#b8ec85':'#324d53')+'"/>')}
function clearStickers(){for(let o of stickerMeshes){o.removeFromParent();o.geometry.dispose();o.material.dispose()}stickerMeshes=[];}
function rebuildStickers(){
 clearStickers();if(!car)return;car.updateMatrixWorld(true);
 state.stickers.forEach((rec,index)=>{
  let mesh=paintSurface.find(o=>o.name===rec.mesh);if(!mesh||!mesh.geometry)return;
  let p=car.localToWorld(new THREE.Vector3(...rec.pos)),n=new THREE.Vector3(...rec.normal).transformDirection(car.matrixWorld).normalize(),up=Math.abs(n.y)>.80?new THREE.Vector3(0,0,-1):new THREE.Vector3(0,1,0);
  let mat=new THREE.Matrix4().lookAt(p.clone().add(n),p,up),e=new THREE.Euler().setFromRotationMatrix(mat);
  try{
   let geo=new DecalGeometry(mesh,p,e,new THREE.Vector3(rec.size,rec.size,rec.size*.26));if(!geo.attributes.position.count){geo.dispose();return;}
   geo.applyMatrix4(car.matrixWorld.clone().invert());
   let m=new THREE.MeshStandardMaterial({map:stickerTile(rec.kind).tex,transparent:true,alphaTest:.06,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,roughness:.7,metalness:0});
   let o=new THREE.Mesh(geo,m);o.userData.sticker=index;o.renderOrder=3;car.add(o);stickerMeshes.push(o);
  }catch(e){console.warn('sticker',e)}
 });draw();
}
function chooseSticker(k){stickerPick=k;hand(null);renderUI();announce(k==='eraser'?'Коснись наклейки, чтобы убрать':'Коснись кузова, чтобы наклеить');}
function stickerRay(x,y){
 let r=sceneEl.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x/r.width*2-1,-y/r.height*2+1),camera);return ray;
}
function isVisibleMesh(o){while(o){if(!o.visible)return false;o=o.parent}return true}
function placeSticker(k,x,y){
 if(!car||mode!=='sticker'||working||!k)return;let ray=stickerRay(x,y);
 if(k==='eraser'){let hit=ray.intersectObjects(stickerMeshes,true)[0];if(hit){state.stickers.splice(hit.object.userData.sticker,1);rebuildStickers();persist();sound('done')}return}
 let hit=ray.intersectObject(car,true).find(h=>isVisibleMesh(h.object)&&h.object.userData.sticker===undefined);
 if(!hit||!paintSurface.includes(hit.object)||!hit.face)return;
 let pd=paintData.find(d=>d.mesh===hit.object||d.mat===hit.object.material);
 if(pd?.mask&&hit.uv){let ix=Math.round(THREE.MathUtils.clamp(hit.uv.x,0,1)*(pd.w-1)),iy=Math.round(THREE.MathUtils.clamp(hit.uv.y,0,1)*(pd.h-1));if(pd.mask[iy*pd.w+ix]<.40)return;}
 let local=car.worldToLocal(hit.point.clone()),n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld),s=carBox.getSize(new THREE.Vector3());
 // Prefer outward-facing exterior panels; roof, bonnet and sides are available, interior trim is not.
 let outward=Math.abs(local.x)>s.x*.31||local.z>carBox.max.z-s.z*.22||local.z<carBox.min.z+s.z*.18||local.y>carBox.max.y-s.y*.22;
 if(!outward)return;
 let size=THREE.MathUtils.clamp(s.x*.33,.30,.68);let inv=car.matrixWorld.clone().invert();
 state.stickers.push({kind:k,mesh:hit.object.name,pos:local.toArray(),normal:n.transformDirection(inv).toArray(),size});if(state.stickers.length>24)state.stickers.shift();
 rebuildStickers();persist();sound('done');burst();
}
function zoneIcon(a){
 let content='<rect x="14" y="24" rx="14" width="72" height="55" fill="#709e98" stroke="#31555b" stroke-width="4"/><rect x="22" y="17" rx="9" width="56" height="23" fill="#cfe4dc" stroke="#31555b" stroke-width="4"/><rect x="8" y="57" width="10" height="24" rx="4" fill="#33454b"/><rect x="82" y="57" width="10" height="24" rx="4" fill="#33454b"/>';
 if(a==='front')content+='<rect x="22" y="46" width="16" height="12" rx="4" fill="#f3d37a"/><rect x="62" y="46" width="16" height="12" rx="4" fill="#f3d37a"/><path d="M37 64h26m-26 7h26" stroke="#20393d" stroke-width="4" stroke-linecap="round"/>';
 else if(a==='rear')content+='<rect x="19" y="47" width="9" height="18" rx="3" fill="#db6953"/><rect x="72" y="47" width="9" height="18" rx="3" fill="#db6953"/><circle cx="50" cy="58" r="20" fill="#2c3a3b"/><circle cx="50" cy="58" r="9" fill="#c8d4c7"/>';
 else content='<rect x="28" y="8" rx="15" width="44" height="84" fill="#709e98" stroke="#31555b" stroke-width="4"/><path d="M34 22l32 0 M34 73h32" stroke="#dbe8dd" stroke-width="10"/><rect x="32" y="36" width="36" height="24" rx="3" fill="#53696b" stroke="#314c52" stroke-width="3"/><path d="M38 40v16m8-16v16m8-16v16m8-16v16" stroke="#bce0d4" stroke-width="3"/>';
 return icon(content);
}
function zonePhoto(a){
 const key=state.name+'zone:'+a;
 if(partCache.has(key))return partCache.get(key);
 let photo=zoneIcon(a);
 try{
  let obj=car.clone(true);obj.position.set(0,0,0);let discard=[];obj.traverse(o=>{if(o.userData.extra||o.userData.sticker!==undefined)discard.push(o)});discard.forEach(o=>o.removeFromParent());
  let uri=photographPart(obj,a==='front'?1.10:a==='rear'?-1.10:-.12,true,a==='roof'?1.43:.20);photo='<img src="'+uri+'" alt="" draggable="false">';
 }catch(e){console.warn('zone thumbnail',e);}
 partCache.set(key,photo);return photo;
}
function chooseZoneOnCar(x,y){
 if(mode!=='extra'||working)return;
 const zones=['front','rear','roof'].filter(a=>allowedExtras().some(t=>extraZone(t)===a));
 const hit=stickerRay(x,y).intersectObject(car,true).find(h=>isVisibleMesh(h.object));
 if(!hit)return;let obj=hit.object;while(obj&&obj!==car){if(obj.userData.extra){let a=extraZone(obj.userData.extra);if(zones.includes(a))chooseExtraArea(a);return;}obj=obj.parent;}
 const p=car.worldToLocal(hit.point.clone()),sz=carBox.getSize(new THREE.Vector3()),c=carBox.getCenter(new THREE.Vector3());let a;
 if(zones.includes('roof')&&p.y>carBox.max.y-sz.y*.24)a='roof';else if(p.z>c.z)a='front';else a='rear';
 if(zones.includes(a))chooseExtraArea(a);
}
async function chooseExtraArea(a){if(working||mode!=='extra')return;extraArea=a;working=true;renderUI();await setView(a);working=false;renderUI();}
const toolCache=new Map();
function stickerSheet(){const key='sticker-sheet';if(toolCache.has(key))return toolCache.get(key);let c=document.createElement('canvas');c.width=240;c.height=256;let x=c.getContext('2d');x.translate(120,128);x.rotate(-.07);x.fillStyle='#fffbec';x.strokeStyle='#d5c7ac';x.lineWidth=3;x.fillRect(-94,-116,188,232);x.strokeRect(-94,-116,188,232);
 for(let [i,k] of ['star','flame','dino','checkered'].entries())x.drawImage(stickerTile(k).tex.image,-88+(i%2)*87,-101+Math.floor(i/2)*94,88,88);let html='<img alt="" draggable="false" src="'+c.toDataURL()+'">';toolCache.set(key,html);return html;}
function lampTool(){let g=new THREE.Group(),shell=cyl(.34,.36,.25,0x334247,36),rim=cyl(.35,.35,.08,0xb6b8b2,36),lens=cyl(.30,.30,.055,0xf2d88c,36);shell.rotation.z=rim.rotation.z=lens.rotation.z=Math.PI/2;rim.position.x=-.14;lens.position.x=-.20;g.add(shell,rim,lens);for(let z of [-.16,-.08,0,.08,.16])g.add(box(.015,.43,.012,0xc3bba3,-.235,0,z));return g;}

function sprayTool(color='#cf6546'){
 let g=new THREE.Group(),grip=box(.23,.52,.25,color,0,.2,0),body=box(.55,.22,.24,0x899498,.10,.55,0);
 grip.rotation.z=-.20;g.add(grip,body);
 let cup=cyl(.24,.17,.50,0xe5e2d9,32);cup.position.set(-.04,.94,0);g.add(cup);let cap=cyl(.245,.245,.07,0x626e70);cap.position.set(-.04,1.225,0);g.add(cap);
 let nozzle=cyl(.11,.11,.21,0x4c575c);nozzle.rotation.z=Math.PI/2;nozzle.position.set(.49,.55,0);g.add(nozzle);
 let trigger=box(.08,.27,.11,0x9ca8a7,.20,.35,0);trigger.rotation.z=.27;g.add(trigger);return g;
}
function paintCan(c){let g=new THREE.Group(),can=cyl(.32,.30,.57,c,40);can.position.y=.30;g.add(can);let lid=cyl(.34,.34,.075,0xb9b8ab,40);lid.position.y=.59;g.add(lid);let lip=cyl(.34,.34,.035,c,40);lip.position.y=.635;g.add(lip);let handle=new THREE.Mesh(new THREE.TorusGeometry(.35,.023,8,32,Math.PI),material(0x7d817f,.6));handle.position.y=.37;handle.rotation.y=Math.PI/2;g.add(handle);return g;}
function jackTool(){let g=new THREE.Group();g.add(box(.60,.10,.75,0x42494a,0,.08,0),box(.38,.08,.42,0x4e5658,0,.63,0));for(let side of [-1,1])for(let dir of [-1,1]){let arm=box(.13,.74,.1,0xe9a33b,side*.12,.34,dir*.14);arm.rotation.x=dir*.6;g.add(arm);}g.add(box(.10,.10,.70,0x686f70,0,.34,.15),box(.15,.16,.12,0xecb54d,0,.34,.52));return g;}
function toolPhoto(id,arg){let key=id+':'+arg;if(toolCache.has(key))return toolCache.get(key);let result;
 try{let obj=id==='spray'?sprayTool(arg):id==='color'?paintCan(arg):id==='jack'?jackTool():id==='lamp'?lampTool():null;
 if(obj){let uri=photographPart(obj,-.65,true,.30);result='<img src="'+uri+'" alt="" draggable="false">';dispose(obj);}
 }catch(e){console.warn('tool photo',e)}
 result ||= id==='spray'?icons.paint:id==='color'?paintIcon(arg):icons.jack;toolCache.set(key,result);return result;
}
function currentTools(){
 const menu=[{m:'wheel',ic:partPhoto('wheel',wheelChoices()[0]),label:'Колёса'},{m:'paint',ic:toolPhoto('spray'),label:'Покраска'},{m:'sticker',ic:stickerSheet(),label:'Наклейки'}];
 if(door)menu.push({m:'door',ic:partPhoto('door',state.door),label:'Съёмная деталь'});
 let all=allowedExtras();for(let a of ['front','rear','roof']){let choices=all.filter(t=>extraZone(t)===a);if(choices.length){let representative=choices.find(t=>t===({front:'bullbar',rear:'sparecarrier',roof:'rack'})[a])||(a==='roof'&&choices.includes('cargo')?'cargo':choices[0]);menu.push({m:'extra',area:a,ic:partPhoto('extra',representative),label:{front:'Перед машины',rear:'Зад машины',roof:'Верх машины'}[a]});}}
 menu.push({m:'test',ic:toolPhoto('lamp'),label:'Испытание'});return menu;
}
function openTool(m,a){if(working||loading)return;if(m==='extra'&&a){if(mode==='extra'&&extraArea!==a){chooseExtraArea(a);return;}extraArea=a;}changeMode(m);}
function renderUI(){if(!car)return;sceneEl.dataset.mode=mode;
 const old=tray.querySelector('.work-parts'),oldKey=old?.dataset.key,oldX=old?.scrollLeft||0,oldY=old?.scrollTop||0;
 $('#tabs').replaceChildren();tray.replaceChildren();tray.className='workbench';tray.dataset.mode=mode;$('#sceneAction').hidden=true;steps(0);
 let menu=currentTools(),parts=document.createElement('div');parts.className='work-parts';parts.dataset.key=mode+(mode==='extra'?extraArea:mode==='wheel'||mode==='door'?step:'');parts.setAttribute('role','group');parts.setAttribute('aria-label','Рабочий верстак');
 // The same physical object stays in the first position during repair; tap it again to close the work zone.
 if(mode!=='home'){const item=menu.find(x=>x.m===mode&&(x.m!=='extra'||x.area===extraArea));if(item){let b=button(item.ic,item.label+' — закончить',()=>changeMode(mode),'work-tool active',{selected:true,disabled:working});b.setAttribute('aria-pressed','true');tray.append(b)}}
 tray.append(parts);
 let add=(ic,l,fn,o={},cl='work-part')=>{let b=button(ic,l,fn,cl,{...o,drag:null,disabled:!!(o.disabled||working)});if(o.selected!==undefined)b.setAttribute('aria-pressed',String(!!o.selected));bindWorkbenchPart(b,parts,fn,o.drag);parts.append(b);return b;};
 if(mode==='home'){for(let {m,area,ic,label} of menu)add(ic,label,()=>openTool(m,area),{},'work-part home-tool');}
 if(mode==='wheel'){if(step===0)add(toolPhoto('jack'),'Поднять домкрат',raiseJack);if(step===1)add(toolPhoto('jack'),'Опустить домкрат',async()=>{await finishCurrentRepair();renderUI();});
 if(step===2){if(detached)add(partPhoto('oldwheel',state.wheels[axle]),'Вернуть прежнее колесо',()=>installWheel(state.wheels[axle]),{drag:'wheel'});for(let t of wheelChoices())add(partPhoto('wheel',t),'Колесо '+t,()=>installWheel(t),{drag:'wheel'});}
 if(step===3)add(toolPhoto('jack'),'Опустить домкрат',lowerJack);}
 if(mode==='sticker'){for(let k of stickerKinds)add(stickerIcon(k),stickerLabels[k],()=>chooseSticker(k),{selected:stickerPick===k,drag:'sticker:'+k});add(stickerIcon('eraser'),stickerLabels.eraser,()=>chooseSticker('eraser'),{selected:stickerPick==='eraser'});}
 if(mode==='paint')for(let c of palette)add(toolPhoto('color',c),'Цвет '+c,()=>choosePaint(c),{selected:paintPick===c,drag:'paint'});
 if(mode==='door'){if(step===0)add(partPhoto('door',state.door),'Открыть деталь',openDoor);if(step===1)add(partPhoto('door',state.door),'Снять деталь',removeDoor);if(step===2){let styles=[state.door,...['original','red','blue','cream','dark'].filter(x=>x!==state.door)];for(let k of styles)add(partPhoto('door',k),'Установить деталь '+k,()=>installDoor(k),{drag:'door'})}if(step===3)add(partPhoto('door',state.door),'Закрыть деталь',closeDoor);}
 if(mode==='extra'){for(let t of allowedExtras().filter(t=>extraZone(t)===extraArea)){let locked=t==='towhitch'&&state.extra.some(x=>towTypes.includes(x));add(partPhoto('extra',t),extraLabels[t]||t,()=>setExtra(t),{selected:state.extra.includes(t),disabled:locked,drag:'extra:'+t});}}
 if(mode==='test'){add(lampSwitch(lights),lights?'Выключить фары':'Включить фары',toggleLights,{selected:lights});add(partPhoto('wheel','sport'),'Крутить колёса',spinWheels);if(door)add(partPhoto('door',state.door),'Открыть и закрыть',testDoor);add(icons.save,'Сохранить машину',saveCar)}
 if(oldKey===parts.dataset.key){parts.scrollLeft=oldX;parts.scrollTop=oldY;}
 bindShelfScroll(parts);$('#library').innerHTML=pic(state.name);$('#library').disabled=working;$('#missions').disabled=working;$('#saved').disabled=working;renderMission();draw();
}
let lampMeshes=[],lampMaterials=[],lampManifestPromise=fetch('./assets/lamps/manifest.json?v=6').then(r=>r.json()).catch(()=>({})),lampTextureCache=new Map();
function setLightsOff(){
 lights=false;sceneEl.classList.remove('headlights-on');for(let m of lampMaterials){m.emissiveIntensity=0;m.needsUpdate=true}
 for(let o of lampMeshes){o.removeFromParent();o.geometry?.dispose();o.material?.dispose()}lampMeshes=[];draw()
}
const glowTex=(()=>{let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,249,210,.94)');g.addColorStop(.25,'rgba(255,238,168,.85)');g.addColorStop(.62,'rgba(255,231,141,.30)');g.addColorStop(1,'rgba(255,234,159,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
function createLightPool(anchors){
 if(!carBox)return;let z=carBox.max.z,s=carBox.getSize(new THREE.Vector3()),front=anchors.filter(a=>a[1]<=s.y*.75);if(!front.length)front=anchors.slice(0,2);
 // A soft warm pool projected onto the floor, no floating cones or fake bulbs.
 for(let a of front.slice(0,4)){let mesh=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.60,s.x*.65),Math.max(1.5,s.z*.45)),new THREE.MeshBasicMaterial({map:glowTex,color:0xffeaaa,transparent:true,opacity:.98,depthWrite:false,side:THREE.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.set(a[0],.025,z+.64);car.add(mesh);lampMeshes.push(mesh);}
}
async function toggleLights(){
 if(working||!car||mode!=='test')return;working=true;hand(null);renderUI();await setView('front');
 if(lights){setLightsOff();working=false;renderUI();return;}
 let token=gen,manifest=await lampManifestPromise,rec=manifest[state.name];if(!rec||token!==gen){working=false;renderUI();return}
 lampMaterials=[];for(let def of rec.materials){let tx=null;if(def.mask){try{if(!lampTextureCache.has(def.mask)){let tex=await new THREE.TextureLoader().loadAsync('assets/lamps/'+def.mask);tex.flipY=false;tex.colorSpace=THREE.NoColorSpace;lampTextureCache.set(def.mask,tex)}tx=lampTextureCache.get(def.mask);}catch(e){continue}}
 car.traverse(o=>{if(!o.isMesh)return;for(let m of Array.isArray(o.material)?o.material:[o.material]){if(m.name!==def.material||!m.emissive)continue;if(def.object&&!o.name.includes(def.object)&&!o.parent?.name.includes(def.object))continue;m.emissive.set(0xffedb5);m.emissiveMap=tx;m.emissiveIntensity=4.0;m.needsUpdate=true;lampMaterials.push(m);}});}
 let anchors=rec.anchors.slice();accessoryObjects.spotlights?.traverse(o=>{if(o.isMesh&&o.userData.lightLens){o.material.emissive.set(0xffedb5);o.material.emissiveIntensity=4;lampMaterials.push(o.material);let pos=car.worldToLocal(o.getWorldPosition(new THREE.Vector3()));anchors.unshift([pos.x,pos.y,pos.z]);}});lights=lampMaterials.length>0;if(lights){sceneEl.classList.add('headlights-on');createLightPool(anchors);sound('done')}working=false;renderUI();
}
async function spinWheels(){if(working||activeSpin)return;working=true;setLightsOff();renderUI();await setView('side');working=false;renderUI();activeSpin=true;sound('start');schedule();setTimeout(()=>{activeSpin=false;draw()},1300)}
async function testDoor(){if(!door||working)return;working=true;setLightsOff();renderUI();await setView(doorView());sound();await tweenPose(door,doorPose(true),530);await new Promise(r=>setTimeout(r,620));await tweenPose(door,doorPose(false),530);working=false;renderUI();}
function saveCar(){let next=collection.slice(-59);next.push({...JSON.parse(JSON.stringify(state)),thumbnail:snapshotCar()});if(!persist(next)){announce('Не удалось сохранить машину');let bs=[$('#saved'),...$$('button[aria-label^=Сохранить]')];bs.forEach(el=>el.classList.add('save-failed'));setTimeout(()=>bs.forEach(el=>el.classList.remove('save-failed')),1800);sound();return false;}collection=next;burst();sound('done');announce('Машина в гараже');return true;}
const missions=[
 {n:'off-road-4x4',wheel:'mud',extra:'winch'},
 {n:'tractor',extra:'plow',color:'#f2bd34'},
 {n:'pickup-truck',extra:'cargo',color:'#f08438'},
 {n:'fire-truck',extra:'light',wheel:'steel'},
 {n:'sports-car',wheel:'sport',color:'#358bd0'},
 {n:'camper-van',extra:'trailer',color:'#f2bd34'}
];
function missionBits(m){return (m.wheel?wheelIcon(m.wheel):'')+(m.extra?extraIcon(m.extra):'')+(m.color?paintIcon(m.color):'')}
function matches(m){return state.name===m.n&&(!m.wheel||Object.values(state.wheels).includes(m.wheel))&&(!m.extra||state.extra.includes(m.extra))&&(!m.color||state.color===m.color)}
function renderMission(){let t=$('#missionTag');t.hidden=activeMission===null;if(t.hidden)return;let m=missions[activeMission];let badge=(html,ok)=>'<span class="goalitem">'+html+(ok?'<b>✓</b>':'')+'</span>';t.innerHTML=pic(m.n)+(m.wheel?badge(wheelIcon(m.wheel),Object.values(state.wheels).includes(m.wheel)):'')+(m.extra?badge(extraIcon(m.extra),state.extra.includes(m.extra)):'')+(m.color?badge(paintIcon(m.color),state.color===m.color):'');t.classList.toggle('done',matches(m))}
function checkMission(){renderMission();if(activeMission===null)return;let m=missions[activeMission];if(matches(m)&&!completed.includes(activeMission)){let next=[...completed,activeMission];if(!persist(collection,next))return;completed=next;sound('done');burst();setTimeout(()=>{activeMission=null;renderMission()},1500)}}
async function openSheet(type){if(working||loading)return;if(lift||doorStage>0){if(!await finishCurrentRepair())return;renderUI()}if(mode==='test')setLightsOff();let body=$('#sheet-body');body.replaceChildren();body.dataset.type=type;modal.hidden=false;$('#sheet-icon').innerHTML=type==='models'?icons.car:type==='missions'?icons.mission:icons.garage;
 if(type==='models'){for(const n of names){let b=button(pic(n),labels[n],()=>{closeSheet();activeMission=null;loadCar(n)},'carcard');if(n===state.name)b.classList.add('chosen');body.append(b)}}
 if(type==='missions'){missions.forEach((m,i)=>{let b=button(pic(m.n)+'<div class="taskbits">'+missionBits(m)+(completed.includes(i)?'<span class="mark">✓</span>':'')+'</div>',labels[m.n]+' — задание',()=>{closeSheet();activeMission=i;loadCar(m.n,makeState(m.n));},'carcard taskcard');body.append(b)})}
 if(type==='saved'){body.append(button(icons.save,'Сохранить текущую машину',()=>{if(saveCar())closeSheet()},'carcard'));collection.forEach(s=>{let b=button((/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(s.thumbnail||'')?`<img src="${s.thumbnail}" alt="">`:pic(s.name))+'<span class="swatch" style="position:absolute;bottom:5px;left:5px;background:'+(s.color||'#dce6db')+'"></span>',labels[s.name],()=>{closeSheet();activeMission=null;loadCar(s.name,s)},'carcard');body.append(b)})}
}
function closeSheet(){modal.hidden=true}
$('#library').innerHTML=icons.car;$('#library').onclick=()=>openSheet('models');$('#missions').innerHTML=icons.mission;$('#missions').onclick=()=>openSheet('missions');$('#saved').innerHTML=icons.garage;$('#saved').onclick=()=>openSheet('saved');$('#sound').innerHTML=icons.sound;$('#sound').onclick=()=>{muted=!muted;$('#sound').innerHTML=muted?icons.mute:icons.sound};$('#close').onclick=closeSheet;modal.onclick=e=>{if(e.target===modal)closeSheet()};window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!modal.hidden)closeSheet();else if(lift||doorStage>0)cancelRepair();else changeMode('home')}})
// A workshop touch has one owner and one meaning. The gesture is classified from the
// down position; no camera movement happens until a deliberate inspection drag wins.
const TAP_SLOP=24,ORBIT_SLOP=18,WHEEL_ORBIT_SLOP=28,ORBIT_HOLD_MS=250;
function orbitStartReady(o,x,y,now){
 // Touch must settle first. Drift during the first quarter second just moves
 // the anchor; it cannot start the camera. The intentional travel begins after it.
 if(now<o.holdUntil){o.anchorX=x;o.anchorY=y;return null;}
 let dx=x-o.anchorX,dy=y-o.anchorY,d=Math.hypot(dx,dy);if(d<=o.slop)return null;
 return {lastX:o.anchorX+dx/d*o.slop,lastY:o.anchorY+dy/d*o.slop};
}
function carHitAt(x,y){return stickerRay(x,y).intersectObject(car,true).find(h=>isVisibleMesh(h.object));}
function actualHomeAction(x,y,hit){
 const k=closestAxle(x,y);if(k)return 'wheel';
 if(!hit)return null; // a tap on the floor is not a request to edit the car.
 let obj=hit.object;while(obj&&obj!==car){if(obj===door)return 'door';if(obj.userData.extra)return 'extra:'+extraZone(obj.userData.extra);obj=obj.parent;}
 let p=car.worldToLocal(hit.point.clone()),sz=carBox.getSize(new THREE.Vector3()),all=allowedExtras(),zone=p.y>carBox.max.y-sz.y*.18?'roof':p.z>carBox.max.z-sz.z*.10?'front':p.z<carBox.min.z+sz.z*.10?'rear':null;
 if(zone&&all.some(t=>extraZone(t)===zone))return 'extra:'+zone;
 return paintSurface.includes(hit.object)?'paint':null;
}
function canvasTap(x,y,homeAction=null){
 let r=sceneEl.getBoundingClientRect();
 if(mode==='extra'){chooseZoneOnCar(x,y);return;}
 if(mode==='sticker'){placeSticker(stickerPick,x,y);return;}
 if(mode==='wheel'){let j=jack?project(jack.position.clone().add(new THREE.Vector3(0,.15+lift*.45,0))):null,nearJack=j&&Math.hypot(j.x-x,j.y-y)<Math.max(50,r.width*.09);if(step===0&&nearJack)raiseJack();else if(step===1){let k=closestAxle(x,y);if(k)removeWheel(k);else if(nearJack)finishCurrentRepair().then(renderUI);}else if(step===3&&nearJack)lowerJack();return;}
 if(mode==='door'){let v=doorCenter(),p=v?project(v):null;if(p&&Math.hypot(p.x-x,p.y-y)<Math.max(85,r.width*.24)){if(step===0)openDoor();else if(step===1)removeDoor();else if(step===3)closeDoor();}return}
 if(mode==='home'){if(homeAction?.startsWith('extra:'))openTool('extra',homeAction.split(':')[1]);else if(homeAction)openTool(homeAction);return;}
 if(mode==='test'&&carHitAt(x,y))toggleLights();
}
function clearCanvasGesture(){
 const o=orbitGesture;orbitGesture=null;paintActive=false;paintLast=null;$('#brush').hidden=true;canvas.classList.remove('grabbing');
 if(o&&canvas.hasPointerCapture?.(o.id)){try{canvas.releasePointerCapture(o.id);}catch{}}
}
canvas.addEventListener('pointerdown',e=>{
 if(loading||working||!car||!modal.hidden||orbitGesture||e.button!==0)return;
 let r=sceneEl.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 const paint=mode==='paint'&&!!paintPick, hit=paint?null:carHitAt(x,y),homeAction=mode==='home'?actualHomeAction(x,y,hit):null;
 // During repair the camera stays put. Stickers are the exception: a drag started
 // on EMPTY background can inspect the opposite panel; a touch on the body always
 // belongs to the sticker tool and never to the orbit.
 const mayOrbit=(mode==='home'||mode==='sticker')&&!hit&&!homeAction;
 orbitGesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,localX:x,localY:y,mode,token:modeGeneration,
  kind:paint?'paint':'pending',mayOrbit,homeAction,maxDistance:0,slop:homeAction==='wheel'?WHEEL_ORBIT_SLOP:ORBIT_SLOP,anchorX:e.clientX,anchorY:e.clientY,holdUntil:performance.now()+(e.pointerType==='mouse'?0:ORBIT_HOLD_MS)};
 try{canvas.setPointerCapture(e.pointerId);}catch{}
 if(paint){paintActive=true;paintLast=null;hand(null);paintAt(x,y,true);}
});
canvas.addEventListener('pointermove',e=>{
 let o=orbitGesture;if(!o||o.id!==e.pointerId)return;
 if(o.token!==modeGeneration||o.mode!==mode||loading||working){clearCanvasGesture();return;}
 let dx=e.clientX-o.x,dy=e.clientY-o.y,d=Math.hypot(dx,dy);o.maxDistance=Math.max(o.maxDistance,d);
 if(o.kind==='paint'){if(paintActive&&paintPick){let r=sceneEl.getBoundingClientRect();paintAt(e.clientX-r.left,e.clientY-r.top);}return;}
 if(o.kind==='pending'){
  if(!o.mayOrbit)return;let ready=orbitStartReady(o,e.clientX,e.clientY,performance.now());if(!ready)return;
  // Consume the dead zone. Only movement BEYOND the threshold turns the camera,
  // so even 1 px past the threshold cannot produce the old sudden jump.
  o.kind='orbit';cameraMove++;hand(null);canvas.classList.add('grabbing');
  o.lastX=ready.lastX;o.lastY=ready.lastY;
 }
 if(o.kind==='orbit'){
  let r=sceneEl.getBoundingClientRect(),k=2*Math.PI/Math.max(300,r.width);viewAngle+=k*(e.clientX-o.lastX);viewAngle=Math.atan2(Math.sin(viewAngle),Math.cos(viewAngle));viewElevation=THREE.MathUtils.clamp(viewElevation+(e.clientY-o.lastY)*.008,.055,1.10);viewZoom=1;applyCamera();draw();
  o.lastX=e.clientX;o.lastY=e.clientY;
 }
});
function endCanvas(e,cancel=false){
 const o=orbitGesture;if(!o||o.id!==e.pointerId)return;
 const valid=!cancel&&o.token===modeGeneration&&o.mode===mode&&!loading&&!working;
 o.maxDistance=Math.max(o.maxDistance,Math.hypot(e.clientX-o.x,e.clientY-o.y));
 // Use the down position, not a child's slightly displaced fingertip at release.
 // Large drags in a locked repair mode are ignored, never reinterpreted as taps.
 const tapLimit=o.homeAction?Math.max(TAP_SLOP,o.slop):o.mayOrbit?o.slop:TAP_SLOP;
 const doTap=valid&&o.kind==='pending'&&o.maxDistance<=tapLimit;
 clearCanvasGesture();
 if(doTap)canvasTap(o.localX,o.localY,o.homeAction);
}
canvas.addEventListener('pointerup',e=>endCanvas(e));canvas.addEventListener('pointercancel',e=>endCanvas(e,true));canvas.addEventListener('lostpointercapture',e=>endCanvas(e,true));
window.addEventListener('blur',clearCanvasGesture);
const fullscreenIcon=icon('<path d="M10 37V10h27M63 10h27v27M90 63v27H63M37 90H10V63" fill="none" stroke="#37666d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>');
const exitScreenIcon=icon('<path d="M37 10v27H10M90 37H63V10M63 90V63H90M10 63h27v27" fill="none" stroke="#37666d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>');
const fullBtn=$('#fullscreen'),fullHelp=$('#fullhelp');$('#fullhelp-close').onclick=()=>fullHelp.hidden=true;fullHelp.onclick=e=>{if(e.target===fullHelp)fullHelp.hidden=true};
function isFull(){return !!(document.fullscreenElement||document.webkitFullscreenElement)}
function updateFull(){let standalone=window.matchMedia('(display-mode:standalone)').matches||window.matchMedia('(display-mode:fullscreen)').matches||navigator.standalone===true;fullBtn.hidden=standalone&&!isFull();fullBtn.innerHTML=isFull()?exitScreenIcon:fullscreenIcon;fullBtn.setAttribute('aria-label',isFull()?'Выйти из полноэкранного режима':'Полноэкранный режим');resize()}
fullBtn.onclick=async()=>{try{if(isFull()){let exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);else fullHelp.hidden=false;}else{let el=document.documentElement,req=el.requestFullscreen||el.webkitRequestFullscreen;if(!req){fullHelp.hidden=false;return}await req.call(el);}}catch{fullHelp.hidden=false}updateFull()}
document.addEventListener('fullscreenchange',updateFull);document.addEventListener('webkitfullscreenchange',updateFull);window.visualViewport?.addEventListener('resize',resize);updateFull();
window.addEventListener('visibilitychange',()=>{if(document.hidden){activeSpin=false;clearCanvasGesture();persist()}});
loadCar(state.name,state);
