import {buildHull} from './hull.mjs';
self.onmessage=e=>{
 try{const mesh=buildHull(e.data.views,{resolution:e.data.resolution,progress:value=>self.postMessage({type:'progress',value})});
 self.postMessage({type:'mesh',mesh},[mesh.positions.buffer,mesh.normals.buffer,mesh.colors.buffer]);}
 catch(err){self.postMessage({type:'error',message:String(err.message||err)});}
};
