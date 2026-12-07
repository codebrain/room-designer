import {expressionContext} from './excel-expressions.js';
let data;export const configureWorkbookGeometry=v=>data=v;
export function workbookPositions(p,{setback=.3}={}){
 if(!data)throw Error('Dolby reference placement data is unavailable.');if(!['5.1.4','7.1.4','7.1.6','9.1.4','9.1.6'].includes(p.layout))throw Error('Dolby reference placement supports 5.1.4, 7.1.4, 7.1.6, 9.1.4 and 9.1.6. Use circular placement for this layout.');if(Math.abs(p.listener.x)>1e-7)throw Error('Dolby reference placement assumes the listener is on the room centre line.');
 const factor=p.units==='imperial'?3.28083989501312:1,inputs={G8:p.room.length*factor,H8:p.room.width*factor,I8:p.room.height*factor,L8:p.listener.y*factor,CG17:p.listener.z,B8:p.units,B12:p.layout,CD13:false,CD30:2,CD41:2,CF103:p.purpose==='music'?3:2,CJ2:false,CJ5:setback};for(let r=16;r<=33;r++)inputs['F'+r]=false;for(const g of p.speakers)if(data.rows[g.id]&&g.enabled)inputs['F'+data.rows[g.id]]=true;
 const resolve=expressionContext(inputs,data.cells),positions=[];for(const g of p.speakers){const r=data.rows[g.id];if(!r||!g.enabled)continue;const x=-Number(resolve('G'+r))/factor,y=Number(resolve('H'+r))/factor,z=Number(resolve('I'+r))/factor;if(![x,y,z].every(Number.isFinite))throw Error('Cannot place '+g.name);positions.push({id:g.id,x,y,z});}return {positions,layoutType:resolve('CG14'),mixRatio:resolve('CG13')};
}
