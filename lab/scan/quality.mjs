// Opposite fixed-camera turntable views should have broadly mirrored
// silhouettes even for asymmetric toys. Minor perspective/angle effects are
// expected. Flag only substantial, corroborated loss, never use a hull made
// by silently intersecting a clearly truncated silhouette.
export class RetakeView extends Error{
 constructor(index,message,details={}){super(message);this.name='RetakeView';this.viewIndex=index;this.details=details;}
}
export function mirrorIoU(a,b){
 const A=a.b,B=b.b,ac=(A.x0+A.x1)/2,bc=(B.x0+B.x1)/2,dx=Math.max(1,Math.round(Math.min(A.w,B.w)*.035)),dy=Math.max(1,Math.round(Math.min(A.h,B.h)*.025));
 let best=0;
 for(const ox of [-dx,0,dx])for(const oy of [-dy,0,dy]){
  let overlap=0;
  for(let y=A.y0;y<=A.y1;y++){const Y=y-A.y1+B.y1+oy;if(Y<0||Y>=b.h)continue;
   for(let x=A.x0;x<=A.x1;x++)if(a.mask[y*a.w+x]){const X=Math.round(bc-(x-ac)+ox);if(X>=0&&X<b.w&&b.mask[Y*b.w+X])overlap++;}}
  best=Math.max(best,overlap/Math.max(1,A.count+B.count-overlap));
 }
 return best;
}
export function inspectViews(data){
 const heights=data.map(v=>v.b.h).sort((a,b)=>a-b),mid=(heights[3]+heights[4])/2,reports=[];
 for(let i=0;i<4;i++){
  const a=data[i],b=data[i+4],iou=mirrorIoU(a,b);
  // A cut body usually loses both support width and occupied area. Do not
  // punish modest size differences caused by perspective or imperfect turns.
  const check=(v,other,index)=>{
   const A=v.b,B=other.b,wl=1-A.w/B.w,hl=1-A.h/B.h,al=1-A.count/B.count;
   const widthPx=B.w-A.w,heightPx=B.h-A.h,px=Math.max(4,Math.min(v.w,v.h)*.025);
   const width=(wl>=.12&&al>=.05&&widthPx>=px&&iou<.89)||(wl>=.18&&widthPx>=px&&al>=.025&&iou<.86)||(wl>=.10&&al>=.015&&widthPx>=px&&iou<.80&&wl-hl>=.06);
   const height=hl>=.14&&heightPx>=px&&al>=.10&&iou<.86;
   const area=al>=.24&&iou<.76;
   // Severe departure from the common height is independent of the
   // opposing pair; protects captures made at the wrong distance.
   const scale=A.h<mid*.68||A.h>mid*1.35;
   if(width||height||area||scale)reports.push({index,opposite:(index+4)%8,iou,widthLoss:wl,heightLoss:hl,areaLoss:al,reason:scale?'scale':width?'width':height?'height':'area',score:Math.max(wl,hl,al,scale?Math.abs(1-A.h/mid):0)+(1-iou)*.15});
  };
  check(a,b,i);check(b,a,i+4);
 }
 return reports.sort((a,b)=>b.score-a.score);
}
export function requireConsistentViews(data){
 const q=inspectViews(data)[0];if(!q)return;
 throw new RetakeView(q.index,'Ракурс '+(q.index+1)+' отличается. Проверь, что игрушка целиком зелёная. Исправь маску или пересними. Остальные 7 на месте.',q);
}
