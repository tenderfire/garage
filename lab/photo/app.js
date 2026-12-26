const $=s=>document.querySelector(s),cnv=$('#photo'),ctx=cnv.getContext('2d',{willReadFrequently:true}),src=document.createElement('canvas'),sctx=src.getContext('2d',{willReadFrequently:true});
const palette=['#e54443','#e69a36','#f3ca42','#3eb66a','#368bd5','#966eca','#f1efe4','#353d49'];
let orig=null,base=null,mask=null,color=null,mode='wand',undo=[],stream=null,shotGeneration=0,selection=0,drawId=0,segmenter=null,segmenterPromise=null,modelImage=0,imageVersion=0,gesture=null,ready=false;
const status=s=>$('#status').textContent=s||'',error=s=>$('#error').textContent=s||'';
function section(name){for(const id of ['start','shoot','edit'])$('#'+id).hidden=id!==name;$('#new').hidden=name==='start';}
function stopCamera(){if(stream){for(const t of stream.getTracks())t.stop();stream=null}$('#video').srcObject=null;shotGeneration++}
async function startCamera(){error('');stopCamera();const g=shotGeneration;
 if(!navigator.mediaDevices?.getUserMedia){$('#cameraFile').click();return}
 try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}},audio:false});if(g!==shotGeneration){s.getTracks().forEach(t=>t.stop());return}stream=s;$('#video').srcObject=s;section('shoot');await $('#video').play();}
 catch{if(g===shotGeneration){error('Камера недоступна. Выберите фото или попробуйте ещё раз.');section('start');}}
}
$('#camera').onclick=startCamera;$('#gallery').onclick=()=>{$('#file').click()};$('#cancelCamera').onclick=()=>{stopCamera();section('start')};
$('#take').onclick=()=>{const v=$('#video');if(!v.videoWidth)return;const b=document.createElement('canvas');b.width=v.videoWidth;b.height=v.videoHeight;b.getContext('2d').drawImage(v,0,0);stopCamera();loadImage(b)};
$('#new').onclick=()=>{stopCamera();selection++;ready=false;orig=base=mask=null;undo=[];color=null;gesture=null;cnv.width=1;cnv.height=1;src.width=1;src.height=1;imageVersion++;modelImage=0;if(segmenter){try{segmenter.close()}catch{}segmenter=null;segmenterPromise=null}section('start');error('');status('')};
window.addEventListener('pagehide',stopCamera);document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream){stopCamera();section('start')}});
for(const id of ['file','cameraFile'])$('#'+id).onchange=async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;let url;try{if(f.size>35*1024*1024)throw Error('Фото слишком большое. Попробуйте другое.');url=URL.createObjectURL(f);const im=new Image();im.src=url;await im.decode();loadImage(im)}catch(e){error(e.message||'Это фото не открылось. Попробуйте JPEG или PNG.')}finally{if(url)URL.revokeObjectURL(url)}};
$('#sample').onclick=async()=>{const im=new Image();im.src='sample.jpg';await im.decode();loadImage(im)};
function fitCanvas(){if(!ready||!src.width||!src.height)return;const r=$('#scene').getBoundingClientRect(),k=Math.min((r.width-14)/src.width,(r.height-14)/src.height);if(k>0){cnv.style.setProperty('--cw',Math.floor(src.width*k)+'px');cnv.style.setProperty('--ch',Math.floor(src.height*k)+'px')}}
window.addEventListener('resize',fitCanvas);new ResizeObserver(fitCanvas).observe($('#scene'));
function loadImage(i){stopCamera();const w=i.naturalWidth||i.width,h=i.naturalHeight||i.height;if(!w||!h)return;const k=Math.min(1,1280/Math.max(w,h));src.width=cnv.width=Math.round(w*k);src.height=cnv.height=Math.round(h*k);sctx.drawImage(i,0,0,src.width,src.height);orig=sctx.getImageData(0,0,src.width,src.height);base=new Uint8ClampedArray(orig.data);mask=new Uint8Array(src.width*src.height);color=null;undo=[];imageVersion++;selection++;modelImage=0;ready=true;gesture=null;section('edit');fitCanvas();error('');status('Коснись машинки');$('#hint').hidden=false;setMode('wand');render();}
function history(){if(!orig)return;undo.push({base:new Uint8ClampedArray(base),mask:new Uint8Array(mask),color});while(undo.length>5)undo.shift();$('#undo').disabled=false}
function undoIt(){selection++;const prev=undo.pop();if(!prev)return;base=prev.base;mask=prev.mask;color=prev.color;render();status('');$('#undo').disabled=!undo.length}
$('#undo').onclick=undoIt;$('#reset').onclick=()=>{if(!orig)return;history();selection++;base=new Uint8ClampedArray(orig.data);mask.fill(0);color=null;status('Коснись машинки');$('#hint').hidden=false;setMode('wand');render()};
function setMode(m){mode=m;for(const n of ['wand','brush','erase'])$('#'+n).classList.toggle('current',m===n)}
for(const n of ['wand','brush','erase'])$('#'+n).onclick=()=>{selection++;setMode(n);$('#hint').hidden=true;status(n==='wand'?'Коснись детали':n==='brush'?'Проведи пальцем по детали':'Проведи пальцем, чтобы убрать выделение')};
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}
function luminance(r,g,b){return .2126*r+.7152*g+.0722*b}
function output(showMask=true){if(!orig)return null;const p=new Uint8ClampedArray(base),o=orig.data,tc=color?rgb(color):null,tl=tc?luminance(...tc):0;
 for(let i=0;i<mask.length;i++){if(!mask[i])continue;let a=mask[i]/255,j=i*4;
  if(!tc){if(showMask){a*=.42;p[j]=p[j]*(1-a)+62*a;p[j+1]=p[j+1]*(1-a)+216*a;p[j+2]=p[j+2]*(1-a)+198*a}continue}
  const l=luminance(o[j],o[j+1],o[j+2]);const ratio=.25+.75*l/Math.max(35,tl);const highlight=Math.max(0,(l-215)/40);const shade=Math.max(0,1-l/45);
  for(let c=0;c<3;c++){let t=Math.max(0,Math.min(255,tc[c]*ratio));t=t*(1-highlight*.8)+255*highlight*.8;t=t*(1-shade*.7)+o[j+c]*shade*.7;p[j+c]=base[j+c]*(1-a)+t*a}
 }return p}
function render(){if(!ready||!orig)return;cancelAnimationFrame(drawId);drawId=requestAnimationFrame(()=>{ctx.putImageData(new ImageData(output(true),src.width,src.height),0,0);for(const b of $('#palette').children)b.classList.toggle('sel',b.dataset.color===color);$('#undo').disabled=!undo.length})}
function commit(){if(color){base=output(false);color=null}mask.fill(0)}
for(const c of palette){const b=document.createElement('button');b.className='swatch';b.style.backgroundColor=c;b.dataset.color=c;b.setAttribute('aria-label','Цвет '+c);b.onclick=()=>{if(!orig||!mask.some(v=>v>0)){status('Сначала коснись машинки');return}history();color=c;render();status('');$('#hint').hidden=true};$('#palette').append(b)}
function coords(e){const r=cnv.getBoundingClientRect();return {x:Math.min(src.width-1,Math.max(0,Math.round((e.clientX-r.left)*src.width/r.width))),y:Math.min(src.height-1,Math.max(0,Math.round((e.clientY-r.top)*src.height/r.height)))}}
function brushAt(x,y,remove){const w=src.width,h=src.height,r=Math.max(14,Math.round(Math.min(w,h)*.044));for(let yy=Math.max(0,y-r);yy<=Math.min(h-1,y+r);yy++)for(let xx=Math.max(0,x-r);xx<=Math.min(w-1,x+r);xx++){const d=Math.hypot(xx-x,yy-y)/r;if(d>1)continue;const a=Math.round(255*Math.min(1,(1-d)*4)),i=yy*w+xx;mask[i]=remove?Math.max(0,mask[i]-a):Math.max(mask[i],a)}}
function line(a,b,remove){const d=Math.hypot(a.x-b.x,a.y-b.y),n=Math.max(1,Math.ceil(d/8));for(let i=0;i<=n;i++)brushAt(Math.round(a.x+(b.x-a.x)*i/n),Math.round(a.y+(b.y-a.y)*i/n),remove)}
cnv.addEventListener('pointerdown',e=>{if(!ready||gesture)return;e.preventDefault();$('#hint').hidden=true;const p=coords(e);if(mode==='wand'){void selectAt(p);return}selection++;history();gesture={id:e.pointerId,p};cnv.setPointerCapture(e.pointerId);brushAt(p.x,p.y,mode==='erase');render()});
cnv.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const p=coords(e);line(gesture.p,p,mode==='erase');gesture.p=p;render()});
for(const n of ['pointerup','pointercancel','lostpointercapture'])cnv.addEventListener(n,e=>{if(gesture?.id===e.pointerId)gesture=null});
// Deterministic local colour-region fallback. It is not presented as ML.
function seedColor(p){let a=[0,0,0],n=0;for(let y=Math.max(0,p.y-2);y<=Math.min(src.height-1,p.y+2);y++)for(let x=Math.max(0,p.x-2);x<=Math.min(src.width-1,p.x+2);x++){const i=(y*src.width+x)*4;for(let c=0;c<3;c++)a[c]+=orig.data[i+c];n++}return a.map(v=>v/n)}
function chroma(r,g,b){return [r-g,g-b,r-b]}
function similarity(j,seed){const o=orig.data,r=o[j],g=o[j+1],b=o[j+2],x=chroma(r,g,b),s=chroma(...seed),sl=luminance(...seed),l=luminance(r,g,b);const sm=Math.max(...seed)-Math.min(...seed);if(sm>28){
 const nx=Math.hypot(...x),ns=Math.hypot(...s),cos=nx&&ns?(x[0]*s[0]+x[1]*s[1]+x[2]*s[2])/(nx*ns):0;return nx>13&&l>25?Math.max(0,Math.min(1,(cos-.46)/.44))*Math.max(0,Math.min(1,(nx-10)/20)):0
 }return Math.max(0,1-(Math.hypot(r-seed[0],g-seed[1],b-seed[2])*.63+Math.abs(l-sl)*.45)/85)}
function flood(p,seed){const w=src.width,h=src.height,n=w*h,seen=new Uint8Array(n),q=new Int32Array(n),out=new Uint8Array(n);let head=0,tail=0;const start=p.y*w+p.x;q[tail++]=start;seen[start]=1;while(head<tail){const i=q[head++],x=i%w,y=(i/w)|0,s=similarity(i*4,seed);if(s<.48&&i!==start)continue;out[i]=Math.round(255*Math.min(1,s*1.35));const add=j=>{if(!seen[j]){seen[j]=1;q[tail++]=j}};if(x>0)add(i-1);if(x<w-1)add(i+1);if(y>0)add(i-w);if(y<h-1)add(i+w)}return out}
async function getSegmenter(onProgress=()=>{}){
 if(segmenter)return segmenter;if(segmenterPromise)return segmenterPromise;
 segmenterPromise=(async()=>{
 const mp=await import('./vendor/vision_bundle.mjs'),ac=new AbortController(),timer=setTimeout(()=>ac.abort(),90000);
 const total=30525312+13793926;let received=0,last=-1;
 async function assemble(prefix,totalSize,expectedHash){
  const out=new Uint8Array(totalSize),chunk=8388608;
  await Promise.all(Array.from({length:Math.ceil(totalSize/chunk)},(_,n)=>(async()=>{
   const r=await fetch(prefix+n,{signal:ac.signal});if(!r.ok||!r.body)throw Error('asset download');
   const off=n*chunk,len=Math.min(chunk,totalSize-off);let at=0;const rd=r.body.getReader();
   try{for(;;){const {done,value}=await rd.read();if(done)break;if(at+value.length>len)throw Error('asset size');out.set(value,off+at);at+=value.length;received+=value.length;const percent=Math.floor(received*100/total);if(percent!==last){last=percent;onProgress(percent)}}if(at!==len)throw Error('asset size')}finally{rd.releaseLock()}
  })()));
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',out)),x=>x.toString(16).padStart(2,'0')).join('');if(digest!==expectedHash)throw Error('asset integrity');return out;
 }
 let model,wasm;
 try{[model,wasm]=await Promise.all([
  assemble('./vendor/magictouch.part',30525312,'38431bc66b883404e8397f74c3579404315b9b52b04a46c6346fe906a7309b03'),
  assemble('./vendor/wasm/vision_wasm_internal.part',13793926,'19a52123f13011bc106556d5c40f5deda922e01220ebb9acca9b2c7292bd0122')
 ])}finally{clearTimeout(timer);ac.abort()}
 onProgress(101);const wasmUrl=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'}));wasm=null;
 try{const fileset=await mp.FilesetResolver.forVisionTasks(new URL('./vendor/wasm/',location.href).href.replace(/\/$/,''),false);
  fileset.wasmBinaryPath=wasmUrl;
  return await mp.InteractiveSegmenter.createFromOptions(fileset,{baseOptions:{modelAssetBuffer:model,delegate:'CPU',crossOriginStorage:false}})
 }finally{URL.revokeObjectURL(wasmUrl)}
})();try{segmenter=await segmenterPromise;return segmenter}catch(e){segmenterPromise=null;throw e}
}
async function selectAt(p){history();commit();const id=++selection,iv=imageVersion,seed=seedColor(p);mask=flood(p,seed);if(!mask.some(v=>v>0))brushAt(p.x,p.y,false);render();status('Выделение готово • уточняю границы…');try{
 const seg=await getSegmenter(n=>{if(ready&&selection===id&&imageVersion===iv)status(n<=100?'Можно красить • загружаю уточнение '+n+'%':'Можно красить • уточняю границы…')});if(!ready||selection!==id||imageVersion!==iv)return;
 if(modelImage!==iv){seg.setImage(src);modelImage=iv}const result=seg.segment([{brushMode:1,point:[{x:p.x/src.width,y:p.y/src.height}],isCompleted:true}]);try{const a=result.getAsFloat32Array(),mw=result.width,mh=result.height,w=src.width,h=src.height;let next=new Uint8Array(w*h),count=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let i=y*w+x,k=Math.min(mh-1,Math.floor(y*mh/h))*mw+Math.min(mw-1,Math.floor(x*mw/w)),confidence=a[k],sim=similarity(i*4,seed);let m=Math.max(0,Math.min(1,(confidence-.35)/.42))*Math.max(0,Math.min(1,(sim-.19)/.5));next[i]=Math.round(m*255);if(next[i]>100)count++}
 if(count>15&&count<w*h*.9){mask=next;render();status('Объект выбран • можно красить')}else status('Ручное выделение • можно уточнить кистью')
 }finally{result.close()}
 }catch(e){if(selection===id){status('Локальное выделение по цвету • уточни кистью');console.warn('Photo segmentation unavailable:',e?.message||String(e))}}
}
$('#save').onclick=async()=>{if(!orig)return;const out=document.createElement('canvas');out.width=src.width;out.height=src.height;out.getContext('2d').putImageData(new ImageData(output(false),src.width,src.height),0,0);out.toBlob(async blob=>{if(!blob)return;const file=new File([blob],'photo-garage.jpg',{type:'image/jpeg'});try{const mobile=/iPhone|iPad|Android/i.test(navigator.userAgent)||navigator.maxTouchPoints>1;if(mobile&&navigator.canShare?.({files:[file]})&&navigator.share){await navigator.share({files:[file]});return}}catch(e){if(e.name==='AbortError')return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='photo-garage.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);status('Фото сохранено на устройстве')},'image/jpeg',.92)};
