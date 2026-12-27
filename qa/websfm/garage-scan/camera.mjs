// Prefer an explicitly identified standard rear lens. Device labels are browser/OS-specific.
const constraints={facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}};
const wide=/ultra[ -]?wide|0[.,][5-9]\s*[x×]|сверхшир|超广|ultraweit/i;
const other=/telephoto|tele[ -]?lens|macro|depth|front|user|передн|фронт|макро/i;
const primary=/\bmain\b|\bprimary\b|\bstandard\b|\b1[.,]0\s*[x×]|\b1\s*[x×]|основн|главн|hauptkamera/i;
const back=/back|rear|environment|задн|rück/i;
export function preferredRear(devices,current=''){
 const list=devices.filter(d=>d.kind==='videoinput'&&d.deviceId&&!wide.test(d.label)&&!other.test(d.label));
 return list.find(d=>primary.test(d.label)&&back.test(d.label))||list.find(d=>primary.test(d.label)&&!other.test(d.label))||null;
}
export async function openMainCamera(media=navigator.mediaDevices){
 let s=await media.getUserMedia({video:constraints,audio:false});
 const track=s.getVideoTracks()[0];
 try{
  const devices=await media.enumerateDevices(),chosen=preferredRear(devices,track.getSettings?.().deviceId);
  if(chosen&&chosen.deviceId!==track.getSettings?.().deviceId){
   s.getTracks().forEach(t=>t.stop());
   try{s=await media.getUserMedia({video:{...constraints,deviceId:{exact:chosen.deviceId}},audio:false})}
   catch{s=await media.getUserMedia({video:constraints,audio:false})}
  }
 }catch(e){if(!s.getVideoTracks().some(t=>t.readyState!=='ended'))throw e;}
 const t=s.getVideoTracks()[0],zoom=t.getCapabilities?.().zoom;
 if(zoom&&zoom.min<=1&&zoom.max>=1)try{await t.applyConstraints({advanced:[{zoom:1}]})}catch{}
 return s;
}
