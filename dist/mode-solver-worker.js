import {solveRoomModes} from './fem-solver.js';
self.onmessage=event=>{
 const {room,settings,job}=event.data;
 try{const result=solveRoomModes(room,{...settings,onProgress:progress=>self.postMessage({job,progress})});const transfer=[result.mesh.nodes.buffer,result.mesh.tetra.buffer,result.constant.buffer,...result.modes.map(m=>m.values.buffer)];self.postMessage({job,result},transfer);}
 catch(error){self.postMessage({job,error:error.message});}
};
