// A cab-over UAZ: camera and accessible service areas follow the actual modeled
// door apertures and inner doghouse. No outside hood or invisible cutaway.
export function uazCabParts(rig,side){
 if(!rig?.cabInside||!side||!rig.amount(side))return [];
 const keys=side==='fl'?[...(rig.amount('seat')?['battery','coolant']:[]),...(rig.amount('hood')&&!rig.amount('seat')?['oil']:[])]:['washer'];
 return keys.filter(k=>rig.parts[k]);
}
export function uazCabCamera(T,side,aspect,rig,focus=null){
 const portrait=aspect<.85;const make=(p,t,f)=>({position:new T.Vector3(...p),target:new T.Vector3(...t),fov:f});
 // Look over the opened passenger door from its rear quarter. The door no
 // longer divides the washer filler from the side trolley, and the entire
 // cart remains in the portrait frame. Keep the same eye and aim during the fill, widening smoothly to include
 // the actual around-door bottle path, so it never disappears off the frame.
 if(side==='fr'&&portrait)return make([-2.7,2.3,.65],[-1.18,.98,2.1],focus==='washer'?94:76);
 if(focus==='coolant')return make([1.25,1.85,1.2],[.44,1.09,.75],portrait?67:48);
 if(focus==='oil')return side==='fl'?make([1.30,1.49,1.22],[.10,1.10,1.27],portrait?67:48):make([-1.30,1.49,1.22],[.10,1.10,1.27],portrait?67:48);
 if(focus==='washer')return make([-1.22,1.39,1.21],[-.63,1.04,1.60],portrait?67:48);
 if(side==='fr')return make([-1.96,1.72,1.18],[-.91,1.10,1.80],portrait?93:64);
 const entry=make([1.70,1.68,1.03],[.37,1.10,1.16],portrait?75:52),seat=rig?.amount('seat')||0,hood=rig?.amount('hood')||0;
 const to=seat>0?make([1.55,1.70,1.4],[.84,1.11,.73],portrait?92:68):make([portrait?3.04:2.83,1.73,1.03],[.76,1.10,.88],portrait?70:49),f=seat||hood;
 return {position:entry.position.lerp(to.position,f),target:entry.target.lerp(to.target,f),fov:entry.fov+(to.fov-entry.fov)*f};
}
export function uazCartPose(T,side){let sign=side==='fl'?1:-1;return side==='fl'?{position:new T.Vector3(sign*1.36,0,.56),rotation:sign*Math.PI/2,approach:new T.Vector3(0,0,-1.45)}:{position:new T.Vector3(sign*1.48,0,2.18),rotation:sign*Math.PI/2,approach:new T.Vector3(0,0,1.45)};}
// Clearance-checked route with the driver seat tipped 35° and driver's door
// open 68°. The installed AKB sits behind its wheel shield. Lift vertically,
// advance into the doorway, exit, then lower to the side trolley.
export function uazBatteryPath(T,home){
 return [[0,.55,0],[.10,.55,0],[.10,.55,.25],[.10,.60,.25],[.10,.60,.30],[.10,.70,.30],[.10,.70,.35],[.55,.70,.35],[.83,.70,.35],[.83,.70,-.06],[.83,.20,-.06],[.74,.20,-.06]].map(p=>home.clone().add(new T.Vector3(...p)));
}

// Door aperture waypoints for a compact service jug. Approach from the side,
// never directly through the rear pillar or the fixed front panel.
export function uazPourPath(T,side,kind){
 const sign=side==='fl'?1:-1;
 if(kind==='washer')return [[-2.16,1.16,2.18],[-2.16,1.16,1.02],[-1.20,1.16,1.02],[-.78,1.16,1.20],[-.64,1.16,1.25]].map(p=>new T.Vector3(...p));
 if(kind==='coolant')return [[1.42,1.22,.56],[1.35,1.28,1.10],[1.02,1.33,1.10],[.78,1.43,.78]].map(p=>new T.Vector3(...p));
 return [[sign*1.50,1.22,side==='fl'?.56:2.18],[sign*1.35,1.27,1.10],[sign*.98,1.30,1.10],[sign*.55,1.34,1.26]].map(p=>new T.Vector3(...p));
}

export function uazPourOptions(T,side,kind){const out={pourSide:side==='fl'?1:-1,capOffset:new T.Vector3(0,.09,-.10),sidePath:uazPourPath(T,side,kind),pourApproachHeight:.30};if(kind==='oil'){out.tipHeight=.065;out.pourApproachHeight=.26;out.startOffset=new T.Vector3(.45,.26,.04);out.tiltStaging=new T.Vector3(.70,1.18,1.27);}if(kind==='washer'){out.tipHeight=.145;out.tiltAxis=new T.Vector3(1,0,0);out.startOffset=new T.Vector3(0,.26,-.38);out.tiltStaging=new T.Vector3(-.70,1.25,1.20);}return out;}

// During the user's drag, keep the 3D container on the open doorway side of
// the vehicle. The validated insertion path begins after release (no clipping
// the jug through the sheet metal just because a finger crossed the screen).
export function uazDragPoint(T,side,point,rest){
 const sign=side==='fl'?1:-1;const out=point.clone();out.x=sign*T.MathUtils.clamp(sign*out.x,1.24,1.83);out.y=T.MathUtils.clamp(out.y,rest.y,rest.y+.28);out.z=T.MathUtils.clamp(out.z,side==='fl'?.20:1.88,side==='fl'?.88:2.55);return out;
}
