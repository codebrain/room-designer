// Shared physical geometry. Coordinates are metres; +X right, +Y rear, +Z up.
// The roof is one plane, independently tilted along X and Y, over a simple polygon.
export const GEOMETRY_VERSION = 1;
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
 {id:'v-front-left',wallId:'wall-front',name:'Front wall',x:-room.width/2,y:0},
 {id:'v-front-right',wallId:'wall-right',name:'Right wall',x:room.width/2,y:0},
 {id:'v-rear-right',wallId:'wall-rear',name:'Rear wall',x:room.width/2,y:room.length},
 {id:'v-rear-left',wallId:'wall-left',name:'Left wall',x:-room.width/2,y:room.length}
];}
export const outline = room => room.outline || rectangleOutline(room);
export const signedArea = vertices => vertices.reduce((s,a,i)=>{const b=vertices[(i+1)%vertices.length];return s+a.x*b.y-b.x*a.y;},0)/2;
export function roomBounds(room){const v=outline(room);return {minX:Math.min(...v.map(p=>p.x)),maxX:Math.max(...v.map(p=>p.x)),minY:Math.min(...v.map(p=>p.y)),maxY:Math.max(...v.map(p=>p.y))};}
export function roofSlopes(room){const b=roomBounds(room);return {x:(room.ceiling?.riseX||0)/(b.maxX-b.minX),y:(room.ceiling?.riseY||0)/(b.maxY-b.minY)};}
export function ceilingHeight(room,x,y){const b=roomBounds(room),s=roofSlopes(room);return room.height+s.x*(x-(b.minX+b.maxX)/2)+s.y*(y-b.minY);}
export function roomMetrics(room){
 const v=outline(room),b=roomBounds(room),a=signedArea(v);let cx=0,cy=0,perimeter=0,wallArea=0;
 for(let i=0;i<v.length;i++){const p=v[i],q=v[(i+1)%v.length],c=p.x*q.y-q.x*p.y,l=Math.hypot(q.x-p.x,q.y-p.y);cx+=(p.x+q.x)*c;cy+=(p.y+q.y)*c;perimeter+=l;wallArea+=l*(ceilingHeight(room,p.x,p.y)+ceilingHeight(room,q.x,q.y))/2;}
 const centroid={x:cx/(6*a),y:cy/(6*a)},area=Math.abs(a),s=roofSlopes(room),heights=v.map(p=>ceilingHeight(room,p.x,p.y));
 return {...b,area,centroid,perimeter,volume:area*ceilingHeight(room,centroid.x,centroid.y),wallArea,ceilingArea:area*Math.hypot(1,s.x,s.y),minHeight:Math.min(...heights),maxHeight:Math.max(...heights)};
}
export const needsNumericalModes = room => !!room.outline || Math.abs(room.ceiling?.riseX||0)>EPS || Math.abs(room.ceiling?.riseY||0)>EPS;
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
 if(room.ceiling&&(!finite(room.ceiling.riseX)||!finite(room.ceiling.riseY)||Math.abs(room.ceiling.riseX)>100||Math.abs(room.ceiling.riseY)>100))errors.push('Ceiling rises must be finite values within ±100 m.');
 if(!errors.length&&v.some(p=>{const h=ceilingHeight(room,p.x,p.y);return h<.5||h>100;}))errors.push('The ceiling must remain 0.5–100 m above the floor at every vertex.');
 if(room.frame&&(!finite(room.frame.yaw)||Math.abs(room.frame.yaw)>180||!finite(room.frame.x)||!finite(room.frame.y)||Math.abs(room.frame.x)>100||Math.abs(room.frame.y)>100))errors.push('The front direction or symmetry-axis origin is invalid.');
 return [...new Set(errors)];
}
export function assertRoomGeometry(room){const errors=geometryErrors(room);if(errors.length)throw Error(errors.join(' '));return room;}
export function syncRoomExtents(room){if(room.outline){const b=roomBounds(room);room.width=b.maxX-b.minX;room.length=b.maxY-b.minY;}return room;}
export function enableOutline(room){room.outline=outline(room).map(v=>({...v}));return room;}
export function insertWallVertex(room,wallId,fraction=.5){enableOutline(room);const i=room.outline.findIndex(v=>v.wallId===wallId);if(i<0)throw Error('Wall no longer exists.');const a=room.outline[i],b=room.outline[(i+1)%room.outline.length],v={id:id('v'),wallId:id('wall'),name:'Wall '+(room.outline.length+1),x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction};room.outline.splice(i+1,0,v);return v;}
export function deleteWallVertex(room,vertexId){enableOutline(room);if(room.outline.length<=3)throw Error('A room needs at least three vertices.');room.outline=room.outline.filter(v=>v.id!==vertexId);return syncRoomExtents(room);}
export function setWallLengthAngle(room,wallId,length,angle){enableOutline(room);const i=room.outline.findIndex(v=>v.wallId===wallId),a=room.outline[i],b=room.outline[(i+1)%room.outline.length],r=angle*Math.PI/180;if(!a||!finite(length)||length<.05||!finite(angle))throw Error('Enter a valid wall length and bearing.');b.x=a.x+length*Math.cos(r);b.y=a.y+length*Math.sin(r);syncRoomExtents(room);}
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
export function wallSurfaces(room){const v=outline(room),orientation=signedArea(v)>0?1:-1;return v.map((a,i)=>{const b=v[(i+1)%v.length],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),normal=[-dy/length*orientation,dx/length*orientation,0];return {id:a.wallId,name:a.name,a,b,length,normal,point:[a.x,a.y,0],vertices:[[a.x,a.y,0],[b.x,b.y,0],[b.x,b.y,ceilingHeight(room,b.x,b.y)],[a.x,a.y,ceilingHeight(room,a.x,a.y)]]};});}
export function roomSurfaces(room){const v=outline(room),s=roofSlopes(room),b=roomBounds(room);return [...wallSurfaces(room),{id:'floor',name:'Floor',point:[0,0,0],normal:[0,0,1],vertices:v.map(p=>[p.x,p.y,0])},{id:'ceiling',name:'Ceiling',point:[(b.minX+b.maxX)/2,b.minY,room.height],normal:unit3([s.x,s.y,-1]),vertices:v.map(p=>[p.x,p.y,ceilingHeight(room,p.x,p.y)])}];}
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
