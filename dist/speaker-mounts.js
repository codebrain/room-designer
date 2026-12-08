import {wallSurfaces,roomSurfaces,ceilingHeight,assertRoomGeometry,syncRoomExtents,closestRoomPoint,pointInRoom} from './room-geometry.js';
import {speakerPosition} from './subwoofers.js';
export function independentChannels(group){if(!group.independentPositions)group.independentPositions=Object.fromEntries(group.labels.map(id=>[id,speakerPosition(group,id)]));group.mirrorPair=false;return group;}
export function mountedPosition(room,mount){
 const wall=wallSurfaces(room).find(w=>w.id===mount.wallId);if(!wall)return null;
 const offset=Math.max(0,Math.min(wall.length,mount.offset)),t=offset/wall.length,d=mount.type==='flush'?0:mount.standOff||0,x=wall.a.x+(wall.b.x-wall.a.x)*t+wall.normal[0]*d,y=wall.a.y+(wall.b.y-wall.a.y)*t+wall.normal[1]*d;
 return {x,y,z:Math.max(0,Math.min(mount.z,ceilingHeight(room,x,y))),normal:wall.normal,offset};
}
export function setSpeakerMount(project,group,id,mount){
 if(!group.labels.includes(id))throw Error('Select a channel in this speaker group.');
 if(mount.type==='free'){if(group.mounts)delete group.mounts[id];return;}
 const position=mountedPosition(project.room,mount);if(!position)throw Error('The selected mounting wall no longer exists.');
 if(!['flush','wall'].includes(mount.type)||![mount.offset,mount.z,mount.standOff||0].every(Number.isFinite)||mount.offset<0||mount.z<0||mount.standOff<0)throw Error('Enter valid mounting dimensions.');
 if(!pointInRoom(project.room,position))throw Error('The stand-off places this channel outside the room. Reduce it or choose another wall.');
 independentChannels(group);group.mounts??={};group.mounts[id]={...mount,offset:position.offset,z:position.z};group.independentPositions[id]={x:position.x,y:position.y,z:position.z};if(id===group.labels[0])Object.assign(group,group.independentPositions[id]);
}
export function updateMountPositions(project){
 for(const group of project.speakers)for(const [id,mount]of Object.entries(group.mounts||{})){
  const position=mountedPosition(project.room,mount);if(!position)throw Error(`${id} is attached to a removed wall. Detach it before deleting that wall.`);
  if(!pointInRoom(project.room,position))throw Error(`${id} is outside the room at its current wall stand-off.`);
  independentChannels(group);mount.offset=position.offset;mount.z=position.z;group.independentPositions[id]={x:position.x,y:position.y,z:position.z};if(id===group.labels[0])Object.assign(group,group.independentPositions[id]);
 }
}
export function applyRoomGeometry(project,next){
 assertRoomGeometry(next);syncRoomExtents(next);
 // Surface references must survive a geometry edit; a missing wall is an explicit error.
 const ids=new Set(wallSurfaces(next).map(w=>w.id));for(const g of project.speakers)for(const [id,m]of Object.entries(g.mounts||{}))if(!ids.has(m.wallId))throw Error(`Detach ${id} from its wall before removing that wall.`);
 project.room=next;if(project.advanced?.roomOverride)project.advanced.roomOverride.enabled=false;
 if(project.advanced&&!roomSurfaces(next).flatMap(w=>[w.id,w.name]).includes(project.advanced.reflectionBoundary))project.advanced.reflectionBoundary='Floor';
 project.listener=closestRoomPoint(next,project.listener);
 for(const g of project.speakers){if(!g.independentPositions&&g.labels.length===2){if(next.frame)g.mirrorFrame={yaw:next.frame.yaw,x:next.frame.x,y:next.frame.y};else delete g.mirrorFrame;}}
 updateMountPositions(project);project.preset='Custom room';return project;
}
export function mountedSpeaker(group,id){return group.mounts?.[id]||null;}

export function nearestSpeakerMount(project,group,id,type){
 const position=speakerPosition(group,id),nearest=wallSurfaces(project.room).map(wall=>{
  const t=Math.max(0,Math.min(1,((position.x-wall.a.x)*(wall.b.x-wall.a.x)+(position.y-wall.a.y)*(wall.b.y-wall.a.y))/(wall.length*wall.length)));
  return {wall,offset:t*wall.length,distance:Math.hypot(position.x-wall.a.x-t*(wall.b.x-wall.a.x),position.y-wall.a.y-t*(wall.b.y-wall.a.y))};
 }).sort((a,b)=>a.distance-b.distance)[0];
 return {wallId:nearest.wall.id,offset:nearest.offset,z:position.z,standOff:.1,...group.mounts?.[id],type};
}

// Match channel roles, including independent surrounds/heights, rather than subwoofer unit numbers.
export function pairedMountChange(project,group,id){
 if(group.labels.length!==2||!group.labels.includes(id)||!['L','R'].includes(id[0]))return null;
 const targetId=(id[0]==='L'?'R':'L')+id.slice(1);if(!group.labels.includes(targetId))return null;
 const type=group.mounts?.[id]?.type||'free';if((group.mounts?.[targetId]?.type||'free')===type)return null;
 const mount=nearestSpeakerMount(project,group,targetId,type),wall=wallSurfaces(project.room).find(w=>w.id===mount.wallId);
 return {groupId:group.id,sourceId:id,targetId,type,mount,wallName:wall.name};
}
