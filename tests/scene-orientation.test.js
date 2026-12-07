import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultProject,hobartDemoProject,linkedPair,validateProject,relayout,expandSpeakers,analyze,LAYOUTS,clone} from '../dist/model.js';
import {CAMERA_VIEWS,defaultCamera,cameraBasis,fitCamera,projectPoint,screenRay,intersectPlane,layoutSpeakerLabels,RoomScene3D} from '../dist/scene3d.js';
import {configureWorkbookGeometry,workbookPositions} from '../dist/workbook-geometry.js';
import {projectFromWorkbookSheets} from '../dist/workbook-import.js';
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url))),catalogue=read('../dist/data/catalogue.json'),data=read('../dist/data/workbook-geometry.json');
const project=()=>defaultProject(catalogue),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const camera=(p,name,w=900,h=550)=>fitCamera({...defaultCamera(p.room),...CAMERA_VIEWS[name],view:name},p.room,w,h);
configureWorkbookGeometry(data);
const extras=[['LFH',['Lfh','Rfh'],.4,2.4],['LRH',['Lrh','Rrh'],7,2.4],['LS1',['Ls1','Rs1'],2.7,1.2],['LS2',['Ls2','Rs2'],4,1.2],['LRS1',['Lrs1','Rrs1'],6,1.2],['LRS2',['Lrs2','Rrs2'],7,1.2],['BM',['BM1','BM2'],.5,.3]];
function withExtras(p){for(const [id,labels,y,z]of extras)p.speakers.push({id,labels,name:id,enabled:true,x:-2,y,z,modelId:null,ampId:null,gain:0,latency:0});return p;}
function pairs(p){const s=expandSpeakers(p);for(const g of p.speakers.filter(g=>g.enabled&&g.id!=='LFE'&&g.labels.length===2)){const l=s.find(s=>s.id===g.labels[0]),r=s.find(s=>s.id===g.labels[1]);assert.ok(l.x<0&&r.x>0,g.id);near(l.x,-r.x);near(l.y,r.y);near(l.z,r.z);}}
test('default is an elevated rear-wall camera looking toward front, with listener-left at screen-left',()=>{
 const p=project(),c=defaultCamera(p.room),eye=cameraBasis(c).eye;assert.equal(c.view,'rear');assert.equal(c.yaw,180);assert.ok(c.pitch>=30&&eye[1]>p.room.length);
 assert.ok(projectPoint([-1,1,1.2],c,900,550).x<projectPoint([1,1,1.2],c,900,550).x);
});
test('top projection agrees with 2D plan on both axes, independently of inverse picking',()=>{
 const p=project(),c=camera(p,'top'),at=v=>projectPoint(v,c,900,550);
 assert.ok(at([-1,3,1]).x<at([1,3,1]).x);assert.ok(at([0,0,1]).y<at([0,p.room.length,1]).y);
});
test('front and side are elevated views FROM named walls with physically correct apparent sides',()=>{
 const p=project(),f=camera(p,'front'),s=camera(p,'side');assert.ok(f.pitch>=30&&s.pitch>=30);
 assert.ok(cameraBasis(f).eye[1]<0&&cameraBasis(s).eye[0]<-p.room.width/2);
 assert.ok(projectPoint([-1,1,1.2],f,900,550).x>projectPoint([1,1,1.2],f,900,550).x,'front view faces the listener');
 assert.ok(projectPoint([0,0,1],s,900,550).x<projectPoint([0,p.room.length,1],s,900,550).x,'side agrees with 2D side view');
});
test('projection and picking remain inverses for every preset and arbitrary orbits',()=>{
 const p=project(),point=[-.8,4,1.7];for(const v of [...Object.values(CAMERA_VIEWS),...[-170,-70,25,120].map(yaw=>({yaw,pitch:49}))]){
  const c=fitCamera({...defaultCamera(p.room),...v},p.room,900,550),s=projectPoint(point,c,900,550),hit=intersectPlane(screenRay(s.x,s.y,c,900,550),point,[0,0,1]);point.forEach((v,i)=>near(v,hit[i]));
 }
});
test('all generated channel pairs, optional heights and numbered bass-management pairs keep IDs and coordinates',()=>{for(const layout of LAYOUTS){const p=project();p.layout=layout;relayout(p);withExtras(p);pairs(p);}});
test('source automatic placement preserves all pair IDs in metric and imperial layouts',()=>{
 for(const layout of ['5.1.4','7.1.4','7.1.6','9.1.4','9.1.6'])for(const units of ['metric','imperial']){const p=project();p.layout=layout;p.units=units;relayout(p);withExtras(p);for(const pos of workbookPositions(p).positions)Object.assign(p.speakers.find(g=>g.id===pos.id),pos);pairs(p);}
});
test('all imported source groups convert left-positive workbook X once, preserving right IDs',()=>{
 for(const units of ['Metric','Imperial']){const factor=units==='Imperial'?3.28083989501312:1,dc={B8:units,B12:'9.1.6',G8:8*factor,H8:5.625*factor,I8:2.7*factor};
  for(const [id,row]of Object.entries(data.rows)){dc['F'+row]=true;dc['G'+row]=(id==='C'?0:1)*factor;dc['H'+row]=2*factor;dc['I'+row]=1.2*factor;}
  const p=projectFromWorkbookSheets({'Design Creation':dc},catalogue);pairs(p);assert.ok(p.speakers.some(g=>g.id==='LFH'));assert.ok(p.speakers.some(g=>g.id==='BM'));
 }
});
test('every displayed label selects its OWN speaker across layouts, views and narrow/wide canvases',()=>{
 for(const layout of ['5.1.4','7.1.4','7.1.6','9.1.4','9.1.6'])for(const [w,h]of [[300,490],[900,550]])for(const name of Object.keys(CAMERA_VIEWS)){
  const p=project();p.layout=layout;relayout(p);const speakers=expandSpeakers(p),c=camera(p,name,w,h),scene=Object.create(RoomScene3D.prototype);Object.assign(scene,{speakers,camera:c,width:w,height:h,selected:'L'});
  const labels=scene.labelPositions();assert.equal(labels.length,speakers.length,`${layout} ${name}`);
  for(const label of labels){assert.equal(scene.pick(label.x,label.y)?.id,label.id,`${layout} ${name} ${label.id}`);const s=speakers.find(s=>s.id===label.id),anchor=projectPoint([s.x,s.y,s.z],c,w,h);near(label.anchor.x,anchor.x);near(label.anchor.y,anchor.y);
   for(const other of labels.filter(q=>q!==label))assert.ok(label.box.right<=other.box.left||label.box.left>=other.box.right||label.box.bottom<=other.box.top||label.box.top>=other.box.bottom,`${layout} ${name}: ${label.id} overlaps ${other.id}`);
  }
 }
});
test('coincident LFE channels retain distinct clickable labels and one shared acoustic centre',()=>{
 const p=withExtras(project());p.speakers.find(g=>g.id==='LFE').labels=['LFE1','LFE2','LFE3'];const s=expandSpeakers(p),c=camera(p,'rear'),labels=layoutSpeakerLabels(s,c,900,550,'L');assert.equal(labels.length,s.length);
 const lfe=labels.filter(l=>l.id.startsWith('LFE'));assert.equal(lfe.length,3);lfe.forEach(l=>{near(l.anchor.x,lfe[0].anchor.x);near(l.anchor.y,lfe[0].anchor.y);});assert.equal(new Set(lfe.map(l=>`${l.x},${l.y}`)).size,3);
});
test('all optional channel labels remain distinct and clickable in every preset, including narrow canvases',()=>{
 const p=project();p.layout='9.1.6';relayout(p);withExtras(p);p.speakers.find(g=>g.id==='LFE').labels=['LFE1','LFE2','LFE3'];const speakers=expandSpeakers(p);
 for(const [w,h]of [[300,490],[900,550]])for(const name of Object.keys(CAMERA_VIEWS)){const scene=Object.create(RoomScene3D.prototype);Object.assign(scene,{speakers,camera:camera(p,name,w,h),width:w,height:h,selected:'Lrh'});const labels=scene.labelPositions();assert.equal(labels.length,speakers.length);
  for(const label of labels)assert.equal(scene.pick(label.x,label.y)?.id,label.id,`${name} ${w} ${label.id}`);
 }
});
test('right-channel XY drag commits right ID, mirrors left and moves with the pointer in rear view',()=>{
 const p=project(),scene=Object.create(RoomScene3D.prototype);Object.assign(scene,{project:clone(p),speakers:expandSpeakers(p),camera:{...camera(p,'rear'),mode:'move'},pointers:new Map(),width:900,height:550,canvas:{style:{},focus(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0};}},draw(){}});
 const s=scene.speakers.find(s=>s.id==='R'),beforeX=s.x,start=scene.projectPoint([s.x,s.y,s.z]),e={pointerId:1,clientX:start.x,clientY:start.y,button:0,shiftKey:false,preventDefault(){}};let result;scene.onMove=(id,pos)=>result={id,pos};scene.down(e);scene.move({...e,clientX:e.clientX+25,clientY:e.clientY-15});
 const r=scene.speakers.find(s=>s.id==='R'),l=scene.speakers.find(s=>s.id==='L');near(r.x,-l.x);near(r.y,l.y);assert.ok(r.x>beforeX);scene.up(e);assert.equal(result.id,'R');near(result.pos[0],r.x);
});
test('preset reset uses Rear and arrow orbit clears the named preset without changing speakers',()=>{
 const p=project(),scene=Object.create(RoomScene3D.prototype);Object.assign(scene,{project:p,camera:defaultCamera(p.room),speakers:expandSpeakers(p),width:900,height:550,draw(){}});const before=clone(scene.speakers);
 scene.preset('front');near(scene.camera.pitch,32);scene.preset('rear');near(scene.camera.yaw,180);assert.equal(scene.camera.view,'rear');scene.key({key:'ArrowRight',preventDefault(){}});assert.equal(scene.camera.view,'custom');assert.deepEqual(scene.speakers,before);
});
test('dragging a displaced label retains its grab offset instead of jumping to the label centre',()=>{
 const p=project(),scene=Object.create(RoomScene3D.prototype);Object.assign(scene,{project:clone(p),speakers:expandSpeakers(p),camera:{...camera(p,'rear'),mode:'move'},pointers:new Map(),width:900,height:550,canvas:{style:{},focus(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0};}},draw(){}});
 const label=scene.labelPositions().find(l=>l.id==='R'),before=clone(scene.speakers.find(s=>s.id==='R')),at=scene.projectPoint([before.x,before.y,before.z]),e={pointerId:1,clientX:label.x,clientY:label.y,button:0,shiftKey:false,preventDefault(){}};
 scene.down(e);assert.equal(scene.drag.hit.id,'R');scene.move({...e,clientX:e.clientX+4});const r=scene.speakers.find(s=>s.id==='R'),end=scene.projectPoint([r.x,r.y,r.z]);assert.ok(Math.abs(end.x-at.x-4)<1);near(end.y,at.y);near(r.y,before.y);near(r.z,before.z);
});
test('a manually crossed pair is flagged without silently swapping channel identities or saved positions',()=>{
 const p=project(),g=p.speakers.find(g=>g.id==='LR');g.x=.5;const before=clone(p),a=analyze(p,catalogue);assert.ok(a.warnings.some(w=>w.key==='handedness-LR'));near(a.speakers.find(s=>s.id==='L').x,.5);near(a.speakers.find(s=>s.id==='R').x,-.5);assert.deepEqual(p,before);
});
test('Hobart demo is a 7.45 × 5.45 × 2.60 m 7.1.2 room with one sub and two overheads',()=>{
 const p=hobartDemoProject(catalogue),s=expandSpeakers(p),sub=s.filter(s=>s.groupId==='LFE'),overhead=s.filter(s=>s.groupId==='LTM');assert.equal(p.layout,'7.1.2');assert.equal(p.name,'Hobart music studio');assert.match(p.preset,/demo/);assert.equal(s.length,10);assert.equal(sub.length,1);assert.equal(overhead.length,2);assert.equal(s.filter(s=>!['LFE','LTM'].includes(s.groupId)).length,7);
 assert.deepEqual(p.room,{length:7.45,width:5.45,height:2.6});assert.deepEqual(p.advanced.trial,p.room);assert.deepEqual(p.advanced.roomOverride,{enabled:false,...p.room,frontOffset:0});assert.deepEqual(sub.map(s=>s.id),['LFE']);assert.equal(p.advanced.placementMethod,'circle');assert.ok(s.every(s=>s.modelId));assert.ok(s.every(s=>Math.abs(s.x)<=p.room.width/2&&s.y>=0&&s.y<=p.room.length&&s.z>=0&&s.z<=p.room.height));assert.ok(!linkedPair(p.speakers.find(g=>g.id==='LFE')));assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);
});
test('dragging a second mirrored subwoofer keeps its ID and mirrors the first subwoofer',()=>{
 const p=hobartDemoProject(catalogue);p.layout='7.2.2';relayout(p);const scene=Object.create(RoomScene3D.prototype);Object.assign(scene,{project:clone(p),speakers:expandSpeakers(p),camera:{...camera(p,'rear'),mode:'move'},pointers:new Map(),width:900,height:550,canvas:{style:{},focus(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0};}},draw(){}});
 const label=scene.labelPositions().find(l=>l.id==='LFE2'),e={pointerId:1,clientX:label.x,clientY:label.y,button:0,shiftKey:false,preventDefault(){}};let result;scene.onMove=(id,pos)=>result={id,pos};scene.down(e);scene.move({...e,clientX:e.clientX+12});const [l,r]=scene.speakers.filter(s=>s.groupId==='LFE');near(l.x,-r.x);assert.ok(l.x<0&&r.x>0);scene.up(e);assert.equal(result.id,'LFE2');
});
