/** Race tyres of the electric Formula: actual same-envelope custom tyres.
 * The alternative compounds are visual and mechanical parts, not a rescaled
 * road wheel. Sidewall is wider than every rim, spoke and centre-lock face.
 */
export const diverseWheelLabels=Object.freeze({
 'formula-electric':Object.freeze({original:'Заводские шины',sport:'Гоночный слик — красная полоса',gold:'Промежуточные шины — зелёная полоса',blue:'Дождевые шины — синяя полоса'})
});
export function makeDiverseWheel(T,name,r,width,type){
 if(name!=='formula-electric'||!['sport','gold','blue'].includes(type))return null;
 const g=new T.Group(),material=(c,metal=.12,rough=.52)=>new T.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});
 const rubber=material(0x282b2d,.03,.87),rim=material(0x343e45,.7,.32),steel=material(0xadb4b5,.8,.27),rotor=material(0x737b80,.75,.44),band=material({sport:0xe94339,gold:0x42c66f,blue:0x3c8bea}[type],.05,.68);
 function add(geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;}
 function lathe(profile,mat){const geo=new T.LatheGeometry(profile.map(([rr,x])=>new T.Vector2(rr,x)),96);geo.rotateZ(-Math.PI/2);return add(geo,mat);}
 const ir=r*.61,h=width/2,tread=type==='sport'?r:r*(type==='gold'?.973:.955);
 lathe([[ir,-h*.67],[r*.78,-h*.96],[r*.90,-h],[r*.96,-h*.87],[tread,-h*.70],[tread,h*.70],[r*.96,h*.87],[r*.90,h],[r*.78,h*.96],[ir,h*.67],[ir,-h*.67]],rubber);
 // Crown blocks on intermediate and wet tyres: radial cuts are real gaps, not
 // a painted tread. At the crown the vertices match the precise stock radius.
 if(type!=='sport'){
  const pos=[],idx=[];const rows=type==='gold'?3:4,N=type==='gold'?48:40;
  function wedge(x0,x1,a0,a1){const base=pos.length/3,mid=(a0+a1)*.5;
   for(const rad of [tread,r])for(const x of [x0,x1])for(const a of [a0,mid,a1])pos.push(x,rad*Math.cos(a),rad*Math.sin(a));
   const quad=(a,b,c,d)=>idx.push(base+a,base+b,base+c,base+a,base+c,base+d);
   quad(6,9,10,7);quad(7,10,11,8);quad(0,6,7,1);quad(1,7,8,2);quad(3,4,10,9);quad(4,5,11,10);quad(0,3,9,6);quad(2,8,11,5);
  }
  for(let row=0;row<rows;row++){const pitch=width*.69/rows,xc=-width*.345+(row+.5)*pitch,gap=pitch*(type==='gold'?.12:.17);for(let i=0;i<N;i++){const a=2*Math.PI*i/N+(row===0?0:((row%2)*.24*2*Math.PI/N)),half=Math.PI/N*(type==='gold'?.91:.79);wedge(xc-pitch*.5+gap,xc+pitch*.5-gap,a-half,a+half);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();add(geo,rubber);
 }
 // Continuous sidewall compound marks recessed into the rubber face.
 for(const s of [-1,1])lathe([[r*.805,s*h*.956],[r*.831,s*h*.965],[r*.825,s*h*.974],[r*.803,s*h*.963],[r*.805,s*h*.956]],band);
 function disk(rr,depth,x,m){const geo=new T.CylinderGeometry(rr,rr,depth,64);geo.rotateZ(Math.PI/2);return add(geo,m,x);}
 disk(ir*.98,width*.54,0,rim);
 for(const s of [-1,1]){
  lathe([[ir*.97,s*h*.60],[ir*.97,s*h*.69],[ir*.89,s*h*.72],[ir*.85,s*h*.58],[ir*.97,s*h*.60]],steel);
  disk(ir*.72,width*.04,s*h*.52,rotor);
  disk(ir*.23,width*.12,s*h*.62,rim);
  for(let i=0;i<8;i++){const a=2*Math.PI*i/8;const spoke=add(new T.BoxGeometry(width*.10,ir*.78,ir*.10),steel,s*h*.63,Math.cos(a)*ir*.49,Math.sin(a)*ir*.49);spoke.rotation.x=a;}
  disk(ir*.12,width*.08,s*h*.76,steel);
 }
 return g;
}
