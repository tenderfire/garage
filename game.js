import * as THREE from 'three';
import {GLTFLoader} from './assets/three/GLTFLoader.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const names=['off-road-4x4','pickup-truck','tractor','sedan','sports-car','suv','monster-truck','fire-truck','delivery-van','camper-van','forklift','classic-car','compact-car','convertible','coupe','dune-buggy','electric-car','golf-cart','ice-cream-truck','microcar','minivan','muscle-car','tuk-tuk','vintage-truck'];
const ru=['Джип','Пикап','Трактор','Седан','Спортивная машина','Внедорожник','Монстр-трак','Пожарная машина','Фургон','Дом на колёсах','Погрузчик','Ретро-автомобиль','Компактный автомобиль','Кабриолет','Купе','Багги','Электромобиль','Гольф-кар','Мороженое','Микромобиль','Минивэн','Маслкар','Тук-тук','Ретро-пикап'];
const labels=Object.fromEntries(names.map((n,i)=>[n,ru[i]]));
const palette=['#e44b43','#f2bd34','#3ca969','#358bd0','#9c70c9','#f08438','#f4f2e9','#454c59'];
const rimTypes=['cream','sport','mud','steel','gold','blue'];
const extras=['rack','cargo','light','winch','plow','trailer','flag','ladder'];
const icon=(content,view='0 0 100 100')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" aria-hidden="true">'+content+'</svg>';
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
const makeState=n=>({name:n,color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original'});
const clean=s=>({...makeState(names.includes(s?.name)?s.name:names[0]),...s,wheels:{front:s?.wheels?.front||'original',rear:s?.wheels?.rear||'original'},extra:Array.isArray(s?.extra)?s.extra.filter(x=>extras.includes(x)):[]});
state=clean(state.name?state:makeState(names[0])); if(!names.includes(state.name))state=makeState(names[0]);
function persist(){try{localStorage.setItem('garage-v1',JSON.stringify({current:state,collection,completed}))}catch{}}
let renderer,world,camera,root,car,bounds,carBox,loaded='',loading=false,gen=0;
let wheelGroups={},wheelMeta={},door=null,doorOrigin=null,doorOriginal=[],paintSurface=[],paintPick=null,paintProgress=0,paintFrom=null,paintActive=false,paintLast=null,paintData=[],paintCoverage=null;
let mode='home',step=0,axle=null,lift=0,working=false,drag=null,modeGeneration=0,activeMission=null,lights=false,accessoryObjects={},jack=null,hub=null,doorRemoved=false,detached=null;
let animated=[],frameRequested=false,activeSpin=false;
const loader=new GLTFLoader(),lightColor=new THREE.Color(0xffffff);
try{
 renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.7,devicePixelRatio||1));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 world=new THREE.Scene();camera=new THREE.OrthographicCamera(-4,4,3,-3,.1,80);
 world.add(new THREE.HemisphereLight(0xfff8e7,0x829caa,1.9));let a=new THREE.DirectionalLight(0xfff6df,2.5);a.position.set(-5,8,2);world.add(a);let b=new THREE.DirectionalLight(0xe4f6ff,1.1);b.position.set(6,3,-5);world.add(b);
 root=new THREE.Group();world.add(root);
}catch(e){console.error(e);$('#fallback').hidden=false;$('#fallback').innerHTML=pic(state.name);canvas.hidden=true;$('#announce').textContent='Для интерактивной мастерской нужен браузер с WebGL.';}
function draw(){if(!renderer||!camera)return;renderer.render(world,camera);}
function schedule(){if(frameRequested)return;frameRequested=true;requestAnimationFrame(tick)}
function tick(t){frameRequested=false;animated=animated.filter(a=>{let p=Math.min(1,(t-a.start)/a.ms);a.fn(1-Math.pow(1-p,3));if(p===1){a.done?.();return false}return true});if(activeSpin){for(const k of Object.keys(wheelGroups))wheelGroups[k].forEach(w=>w.rotation.x+=.12)}draw();if(animated.length||activeSpin)schedule();}
function anim(ms,fn){return new Promise(done=>{animated.push({start:performance.now(),ms,fn,done});schedule()})}
let viewAngle=0,viewElevation=.135,viewZoom=1,cameraMove=0;
const views={side:[0,.13,1],front:[.95,.22,1.08],rear:[-1.24,.19,1.04],sideDoor:[-.18,.16,1.08],roof:[-.44,.57,1.04]};
function applyCamera(){
 if(!renderer||!carBox)return;
 let rect=sceneEl.getBoundingClientRect(),aspect=Math.max(.2,rect.width/Math.max(1,rect.height)),sz=carBox.getSize(new THREE.Vector3()),center=carBox.getCenter(new THREE.Vector3());
 let width=Math.abs(Math.cos(viewAngle))*sz.z+Math.abs(Math.sin(viewAngle))*sz.x;
 let height=sz.y+Math.abs(Math.sin(viewElevation))*(Math.abs(Math.cos(viewAngle))*sz.x+Math.abs(Math.sin(viewAngle))*sz.z);
 let trailer=state.extra.includes('trailer')?1.35:0;
 // Reserve room beside the rear/side opening for the removed part and at the front for light on the floor.
 let work=mode==='door'?Math.max(.7,sz.x*.38):mode==='test'?Math.max(.4,sz.z*.13):.2;
 let h=Math.max(height*1.25+.32+work*.24,(width+(aspect<.85?.38:.80)+work+trailer)/(aspect*.92)) / viewZoom;
 camera.left=-h*aspect/2;camera.right=h*aspect/2;camera.top=h/2;camera.bottom=-h/2;
 let zCenter=center.z-(trailer*.35),yCenter=sz.y*.49+.21;
 if(mode==='door'&&viewAngle<-.65)zCenter-=sz.z*.09;
 if(mode==='test'&&viewAngle>.65){zCenter+=sz.z*.11;yCenter-=sz.y*.04;}
 let target=new THREE.Vector3(0,yCenter,zCenter);
 let radius=15,ce=Math.cos(viewElevation);
 camera.position.copy(target).add(new THREE.Vector3(-radius*Math.cos(viewAngle)*ce,radius*Math.sin(viewElevation),radius*Math.sin(viewAngle)*ce));camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
function resize(){if(!renderer)return;let r=sceneEl.getBoundingClientRect();renderer.setSize(Math.max(r.width,1),Math.max(r.height,1),false);applyCamera();draw();}
function doorView(){if(!door)return 'side';let n=door.name.toLowerCase();return /rear_door|tailgate/.test(n)?'rear':/front_door|fork_carriage/.test(n)?'front':/roof_tent|ladder/.test(n)?'roof':'sideDoor';}
async function setView(which,instant=false){let v=views[which]||views.side,id=++cameraMove,from=[viewAngle,viewElevation,viewZoom];if(instant){[viewAngle,viewElevation,viewZoom]=v;applyCamera();draw();return;}
 if(Math.abs(from[0]-v[0])+Math.abs(from[1]-v[1])+Math.abs(from[2]-v[2])<.001){applyCamera();draw();return;}hand(null);await anim(620,p=>{if(id!==cameraMove)return;viewAngle=from[0]+(v[0]-from[0])*p;viewElevation=from[1]+(v[1]-from[1])*p;viewZoom=from[2]+(v[2]-from[2])*p;applyCamera();});
}
new ResizeObserver(resize).observe(sceneEl);
function dispose(o){o?.traverse(x=>{if(x.isMesh){x.geometry?.dispose();(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>{if(!m)return;for(const k of Object.keys(m))if(m[k]?.isTexture)m[k].dispose();m.dispose()})}})}
function material(color,metal=0.1,rough=.52){return new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough})}
function box(w,h,d,c,x=0,y=0,z=0){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(c));m.position.set(x,y,z);return m}
function cyl(r1,r2,h,c,rad=24){return new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,rad),material(c,.15,.55))}
function wheelGeometry(r,width,type){let g=new THREE.Group(),color={cream:0xe5d6b7,sport:0xb8c6ce,mud:0x9ca78b,steel:0x66757c,gold:0xe7ad31,blue:0x438ab7}[type]||0xd2c7af;
 let tire=cyl(r,r,width,0x263039,type==='mud'?20:40);tire.rotation.z=Math.PI/2;g.add(tire);
 let edge=cyl(r*.89,r*.89,width*1.03,0x17232b,40);edge.rotation.z=Math.PI/2;g.add(edge);
 for(let side of [-1,1]){let disc=cyl(r*.70,r*.70,width*.09,color,40);disc.rotation.z=Math.PI/2;disc.position.x=side*width*.53;g.add(disc);let inner=cyl(r*.57,r*.57,width*.11,0x34434a,40);inner.rotation.z=Math.PI/2;inner.position.x=side*width*.6;g.add(inner);for(let i=0;i<(type==='sport'?5:6);i++){let a=i*2*Math.PI/(type==='sport'?5:6),sp=box(width*.15,r*.53,r*.11,color,side*width*.69,Math.cos(a)*r*.28,Math.sin(a)*r*.28);sp.rotation.x=a;g.add(sp);}let cap=cyl(r*.2,r*.2,width*.2,color,24);cap.rotation.z=Math.PI/2;cap.position.x=side*width*.70;g.add(cap);}
 if(type==='mud')for(let i=0;i<18;i++){let a=i*2*Math.PI/18;let lug=box(width*1.08,r*.13,r*.16,0x435047,0,Math.cos(a)*r*.96,Math.sin(a)*r*.96);lug.rotation.x=a;g.add(lug);}return g;
}
function replaceWheel(k,type){let arr=wheelGroups[k];if(!arr)return;for(let i=0;i<arr.length;i++){let og=arr[i],meta=wheelMeta[k][i];if(og.userData.replacement){og.removeFromParent();dispose(og)}else og.visible=false;
 if(type==='original'){meta.original.visible=true;wheelGroups[k][i]=meta.original;continue}let g=wheelGeometry(meta.r,meta.width,type);g.position.copy(meta.pos);g.userData.replacement=true;g.userData.axle=k;og.parent?.add(g);car.add(g);wheelGroups[k][i]=g;}draw()}
function inspectModel(){wheelGroups={front:[],rear:[]};wheelMeta={front:[],rear:[]};door=null;doorOrigin=null;doorOriginal=[];doorRotation=null;doorStage=0;oldPanel=null;doorStand=null;paintSurface=[];let all=[];
 car.traverse(o=>{if(!o.isMesh)return;let n=o.name.toLowerCase();if(/wheel_(fl|fr|rl|rr|f)$/.test(n)){let k=/wheel_(fl|fr|f)$/.test(n)?'front':'rear';all.push([k,o]);}
 else if(/(sliding_door|front_door|rear_door|tailgate|roof_tent|ladder|fork_carriage)$/.test(n)&&!door){door=o;doorOrigin=o.position.clone()}
 else if(n.endsWith('_body'))paintSurface.push(o);
 });
 for(const[k,o] of all){car.updateMatrixWorld(true);let bb=new THREE.Box3().setFromObject(o),s=bb.getSize(new THREE.Vector3());o.userData.axle=k;wheelGroups[k].push(o);wheelMeta[k].push({original:o,pos:o.position.clone(),r:Math.max(s.y,s.z)/2,width:Math.max(s.x,.12)});}
 // GLTFLoader can represent multi-primitive nodes as Groups. The named parent is the detachable object.
 for(const k of ['front','rear'])if(!wheelGroups[k].length){let nodes=[];car.traverse(o=>{if(/wheel_(fl|fr|rl|rr|f)$/.test(o.name.toLowerCase()) && ((/wheel_(fl|fr|f)$/.test(o.name.toLowerCase()))===(k==='front')))nodes.push(o)});for(const o of nodes){let s=new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());o.userData.axle=k;wheelGroups[k].push(o);wheelMeta[k].push({original:o,pos:o.position.clone(),r:Math.max(s.y,s.z)/2,width:Math.max(s.x,.12)});}}
 if(!door){car.traverse(o=>{if(!door&&/(sliding_door|front_door|rear_door|tailgate|roof_tent|ladder|fork_carriage)$/.test(o.name.toLowerCase())){door=o;doorOrigin=o.position.clone()}})}
 if(door){doorRotation=door.rotation.clone();doorOriginal=[];door.traverse(m=>{if(m.isMesh)doorOriginal.push([m,Array.isArray(m.material)?m.material.slice():m.material])});}if(!paintSurface.length)car.traverse(o=>{if(o.isMesh&&/body/.test(o.name))paintSurface.push(o)});
}
function dominant(data){let bins=Array(36).fill(0);for(let i=0;i<data.length;i+=16){let r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),df=max-min;if(df<.075||max<.19||data[i+3]<100)continue;let h=(max===r?(g-b)/df:max===g?2+(b-r)/df:4+(r-g)/df)/6;h=(h+1)%1;bins[Math.floor(h*36)]+=df;}return (bins.indexOf(Math.max(...bins))+.5)/36;}
function colorMask(r,g,b,hue){let max=Math.max(r,g,b)/255,min=Math.min(r,g,b)/255,d=max-min;if(d<.055||max<.19)return 0;let h=((max===r/255?(g-b)/(255*d):max===g/255?2+(b-r)/(255*d):4+(r-g)/(255*d))/6+1)%1;let diff=Math.abs(h-hue);diff=Math.min(diff,1-diff);return diff<.09?Math.min(1,d/.17):0}
function setupPaint(){paintData=[];for(const mesh of paintSurface){for(const mat of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){if(!mat?.map?.image){paintData.push({mat,base:mat.color?.clone()});continue;}try{let src=mat.map.image,w=Math.min(src.width||1024,1024),h=Math.min(src.height||1024,1024);let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,0,0,w,h);let base=ctx.getImageData(0,0,w,h),hue=dominant(base.data),mask=new Float32Array(w*h);for(let i=0;i<mask.length;i++)mask[i]=colorMask(base.data[i*4],base.data[i*4+1],base.data[i*4+2],hue);let tex=new THREE.CanvasTexture(c);tex.flipY=mat.map.flipY;tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=mat.map.wrapS;tex.wrapT=mat.map.wrapT;mat.map=tex;mat.needsUpdate=true;paintData.push({mat,c,ctx,base,mask,tex,w,h,mesh});}catch{paintData.push({mat,base:mat.color?.clone()});}}}}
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
async function openDoor(){if(working||!door||step!==0)return;working=true;hand(null);sound();await tweenPose(door,doorPose(true),530);doorStage=1;step=1;working=false;renderUI();hand(doorCenter());announce('Сними открытую деталь');}
async function removeDoor(){if(working||!door||step!==1)return;working=true;hand(null);sound();await tweenPose(door,removedPose(),620);createStand();oldPanel=door.clone(true);oldPanel.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()});door.parent.add(oldPanel);door.visible=false;doorRemoved=true;doorStage=2;working=false;step=2;renderUI();announce('Установи новую деталь');}
async function installDoor(style){if(working||!doorRemoved||step!==2)return;working=true;hand(null);sound();doorStyle(style);door.visible=true;let start=removedPose();door.position.copy(start.p);door.rotation.copy(start.r);
 // Old part rests on stand; move it out of the way as the replacement goes to the same mounting point.
 if(oldPanel){let old=oldPanel,oldPos=old.position.clone();anim(430,p=>{old.position.copy(oldPos).add(new THREE.Vector3(-p*.5,0,-p*.3));old.scale.setScalar(1-.8*p)});}
 await tweenPose(door,doorPose(true),650);removeStand();doorRemoved=false;doorStage=3;state.door=style;persist();working=false;step=3;renderUI();hand(doorCenter());announce('Закрой новую деталь');}
async function closeDoor(){if(working||!door||step!==3)return;working=true;hand(null);sound('done');await tweenPose(door,doorPose(false),530);doorStage=0;step=0;working=false;renderUI();burst();}
function attachPoint(t){let s=carBox.getSize(new THREE.Vector3()),cen=carBox.getCenter(new THREE.Vector3());let isPickup=['pickup-truck','vintage-truck'].includes(state.name);let roofY=s.y+(state.name==='off-road-4x4'?-.30:state.name==='fire-truck'?-.30:state.name==='camper-van'?-.16:0);
 let y=t==='winch'||t==='plow'?Math.max(.22,s.y*.22):t==='trailer'?.40:t==='cargo'&&isPickup?s.y*.48:roofY+.025;let z=t==='winch'||t==='plow'?carBox.max.z-.06:t==='trailer'?carBox.min.z-.05:t==='cargo'&&isPickup?carBox.min.z+s.z*.20:cen.z;
 return new THREE.Vector3(0,y,z);}
function makeExtra(t){let s=carBox.getSize(new THREE.Vector3()),g=new THREE.Group(),w=Math.min(s.x*.73,1.3),l=Math.min(s.z*.32,1.3),dark=0x465958;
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
function allowedExtras(){let n=state.name;let base=state.name==='off-road-4x4'?['light','flag']:['rack','light','flag'];if(['off-road-4x4','pickup-truck','suv','tractor','monster-truck','vintage-truck','forklift'].includes(n))base.push('winch','plow','trailer');else if(!['sports-car','coupe','dune-buggy','tuk-tuk','golf-cart'].includes(n))base.push('trailer');if(['pickup-truck','vintage-truck','tractor','off-road-4x4','camper-van','delivery-van','forklift'].includes(n))base.push('cargo');if(n==='fire-truck'||n==='delivery-van'||n==='pickup-truck')base.push('ladder');return base;}
function refreshExtras(){for(let o of Object.values(accessoryObjects)){o.removeFromParent();dispose(o)}accessoryObjects={};for(const t of state.extra){let o=makeExtra(t);car.add(o);accessoryObjects[t]=o;}draw()}
async function loadCar(n,savedState=null){if(!renderer){$('#fallback').innerHTML=pic(n);return}let token=++gen;loading=true;$('#loading').hidden=false;working=false;animated=[];activeSpin=false;modeGeneration++;step=0;axle=null;doorRemoved=false;doorStage=0;lift=0;mode='home';cameraMove++;viewAngle=0;viewElevation=.13;viewZoom=1;paintPick=null;paintProgress=0;paintActive=false;if(detached)detached.removeFromParent();detached=null;lights=false;lampMeshes=[];lampMaterials=[];oldPanel=null;doorStand=null;state=clean(savedState||((state.name===n)?state:makeState(n)));delete state.thumbnail;state.name=n;loaded='';removeStand();if(car){car.traverse(o=>{if(o.isMesh)for(let m of Array.isArray(o.material)?o.material:[o.material])if(m.emissiveMap&&Array.from(lampTextureCache.values()).includes(m.emissiveMap))m.emissiveMap=null;});root.remove(car);dispose(car)}if(jack){root.remove(jack);dispose(jack);jack=null}if(hub){hub.removeFromParent();hub=null}for(let o of [...root.children])root.remove(o);let asset;try{asset=await loader.loadAsync('assets/models/'+n+'.glb')}catch(e){if(token===gen){loading=false;$('#loading').hidden=true;$('#fallback').hidden=false;$('#fallback').innerHTML=pic(n);console.error(e);}return}
 if(token!==gen){dispose(asset.scene);return}$('#fallback').hidden=true;car=asset.scene;root.add(car);carBox=new THREE.Box3().setFromObject(car);inspectModel();setupPaint();paintFrom=null;if(state.color)paintTo(state.color,1);for(const k of ['front','rear'])if(state.wheels[k]!=='original')replaceWheel(k,state.wheels[k]);if(state.door!=='original')doorStyle(state.door);refreshExtras();loaded=n;loading=false;$('#loading').hidden=true;persist();renderUI();resize();checkMission();}
function announce(t){$('#announce').textContent=t;}
function project(v){let r=sceneEl.getBoundingClientRect(),p=v.clone().project(camera);return {x:(p.x+1)*r.width/2,y:(1-p.y)*r.height/2};}
function hand(v){const h=$('#hand');if(!v){h.hidden=true;return}let p=project(v);h.style.left=(p.x+8)+'px';h.style.top=(p.y+10)+'px';h.hidden=false;}
function wheelPoint(k){let metas=wheelMeta[k]||[];if(!metas.length)return null;let m=metas.reduce((a,b)=>a.pos.x<b.pos.x?a:b);return car.localToWorld(m.pos.clone())}
function closestAxle(x,y){let res=null,d=Infinity;for(let k of ['front','rear']){let p=wheelPoint(k);if(!p)continue;let s=project(p);let dst=Math.hypot(s.x-x,s.y-y);if(dst<d){d=dst;res=k}}return d<Math.max(58,sceneEl.clientWidth*.15)?res:null}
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
async function raiseJack(){if(working||step!==0||!jack)return;working=true;hand(null);sound();let height=Math.max(.24,carBox.getSize(new THREE.Vector3()).y*.16);await anim(490,p=>{lift=height*p;car.position.y=lift;updateJack(lift)});working=false;step=1;renderUI();announce('Выбери колесо, которое снять');hand(wheelPoint('front'));}
async function removeWheel(k){if(working||step!==1||!k||!wheelGroups[k]?.length)return;working=true;axle=k;hand(null);sound();let near=wheelGroups[k].reduce((a,b)=>a.position.x<b.position.x?a:b);let pos=near.position.clone(),clone=near.clone(true);clone.position.copy(pos);car.add(clone);for(let o of wheelGroups[k])o.visible=false;let r=wheelMeta[k][0].r;hub=new THREE.Group();let disk=cyl(r*.32,r*.32,.12,0xa7aeb1,20);disk.rotation.z=Math.PI/2;hub.add(disk);hub.position.copy(pos);car.add(hub);await anim(470,p=>{clone.position.x=pos.x-p*.6;clone.position.z=pos.z+((k==='front'?carBox.max.z+r*.50:carBox.min.z-r*.50)-pos.z)*p;clone.position.y=pos.y-lift*p;clone.rotation.x=p*(k==='front'?4:-4);});root.attach(clone);detached=clone;draw();working=false;step=2;renderUI();announce('Поставь новое колесо');}
async function installWheel(type){if(working||step!==2||!axle)return;working=true;sound();let k=axle;replaceWheel(k,type);let near=wheelGroups[k].reduce((a,b)=>a.position.x<b.position.x?a:b),p0=near.position.clone();await anim(380,p=>{near.position.x=p0.x-(1-p)*.7;near.position.z=p0.z-(1-p)*.85;near.rotation.x=(1-p)*-2;});near.position.copy(p0);if(hub){hub.removeFromParent();dispose(hub);hub=null}state.wheels[k]=type;persist();working=false;step=3;renderUI();announce('Опусти машину');hand(jack?.position);}
async function lowerJack(){if(working||step!==3)return;working=true;hand(null);let h=lift;sound('done');await anim(460,p=>{car.position.y=h*(1-p);updateJack(h*(1-p))});lift=0;working=false;step=0;axle=null;if(detached){let old=detached,oldZ=old.position.z;detached=null;anim(320,p=>{old.position.z=oldZ+(oldZ>0?1:-1)*p;old.scale.setScalar(1-.6*p)}).then(()=>{old.removeFromParent();draw()})}burst();renderUI();checkMission();}
function choosePaint(c){paintPick=c;paintProgress=0;paintFrom=state.color;paintActive=false;paintLast=null;paintCoverage=new Float32Array(80);for(let d of paintData)if(d.ctx)mapPaintX(d);hand(carBox.getCenter(new THREE.Vector3()));renderUI();announce('Проведи пальцем по кузову');}
function paintAt(x,y,first=false){if(!paintPick||!car||!paintSurface.length)return;let rect=sceneEl.getBoundingClientRect(),p=new THREE.Vector2(x/rect.width*2-1,-y/rect.height*2+1),ray=new THREE.Raycaster();ray.setFromCamera(p,camera);let hit=ray.intersectObjects(paintSurface,true).length;if(!hit){ // broad forgiving region near actual body
 let c=project(carBox.getCenter(new THREE.Vector3())),b1=project(new THREE.Vector3(0,carBox.max.y,carBox.min.z)),b2=project(new THREE.Vector3(0,carBox.min.y,carBox.max.z));hit=x>Math.min(b1.x,b2.x)-12&&x<Math.max(b1.x,b2.x)+12&&y>Math.min(b1.y,b2.y)-12&&y<Math.max(b1.y,b2.y)+12;}
 if(!hit)return;let front=project(new THREE.Vector3(0,0,carBox.max.z)).x,back=project(new THREE.Vector3(0,0,carBox.min.z)).x;
 let nx=Math.max(0,Math.min(1,(x-back)/(front-back)));let oldX=paintLast?paintLast.nx:nx;
 for(let i=0;i<80;i++){let d=Math.max(0,Math.min(Math.abs(i/79-oldX),Math.abs(i/79-nx)));if(i/79>=Math.min(nx,oldX)&&i/79<=Math.max(nx,oldX))d=0;paintCoverage[i]=Math.max(paintCoverage[i],Math.min(1,Math.max(0,(.19-d)/.07)));}
 paintLast={x,y,nx};paintProgress=Array.from(paintCoverage).reduce((a,b)=>a+b,0)/80;if(paintProgress>.91)paintProgress=1;
 let brush=$('#brush');brush.hidden=false;brush.style.left=x+'px';brush.style.top=y+'px';brush.innerHTML=paintIcon(paintPick);
 if(paintProgress-(paintAt.last||0)>.010||paintProgress===1||first){paintAt.last=paintProgress;paintTo(paintPick,paintProgress);}
 if(paintProgress>=1){state.color=paintPick;paintPick=null;paintFrom=null;paintAt.last=0;paintActive=false;$('#brush').hidden=true;persist();sound('done');burst();renderUI();checkMission()}}
async function setExtra(t){if(working||!allowedExtras().includes(t))return;working=true;sound();let existing=accessoryObjects[t];if(existing){let p0=existing.position.clone();await anim(300,p=>{existing.position.y=p0.y+p*.65;existing.scale.setScalar(1-p)});state.extra=state.extra.filter(x=>x!==t)}else{ // one object per roof location, allow combinations at other ends
 let slot=['rack','light','flag','ladder','cargo'].includes(t)?'roof':['winch','plow'].includes(t)?'front':'rear';
 let conflict=state.extra.find(x=>(['rack','light','flag','ladder','cargo'].includes(x)?'roof':['winch','plow'].includes(x)?'front':'rear')===slot);
 if(conflict)state.extra=state.extra.filter(x=>x!==conflict);refreshExtras();let o=makeExtra(t),dest=o.position.clone();car.add(o);accessoryObjects[t]=o;await anim(400,p=>{o.position.y=dest.y+(1-p)*1.1;o.position.x=dest.x-(1-p)*.4;o.scale.setScalar(.6+.4*p)});state.extra.push(t)}
 refreshExtras();working=false;persist();renderUI();resize();burst();checkMission();}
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
  let h=lift;await anim(360,p=>{car.position.y=h*(1-p);updateJack(h*(1-p))});car.position.y=0;lift=0;working=false;
 }
 if(mode==='door'&&door&&doorStage>0){
   working=true;
   if(doorRemoved){doorStyle(state.door);door.visible=true;await tweenPose(door,doorPose(true),450);doorRemoved=false;removeStand();}
   await tweenPose(door,doorPose(false),440);doorStage=0;working=false;
 }
 if(detached){detached.removeFromParent();detached=null;}step=0;axle=null;return true;
}
async function changeMode(m){
 if(loading||working)return;
 if(mode===m){if(mode==='wheel'&&lift){await finishCurrentRepair();renderUI();}return;}
 if(lift||doorStage>0){if(!await finishCurrentRepair())return;}
 if(mode==='paint'&&paintPick){if(state.color)paintTo(state.color,1);else{for(let d of paintData)if(d.ctx){d.ctx.putImageData(d.base,0,0);d.tex.needsUpdate=true;}draw()}}
 if(mode==='test'&&m!=='test'){setLightsOff();activeSpin=false;}
 mode=m;modeGeneration++;step=0;paintPick=null;paintProgress=0;paintAt.last=0;paintLast=null;hand(null);
 if(jack){jack.removeFromParent();dispose(jack);jack=null;}
 if(mode==='wheel')makeJack();
 working=true;renderUI();await setView(mode==='door'?doorView():mode==='test'?'front':'side');working=false;renderUI();
 if(mode==='wheel'&&jack)hand(jack.position);if(mode==='door'&&door)hand(doorCenter());
}
function button(content,label,on,cls='part',opts={}){let b=document.createElement('button');b.className=cls;b.innerHTML=content;b.setAttribute('aria-label',label);if(opts.disabled)b.disabled=true;if(opts.selected)b.classList.add('sel');b.onclick=()=>{if(!b.dataset.dragged)on?.();delete b.dataset.dragged;};if(opts.drag)draggable(b,opts.drag,on);return b}
function dragTarget(kind){if(kind==='wheel'&&axle){let v=wheelPoint(axle);return v?project(v):null}if(kind==='door'&&door){let p=door.position.clone(),q=door.quaternion.clone(),pose=doorPose(true);door.position.copy(pose.p);door.rotation.copy(pose.r);door.updateWorldMatrix(true,true);let v=doorCenter();door.position.copy(p);door.quaternion.copy(q);door.updateWorldMatrix(true,true);return project(v);}if(kind.startsWith('extra:'))return project(car.localToWorld(attachPoint(kind.split(':')[1])));return null}
function draggable(b,kind,on){b.addEventListener('pointerdown',e=>{if(working)return;e.preventDefault();b.setPointerCapture(e.pointerId);drag={b,kind,on,x:e.clientX,y:e.clientY,moved:false};});b.addEventListener('pointermove',e=>{if(drag?.b!==b)return;let d=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);if(d>9){drag.moved=true;let g=$('#ghost');g.hidden=false;g.innerHTML=b.innerHTML;g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';g.style.width='90px';g.style.height='90px';let dst=dragTarget(kind);let ring=$('#dropRing');if(dst){ring.hidden=false;ring.style.left=dst.x+'px';ring.style.top=dst.y+'px';}}});b.addEventListener('pointercancel',()=>{drag=null;$('#ghost').hidden=true;$('#dropRing').hidden=true});b.addEventListener('pointerup',e=>{if(drag?.b!==b)return;let prev=drag;drag=null;$('#ghost').hidden=true;$('#dropRing').hidden=true;b.dataset.dragged='1';setTimeout(()=>delete b.dataset.dragged,350);let r=sceneEl.getBoundingClientRect();if(!prev.moved){on?.();return}let inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;if(inside){if(kind==='wheel'){let k=closestAxle(e.clientX-r.left,e.clientY-r.top);if(k!==axle)return;}else if(kind==='door'||kind.startsWith('extra:')){let p=dragTarget(kind);if(p&&Math.hypot(e.clientX-r.left-p.x,e.clientY-r.top-p.y)>Math.max(92,r.width*.21))return;}on?.()}else sound();});}
function steps(n){$('#stepdots').innerHTML=Array.from({length:n},(_,i)=>'<i class="'+(i<step?'done':i===step?'now':'')+'"></i>').join('');}
async function cancelRepair(){if(working)return;await finishCurrentRepair();await changeMode('home');}
const partCache=new Map();
function photographPart(obj,angle=0){
 let ss=new THREE.Scene(),cc=new THREE.OrthographicCamera(-1,1,1,-1,.01,30),light=new THREE.HemisphereLight(0xfffaf0,0x829caa,2.1),sun=new THREE.DirectionalLight(0xfff4dd,2.7);sun.position.set(-5,7,3);ss.add(light,sun,obj);obj.updateMatrixWorld(true);
 let bb=new THREE.Box3().setFromObject(obj),s=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3()),size=Math.max(s.x,s.y,s.z)*.65;
 cc.left=-size;cc.right=size;cc.top=size;cc.bottom=-size;cc.position.copy(c).add(new THREE.Vector3(-6*Math.cos(angle),2.3,6*Math.sin(angle)+.35));cc.lookAt(c);cc.updateProjectionMatrix();
 let rt=new THREE.WebGLRenderTarget(112,112,{depthBuffer:true});rt.texture.colorSpace=THREE.SRGBColorSpace;let old=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.clear();renderer.render(ss,cc);let pixels=new Uint8Array(112*112*4);renderer.readRenderTargetPixels(rt,0,0,112,112,pixels);renderer.setRenderTarget(old);rt.dispose();
 let c2=document.createElement('canvas');c2.width=c2.height=112;let ctx=c2.getContext('2d'),im=ctx.createImageData(112,112);for(let y=0;y<112;y++)im.data.set(pixels.subarray((111-y)*448,(112-y)*448),y*448);ctx.putImageData(im,0,0);return c2.toDataURL(); 
}
function partPhoto(kind,t){
 if(!renderer||!car)return '';let key=kind==='wheel'?kind+t:state.name+kind+t+(kind==='oldwheel'?axle:'');if(partCache.has(key))return partCache.get(key);
 let obj,uri='';
 try{if(kind==='wheel')obj=wheelGeometry(.48,.25,t);else if(kind==='oldwheel'&&detached){obj=detached.clone(true);obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.traverse(m=>{if(m.isMesh)m.material=Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone()})}else if(kind==='extra'){obj=makeExtra(t);obj.position.set(0,0,0)}else if(kind==='door'&&door){
 obj=door.clone(true);obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.visible=true;let originals=doorOriginal.map(x=>x[1]),i=0;obj.traverse(m=>{if(!m.isMesh)return;let src=originals[i++]||m.material;m.material=Array.isArray(src)?src.map(x=>panelMaterial(x,t)):panelMaterial(src,t);});}
 if(obj){uri=photographPart(obj,kind==='door'?(doorView()==='rear'?-1.35:doorView()==='front'?1.35:doorView()==='roof'?.15:0):kind==='extra'?.50:0);if(kind!=='door'&&kind!=='oldwheel')dispose(obj);else obj.traverse(m=>{if(m.isMesh)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose())});}
 }catch(e){console.warn('part thumbnail',e);}
 let result=uri?'<img src="'+uri+'" alt="" draggable="false">':kind==='wheel'?wheelIcon(t):kind==='extra'?extraIcon(t):doorIcon('#4a99b6');partCache.set(key,result);return result
}
function snapshotCar(){try{draw();let c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;let x=c.getContext('2d',{willReadFrequently:true});x.drawImage(canvas,0,0);let dat=x.getImageData(0,0,c.width,c.height).data,minX=c.width,minY=c.height,maxX=0,maxY=0;for(let y=0;y<c.height;y+=2)for(let i=0;i<c.width;i+=2){if(dat[(y*c.width+i)*4+3]>35){minX=Math.min(minX,i);minY=Math.min(minY,y);maxX=Math.max(maxX,i);maxY=Math.max(maxY,y);}}if(maxX<=minX||maxY<=minY)return null;let out=document.createElement('canvas');out.width=240;out.height=Math.ceil((maxY-minY)/(maxX-minX)*240);out.getContext('2d').drawImage(c,minX,minY,maxX-minX,maxY-minY,0,0,240,out.height);return out.toDataURL('image/webp',.88)}catch{return null}}
function lampSwitch(on){return icon('<rect x="11" y="12" width="78" height="76" rx="15" fill="#435960" stroke="#2b4146" stroke-width="4"/><rect x="20" y="19" width="60" height="59" rx="10" fill="'+(on?'#547e6e':'#64787b')+'"/><path d="M29 40h18q13 10 0 20H29Z" fill="'+(on?'#fff5b6':'#b8c8c9')+'" stroke="#2d484e" stroke-width="2"/><path d="M55 42h17M55 50h17M55 58h17" stroke="'+(on?'#fff1a0':'#b3c5c6')+'" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="73" r="4" fill="'+(on?'#b8ec85':'#324d53')+'"/>')}
function renderUI(){if(!car)return;let tabs=$('#tabs');tabs.replaceChildren();
 let menu=[['wheel',wheelIcon('sport'),'Колёса'],['paint',icons.paint,'Покраска'],['door',door?partPhoto('door',state.door):icons.door,'Съёмная деталь'],['extra',icons.tools,'Оснащение'],['test',icons.lamp,'Испытание']];
 for(let [m,ic,label] of menu){if(m==='door'&&!door)continue;let b=button(ic,label,()=>m==='home'?openSheet('models'):changeMode(m),'tab',{disabled:working});if(mode===m||m==='home'&&mode==='home')b.classList.add('active');tabs.append(b)}
 tray.replaceChildren();$('#sceneAction').hidden=true;steps(0);
 let add=(ic,l,fn,o={},cl='part')=>tray.append(button(ic,l,fn,cl,{...o,disabled:!!(o.disabled||working)}));
 if(mode==='home'){for(let n of [state.name,...names.filter(x=>x!==state.name).slice(0,5)])add(pic(n),labels[n],()=>loadCar(n),{selected:n===state.name});add(icons.car,'Все машины',()=>openSheet('models'),{},'part');}
 if(mode==='wheel'){if(step===0)add(icons.jack,'Поднять домкрат',raiseJack,{disabled:working},'part big');if(step===1)add(icons.jack,'Опустить домкрат',async()=>{await finishCurrentRepair();renderUI();},{disabled:working},'part big');
 if(step===2){if(detached){add(partPhoto('oldwheel',state.wheels[axle]),'Вернуть прежнее колесо',()=>installWheel(state.wheels[axle]),{drag:'wheel',disabled:working});}for(let t of rimTypes)add(partPhoto('wheel',t),'Колесо '+t,()=>installWheel(t),{drag:'wheel',disabled:working});}
 if(step===3)add(icons.jack,'Опустить домкрат',lowerJack,{disabled:working},'part big');}
 
 if(mode==='paint')for(let c of palette)add(paintIcon(c),'Цвет '+c,()=>choosePaint(c),{selected:paintPick===c,drag:'paint'});
 if(mode==='door'){
 if(step===0)add(partPhoto('door',state.door),'Открыть деталь',openDoor,{disabled:working},'part big');
 if(step===1)add(partPhoto('door',state.door),'Снять деталь',removeDoor,{disabled:working},'part big');
 if(step===2){let styles=[state.door,...['original','red','blue','cream','dark'].filter(x=>x!==state.door)];for(let k of styles)add(partPhoto('door',k),'Установить деталь '+k,()=>installDoor(k),{drag:'door',disabled:working},'part big')}
 if(step===3)add(partPhoto('door',state.door),'Закрыть деталь',closeDoor,{disabled:working},'part big');
 }
 if(mode==='extra'){for(let t of allowedExtras())add(partPhoto('extra',t),t,()=>setExtra(t),{selected:state.extra.includes(t),drag:'extra:'+t,disabled:working})}
 if(mode==='test'){add(lampSwitch(lights),lights?'Выключить фары':'Включить фары',toggleLights,{selected:lights},'part big');add(wheelIcon('sport'),'Крутить колёса',spinWheels,{},'part big');if(door)add(partPhoto('door',state.door),'Открыть и закрыть',testDoor,{},'part big');add(icons.save,'Сохранить машину',saveCar,{},'part big')}
 $('#library').disabled=working;$('#missions').disabled=working;$('#saved').disabled=working;renderMission();draw();
}
let lampMeshes=[],lampMaterials=[],lampManifestPromise=fetch('./assets/lamps/manifest.json').then(r=>r.json()).catch(()=>({})),lampTextureCache=new Map();
function setLightsOff(){
 lights=false;for(let m of lampMaterials){m.emissiveIntensity=0;m.needsUpdate=true}
 for(let o of lampMeshes){o.removeFromParent();o.geometry?.dispose();o.material?.dispose()}lampMeshes=[];draw()
}
const glowTex=(()=>{let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,244,181,.55)');g.addColorStop(.40,'rgba(255,234,159,.28)');g.addColorStop(1,'rgba(255,234,159,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
function createLightPool(anchors){
 if(!carBox)return;let z=carBox.max.z,s=carBox.getSize(new THREE.Vector3()),front=anchors.filter(a=>a[1]<=s.y*.75);if(!front.length)front=anchors.slice(0,2);
 // A soft warm pool projected onto the floor, no floating cones or fake bulbs.
 for(let a of front.slice(0,4)){let mesh=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.50,s.x*.60),Math.max(1.1,s.z*.37)),new THREE.MeshBasicMaterial({map:glowTex,color:0xffeaaa,transparent:true,opacity:.76,depthWrite:false,side:THREE.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.set(a[0],.025,z+.46);car.add(mesh);lampMeshes.push(mesh);}
}
async function toggleLights(){
 if(working||!car||mode!=='test')return;working=true;hand(null);renderUI();await setView('front');
 if(lights){setLightsOff();working=false;renderUI();return;}
 let token=gen,manifest=await lampManifestPromise,rec=manifest[state.name];if(!rec||token!==gen){working=false;renderUI();return}
 lampMaterials=[];for(let def of rec.materials){let tx=null;if(def.mask){try{if(!lampTextureCache.has(def.mask)){let tex=await new THREE.TextureLoader().loadAsync('assets/lamps/'+def.mask);tex.flipY=false;tex.colorSpace=THREE.NoColorSpace;lampTextureCache.set(def.mask,tex)}tx=lampTextureCache.get(def.mask);}catch(e){continue}}
 car.traverse(o=>{if(!o.isMesh)return;for(let m of Array.isArray(o.material)?o.material:[o.material]){if(m.name!==def.material||!m.emissive)continue;if(def.object&&!o.name.includes(def.object)&&!o.parent?.name.includes(def.object))continue;m.emissive.set(0xffedb5);m.emissiveMap=tx;m.emissiveIntensity=2.2;m.needsUpdate=true;lampMaterials.push(m);}});}
 lights=lampMaterials.length>0;if(lights){createLightPool(rec.anchors);sound('done')}working=false;renderUI();
}
async function spinWheels(){if(working||activeSpin)return;working=true;setLightsOff();renderUI();await setView('side');working=false;renderUI();activeSpin=true;sound('start');schedule();setTimeout(()=>{activeSpin=false;draw()},1300)}
async function testDoor(){if(!door||working)return;working=true;setLightsOff();renderUI();await setView(doorView());sound();await tweenPose(door,doorPose(true),530);await new Promise(r=>setTimeout(r,620));await tweenPose(door,doorPose(false),530);working=false;renderUI();}
function saveCar(){if(collection.length>=60)collection.shift();collection.push({...JSON.parse(JSON.stringify(state)),thumbnail:snapshotCar()});persist();burst();sound('done');announce('Машина в гараже');}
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
function checkMission(){renderMission();if(activeMission===null)return;let m=missions[activeMission];if(matches(m)&&!completed.includes(activeMission)){completed.push(activeMission);persist();sound('done');burst();setTimeout(()=>{activeMission=null;renderMission()},1500)}}
async function openSheet(type){if(working||loading)return;if(lift||doorStage>0){if(!await finishCurrentRepair())return;renderUI()}if(mode==='test')setLightsOff();let body=$('#sheet-body');body.replaceChildren();body.dataset.type=type;modal.hidden=false;$('#sheet-icon').innerHTML=type==='models'?icons.car:type==='missions'?icons.mission:icons.garage;
 if(type==='models'){for(const n of names){let b=button(pic(n),labels[n],()=>{closeSheet();activeMission=null;loadCar(n)},'carcard');if(n===state.name)b.classList.add('chosen');body.append(b)}}
 if(type==='missions'){missions.forEach((m,i)=>{let b=button(pic(m.n)+'<div class="taskbits">'+missionBits(m)+(completed.includes(i)?'<span class="mark">✓</span>':'')+'</div>',labels[m.n]+' — задание',()=>{closeSheet();activeMission=i;loadCar(m.n,makeState(m.n));},'carcard taskcard');body.append(b)})}
 if(type==='saved'){body.append(button(icons.save,'Сохранить текущую машину',()=>{saveCar();closeSheet()},'carcard'));collection.forEach(s=>{let b=button((/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(s.thumbnail||'')?`<img src="${s.thumbnail}" alt="">`:pic(s.name))+'<span class="swatch" style="position:absolute;bottom:5px;left:5px;background:'+(s.color||'#dce6db')+'"></span>',labels[s.name],()=>{closeSheet();activeMission=null;loadCar(s.name,s)},'carcard');body.append(b)})}
}
function closeSheet(){modal.hidden=true}
$('#library').innerHTML=icons.car;$('#library').onclick=()=>openSheet('models');$('#missions').innerHTML=icons.mission;$('#missions').onclick=()=>openSheet('missions');$('#saved').innerHTML=icons.garage;$('#saved').onclick=()=>openSheet('saved');$('#sound').innerHTML=icons.sound;$('#sound').onclick=()=>{muted=!muted;$('#sound').innerHTML=muted?icons.mute:icons.sound};$('#close').onclick=closeSheet;modal.onclick=e=>{if(e.target===modal)closeSheet()};window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!modal.hidden)closeSheet();else if(lift||doorStage>0)cancelRepair();else changeMode('home')}})
canvas.addEventListener('pointerdown',e=>{if(loading||working||!car)return;let r=sceneEl.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;canvas.setPointerCapture(e.pointerId);if(mode==='paint'&&paintPick){paintActive=true;paintLast=null;hand(null);paintAt(x,y,true);return}if(mode==='wheel'){let j=jack?project(jack.position.clone().add(new THREE.Vector3(0,.15+lift*.45,0))):null,nearJack=j&&Math.hypot(j.x-x,j.y-y)<Math.max(50,r.width*.09);if(step===0&&nearJack)raiseJack();else if(step===1){let k=closestAxle(x,y);if(k)removeWheel(k);else if(nearJack)finishCurrentRepair().then(renderUI);}else if(step===3&&nearJack)lowerJack();return}if(mode==='door'){let v=doorCenter(),p=v?project(v):null;if(p&&Math.hypot(p.x-x,p.y-y)<Math.max(85,r.width*.24)){if(step===0)openDoor();else if(step===1)removeDoor();else if(step===3)closeDoor();}return}if(mode==='home'){let k=closestAxle(x,y);if(k){changeMode('wheel');return}if(door){changeMode('door');return}changeMode('paint');}if(mode==='test'){toggleLights();}});
canvas.addEventListener('pointermove',e=>{if(!paintActive||!paintPick)return;let r=sceneEl.getBoundingClientRect();paintAt(e.clientX-r.left,e.clientY-r.top)});canvas.addEventListener('pointerup',()=>{paintActive=false;paintLast=null;$('#brush').hidden=true;});canvas.addEventListener('pointercancel',()=>{paintActive=false;paintLast=null;$('#brush').hidden=true;});
const fullscreenIcon=icon('<path d="M10 37V10h27M63 10h27v27M90 63v27H63M37 90H10V63" fill="none" stroke="#37666d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>');
const exitScreenIcon=icon('<path d="M37 10v27H10M90 37H63V10M63 90V63H90M10 63h27v27" fill="none" stroke="#37666d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>');
const fullBtn=$('#fullscreen'),fullHelp=$('#fullhelp');$('#fullhelp-close').onclick=()=>fullHelp.hidden=true;fullHelp.onclick=e=>{if(e.target===fullHelp)fullHelp.hidden=true};
function isFull(){return !!(document.fullscreenElement||document.webkitFullscreenElement)}
function updateFull(){let standalone=window.matchMedia('(display-mode:standalone)').matches||window.matchMedia('(display-mode:fullscreen)').matches||navigator.standalone===true;fullBtn.hidden=standalone&&!isFull();fullBtn.innerHTML=isFull()?exitScreenIcon:fullscreenIcon;fullBtn.setAttribute('aria-label',isFull()?'Выйти из полноэкранного режима':'Полноэкранный режим');resize()}
fullBtn.onclick=async()=>{try{if(isFull()){let exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);else fullHelp.hidden=false;}else{let el=document.documentElement,req=el.requestFullscreen||el.webkitRequestFullscreen;if(!req){fullHelp.hidden=false;return}await req.call(el);}}catch{fullHelp.hidden=false}updateFull()}
document.addEventListener('fullscreenchange',updateFull);document.addEventListener('webkitfullscreenchange',updateFull);window.visualViewport?.addEventListener('resize',resize);updateFull();
window.addEventListener('visibilitychange',()=>{if(document.hidden){activeSpin=false;paintActive=false;persist()}});
loadCar(state.name,state);
