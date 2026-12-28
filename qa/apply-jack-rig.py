# Merge helper for the isolated jack-specific game.js changes; not shipped in game.
from pathlib import Path
p=Path("game.js")
s=p.read_text()
def replace(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b,1)
replace("import {makeFutureCivilExtra", "import {chassisJackPlan,makeChassisJacks} from './jack-rig.js';\nimport {makeFutureCivilExtra")
a=s.index("function makeJack(){")
b=s.index("function applyLift(h){",a)
s=s[:a]+"""function makeJack(){
 if(jack){jack.removeFromParent();dispose(jack);jack=null;}
 const plan=chassisJackPlan(THREE,car,carBox,wheelGroups,wheelMeta,serviceContacts);
 if(!plan){announce('Не удалось подобрать опоры для подъема');return;}
 const rig=makeChassisJacks(THREE,plan);jack=rig.group;jack.userData.rig=rig;jack.userData.contact=0;
 root.add(jack);updateJack(0);draw();
}
function updateJack(h){if(jack)jack.userData.rig.pose(1,h,rideHeight,jack.userData.contact);if(serviceLift)serviceLift.pose(liftSwing,h,rideHeight,liftContact);}
async function descendPortableJack(duration){
 const h=lift;await anim(duration,p=>{lift=h*(1-p);applyLift(lift);updateJack(lift)});
 if(jack){await anim(260,p=>{jack.userData.contact=1-p;updateJack(0)});}
}
""" +s[b:]
replace("serviceLift=makeServiceLift(THREE,serviceContacts,carBox);root.add(serviceLift.group);",
"""const wide=serviceContacts.vinishHeavy||wheelMeta.front.length+wheelMeta.rear.length>4;
 if(wide){const plan=chassisJackPlan(THREE,car,carBox,wheelGroups,wheelMeta,serviceContacts);if(!plan)return false;serviceLift=makeChassisJacks(THREE,plan,{professional:true});}
 else serviceLift=makeServiceLift(THREE,serviceContacts,carBox);
 root.add(serviceLift.group);""")
replace("sound();let height=Math.max(.24,carBox.getSize(new THREE.Vector3()).y*.16);await anim(490,p=>{lift=height*p;applyLift(lift);updateJack(lift)});",
"""sound();await anim(320,p=>{jack.userData.contact=p;updateJack(0)});let height=Math.min(.48,Math.max(.24,carBox.getSize(new THREE.Vector3()).y*.16));await anim(650,p=>{lift=height*p;applyLift(lift);updateJack(lift)});""")
replace("else await anim(460,p=>{applyLift(h*(1-p));updateJack(h*(1-p))});lift=0;",
"else await descendPortableJack(600);lift=0;")
replace("else await anim(360,p=>{applyLift(h*(1-p));updateJack(h*(1-p))});applyLift(0);",
"else await descendPortableJack(500);applyLift(0);")
replace("function jackTool(){let g=hydraulicJack();poseHydraulic(g,.57);return g;}",
"""function jackTool(){const pads=[-1,1].flatMap(z=>[-1,1].map(x=>new THREE.Vector3(x*.23,.22,z*.34))),rig=makeChassisJacks(THREE,{pads,baseW:.17,baseD:.22,clear:()=>true});rig.pose(1,.18,0,1);return rig.group;}""")
# Use ray targets, including all visible pad groups; do not meet through the wheels.
replace("const nearJack=mode==='wheel'&&j&&Math.hypot(j.x-x,j.y-y)<Math.max(50,r.width*.09);",
"""const jackHit=jack&&ray.intersectObject(jack,true).find(h=>isVisibleMesh(h.object));
 const nearJack=mode==='wheel'&&jackHit&&(!hit||jackHit.distance<hit.distance);""")
replace("if(mode==='wheel'){let j=jack?project(jack.position.clone().add(new THREE.Vector3(0,.15+lift*.45,0))):null,nearJack=j&&Math.hypot(j.x-x,j.y-y)<Math.max(50,r.width*.09);",
"if(mode==='wheel'){")
p.write_text(s)
