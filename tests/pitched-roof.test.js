import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ceilingHeight,ceilingPlanes,ceilingFacets,ceilingFloorMesh,ceilingEdges,roomMetrics,wallSurfaces,roomSurfaces,pointOnSegment,pointInRoom,assertRoomGeometry,closestRoomPoint,surfaceReflections,needsNumericalModes} from '../dist/room-geometry.js';
import {buildFEMMesh,assembleFEM} from '../dist/fem-mesh.js';
import {hobartDemoProject,validateProject,clone} from '../dist/model.js';
import {applyRoomGeometry,setSpeakerMount} from '../dist/speaker-mounts.js';
import {captureComparison,restoreComparison} from '../dist/comparison.js';
import {ProjectHistory} from '../dist/project-history.js';
import {createGeometryEditor} from '../dist/geometry-editor.js';
const roof=(extra={})=>({length:5,width:4,height:2.5,ceiling:{type:'pitched',axis:'length',ridgeHeight:3.5,ridgeOffset:0,hipStart:0,hipEnd:0,...extra}}),near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`),catalogue=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url)));

test('gable volume, ceiling area and wall profiles include the interior ridge and work in either direction',()=>{
 const r=roof(),m=roomMetrics(r);near(m.volume,60);near(m.ceilingArea,20*Math.hypot(1,.5));near(m.wallArea,49);near(m.minHeight,2.5);near(m.maxHeight,3.5);near(ceilingHeight(r,0,2),3.5);assert.ok(needsNumericalModes(r));assert.equal(wallSurfaces(r)[0].vertices.length,5);
 const other=roof({axis:'width',ridgeOffset:.3});near(roomMetrics(other).volume,60);near(ceilingHeight(other,0,2.8),3.5);assert.ok(ceilingEdges(other).length>4);assertRoomGeometry(other);
});
test('independent hip ends preserve exact enclosed volume, including a full hip roof and a pyramid',()=>{
 for(const [a,b]of [[1.5,0],[0,1.5],[1.5,1.5],[2.5,2.5]]){const r=roof({hipStart:a,hipEnd:b}),m=roomMetrics(r);near(m.volume,50+4*(5/2-(a+b)/6));near(m.maxHeight,3.5);near(ceilingHeight(r,0,0),a?2.5:3.5);assertRoomGeometry(r);}
 const r=roof({ridgeOffset:.25,hipStart:1,hipEnd:1.5});assert.equal(ceilingPlanes(r).length,4);assert.ok(ceilingHeight(r,.25,.5)<3.5);near(closestRoomPoint(r,{x:.25,y:2,z:10}).z,3.5);assert.ok(pointInRoom(r,{x:.25,y:2,z:3.4}));assert.ok(!pointInRoom(r,{x:1.9,y:.1,z:3.4}));
});
test('ridge and hip lines constrain every floor triangle and the tetrahedral mesh has no internal cracks',()=>{
 const r=roof({ridgeOffset:.25,hipStart:1,hipEnd:1.5}),base=ceilingFloorMesh(r),planes=ceilingPlanes(r);assert.ok(base.triangles.length>2);
 for(const triangle of base.triangles)assert.ok(planes.some(s=>triangle.every(i=>Math.abs(ceilingHeight(r,...base.points[i])-(s.x*base.points[i][0]+s.y*base.points[i][1]+s.d))<1e-7)));
 const mesh=buildFEMMesh(r,.7),matrix=assembleFEM(mesh);near(matrix.volume,roomMetrics(r).volume);const faces=new Map();
 for(let t=0;t<mesh.tetra.length;t+=4){const ids=Array.from(mesh.tetra.slice(t,t+4));for(let omit=0;omit<4;omit++){const face=ids.filter((_,i)=>i!==omit).sort((a,b)=>a-b),key=face.join(',');if(!faces.has(key))faces.set(key,{ids:face,count:0});faces.get(key).count++;}}
 const walls=wallSurfaces(r);for(const face of faces.values()){assert.ok(face.count<=2);if(face.count===2)continue;const points=face.ids.map(i=>({x:mesh.nodes[i*3],y:mesh.nodes[i*3+1],z:mesh.nodes[i*3+2]}));assert.ok(points.every(p=>Math.abs(p.z)<1e-7)||points.every(p=>Math.abs(p.z-ceilingHeight(r,p.x,p.y))<1e-7)||walls.some(w=>points.every(p=>pointOnSegment(p,w.a,w.b,1e-7))),'A boundary face must belong to a real floor, roof or wall.');}
});
test('pitched surfaces clip to concave outlines and reflection bounces lie on the true ceiling',()=>{
 const r=roof({hipStart:1,hipEnd:1});r.outline=[[-2,0],[2,0],[2,3],[0,3],[0,5],[-2,5]].map(([x,y],i)=>({x,y,id:'v'+i,wallId:'w'+i,name:'Wall '+i}));const m=roomMetrics(r);near(assembleFEM(buildFEMMesh(r,.8)).volume,m.volume);assert.ok(ceilingFacets(r).every(f=>f.vertices.every(p=>pointInRoom(r,{x:p[0],y:p[1],z:p[2]}))));
 const paths=surfaceReflections({x:-1,y:1,z:1.2},{x:-1,y:2.3,z:1.2},r),roofPaths=paths.filter(p=>p.surfaceId.startsWith('ceiling-'));assert.ok(roofPaths.length);for(const p of roofPaths)near(p.bounce[2],ceilingHeight(r,p.bounce[0],p.bounce[1]));assert.equal(roomSurfaces(r).filter(s=>s.id.startsWith('ceiling-')).length,4);
});
test('roof edits, paired wall attachments, JSON, A/B and Undo share the same ceiling definition',()=>{
 const p=hobartDemoProject(catalogue),before=clone(p),history=new ProjectHistory();applyRoomGeometry(p,roof({hipStart:1,hipEnd:1}));p.listener=closestRoomPoint(p.room,p.listener);const g=p.speakers.find(g=>g.id==='LR');setSpeakerMount(p,g,'L',{type:'flush',wallId:'wall-front',offset:2,z:3.4,standOff:0});near(g.mounts.L.z,2.5);history.record({project:before},{project:p});validateProject(JSON.parse(JSON.stringify(p)));p.compareAB.A=captureComparison(p,'Hip roof');assert.deepEqual(restoreComparison(p,'A').room.ceiling,p.room.ceiling);assert.deepEqual(history.undo({project:p}).project.room,before.room);
 const invalid=roof({hipStart:4,hipEnd:3});assert.throws(()=>assertRoomGeometry(invalid),/hip setbacks/);assert.throws(()=>assertRoomGeometry(roof({ridgeHeight:2})),/ridge/);assert.throws(()=>assertRoomGeometry(roof({ridgeOffset:2})),/offset/);
});
test('ceiling editor presets create gables/hips and ridge endpoints support keyboard movement with Undo',()=>{
 const p=hobartDemoProject(catalogue),editor=createGeometryEditor({project:()=>p,render(){},mutate:fn=>fn(),toast:message=>assert.fail(message)});editor.click({}, {dataset:{geometrySection:'ceiling'}});editor.click({}, {dataset:{geometryAction:'gable'}});assert.equal(p.room.ceiling.type,'pitched');assert.equal(p.room.ceiling.hipStart,0);assert.match(editor.view(),/Ridge direction/);editor.click({}, {dataset:{geometryAction:'hip'}});assert.ok(p.room.ceiling.hipStart>0&&p.room.ceiling.hipEnd>0);
 const before=p.room.ceiling.hipStart,saved=globalThis.document;try{globalThis.document={querySelector:()=>null};editor.key({key:'ArrowDown',preventDefault(){},target:{hasAttribute(){return false;},closest:()=>({dataset:{ceilingRidge:'start'}})}});near(p.room.ceiling.hipStart,before+.1);}finally{if(saved===undefined)delete globalThis.document;else globalThis.document=saved;}
});
