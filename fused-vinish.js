// Independent tailgate extraction. Only exact authored disconnected parts.
const names={'boxy-off-roader':'Vehicle_Paint_Sand_body','soft-top-4x4':'Vehicle_Paint_Sunset_body','retro-city-car':'Vehicle_Paint_Mint_body','hot-hatchback':'Vehicle_Paint_Red_body','muscle-coupe':'Vehicle_Paint_Orange_body'};
function connected(T,o,car){const p=o.geometry.attributes.position,idx=o.geometry.index,v=[],par=[],hash=new Map(),m=car.matrixWorld.clone().invert().multiply(o.matrixWorld);function find(x){return par[x]===x?x:par[x]=find(par[x])}function union(a,b){a=find(a);b=find(b);if(a!==b)par[b]=a;}for(let i=0;i<p.count;i++){let q=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(m),key=q.toArray().map(x=>Math.round(x*1e4)).join(',');v.push(q);par.push(i);if(hash.has(key))union(i,hash.get(key));else hash.set(key,i);}let tris=[];for(let i=0;i<(idx?.count||p.count);i+=3){let t=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);union(t[0],t[1]);union(t[0],t[2]);tris.push(t);}let comp=new Map();for(let t of tris){let k=find(t[0]);if(!comp.has(k))comp.set(k,[]);comp.get(k).push(t);}return {v,tris,parts:[...comp.values()].map(q=>({q,b:new T.Box3().setFromPoints(q.flatMap(t=>t.map(x=>v[x])))}))}}
function subset(T,g,tri){let ids=tri.flat(),used=[...new Set(ids)],map=new Map(used.map((id,i)=>[id,i])),geo=new T.BufferGeometry();for(const [a,at] of Object.entries(g.attributes)){const data=new Float32Array(used.length*at.itemSize);for(let j=0;j<used.length;j++)for(let c=0;c<at.itemSize;c++)data[j*at.itemSize+c]=at.getComponent(used[j],c);geo.setAttribute(a,new T.BufferAttribute(data,at.itemSize));}geo.setIndex(ids.map(i=>map.get(i)));geo.computeBoundingBox();geo.computeBoundingSphere();return geo;}
export function extractFusedVinish(T,car,name){const paint=names[name];if(!paint)return false;const soft=name==='soft-top-4x4',offset=soft?.0417:0;car.updateWorldMatrix(true,true);let rules={ [paint]:(q,b)=>q.length===3176&&b.min.z<-2.16||q.length===44&&b.min.z<-2.179&&b.max.x<-.70&&b.min.y>.76+offset,
 Vehicle_Skin:(q,b)=>q.length===1624&&b.min.z<-2.12,
 Vehicle_Seal:(q,b)=>q.length===398&&b.min.z<-2.13,
 Vehicle_Glass:(q,b)=>q.length===426&&b.min.z<-2.13,
 Vehicle_Chassis:(q,b)=>b.min.z<-2.23&&b.max.z<-2.13&&b.min.y>.94+offset&&b.max.x<.01,
 Vehicle_Plastic:(q,b)=>b.max.x<.76&&b.min.x>.47&&b.min.z<-2.14&&b.min.y>.74+offset&&b.max.z<-1.96};
 let hinge=[-.755,.80+offset,-2.14];
 const centered=(b,w,back)=>b.min.x>=-w&&b.max.x<=w&&b.max.z<back;
 if(name==='retro-city-car'){hinge=[0,1.42,-1.19];rules={
  [paint]:(q,b)=>q.length===2028&&centered(b,.55,-1.17),Vehicle_Paint_Cream_body:(q,b)=>q.length===118&&centered(b,.43,-1.07),Vehicle_Skin:(q,b)=>q.length===1196&&centered(b,.50,-1.30),Vehicle_Glass:(q,b)=>q.length===232&&centered(b,.43,-1.39),Vehicle_Seal:(q,b)=>q.length===229&&centered(b,.44,-1.37),Vehicle_Frit:(q,b)=>centered(b,.43,-1.39),Vehicle_Plastic:(q,b)=>q.length===44&&centered(b,.22,-1.76),Vehicle_Plate:(q,b)=>centered(b,.22,-1.76),Vehicle_Plate_Back:(q,b)=>centered(b,.22,-1.76),Vehicle_Chrome:(q,b)=>q.length===82&&centered(b,.20,-1.72)};}
 if(name==='hot-hatchback'){hinge=[0,1.41,-1.41];rules={
 [paint]:(q,b)=>(q.length===2584||q.length===156)&&centered(b,.66,-1.34),Vehicle_Skin:(q,b)=>q.length===1840&&centered(b,.61,-1.51),Vehicle_Glass:(q,b)=>q.length===356&&centered(b,.54,-1.63),Vehicle_Seal:(q,b)=>q.length===305&&centered(b,.55,-1.61),Vehicle_Frit:(q,b)=>centered(b,.54,-1.62),Vehicle_Plastic:(q,b)=>q.length===44&&centered(b,.27,-2.02),Vehicle_Plate:(q,b)=>centered(b,.27,-2.02),Vehicle_Plate_Back:(q,b)=>centered(b,.27,-2.02),Vehicle_Lamp_Red:(q,b)=>q.length===44&&centered(b,.14,-1.71)};}
 if(name==='muscle-coupe'){hinge=[0,1.095,-1.656];rules={
 [paint]:(q,b)=>q.length===1850&&centered(b,.66,-1.64),Vehicle_Paint_Black:(q,b)=>(q.length===286||q.length===230)&&centered(b,.69,-1.70)};}
 let pending=[];for(const [n,pick] of Object.entries(rules)){let o=car.getObjectByName(n);if(!o?.isMesh)return false;const {parts,tris}=connected(T,o,car),selected=parts.filter(({q,b})=>pick(q,b)).flatMap(p=>p.q);if(!selected.length)return false;const set=new Set(selected);pending.push({o,move:subset(T,o.geometry,selected),fixed:selected.length===tris.length?null:subset(T,o.geometry,tris.filter(t=>!set.has(t)))});}
 const pivot=new T.Group();pivot.name='Vinish_Rear_Hinge';pivot.position.fromArray(hinge);car.add(pivot);car.updateMatrixWorld(true);
 for(const {o,move,fixed} of pending){const m=new T.Mesh(move,o.material);m.name=o.name;m.userData.vinishSplitSource=o.name;m.matrix.multiplyMatrices(car.matrixWorld.clone().invert(),o.matrixWorld);m.matrix.decompose(m.position,m.quaternion,m.scale);m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow; // preserve local mesh coordinates; attach without changing rest transform
  car.add(m);car.updateMatrixWorld(true);pivot.attach(m);const old=o.geometry;if(fixed){o.geometry=fixed;old.dispose();}else o.visible=false;o.userData.vinishSplitSource=o.name;}
 const spare=car.getObjectByName('Spare_Wheel');if(spare)pivot.attach(spare);car.updateMatrixWorld(true,true);return true;}
// A real shaped luggage tub where the source only had wheel wells and underbody.
// Local envelope measured from source panel and inner liner cross sections.
const tubs={
 'retro-city-car':{half:.44,front:-1.19,rear:-1.61,floor:.535,lip:.11,base:.245},
 'hot-hatchback':{half:.50,front:-1.23,rear:-1.83,floor:.585,lip:.12,base:.22},
 'muscle-coupe':{half:.58,front:-1.69,rear:-2.34,floor:.63,lip:.24,base:.32}
};
export function addVinishLuggageTub(T,car,name){const t=tubs[name];if(!t||!car.getObjectByName('Vinish_Rear_Hinge'))return false;
 const mat=car.getObjectByName('Vehicle_Carpet')?.material?.clone();if(!mat)return false;mat.name='Vinish_Luggage_Carpet';
 const group=new T.Group();group.name='Vinish_Luggage_Tub';car.add(group);const z=(t.front+t.rear)/2,d=t.front-t.rear;
 const box=(w,h,l,x,y,z)=>{let o=new T.Mesh(new T.BoxGeometry(w,h,l),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;group.add(o);return o;};
 // The tub sits on the longitudinal frame/underbody, with stiffening ribs
 // beneath its closed floor. Low carpeted tapered walls form its own cavity.
 box(t.half*2,.045,d,0,t.floor-.0225,z);
 for(let x of [-t.half+.022,t.half-.022])box(.045,t.floor-t.base,d,x,(t.floor+t.base)/2,z);
 for(let f of [.18,.82])box(t.half*2,.07,.07,0,t.base+.035,t.rear+d*f);
 const lip=t.lip;for(let x of [-t.half+.023,t.half-.023])box(.046,lip,d,x,t.floor+lip/2,z);
 box(t.half*2-.092,lip,.046,0,t.floor+lip/2,t.front-.023);
 box(t.half*2-.092,lip,.046,0,t.floor+lip/2,t.rear+.023);
 group.updateWorldMatrix(true,true);return true;
}
