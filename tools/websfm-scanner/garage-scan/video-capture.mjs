import {openVideoSource,analyzeVideo} from '../src/utils/videoSource.js'
import {analysisTimes,selectKeyframes} from '../src/core/io/videoFrames.js'
export async function videoFrames(file,{maxFrames=41,onProgress=()=>{},shouldCancel=()=>false}={}){
 const source=await openVideoSource(file,{probeRate:false})
 try{
  const {times}=analysisTimes(source.duration,source.fps);
  const samples=await analyzeVideo(source,times,{onProgress:(n,t)=>onProgress('analyze',n/t),shouldCancel});
  if(!samples||shouldCancel())return {files:[],cancelled:true}
  // Object orbits may have small projected motion even through 360°.
  // Choose dense *motion-spaced* views (not uniform timestamps or duplicate
  // padding). Upstream widens the step to respect maxFrames on faster motion.
  const choice=selectKeyframes(samples,{overlap:99,maxFrames,minSharpness:.55})
  const frames=[]
  for(let i=0;i<choice.times.length;i++){if(shouldCancel())return {files:[],cancelled:true};await source.seek(choice.times[i]);const e=await source.encode({maxDim:1200,format:'jpeg',quality:.92});frames.push(new File([e.blob],'video-'+String(i+1).padStart(2,'0')+'.jpg',{type:'image/jpeg'}));onProgress('extract',(i+1)/choice.times.length)}
  return {files:frames,plan:{duration:source.duration,samples:samples.length,selected:frames.length,overlap:choice.overlap,blurry:choice.blurry,blurryKept:choice.blurryKept,gaps:choice.gaps,travel:choice.travel}}
 }finally{source.close()}
}
