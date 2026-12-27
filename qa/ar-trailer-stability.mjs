import assert from 'node:assert/strict';
import {Driver,ScannedZone} from '../ar-live/ar-drive-math.mjs';
// Regression for short drawbar geometry: the earlier midpoint integrator
// accepted a route then hit the articulation limit during 40 ms frames.
// This case independently stresses the same unstable-reverse mechanism.
function create(){
 const zone=new ScannedZone(),L=.045,H=.035,R=.046;
 zone.centerOffset={x:0,z:-R};zone.footprint=[-.045,.045].flatMap(x=>[-.1+R,.10+R].map(z=>({x,z:-z})));
 zone.trailer={hitchX:0,hitchZ:-H,length:L,maxAngle:Math.PI*.27,corners:[-.04,.04].flatMap(x=>[-L*1.52,.005].map(z=>({x,z})))};
 const driver=new Driver({wheelbase:R*2,track:.078,radius:.02,rearZ:-R,zone,maxSteerDegrees:33,maxCurvature:.68/(L+H),speedFactor:.82});
 driver.state.trailerYaw=driver.state.trailerTravel=0;
 return driver;
}
const route=[{x:0,z:.18},{x:.14,z:.27},{x:.2,z:.18}],summary=[];
for(const deltas of [[.04],[.016,.031,.045,.009],[.008,.012,.02,.025]]){
 const driver=create(),zone=driver.zone;
 assert.equal(zone.advanceSegment(driver.state,-.08,driver.maxK),null,'must reject a genuinely unsafe reverse arc');
 assert.equal(zone.rejection,'trailer articulation');
 assert(driver.route(route));let ticks=0,peak=0;
 while(driver.path.length&&ticks<15000){driver.step(deltas[ticks%deltas.length]);ticks++;peak=Math.max(peak,Math.abs(Math.atan2(Math.sin(driver.state.trailerYaw-driver.state.yaw),Math.cos(driver.state.trailerYaw-driver.state.yaw))));}
 assert(!driver.path.length);assert.equal(driver.reason,'done');assert(peak<zone.trailer.maxAngle);
 const error=Math.hypot(driver.state.x-.2,driver.state.z-.18);assert(error<.002);
 summary.push({deltas,ticks,error,peak});
}
// The actual older Jeep + mud wheels + compact legacy trailer case logged
// by the browser. Physical hitch length/corners come from assembled geometry.
const jeep=create(),actual=jeep.zone;jeep.maxK=5.2338870734647935;
jeep.state={x:2.3022444298193e-9,z:-.04445844332677106,yaw:0,trailerYaw:0,trailerTravel:0};
actual.centerOffset={x:jeep.state.x,z:jeep.state.z};
actual.footprint=[-.045,.045].flatMap(x=>[-.1-jeep.state.z,.1-jeep.state.z].map(z=>({x,z:-z})));
actual.trailer={hitchX:-2.3022444298193e-9,hitchZ:-.05291503946636992,length:.047285837646001555,maxAngle:.8482300164692442,corners:[-.036500863099725056,.036500863099725056].flatMap(x=>[-.07791250916031178,.002867917778517637].map(z=>({x,z})))};
const intended=[{x:jeep.state.x,z:.18},{x:.14,z:.27},{x:.2,z:.18}];
assert(jeep.route(intended),'legacy short trailer must plan an adapted route');
let nearest=Array(intended.length).fill(Infinity),frames=0;
while(jeep.path.length&&frames++<10000){jeep.step(.04);for(let i=0;i<intended.length;i++)nearest[i]=Math.min(nearest[i],Math.hypot(jeep.state.x-intended[i].x,jeep.state.z-intended[i].z));}
assert.equal(jeep.reason,'done');assert(nearest.every(x=>x<.02),JSON.stringify(nearest));
console.log('AR_TRAILER_STABILITY_PASS',JSON.stringify({summary,legacyJeep:{frames,nearest}}));
