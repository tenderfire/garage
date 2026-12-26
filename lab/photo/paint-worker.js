// Dedicated image worker. Decode/downsample, masks, painting, history, rendering
// and export are all off the main UI thread. All bytes stay on the device.
importScripts('recolor.js?v=3');
const SC=self.SurfaceColor;
let lab=null,paintRefs=new Map();
let src=null,ctx=null,w=0,h=0,original=null,painted=null,fg=null,hasFG=false,version=0,history=[],showMask=false,stroke=null,revision=0;
const post=(type,v={})=>self.postMessage({type,version,...v});
function snapshot(){const prev={painted:painted.slice(),fg:fg.slice(),hasFG,showMask};history.push(prev);while(history.length>6)history.shift();post('undo',{available:true});return prev}
function imageData(maskPreview=true){const d=painted.slice();if(maskPreview&&showMask&&hasFG)for(let i=0;i<fg.length;i++){if(!fg[i])continue;const a=fg[i]/255*.26,j=i*4;const x=i%w,y=(i/w)|0,edge=x<=1||y<=1||x>=w-2||y>=h-2||fg[i-2]<80||fg[i+2]<80||fg[i-2*w]<80||fg[i+2*w]<80;const v=edge?.78:a;d[j]=d[j]*(1-v)+(edge?242:28)*v;d[j+1]=d[j+1]*(1-v)+(edge?255:215)*v;d[j+2]=d[j+2]*(1-v)+(edge?225:187)*v;}return new ImageData(d,w,h)}
function modelBitmap(){const scale=Math.min(1,768/Math.max(w,h)),small=new OffscreenCanvas(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));const origCanvas=new OffscreenCanvas(w,h);origCanvas.getContext('2d').putImageData(new ImageData(original,w,h),0,0);small.getContext('2d').drawImage(origCanvas,0,0,small.width,small.height);return small.transferToImageBitmap()}
function render(maskId=null){if(!ctx)return;ctx.putImageData(imageData(),0,0);const bitmap=src.transferToImageBitmap();self.postMessage({type:'frame',version,revision:++revision,bitmap,hasFG,maskId,undo:history.length>0},[bitmap])}
function coords(p){return {x:Math.max(0,Math.min(w-1,Math.round(p.x*(w-1)))),y:Math.max(0,Math.min(h-1,Math.round(p.y*(h-1))))}}
function calibration(p,hex,region=null){
 const seed=SC.seedAt(lab,w,h,fg,hasFG,p);if(!seed)return null;
 const hue=seed.C<.055?'neutral'+Math.floor(seed.L*3):'h'+Math.round(Math.atan2(seed.b,seed.a)*12/(2*Math.PI));
 const key=hex+':'+hue;
 if(paintRefs.has(key))return paintRefs.get(key);
 const ref=SC.reference(lab,w,h,fg,hasFG,p,seed,region?.indices),lut=SC.makeLUT(ref,SC.target(hex));
 const c={seed,lut};paintRefs.set(key,c);if(paintRefs.size>24)paintRefs.delete(paintRefs.keys().next().value);return c;
}
function recolorPixel(i,alpha,cal,base,coverage=null){
 if(!cal||alpha<.004)return;
 if(coverage){const a=Math.round(alpha*255);if(a<=coverage[i])return;coverage[i]=a;alpha=a/255}
 const j=i*4,k=SC.lookup(lab,i,cal.lut);
 for(let c=0;c<3;c++)painted[j+c]=alpha>=.999?cal.lut[k+c]:SC.mix(base[j+c],cal.lut[k+c],alpha);
}
function brush(p,mode,hex){
 const r=Math.max(9,Math.round(Math.min(w,h)*.068)),p0=coords(p);
 for(let y=Math.max(0,p0.y-r);y<=Math.min(h-1,p0.y+r);y++)for(let x=Math.max(0,p0.x-r);x<=Math.min(w-1,p0.x+r);x++){
  const dist=Math.hypot(x-p0.x,y-p0.y)/r;if(dist>1)continue;
  const a=Math.min(1,(1-dist)*3.2),i=y*w+x;
  if(mode==='brush'){fg[i]=Math.max(fg[i],Math.round(a*255));hasFG=true;continue}
  if(mode==='erase'){fg[i]=Math.max(0,fg[i]-Math.round(a*255));continue}
  if(mode!=='paint'||!stroke?.cal)continue;
  const alpha=a*(hasFG?fg[i]/255:1);recolorPixel(i,alpha,stroke.cal,stroke.before,stroke.coverage);
 }
}
function paintPanel(p,hex){
 const point=coords(p),seed=SC.seedAt(lab,w,h,fg,hasFG,point);
 const region=SC.panelRegion(lab,w,h,fg,hasFG,point,seed),cal=calibration(point,hex,region);
 if(!cal){post('panel',{filled:false});return}
 const {painted:before}=snapshot();showMask=false;
 if(!region){
  stroke={mode:'paint',color:hex,p,cal,before,coverage:new Uint8Array(w*h)};brush(p,'paint',hex);stroke=null;render();post('panel',{filled:false});return;
 }
 for(let i=0;i<region.inside.length;i++)if(region.inside[i]){
  const x=i%w,y=(i/w)|0,edge=x===0||x===w-1||y===0||y===h-1||!region.inside[i-1]||!region.inside[i+1]||!region.inside[i-w]||!region.inside[i+w];
  recolorPixel(i,(edge?.70:1)*(fg[i]/255),cal,before);
 }
 render();post('panel',{filled:true});
}
function line(a,b,mode,color){const d=Math.hypot((a.x-b.x)*w,(a.y-b.y)*h),steps=Math.max(1,Math.min(64,Math.ceil(d/Math.max(3,Math.min(w,h)*.017))));for(let i=1;i<=steps;i++)brush({x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps},mode,color)}
self.onmessage=async e=>{const d=e.data;
 try{
 if(d.type==='load'){
  version=d.version;const local=version;const bm=d.bitmap||await createImageBitmap(d.blob,{imageOrientation:'from-image'});if(local!==version){bm.close();return}
  const k=Math.min(1,1120/Math.max(bm.width,bm.height));w=Math.max(1,Math.round(bm.width*k));h=Math.max(1,Math.round(bm.height*k));src=new OffscreenCanvas(w,h);ctx=src.getContext('2d',{willReadFrequently:true});ctx.drawImage(bm,0,0,w,h);bm.close();
  original=ctx.getImageData(0,0,w,h).data;lab=SC.prepare(original);paintRefs.clear();painted=original.slice();fg=new Uint8Array(w*h);hasFG=false;history=[];showMask=false;stroke=null;
  // Smaller inference input limits expensive preprocessing; retains ratio.
  const bitmap=modelBitmap();self.postMessage({type:'ready',version,w,h,modelBitmap:bitmap},[bitmap]);render();return;
 }
 if(d.version!==version||!original)return;
 if(d.type==='model-image'){const bitmap=modelBitmap();self.postMessage({type:'model-image',version,modelBitmap:bitmap},[bitmap]);return}
 if(d.type==='mask'){
  snapshot();const a=new Uint8Array(d.buffer);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let sx=Math.min(d.width-1,Math.round(x*(d.width-1)/Math.max(1,w-1))),sy=Math.min(d.height-1,Math.round(y*(d.height-1)/Math.max(1,h-1)));fg[y*w+x]=a[sy*d.width+sx]}
  hasFG=true;showMask=true;render(d.id);return;
 }
 if(d.type==='mode'){showMask=d.mode==='wand'||d.mode==='brush'||d.mode==='erase';render();return}
 if(d.type==='panel'){paintPanel(d.p,d.color);return}
 if(d.type==='stroke-start'){const prev=snapshot();stroke={mode:d.mode,color:d.color,p:d.p,before:prev.painted,cal:d.mode==='paint'?calibration(coords(d.p),d.color):null,coverage:d.mode==='paint'?new Uint8Array(w*h):null};showMask=d.mode!=='paint';brush(d.p,d.mode,d.color);render();return}
 if(d.type==='stroke-move'&&stroke){line(stroke.p,d.p,stroke.mode,stroke.color);stroke.p=d.p;render();return}
 if(d.type==='stroke-end'){stroke=null;return}
 if(d.type==='undo'){stroke=null;const prev=history.pop();if(prev){painted=prev.painted;fg=prev.fg;hasFG=prev.hasFG;showMask=prev.showMask}render();return}
 if(d.type==='reset'){snapshot();paintRefs.clear();painted=original.slice();fg.fill(0);hasFG=showMask=false;stroke=null;render();return}
 if(d.type==='export'){ctx.putImageData(imageData(false),0,0);const blob=await src.convertToBlob({type:'image/jpeg',quality:.92});post('export',{blob});return}
 }catch(err){post('error',{message:String(err.message||err)})}
};
