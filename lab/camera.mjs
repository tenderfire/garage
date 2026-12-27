// Camera selection for photos/scans only. WebXR owns its own camera independently.
const constraints={facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:960}};
const wide=/ultra[ -]?wide|0[.,][5-9]\s*[x×]|сверхшир|超广|ultraweit/i;
const other=/telephoto|tele[ -]?lens|macro|depth|front|user|передн|фронт|макро/i;
const primary=/\bmain\b|\bprimary\b|\bstandard\b|\b1[.,]0\s*[x×]|\b1\s*[x×]|основн|главн|hauptkamera/i;
const back=/back|rear|environment|задн|rück/i;
const androidMain=/\bcamera\s*2?\s*[:#-]?\s+0\b|\bcamera2\s*0\b/i;
const storageKey='garage-preferred-photo-lens-v2';
const videos=devices=>devices.filter(d=>d.kind==='videoinput'&&d.deviceId);
export function rearChoices(devices,current=''){
 const inputs=videos(devices),rear=inputs.filter(d=>back.test(d.label)&&!/(front|user|передн|фронт)/i.test(d.label));
 // The active environment device may have an opaque label: keep it in the list.
 const active=inputs.find(d=>d.deviceId===current);
 if(active&&!rear.includes(active)&&!/(front|user|передн|фронт)/i.test(active.label))rear.push(active);
 return rear;
}
export function preferredRear(devices,current='',manual=''){
 const inputs=videos(devices),selected=rearChoices(inputs,current).find(d=>d.deviceId===manual);
 if(selected)return selected;
 const list=inputs.filter(d=>!wide.test(d.label)&&!other.test(d.label));
 return list.find(d=>primary.test(d.label)&&back.test(d.label))||list.find(d=>primary.test(d.label))||
  // Chromium on Android commonly exposes generic labels such as "camera2 0, facing back".
  // This is a fallback heuristic, not a standardized guarantee about the optical lens.
  list.find(d=>back.test(d.label)&&androidMain.test(d.label))||null;
}
export function savedLens(){try{return localStorage.getItem(storageKey)||''}catch{return ''}}
export function rememberLens(id){try{if(id)localStorage.setItem(storageKey,id)}catch{}}
export async function nextRearLens(stream,media=navigator.mediaDevices){
 try{const id=stream?.getVideoTracks()[0]?.getSettings?.().deviceId||'',list=rearChoices(await media.enumerateDevices(),id);if(list.length<2)return '';const i=list.findIndex(d=>d.deviceId===id);return list[(i+1)%list.length].deviceId;}catch{return ''}
}
export async function openMainCamera(media=navigator.mediaDevices,manual=savedLens()){
 let s=await media.getUserMedia({video:constraints,audio:false});
 const track=s.getVideoTracks()[0];
 try{
  const devices=await media.enumerateDevices(),chosen=preferredRear(devices,track.getSettings?.().deviceId,manual);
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
