import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {outline,enableOutline,signedArea,roomMetrics,roomBounds,ceilingHeight,geometryErrors,assertRoomGeometry,pointInRoom,closestRoomPoint,triangulateFloor,floorGridSegments,segmentInsideRoom,insertWallVertex,deleteWallVertex,setWallLengthAngle,surfaceReflections,mirrorPosition} from '../dist/room-geometry.js';
import {hobartDemoProject,validateProject,clone,geometry,expandSpeakers,positionSpeaker,relayout,analyze} from '../dist/model.js';
import {applyRoomGeometry,setSpeakerMount,updateMountPositions,pairedMountChange} from '../dist/speaker-mounts.js';
import {captureComparison,restoreComparison} from '../dist/comparison.js';
import {ProjectHistory} from '../dist/project-history.js';
import {createGeometryEditor,changeMount} from '../dist/geometry-editor.js';
const catalogue=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url)));
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`);
const box=()=>({length:5,width:4,height:2.6});
const lShape=()=>({...box(),outline:[[-2,0],[2,0],[2,3],[0,3],[0,5],[-2,5]].map(([x,y],i)=>({x,y,id:'v'+i,wallId:'wall'+i,name:'Wall '+(i+1)}))});
test('polygon area, centroid, surface area and volume preserve rectangular rooms exactly',()=>{
 const r=box(),m=roomMetrics(r);near(m.area,20);near(m.volume,52);near(m.centroid.x,0);near(m.centroid.y,2.5);near(m.wallArea,18*2.6);near(m.ceilingArea,20);assert.equal(outline(r).length,4);assertRoomGeometry(r);
});
test('independent ceiling slopes define one plane and integrate actual polygon volume',()=>{
 const r={...box(),ceiling:{riseX:.4,riseY:.8}},m=roomMetrics(r);near(ceilingHeight(r,-2,0),2.4);near(ceilingHeight(r,2,5),3.6);near(m.volume,60);near(m.minHeight,2.4);near(m.maxHeight,3.6);
 const l=lShape();l.ceiling={riseX:-.3,riseY:.7};const lm=roomMetrics(l);near(lm.area,16);assert.ok(lm.volume<20*3.3);assert.ok(pointInRoom(l,{x:-1,y:4,z:2.8}));assert.ok(!pointInRoom(l,{x:1,y:4,z:1}));assert.ok(!pointInRoom(l,{x:-1,y:4,z:4}));
});
test('geometry rejects crossed/touching outlines, duplicate IDs, backtracking and roof-floor collision',()=>{
 const r=box();enableOutline(r);const crossed=clone(r);[crossed.outline[1],crossed.outline[2]]=[crossed.outline[2],crossed.outline[1]];assert.throws(()=>assertRoomGeometry(crossed),/cross/);
 const duplicate=clone(r);duplicate.outline[1].id=duplicate.outline[0].id;assert.throws(()=>assertRoomGeometry(duplicate),/unique/);
 assert.throws(()=>assertRoomGeometry({...r,ceiling:{riseX:8,riseY:0}}),/ceiling/);
 const bad=clone(r);bad.outline[1].x=NaN;assert.ok(geometryErrors(bad).length);bad.outline[1].x=2;bad.outline[1].wallId='<script>';assert.ok(geometryErrors(bad).length);
});
test('nearest-point constraints and clipped grids respect concave walls and local ceiling',()=>{
 const r=lShape();r.ceiling={riseX:.3,riseY:.5};const p=closestRoomPoint(r,{x:1,y:4,z:10});assert.ok(pointInRoom(r,p));near(p.z,ceilingHeight(r,p.x,p.y));
 for(const [a,b]of floorGridSegments(r,.5)){assert.ok(pointInRoom(r,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,z:0}));}
 assert.ok(!segmentInsideRoom(r,[-1,4,1],[1,2.8,1]));assert.ok(segmentInsideRoom(r,[-1,4,1],[-1,1,1]));
});
test('ear clipping covers concave plans for either winding and tolerates collinear wall handles',()=>{
 const r=lShape();for(const reverse of [false,true]){const next=clone(r);if(reverse)next.outline.reverse();const {points,triangles}=triangulateFloor(next);near(triangles.reduce((sum,t)=>sum+Math.abs(signedArea(t.map(i=>({x:points[i][0],y:points[i][1]})))),0),16);}
 const rect=box();enableOutline(rect);insertWallVertex(rect,'wall-front');assert.equal(triangulateFloor(rect).triangles.length,2);
});
test('wall insert, length/bearing and vertex deletion keep connections and stable surface IDs',()=>{
 const r=box();enableOutline(r);const id=r.outline[0].wallId,v=insertWallVertex(r,id);assert.equal(r.outline[0].wallId,id);assert.equal(r.outline.length,5);near(v.x,0);near(v.y,0);setWallLengthAngle(r,id,1,0);near(r.outline[1].x,-1);deleteWallVertex(r,v.id);assert.equal(r.outline.length,4);assertRoomGeometry(r);
});
test('sloped ceiling image paths actually bounce on finite surfaces and stay inside',()=>{
 const r=lShape();r.ceiling={riseX:.4,riseY:.8};const s={x:-1,y:1,z:1.2},listener={x:-1,y:3.5,z:1.2},paths=surfaceReflections(s,listener,r);
 assert.ok(paths.some(p=>p.surfaceId==='ceiling'));assert.ok(paths.some(p=>p.surfaceId==='floor'));
 assert.ok(!paths.some(p=>p.surfaceId==='wall3'),'The x=0 notch wall does not extend into the lower rectangular part of the room.');
 for(const p of paths){assert.ok(pointInRoom(r,{x:p.bounce[0],y:p.bounce[1],z:p.bounce[2]},1e-6));assert.ok(segmentInsideRoom(r,[s.x,s.y,s.z],p.bounce));near(p.path,p.direct+p.delta);near(p.delay,p.delta/343*1000);}
 const roof=paths.find(p=>p.surfaceId==='ceiling');near(roof.bounce[2],ceilingHeight(r,roof.bounce[0],roof.bounce[1]));
});
test('flush channels follow stable walls, stay independent, and omit only their own wall reflection',()=>{
 const p=hobartDemoProject(catalogue),g=p.speakers.find(g=>g.id==='LR');setSpeakerMount(p,g,'L',{type:'flush',wallId:'wall-front',offset:1,z:1.2,standOff:0});let s=expandSpeakers(p).find(s=>s.id==='L');near(s.y,0);assert.ok(g.independentPositions.R);assert.equal(s.mount.type,'flush');
 const paths=surfaceReflections(s,p.listener,p.room);assert.ok(!paths.some(r=>r.surfaceId==='wall-front'));assert.ok(paths.some(r=>r.surfaceId==='wall-rear'));assert.ok(paths.some(r=>r.surfaceId==='floor'));
 const next=clone(p.room);enableOutline(next);next.outline[0].y=.2;next.outline[1].y=.2;applyRoomGeometry(p,next);s=expandSpeakers(p).find(s=>s.id==='L');near(s.y,.2);
 const bad=clone(p.room);deleteWallVertex(bad,bad.outline[0].id);assert.throws(()=>applyRoomGeometry(p,bad),/Detach/);
 positionSpeaker(g,'L',[-1,1,1.2]);assert.equal(g.mounts.L,undefined);validateProject(p);
});
test('front direction controls azimuth and linked-pair reflection without rotating the room mesh',()=>{
 const p=hobartDemoProject(catalogue);p.room.frame={yaw:30,x:0,y:0};p.listener={x:0,y:3,z:1.2};const a=30*Math.PI/180,front={x:Math.sin(a),y:3-Math.cos(a),z:1.2};near(geometry(front,p).azimuth,0);
 const g=p.speakers.find(g=>g.id==='LR');g.mirrorFrame=p.room.frame;const r=mirrorPosition({x:-1,y:1,z:1.2},p.room.frame);near(mirrorPosition(r,p.room.frame).x,-1);near(mirrorPosition(r,p.room.frame).y,1);const id=positionSpeaker(g,'R',[r.x,r.y,r.z]);assert.equal(id,'R');near(g.x,-1);near(g.y,1);
});
test('splitting a mounted wall transfers second-half attachments without moving the channel',()=>{
 const p=hobartDemoProject(catalogue),g=p.speakers.find(g=>g.id==='LR');setSpeakerMount(p,g,'R',{type:'flush',wallId:'wall-front',offset:4,z:1.2,standOff:0});const before=expandSpeakers(p).find(s=>s.id==='R'),editor=createGeometryEditor({project:()=>p,render(){},mutate:fn=>fn(),toast:message=>assert.fail(message)});editor.click({}, {dataset:{geometryAction:'insert'}});const after=expandSpeakers(p).find(s=>s.id==='R');near(after.x,before.x);near(after.y,before.y);assert.notEqual(after.mount.wallId,'wall-front');near(after.mount.offset,4-5.45/2);validateProject(p);
});
test('sloped/irregular geometry and mounts survive project validation, A/B capture and Undo',()=>{
 const p=hobartDemoProject(catalogue),before=clone(p),history=new ProjectHistory();applyRoomGeometry(p,{...lShape(),ceiling:{riseX:.2,riseY:.7}});relayout(p);setSpeakerMount(p,p.speakers.find(g=>g.id==='LR'),'L',{type:'flush',wallId:'wall0',offset:1,z:1.2,standOff:0});history.record({project:before},{project:p});validateProject(JSON.parse(JSON.stringify(p)));p.compareAB.A=captureComparison(p,'Sloped room');const restored=validateProject(restoreComparison(p,'A'));assert.deepEqual(restored.room,p.room);assert.deepEqual(restored.speakers,p.speakers);assert.deepEqual(history.undo({project:p}).project.room,before.room);near(analyze(p,catalogue).volume,roomMetrics(p.room).volume);
 const invalid=clone(p);invalid.room.width=10;assert.throws(()=>validateProject(invalid),/extents/);
});
test('paired mounting offers the corresponding independent channel using its own wall position and height',()=>{
 const p=hobartDemoProject(catalogue),g=p.speakers.find(g=>g.id==='LR'),r=expandSpeakers(p).find(s=>s.id==='R');
 changeMount(p,g,'L','type','flush');const proposal=pairedMountChange(p,g,'L');assert.equal(proposal.targetId,'R');assert.equal(proposal.type,'flush');assert.equal(proposal.mount.wallId,'wall-front');near(proposal.mount.z,r.z);near(proposal.mount.offset,r.x+p.room.width/2);
 // Declining the offer is a no-op on the partner.
 near(g.independentPositions.R.x,r.x);near(g.independentPositions.R.y,r.y);assert.equal(g.mounts.R,undefined);
 setSpeakerMount(p,g,proposal.targetId,proposal.mount);const mounted=expandSpeakers(p).find(s=>s.id==='R');near(mounted.x,r.x);near(mounted.y,0);assert.equal(pairedMountChange(p,g,'L'),null);validateProject(p);
 changeMount(p,g,'R','type','free');const reverse=pairedMountChange(p,g,'R');assert.equal(reverse.targetId,'L');assert.equal(reverse.type,'free');const before=clone(g.independentPositions.L);setSpeakerMount(p,g,'L',reverse.mount);assert.deepEqual(g.independentPositions.L,before);assert.equal(g.mounts.L,undefined);validateProject(p);
});
test('paired surround attachments use their respective side walls and exclude unpaired channels and sub units',()=>{
 const p=hobartDemoProject(catalogue),g=p.speakers.find(g=>g.id==='LS');changeMount(p,g,'Ls','type','wall');const next=pairedMountChange(p,g,'Ls');assert.equal(next.targetId,'Rs');assert.notEqual(next.mount.wallId,g.mounts.Ls.wallId);setSpeakerMount(p,g,next.targetId,next.mount);assert.equal(g.mounts.Rs.type,'wall');
 assert.equal(pairedMountChange(p,{id:'LFE',labels:['LFE1','LFE2']},'LFE1'),null);assert.equal(pairedMountChange(p,{id:'BM',labels:['BM1','BM2']},'BM1'),null);assert.equal(pairedMountChange(p,p.speakers.find(g=>g.id==='C'),'C'),null);
});
test('paired mounting changes retain individual Undo states and survive JSON round-trip',()=>{
 const p=hobartDemoProject(catalogue),history=new ProjectHistory(),g=p.speakers.find(g=>g.id==='LR'),before=clone(p);changeMount(p,g,'L','type','flush');history.record({project:before},{project:p});const single=clone(p),next=pairedMountChange(p,g,'L');setSpeakerMount(p,g,next.targetId,next.mount);history.record({project:single},{project:p});const restored=validateProject(JSON.parse(JSON.stringify(p)));assert.equal(restored.speakers.find(g=>g.id==='LR').mounts.R.type,'flush');
 const undo=history.undo({project:p});assert.equal(undo.project.speakers.find(g=>g.id==='LR').mounts.L.type,'flush');assert.equal(undo.project.speakers.find(g=>g.id==='LR').mounts.R,undefined);assert.deepEqual(history.undo(undo).project.speakers,before.speakers);
});
