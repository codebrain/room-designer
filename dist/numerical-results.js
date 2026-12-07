import {needsNumericalModes} from './room-geometry.js';
import {interpolatedValue,locateInMesh} from './fem-mesh.js';
import {calculationSpeed} from './calculation-policy.js';
const cache=new Map();
let sequence=0;
export function numericalKey(room,speed){return JSON.stringify({outline:room.outline?.map(v=>[v.x,v.y])||null,length:room.length,width:room.width,height:room.height,ceiling:room.ceiling||null,speed});}
export function storeNumericalResult(room,speed,result){const key=numericalKey(room,speed);for(const mode of result.modes)mode.mesh=result.mesh;result.key=key;result.sequence=++sequence;cache.delete(key);cache.set(key,result);while(cache.size>6)cache.delete(cache.keys().next().value);return result;}
export const numericalResult=(room,speed)=>cache.get(numericalKey(room,speed))||null;
export function numericalModes(p,upper=300){const room=p.advanced?.roomOverride?.enabled?p.advanced.roomOverride:p.room;return numericalResult(room,calculationSpeed(p,'modes'))?.modes.filter(m=>m.f<=upper)||[];}
export function numericalPressure(mode,point,normalised=true){const value=interpolatedValue(mode.values,locateInMesh(mode.mesh,point));return value===null?null:normalised?value/mode.maxAbs:value;}
export const clearNumericalResults=()=>cache.clear();
export {needsNumericalModes};
