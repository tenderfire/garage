import {buildHull} from './hull.mjs?v=1-quality';
self.onmessage=e=>{
 try{const mesh=buildHull(e.data.views,{resolution:e.data.resolution,progress:value=>self.postMessage({type:'progress',value})});
 self.postMessage({type:'mesh',mesh},[mesh.positions.buffer,mesh.normals.buffer,mesh.colors.buffer]);}
 catch(err){self.postMessage({type:'error',message:String(err.message||err),...(Number.isInteger(err.viewIndex)?{viewIndex:err.viewIndex,details:err.details}: {})});}
};
