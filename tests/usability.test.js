import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaultProject,hobartDemoProject,expandSpeakers,positionSpeaker,geometry,validateProject,clone} from '../dist/model.js';
import {configureWorkbookGeometry} from '../dist/workbook-geometry.js';
import {ROOM_PRESETS,createRoomPreset} from '../dist/presets.js';
import {RoomScene3D,defaultCamera,fitCamera} from '../dist/scene3d.js';
import {speakerGuidance,speakerGuidanceNote,guidanceProfile} from '../dist/dolby-guidance.js';
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url))),cat=read('../dist/data/catalogue.json'),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`),project=()=>defaultProject(cat);
configureWorkbookGeometry(read('../dist/data/workbook-geometry.json'));
test('all 18 example rooms validate, have unique identities and contain their expected channels inside the room',()=>{
 assert.equal(ROOM_PRESETS.length,18);assert.equal(new Set(ROOM_PRESETS.map(d=>d.id)).size,18);
 for(const d of ROOM_PRESETS){const p=createRoomPreset(cat,d.id);validateProject(p);const expected=p.layout.split('.').map(Number).reduce((a,b)=>a+b,0),speakers=expandSpeakers(p);assert.equal(speakers.filter(s=>s.groupId!=='BM').length,expected,d.id);assert.equal(new Set(speakers.map(s=>s.id)).size,speakers.length);
  for(const s of speakers)assert.ok(Math.abs(s.x)<=p.room.width/2&&s.y>=0&&s.y<=p.room.length&&s.z>=0&&s.z<=p.room.height,`${d.id} ${s.id}`);
  if(d.room){assert.ok(speakers.every(s=>s.modelId===null));assert.equal(p.advanced.dolbyProfile,'home');assert.equal(p.advanced.placementMethod,'circle');}
 }
});
test('stereo examples have exactly 2.0, 2.1 or 2.2 channels without overheads or old measurements',()=>{
 const a=createRoomPreset(cat,'stereo'),b=createRoomPreset(cat,'stereo-sub'),c=createRoomPreset(cat,'stereo-dual-sub');assert.deepEqual(expandSpeakers(a).map(s=>s.id),['L','R']);assert.deepEqual(expandSpeakers(b).map(s=>s.id),['L','R','LFE']);assert.deepEqual(expandSpeakers(c).map(s=>s.id),['L','R','LFE1','LFE2']);assert.equal(c.cluster,false);assert.equal(c.layout,'2.2');const subs=expandSpeakers(c).filter(s=>s.groupId==='LFE');near(subs[0].x,-subs[1].x);assert.deepEqual(a.measurements,[]);assert.deepEqual(b.measuredDelays,{});assert.deepEqual(validateProject(clone(c)),c);a.room.width=7;assert.notEqual(createRoomPreset(cat,'stereo').room.width,7);assert.throws(()=>createRoomPreset(cat,'missing'));
});
test('dual-sub Atmos preset has four overheads and separate mirrored subwoofers',()=>{const p=createRoomPreset(cat,'atmos-724'),s=expandSpeakers(p),subs=s.filter(s=>s.groupId==='LFE');assert.equal(s.length,13);assert.equal(s.filter(s=>/^LT/.test(s.groupId)).length,4);assert.equal(subs.length,2);near(subs[0].x,-subs[1].x);assert.equal(p.cluster,false);});
test('all linked pairs relabel continuously on room-centre crossings and retain side at exactly zero',()=>{
 for(const labels of [['L','R'],['Ltf','Rtf'],['Ls1','Rs1'],['Lrh','Rrh'],['BM1','BM2'],['LFE1','LFE2']]){const g={id:labels[0].startsWith('LFE')?'LFE':'pair',labels,x:-1,y:2,z:1,mirrorPair:true};let id=labels[1];id=positionSpeaker(g,id,[-.8,2.1,1.3]);assert.equal(id,labels[0]);near(g.x,-.8);id=positionSpeaker(g,id,[0,2.1,1.3]);assert.equal(id,labels[0]);id=positionSpeaker(g,id,[1.2,2.1,1.3]);assert.equal(id,labels[1]);near(g.x,-1.2);}
});
test('single channels and shared LFE groups preserve their identities when crossing',()=>{for(const g of [{id:'C',labels:['C'],x:0,y:1,z:1},{id:'LFE',labels:['LFE1','LFE2'],x:1,y:1,z:.3}]){assert.equal(positionSpeaker(g,g.labels[0],[-1,2,1]),g.labels[0]);near(g.x,-1);}});
function scene(){const p=project(),s=Object.create(RoomScene3D.prototype);Object.assign(s,{project:clone(p),speakers:expandSpeakers(p),selected:'R',camera:{...fitCamera(defaultCamera(p.room),p.room,900,550),mode:'move',labels:false},pointers:new Map(),width:900,height:550,canvas:{style:{},focus(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0};}},draw(){}});return s;}
function eventAt(s,point){const p=s.projectPoint(point);return {pointerId:1,clientX:p.x,clientY:p.y,button:0,shiftKey:false,preventDefault(){}};}
test('3D dragging R across centre becomes L immediately, commits L and keeps the grabbed cabinet under pointer',()=>{
 const s=scene(),right=s.speakers.find(s=>s.id==='R'),e=eventAt(s,[right.x,right.y,right.z]),before=clone(s.project),next=[-.8,right.y+.2,right.z];let result;s.onMove=(id,pos)=>result={id,pos};s.down(e);assert.equal(s.drag.hit.id,'R');s.move(eventAt(s,next));assert.equal(s.selected,'L');const left=s.speakers.find(s=>s.id==='L');near(left.x,next[0]);near(left.y,next[1]);near(s.speakers.find(s=>s.id==='R').x,.8);assert.deepEqual(s.project,before);s.up(e);assert.equal(result.id,'L');result.pos.forEach((v,i)=>near(v,next[i]));
});
test('dragging back across centre restores R without jumping; cancelling restores preview and selection',()=>{
 const s=scene(),before=clone(s.speakers),r=s.speakers.find(s=>s.id==='R'),e=eventAt(s,[r.x,r.y,r.z]);s.down(e);s.move(eventAt(s,[-.7,r.y,r.z]));assert.equal(s.selected,'L');s.move(eventAt(s,[1.3,r.y,r.z]));assert.equal(s.selected,'R');near(s.speakers.find(s=>s.id==='R').x,1.3);s.move(eventAt(s,[-.7,r.y,r.z]));s.cancel(e);assert.deepEqual(s.speakers,before);assert.equal(s.selected,'R');
});
test('signed azimuth is listener-relative in all quadrants and undefined on the vertical axis',()=>{
 const p=project();p.listener={x:.4,y:3,z:1.2};for(const [x,y,a]of [[.4,2,0],[1.4,3,90],[-.6,3,-90],[1.4,4,135],[-.6,4,-135]])near(geometry({x,y,z:1.2},p).signedAzimuth,a);const above=geometry({x:.4,y:3,z:2.4},p);assert.equal(above.azimuthDefined,false);assert.equal(above.signedAzimuth,null);
});
function at(id,groupId,angle,p){return {id,groupId,x:p.listener.x-2*Math.sin(angle*Math.PI/180),y:p.listener.y-2*Math.cos(angle*Math.PI/180),z:p.listener.z};}
test('professional and home front/rear ranges differ and use signed side-aware actual positions',()=>{
 const p=project();p.advanced.dolbyProfile='studio';let v=speakerGuidance(at('L','LR',40,p),p);assert.deepEqual(v.range,[20,45]);assert.equal(v.status,'Within range');near(v.actual,-40);p.advanced.dolbyProfile='home';v=speakerGuidance(at('L','LR',40,p),p);assert.deepEqual(v.range,[22,30]);assert.equal(v.status,'Outside range');p.advanced.dolbyProfile='studio';assert.deepEqual(speakerGuidance(at('Lrs','LRS',155,p),p).range,[120,160]);p.advanced.dolbyProfile='home';assert.equal(speakerGuidance(at('Lrs','LRS',155,p),p).status,'Outside range');
});
test('5.x single surrounds and 7.x side surrounds receive different guidance',()=>{
 const p=createRoomPreset(cat,'atmos-514');assert.deepEqual(speakerGuidance(expandSpeakers(p).find(s=>s.id==='Ls'),p).range,[110,120]);p.advanced.dolbyProfile='studio';assert.deepEqual(speakerGuidance(expandSpeakers(p).find(s=>s.id==='Ls'),p).range,[90,120]);const q=createRoomPreset(cat,'atmos-714');assert.deepEqual(speakerGuidance(expandSpeakers(q).find(s=>s.id==='Ls'),q).range,[90,110]);
});
test('wide notes expose current Dolby source discrepancy instead of inventing one hard limit',()=>{
 const p=project();p.advanced.dolbyProfile='studio';const v=speakerGuidance(at('Lw','LW',52,p),p);assert.equal(v.status,'Review source difference');assert.match(v.reference,/15–20/);assert.match(v.notes.join(' '),/15–25/);
});
test('overhead notes distinguish projected plane elevations from true 3D elevation and horizontal azimuth',()=>{
 const p=project(),s={id:'Ltf',groupId:'LTF',x:-1.2,y:p.listener.y-1.2,z:p.listener.z+1.2},g=geometry(s,p),v=speakerGuidance(s,p);near(g.elevation,35.264389682754654);near(g.longitudinal,45);near(g.lateral,45);assert.equal(v.range,null);assert.match(v.reference,/no fixed azimuth/);assert.match(v.notes.join(' '),/30–55/);assert.match(v.notes.join(' '),/45–55/);
});
test('subwoofers get placement advice rather than an invented Dolby azimuth range',()=>{const p=hobartDemoProject(cat),s=expandSpeakers(p).find(s=>s.id==='LFE'),v=speakerGuidance(s,p);assert.equal(v.range,null);assert.match(v.reference,/No fixed/);assert.match(speakerGuidanceNote(s,p),/Dolby source guidance/);});
test('reference profile persists through project validation and rejects unknown values',()=>{const p=project();p.advanced.dolbyProfile='home';assert.equal(guidanceProfile(validateProject(clone(p))),'home');p.advanced.dolbyProfile='invented';assert.throws(()=>validateProject(p),/Dolby reference/);});
test('home top-middle notes distinguish two-overhead and six-overhead side-view ranges',()=>{for(const [id,range]of [['atmos-712','65–100'],['atmos-716','70–110']]){const p=createRoomPreset(cat,id),s=expandSpeakers(p).find(s=>s.id==='Ltm'),v=speakerGuidance(s,p);assert.equal(v.range,null);assert.match(v.notes.join(' '),new RegExp(range));assert.match(v.source,/overhead-speaker-placement/);}});
test('professional rear-array guidance distinguishes two and three speakers per side',()=>{const p=project();p.speakers.push({id:'LRS2',labels:['Lrs2','Rrs2'],enabled:true,x:-1,y:5,z:1.2});let s=expandSpeakers(p).find(s=>s.id==='Lrs2');assert.deepEqual(speakerGuidance(s,p).range,[135,160]);p.speakers.push({id:'LRS1',labels:['Lrs1','Rrs1'],enabled:true,x:-1,y:4.5,z:1.2});s=expandSpeakers(p).find(s=>s.id==='Lrs2');assert.deepEqual(speakerGuidance(s,p).range,[150,160]);assert.deepEqual(speakerGuidance(expandSpeakers(p).find(s=>s.id==='Lrs1'),p).range,[135,145]);});
