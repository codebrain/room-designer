import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rectangleOutline,interiorAngle,formatPlanAngle,addMeasuredWall,editMeasuredWall,chainGap,snapMeasuredChain,resizeLockedWall,setVertexInteriorAngle,slideLockedWall,cornerAngle,elevationNotes,assertRoomGeometry,enableOutline,geometryErrors} from '../dist/room-geometry.js';
import {hobartDemoProject,geometry} from '../dist/model.js';
import {listenerPlanePoint} from '../dist/advanced.js';
import {createGeometryEditor} from '../dist/geometry-editor.js';
const catalogue=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url)));

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`);
const box=()=>({length:5,width:4,height:2.6,outline:rectangleOutline({length:5,width:4})});
const lCoords=[[-3,0],[3,0],[3,3],[1,3],[1,6],[-3,6]];
const lShape=()=>({length:6,width:6,height:2.6,outline:lCoords.map(([x,y],i)=>({x,y,id:'v'+i,wallId:'w'+i,name:'Wall '+(i+1),angleLocked:true}))});
let seq=0;const ids=prefix=>prefix+'-'+(seq++);

test('interior angles read 90 at a rectangle and 270 inside an L',()=>{
 const v=rectangleOutline({length:5,width:4});
 for(let i=0;i<4;i++)near(cornerAngle(v,i).degrees,90);
 const l=lShape().outline;near(cornerAngle(l,3).degrees,270);near(cornerAngle(l,2).degrees,90);
 assert.equal(formatPlanAngle(90.04),'90');assert.equal(formatPlanAngle(90.2),'90.2');
 assert.equal(interiorAngle({x:0,y:0},{x:1,y:0},{x:1,y:1}),90);
});

test('a measured chain closes, centres, and locks a rectangle',()=>{
 let points=[{x:0,y:0}];
 points=addMeasuredWall(points,5);
 points=addMeasuredWall(points,4,90);
 points=addMeasuredWall(points,5,90);
 points=addMeasuredWall(points,4,90);
 near(chainGap(points),0);
 const snapped=snapMeasuredChain(points,ids);
 assert.equal(snapped.outline.length,4);
 assert.ok(snapped.outline.every(v=>v.angleLocked));
 near(snapped.outline[0].y,0);near(snapped.outline[1].y,0);
 near((Math.min(...snapped.outline.map(v=>v.x))+Math.max(...snapped.outline.map(v=>v.x)))/2,0);
 near(snapped.length,4);near(snapped.knuckleAngle,90);near(snapped.startAngle,90);
 assertRoomGeometry({height:2.6,outline:snapped.outline,width:5,length:4});
});

test('an L chain uses 270 at the inside corner and snap keeps the front on Y = 0',()=>{
 let points=[{x:0,y:0}];
 for(const [length,angle] of [[6],[3,90],[2,90],[3,270],[4,90],[6,90]])points=addMeasuredWall(points,length,angle);
 near(chainGap(points),0);
 const snapped=snapMeasuredChain(points,ids);
 near(snapped.outline[0].y,0);near(snapped.outline[0].x,-3);near(snapped.outline[3].x,1);near(snapped.outline[3].y,3);
 near(cornerAngle(snapped.outline,3).degrees,270);
});

test('correcting an earlier chain wall carries the tail along',()=>{
 let points=[{x:0,y:0}];
 points=addMeasuredWall(points,5);
 points=addMeasuredWall(points,4,90);
 points=addMeasuredWall(points,5,90);
 points=editMeasuredWall(points,0,{length:6});
 near(points[1].x,6);near(points[2].x,6);near(points[2].y,4);near(points[3].x,1);near(points[3].y,4);
 points=editMeasuredWall(points,1,{interior:80});
 near(cornerAngle([points[0],points[1],points[2],points[3]],1).degrees,80,1e-4);
});

test('a crossing chain wall is refused',()=>{
 let points=[{x:0,y:0}];
 points=addMeasuredWall(points,4);
 points=addMeasuredWall(points,4,90);
 assert.throws(()=>addMeasuredWall(points,8,45),/cross|touch/);
});

test('a locked rectangle length change grows the opposite wall and stays centred',()=>{
 const room=box();
 const result=resizeLockedWall(room,'wall-front',6);
 assert.equal(result.partnerId,'wall-rear');near(result.partnerLength,6);
 near(room.outline[0].y,0);near(room.outline[1].y,0);
 near((room.outline[0].x+room.outline[1].x)/2,0);
 near(room.outline[1].x-room.outline[0].x,6);
 for(let i=0;i<4;i++)near(cornerAngle(room.outline,i).degrees,90);
 assert.equal(geometryErrors(room).length,0);
});

test('an L length change gives the extra width to the back wall and keeps the front on Y = 0',()=>{
 const room=lShape();
 const result=resizeLockedWall(room,'w0',7);
 assert.equal(result.partnerId,'w4');near(result.partnerLength,5);
 near(Math.min(...room.outline.map(v=>v.y)),0);
 near((Math.min(...room.outline.map(v=>v.x))+Math.max(...room.outline.map(v=>v.x)))/2,0);
 near(cornerAngle(room.outline,3).degrees,270);
 const depth=lShape();
 const side=resizeLockedWall(depth,'w5',7);
 assert.equal(side.partnerId,'w3');near(side.partnerLength,4);
 near(Math.min(...depth.outline.map(v=>v.y)),0);
 near(Math.max(...depth.outline.map(v=>v.y)),7);
});

test('a corner with no parallel wall cannot change length while it stays locked',()=>{
 const room={height:2.6,length:2,width:2,outline:[{x:0,y:0},{x:2,y:0},{x:1,y:2}].map((p,i)=>({...p,id:'v'+i,wallId:'w'+i,name:'Wall '+(i+1),angleLocked:true}))};
 assert.throws(()=>resizeLockedWall(room,'w0',3),/same direction/);
});

test('typing an interior angle moves that corner without locking it',()=>{
 const room=box();
 setVertexInteriorAngle(room,'v-front-right',80);
 near(cornerAngle(room.outline,1).degrees,80,.15);
 near(room.outline[0].x,-2);near(room.outline[0].y,0);
 near(room.outline[2].x,2);near(room.outline[2].y,5);
});

test('sliding a locked wall keeps every angle and does not recenter',()=>{
 const room=box(),moved=slideLockedWall(room.outline,0,.4);
 near(moved[0].y,.4);near(moved[1].y,.4);near(moved[2].y,5);near(moved[3].y,5);
 for(let i=0;i<4;i++)near(cornerAngle(moved,i).degrees,90);
 near(moved[0].x,-2);
});

test('elevations name the slopes they show plus the eaves and ridge',()=>{
 const room={...box(),ceiling:{type:'pitched',axis:'length',ridgeHeight:4,ridgeOffset:0,hipStart:1,hipEnd:0}};
 const front=elevationNotes(room,'width'),side=elevationNotes(room,'length');
 assert.equal(front.slopes.length,2);assert.ok(front.slopes.every(s=>s.degrees>30));
 assert.equal(side.slopes.length,1);assert.match(side.slopes[0].name,/front hip/i);
 near(front.eaves,2.6);near(front.ridge,4);
 const sloped={...box(),ceiling:{riseX:0,riseY:.5}};
 const notes=elevationNotes(sloped,'length');
 assert.equal(notes.slopes.length,1);assert.ok(notes.high>notes.low);
});

test('listener-first placement keeps height and signed azimuth',()=>{
 const project={listener:{x:0,y:3,z:1.2},room:{}};
 const left=listenerPlanePoint(project,{signedAzimuth:-30,horizontal:2,z:1.2});
 near(left.x,-1);near(left.y,3-Math.sqrt(3));near(left.z,1.2);
 const reading=geometry(left,project);near(reading.signedAzimuth,-30,1e-6);near(reading.horizontal,2);
 const right=listenerPlanePoint(project,{signedAzimuth:30,horizontal:2,z:.8});
 near(right.x,1);near(right.z,.8);near(geometry(right,project).signedAzimuth,30,1e-6);
});

test('enableOutline keeps the rectangle corners locked',()=>{
 const room={length:5,width:4,height:2.6};enableOutline(room);assert.ok(room.outline.every(v=>v.angleLocked));
});

test('the floor-plan editor exposes measured entry, angle labels and separate ridge controls',()=>{
 const p=hobartDemoProject(catalogue),editor=createGeometryEditor({project:()=>p,render(){},mutate:fn=>fn(),toast:message=>assert.fail(message)});
 const page=editor.view();
 assert.match(page,/Enter wall lengths/);assert.match(page,/90°/);assert.match(page,/Ceiling /);
 editor.click({},{dataset:{geometryAction:'measure'}});
 const chain=editor.view();assert.match(chain,/Snap closed/);assert.match(chain,/Add wall/);assert.match(chain,/left to right/);
 editor.click({},{dataset:{geometryAction:'cancel'}});
 editor.change({target:{dataset:{geometryField:'wallLength'},value:'6',hasAttribute:()=>false,checkValidity:()=>true,reportValidity(){}}});
 near(p.room.width,6);near(p.room.outline[0].y,0);near(p.room.outline[1].y,0);
 near((p.room.outline[0].x+p.room.outline[1].x)/2,0);
 assert.ok(p.room.outline.every(v=>v.angleLocked));
 editor.change({target:{hasAttribute:name=>name==='data-geometry-rays',checked:true,dataset:{}}});
 const rays=editor.view();assert.match(rays,/Listener rays/);assert.match(rays,/data-plan-speaker="L"/);assert.match(rays,/geometry-angle-arc/);assert.match(rays,/0°/);
 editor.click({},{dataset:{geometrySection:'ceiling'}});editor.click({},{dataset:{geometryAction:'gable'}});
 assert.match(editor.view(),/Drag the ridge line sideways/);assert.match(editor.view(),/Eaves /);assert.match(editor.view(),/Ridge /);
});

test('a locked corner moves from X/Y and has no unlock control',()=>{
 const p=hobartDemoProject(catalogue);enableOutline(p.room);
 const editor=createGeometryEditor({project:()=>p,render(){},mutate:fn=>fn(),toast:message=>assert.fail(message)}),id=p.room.outline[1].id;
 editor.click({},{dataset:{geometrySelect:id}});
 const panel=editor.view();
 assert.doesNotMatch(panel,/Unlock angle/);
 editor.change({target:{dataset:{geometryField:'vertexX'},value:'1.25',hasAttribute:()=>false,checkValidity:()=>true,reportValidity(){}}});
 near(p.room.outline[1].x,1.25);
});
