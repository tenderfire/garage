// node qa/fleet-motion-aggregate.mjs <artifact directory...>
// Reports observed actions separately from failures and unavailable capabilities.
// Mid-image count is evidence available for review, not visual sign-off.
import fs from 'node:fs';import path from 'node:path';
const roots=process.argv.slice(2);if(!roots.length)roots.push('qa-artifacts/fleet-motion');
const files=[];function walk(p){for(const x of fs.readdirSync(p,{withFileTypes:true})){const q=path.join(p,x.name);if(x.isDirectory())walk(q);else if(x.name==='report.json')files.push(q);}}
roots.forEach(walk);const reports=files.map(p=>({p,...JSON.parse(fs.readFileSync(p,'utf8'))}));const fleet=reports.filter(r=>r.operations),missions=reports.filter(r=>r.steps&&!r.operations);const ids=new Set(fleet.map(r=>r.id)),findings=[],counts={},coverage={};
for(const r of fleet){const m=coverage[r.id]||={layouts:[],operations:{}};m.layouts.push(r.portrait?'portrait':'landscape');if(r.fatal)findings.push({id:r.id,kind:'fatal',error:r.fatal,report:r.p});for(const o of r.operations){counts[o.status]=(counts[o.status]||0)+1;(m.operations[o.name]||=[]).push({status:o.status,frames:o.metrics?.samples,midImages:o.midImages});if(o.status==='failed'||o.metrics?.noSupport||o.metrics?.wheelContact||o.metrics?.unobservedSupport||o.metrics?.finite===false)findings.push({id:r.id,operation:o.name,error:o.error,metrics:o.metrics,report:r.p});}}
const report={models:ids.size,expected:Number(process.env.QA_EXPECTED||55),counts,coverage,missions:missions.map(m=>({id:m.id,complete:m.complete||false,steps:m.steps.length,error:m.error,report:m.p})),findings};console.log(JSON.stringify(report,null,2));if(process.env.QA_STRICT==='1'&&(ids.size!==report.expected||findings.length||report.missions.some(m=>!m.complete)))process.exitCode=1;
