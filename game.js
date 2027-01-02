import {holidaySeason,holidayStory,giftIcon} from './holiday-workshop.js?v=54-holiday';
import {roundedTransfer,poseAlong} from './workshop-transfer.js?v=53-natural';
import {chassisJackPlan,makeChassisJacks,hasVettedPajeroFrame,vettedPajeroFrameContacts} from './jack-rig.js?v=55-pajero';
import {carryService,serviceCarryWaypoints} from './service-motion.js?v=53-natural';
import {bayLayout,baySideCartPose,bayPourOptions,bayFluidScale} from './service-bay-layout.js?v=53-natural';
import {makeFutureCivilExtra,futureCivilExtraLabels} from './future-civil-work.js?v=53-natural';
import {makeFutureExtra,futureExtraLabels} from './future-work.js';
import {makeDiverseWheel,diverseWheelLabels} from './diverse-wheels.js?v=50-transport';
import {diverseExtraLabels,makeDiverseExtra} from './diverse-extras.js?v=50-transport';
import {fantasyExtraLabels,makeFantasyExtra} from './fantasy-work.js?v=50-transport';
import {stories,isStoryId} from './mission-catalog.js?v=53-natural';
import {offroadModels,withFieldGear,towTypes,conflicts} from './field-gear.js?v=50-transport';
import {transferTyre,rollAway,swapTyres,exitDistance} from './wheel-motion.js?v=53-natural';
import {menuArt} from './menu-art.js?v=43-motion';
import {toolArt} from './tool-art.js';
import {labelButton, showCars, shelfArrows, sheetFocus} from './garage-ui.js?v=52-future';
import {createGarageWorkCargo,garageWorkLoadKind} from './garage-work-cargo.js?v=53-natural';
import {extractFusedVinish,addVinishLuggageTub} from './fused-vinish.js?v=35-service';
import {carveVinishWheelWells} from './vinish-wheel-clearance.js?v=44-rack-aisle';
import {uazCabParts,uazCabCamera,uazCartPose,uazBatteryPath,uazPourOptions,uazDragPoint} from './uaz-cab-service.js?v=53-natural';
import {prepareVinishSuspension,isVinishPhysicalService,vinishLiftContacts,fitVinishSuspension,prepareVinishCargo,isVinishHeavyLeaf,vinishSideCargoCartPose,vinishMedicalCargoCartPose,vinishCargoCartRoute} from './vinish-service.js?v=46-models';
import {makeWheelServiceRack,clearWheelRackAisle,suspensionSample,suspensionChoices,applyPhysicalSuspension} from './service-lift-rack.js?v=53-natural';
import {prepareBed,cargoObject,disposeBedPart,bedTransferZ,bedCargoRoute} from './bed-cargo.js?v=50-transport';
import {cleanServiceSpec,hasExpeditionCabin,GARAGE_PAJERO as PUBLIC_PAJERO} from './service-recipe.js?v=55-pajero';
import {hasPajeroExtension,normalizePajero} from './pajero/recipe.js?v=1';
import {PUBLIC_CATALOG,validPublicRecipe,projectPublicStickers,projectPublicSpray} from './gallery-catalog.js?v=55-pajero';
import {retiredLabels,isRetired,modernDraft,retainRetiredDraft} from './retired-models.js?v=50-transport';
import {renderPublicGallery} from './public-gallery.js?v=55-pajero';
import {createCloudSync,newRecordId,mergeCloud} from './cloud-sync.js?v=55-pajero';
import {TURNSTILE_REQUIRED,TURNSTILE_SITE_KEY,PUBLIC_GALLERY_API} from './deployment.js?v=17';
import {beginCreationChallenge} from './turnstile-create.js?v=17';
import {readBackup,downloadBackup} from './local-backup.js?v=55-pajero';
import * as THREE from 'three';
import {MeshoptDecoder} from './assets/three/meshopt_decoder.module.js';
import {GLTFLoader} from './assets/three/GLTFLoader.js';
import {setupWorkshop} from './workshop.js?v=54-holiday';
import {setupGalleryStudio} from './gallery-studio.js?v=19';
import {doorChoices,doorLabel,isDoorPaint,normalizeDoorId,wrapDoor,configureDoor,currentDoorStyle,doorOpenAmount,setDoorOpenAmount,cloneDoorForPhoto,slidingDoorOffset,visibleDoorBounds} from './doors.js?v=43-motion';
import {cloneTractorPart,makeTractorBackhoe,backhoeAnimation,poseBackhoeSupports,makeDigGround,poseDigGround,makeLegacyDigRig,poseLegacyDigRig} from './tractor.js?v=43-motion';
import {LOCAL_SPECS,readLocalModels,saveLocalModel,saveLocalModels,validateLocalModel,parseLocalBundle} from './local-model.js?v=13';
import {beginGitHubDevice,pollGitHubDevice} from './github-device.js?v=16';
import {prepareExcavator} from './excavator.js?v=53-natural';
import {surfaceDecal,reprojectSurfacePoint} from './surface-decal.js?v=24';
import {attachDoorMirrorFragments} from './door-mounts.js?v=21';
import {preparePajeroSleeper,makeSleeper,poseSleeper} from './sleeper.js?v=11';
import {createSurfaceSpray,cleanSpray,MAX_SPRAY_DABS} from './spray-paint.js?v=20';
import {makePajeroMT} from './pajero-mt.js?v=10';
import {hasDetailedOffroad,DETAILED_OFFROAD_CHOICES,DETAILED_OFFROAD_LABELS,detailedOffroadRatio,detailedOffroadWidth,makeDetailedOffroadWheel} from './offroad-wheels.js?v=52-future';
import {makeAuroraBox} from './aurora.js?v=10';
import {newVehicles} from './vehicles-v12.js?v=55-pajero';
import {makeSwampTow} from './swamp-tow.js?v=49-camp';
import {makeBoatTow} from './boat-tow.js?v=48-field';
import {makeSnowblower} from './snowblower.js?v=48-field';
import {buildRoofTent} from './roof-tent.js?v=44-gear';
import {makeDetailedTow,rollTrailer,TOW_ROAD_WHEEL} from './tow-detail.js?v=43-motion';
import {prepareWorkVehicle} from './work-vehicles.js?v=53-natural';
import {createMissionRuntime} from './mission-runtime.js?v=53-natural';
import {liftContacts,makeServiceLift,freeServiceObject,serviceTool,prepareService,exchangeServicePart,fillServiceLiquid,serviceLiquid} from './service.js?v=53-natural';
import {makeServiceCart,cargoProp,makeSleeperPlatform,transferCabinCargo} from './service-cart.js?v=53-natural';
import {beginAnchoredAR} from './ar-live/ar-anchor.mjs?v=53-natural';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const giftEntry=$('#holiday-gift');giftEntry.innerHTML=giftIcon;giftEntry.addEventListener('click',()=>{if(!giftEntry.disabled&&mode==='home')openStory(holidayStory);});
// The linked exhibition viewer uses the exact garage geometry, but is a
// separate read-only document. It never loads personal data, private files or sync.
const galleryPreview=window.parent!==window&&new URLSearchParams(location.search).get('galleryPreview')==='1';
if(galleryPreview)document.documentElement.classList.add('gallery-preview-only');

const LOCAL_MODEL='pajero-mk4-local',LOCAL_III='pajero-iii-local',LOCAL_IDS=[LOCAL_MODEL,LOCAL_III],localModels=new Map();const isLocal=n=>LOCAL_IDS.includes(n),needLocal=()=>LOCAL_IDS.some(n=>!localModels.has(n));let localNotice='',pendingLocalState=null,localImportBusy=false,localBooting=true,localReadError=false,localHydration=null;
const names=['boxy-off-roader','desert-performance-pickup','luxury-suv','flagship-luxury-saloon','v12-grand-tourer','mid-engine-supercar','vip-luxury-van','loader-tractor','fleet-tractor','tracked-excavator',LOCAL_MODEL,LOCAL_III];
const ru=['Внедорожник 4×4','Пустынный пикап','Большой внедорожник','Премиальный седан','Гран-турер','Суперкар','Большой минивэн','Трактор с погрузчиком','Полевой трактор с ковшом','Гусеничный экскаватор','Pajero IV','Pajero III'];
names.splice(7,0,...Object.keys(newVehicles));
ru.splice(7,0,...Object.values(newVehicles).map(v=>v.label));
const labels={...retiredLabels,...Object.fromEntries(names.map((n,i)=>[n,ru[i]]))};
const knownModel=n=>names.includes(n)||isRetired(n);
const modelLabel=n=>isRetired(n)?labels[n]+' · архив':labels[n];
const palette=['#e44b43','#f2bd34','#3ca969','#358bd0','#9c70c9','#f08438','#f4f2e9','#454c59'];
const rimTypes=['cream','sport','mud','steel','gold','blue'];
const stickerKinds=['star','bolt','flame','mountain','paw','dino','checkered','rainbow','rally','planet'];
const stickerLabels={star:'Звезда',bolt:'Молния',flame:'Пламя',mountain:'Горы',paw:'Лапка',dino:'Динозавр',checkered:'Гоночный флаг',rainbow:'Радуга',rally:'Ралли',planet:'Планета',eraser:'Снять наклейку'};

const premiumModels=[...Object.keys(newVehicles),LOCAL_MODEL,LOCAL_III,'boxy-off-roader','desert-performance-pickup','luxury-suv','flagship-luxury-saloon','v12-grand-tourer','mid-engine-supercar','vip-luxury-van'];
const truckModels=[...Object.keys(newVehicles).filter(n=>newVehicles[n].wheelKind==='trail'),LOCAL_MODEL,LOCAL_III,'boxy-off-roader','desert-performance-pickup','luxury-suv','off-road-4x4','pickup-truck','suv','monster-truck','dune-buggy','vintage-truck'];
const trailWheelTypes=['original','allterrain','mud','mudplus','crawler','extreme','sand','beadlock','steel'];
const offroadWheelTypes=new Set(['allterrain','mud','mudplus','crawler','extreme','sand','beadlock','agri']);
const pajeroMT='pajero-mt';
function wheelChoices(){if(pajero)return newVehicles[state.name].wheelChoices.filter(t=>!workshopTyre(t));if(hasDetailedOffroad(state.name)&&!newVehicles[state.name]?.wheelChoices?.includes(pajeroMT))return DETAILED_OFFROAD_CHOICES;if(newVehicles[state.name]?.wheelChoices)return newVehicles[state.name].wheelChoices;return isLocal(state.name)?['original',pajeroMT,...trailWheelTypes.slice(1)]:truckModels.includes(state.name)?trailWheelTypes:['tractor','loader-tractor','fleet-tractor'].includes(state.name)?['original','agri','mud','steel','cream','beadlock']:['delivery-van','camper-van','vip-luxury-van','minivan'].includes(state.name)?['original','cream','steel','allterrain','mud','mudplus']:['original',...rimTypes];}
function wheelFitRatio(type,name=state.name){
 if(type==='original')return 1;
 const detailed=detailedOffroadRatio(name,type);if(detailed!==null)return detailed;
 if(newVehicles[name]?.wheelRatios)return newVehicles[name].wheelRatios[type]??1;
 if(type===pajeroMT)return isLocal(name)?1.10:1;
 const trail={allterrain:1.07,mud:1.13,mudplus:1.18,crawler:1.20,extreme:1.24,sand:1.09,beadlock:1.10,steel:1};
 if(truckModels.includes(name)){let r=trail[type]||1;if(name==='monster-truck')r=1+(r-1)*.52;if(name==='luxury-suv'||name==='dune-buggy')r=1+(r-1)*.70;return r;}
 if(['delivery-van','camper-van','vip-luxury-van','minivan'].includes(name))return ({allterrain:1.04,mud:1.08,mudplus:1.12}[type]||1);
 if(name==='fleet-tractor')return 1;
 if(['tractor','loader-tractor'].includes(name))return ({agri:1.08,mud:1.06,beadlock:1.04}[type]||1);
 return ({sport:1.01,mud:1.035,gold:1.02,blue:1.025}[type]||1);
}
const equipment={
 bogtipper:{label:'Болотный прицеп-самосвал',actions:['Поднять кузов','Опустить кузов'],view:[-.44,.26],ms:1500},
 lighttower:{label:'Прицеп с прожекторами',actions:['Выдвинуть прожекторы','Убрать прожекторы'],view:[-.68,.18],ms:1900},
 boattow:{label:'Прицеп с моторной лодкой',actions:['Поднять мотор','Опустить мотор'],view:[-.77,.32],ms:950},
 snowblower:{label:'Шнековый снегоочиститель',actions:['Запустить шнек'],view:[1.19,.25],ms:2700},
 rooftent:{label:'Палатка на крышу',actions:['Раскрыть палатку','Сложить палатку'],view:[-.55,.22],ms:1300}
};
const extraLabels={...futureCivilExtraLabels,...futureExtraLabels,...diverseExtraLabels,...fantasyExtraLabels,...Object.fromEntries(Object.entries(equipment).map(([id,spec])=>[id,spec.label])),sleeper:'Спальник в салон',backhoe:'Экскаваторная навеска',roofbox:'Обтекаемый бокс',aurora560:'Большой чёрный бокс Аврора 560',rackspare:'Корзина с запасным колесом',bedspares:'Две запаски в кузове',softtop:'Складная крыша',rack:'Корзина на крышу',cargo:'Груз',light:'Мигалки',winch:'Лебёдка',plow:'Ковш / отвал',trailer:'Прицеп',flag:'Флажок',ladder:'Лестница на крышу',bullbar:'Защитные дуги',steelbumper:'Силовой бампер',spotlights:'Противотуманные фары',recovery:'Буксирные проушины',teardrop:'Прицеп-капля',expedition:'Экспедиционный прицеп-автодом',caravan:'Жилой прицеп',sparecarrier:'Калитка с большой запаской',rearladder:'Задняя лестница',jerrycans:'Канистры',towhitch:'Фаркоп',rearbumper:'Задний силовой бампер'};
const frontExtras=['snowblower','winch','plow','bullbar','steelbumper','spotlights','recovery'],rearExtras=['sleeper','backhoe',...towTypes,'sparecarrier','rearladder','jerrycans','towhitch','rearbumper'];
function extraZone(t){return newVehicles[state.name]?.extraZones?.[t]||(frontExtras.includes(t)?'front':rearExtras.includes(t)?'rear':'roof');}

const extras=Object.keys(extraLabels);
const icon=(content,view='0 0 100 100')=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" aria-hidden="true">'+content+'</svg>';
function stickerTile(k){
 if(!stickerArt.has(k)){
  const c=document.createElement('canvas');c.width=c.height=384;const x=c.getContext('2d');x.translate(28,28);x.scale(3.28,3.28);
  const ink='#213c45', cream='#fff8e4';
  const grad=(top,bottom)=>{let g=x.createLinearGradient(0,8,90,100);g.addColorStop(0,top);g.addColorStop(1,bottom);return g};
  const draw=(d,fill,stroke=ink,width=2.4,edge=false)=>{const p=new Path2D(d);x.lineJoin='round';x.lineCap='round';if(edge){x.strokeStyle=cream;x.lineWidth=7;x.stroke(p)}if(fill){x.fillStyle=fill;x.fill(p)}if(stroke){x.strokeStyle=stroke;x.lineWidth=width;x.stroke(p)}};
  const dot=(a,b,r,fill,stroke=null,width=1.8)=>{x.beginPath();x.arc(a,b,r,0,Math.PI*2);x.fillStyle=fill;x.fill();if(stroke){x.strokeStyle=stroke;x.lineWidth=width;x.stroke()}};
  const ell=(a,b,rx,ry,fill,rot=0,stroke=null)=>{x.beginPath();x.ellipse(a,b,rx,ry,rot,0,Math.PI*2);x.fillStyle=fill;x.fill();if(stroke){x.strokeStyle=stroke;x.lineWidth=2;x.stroke()}};
  const sparkle=(a,b,r=6,fill='#fff5bc')=>draw(`M${a} ${b-r}L${a+r*.24} ${b-r*.24}L${a+r} ${b}L${a+r*.24} ${b+r*.24}L${a} ${b+r}L${a-r*.24} ${b+r*.24}L${a-r} ${b}L${a-r*.24} ${b-r*.24}Z`,fill,null);
  if(k==='star'){
   draw('M50 4 63 35 97 38 71 59 80 94 50 76 20 94 29 59 3 38 37 35Z',grad('#ffe477','#f5a928'),ink,2.7,true);
   draw('M50 15 56 41 83 44 62 60 66 77 50 66 34 77 39 57 19 44 43 41Z','#fff2ad',null);draw('M50 15 50 43 34 77 39 57 19 44 43 41Z','#ffe16f',null);
   dot(51,48,5,'#fff9d8');sparkle(14,18,8,'#ffd57b');sparkle(84,17,7,'#ffd57b');
  }
  if(k==='bolt'){
   draw('M58 4 15 57 44 57 32 96 87 36 58 36 71 4Z',grad('#fff57e','#f3ad27'),ink,3,true);draw('M58 13 30 48 53 48 47 67 72 43 48 43Z','#fff9c0',null);
   draw('M7 25 21 21M11 33 20 32M79 72 93 66M82 81 94 77',null,'#f3c53d',4);
  }
  if(k==='flame'){
   draw('M49 4Q38 28 56 43Q70 34 71 16Q92 42 91 69Q86 96 52 98Q20 99 10 76Q3 55 27 33Q24 52 36 57Q45 41 49 4Z',grad('#ff7947','#d83242'),ink,2.6,true);
   draw('M52 40Q43 58 52 67Q64 58 66 49Q84 77 66 91Q45 104 30 85Q20 75 36 61Q33 74 42 76Z',grad('#fff07b','#ffac38'),null);draw('M54 68Q47 75 48 82Q58 75 61 74Q66 85 57 90Q45 96 42 86Q41 79 54 68Z','#fff4ba',null);
  }
  if(k==='mountain'){
   draw('M4 86 31 33 47 59 68 18 98 86Z',grad('#7cc8b0','#3d807d'),ink,2.7,true);
   draw('M4 86 31 33 28 59 47 59 37 86Z','#5aa593',null);draw('M54 44 68 18 81 45 70 40 65 51 60 42Z','#f0f7e7',null);draw('M19 58 31 33 44 56 33 51 28 60Z','#f0f7e7',null);
   dot(22,18,10,'#ffc45c',ink);draw('M8 85Q23 70 37 79T62 78T96 85Z','#316e78',null);draw('M13 86l8-15 8 15M35 86l8-17 8 17M77 86l8-20 8 20',null,'#213d4a',2.4);
  }
  if(k==='paw'){
   const toe=(a,b,rx,ry,rot)=>{x.save();x.translate(a,b);x.rotate(rot);draw(`M0 ${-ry}Q${rx*1.3} ${-ry} ${rx} 2Q${rx*.8} ${ry} 0 ${ry}Q${-rx} ${ry} ${-rx} 1Q${-rx*1.3} ${-ry} 0 ${-ry}Z`,grad('#ffd1a0','#ec9c74'),ink,2.2,true);x.restore()};
   toe(17,35,10,14,-.38);toe(39,20,11,15,-.13);toe(64,20,11,15,.13);toe(85,37,10,14,.38);
   draw('M50 43Q64 43 74 61Q96 74 86 88Q77 99 61 91Q50 84 39 91Q21 99 13 87Q4 75 27 61Q36 43 50 43Z',grad('#ffd1a0','#e79d77'),ink,2.5,true);
   draw('M33 59Q43 49 50 54Q62 49 69 60',null,'#ffe8c8',3.3);
  }
  if(k==='dino'){
   // Rounded cartoon tyrannosaur: big expressive eye, chunky legs, belly and tiny forearms.
   draw('M3 63Q18 65 31 49Q36 38 43 36Q42 18 54 9Q65 1 83 9Q99 15 98 33Q97 43 86 46L75 46Q72 55 73 66Q85 79 79 91L70 95Q61 97 58 91L54 81 46 79 43 92Q41 97 31 95L26 92 32 72Q13 77 3 63Z',grad('#8be683','#359d69'),ink,2.9,true);
   draw('M9 65Q23 68 41 55Q48 48 50 39Q58 47 69 46L68 62Q64 72 49 74Q26 70 9 65Z','#c7ef8c',null);
   draw('M50 43Q61 47 65 52L63 59L56 55L51 58L48 55L53 50',null,ink,2.5);draw('M67 52 72 57 69 61',null,ink,2.5);
   draw('M73 40Q86 45 93 36',null,ink,2.6);draw('M83 43 86 47 89 41','#fff8e4',ink,1.3);
   ell(80,24,7.8,9.3,'#fff8df',-.12,ink);ell(82,25,3,4.7,ink);dot(83,22,1.5,'#ffffff');dot(92,30,1.9,'#285f46');ell(74,38,5.6,2.8,'#f7b380',.1);
   for(let [a,b,r] of [[49,13,3],[59,10,2.2],[45,33,3],[29,55,2],[38,49,2.2],[55,69,2.8],[36,82,2],[68,80,2.2]])dot(a,b,r,'#237f5b');
   draw('M31 94l3-4 4 4M66 94l4-4 4 4',null,'#edf4c7',2.2);sparkle(19,23,9,'#fff0a7');
  }
  if(k==='checkered'){
   draw('M15 5 28 94 18 96 5 9Z','#426171',ink,2.8,true);draw('M17 10Q40 0 59 13Q75 25 95 14L98 67Q76 78 57 67Q36 53 25 66Z','#f5f7ed',ink,2.8,true);
   x.save();x.clip(new Path2D('M17 10Q40 0 59 13Q75 25 95 14L98 67Q76 78 57 67Q36 53 25 66Z'));for(let row=0;row<3;row++)for(let col=0;col<4;col++)if((row+col)%2===0){let a=17+col*20+row*2.7,b=7+row*18+10*Math.sin(col*.9);draw(`M${a} ${b}l20 5 3 18 -20 -5Z`,'#263f4c',null)}x.restore();
  }
  if(k==='rainbow'){
   draw('M7 61A43 43 0 0 1 93 61L93 78H76V60A26 26 0 0 0 24 60V78H7Z','#f25f5b',ink,2.4,true);
   for(let [r,c,w] of [[36,'#ffb04a',7],[29,'#ffe36f',7],[22,'#60c89f',7],[15,'#58a7e4',7]]){x.beginPath();x.arc(50,62,r,Math.PI,0);x.strokeStyle=c;x.lineWidth=w;x.stroke()}
   for(let a of [15,85])draw(`M${a-14} 75Q${a-16} 65 ${a-7} 64Q${a-3} 55 ${a+4} 63Q${a+13} 60 ${a+16} 72Q${a+22} 83 ${a+10} 89H${a-10}Q${a-20} 87 ${a-14} 75Z`,'#f7fbef',ink,2.1,true);sparkle(51,16,6,'#ffd85d');
  }
  if(k==='rally'){
   draw('M6 38 24 23 90 23 96 48 81 76 15 76Z',grad('#f4ba4e','#ea7647'),ink,3,true);
   draw('M14 38H90L84 47H12Z','#f7f3dd',null);draw('M22 59H84L78 69H17Z','#2e8291',null);
   draw('M35 15 60 15 77 41 60 86 35 86 20 41Z','#fff8e4',ink,2.5,true);draw('M47 22 68 42 47 77 27 42Z','#2b5970',ink,1.8);draw('M47 29 58 43 47 63 36 43Z','#f5cf54',null);sparkle(47,45,7,'#fff3bb');
  }
  if(k==='planet'){
   draw('M15 45Q8 25 28 11Q46 -1 68 10Q93 21 91 51Q89 75 67 89Q41 99 21 80Q6 67 15 45Z',grad('#5dc4e9','#6554bc'),ink,2.7,true);
   draw('M18 37Q37 18 57 22Q78 29 88 22L89 40Q69 52 47 40Q27 34 15 50Z','#a6f1e4',null);draw('M19 58Q43 44 59 62T87 59L80 78Q67 86 51 78Q32 69 24 79Z','#9cd1ed',null);
   draw('M7 69Q-2 57 41 40Q87 21 96 30Q101 43 65 60Q18 83 7 69ZM15 65Q30 69 66 51Q85 42 88 35Q71 34 38 48Q16 57 15 65Z','#ffd174',ink,2.3,true);
   sparkle(88,10,7,'#ffd465');sparkle(11,14,5,'#fff0a8');sparkle(89,86,6,'#fff0a8');
  }
  if(k==='eraser'){draw('M17 58 54 17Q60 11 67 17L87 36Q94 43 87 50L50 90 17 58Z',grad('#f4b0aa','#d5808e'),ink,2.5,true);draw('M17 58 50 90 67 72 35 39Z','#eee5d9',ink,2);draw('M53 91H95V85H59Z','#536c71',null)}
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;stickerArt.set(k,{tex,uri:c.toDataURL()});
 }
 return stickerArt.get(k);
}
function stickerIcon(k){return '<img src="'+stickerTile(k).uri+'" alt="" draggable="false">'}
function wheelIcon(type='cream'){if(type==='pajero-mt')return icon('<circle cx="50" cy="50" r="45" fill="#151919"/>'+Array.from({length:18},(_,i)=>'<path d="M40 7L55 7l4 10-10 5-9-5Z" fill="#333b3d" transform="rotate('+i*20+' 50 50)"/>').join('')+'<circle cx="50" cy="50" r="26" fill="#252b2e" stroke="#a3aba9" stroke-width="3"/>'+Array.from({length:6},(_,i)=>'<path d="M44 48L42 25H57L56 48Z" fill="#7b8486" transform="rotate('+i*60+' 50 50)"/>').join('')+'<circle cx="50" cy="50" r="9" fill="#a5adac"/>');let r={cream:'#f2e3bf',sport:'#b6c4cd',mud:'#9eaa8e',mudplus:'#787e73',extreme:'#52595a',steel:'#66757b',gold:'#e8b53e',blue:'#448cc3'}[type]||'#c9c5b7';let sp='';for(let i=0;i<6;i++)sp+='<path d="M50 50L50 22" stroke="'+r+'" stroke-width="'+(type==='sport'?7:9)+'" stroke-linecap="round" transform="rotate('+i*60+' 50 50)"/>';let tread='';for(let i=0;i<12;i++)tread+='<path d="M44 9h12" stroke="#718083" stroke-width="'+(type==='mud'?6:3)+'" transform="rotate('+i*30+' 50 50)"/>';return icon('<circle cx="50" cy="50" r="44" fill="#28353b" stroke="#13232a" stroke-width="2"/>'+tread+'<circle cx="50" cy="50" r="29" fill="#3c484e" stroke="'+r+'" stroke-width="5"/>'+sp+'<circle cx="50" cy="50" r="10" fill="'+r+'" stroke="#e5e9dd" stroke-width="2"/>');}
const icons={
publicGallery:icon('<circle cx="50" cy="48" r="39" fill="#d7e8d4" stroke="#416d64" stroke-width="4"/><path d="M16 48h68M50 10c22 20 22 56 0 76-22-20-22-56 0-76M25 25q25 12 50 0M25 72q25-12 50 0" stroke="#739c85" stroke-width="3" fill="none"/><path d="M18 64l8-13 10-3 9-11h20l11 12 10 5 1 16H13v-6Z" fill="#e5ac5c" stroke="#5b6352" stroke-width="3"/><circle cx="29" cy="70" r="8" fill="#31413d"/><circle cx="72" cy="70" r="8" fill="#31413d"/>'),
cloud:icon('<path d="M25 67h49a17 17 0 0 0 2-34 25 25 0 0 0-48-4 19 19 0 0 0-3 38Z" fill="#9ac7ca" stroke="#315f66" stroke-width="5"/><path d="M50 46v42m-13-15 13 15 13-15" fill="none" stroke="#457962" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'),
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
aurora560:'<path d="M5 64Q4 44 24 31 70 17 95 59L91 73H13Z" fill="#353b3d" stroke="#171b1b" stroke-width="3"/><path d="M7 64H93" stroke="#0e1111" stroke-width="3"/><path d="M21 74v7M76 74v7" stroke="#707879" stroke-width="5"/>',
rack:'<path d="M12 29h76v47H12Z" fill="#556a68" stroke="#283e40" stroke-width="4"/><path d="M23 29v47M41 29v47M59 29v47M77 29v47M12 42h76M12 63h76" stroke="#c1ccbe" stroke-width="5"/>',
cargo:'<rect x="16" y="28" width="68" height="56" rx="3" fill="#b98346" stroke="#85592e" stroke-width="4"/><path d="M16 45h68M16 66h68M20 31l60 49M80 31L20 80" stroke="#dfbc81" stroke-width="5"/>',
light:'<rect x="13" y="35" width="74" height="32" rx="8" fill="#394e56"/><rect x="19" y="40" width="28" height="22" rx="5" fill="#ee6156"/><rect x="53" y="40" width="28" height="22" rx="5" fill="#5cabe7"/><path d="M22 24l-8-9M40 23V10M75 23l8-11" stroke="#dfab4c" stroke-width="5" stroke-linecap="round"/>',
winch:'<rect x="13" y="34" width="54" height="42" rx="8" fill="#596b6e" stroke="#263b40" stroke-width="4"/><circle cx="40" cy="55" r="17" fill="#b9c9c4" stroke="#344b4d" stroke-width="4"/><path d="M48 53q39 1 36 22t-16 8" stroke="#3b4d4d" stroke-width="5" fill="none"/><path d="M68 73v9q10 10 16-2" stroke="#c19d61" stroke-width="6" fill="none"/>',
plow:'<path d="M11 33l45 11 31-12-10 45-52 8Z" fill="#e1a648" stroke="#a76b2d" stroke-width="4" stroke-linejoin="round"/><path d="M24 70l54-4M53 45v35" stroke="#9e732f" stroke-width="5"/>',
trailer:'<path d="M8 40h72v30H8Z" fill="#c59b67" stroke="#745c43" stroke-width="4"/><path d="M80 65h15" stroke="#344e52" stroke-width="6"/><circle cx="29" cy="72" r="12" fill="#263e45"/><circle cx="65" cy="72" r="12" fill="#263e45"/><circle cx="29" cy="72" r="5" fill="#c5cfc4"/><circle cx="65" cy="72" r="5" fill="#c5cfc4"/>',
flag:'<path d="M30 90V10" stroke="#40575c" stroke-width="7"/><path d="M31 11h49v37H31Z" fill="#e56b46"/><path d="M31 11h25v18H31Zm25 18h24v19H56Z" fill="#fff5dc"/>',
ladder:'<path d="M25 90L68 10M41 90L84 10" stroke="#768c8d" stroke-width="7" stroke-linecap="round"/><path d="M32 76l16 0M40 60h16M49 44h16M58 28h16" stroke="#a8bdba" stroke-width="7" stroke-linecap="round"/>'
}[t];return icon(p||'');}
const thumb=n=>isRetired(n)?null:isLocal(n)?localModels.get(n)?.thumbnail:'assets/thumbs/'+n+'.webp'+(n==='uaz-390995-combi-original'?'?v=34-uaz-cabin':n==='pajero-iv-2011-original'?'?v=24':n==='atlas-planet-lab'?'?v=53-natural':'');
const pic=n=>isRetired(n)||isLocal(n)&&!localModels.get(n)?.thumbnail?icons.car:'<img alt="" src="'+thumb(n)+'" draggable="false" decoding="async">';
const sceneEl=$('#scene'),canvas=$('#canvas'),tray=$('#tray'),modal=$('#modal');
// Firefox can initiate native HTML5 image/canvas dragging instead of delivering
// pointermove. Suppress that only on game objects; our JS shelf drag remains.
canvas.draggable=false;sceneEl.draggable=false;
$('#game').addEventListener('dragstart',e=>{if(e.target instanceof Element&&e.target.closest('#scene,#tray,.carcard,#library'))e.preventDefault();},true);

let muted=galleryPreview,audioCtx;
function sound(kind='click'){if(muted)return;try{audioCtx ||=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.type='sine';o.frequency.setValueAtTime(kind==='done'?490:kind==='start'?95:220,t);o.frequency.exponentialRampToValueAtTime(kind==='done'?730:kind==='start'?155:140,t+.14);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.0001,t+.19);o.connect(g).connect(audioCtx.destination);o.start();o.stop(t+.21);}catch{}}
let cloudSync=null,cloudApplying=false,cloudPanel=null,cloudDeleteConfirm=false,cloudChallengeCancel=null,cloudChallengeActive=false;
const LEGACY_STORAGE='garage-v1',PAJERO_STORAGE='garage-v2';
let storage={},storageKey=LEGACY_STORAGE;
if(!galleryPreview)try{
 const upgraded=localStorage.getItem(PAJERO_STORAGE);
 if(upgraded!==null)storageKey=PAJERO_STORAGE;
 storage=JSON.parse(upgraded??localStorage.getItem(LEGACY_STORAGE)??'{}')||{};
}catch{}
let state=storage.current||{}, collection=Array.isArray(storage.collection)?storage.collection:[], completed=storage.completed||[], hints=storage.hints&&typeof storage.hints==='object'?{...storage.hints}:{};
const makeState=n=>({name:n,color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[],spray:[],service:{}});
const clean=(s,migrateLegacy=true)=>normalizePajero({...makeState(knownModel(s?.name)?s.name:'boxy-off-roader'),...s,service:cleanServiceSpec(s?.name,s?.service),wheels:{front:s?.wheels?.front||'original',rear:s?.wheels?.rear||'original'},extra:Array.isArray(s?.extra)?s.extra.filter(x=>extras.includes(x)):[],spray:cleanSpray(s?.spray),stickers:Array.isArray(s?.stickers)?s.stickers.filter(x=>stickerKinds.includes(x?.kind)&&typeof x.mesh==='string'&&[x.pos,x.normal].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite))&&Number.isFinite(x.size)&&x.size>.05&&x.size<2).slice(0,24):[]},{migrateLegacy});
state=clean(state.name?state:makeState('boxy-off-roader')); if(!knownModel(state.name))state=makeState('boxy-off-roader');if(isLocal(storage.pendingLocalState?.name))pendingLocalState=clean(storage.pendingLocalState);
function persist(nextCollection=collection,nextCompleted=completed){
 if(galleryPreview||localBooting)return false;
 const extended=hasPajeroExtension(state)||nextCollection.some(hasPajeroExtension)||hasPajeroExtension(pendingLocalState);
 const key=extended?PAJERO_STORAGE:storageKey;
 try{
  // Leave the previous key readable by an older client, which cannot round-trip these parts.
  localStorage.setItem(key,JSON.stringify({current:state,collection:nextCollection,completed:nextCompleted,hints,storyDone,pendingLocalState:pendingLocalState||undefined}));
  storageKey=key;
  if(!cloudApplying)cloudSync?.notify();
  return true;
 }catch(e){console.warn('garage storage',e);return false;}
}
// Cloud content is explicitly projected from local recipes, never serialized wholesale.
const cloudRecipeHash=async v=>{if(!v)return null;const b=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v))));return Array.from(b,x=>x.toString(16).padStart(2,'0')).join('')};
const cloudNamed=(v,max=80)=>typeof v==='string'&&v.length<=max&&/^[a-z0-9_-]+$/i.test(v)?v:null;
function cloudRecipe(v){if(!v||!knownModel(v.name))return null;const c=clean(v,false),wheel=x=>cloudNamed(x)||'original';return {name:c.name,color:typeof c.color==='string'&&/^#[a-f0-9]{6}$/i.test(c.color)?c.color:null,wheels:{front:wheel(c.wheels.front),rear:wheel(c.wheels.rear)},extra:[...new Set(c.extra)].slice(0,40),door:cloudNamed(c.door)||'original',stickers:c.stickers.filter(x=>x.mesh.length<=180&&[...x.pos,...x.normal].every(n=>Math.abs(n)<10000)).map(x=>({kind:x.kind,mesh:x.mesh,pos:x.pos.map(n=>+n.toFixed(5)),normal:x.normal.map(n=>+n.toFixed(5)),size:x.size})),spray:c.spray.map(x=>({n:x.n,p:x.p.slice(),i:x.i,m:x.m.slice(),c:x.c})),...(Object.keys(c.service).length?{service:c.service}:{})}}
function ensureCloudRecords(){let changed=false;for(const item of collection){if(!item||!knownModel(item.name))continue;if(!/^[a-zA-Z0-9_-]{10,80}$/.test(item._cloudId||'')){item._cloudId=newRecordId();item._cloudCreated=Date.now();changed=true;}}return changed;}
const cloudLocalOnly=recipe=>newVehicles[recipe?.name]?.cloudLocalOnly||hasPajeroExtension(recipe);
function cloudLocal(networkOnly=false){let identified=ensureCloudRecords();let current=cloudRecipe(state),stock=JSON.stringify(current)===JSON.stringify(cloudRecipe(makeState('boxy-off-roader'))),pending=cloudRecipe(pendingLocalState),records=collection.map(x=>({id:x?._cloudId,created:Number.isSafeInteger(x?._cloudCreated)?x._cloudCreated:Date.now(),recipe:cloudRecipe(x)})).filter(x=>x.id&&x.recipe);if(pending){if(stock)current=pending;else if(!records.some(x=>JSON.stringify(x.recipe)===JSON.stringify(pending))){let id=pendingLocalState._cloudId;if(!id){pendingLocalState._cloudId=id=newRecordId();identified=true}let created=pendingLocalState._cloudCreated;if(!created){pendingLocalState._cloudCreated=created=Date.now();identified=true}records.push({id,created,recipe:pending})}}
 if(identified){const was=cloudApplying;cloudApplying=true;try{if(!persist())throw Error('Браузер не смог сохранить идентификаторы машин. Облачная копия не изменена.')}finally{cloudApplying=was}}
 const pajeroLocalOnly=hasPajeroExtension(current)||records.some(r=>hasPajeroExtension(r.recipe));
 return {schema:1,records:networkOnly?records.filter(x=>!cloudLocalOnly(x.recipe)):records,completed:[...new Set((Array.isArray(completed)?completed:[]).filter(n=>Number.isSafeInteger(n)&&n>=0&&n<1000))],storyDone:[...new Set((Array.isArray(storyDone)?storyDone:[]).filter(isStoryId))],current:networkOnly&&cloudLocalOnly(current)?null:current,isPristine:stock&&!pending,pajeroLocalOnly};
}
async function applyCloud(snapshot,{restore=false,expectedHash,networkOnly=false}={}){
 const localHash=await cloudRecipeHash(cloudLocal(networkOnly).current);
 const changed=expectedHash!==undefined&&localHash!==expectedHash;
 const protectedDraft=()=>networkOnly&&cloudLocalOnly(state);
 if(changed||protectedDraft())restore=false;
 const prevCollection=collection,prevCompleted=completed,prevStories=storyDone,prevPending=pendingLocalState;
 ensureCloudRecords();
 const byId=new Map(collection.filter(x=>x?._cloudId).map(x=>[x._cloudId,x]));
 for(const r of snapshot.records){
  const recipe=cloudRecipe(r.recipe);
  if(!recipe||typeof r.id!=='string')continue;
  const local=byId.get(r.id);
  // Keep the richer recipe at its stable ID. The legacy version remains in the remote snapshot.
  if(networkOnly&&hasPajeroExtension(local))continue;
  if(!local||JSON.stringify(cloudRecipe(local))===JSON.stringify(recipe)){
   byId.set(r.id,{...recipe,_cloudId:r.id,_cloudCreated:r.created,...(local?.thumbnail?{thumbnail:local.thumbnail}:{})});
  }else if(![...byId.values()].some(x=>JSON.stringify(cloudRecipe(x))===JSON.stringify(recipe))){
   const id=newRecordId();
   byId.set(id,{...recipe,_cloudId:id,_cloudCreated:r.created});
  }
 }
 if((changed||restore&&isRetired(snapshot.current?.name))&&snapshot.current){
   const recipe=cloudRecipe(snapshot.current);
   if(recipe&&![...byId.values()].some(x=>JSON.stringify(cloudRecipe(x))===JSON.stringify(recipe))){
     const hash=await cloudRecipeHash(recipe);
     const id='draft-'+hash.slice(0,40);
     byId.set(id,{...recipe,_cloudId:id,_cloudCreated:Date.now()});
   }
   restore=false;
 }
 const next=[...byId.values()].sort((a,b)=>(a._cloudCreated||0)-(b._cloudCreated||0)||String(a._cloudId).localeCompare(String(b._cloudId)));collection=next;completed=[...new Set([...(Array.isArray(completed)?completed:[]),...snapshot.completed])];storyDone=[...new Set([...storyDone,...snapshot.storyDone])];cloudApplying=true;try{
   const draft=cloudRecipe(snapshot.current);if(restore&&draft&&isLocal(draft.name)&&!localModels.has(draft.name)){if(!pendingLocalState)pendingLocalState=clean(draft);}
   if(!persist()){collection=prevCollection;completed=prevCompleted;storyDone=prevStories;pendingLocalState=prevPending;return false}
   // The explicit restore can select a cloud draft. A background merge only adds
   // saved recipes and progress; it never interrupts live repairs or missions.
   if(restore&&!protectedDraft()&&draft&&(!isLocal(draft.name)||localModels.has(draft.name))&&!working&&!loading&&!missionRuntime){await loadCar(draft.name,draft);}
   return true;
 }finally{cloudApplying=false}}
let renderer,world,camera,root,car,bounds,carBox,workshop,loaded='',loading=false,gen=0,missionRuntime=null,arActive=false;
let storyDone=Array.isArray(storage.storyDone)?storage.storyDone:[];
let wheelGroups={},wheelMeta={},doorTargets=[],door=null,doorOrigin=null,doorOriginal=[],paintSurface=[],stickerSurface=[],paintPick=null,paintProgress=0,paintFrom=null,paintActive=false,paintLast=null,paintData=[],paintCoverage=null;
const sprayPainter=createSurfaceSpray(THREE);let paintChanged=false;
let liftWheel=null,jackWheel=null,servicePartFocus=false;
let mode='home',step=0,axle=null,lift=0,rideHeight=0,wheelFocus=0,working=false,modeGeneration=0,activeMission=null,lights=false,accessoryObjects={},jack=null,hub=null,doorRemoved=false,detached=null,extraArea='front',stockSpare=[];
let animated=[],frameRequested=false,activeSpin=false,lastSpinFrame=0,tractorDriving=false,stickerPick=null,stickerMeshes=[],stickerArt=new Map();
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),lightColor=new THREE.Color(0xffffff);
const shadowTex=(()=>{let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(39,59,55,.52)');g.addColorStop(.45,'rgba(39,59,55,.32)');g.addColorStop(1,'rgba(39,59,55,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
let shadows=[],towShadow=null;
function makeCarShadows(){
 for(const o of shadows){o.removeFromParent();o.geometry.dispose();o.material.dispose();}shadows=[];
 let s=carBox.getSize(new THREE.Vector3()),c=carBox.getCenter(new THREE.Vector3());
 const add=(x,z,w,l,alpha)=>{let o=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:alpha,depthWrite:false,side:THREE.DoubleSide}));o.rotation.x=-Math.PI/2;o.position.set(x,.004,z);root.add(o);shadows.push(o)};
 add(c.x,c.z,s.x*1.28,s.z*1.10,.64);
 for(let m of wheelMeta.front.concat(wheelMeta.rear))add(m.currentX??m.pos.x,m.pos.z,(m.currentWidth||m.width)*2.35,(m.currentR||m.r)*1.30,.84);
 sceneEl.classList.add('real-shadow');
}
try{
 renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(galleryPreview?1:1.7,devicePixelRatio||1));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
 world=new THREE.Scene();camera=new THREE.PerspectiveCamera(36,1,.05,140);workshop=galleryPreview?setupGalleryStudio(THREE,world,renderer):setupWorkshop(THREE,world,renderer);
 root=new THREE.Group();world.add(root);
}catch(e){console.error(e);$('#fallback').hidden=false;$('#fallback').innerHTML=pic(state.name);canvas.hidden=true;$('#loading').hidden=true;$('#announce').textContent='Для интерактивной мастерской нужен браузер с WebGL.';}
function draw(updateShadows=true){if(!renderer||!camera||missionRuntime||arActive)return;const previous=renderer.shadowMap.autoUpdate;if(updateShadows){workshop?.update(lights,car);if(shadows.length){shadows[0].material.opacity=.64-.22*Math.min(1,lift/.60);for(let i=1;i<shadows.length;i++)shadows[i].material.opacity=.84*Math.max(.09,1-lift/.48);}}else renderer.shadowMap.autoUpdate=false;try{renderer.render(world,camera);}finally{renderer.shadowMap.autoUpdate=previous;}}
function schedule(){if(frameRequested)return;frameRequested=true;requestAnimationFrame(tick)}
function spinning(){return false;} // no artificial wheels rotating on the ground
function tick(t){frameRequested=false;const animating=animated.length>0;animated=animated.filter(a=>{let p=THREE.MathUtils.clamp((t-a.start)/a.ms,0,1);a.fn(p*p*(3-2*p),p);if(p===1){a.done?.();return false}return true});const rotating=spinning();let redraw=animating;if(rotating){if(!lastSpinFrame)lastSpinFrame=t;const elapsed=t-lastSpinFrame;if(elapsed>=65||animating){const delta=Math.min(.16,elapsed/1000)*1.8;for(const k of Object.keys(wheelGroups))wheelGroups[k].forEach(w=>w.rotation.x=(w.rotation.x+delta)%(Math.PI*2));pajero?.rideChanged();lastSpinFrame=t;redraw=true;}}else lastSpinFrame=0;if(redraw)draw(animating);if(animated.length||rotating)schedule();}
function anim(ms,fn){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)ms=Math.min(ms,140);
 return new Promise(done=>{animated.push({start:performance.now(),ms,fn,done});schedule()})}
let excavatorController=null,excavatorBackdrop=null;
let sleeperRig=null,sleeperOpen=false,sleeperFocus=false,workController=null,workFrame=null,workCargo=null;
let bedRig=null;
let serviceCart=null, suspensionToolKind=null,cargoScene=null, rearSeat=null, cargoHit=null, strutSelected=false;
let uazCabSide=null,uazServiceFocus=null;
let wheelRackPage=0;
let serviceRig=null,serviceLift=null,serviceContacts=null,serviceFrame=null,liftSwing=0,liftContact=0,serviceBay=false,serviceAxle=null,serviceHiddenWheel=null;
let tractorBackhoeTemplate=null,tractorClips=[],tractorLiveFrame=null;
let viewAngle=.68,viewElevation=.26,viewZoom=1,cameraMove=0,orbitGesture=null;
let rearTowFocus=false,gearFrame=null;
const views={futureWorkDeck:[-1.10,.60,1.08],serviceMedCargo:[-1.88,.32,1.14],serviceTruckCargoLeft:[-.08,.30,1.08],serviceBusCargo:[Math.PI+.08,.30,1.08],serviceFrunk:[1.72,.52,1.10],serviceBed:[-1.72,.44,1.08],serviceCamperCargo:[-1.72,.26,1.08],serviceCargo:[-1.72,.34,1.10],serviceLift:[.46,.21,1],serviceBay:[Math.PI/2,.67,1.10],serviceBayNear:[0,.58,1.08],serviceBayFar:[Math.PI,.58,1.08],serviceRight:[Math.PI-.17,.18,1.04],serviceLeft:[.16,.22,1.04],liftWheelLeft:[.02,-.10,1.16],liftWheelRight:[Math.PI-.02,-.10,1.16],sleeper:[-1.48,.105,1.06],excavator:[.34,.54,1],excavatorDump:[2.38,.43,1],home:[.45,.22,1],side:[0,.17,1.08],front:[1.14,.20,1.03],rear:[-1.24,.19,1.03],sideDoor:[-.18,.16,1.06],tractorOppositeDoor:[Math.PI+.18,.16,1.06],digFront:[.67,.24,1.04],tow:[-.36,.19,1.02],roof:[-.44,.57,1.04]};
function applyCamera(){
 if(pajero?.fit())return;
 if(!renderer||!carBox)return;
 if(serviceRig?.cabInside&&mode==='service'&&uazCabSide){
  const rect=sceneEl.getBoundingClientRect(),aspect=Math.max(.2,rect.width/Math.max(1,rect.height)),v=uazCabCamera(THREE,uazCabSide,aspect,serviceRig,uazServiceFocus);
  workshop.frame(camera,{target:v.target,angle:uazCabSide==='fl'?Math.PI:0,elevation:.2,h:1.25,aspect,depth:.8});camera.position.copy(v.position);camera.lookAt(v.target);camera.userData.aim.copy(v.target);camera.fov=v.fov;camera.near=.035;camera.zoom=1;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return;
 }
 let rect=sceneEl.getBoundingClientRect(),aspect=Math.max(.2,rect.width/Math.max(1,rect.height)),framing=carBox.clone().translate(new THREE.Vector3(0,car.position.y,0));
 for(const k of ['front','rear'])for(const m of wheelMeta[k]||[]){const c=car.localToWorld(wheelCenter(m)),r=m.currentR||m.r,half=(m.currentWidth||m.width)/2;framing.expandByPoint(c.clone().add(new THREE.Vector3(-half,-r,-r)));framing.expandByPoint(c.clone().add(new THREE.Vector3(half,r,r)));}
 for(const o of Object.values(accessoryObjects)){if(o.parent&&o.visible&&!o.userData.parked&&((mode!=='wheel'&&!rearTowFocus)||!towTypes.includes(o.userData.extra))){let b=new THREE.Box3().setFromObject(o);framing.union(b)}}
 if(matchingStockSpare&&matchingStockSpare.visible)framing.union(new THREE.Box3().setFromObject(matchingStockSpare));if(workCargo?.loaded)framing.union(workCargo.bounds());
 const close=mode==='wheel'&&wheelFocus>0&&axle&&wheelMeta[axle]?.length;
 if(close){
   const meta=wheelMeta[axle][exposedIndex(axle)],p=car.localToWorld(wheelCenter(meta)),r=meta.currentR||meta.r;
   let focusBox=new THREE.Box3(p.clone().add(new THREE.Vector3(-r*1.6,-r*1.6,-r*1.4)),p.clone().add(new THREE.Vector3(r*1.6,r*2.7,r*1.4)));
   if(detached)focusBox.union(new THREE.Box3().setFromObject(detached));framing.min.lerp(focusBox.min,wheelFocus);framing.max.lerp(focusBox.max,wheelFocus);
 }
 if(serviceLift&&!close&&!serviceBay&&!serviceRig?.doors.some(d=>serviceRig.amount(d.key)))framing.union(new THREE.Box3().setFromObject(serviceLift.group));if(serviceRig&&mode==='service'){for(const [k,p] of serviceRig.poses)if(p.f>.01)framing.union(new THREE.Box3().setFromObject(p.node));if(serviceBay&&!lift&&!serviceFrame){const b=carBox.clone().translate(new THREE.Vector3(0,car.position.y,0)),s=b.getSize(new THREE.Vector3());b.min.z=b.max.z-Math.min(1.68,s.z*.34);b.min.y+=s.y*.36;
 const h=serviceRig.parts.hood;
 if(bayLayout(state.name)?.side||(workController&&newVehicles[state.name]?.physicalService)){
  // On tall specialty machinery, keep the entire work area, not a distant
  // crane boom, in the fit. Leave room for a lifted battery or tilted jug.
  const bay=new THREE.Box3();
  for(const k of ['battery','coolant','washer','oil'])if(serviceRig.parts[k])bay.union(new THREE.Box3().setFromObject(serviceRig.parts[k]));
  if(h)bay.union(new THREE.Box3().setFromObject(h));
  if(!bay.isEmpty()&&bayLayout(state.name)?.side){
   b.copy(bay).expandByVector(new THREE.Vector3(.35,.36,.45));b.min.y=Math.min(b.min.y,.80);b.max.y+=.28;
  }else if(!bay.isEmpty()){
   b.min.y=Math.min(b.min.y,bay.min.y-.32);b.max.y=Math.min(b.max.y,bay.max.y+.53);
   b.min.z=Math.min(b.min.z,bay.min.z-.22);
  }
 }
 if(h)b.union(new THREE.Box3().setFromObject(h));framing=b;}}if(mode==='service'&&serviceAxle==='tail'&&!serviceBay&&!lift&&serviceRig?.amount('tail')>.001){const b=carBox.clone().translate(new THREE.Vector3(0,car.position.y,0));if(bedRig?.medical){b.min.set(-1.15,.35,bedRig.route('cargoL')[0].z-.18);b.max.set(.18,1.35,bedRig.front+.22);}else if(bedRig?.sideAccess){const neg=bedRig.sideSign<0;b.min.set(neg?-1.70:.55,.15,bedRig.rear-.25);b.max.set(neg?-.55:1.70,1.12,bedRig.front+.25);}else if(bedRig?.frontAccess){b.min.z=bedRig.front-.32;b.min.y+=.13;}else {b.max.z=bedRig?bedRig.front+.22:b.min.z+(b.max.z-b.min.z)*.49;b.min.y+=.25;
 if(workController&&newVehicles[state.name]?.physicalService&&bedRig?.slots){
  const floor=bedRig.floor+car.position.y;
  b.min.y=Math.min(b.min.y,floor-.30);b.max.y=Math.min(b.max.y,floor+.95);
 }
}if(bedRig?.medical&&serviceRig.parts.tailExtra)b.union(new THREE.Box3().setFromObject(serviceRig.parts.tailExtra));else {b.union(new THREE.Box3().setFromObject(serviceRig.parts.tail));if(serviceRig.parts.tail2)b.union(new THREE.Box3().setFromObject(serviceRig.parts.tail2));}for(const o of Object.values(bedRig?.objects||{}))b.union(new THREE.Box3().setFromObject(o));framing=b;}if(serviceFrame)framing=serviceFrame.clone();if(serviceCart&&!servicePartFocus)framing.union(new THREE.Box3().setFromObject(serviceCart.group));if(workFrame){if(mode==='test'&&workController?.joints.has('Future_Load'))framing=workFrame.clone();else framing.union(workFrame);}if(tractorLiveFrame)framing.union(tractorLiveFrame);if(excavatorController?.frame)framing.union(excavatorController.frame);else if(state.name==='tracked-excavator'&&car.position.z)framing.union(new THREE.Box3().setFromObject(car));
 if((premiumModels.includes(state.name)||['loader-tractor','fleet-tractor'].includes(state.name))&&mode==='door'&&door){framing.union(new THREE.Box3().setFromObject(door));if(oldPanel)framing.union(new THREE.Box3().setFromObject(oldPanel));}
 if(sleeperFocus&&sleeperRig){framing=new THREE.Box3(new THREE.Vector3(-.84,.49+car.position.y,-2.36),new THREE.Vector3(.84,1.78+car.position.y,-.35));}
 if(gearFrame&&mode==='extra')framing=gearFrame.clone();
 // Portrait wheel inspection fits the three real targets (hub, old tyre,
 // stock rack) separately, including the jack case. The clear side aisle
 // between them is not a fictitious solid volume that shrinks the controls.
 let inspectionBoxes=null;if(aspect<.85&&mode==='wheel'&&step===2&&axle&&detached&&serviceCart?.kind==='wheel-service'&&!servicePartFocus){const k=axle,index=liftWheel?.index??exposedIndex(k),part=liftWheel?.part,m=wheelMeta[k][index],r=m.currentR||m.r,home=wheelGroups[k][index].getWorldPosition(new THREE.Vector3()),hull=new THREE.Box3(home.clone().add(new THREE.Vector3(-r*.58,-r*1.15,-r*1.18)),home.clone().add(new THREE.Vector3(r*.58,r*1.4,r*1.18)));if(part)hull.union(new THREE.Box3().setFromObject(part.node));inspectionBoxes=[hull,new THREE.Box3().setFromObject(serviceCart.group),new THREE.Box3().setFromObject(detached)];framing=new THREE.Box3();for(const box of inspectionBoxes)framing.union(box);}
 let sz=framing.getSize(new THREE.Vector3()),center=framing.getCenter(new THREE.Vector3());
 let width=Math.abs(Math.cos(viewAngle))*sz.z+Math.abs(Math.sin(viewAngle))*sz.x;
 let depth=Math.abs(Math.cos(viewAngle))*sz.x+Math.abs(Math.sin(viewAngle))*sz.z;
 let height=sz.y+Math.abs(Math.sin(viewElevation))*depth;
 let work=mode==='door'?Math.max(.7,sz.x*.38):mode==='test'?Math.max(.4,sz.z*.13):.2;
 let h=Math.max((height*1.16+.20+work*.24)/viewZoom,(width+(aspect<.85?.40:.72)+work)/(aspect*.90));
 let zCenter=center.z,yCenter=sleeperFocus?1.12+car.position.y:close||serviceBay||serviceFrame?center.y:framing.min.y+sz.y*.49+.18;
 if(mode==='door'&&viewAngle<-.65)zCenter-=sz.z*.09;
 if(mode==='test'&&viewAngle>.65){zCenter+=sz.z*.06;yCenter-=sz.y*.04;}
 let target=new THREE.Vector3(center.x,yCenter,zCenter);
 workshop.frame(camera,{target,angle:viewAngle,elevation:viewElevation,h,aspect,depth});
 // Fit actual projected volume rather than an orthographic approximation. Keeps big rigs
 // inside the viewport and gives small portrait vehicles every available pixel.
 camera.zoom=1;camera.updateProjectionMatrix();let maxX=0,maxY=0;
 for(const box of inspectionBoxes||[framing])for(let x of [box.min.x,box.max.x])for(let y of [box.min.y,box.max.y])for(let z of [box.min.z,box.max.z]){let p=new THREE.Vector3(x,y,z).project(camera);maxX=Math.max(maxX,Math.abs(p.x));maxY=Math.max(maxY,Math.abs(p.y));}
 let maxZoom=inspectionBoxes?1.85:mode==='door'?1.06:1.55;camera.zoom=Math.min(maxZoom,.95/Math.max(.01,maxX),.87/Math.max(.01,maxY));camera.updateProjectionMatrix();

}
function cameraPose(){
 const target=camera.userData.aim?.clone()||new THREE.Vector3();
 return {target,q:camera.quaternion.clone(),r:camera.position.distanceTo(target),zoom:camera.zoom,fov:camera.fov};
}
// Move around the workpiece, even for a change of side. A straight line
// between opposite camera positions would take the lens through the car.
async function smoothServiceRefit(ms=420){
 if(!camera)return;
 const from=cameraPose();
 applyCamera();
 const to=cameraPose();
 if(from.target.distanceTo(to.target)+from.q.angleTo(to.q)+Math.abs(from.r-to.r)+Math.abs(from.zoom-to.zoom)+Math.abs(from.fov-to.fov)<.0001){draw();return;}
 const token=++cameraMove;
 const size=sceneEl.getBoundingClientRect();
 cameraFit={token,w:size.width,h:size.height};
 function frame(p){
  if(token!==cameraMove)return;
  camera.quaternion.slerpQuaternions(from.q,to.q,p);
  camera.userData.aim.lerpVectors(from.target,to.target,p);
  camera.position.set(0,0,THREE.MathUtils.lerp(from.r,to.r,p)).applyQuaternion(camera.quaternion).add(camera.userData.aim);
  camera.zoom=THREE.MathUtils.lerp(from.zoom,to.zoom,p);
  camera.fov=THREE.MathUtils.lerp(from.fov,to.fov,p);
  workshop.follow(camera,Math.asin(THREE.MathUtils.clamp((camera.position.y-camera.userData.aim.y)/camera.position.distanceTo(camera.userData.aim),-1,1)));
  camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
 }
 frame(0);
 await anim(ms,frame);
 if(cameraFit?.token===token)cameraFit=null;
}
let cameraFit=null;
function resize(){
 if(!renderer||arActive)return;
 if(missionRuntime){missionRuntime.resize();return;}
 const r=sceneEl.getBoundingClientRect();
 renderer.setSize(Math.max(r.width,1),Math.max(r.height,1),false);
 // Layout may report the new shelf size a frame after setView measured it.
 // Only an actual change of viewport invalidates the ongoing camera move.
 if(!cameraFit||cameraFit.w!==r.width||cameraFit.h!==r.height){
  cameraMove++;cameraFit=null;applyCamera();
 }
 draw();
}
function doorView(){if(!door)return 'side';if(/^(Front_Door|Door_[FLR]{1,2})$/.test(door.name)&&premiumModels.includes(state.name))return door.position.x>0?'tractorOppositeDoor':'sideDoor';if(['loader-tractor','fleet-tractor'].includes(state.name)||newVehicles[state.name]&&!/rear_door|door_rear$|tailgate/i.test(door.name))return door.position.x>0?'tractorOppositeDoor':'sideDoor';let n=door.name.toLowerCase();return /rear_door|door_rear$|tailgate/.test(n)?'rear':/front_door|fork_carriage/.test(n)&&!premiumModels.includes(state.name)?'front':/roof_tent|ladder/.test(n)?'roof':'sideDoor';}
async function setView(which,instant=false){gearFrame=null;let v=(views[which]||views.side).slice(),from=[viewAngle,viewElevation,viewZoom];cameraMove++;rearTowFocus=which==='rear'&&mode==='extra'&&state.extra.some(t=>towTypes.includes(t));if(rearTowFocus&&state.extra.some(t=>equipment[t]&&towTypes.includes(t))){rearTowFocus=false;v=views.tow.slice();}if(rearTowFocus){v[0]=-.25;v[1]=.32;v[2]=1.03;}if(which==='serviceCargo'&&state.name==='taiga-4x4')v[1]=.46;if(which==='serviceBay'&&newVehicles[state.name]?.frontHingedHood){v[0]=.12;v[1]=.78;v[2]=1.10;}if(which==='home'&&sceneEl.clientWidth<sceneEl.clientHeight){v[0]=1.00;v[1]=.23;}if(which==='serviceLift'&&sceneEl.clientWidth<sceneEl.clientHeight){v[0]=.16;v[1]=.21;}if(liftWheel&&sceneEl.clientWidth<sceneEl.clientHeight&&(which==='liftWheelLeft'||which==='liftWheelRight')){const a=liftWheel.k==='front'?-.10:.10;v[0]=liftWheel.side<0?a:Math.PI-a;v[1]=newVehicles[state.name]?.liftLayout?.portraitElevation??.40;}v[0]=from[0]+Math.atan2(Math.sin(v[0]-from[0]),Math.cos(v[0]-from[0]));if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){[viewAngle,viewElevation,viewZoom]=v;applyCamera();draw();return;}
 hand(null);
 [viewAngle,viewElevation,viewZoom]=v;
 viewAngle=Math.atan2(Math.sin(viewAngle),Math.cos(viewAngle));
 await smoothServiceRefit(350+Math.min(340,Math.abs(v[0]-from[0])*135));
}
new ResizeObserver(resize).observe(sceneEl);
function dispose(o){o?.traverse(x=>{if(x.isMesh){if(x.isInstancedMesh)x.dispose();x.geometry?.dispose();(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>{if(!m)return;for(const k of Object.keys(m))if(m[k]?.isTexture)m[k].dispose();m.dispose()})}})}
function material(color,metal=0.1,rough=.52){return new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough})}
function box(w,h,d,c,x=0,y=0,z=0){let m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(c));m.position.set(x,y,z);return m}
function cyl(r1,r2,h,c,rad=24){return new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,rad),material(c,.15,.55))}
function beveledBlock(w,h,d,c,bevel=Math.min(w,h,d)*.12,metal=.12,rough=.52){
 let sh=new THREE.Shape();let x=w/2-bevel,y=h/2-bevel;sh.moveTo(-x,-y);sh.lineTo(x,-y);sh.lineTo(x,y);sh.lineTo(-x,y);sh.closePath();let geo=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.001,d-2*bevel),bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,steps:1});geo.translate(0,0,-(d-2*bevel)/2);return new THREE.Mesh(geo,material(c,metal,rough));
}
function wheelGeometry(r,width,type){
 if(type===pajeroMT)return makePajeroMT(THREE,r,width);
 let g=new THREE.Group(),color={cream:0xc9c5b7,sport:0xa7acb0,mud:0x555e53,mudplus:0x737d6c,extreme:0x3e4543,steel:0x4c5352,gold:0xbc9b52,blue:0x3c7298,allterrain:0x9ca5a6,crawler:0x515956,sand:0xb8a165,beadlock:0xa78a51,agri:0xd9ba73}[type]||0xb7b0a2;
 const trail=['mud','mudplus','extreme','allterrain','crawler','sand','beadlock','agri'].includes(type),rugged=['mud','mudplus','extreme','crawler','agri'].includes(type),discR=type==='extreme'?.47:['crawler','agri','mudplus'].includes(type)?.52:type==='sand'?.57:.65;
 width*=({allterrain:1.13,mud:1.18,mudplus:1.29,crawler:1.25,extreme:1.38,sand:1.28,beadlock:1.20,agri:1.06}[type]||1);
 const half=width*.5,rimAxial=Math.max(0,Math.min(half*.80,half-r*.018-.004)),profile=[[discR-.015,-.78],[discR+.018,-.93],[.76,-1.00],[.85,-.96],[.91,-.82],[trail?.926:.965,-.52],[trail?.933:.99,-.20],[trail?.933:.99,.20],[trail?.926:.965,.52],[.91,.82],[.85,.96],[.76,1.00],[discR+.018,.93],[discR-.015,.78],[discR-.015,-.78]].map(([rad,y])=>new THREE.Vector2(r*rad,half*y));
 let tire=new THREE.Mesh(new THREE.LatheGeometry(profile,64),material(0x161919,.03,.87));tire.rotation.z=Math.PI/2;g.add(tire);
 // Rounded continuous bead and sidewall rings with inset realistic hubs.
 const ring=(radius,tubeR,side,axial,c,metal=0.1,rough=.6)=>{let o=new THREE.Mesh(new THREE.TorusGeometry(radius,tubeR,8,64),material(c,metal,rough));o.rotation.y=Math.PI/2;o.position.x=side*axial;g.add(o);return o;};
 let metal=material(color,.70,.30),hubMetal=material(0x777e7f,.78,.32),rubber=material(0x232627,.03,.85);
 for(let side of [-1,1]){
  ring(r*.795,r*.010,side,half*1.005,0x292c2c,.02,.89);ring(r*.735,r*.006,side,half*1.012,0x1d2121,.02,.90);
  ring(r*discR,r*.018,side,rimAxial,color,.75,.30);ring(r*(discR-.035),r*.012,side,Math.max(0,Math.min(half*.74,half-r*.012-.004)),0x303636,.6,.35);
  let inner=new THREE.Mesh(new THREE.CylinderGeometry(r*(discR-.018),r*(discR-.018),width*.08,48),material(type==='steel'||type==='agri'?color:0x272d2e,.63,.48));inner.rotation.z=Math.PI/2;inner.position.x=side*half*.63;g.add(inner);
  let n=type==='sport'?5:type==='crawler'?8:type==='allterrain'?10:type==='sand'?4:type==='steel'||type==='agri'?8:6;
  for(let i=0;i<n;i++){let a=i*2*Math.PI/n;
   if(type==='steel'||type==='agri'){let hole=cyl(r*.055,r*.055,width*.022,0x191c1e,18);hole.rotation.z=Math.PI/2;hole.position.set(side*half*.71,Math.cos(a)*r*(discR-.14),Math.sin(a)*r*(discR-.14));g.add(hole);}
   else{let sp=beveledBlock(width*.12,r*(discR-.15),r*(type==='allterrain'?.048:type==='crawler'?.075:.088),color,r*.014,.74,.27);sp.position.set(side*half*.73,Math.cos(a)*r*(discR*.53),Math.sin(a)*r*(discR*.53));sp.rotation.x=a;g.add(sp)}
  }
  let cap=new THREE.Mesh(new THREE.CylinderGeometry(r*.17,r*.19,width*.11,30),metal);cap.rotation.z=Math.PI/2;cap.position.x=side*half*.70;g.add(cap);
  for(let i=0;i<5;i++){let a=i*2*Math.PI/5,o=new THREE.Mesh(new THREE.CylinderGeometry(r*.034,r*.040,width*.065,6),hubMetal);o.rotation.z=Math.PI/2;o.position.set(side*half*.76,Math.cos(a)*r*.24,Math.sin(a)*r*.24);g.add(o)}
  if(['beadlock','crawler','extreme'].includes(type))for(let i=0;i<16;i++){let a=i*Math.PI/8,o=new THREE.Mesh(new THREE.CylinderGeometry(r*.023,r*.026,width*.042,6),hubMetal);o.rotation.z=Math.PI/2;o.position.set(side*half*.78,Math.cos(a)*r*(discR-.02),Math.sin(a)*r*(discR-.02));g.add(o)}
 }
 if(trail){let count=type==='extreme'?14:type==='sand'?15:type==='crawler'?18:type==='mudplus'?20:type==='agri'?20:type==='mud'?24:30,rows=type==='sand'?1:2;
  const block=beveledBlock(width*(rows===1?.93:.48),r*(type==='extreme'?.145:rugged?.105:.080),r*(type==='extreme'?.205:type==='mudplus'?.175:rugged?.145:.095),0x212526,r*.015,.02,.84),geo=block.geometry,mat=block.material;
  const inst=new THREE.InstancedMesh(geo,mat,count*rows),dummy=new THREE.Object3D();let j=0;
  for(let i=0;i<count;i++)for(let row=0;row<rows;row++){let side=rows===1?0:row*2-1,a=i*2*Math.PI/count+(side*.045);dummy.position.set(side*width*.23,Math.cos(a)*r*.954,Math.sin(a)*r*.954);dummy.rotation.set(a,side*(type==='agri'?.52:rugged?.32:.20),0);dummy.updateMatrix();inst.setMatrixAt(j++,dummy.matrix);}g.add(inst);
  // Individual angled shoulder blocks give the tire a continuous but not square profile.
  if(type!=='sand'){const shoulder=beveledBlock(width*.17,r*.070,r*.13,0x202424,r*.012,.02,.87),sg=new THREE.InstancedMesh(shoulder.geometry,shoulder.material,count*2);j=0;for(let i=0;i<count;i++)for(let side of [-1,1]){let a=(i+.45)*2*Math.PI/count;dummy.position.set(side*width*.40,Math.cos(a)*r*.905,Math.sin(a)*r*.905);dummy.rotation.set(a,side*.12,side*.35);dummy.updateMatrix();sg.setMatrixAt(j++,dummy.matrix);}g.add(sg);}
 }else{const grooves=new THREE.InstancedMesh(new THREE.BoxGeometry(width*.77,r*.008,r*.013),rubber,48),d=new THREE.Object3D();for(let i=0;i<48;i++){let a=i*2*Math.PI/48;d.position.set(0,Math.cos(a)*r*.989,Math.sin(a)*r*.989);d.rotation.set(a,.18,0);d.updateMatrix();grooves.setMatrixAt(i,d.matrix);}g.add(grooves);}
 return g;
}
// Vehicle wheels and matching spares follow the same recipe; trailer wheels
// intentionally keep their existing separate geometry and footprint.
function roadWheelGeometry(r,stockWidth,type,name=state.name){
 const custom=makeDiverseWheel(THREE,name,r,stockWidth,type);if(custom)return custom;
 if(hasDetailedOffroad(name,type))return makeDetailedOffroadWheel(THREE,r,detailedOffroadWidth(name,stockWidth),type,name);
 const multiplier=({allterrain:1.13,mud:1.18,mudplus:1.29,crawler:1.25,extreme:1.38,sand:1.28,beadlock:1.20,agri:1.06}[type]||1);
 let width=newVehicles[name]?stockWidth*Math.min(multiplier,newVehicles[name].wheelWidthCap||1)/multiplier:stockWidth;
 return wheelGeometry(r,width,type);
}
function registerWheel(o){
 car.updateMatrixWorld(true);let bb=new THREE.Box3().setFromObject(o),s=bb.getSize(new THREE.Vector3()),pos=car.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
 let offset=pos.y-bb.min.y,top=bb.max.y;
 return {original:o,pos,r:Math.max(s.y,s.z)/2,width:Math.max(s.x,.12),stockOffset:offset,stockTop:top,currentOffset:offset,currentR:Math.max(s.y,s.z)/2,currentWidth:Math.max(s.x,.12),currentX:pos.x,currentTop:s.y,type:'original',suspension:null};
}
function wheelCenter(m){return new THREE.Vector3(m.currentX??m.pos.x,(m.currentOffset??m.stockOffset??m.pos.y)-rideHeight,m.pos.z);}
function wheelRideTarget(){
 if(pajero&&['front','rear'].every(k=>wheelMeta[k].every(m=>m.type==='original'||workshopTyre(m.type)))){
  return Math.max(0,pajeroRide(wheelMeta.front[0].currentR,wheelMeta.rear[0].currentR,state.service));
 }
 // Raising the body by the increase in measured tire *diameter* preserves the
 // pre-existing fender clearance; the tires themselves remain at their radius above ground.
 let h=0;for(let m of [...(wheelMeta.front||[]),...(wheelMeta.rear||[])])if(m.type!=='original'){
   let d=m.currentTop-m.stockTop;if(d>.008)h=Math.max(h,d+.018);
 }if(serviceRig?.canSuspend&&(hasExpeditionCabin(state.name)||state.name==='hilux-2016-original')){if(!isVinishHeavyLeaf(state.name)&&serviceRig.suspension.every(d=>['lifted','reinforced'].includes(state.service[d.key])))h+=.045;}return h;
}
function makeSuspension(m){
 let g=new THREE.Group(),radius=Math.max(.026,Math.min(.075,m.r*.15)),wire=Math.max(.008,radius*.19),pts=[];
 for(let i=0;i<=96;i++){let p=i/96,a=p*Math.PI*12;pts.push(new THREE.Vector3(Math.cos(a)*radius,.17+.75*p,Math.sin(a)*radius));}
 let spring=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),96,wire,8,false),material(0xd0a43b,.48,.42));g.add(spring);
 let damper=new THREE.Mesh(new THREE.CylinderGeometry(radius*.43,radius*.46,.63,18),material(0x42494b,.36,.45));damper.position.y=.36;g.add(damper);
 let piston=new THREE.Mesh(new THREE.CylinderGeometry(radius*.22,radius*.22,.43,18),material(0xc0c8ca,.84,.30));piston.position.y=.75;g.add(piston);
 for(let y of [.055,.96]){let seat=new THREE.Mesh(new THREE.CylinderGeometry(radius*1.25,radius*1.25,.04,24),material(0x383e3c,.32,.58));seat.position.y=y;g.add(seat);}g.userData.suspension=true;car.add(g);return g;
}
function updateRideHeight(h){
 rideHeight=Math.max(0,h);applyLift(lift);car.updateMatrixWorld(true);
 if(state.name==='loader-tractor')for(const [k,n] of [['front','Axle_F'],['rear','Axle_R']]){const a=car.getObjectByName(n),m=wheelMeta[k]?.[0];if(a&&m){if(a.userData.originalAxleY===undefined)a.userData.originalAxleY=a.position.y;a.position.y=a.userData.originalAxleY+wheelCenter(m).y-m.pos.y;}}
 car.updateMatrixWorld(true);
 for(let k of ['front','rear'])for(let i=0;i<(wheelMeta[k]||[]).length;i++){
  let m=wheelMeta[k][i],w=wheelGroups[k][i],center=wheelCenter(m);
  if(w?.parent===car)w.position.copy(center);else if(w?.parent)w.position.copy(w.parent.worldToLocal(car.localToWorld(center.clone())));
  // Stock diameter plus lowered axle creates a longer shock; position inside the tread shoulder.
  if(rideHeight>.025&&!serviceRig?.canSuspend&&!['loader-tractor','fleet-tractor'].includes(state.name)&&!newVehicles[state.name]?.noSuspension){let g=m.suspension||(m.suspension=makeSuspension(m));let inward=m.pos.x===0?0:Math.sign(m.pos.x),bottom=center.y+m.r*.10,top=Math.max(bottom+.22,m.stockOffset+m.r*.62);g.position.set(center.x-inward*(m.currentWidth*.53+.035),bottom,m.pos.z+m.r*.21);g.scale.y=Math.max(.23,top-bottom);g.visible=true;}
  else if(m.suspension)m.suspension.visible=false;
 }
 if(jack||serviceLift)updateJack(lift);car.updateMatrixWorld(true);
 if(isVinishPhysicalService(state.name))fitVinishSuspension(serviceRig,wheelMeta,rideHeight);
 pajero?.rideChanged();
}
function replaceWheel(k,type,deferRide=false){
 let arr=wheelGroups[k];if(!arr)return;for(let i=0;i<arr.length;i++){
  let og=arr[i],meta=wheelMeta[k][i];
  if(og.userData.replacement){og.removeFromParent();dispose(og)}else og.visible=false;
  meta.type=type;
  if(type==='original'){
   meta.original.visible=true;wheelGroups[k][i]=meta.original;meta.currentOffset=meta.stockOffset;meta.currentR=meta.r;meta.currentWidth=meta.width;meta.currentX=meta.pos.x;meta.currentTop=meta.stockTop;continue;
  }
 const exact=pajero&&workshopTyre(type);
 let g=exact?pajero.makeWheel(type,state.service[rimKey(k)],Math.sign(meta.pos.x)):roadWheelGeometry(meta.r*wheelFitRatio(type),meta.width,type),bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3());
  meta.currentOffset=-bb.min.y;meta.currentR=Math.max(sz.y,sz.z)/2;meta.currentWidth=sz.x;meta.currentTop=sz.y;
  // Larger width grows outwards rather than intersecting the inner fender/frame.
  meta.currentX=exact?meta.pos.x:meta.pos.x+Math.sign(meta.pos.x)*Math.max(0,(sz.x-meta.width)/2);
  if(exact){meta.currentOffset=meta.currentR=tyreRadius(type);meta.currentTop=2*meta.currentR;meta.currentWidth=.265;}
  g.userData.replacement=true;g.userData.axle=k;car.add(g);g.position.copy(wheelCenter(meta));wheelGroups[k][i]=g;
 }
 if(!deferRide){updateRideHeight(wheelRideTarget());makeCarShadows();draw();}
}
let matchingStockSpare=null;
function currentSpareProfile(){
 const all=[...(wheelMeta.front||[]),...(wheelMeta.rear||[])],rank=m=>m.currentR??m.r;
 const meta=all.reduce((a,b)=>{if(!a)return b;let d=rank(b)-rank(a);if(Math.abs(d)>.0005)return d>0?b:a;
   let dw=(b.currentWidth||b.width)-(a.currentWidth||a.width);if(Math.abs(dw)>.0005)return dw>0?b:a;return b.type!=='original'&&a.type==='original'?b:a;},null);
 const type=meta?.type||'original',r=meta?.currentR||meta?.r||.40,width=meta?.width||.25,actualWidth=meta?.currentWidth||width;
 return {meta,type,r,width,diameter:r*2,actualWidth,signature:[state.name,type,r.toFixed(5),actualWidth.toFixed(5)].join(':')};
}
function makeMatchingSpare(profile=currentSpareProfile()){
 const {meta,type,r,width,actualWidth}=profile;let g;
 if(pajero&&workshopTyre(type)){
  const key=rimKey(wheelMeta.front.includes(meta)?'front':'rear');
  g=pajero.makeWheel(type,state.service[key],1);
 }else if(type==='original'&&meta?.original){
  const copy=meta.original.clone(true);copy.visible=true;copy.position.set(0,0,0);copy.rotation.set(0,0,0);
  // Clone ownership of each geometry/material/texture; disposing an accessory cannot invalidate a road wheel.
  const geos=new Map(),mats=new Map(),texs=new Map(),cm=m=>{if(!mats.has(m)){let n=m.clone();for(let key of Object.keys(n))if(n[key]?.isTexture){let t=n[key];if(!texs.has(t))texs.set(t,t.clone());n[key]=texs.get(t);}mats.set(m,n);}return mats.get(m);};
  copy.traverse(o=>{if(!o.isMesh)return;if(!geos.has(o.geometry))geos.set(o.geometry,o.geometry.clone());o.geometry=geos.get(o.geometry);o.material=Array.isArray(o.material)?o.material.map(cm):cm(o.material);});
  g=new THREE.Group();g.add(copy);let b=new THREE.Box3().setFromObject(copy),c=b.getCenter(new THREE.Vector3()),d=b.getSize(new THREE.Vector3());
  copy.position.sub(c);g.scale.set(actualWidth/Math.max(.01,d.x),2*r/Math.max(.01,d.y),2*r/Math.max(.01,d.z));
 }else if(hasDetailedOffroad(state.name,type==='original'?'allterrain':type))g=roadWheelGeometry(meta?.r?meta.r*wheelFitRatio(type):r,width,type==='original'?'allterrain':type);
 else {const ratio=({allterrain:1.13,mud:1.18,mudplus:1.29,crawler:1.25,extreme:1.38,sand:1.28,beadlock:1.20,agri:1.06}[type]||1);g=wheelGeometry(meta?.r?meta.r*wheelFitRatio(type):r,newVehicles[state.name]?width*Math.min(ratio,newVehicles[state.name].wheelWidthCap||1)/ratio:width,type==='original'?'allterrain':type);}
 g.userData.spareProfile=profile.signature;return g;
}
function hasAncestor(o,target){for(let x=o;x;x=x.parent)if(x===target)return true;return false;}
function syncStockMatchingSpare(){
 if(matchingStockSpare){matchingStockSpare.removeFromParent();dispose(matchingStockSpare);matchingStockSpare=null;}
 if(!stockSpare.length||!car)return;
 let profile=currentSpareProfile(),carrier=state.extra.includes('sparecarrier'),custom=profile.type!=='original';
 for(let o of stockSpare)o.visible=!carrier&&!custom;
 if(carrier||!custom)return;
 // The legacy Jeep uses separate materials on the door, premium models a separate
 // complete spare assembly. Derive position from the actual original tyre, not the door bounds.
 const candidates=stockSpare.filter(o=>[...(Array.isArray(o.material)?o.material:[o.material])].some(m=>/tire|tyre/i.test(m?.name||'')));
 let bb=new THREE.Box3();for(let o of (candidates.length?candidates:stockSpare))bb.union(new THREE.Box3().setFromObject(o));
 if(bb.isEmpty())return;
 let center=car.worldToLocal(bb.getCenter(new THREE.Vector3())),near=car.worldToLocal(new THREE.Vector3(bb.getCenter(new THREE.Vector3()).x,bb.getCenter(new THREE.Vector3()).y,bb.max.z)).z;
 const horizontalSpareAnchor=state.name==='hilux-2016-original'?'top':state.name==='rock-crawler'?'center':newVehicles[state.name]?.stockSpareAxis==='Y'?'bottom':null;
 if(horizontalSpareAnchor){
  const wheel=makeMatchingSpare(profile),g=new THREE.Group();wheel.rotation.z=Math.PI/2;g.add(wheel);
  const worldCenter=bb.getCenter(new THREE.Vector3()), oldBottom=car.worldToLocal(new THREE.Vector3(worldCenter.x,bb.min.y,worldCenter.z)).y,oldTop=car.worldToLocal(new THREE.Vector3(worldCenter.x,bb.max.y,worldCenter.z)).y;
  // Hilux spare hangs horizontally under the bed: keep the original hanger
  // top plane. Rock-crawler spare lies across its cargo frame, same width.
  const y=horizontalSpareAnchor==='top'?oldTop-profile.actualWidth*.5:horizontalSpareAnchor==='center'?center.y:oldBottom+profile.actualWidth*.5;
  g.position.set(center.x,y,center.z);g.userData.stockMatching=true;car.add(g);matchingStockSpare=g;return;
 }
 const wheel=makeMatchingSpare(profile),g=new THREE.Group(),mount=newVehicles[state.name]?.spareMount;
 // The moulding extends across the tailgate. Its bounding box includes the
 // lower trim, so use the mounting flange and clear the bumper with large tyres.
 if(mount){
  center.x=0;center.y=Math.max(mount.centerY,mount.minY+profile.r);
  near=mount.flangeZ;
 }
 const panel=mount?.panelZ??mounts[state.name]?.panel?.[1]??near+.04,mid=near-profile.actualWidth/2;
 // Keep the new tyre directly behind its original fixing plane. Real mounting tube and hub flange close the gap.
 wheel.rotation.y=Math.PI/2;g.add(wheel);wheel.position.set(0,0,mid-near);
 let tubeLen=Math.max(.06,panel-near+.025);let stem=cyl(.091,.091,tubeLen,0x303636,24);stem.rotation.x=Math.PI/2;stem.position.z=tubeLen/2-.012;g.add(stem);
 let plate=cyl(Math.min(.18,profile.r*.39),Math.min(.18,profile.r*.39),.045,0x3c4444,32);plate.rotation.x=Math.PI/2;plate.position.z=-.014;g.add(plate);
 g.position.set(center.x,center.y,near);car.add(g);g.userData.extra='sparecarrier';g.userData.stockMatching=true;
 const namedRear=stockSpare.map(o=>{for(let p=o.parent;p&&p!==car;p=p.parent)if(/rear[_ -]door|door[_ -]rear|tailgate/i.test(p.name))return p;return null;}).find(Boolean);const moving=[door,...(serviceRig?.doors||[]).map(d=>d.node)].find(d=>d&&stockSpare.some(o=>hasAncestor(o,d)))||namedRear;if(moving)moving.attach(g);matchingStockSpare=g;
}
function rearAccessoryOffset(side,w,clearance){
 let off=0;
 if(!state.extra.includes('sparecarrier')&&matchingStockSpare){off=car.worldToLocal(matchingStockSpare.getWorldPosition(new THREE.Vector3())).x;}
 return side*Math.max(w*.39,currentSpareProfile().r+clearance+Math.max(0,side*off));
}
function refreshMatchingSpares(){
 if(!car||loading)return;
 const restoringCover=state.name===PUBLIC_PAJERO&&matchingStockSpare;
 syncStockMatchingSpare();
 if(restoringCover&&!matchingStockSpare){rebuildSpray();rebuildStickers();}
 let profile=currentSpareProfile();
 for(let [t,old] of Object.entries(accessoryObjects)){
  if(!old?.userData.matchingSpare)continue;let parent=old.parent;
  old.removeFromParent();dispose(old);let fresh=makeExtra(t);car.add(fresh);
  if(parent&&parent!==car)parent.attach(fresh);accessoryObjects[t]=fresh;fresh.userData.spareSignature=profile.signature;
 }
 applyCamera();draw();
}
function selectTractorDoor(o){if(!o)return false;door=wrapDoor(THREE,o);door.userData.open={axis:[0,1,0],deg:Math.sign(door.position.x)*(state.name==='fleet-tractor'?-78:78)};doorOrigin=door.position.clone();doorRotation=door.rotation.clone();doorOriginal=[];door.traverse(m=>{if(m.isMesh)doorOriginal.push([m,Array.isArray(m.material)?m.material.slice():m.material]);});return true;}
function inspectModel(){attachDoorMirrorFragments(THREE,car,state.name);matchingStockSpare=null;doorTargets=[];wheelGroups={front:[],rear:[]};wheelMeta={front:[],rear:[]};door=null;doorOrigin=null;doorOriginal=[];doorRotation=null;doorStage=0;oldPanel=null;doorStand=null;paintSurface=[];stickerSurface=[];stockSpare=[];let wheelNodes=[],doorNodes=[];const wheelName=/wheel_(fl|fr|rl|rr|f|[fr][2-9][lr])$/i,doorName=/(sliding_door|front_door|rear_door|side_door|tailgate|roof_tent|ladder|fork_carriage)$/i;
 car.traverse(o=>{const n=o.name.toLowerCase();if(wheelName.test(n))wheelNodes.push(o);if(newVehicles[state.name]?Object.hasOwn(newVehicles[state.name].doors||{},o.name):doorName.test(n))doorNodes.push(o);
 if(!o.isMesh)return;if(newVehicles[state.name]){if(/^garage_paint(?:_|$)/i.test(o.material?.name||''))paintSurface.push(o);return;}if(state.name==='tracked-excavator'&&o.material?.name==='Paint_Yellow')paintSurface.push(o);else if(((premiumModels.includes(state.name)||['loader-tractor','fleet-tractor'].includes(state.name))&&/^garage_paint(?:_|$)/i.test(o.material?.name||''))||n.endsWith('_body')||state.name==='tuk-tuk'&&/handlebar/.test(o.parent?.name||n)&&/(^|_)paint_x$/i.test(o.material?.name||''))paintSurface.push(o);});
 // A glTF multi-material wheel becomes a parent Group and named primitive children.
 // Always detach that complete node, never a bolt or first primitive that shares its name.
 const topmost=(nodes)=>nodes.filter(o=>!nodes.some(p=>p!==o&&hasAncestor(o,p)));
 const frontPairs={'mid-engine-supercar':['Front_Door','Door_L'],'v12-grand-tourer':['Front_Door','Door_L'],'flagship-luxury-saloon':['Front_Door','Door_FL'],'electric-luxury-fastback':['Front_Door','Door_FL'],'luxury-suv':['Door_FR','Door_FL'],'desert-performance-pickup':['Door_FR','Door_FL'],'vip-luxury-van':['Door_R','Door_L']};
 const additional=(frontPairs[state.name]||[]).map(n=>car.getObjectByName(n)).filter(Boolean);
 if(['loader-tractor','fleet-tractor'].includes(state.name))for(const n of ['Cab_Door_L','Cab_Door_R','tractor_cab_side_door','Front_Door']){const o=car.getObjectByName(n);if(o)additional.push(o)}
 if(state.name===LOCAL_MODEL)for(const n of ['Front_Door','Rear_Door']){const o=car.getObjectByName(n);if(o)additional.push(o)}
 doorTargets=topmost([...new Set([...doorNodes,...additional])]);

 for(const o of topmost(wheelNodes)){const k=/wheel_(fl|fr|f|f[2-9][lr])$/i.test(o.name)?'front':'rear';o.userData.axle=k;wheelGroups[k].push(o);wheelMeta[k].push(registerWheel(o));}
 if(newVehicles[state.name]){for(const o of topmost(doorNodes)){const pose=newVehicles[state.name].doors[o.name];o.userData.open=pose;}door=topmost(doorNodes)[0]||null;}else if(state.name===LOCAL_MODEL){for(const [n,deg] of [['Front_Door',60],['Rear_Door',-75]]){const o=car.getObjectByName(n);if(o)o.userData.open={axis:[0,1,0],deg};}door=car.getObjectByName('Front_Door')||null;}else door=topmost(doorNodes)[0]||null;if(door)doorOrigin=door.position.clone();
 if(state.name==='loader-tractor'){for(const name of ['Cab_Door_L','tractor_cab_side_door']){const o=car.getObjectByName(name);if(o)o.userData.open={axis:[0,1,0],deg:Math.sign(o.position.x)*78};}}
 if(!door&&doorTargets.length)door=doorTargets[0];
 if(door){const raw=door;door=wrapDoor(THREE,door);doorTargets=doorTargets.map(o=>o===raw?door:o);if(!doorTargets.includes(door))doorTargets.unshift(door);doorOrigin=door.position.clone();doorRotation=door.rotation.clone();doorOriginal=[];if(state.name==='off-road-4x4')door.traverse(m=>{if(m.isMesh&&/tire|rim|hubcap|trim_charcoal/i.test(m.material?.name||''))stockSpare.push(m)});door.traverse(m=>{if(m.isMesh){doorOriginal.push([m,Array.isArray(m.material)?m.material.slice():m.material]);if((Array.isArray(m.material)?m.material:[m.material]).some(x=>isDoorPaint(x,state.name))&&!paintSurface.includes(m))paintSurface.push(m)}});}if(premiumModels.includes(state.name))car.traverse(o=>{if(/^spare_wheel$/i.test(o.name))stockSpare.push(o)});if(!paintSurface.length&&!newVehicles[state.name])car.traverse(o=>{if(o.isMesh&&/body/.test(o.name.toLowerCase()))paintSurface.push(o)});if(state.name===LOCAL_III)paintSurface=[];refreshStickerSurfaces();
}
function dominant(data){let bins=Array(36).fill(0);for(let i=0;i<data.length;i+=16){let r=data[i]/255,g=data[i+1]/255,b=data[i+2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),df=max-min;if(df<.075||max<.19||data[i+3]<100)continue;let h=(max===r?(g-b)/df:max===g?2+(b-r)/df:4+(r-g)/df)/6;h=(h+1)%1;bins[Math.floor(h*36)]+=df;}return (bins.indexOf(Math.max(...bins))+.5)/36;}
function colorMask(r,g,b,hue){let max=Math.max(r,g,b)/255,min=Math.min(r,g,b)/255,d=max-min;if(d<.055||max<.19)return 0;let h=((max===r/255?(g-b)/(255*d):max===g/255?2+(b-r)/(255*d):4+(r-g)/(255*d))/6+1)%1;let diff=Math.abs(h-hue);diff=Math.min(diff,1-diff);return diff<.09?Math.min(1,d/.17):0}
async function setupPaint(token){
 const name=state.name;if(token!==gen)return;
 paintData=[];const seenPaint=new Set();
for(const mesh of paintSurface){for(const mat of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){if(seenPaint.has(mat)||doorOriginal.some(a=>a[0]===mesh)&&!isDoorPaint(mat,name))continue;seenPaint.add(mat);if(/^garage_paint(?:_|$)/i.test(mat?.name||'')||!mat?.map?.image){paintData.push({mat,base:mat.color?.clone()});continue;}try{let src=mat.map.image,w=Math.min(src.width||1024,1024),h=Math.min(src.height||1024,1024);let c=document.createElement('canvas');c.width=w;c.height=h;let ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(src,0,0,w,h);let base=ctx.getImageData(0,0,w,h),hue=dominant(base.data),mask=new Float32Array(w*h);for(let i=0;i<mask.length;i++)mask[i]=colorMask(base.data[i*4],base.data[i*4+1],base.data[i*4+2],hue);let tex=new THREE.CanvasTexture(c);tex.flipY=mat.map.flipY;tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=mat.map.wrapS;tex.wrapT=mat.map.wrapT;mat.map=tex;mat.needsUpdate=true;paintData.push({mat,c,ctx,base,mask,tex,w,h,mesh});}catch{paintData.push({mat,base:mat.color?.clone()});}}}}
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
 }if(p===1){const sample=paintPanelSample();if(sample)for(const d of paintData)if(d.doorVariant)d.mat.color.copy(sample);}draw()}
let doorRotation=null,doorStage=0,oldPanel=null,doorStand=null;
function paintPanelSample(preferred){let d=preferred?.ctx?preferred:paintData.find(x=>x.ctx&&x.mask&&!x.doorVariant);if(!d)return null;let rgb=[0,0,0],n=0;const pixels=d.ctx.getImageData(0,0,d.w,d.h).data;let stride=Math.max(9,Math.floor(d.mask.length/8000));for(let i=0;i<d.mask.length;i+=stride)if(d.mask[i]>.85){for(let j=0;j<3;j++)rgb[j]+=pixels[4*i+j];n++}return n?new THREE.Color().setRGB(...rgb.map(v=>v/n/255),THREE.SRGBColorSpace):null;}
function doorStyle(style){if(!door)return;sprayPainter.clear();paintSurface=paintSurface.filter(o=>!o.userData.doorBuilt);for(const d of paintData.filter(x=>x.doorVariant))d.mat.dispose();paintData=paintData.filter(x=>!x.doorVariant);configureDoor(THREE,door,state.name,style);const generated=new Map();door.traverse(o=>{if(o.isMesh&&o.userData.doorBuilt&&isDoorPaint(o.material,state.name)){const base=o.material;if(!generated.has(base)){let mat=base.clone();mat.map=null;mat.normalMap=null;mat.roughnessMap=null;mat.metalnessMap=null;mat.aoMap=null;mat.name='garage_paint_door_variant';mat.userData.doorOwned=true;const record=paintData.find(x=>x.mat===base);const sample=paintPanelSample(record);if(sample)mat.color.copy(sample);else if(state.color)mat.color.set(state.color);mat.needsUpdate=true;generated.set(base,mat);paintData.push({mat,base:mat.color.clone(),doorVariant:true});}o.material=generated.get(base);paintSurface.push(o)}});refreshStickerSurfaces();if(!loading)rebuildSpray();}
function selectedDoorStyle(){return doorChoices(state.name,door).includes(state.door)?state.door:'original'}
function doorCenter(){if(!door)return null;return new THREE.Box3().setFromObject(door).getCenter(new THREE.Vector3());}
function refinedDoorPose(f){if(!door||!doorOrigin||!doorRotation)return null;let p=doorOrigin.clone(),q0=new THREE.Quaternion().setFromEuler(doorRotation),q=q0.clone(),hinge=null,axis=null,deg=0;const style=currentDoorStyle(door);
 // Actual triangle-sweep audit: a sliding van door first clears the body and
 // only then translates rearward. Fixed hinges follow their physical pivot
 // on every frame, not an interpolated, floating position.
 if(state.name==='vip-luxury-van'&&/sliding_door$/i.test(door.name)){if(!style.startsWith('swing-')){p.add(slidingDoorOffset(THREE,f,-.19,0,-1));return {p,r:new THREE.Euler().setFromQuaternion(q,doorRotation.order)};}hinge=[0,0,.57];axis=[0,1,0];deg=THREE.MathUtils.radToDeg(1.25);}
 else if(['flagship-luxury-saloon','luxury-suv','desert-performance-pickup','vip-luxury-van'].includes(state.name)&&/^(Front_Door|Door_FL|Door_FR|Door_L|Door_R)$/.test(door.name)){const side=Math.sign(doorOrigin.x);hinge=[.06*side,0,.06];axis=[0,1,0];deg=-62*side;}
 else if(state.name==='v12-grand-tourer'||state.name==='electric-luxury-fastback'){const side=Math.sign(doorOrigin.x);hinge=[.10*side,0,.10];axis=[0,1,0];deg=-(state.name==='electric-luxury-fastback'?62:58)*side;}
 else if(state.name==='mid-engine-supercar'){const side=Math.sign(doorOrigin.x);hinge=[.12*side,-.05,.08];axis=[1,-.10*side,-.08*side];deg=70;}
 else if(['loader-tractor','fleet-tractor'].includes(state.name)){hinge=[0,0,0];axis=[0,1,0];deg=Math.sign(doorOrigin.x)*(state.name==='fleet-tractor'?-78:78);}
 else if(newVehicles[state.name]?.refinedDoor){const spec=newVehicles[state.name].refinedDoor;hinge=spec.hinge;axis=spec.axis;deg=spec.deg;}
 else if(Array.isArray(door.userData.open?.slide)||(/sliding_door$/i.test(door.name)&&!style.startsWith('double-')&&!style.startsWith('swing-'))){
  p.add(slidingDoorOffset(THREE,f,...(door.userData.open?.slide||[-.15,0,-.78])));
  return {p,r:new THREE.Euler().setFromQuaternion(q,doorRotation.order)};
 }
 else return null;
 const h=new THREE.Vector3(...hinge);q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axis).normalize(),THREE.MathUtils.degToRad(deg)*f));p.add(h.clone().applyQuaternion(q0)).sub(h.clone().applyQuaternion(q));return {p,r:new THREE.Euler().setFromQuaternion(q,doorRotation.order)};
}
function doorPose(open){
 const gate=serviceRig?.poses.get('tail');
 if(mode==='service'&&gate?.node===door){
  const q=gate.q.clone();
  if(open)q.multiply(gate.target);
  return {p:gate.position.clone(),r:new THREE.Euler().setFromQuaternion(q,doorRotation.order),open};
 }
 const path=refinedDoorPose(open?1:0);if(path)return {...path,open};let p=doorOrigin.clone(),r=doorRotation.clone(),n=door.name.toLowerCase();if(open){
 const style=currentDoorStyle(door);
 if(style.startsWith('double-')){/* leaves move on independent hinges */}
 else if(style.startsWith('swing-')&&n.endsWith('sliding_door')){
 if(state.name==='vip-luxury-van'){const hinge=new THREE.Vector3(0,0,.57),q0=new THREE.Quaternion().setFromEuler(r),q=q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),1.25));p.add(hinge.clone().applyQuaternion(q0)).sub(hinge.clone().applyQuaternion(q));r.setFromQuaternion(q);}
 else r.y+=1.43;
 }
 else if(Array.isArray(door.userData.open?.slide))p.add(new THREE.Vector3(...door.userData.open.slide));
 else if(door.userData.open?.axis&&Number.isFinite(door.userData.open.deg)){const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...door.userData.open.axis).normalize(),THREE.MathUtils.degToRad(door.userData.open.deg));r.setFromQuaternion(new THREE.Quaternion().setFromEuler(r).multiply(q));}
 else if(n.endsWith('rear_door'))r.y+=1.68;
 else if(n.endsWith('tailgate'))r.x-=1.12;
 else if(n.endsWith('sliding_door')){p.x-=.15;p.z-=.78;}
 else if(n.endsWith('front_door'))r.y-=.95;
 else if(n.endsWith('roof_tent'))r.x+=.37;
 else if(n.endsWith('ladder')){p.y+=.36;r.x-=.12;}
 else if(n.endsWith('fork_carriage'))p.y+=.46;
 }
 return {p,r,open};
}
function tweenPose(o,to,ms){let p=o.position.clone(),q=o.quaternion.clone(),target=new THREE.Quaternion().setFromEuler(to.r),from=doorOpenAmount(o),end=to.open?1:0;const start=to.open===undefined||o!==door?null:refinedDoorPose(end?0:1),usePath=!!start&&p.distanceTo(start.p)<.025&&q.angleTo(new THREE.Quaternion().setFromEuler(start.r))<.035;
 return anim(ms,t=>{const f=from+(end-from)*t;if(usePath){const path=refinedDoorPose(end?t:1-t);o.position.copy(path.p);o.rotation.copy(path.r);}else{o.position.copy(p).lerp(to.p,t);o.quaternion.copy(q).slerp(target,t);}setDoorOpenAmount(o,f);if(mode==='door'&&(premiumModels.includes(state.name)||['loader-tractor','fleet-tractor'].includes(state.name)))applyCamera();});}
function doorOutward(){
 const n=door.name.toLowerCase(),c=carBox.getCenter(new THREE.Vector3());
 if(isRearDoor())return new THREE.Vector3(0,0,-1);
 if(/front_door|fork_carriage/.test(n)&&!premiumModels.includes(state.name)&&Math.abs(doorOrigin.x-c.x)<carBox.getSize(new THREE.Vector3()).x*.25)return new THREE.Vector3(0,0,1);
 const center=doorBoundsAt({p:doorOrigin,r:doorRotation}).getCenter(new THREE.Vector3());
 return new THREE.Vector3(Math.sign(center.x-c.x)||Math.sign(doorOrigin.x)||-1,0,0);
}
function removedPose(){
 const p=doorOrigin.clone(),r=doorRotation.clone(),out=doorOutward();
 // Use the actual panel bounds (including mirrors) and whole vehicle
 // footprint instead of placing the stand at an arbitrary offset.
 const b=doorBoundsAt({p,r}),side=out.x||out.z;
 const axis=out.x?'x':'z',edge=side>0?carBox.max[axis]:carBox.min[axis];
 const panelNear=side>0?b.min[axis]:b.max[axis];
 p.addScaledVector(out,Math.max(.35,(edge-panelNear)*side+.46));
 p.y+=Math.max(.42,Math.min(.78,b.min.y))-b.min.y;
 return {p,r};
}
function removeStand(){if(doorStand){doorStand.removeFromParent();dispose(doorStand);doorStand=null}if(oldPanel){oldPanel.removeFromParent();oldPanel.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});oldPanel=null}}
function doorBoundsAt(pose){
 const p=door.position.clone(),q=door.quaternion.clone(),f=doorOpenAmount(door),visible=door.visible;
 door.position.copy(pose.p);door.rotation.copy(pose.r);door.visible=true;setDoorOpenAmount(door,0);
 const bounds=visibleDoorBounds(THREE,door);
 door.position.copy(p);door.quaternion.copy(q);door.visible=visible;setDoorOpenAmount(door,f);
 return bounds;
}
function createStand(rest){
 const b=doorBoundsAt(rest),size=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
 const w=Math.max(.40,Math.min(1.85,size.x+.24)),d=Math.max(.40,Math.min(2.75,size.z+.24));
 const top=Math.max(.32,b.min.y),height=top-.07;
 doorStand=new THREE.Group();doorStand.name='Padded rolling panel cradle';
 const post=0x435d65,steel=0x899a9f,pad=0x273b41;
 // A welded tubular trolley frame, padded upper cradle and four real casters.
 for(const x of [-1,1]){
  doorStand.add(box(.065,.065,d,post,x*w*.40,.12,0));
  for(const z of [-1,1]){
   const bracket=box(.06,.075,.06,steel,x*w*.40,.082,z*d*.39);
   const caster=cyl(.042,.042,.035,0x273238,20);caster.rotation.z=Math.PI/2;caster.position.set(x*w*.40,.042,z*d*.39);doorStand.add(bracket,caster);
   doorStand.add(box(.065,height-.12,.065,post,x*w*.40,(height+.12)/2,z*d*.39));
  }
 }
 for(const z of [-1,1]){
  doorStand.add(box(w,.065,.065,post,0,.12,z*d*.39),box(w,.065,.065,steel,0,height,z*d*.39));
  doorStand.add(box(w,.038,.105,pad,0,top-.019,z*d*.39));
 }
 doorStand.add(box(w*.70,.05,.08,pad,0,top-.025,0));
 doorStand.position.set(c.x,0,c.z);doorStand.userData.supportY=top;root.add(doorStand);
}
function doorTransferPose(pose,clearance){
 return {p:pose.p.clone().addScaledVector(doorOutward(),clearance),r:pose.r,open:pose.open};
}
async function movePanelRoute(o,poses,ms,radius=.10){
 const start={p:o.position.clone(),q:o.quaternion.clone(),f:doorOpenAmount(o)};
 const keys=[start,...poses.map(v=>({p:v.p.clone(),q:v.q?v.q.clone():new THREE.Quaternion().setFromEuler(v.r),f:v.open===undefined?0:v.open?1:0}))];
 const route=roundedTransfer(keys.map(k=>k.p),radius);
 // Real hinge and latch travel is exact; this route only carries a removed part.
 if(route.stops.length!==keys.length){for(const pose of poses)await tweenPose(o,pose,Math.max(150,ms/poses.length));return;}
 await anim(ms,t=>{const {i,t:f}=poseAlong(route.stops,t),a=keys[i],b=keys[i+1];o.position.copy(route.at(t));o.quaternion.copy(a.q).slerp(b.q,f);setDoorOpenAmount(o,THREE.MathUtils.lerp(a.f,b.f,f));if(mode==='door')applyCamera();});
}
function isRearDoor(){return !!door&&/rear_door|door_rear$|tailgate/.test(door.name.toLowerCase());}
function placeTrailer(t,offset,tip=0){
 const o=accessoryObjects[t],axle=o.userData.towAxle;
 if(!axle)return;
 const base=attachPoint(t),pivot=new THREE.Vector3(0,-.045,-.49),axis=new THREE.Vector3(1,0,0);
 const total=car.position.y;
 // Match the coupler to the vehicle while keeping the road axle at tire radius.
 let lo=-.67,hi=.18;
 for(let i=0;i<18;i++){
  const theta=(lo+hi)/2,y=total+base.y+pivot.y+(axle.y-pivot.y)*Math.cos(theta)-(axle.z-pivot.z)*Math.sin(theta);
  if(y<axle.r)lo=theta;else hi=theta;
 }
 const theta=(lo+hi)/2;
 o.position.copy(base).add(pivot).sub(pivot.clone().applyAxisAngle(axis,theta));
 const center=new THREE.Vector3(0,axle.y,axle.z);
 o.position.add(center.clone().applyAxisAngle(axis,theta)).sub(center.applyAxisAngle(axis,theta-tip));
 o.position.z-=offset;
 o.rotation.x=theta-tip;
 const hitch=o.getObjectByName('Fixed workshop drawbar');
 if(hitch){
  hitch.rotation.x=-o.rotation.x;
  hitch.position.copy(base).sub(o.position).applyAxisAngle(axis,-o.rotation.x);
 }
 if(towShadow){
  const center=car.localToWorld(o.position.clone().add(new THREE.Vector3(0,0,o.userData.shadowCenterZ)));
  towShadow.position.set(center.x,.005,center.z);
 }
}
async function slideTrailer(t,from,to){
 const o=accessoryObjects[t];
 const wheels=o.children.filter(o=>o.name===TOW_ROAD_WHEEL).map(o=>o.rotation.x);
 const opening=to>from,tip=.07;
 const ease=x=>{x=THREE.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
 await anim(840,(_,p)=>{
  // Couple/disconnect with a short overlapping nose motion. The axle
  // remains on the road and tyres roll according to actual travelled distance.
  const motion=opening?ease((p-.12)/.88):ease(p/.88);
  const offset=THREE.MathUtils.lerp(from,to,motion);
  const tilt=tip*(opening?ease(p/.25):1-ease((p-.75)/.25));
  placeTrailer(t,offset,tilt);
  rollTrailer(o,from-offset,wheels);
  applyCamera();
 });
}
function trailerTravel(t){
 // Leave the propeller inside the bay on long chassis.
 return t==='boattow'?Math.min(1.8,8.35+mounts[state.name].rear[1]-4.09):1.8;
}
async function parkRearTow(open){
 const id=towTypes.find(x=>accessoryObjects[x]),o=id&&accessoryObjects[id];
 if(!o||!!o.userData.parked===open)return;
 if(open){
  await stowEquipment(o);
  o.userData.parked=true;o.userData.parkOffset=equipment[id]?trailerTravel(id):Math.max(1.70,currentSpareProfile().diameter+.75);
  await slideTrailer(id,0,o.userData.parkOffset);
 }else{
  await slideTrailer(id,o.userData.parkOffset,0);
  delete o.userData.parked;delete o.userData.parkOffset;
 }
 applyCamera();
}
function rearGateOpen(){return Math.abs(accessoryObjects.sparecarrier?.getObjectByName('RearSpareSwingGate')?.rotation.y||0)>.02;}
async function swingRearGate(open){
 let gate=accessoryObjects.sparecarrier?.getObjectByName('RearSpareSwingGate');if(!gate)return;
 let from=gate.rotation.y,to=open?-1.60:0;await anim(440,p=>{gate.rotation.y=from+(to-from)*p;applyCamera()});
}
async function openRearAccess(force=false){if(!force&&!isRearDoor())return;await parkRearTow(true);await swingRearGate(true);}
async function closeRearAccess(force=false){if(!force&&!isRearDoor())return;await swingRearGate(false);await parkRearTow(false);}
async function openDoor(){if(working||!door||doorStage!==0)return;working=true;hand(null);await setView(doorView());sound();await openRearAccess();await tweenPose(door,doorPose(true),530);doorStage=1;step=1;working=false;renderUI();announce(doorChoices(state.name,door).length>1?'Можно закрыть дверь или выбрать другую деталь':'Закрой дверь');}
async function removeDoor(){
 if(working||!door||step!==1)return;
 working=true;hand(null);await setView(doorView());sound();
 const rest=removedPose(),outside=doorTransferPose(doorPose(true),.45);
 createStand(rest);
 rest.p.y+=doorStand.userData.supportY-doorBoundsAt(rest).min.y;
 await movePanelRoute(door,[outside,{p:rest.p.clone().add(new THREE.Vector3(0,.17,0)),r:rest.r},rest],880,[0,.08,.055,0]);
 oldPanel=door.clone(true);
 const sprayClones=[];
 oldPanel.traverse(o=>{if(o.userData.sprayOverlay)sprayClones.push(o);});
 for(const o of sprayClones)o.removeFromParent();
 oldPanel.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();});
 door.parent.add(oldPanel);door.visible=false;
 doorRemoved=true;doorStage=2;working=false;step=2;renderUI();announce('Установи новую деталь');
}
async function installDoor(style){
 if(working||!doorRemoved||step!==2)return;
 working=true;hand(null);await setView(doorView());sound();
 if(oldPanel){
  const from=oldPanel.position.clone(),raised=from.clone().add(new THREE.Vector3(0,.15,0));
  const away=doorTransferPose({p:raised,r:oldPanel.rotation},2.1).p;
  const path=roundedTransfer([from,raised,away],.055);
  await anim(620,t=>oldPanel.position.copy(path.at(t)));
  oldPanel.visible=false;
 }
 doorStyle(style);
 const rest=removedPose();
 rest.p.y+=doorStand.userData.supportY-doorBoundsAt(rest).min.y;
 const open=doorPose(true),split=currentDoorStyle(door).startsWith('double-');
 const mount=split?doorPose(false):open,outside=doorTransferPose({...mount,open:undefined},.45);
 door.position.copy(rest.p);door.rotation.copy(rest.r);door.visible=true;
 await movePanelRoute(door,[{p:rest.p.clone().add(new THREE.Vector3(0,.17,0)),r:rest.r},outside,{...mount,open:undefined}],880,[0,.055,.08,0]);
 if(split)await tweenPose(door,open,320);
 else setDoorOpenAmount(door,1);
 removeStand();doorRemoved=false;doorStage=3;state.door=style;persist();
 working=false;step=3;renderUI();showHandOnce('doorClose',doorCenter());announce('Закрой новую деталь');
}
async function closeDoor(){if(working||!door||![1,3].includes(doorStage))return;working=true;hand(null);await setView(doorView());sound('done');await tweenPose(door,doorPose(false),530);await closeRearAccess();doorStage=0;step=0;rebuildStickers();working=false;renderUI();burst();}
async function toggleDoor(){if(!door||working||doorRemoved)return;if(doorStage>0)await closeDoor();else await openDoor();}
async function replaceDoor(style){if(!door||working||!doorChoices(state.name,door).includes(style)||style===selectedDoorStyle())return;
 if(!doorStage)await openDoor();
 if(doorStage===3){doorStage=1;step=1;}
 if(doorStage!==1)return;await removeDoor();if(doorRemoved)await installDoor(style);
}
// A plain hinge is a toy in the main scene, not an activity. Keep the
// existing camera and shelves fixed while it swings. Close before changing
// vehicles, tools or the active hinge so the original pose stays authoritative.
let openPanel=null,directService=false;
async function swingPanel(key,open){
 working=true;hand(null);sound();
 try{
  if(key==='body'){
   if(open)await openRearAccess();
   await tweenPose(door,doorPose(open),510);
   if(!open)await closeRearAccess();
  }else{
   const from=serviceRig.amount(key);
   await anim(510,p=>serviceRig.pose(key,from+((open?1:0)-from)*p));
  }
  openPanel=open?key:null;
 }finally{working=false;draw();}
}
async function closePanel(){if(openPanel)await swingPanel(openPanel,false);}
function hasPanelWork(k){
 if(k==='hood')return serviceRig.hasBay;
 if(k==='tail')return !!(bedRig||rearSeat||accessoryObjects.sparecarrier||state.extra.some(t=>towTypes.includes(t)));
 return serviceRig.cabInside&&(k==='fl'||k==='fr');
}
async function usePanel(k){
 if(working||lift||!serviceRig?.poses.has(k))return;
 if(mode==='home'&&!hasPanelWork(k)){
  if(openPanel===k)return closePanel();
  if(openPanel)await closePanel();
  return swingPanel(k,true);
 }
 if(mode!=='service'){
  if(mode!=='home')await changeMode('home');
  if(openPanel)await closePanel();
  if(lights)setLightsOff();
  directService=true;
  clearCanvasGesture();hand(null);
  mode='service';modeGeneration++;step=0;
 }
 if(k==='hood')await serviceToggleHood();
 else await serviceToggleDoor(k);
 if(directService&&!working&&!uazCabSide&&!serviceRig.amount(k))await changeMode('home');
}
function selectDoorTarget(target){
   const raw=target;door=wrapDoor(THREE,target);doorTargets=doorTargets.map(o=>o===raw?door:o);
   doorOrigin=door.position.clone();doorRotation=door.rotation.clone();doorOriginal=[];
   door.traverse(m=>{if(m.isMesh&&m.userData.sticker===undefined)doorOriginal.push([m,Array.isArray(m.material)?m.material.slice():m.material])});
   if(state.name==='loader-tractor'||state.name==='fleet-tractor')door.userData.open={axis:[0,1,0],deg:Math.sign(door.position.x)*(state.name==='fleet-tractor'?-78:78)};
   if(!doorChoices(state.name,door).includes(state.door))configureDoor(THREE,door,state.name,'original');
}
function replaceableGate(){
 const gate=serviceRig?.parts.tail;
 return gate&&doorTargets.includes(gate)&&doorChoices(state.name,gate).length>1?gate:null;
}
// An open pickup gate is also a replaceable part. Keep the bed accessible
// after the exchange, without closing and reopening the same hinge.
async function swapOpenGate(style){
 if(working||mode!=='service'||door!==replaceableGate()||!serviceRig.amount('tail'))return;
 const prevStep=step;
 serviceBusy(true);
 await stowCart();
 doorStage=step=1;
 working=false;
 await replaceDoor(style);
 serviceBusy(true);
 doorStage=0;step=prevStep;
 rebuildStickers();
 await setView(bedRig.view||'serviceBed');
 await showCart('bed');
 serviceBusy(false);renderUI();
}
async function enterDoorTarget(target){
 if(!target||working)return;
 if(mode==='home'&&openPanel){
  const closing=target===door&&openPanel==='body';
  await closePanel();
  if(closing)return;
 }
 if(target!==door){
   if(mode==='door'&&doorStage>0){if(!await finishCurrentRepair())return;}
   selectDoorTarget(target);
 }
 if(mode==='home'&&doorChoices(state.name,door).length===1)return swingPanel('body',true);
 if(mode!=='door')await changeMode('door');
 if(mode==='door'){
  await toggleDoor();
  if(!doorStage&&!working)await changeMode('home');
 }
}
function legacyAttachPoint(t){let s=carBox.getSize(new THREE.Vector3()),cen=carBox.getCenter(new THREE.Vector3());let isPickup=['pickup-truck','vintage-truck','desert-performance-pickup'].includes(state.name);let roofY=s.y+(state.name==='off-road-4x4'?-.30:state.name==='fire-truck'?-.30:state.name==='camper-van'?-.16:0);
 let y=t==='winch'||t==='plow'?Math.max(.22,s.y*.22):t==='trailer'?.40:t==='cargo'&&isPickup?s.y*.48:(mounts[state.name]?.roof||roofY)+.025;let z=t==='winch'||t==='plow'?carBox.max.z-.06:t==='trailer'?carBox.min.z-.05:t==='cargo'&&isPickup?carBox.min.z+s.z*.20:cen.z;
 return new THREE.Vector3(0,y,z);}

const roofSpecs={
 [LOCAL_III]:{x:.47,z:[-1.10,-.25],y:[1.691,1.682],footCorners:[[1.696,1.696,1.686,1.686],[1.686,1.685,1.676,1.675]],deck:1.785,L:1.40,kind:'trail',light:[.47,1.655,.20],lightStand:.095,flag:[-.49,1.679,-1.52]},
 [LOCAL_MODEL]:{x:.52,z:[-1.25,-.25],y:[1.820,1.804],rail:true,deck:1.890,L:1.65,kind:'trail',light:[.47,1.713,.24],lightStand:.10,flag:[-.52,1.806,-1.64]},
 // x contact half-width, [rear,front] longitudinal mounting stations, actual contact heights, deck height, usable platform length.
 'flagship-luxury-saloon':{x:.50,z:[-1.0,-.2],y:[1.586,1.605],footCorners:[[1.588,1.595,1.572,1.579],[1.611,1.609,1.597,1.596]],deck:1.70,L:1.42,kind:'civil'},
 'vip-luxury-van':{x:.74,z:[-1.6,-.48],y:[2.564,2.565],footCorners:[[2.567,2.567,2.562,2.562],[2.568,2.568,2.562,2.562]],deck:2.66,L:1.68,kind:'vip'},
 'sedan':{x:.48,z:[-.65,-.12],y:[1.49,1.49],deck:1.55,L:1.18,kind:'civil'},
 'classic-car':{x:.40,z:[-.38,.05],y:[1.44,1.421],deck:1.50,L:.97,kind:'civil'},
 'compact-car':{x:.52,z:[-1.12,-.20],y:[1.481,1.480],deck:1.535,L:1.36,kind:'civil'},
 'electric-car':{x:.63,z:[-.85,.29],y:[1.442,1.382],deck:1.52,L:1.45,kind:'civil'},
 'minivan':{x:.62,z:[-1.45,-.20],y:[1.88,1.88],deck:1.94,L:1.65,kind:'civil'},
 'luxury-suv':{x:.51,z:[-1.60,-.15],y:[1.781,1.781],footCorners:[[1.788,1.792,1.764,1.767],[1.796,1.773,1.780,1.761]],deck:1.91,L:1.75,kind:'civil'},
 'suv':{x:.65,z:[-1.30,-.25],y:[1.813,1.813],deck:1.88,L:1.53,kind:'civil'},
 // Existing legacy Jeep rooftop cargo at z<-1.42 and lightbar at z>.40;
 // use the unobstructed central span of its factory rack rather than its max-Y bound.
 'off-road-4x4':{x:.67,z:[-1.15,-.18],y:[2.063,2.063],deck:2.245,L:1.39,kind:'trail'},
 // Premium G class has a factory rear-right case and mid roof rail; bridge above that rail.
 'boxy-off-roader':{x:.70,z:[-.98,-.05],y:[2.052,2.052],rail:true,deck:2.13,L:1.21,kind:'trail',light:[.62,1.905,.28],lightStand:.19,flag:[-.70,2.052,-1.35]},
 'delivery-van':{x:.75,z:[-1.65,-.20],y:[2.535,2.535],deck:2.60,L:1.82,kind:'work'},
 'pickup-truck':{x:.57,z:[-1.90,-.75],y:[.92,.92],deck:.975,L:1.56,kind:'bed',cab:[1.97,.25]},
 'desert-performance-pickup':{x:.43,z:[-2.73,-1.28],y:[.684,.684],footCorners:[[.684,.684,.694,.694],[.684,.684,.694,.694]],deck:.795,spareDeck:1.035,L:1.70,kind:'bed',cab:[2.072,-.20],cabRail:true,flag:[-.65,.694,-2.84]},
 'vintage-truck':{x:.39,z:[-2.00,-.80],y:[.898,.898],deck:.96,L:1.38,kind:'bed',cab:[2.02,.04]},
 'tractor':{x:.46,z:[-1.65,-.65],y:[2.859,2.859],deck:2.93,L:1.18,kind:'work'},
 'fire-truck':{x:.75,z:[-1.3,-.6],y:[2.55,2.55],deck:2.61,L:.80,kind:'emergency'},
};
Object.assign(roofSpecs,Object.fromEntries(Object.entries(newVehicles).filter(([,v])=>v.roof).map(([k,v])=>[k,v.roof])));
const auroraSUVs=new Set([...Object.keys(newVehicles).filter(n=>newVehicles[n].extras?.includes('aurora560')),LOCAL_MODEL,LOCAL_III,'boxy-off-roader','off-road-4x4','luxury-suv','suv']);
const auroraPos={ 'boxy-off-roader':{dz:.325,rise:0},'off-road-4x4':{dz:.30,rise:.12} };
const roofKinds=new Set(['rooftent','rack','cargo','roofbox','aurora560','rackspare','bedspares','light','flag','ladder','softtop']);
function roofCenter(m){return (m.z[0]+m.z[1])/2;}
// Tent crossbars span the cab or roll cage, independent of cargo bed racks.
const tentFrames={
 'rock-crawler':{x:.38,z:[-.5,0],y:[1.82,1.82],deck:2},
 'expedition-truck':{x:.55,z:[-1.5,-.5],y:[2.9,2.9],deck:3.17},
 'soft-top-4x4':{x:.55,z:[-1.5,-.25],y:[1.95,1.96],deck:2.18},
 'dune-buggy':{x:.38,z:[-.75,.5],y:[1.48,.71],deck:1.65},
 'monster-truck':{x:.55,z:[-.75,-.25],y:[2.47,2.47],deck:2.70},
 'hilux-2016-original':{x:.55,z:[-.5,.25],y:[1.77,1.78],deck:1.92},
 'pickup-truck':{x:.55,z:[-.25,.25],y:[1.94,1.97],deck:2.07},
 'desert-performance-pickup':{x:.55,z:[-.75,0],y:[1.92,1.92],deck:2.18},
 'boxy-off-roader':{...roofSpecs['boxy-off-roader'],deck:2.28}
};
function roofProfile(t,name=state.name){
 return t==='rooftent'&&tentFrames[name]||roofSpecs[name];
}
function roofAttachment(t){
 if(t==='softtop')return new THREE.Vector3(0,0,0); // convertible coordinates measured in the author GLB
 let m=roofProfile(t);if(!m)return legacyAttachPoint(t);
 if(t==='aurora560'){const p=auroraPos[state.name]||{dz:0,rise:0};return new THREE.Vector3(0,m.deck+p.rise,roofCenter(m)+p.dz);}
 if(t==='flag')return new THREE.Vector3(...(m.flag||[-m.x-.025,m.y[0],m.z[0]]));
 if(t==='light'){
  if(m.light)return new THREE.Vector3(...m.light);
  if(m.kind==='bed')return new THREE.Vector3(0,m.cab[0],m.cab[1]);
  if(m.kind==='trail'){
   // clear factory lightbar and rack clearance with a roof-rail side work lamp.
   return new THREE.Vector3(m.x,m.y[1],m.z[1]+.18);
  }
  if(m.kind==='emergency')return new THREE.Vector3(m.x,m.y[1],m.z[1]);
  return new THREE.Vector3(0,m.y[1],m.z[1]);
 }
 return new THREE.Vector3(0,t==='bedspares'?(m.spareDeck||m.deck):m.deck,roofCenter(m));
}
function roofBeam(g,a,b,r=.028,c=0x323d40){if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>.002)g.add(tube(a,b,r,c));}
// A rail saddle caps the existing rail, while the frameless mounting foot has
// a genuinely contoured bottom. Four corner ordinates are measured from GLB
// triangles, preventing a flat shoe from penetrating the roof's curved edge.
function fittedMountPad(g,q,x,z,base,ys){
 const h=Math.max(...ys)+.023,px=[x-.03,x-.03,x+.03,x+.03],pz=[z-.04,z+.04,z-.04,z+.04],v=[];
 for(let i=0;i<4;i++)v.push(q*px[i],ys[i]-base-.002,pz[i]);
 for(let i=0;i<4;i++)v.push(q*px[i],h-base,pz[i]);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 geo.setIndex([0,2,1,1,2,3,4,5,6,5,7,6,0,1,4,1,5,4,2,6,3,3,6,7,0,4,2,2,4,6,1,3,5,3,7,5]);geo.computeVertexNormals();
 let mat=material(0x343d39,.1,.76);mat.side=THREE.DoubleSide;g.add(new THREE.Mesh(geo,mat));return h-base;
}
function roofFeet(g,m,base,w){
 const dz=roofCenter(m),crossW=Math.max(w,2*m.x+.10);
 for(let i=0;i<2;i++){let z=m.z[i]-dz;
  if(m.footCorners||m.rail){
   for(let q of [-1,1]){
    let x=q*m.x,yy=m.y[i]-base,top;
    if(m.rail){g.add(box(.082,.025,.086,0x3c4742,x,yy+.010,z));top=yy+.023;}
    else top=fittedMountPad(g,q,m.x,z,base,m.footCorners[i]);
    if(top<-.026)roofBeam(g,[x,top,z],[x,-.029,z],m.kind==='bed'?.036:.030,0x485650);
    g.add(box(.080,.028,.078,0x76837d,x,-.023,z));
   }
   g.add(box(crossW,.044,.085,0x444f52,0,-.022,z));
  }else if(m.kind==='bed'){
   for(let q of [-1,1])g.add(box(.12,.035,.15,0x444b48,q*m.x,m.y[i]-base+.018,z));
   g.add(box(crossW,.046,.09,0x475550,0,-.021,z));
  }else{
   for(let q of [-1,1]){let x=q*m.x,y=m.y[i]-base;g.add(box(.13,.027,.145,0x333c3b,x,y+.012,z));roofBeam(g,[x,y+.025,z],[x,-.035,z],.036,0x46534f);g.add(box(.10,.04,.075,0x778387,x,-.026,z));}
   g.add(box(crossW,.044,.085,0x444f52,0,-.022,z));
  }
 }
}
function roundedBlock(w,h,d,r,c,metal=.12,rough=.52){
 let sh=new THREE.Shape(),a=-w/2,b=-h/2;
 r=Math.min(r,w*.20,h*.20,d*.20);
 sh.moveTo(a+r,b);sh.lineTo(a+w-r,b);sh.quadraticCurveTo(a+w,b,a+w,b+r);sh.lineTo(a+w,b+h-r);sh.quadraticCurveTo(a+w,b+h,a+w-r,b+h);sh.lineTo(a+r,b+h);sh.quadraticCurveTo(a,b+h,a,b+h-r);sh.lineTo(a,b+r);sh.quadraticCurveTo(a,b,a+r,b);
 let geo=new THREE.ExtrudeGeometry(sh,{depth:Math.max(.002,d-2*r),bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:r*.45,bevelThickness:r,curveSegments:5});
 geo.translate(0,0,-(d-2*r)/2);return new THREE.Mesh(geo,material(c,metal,rough));
}
function placeBlock(g,w,h,d,r,c,x,y,z,metal=.12,rough=.52){let a=roundedBlock(w,h,d,r,c,metal,rough);a.position.set(x,y,z);g.add(a);return a}
function roofBasket(g,m,w,l){
 const d=0x35413d,edge=.035,by=.043,top=.175;roofFeet(g,m,m.deck,w);
 // rounded front/rear hoops with open slatted floor.
 let points=[[-w/2+.065,top,-l/2],[w/2-.065,top,-l/2],[w/2,top,-l/2+.065],[w/2,top,l/2-.065],[w/2-.065,top,l/2],[-w/2+.065,top,l/2],[-w/2,top,l/2-.065],[-w/2,top,-l/2+.065],[-w/2+.065,top,-l/2]];
 rails(g,points,edge,d);
 for(let q of [-1,1]){roofBeam(g,[q*(w/2-.025),by,-l/2+.04],[q*(w/2-.025),by,l/2-.04],.029,d);for(let z of [-l*.42,0,l*.42])roofBeam(g,[q*(w/2-.018),by,z],[q*w/2,top,z],.022,d)}
 for(let i=0;i<8;i++){let z=(i/7-.5)*(l-.09);g.add(box(w-.05,.035,.063,0x65746c,0,.033,z));}
 g.add(box(w*.85,.046,.07,d,0,.085,l/2-.035));
}
function luggageBox(g,m,w,l){
 roofFeet(g,m,m.deck,w*1.07);
 // Eight lofted sections create an actual aerodynamic molded shell, tapered nose, low rear,
 // curved shoulders, bottom seam, two separate saddles and a lock.
 let h=.30,sections=[[-.50,.11,.08],[-.44,.36,.19],[-.31,.48,.27],[-.10,.50,.31],[.15,.49,.30],[.34,.40,.23],[.46,.22,.12],[.50,.06,.05]],v=[],idx=[],N=18;
 for(let [z,x,hh] of sections){for(let j=0;j<N;j++){let a=2*Math.PI*j/N,sy=Math.sin(a),cy=Math.cos(a);v.push(x*w*cy,.075+hh*(sy>0?sy:.14*sy),z*l);}}
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<N;j++){let a=i*N+j,b=i*N+(j+1)%N,c=(i+1)*N+j,d=(i+1)*N+(j+1)%N;idx.push(a,b,c,b,d,c)}
 for(let k=0;k<2;k++){let row=k?sections.length-1:0,c=v.length/3;v.push(0,.075,sections[row][0]*l);for(let j=0;j<N;j++)idx.push(c,row*N+j,row*N+(j+1)%N);}
 let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();
 let shellMat=material(0x788782,.16,.34);shellMat.side=THREE.DoubleSide;g.add(new THREE.Mesh(geo,shellMat));
 for(let q of [-1,1]){let pts=sections.map(([z,x])=>[q*x*w,.075,z*l]);rails(g,pts,.012,0x303c39,false)}
 g.add(box(.09,.035,.052,0x3c4742,w*.49,.092,l*.01),box(.023,.026,.008,0xbec5ba,w*.50,.105,l*.01));
 for(let z of [-l*.23,l*.23])g.add(box(w*.45,.055,.15,0x35403c,0,.032,z));
}
function aurora560Box(g,m){
 // The shell retains its full 213 x 83 x 42 cm catalog envelope. Place it
 // over the measured stations, shifting only for factory rooftop obstacles.
 const shift=auroraPos[state.name]||{dz:0,rise:0};
 const feet=new THREE.Group();roofFeet(feet,m,m.deck+shift.rise,.83);feet.position.z=-shift.dz;g.add(feet);
 const shell=makeAuroraBox(THREE);g.add(shell);g.updateMatrixWorld(true);
 // Four clamp saddles follow the curved real underside instead of hovering
 // above the bars; the bolts/washers terminate in the existing crossbars.
 for(let z of m.z.map(z=>z-roofCenter(m)-shift.dz))for(let side of [-1,1]){
  const x=side*.16,ray=new THREE.Raycaster(new THREE.Vector3(x,-.25,z),new THREE.Vector3(0,1,0),0,.50);
  const hit=ray.intersectObject(shell,true)[0],h=Math.max(.006,hit?.point.y||.008);
  g.add(box(.105,h,.09,0x353c3e,x,h/2,z),box(.12,.018,.13,0x292f32,x,-.007,z));
  for(let dx of [-.045,.045]){let boltHead=cyl(.012,.012,.014,0xa0a5a3,8);boltHead.position.set(x+dx,-.050,z);g.add(boltHead);}
 }
}
function ruggedCase(g,w,l,y){
 let h=.32,c=0x64745c,d=0x39463d;placeBlock(g,w,h,l,.045,c,0,y+h/2,0);placeBlock(g,w+.012,.075,l+.015,.025,d,0,y+h-.018,0);
 for(let q of [-1,1]){
  let x=q*w*.33;g.add(box(.038,.16,l+.023,0x555f4a,x,y+.22,0));
  g.add(box(.08,.084,.025,0x242f2b,x,y+.24,l/2+.016));g.add(box(.023,.053,.026,0xb1b5a5,x,y+.236,l/2+.032));
 }
 rails(g,[[-.12,y+.14,l/2+.028],[-.12,y+.16,l/2+.07],[.12,y+.16,l/2+.07],[.12,y+.14,l/2+.028]],.017,0x333e36);
 for(let q of [-1,1]){g.add(box(w*.78,.035,.035,0x535f49,0,y+.105,q*l*.47));}
}
function spareProfileForRoof(){return typeof currentSpareProfile==='function'?currentSpareProfile():{type:'crawler',r:.49,width:.24,diameter:.98,actualWidth:.24,signature:'fallback'};}
function makeRoofSpare(profile){return typeof makeMatchingSpare==='function'?makeMatchingSpare(profile):wheelGeometry(profile.r,profile.width,'crawler');}
function tie(g,a,b,r=.018,c=0xc99c51){roofBeam(g,a,b,r,c);}
function roofSpare(g,m,w,l){
 let p=spareProfileForRoof(),r=p.r||p.diameter/2,diam=p.diameter||r*2,aw=p.actualWidth||p.width;
 w=Math.max(w,diam+.13);l=Math.max(l,diam+.12);
 roofBasket(g,m,w,l);
 let wh=makeRoofSpare(p);wh.rotation.z=Math.PI/2;wh.position.set(0,.07+aw/2,0);g.add(wh);
 for(let q of [-1,1]){
  let x=q*Math.min(r*.55,w*.32);
  tie(g,[x,.07,-l*.44],[x,.08+aw,-r*.66]);tie(g,[x,.08+aw,-r*.66],[x,.08+aw,r*.66]);tie(g,[x,.08+aw,r*.66],[x,.07,l*.44]);
  g.add(box(.072,.037,.08,0x484c42,x,.09+aw,-.08));
 }
 g.userData.matchingSpare=true;
}
function dualBedSpare(g,m,w,l){
 const p=spareProfileForRoof(),r=p.r||p.diameter/2,aw=p.actualWidth||p.width,d=p.diameter||2*r;
 let tilt=.18,extentX=r*Math.sin(tilt)+aw/2*Math.cos(tilt),extentY=r*Math.cos(tilt)+aw/2*Math.sin(tilt);
 let x=extentX+.045,span=Math.max(2*x+2*extentX+.12,w),cy=.08+extentY;
 roofFeet(g,m,m.deck,span*.92);
 for(let q of [-1,1]){
  let xx=q*x,z=0;
  let wh=makeRoofSpare(p);wh.rotation.z=q*tilt;wh.position.set(xx,cy,z);g.add(wh);
  // Individual form-fitting cradle channels, front/rear chocks, and anchored straps.
  for(let a of [-1,1]){let zz=a*Math.min(d*.34,l*.38);g.add(box(Math.max(.12,aw+.07),.085,.14,0x46524a,xx,.055,zz));roofBeam(g,[xx,.09,zz],[xx,cy*.62,zz-a*.12],.036,0x49584d);}
  tie(g,[xx,.08,-r*.83],[xx,cy+extentY-.04,-r*.32]);tie(g,[xx,cy+extentY-.04,-r*.32],[xx,cy+extentY-.04,r*.32]);tie(g,[xx,cy+extentY-.04,r*.32],[xx,.08,r*.83]);g.add(box(.05,.037,.08,0x333d37,xx,cy+extentY,r*.18));
 }
 g.userData.matchingSpare=true;
}
function roofFlag(g,m){
 g.add(box(.075,.035,.075,0x303b37,0,.0175,0),tube([0,.03,0],[-.035,.85,-.045],.016,0x404c45));
 let vertices=[],indices=[],nx=7,ny=5;
 for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){let u=i/nx,v=j/ny;vertices.push(-.035+.045*Math.sin(u*Math.PI*2)*u,.84-.27*v*(1-u),-.045-.48*u);}
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){let a=i*(ny+1)+j,b=(i+1)*(ny+1)+j;indices.push(a,b,a+1,b,b+1,a+1);}
 let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();let mat=material(0xe98e35,.0,.76);mat.side=THREE.DoubleSide;g.add(new THREE.Mesh(geo,mat));g.add(ball(.025,0xe8c58a,-.035,.855,-.045));
}
function workLight(g,m){
 let first=g.children.length,width=m.kind==='trail'?.31:m.kind==='emergency'?.30:m.kind==='bed'?.92:.73;
 placeBlock(g,width,.07,.19,.018,0x34423d,0,.055,0);
 for(let q of [-1,1]){
  let c=m.kind==='emergency'?(q<0?0xda473e:0x459be5):0xe9b657;
  placeBlock(g,width*.45,.13,.17,.028,c,q*width*.24,.15,0,.15,.25);
  for(let i=0;i<4;i++)g.add(box(width*.010,.091,.012,0x876b40,q*width*.24+(i-1.5)*width*.085,.15,.085));
 }
 if(m.kind==='bed'){for(let q of [-1,1])g.add(box(.11,.03,m.cabRail?.032:.13,0x343e38,q*width*.42,.015,0));}
 else if(m.kind==='civil')for(let q of [-1,1])g.add(box(.12,.07,.12,0x35423e,q*width*.37,-.025,0));
 if(m.lightStand){for(let o of g.children.slice(first))o.position.y+=m.lightStand;g.add(box(.065,.027,.080,0x35423e,0,.014,0),box(.065,m.lightStand,.075,0x485650,0,m.lightStand/2+.015,0));}
}
function roofLadder(g,m,w,l){
 roofFeet(g,m,m.deck,w);
 for(let q of [-1,1])roofBeam(g,[q*.205,.07,-l*.48],[q*.205,.07,l*.48],.027,0x9ea9a3);
 for(let i=0;i<7;i++){let z=(i/6-.5)*l*.88;g.add(box(.41,.026,.06,0xb5bfb9,0,.075,z));}
 for(let z of [-l*.28,l*.28])g.add(box(.48,.04,.045,0x34443a,0,.115,z));
}
function softTop(g){
 // Convertible's windshield edge is z=.48..72/y=1.20; top header precisely
 // follows it, leaving the factory windscreen and side glass unobscured.
 const sections=[[-1.10,1.09,.61],[-.84,1.27,.64],[-.48,1.40,.64],[-.12,1.43,.64],[.24,1.37,.64],[.51,1.225,.66]];
 let v=[],indices=[],N=8;
 for(let [z,y,w] of sections)for(let j=0;j<=N;j++){let t=j/N*2-1;v.push(t*w,y+.055*(1-t*t),z)}
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<N;j++){let a=i*(N+1)+j,b=a+N+1;indices.push(a,a+1,b,b,a+1,b+1);}
 let geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geom.setIndex(indices);geom.computeVertexNormals();let fabric=material(0x29383a,0,.88);fabric.side=THREE.DoubleSide;g.add(new THREE.Mesh(geom,fabric));
 // Fabric rear quarters + rear window built into separate actual mesh (no floating decals).
 for(let q of [-1,1]){let vv=[q*.61,1.09,-1.10,q*.65,.985,-.81,q*.64,1.40,-.48,q*.64,1.27,-.84];let gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(vv,3));gg.setIndex([0,1,2,0,2,3]);gg.computeVertexNormals();g.add(new THREE.Mesh(gg,fabric.clone()));for(let [z,y,w] of sections)roofBeam(g,[q*w,y,z],[q*w,y-.027,z],.012,0x384843);}
 // Rear window extends across upper rear softtop slope; its real surrounding cloth is dark.
 let rear=new THREE.BufferGeometry();rear.setAttribute('position',new THREE.Float32BufferAttribute([-.43,1.117,-1.065,.43,1.117,-1.065,-.43,1.265,-.843,.43,1.265,-.843],3));rear.setIndex([0,1,2,2,1,3]);rear.computeVertexNormals();let glass=material(0x66848a,.10,.26);glass.side=THREE.DoubleSide;g.add(new THREE.Mesh(rear,glass));
 roofBeam(g,[-.65,1.224,.51],[.65,1.224,.51],.026,0x3b4848);
 // Each vertex folds toward a common hinge line behind the cabin; no scaling from thin air.
 g.traverse(o=>{if(o.isMesh){o.updateMatrix();o.geometry.applyMatrix4(o.matrix);o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1);o.updateMatrix();o.userData.softTopVertices=Array.from(o.geometry.attributes.position.array)}});
}
function foldSoftTop(g,p){g?.traverse(o=>{let src=o.userData?.softTopVertices,a=o.geometry?.attributes.position;if(!src||!a)return;for(let i=0;i<a.count;i++){let x=src[3*i],y=src[3*i+1],z=src[3*i+2];let f=(z+1.1)/1.61;a.setXYZ(i,x*(.92+.08*p),1.10+(y-1.10)*p+Math.sin(Math.PI*p)*.15*Math.sin(f*Math.PI),-1.1+(z+1.1)*p)}a.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();});}
// A mission loaner can have a different roof from the garage selection.
function mountedTent(name){
 const g=new THREE.Group(),m=roofProfile('rooftent',name);
 g.userData.extra='rooftent';
 g.position.set(0,m.deck,roofCenter(m));
 roofFeet(g,m,m.deck,m.x*2+.10);
 if(name==='dune-buggy')for(const q of [-1,1]){
  roofBeam(g,[q*m.x,m.y[1]-m.deck+.035,m.z[1]-roofCenter(m)],[q*m.x,-.05,-.35],.026,0x444f52);
 }
 buildRoofTent(THREE,g,name===PUBLIC_PAJERO||!!tentFrames[name]||m.L<1.8);
 return g;
}
function detailedRoofExtra(t){
 if(t==='rooftent')return mountedTent(state.name);
 let g=new THREE.Group(),m=roofProfile(t);if(t==='bedspares'&&m?.spareDeck)m={...m,deck:m.spareDeck};g.userData.extra=t;
 if(t==='softtop'){softTop(g);g.position.copy(roofAttachment(t));return g;}
 if(!m)return g;let w=m.x*2+.10,l=m.L,bed=m.kind==='bed';
 if(t==='roofbox')luggageBox(g,m,Math.min(w*.96,1.12),Math.max(1.15,l));
 else if(t==='aurora560')aurora560Box(g,m);
 else if(t==='rack')roofBasket(g,m,w,l);
 else if(t==='rackspare')roofSpare(g,m,w,l);
 else if(t==='bedspares')dualBedSpare(g,m,w,l);
 else if(t==='cargo'){if(bed){roofFeet(g,m,m.deck,w);for(let q of [-1,1])g.add(box(.07,.035,l*.96,0x405048,q*w*.23,.017,0));}else roofBasket(g,m,w,l);ruggedCase(g,Math.min(w*.79,.91),Math.min(l*.64,.91),bed?.025:.075);}
 else if(t==='flag')roofFlag(g,m);
 else if(t==='light')workLight(g,m);
 else if(t==='ladder')roofLadder(g,m,w,l);
 g.position.copy(roofAttachment(t));return g;
}
// Real hollow curved shovel and model-accurate front loader. The tractor's
// original front axle is z=1.1675, tyres end y=1, and its hood is x +/- .44.
// Arms run outside the hood but inside/above the wheels, not through either.
function extrudedProfile(g,shape,width,x,color,metal=.1,rough=.57){
 let geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSegments:2,bevelThickness:.006,bevelSize:.006,steps:1,curveSegments:14});geo.translate(0,0,-width/2);geo.rotateY(-Math.PI/2);
 let o=new THREE.Mesh(geo,material(color,metal,rough));o.position.x=x;g.add(o);return o;
}
function loaderBucket(){
 const g=new THREE.Group(),a=legacyAttachPoint('plow'),y=a.y,z=a.z,local=(x,Y,Z)=>[x,Y-y,Z-z],bucketW=2.08,dark=0x39433f,edge=0x838981,arm=0x977342,rod=0xc1cbc3;
 const shell=new THREE.Shape();shell.moveTo(2.58-z,1.05-y);shell.bezierCurveTo(2.40-z,.84-y,2.44-z,.34-y,2.70-z,.22-y);shell.bezierCurveTo(2.87-z,.15-y,3.20-z,.145-y,3.53-z,.135-y);shell.lineTo(3.55-z,.185-y);shell.bezierCurveTo(3.20-z,.202-y,2.91-z,.208-y,2.73-z,.255-y);shell.bezierCurveTo(2.50-z,.38-y,2.49-z,.83-y,2.64-z,1.06-y);shell.closePath();
 const bucketParts=[extrudedProfile(g,shell,bucketW,0,dark,.24,.64)],armParts=[],mountParts=[],hydraulics=[];
 for(let q of [-1,1]){
  const side=new THREE.Shape();side.moveTo(2.58-z,1.05-y);side.bezierCurveTo(2.40-z,.84-y,2.44-z,.34-y,2.70-z,.22-y);side.lineTo(3.53-z,.135-y);side.quadraticCurveTo(3.49-z,.44-y,3.25-z,.70-y);side.lineTo(2.81-z,1.02-y);side.closePath();bucketParts.push(extrudedProfile(g,side,.045,q*(bucketW*.5-.017),dark,.22,.60));
  // Solid steel welded arm with real front hinge; bronze/chrome hydraulic cylinder pairs.
  let x=q*.55;let armPts=[local(x,.90,.30),local(x,1.46,.38),local(x,1.45,1.36),local(x,1.17,1.74),local(x,.69,2.57)];
  for(let i=1;i<armPts.length;i++){let A=armPts[i-1],B=armPts[i],dx=B[2]-A[2],dy=B[1]-A[1],o=box(.118,.15,Math.hypot(dx,dy),arm,x,(A[1]+B[1])/2,(A[2]+B[2])/2);o.rotation.x=-Math.atan2(dy,dx);g.add(o);armParts.push(o)}
  const bracket=box(.21,.39,.30,dark,x,.85-y,.28-z);g.add(bracket);mountParts.push(bracket);
  hydraulics.push({base:local(x,.94,.46),tip:local(x,1.295,1.57),between:'arm',r:.055,rod:.030},{base:local(x,1.35,1.42),tip:local(x,.83,2.61),between:'bucket',r:.046,rod:.025});
  for(let [yy,zz] of [[1.46,.38],[.94,.46],[1.30,1.57],[.69,2.57],[.83,2.61]]){let pin=cyl(.075,.075,.16,dark,16);pin.rotation.z=Math.PI/2;pin.position.set(x,yy-y,zz-z);g.add(pin);let b=cyl(.034,.034,.023,rod,8);b.rotation.z=Math.PI/2;b.position.set(x+q*.087,yy-y,zz-z);g.add(b);let dst=zz>=2.57?bucketParts:zz<=.46?mountParts:armParts;dst.push(pin,b);}
 }
 // Wear strip, actual teeth, bucket top tube, structural rear ribs.
 bucketParts.push(box(bucketW+.04,.047,.18,edge,0,.154-y,3.48-z),box(bucketW,.09,.075,dark,0,1.03-y,2.60-z));
 for(let i=0;i<7;i++){let x=(i-3)*bucketW*.134;bucketParts.push(box(.092,.055,.19,edge,x,.132-y,3.59-z));}
 for(let x of [-.68,-.34,0,.34,.68])bucketParts.push(tube(local(x,.29,2.63),local(x,.91,2.49),.033,0x52605a,12));
 for(const o of bucketParts)if(!o.parent)g.add(o);makeLegacyDigRig(THREE,g,{armParts,bucketParts,hydraulics,armPivot:local(0,1.46,.38),bucketPivot:local(0,.69,2.57),lip:local(0,.13,3.59)});g.position.copy(a);g.userData.extra='plow';return g;
}
function curvedPlow(){
 let a=mounts[state.name]?mountAt('plow'):legacyAttachPoint('plow'),s=carBox.getSize(new THREE.Vector3()),w=Math.max(1.3,Math.min(s.x*.97,2.16)),g=new THREE.Group(),c=0xd4a347,d=0x3e4c49,y=a.y,z=a.z,h=Math.max(.56,Math.min(.84,a.y+.15));
 let low=.11-y,top=low+h,sh=new THREE.Shape();sh.moveTo(.52,low);sh.quadraticCurveTo(.36,low+h*.38,.48,top);sh.lineTo(.54,top);sh.quadraticCurveTo(.43,low+h*.38,.59,low);sh.closePath();extrudedProfile(g,sh,w,0,c,.12,.49);g.add(box(w+.02,.08,.105,d,0,low+.02,.55));
 for(let q of [-1,1]){roofBeam(g,[q*w*.32,-.05,-.10],[q*w*.13,low+.16,.39],.061,d);g.add(box(.13,.13,.20,d,q*w*.32,-.05,-.075));}
 for(let x of [-w*.40,-w*.20,0,w*.20,w*.40])roofBeam(g,[x,top-.03,.45],[x,low+.10,.49],.03,0xb48537);
 g.position.copy(a);g.userData.extra='plow';return g;
}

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
 'rock-crawler':{front:[.765,2.28],rear:[.80,-2.16],panel:[1.1,-2.46],roof:1.89,width:1.88},
 'expedition-truck':{front:[.59,2.44],rear:[.61,-3.29],panel:[1.12,-3.1],roof:3.49,width:1.96},
 [LOCAL_III]:{front:[.55,2.02],rear:[.52,-1.90],panel:[.89,-1.76],roof:1.718,width:1.72},
 [LOCAL_MODEL]:{front:[.52,2.39],rear:[.48,-2.19],panel:[1.12,-2.19],roof:1.822,width:1.86},
 'boxy-off-roader':{front:[.57,2.40],rear:[.55,-2.36],panel:[1.14,-2.18],roof:2.205,width:1.90},
 'desert-performance-pickup':{front:[.57,2.40],rear:[.55,-3.30],panel:[.91,-3.11],roof:2.076,width:1.90},
 'luxury-suv':{front:[.52,2.45],rear:[.49,-2.73],panel:[1.04,-2.73],roof:1.848,width:2.04},
 'off-road-4x4':{front:[.60,2.38],rear:[.58,-2.14],panel:[1.14,-2.055],roof:2.22,width:1.68},
 'pickup-truck':{front:[.56,2.57],rear:[.55,-2.62],panel:[1.22,-2.49],roof:1.94,width:1.66},
 'suv':{front:[.52,2.28],rear:[.49,-2.29],panel:[1.04,-2.19],roof:1.78,width:1.66},
 'monster-truck':{front:[1.05,2.24],rear:[1.02,-2.22],panel:[1.62,-2.20],roof:2.60,width:1.60},
 'dune-buggy':{front:[.43,1.55],rear:[.42,-1.62],panel:[.74,-1.52],roof:1.49,width:1.47},
 'vintage-truck':{front:[.54,2.63],rear:[.55,-2.67],panel:[1.16,-2.58],roof:1.98,width:1.56},
};
Object.assign(mounts,Object.fromEntries(Object.entries(newVehicles).filter(([,v])=>v.mounts).map(([k,v])=>[k,v.mounts])));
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
// The monster truck's tyres extend well beyond the ends of the frame.
function frameExtension(g,m,front){
 if(m!==mounts['monster-truck'])return;
 const dir=front?-1:1;
 for(const side of [-1,1]){
  const x=side*.24;
  g.add(tube([x,-.06,0],[x,-.18,dir*.87],.054,0x35424a));
 }
 g.add(box(.94,.11,.11,0x35424a,0,-.075,0));
}
function makeFieldBlower(m){
 const blower=makeSnowblower(THREE,m);
 frameExtension(blower,m,true);
 return blower;
}
function makeFieldTow(t,m,fixed){
 const trailer=t==='boattow'?makeBoatTow(THREE,m,fixed):makeSwampTow(THREE,t,m);
 if(t==='boattow'){
  if(fixed)frameExtension(trailer.getObjectByName('Fixed workshop drawbar'),m,false);
  return trailer;
 }
 if(fixed){
  // Stay on the stern steps when the trailer moves for cargo access.
  const hitch=new THREE.Group();hitch.name='Fixed workshop drawbar';
  const x=m.width*.16;
  for(const q of [-1,1]){
   hitch.add(box(.095,.1,.18,0x35424a,q*x,0,.045));
   hitch.add(tube([q*x,0,.025],[0,-.076,-.3],.045,0x35424a));
  }
  hitch.add(box(.12,.105,.23,0x344047,0,-.076,-.335),ball(.067,0xabb7bb,0,-.045,-.48));
  frameExtension(hitch,m,false);trailer.add(hitch);
 }
 return trailer;
}
function makeTowVehicle(t,m,w){
 if(['boattow','bogtipper','lighttower'].includes(t))return makeFieldTow(t,m,!allowedExtras().includes('towhitch'));
 const detailed=!isLocal(state.name)&&!/^pajero/i.test(state.name)&&(!!newVehicles[state.name]||['boxy-off-roader','desert-performance-pickup','luxury-suv','vip-luxury-van'].includes(state.name));
 if(detailed){const improved=makeDetailedTow(THREE,t,m);if(improved)return improved;}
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
  let x=q*(bodyW*.50+.05),wh=wheelGeometry(r,wheelW,exp?'crawler':'allterrain'),radius=-new THREE.Box3().setFromObject(wh).min.y;wh.name=TOW_ROAD_WHEEL;wh.position.set(x,y0+radius,axleZ);g.add(wh);g.userData.towAxle={y:y0+radius,z:axleZ,r:radius};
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
// Surface coordinates measured on the production triangles, not whole-vehicle AABBs.
// Each pair is front center-side and outer contact, rear center-side and outer.
const armorContact={
 'boxy-off-roader':{f:[2.335,2.250],r:[-2.330,-2.160]},
 'desert-performance-pickup':{f:[2.335,2.250],r:[-3.270,-3.160]},
 'luxury-suv':{f:[2.340,2.262],r:[-2.647,-2.605]},
 [LOCAL_MODEL]:{f:[2.327,2.259],r:[-2.164,-2.118]},
 [LOCAL_III]:{f:[1.966,1.871],r:[-1.877,-1.878]}
};
function armorBrace(g,t,m,w){
 const data=newVehicles[state.name]?.armorContact||armorContact[state.name];if(!data||!m)return;
 // Braces extend inward from the exposed equipment to its real bumper/chassis.
 // They overlap the fixing surface by ~2cm only; the working hardware stays outside.
 const rear=extraZone(t)==='rear',q=rear?-1:1,base=rear?m.rear:m.front;
 const dataZ=rear?data.r:data.f;
 const connect=(x,y,z,bodyY,bodyZ,r=.047)=>{
  g.add(tube([x,y,z],[x,bodyY-base[0],bodyZ-base[1]-q*.022],r,0x353d3c));
 };
 for(let side of [-1,1]){
  if(t==='steelbumper'||t==='rearbumper'){
   const dy=rear&&(isLocal(state.name)||state.name===PUBLIC_PAJERO)?-.085:0;connect(side*w*.29,-.075+dy,q*.095,base[0]-.02,dataZ[0],.066);
   connect(side*w*.38,-.045+dy,q*.105,base[0]-.01,dataZ[1],.045);
  }else if(t==='bullbar')connect(side*w*.38,-.025,.105,base[0]-.03,dataZ[1],.057);
  else if(t==='winch')connect(side*w*.17,-.075,.10,base[0]-.02,dataZ[0],.05);
  else if(t==='recovery')connect(side*w*.38,-.15,.095,base[0]-.03,dataZ[1],.045);
  else if(t==='spotlights')connect(side*w*.21,.28,.14,base[0]+.03,dataZ[0],.04);
  else if(t==='towhitch')connect(side*w*.27,-.13,-.055,base[0]-.02,dataZ[0],.048);
 }
}
function gearModel(t){
 let m=mounts[state.name],g=new THREE.Group(),w=m?.width||1.5,dark=0x384447,black=0x293438,silver=0x9eaeae,amber=0xe6af4a;if(towTypes.includes(t)&&m){g=makeTowVehicle(t,m,w);g.position.copy(mountAt(t));g.userData.extra=t;return g;}
 if(t==='steelbumper'||t==='rearbumper'){
  const rear=t==='rearbumper',z=rear?-1:1,body=beveledBlock(w*.76,.20,.245,dark,.035,.28,.61);body.position.set(0,-.045,z*.135);g.add(body);
  const lip=beveledBlock(w*.73,.065,.285,black,.012,.30,.61);lip.position.set(0,-.145,z*.115);g.add(lip);
  for(let q of [-1,1]){
   let wing=beveledBlock(w*.21,.19,.24,dark,.035,.28,.59);wing.rotation.y=-q*z*.28;wing.position.set(q*w*.405,-.025,z*.096);g.add(wing);
   // Lower chassis ears brace the ends rather than a floating rectangular sticker.
   let ear=beveledBlock(.115,.13,.29,black,.015,.42,.55);ear.position.set(q*w*.29,-.10,z*.035);g.add(ear);
   bolt(g,q*w*.29,-.010,z*.235,silver,z);bolt(g,q*w*.40,-.01,z*.185,silver,z);
   let cap=beveledBlock(.075,.070,.035,silver,.008,.72,.31);cap.position.set(q*w*.39,-.07,z*.223);g.add(cap);
  }
  if(rear){
   // Non-slip step pads to each side of the central tow receiver leaving the ball unobstructed.
   for(let q of [-1,1]){let step=beveledBlock(w*.27,.035,.21,0x242a29,.009,.08,.82);step.position.set(q*w*.26,.066,-.15);g.add(step);
    for(let i=0;i<5;i++)g.add(box(w*.035,.010,.12,0x3d4442,q*w*.26+(i-2)*w*.043,.088,-.15));
    let reflector=beveledBlock(.075,.045,.020,0xa52f27,.007,.08,.38);reflector.position.set(q*w*.36,.012,-.24);g.add(reflector);
   }
  }else{
   // Skid plate slopes into the lower chassis.
   let skid=beveledBlock(w*.57,.058,.30,0x444c4c,.012,.50,.54);skid.position.set(0,-.17,.04);skid.rotation.x=-.24;g.add(skid);
  }
 }
 if(t==='rearbumper'&&(isLocal(state.name)||state.name===PUBLIC_PAJERO)){for(const part of g.children)part.position.y-=.085;}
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
  const profile=currentSpareProfile(),rr=profile.r,rearY=m.rear[0]-m.panel[0],rearZ=m.rear[1]-m.panel[1];
  const hx=w*.43,hy=rearY+.095,hz=Math.min(-.20,rearZ-.17),cy=Math.max(.10,rearY+.12+rr),cz=hz-profile.actualWidth*.5-.065,left=-w*.39;
  // Fixed chassis plates/receiver bracket, physically spanning the original bumper to the hinge and latch.
  for(let q of [-1,1]){let x=q*w*.38,contact=armorContact[state.name]?.r[1],baseZ=Number.isFinite(contact)?contact-m.panel[1]+.025:rearZ,bracket=beveledBlock(.13,.12,Math.max(.19,Math.abs(hz-baseZ)+.09),black,.015,.45,.55);bracket.position.set(x,hy-.01,(baseZ+hz)/2);g.add(bracket);bolt(g,x,hy,Math.min(hz,rearZ)-.06,silver,-1)}
  const base=beveledBlock(w*.79,.09,.12,black,.015,.40,.55);base.position.set(0,hy,hz+.04);g.add(base);
  const pivot=cyl(.061,.061,.225,silver,24);pivot.position.set(hx,hy+.072,hz);g.add(pivot);
  const hingeHousing=cyl(.09,.09,.13,dark,24);hingeHousing.position.set(hx,hy+.025,hz);g.add(hingeHousing);
  const latch=beveledBlock(.12,.12,.17,dark,.018,.40,.53);latch.position.set(left,hy,hz);g.add(latch);
  const swing=new THREE.Group();swing.position.set(hx,hy,hz);swing.name='RearSpareSwingGate';g.add(swing);g.userData.swingGate=true;g.userData.matchingSpare=true;g.userData.spareSignature=profile.signature;
  const pt=(x,y,z)=>[x-hx,y-hy,z-hz],carrierZ=hz-.055;
  rails(swing,[pt(hx,hy,hz),pt(left,hy,hz)],.049,dark);
  rails(swing,[pt(hx,hy,hz),pt(hx-.08,cy+.13,carrierZ),pt(-.08,cy+.16,carrierZ),pt(left,hy,hz)],.037,dark);
  rails(swing,[pt(left,hy,hz),pt(.05,cy-.10,carrierZ),pt(hx,hy,hz)],.036,dark);
  let mount=beveledBlock(.28,.28,.105,0x343b3c,.018,.45,.44);mount.position.set(-hx,cy-hy,carrierZ-hz);swing.add(mount);
  let spindle=cyl(Math.min(rr*.20,.09),Math.min(rr*.20,.09),Math.max(.045,Math.abs(cz-carrierZ)*.86),silver,24);spindle.rotation.x=Math.PI/2;spindle.position.set(-hx,cy-hy,(cz+carrierZ)/2-hz);swing.add(spindle);
  let wh=makeMatchingSpare(profile);wh.rotation.y=Math.PI/2;wh.position.set(-hx,cy-hy,cz-hz);swing.add(wh);
  let handle=beveledBlock(.085,.075,.15,0x5b625e,.014,.72,.34);handle.position.set(left-hx,0,-.08);swing.add(handle);
 }
 if(t==='rearladder'&&state.name==='boxy-off-roader'){
  g.userData.matchingSpare=true;const x=Math.min(-.79,rearAccessoryOffset(-1,w,.19)),P=(a,b,c)=>[a,b-m.panel[0],c-m.panel[1]],z=(Y)=>-2.53+(Y-.56)*.225;
  for(let q of [-1,1]){
   let xx=x+q*.105,lowX=q<0?-.845:-.75,highX=q<0?-.75:-.66;
   rails(g,[P(xx,.55,-2.53),P(xx,.68,z(.68)),P(xx,1.64,z(1.64)),P(highX,1.90,-2.17)],.031,silver);
   roofBeam(g,P(xx,.56,-2.53),P(lowX,.56,-2.350),.026,dark);
   roofBeam(g,P(xx,1.72,z(1.72)),P(highX,1.72,-2.105),.026,dark);
   let a=box(.07,.072,.021,dark,...P(lowX,.56,-2.341));g.add(a,box(.07,.065,.022,dark,...P(highX,1.72,-2.095)));
  }
  for(let i=0;i<6;i++){let Y=.69+i*.185;g.add(box(.21,.036,.065,dark,...P(x,Y,z(Y))));}
  g.position.copy(mountAt(t));g.userData.extra=t;return g;
 }
 if(t==='rearladder'){
  g.userData.matchingSpare=true;let isPick=/pickup|vintage/.test(state.name),x=rearAccessoryOffset(-1,w,.19),top=isPick?.26:Math.min(1.05,(m?.roof||2)-m.panel[0]+.02),bottom=isPick?-.83:-.69;
  // Short bed-access steps on pickups, taller vertical roof ladder on closed-body 4x4s.
  for(let q of [-1,1]){let xx=x+q*.145;rails(g,[[xx,bottom,-.33],[xx,bottom+.10,-.22],[xx,top-.10,-.22],[xx,top,-.08]],.035,silver);g.add(box(.08,.10,.32,dark,xx,bottom+.03,-.08),box(.08,.09,.19,dark,xx,top-.035,-.005))}
  let rungs=isPick?4:6;for(let i=0;i<rungs;i++){let y=bottom+.14+(top-bottom-.25)*i/(rungs-1);g.add(box(.28,.047,.085,dark,x,y,-.235));}
 }
 if(t==='jerrycans'){
  g.userData.matchingSpare=true;let x=rearAccessoryOffset(1,w,.20),y=-.04,zc=-.18,c=0xc16d3e;g.add(box(.36,.09,.28,dark,x,y-.25,zc),box(.08,.50,.10,dark,x-.17,y,zc+.07),box(.08,.50,.10,dark,x+.17,y,zc+.07));
  g.add(box(.30,.43,.20,c,x,y,zc-.07),box(.28,.055,.21,c,x,y+.22,zc-.07));
  rails(g,[[x-.11,y+.21,zc-.07],[x-.11,y+.29,zc-.07],[x+.055,y+.29,zc-.07],[x+.055,y+.21,zc-.07]],.027,c);
  let cap=cyl(.045,.045,.055,black,16);cap.position.set(x+.105,y+.253,zc-.07);g.add(cap);
  for(let q of [-1,1]){let rib=box(.026,.29,.018,0x985032,x,y,zc-.177);rib.rotation.z=q*.60;g.add(rib);}
  g.add(box(.32,.048,.025,black,x,y-.14,zc-.178),box(.32,.043,.025,black,x,y+.11,zc-.178),box(.058,.09,.03,silver,x+.10,y+.11,zc-.197));
 }
 if(t==='towhitch'){
  frameExtension(g,m,false);
  let beam=beveledBlock(w*.64,.09,.14,black,.016,.42,.55);beam.position.set(0,-.15,-.03);g.add(beam);
  for(let x of [-w*.27,w*.27]){
   g.add(box(.095,.12,.18,dark,x,-.13,.045));bolt(g,x,-.14,-.095,silver,-1);
   let loop=new THREE.Mesh(new THREE.TorusGeometry(.050,.012,10,24),material(silver,.70,.38));loop.rotation.x=Math.PI/2;loop.position.set(x*.60,-.23,-.14);g.add(loop);
  }
  // Square hollow receiver mouth: four channels surround the inner removable insert.
  let z=-.205;g.add(box(.155,.028,.22,dark,0,-.115,z),box(.155,.028,.22,dark,0,-.258,z),box(.028,.12,.22,dark,-.064,-.187,z),box(.028,.12,.22,dark,.064,-.187,z));
  let draw=beveledBlock(.078,.078,.28,silver,.009,.70,.40);draw.position.set(0,-.19,-.30);g.add(draw);
  let pin=cyl(.015,.015,.184,silver,18);pin.rotation.z=Math.PI/2;pin.position.set(0,-.19,-.175);g.add(pin);
  g.add(tube([0,-.19,-.43],[0,-.06,-.48],.049,silver),ball(.078,silver,0,-.04,-.48));
 }

 armorBrace(g,t,m,w);g.position.copy(mountAt(t));g.userData.extra=t;return g;
}
function allowedExtras(){
 if(newVehicles[state.name])return (newVehicles[state.name].extras||[]).filter(t=>t!=='sleeper'||sleeperRig);
 if(state.name==='tracked-excavator')return [];
 if(state.name==='loader-tractor')return tractorBackhoeTemplate?['backhoe']:[];
 if(state.name==='fleet-tractor')return []; // stock articulated loader lacks a verified rear backhoe coupling
 let n=state.name,m=roofSpecs[n],base=[];
 if(m){
  if(m.kind==='civil'){base.push('roofbox');if(n==='suv')base.push('rack');}
  else if(m.kind==='vip')base.push('roofbox','rack','cargo');
  else if(m.kind==='trail')base.push('rack','rackspare','cargo','light','flag');
  else if(m.kind==='bed'){base.push('cargo','light','flag');if(n!=='vintage-truck')base.push('bedspares');}
  else if(m.kind==='work'){base.push('light','flag');if(n==='delivery-van')base.push('rack','roofbox','cargo','ladder');}
  else if(m.kind==='emergency')base.push('light');
 }
 if(isLocal(n))base.push('roofbox');
 if(n===LOCAL_MODEL&&sleeperRig)base.unshift('sleeper');
 if(auroraSUVs.has(n))base.push('aurora560');
 if(n==='convertible')base.push('softtop');
 if([...truckModels,'tractor'].includes(n))base.push('winch','plow','trailer');
 else if(!['sports-car','coupe','convertible','tuk-tuk','golf-cart','forklift','microcar','flagship-luxury-saloon','v12-grand-tourer','mid-engine-supercar'].includes(n))base.push('trailer');
 if(truckModels.includes(n)){
  base.push('bullbar','steelbumper','spotlights','recovery','towhitch','rearbumper');
  if([...premiumModels,'off-road-4x4','suv','pickup-truck','vintage-truck'].includes(n))base.push('sparecarrier',...(['desert-performance-pickup','luxury-suv'].includes(n)?[]:['rearladder','jerrycans']),'teardrop','expedition','caravan');
 }
 return withFieldGear(n,[...new Set(base)]).filter(t=>(n!==LOCAL_MODEL||!['sparecarrier','rearladder','jerrycans'].includes(t))&&(n!==LOCAL_III||!['rearladder','jerrycans'].includes(t)));
}
function attachPoint(t){const own=newVehicles[state.name]?.extraMounts?.[t];if(own)return new THREE.Vector3(...own);if(t==='snowblower')return mountAt(t);if(t==='sleeper')return new THREE.Vector3(0,1.10,-1.85);if(t==='backhoe')return new THREE.Vector3(0,0,-2.65);if(roofKinds.has(t)&&(roofProfile(t)||t==='softtop'))return roofAttachment(t);return mounts[state.name]&&('winch'===t||detailedExtras.has(t)||t==='plow'||towTypes.includes(t))?mountAt(t):legacyAttachPoint(t);}
function makeExtra(t){
 const custom=makeDiverseExtra(THREE,state.name,t)||makeFantasyExtra(THREE,state.name,t)||makeFutureExtra(THREE,state.name,t)||makeFutureCivilExtra(THREE,state.name,t);if(custom)return custom;
 if(t==='snowblower'){
  const o=makeFieldBlower(mounts[state.name]);
  o.position.copy(mountAt(t));o.userData.extra=t;return o;
 }
 if(t==='sleeper'){const o=makeSleeper(THREE);o.userData.cargoSlot='sleeper';return o;}if(t==='backhoe'){const g=makeTractorBackhoe(THREE,tractorBackhoeTemplate);g.position.copy(attachPoint(t));return g;}if(roofKinds.has(t)&&(roofProfile(t)||t==='softtop'))return detailedRoofExtra(t);if(t==='plow')return state.name==='tractor'?loaderBucket():curvedPlow();if(t==='trailer'&&!mounts[state.name]){let a=legacyAttachPoint(t),w=Math.min(carBox.getSize(new THREE.Vector3()).x*.91,1.65),g=makeTowVehicle(t,{rear:[a.y,a.z]},w);const hitch=new THREE.Group();hitch.name='Fixed workshop drawbar';hitch.add(box(w*.46,.075,.18,0x3c4844,0,-.09,.06),tube([0,-.095,.02],[0,-.045,-.48],.045,0x656e68),ball(.075,0xaab3ad,0,-.045,-.48));g.add(hitch);g.position.copy(a);g.userData.extra=t;return g;}if(detailedExtras.has(t)||mounts[state.name]&&(t==='winch'||towTypes.includes(t)))return gearModel(t);let o=legacyMakeExtra(t);o.position.copy(attachPoint(t));return o;}
function syncFactoryBedSpare(replacement=state.extra.some(t=>t==='cargo'||t==='bedspares')){if(!car||state.name!=='desert-performance-pickup')return;car.traverse(o=>{if(/^(Vehicle_Tyre|Vehicle_Alloy_Black)(?:_[0-9]+)?$/.test(o.name))o.visible=!replacement;});}
function clearTowShadow(){
 if(!towShadow)return;
 towShadow.removeFromParent();towShadow.geometry.dispose();towShadow.material.dispose();towShadow=null;
}
function makeTowShadow(tow){
 clearTowShadow();
 tow.updateWorldMatrix(true,true);
 let bounds=new THREE.Box3();
 for(const child of tow.children)if(child.name!=='Fixed workshop drawbar')bounds.expandByObject(child);
 const size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 tow.userData.shadowCenterZ=center.z-tow.getWorldPosition(new THREE.Vector3()).z;
 towShadow=new THREE.Mesh(new THREE.PlaneGeometry(size.x*1.25,size.z*1.06),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));
 towShadow.rotation.x=-Math.PI/2;towShadow.position.set(center.x,.005,center.z);root.add(towShadow);
}
function refreshExtras(){
 const deployed=state.extra.filter(t=>accessoryObjects[t]?.parent===car&&accessoryObjects[t].userData.deployed);
 const allowed=new Set(allowedExtras()), fitted=[];
 for(const t of state.extra){if(!allowed.has(t))continue;for(let i=fitted.length-1;i>=0;i--){const x=fitted[i];if(conflicts(t,x))fitted.splice(i,1);}fitted.push(t);}
 state.extra=fitted;
 if(!pajero)sleeperRig?.fold(state.extra.includes('sleeper')?1:0);
 syncFactoryBedSpare();
 clearTowShadow();
 for(let o of Object.values(accessoryObjects)){o.removeFromParent();dispose(o)}
 accessoryObjects={};
 // The four-wheel-drive's stock spare is genuinely removable, rather than a second tyre
 // visibly overlapping the replacement on its original rear door.
 syncStockMatchingSpare();
 if(mounts[state.name]&&allowed.has('towhitch')&&state.extra.some(t=>towTypes.includes(t))&&!state.extra.includes('towhitch'))state.extra.push('towhitch');
 for(const t of state.extra.filter(t=>allowedExtras().includes(t)&&!pajero?.extra(t))){let o=makeExtra(t);car.add(o);if(door&&state.name==='off-road-4x4'&&['rearladder','jerrycans'].includes(t))door.attach(o);accessoryObjects[t]=o;}
 for(const t of deployed){
  const rig=accessoryObjects[t]?.userData;
  if(rig){rig.pose(1);rig.deployed=true;}
 }
 applyLift(lift);
 const tow=towTypes.map(t=>accessoryObjects[t]).find(Boolean);
 if(tow)makeTowShadow(tow);
 pajero?.sync();
 draw();
}
let pajero=null;
const workshopTyre=type=>type==='pajero-road'||type==='pajero-mt';
const tyreRadius=type=>type==='pajero-road'?.38815:type==='pajero-mt'?.4014:.366;
const rimKey=k=>k==='front'?'rimFront':'rimRear';
function pajeroRide(front,rear,service){
 const raised=['FL','FR','RL','RR'].every(k=>service[k]==='lifted');
 return Math.max(front,rear)-.366+(raised?.045:0);
}
function serviceLights(on){
 if(!on){setLightsOff();return;}
 if(lights)return;
 const lamps=newVehicles[state.name].lamps;
 car.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m.emissive||m.userData.garageLightBase||!lamps.materials.some(d=>d.material===m.name))continue;
   m.userData.garageLightBase={color:m.emissive.clone(),intensity:m.emissiveIntensity,map:m.emissiveMap};
   m.emissive.set(0xffedb5);m.emissiveIntensity=4;lampMaterials.push(m);
  }
 });
 lights=true;sceneEl.classList.add('headlights-on');createLightPool(lamps.anchors);draw();
}
function commitPajero({service={},add=[],remove=[],wheels={}},preview=false){
 const next={...state,service:{...state.service},wheels:{...state.wheels,...wheels},extra:state.extra.filter(t=>!remove.includes(t))};
 for(const t of add)next.extra=[...next.extra.filter(old=>!conflicts(t,old)),t];
 for(const [k,v] of Object.entries(service)){
  if(v==null)delete next.service[k];else next.service[k]=v;
 }
 normalizePajero(next);
 const axleChanges=['front','rear'].filter(k=>next.wheels[k]!==state.wheels[k]||next.service[rimKey(k)]!==state.service[rimKey(k)]);
 Object.assign(state,next);
 if(axleChanges.length||Object.keys(service).some(k=>/^[FR][LR]$/.test(k))){
  for(const k of axleChanges)replaceWheel(k,state.wheels[k],true);
  updateRideHeight(wheelRideTarget());makeCarShadows();refreshMatchingSpares();
 }
 if(add.length||remove.length){
  // The door stays open while a deck is fitted. Leave any parked trailer alone.
  if([...add,...remove].every(id=>id==='sleeper'))pajero.sync();
  else refreshExtras();
 }
 if(preview)return;
 if(!persist())announce('Не удалось сохранить машину в этом браузере');
 checkMission();
}
function restorePajero(){
 if(lights)setLightsOff();
 if(serviceLift){serviceLift.dispose();serviceLift=null;}
 lift=liftSwing=liftContact=0;
 for(const [key,o] of Object.entries(accessoryObjects)){
  if(towTypes.includes(key)){delete o.userData.parkOffset;delete o.userData.parked;}
  o.visible=true;
 }
 applyLift(0);
}
async function createPajero(token){
 const {makeWorkshop}=await import('./pajero/workshop.js?v=57');
 if(token!==gen)return null;
 return makeWorkshop({
  T:THREE,loader,car,root,state,wheelGroups,wheelMeta,rig:serviceRig,rearSeat,
  room:workshop,camera,canvas,scene:sceneEl,tray,closeIcon:menuArt.close,
  sound,hand,draw,resize,dispose,photo:photographPart,clearFloor,
  art(id){
   if(id==='legacy-wheels')return toolArt('wheel');
   if(id==='ordinary-cargo')return servicePhoto('crate');
   if(['engine-back','remove-deck','leave-arch'].includes(id))return menuArt.undo;
   if(id==='roof-done')return menuArt.check;
   if(id==='raise'||id==='lower')return servicePhoto('lift')+icon('<path d="M55 56V14H39L69 1L98 14H83V56Z" transform="'+(id==='lower'?'translate(0 90) scale(1 -1)':'translate(0 4)')+'" fill="#ffae25" stroke="#674319" stroke-width="3"/>');
  },
  lights:serviceLights,commit:commitPajero,serviced:checkMission,restore:restorePajero,
  leave:leavePajero,busy:value=>{working=value;refreshLabNav();},
  current:()=>gen===token,refreshCargo:refreshServiceCargo,cargoParts:()=>cargoScene?.children.slice()||[],
  suppressExtra:(id,hidden)=>{const o=accessoryObjects[id];if(o)o.visible=!hidden;},
  async rearAccess(open){
   const id=towTypes.find(x=>accessoryObjects[x]),o=accessoryObjects[id];
   if(!o||!!o.userData.parked===open)return;
   const distance=equipment[id]?trailerTravel(id):Math.max(1.70,currentSpareProfile().diameter+.75);
   const from=open?0:distance,to=open?distance:0;
   const angles=o.children.filter(c=>c.name===TOW_ROAD_WHEEL).map(c=>c.rotation.x);
   await this.anim(800,p=>{
    const d=from+(to-from)*p;
    placeTrailer(id,d,.07*d/distance);rollTrailer(o,from-d,angles);
   });
   o.userData.parked=open;o.userData.parkOffset=to;
  },
  ride:()=>rideHeight,lift:()=>lift,
  axleY(k,type,patch={}){
   const r=tyreRadius(type),other=wheelMeta[k==='front'?'rear':'front'][0].currentR;
   return r-pajeroRide(r,other,{...state.service,...patch});
  },
  async adjustLift(height){
   const from=lift;
   await this.anim(440+Math.abs(from-height)*350,p=>{
    lift=from+(height-from)*p;applyLift(lift);updateJack(lift);
   });
  },
  async raise(){
   if(lift)return;
   if(!ensureServiceLift())throw new Error('No chassis contacts');
   this.sound('start');
   if(serviceLift.units){liftSwing=1;updateJack(0);}
   else await this.anim(530,p=>{liftSwing=p;updateJack(0);});
   await this.anim(320,p=>{liftContact=p;updateJack(0);});
   await this.adjustLift(Math.max(.56,Math.min(.86,carBox.getSize(new THREE.Vector3()).y*.44)));
   this.sound('done');
  },
  async lower(){
   if(!serviceLift)return;
   await this.adjustLift(0);
   await this.anim(320,p=>{liftContact=1-p;updateJack(0);});
   if(!serviceLift.units)await this.anim(460,p=>{liftSwing=1-p;updateJack(0);});
   serviceLift.dispose();serviceLift=null;liftSwing=0;
  }
 });
}
async function enterPajero(name,option={}){
 if(!pajero||pajero.active||working||loading||galleryPreview)return;
 if(mode!=='home'&&mode!=='extra')await changeMode('home');
 if(openPanel)await closePanel();
 if(lights)setLightsOff();
 const tow=accessoryObjects[towTypes.find(t=>accessoryObjects[t])];
 if(tow?.userData.deployed){working=true;await stowEquipment(tow);working=false;}
 if(name==='wheel'&&tow&&!tow.userData.parked){
  working=true;await parkRearTow(true);working=false;
 }
 clearShelf?.();clearShelf=null;clearCanvasGesture();hand(null);
 mode='pajero';modeGeneration++;step=0;directService=false;
 dashboard('service');sceneEl.dataset.mode=mode;
 await pajero.enter(name,{side:Math.sign(camera.position.x)||1,...option});
}
async function leavePajero(next){
 if(!pajero?.active)return;
 pajero.exit();working=false;mode='home';modeGeneration++;
 renderUI();resize();sound();
 if(next==='legacy')return changeMode('wheel');
 if(next==='cargo')return usePanel('tail');
 if(next==='error')announce('Не удалось открыть деталь. Попробуйте ещё раз.');
 await setView('home',true);
}
async function loadCar(n,savedState=null,skipPersist=false){
 if(isRetired(n)){if(!galleryPreview)await showRetired(savedState||makeState(n));return;}
 openPanel=null;directService=false;
 if(isLocal(n)&&!localModels.has(n)){
  pendingLocalState=savedState?clean(savedState):(pendingLocalState||makeState(n));persist();
  localNotice=localReadError?'Локальное хранилище не ответило. Сохранённые настройки не удалены. Повторите проверку.':'Файл этой личной машины не найден в хранилище этого браузера. Сохранённые настройки остаются.';
  await openSheet('settings');return;
 }
 if(isLocal(n)&&!savedState&&pendingLocalState?.name===n)savedState=clean(pendingLocalState);
if(!renderer){
 $('#fallback').innerHTML=pic(n);
 $('#fallback').append('Для игры нужен браузер с поддержкой WebGL.');
 return;
}pajero?.destroy();pajero=null;workCargo?.dispose();workCargo=null;clearServiceGear();bedRig?.clear();bedRig=null;if(cargoScene){freeServiceObject(cargoScene);cargoScene=null;}rearSeat=null;serviceRig=null;serviceContacts=null;let token=++gen;loading=true;
 resetEdits();
 clearShelf?.();clearShelf=null;
 $('#tabs').replaceChildren();tray.hidden=true;$('#sceneAction').hidden=true;
 $('#game').classList.add('workbench-empty');
 $('#fallback').hidden=true;
 dashboard('home');
 refreshLabNav();$('#loading').hidden=false;clearStickers();stickerPick=null;working=false;animated=[];activeSpin=false;tractorDriving=false;lastSpinFrame=0;modeGeneration++;step=0;axle=null;jackWheel=null;wheelFocus=0;doorRemoved=false;doorStage=0;lift=0;rideHeight=0;mode='home';rearTowFocus=false;gearFrame=null;extraArea='front';workController=null;workFrame=null;sleeperRig=null;sleeperOpen=false;sleeperFocus=false;clearCanvasGesture();sprayPainter.clear();cameraMove++;viewAngle=sceneEl.clientWidth<sceneEl.clientHeight?1.00:.45;viewElevation=sceneEl.clientWidth<sceneEl.clientHeight?.23:.22;viewZoom=1;paintPick=null;paintProgress=0;paintActive=false;if(detached)detached.removeFromParent();detached=null;lights=false;sceneEl.classList.remove('headlights-on');lampMeshes=[];lampMaterials=[];oldPanel=null;doorStand=null;state=clean(savedState||((state.name===n)?state:makeState(n)));delete state.thumbnail;delete state._cloudId;delete state._cloudCreated;state.name=n;
 if(n===PUBLIC_PAJERO){
  if(state.service.sleeper&&!hasSleeper())state.extra.push('sleeper');
  delete state.service.sleeper;
  if(hasSleeper()){delete state.service.cargoL;delete state.service.cargoR;}
 }
 loaded='';removeStand();closeExcavatorDemo(true);if(car){car.traverse(o=>{if(o.isMesh)for(let m of Array.isArray(o.material)?o.material:[o.material])if(m.emissiveMap&&Array.from(lampTextureCache.values()).includes(m.emissiveMap))m.emissiveMap=null;});root.remove(car);dispose(car)}if(jack){root.remove(jack);dispose(jack);jack=null}if(hub){hub.removeFromParent();hub=null}for(let o of [...root.children])root.remove(o);let asset,backhoe=null;try{asset=isLocal(n)?await loader.parseAsync(await localModels.get(n).blob.arrayBuffer(),''):await loader.loadAsync('assets/models/'+n+'.glb'+(n===PUBLIC_PAJERO?'?v=37':n==='uaz-390995-combi-original'?'?v=34-uaz-cabin':n==='pajero-iv-2011-original'?'?v=24':n==='atlas-planet-lab'?'?v=53-natural':(['fleet-tractor','tracked-excavator'].includes(n)?'?v=9.1':'')));if(n==='loader-tractor'&&!tractorBackhoeTemplate){try{backhoe=await loader.loadAsync('assets/models/tractor-backhoe.glb')}catch(e){console.warn('backhoe loading',e)}}}catch(e){if(token===gen){loading=false;refreshLabNav();$('#loading').hidden=true;$('#fallback').hidden=false;$('#fallback').innerHTML=pic(n);
 $('#fallback').append(button('Попробовать ещё раз','Попробовать ещё раз',()=>loadCar(n,savedState,skipPersist),'retry'));
 $('#library').disabled=false;console.error(e);}return}
 if(token!==gen){dispose(asset.scene);if(backhoe)dispose(backhoe.scene);return}if(backhoe)tractorBackhoeTemplate=backhoe;tractorClips=asset.animations||[];tractorLiveFrame=null;$('#fallback').hidden=true;car=asset.scene;root.add(car);if(n==='tracked-excavator'){try{excavatorController=prepareExcavator(THREE,car,asset.animations||[]);}catch(e){console.error('Excavator rig',e);excavatorController=null;}}carBox=new THREE.Box3().setFromObject(car);extractFusedVinish(THREE,car,n);addVinishLuggageTub(THREE,car,n);inspectModel();carveVinishWheelWells(THREE,car,n,wheelMeta,Math.max(...wheelChoices().map(t=>wheelFitRatio(t)),1));prepareVinishSuspension(THREE,car,n);const vinishBed=prepareVinishCargo(THREE,car,n,disposeBedPart);serviceRig=prepareService(THREE,car,newVehicles[n]?.suspensionKeys,n);serviceContacts=hasVettedPajeroFrame(n)?vettedPajeroFrameContacts(THREE,car,n):vinishLiftContacts(THREE,car,n)||liftContacts(THREE,car,carBox,wheelGroups,wheelMeta,n);applyServiceSpec();rearSeat=car.getObjectByName('Service_RearSeat');if(rearSeat)rearSeat.userData.cargoRest=rearSeat.quaternion.clone();refreshServiceCargo();bedRig=vinishBed||prepareBed(THREE,car,newVehicles[n]?.cargoBay);if(newVehicles[n])workController=prepareWorkVehicle(THREE,car,n,asset.animations||[]);if(workController&&state.service?.workLoad===garageWorkLoadKind(n)){try{await ensureWorkCargo(true);}catch(e){console.warn('work cargo restore',e)}}if(n===PUBLIC_PAJERO&&rearSeat){sleeperRig={fold:p=>rearSeat.rotation.x=Math.PI*.5*p,door:p=>serviceRig.pose('tail',p),doorAmount:()=>serviceRig.amount('tail')};}else if(n===LOCAL_MODEL){try{sleeperRig=preparePajeroSleeper(THREE,car);}catch(e){console.warn('sleeper cabin',e);}}
 if(newVehicles[n]?.pajeroWorkshop&&serviceRig?.hasBay&&rearSeat&&serviceContacts&&wheelMeta.front.length===2&&wheelMeta.rear.length===2){
  try{
   const adapter=await createPajero(token);
   if(token!==gen){adapter?.destroy();return;}
   pajero=adapter;
   paintSurface.push(...pajero.base.paintSplits);refreshStickerSurfaces();
  }catch(error){
   if(token!==gen)return;
   console.error('Pajero assembly',error);loading=false;$('#loading').hidden=true;
   const fallback=$('#fallback');fallback.hidden=false;fallback.replaceChildren(button('Повторить загрузку','Повторить загрузку',()=>loadCar(n,savedState,skipPersist),'retry'));$('#library').disabled=false;
   return;
  }
 }
 makeCarShadows();await setupPaint(token);if(token!==gen)return;paintFrom=null;if(state.color)paintTo(state.color,1);for(const k of ['front','rear'])if(state.wheels[k]!=='original'){if(newVehicles[n]?.wheel===false)state.wheels[k]='original';else replaceWheel(k,state.wheels[k]);}if(door){state.door=normalizeDoorId(state.door);if(!doorChoices(state.name,door).includes(state.door))state.door='original';doorStyle(state.door);}updateRideHeight(wheelRideTarget());refreshExtras();refreshBedCargo();rebuildSpray();rebuildStickers();loaded=n;loading=false;$('#loading').hidden=true;if(pendingLocalState?.name===n)pendingLocalState=null;if(!skipPersist)persist();renderUI();resize();if(isLocal(n)&&!localModels.get(n).thumbnail){const r=localModels.get(n);r.thumbnail=snapshotCar();if(r.thumbnail){saveLocalModel(n,r.blob,r.thumbnail).catch(console.warn);}}checkMission();}
let noticeTimer;
function announce(t){
 $('#announce').textContent=t;
 const notice=$('#feedback');
 clearTimeout(noticeTimer);
 notice.hidden=true;
 if (!t || !/^(Не удалось|Машина в гараже|Копия сохранена)/.test(t)) return;
 const failed=t.startsWith('Не удалось');
 notice.classList.toggle('failed',failed);
 notice.innerHTML=failed?menuArt.close:menuArt.check;
 notice.append(t);
 notice.hidden=false;
 noticeTimer=setTimeout(()=>notice.hidden=true,failed?3300:1700);
}
function project(v){let r=sceneEl.getBoundingClientRect(),p=v.clone().project(camera);return {x:(p.x+1)*r.width/2,y:(1-p.y)*r.height/2};}
let nextWheelCue=0;
function hand(v){const h=$('#hand');if(!v){h.hidden=true;h.classList.remove('one-tap');return}let p=project(v);h.style.left=(p.x+8)+'px';h.style.top=(p.y+10)+'px';h.hidden=false;}
function showHandOnce(key,v){if(hints[key]||!v)return;hints[key]=true;persist();hand(v);$('#hand').classList.add('one-tap');let token=++nextWheelCue;setTimeout(()=>{if(token===nextWheelCue)hand(null)},1300);}
function showNextWheelCue(){if(hints.wheelTap)return;const token=++nextWheelCue,modeToken=modeGeneration;setTimeout(()=>{if(token!==nextWheelCue||modeToken!==modeGeneration||mode!=='wheel'||step!==1||working||!car)return;let p=wheelPoint('front')||wheelPoint('rear');if(!p)return;showHandOnce('wheelTap',p);},900);}
function wheelPoint(k){let metas=wheelMeta[k]||[];if(!metas.length)return null;let m=metas.reduce((a,b)=>(a.pos.x-b.pos.x)*Math.cos(viewAngle)<0?a:b);return car.localToWorld(wheelCenter(m))}
function closestAxle(x,y){let res=null,d=Infinity;for(let k of ['front','rear']){let list=newVehicles[state.name]?(wheelMeta[k]||[]):[];if(list.length){for(const m of list){let p=car.localToWorld(wheelCenter(m)),s=project(p),radius=m.currentR||m.r,upper=project(p.clone().add(new THREE.Vector3(0,radius,0))),pad=Math.max(30,Math.min(64,Math.hypot(upper.x-s.x,upper.y-s.y)+16)),dst=Math.hypot(s.x-x,s.y-y);if(dst<=pad&&dst<d){d=dst;res=k}}}else{let p=wheelPoint(k);if(!p)continue;let s=project(p),radius=wheelMeta[k]?.[0]?.currentR||wheelMeta[k]?.[0]?.r||.25,upper=project(p.clone().add(new THREE.Vector3(0,radius,0)));let pad=Math.max(30,Math.min(64,Math.hypot(upper.x-s.x,upper.y-s.y)+16));let dst=Math.hypot(s.x-x,s.y-y);if(dst<=pad&&dst<d){d=dst;res=k}}}return res}
function hydraulicJack(){
 let g=new THREE.Group(),yellow=0xe5a526,black=0x303639,silver=0x939a9c;
 for(let side of [-1,1]){let rail=beveledBlock(.90,.14,.075,yellow,.018,.28,.40);rail.position.set(-.34,.12,side*.20);g.add(rail);for(let x of [-.70,.03]){let wh=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.065,24),material(black,.1,.76));wh.rotation.x=Math.PI/2;wh.position.set(x,.086,side*.245);g.add(wh);let cap=cyl(.031,.031,.072,silver,16);cap.rotation.x=Math.PI/2;cap.position.copy(wh.position);g.add(cap);}}
 let base=beveledBlock(.68,.075,.36,black,.014,.28,.51);base.position.set(-.40,.11,0);g.add(base);
 let arm=beveledBlock(.13,1,.28,yellow,.021,.36,.33);g.add(arm);
 let saddle=new THREE.Mesh(new THREE.CylinderGeometry(.155,.135,.052,32),material(black,.2,.65));g.add(saddle);
 let joint=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.37,24),material(silver,.75,.33));joint.rotation.x=Math.PI/2;joint.position.set(-.53,.21,0);g.add(joint);
 let piston=new THREE.Mesh(new THREE.CylinderGeometry(.048,.048,1,18),material(silver,.83,.26));g.add(piston);
 let handle=tube([-.68,.22,.02],[-1.02,.68,.02],.032,black);g.add(handle,tube([-1.02,.68,-.08],[-1.02,.68,.12],.052,black));
 g.userData.hydraulic={arm,saddle,piston};return g;
}
function poseHydraulic(g,top){
 let {arm,saddle,piston}=g.userData.hydraulic,a=new THREE.Vector3(-.54,.21,0),b=new THREE.Vector3(.08,top-.045,0),d=b.clone().sub(a);arm.position.copy(a).lerp(b,.5);arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());arm.scale.y=d.length()+.045;saddle.position.set(.08,top-.018,0);
 let p=new THREE.Vector3(-.65,.13,0),q=a.clone().lerp(b,.59),v=q.clone().sub(p);piston.position.copy(p).lerp(q,.5);piston.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize());piston.scale.y=v.length();
}
function makeJack(){
 if(jack){jack.removeFromParent();dispose(jack);jack=null;}
 const plan=chassisJackPlan(THREE,car,carBox,wheelGroups,wheelMeta,serviceContacts,state.name);
 if(!plan){announce('Не удалось подобрать опоры для подъема');return;}
 const rig=makeChassisJacks(THREE,plan);jack=rig.group;jack.userData.rig=rig;jack.userData.contact=0;
 root.add(jack);updateJack(0);draw();
}
function updateJack(h){if(jack)jack.userData.rig.pose(1,h,rideHeight,jack.userData.contact);if(serviceLift)serviceLift.pose(liftSwing,h,rideHeight,liftContact);}
async function descendPortableJack(duration){
 const h=lift;await anim(duration,p=>{lift=h*(1-p);applyLift(lift);updateJack(lift)});
 if(jack){await anim(260,p=>{jack.userData.contact=1-p;updateJack(0)});}
}
function applyLift(h){
 const total=rideHeight+h;car.position.y=total;
 const t=towTypes.find(x=>accessoryObjects[x]),o=t&&accessoryObjects[t];
 if(o)placeTrailer(t,o.userData.parkOffset||0,o.userData.parked?.07:0);
}
// v18 service integration: the new lift and all named model operations are isolated.
function cargoPart(type){const profile=currentSpareProfile(),w=type==='dualspare'?makeMatchingSpare(profile):null,o=cargoObject(THREE,bedRig?.medical&&type!=='dualspare'?(type==='crate'?'medical-white':'medical-orange'):type,w,profile.r,profile.actualWidth);if(w)dispose(w);if(bedRig?.loadScale&&type!=='dualspare'){if(Array.isArray(bedRig.loadScale))o.scale.fromArray(bedRig.loadScale);else o.scale.setScalar(bedRig.loadScale);}return o;}
function refreshBedCargo(){if(!bedRig)return;bedRig.clear();for(const k of ['cargoL','cargoR','cargoRack']){const t=state.service?.[k];if(!t||!bedRig.slots[k])continue;const o=cargoPart(t);o.position.copy(bedRig.slots[k]);o.userData.bedCargoSlot=k;car.add(o);bedRig.objects[k]=o;}}
function bedHitSlot(hit){let o=hit?.object;while(o&&o!==car){if(o.userData.bedCargoSlot)return o.userData.bedCargoSlot;o=o.parent;}return null;}
function bedDropSlot(x,y){if(!bedRig||!serviceRig?.amount('tail'))return null;const hit=carHitAt(x,y);if(!hit)return null;return bedHitSlot(hit)||bedRig.slotAt(car.worldToLocal(hit.point.clone()));}
async function setBedCargo(type,slot=null,ctx=null){
 if(working||!bedRig||!serviceRig?.amount('tail')||lift)return;
 const rack=type==='dualspare';
 if(rack&&bedRig.van)return;
 if(rack)slot='cargoRack';
 else if(!slot)slot=!state.service.cargoL?'cargoL':!state.service.cargoR?'cargoR':null;
 if(!slot||!bedRig.slots[slot]||(type!==null&&!rack&&slot==='cargoRack'))return;
 ctx=ctx||cartContext(type);
 const localToolQ=(o,rest=false)=>{
  const q=rest?o.parent.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().fromArray(o.userData.restQuaternion)):o.getWorldQuaternion(new THREE.Quaternion());
  return car.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q);
 };
 const pathTo=(key,start)=>bedRig.vinishRoute?(start?vinishCargoCartRoute(THREE,bedRig,key,start):bedRig.route(key)):bedCargoRoute(THREE,car,bedRig,key,start);
 const moveCargo=async(o,path,turnAt=-1,orientation=null)=>{
  const q0=o.quaternion.clone(),points=[{p:o.position.clone(),q:q0}];
  for(let i=0;i<path.length;i++)points.push({p:path[i],q:i>=turnAt&&turnAt>=0&&orientation?orientation:q0});
  // The car-local doorway/luggage lanes are physical. Only blend unconfined
  // corners beyond the actual bumper or to the side of the outer body.
  const free=(p,i)=>i!==turnAt+1&&(p.z<carBox.min.z-.52||p.z>carBox.max.z+.52||p.x<carBox.min.x-.52||p.x>carBox.max.x+.52);
  await serviceCarryWaypoints(THREE,{points,anim,round:free,radius:.16,speed:410,pose:(p,q)=>{o.position.copy(p);o.quaternion.copy(q);}});
 };
 const remove=async key=>{
  const o=bedRig.objects[key];if(!o)return;
  const tool=serviceCart?.tools.get(state.service[key]),point=serviceCart?.point(state.service[key],true);
  const route=pathTo(key,point?car.worldToLocal(point):null).slice().reverse();
  if(tool)tool.visible=false;
  await moveCargo(o,route,Math.max(0,route.length-3),tool?localToolQ(tool,true):null);
  disposeBedPart(o);
  if(tool)tool.visible=true;
  delete bedRig.objects[key];delete state.service[key];
 };
 serviceBusy(true);
 try{
  sound('start');
  if(type===null)await remove(slot);
  else if(rack&&state.service.cargoRack)await remove('cargoRack');
  else{
   if(rack){await remove('cargoL');await remove('cargoR');}
   else if(state.service.cargoRack)await remove('cargoRack');
   if(bedRig.objects[slot])await remove(slot);
   const o=cargoPart(type),tool=ctx?.tool;
   const start=ctx?.from?car.worldToLocal(ctx.from.clone()):null;
   const dropped=start&&ctx.rest&&ctx.from.distanceTo(ctx.rest)>.06;
   const route=pathTo(slot,dropped?null:start);
   let turnAt=start?2:-1;
   if(dropped){
    // A valid release already carries the case away from the trolley.
    const nearest=route.reduce((best,p,i)=>i<route.length-1&&p.distanceToSquared(start)<route[best].distanceToSquared(start)?i:best,0);
    route.splice(0,nearest);
    turnAt=0;
   }
   o.position.copy(start||route[0]);
   if(tool){o.quaternion.copy(localToolQ(tool));tool.visible=false;}
   o.userData.bedCargoSlot=slot;
   car.add(o);
   await moveCargo(o,route,turnAt,new THREE.Quaternion());
   bedRig.objects[slot]=o;state.service[slot]=type;
  }
  persist();sound('done');
 }finally{restoreServiceTool(ctx);serviceBusy(false);draw();}
}
const bedPhotoCache=new Map();
function bedPhoto(type){const key=type+state.name+(type==='dualspare'?currentSpareProfile().signature:'');if(bedPhotoCache.has(key))return bedPhotoCache.get(key);let o=cargoPart(type),p=icons.tools;try{p='<img alt="" draggable="false" src="'+photographPart(o,-.45,true,.32)+'">';}finally{disposeBedPart(o)}bedPhotoCache.set(key,p);return p;}
function canServiceLift(){return !!serviceContacts&&!towTypes.some(t=>accessoryObjects[t]&&!accessoryObjects[t].userData.parked);}
function clearServiceGear(){clearCart();uazCabSide=null;uazServiceFocus=null;servicePartFocus=false;if(liftWheel){if(detached){freeServiceObject(detached);detached=null;}liftWheel=null;}if(serviceHiddenWheel){serviceHiddenWheel.visible=true;serviceHiddenWheel=null;}serviceRig?.restore();serviceBay=false;serviceAxle=null;serviceFrame=null;if(serviceLift){serviceLift.dispose();serviceLift=null;}liftSwing=0;liftContact=0;}
function clearCart(){strutSelected=false;suspensionToolKind=null;if(serviceCart){serviceCart.dispose();serviceCart=null;}}
async function stowCart(){
 if(!serviceCart)return;
 if(serviceCart.kind==='wheel-service'){
  const c=serviceCart, from=c.group.position.z, distance=c.direction*exitDistance(c.group,c.direction,camera);
  c.beginRoll?.();await anim(480,p=>{c.group.position.z=from+p*distance;c.roll(p*distance)});
  if(serviceCart===c)clearCart();
  return;
 }
 const c=serviceCart,from=c.group.position.clone();
 const approach=c.approach||new THREE.Vector3(0,0,1.6);
 c.roll();await anim(470,p=>{c.group.position.copy(from).addScaledVector(approach,p);c.roll((1-p)*approach.length())});
 if(serviceCart===c)clearCart();
}
async function showCart(kind){if(serviceCart?.kind===kind)return;await stowCart();const cab=kind==='bay'&&serviceRig?.cabInside&&uazCabSide;let keys=kind==='bay'?(cab?uazCabParts(serviceRig,uazCabSide):['battery',...Object.keys(serviceLiquid)].filter(k=>serviceRig?.parts[k])):kind==='suspension'?[...new Set(serviceRig?.suspension.map(d=>d.kind||'strut'))]:kind==='bed'?(bedRig?.van?['crate','gear']:['crate','gear','dualspare']):pajero||state.name==='tundra-6x6'?['crate','bag','mat']:['crate','bag','mat','sleeper'];if(!keys?.length)return;const c=makeServiceCart(THREE,kind,keys,kind==='bed'?cargoPart:null,{compactBay:!!cab,fluidScale:k=>bayFluidScale(state.name,k),cargoScale:newVehicles[state.name]?.serviceCargo?.scale});serviceCart=c;if(cab){const pose=uazCartPose(THREE,uazCabSide);c.group.rotation.y=pose.rotation;root.add(c.group);const to=pose.position,from=to.clone().add(pose.approach);c.approach=from.clone().sub(to);c.group.position.copy(from);c.roll(0);await anim(620,p=>{c.group.position.copy(from.clone().lerp(to,p));c.roll(p*1.45)});draw();return;}if(kind==='bed'&&(bedRig?.sideAccess||bedRig?.medical)){const pose=bedRig.medical?vinishMedicalCargoCartPose(THREE,bedRig,carBox):vinishSideCargoCartPose(THREE,bedRig,carBox);c.group.rotation.y=pose.rotation;root.add(c.group);const to=pose.position,from=to.clone().add(pose.approach);c.group.position.copy(to);c.group.visible=false;await smoothServiceRefit();c.approach=from.clone().sub(to);c.group.position.copy(from);c.group.visible=true;c.roll(0);await anim(620,p=>{c.group.position.copy(from.clone().lerp(to,p));c.roll(p*pose.approach.length())});draw();return;}if(kind==='bay'&&bayLayout(state.name)?.side){
 const pose=baySideCartPose(THREE,car,serviceRig,c.group,bayLayout(state.name).side);root.add(c.group);const to=pose.position,from=to.clone().add(pose.approach);c.approach=pose.approach;c.group.position.copy(to);c.group.visible=false;await smoothServiceRefit();c.group.position.copy(from);c.group.visible=true;c.roll(0);await anim(620,p=>{c.group.position.lerpVectors(from,to,p);c.roll();});draw();return;
 }const frontHood=kind==='bay'&&newVehicles[state.name]?.frontHingedHood;if(frontHood)c.group.rotation.y=Math.PI/2;root.add(c.group);const b=carBox.clone().translate(new THREE.Vector3(0,car.position.y,0)),x=kind==='bay'?-.08:kind==='bed'&&bedRig?.sideAccess&&bedRig.sideSign<0?b.min.x-.85:kind==='cargo'||kind==='bed'?b.max.x+.85:b.min.x-.85,z=kind==='bay'?(frontHood?b.max.z-new THREE.Box3().setFromObject(c.group).min.z+.16:b.max.z+.68):kind==='bed'&&bedRig&&serviceRig?.parts.tail2?bedTransferZ(THREE,car,bedRig)-.36:kind==='cargo'||kind==='bed'?b.min.z-.20:b.getCenter(new THREE.Vector3()).z-.90;const frontCargo=kind==='bed'&&bedRig?.frontAccess,sideCargo=kind==='bed'&&bedRig?.sideAccess,to=new THREE.Vector3(x,0,sideCargo?bedRig.cartZ:frontCargo?b.max.z+.20:z),from=to.clone().add(new THREE.Vector3(0,0,frontCargo?1.6:kind==='cargo'||kind==='bed'?-1.6:1.6));c.group.position.copy(to);c.group.visible=false;await smoothServiceRefit();c.approach=from.clone().sub(to);c.group.position.copy(from);c.group.visible=true;c.roll(0);await anim(620,p=>{c.group.position.copy(from.clone().lerp(to,p));c.roll(p*1.6)});draw();}
async function alignStrutCart(side,z){
 const c=serviceCart;if(c?.kind!=='suspension')return;
 const from=c.group.position.clone(),to=from.clone(),body=carBox.clone();
 // The supporting equipment and widest tyre define the clear aisle, not
 // a nominal arbitrary .85m offset. Work around its front outside edge.
 if(serviceLift)body.union(new THREE.Box3().setFromObject(serviceLift.group));
 const localFootprint=new THREE.Box3().setFromObject(c.group).translate(from.clone().negate());
 const sideX=side<0?body.min.x-localFootprint.max.x-.18:body.max.x-localFootprint.min.x+.18;
 to.x=sideX;if(Number.isFinite(z))to.z=z+.25;
 if(from.distanceTo(to)<.06)return;
 const edge=body.max.z-localFootprint.min.z+.38;
 const a=from.clone().setZ(edge),d=to.clone().setZ(edge);
 const oldSide=Math.sign(from.x-body.getCenter(new THREE.Vector3()).x)||side;
 const outerOld=from.clone().setX(oldSide<0?body.min.x-localFootprint.max.x-.18:body.max.x-localFootprint.min.x+.18);
 a.x=outerOld.x;
 const points=oldSide===side?[from,outerOld,to]:[from,outerOld,a,d,to];
 c.roll(0);
 await carryService(THREE,{points,anim,radius:.16,round:(pt)=>pt.z>body.max.z-localFootprint.min.z+.31,speed:350,min:270,max:2000,pose:(p)=>{c.group.position.copy(p);c.roll();}});
}
// Tool context captures actual released location; no reset before a valid action.
function cartContext(k){if(k==='wheel:return'&&detached)return{tool:detached,detached:true,from:detached.getWorldPosition(new THREE.Vector3()),rest:detached.parent.localToWorld(new THREE.Vector3(...detached.userData.restPosition))};const tool=serviceCart?.tools.get(k);return tool?{tool,from:tool.getWorldPosition(new THREE.Vector3()),rest:serviceCart.point(k,true)}:null;}
function restoreServiceTool(ctx){if(!ctx?.tool)return;const t=ctx.tool;if(ctx.detached){if(detached!==t)return;}else if(t.parent!==serviceCart?.group&&serviceCart?.group)serviceCart.group.add(t);t.position.fromArray(t.userData.restPosition);t.quaternion.fromArray(t.userData.restQuaternion);Array.isArray(t.userData.restScale)?t.scale.fromArray(t.userData.restScale):t.scale.setScalar(t.userData.restScale||1);t.visible=true;}
function serviceBusy(on){working=on;refreshLabNav();for(const btn of document.querySelectorAll('#tabs button,#tray button,#sceneAction button')){if(on){if(!btn.hasAttribute('data-service-was-disabled'))btn.dataset.serviceWasDisabled=String(btn.disabled);btn.disabled=true;}else if(btn.hasAttribute('data-service-was-disabled')){btn.disabled=btn.dataset.serviceWasDisabled==='true';delete btn.dataset.serviceWasDisabled;}}}
// The Garage bench and platform already have a saved accessory ID. Both the
// rear shelf and the service cart operate on that same assembly.
function hasSleeper(){return state.name===PUBLIC_PAJERO?state.extra.includes('sleeper'):!!state.service.sleeper;}
function cargoPosition(slot){
 const side=slot==='cargoL'?-1:1,fit=newVehicles[state.name]?.serviceCargo;
 return fit?new THREE.Vector3(side*fit.x,fit.y,fit.z):new THREE.Vector3(side*.35,.767,-1.80);
}
function serviceCargoProp(kind){
 const g=cargoProp(THREE,kind);
 g.scale.setScalar(newVehicles[state.name]?.serviceCargo?.scale??1);
 return g;
}
function servicePlatform(){
 const platform=makeSleeperPlatform(THREE),offset=newVehicles[state.name]?.serviceCargo?.platformOffset;
 if(!offset)return platform;
 const group=new THREE.Group();
 platform.position.fromArray(offset);
 group.add(platform);
 return group;
}
function refreshServiceCargo(){
 if(cargoScene){freeServiceObject(cargoScene);cargoScene=null;}
 if(!rearSeat||!hasExpeditionCabin(state.name))return;
 if(state.name===PUBLIC_PAJERO&&hasSleeper())return;
 const sleeve=state.service.sleeper==='platform';
 rearSeat.quaternion.copy(rearSeat.userData.cargoRest).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),sleeve?85*Math.PI/180:0));
 cargoScene=new THREE.Group();car.add(cargoScene);
 if(sleeve){
  const g=servicePlatform();g.userData.cargoSlot='sleeper';cargoScene.add(g);
 }else for(const k of ['cargoL','cargoR'])if(state.service[k]){
  const g=serviceCargoProp(state.service[k]);g.position.copy(cargoPosition(k));g.userData.cargoSlot=k;cargoScene.add(g);
 }
}
function serviceCargoHit(hit){for(let p=hit?.object;p&&p!==car;p=p.parent)if(p.userData.cargoSlot)return p.userData.cargoSlot;return null;}
async function serviceCargo(k,slot,ctx=null){
 if(working||!rearSeat||!serviceRig?.amount('tail'))return;
 ctx=ctx||cartContext(k);serviceBusy(true);
 try{
  if(k==='sleeper'&&ctx?.tool){
   const sample=ctx.tool,start=sample.position.clone(),seat=new THREE.Vector3().fromArray(sample.userData.restPosition);
   if(start.distanceToSquared(seat)>.0001)await anim(260,p=>sample.position.lerpVectors(start,seat,p));
  }
  if(k==='sleeper'&&state.name===PUBLIC_PAJERO){
   await toggleCabinSleeper();
  }else if(k==='sleeper'){
   const installing=!state.service.sleeper,body=servicePlatform();
   root.add(body);body.position.copy(car.position);body.visible=false;
   const box=new THREE.Box3().setFromObject(body),base=body.position.clone();
   const outside=base.clone().add(new THREE.Vector3(0,.08,Math.min(-.20,carBox.min.z-box.max.z-.08)));
   const entry=base.clone().add(new THREE.Vector3(0,.08,0));
   const ground=outside.clone().add(new THREE.Vector3(0,.06-(box.min.y+.08),0));
   const slide=async(points)=>{
    // Lift outside and glide through the exact aperture; the platform cannot
    // swing inside the roof or rear opening. The initial outside bend is
    // shallow enough to retain the pre-established bumper clearance.
    await carryService(THREE,{points:[body.position.clone(),...points],anim,radius:.025,round:p=>p.distanceToSquared(outside)<1e-6,speed:450,max:2600,pose:p=>body.position.copy(p)});
   };
   try{
    if(installing){
     for(const slot of ['cargoL','cargoR'])if(state.service[slot])await unloadCargo(slot);
     const start=rearSeat.quaternion.clone(),end=rearSeat.userData.cargoRest.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),85*Math.PI/180));
     await anim(620,p=>rearSeat.quaternion.slerpQuaternions(start,end,p));
     body.position.copy(ground);body.visible=true;
     await slide([outside,entry,base]);state.service.sleeper='platform';
    }else{
     delete state.service.sleeper;
     if(cargoScene){freeServiceObject(cargoScene);cargoScene=null;}
     body.visible=true;await slide([entry,outside,ground]);body.visible=false;
     const start=rearSeat.quaternion.clone(),end=rearSeat.userData.cargoRest;
     await anim(560,p=>rearSeat.quaternion.slerpQuaternions(start,end,p));
    }
   }finally{freeServiceObject(body);}
   refreshServiceCargo();
  }else if(!hasSleeper()){
   slot=slot||(!state.service.cargoL?'cargoL':!state.service.cargoR?'cargoR':'cargoL');
   if(state.service[slot])await unloadCargo(slot);
   const next=serviceCargoProp(k),tool=ctx?.tool;
   const to=car.localToWorld(cargoPosition(slot));
   const from=ctx?.from||new THREE.Vector3(carBox.max.x+.8,.92,carBox.min.z-.6);
   const opening=to.clone().add(new THREE.Vector3(0,.15,0));
   opening.z=carBox.min.z+.10;
   if(tool)tool.visible=false;
   next.name='Service transfer '+k;root.add(next);
   try{
    await transferCabinCargo(THREE,{object:next,start:from,end:to,opening,outerZ:carBox.min.z-.48,loadedQuaternion:car.getWorldQuaternion(new THREE.Quaternion()),cartQuaternion:tool?.getWorldQuaternion(new THREE.Quaternion())||new THREE.Quaternion(),isLoading:true,anim});
   }finally{freeServiceObject(next);}
   state.service[slot]=k;refreshServiceCargo();
  }
  persist();sound('done');
 }finally{restoreServiceTool(ctx);serviceBusy(false);draw();}
}
async function unloadCargo(k){
 const kind=state.service[k];if(!kind)return;
 const old=cargoScene?.children.find(x=>x.userData.cargoSlot===k),prop=serviceCargoProp(kind);
 const start=old?.getWorldPosition(new THREE.Vector3())||car.localToWorld(cargoPosition(k));
 const tool=serviceCart?.tools.get(kind),released=tool&&tool.position.distanceTo(new THREE.Vector3().fromArray(tool.userData.restPosition))>.01;
 const cart=!released&&tool?serviceCart.point(kind,true):null;
 const end=cart||new THREE.Vector3(carBox.max.x+.48,.02,carBox.min.z-.63);
 const opening=start.clone().add(new THREE.Vector3(0,.15,0));opening.z=carBox.min.z+.10;
 if(old)old.visible=false;
 if(cart)tool.visible=false;
 prop.name='Service transfer '+kind;root.add(prop);
 try{
  const loadedQuaternion=old?.getWorldQuaternion(new THREE.Quaternion())||car.getWorldQuaternion(new THREE.Quaternion());
  await transferCabinCargo(THREE,{object:prop,start,end,opening,outerZ:carBox.min.z-.48,loadedQuaternion,cartQuaternion:cart?tool.getWorldQuaternion(new THREE.Quaternion()):loadedQuaternion,isLoading:false,anim});
  delete state.service[k];refreshServiceCargo();
 }finally{
  freeServiceObject(prop);if(cart)tool.visible=true;
  if(old?.parent)old.visible=true;
 }
}
async function removeCargoSlot(k){if(k==='sleeper'){serviceCargo('sleeper');return;}if(working||!state.service[k])return;serviceBusy(true);try{await unloadCargo(k);persist();sound('done');}finally{serviceBusy(false);draw();}}
function usesCompactServiceLift(){return !!serviceContacts&&(serviceContacts.frameVetted||serviceContacts.vinishHeavy||wheelMeta.front.length+wheelMeta.rear.length>4||['aero-cargo-lifter','niva-legend-2021-original','parcel-trike','solar-city-pod','formula-electric'].includes(state.name));}
function ensureServiceLift(){if(!canServiceLift())return false;if(serviceLift)return true;if(jack){jack.removeFromParent();dispose(jack);jack=null;}const wide=usesCompactServiceLift();
 if(wide){const plan=chassisJackPlan(THREE,car,carBox,wheelGroups,wheelMeta,serviceContacts,state.name);if(!plan)return false;serviceLift=makeChassisJacks(THREE,plan,{professional:true});}
 else serviceLift=makeServiceLift(THREE,serviceContacts,carBox);
 root.add(serviceLift.group);liftSwing=0;liftContact=0;updateJack(0);return true;}
async function raiseServiceLift(){if(pajero&&mode==='service')return enterPajero('wheel',{raise:true});if(working||lift||!ensureServiceLift())return;working=true;serviceBay=false;serviceAxle=null;hand(null);renderUI();await stowCart();if(serviceRig)for(const k of serviceRig.poses.keys())if(serviceRig.amount(k)>.001)await servicePose(k,false);await setView('serviceLift');sound('start');if(serviceLift.units){liftSwing=1;updateJack(0)}else await anim(620,p=>{liftSwing=p;updateJack(0);applyCamera()});await anim(320,p=>{liftContact=p;updateJack(0)});let target=Math.max(.56,Math.min(.86,carBox.getSize(new THREE.Vector3()).y*.44));await anim(900,p=>{lift=target*p;applyLift(lift);updateJack(lift);applyCamera()});if(mode==='wheel')step=1;else if(serviceRig?.canSuspend&&!physicalLiftService())await showCart('suspension');working=false;renderUI();sound('done');if(mode==='wheel')showNextWheelCue();}
async function lowerServiceLift(){if(!serviceLift||!lift)return;await stowCart();let h=lift;await anim(760,p=>{lift=h*(1-p);applyLift(lift);updateJack(lift);applyCamera()});lift=0;applyLift(0);await anim(320,p=>{liftContact=1-p;updateJack(0)});if(!serviceLift.units)await anim(460,p=>{liftSwing=1-p;updateJack(0);applyCamera()});liftSwing=liftContact=0;step=0;if(mode==='service'){serviceLift.dispose();serviceLift=null;await smoothServiceRefit(320);}}
async function servicePose(k,open){if(!serviceRig?.poses.has(k))return;const start=serviceRig.amount(k),end=open?1:0;// Compute the framing once. Changing the fitted bounds at the first
 // fraction of opening a hood or door must not jump the camera.
 serviceRig.pose(k,end);
 const refit=smoothServiceRefit(580);
 serviceRig.pose(k,start);
 await Promise.all([refit,anim(580,p=>serviceRig.pose(k,start+(end-start)*p))]);}
async function uazRefreshCart(){await stowCart();if(uazCabParts(serviceRig,uazCabSide).length)await showCart('bay');}
async function uazCloseAccess(){await stowCart();for(const k of ['hood','seat'])if(serviceRig.amount(k))await servicePose(k,false);serviceBay=false;if(uazCabSide&&serviceRig.amount(uazCabSide)){const old=uazCabSide;uazCabSide=null;await smoothServiceRefit(500);await servicePose(old,false);}uazCabSide=null;serviceAxle=null;}
async function uazDoor(k){if(working||lift||!serviceRig?.cabInside)return;working=true;renderUI();try{const wasOpen=uazCabSide===k&&serviceRig.amount(k);if(serviceLift){serviceLift.dispose();serviceLift=null;}await uazCloseAccess();if(wasOpen){await setView('home');return;}await stowCart();for(const [other,p] of serviceRig.poses)if(other!==k&&p.f>.001)await servicePose(other,false);await parkRearTow(false);serviceAxle=k;await setView(k==='fl'?'serviceRight':'serviceLeft');await servicePose(k,true);uazCabSide=k;await smoothServiceRefit(650);await uazRefreshCart();}finally{working=false;renderUI();sound('done');}}
async function uazToggleSeat(){if(working||lift||uazCabSide!=='fl'||!serviceRig?.parts.seat)return;working=true;renderUI();try{await stowCart();const opening=!serviceRig.amount('seat');if(opening&&serviceRig.amount('hood')){await servicePose('hood',false);serviceBay=false;}await servicePose('seat',opening);await uazRefreshCart();}finally{working=false;renderUI();sound('done');}}
async function uazToggleCover(){if(working||lift||uazCabSide!=='fl'||!serviceRig?.parts.hood)return;working=true;renderUI();try{await stowCart();let opening=!serviceRig.amount('hood');if(opening&&serviceRig.amount('seat'))await servicePose('seat',false);await servicePose('hood',opening);serviceBay=opening;await uazRefreshCart();}finally{working=false;renderUI();sound('done');}}
async function serviceToggleHood(){if(pajero)return enterPajero('engine');if(serviceRig?.cabInside)return uazToggleCover();if(working||!serviceRig?.hasHood)return;if(lift)return;if(serviceLift){serviceLift.dispose();serviceLift=null;}working=true;renderUI();await setView(bayLayout(state.name)?.side===-1?'serviceBayNear':bayLayout(state.name)?.side===1?'serviceBayFar':'serviceBay');let opening=!serviceRig.amount('hood');serviceBay=opening;if(!opening)await stowCart();await servicePose('hood',opening);if(opening)await showCart('bay');else{serviceBay=false;await setView('home')}working=false;renderUI();sound('done');}
async function serviceOpenBay(k){if(serviceRig?.cabInside)return uazCabParts(serviceRig,uazCabSide).includes(k);if(lift)return false;if(serviceBay&&serviceRig?.amount('hood')&&serviceCart?.kind==='bay')return true;if(serviceLift){serviceLift.dispose();serviceLift=null;}if(!serviceRig?.hasBay)return false;serviceBay=true;await setView(bayLayout(state.name)?.side===-1?'serviceBayNear':bayLayout(state.name)?.side===1?'serviceBayFar':'serviceBay');if(!serviceRig.amount('hood'))await servicePose('hood',true);if(serviceCart?.kind!=='bay')await showCart('bay');return true;}
async function serviceToggleDoor(k){if(pajero&&k==='tail'&&!directService&&!serviceRig.amount('tail'))return enterPajero('cabin');if(serviceRig?.cabInside&&['fl','fr'].includes(k))return uazDoor(k);if(working||!serviceRig?.poses.has(k)||lift)return;if(serviceLift){serviceLift.dispose();serviceLift=null;}working=true;renderUI();if(serviceRig.cabInside&&uazCabSide)await uazCloseAccess();await stowCart();if(serviceRig.amount('hood'))await servicePose('hood',false);if(k==='tail'&&!bedRig?.frontAccess&&!bedRig?.sideAccess&&!serviceRig.amount(k)){await parkRearTow(true);if(car.getObjectByName('Vinish_Rear_Hinge'))await swingRearGate(true);}serviceBay=false;serviceAxle=k;
 if(k==='tail'&&!serviceRig.amount(k)){
  const gate=replaceableGate();
  if(gate&&door!==gate)selectDoorTarget(gate);
 }
 await setView(k==='tail'?(bedRig?(bedRig.view||(bedRig.van?'serviceCargo':'serviceBed')):rearSeat?'serviceCargo':'rear'):serviceRig.parts[k].getWorldPosition(new THREE.Vector3()).x>0?'serviceRight':'serviceLeft');await servicePose(k,!serviceRig.amount(k));if(k==='tail'&&!bedRig?.frontAccess&&!bedRig?.sideAccess&&!serviceRig.amount(k)){if(car.getObjectByName('Vinish_Rear_Hinge'))await swingRearGate(false);await parkRearTow(false);}if(k==='tail'&&serviceRig.amount(k)){if(bedRig)await showCart('bed');else if(rearSeat)await showCart('cargo');}if(!serviceRig.amount(k))serviceAxle=null;working=false;renderUI();sound('done');}
async function serviceBattery(ctx=null){
 if(working||!serviceRig?.parts.battery||lift||serviceRig.cabInside&&!uazCabParts(serviceRig,uazCabSide).includes('battery'))return;
 const established=(serviceRig.cabInside||serviceBay&&serviceRig.amount('hood'))&&serviceCart?.kind==='bay';
 serviceBusy(true);
 try{
  if(!await serviceOpenBay('battery'))return;
  sound('start');ctx=ctx||cartContext('battery');
  const colour=state.service.battery==='#526c7c'?'#dca944':'#526c7c',node=serviceRig.parts.battery,cart=serviceCart?.group;
  let discardAt=null,discardApproach=null;
  if(cart&&ctx?.tool){
   const [x]=ctx.tool.userData.restPosition;
   const rear=cart.worldToLocal(car.getWorldPosition(new THREE.Vector3())).z>0?-1:1;
   discardAt=cart.localToWorld(new THREE.Vector3(x,.266,0));
   discardApproach=cart.localToWorld(new THREE.Vector3(x,.266,rear*.57)).sub(discardAt);
  }
  if(ctx?.tool)ctx.tool.visible=false;
  await exchangeServicePart(THREE,{car,node,root,anim,finishColour:colour,replacementKey:'battery',showAt:ctx?.rest,incomingAt:ctx?.from,discardAt,discardApproach,discardParent:discardAt?cart:null,frontHingedHood:!!newVehicles[state.name]?.frontHingedHood,baySide:bayLayout(state.name)?.side||0,withdrawPath:serviceRig.cabInside?uazBatteryPath(THREE,node.getWorldPosition(new THREE.Vector3())):null});
  state.service.battery=colour;applyServiceSpec();persist();sound('done');
 }finally{
  restoreServiceTool(ctx);serviceBusy(false);
  if(!established)renderUI();else draw();
 }
}
async function serviceFill(k,ctx=null){if(working||lift||!serviceRig?.parts[k]||serviceRig.cabInside&&!uazCabParts(serviceRig,uazCabSide).includes(k))return;const established=(serviceRig.cabInside||serviceBay&&serviceRig.amount('hood'))&&serviceCart?.kind==='bay';serviceBusy(true);try{if(await serviceOpenBay(k)){sound('start');ctx=ctx||cartContext(k);if(serviceRig.cabInside){uazServiceFocus=k;await smoothServiceRefit(500);}await fillServiceLiquid(THREE,{cap:serviceRig.parts[k],kind:k,car,root,anim,tool:ctx?.tool,from:ctx?.from,returnTo:ctx?.rest,...(serviceRig.cabInside?uazPourOptions(THREE,uazCabSide,k):bayPourOptions(THREE,state.name,k,serviceRig.parts[k]))});sound('done');}}finally{restoreServiceTool(ctx);if(uazServiceFocus){uazServiceFocus=null;await smoothServiceRefit(500);}serviceBusy(false);if(!established)renderUI();else draw();}}
function serviceWheelFor(k){const list=wheelMeta[k[0]==='F'?'front':'rear']||[],groups=wheelGroups[k[0]==='F'?'front':'rear']||[],i=list.findIndex(m=>newVehicles[state.name]?.suspensionKeys?m.original.name==='Wheel_'+k:Math.sign(m.pos.x)===(k[1]==='L'?1:-1));return i>=0?groups[i]:null;}
async function serviceSuspension(k,ctx=null){
 if(working||!serviceRig?.canSuspend||!canServiceLift())return;
 const part=serviceRig.suspension.find(x=>x.key===k);if(!part)return;
 if(!lift){await raiseServiceLift();if(!lift)return;}
 const kind=part.kind||'strut';ctx=ctx||cartContext(kind);
 serviceBusy(true);
 let wheel=null,wheelHome=null;
 try{
  const partPos=part.node.getWorldPosition(new THREE.Vector3()),side=Math.sign(partPos.x)||-1;
  if(ctx?.tool&&ctx.from&&ctx.rest&&ctx.from.distanceToSquared(ctx.rest)>.0002)root.attach(ctx.tool);
  await alignStrutCart(side,partPos.z+(k[0]==='F'?-.85:.65));
  await setView(side>0?'serviceRight':'serviceLeft');
  serviceHiddenWheel=wheel=serviceWheelFor(k);
  wheelHome=wheel?.position.clone();
  const hub=wheel?.getWorldPosition(new THREE.Vector3());
  serviceFrame=new THREE.Box3(partPos.clone().add(new THREE.Vector3(-.72,-.70,-.58)),partPos.clone().add(new THREE.Vector3(.72,.80,.58)));
  let clear,park;
  const moveWheel=async(to)=>{
   const from=wheel.getWorldPosition(new THREE.Vector3());
   await anim(THREE.MathUtils.clamp(from.distanceTo(to)*550,260,650),p=>{
    wheel.position.copy(wheel.parent.worldToLocal(from.clone().lerp(to,p)));
   });
  };
  if(wheel){
   const bounds=new THREE.Box3().setFromObject(wheel);
   clear=hub.clone().add(new THREE.Vector3(side*.66,0,0));
   park=clear.clone().add(new THREE.Vector3(side*.18,.015-bounds.min.y,k[0]==='F'?.58:-.58));
   serviceFrame.expandByPoint(park.clone().add(new THREE.Vector3(side*.27,-.32,0)));
  }
  await smoothServiceRefit(500);
  if(wheel){await moveWheel(clear);await moveWheel(park);}
  const colour=state.service[k]==='#dba53e'?'#e06240':'#dba53e';
  sound('start');if(ctx?.tool)ctx.tool.visible=false;
  const cart=serviceCart?.group,rest=serviceCart?.point(kind,true),incoming=ctx?.tool?.getWorldPosition(new THREE.Vector3())||ctx?.from;
  const discardAt=cart?.localToWorld(new THREE.Vector3(side*.50,.016,-.74));
  const discardQuaternion=kind==='strut'?new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2).multiply(part.node.getWorldQuaternion(new THREE.Quaternion())):null;
  await exchangeServicePart(THREE,{car,node:part.node,root,anim,finishColour:colour,replacementKey:k,sideways:true,showAt:rest,incomingAt:incoming,discardAt,discardQuaternion});
  state.service[k]=colour;applyServiceSpec();draw();
  if(wheel){await moveWheel(clear);await moveWheel(hub);}
  persist();sound('done');
 }finally{
  if(wheel&&wheelHome){wheel.visible=true;wheel.position.copy(wheelHome);}
  serviceHiddenWheel=null;restoreServiceTool(ctx);
  ctx?.tool?.traverse(o=>{if(o.isMesh&&o.material.emissive)o.material.emissive.set(0);});
  serviceFrame=null;await smoothServiceRefit(420);serviceBusy(false);draw();
 }
}
async function finishService(){working=true;serviceBay=false;if(serviceRig?.cabInside&&uazCabSide)await uazCloseAccess();await stowCart();for(const [k,p] of serviceRig?.poses||[]){if(p.f>.001)await servicePose(k,false);}if(serviceLift&&lift)await lowerServiceLift();await parkRearTow(false);clearServiceGear();await smoothServiceRefit(320);working=false;draw();}
function serviceLocationIcon(key){
 if(key==='tail'&&bedRig?.frontAccess)key='hood';
 if(key==='tail'&&bedRig?.sideAccess&&isVinishHeavyLeaf(state.name)&&state.name!=='school-bus')return icon('<path d="M9 33H58V64H9ZM60 28H77L91 41V65H60Z" fill="#789894" stroke="#31555b" stroke-width="4"/><path d="M64 34H76L83 43H64Z" fill="#c6ddd7" stroke="#31555b" stroke-width="3"/><rect x="32" y="56" width="19" height="12" fill="#e7b650" stroke="#936a32" stroke-width="3"/><circle cx="18" cy="71" r="10" fill="#273438"/><circle cx="81" cy="71" r="10" fill="#273438"/>');
 if(key==='tail'&&bedRig?.sideAccess)return icon('<path d="M12 30Q12 23 20 23H78L90 39V72H10Z" fill="#789894" stroke="#31555b" stroke-width="4"/><path d="M18 29H74L83 41H18Z" fill="#c6ddd7" stroke="#31555b" stroke-width="3"/><rect x="39" y="57" width="23" height="12" fill="#e7b650" stroke="#936a32" stroke-width="3"/><circle cx="23" cy="72" r="10" fill="#273438"/><circle cx="77" cy="72" r="10" fill="#273438"/>');
 if(key==='tail'&&state.name==='rock-crawler')return icon('<path d="M19 54H81L75 81H25Z" fill="#5b7170" stroke="#31555b" stroke-width="4"/><path d="M26 54L39 26H84L70 54M45 30L77 50M78 30L46 50" stroke="#a88a53" stroke-width="4" fill="none" stroke-linejoin="round"/><rect x="32" y="58" width="36" height="18" rx="3" fill="#dbb477" stroke="#865f33" stroke-width="3"/>');
 if(state.name==='transporter-t6-original'&&key==='rr')return icon('<path d="M13 68V24Q13 18 20 18H69L88 43V68Z" fill="#789894" stroke="#31555b" stroke-width="4"/><path d="M69 25L81 43H66V25Z" fill="#d0e6df" stroke="#31555b" stroke-width="3"/><rect x="17" y="29" width="30" height="32" rx="3" fill="#f3bd46" stroke="#956b31" stroke-width="3"/><path d="M50 46H22m10-9L20 46l12 9" stroke="#fff1d2" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27" cy="68" r="11" fill="#253138"/><circle cx="74" cy="68" r="11" fill="#253138"/><circle cx="27" cy="68" r="5" fill="#b9c9c4"/><circle cx="74" cy="68" r="5" fill="#b9c9c4"/>');
 if(state.name==='transporter-t6-original'&&key==='tail')return icon('<rect x="22" y="18" width="56" height="60" rx="8" fill="#789894" stroke="#31555b" stroke-width="4"/><rect x="29" y="24" width="42" height="45" fill="#343f3b"/><path d="M23 27L6 38v48l17-10Z M77 27l17 11v48L77 76Z" fill="#f3bd46" stroke="#956b31" stroke-width="3" stroke-linejoin="round"/><path d="M18 45v20M82 45v20" stroke="#fff1d2" stroke-width="4" stroke-linecap="round"/><path d="M30 78h40" stroke="#343f3b" stroke-width="7" stroke-linecap="round"/>');
 const side=(key==='fl'||key==='rl')?-1:1,front=(key==='fl'||key==='fr');
 let c='<rect x="30" y="12" width="40" height="76" rx="14" fill="#789894" stroke="#31555b" stroke-width="3"/><rect x="35" y="23" width="30" height="13" rx="4" fill="#c6ddd7"/><rect x="35" y="63" width="30" height="12" rx="4" fill="#c6ddd7"/><rect x="20" y="19" width="10" height="20" rx="4" fill="#253138"/><rect x="70" y="19" width="10" height="20" rx="4" fill="#253138"/><rect x="20" y="64" width="10" height="20" rx="4" fill="#253138"/><rect x="70" y="64" width="10" height="20" rx="4" fill="#253138"/><path d="M37 18h8m10 0h8" stroke="#fff1b1" stroke-width="4" stroke-linecap="round"/><path d="M38 81h7m10 0h7" stroke="#d34e35" stroke-width="4" stroke-linecap="round"/><path d="M32 46h36M32 59h36" stroke="#55716e" stroke-width="1.5"/>';
 if(key==='hood')c+='<path d="M32 28h36l2-22H30Z" fill="#f3bd46" stroke="#956b31" stroke-width="3"/><path d="M38 22h24" stroke="#ffe590" stroke-width="3"/>';
 else if(key==='tail')c+='<path d="M33 76h34v18H33z" fill="#f3bd46" stroke="#956b31" stroke-width="3"/><path d="M38 83h24" stroke="#ffe590" stroke-width="3"/>';
 else{const x=side<0?30:70,y=front?31:53;c+='<rect x="'+(side<0?29:64)+'" y="'+y+'" width="7" height="17" rx="2" fill="#ffe59c"/><path d="M'+x+' '+y+'l'+(side*23)+' -9v22l'+(-side*23)+' 8z" fill="#f3bd46" stroke="#956b31" stroke-width="3" stroke-linejoin="round"/><path d="M'+(x+side*5)+' '+(y+3)+'l'+(side*10)+' -3" stroke="#ffe590" stroke-width="3" stroke-linecap="round"/>';}return icon(c);
}

const servicePhotoCache=new Map();
function servicePhoto(k){if(k==='lift'&&usesCompactServiceLift())k='compact-lift';if(k==='cab-seat')return icon('<path d="M25 21Q25 12 35 12h10q10 0 10 10v12L45 62h28q10 0 10 10v7H36Q20 79 21 65L29 37V22" fill="#809997" stroke="#31555b" stroke-width="5"/><path d="M60 22q15 9 11 28m-8-4 8 4 5-9" stroke="#d59b38" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M37 80v8m32-8v8" stroke="#31555b" stroke-width="6"/>');if(k==='cab-hood')return icon('<path d="M16 73h68v14H16z" fill="#7b9390" stroke="#31555b" stroke-width="4"/><path d="M19 71V51h62v20" fill="#757b77" stroke="#31555b" stroke-width="4"/><path d="M18 48l19-24 47 20-5 9z" fill="#f1bc53" stroke="#956b31" stroke-width="4"/><path d="M42 60h16m-16 6h16" stroke="#d1d2c8" stroke-width="4"/>');if(k.startsWith('strut:')||k.startsWith('leaf:'))return '<span class="service-corner-photo">'+servicePhoto(k.split(':')[0])+'<span>'+serviceLocationIcon(k.split(':')[1].toLowerCase())+'</span></span>';if(k==='hood'||k.startsWith('door:'))return serviceLocationIcon(k.split(':')[1]||k);if(servicePhotoCache.has(k))return servicePhotoCache.get(k);let result=icons.tools,o=k==='compact-lift'?jackTool(true):serviceTool(THREE,k);try{const uri=photographPart(o,-.42,true,.25);result='<img alt="" draggable="false" src="'+uri+'">';}catch(e){console.warn('service thumbnail',e)}freeServiceObject(o);servicePhotoCache.set(k,result);return result;}
function serviceTap(x,y){const hit=carHitAt(x,y),k=hit&&serviceRig?.partAt(hit.object);if(k==='hood'){serviceToggleHood();return}if(k==='seat'){uazToggleSeat();return}if(k&&serviceRig?.poses.has(k)){serviceToggleDoor(k);return}if(k==='battery'){serviceBattery();return}if(k&&serviceLiquid[k]){serviceFill(k);return}if(serviceLift){let r=stickerRay(x,y),h=r.intersectObject(serviceLift.group,true)[0];if(h){if(lift){working=true;renderUI();lowerServiceLift().then(()=>{working=false;renderUI()})}else raiseServiceLift();}}}
async function raiseJack(){if(working||step!==0||!jack)return;working=true;hand(null);await setView('side');sound();await anim(320,p=>{jack.userData.contact=p;updateJack(0)});let height=Math.min(.48,Math.max(.24,carBox.getSize(new THREE.Vector3()).y*.16));await anim(650,p=>{lift=height*p;applyLift(lift);updateJack(lift)});working=false;step=1;renderUI();announce('Выбери колесо, которое снять');showNextWheelCue();}
function physicalLiftService(){return !!serviceRig?.canSuspend&&(newVehicles[state.name]?.physicalService||hasExpeditionCabin(state.name)||['hilux-2016-original','transporter-t6-original','niva-legend-2021-original','uaz-390995-combi-original'].includes(state.name)||isVinishPhysicalService(state.name));}
function applyServiceSpec(){if(!serviceRig)return;serviceRig.applyService(state.service);if(physicalLiftService())for(const d of serviceRig.suspension)applyPhysicalSuspension(THREE,d,state.service[d.key]);if(isVinishPhysicalService(state.name))fitVinishSuspension(serviceRig,wheelMeta,rideHeight);}
function actualWheelIndex(k,hit){const i=wheelGroups[k]?.findIndex(w=>hasAncestor(hit?.object,w));return i>=0?i:wheelMeta[k].reduce((a,b,i)=>wheelMeta[k][a].currentX<b.currentX?a:i,0);}
function copyWheelPart(o){const n=o.clone(true);n.traverse(x=>{if(x.isMesh){x.geometry=x.geometry.clone();x.material=Array.isArray(x.material)?x.material.map(m=>m.clone()):x.material.clone();}});n.position.set(0,0,0);n.quaternion.identity();n.scale.setScalar(1);n.visible=true;return n;}
function rememberDetachedWheel(){if(!detached)return;detached.userData.restPosition=detached.position.toArray();detached.userData.restQuaternion=detached.quaternion.toArray();detached.userData.restScale=detached.scale.x;}
function wheelRackChoices(){if(liftWheel&&isVinishHeavyLeaf(state.name))return ['original'];return [...new Set(wheelChoices())].filter(t=>t&&t!==state.wheels[axle]);}
function wheelRackPageCount(){return Math.max(1,Math.ceil(wheelRackChoices().length/2));}
function rackStock(styles,meta,page){
 return styles.slice(page*2,page*2+2).map(t=>[t,t==='original'?copyWheelPart(meta.original):roadWheelGeometry(meta.r*wheelFitRatio(t),meta.width,t)]);
}
// The rack can be in a physically safe aisle yet still cover the working hub
// from a low side-on view. Choose a modest diagonal sightline only when the
// real resting rack/lift meshes obscure the hub or spring. Do not move parts.
function clearWheelInspectionView(cart,home,part,r,side,k){
 if(!liftWheel||sceneEl.clientWidth<sceneEl.clientHeight)return;
 const original={angle:viewAngle,elevation:viewElevation,zoom:viewZoom,position:camera.position.clone(),q:camera.quaternion.clone(),aim:camera.userData.aim.clone(),cameraZoom:camera.zoom,fov:camera.fov};
 const offsets=[new THREE.Vector3(),new THREE.Vector3(0,r*.26,0),new THREE.Vector3(0,-r*.26,0),new THREE.Vector3(0,0,r*.26),new THREE.Vector3(0,0,-r*.26)];
 const points=offsets.map(v=>home.clone().add(v));
 if(part){const b=new THREE.Box3().setFromObject(part.node);const center=b.getCenter(new THREE.Vector3()),h=b.getSize(new THREE.Vector3()).y*.24;points.push(center,center.clone().add(new THREE.Vector3(0,h,0)),center.clone().add(new THREE.Vector3(0,-h,0)));}
 const blockers=[cart.group,serviceLift?.group].filter(Boolean);
 const ray=new THREE.Raycaster();
 function assess(){
  applyCamera();camera.updateMatrixWorld(true);cart.group.updateWorldMatrix(true,true);
  let blocked=0,off=0;
  for(const p of points){
   const ndc=p.clone().project(camera);if(Math.abs(ndc.x)>.91||Math.abs(ndc.y)>.83){off++;continue;}
   const d=p.clone().sub(camera.position),dist=d.length();ray.set(camera.position,d.normalize());ray.near=0;ray.far=Math.max(0,dist-.04);
   if(ray.intersectObjects(blockers,true).some(v=>v.object.isMesh&&v.object.visible))blocked++;
  }
  return {blocked,off,cost:blocked+off*2};
 }
 let result=assess(),best={angle:original.angle,elevation:original.elevation,...result};
 if(result.cost>0){
  // Looking away from the rack along the vehicle's longitudinal axis
  // separates the outboard rack from the wheel rather than hiding the hub.
  const sign=k==='front'?-1:1;
  for(const delta of [.18,.32,.46,.62])for(const elevation of [original.elevation,.06,.18,.29]){
   viewAngle=side<0?sign*delta:Math.PI-sign*delta;viewElevation=elevation;
   const s=assess();
   const cost=s.cost+.025*(delta+Math.abs(elevation-original.elevation));
   if(cost<best.cost){best={angle:viewAngle,elevation,...s,cost};}
  }
 }
 viewAngle=best.angle;viewElevation=best.elevation;viewZoom=original.zoom;
 camera.position.copy(original.position);camera.quaternion.copy(original.q);camera.userData.aim.copy(original.aim);camera.zoom=original.cameraZoom;camera.fov=original.fov;camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
 workshop.follow(camera,original.elevation);
}
async function showWheelRack(page=0){
 if(mode!=='wheel'||step!==2||!axle)return false;
 const k=axle,index=exposedIndex(k),meta=wheelMeta[k][index];
 const side=(liftWheel||jackWheel)?.side??(Math.sign(meta.pos.x)||-1),home=wheelGroups[k][index].getWorldPosition(new THREE.Vector3()),part=liftWheel?.part;
 const styles=wheelRackChoices();if(!styles.length)return false;
 wheelRackPage=THREE.MathUtils.clamp(page,0,wheelRackPageCount()-1);
 const wheels=rackStock(styles,meta,wheelRackPage);
 const diameter=2*meta.r*Math.max(1,...styles.map(t=>wheelFitRatio(t)))+.05;
 const parts=part?suspensionChoices(part).map(v=>{const o=new THREE.Group();o.add(suspensionSample(THREE,part,v));o.userData.kind=part.kind;return[v,o]}):[];
 // Stage the rack away from the removed tyre, then fit a real clear aisle.
 const b=serviceLift?new THREE.Box3().setFromObject(serviceLift.group):carBox;
 const portrait=!!liftWheel&&sceneEl.clientWidth<sceneEl.clientHeight,vehicle=newVehicles[state.name];
 const rackOffset=portrait?(vehicle?.liftLayout?.portraitRackOffset??.40):(vehicle?.serviceRackOffset??1.18);
 const at=new THREE.Vector3(side>0?b.max.x+(serviceLift?.group?.parent ? .44 : .68):b.min.x-(serviceLift?.group?.parent ? .44 : .68),0,home.z+(k==='front'?-1:1)*(liftWheel?-Math.max(rackOffset,diameter*.82):Math.max(1.12,diameter*1.35)));
 serviceCart=makeWheelServiceRack(THREE,{parts,wheels,side,diameter,position:at,focus:part?part.node.getWorldPosition(new THREE.Vector3()):null});root.add(serviceCart.group);
 const c=serviceCart;
 // Width can increase during installation and when browsing the rack pages.
 // The inner tyre edge stays fixed on the vehicle (replaceWheel), so reserve
 // the broadest possible outer shoulder before either motion begins.
 const stockWidth=m=>Math.max(m.currentWidth||m.width,m.width*1.50+.06);
 const futureOuter=Math.max(...wheelMeta.front.concat(wheelMeta.rear).filter(m=>side*m.pos.x>=0).map(m=>side*m.pos.x-m.width*.5+stockWidth(m)),0);
 clearWheelRackAisle(THREE,{group:c.group,side,obstacles:[car,jack,serviceLift?.group,detached],futureOuter,stockWidth:stockWidth(meta)});
 c.direction=Math.sign(at.z-home.z);
 c.meta=meta;
 c.group.visible=false;
 clearWheelInspectionView(c,home,part,meta.currentR||meta.r,side,k);
 await smoothServiceRefit();
 const distance=c.direction*exitDistance(c.group,c.direction,camera);
 c.group.position.z=at.z+distance;c.group.visible=true;
 c.beginRoll?.();await anim(480,p=>{c.group.position.z=at.z+distance*(1-p);c.roll(-p*distance)});
 return true;
}
async function turnWheelRack(diff){
 if(working||mode!=='wheel'||step!==2||serviceCart?.kind!=='wheel-service')return;
 const page=wheelRackPage+diff;
 if(page<0||page>=wheelRackPageCount())return;
 serviceBusy(true);
 try{
  const wheels=rackStock(wheelRackChoices(),serviceCart.meta,page);
  await swapTyres(serviceCart,wheels,anim,freeServiceObject);
  wheelRackPage=page;
  sound();
 }finally{serviceBusy(false);renderUI();}
}
async function beginLiftWheel(k,index){const meta=wheelMeta[k][index],w=wheelGroups[k][index],side=Math.sign(meta.pos.x)||-1,key=(isVinishHeavyLeaf(state.name)||newVehicles[state.name]?.suspensionKeys)?meta.original.name.replace(/^Wheel_/, ''):(k==='front'?'F':'R')+(side>0?'L':'R'),part=serviceRig.suspension.find(d=>d.key===key);if(!part)return false;if(!hints.wheelTap){hints.wheelTap=true;persist();}serviceBusy(true);axle=k;hand(null);await stowCart();const home=w.getWorldPosition(new THREE.Vector3()),clone=detachTyre(w);detached=clone;liftWheel={k,index,key,part,side,home};let away=home.clone();away.x+=side*(isVinishHeavyLeaf(state.name)?meta.currentWidth+.44:.55);away.y=meta.currentR||meta.r;away.z+=(k==='front'?-1:1)*(newVehicles[state.name]?.liftLayout?.removedWheelOffset??.84);serviceFrame=new THREE.Box3(home.clone().add(new THREE.Vector3(-.72,-.74,-.70)),home.clone().add(new THREE.Vector3(.72,.80,.70)));serviceFrame.expandByPoint(away.clone().add(new THREE.Vector3(side*.24,-meta.r,.35)));wheelFocus=1;await setView(side>0?'liftWheelRight':'liftWheelLeft');await transferTyre({wheel:clone,hub:home,side,outer:tyreOuterLane(side),parkingZ:away.z,anim});step=2;
 rememberDetachedWheel();await showWheelRack(0);serviceBusy(false);renderUI();return true;}
async function installLiftSuspension(variant,ctx=null){if(working||!liftWheel||!suspensionChoices(liftWheel.part).includes(variant))return;const {part,key,side,k}=liftWheel;ctx=ctx||cartContext('susp:'+variant);serviceBusy(true);const prior={frame:serviceFrame,angle:viewAngle,elevation:viewElevation,zoom:viewZoom};try{const n=part.node,box=new THREE.Box3().setFromObject(n),center=box.getCenter(new THREE.Vector3());servicePartFocus=true;serviceFrame=box.clone().expandByVector(new THREE.Vector3(.26,.26,.33));serviceFrame.expandByPoint(center.clone().add(new THREE.Vector3(side*.72,-.18,.18)));const yaw=(k==='front'?1:-1)*(wheelMeta[k].length>2?.24:-.39);
 viewAngle=side<0?yaw:Math.PI-yaw;viewElevation=-.12;viewZoom=1.22;await smoothServiceRefit(540);if(ctx?.tool)ctx.tool.visible=false;await exchangeServicePart(THREE,{car,node:n,root,anim,replacementKey:key,sideways:true,showAt:ctx?.rest,incomingAt:ctx?.from,incomingQuaternion:ctx?.tool?.getWorldQuaternion(new THREE.Quaternion()),replacementMesh:suspensionSample(THREE,part,variant),finishColour:variant==='stock'?null:'#dba53e'});state.service[key]=variant;applyServiceSpec();const h=wheelRideTarget();if(Math.abs(h-rideHeight)>.001){let old=rideHeight;await anim(400,p=>updateRideHeight(old+(h-old)*p));}persist();sound('done');draw();await new Promise(r=>setTimeout(r,300));}finally{restoreServiceTool(ctx);servicePartFocus=false;serviceFrame=prior.frame;viewAngle=prior.angle;viewElevation=prior.elevation;viewZoom=prior.zoom;await smoothServiceRefit(540);serviceBusy(false);draw();}}
function tyreOuterLane(side){
 // Use the final mounted geometry and the current wheel shoulder positions,
 // not a fixed offset from the hub. Wide or multi-axle tyres share this lane.
 const body=new THREE.Box3().setFromObject(car);
 return Math.max(side<0?-body.min.x:body.max.x,...Object.values(wheelMeta).flat().filter(m=>side*m.currentX>0).map(m=>side*m.currentX+(m.currentWidth||m.width)*.5));
}
function detachTyre(wheel){
 const copy=copyWheelPart(wheel);
 root.add(copy);
 wheel.getWorldPosition(copy.position);
 wheel.getWorldQuaternion(copy.quaternion);
 wheel.getWorldScale(copy.scale);
 wheel.visible=false;
 return copy;
}
function exposedIndex(k){
 const selected=liftWheel||jackWheel;
 return selected?.k===k?selected.index:actualWheelIndex(k,null);
}
function clearHub(){
 if(hub){hub.removeFromParent();dispose(hub);hub=null;}
}
async function resetWheelView(){
 const side=jackWheel?.side;
 liftWheel=null;jackWheel=null;serviceFrame=null;wheelFocus=0;axle=null;step=1;
 await setView(serviceLift?'serviceLift':side>0?'serviceRight':'side');
}
function seat(w,copy){
 const inv=w.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
 w.quaternion.copy(inv.multiply(copy.quaternion));w.visible=true;
 freeServiceObject(copy);
}
async function putBackWheel(ctx){
 const k=axle,index=exposedIndex(k),side=(liftWheel||jackWheel)?.side??(Math.sign(wheelMeta[k][index].pos.x)||-1);
 const w=wheelGroups[k][index];
 if(detached){
  await transferTyre({wheel:detached,hub:w.getWorldPosition(new THREE.Vector3()),side,outer:tyreOuterLane(side),dragged:ctx?.from.distanceTo(ctx.rest)>.02,anim});
  seat(w,detached);detached=null;
 }
 clearHub();
 await stowCart();
 await resetWheelView();
}
async function removeWheel(k,index=null){if(serviceLift&&lift&&physicalLiftService()&&k&&step===1&&!working){index=index??actualWheelIndex(k,null);if(await beginLiftWheel(k,index))return;}if(working||step!==1||!k||!wheelGroups[k]?.length)return;if(!hints.wheelTap){hints.wheelTap=true;persist();}const nearIndex=Number.isInteger(index)&&wheelGroups[k][index]?.visible?index:actualWheelIndex(k,null),near=wheelGroups[k][nearIndex],meta=wheelMeta[k][nearIndex],side=Math.sign(meta.currentX??meta.pos.x)||-1;
 working=true;axle=k;jackWheel={k,index:nearIndex,side};hand(null);await setView(side>0?'serviceRight':'side');sound();
 const pos=wheelCenter(meta),r=meta.currentR||meta.r;
 detached=detachTyre(near);
 hub=new THREE.Group();let disk=cyl(r*.65,r*.65,.095,0x939b9e,40);disk.rotation.z=Math.PI/2;hub.add(disk);
 let face=cyl(r*.49,r*.49,.105,0xb7b9b9,40);face.rotation.z=Math.PI/2;face.position.x=-.02;hub.add(face);
 let center=cyl(r*.23,r*.23,.17,0x6f777a,24);center.rotation.z=Math.PI/2;center.position.x=-.045;hub.add(center);
 for(let i=0;i<5;i++){let a=i*2*Math.PI/5,b=cyl(r*.047,r*.047,.065,0xe3e1d7,8);b.rotation.z=Math.PI/2;b.position.set(-.148,Math.cos(a)*r*.34,Math.sin(a)*r*.34);hub.add(b);}
 let caliper=box(r*.22,r*.31,r*.38,0x745a4f,.02,r*.30,r*.42);hub.add(caliper);
 let ring=new THREE.Mesh(new THREE.TorusGeometry(r*.71,r*.018,8,48),new THREE.MeshBasicMaterial({color:0xffc64a}));ring.rotation.y=Math.PI/2;ring.position.x=-.083;hub.add(ring);hub.scale.x=-side;hub.position.copy(pos);car.add(hub);
 const parkingZ=k==='front'?carBox.max.z+r*.50:carBox.min.z-r*.50;
 await transferTyre({wheel:detached,hub:near.getWorldPosition(new THREE.Vector3()),side,outer:tyreOuterLane(side),parkingZ,anim});
 step=2;rememberDetachedWheel();wheelFocus=1;
 await showWheelRack();
 working=false;renderUI();announce('Поставь новое колесо');
}
async function installWheel(type,ctx=null){
 if(working||step!==2||!axle||!wheelChoices().includes(type))return;
 const k=axle,index=exposedIndex(k),side=(liftWheel||jackWheel)?.side??(Math.sign(wheelMeta[k][index].pos.x)||-1);
 const returning=type===state.wheels[k]||liftWheel&&isVinishHeavyLeaf(state.name);
 ctx=ctx||cartContext(returning?'wheel:return':'wheel:'+type);
 if(!ctx)return;
 serviceBusy(true);hand(null);sound();
 try{
  if(returning){
   await putBackWheel(ctx);
   return;
  }
  const dragged=ctx.from.distanceTo(ctx.rest)>.02;
  const oldRide=rideHeight;
  replaceWheel(k,type,true);
  const near=wheelGroups[k][index],meta=wheelMeta[k][index];
  near.visible=false;
  const newRide=wheelRideTarget();
  if(Math.abs(newRide-oldRide)>.004)await anim(340,p=>{
   updateRideHeight(oldRide+(newRide-oldRide)*p);
   if(hub)hub.position.copy(wheelCenter(meta));
  });
  updateRideHeight(newRide);
  const vis=detachTyre(near);
  vis.position.copy(ctx.from);
  ctx.tool.visible=false;
  const dst=near.getWorldPosition(new THREE.Vector3());
  await transferTyre({wheel:vis,hub:dst,side,outer:tyreOuterLane(side),rack:serviceCart?.kind==='wheel-service'?new THREE.Box3().setFromObject(serviceCart.group):null,releaseRack:stowCart,dragged,anim});
  seat(near,vis);
  clearHub();makeCarShadows();
  state.wheels[k]=type;if(pajero){delete state.service[rimKey(k)];normalizePajero(state);pajero.sync();}refreshMatchingSpares();
  if(bedRig?.objects.cargoRack)refreshBedCargo();
  persist();sound('done');
  const old=detached;
  const dir=Math.sign(old.position.z-dst.z)||1;
  await Promise.all([rollAway(old,dir,camera,anim),stowCart()]);
  freeServiceObject(old);detached=null;
  await resetWheelView();
  announce('Можно заменить другое колесо или опустить машину');
  checkMission();
 }finally{serviceBusy(false);renderUI();}
}
async function lowerJack(){if(working||![1,2,3].includes(step))return;if(step===2){await cancelRepair();return;}working=true;hand(null);await setView('side');let h=lift;sound('done');if(serviceLift){await lowerServiceLift();}else await descendPortableJack(600);lift=0;working=false;step=0;axle=null;burst();checkMission();await changeMode('home');}
function sprayDataFor(mesh,materialIndex=0){
 if(!mesh||mesh.userData.mirrorMounted||!paintSurface.includes(mesh))return null;
 const mat=Array.isArray(mesh.material)?mesh.material[materialIndex]:mesh.material;
 if(!mat||/glass|window|windshield|frit|rack|trim|rubber|tire|rim|seat|interior|headliner|skin|carpet|lens|lamps?|chrome|black_plastic/i.test(mat.name||''))return null;
 return paintData.find(d=>d.mat===mat)||null;
}
function sprayDataAt(hit){
 if(!hit?.face)return null;
 const d=sprayDataFor(hit.object,hit.face.materialIndex||0);if(!d)return null;
 if(d.mask){if(!hit.uv)return null;let uv=hit.uv.clone();d.tex?.transformUv(uv);let i=Math.round(THREE.MathUtils.clamp(uv.y,0,1)*(d.h-1))*d.w+Math.round(THREE.MathUtils.clamp(uv.x,0,1)*(d.w-1));if(d.mask[i]<.43)return null;}
 return d;
}
// The independently refined Pajero preserves all old recipe identifiers. Four
// cladding meshes were consolidated into their original moving door; bumpers
// were split from the body at identical local transforms. Resolve these only
// during rendering, without rewriting the saved or published recipe.
function pajeroPaintAliases(name){
 if(state.name===PUBLIC_PAJERO){
  // The split meshes retain the original local coordinates of the paint.
  if(name==='Pajero_Body_garage_paint_Pajero')return [name,'Service_Hood_Paint_garage_paint',...pajero?.base.paintSplits.map(o=>o.name)||[]];
  if(name==='Rear_Door_garage_paint_Pajero')return [name,'Spare_Wheel_garage_paint_Pajero'];
 }
 if(state.name!=='pajero-iv-2011-original')return [name];if(name==='pajero_bodyEXP001')return [name,'pajero_body'];if(/^Service_Door_(FL|FR|RL|RR)_Paint_garage_paint_side_cladding$/.test(name))return [name,name.replace('_side_cladding','')];if(name==='pajero_body')return [name,'Body_PaintBumper_garage_paint'];return [name];}
function rebuildSpray(){
 sprayPainter.clear();if(!car)return;car.updateMatrixWorld(true,true);
 for(let rec of state.spray||[]){const legacy=state.name==='pajero-iv-2011-original',original=sprayPainter.find(car,rec),split=state.name===PUBLIC_PAJERO?pajeroPaintAliases(rec.n).slice(1).map(n=>car.getObjectByName(n)):paintSurface.filter(o=>o.userData.vinishSplitSource===rec.n),candidates=[...new Set(legacy?[original,...pajeroPaintAliases(rec.n).map(n=>car.getObjectByName(n))]:[original,...split])].filter(m=>m?.isMesh&&isVisibleMesh(m)).map(mesh=>({mesh,d:sprayDataFor(mesh,rec.i)})).filter(x=>x.d);let applied=false;for(const {mesh,d} of candidates){if(sprayPainter.apply(mesh,rec,d)){applied=true;if(!split.length)break;}}if(!applied&&legacy){let best=null,dist=Infinity;for(const {mesh,d} of candidates){const r=sprayPainter.reproject(mesh,rec);if(!r)continue;const q=Math.hypot(r.m[12]-rec.m[12],r.m[13]-rec.m[13],r.m[14]-rec.m[14]);if(q<dist){dist=q;best={mesh,d,r};}}if(best)sprayPainter.apply(best.mesh,best.r,best.d);}}
}
// One edit per stroke. Samples and decals are immutable after placement.
const edits=[];
function resetEdits(){hideTarget();edits.length=0;$('#undo').disabled=true;}
function rememberEdit(){
 edits.push(mode==='paint'?{color:state.color,spray:state.spray.slice()}:{stickers:state.stickers.slice()});
 if(edits.length>16)edits.shift();
 $('#undo').disabled=false;
}
function undoEdit(){
 if(working||loading||orbitGesture||!edits.length)return;
 hideTarget();const previous=edits.pop();
 Object.assign(state,previous);
 if(previous.stickers)rebuildStickers();
 else{
  paintFrom=null;
  if(state.color)paintTo(state.color,1);
  else for(const d of paintData){
   if(d.ctx){d.ctx.putImageData(d.base,0,0);d.tex.needsUpdate=true;}
   else if(d.mat.color&&d.base)d.mat.color.copy(d.base);
  }
  rebuildSpray();
 }
 persist();sound();renderUI();announce('Отменено');
}
// The hint uses the same visibility and paint masks as real placement.
let cueTimeout;
function hideTarget(){
 clearTimeout(cueTimeout);
 $('#target-cue').hidden=true;
}
function suggestPanel(delay=0){
 hideTarget();
 const activity=mode;
 if(activity==='sticker'&&stickerPick==='eraser')return;
 cueTimeout=setTimeout(()=>{
  if(activity!==mode||working||loading||orbitGesture||!car)return;
  const r=sceneEl.getBoundingClientRect();
  const unit=Math.min(r.width,r.height);
  for(const [u,v] of [[.08,.09],[-.12,.09],[0,.09],[-.23,.04],[.18,.08],[.26,.04],[0,-.04]]){
   const x=r.width/2+u*unit,y=r.height/2+v*unit,ray=stickerRay(x,y);
   if(activity==='sticker'?!stickerRecord(stickerPick,ray):!sprayDataAt(panelHit(ray)))continue;
   const cue=$('#target-cue');
   cue.style.left=x+'px';cue.style.top=y+'px';cue.hidden=false;
   cueTimeout=setTimeout(hideTarget,2100);
   break;
  }
 },delay);
}
function panelHit(ray){
 return ray.intersectObject(car,true).find(h=>isVisibleMesh(h.object)&&h.object.userData.sticker===undefined&&!h.object.userData.sprayOverlay);
}
async function choosePaint(c){
 if(working)return;paintPick=c;paintProgress=0;paintFrom=state.color;paintActive=false;paintLast=null;hand(null);sound();renderUI();suggestPanel(850);announce('Раскрашивай кузов пятнами или покрась целиком');
}
function fullPaintIcon(c){return icon('<path d="M12 61L18 40 31 36 42 21H69L83 38 94 44 96 69H7V63Z" fill="'+(c||'#a3b4b1')+'" stroke="#245464" stroke-width="4" stroke-linejoin="round"/><path d="M39 36l8-10h18l10 12Z" fill="#d9eff1" stroke="#245464" stroke-width="3"/><circle cx="26" cy="68" r="13" fill="#263e45"/><circle cx="26" cy="68" r="6" fill="#bfd0c5"/><circle cx="76" cy="68" r="13" fill="#263e45"/><circle cx="76" cy="68" r="6" fill="#bfd0c5"/><path d="M82 6c-8 12-10 15-10 20a10 10 0 0 0 20 0c0-5-2-8-10-20Z" fill="'+(c||'#a3b4b1')+'" stroke="#fff9e9" stroke-width="3"/>');}
function fillWholePaint(){
 if(!paintPick||working)return;
 hideTarget();rememberEdit();sprayPainter.clear();state.spray=[];paintChanged=false;paintFrom=null;paintTo(paintPick,1);state.color=paintPick;persist();sound('done');burst();renderUI();checkMission();
}
function paintAt(x,y,first=false){
 if(!paintPick||!car||!paintSurface.length)return;
 let rect=sceneEl.getBoundingClientRect(),brush=$('#brush');brush.hidden=false;brush.style.left=x+'px';brush.style.top=y+'px';brush.innerHTML=toolPhoto('spray',paintPick);
 let radius=THREE.MathUtils.clamp(carBox.getSize(new THREE.Vector3()).x*.115,.15,.29),spacing=Math.max(9,Math.min(rect.width,rect.height)*.026),prev=paintLast;
 let distance=prev?Math.hypot(x-prev.x,y-prev.y):Infinity;if(!first&&distance<spacing)return;
 let count=first||!prev?1:Math.min(14,Math.max(1,Math.floor(distance/spacing))),changed=false;
 for(let j=1;j<=count;j++){
  const t=j/count,px=prev?prev.x+(x-prev.x)*t:x,py=prev?prev.y+(y-prev.y)*t:y;
  if(px<0||py<0||px>rect.width||py>rect.height)continue;
  const hit=panelHit(stickerRay(px,py)),d=sprayDataAt(hit);
  if(!d)continue;
  let rec=sprayPainter.record(car,hit,radius,paintPick);if(!rec)continue;
  if(pajero&&hit.object.userData.vinishSplitSource){
   const source=car.getObjectByName(hit.object.userData.vinishSplitSource);
   rec=sprayPainter.record(car,{...hit,object:source},radius,paintPick);
   if(!rec)continue;
  }
  if(sprayPainter.apply(hit.object,rec,d)){if(!paintChanged&&!changed)rememberEdit();state.spray.push(rec);changed=true;}
 }
 paintLast={x,y};
 if(changed){
  hideTarget();
  if(state.spray.length>MAX_SPRAY_DABS){state.spray=state.spray.slice(-Math.floor(MAX_SPRAY_DABS*.90));rebuildSpray();}
  paintChanged=true;draw(false);
 }
}

async function openSleeperView(){
 if(pajero||!sleeperRig||sleeperOpen)return;
 await setView('rear');await openRearAccess(true);const start=sleeperRig.doorAmount();
 await anim(580,p=>{sleeperRig.door(start+(1-start)*p);});sleeperOpen=true;sleeperFocus=true;await setView('sleeper');applyCamera();draw();
}
async function closeSleeperView(){
 if(!sleeperRig||!sleeperOpen)return;sleeperFocus=false;await setView('rear');
 const start=sleeperRig.doorAmount();await anim(530,p=>{sleeperRig.door(start*(1-p));});sleeperOpen=false;await closeRearAccess(true);applyCamera();draw();
}
async function setSleeperExtra(){
 if(working||loading||!sleeperRig)return;working=true;hand(null);sound();
 if(mode!=='extra'||extraArea!=='rear'){mode='extra';extraArea='rear';modeGeneration++;step=0;renderUI();}
 await openSleeperView();await toggleCabinSleeper();
 working=false;persist();renderUI();applyCamera();draw();burst();
}
async function toggleCabinSleeper(){
 if(state.name===PUBLIC_PAJERO)for(const slot of ['cargoL','cargoR'])if(state.service[slot])await unloadCargo(slot);
 let old=accessoryObjects.sleeper;
 if(old){await anim(1250,p=>poseSleeper(old,1-p));old.removeFromParent();dispose(old);delete accessoryObjects.sleeper;state.extra=state.extra.filter(t=>t!=='sleeper');await anim(720,p=>sleeperRig.fold(1-p));}
 else{await anim(850,p=>sleeperRig.fold(p));let o=makeExtra('sleeper');poseSleeper(o,0);car.add(o);accessoryObjects.sleeper=o;await anim(1650,p=>poseSleeper(o,p));poseSleeper(o,1);state.extra.push('sleeper');}
}
async function useEquipment(t){
 const o=accessoryObjects[t],spec=equipment[t],rig=o?.userData;
 if(working||loading||!spec||!rig?.pose||!['home','extra'].includes(mode))return;
 if(openPanel)await closePanel();
 if(lights)setLightsOff();
 working=true;hand(null);sound();
 try{
  if(sleeperOpen)await closeSleeperView();
  if(mode==='home'){mode='extra';modeGeneration++;resetEdits();}
  extraArea=extraZone(t);rearTowFocus=false;
  renderUI();
  // Fit both end stops once, so the lens stays still while the part travels.
  gearFrame=new THREE.Box3();
  for(const p of [0,.5,1]){rig.pose(p);gearFrame.expandByObject(o);}
  gearFrame.expandByScalar(.20);
  const reverse=!!rig.deployed;
  rig.pose(reverse?1:0);
  [viewAngle,viewElevation]=spec.view;viewZoom=1;
  await smoothServiceRefit(500);
  await anim(spec.ms,p=>rig.pose(reverse?1-p:p));
  rig.deployed=spec.actions.length===2&&!reverse;
  if(!rig.deployed)await setView(towTypes.includes(t)?'tow':extraArea);
  sound('done');
 }finally{working=false;renderUI();}
}
async function stowEquipment(o){
 if(!o?.userData.deployed)return;
 await anim(650,p=>o.userData.pose(1-p));
 o.userData.deployed=false;
}
async function moveWorkshopExtra(t,o,install){
 if(!install)await stowEquipment(o);
 if(towTypes.includes(t)){
  const travel=trailerTravel(t);
  if(install){placeTrailer(t,travel,.07);makeTowShadow(o);}
  await slideTrailer(t,install?travel:0,install?0:travel);
  return;
 }
 const zone=extraZone(t),dest=o.position.clone(),outer=dest.clone(),edge=dest.clone();
 if(zone==='roof'){
  const b=new THREE.Box3().setFromObject(o),s=b.getSize(new THREE.Vector3());
  // Lift over the actual transverse strip of the vehicle, including
  // installed rack equipment. Do not artificially rise above a distant
  // crane or cab when fitting something to an open cargo bed.
  car.updateWorldMatrix(true,true);
  let obstacleTop=b.min.y;
  car.traverseVisible(mesh=>{
   if(!mesh.isMesh||hasAncestor(mesh,o)||mesh.userData.sprayOverlay||mesh.userData.sticker!==undefined)return;
   if(mesh.isInstancedMesh)mesh.computeBoundingBox();else if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   const local=mesh.isInstancedMesh?mesh.boundingBox:mesh.geometry.boundingBox;if(!local)return;
   const bounds=local.clone().applyMatrix4(mesh.matrixWorld);
   if(bounds.max.z<b.min.z-.10||bounds.min.z>b.max.z+.10)return;
   if(bounds.min.x>b.max.x+.10)return;
   obstacleTop=Math.max(obstacleTop,bounds.max.y);
  });
  edge.y+=Math.max(.23,obstacleTop-b.min.y+.19);
  outer.copy(edge);outer.x-=Math.max(.95,carBox.max.x-carBox.min.x)/2+s.x*.5+.66;
 }else{
  const dir=zone==='front'?1:-1;
  edge.z+=dir*.32;outer.z+=dir*1.35;
 }
 if(install)o.position.copy(outer);
 const path=roundedTransfer(install?[outer,edge,dest]:[dest,edge,outer],zone==='roof'?.075:.10);
 if(path.length>.001)await anim(Math.min(1250,Math.max(420,path.length*330)),t=>o.position.copy(path.at(t)));
}
async function setExtra(t){
 if(pajero?.extra(t))return enterPajero(pajero.extra(t),{item:t});
 if(!working&&mode==='extra'&&rearGateOpen()){working=true;await closeRearAccess(true);working=false;}
 if(working||!allowedExtras().includes(t)||t==='towhitch'&&state.extra.some(x=>towTypes.includes(x)))return;if(t==='sleeper'){await setSleeperExtra();return;}working=true;hand(null);sound();renderUI();if(sleeperOpen)await closeSleeperView();
 await setView(towTypes.includes(t)?'tow':extraZone(t));
 const existing=accessoryObjects[t];
 if(t==='softtop'){
  if(existing){await anim(620,p=>foldSoftTop(existing,1-p));state.extra=state.extra.filter(x=>x!==t);}
  else{let o=makeExtra(t);car.add(o);accessoryObjects[t]=o;foldSoftTop(o,0);await anim(820,p=>foldSoftTop(o,p));state.extra.push(t);}
  refreshExtras();working=false;persist();renderUI();resize();burst();return;
 }
 if(existing){
  if(existing.parent!==car)car.attach(existing);
  await moveWorkshopExtra(t,existing,false);
  state.extra=state.extra.filter(x=>x!==t);
 }else{
  // Front mounting hardware shares space with the plow arms.
  const replaced=state.extra.filter(x=>conflicts(t,x));
  for(const kind of replaced){
   const old=accessoryObjects[kind];
   if(old){
    if(old.parent!==car)car.attach(old);
    await moveWorkshopExtra(kind,old,false);
    old.removeFromParent();dispose(old);delete accessoryObjects[kind];
   }
  }
  state.extra=state.extra.filter(x=>!replaced.includes(x));
  refreshExtras();
  if(towTypes.includes(t)&&mounts[state.name]&&!accessoryObjects.towhitch&&allowedExtras().includes('towhitch')){
   const hitch=makeExtra('towhitch');car.add(hitch);accessoryObjects.towhitch=hitch;
   await moveWorkshopExtra('towhitch',hitch,true);
   state.extra.push('towhitch');
  }
  if(t==='cargo'||t==='bedspares')syncFactoryBedSpare(true);
  if(t==='sparecarrier'){for(const o of stockSpare)o.visible=false;if(matchingStockSpare)matchingStockSpare.visible=false;}
  const o=makeExtra(t);car.add(o);accessoryObjects[t]=o;
  await moveWorkshopExtra(t,o,true);
  state.extra.push(t);
 }
 refreshExtras();working=false;persist();renderUI();resize();burst();checkMission();
}
function doorIcon(c){return icons.door.replace('#4a99b6',c||'#4a99b6')}
function burst(){let el=$('#spark');el.replaceChildren();let c=['#efb94e','#6ab58c','#e67552','#70b8cb'];for(let i=0;i<12;i++){let s=document.createElement('i');s.className='bit';s.style.left='50%';s.style.top='53%';s.style.background=c[i%4];let a=i*Math.PI/6;s.style.setProperty('--dx',Math.cos(a)*(60+Math.random()*65)+'px');s.style.setProperty('--dy',Math.sin(a)*(60+Math.random()*45)+'px');el.append(s)}setTimeout(()=>el.replaceChildren(),880)}
async function finishCurrentRepair(){
 if(working)return false;
 hand(null);
 if(mode==='service'){await finishService();return true;}
 if(mode==='wheel'&&lift){
  working=true;
  if(step===2&&axle){await putBackWheel();}
  if(serviceCart)await stowCart();let h=lift;if(serviceLift)await lowerServiceLift();else await descendPortableJack(500);applyLift(0);lift=0;working=false;
 }
 if(mode==='door'&&door&&doorStage>0){
   working=true;
   if(doorRemoved){doorStyle(selectedDoorStyle());door.visible=true;await tweenPose(door,doorPose(true),450);doorRemoved=false;removeStand();}
   await tweenPose(door,doorPose(false),440);await closeRearAccess();doorStage=0;rebuildStickers();working=false;
 }
 if(detached){detached.removeFromParent();detached=null;}step=0;axle=null;jackWheel=null;wheelFocus=0;applyCamera();draw();return true;
}
async function changeMode(m){
 if(loading||working)return;
 if(openPanel)await closePanel();
 if(lights)setLightsOff();
 if(m==='service'||m==='wheel'){
  const tow=accessoryObjects[towTypes.find(t=>accessoryObjects[t])];
  if(tow?.userData.deployed){working=true;await stowEquipment(tow);working=false;}
 }
 if(m!=='service')directService=false;
 if(mode==='test'&&m!=='test'&&workCargo&&!workCargo.loaded){workCargo.dispose();workCargo=null;workFrame=null;}
 if(mode==='extra'&&m!=='extra'&&rearGateOpen()){working=true;await closeRearAccess(true);working=false;}
 // A two-post lift is already the wheel-work station. Move between service
 // and wheel tools without changing support equipment or lowering the car.
 if(serviceLift&&lift&&((mode==='service'&&m==='wheel')||(mode==='wheel'&&m==='service'))){
  hand(null);clearCanvasGesture();working=true;
  if(mode==='wheel'&&step===2&&axle){await putBackWheel();}
  if(serviceCart)await stowCart();mode=m;modeGeneration++;step=m==='wheel'?1:0;axle=null;wheelFocus=0;paintPick=null;stickerPick=null;lastSpinFrame=0;announce('');renderUI();await setView('serviceLift');if(m==='service'&&serviceRig?.canSuspend&&!physicalLiftService())await showCart('suspension');working=false;renderUI();return;
 }
 if(mode===m){if(mode!=='home')await cancelRepair();return;}
 if(sleeperOpen){working=true;await closeSleeperView();working=false;}
 if(lift||doorStage>0||mode==='service'){if(!await finishCurrentRepair())return;}
 if(serviceLift)clearServiceGear();
 if(mode==='test'&&m!=='test'&&state.name==='tracked-excavator')closeExcavatorDemo();
 clearCanvasGesture();resetEdits();mode=m;modeGeneration++;step=0;stickerPick=null;announce('');if(mode==='extra'&&!allowedExtras().some(t=>extraZone(t)===extraArea))extraArea=allowedExtras().some(t=>extraZone(t)==='front')?'front':'roof';paintPick=null;paintProgress=0;paintAt.last=0;paintLast=null;hand(null);
 if(jack){jack.removeFromParent();dispose(jack);jack=null;}
 if(mode==='wheel')makeJack();
 lastSpinFrame=0;if(spinning())schedule();
 working=true;renderUI();await setView(mode==='home'?'home':mode==='service'?'serviceLift':mode==='door'?doorView():mode==='test'?(state.name==='tracked-excavator'?'excavator':'side'):mode==='extra'?extraArea:'side');if(mode==='extra'&&extraArea==='rear'&&state.extra.includes('sleeper'))await openSleeperView();working=false;renderUI();
 if(mode==='wheel'&&jack)showHandOnce('raiseJack',jack.position);
}
function button(content,label,on,cls,opts={}){
 const b=document.createElement('button');
 b.type='button';
 b.className=cls;
 b.innerHTML=content;
 b.setAttribute('aria-label',label);
 b.disabled=!!opts.disabled;
 b.classList.toggle('sel',!!opts.selected);
 b.onclick=()=>on();
 return b;
}
function dragTarget(kind){if(kind.startsWith('service:')){let k=kind.split(':')[1];if(k.startsWith('strut-')){const node=serviceRig?.suspension.find(d=>d.key===k.slice(6))?.node;return node?project(node.getWorldPosition(new THREE.Vector3())):null;}const pt=serviceRig?.point(k);return pt?project(pt):null;}if(kind==='door'&&door){let p=door.position.clone(),q=door.quaternion.clone(),pose=doorPose(true);door.position.copy(pose.p);door.rotation.copy(pose.r);door.updateWorldMatrix(true,true);let v=doorCenter();door.position.copy(p);door.quaternion.copy(q);door.updateWorldMatrix(true,true);return project(v);}if(kind.startsWith('extra:'))return project(car.localToWorld(attachPoint(kind.split(':')[1])));return null}
function bindShelfScroll(shelf){
 const vertical=()=>getComputedStyle(shelf).flexDirection==='column';
 let start=null;
 // A swipe starting between parts or over a locked hitch still scrolls.
 shelf.addEventListener('pointerdown',e=>{if(e.target.closest('.work-part:not([disabled])')||e.button!==0)return;e.preventDefault();shelf.setPointerCapture(e.pointerId);start={id:e.pointerId,x:e.clientX,y:e.clientY};});
 shelf.addEventListener('pointermove',e=>{if(!start||start.id!==e.pointerId)return;if(vertical())shelf.scrollTop-=e.clientY-start.y;else shelf.scrollLeft-=e.clientX-start.x;start.x=e.clientX;start.y=e.clientY;});
 const end=e=>{if(start?.id===e.pointerId)start=null;};shelf.addEventListener('pointerup',end);shelf.addEventListener('pointercancel',end);shelf.addEventListener('lostpointercapture',end);
 shelf.addEventListener('wheel',e=>{if(vertical()||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;if(shelf.scrollWidth>shelf.clientWidth){shelf.scrollLeft+=e.deltaY;e.preventDefault();}},{passive:false});
}
function bindWorkbenchPart(b,shelf,on,kind){
 // This shelf is a pointer gesture surface. Pointer-up is the sole commit for
 // taps, drags and swipes; the browser's subsequent compatibility click is
 // ignored even if renderUI replaced the old button under the pointer.
 // Keyboard/assistive-technology activation has no pointer type/detail and
 // remains available through the normal native button click.
 b.onclick=e=>{if(e.detail!==0||e.pointerType){e.preventDefault();return;}if(!working&&!b.disabled)on();};
 let gesture=null;
 const vertical=()=>getComputedStyle(shelf).flexDirection==='column';
 const stopGhost=()=>{$('#ghost').hidden=true;$('#dropRing').hidden=true;};
 b.addEventListener('pointerdown',e=>{if(working||loading||orbitGesture||b.disabled||e.button!==0||!e.isPrimary||gesture)return;e.preventDefault();b.setPointerCapture(e.pointerId);gesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,axis:vertical()?'y':'x',mode:null};});
 b.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;let q=gesture,dx=e.clientX-q.x,dy=e.clientY-q.y;
  if(!q.mode&&Math.hypot(dx,dy)>16){let along=q.axis==='x'?Math.abs(dx):Math.abs(dy),across=q.axis==='x'?Math.abs(dy):Math.abs(dx);q.mode=kind&&across>along*1.1?'drag':'scroll';}
  if(q.mode==='scroll'){if(q.axis==='x')shelf.scrollLeft-=e.clientX-q.lastX;else shelf.scrollTop-=e.clientY-q.lastY;}
  if(q.mode==='drag'){
   if(!('target' in q)){
    q.target=dragTarget(kind);
    if(q.target){
     const ring=$('#dropRing');
     ring.style.left=q.target.x+'px';ring.style.top=q.target.y+'px';ring.hidden=false;
    }
   }
   let g=$('#ghost');g.hidden=false;g.innerHTML=b.querySelector('img')?.outerHTML||b.innerHTML;g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';g.style.width='104px';g.style.height='104px';}
  q.lastX=e.clientX;q.lastY=e.clientY;
 });
 const end=(e,cancel=false)=>{if(!gesture||gesture.id!==e.pointerId)return;let q=gesture;gesture=null;stopGhost();if(cancel||working||loading||!b.isConnected||q.mode==='scroll')return;
  if(!q.mode){if(Math.hypot(e.clientX-q.x,e.clientY-q.y)<=20)on();return;}let r=sceneEl.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
  let x=e.clientX-r.left,y=e.clientY-r.top;
  if(kind.startsWith('paint:')){choosePaint(kind.slice(6));paintAt(x,y,true);clearCanvasGesture();return;}
  if(kind.startsWith('sticker:')){let k=kind.split(':')[1];stickerPick=k;placeSticker(k,x,y);renderUI();return;}

  if(kind==='door'||kind.startsWith('extra:')||kind.startsWith('service:')){let p=dragTarget(kind);if(p&&Math.hypot(x-p.x,y-p.y)>Math.max(92,r.width*.21))return;}
  on();
 };
 b.addEventListener('pointerup',e=>end(e));b.addEventListener('pointercancel',e=>end(e,true));b.addEventListener('lostpointercapture',e=>end(e,true));
}
let leaving=false;
async function cancelRepair(){
 if(pajero?.active)return leavePajero();
 if(mode==='home'&&openPanel&&!working)return closePanel();
 if(leaving||loading||mode==='home')return;
 // Never interrupt a physical transfer halfway. A single tap during motion
 // commits the return as soon as the current operation has settled.
 leaving=true;
 const token=gen,finish=$('#finish');
 finish.disabled=true;
 finish.setAttribute('aria-busy','true');
 sound();
 try{
  while(working&&gen===token)await new Promise(requestAnimationFrame);
  if(gen===token&&!loading&&mode!=='home')await changeMode('home');
 }finally{
  leaving=false;finish.disabled=false;finish.removeAttribute('aria-busy');
 }
}
const partCache=new Map();
function photographPart(obj,angle=0,large=false,elevation=null,fixedSize=null,inspection=false){
 let ss=new THREE.Scene();ss.environment=world.environment;ss.environmentIntensity=inspection?1.12:.85;let cc=new THREE.OrthographicCamera(-1,1,1,-1,.01,30),light=new THREE.HemisphereLight(0xfffaf0,0xc0c7c7,inspection?1.45:.90),sun=new THREE.DirectionalLight(0xfff4dd,inspection?2.45:2.3);sun.position.set(-5,7,3);ss.add(light,sun,obj);obj.updateMatrixWorld(true);
 let bb=new THREE.Box3().setFromObject(obj),s=bb.getSize(new THREE.Vector3()),c=bb.getCenter(new THREE.Vector3()),size=fixedSize||Math.max(s.x,s.y,s.z)*.65;
 cc.left=-size;cc.right=size;cc.top=size;cc.bottom=-size;cc.position.copy(c).add(elevation===null?new THREE.Vector3(-6*Math.cos(angle),2.3,6*Math.sin(angle)+.35):new THREE.Vector3(-6*Math.cos(angle)*Math.cos(elevation),6*Math.sin(elevation),6*Math.sin(angle)*Math.cos(elevation)));cc.lookAt(c);cc.updateProjectionMatrix();
 let n=large?192:112,rt=new THREE.WebGLRenderTarget(n,n,{depthBuffer:true});rt.texture.colorSpace=THREE.SRGBColorSpace;let old=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.clear();renderer.render(ss,cc);let pixels=new Uint8Array(n*n*4);renderer.readRenderTargetPixels(rt,0,0,n,n,pixels);renderer.setRenderTarget(old);rt.dispose();
 let c2=document.createElement('canvas');c2.width=c2.height=n;let ctx=c2.getContext('2d'),im=ctx.createImageData(n,n);for(let y=0;y<n;y++)im.data.set(pixels.subarray((n-1-y)*n*4,(n-y)*n*4),y*n*4);ctx.putImageData(im,0,0);
 if(!large)return c2.toDataURL();
 let minX=n,minY=n,maxX=-1,maxY=-1;for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(im.data[(y*n+x)*4+3]>25){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 if(maxX<minX)return c2.toDataURL();
 if(fixedSize){let out=document.createElement('canvas');out.width=out.height=n;let w=maxX-minX+1,h=maxY-minY+1;out.getContext('2d').drawImage(c2,minX,minY,w,h,Math.round((n-w)/2),Math.max(0,n-h-6),w,h);return out.toDataURL();}
 let margin=7,minx=Math.max(0,minX-margin),miny=Math.max(0,minY-margin),maxx=Math.min(n,maxX+margin+1),maxy=Math.min(n,maxY+margin+1),out=document.createElement('canvas');out.width=maxx-minx;out.height=maxy-miny;out.getContext('2d').drawImage(c2,minx,miny,out.width,out.height,0,0,out.width,out.height);return out.toDataURL(); 
}
function partPhoto(kind,t){
 if(!renderer||!car)return '';let key=kind==='wheel'?state.name+kind+t+(t==='original'?(axle||'front'):''):state.name+kind+t+(kind==='door'?(state.color||'stock')+'_'+(door?.name||''):kind==='oldwheel'?axle:kind==='extra'&&t==='sparecarrier'?currentSpareProfile().signature:'');if(kind==='extra'&&['rackspare','bedspares'].includes(t))key+=':'+spareProfileForRoof().signature;if(partCache.has(key))return partCache.get(key);
 let obj,uri='';
 try{if(kind==='wheel'){if(t==='original'){let list=wheelMeta[axle||'front']?.length?wheelMeta[axle||'front']:wheelMeta.rear;let a=newVehicles[state.name]?list?.reduce((a,b)=>a.pos.x<b.pos.x?a:b):list?.[0];if(a){obj=a.original.clone(true);obj.visible=true;obj.position.set(0,0,0);obj.scale.multiplyScalar(.48/Math.max(.01,a.r));obj.traverse(m=>{if(m.isMesh)m.material=Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone()});}}else if(hasDetailedOffroad(state.name,t)||diverseWheelLabels[state.name]?.[t]){let a=wheelMeta[axle||'front']?.[0]||wheelMeta.rear?.[0];obj=roadWheelGeometry(.48*wheelFitRatio(t),a?.r?a.width*.48/a.r:.27,t);}else obj=wheelGeometry(.48*wheelFitRatio(t),.25,t);}else if(kind==='oldwheel'&&detached){obj=detached.clone(true);obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.traverse(m=>{if(m.isMesh)m.material=Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone()})}else if(kind==='extra'){obj=makeExtra(t);if(t==='rooftent'||t==='bogtipper'||t==='lighttower')obj.userData.pose(.78);obj.position.set(0,0,0)}else if(kind==='door'&&door){
 obj=cloneDoorForPhoto(THREE,door,state.name,t);const sprayClones=[];obj.traverse(o=>{if(o.userData.sprayOverlay)sprayClones.push(o);});for(const o of sprayClones)o.removeFromParent();}

 if(obj){uri=photographPart(obj,kind==='door'?(doorView()==='rear'?-1.35:doorView()==='front'?1.35:doorView()==='roof'?.15:String(t).startsWith('swing-')?.45:0):kind==='extra'?(t==='sleeper'?-.55:towTypes.includes(t)?-.40:extraZone(t)==='rear'?-1.10:extraZone(t)==='front'?1.10:.50):kind==='wheel'?-0.58:0,true,t==='sleeper'?.38:null,kind==='wheel'?.71:null);if(kind!=='door'&&kind!=='oldwheel'&&!(kind==='wheel'&&t==='original'))dispose(obj);else obj.traverse(m=>{if(m.isMesh){if(m.userData.doorBuilt)m.geometry.dispose();(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose())}});}
 }catch(e){console.warn('part thumbnail',e);}
 let result=uri?'<img src="'+uri+'" alt="" draggable="false">':kind==='wheel'?wheelIcon(t):kind==='extra'?extraIcon(t):doorIcon('#4a99b6');partCache.set(key,result);return result
}
function snapshotCar(){let bg=world.background,oldWorkshopVisible=workshop.group.visible,site=excavatorController?.site;if(site){site.terrain.visible=false;site.loadGroup.visible=false;}try{workshop.group.visible=false;world.background=null;draw();let c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;let x=c.getContext('2d',{willReadFrequently:true});x.drawImage(canvas,0,0);let dat=x.getImageData(0,0,c.width,c.height).data,minX=c.width,minY=c.height,maxX=0,maxY=0;for(let y=0;y<c.height;y+=2)for(let i=0;i<c.width;i+=2){if(dat[(y*c.width+i)*4+3]>35){minX=Math.min(minX,i);minY=Math.min(minY,y);maxX=Math.max(maxX,i);maxY=Math.max(maxY,y);}}if(maxX<=minX||maxY<=minY)return null;let out=document.createElement('canvas');out.width=240;out.height=Math.ceil((maxY-minY)/(maxX-minX)*240);out.getContext('2d').drawImage(c,minX,minY,maxX-minX,maxY-minY,0,0,240,out.height);return out.toDataURL('image/webp',.88)}catch{return null}finally{if(site){site.terrain.visible=true;site.loadGroup.visible=true;}workshop.group.visible=oldWorkshopVisible;world.background=bg;draw()}}

function explicitStickerRoof(o){
 const n=o.name||'',m=(Array.isArray(o.material)?o.material:[o.material]).map(a=>a?.name||'');
 return n==='Taiga_Porcelain'||n==='Vehicle_Paint_White'&&m.includes('Paint_White')||n==='camper-van_roof_top'&&m.some(a=>a==='camper-van_paint_accent_x');
}
function refreshStickerSurfaces(){
 stickerSurface=paintSurface.filter(o=>!o.userData.mirrorMounted);if(!car)return;
 car.traverse(o=>{if(o.isMesh&&explicitStickerRoof(o)&&!stickerSurface.includes(o))stickerSurface.push(o)});
}
function stickerRoofFacing(local,normal,s){
 // The actual picked face must be exterior/upward. This handles roofs baked into a legacy body UV atlas.
 return normal.y>.72&&local.y>carBox.max.y-s.y*.30;
}
function clearStickers(){for(let o of stickerMeshes){o.removeFromParent();o.geometry.dispose();o.material.dispose()}stickerMeshes=[];}
function rebuildStickers(){
 clearStickers();if(!car)return;car.updateMatrixWorld(true);
 state.stickers.forEach((rec,index)=>{
  const legacy=state.name==='pajero-iv-2011-original',candidates=[...new Set([...pajeroPaintAliases(rec.mesh).map(n=>stickerSurface.find(o=>o.name===n)),...stickerSurface.filter(o=>o.userData.vinishSplitSource===rec.mesh)])].filter(m=>m?.geometry&&isVisibleMesh(m));if(!candidates.length)return;
  let p=car.localToWorld(new THREE.Vector3(...rec.pos)),n=new THREE.Vector3(...rec.normal).transformDirection(car.matrixWorld).normalize();
  try{let geo=null,mesh=null;for(const m of candidates){geo=surfaceDecal(THREE,m,p,n,rec.size);if(geo){mesh=m;break;}}if(!geo&&legacy){let best=null,dist=Infinity;for(const m of candidates){const a=reprojectSurfacePoint(THREE,m,p,n);if(a&&a.point.distanceToSquared(p)<dist){dist=a.point.distanceToSquared(p);best={m,a};}}if(best){mesh=best.m;geo=surfaceDecal(THREE,mesh,best.a.point,best.a.normal,rec.size);}}if(!geo||!mesh)return;
   let m=new THREE.MeshStandardMaterial({map:stickerTile(rec.kind).tex,transparent:false,alphaTest:.10,alphaToCoverage:true,depthTest:true,depthWrite:true,side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,roughness:.7,metalness:0});let o=new THREE.Mesh(geo,m);o.userData.sticker=index;o.userData.workshopShadowChecked=true;o.castShadow=false;o.receiveShadow=true;mesh.add(o);stickerMeshes.push(o);
  }catch(e){console.warn('sticker',e)}
 });draw();
}
function chooseSticker(k){stickerPick=k;hand(null);sound();renderUI();suggestPanel(380);announce(k==='eraser'?'Коснись наклейки, чтобы убрать':'Коснись кузова, чтобы наклеить');}
function stickerRay(x,y){
 let r=sceneEl.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x/r.width*2-1,-y/r.height*2+1),camera);return ray;
}
function isVisibleMesh(o){while(o){if(!o.visible)return false;o=o.parent}return true}
function placeSticker(k,x,y){
 if(!car||mode!=='sticker'||working||!k)return;let ray=stickerRay(x,y);
 if(k==='eraser'){let hit=ray.intersectObjects(stickerMeshes,true).find(h=>isVisibleMesh(h.object)),surface=ray.intersectObject(car,true).find(h=>isVisibleMesh(h.object)&&h.object.userData.sticker===undefined&&!h.object.userData.sprayOverlay);if(hit&&(!surface||hit.distance<=surface.distance+.004)){rememberEdit();state.stickers.splice(hit.object.userData.sticker,1);rebuildStickers();persist();sound('done')}return}
 const record=stickerRecord(k,ray);
 if(!record){suggestPanel();return;}
 hideTarget();rememberEdit();state.stickers.push(record);
 if(state.stickers.length>24)state.stickers.shift();
 rebuildStickers();persist();sound('done');burst();
}
function stickerRecord(k,ray){
 const hit=panelHit(ray);
 if(!hit||!stickerSurface.includes(hit.object)||!hit.face)return;
 const mesh=hit.object,mat=Array.isArray(mesh.material)?mesh.material[hit.face.materialIndex||0]:mesh.material;
 // Respect the first visible surface: never attach THROUGH glazing, bars or trim.
 if(!mat||/glass|window|windshield|frit|rack|trim|rubber|tire|rim|seat|interior|headliner|skin|carpet/i.test(mat.name||''))return;
 let local=car.worldToLocal(hit.point.clone()),n=hit.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)),s=carBox.getSize(new THREE.Vector3()),inv=car.matrixWorld.clone().invert();
 const normalLocal=n.clone().transformDirection(inv),roof=stickerRoofFacing(local,normalLocal,s);
 if(explicitStickerRoof(mesh)&&!roof)return;
 let pd=paintData.find(d=>d.mesh===mesh||d.mat===mat);
 if(pd?.mask&&hit.uv){
  let ix=Math.round(THREE.MathUtils.clamp(hit.uv.x,0,1)*(pd.w-1)),iy=Math.round(THREE.MathUtils.clamp(hit.uv.y,0,1)*(pd.h-1)),i=iy*pd.w+ix;
  if(pd.mask[i]<.40){
   // Legacy cream/white roof UVs may be outside the body-colour paint mask.
   // Only accept a light solid texel on an upward-facing high panel; dark rack/roof glass remains forbidden.
   const pix=pd.base?.data,off=4*i;
   if(!roof||!pix||pix[off+3]<230||Math.min(pix[off],pix[off+1],pix[off+2])<100)return;
  }
 }
 const hood=(state.name==='tundra-6x6'||state.name===PUBLIC_PAJERO||state.name==='taiga-4x4'||state.name==='toros-4x4'||state.name==='shaman-8x8')&&serviceRig?.partAt(mesh)==='hood'&&normalLocal.y>.72;
 const outward=hood||(Math.abs(local.x)>s.x*.31&&normalLocal.x*Math.sign(local.x)>.20)||(local.z>carBox.max.z-s.z*.22&&normalLocal.z>.20)||(local.z<carBox.min.z+s.z*.18&&normalLocal.z<-.20)||roof;
 if(!outward)return;
 const size=roof?THREE.MathUtils.clamp(s.x*.43,.38,.86):THREE.MathUtils.clamp(s.x*.36,.32,.74);
 return {kind:k,mesh:(pajero&&hit.object.userData.vinishSplitSource)||hit.object.name,pos:local.toArray(),normal:n.transformDirection(inv).toArray(),size};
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
  let uri=photographPart(obj,a==='front'?1.40:a==='rear'?-1.40:-.12,true,a==='roof'?1.43:.20,null,true);photo='<span class="zone-photo zone-photo-'+a+'"><img src="'+uri+'" alt="" draggable="false"><span class="zone-mark" aria-hidden="true"></span></span>';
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
async function chooseExtraArea(a){if(working||mode!=='extra')return;working=true;if(sleeperOpen&&a!=='rear')await closeSleeperView();if(a!=='rear'&&rearGateOpen())await closeRearAccess(true);extraArea=a;renderUI();await setView(a);if(a==='rear'&&state.extra.includes('sleeper'))await openSleeperView();working=false;renderUI();}
const toolCache=new Map();
function gateActionPhoto(){let key='gate-open:'+state.name;if(toolCache.has(key))return toolCache.get(key);let result=icons.car;
 const gate=accessoryObjects.sparecarrier?.getObjectByName('RearSpareSwingGate');if(gate){try{let o=gate.clone(true);o.position.set(0,0,0);o.rotation.set(0,-.8,0);o.traverse(m=>{if(m.isMesh)m.material=Array.isArray(m.material)?m.material.map(x=>x.clone()):m.material.clone()});result='<img alt="" draggable="false" src="'+photographPart(o,-1.2,true,.25)+'">';o.traverse(m=>{if(m.isMesh)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>x.dispose())});}catch{}}
 toolCache.set(key,result);return result;
}
function lampTool(on=false){
 let g=new THREE.Group(),shell=beveledBlock(.37,.70,.70,0x29343b,.085,.38,.32);shell.position.x=.04;g.add(shell);
 const ring=(r1,r2,z,c,m=.55)=>{let o=new THREE.Mesh(new THREE.TorusGeometry(r1,r2,14,64),material(c,m,.23));o.rotation.y=Math.PI/2;o.position.x=z;g.add(o);return o};
 let body=cyl(.34,.36,.29,0x3e4a4b,48);body.rotation.z=Math.PI/2;body.position.x=.025;g.add(body);
 ring(.326,.038,-.135,0xbec4c4,.85);ring(.272,.020,-.168,0x454f56,.65);ring(.290,.012,-.184,0x9ca8a7,.7);
 // Reflector cone, projector lens and mounting lugs.
 const reflector=new THREE.Mesh(new THREE.CylinderGeometry(.278,.115,.16,48,1,true),material(0xb9c8c8,.92,.19));reflector.rotation.z=Math.PI/2;reflector.position.x=-.075;g.add(reflector);
 for(let i=0;i<12;i++){let a=i*Math.PI/6;let facet=beveledBlock(.072,.10,.018,0xd7e2e0,.006,.78,.2);facet.position.set(-.15,Math.cos(a)*.235,Math.sin(a)*.235);facet.rotation.x=a;g.add(facet)}
 const lens=new THREE.Mesh(new THREE.SphereGeometry(.154,40,20),new THREE.MeshPhysicalMaterial({color:on?0xffefad:0xc2dddd,roughness:.16,metalness:.18,clearcoat:1,emissive:on?0xffd26f:0x10201e,emissiveIntensity:on?1.7:.03}));lens.scale.set(.36,1,1);lens.position.x=-.181;g.add(lens);
 ring(.167,.013,-.179,on?0xeed494:0xa7bab8,.72);
 for(let y of [-.30,.30]){const tab=beveledBlock(.11,.12,.13,0x4c575c,.018,.42,.42);tab.position.set(.07,y,.30);g.add(tab)}
 let plug=beveledBlock(.14,.24,.21,0x253139,.022,.18,.52);plug.position.set(.27,0,-.07);g.add(plug);
 return g;
}
function sprayTool(color='#cf6546'){
 let g=new THREE.Group(),grip=beveledBlock(.24,.51,.28,0x39464a,.044,.18,.61),body=beveledBlock(.62,.24,.28,0xaab4b7,.05,.65,.25);
 grip.position.set(-.10,.23,0);grip.rotation.z=-.20;body.position.set(.075,.57,0);g.add(grip,body);
 for(let i=0;i<6;i++){let rib=beveledBlock(.043,.047,.29,color,.01,.15,.55);rib.position.set(-.205+i*.011,.075+i*.073,0);rib.rotation.z=-.20;g.add(rib);}
 let ferrule=cyl(.075,.07,.15,0xc0ad72,32);ferrule.position.set(-.12,-.07,0);g.add(ferrule);
 let cup=cyl(.24,.17,.48,0xe4e4da,40);cup.material=material(0xe4e4da,.05,.34);cup.position.set(-.05,.96,0);g.add(cup);
 let contents=cyl(.215,.169,.30,color,40);contents.position.set(-.05,.85,0);contents.material=material(color,.12,.45);contents.scale.set(1.015,1,1.015);g.add(contents);
 let cap=cyl(.245,.245,.077,0x4a5a60,40);cap.position.set(-.05,1.235,0);g.add(cap);
 for(let i=0;i<18;i++){let a=i*Math.PI/9,rib=box(.024,.046,.026,0x69787c,-.05+Math.cos(a)*.239,1.235,Math.sin(a)*.239);rib.rotation.y=-a;g.add(rib)}
 let adapter=cyl(.105,.080,.16,0x9caeb2,32);adapter.position.set(-.05,.733,0);g.add(adapter);
 function barrel(r,h,x,c,metal=.6){let o=cyl(r,r,h,c,32);o.material=material(c,metal,.26);o.rotation.z=Math.PI/2;o.position.set(x,.57,0);g.add(o);return o}
 barrel(.125,.14,.445,0x66767d);barrel(.095,.16,.57,0xb6c1c3);barrel(.065,.04,.665,0xc3ac6e);
 for(let i=0;i<14;i++){let a=i*Math.PI/7,b=box(.045,.018,.016,0x89979b,.46,.57+Math.cos(a)*.127,Math.sin(a)*.127);b.rotation.x=a;g.add(b)}
 const opening=cyl(.026,.026,.008,0x202c32,24);opening.rotation.z=Math.PI/2;opening.position.set(.69,.57,0);g.add(opening);
 let trigger=beveledBlock(.075,.31,.095,0x9ca8a7,.018,.76,.31);trigger.position.set(.20,.36,0);trigger.rotation.z=.27;g.add(trigger);
 let guard=tube([.30,.57,0],[.35,.20,0],.025,0x59666e);g.add(guard,tube([.35,.20,0],[-.045,.16,0],.025,0x59666e));
 let screw=barrel(.08,.14,-.305,0x46585d);screw.material=material(0x46585d,.44,.32);
 return g;
}
function jackTool(professional=false){const pads=[-1,1].flatMap(z=>[-1,1].map(x=>new THREE.Vector3(x*.23,.22,z*.34))),rig=makeChassisJacks(THREE,{pads,baseW:.17,baseD:.22,clear:()=>true},{professional});rig.pose(1,professional?.32:.18,0,1);return rig.group;}
function toolPhoto(id,arg){let key=id+':'+arg;if(toolCache.has(key))return toolCache.get(key);let result;
 try{let obj=id==='spray'?sprayTool(arg):id==='jack'?jackTool():id==='lamp'?lampTool(arg==='on'):null;
 if(obj){let uri=photographPart(obj,id==='spray'?2.15:-.65,true,.30,null,true);result='<img src="'+uri+'" alt="" draggable="false">';dispose(obj);}
 }catch(e){console.warn('tool photo',e)}
 result ||= id==='spray'?icons.paint:id==='lamp'?icons.lamp:icons.jack;toolCache.set(key,result);return result;
}
function workToolPhoto(){
 const k=state.name+'work';if(partCache.has(k))return partCache.get(k);
 let obj=workController?.part?.clone(true),photo=icons.mission;
 if(state.name==='school-bus'&&workController){obj=new THREE.Group();for(const n of ['Door_a','Door_b']){let leaf=workController.joints.get(n)?.clone(true);if(leaf)obj.add(leaf);}}
 if(obj){try{obj.position.set(0,0,0);photo='<img src="'+photographPart(obj,state.name==='school-bus'?0:-.65,true,state.name==='school-bus'?.10:.30)+'" alt="" draggable="false">';}catch(e){console.warn('work part',e);}}
 partCache.set(k,photo);return photo;
}
function workPartHit(o){if(!o||!workController)return false;return [...workController.joints.values()].some(j=>hasAncestor(o,j));}
async function testWorkVehicle(){
 if(!workController||working)return;
 if(garageWorkLoadKind(state.name)&&state.service?.workLoad){await toggleWorkCargo();return;}
 if(mode!=='test'){await changeMode('test');if(mode!=='test'||working)return;}
 const controller=workController,hadSpin=activeSpin;working=true;tractorDriving=true;hand(null);renderUI();
 const deckFocus=controller.joints.has('Future_Load');
 workFrame=new THREE.Box3();
 for(let i=0;i<=12;i++){
  controller.pose(i/12);
  if(deckFocus){for(const k of ['Future_Turret','Future_Load'])workFrame.union(new THREE.Box3().setFromObject(controller.joints.get(k)));}
  else workFrame.union(controller.bounds());
 }
 controller.restore();
 if(deckFocus)workFrame.expandByScalar(.35); // show both pickup/placement trays and the complete arm
 await setView(deckFocus?'futureWorkDeck':controller.view);sound('start');
 await anim(controller.duration,(_,p)=>controller.pose(p));
 controller.restore();workFrame=null;await smoothServiceRefit();tractorDriving=false;working=false;renderUI();sound('done');if(hadSpin)schedule();
}
function workCargoPhoto(kind){if(kind==='crawler')return pic('rock-crawler');return icon('<path d="M11 70L25 46 39 48 50 25 65 40 77 44 91 70Z" fill="#8d8879" stroke="#595e59" stroke-width="4" stroke-linejoin="round"/><path d="M24 64l8-10 10 5 7-14 14 9 10-1 8 12" stroke="#b6b09b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M11 75H91" stroke="#626b68" stroke-width="3" stroke-linecap="round"/>');}
async function ensureWorkCargo(restored=false){if(workCargo)return workCargo;const kind=garageWorkLoadKind(state.name);if(!kind||!workController)return null;workCargo=await createGarageWorkCargo(THREE,state.name,{root,car,rig:workController,anim,draw,view:setView,load:async n=>{$('#loading').hidden=false;try{return await loader.loadAsync('assets/models/'+n+'.glb');}finally{$('#loading').hidden=!loading;}},dispose,setFrame:b=>{workFrame=b;}},restored);return workCargo;}
async function toggleWorkCargo(){if(!workController||working||!garageWorkLoadKind(state.name))return;if(mode!=='test'){await changeMode('test');if(mode!=='test'||working)return;}const kind=garageWorkLoadKind(state.name);working=true;tractorDriving=true;hand(null);renderUI();sound('start');try{const session=await ensureWorkCargo(state.service?.workLoad===kind);if(!session)return;if(session.loaded){await session.unload();delete state.service.workLoad;}else{await session.load();state.service.workLoad=kind;}persist();sound('done');}catch(e){console.warn('garage work cargo',e);if(workCargo){workCargo.dispose();workCargo=null;}workController.restore();car.position.z=0;workFrame=null;if(state.service?.workLoad===kind){try{await ensureWorkCargo(true);}catch(recovery){console.warn('work cargo recovery',recovery);}}announce('Попробуй ещё раз');}finally{tractorDriving=false;working=false;workFrame=workCargo&&!workCargo.loaded?workFrame:null;applyCamera();renderUI();draw();}}
const toolNames={paint:'Краска',sticker:'Наклейки',wheel:'Колёса',door:'Двери',extra:'Детали',service:'Ремонт',test:'Работа',light:'Фары'};
const colorNames=['Красный','Жёлтый','Зелёный','Синий','Фиолетовый','Оранжевый','Белый','Чёрный'];
function currentTools(){
 const menu=[];
 if(state.name!==LOCAL_III&&paintSurface.length)menu.push('paint','sticker');
 if(state.name!=='tracked-excavator'&&newVehicles[state.name]?.wheel!==false&&(wheelMeta.front?.length||wheelMeta.rear?.length))menu.push('wheel');

 if(allowedExtras().length)menu.push('extra');
 if(canServiceLift()||serviceRig?.hasBay||bedRig||rearSeat||serviceRig?.cabInside)menu.push('service');
 if(workController||['tracked-excavator','loader-tractor','fleet-tractor'].includes(state.name)||state.name==='tractor'&&accessoryObjects.plow)menu.push('test');
 if(canLight())menu.push('light');
 return menu;
}
function dashboard(activity){
 const home=activity==='home';
 giftEntry.hidden=!(home&&holidaySeason()&&!galleryPreview&&car&&!loading&&!missionRuntime&&!arActive);giftEntry.disabled=working||loading;
 tray.setAttribute('aria-busy',String(working||loading));
 $('#game').dataset.activity=activity;
 const title=$('#finish');
 title.disabled=loading||leaving;
 title.hidden=home;
 if(!home && title.dataset.mode!==activity){
  title.dataset.mode=activity;
  title.innerHTML=toolArt(activity);
  labelButton(title,toolNames[activity]);
  title.insertAdjacentHTML('beforeend',menuArt.close);
  title.setAttribute('aria-description',toolNames[activity]+' — закрыть инструмент');
 }
 $('#undo').hidden=activity!=='paint'&&activity!=='sticker';
 $('#undo').disabled=working||loading||!edits.length;
 for(const b of $$('#main-menu button,#settings'))b.disabled=working||loading;
}
function areas(){const extras=allowedExtras();return ['front','rear','roof'].filter(a=>extras.some(t=>extraZone(t)===a));}
function startActivity(m){
 if(working||loading)return;
 sound();
 if(m==='light'){launchWorkshopAction('light');return;}
 openTool(m,m==='extra'?areas()[0]:null);
}
function openTool(m,a){if(working||loading)return;if(m==='wheel'&&pajero)return enterPajero('wheel');if(m==='extra'&&a){if(mode==='extra'&&extraArea!==a){chooseExtraArea(a);return;}extraArea=a;}changeMode(m);}
function refreshLabNav(){const ready=!galleryPreview&&!localBooting&&!working&&!loading&&mode==='home'&&!missionRuntime&&activeMission===null&&!arActive;for(const link of document.querySelectorAll('#garage-lab-links a')){link.setAttribute('aria-disabled',String(!ready));link.tabIndex=ready?0:-1;}}
const rackArrowIcon=dir=>icon(`<path d="M${dir<0?'60 23L32 50l28 27':'40 23l28 27-28 27'}" stroke="#37666d" fill="none" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`);
function renderWorkshopActions(single){const ui=$('#sceneAction');ui.replaceChildren();ui.hidden=mode==='home'||galleryPreview||!car||loading||!!missionRuntime;if(ui.hidden)return;
 const left=document.createElement('div'),right=document.createElement('div');left.className='rack-nav';right.className='scene-tools';ui.append(left,right);
 if(single){
  single.classList.replace('work-part','scene-tool');
  right.append(single);
 }
 if(mode==='extra'){
  const t=state.extra.find(t=>equipment[t]&&extraZone(t)===extraArea);
  if(t){
   const down=!!accessoryObjects[t]?.userData.deployed;
   const arrow=t==='snowblower'?'M38 26L76 50L38 74Z':down?'M41 23H59V51H78L50 81L22 51H41Z':'M41 77H59V49H78L50 19L22 49H41Z';
   const glyph=icon('<circle cx="50" cy="50" r="46" fill="#178362"/><path fill="#fff" d="'+arrow+'"/>');
   const action=button(glyph,equipment[t].actions[down?1:0],()=>useEquipment(t),'scene-tool',{disabled:working});
   action.title=action.getAttribute('aria-label');right.append(action);
  }
 }
 if(mode==='wheel'&&step===0&&canServiceLift())right.append(button(servicePhoto('lift'),'Поднять подъёмником',raiseServiceLift,'scene-tool',{disabled:working}));
 if(mode==='service'&&!directService&&!lift&&canServiceLift()&&!serviceRig?.hasHood&&!serviceRig?.hasDoors)right.append(button(servicePhoto('lift'),'Поднять машину',raiseServiceLift,'scene-tool',{disabled:working}));
 if(mode==='wheel'&&step===2&&serviceCart?.kind==='wheel-service'&&wheelRackPageCount()>1){const total=wheelRackPageCount();left.append(button(rackArrowIcon(-1),'Предыдущие колёса',()=>turnWheelRack(-1),'scene-tool rack-arrow',{disabled:working||wheelRackPage===0}));const dots=document.createElement('span');dots.className='rack-dots';dots.setAttribute('aria-hidden','true');for(let i=0;i<total;i++){const dot=document.createElement('i');dot.classList.toggle('active',i===wheelRackPage);dots.append(dot);}left.append(dots,button(rackArrowIcon(1),'Следующие колёса',()=>turnWheelRack(1),'scene-tool rack-arrow',{disabled:working||wheelRackPage===total-1}));}
 if(mode==='wheel'&&jack&&step!==2&&!serviceLift)right.prepend(button(toolPhoto('jack'),step===0?'Поднять домкратом':'Опустить машину',step===0?raiseJack:lowerJack,'scene-tool jack-action',{disabled:working}));
 ui.hidden=!left.childElementCount&&!right.childElementCount;
}
let clearShelf;

function renderUI(){refreshLabNav();if(!car||pajero?.active)return;sceneEl.dataset.mode=mode;if(galleryPreview){$('#sceneAction').hidden=true;draw();return;}
 clearShelf?.();clearShelf=null;
 const old=tray.querySelector('.work-parts'),oldKey=old?.dataset.key,oldX=old?.scrollLeft||0,oldY=old?.scrollTop||0;
 $('#tabs').replaceChildren();tray.replaceChildren();tray.className='workbench';tray.dataset.mode=mode;
 let parts=document.createElement('div');parts.className='work-parts';parts.dataset.key=mode+(mode==='extra'?extraArea:mode==='wheel'||mode==='door'?step:mode==='service'&&bedRig&&serviceRig?.amount('tail')?'bed':'');parts.setAttribute('role','group');parts.setAttribute('aria-label','Рабочий верстак');
 dashboard(mode);
 const nav=$('#tabs');
 if(mode==='extra'){
  for(const a of areas()){
   const active=a===extraArea, label={front:'Перед машины',rear:'Зад машины',roof:'Верх машины'}[a];
   const b=button(zonePhoto(a),label,()=>{if(!active)chooseExtraArea(a)},'zone-nav',{selected:active,disabled:working});
   b.setAttribute('aria-pressed',String(active));nav.append(b);
  }
 }
 tray.append(parts);
 let add=(ic,l,fn,o={},cl='work-part')=>{let b=button(ic,l,fn,cl,{...o,disabled:!!(o.disabled||working)});if(o.selected!==undefined)b.setAttribute('aria-pressed',String(!!o.selected));bindWorkbenchPart(b,parts,fn,o.drag);parts.append(b);return b;};
 if(mode==='home'){
  const menu=currentTools();
  parts.style.setProperty('--count',menu.length);
  parts.style.setProperty('--half',Math.ceil(menu.length/2));
  for(const m of menu){
   const label={paint:'Покраска',service:'Подъёмник и обслуживание',test:state.name==='tracked-excavator'?'Работа экскаватора':'Работа спецтехники'}[m]||toolNames[m];
   const b=button(toolArt(m),label,()=>startActivity(m),'work-part home-tool',{disabled:working});
   b.dataset.tool=m;
   if(m==='light'){
    b.setAttribute('aria-pressed',String(lights));
    if(lights){b.classList.add('sel');b.setAttribute('aria-label','Выключить фары');}
   }
   parts.append(labelButton(b,toolNames[m]));
  }
 }
 if(mode==='service'&&serviceRig?.cabInside&&uazCabSide){
   if(uazCabSide==='fl'&&serviceRig.parts.seat)add(servicePhoto('cab-seat'),serviceRig.amount('seat')?'Вернуть сиденье водителя':'Откинуть сиденье водителя',uazToggleSeat,{selected:!!serviceRig.amount('seat')});if(uazCabSide==='fl'&&serviceRig.parts.hood)add(servicePhoto('cab-hood'),serviceRig.amount('hood')?'Закрыть крышку моторного отсека':'Открыть крышку моторного отсека',uazToggleCover,{selected:!!serviceRig.amount('hood')});
   for(const k of uazCabParts(serviceRig,uazCabSide)){// Same operation from the visible part or its physical trolley; tray is an accessible fallback.
     if(!serviceCart)add(servicePhoto(k),k==='battery'?'Заменить АКБ':serviceLiquid[k][0],k==='battery'?serviceBattery:()=>serviceFill(k),{drag:'service:'+k});
   }
 }else if(mode==='service'&&!directService){
  if(canServiceLift()&&!lift&&(serviceRig?.hasHood||serviceRig?.hasDoors))add(servicePhoto('lift'),'Поднять машину',raiseServiceLift);
  if(!lift&&serviceRig?.hasBay&&!serviceRig.cabInside){
   add(servicePhoto('hood'),serviceRig.amount('hood')?'Закрыть капот':'Открыть капот',serviceToggleHood,{selected:!!serviceRig.amount('hood')});
   if(serviceRig.amount('hood')&&!serviceCart){
    if(serviceRig.parts.battery)add(servicePhoto('battery'),'Заменить АКБ',serviceBattery,{drag:'service:battery'});
    for(const [k,v] of Object.entries(serviceLiquid))if(serviceRig.parts[k])add(servicePhoto(k),v[0],()=>serviceFill(k),{drag:'service:'+k});
   }
  }
  if(!lift&&!serviceRig?.amount('hood'))for(const d of serviceRig?.doors||[]){
   if(!hasPanelWork(d.key))continue;
   const name=bedRig&&(!bedRig.van||bedRig.openBed)&&d.key==='tail'?'Откидной борт':d.label;
   add(servicePhoto('door:'+d.key),(serviceRig.amount(d.key)?'Закрыть: ':'Открыть: ')+name,()=>serviceToggleDoor(d.key),{selected:!!serviceRig.amount(d.key)});
  }
  if(lift&&serviceRig?.canSuspend&&!serviceCart&&!physicalLiftService())for(const d of serviceRig.suspension)add(servicePhoto('strut:'+d.key),'Заменить подвеску '+d.key,()=>serviceSuspension(d.key),{drag:'service:strut-'+d.key});
 }
 if(mode==='sticker'){for(let k of stickerKinds)add(stickerIcon(k),stickerLabels[k],()=>chooseSticker(k),{selected:stickerPick===k,drag:'sticker:'+k});add(stickerIcon('eraser'),stickerLabels.eraser,()=>chooseSticker('eraser'),{selected:stickerPick==='eraser'});}
 if(mode==='paint'){
  const fill=button(fullPaintIcon(paintPick||state.color),'Покрасить целиком',fillWholePaint,'fill-car',{disabled:!paintPick||working});
  tray.prepend(labelButton(fill,'Вся машина'));
  palette.forEach((c,i)=>add('<span class="swatch" style="--paint:'+c+'"></span>',colorNames[i],()=>choosePaint(c),{selected:paintPick===c,drag:'paint:'+c},'work-part color'));
 }
 const openGate=mode==='service'&&bedRig&&serviceRig.amount('tail')&&door&&door===replaceableGate();
 if(openGate||mode==='door'&&door&&doorStage&&!doorRemoved){
  for(const style of doorChoices(state.name,door).filter(k=>k!==selectedDoorStyle())){
   add(partPhoto('door',style),'Установить: '+doorLabel(style),()=>openGate?swapOpenGate(style):replaceDoor(style),openGate?{}:{drag:'door'});
  }
 }
 if(mode==='extra'){for(let t of allowedExtras().filter(t=>extraZone(t)===extraArea)){let locked=t==='towhitch'&&state.extra.some(x=>towTypes.includes(x));add(partPhoto('extra',t),extraLabels[t]||t,()=>setExtra(t),{selected:state.extra.includes(t),disabled:locked,drag:'extra:'+t});}
  if(extraArea==='rear'&&accessoryObjects.sparecarrier&&!isRearDoor())add(gateActionPhoto(),rearGateOpen()?'Закрыть калитку':'Открыть калитку',testRearGate,{selected:rearGateOpen()});
 }
 if(mode==='test'&&state.name==='tracked-excavator'){let stage=excavatorController?.stage||0;add(excavatorToolPhoto('bucket'),stage===2?'Поднять и повернуть ковш':stage===3?'Высыпать грунт':'Набрать грунт',testExcavatorDig);add(excavatorToolPhoto('track'),'Проехать на гусеницах',testExcavatorTracks)}
 else if(mode==='test'){if(workController){const loadKind=garageWorkLoadKind(state.name);if(loadKind)add(workCargoPhoto(loadKind),state.service?.workLoad?(loadKind==='gravel'?'Выгрузить щебень':'Снять машину'):(loadKind==='gravel'?'Загрузить щебень':'Погрузить машину'),toggleWorkCargo,{selected:!!state.service?.workLoad});add(workToolPhoto(),workController.label,testWorkVehicle);}if(['loader-tractor','fleet-tractor'].includes(state.name)){add(tractorFrontIcon(),'Работа переднего ковша',()=>testTractorTool(false));if(accessoryObjects.backhoe)add(partPhoto('extra','backhoe'),'Работа заднего ковша',()=>testTractorTool(true));}else if(state.name==='tractor'&&accessoryObjects.plow)add(partPhoto('extra','plow'),'Работа переднего ковша',()=>testTractorTool(false));}
 // One real action fits in the scene. Don't reserve a whole shelf for it.
 const single=parts.childElementCount===1&&['door','service','test'].includes(mode)?parts.firstElementChild:null;
 const hasItems=!single&&parts.childElementCount>0;
 tray.hidden=!hasItems;
 $('#game').classList.toggle('workbench-empty',!hasItems);
 if(hasItems&&mode!=='home'&&mode!=='paint'){
  bindShelfScroll(parts);
  clearShelf=shelfArrows(tray,parts,button,oldKey===parts.dataset.key?oldX:0,oldKey===parts.dataset.key?oldY:0);
 }
 renderWorkshopActions(single);renderMission();draw();
}
let lampMeshes=[],lampMaterials=[],lampManifestCache=null,lampManifestPromise=fetch('./assets/lamps/manifest.json?v=50-transport').then(r=>r.json()).then(m=>(lampManifestCache=m,m)).catch(()=>({})),lampTextureCache=new Map();
const canLight=()=>state.name!==LOCAL_III&&(newVehicles[state.name]?!!newVehicles[state.name].lamps:!lampManifestCache||!!lampManifestCache[state.name]);
function lightHit(hit){if(!hit||!canLight())return false;const rec=newVehicles[state.name]?.lamps||lampManifestCache?.[state.name];if(!rec)return false;if(hit.object.userData.lightLens)return true;const point=car.worldToLocal(hit.point.clone());return rec.anchors.some(a=>point.distanceTo(new THREE.Vector3(...a))<Math.max(.16,carBox.getSize(new THREE.Vector3()).x*.10));}
function setLightsOff(){
 lights=false;sceneEl.classList.remove('headlights-on');for(let m of lampMaterials){if(m.userData.garageLightBase){let b=m.userData.garageLightBase;m.emissive.copy(b.color);m.emissiveIntensity=b.intensity;m.emissiveMap=b.map;delete m.userData.garageLightBase;}else m.emissiveIntensity=0;m.needsUpdate=true}
 for(let o of lampMeshes){o.removeFromParent();o.geometry?.dispose();o.material?.dispose()}lampMeshes=[];draw()
}
const glowTex=(()=>{let c=document.createElement('canvas');c.width=c.height=128;let x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,249,210,.94)');g.addColorStop(.25,'rgba(255,238,168,.85)');g.addColorStop(.62,'rgba(255,231,141,.30)');g.addColorStop(1,'rgba(255,234,159,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
function createLightPool(anchors){
 if(!carBox)return;let z=state.name==='tracked-excavator'?1.77:state.name==='fleet-tractor'?2.125:state.name==='loader-tractor'?2.31:carBox.max.z,s=carBox.getSize(new THREE.Vector3()),front=anchors.filter(a=>a[1]<=s.y*.75);if(!front.length)front=anchors.slice(0,2);
 // A soft warm pool projected onto the floor, no floating cones or fake bulbs.
 for(let a of front.slice(0,4)){let mesh=new THREE.Mesh(new THREE.PlaneGeometry(Math.max(.60,s.x*.65),Math.max(1.5,s.z*.45)),new THREE.MeshBasicMaterial({map:glowTex,color:0xffeaaa,transparent:true,opacity:.98,depthWrite:false,side:THREE.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.set(a[0],.025,z+.64);car.add(mesh);lampMeshes.push(mesh);}
}
async function toggleLights(){
 if(working||!car||mode!=='home')return;working=true;hand(null);renderUI();
 if(lights){setLightsOff();working=false;renderUI();return;}
 let token=gen,manifest=await lampManifestPromise,rec=newVehicles[state.name]?.lamps||manifest[state.name];if(!rec||token!==gen){working=false;renderUI();return}
 lampMaterials=[];for(let def of rec.materials){let tx=null;if(def.mask){try{if(!lampTextureCache.has(def.mask)){let tex=await new THREE.TextureLoader().loadAsync('assets/lamps/'+def.mask);tex.flipY=false;tex.colorSpace=THREE.NoColorSpace;lampTextureCache.set(def.mask,tex)}tx=lampTextureCache.get(def.mask);}catch(e){continue}}
 car.traverse(o=>{if(!o.isMesh)return;for(let m of Array.isArray(o.material)?o.material:[o.material]){if(m.name!==def.material||!m.emissive)continue;if(def.object&&!o.name.includes(def.object)&&!o.parent?.name.includes(def.object))continue;if(!m.userData.garageLightBase)m.userData.garageLightBase={color:m.emissive.clone(),intensity:m.emissiveIntensity,map:m.emissiveMap};m.emissive.set(0xffedb5);m.emissiveMap=tx;m.emissiveIntensity=4.0;m.needsUpdate=true;lampMaterials.push(m);}});}
 let anchors=rec.anchors.slice();accessoryObjects.spotlights?.traverse(o=>{if(o.isMesh&&o.userData.lightLens){o.material.emissive.set(0xffedb5);o.material.emissiveIntensity=4;lampMaterials.push(o.material);let pos=car.worldToLocal(o.getWorldPosition(new THREE.Vector3()));anchors.unshift([pos.x,pos.y,pos.z]);}});lights=lampMaterials.length>0;if(lights){sceneEl.classList.add('headlights-on');createLightPool(anchors);sound('done')}working=false;renderUI();
}
function tractorFrontIcon(){
 let key='tractor-front-loader:'+state.name;if(partCache.has(key))return partCache.get(key);
 let bucket=car?.getObjectByName('Bucket');if(!bucket)return icons.tools;
 let o=cloneTractorPart(bucket);o.position.set(0,0,0);o.rotation.set(0,0,0);let uri=photographPart(o,.40,true,.25);dispose(o);let html='<img alt="" draggable="false" src="'+uri+'">';partCache.set(key,html);return html;
}
async function testTractorTool(rear=false){
 if(working||!['loader-tractor','tractor','fleet-tractor'].includes(state.name))return;
 const old=state.name==='tractor',fleet=state.name==='fleet-tractor';
 const tool=rear?accessoryObjects.backhoe:old?accessoryObjects.plow:null,rig=rear?backhoeAnimation(tool):null;
 const clip=rear?rig?.clip:tractorClips.find(a=>a.name==='Scoop and Tip'),target=rear?rig?.arm:car;
 if(rear&&!clip||!rear&&(old?!tool:!clip))return;
 working=true;tractorDriving=true;lastSpinFrame=0;hand(null);setLightsOff();renderUI();
 const startZ=car.position.z,wheels=[];
 for(const k of ['front','rear'])wheelGroups[k].forEach((w,i)=>wheels.push({w,angle:w.rotation.x,radius:wheelMeta[k][i]?.currentR||.8}));
 const bucket=rear||old?null:car.getObjectByName('Bucket'),stockLoad=bucket?.getObjectByName('Bucket_Load');
 const fallingSoil=stockLoad?car.getObjectsByProperty('isMesh',true).filter(o=>/^Falling_Soil_/i.test(o.name)):[];
 const stockVisibility=fallingSoil.map(o=>o.visible);
 for(const o of fallingSoil)o.visible=false;
 const clamp=THREE.MathUtils.clamp;
 const progress=(p,a,b)=>{const t=clamp((p-a)/(b-a),0,1);return t*t*(3-2*t);};
 const scoop=old?[.09,.24]:fleet?[.13,.25]:[.08,.17],tip=fleet?.679:.54;
 let mixer=null,ground=null;
 if(clip){
  mixer=new THREE.AnimationMixer(target);
  const action=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();
 }
 function pose(p){
  if(rear){
   poseBackhoeSupports(THREE,tool,progress(p,0,.12)-progress(p,.88,1),car.position.y);
   mixer.setTime(clip.duration*clamp((p-.12)/.76,0,1));
  }else{
   const retreat=progress(p,.25,.48);
   const travel=.48*(progress(p,0,scoop[1]-.02)-retreat)-.64*(retreat-progress(p,.86,1));
   car.position.z=startZ+travel;
   for(const {w,angle,radius} of wheels)w.rotation.x=angle+travel/radius;
   if(old)return poseLegacyDigRig(THREE,tool,p,car.position.y);
   mixer.setTime(clip.duration*p);
   if(stockLoad){
    const fill=progress(p,...scoop)*(1-progress(p,tip,tip+.055));
    stockLoad.scale.setScalar(Math.max(.001,fill));
   }
   return bucket.localToWorld(new THREE.Vector3(0,fleet?.13:-.22,.81));
  }
  car.updateMatrixWorld(true);
 }
 if(!rear){
  const z=old?3.60:fleet?3.55:3.86;
  ground=makeDigGround(THREE,root,{z:startZ+z+.23,width:old?2.08:fleet?2.12:2.16,scoop,tip,sampleLip:pose,bucket:fleet?bucket:null});
 }
 tractorLiveFrame=new THREE.Box3();
 for(let i=0;i<=16;i++){pose(i/16);tractorLiveFrame.expandByObject(car);}
 pose(0);
 if(ground){poseDigGround(ground,0);tractorLiveFrame.expandByObject(ground);}
 await setView(rear?'tow':'digFront');sound('start');
 await anim(rear?7600:8200,(_,p)=>{pose(p);if(ground)poseDigGround(ground,p);});
 mixer?.stopAllAction();if(mixer)mixer.uncacheRoot(target);
 fallingSoil.forEach((o,i)=>{o.visible=stockVisibility[i]});
 if(old&&!rear)poseLegacyDigRig(THREE,tool,1,car.position.y);
 if(ground){
  const carried=ground.userData.dig.carried;
  if(carried){carried.removeFromParent();dispose(carried);}
  const mats=new Set();ground.traverse(o=>{if(o.isMesh){o.castShadow=false;o.material.transparent=true;o.material.depthWrite=false;mats.add(o.material);}});
  await anim(420,p=>{for(const m of mats)m.opacity=1-p;});
  ground.removeFromParent();dispose(ground);
 }
 tractorLiveFrame=null;await smoothServiceRefit();working=false;tractorDriving=false;lastSpinFrame=0;
 renderUI();sound('done');
}
function closeExcavatorDemo(remove=false){
 if(excavatorController){if(remove)excavatorController.dispose();else excavatorController.reset(root);if(excavatorBackdrop){workshop.group.visible=excavatorBackdrop.visible;world.background=excavatorBackdrop.bg;excavatorBackdrop=null;}if(remove)excavatorController=null;}
}
function excavatorToolPhoto(kind){
 if(!excavatorController)return icons.tools;const key='excavator-actual:'+kind+':'+(state.color||'original');if(toolCache.has(key))return toolCache.get(key);
 let obj=(kind==='track'?excavatorController.track:excavatorController.bucket).clone(true),remove=[];
 obj.traverse(o=>{if(o.name==='Excavator bucket soil')remove.push(o)});remove.forEach(o=>o.removeFromParent());obj.position.set(0,0,0);obj.rotation.set(0,0,0);obj.visible=true;
 obj.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()});
 let uri=photographPart(obj,kind==='track'?.37:.64,true,.25);obj.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});
 let out='<img src="'+uri+'" alt="" draggable="false">';toolCache.set(key,out);return out;
}
async function testExcavatorDig(){
 if(working||loading||!excavatorController||state.name!=='tracked-excavator')return;
 if(mode==='home'){await changeMode('test');if(mode!=='test')return;}
 if(mode!=='test')return;working=true;hand(null);activeSpin=false;setLightsOff();
 const c=excavatorController,newSite=c.stage===0||c.stage===4;
 if(newSite){
  await anim(170,p=>{canvas.style.opacity=String(1-p);});
  if(!excavatorBackdrop){excavatorBackdrop={visible:workshop.group.visible,bg:world.background};workshop.group.visible=false;world.background=new THREE.Color(0xd3e0e0);}
  c.begin(root);
 }
 const stage=c.stage,from=c.time,to=[0,5.5,8.5,12][stage],ms=[0,3400,2550,3000][stage];
 c.frameFor(stage);renderUI();
 await setView(stage===3?'excavatorDump':'excavator',newSite);
 if(newSite){await anim(230,p=>{canvas.style.opacity=String(p);});canvas.style.opacity='';}
 sound('start');
 await anim(ms,p=>c.pose(from+(to-from)*p));c.pose(to);c.advance();working=false;renderUI();sound('done');if(stage===3)burst();
}
async function testExcavatorTracks(){
 if(working||loading||!excavatorController||state.name!=='tracked-excavator')return;
 if(mode==='home'){await changeMode('test');if(mode!=='test')return;}
 if(mode!=='test')return;working=true;hand(null);setLightsOff();
 const hadSite=!!excavatorController.site;
 if(hadSite)await anim(170,p=>{canvas.style.opacity=String(1-p);});
 closeExcavatorDemo();renderUI();await setView('side',hadSite);
 if(hadSite){await anim(230,p=>{canvas.style.opacity=String(p);});canvas.style.opacity='';}
 sound('start');
 const c=excavatorController;
 tractorLiveFrame=carBox.clone().expandByPoint(carBox.max.clone().add(new THREE.Vector3(0,0,.82)));
 await smoothServiceRefit();
 await anim(3200,(_,p)=>c.drive(.82*Math.sin(Math.PI*p)**2));
 c.drive(0);tractorLiveFrame=null;await smoothServiceRefit();
 working=false;renderUI();sound('done');
}
function excavatorTarget(hit){
 if(!hit)return null;let o=hit.object;if(o.material?.name==='Track')return 'drive';
 for(;o&&o!==car;o=o.parent)if(/^(Bucket|Arm|Boom)$/.test(o.name))return 'dig';
 return null;
}

async function testRearGate(){if(!accessoryObjects.sparecarrier||working)return;working=true;setLightsOff();renderUI();try{await setView('rear');sound();if(rearGateOpen())await closeRearAccess(true);else await openRearAccess(true);}finally{working=false;renderUI();}}
function saveCar(){let next=collection.slice();next.push({...cloudRecipe(state),_cloudId:newRecordId(),_cloudCreated:Date.now(),thumbnail:snapshotCar()});if(!persist(next)){announce('Не удалось сохранить машину');let bs=[$('#saved'),...$$('button[aria-label^=Сохранить]')];bs.forEach(el=>el.classList.add('save-failed'));setTimeout(()=>bs.forEach(el=>el.classList.remove('save-failed')),1800);sound();return false;}collection=next;burst();sound('done');announce('Машина в гараже');
 const photo=next.at(-1).thumbnail;
 if(photo){
  const img=new Image();img.src=photo;img.alt='';
  $('#feedback').prepend(img);
 }
 return true;}
const missions=[
 {n:'boxy-off-roader',wheel:'mud',extra:'winch'},
 {n:'loader-tractor',extra:'backhoe',color:'#f2bd34'},
 {n:'desert-performance-pickup',extra:'cargo',color:'#f08438'},
 {n:'ambulance-van',wheel:'steel'},
 {n:'mid-engine-supercar',wheel:'sport',color:'#358bd0'},
 {n:'classic-camper-van-vinish',color:'#f2bd34'}
];
function missionBits(m){return (m.wheel?wheelIcon(m.wheel):'')+(m.extra?extraIcon(m.extra):'')+(m.color?paintIcon(m.color):'')}
function matches(m){return state.name===m.n&&(!m.wheel||Object.values(state.wheels).includes(m.wheel))&&(!m.extra||state.extra.includes(m.extra))&&(!m.color||state.color===m.color)}
function renderMission(){let t=$('#missionTag');t.hidden=activeMission===null;if(t.hidden)return;let m=missions[activeMission];let badge=(html,ok)=>'<span class="goalitem">'+html+(ok?'<b>✓</b>':'')+'</span>';t.innerHTML=pic(m.n)+(m.wheel?badge(wheelIcon(m.wheel),Object.values(state.wheels).includes(m.wheel)):'')+(m.extra?badge(extraIcon(m.extra),state.extra.includes(m.extra)):'')+(m.color?badge(paintIcon(m.color),state.color===m.color):'');t.classList.toggle('done',matches(m))}
function checkMission(){renderMission();if(activeMission===null)return;let m=missions[activeMission];if(matches(m)&&!completed.includes(activeMission)){let next=[...completed,activeMission];if(!persist(collection,next))return;completed=next;sound('done');burst();setTimeout(()=>{activeMission=null;renderMission();refreshLabNav()},1500)}}
async function missionRig(ctx,story){
 const name=offroadModels.includes(state.name)?state.name:story.fallback;
 const m=mounts[name],tow=towTypes.includes(story.gear);
 const [{scene:car},{tireSpin}]=await Promise.all([ctx.loadModel(name),import('./mission-work.js?v=53-natural')]);
 if(!ctx.alive)return;
 const root=new THREE.Group();
 let gear;
 if(story.gear==='rooftent')gear=mountedTent(name);
 else{
  gear=tow?makeFieldTow(story.gear,m,true):makeFieldBlower(m);
  gear.position.set(0,...(tow?m.rear:m.front));
 }
 // Keep body paint on the fresh mission model without sharing disposable GPU resources.
 if(name===state.name&&state.color){
  const paint=new Map(paintData.filter(d=>d.mat.name&&!d.doorVariant).map(d=>[d.mat.name,d]));
  const seen=new Set();
  car.traverse(o=>{
   if(!o.isMesh)return;
   for(const mat of Array.isArray(o.material)?o.material:[o.material]){
    const d=paint.get(mat.name);
    if(!d||seen.has(mat))continue;
    seen.add(mat);
    if(d.tex){mat.map?.dispose();mat.map=d.tex.clone();}
    else if(mat.color&&d.mat.color)mat.color.copy(d.mat.color);
   }
  });
 }
 if(name===state.name) pajero?.fitTravelCabin(car);
 root.add(car,gear);ctx.stage.add(root);
 const spin=tireSpin(THREE,car);
 function drive(z){
  root.position.z=z;spin(z);
  if(tow)rollTrailer(gear,z,[0,0]);
 }
 return {root,car,gear,m,drive};
}
let openingStory=false;
async function closeStory(showMenu=false){
 if(!missionRuntime)return;let r=missionRuntime;missionRuntime=null;pajero?.travel(false);r.dispose();world.userData.suspendRender=false;activeMission=null;resize();renderUI();if(spinning())schedule();
 if(showMenu)await openSheet('missions');
}
async function openStory(story){
 if(missionRuntime||openingStory||working||loading||!renderer)return;openingStory=true;closeSheet();clearCanvasGesture();hand(null);activeMission=null;lastSpinFrame=0;setLightsOff();
 pajero?.travel(true);world.userData.suspendRender=true;
 let runtime=createMissionRuntime(THREE,{renderer,sceneElement:sceneEl,sourceWorld:world,workshop,loadModel:async n=>isLocal(n)?loader.parseAsync(await localModels.get(n).blob.arrayBuffer(),''):loader.loadAsync('assets/models/'+n+'.glb'),makeWheel:wheelGeometry,sound,variant:story.id,onComplete:()=>{if(!story.ephemeral&&!storyDone.includes(story.id)){storyDone=[...storyDone,story.id];persist();}},onExit:complete=>closeStory(complete&&!story.ephemeral)});
 missionRuntime=runtime;
 try{await runtime.start(async(T,ctx)=>{const builder=await story.load();
  if(!ctx.alive)return;
  const rig=story.gear?await missionRig(ctx,story):null;
  if(ctx.alive)return builder(T,ctx,rig);
 });}catch(e){if(missionRuntime===runtime){console.error('mission loading failed',e);await closeStory(false);announce('Не удалось открыть задание. Можно попробовать ещё раз.');}}finally{openingStory=false;}
}
let publicGalleryHandle=null;
function disposePublicGallery(){publicGalleryHandle?.dispose?.();publicGalleryHandle=null;}
function publicRecipe(v,allowOmittedSpray=false){
 if(!v||!knownModel(v.name)||isLocal(v.name))return null;
 const c=cloudRecipe(v);if(!c)return null;
 const stickerSource=c.stickers.filter(x=>!x.mesh.startsWith('door_variant_')||x.mesh.startsWith('door_variant_'+c.door+'_'));
 const projected=projectPublicStickers(c.name,stickerSource,c.door);
 const spray=projectPublicSpray(c.name,c.spray,c.door);if(spray.omitted&&!allowOmittedSpray)return null;
 const recipe={name:c.name,color:palette.includes(c.color)?c.color:null,wheels:c.wheels,extra:c.extra,door:c.door,stickers:projected.stickers,spray:spray.spray,...(c.service?{service:c.service}:{})};
 return validPublicRecipe(recipe)?recipe:null;
}
function publicSource(v){
 if(isRetired(v?.name)||newVehicles[v?.name]?.cloudLocalOnly||hasPajeroExtension(v))return null;
 const recipe=publicRecipe(v,true);if(!recipe)return null;
 const thumbnail=v===state?snapshotCar():v.thumbnail;
 return {recipe,omittedStickers:Math.max(0,(v.stickers?.length||0)-recipe.stickers.length),sprayCount:v.spray?.length||0,omittedSpray:Math.max(0,(v.spray?.length||0)-recipe.spray.length),thumbnail:typeof thumbnail==='string'&&/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(thumbnail)?thumbnail:null};
}
function publicRecipeLabel(v){const n=typeof v==='string'?v:v?.name;return knownModel(n)&&!isLocal(n)?modelLabel(n):'Машина';}
function publicRecipeThumbnail(target,v,source=null){
 const n=v?.name;if(!knownModel(n)||isLocal(n))return;
 if(isRetired(n)){
   const mark=document.createElement('span');mark.className='archived-visual';mark.innerHTML=icons.car;
   const title=document.createElement('span');title.textContent=modelLabel(n);mark.append(title);target.append(mark);return;
 }
 const img=document.createElement('img');img.src=source?.thumbnail||thumb(n);img.alt='';img.draggable=false;img.loading='lazy';target.append(img);
}
async function copyPublicRecipe(v){
 const recipe=isRetired(v?.name)?(validPublicRecipe(v)?structuredClone({...v,spray:v.spray||[]}):null):publicRecipe(v);if(!recipe)throw Error('Эта модель недоступна.');
 // Save independent local copy with fresh ID; public author authority is separate.
 const local={...recipe,spray:recipe.spray||[],_cloudId:newRecordId(),_cloudCreated:Date.now()};
 const next=[...collection,local];if(!persist(next))throw Error('Не хватило места для локальной копии. Машины не изменены.');
 collection=next;closeSheet();activeMission=null;
 if(isRetired(local.name)){await showRetired(local);return true;}
 await loadCar(local.name,local);
 if(renderer&&car&&state.name===local.name){const thumb=snapshotCar();if(thumb){local.thumbnail=thumb;persist();}}
 announce('Копия сохранена в моих машинах');sound('done');return true;
}
const focusSheet=sheetFocus(modal);
const titles={models:'Выбери машину',saved:'Мой гараж',retired:'Архивная машина',missions:'Задания',settings:'Для взрослых',cloud:'Облако','public-gallery':'Общий гараж'};
let stopPages;
function resetSheet(){
 stopPages?.();stopPages=null;
 $('#adult-tools').hidden=true;
 $('#sheet-body').replaceChildren();
}
async function openSheet(type){
 if(publicGalleryHandle?.isMutating||missionRuntime||localBooting||working||loading)return;
 cancelCloudChallenge();disposePublicGallery();
 if(openPanel)await closePanel();
 if(mode!=='home')await changeMode('home');
 clearCanvasGesture();
 resetSheet();
 const body=$('#sheet-body');
 body.dataset.type=type;
 $('#sheet-title').textContent=titles[type];
 $('#sheet-icon').innerHTML=menuArt[type]||menuArt.settings;
 focusSheet(true);
 body.scrollTop=0;
 if(type==='models'){
  const cards=[];
  for(const n of names.filter(n=>!isLocal(n)||localModels.has(n))){
   cards.push({id:n,create:()=>{
    const b=button(pic(n),labels[n],()=>{closeSheet();activeMission=null;loadCar(n)},'carcard');labelButton(b,labels[n]);
    if(n===state.name){b.classList.add('chosen');b.setAttribute('aria-current','true');}
    if(n!==PUBLIC_PAJERO)return b;
    const card=document.createElement('div'),credits=$('#model-credits');
    card.className='model-with-info';
    const info=button('i','Pajero IV — автор и лицензия',()=>credits.showModal(),'model-info');
    info.setAttribute('aria-haspopup','dialog');
    info.setAttribute('aria-controls',credits.id);
    card.append(b,info);return card;
   }});
  }
  stopPages=showCars(cards,pic,button,true);
 }
 if(type==='settings'){
  $('#adult-tools').hidden=false;
  const entry=(image,name,on)=>labelButton(button(image,name,on,'adult-entry'),name);
  body.append(entry(icons.publicGallery,'Общий гараж и публикация',()=>openSheet('public-gallery')),
              entry(icons.cloud,'Облако и резервные копии',()=>openSheet('cloud')),
              entry(menuArt.models,'Сканировать игрушку в 3D',()=>{
               if(persist())location.href='lab/scan/';
               else announce('Не удалось сохранить текущую машину');
              }));
  const credit=document.createElement('a');
  credit.href='credits.html';credit.target='_blank';credit.rel='noopener';
  credit.className='assets-credit';credit.textContent='3D-модели · авторы и лицензии';
  body.append(credit);
  if(needLocal()){
   const adult=document.createElement('div');adult.className='local-import';adult.hidden=!pendingLocalState;
   const privateAdd=entry(icons.car,'Личная машина',()=>{adult.hidden=false;adult.scrollIntoView({block:'end'});});
   body.insertBefore(privateAdd,credit);
   const status=document.createElement('p');status.className='local-import-status';status.setAttribute('role','status');
   status.textContent=localNotice||(localReadError?'Не удалось проверить хранилище. Это не означает, что файлы удалены. Повторите проверку.':'Личные модели сохраняются в данных этого сайта в обычном браузере. Firefox Focus, приватные окна или очистка данных сайта могут удалить файлы.');
   const retry=document.createElement('button');retry.type='button';retry.textContent='Проверить хранилище';retry.className='local-retry';retry.hidden=!localReadError;retry.onclick=()=>recheckLocalPanel(adult);
   const b=document.createElement('button');b.type='button';b.textContent='Войти через GitHub';b.className='local-auth';b.disabled=localImportBusy||localReadError;b.onclick=()=>startDeviceFlow(adult);
   const fallback=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Резервный импорт файла';const f=document.createElement('input');f.type='file';f.accept='.glb,model/gltf-binary';f.hidden=true;const fb=document.createElement('button');fb.type='button';fb.textContent='Выбрать подготовленный GLB';fb.onclick=()=>f.click();f.onchange=()=>importLocalFile(f.files?.[0],adult);fallback.append(summary,fb,f);
   adult.append(status,retry,b,fallback);body.append(adult);

   if(pendingLocalState)requestAnimationFrame(()=>adult.scrollIntoView({block:'end'}));
  }
 }
 if(type==='missions'){for(const story of stories){const b=button('<img alt="" draggable="false" src="assets/mission-thumbs/'+story.id+'.webp?v=43-motion">'+(storyDone.includes(story.id)?'<span class="story-done" aria-hidden="true">✓</span>':''),story.label,()=>openStory(story),'carcard storycard');const img=b.querySelector('img');img.onerror=()=>{img.onerror=null;img.src=thumb(story.fallback);};body.append(labelButton(b,story.label));}}

 if(type==='public-gallery'){
  publicGalleryHandle=renderPublicGallery(body,{apiBase:PUBLIC_GALLERY_API,turnstileSiteKey:TURNSTILE_SITE_KEY,onBack:()=>openSheet('settings'),getCurrentRecipe:()=>publicSource(state),getSavedRecipes:()=>collection.map(publicSource).filter(Boolean),renderThumbnail:publicRecipeThumbnail,onCopy:copyPublicRecipe,labelForRecipe:publicRecipeLabel,isPublicRecipe:validPublicRecipe,isArchived:isRetired});
  return;
 }
 if(type==='cloud'){renderCloudPanel(body);return;}
 if(type==='saved'){
  const save=button(menuArt.save,'Сохранить текущую машину',()=>{
   if(saveCar())closeSheet();
  },'carcard save-current');
  const cards=[{node:labelButton(save,'Сохранить')}];
  for(const s of [...collection].reverse()){
   cards.push({create:()=>{
    const photo=/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(s.thumbnail||'')?'<img src="'+s.thumbnail+'" alt="" draggable="false" decoding="async">':pic(s.name);
    const b=button(photo,modelLabel(s.name),()=>{if(isRetired(s.name)){void showRetired(s);return;}closeSheet();activeMission=null;loadCar(s.name,s)},'carcard');
    if(isRetired(s.name)){b.classList.add('archived-card');const badge=document.createElement('span');badge.className='archived-badge';badge.textContent='Архив';b.append(badge);}
    return labelButton(b,labels[s.name]);
   }});
  }
  stopPages=showCars(cards,pic,button,false);
 }
}
async function showRetired(recipe){
 if(!isRetired(recipe?.name)||galleryPreview)return;
 await openSheet('retired');
 const body=$('#sheet-body');if(body.dataset.type!=='retired')return;
 const panel=document.createElement('section');panel.className='cloud-panel archive-panel';
 const heading=document.createElement('h2');heading.textContent=labels[recipe.name];
 const message=document.createElement('p');message.textContent='Старая 3D-модель снята с игры. Тюнинг и рисунки остались в архиве без изменений и входят в резервную копию JSON.';
 const draft=modernDraft(recipe,PUBLIC_CATALOG,conflicts);
 panel.append(heading,message);
 if(draft&&names.includes(draft.name)){
   const note=document.createElement('p');note.textContent='Начни похожую машину с тем же цветом и совместимыми колёсами и деталями. Наклейки и рисунки останутся в прежней машине.';
   const select=button(pic(draft.name),'Новая машина: '+labels[draft.name],()=>{closeSheet();activeMission=null;void loadCar(draft.name,draft);},'carcard archive-choice');
   panel.append(note,labelButton(select,labels[draft.name]));
 }
 const actions=document.createElement('div');actions.className='cloud-row';
 actions.append(button('Выбрать машину','Выбрать машину',()=>openSheet('models'),'cloud-primary'),button('Мои машины','Мои машины',()=>openSheet('saved'),'cloud-link'));
 panel.append(actions);body.append(panel);
}
function refreshCloudPanel(info=cloudSync?.info){if(!info||!cloudPanel?.isConnected)return;const p=cloudPanel;const key=p.querySelector('#cloud-key');p.querySelector('#cloud-status').textContent=info.status+(info.last?' · '+new Date(info.last).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):'');p.querySelector('#cloud-start').hidden=info.enabled;p.querySelector('#cloud-active').hidden=!info.enabled;if(!info.enabled&&key.value){key.value='';key.type='password';}if(info.enabled&&key.value!==info.code){key.value=info.code||'';key.type='password';p.querySelector('#cloud-show').textContent='Показать код'}for(const b of p.querySelectorAll('button:not(#cloud-back)'))b.disabled=info.busy;for(const id of ['#cloud-create','#cloud-connect','#cloud-export','#cloud-import-button']){const b=p.querySelector(id);if(b)b.disabled=info.busy||cloudChallengeActive}const cc=p.querySelector('#cloud-challenge-cancel');if(cc)cc.disabled=false;}
function cancelCloudChallenge(){if(cloudChallengeCancel)cloudChallengeCancel();cloudChallengeCancel=null;cloudChallengeActive=false;if(cloudPanel?.isConnected){const section=cloudPanel.querySelector('#cloud-challenge');if(section)section.hidden=true;refreshCloudPanel()}}
function beginCloudCreation(p){if(!TURNSTILE_REQUIRED){void cloudSync.create();return}if(cloudChallengeActive||cloudSync.info.busy)return;cloudChallengeActive=true;const section=p.querySelector('#cloud-challenge');section.hidden=false;p.querySelector('#cloud-challenge-state').textContent='Однократная проверка Cloudflare…';refreshCloudPanel();cloudChallengeCancel=beginCreationChallenge(p.querySelector('#cloud-widget'),TURNSTILE_SITE_KEY,{onToken:async token=>{if(!cloudChallengeActive||!p.isConnected||modal.hidden){cancelCloudChallenge();return}cancelCloudChallenge();await cloudSync.create(token)},onError:msg=>{cancelCloudChallenge();if(p.isConnected){p.querySelector('#cloud-status').textContent=msg;}}});}
async function importPortableBackup(file,p){const status=p.querySelector('#cloud-backup-status');if(!file)return;try{const remote=await readBackup(file,cloudRecipe),local=cloudLocal(),m=await mergeCloud(local,remote,{},true);if(!await applyCloud(m.snapshot,{restore:m.restore,expectedHash:m.localHash}))throw Error('Не хватило локального места. Существующие машины не заменены.');cloudSync.notify();status.textContent='Копия добавлена. Машины и задания объединены.';}catch(e){status.textContent=e.message||'Не удалось восстановить копию.'}}
function renderCloudPanel(body){cloudDeleteConfirm=false;const p=document.createElement('section');p.className='cloud-panel';cloudPanel=p;p.innerHTML=`<button id="cloud-back" class="cloud-link" type="button">← Для взрослых</button><h2>Облачные сохранения</h2><p>Для взрослых. Без аккаунта. Игра хранит настройки машин и пройденные задания в отдельном облачном гараже. Файлы личных 3D-моделей, картинки и данные GitHub не загружаются. Машины и детали Pajero, которые ещё не поддерживает облачный сервер, сохраняются на устройстве и в резервной копии JSON. Прежние облачные записи доступны по вашему коду.</p><p id="cloud-status" role="status" aria-live="polite"></p><div id="cloud-start"><button class="cloud-primary" id="cloud-create" type="button">Включить облачные сохранения</button><div id="cloud-challenge" hidden><p id="cloud-challenge-state" role="status">Однократная проверка Cloudflare…</p><div id="cloud-widget"></div><button id="cloud-challenge-cancel" type="button">Отменить</button></div><div class="cloud-restore"><label for="cloud-paste">Уже есть код другого гаража?</label><input id="cloud-paste" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="g1_…"><button id="cloud-connect" type="button">Подключить по коду</button></div><p class="cloud-help">Текущие местные машины не удалятся. Их объединят с облачными.</p></div><div id="cloud-active" hidden><p>Секретный код даёт доступ к сохранениям. Скопируйте его и храните отдельно; без кода восстановить облако после очистки браузера невозможно.</p><input id="cloud-key" type="password" autocomplete="off" readonly aria-label="Секретный код"><div class="cloud-row"><button id="cloud-show" type="button">Показать код</button><button id="cloud-copy" type="button">Скопировать код</button></div><button id="cloud-now" class="cloud-primary" type="button">Синхронизировать сейчас</button><p class="cloud-help">На другом устройстве или сайте откройте «Для взрослых» → облако → подключите тот же код. Без сети игра работает локально.</p><div class="cloud-row cloud-actions"><button id="cloud-disconnect" type="button">Отключить на этом устройстве</button><button id="cloud-delete" class="cloud-danger" type="button">Удалить облачную копию</button></div><p id="cloud-delete-note" hidden>Удаление облачной копии необратимо. На этом устройстве машины останутся. Нажмите ещё раз, чтобы подтвердить.</p></div><details class="cloud-portable"><summary>Резервная копия файлом</summary><p class="cloud-help">Перенесите настройки и задания в другой браузер или на другой сайт. 3D-модели, миниатюры и секретный облачный код не попадут в файл. Личные модели на новом адресе надо загрузить отдельно.</p><div class="cloud-row"><button id="cloud-export" type="button">Скачать JSON</button><button id="cloud-import-button" type="button">Добавить из JSON</button></div><input id="cloud-import-file" type="file" accept=".json,application/json" hidden><p id="cloud-backup-status" role="status"></p></details>`;body.append(p);
 p.querySelector('#cloud-back').onclick=()=>openSheet('settings');p.querySelector('#cloud-create').onclick=()=>beginCloudCreation(p);p.querySelector('#cloud-challenge-cancel').onclick=cancelCloudChallenge;p.querySelector('#cloud-export').onclick=()=>{try{downloadBackup(cloudLocal(),cloudRecipe);p.querySelector('#cloud-backup-status').textContent='Файл подготовлен. Храните его отдельно.'}catch(e){p.querySelector('#cloud-backup-status').textContent=e.message}};p.querySelector('#cloud-import-button').onclick=()=>p.querySelector('#cloud-import-file').click();p.querySelector('#cloud-import-file').onchange=async e=>{const f=e.target.files?.[0];await importPortableBackup(f,p);e.target.value=''};p.querySelector('#cloud-connect').onclick=async()=>{const f=p.querySelector('#cloud-paste');if(await cloudSync.connect(f.value))f.value=''};p.querySelector('#cloud-now').onclick=()=>cloudSync.syncNow();p.querySelector('#cloud-show').onclick=e=>{const f=p.querySelector('#cloud-key');f.type=f.type==='password'?'text':'password';e.target.textContent=f.type==='password'?'Показать код':'Скрыть код'};
 p.querySelector('#cloud-copy').onclick=async e=>{const f=p.querySelector('#cloud-key');try{await navigator.clipboard.writeText(f.value);e.target.textContent='Скопировано'}catch{f.type='text';f.select();p.querySelector('#cloud-show').textContent='Скрыть код'}};
 p.querySelector('#cloud-disconnect').onclick=()=>{cloudSync.disconnect();cloudDeleteConfirm=false;};p.querySelector('#cloud-delete').onclick=async e=>{if(!cloudDeleteConfirm){cloudDeleteConfirm=true;p.querySelector('#cloud-delete-note').hidden=false;e.target.textContent='Подтвердить удаление';return}if(await cloudSync.remove()){cloudDeleteConfirm=false;p.querySelector('#cloud-delete-note').hidden=true;e.target.textContent='Удалить облачную копию'}};refreshCloudPanel();}
if(!galleryPreview)cloudSync=createCloudSync({
 getLocal:()=>cloudLocal(true),
 apply:(snapshot,opts)=>applyCloud(snapshot,{...opts,networkOnly:true}),
 onState:refreshCloudPanel
});
let deviceFlow=null;
function statusOf(panel,text){localNotice=text;const status=panel?.querySelector('.local-import-status');if(status)status.textContent=text;}
function endDeviceFlow(ctx,text=''){if(deviceFlow!==ctx)return;clearTimeout(ctx.timer);ctx.controller.abort();deviceFlow=null;localImportBusy=false;ctx.btn.disabled=false;ctx.codePanel?.remove();if(text)statusOf(ctx.panel,text);}
async function installLocalRecords(items){const records=items.map(({id,blob})=>({id,blob,thumbnail:localModels.get(id)?.thumbnail||null}));if(renderer)for(const r of records){if(r.thumbnail)continue;let g;try{g=await loader.parseAsync(await r.blob.arrayBuffer(),'');r.thumbnail=photographPart(g.scene,.62,true,.27);}catch(e){console.warn('private thumbnail',e)}finally{if(g)dispose(g.scene);draw();}}await saveLocalModels(records);for(const r of records)localModels.set(r.id,r);localReadError=false;localNotice='';const recipe=pendingLocalState;closeSheet();activeMission=null;const preferred=recipe&&localModels.has(recipe.name)?recipe.name:items[0].id;await loadCar(preferred,recipe?.name===preferred?recipe:makeState(preferred));}
async function importLocalFile(file,panel){if(!file||localImportBusy)return;localImportBusy=true;const btn=panel.querySelector('.local-auth');btn.disabled=true;statusOf(panel,'Проверяю файл…');try{const item=await validateLocalModel(file);await installLocalRecords([item]);}catch(e){statusOf(panel,e?.message||'Не удалось сохранить файл. Проверьте свободное место и разрешения браузера.');}finally{localImportBusy=false;btn.disabled=false;}}
async function startDeviceFlow(panel){if(!needLocal()||localImportBusy)return;
 localImportBusy=true;const btn=panel.querySelector('.local-auth');btn.disabled=true;
 statusOf(panel,'Проверяю, не сохранены ли машины уже…');await hydrateLocalModels();
 if(!panel.isConnected||modal.hidden){localImportBusy=false;return;}
 if(localReadError||!needLocal()){localImportBusy=false;await recheckLocalPanel(panel,true);return;}
 const ctx={panel,btn,controller:new AbortController(),timer:null,codePanel:null,receiving:false};deviceFlow=ctx;statusOf(panel,'Запрашиваю одноразовый код GitHub…');
 try{const grant=await beginGitHubDevice(ctx.controller.signal);if(deviceFlow!==ctx)return;ctx.grant=grant;ctx.interval=grant.interval;ctx.expires=Date.now()+1000*grant.expires_in;
  const box=document.createElement('div');box.className='device-auth';const heading=document.createElement('strong');heading.textContent='Одноразовый код GitHub';const code=document.createElement('code');code.textContent=grant.user_code;code.setAttribute('aria-label','Одноразовый код');const copy=document.createElement('button');copy.type='button';copy.textContent='Скопировать код';copy.onclick=async()=>{try{await navigator.clipboard.writeText(grant.user_code);copy.textContent='Скопировано'}catch{copy.textContent='Выделите код вручную'}};const link=document.createElement('a');link.href=grant.verification_uri;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Открыть GitHub';const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Отменить';cancel.onclick=()=>endDeviceFlow(ctx,'Вход отменён. Можно повторить.');const note=document.createElement('p');note.textContent='Войдите в GitHub как tenderfire, введите код и подтвердите доступ к личному файлу. После подтверждения вернитесь в гараж.';box.append(heading,code,copy,link,cancel,note);ctx.codePanel=box;panel.append(box);statusOf(panel,'Ожидаю подтверждения на GitHub…');box.scrollIntoView({block:'end'});scheduleDevicePoll(ctx);
 }catch(e){if(deviceFlow===ctx)endDeviceFlow(ctx,e?.message||'Не удалось запросить код GitHub.');}
}
function scheduleDevicePoll(ctx){if(deviceFlow!==ctx)return;if(Date.now()>=ctx.expires){endDeviceFlow(ctx,'Код GitHub истёк. Начните вход заново.');return;}ctx.timer=setTimeout(()=>runDevicePoll(ctx),Math.max(5,ctx.interval)*1000);}
async function runDevicePoll(ctx){if(deviceFlow!==ctx)return;if(Date.now()>=ctx.expires){endDeviceFlow(ctx,'Код GitHub истёк. Начните вход заново.');return;}try{const r=await pollGitHubDevice(ctx.grant.device_code,ctx.controller.signal);if(deviceFlow!==ctx)return;if(r.status==='pending'){scheduleDevicePoll(ctx);return;}if(r.status==='slow_down'){ctx.interval=Math.min(60,Math.max(ctx.interval+5,Number(r.interval)||0));scheduleDevicePoll(ctx);return;}
 ctx.receiving=true;ctx.grant=null;ctx.codePanel?.remove();statusOf(ctx.panel,'Проверяю обе личные машины и сохраняю их на устройстве…');const items=await parseLocalBundle(r.buffer);await installLocalRecords(items);endDeviceFlow(ctx);
 }catch(e){if(deviceFlow===ctx)endDeviceFlow(ctx,e?.message||'Не удалось получить модель.');}}
function closeSheet(){if(publicGalleryHandle?.isMutating)return;cancelCloudChallenge();disposePublicGallery();if(deviceFlow&&!deviceFlow.receiving)endDeviceFlow(deviceFlow,'Вход отменён. Можно повторить.');resetSheet();focusSheet(false)}
// AR uses the current assembled scene in this document. Never serialize or transmit it.
const garageLabLinks=$('#garage-lab-links'),arLink=garageLabLinks.querySelector('.garage-ar-link');
const arOverlay=$('#xr-overlay'),arNotice=$('#ar-notice');
if(galleryPreview)garageLabLinks.hidden=true;
for(const link of garageLabLinks.querySelectorAll('a')){link.setAttribute('aria-disabled','true');link.tabIndex=-1;}
const arIcons={scan:icon('<path d="M12 30V12h18m40 0h18v18M12 70v18h18m40 0h18V70" fill="none" stroke="#477679" stroke-width="7" stroke-linecap="round"/><path d="M20 53l30-16 30 16-30 17Z" fill="#90c29b" stroke="#3a7053" stroke-width="3"/><path d="M50 46v14m-7-7h14" stroke="#fff9df" stroke-width="5" stroke-linecap="round"/>'),drive:icons.test,doors:icons.door,hood:icons.tools,paint:icons.paint,lights:icons.light||icon('<path d="M22 18Q55 18 55 50T22 82V18Z" fill="#ffe5a0" stroke="#674c31" stroke-width="4"/><path d="M64 28h23M64 50h26M64 72h23" stroke="#e5a84d" stroke-width="6" stroke-linecap="round"/>')};
for(const b of arOverlay.querySelectorAll('[data-part]'))b.innerHTML=arIcons[b.dataset.part];
arOverlay.querySelector('#xr-exit').innerHTML=icons.garage;
arNotice.querySelector('button').onclick=()=>{arNotice.hidden=true;$('#game').inert=false;arLink.focus();};
function explainAR(message){arNotice.querySelector('p').textContent=message;arNotice.hidden=false;$('#game').inert=true;arNotice.querySelector('button').focus();}
function arAssembly(){
 const parts=[],used=new Set();
 const register=(node,kind,pose)=>{if(node&&!used.has(node)){parts.push({node,kind,pose});used.add(node);}};
 for(const [key,p] of serviceRig?.poses||[]){
  if(!['hood','fl','fr','rl','rr','tail','tail2'].includes(key)||serviceRig.cabInside&&key==='hood')continue;
  const start=p.position.clone(),q=p.q.clone(),target=p.target.clone();
  register(p.node,key==='hood'?'hood':'door',f=>{const pos=start.clone();if(p.slide){pos.x+=p.slide.x*Math.min(1,f/.20);pos.z+=p.slide.z*Math.max(0,(f-.20)/.80);}return {p:pos,q:q.clone().multiply(new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(),target,f))};});
 }
 const actualDoor=o=>/door|tailgate/i.test(o.name);
 if(door&&actualDoor(door)&&!used.has(door)&&!currentDoorStyle(door).startsWith('double-')){
  const a=doorPose(false),b=doorPose(true),qa=new THREE.Quaternion().setFromEuler(a.r),qb=new THREE.Quaternion().setFromEuler(b.r);
  register(door,'door',f=>{const refined=refinedDoorPose(f);if(refined)return {p:refined.p,q:new THREE.Quaternion().setFromEuler(refined.r)};return{p:a.p.clone().lerp(b.p,f),q:qa.clone().slerp(qb,f)};});
 }
 for(const o of doorTargets){
  if(used.has(o)||!actualDoor(o))continue;
  const spec=o.userData.open,p=o.position.clone(),q=o.quaternion.clone();
  if(Array.isArray(spec?.slide)){const v=new THREE.Vector3(...spec.slide);register(o,'door',f=>({p:p.clone().addScaledVector(v,f),q:q.clone()}));}
  else if(Array.isArray(spec?.axis)&&Number.isFinite(spec.deg)){const axis=new THREE.Vector3(...spec.axis).normalize(),angle=THREE.MathUtils.degToRad(spec.deg);register(o,'door',f=>({p:p.clone(),q:q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(axis,angle*f))}));}
 }
 const lamps=newVehicles[state.name]?.lamps||lampManifestCache?.[state.name]||{materials:[]};
 const paintMaterials=paintData.map(p=>p.mat).filter(Boolean);
 const lampDefinitions=lamps.materials||[];
 return {car,wheelGroups,wheelMeta,parts,paintMaterials,paintColors:palette,lampDefinitions,lampTextures:lampTextureCache,exclude:lampMeshes.slice(),
  vehicleId:state.name,trailer:towTypes.map(t=>accessoryObjects[t]).find(o=>o&&!o.userData.parked)||null,
  maxSteerDegrees:newVehicles[state.name]?.arSteerDegrees??(state.name==='uaz-390995-combi-original'?26:state.name==='forklift'?45:33),
  async prepareLamps(){for(const def of lampDefinitions){if(!def.mask||lampTextureCache.has(def.mask))continue;try{const tex=await new THREE.TextureLoader().loadAsync('assets/lamps/'+def.mask);tex.flipY=false;tex.colorSpace=THREE.NoColorSpace;lampTextureCache.set(def.mask,tex);}catch{/* unprepared masks do not get fake lamps */}}}
 };
}
arLink.addEventListener('click',async e=>{
 e.preventDefault();
 if(missionRuntime||activeMission!==null||galleryPreview||working||loading||localBooting||mode!=='home'||arActive)return;
 if(!renderer||!car||!navigator.xr||!window.isSecureContext){explainAR('Эта машинка остаётся в 3D. Для игры в AR открой гараж в Chrome на Android с поддержкой AR. iPad не поддерживает этот режим; другая модель вместо твоей не подставляется.');return;}
 pajero?.travel(true);arActive=true;working=true;$('#game').inert=true;
 try{
  // Call into AR synchronously from the gesture, before asynchronous asset work.
  const result=await beginAnchoredAR({renderer,environment:world.environment,assembly:arAssembly()});
  if(result.failed)explainAR('Не получилось закрепить твою машинку на поверхности. Проверь ARCore, разрешение камеры и попробуй снова.');
 }catch(e){console.warn('AR current car',e);explainAR('AR с закреплением недоступна на этом устройстве. Твоя машина осталась в гараже.');}
 finally{arActive=false;pajero?.travel(false);working=false;$('#game').classList.remove('xr-engaged');renderer.xr.enabled=false;resize();renderUI();if(arNotice.hidden){$('#game').inert=false;arLink.focus();}}
});
for(const link of garageLabLinks.querySelectorAll('a:not(.garage-ar-link)')){
 link.addEventListener('click',e=>{
  if(missionRuntime||activeMission!==null||galleryPreview||working||loading||localBooting||mode!=='home'){e.preventDefault();return;}
  if(!persist()){
   e.preventDefault();announce('Не удалось сохранить текущую машину');
   link.classList.add('save-failed');setTimeout(()=>link.classList.remove('save-failed'),1800);
  }
 });
}
for(const [id,type,text] of [['library','models','Машины'],['missions','missions','Задания'],['saved','saved','Мой гараж'],['settings','settings','']]){
 const b=$('#'+id);b.innerHTML=menuArt[type];
 if(text)labelButton(b,text);
 b.onclick=()=>{sound();openSheet(type);};
}
$('#mission-exit').innerHTML=menuArt.close;
$('#finish').onclick=cancelRepair;
$('#undo').innerHTML=menuArt.undo;
$('#undo').onclick=undoEdit;
$('#close').innerHTML=menuArt.close;
$('#close').onclick=closeSheet;
labelButton($('.garage-photo-link'),'Фотогараж');
labelButton($('.garage-ar-link'),'Машина на столе · AR');
function updateSound(){
 $('#sound').innerHTML=muted?menuArt.mute:menuArt.sound;
 $('#sound').setAttribute('aria-pressed',String(!muted));
}
updateSound();
$('#sound').onclick=()=>{muted=!muted;updateSound();sound();};
modal.onclick=e=>{if(e.target===modal)closeSheet()};
window.addEventListener('keydown',e=>{
 if(arActive||$('#model-credits').open)return;
 if(e.key==='Escape'){
  if(!fullHelp.hidden)$('#fullhelp-close').click();
  else if(!arNotice.hidden)arNotice.querySelector('button').click();
  else if(missionRuntime)closeStory(false);
  else if(!modal.hidden)closeSheet();
  else cancelRepair();
 }
});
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
// Lift work is direct manipulation of the visible tyre/rim, not a projected
// centre behind the body or a nearer lift post. Return its actual axle and side.
function visibleServiceWheelAt(x,y,hit=carHitAt(x,y),post=serviceLift&&stickerRay(x,y).intersectObject(serviceLift.group,true).find(h=>isVisibleMesh(h.object))){
 if(!hit||post&&post.distance<hit.distance||newVehicles[state.name]?.wheel===false&&!isVinishHeavyLeaf(state.name))return null;
 for(const k of ['front','rear']){const i=wheelGroups[k]?.findIndex(w=>w.visible&&hasAncestor(hit.object,w));if(i>=0)return{k,index:i};}return null;
}
function actualHomeAction(x,y,hit){
 if(pajero&&hit){
  const station=pajero.direct(hit.object);
  if(station)return 'station:'+station;
  const panel=serviceRig.partAt(hit.object);
  if(panel==='hood'||panel==='tail')return panel==='hood'?'station:engine':'station:cabin';
  const w=visibleServiceWheelAt(x,y,hit);
  if(w&&mode==='home')return 'station:wheel:'+w.k+':'+Math.sign(wheelMeta[w.k][w.index].pos.x);
 }
 if(workPartHit(hit?.object))return 'work-action';
 if(state.name==='tracked-excavator'){let t=excavatorTarget(hit);if(t)return 'excavator:'+t;}
 if(hit&&['loader-tractor','tractor','fleet-tractor'].includes(state.name)){let o=hit.object;while(o&&o!==car){if(o===accessoryObjects.backhoe)return 'tractor-action:rear';if(/^(Loader|Loader_Arm|Bucket|LegacyLoaderArm|LegacyLoaderBucket)$/.test(o.name)||o===accessoryObjects.plow)return 'tractor-action:front';o=o.parent;}}
 const hinged=hit&&serviceRig?.partAt(hit.object);
 if(hinged&&serviceRig.poses.has(hinged)&&hinged!=='seat')return 'service:'+hinged;
 if(hit){const d=doorTargets.findIndex(o=>hasAncestor(hit.object,o));if(d>=0)return 'door-target:'+d;if(lightHit(hit))return 'light';}
 const k=closestAxle(x,y);if(k&&newVehicles[state.name]?.wheel!==false)return 'wheel';
 if(!hit)return null; // a tap on the floor is not a request to edit the car.
 let obj=hit.object;while(obj&&obj!==car){if((state.name==='loader-tractor'&&['Cab_Door_L','tractor_cab_side_door'].includes(obj.name))||(state.name==='fleet-tractor'&&['Front_Door','Cab_Door_R'].includes(obj.name)))return 'tractordoor:'+obj.name;if(state.name===LOCAL_MODEL&&['Front_Door','Rear_Door'].includes(obj.name))return 'localdoor:'+obj.name;if(newVehicles[state.name]?.doors?.[obj.name])return 'v12door:'+obj.name;if(obj===door)return 'door';if(obj.userData.extra)return 'extra:'+extraZone(obj.userData.extra);obj=obj.parent;}
 let p=car.worldToLocal(hit.point.clone()),sz=carBox.getSize(new THREE.Vector3()),all=allowedExtras(),zone=p.y>carBox.max.y-sz.y*.18?'roof':p.z>carBox.max.z-sz.z*.10?'front':p.z<carBox.min.z+sz.z*.10?'rear':null;
 if(zone&&all.some(t=>extraZone(t)===zone))return 'extra:'+zone;
 return paintSurface.includes(hit.object)?'paint':null;
}
async function launchWorkshopAction(homeAction){if(!homeAction||working)return;
 if(homeAction.startsWith('station:')){
  const [,station,axle,side]=homeAction.split(':');
  return enterPajero(station,axle?{axle,side:Number(side)}:{});
 }
 if(homeAction.startsWith('door-target:')){await enterDoorTarget(doorTargets[Number(homeAction.split(':')[1])]);return;}if(homeAction==='door'){await enterDoorTarget(door);return;}if(homeAction==='light'){if(mode!=='home')await changeMode('home');await toggleLights();return;}
 if(mode!=='home'&&(homeAction.startsWith('localdoor:')||homeAction.startsWith('tractordoor:')||homeAction.startsWith('v12door:')||homeAction.startsWith('tractor-action:')||homeAction.startsWith('excavator:'))){await changeMode('home');}
 if(homeAction.startsWith('service:'))return usePanel(homeAction.split(':')[1]);
 if(homeAction==='work-action'){testWorkVehicle();return;}if(homeAction?.startsWith('excavator:')){if(homeAction.endsWith('drive'))testExcavatorTracks();else testExcavatorDig();return;}if(homeAction?.startsWith('tractor-action:')){testTractorTool(homeAction.endsWith('rear'));return;}if(homeAction?.startsWith('tractordoor:')){await enterDoorTarget(car.getObjectByName(homeAction.split(':')[1]));return;}if(homeAction?.startsWith('v12door:')){let o=car.getObjectByName(homeAction.split(':')[1]);if(o){door=wrapDoor(THREE,o);door.userData.open=newVehicles[state.name].doors[o.name];doorOrigin=door.position.clone();doorRotation=door.rotation.clone();doorOriginal=[];door.traverse(m=>{if(m.isMesh&&m.userData.sticker===undefined)doorOriginal.push([m,m.material]);});await enterDoorTarget(door);}return;}if(homeAction?.startsWith('localdoor:')){let o=car.getObjectByName(homeAction.split(':')[1]);if(o){door=o;doorOrigin=o.position.clone();doorRotation=o.rotation.clone();doorOriginal=[];o.traverse(m=>{if(m.isMesh&&m.userData.sticker===undefined)doorOriginal.push([m,m.material]);});await enterDoorTarget(door);}return;}if(homeAction?.startsWith('extra:'))openTool('extra',homeAction.split(':')[1]);else if(homeAction)openTool(homeAction);return;
}
function cartAt(x,y){if((mode!=='service'&&!(mode==='wheel'&&step===2&&serviceCart?.kind==='wheel-service'))||!serviceCart)return null;const ray=stickerRay(x,y),hit=ray.intersectObject(serviceCart.group,true).find(h=>isVisibleMesh(h.object));const c=carHitAt(x,y);if(mode==='wheel'&&step===2&&detached?.visible){const old=ray.intersectObject(detached,true).find(h=>isVisibleMesh(h.object));if(old&&(!c||old.distance<c.distance)&&(!hit||old.distance<hit.distance))return 'wheel:return';}if(hit&&(!c||c.distance>=hit.distance)){const k=serviceCart.action(hit.object);if(k)return k;}if(serviceCart.kind!=='wheel-service'&&serviceCart.kind!=='bay'&&!(serviceCart.kind==='bed'&&(bedRig?.sideAccess||bedRig?.medical)))return null;let best=null;for(const [k,o] of serviceCart.tools){if(!o.visible)continue;const b=new THREE.Box3().setFromObject(o),world=b.getCenter(new THREE.Vector3()),center=project(world);if(c&&c.distance+0.12<camera.position.distanceTo(world))continue;let hx=22,hy=22;for(const px of [b.min.x,b.max.x])for(const py of [b.min.y,b.max.y])for(const pz of [b.min.z,b.max.z]){const pt=project(new THREE.Vector3(px,py,pz));hx=Math.max(hx,Math.abs(pt.x-center.x)+5);hy=Math.max(hy,Math.abs(pt.y-center.y)+5);}const dx=Math.abs(x-center.x),dy=Math.abs(y-center.y),d=Math.hypot(dx/hx,dy/hy);if(dx<=hx&&dy<=hy&&(!best||d<best.d))best={k,d};}return best?.k||null;}
function cartAction(k,target=null,ctx=null){if(!k||working)return false;if(k.startsWith('wheel:')&&mode==='wheel'&&step===2&&axle){installWheel(k==='wheel:return'?state.wheels[axle]:k.slice(6),ctx);return true;}if(k.startsWith('susp:')&&liftWheel){installLiftSuspension(k.slice(5),ctx);return true;}if(k==='battery'){serviceBattery(ctx);return true;}if(serviceLiquid[k]){serviceFill(k,ctx);return true;}if(k==='strut'||k==='leaf'){if(target){const part=serviceRig.suspension.find(d=>d.key===target);if(!part||(part.kind||'strut')!==k)return false;strutSelected=false;suspensionToolKind=null;serviceSuspension(target,ctx);return true;}strutSelected=suspensionToolKind!==k||!strutSelected;suspensionToolKind=strutSelected?k:null;for(const t of serviceCart?.tools.values()||[])t.traverse(o=>{if(o.isMesh&&o.material.emissive)o.material.emissive.set(0);});const tool=serviceCart?.tools.get(k);if(tool){tool.traverse(o=>{if(o.isMesh){o.material.emissive?.set(strutSelected?0x7d5410:0);o.material.emissiveIntensity=strutSelected?.35:0;}});draw();}return true;}if(bedRig&&serviceCart?.kind==='bed'){setBedCargo(k,target,ctx);return true;}if(rearSeat&&serviceCart?.kind==='cargo'&&(!hasSleeper()||k==='sleeper')){serviceCargo(k,target,ctx);return true;}return false;}
function cartDropTarget(k,x,y){const hit=carHitAt(x,y);if(!liftWheel&&mode==='wheel'&&step===2&&axle&&k.startsWith('wheel:')){const pt=hub?project(hub.getWorldPosition(new THREE.Vector3())):project(wheelPoint(axle));return Math.hypot(pt.x-x,pt.y-y)<65?{target:null}:null;}if(liftWheel&&(k.startsWith('wheel:')||k.startsWith('susp:'))){const pt=project(k.startsWith('wheel:')?wheelGroups[liftWheel.k][liftWheel.index].getWorldPosition(new THREE.Vector3()):liftWheel.part.node.getWorldPosition(new THREE.Vector3()));return Math.hypot(pt.x-x,pt.y-y)<65?{target:null}:null;}if(k==='battery'||serviceLiquid[k]){if(serviceRig?.cabInside&&!uazCabParts(serviceRig,uazCabSide).includes(k))return null;const actual=serviceRig?.partAt(hit?.object),pt=serviceRig?.point(k),screen=pt?project(pt):null;if(actual===k||(!actual||actual==='hood')&&screen&&Math.hypot(screen.x-x,screen.y-y)<35)return{target:null};if(serviceRig?.cabInside&&screen&&Math.hypot(screen.x-x,screen.y-y)<32){const near=uazCabParts(serviceRig,uazCabSide).map(key=>({key,point:project(serviceRig.point(key))})).sort((a,b)=>Math.hypot(a.point.x-x,a.point.y-y)-Math.hypot(b.point.x-x,b.point.y-y))[0];if(near?.key===k)return{target:null};}return null;}if(k==='strut'||k==='leaf'){const axle=closestAxle(x,y);if(axle){const p=wheelMeta[axle].map(m=>({m,p:project(car.localToWorld(wheelCenter(m)))})).sort((a,b)=>Math.hypot(a.p.x-x,a.p.y-y)-Math.hypot(b.p.x-x,b.p.y-y))[0];if(p){const target=(axle==='front'?'F':'R')+(p.m.pos.x>0?'L':'R'),part=serviceRig?.suspension.find(d=>d.key===target);if(part&&(part.kind||'strut')===k)return{target};}}return null;}if(bedRig&&serviceCart?.kind==='bed'){const slot=bedDropSlot(x,y);return slot?{target:slot}:null;}if(!hit||hasSleeper()&&k!=='sleeper')return null;const p=car.worldToLocal(hit.point.clone());if(p.z<-1.05&&Math.abs(p.x)<.80&&p.y>.60&&p.y<1.6)return{target:p.x<0?'cargoL':'cargoR'};return null;}
function cartDrop(k,x,y){const d=cartDropTarget(k,x,y);return !!d&&cartAction(k,d.target);}
function canvasTap(x,y,homeAction=null){if(galleryPreview)return;
 let r=sceneEl.getBoundingClientRect();if(working)return;
 const hit=carHitAt(x,y),ray=stickerRay(x,y),j=jack?project(jack.position.clone().add(new THREE.Vector3(0,.15+lift*.45,0))):null;
 if(mode==='home'||mode==='extra'){
  for(let o=hit?.object;o&&o!==car;o=o.parent){
   const t=o.userData.extra;
   if(equipment[t]&&o===accessoryObjects[t]){useEquipment(t);return;}
  }
 }
 const cartKey=cartAt(x,y);if(cartKey){cartAction(cartKey);return;}const cargoKey=serviceCargoHit(hit);if(mode==='service'&&cargoKey&&serviceRig?.amount('tail')){removeCargoSlot(cargoKey);return;}
 const jackHit=jack&&ray.intersectObject(jack,true).find(h=>isVisibleMesh(h.object));
 const nearJack=mode==='wheel'&&jackHit&&(!hit||jackHit.distance<hit.distance);
 const liftHit=serviceLift&&ray.intersectObject(serviceLift.group,true).find(h=>isVisibleMesh(h.object));
 const onLift=liftHit&&(!hit||liftHit.distance<hit.distance),detachedHit=detached&&ray.intersectObject(detached,true).some(h=>isVisibleMesh(h.object));
 // A wheel may project next to a post or door. Give a genuinely visible wheel
 // the repair action before those unrelated tools; never hit through a post.
 if(serviceLift&&lift&&(mode==='service'||mode==='wheel'&&step===1)){const pick=visibleServiceWheelAt(x,y,hit,liftHit);if(pick){const {k,index}=pick;if(mode==='service'){if(strutSelected&&!physicalLiftService()){cartDrop(suspensionToolKind||'strut',x,y);return;}changeMode('wheel').then(()=>{if(mode==='wheel'&&step===1)removeWheel(k,index);});}else removeWheel(k,index);return;}}
 if(mode==='paint'||mode==='sticker'){
  if(mode==='paint'?!paintPick:!stickerPick){
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    tray.querySelector('.work-part')?.animate([{transform:'scale(1)'},{transform:'scale(.83)'},{transform:'scale(1)'}],{duration:380});
  }else if(mode==='sticker')placeSticker(stickerPick,x,y);
  else suggestPanel();
  return;
 }
 if(mode!=='home'&&!hit&&!nearJack&&!onLift&&!detachedHit)return;

 const action=actualHomeAction(x,y,hit);
 // Equipped tools consume their own targets. Deliberate taps on other
 // unequivocal zones can switch modes without dropping a detached part.
 if(mode==='service'){
  const cargo=bedHitSlot(hit);if(cargo&&serviceRig?.amount('tail')){setBedCargo(null,cargo);return;}
  const part=hit&&serviceRig?.partAt(hit.object);if(directService&&part&&serviceRig.poses.has(part)&&part!=='seat'&&!(uazCabSide&&part==='hood')){usePanel(part);return;}
  if(part||onLift){serviceTap(x,y);return;}
  if(serviceLift&&lift&&action==='wheel')return; // projected centre alone is not a visible wheel
 }
 if(mode==='wheel'&&step===1&&!serviceLift){const pick=visibleServiceWheelAt(x,y,hit,jackHit);if(pick){removeWheel(pick.k,pick.index);return;}}
 if(mode==='wheel'&&!nearJack&&!onLift&&action&&action!=='wheel'&&action!=='paint'){
  launchWorkshopAction(action);return;
 }
 if(mode==='door'&&action&&action!=='door'&&action!=='paint'&&!action.startsWith('localdoor:')&&!action.startsWith('v12door:')&&!action.startsWith('tractordoor:')){
  launchWorkshopAction(action);return;
 }
 if((mode==='extra'||mode==='service')&&action&&action!=='paint'){
  if(action.startsWith('extra:')&&mode==='extra'&&extraArea===action.split(':')[1])return;
  launchWorkshopAction(action);return;
 }
 if(mode==='service')return;
  if(mode==='extra'){if(state.name==='tractor'&&accessoryObjects.plow){let o=carHitAt(x,y)?.object;while(o&&o!==car){if(o===accessoryObjects.plow){testTractorTool(false);return;}o=o.parent;}}if(state.name==='loader-tractor'&&accessoryObjects.backhoe){let o=carHitAt(x,y)?.object;while(o&&o!==car){if(o===accessoryObjects.backhoe){testTractorTool(true);return;}o=o.parent;}}chooseZoneOnCar(x,y);return;}

 if(mode==='wheel'){if(onLift){if([1,2,3].includes(step))lowerJack();return;}if(step===0&&nearJack)raiseJack();else if(step===1){if(serviceLift)return;if(nearJack)lowerJack();}else if(step===2&&detachedHit)installWheel(state.wheels[axle]);else if((step===2||step===3)&&nearJack)lowerJack();return;}
 if(mode==='door'){if(hit&&door&&hasAncestor(hit.object,door))enterDoorTarget(door);return}
 if(mode==='home'){launchWorkshopAction(homeAction);return;}
 if(mode==='test'&&state.name==='tracked-excavator'){let hit=carHitAt(x,y),t=excavatorTarget(hit);if(t==='dig')testExcavatorDig();else if(t==='drive')testExcavatorTracks();else if(action&&action!=='paint')launchWorkshopAction(action);return;}
 if(mode==='test'){
  if(workPartHit(hit?.object)){testWorkVehicle();return;}
  if(action&&action!=='paint'){launchWorkshopAction(action);return;}
 }

}
function clearCanvasGesture(restore=true){
 const o=orbitGesture;orbitGesture=null;if(restore&&o?.kind==='cart'&&o.cartTool){if(o.cartTool.position.distanceTo(o.cartRest)>.0001){o.cartTool.position.copy(o.cartRest);draw(false);}Array.isArray(o.cartTool.userData.restScale)?o.cartTool.scale.fromArray(o.cartTool.userData.restScale):o.cartTool.scale.setScalar(o.cartTool.userData.restScale||1);}if(paintChanged){persist();paintChanged=false;}paintActive=false;paintLast=null;$('#brush').hidden=true;canvas.classList.remove('grabbing');
 if(o&&canvas.hasPointerCapture?.(o.id)){try{canvas.releasePointerCapture(o.id);}catch{}}
}
canvas.addEventListener('pointerdown',e=>{
 if(pajero?.active)return pajero.down(e);
 if(missionRuntime||loading||working||!car||!modal.hidden||orbitGesture||e.button!==0||!e.isPrimary)return;if(e.cancelable)e.preventDefault();nextWheelCue++;hand(null);hideTarget();
 let r=sceneEl.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 const hit=carHitAt(x,y),paint=mode==='paint'&&!!paintPick&&!!hit,homeAction=mode==='home'?actualHomeAction(x,y,hit):null;
 const manualWheel=mode==='wheel'&&step===1&&lift>.05&&hit?[...wheelGroups.front,...wheelGroups.rear].find(w=>hasAncestor(hit.object,w)):null;
 // During repair the camera stays put. Stickers are the exception: a drag started
 // on EMPTY background can inspect the opposite panel; a touch on the body always
 // belongs to the sticker tool and never to the orbit.
 const cartKey=cartAt(x,y);const mayOrbit=!paint&&!cartKey;
 orbitGesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,localX:x,localY:y,mode,token:modeGeneration,
  started:e.timeStamp,kind:paint?'paint':cartKey?'cart':'pending',mayOrbit,homeAction,cartKey,manualWheel,maxDistance:0,slop:(homeAction==='wheel'||mode==='wheel'&&closestAxle(x,y))?WHEEL_ORBIT_SLOP:ORBIT_SLOP,anchorX:e.clientX,anchorY:e.clientY,holdUntil:performance.now()+(e.pointerType==='mouse'?0:ORBIT_HOLD_MS)};
 if(cartKey){const t=cartKey==='wheel:return'?detached:serviceCart.tools.get(cartKey);orbitGesture.cartTool=t;orbitGesture.cartRest=t.position.clone();orbitGesture.cartPlane=new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),t.getWorldPosition(new THREE.Vector3()));const grab=new THREE.Vector3();stickerRay(x,y).ray.intersectPlane(orbitGesture.cartPlane,grab);orbitGesture.cartOffset=t.getWorldPosition(new THREE.Vector3()).sub(grab);}
 try{canvas.setPointerCapture(e.pointerId);}catch{}
 if(paint){paintActive=true;paintLast=null;hand(null);paintAt(x,y,true);}
});
canvas.addEventListener('pointermove',e=>{
 if(pajero?.active)return pajero.move(e);
 let o=orbitGesture;if(!o||o.id!==e.pointerId)return;
 if(o.token!==modeGeneration||o.mode!==mode||loading||working){clearCanvasGesture();return;}
 let dx=e.clientX-o.x,dy=e.clientY-o.y,d=Math.hypot(dx,dy);o.maxDistance=Math.max(o.maxDistance,d);
 if(o.kind==='cart'){if(o.maxDistance>24){canvas.classList.add('grabbing');const tool=o.cartTool,r=sceneEl.getBoundingClientRect(),at=new THREE.Vector3();if(tool&&stickerRay(e.clientX-r.left,e.clientY-r.top).ray.intersectPlane(o.cartPlane,at)){let point=at.add(o.cartOffset);if(serviceRig?.cabInside&&uazCabSide&&serviceCart?.kind==='bay')point=uazDragPoint(THREE,uazCabSide,point,serviceCart.point(o.cartKey,true));tool.position.copy(tool.parent.worldToLocal(point));draw(false);}}return;}
 if(o.kind==='paint'){if(paintActive&&paintPick){let r=sceneEl.getBoundingClientRect();paintAt(e.clientX-r.left,e.clientY-r.top);}return;}
 if(o.kind==='pending'){
  if(o.manualWheel){if(d<=18)return;o.kind='wheel-turn';o.lastX=e.clientX;o.lastY=e.clientY;canvas.classList.add('grabbing');return;}
  if(!o.mayOrbit)return;let ready=orbitStartReady(o,e.clientX,e.clientY,performance.now());if(!ready)return;
  // Consume the dead zone. Only movement BEYOND the threshold turns the camera,
  // so even 1 px past the threshold cannot produce the old sudden jump.
  o.kind='orbit';cameraMove++;hand(null);canvas.classList.add('grabbing');
  o.lastX=ready.lastX;o.lastY=ready.lastY;
 }
 if(o.kind==='wheel-turn'){const delta=(e.clientX-o.lastX)+(e.clientY-o.lastY)*.45;o.manualWheel.rotation.x+=(delta*.025);o.lastX=e.clientX;o.lastY=e.clientY;draw(false);return;}
 if(o.kind==='orbit'){
  let r=sceneEl.getBoundingClientRect(),k=2*Math.PI/Math.max(300,r.width);viewAngle+=k*(e.clientX-o.lastX);viewAngle=Math.atan2(Math.sin(viewAngle),Math.cos(viewAngle));viewElevation=THREE.MathUtils.clamp(viewElevation+(e.clientY-o.lastY)*.008,.055,1.10);viewZoom=1;applyCamera();draw();
  o.lastX=e.clientX;o.lastY=e.clientY;
 }
});
// A floor shortcut must start and finish in clear space. Test the actual
// floor and exclude a fingertip around objects, including the lift and cart.
function clearFloor(x,y){
 if((mode==='home'&&!openPanel)||galleryPreview||!workshop?.floor||y<sceneEl.clientHeight*.5)return false;
 const ground=stickerRay(x,y).intersectObject(workshop.group,true).find(h=>isVisibleMesh(h.object));
 if(!ground||ground.object!==workshop.floor&&ground.object!==workshop.bayMarks)return false;
 const touch=new THREE.Vector2(x,y);
 const buffer=new THREE.Box2();
 for(const object of [car,jack,serviceLift?.group,serviceCart?.group,detached,oldPanel]){
  if(!object?.visible)continue;
  const {min,max}=new THREE.Box3().setFromObject(object);
  buffer.makeEmpty();
  for(const a of [min.x,max.x])for(const b of [min.y,max.y])for(const c of [min.z,max.z]){
   const point=project(new THREE.Vector3(a,b,c));
   buffer.expandByPoint(new THREE.Vector2(point.x,point.y));
  }
  if(buffer.distanceToPoint(touch)<(object===jack?52:26))return false;
 }
 return true;
}
function endCanvas(e,cancel=false){
 if(pajero?.active)return pajero.up(e,cancel);
 const o=orbitGesture;if(!o||o.id!==e.pointerId)return;
 const valid=!cancel&&o.token===modeGeneration&&o.mode===mode&&!loading&&!working;
 o.maxDistance=Math.max(o.maxDistance,Math.hypot(e.clientX-o.x,e.clientY-o.y));
 // Use the down position, not a child's slightly displaced fingertip at release.
 // Large drags in a locked repair mode are ignored, never reinterpreted as taps.
 const tapLimit=Math.max(TAP_SLOP,o.slop);
 const doTap=valid&&o.kind==='pending'&&o.maxDistance<=tapLimit;
 if(o.kind==='cart'){const r=sceneEl.getBoundingClientRect(),ctx=cartContext(o.cartKey),dragged=o.maxDistance>tapLimit,target=valid&&dragged?cartDropTarget(o.cartKey,e.clientX-r.left,e.clientY-r.top):null;clearCanvasGesture(false);if(valid&&(!dragged||target)&&cartAction(o.cartKey,target?.target||null,ctx))return;if(o.cartTool&&o.cartTool.position.distanceTo(o.cartRest)>.0001){const tool=o.cartTool,from=tool.position.clone();working=true;anim(260,p=>{tool.position.lerpVectors(from,o.cartRest,p)}).finally(()=>{working=false;restoreServiceTool(ctx);draw();});}return;}
 if(valid&&o.kind==='paint'&&!paintChanged)suggestPanel();
 clearCanvasGesture();
 if(!doTap)return;
 if(o.maxDistance<12&&e.timeStamp-o.started<ORBIT_HOLD_MS&&clearFloor(o.localX,o.localY)
    &&(o.maxDistance<1||clearFloor(o.localX+e.clientX-o.x,o.localY+e.clientY-o.y))){
  cancelRepair();
  return;
 }
 canvasTap(o.localX,o.localY,o.homeAction);
}
canvas.addEventListener('pointerup',e=>endCanvas(e));canvas.addEventListener('pointercancel',e=>endCanvas(e,true));canvas.addEventListener('lostpointercapture',e=>endCanvas(e,true));
window.addEventListener('blur',()=>{clearCanvasGesture();if(pajero?.active)leavePajero();});
const fullscreenIcon=icon('<path d="M10 37V10h27M63 10h27v27M90 63v27H63M37 90H10V63" fill="none" stroke="#37666d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>');
const exitScreenIcon=icon('<path d="M37 10v27H10M90 37H63V10M63 90V63H90M10 63h27v27" fill="none" stroke="#37666d" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>');
const fullBtn=$('#fullscreen'),fullHelp=$('#fullhelp');
function toggleFullHelp(show){
 fullHelp.hidden=!show;modal.inert=show;
 (show?$('#fullhelp-close'):fullBtn).focus();
}
$('#fullhelp-close').onclick=()=>toggleFullHelp(false);
fullHelp.onclick=e=>{if(e.target===fullHelp)toggleFullHelp(false)};
function isFull(){return !!(document.fullscreenElement||document.webkitFullscreenElement)}
function updateFull(){let standalone=window.matchMedia('(display-mode:standalone)').matches||window.matchMedia('(display-mode:fullscreen)').matches||navigator.standalone===true;fullBtn.hidden=standalone&&!isFull();fullBtn.innerHTML=isFull()?exitScreenIcon:fullscreenIcon;fullBtn.setAttribute('aria-label',isFull()?'Выйти из полноэкранного режима':'Полноэкранный режим');labelButton(fullBtn,isFull()?'Выйти из полного экрана':'На весь экран');resize()}
fullBtn.onclick=async()=>{try{if(isFull()){let exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);else toggleFullHelp(true);}else{let el=document.documentElement,req=el.requestFullscreen||el.webkitRequestFullscreen;if(!req){toggleFullHelp(true);return}await req.call(el);}}catch{toggleFullHelp(true)}updateFull()}
document.addEventListener('fullscreenchange',updateFull);document.addEventListener('webkitfullscreenchange',updateFull);window.visualViewport?.addEventListener('resize',resize);updateFull();
window.addEventListener('visibilitychange',()=>{lastSpinFrame=0;if(document.hidden){clearCanvasGesture();persist();cloudSync?.flush()}else if(spinning())schedule();});
async function hydrateLocalModels(){
 if(localHydration)return localHydration;
 localHydration=(async()=>{
  for(let attempt=0;attempt<2;attempt++){
   try{
    const records=await readLocalModels();
    for(const id of LOCAL_IDS){const r=records[id],spec=LOCAL_SPECS[id];if(r?.blob instanceof Blob&&r.blob.size===spec.size&&r.sha256===spec.sha){
     const thumbnail=/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(r.thumbnail||'')?r.thumbnail:null;
     localModels.set(id,{blob:r.blob,thumbnail});
    }}
    localReadError=false;localNotice='';return;
   }catch(e){console.warn('private model storage unavailable',e);if(attempt===0)await new Promise(r=>setTimeout(r,200));}
  }
  localReadError=true;
  localNotice='Не удалось прочитать хранилище. Это не значит, что модели удалены. Повторите проверку.';
 })();try{await localHydration;}finally{localHydration=null;}
}
async function recheckLocalPanel(panel,alreadyChecked=false){
 if(!alreadyChecked){const retry=panel.querySelector('.local-retry');if(retry)retry.disabled=true;statusOf(panel,'Проверяю хранилище этого браузера…');await hydrateLocalModels();}
 if(!panel.isConnected||modal.hidden)return;
 if(pendingLocalState&&localModels.has(pendingLocalState.name)){
  const recipe=clean(pendingLocalState);closeSheet();await loadCar(recipe.name,recipe);return;
 }
 await openSheet('settings');
 const adult=$('#sheet-body .local-import');
 if(adult){adult.hidden=false;adult.scrollIntoView({block:'end'});}
}
async function bootGarage(){
 await hydrateLocalModels();localBooting=false;refreshLabNav();
 if(isRetired(state.name)){
  const original=storage.current?.name===state.name?storage.current:state;
  collection=retainRetiredDraft(collection,original,cloudRecipe,newRecordId);
  // persist() writes active draft AND retained collection atomically. If the
  // quota is exceeded the original disk current survives for a later retry.
  await loadCar('boxy-off-roader',makeState('boxy-off-roader'));
  await showRetired(original);
 }else if(isLocal(state.name)&&!localModels.has(state.name)){
  pendingLocalState=clean(state);persist();
  localNotice=localReadError?'Не удалось прочитать хранилище. Сохранённые настройки не удалены.':'Файл личной машины не найден в этом браузере. Обновления игры не удаляют файлы; Firefox Focus или очистка данных сайта могут их удалить.';
  await loadCar('boxy-off-roader',makeState('boxy-off-roader'),true);await openSheet('settings');
 }else await loadCar(state.name,state);
}
if(galleryPreview){
 // Only the immediate same-origin parent can initialize this viewer, and only
 // with a validated public structural recipe. No local/secret fields; spray is strictly validated.
 localBooting=false;
 let accepting=true;
 window.addEventListener('message',async event=>{
  if(!accepting||event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='garage-preview-load')return;
  accepting=false;
  const r=event.data.recipe;
  const reply=(type,thumbnail=null)=>parent.postMessage({type,thumbnail,job:event.data.job},location.origin);
  if(!renderer||!validPublicRecipe(r)||isLocal(r.name)||isRetired(r.name)){reply('garage-preview-failed');accepting=true;return;}
  try{await loadCar(r.name,{...r,spray:r.spray||[]},true);if(loaded!==r.name||!car){reply('garage-preview-failed');return;}reply('garage-preview-rendered',snapshotCar());}
  catch{reply('garage-preview-failed');}finally{accepting=true;}
 });
 parent.postMessage({type:'garage-preview-ready'},location.origin);
 window.addEventListener('pagehide',()=>{renderer?.dispose();renderer?.forceContextLoss();},{once:true});
}else bootGarage().then(()=>cloudSync.start());
