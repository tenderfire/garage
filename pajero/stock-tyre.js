// The stock casting is a separate mesh. Keep its bead seat and the original
// 732 × 264 mm tyre envelope, including when a wheel is cloned for service.
function casing(T) {
 const positions=[], colors=[], uv=[], indices=[];
 const tau=2*Math.PI;
 function point(x,r,angle,shade,u=0,v=0) {
  positions.push(x*.001,r*Math.cos(angle)*.001,r*Math.sin(angle)*.001);
  colors.push(shade,shade+1,shade+2);
  uv.push(u,v);
  return positions.length/3-1;
 }
 function quad(a,b,c,d){indices.push(a,b,c,a,c,d);}

 // Axial offset, radius and linear rubber shade. The narrow ridges either
 // side of the lettering are turned with the bead and the rounded sidewall.
 const side=[
  [109,248,3],[124,248,5],[128,250,9],[129,252,11],[129,255,7],
  [127,257,4],[128,260,10],[129.5,262,17],[129.5,264,9],
  [128.5,265,6],[130.8,277,15],[131.3,287,16],[131,295,15],
  [130,302,11],[132,303,18],[131.5,305,12],[129,306,5],
  [128,309,9],[126.5,310,5],[125,313,8],[119,320,8],[111,325,6],
  [104,330,3],[95,337,2],[80,348,2],[62,355,2],[25,357,2]
 ];
 const section=[...side,...side.slice().reverse().map(([x,r,c])=>[-x,r,c])];
 const steps=112, stride=section.length;
 for(let i=0;i<=steps;i++){
  for(const [x,r,c] of section){
   point(x,r,tau*i/steps,c,x<0?i/steps:1-i/steps,T.MathUtils.clamp((r-264)/40,0,1));
  }
  if(i)for(let j=0;j<stride;j++){
   const k=(i-1)*stride+j,next=(i-1)*stride+(j+1)%stride;
   quad(k,next,next+stride,k+stride);
  }
 }

 // Five staggered ribs. Every block has bevels and a cut across the crown.
 // Each row gives the X station, groove floor, crown and sweep in mm.
 const middle=[[-17,356,366,4],[0,356,366,0],[17,356,366,4]];
 const inner=[[24,356,366,-4],[38,356,366,2],[46,355,365.8,1],[59,354,364.5,6]];
 const shoulder=[[66,352,363,-6],[78,347,359,-2],[92,337,350,2],
  [102,329,339,6],[111,323,326,5]];
 const count=56, pitch=tau/count;
 function block(rows,sign,angle){
  let previous;
  for(const [x,floor,top,sweep] of rows){
   const row=[];
   for(const [t,r,c] of [
    [-18,floor,2],[-16,top-1.6,6],[-14,top,12],[-1.3,top,9],
    [0,top-2,3],[1.3,top,9],[14,top,11],[16,top-1.6,6],[18,floor,2]
   ])row.push(point(x*sign,r,angle+(sweep+t)/366,c));
   if(previous)for(let j=1;j<row.length;j++){
    if(sign>0)quad(previous[j-1],previous[j],row[j],row[j-1]);
    else quad(previous[j-1],row[j-1],row[j],previous[j]);
   }
   if(x===rows[0][0]||x===rows.at(-1)[0]){
    const flip=(x===rows[0][0])===(sign>0);
    for(let j=2;j<row.length;j++){
     if(flip)indices.push(row[0],row[j],row[j-1]);
     else indices.push(row[0],row[j-1],row[j]);
    }
   }
   previous=row;
  }
 }
 for(let i=0;i<count;i++){
  const a=i*pitch;
  block(middle,1,a);
  for(const sign of [-1,1]){
   block(inner,sign,a+pitch*(.28+sign*.16));
   block(shoulder,sign,a+pitch*(.67+sign*.21));
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 geometry.computeBoundingBox();
 geometry.computeBoundingSphere();
 return geometry;
}

// One seamless relief strip, read in opposite directions on the two faces.
// The edge pixels are uniform so the tread and rim stay unprinted.
function sidewall(T){
 const canvas=document.createElement('canvas');
 canvas.width=2048;canvas.height=64;
 const g=canvas.getContext('2d');
 g.fillStyle='#b8b8b8';g.fillRect(0,0,2048,64);
 g.fillStyle='#e7e7e7';g.textAlign='center';g.textBaseline='middle';
 for(const [i,label] of ['ALL SEASON','RADIAL','TOURING','H / T'].entries()){
  const x=i*512;
  g.font='900 36px sans-serif';
  g.fillText(label,x+256,33);
  for(const edge of [x+22,x+413])for(let j=0;j<8;j++){
   g.beginPath();
   const start=edge+j*10;
   g.moveTo(start,46);g.lineTo(start+13,18);g.lineTo(start+17,18);g.lineTo(start+4,46);
   g.fill();
  }
 }
 const map=new T.CanvasTexture(canvas);
 map.anisotropy=4;
 return map;
}

export function detailStockTyres(T,car){
 const tyres=['FL','FR','RL','RR'].map(key=>car.getObjectByName('Wheel_'+key+'_Tire_Rubber'));
 if(!tyres.every(o=>o?.isMesh))return;
 const geometry=casing(T),material=tyres[0].material.clone();
 material.color.set(0xffffff);
 material.vertexColors=true;
 material.roughness=.78;
 if(typeof document!=='undefined'){
  material.bumpMap=material.map=sidewall(T);
  material.bumpScale=.085;
 }
 for(const tyre of tyres){
  tyre.geometry.dispose();
  tyre.geometry=geometry;
  tyre.material=material;
 }
 return geometry;
}
