// QA-only follow-up planner: read extracted artifact directories and list what
// remains unexecuted. A failed action is not silently converted to "unsupported".
import fs from 'node:fs';import path from 'node:path';import {newVehicles} from '../vehicles-v12.js';
const ids=['boxy-off-roader','desert-performance-pickup','luxury-suv','flagship-luxury-saloon','v12-grand-tourer','mid-engine-supercar','vip-luxury-van',...Object.keys(newVehicles),'loader-tractor','fleet-tractor','tracked-excavator'];
const dirs=process.argv.slice(2),files=[];function walk(p){for(const d of fs.readdirSync(p,{withFileTypes:true})){const q=path.join(p,d.name);if(d.isDirectory())walk(q);else if(d.name==='report.json')files.push(q);}}dirs.forEach(walk);
const records=files.map(p=>({p,...JSON.parse(fs.readFileSync(p,'utf8'))})).filter(r=>ids.includes(r.id)&&r.operations);
function expected(r){const c=r.capability;if(!c)return null;const xs=['sheet-cancel'];if(c.tools.includes('paint'))xs.push('paint','spray');if(c.tools.includes('sticker'))xs.push('sticker');if(c.tools.includes('light'))xs.push('lights');
 if(c.tools.includes('service')){for(const d of c.poses||[])if(!['hood','seat','tail2'].includes(d.k))xs.push('door-'+d.k);if(c.fields.includes('hood')&&!c.cab)xs.push('hood');for(const k of ['battery',...(c.liquids||[])])if(c.fields.includes(k))xs.push('service-'+k);}
 if(c.hasBed)xs.push('cargo');if(c.tools.includes('wheel')){xs.push('jack-wheel-suspension');if(c.canLift)xs.push('lift-wheel-suspension');}
 for(const d of c.doorVariants||[])for(const s of d.styles)xs.push('door-variant-'+s.id);
 if(c.tools.includes('extra'))for(const e of c.extras||[])xs.push('extra-'+e.id);
 if(c.tools.includes('test'))xs.push('work');xs.push('local-save-reload');return [...new Set(xs)];}
const missingModels=[],partial=[],triage=[],commands=[],motionEvidenceGaps=[],motionReviewCandidates=[];
for(const id of ids){const rs=records.filter(r=>r.id===id);if(!rs.length){missingModels.push(id);continue;}const r=rs.find(x=>x.capability);if(!r){missingModels.push(id);continue;}
 const want=expected(r),done=new Set(rs.flatMap(x=>x.operations.filter(o=>['observed','not-supported'].includes(o.status)).map(o=>o.name)));const missing=want.filter(n=>!done.has(n));if(missing.some(n=>n.startsWith('door-variant-')))for(const n of want.filter(x=>x.startsWith('door-variant-')))if(!missing.includes(n))missing.push(n);
 if(missing.length){partial.push({id,missing});commands.push({id,env:{QA_IDS:id,QA_ONLY:missing.join(','),QA_PORTRAIT:r.portrait?'1':'0',QA_STRICT:'1'}});}
 for(const x of rs)for(const o of x.operations){
  if(o.status==='failed'||o.metrics?.noSupport||o.metrics?.wheelContact||o.metrics?.unobservedSupport||o.metrics?.finite===false)triage.push({id,name:o.name,error:o.error,metrics:o.metrics,report:x.p});
  if(o.status==='observed'&&!x.reduced&&/^(door-|hood$|service-|cargo$|jack-|lift-|extra-|work$)/.test(o.name)&&!o.midImages)motionEvidenceGaps.push({id,name:o.name,frames:o.metrics?.samples,phaseImages:o.phaseImages,report:x.p});
  if(o.metrics?.broadWheelOverlapFrames||o.metrics?.orthogonalCorners?.length)motionReviewCandidates.push({id,name:o.name,broadWheelOverlapFrames:o.metrics?.broadWheelOverlapFrames,orthogonalCorners:o.metrics?.orthogonalCorners,report:x.p});
 }
}
for(const id of missingModels)commands.push({id,env:{QA_IDS:id,QA_STRICT:'1'}});
console.log(JSON.stringify({expectedModels:ids.length,modelsWithReport:ids.length-missingModels.length,missingModels,partial,triage,motionEvidenceGaps,motionReviewCandidates,commands},null,2));
