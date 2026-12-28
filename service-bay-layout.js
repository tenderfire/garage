// Authored access panels: front-arm/drill/cabin block a naïve trolley path
// on the three special machines. Their service hatch is at the centre/rear.
// Conventional bays retain their original front trolley and hinge location.
const access={
 'municipal-sweeper':{hoodDegrees:-85},
 'formula-electric':{hoodDegrees:-88},
 'alpine-snowcat':{hoodDegrees:-94},
 'tunnel-borer':{side:1},
 'field-robot-lab':{side:-1},
 'cargo-shuttle':{side:-1},
 'niva-legend-2021-original':{side:-1,hoodDegrees:88},
 'abyss-ocean-lab':{side:1},
 'rescue-engineering-rover':{hoodDegrees:-85},
 'toros-4x4':{hoodDegrees:-86},
 'tundra-6x6':{hoodDegrees:-86},
 'transporter-t6-original':{hoodDegrees:-82}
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
// Profiles selected against the actual public vehicle meshes. Keep standard
// full-size bottles where their path was already clear. Compact (~30cm tall)
// 2–4 litre jugs replace oversized cans only in measured tight apertures.
const compactProfiles={
 'aero-cargo-lifter':{coolant:'a',washer:'a'},
 'atlas-crane':{coolant:'a'},'atlas-planet-lab':{coolant:'a',washer:'a'},
 'canopy-rescue-carrier':{coolant:'a',washer:'a'},
 'city-midibus':{coolant:'a',washer:'a',oil:'a'},
 'hilux-2016-original':{coolant:'b',washer:'a',oil:'a'},
 'pajero-iv-2011-original':{coolant:'b',washer:'a',oil:'a'},
 'pajero-iv-2011-remastered':{coolant:'b',washer:'a',oil:'a'},
 'pajero-iv-adapted':{coolant:'a',washer:'a',oil:'a'},
 'pajero-iv-studio':{coolant:'b',washer:'a',oil:'a'},
 'port-container-lifter':{coolant:'a'},'rescue-engineering-rover':{coolant:'b'},
 'shaman-8x8':{coolant:'b',washer:'a'},'taiga-4x4':{coolant:'b',washer:'a'},
 'toros-4x4':{coolant:'b',washer:'a'},
 'transporter-t6-original':{coolant:'b',washer:'b',oil:'b'},
 'tundra-6x6':{coolant:'b',washer:'a'},
 'utility-cherry-picker':{coolant:'a',washer:'a',oil:'a'}
};
export function bayFluidScale(id,kind){return bayLayout(id)?.side ? .50 : compactProfiles[id]?.[kind] ? .55 : 1;}
export function bayPourOptions(T,id,kind,cap){
 const side=bayLayout(id)?.side;
 if(side){
  const shallow={pourSide:side,tipHeight:.22,pourApproachHeight:.32,startOffset:new T.Vector3(side*.18,.32,.06)};
  if(id==='niva-legend-2021-original'&&kind==='washer')return {...shallow,tipHeight:.32,pourApproachHeight:.38,startOffset:new T.Vector3(-.18,.38,.06)};
  return shallow;
 }
 if(id==='municipal-sweeper')return {tipHeight:.26,pourApproachHeight:.42,startOffset:new T.Vector3(.25,.42,.18)};
 const profile=compactProfiles[id]?.[kind];
 if(profile&&cap){
  const sign=Math.sign(cap.getWorldPosition(new T.Vector3()).x)||1;
  const high=profile==='b',y=high ? .39 : .30,z=high ? .24 : .15;
  return {pourSide:sign,tipHeight:high ? .32 : .23,pourApproachHeight:y,startOffset:new T.Vector3(sign*.16,y,z)};
 }
 return {};
}
