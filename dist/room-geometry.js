// Shared physical geometry. Coordinates are metres; +X right, +Y rear, +Z up.
// Vertical walls with a planar or piecewise-planar pitched ceiling over a simple polygon.
export const GEOMETRY_VERSION = 2;
export const EPS = 1e-8;
export const dot3 = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const sub3 = (a,b) => a.map((v,i)=>v-b[i]);
export const add3 = (a,b) => a.map((v,i)=>v+b[i]);
export const cross3 = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit3 = a => a.map(v=>v/(Math.hypot(...a)||1));
const cross2 = (a,b,c) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const finite = v => typeof v==='number' && Number.isFinite(v);
const id = prefix => prefix+'-'+(globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2,12));
export function rectangleOutline(room){return [
 {id:'v-front-left',wallId:'wall-front',name:'Front wall',x:-room.width/2,y:0,angleLocked:true},
 {id:'v-front-right',wallId:'wall-right',name:'Right wall',x:room.width/2,y:0,angleLocked:true},
 {id:'v-rear-right',wallId:'wall-rear',name:'Rear wall',x:room.width/2,y:room.length,angleLocked:true},
 {id:'v-rear-left',wallId:'wall-left',name:'Left wall',x:-room.width/2,y:room.length,angleLocked:true}
];}
export const outline = room => room.outline || rectangleOutline(room);
export const signedArea = vertices => vertices.reduce((s,a,i)=>{const b=vertices[(i+1)%vertices.length];return s+a.x*b.y-b.x*a.y;},0)/2;
export function roomBounds(room){const v=outline(room);return {minX:Math.min(...v.map(p=>p.x)),maxX:Math.max(...v.map(p=>p.x)),minY:Math.min(...v.map(p=>p.y)),maxY:Math.max(...v.map(p=>p.y))};}
export function roofSlopes(room){const b=roomBounds(room);return {x:(room.ceiling?.riseX||0)/(b.maxX-b.minX),y:(room.ceiling?.riseY||0)/(b.maxY-b.minY)};}
export const pitchedCeiling=room=>room.ceiling?.type==='pitched';
export function ceilingPlanes(room){
 const b=roomBounds(room),c=room.ceiling||{};
 if(!pitchedCeiling(room)){const s=roofSlopes(room);return [{id:'ceiling',name:'Ceiling',x:s.x,y:s.y,d:room.height-s.x*(b.minX+b.maxX)/2-s.y*b.minY}];}
 const alongY=c.axis!=='width',lo=alongY?b.minY:b.minX,hi=alongY?b.maxY:b.maxX,crossLo=alongY?b.minX:b.minY,crossHi=alongY?b.maxX:b.maxY,ridge=(crossLo+crossHi)/2+(c.ridgeOffset||0),rise=c.ridgeHeight-room.height;
 const plane=(id,name,along,cross,d)=>({id,name,x:alongY?cross:along,y:alongY?along:cross,d});
 const left=rise/(ridge-crossLo),right=-rise/(crossHi-ridge),planes=[plane('ceiling-side-a',alongY?'Ceiling · left pitch':'Ceiling · front pitch',0,left,room.height-left*crossLo),plane('ceiling-side-b',alongY?'Ceiling · right pitch':'Ceiling · rear pitch',0,right,room.height-right*crossHi)];
 if(c.hipStart>0){const s=rise/c.hipStart;planes.push(plane('ceiling-hip-start',alongY?'Ceiling · front hip':'Ceiling · left hip',s,0,room.height-s*lo));}
 if(c.hipEnd>0){const s=-rise/c.hipEnd;planes.push(plane('ceiling-hip-end',alongY?'Ceiling · rear hip':'Ceiling · right hip',s,0,room.height-s*hi));}
 return planes;
}
const planeHeight=(s,x,y)=>s.x*x+s.y*y+s.d;
export function ceilingHeight(room,x,y){return ceilingPlanes(room).reduce((h,s)=>Math.min(h,planeHeight(s,x,y)),Infinity);}
function roofCuts(room){const planes=ceilingPlanes(room),cuts=[];for(let i=0;i<planes.length;i++)for(let j=0;j<i;j++){const a=planes[i],b=planes[j];cuts.push({x:a.x-b.x,y:a.y-b.y,d:a.d-b.d});}return cuts;}
function splitPolygon(vertices,line){
 const out=[[],[]],value=p=>line.x*p[0]+line.y*p[1]+line.d;
 if(vertices.every(p=>Math.abs(value(p))<EPS))return [vertices];
 for(let side=0;side<2;side++)for(let i=0;i<vertices.length;i++){const a=vertices[i],b=vertices[(i+1)%vertices.length],u=value(a)*(side?-1:1),v=value(b)*(side?-1:1);if(u>=-EPS)out[side].push(a);if((u>EPS&&v< -EPS)||(u< -EPS&&v>EPS)){const t=u/(u-v);out[side].push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}
 return out.filter(v=>v.length>=3&&Math.abs(v.reduce((s,p,i)=>{const q=v[(i+1)%v.length];return s+p[0]*q[1]-q[0]*p[1];},0))>1e-10);
}
// Split on all pitch/hip intersections before refinement so FE elements cannot bridge a ridge.
export function ceilingFloorMesh(room){
 const base=triangulateFloor(room);if(!pitchedCeiling(room))return base;
 const points=[],triangles=[],ids=new Map(),index=p=>{const key=p.map(v=>v.toFixed(9)).join(',');if(!ids.has(key)){ids.set(key,points.length);points.push(p);}return ids.get(key);},cuts=roofCuts(room);
 for(const triangle of base.triangles){let pieces=[triangle.map(i=>base.points[i])];for(const line of cuts)pieces=pieces.flatMap(v=>splitPolygon(v,line));for(const piece of pieces){const list=piece.map(index);for(let i=1;i<list.length-1;i++){const a=points[list[0]],b=points[list[i]],c=points[list[i+1]];if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>1e-11)triangles.push([list[0],list[i],list[i+1]]);}}}
 return {points,triangles};
}
export function ceilingFacets(room){const {points,triangles}=ceilingFloorMesh(room),planes=ceilingPlanes(room);return triangles.map(t=>{const v=t.map(i=>points[i]),x=v.reduce((s,p)=>s+p[0],0)/3,y=v.reduce((s,p)=>s+p[1],0)/3,plane=planes.reduce((a,b)=>planeHeight(a,x,y)<planeHeight(b,x,y)?a:b);return {plane,vertices:v.map(p=>[p[0],p[1],ceilingHeight(room,...p)])};});}
export function ceilingEdges(room){
 const edges=new Map();for(const facet of ceilingFacets(room))for(let i=0;i<3;i++){const a=facet.vertices[i],b=facet.vertices[(i+1)%3],key=[a,b].map(p=>p.map(v=>v.toFixed(8)).join(',')).sort().join('|');if(!edges.has(key))edges.set(key,{a,b,ids:new Set(),count:0});const e=edges.get(key);e.ids.add(facet.plane.id);e.count++;}
 return [...edges.values()].filter(e=>e.count===1||e.ids.size>1).map(e=>[e.a,e.b]);
}
export function wallTopProfile(room,a,b){const ts=[0,1];for(const line of roofCuts(room)){const u=line.x*a.x+line.y*a.y+line.d,v=line.x*b.x+line.y*b.y+line.d;if(Math.abs(v-u)>EPS){const t=-u/(v-u);if(t>EPS&&t<1-EPS)ts.push(t);}}return [...new Set(ts.map(t=>Number(t.toFixed(10))))].sort((a,b)=>a-b).map(t=>{const x=a.x+t*(b.x-a.x),y=a.y+t*(b.y-a.y);return [x,y,ceilingHeight(room,x,y)];});}
export function roomMetrics(room){
 const v=outline(room),b=roomBounds(room),a=signedArea(v);let cx=0,cy=0,perimeter=0,wallArea=0;
 for(let i=0;i<v.length;i++){const p=v[i],q=v[(i+1)%v.length],c=p.x*q.y-q.x*p.y,l=Math.hypot(q.x-p.x,q.y-p.y);cx+=(p.x+q.x)*c;cy+=(p.y+q.y)*c;perimeter+=l;const top=wallTopProfile(room,p,q);for(let j=1;j<top.length;j++)wallArea+=Math.hypot(top[j][0]-top[j-1][0],top[j][1]-top[j-1][1])*(top[j][2]+top[j-1][2])/2;}
 const centroid={x:cx/(6*a),y:cy/(6*a)},area=Math.abs(a),s=roofSlopes(room),heights=v.map(p=>ceilingHeight(room,p.x,p.y));
 if(pitchedCeiling(room)){let volume=0,ceilingArea=0,minHeight=Infinity,maxHeight=-Infinity;for(const f of ceilingFacets(room)){const [p,q,r]=f.vertices,foot=Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))/2;volume+=foot*(p[2]+q[2]+r[2])/3;ceilingArea+=foot*Math.hypot(1,f.plane.x,f.plane.y);for(const p of f.vertices){minHeight=Math.min(minHeight,p[2]);maxHeight=Math.max(maxHeight,p[2]);}}return {...b,area,centroid,perimeter,volume,wallArea,ceilingArea,minHeight,maxHeight};}
 return {...b,area,centroid,perimeter,volume:area*ceilingHeight(room,centroid.x,centroid.y),wallArea,ceilingArea:area*Math.hypot(1,s.x,s.y),minHeight:Math.min(...heights),maxHeight:Math.max(...heights)};
}
export const needsNumericalModes = room => pitchedCeiling(room) || !!room.outline || Math.abs(room.ceiling?.riseX||0)>EPS || Math.abs(room.ceiling?.riseY||0)>EPS;
export function pointOnSegment(p,a,b,tol=EPS){const l=Math.hypot(b.x-a.x,b.y-a.y);return l>EPS&&Math.abs(cross2(a,b,p))<=tol*l&&(p.x-a.x)*(p.x-b.x)+(p.y-a.y)*(p.y-b.y)<=tol*l;}
export function pointInPolygon(p,v){let inside=false;for(let i=0,j=v.length-1;i<v.length;j=i++){const a=v[j],b=v[i];if(pointOnSegment(p,a,b))return true;if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
export function pointInRoom(room,p,tol=EPS){return [p.x,p.y,p.z??0].every(finite)&&pointInPolygon(p,outline(room))&&(p.z??0)>=-tol&&(p.z??0)<=ceilingHeight(room,p.x,p.y)+tol;}
function edgesIntersect(a,b,c,d){
 const x=cross2(a,b,c),y=cross2(a,b,d),z=cross2(c,d,a),w=cross2(c,d,b);
 return x*y< -EPS*EPS&&z*w< -EPS*EPS||Math.abs(x)<EPS&&pointOnSegment(c,a,b)||Math.abs(y)<EPS&&pointOnSegment(d,a,b)||Math.abs(z)<EPS&&pointOnSegment(a,c,d)||Math.abs(w)<EPS&&pointOnSegment(b,c,d);
}
export function geometryErrors(room){
 const errors=[],v=outline(room),safeID=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(s);
 if(!Array.isArray(v)||v.length<3||v.length>48)return ['Use 3–48 wall vertices.'];
 if(v.some(p=>!p||!finite(p.x)||!finite(p.y)||Math.abs(p.x)>100||Math.abs(p.y)>100||!safeID(p.id)||!safeID(p.wallId)||typeof p.name!=='string'||p.name.length>80))return ['Wall vertices need finite coordinates within ±100 m and valid surface identifiers.'];
 if(new Set(v.map(p=>p.id)).size!==v.length||new Set(v.map(p=>p.wallId)).size!==v.length)errors.push('Vertex and wall identifiers must be unique.');
 for(let i=0;i<v.length;i++){
  const a=v[i],b=v[(i+1)%v.length];if(Math.hypot(a.x-b.x,a.y-b.y)<.05)errors.push('Every wall must be at least 50 mm long.');
  for(let j=i+1;j<v.length;j++)if(j!==i+1&&!(i===0&&j===v.length-1)&&edgesIntersect(a,b,v[j],v[(j+1)%v.length]))errors.push('Walls cross or touch. Draw a single, non-intersecting outline.');
  if(Math.abs(cross2(v[(i+v.length-1)%v.length],a,b))<EPS&&(a.x-v[(i+v.length-1)%v.length].x)*(b.x-a.x)+(a.y-v[(i+v.length-1)%v.length].y)*(b.y-a.y)<0)errors.push('A wall doubles back on itself.');
 }
 const b=roomBounds(room),width=b.maxX-b.minX,length=b.maxY-b.minY;
 if(width<.5||length<.5||width>100||length>100||Math.abs(signedArea(v))<.25)errors.push('The plan needs an area of at least 0.25 m² and extents of 0.5–100 m.');
 if(!finite(room.height)||room.height<.5||room.height>100)errors.push('Reference ceiling height must be 0.5–100 m.');
 if(room.ceiling?.type&&!['plane','pitched'].includes(room.ceiling.type))errors.push('Choose a planar or pitched ceiling.');
 if(pitchedCeiling(room)){const c=room.ceiling,span=c.axis==='width'?length:width,along=c.axis==='width'?width:length;if(!['length','width'].includes(c.axis)||!finite(c.ridgeHeight)||c.ridgeHeight<=room.height||c.ridgeHeight>100||!finite(c.ridgeOffset)||Math.abs(c.ridgeOffset)>span/2-.05||!finite(c.hipStart)||!finite(c.hipEnd)||c.hipStart<0||c.hipEnd<0||c.hipStart+c.hipEnd>along)errors.push('A pitched ceiling needs a ridge above the eaves, valid direction and offset, and hip setbacks that fit within the room.');}
 else if(room.ceiling&&(!finite(room.ceiling.riseX)||!finite(room.ceiling.riseY)||Math.abs(room.ceiling.riseX)>100||Math.abs(room.ceiling.riseY)>100))errors.push('Ceiling rises must be finite values within ±100 m.');
 if(!errors.length&&v.some(p=>{const h=ceilingHeight(room,p.x,p.y);return h<.5||h>100;}))errors.push('The ceiling must remain 0.5–100 m above the floor at every vertex.');
 if(room.frame&&(!finite(room.frame.yaw)||Math.abs(room.frame.yaw)>180||!finite(room.frame.x)||!finite(room.frame.y)||Math.abs(room.frame.x)>100||Math.abs(room.frame.y)>100))errors.push('The front direction or symmetry-axis origin is invalid.');
 return [...new Set(errors)];
}
export function assertRoomGeometry(room){const errors=geometryErrors(room);if(errors.length)throw Error(errors.join(' '));return room;}
export function syncRoomExtents(room){if(room.outline){const b=roomBounds(room);room.width=b.maxX-b.minX;room.length=b.maxY-b.minY;}return room;}
export function enableOutline(room){room.outline=outline(room).map(v=>({...v}));return room;}
export function insertWallVertex(room,wallId,fraction=.5){enableOutline(room);const i=room.outline.findIndex(v=>v.wallId===wallId);if(i<0)throw Error('Wall no longer exists.');const a=room.outline[i],b=room.outline[(i+1)%room.outline.length],v={id:id('v'),wallId:id('wall'),name:'Wall '+(room.outline.length+1),x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction,angleLocked:false};room.outline.splice(i+1,0,v);return v;}
export function deleteWallVertex(room,vertexId){enableOutline(room);if(room.outline.length<=3)throw Error('A room needs at least three vertices.');const i=room.outline.findIndex(v=>v.id===vertexId);if(i<0)throw Error('Vertex no longer exists.');const n=room.outline.length,prev=room.outline[(i-1+n)%n],next=room.outline[(i+1)%n];prev.angleLocked=false;next.angleLocked=false;room.outline=room.outline.filter(v=>v.id!==vertexId);return syncRoomExtents(room);}
export function setWallLengthAngle(room,wallId,length,angle){enableOutline(room);const i=room.outline.findIndex(v=>v.wallId===wallId),a=room.outline[i],b=room.outline[(i+1)%room.outline.length],r=angle*Math.PI/180;if(!a||!finite(length)||length<.05||!finite(angle))throw Error('Enter a valid wall length and bearing.');b.x=a.x+length*Math.cos(r);b.y=a.y+length*Math.sin(r);syncRoomExtents(room);}
const wrapPi=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function interiorAngle(prev,current,next){const incoming=Math.atan2(current.y-prev.y,current.x-prev.x),outgoing=Math.atan2(next.y-current.y,next.x-current.x),turn=wrapPi(outgoing-incoming);let degrees=(Math.PI-turn)*180/Math.PI;if(degrees<0)degrees+=360;if(degrees>=360)degrees-=360;return degrees;}
export function formatPlanAngle(degrees){if(!finite(degrees))return '—';const nearest=Math.round(degrees);if(Math.abs(degrees-nearest)<=.05){const wrapped=((nearest%360)+360)%360;return String(wrapped===0?0:nearest);}return degrees.toFixed(1);}
export function cornerAngle(vertices,index){const n=vertices.length,prev=vertices[(index-1+n)%n],current=vertices[index],next=vertices[(index+1)%n];return {degrees:interiorAngle(prev,current,next),prev,current,next};}
export function interiorLabelPoint(prev,current,next,distance){const angle=interiorAngle(prev,current,next);let ux=prev.x-current.x,uy=prev.y-current.y,vx=next.x-current.x,vy=next.y-current.y,ul=Math.hypot(ux,uy)||1,vl=Math.hypot(vx,vy)||1;ux/=ul;uy/=ul;vx/=vl;vy/=vl;let bx=ux+vx,by=uy+vy,bl=Math.hypot(bx,by);if(bl<1e-6){bx=-vy;by=vx;}else{bx/=bl;by/=bl;}if(angle>180){bx=-bx;by=-by;}return {x:current.x+bx*distance,y:current.y+by*distance,angle};}
function copyPoints(points){return points.map(p=>({x:p.x,y:p.y}));}
function chainError(points){if(points.length<2)return '';const origin=points[0];for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1];if(Math.hypot(b.x-a.x,b.y-a.y)<.05)return 'Every wall must be at least 50 mm long.';for(let j=i+2;j<points.length-1;j++){const c=points[j],d=points[j+1];if(!edgesIntersect(a,b,c,d))continue;const atStart=p=>Math.hypot(p.x-origin.x,p.y-origin.y)<=1e-6;if(atStart(a)&&atStart(d)&&!atStart(b)&&Math.abs(cross2(a,b,c))>EPS)continue;return 'Walls cross or touch. Draw a single, non-intersecting outline.';}if(i>0&&Math.abs(cross2(points[i-1],a,b))<EPS&&(a.x-points[i-1].x)*(b.x-a.x)+(a.y-points[i-1].y)*(b.y-a.y)<0)return 'A wall doubles back on itself.';}return '';}
export function addMeasuredWall(points,length,interiorDegrees){if(!finite(length)||length<.05||length>140)throw Error('Enter a wall length of at least 50 mm.');const next=copyPoints(points);if(!next.length)next.push({x:0,y:0});if(next.length===1)next.push({x:length,y:0});else{if(!finite(interiorDegrees)||interiorDegrees<=1||interiorDegrees>=359)throw Error('Enter an interior angle between 1° and 359°.');const prev=next[next.length-2],current=next[next.length-1],incoming=Math.atan2(current.y-prev.y,current.x-prev.x),outgoing=incoming+Math.PI-interiorDegrees*Math.PI/180;next.push({x:current.x+length*Math.cos(outgoing),y:current.y+length*Math.sin(outgoing)});}const err=chainError(next);if(err)throw Error(err);return next;}
export function editMeasuredWall(points,wallIndex,{length,interior}={}){const next=copyPoints(points);if(wallIndex<0||wallIndex>=next.length-1)throw Error('Wall no longer exists.');if(length!==undefined){if(!finite(length)||length<.05||length>140)throw Error('Enter a wall length of at least 50 mm.');const a=next[wallIndex],b=next[wallIndex+1],len=Math.hypot(b.x-a.x,b.y-a.y),ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,moved={x:a.x+ux*length,y:a.y+uy*length},dx=moved.x-b.x,dy=moved.y-b.y;next[wallIndex+1]=moved;for(let i=wallIndex+2;i<next.length;i++)next[i]={x:next[i].x+dx,y:next[i].y+dy};}if(interior!==undefined){if(wallIndex===0)throw Error('The front wall stays along +X.');if(!finite(interior)||interior<=1||interior>=359)throw Error('Enter an interior angle between 1° and 359°.');const origin=next[wallIndex],incoming=Math.atan2(origin.y-next[wallIndex-1].y,origin.x-next[wallIndex-1].x),current=Math.atan2(next[wallIndex+1].y-origin.y,next[wallIndex+1].x-origin.x),desired=incoming+Math.PI-interior*Math.PI/180,delta=wrapPi(desired-current),c=Math.cos(delta),s=Math.sin(delta);for(let i=wallIndex+1;i<next.length;i++){const dx=next[i].x-origin.x,dy=next[i].y-origin.y;next[i]={x:origin.x+dx*c-dy*s,y:origin.y+dx*s+dy*c};}}const err=chainError(next);if(err)throw Error(err);return next;}
export function chainGap(points){if(!points||points.length<2)return 0;const a=points[0],b=points[points.length-1];return Math.hypot(b.x-a.x,b.y-a.y);}
export function snapMeasuredChain(points,idFor=prefix=>id(prefix)){if(!points||points.length<4)throw Error('Enter at least three walls before closing.');const open=copyPoints(points),knuckle=open[open.length-2],start=open[0],length=Math.hypot(start.x-knuckle.x,start.y-knuckle.y);if(length<.05)throw Error('Every wall must be at least 50 mm long.');const ring=open.slice(0,-1).map((p,i)=>({x:p.x,y:p.y,id:idFor('v'),wallId:idFor('wall'),name:'Wall '+(i+1),angleLocked:true}));const room={height:2.6,outline:ring},errors=geometryErrors(room);if(errors.length)throw Error(errors.join(' '));const n=ring.length,knuckleAngle=interiorAngle(ring[n-2],ring[n-1],ring[0]),startAngle=interiorAngle(ring[n-1],ring[0],ring[1]),minX=Math.min(...ring.map(v=>v.x)),maxX=Math.max(...ring.map(v=>v.x)),dx=-(minX+maxX)/2,dy=-ring[0].y;for(const v of ring){v.x+=dx;v.y+=dy;}return {outline:ring,length,knuckleAngle,startAngle};}
function wallVector(vertices,index){const a=vertices[index],b=vertices[(index+1)%vertices.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);return {i:index,a,b,len,ux:dx/len,uy:dy/len};}
function undirectedAxis(ux,uy){let a=Math.atan2(uy,ux);if(a<0)a+=Math.PI;if(a>=Math.PI)a-=Math.PI;return a;}
function axisDelta(a,b){const d=Math.abs(a-b);return Math.min(d,Math.PI-d);}
function projectSpan(wall,axis){const t=p=>(p.x-axis.a.x)*axis.ux+(p.y-axis.a.y)*axis.uy;return [Math.min(t(wall.a),t(wall.b)),Math.max(t(wall.a),t(wall.b))];}
function sitOnFrame(vertices){const minY=Math.min(...vertices.map(p=>p.y)),minX=Math.min(...vertices.map(p=>p.x)),maxX=Math.max(...vertices.map(p=>p.x)),dx=-(minX+maxX)/2,dy=-minY;for(const p of vertices){p.x+=dx;p.y+=dy;}}
export function resizeLockedWall(room,wallId,newLength){enableOutline(room);const v=room.outline,index=v.findIndex(p=>p.wallId===wallId);if(index<0)throw Error('Wall no longer exists.');if(!finite(newLength)||newLength<.05||newLength>140)throw Error('Enter a wall length of at least 50 mm.');const dirs=v.map((_,i)=>wallVector(v,i)),mine=dirs[index];if(Math.abs(newLength-mine.len)<1e-6)return {unchanged:true};const axis=undirectedAxis(mine.ux,mine.uy),candidates=dirs.filter(w=>w.i!==index&&axisDelta(undirectedAxis(w.ux,w.uy),axis)<=.05*Math.PI/180);if(!candidates.length)throw Error('No other wall runs in the same direction.');const mineSpan=projectSpan(mine,mine);let best=null;for(const w of candidates){const span=projectSpan(w,mine),overlap=Math.max(0,Math.min(mineSpan[1],span[1])-Math.max(mineSpan[0],span[0])),distance=Math.abs((w.a.x-mine.a.x)*(-mine.uy)+(w.a.y-mine.a.y)*mine.ux);if(!best||overlap>best.overlap+1e-6||Math.abs(overlap-best.overlap)<=1e-6&&distance<best.distance-1e-6)best={w,overlap,distance};}const delta=newLength-mine.len,dot=mine.ux*best.w.ux+mine.uy*best.w.uy,lengths=dirs.map(w=>w.len);lengths[index]=newLength;lengths[best.w.i]=best.w.len+(dot>0?-delta:delta);if(lengths[best.w.i]<.05)throw Error('The opposite wall would be shorter than 50 mm.');const built=v.map(p=>({x:p.x,y:p.y}));for(let i=0;i<v.length-1;i++){const heading=Math.atan2(v[(i+1)%v.length].y-v[i].y,v[(i+1)%v.length].x-v[i].x);built[i+1].x=built[i].x+lengths[i]*Math.cos(heading);built[i+1].y=built[i].y+lengths[i]*Math.sin(heading);}const heading=Math.atan2(v[0].y-v[v.length-1].y,v[0].x-v[v.length-1].x),end=built[built.length-1],back={x:end.x+lengths[v.length-1]*Math.cos(heading),y:end.y+lengths[v.length-1]*Math.sin(heading)};if(Math.hypot(back.x-built[0].x,back.y-built[0].y)>1e-4)throw Error('This length cannot keep the locked corners closed.');sitOnFrame(built);built.forEach((p,i)=>{v[i].x=p.x;v[i].y=p.y;});syncRoomExtents(room);const errors=geometryErrors(room);if(errors.length)throw Error(errors.join(' '));return {partnerId:v[best.w.i].wallId,partnerLength:lengths[best.w.i]};}
function inscribedCircles(a,c,phi){const dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy);if(d<1e-6)return [];const R=d/(2*Math.sin(phi)),h=Math.abs(phi-Math.PI/2)<1e-8?0:d/(2*Math.tan(phi)),mx=(a.x+c.x)/2,my=(a.y+c.y)/2,nx=-dy/d,ny=dx/d;return [{x:mx+nx*h,y:my+ny*h,R},{x:mx-nx*h,y:my-ny*h,R}];}
function closestOnArc(circle,tA,sweep,current){const tP=Math.atan2(current.y-circle.y,current.x-circle.x);let d=tP-tA;const point=t=>({x:circle.x+circle.R*Math.cos(t),y:circle.y+circle.R*Math.sin(t)});if(sweep>=0){while(d<0)d+=2*Math.PI;while(d>=2*Math.PI)d-=2*Math.PI;if(d<=sweep)return point(tA+d);}else{while(d>0)d-=2*Math.PI;while(d<=-2*Math.PI)d+=2*Math.PI;if(d>=sweep)return point(tA+d);}let lo=.02,hi=.98;const dist=s=>{const p=point(tA+sweep*s);return {p,d:Math.hypot(p.x-current.x,p.y-current.y)};};for(let k=0;k<40;k++){const m1=lo+(hi-lo)/3,m2=hi-(hi-lo)/3;if(dist(m1).d<dist(m2).d)hi=m2;else lo=m1;}return dist((lo+hi)/2).p;}
function nearestAnglePoint(prev,current,next,degrees){const phi=Math.min(degrees,360-degrees)*Math.PI/180;if(!(phi>.5*Math.PI/180&&phi<Math.PI-.5*Math.PI/180))return null;let best=null;for(const circle of inscribedCircles(prev,next,phi)){const tA=Math.atan2(prev.y-circle.y,prev.x-circle.x),tC=Math.atan2(next.y-circle.y,next.x-circle.x),short=wrapPi(tC-tA),other=short>0?short-2*Math.PI:short+2*Math.PI;for(const sweep of [short,other]){const mid=tA+sweep/2,probe={x:circle.x+circle.R*Math.cos(mid),y:circle.y+circle.R*Math.sin(mid)};if(Math.abs(interiorAngle(prev,probe,next)-degrees)>2)continue;const p=closestOnArc(circle,tA,sweep,current),dist=Math.hypot(p.x-current.x,p.y-current.y);if(!best||dist<best.dist)best={p,dist};}}if(!best)return null;const reach=Math.hypot(current.x-prev.x,current.y-prev.y)+Math.hypot(current.x-next.x,current.y-next.y);return best.dist<=reach+1e-6?best.p:null;}
export function setVertexInteriorAngle(room,vertexId,degrees){enableOutline(room);const v=room.outline,index=v.findIndex(p=>p.id===vertexId);if(index<0)throw Error('Vertex no longer exists.');if(!finite(degrees)||degrees<=1||degrees>=359)throw Error('Enter an interior angle between 1° and 359°.');const n=v.length,prev=v[(index-1+n)%n],next=v[(index+1)%n],current=v[index],now=interiorAngle(prev,current,next);if(Math.abs(now-degrees)<=.05)return;const point=nearestAnglePoint(prev,current,next,degrees);if(!point)throw Error('No valid corner near this vertex has that interior angle.');const trial=v.map(p=>({...p}));trial[index]={...trial[index],x:point.x,y:point.y};const saved=room.outline;room.outline=trial;const errors=geometryErrors(room);if(errors.length){room.outline=saved;throw Error(errors.join(' '));}syncRoomExtents(room);}
function lineIntersect(p1,p2,p3,p4){const d=(p1.x-p2.x)*(p3.y-p4.y)-(p1.y-p2.y)*(p3.x-p4.x);if(Math.abs(d)<1e-12)return null;const t=((p1.x-p3.x)*(p3.y-p4.y)-(p1.y-p3.y)*(p3.x-p4.x))/d;return {x:p1.x+t*(p2.x-p1.x),y:p1.y+t*(p2.y-p1.y)};}
export function slideLockedWall(vertices,index,shift){const n=vertices.length,a=vertices[index],b=vertices[(index+1)%n],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(len<EPS)throw Error('Wall no longer exists.');const tx=dx/len,ty=dy/len,origin={x:a.x-ty*shift,y:a.y+tx*shift},prev=vertices[(index-1+n)%n],far=vertices[(index+2)%n],p1=lineIntersect(prev,a,origin,{x:origin.x+tx,y:origin.y+ty}),p2=lineIntersect(b,far,origin,{x:origin.x+tx,y:origin.y+ty});if(!p1||!p2)throw Error('This wall is parallel to a neighbour and cannot slide.');const out=vertices.map(p=>({...p}));out[index]={...out[index],x:p1.x,y:p1.y};out[(index+1)%n]={...out[(index+1)%n],x:p2.x,y:p2.y};return out;}
export function wallDragAffectsLock(vertices,index){const n=vertices.length;return [(index-1+n)%n,index,(index+1)%n,(index+2)%n].some(i=>vertices[i].angleLocked);}
export function elevationNotes(room,axis){const planes=ceilingPlanes(room),component=axis==='length'?'y':'x',slopes=[];for(const plane of planes){const gradient=plane[component];if(Math.abs(gradient)<1e-4)continue;slopes.push({name:plane.name.replace(/^Ceiling · /,''),degrees:Math.atan(Math.abs(gradient))*180/Math.PI});}if(pitchedCeiling(room))return {slopes,eaves:room.height,ridge:room.ceiling.ridgeHeight};const b=roomBounds(room),edge=axis==='length'?[ceilingHeight(room,(b.minX+b.maxX)/2,b.minY),ceilingHeight(room,(b.minX+b.maxX)/2,b.maxY)]:[ceilingHeight(room,b.minX,(b.minY+b.maxY)/2),ceilingHeight(room,b.maxX,(b.minY+b.maxY)/2)];return {slopes,low:Math.min(...edge),high:Math.max(...edge)};}
export function roomFrame(room){const f=room.frame||{yaw:0,x:0,y:0},a=f.yaw*Math.PI/180;return {...f,right:[Math.cos(a),Math.sin(a)],rear:[-Math.sin(a),Math.cos(a)]};}
export function lateralCoordinate(p,frame={yaw:0,x:0,y:0}){const a=frame.yaw*Math.PI/180;return (p.x-frame.x)*Math.cos(a)+(p.y-frame.y)*Math.sin(a);}
export function mirrorPosition(p,frame={yaw:0,x:0,y:0}){const a=frame.yaw*Math.PI/180,d=lateralCoordinate(p,frame);return {...p,x:p.x-2*d*Math.cos(a),y:p.y-2*d*Math.sin(a)};}
export function closestRoomPoint(room,p){
 const v=outline(room);let q={...p};if(!pointInPolygon(q,v)){let best=Infinity;for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy))),r={x:a.x+t*dx,y:a.y+t*dy},d=Math.hypot(r.x-p.x,r.y-p.y);if(d<best){best=d;q={...p,...r};}}}
 q.z=Math.max(0,Math.min(p.z??0,ceilingHeight(room,q.x,q.y)));return q;
}
// Ear clipping is used only for the initial boundary-conforming mesh. FEM refinement follows.
export function triangulateFloor(room){
 assertRoomGeometry(room);const v=outline(room),order=v.map((_,i)=>i);if(signedArea(v)<0)order.reverse();const triangles=[];
 // Collinear boundary points carry stable wall IDs, but need not be FE corner nodes.
 let changed=true;while(changed&&order.length>3){changed=false;for(let j=0;j<order.length;j++)if(Math.abs(cross2(v[order[(j+order.length-1)%order.length]],v[order[j]],v[order[(j+1)%order.length]]))<EPS){order.splice(j,1);changed=true;break;}}
 while(order.length>3){let found=false;for(let j=0;j<order.length;j++){const a=order[(j+order.length-1)%order.length],b=order[j],c=order[(j+1)%order.length];if(cross2(v[a],v[b],v[c])<=EPS)continue;const contains=order.some(k=>k!==a&&k!==b&&k!==c&&cross2(v[a],v[b],v[k])>=-EPS&&cross2(v[b],v[c],v[k])>=-EPS&&cross2(v[c],v[a],v[k])>=-EPS);if(contains)continue;triangles.push([a,b,c]);order.splice(j,1);found=true;break;}if(!found)throw Error('This outline could not be triangulated. Check narrow or overlapping walls.');}
 triangles.push(order.slice());return {points:v.map(p=>[p.x,p.y]),triangles};
}
export function wallSurfaces(room){const v=outline(room),orientation=signedArea(v)>0?1:-1;return v.map((a,i)=>{const b=v[(i+1)%v.length],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),normal=[-dy/length*orientation,dx/length*orientation,0];return {id:a.wallId,name:a.name,a,b,length,normal,point:[a.x,a.y,0],vertices:[[a.x,a.y,0],[b.x,b.y,0],...wallTopProfile(room,a,b).reverse()]};});}
export function roomSurfaces(room){const v=outline(room);return [...wallSurfaces(room),{id:'floor',name:'Floor',point:[0,0,0],normal:[0,0,1],vertices:v.map(p=>[p.x,p.y,0])},...ceilingPlanes(room).map(s=>({id:s.id,name:s.name,point:[0,0,s.d],normal:unit3([s.x,s.y,-1]),vertices:[]}))];}
export function floorGridSegments(room,step=.5){
 const b=roomBounds(room),v=outline(room),segments=[];
 for(const axis of ['x','y']){const other=axis==='x'?'y':'x',lo=axis==='x'?b.minX:b.minY,hi=axis==='x'?b.maxX:b.maxY;
  for(let n=Math.ceil(lo/step)*step;n<hi+EPS;n+=step){const hits=[];for(let i=0;i<v.length;i++){const a=v[i],c=v[(i+1)%v.length],d=c[axis]-a[axis];if(Math.abs(d)<EPS){if(Math.abs(n-a[axis])<EPS)hits.push(a[other],c[other]);}else{const t=(n-a[axis])/d;if(t>=-EPS&&t<=1+EPS)hits.push(a[other]+t*(c[other]-a[other]));}}
   hits.sort((a,b)=>a-b);for(let i=1;i<hits.length;i++){if(hits[i]-hits[i-1]<EPS)continue;const middle={x:axis==='x'?n:(hits[i]+hits[i-1])/2,y:axis==='y'?n:(hits[i]+hits[i-1])/2};if(pointInPolygon(middle,v))segments.push(axis==='x'?[[n,hits[i-1],.002],[n,hits[i],.002]]:[[hits[i-1],n,.002],[hits[i],n,.002]]);}
  }
 }return segments;
}
export function segmentInsideRoom(room,a,b){
 if(!pointInRoom(room,{x:a[0],y:a[1],z:a[2]},1e-6)||!pointInRoom(room,{x:b[0],y:b[1],z:b[2]},1e-6))return false;
 const ts=[0,1],dx=b[0]-a[0],dy=b[1]-a[1],v=outline(room);
 for(let i=0;i<v.length;i++){const c=v[i],d=v[(i+1)%v.length],ex=d.x-c.x,ey=d.y-c.y,den=dx*ey-dy*ex;if(Math.abs(den)<EPS)continue;const t=((c.x-a[0])*ey-(c.y-a[1])*ex)/den,u=((c.x-a[0])*dy-(c.y-a[1])*dx)/den;if(t>EPS&&t<1-EPS&&u>=-EPS&&u<=1+EPS)ts.push(t);}
 ts.sort((x,y)=>x-y);return ts.slice(1).every((t,i)=>{const q=(t+ts[i])/2;return pointInPolygon({x:a[0]+q*dx,y:a[1]+q*dy},v);});
}
export function surfaceReflections(s,listener,room,c=343){
 const source=[s.x,s.y,s.z],receiver=[listener.x,listener.y,listener.z],direct=Math.hypot(...sub3(source,receiver));
 if(!pointInRoom(room,s)||!pointInRoom(room,listener))return [];
 return roomSurfaces(room).flatMap(surface=>{
  if(s.mount?.type==='flush'&&s.mount.wallId===surface.id)return [];
  const signed=dot3(sub3(source,surface.point),surface.normal),image=source.map((v,i)=>v-2*signed*surface.normal[i]),ray=sub3(image,receiver),den=dot3(ray,surface.normal);if(Math.abs(den)<EPS)return [];
  const t=dot3(sub3(surface.point,receiver),surface.normal)/den;if(t<=EPS||t>=1-EPS)return [];
  const bounce=receiver.map((v,i)=>v+t*ray[i]),p={x:bounce[0],y:bounce[1],z:bounce[2]};
  if(surface.a&&!pointOnSegment(p,surface.a,surface.b,1e-6))return [];
  if(!pointInRoom(room,p,1e-6)||!segmentInsideRoom(room,source,bounce)||!segmentInsideRoom(room,bounce,receiver))return [];
  const path=Math.hypot(...ray),delta=path-direct,distance=Math.abs(signed);return [{boundary:surface.name,surfaceId:surface.id,path,direct,spreading:path>0?Math.min(1,direct/path):0,delta,delay:delta/c*1000,cancellation:delta>EPS?c/(2*delta):null,sbir:distance>EPS?c/(4*distance):null,distance,bounce}];
 });
}
