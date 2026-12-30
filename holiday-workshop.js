// Decorations are wall-mounted, static, and independent of vehicles and saves.
// Local calendar dates: Dec 20 through Jan 14 inclusive.
export function holidaySeason(date=new Date()){
 const m=date.getMonth(),d=date.getDate();
 return (m===11&&d>=20)||(m===0&&d<=14);
}
export const giftIcon='<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="15" y="40" width="70" height="47" rx="8" fill="#b93438" stroke="#643136" stroke-width="3"/><rect x="10" y="30" width="80" height="18" rx="6" fill="#e75f4b" stroke="#643136" stroke-width="3"/><path d="M50 31C20 27 20 5 35 12c8 4 12 11 15 19C80 27 80 5 65 12c-8 4-12 11-15 19Z" fill="#f8cf70" stroke="#9f752b" stroke-width="3"/><path d="M44 32h12v54H44z" fill="#f5d477"/><path d="M20 49h19" stroke="#ffd0ad" stroke-width="3" stroke-linecap="round"/></svg>';
export const holidayStory={id:'holiday-delivery',label:'Новогодний рейс',fallback:'city-midibus',ephemeral:true,load:()=>import('./mission-holiday.js?v=54-holiday').then(m=>m.createHolidayMission)};

// Only small decorative forms within 16 cm of the wall: never in the work bay.
export function decorateHoliday(T,walls){
 const green=new T.MeshStandardMaterial({color:0x245b43,roughness:.9}),light=new T.MeshStandardMaterial({color:0xffd182,emissive:0xffa63d,emissiveIntensity:1.3,roughness:.35}),red=new T.MeshStandardMaterial({color:0xc63d3e,metalness:.25,roughness:.32}),gold=new T.MeshStandardMaterial({color:0xf4c45c,metalness:.42,roughness:.28});
 const bulbGeo=new T.SphereGeometry(.052,10,7),leafGeo=new T.ConeGeometry(.085,.24,5),wireMat=new T.MeshStandardMaterial({color:0x263f38,roughness:.85});
 const dummy=new T.Object3D(),vec=(x,y,z)=>new T.Vector3(x,y,z);
 const positions=[[-5.2,-1.3,3.94],[-4.9,-1.4,2.85],[2.2,5.8,3.80],[-1.7,1.9,2.90]];
 const all=[];
 walls.forEach((wall,i)=>{
  const group=new T.Group();group.name='Holiday wall decor';wall.add(group);all.push(group);
  const [a,b,y]=positions[i],path=[];
  for(let k=0;k<=24;k++){const t=k/24;path.push(vec(a+(b-a)*t,y-.21*Math.sin(t*Math.PI),.16));}
  group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),32,.016,6,false),wireMat));
  const bulbs=new T.InstancedMesh(bulbGeo,light,19),leaves=new T.InstancedMesh(leafGeo,green,48);
  for(let k=0;k<19;k++){let t=k/18;dummy.position.set(a+(b-a)*t,y-.21*Math.sin(t*Math.PI)-.07,.185);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);dummy.updateMatrix();bulbs.setMatrixAt(k,dummy.matrix)}
  for(let k=0;k<48;k++){let t=Math.floor(k/2)/23;dummy.position.set(a+(b-a)*t,y-.21*Math.sin(t*Math.PI),.12);dummy.rotation.set(0,0,k%2?.8:-.8);dummy.scale.set(1,1,.45);dummy.updateMatrix();leaves.setMatrixAt(k,dummy.matrix)}
  bulbs.instanceMatrix.needsUpdate=true;leaves.instanceMatrix.needsUpdate=true;group.add(leaves,bulbs);
  // Small wreath, fixed high on a clean length of wall, not the shutter or window.
  const x=[-6.35,-5.95,6.60,-.2][i],wy=[2.76,2.55,2.5,2.65][i];
  const wreath=new T.Mesh(new T.TorusGeometry(.27,.087,8,28),green);wreath.position.set(x,wy,.15);group.add(wreath);
  const ornaments=new T.InstancedMesh(new T.SphereGeometry(.045,10,7),red,7);
  for(let k=0;k<7;k++){let angle=k*Math.PI*2/7;dummy.position.set(x+.27*Math.cos(angle),wy+.27*Math.sin(angle),.222);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);dummy.updateMatrix();ornaments.setMatrixAt(k,dummy.matrix)}
  ornaments.instanceMatrix.needsUpdate=true;group.add(ornaments);
  const bow=new T.Mesh(new T.BoxGeometry(.16,.085,.04),gold);bow.position.set(x,wy-.29,.239);group.add(bow);
 });
 return all;
}
