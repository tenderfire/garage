// Photo pixels and all paint state stay on-device. Each output pixel is
// reconstructed from original immutable data + material target + coverage.
importScripts('recolor.js?v=4','body-mask.js?v=4');
const SC=self.SurfaceColor,BM=self.BodyMask;
let lab=null,paintRefs=new Map(),paintHex=[''],sourceRef=null,bodySeed=null,pendingBody=null;
let src=null,ctx=null,w=0,h=0,original=null,painted=null,fg=null,carMask=null,guard=null,coverage=null,targets=null,hasFG=false,hasCar=false,version=0,history=[],showMask=false,stroke=null,revision=0;
const post=(type,v={})=>self.postMessage({type,version,...v});
function snapshot(){const prev={painted:painted.slice(),fg:fg.slice(),carMask:carMask.slice(),guard:guard.slice(),coverage:coverage.slice(),targets:targets.slice(),hasFG,hasCar,showMask,sourceRef,bodySeed,paintRefs:new Map(paintRefs),paintHex:paintHex.slice()};history.push(prev);while(history.length>6)history.shift();return prev}
function imageData(maskPreview=true){const d=painted.slice();if(maskPreview&&showMask&&hasFG)for(let i=0;i<fg.length;i++){if(!fg[i])continue;const a=fg[i]/255*.27,j=i*4;const x=i%w,y=(i/w)|0,edge=x<=1||y<=1||x>=w-2||y>=h-2||fg[i-2]<80||fg[i+2]<80||fg[i-2*w]<80||fg[i+2*w]<80;const v=edge?.78:a;d[j]=d[j]*(1-v)+(edge?242:28)*v;d[j+1]=d[j+1]*(1-v)+(edge?255:215)*v;d[j+2]=d[j+2]*(1-v)+(edge?225:187)*v;}return new ImageData(d,w,h)}
function modelBitmap(){const scale=Math.min(1,768/Math.max(w,h)),small=new OffscreenCanvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));const origCanvas=new OffscreenCanvas(w,h);origCanvas.getContext('2d').putImageData(new ImageData(original,w,h),0,0);small.getContext('2d').drawImage(origCanvas,0,0,small.width,small.height);return small.transferToImageBitmap()}
function commitBody(m,nextCar,id){
 if(m.stats.bodyPixels){for(let i=0;i<fg.length;i++){carMask[i]=Math.max(carMask[i],nextCar[i]);guard[i]=Math.max(guard[i],m.guard[i]);fg[i]=guard[i]?0:Math.max(fg[i],m.body[i])}hasCar=true;bodySeed=bodySeed||m.seed;}
 showMask=true;reconcile();render(id,m.stats);
}
function render(maskId=null,stats=null){if(!ctx)return;ctx.putImageData(imageData(),0,0);const bitmap=src.transferToImageBitmap();self.postMessage({type:'frame',version,revision:++revision,bitmap,hasFG,hasCar,maskId,stats,undo:history.length>0},[bitmap])}
function coords(p){return {x:Math.max(0,Math.min(w-1,Math.round(p.x*(w-1)))),y:Math.max(0,Math.min(h-1,Math.round(p.y*(h-1))))}}
function calibration(hex){
 if(!hasFG||!/^#[0-9a-f]{6}$/i.test(hex||''))return null;
 if(paintRefs.has(hex))return paintRefs.get(hex);
 if(!sourceRef)sourceRef=SC.bodyReference(lab,fg,bodySeed);
 if(!sourceRef)return null;
 let id=paintHex.indexOf(hex);if(id<0){if(paintHex.length>=255)return null;id=paintHex.length;paintHex.push(hex)}
 const c={id,lut:SC.makeLUT(sourceRef,SC.target(hex))};paintRefs.set(hex,c);return c;
}
function restore(i){let j=i*4;painted[j]=original[j];painted[j+1]=original[j+1];painted[j+2]=original[j+2];targets[i]=coverage[i]=0}
function pixel(i,a,cal){
 if(!cal||!fg[i]||guard[i]||a<.004)return;
 const v=Math.min(fg[i],Math.round(a*255));
 if(!v)return;
 // Same material target never accumulates opacity. Different target replaces
 // that point's material; the result is still evaluated from the original.
 if(targets[i]===cal.id&&v<=coverage[i])return;
 if(targets[i]!==cal.id&&v<20&&coverage[i]>100)return;
 targets[i]=cal.id;coverage[i]=v;
 const j=i*4,k=SC.lookup(lab,i,cal.lut),alpha=v/255;
 for(let c=0;c<3;c++)painted[j+c]=v===255?cal.lut[k+c]:SC.mix(original[j+c],cal.lut[k+c],alpha);
}
function reconcile(){
 for(let i=0;i<fg.length;i++){
  if(guard[i]||!fg[i]){if(coverage[i])restore(i);continue}
  if(coverage[i]>fg[i]){
   const cal=paintRefs.get(paintHex[targets[i]]);coverage[i]=0;
   if(cal)pixel(i,fg[i]/255,cal);else restore(i);
  }
 }
 hasFG=fg.some(v=>v>0);
}
function dab(p,mode,hex){
 const r=Math.max(9,Math.round(Math.min(w,h)*.068)),p0=coords(p);
 for(let y=Math.max(0,p0.y-r);y<=Math.min(h-1,p0.y+r);y++)for(let x=Math.max(0,p0.x-r);x<=Math.min(w-1,p0.x+r);x++){
  const dist=Math.hypot(x-p0.x,y-p0.y)/r;if(dist>1)continue;
  const a=Math.min(1,(1-dist)*3.2),i=y*w+x;
  if(mode==='brush'){
   // An intentional manual body-mask addition can refine uncertain paint only;
   // automatically protected geometry remains locked. In no-model fallback
   // the user explicitly marks the paint area; no unbounded painting.
   if(guard[i]||(hasCar&&carMask[i]<150))continue;
   fg[i]=Math.max(fg[i],Math.round(a*(hasCar?carMask[i]:255)));hasFG=true;continue;
  }
  if(mode==='erase'){fg[i]=Math.max(0,fg[i]-Math.round(a*255));if(coverage[i]>fg[i])restore(i);continue}
  if(mode==='paint'&&stroke?.cal)pixel(i,a*(fg[i]/255),stroke.cal);
 }
}
function paintPanel(p,hex){
 const point=coords(p);if(!hasFG||fg[point.y*w+point.x]<80||guard[point.y*w+point.x]){post('panel',{filled:false,blocked:true});return}
 const seed=SC.seedAt(lab,w,h,fg,true,point),region=SC.panelRegion(lab,w,h,fg,true,point,seed),cal=calibration(hex);
 if(!cal){post('panel',{filled:false,blocked:true});return}
 snapshot();showMask=false;
 if(!region){
  stroke={mode:'paint',color:hex,p,cal};dab(p,'paint',hex);stroke=null;render();post('panel',{filled:false});return;
 }
 for(let i=0;i<region.inside.length;i++)if(region.inside[i]&&fg[i]&&!guard[i]){
  const x=i%w,y=(i/w)|0,edge=x===0||x===w-1||y===0||y===h-1||!region.inside[i-1]||!region.inside[i+1]||!region.inside[i-w]||!region.inside[i+w];
  pixel(i,(edge?.70:1)*(fg[i]/255),cal);
 }
 render();post('panel',{filled:true});
}
function line(a,b,mode,color){const d=Math.hypot((a.x-b.x)*w,(a.y-b.y)*h),steps=Math.max(1,Math.min(96,Math.ceil(d/Math.max(3,Math.min(w,h)*.017))));for(let i=1;i<=steps;i++)dab({x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps},mode,color)}
self.onmessage=async e=>{const d=e.data;
 try{
 if(d.type==='load'){
  version=d.version;const local=version;const bm=d.bitmap||await createImageBitmap(d.blob,{imageOrientation:'from-image'});if(local!==version){bm.close();return}
  const k=Math.min(1,1120/Math.max(bm.width,bm.height));w=Math.max(1,Math.round(bm.width*k));h=Math.max(1,Math.round(bm.height*k));src=new OffscreenCanvas(w,h);ctx=src.getContext('2d',{willReadFrequently:true});ctx.drawImage(bm,0,0,w,h);bm.close();
  original=ctx.getImageData(0,0,w,h).data;lab=SC.prepare(original);paintRefs.clear();paintHex=[''];sourceRef=bodySeed=pendingBody=null;painted=original.slice();fg=new Uint8Array(w*h);carMask=new Uint8Array(w*h);guard=new Uint8Array(w*h);coverage=new Uint8Array(w*h);targets=new Uint8Array(w*h);hasFG=hasCar=false;history=[];showMask=false;stroke=null;
  const bitmap=modelBitmap();self.postMessage({type:'ready',version,w,h,modelBitmap:bitmap},[bitmap]);render();return;
 }
 if(d.version!==version||!original)return;
 if(d.type==='model-image'){const bitmap=modelBitmap();self.postMessage({type:'model-image',version,modelBitmap:bitmap},[bitmap]);return}
 if(d.type==='mask'){
  snapshot();const a=new Uint8Array(d.buffer),nextCar=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let sx=Math.min(d.width-1,Math.round(x*(d.width-1)/Math.max(1,w-1))),sy=Math.min(d.height-1,Math.round(y*(d.height-1)/Math.max(1,h-1)));nextCar[y*w+x]=a[sy*d.width+sx]}
  const seed=d.seed||{x:.5,y:.5};const m=BM.build(lab,w,h,nextCar,seed);
  if(d.refine&&m.stats.neutral&&!m.stats.ambiguous&&m.negativePoints?.length>=3){
   pendingBody={m,nextCar,seed,id:d.id};post('refine-request',{id:d.id,seed,negative:m.negativePoints});return;
  }
  commitBody(m,nextCar,d.id);return;
 }
 if(d.type==='refine-mask'&&pendingBody?.id===d.id){
  const {m,nextCar}=pendingBody;pendingBody=null;const a=new Uint8Array(d.buffer);
  let count=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const k=y*w+x;if(!m.body[k])continue;const sx=Math.min(d.width-1,Math.round(x*(d.width-1)/Math.max(1,w-1))),sy=Math.min(d.height-1,Math.round(y*(d.height-1)/Math.max(1,h-1))),z=sy*d.width+sx;
   // Hard intersection (and one inference-pixel interior) closes reflections
   // which looked like body in the source-material pass. Never restore denied
   // glass or tyre pixels from an earlier edit.
   if(!a[z]||sx<1||sy<1||sx>=d.width-1||sy>=d.height-1||!a[z-1]||!a[z+1]||!a[z-d.width]||!a[z+d.width]){m.body[k]=0;m.guard[k]=255;}else count++;
  }
  m.stats.bodyPixels=count;m.stats.coverage=count/(w*h);m.stats.refined=true;commitBody(m,nextCar,d.id);return;
 }
 if(d.type==='refine-failed'&&pendingBody?.id===d.id){
  const {nextCar,seed}=pendingBody;pendingBody=null;
  const m=BM.build(lab,w,h,nextCar,seed,true);m.stats.refineFallback=true;commitBody(m,nextCar,d.id);return;
 }
 if(d.type==='refine-cancel'){pendingBody=null;return}
 if(d.type==='mode'){showMask=d.mode==='wand'||d.mode==='brush'||d.mode==='erase';render();return}
 if(d.type==='panel'){paintPanel(d.p,d.color);return}
 if(d.type==='stroke-start'){
  if(d.mode==='paint'&&!hasFG){post('panel',{filled:false,blocked:true});return}
  snapshot();stroke={mode:d.mode,color:d.color,p:d.p,cal:d.mode==='paint'?calibration(d.color):null};showMask=d.mode!=='paint';dab(d.p,d.mode,d.color);render();return;
 }
 if(d.type==='stroke-move'&&stroke){line(stroke.p,d.p,stroke.mode,stroke.color);stroke.p=d.p;render();return;}
 if(d.type==='stroke-end'){if(stroke?.mode==='erase')reconcile();stroke=null;render();return}
 if(d.type==='undo'){stroke=null;const prev=history.pop();if(prev){({painted,fg,carMask,guard,coverage,targets,hasFG,hasCar,showMask,sourceRef,bodySeed,paintRefs,paintHex}=prev)}render();return}
 if(d.type==='reset'){snapshot();paintRefs.clear();paintHex=[''];sourceRef=bodySeed=pendingBody=null;painted=original.slice();fg.fill(0);carMask.fill(0);guard.fill(0);targets.fill(0);coverage.fill(0);hasFG=hasCar=showMask=false;stroke=null;render();return}
 if(d.type==='export'){ctx.putImageData(imageData(false),0,0);const blob=await src.convertToBlob({type:'image/jpeg',quality:.92});post('export',{blob});return}
 }catch(err){post('error',{message:String(err.message||err)})}
};
