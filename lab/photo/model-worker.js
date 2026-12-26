// Classic dedicated worker: MediaPipe's classic WASM loader can use importScripts.
// Photo pixels never leave local browser memory.
let segmenter=null,segmenterPromise=null,image=null,imageVersion=0,modelImage=0,latest=0;
const post=(type,v={})=>self.postMessage({type,...v});
async function getSegmenter(onProgress=()=>{}){
 if(segmenter)return segmenter;if(segmenterPromise)return segmenterPromise;
 segmenterPromise=(async()=>{
 const mp=await import('./vendor/vision_bundle.mjs'),ac=new AbortController(),timer=setTimeout(()=>ac.abort(),90000);
 const total=30525312+13793926;let received=0,last=-1;
 async function assemble(prefix,totalSize,expectedHash){
  const out=new Uint8Array(totalSize),chunk=8388608;
  await Promise.all(Array.from({length:Math.ceil(totalSize/chunk)},(_,n)=>(async()=>{
   const r=await fetch(prefix+n,{signal:ac.signal,cache:'force-cache'});if(!r.ok||!r.body)throw Error('asset download');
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

function morphology(src,w,h,r,dilate){
 const out=new Uint8Array(src.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let a=dilate?0:1;
  for(let dy=-r;dy<=r;dy++){const yy=y+dy;if(yy<0||yy>=h){if(!dilate)a=0;continue}for(let dx=-r;dx<=r;dx++){const xx=x+dx;if(dx*dx+dy*dy>r*r)continue;const v=xx>=0&&xx<w?src[yy*w+xx]:0;if(dilate){if(v){a=1;break}}else if(!v){a=0;break}}if(a===+dilate)break}
  out[y*w+x]=a;
 }return out
}
// Use a complete connected object, never colour islands. The point selects a
// component; narrow boundary gaps close, tiny enclosed holes fill.
function foreground(conf,w,h,x,y){
 const n=w*h,raw=new Uint8Array(n),seed=Math.round(y*(h-1))*w+Math.round(x*(w-1));
 for(let i=0;i<n;i++)raw[i]=conf[i]>=.45?1:0;
 const r=Math.max(1,Math.min(3,Math.round(Math.min(w,h)*.006)));
 const dense=morphology(morphology(raw,w,h,r,true),w,h,r,false);
 const q=new Int32Array(n),seen=new Uint8Array(n);let best=null,bestDist=Infinity,bestCount=0,rawCount=raw.reduce((a,b)=>a+b,0);
 for(let i=0;i<n;i++){if(!dense[i]||seen[i])continue;let head=0,tail=1;q[0]=i;seen[i]=1;let nearest=Infinity;
  while(head<tail){const k=q[head++],xx=k%w,yy=(k/w)|0;nearest=Math.min(nearest,(xx-(seed%w))**2+(yy-((seed/w)|0))**2);const add=j=>{if(dense[j]&&!seen[j]){seen[j]=1;q[tail++]=j}};if(xx>0)add(k-1);if(xx<w-1)add(k+1);if(yy>0)add(k-w);if(yy<h-1)add(k+w)}
  if(tail>=Math.max(16,n*.002)&&nearest<bestDist){bestDist=nearest;bestCount=tail;best=q.slice(0,tail)}
 }
 if(!best||bestCount>n*.90||bestDist>(Math.min(w,h)*.07)**2)return null;
 const chosen=new Uint8Array(n);for(const k of best)chosen[k]=1;
 // Fill enclosed holes only when small relative to selected object.
 seen.fill(0);for(let i=0;i<n;i++){if(chosen[i]||seen[i])continue;let head=0,tail=1,edge=false;q[0]=i;seen[i]=1;
  while(head<tail){const k=q[head++],xx=k%w,yy=(k/w)|0;if(xx===0||xx===w-1||yy===0||yy===h-1)edge=true;const add=j=>{if(!chosen[j]&&!seen[j]){seen[j]=1;q[tail++]=j}};if(xx>0)add(k-1);if(xx<w-1)add(k+1);if(yy>0)add(k-w);if(yy<h-1)add(k+w)}
  if(!edge&&tail<bestCount*.025)for(let j=0;j<tail;j++)chosen[q[j]]=1;
 }
 const interior=morphology(chosen,w,h,1,false),out=new Uint8Array(n);let count=0;
 for(let i=0;i<n;i++)if(chosen[i]){out[i]=interior[i]?255:Math.round(150+105*Math.max(0,Math.min(1,conf[i])));count++;}
 return {out,stats:{rawCoverage:rawCount/n,coverage:count/n,componentRawRatio:rawCount?Math.min(1,bestCount/rawCount):0,connectedComponents:1}};
}
self.onmessage=async e=>{
 const d=e.data;
 if(d.type==='image'){image?.close();image=d.bitmap;imageVersion=d.version;modelImage=0;latest++;return}
 if(d.type==='warm'){try{const seg=await getSegmenter(n=>post('progress',{value:n,version:d.version}));if(d.version===imageVersion&&image&&modelImage!==d.version){post('stage',{version:d.version,stage:'encode'});seg.setImage(image);modelImage=d.version;}post('warm',{version:d.version})}catch(err){post('unavailable',{version:d.version,error:String(err.message||err)})}return}
 if(!['select','refine'].includes(d.type)||!image||d.version!==imageVersion)return;
 const generation=++latest,t0=performance.now();
 try{
  post('stage',{version:d.version,id:d.id,stage:'prepare'});
  const seg=await getSegmenter(n=>post('progress',{value:n,version:d.version,id:d.id}));if(generation!==latest||d.version!==imageVersion)return;
  if(modelImage!==d.version){post('stage',{version:d.version,id:d.id,stage:'encode'});seg.setImage(image);modelImage=d.version;}
  post('stage',{version:d.version,id:d.id,stage:'segment'});const strokes=[{brushMode:1,point:[{x:d.x,y:d.y}],isCompleted:true}];if(d.type==='refine')for(const q of (d.negative||[]).slice(0,7))strokes.push({brushMode:2,point:[{x:q.x,y:q.y}],isCompleted:true});const result=seg.segment(strokes);
  try{const a=result.getAsFloat32Array(),w=result.width,h=result.height;if(d.type==='refine'){const out=Uint8Array.from(a,x=>x>=.60?255:0);self.postMessage({type:'refined',version:d.version,id:d.id,width:w,height:h,buffer:out.buffer},[out.buffer]);return;}const fg=foreground(a,w,h,d.x,d.y);
   if(!fg){post('nomask',{version:d.version,id:d.id});return}
   self.postMessage({type:'mask',version:d.version,id:d.id,width:w,height:h,buffer:fg.out.buffer,stats:{...fg.stats,ms:Math.round(performance.now()-t0)}},[fg.out.buffer]);
  }finally{result.close()}
 }catch(err){post(d.type==='refine'?'refine-error':'unavailable',{version:d.version,id:d.id,error:String(err.message||err)})}
};
