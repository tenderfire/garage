// Authored access panels: front-arm/drill/cabin block a naïve trolley path
// on the three special machines. Their service hatch is at the centre/rear.
// Conventional bays retain their original front trolley and hinge location.
const access={
 'municipal-sweeper':{hoodDegrees:-85},
 'formula-electric':{hoodDegrees:-88},
 'alpine-snowcat':{hoodDegrees:-94},
 'tunnel-borer':{side:1},
 'field-robot-lab':{side:-1},
 'cargo-shuttle':{side:-1}
};
export function bayLayout(id){return access[id]||null;}
export function baySideCartPose(T,car,rig,group,side){
 const body=new T.Box3().setFromObject(car),work=new T.Box3();
 for(const k of ['battery','coolant','washer','oil'])if(rig.parts[k])work.union(new T.Box3().setFromObject(rig.parts[k]));
 const z=work.isEmpty()?body.getCenter(new T.Vector3()).z:work.getCenter(new T.Vector3()).z;
 const rotation=side*Math.PI/2;group.position.set(0,0,0);group.rotation.y=rotation;group.updateWorldMatrix(true,true);
 const footprint=new T.Box3().setFromObject(group),x=side>0?body.max.x-footprint.min.x+.22:body.min.x-footprint.max.x-.22;
 // The cart is fully outside the opened body, travelling parallel to the
 // longitudinal side rather than approaching through tracks, cabin or drill.
 return {position:new T.Vector3(x,0,z),rotation,approach:new T.Vector3(0,0,z<0?-1.55:1.55)};
}
// Small bottles fit the compact side hatches. The lip still terminates
// directly above the named filler, but the grip stays clear of the crane,
// manipulator and panel. The taller conventional coolant bay needs a
// slightly higher initial approach without changing the filler position.
export function bayPourOptions(T,id){
 const side=bayLayout(id)?.side;
 if(side)return {pourSide:side,tipHeight:.22,pourApproachHeight:.32,startOffset:new T.Vector3(side*.18,.32,.06)};
 if(id==='municipal-sweeper')return {tipHeight:.26,pourApproachHeight:.42,startOffset:new T.Vector3(.25,.42,.18)};
 return {};
}
