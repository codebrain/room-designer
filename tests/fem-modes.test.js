import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {solveRoomModes,symmetricEigen} from '../dist/fem-solver.js';
import {buildFEMMesh,assembleFEM,multiply,locateInMesh,interpolatedValue} from '../dist/fem-mesh.js';
import {storeNumericalResult,numericalResult,numericalKey,numericalPressure} from '../dist/numerical-results.js';
import {roomMetrics,pointInRoom,enableOutline} from '../dist/room-geometry.js';
import {modeSamples} from '../dist/mode-field.js';
import {hobartDemoProject,relayout,roomModes,clone,validateProject} from '../dist/model.js';
import {analyzeListeningArea,modalResponses} from '../dist/listening-area.js';
const reference=JSON.parse(readFileSync(new URL('./fixtures/fem-reference.json',import.meta.url))),catalogue=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url)));
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),results=new Map();
for(const fixture of reference.cases)test(`3D ${fixture.id} frequencies and mass-normalised pressures match independent SciPy assembly`,()=>{
 const progress=[],r=solveRoomModes(fixture.room,{...fixture.settings,speed:reference.speed,onProgress:p=>progress.push(p)});results.set(fixture.id,r);assert.ok(r.modes.length>=12);assert.ok(r.modes.every(m=>m.f>0&&m.residual<1e-5));
 assert.deepEqual([...new Set(progress.map(p=>p.stage))],['Meshing','Assembling 3D elements','Preparing linear solver','Solving rigid-room modes','Resolving mode frequencies','Checking mode shapes & residuals','Complete']);assert.ok(progress.every((p,i)=>p.fraction>=0&&p.fraction<=1&&(!i||p.fraction>=progress[i-1].fraction)));assert.equal(progress.at(-1).fraction,1);assert.equal(progress.at(-1).elements,r.statistics.elements);
 fixture.frequencies.forEach((f,i)=>near(r.modes[i].f,f,2e-5));near(r.statistics.volume,fixture.volume,1e-7);assert.equal(r.statistics.nodes,fixture.nodes);assert.equal(r.statistics.elements,fixture.elements);
 for(const probe of fixture.probes)probe.magnitudes.forEach((value,i)=>near(Math.abs(r.modes[i].values[probe.node]),value,2e-5));
 const matrix=assembleFEM(r.mesh);for(let i=0;i<3;i++){const Mv=multiply(matrix,matrix.mass,r.modes[i].values);near(dot(r.modes[i].values,Mv),1,1e-7);near(dot(r.constant,Mv),0,1e-7);for(let j=0;j<i;j++)near(dot(r.modes[j].values,Mv),0,1e-7);}
});
test('FEM rigid constant mode has zero stiffness and consistent mass integrates enclosure volume',()=>{
 const room={length:3,width:2,height:2.4,ceiling:{riseX:.3,riseY:.6}},mesh=buildFEMMesh(room,.65),matrix=assembleFEM(mesh),ones=new Float64Array(matrix.n).fill(1),K=multiply(matrix,matrix.stiffness,ones),M=multiply(matrix,matrix.mass,ones);assert.ok(K.every(v=>Math.abs(v)<1e-12));near(M.reduce((s,v)=>s+v,0),roomMetrics(room).volume,1e-8);assert.ok(matrix.diagonal.every(i=>matrix.mass[i]>0));
});
test('tetrahedral interpolation reproduces affine 3D fields and excludes air outside the actual roof',()=>{
 const room={length:3,width:2,height:2.4,ceiling:{riseX:.3,riseY:.6}},mesh=buildFEMMesh(room,.65),values=Float64Array.from({length:mesh.nodes.length/3},(_,i)=>2+.3*mesh.nodes[i*3]-.7*mesh.nodes[i*3+1]+1.1*mesh.nodes[i*3+2]);
 for(const point of [[-.8,.2,.3],[0,1.5,1.2],[.6,2.7,2.6]])near(interpolatedValue(values,locateInMesh(mesh,point)),2+.3*point[0]-.7*point[1]+1.1*point[2]);assert.equal(locateInMesh(mesh,[0,1,5]),null);
});
test('the 3D operators preserve translation/rotation and the expected physical scaling',()=>{
 const room={length:3,width:2,height:2.4,ceiling:{riseX:.3,riseY:.6}},mesh=buildFEMMesh(room,.65),matrix=assembleFEM(mesh),angle=.37,rotated={...mesh,nodes:Float64Array.from(mesh.nodes)},scaled={...mesh,nodes:Float64Array.from(mesh.nodes,v=>v*2),volume:mesh.volume*8};
 for(let i=0;i<rotated.nodes.length;i+=3){const x=mesh.nodes[i],y=mesh.nodes[i+1];rotated.nodes[i]=x*Math.cos(angle)-y*Math.sin(angle)+12;rotated.nodes[i+1]=x*Math.sin(angle)+y*Math.cos(angle)-7;rotated.nodes[i+2]+=3;}
 const a=assembleFEM(rotated),b=assembleFEM(scaled);matrix.stiffness.forEach((value,i)=>{near(a.stiffness[i],value,1e-10);near(b.stiffness[i],value*2,1e-10);near(a.mass[i],matrix.mass[i],1e-11);near(b.mass[i],matrix.mass[i]*8,1e-10);});
});
test('mesh refinement improves the first rectangular eigenfrequency and retains vertical modes',()=>{
 const room={length:5,width:4,height:2.6},coarse=solveRoomModes(room,{meshSize:.6,maxModes:8,upper:120}),fine=solveRoomModes(room,{meshSize:.4,maxModes:8,upper:120});
 const exact=[];for(let x=0;x<5;x++)for(let y=0;y<5;y++)for(let z=0;z<5;z++){const f=343/2*Math.hypot(x/5,y/4,z/2.6);if(f>0)exact.push(f);}exact.sort((a,b)=>a-b);
 assert.ok(Math.abs(fine.modes[0].f-exact[0])<Math.abs(coarse.modes[0].f-exact[0]));fine.modes.slice(0,8).forEach((m,i)=>assert.ok(Math.abs(m.f/exact[i]-1)<.021));near(fine.modes[3].f,343/(2*2.6),.7);
});
test('project geometry selects numerical modes, invalidates on shape/speed edits and reuses fields for source moves',()=>{
 const fixture=reference.cases.find(c=>c.id==='l-shaped-sloped'),r=results.get(fixture.id),room=clone(fixture.room),p=hobartDemoProject(catalogue);p.room=room;p.listener={x:-1,y:2.4,z:1.2};relayout(p);storeNumericalResult(room,343,r);assert.equal(roomModes(p).length,r.modes.length);const key=numericalKey(room,343);
 p.speakers[0].y+=.1;assert.equal(numericalKey(p.room,343),key);assert.equal(numericalResult(room,343),r);p.units='imperial';assert.equal(numericalKey(p.room,343),key);
 p.room.ceiling.riseY+=.1;assert.equal(roomModes(p).length,0);p.room.ceiling.riseY-=.1;p.speed=350;assert.equal(roomModes(p).length,0);p.speed=343;
});
test('numerical pressure volumes are clipped by concave walls and sloped ceiling',()=>{
 const fixture=reference.cases.find(c=>c.id==='l-shaped-sloped'),r=results.get(fixture.id),m=storeNumericalResult(fixture.room,343,r).modes[0];
 const samples=modeSamples(m,fixture.room);assert.ok(samples.length>500);assert.ok(samples.every(s=>pointInRoom(fixture.room,{x:s.point[0],y:s.point[1],z:s.point[2]})&&Math.abs(s.pressure)<=1.00001));assert.equal(numericalPressure(m,[1,4,1]),null);
});
test('numerical mode fields drive finite listening-area response with explicit truncation and reciprocity',()=>{
 const fixture=reference.cases.find(c=>c.id==='l-shaped-sloped'),r=storeNumericalResult(fixture.room,343,results.get(fixture.id)),p=hobartDemoProject(catalogue);p.room=clone(fixture.room);p.listener={x:-1,y:2.4,z:1.2};relayout(p);Object.assign(p.listeningArea,{width:.6,depth:.6,grid:3,frequency:50,sources:'mains'});const a=analyzeListeningArea(p);assert.ok(a.numerical);assert.equal(a.points.length,9);assert.ok(a.main.every(v=>Number.isFinite(v.spl)));assert.ok(a.maxFrequency<=r.coverage/1.5);assert.ok(a.summary.every(v=>v.max>=v.mean&&v.mean>=v.min));
 const modes=[{f:0,type:'numerical',mesh:r.mesh,values:r.constant},...r.modes],source={x:-1,y:1,z:1.2},receiver={x:-1,y:2.4,z:1.2},options={room:p.room,c:343,modes,frequencies:[30,50,80],decay:.3},one=modalResponses({...options,sources:[source],points:[receiver]}),two=modalResponses({...options,sources:[receiver],points:[source]});one[0].forEach((v,i)=>near(v.spl,two[0][i].spl,1e-9));
 p.room.ceiling.riseX+=.1;assert.throws(()=>analyzeListeningArea(p),/Calculate the numerical/);
});
test('symmetric projected eigensolver preserves repeated eigenvalues and cancellation interrupts a solve',()=>{
 assert.deepEqual(symmetricEigen([[2,0,0],[0,2,0],[0,0,1]]).map(v=>v.value),[2,2,1]);assert.throws(()=>solveRoomModes({length:3,width:2,height:2.5},{meshSize:.7,maxModes:8,cancelled:()=>true}),/cancelled/);
});
test('meshes beyond the former budget and finer than 0.15 m are permitted',()=>{
 const mesh=buildFEMMesh({length:5,width:4,height:2.6},.2);assert.ok(mesh.nodes.length/3>18000||mesh.tetra.length/4>95000);near(assembleFEM(mesh).volume,52,1e-7);
 const small=buildFEMMesh({length:.5,width:.5,height:.5},.1);assert.ok(small.nodes.length>0);near(small.volume,.125);
 assert.throws(()=>buildFEMMesh({length:3,width:2,height:2.5},0),/positive/);
});
test('complex settings round-trip without the old mode/frequency caps and a larger Krylov basis is cancellable',()=>{
 const p=hobartDemoProject(catalogue);p.numerical={meshSize:.1,maxModes:200,upper:800};assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))).numerical,p.numerical);
 let cancel=false,steps=0;assert.throws(()=>solveRoomModes({length:5,width:4,height:2.6},{meshSize:.6,maxModes:200,upper:800,cancelled:()=>cancel,onProgress:p=>{if(p.stage==='Solving rigid-room modes'){steps=Number(p.detail.match(/\/ (\d+)/)?.[1]);cancel=true;}}}),/cancelled/);assert.ok(steps>560);
});
test('cancellation is checked during meshing, assembly, preconditioning and eigensolver stages',()=>{
 for(const stage of ['Meshing','Assembling 3D elements','Preparing linear solver','Resolving mode frequencies','Checking mode shapes & residuals']){let cancel=false;assert.throws(()=>solveRoomModes({length:2,width:2,height:2},{meshSize:1,maxModes:1,upper:300,cancelled:()=>cancel,onProgress:p=>{if(p.stage===stage)cancel=true;}}),/cancelled/,stage);}
});
test('a high frequency request cannot claim coverage beyond the available discrete modal basis',()=>{
 const r=solveRoomModes({length:2,width:2,height:2},{meshSize:2,maxModes:1000,upper:10000});assert.ok(r.basisLimited);assert.equal(r.coverage,r.modes.at(-1).f);assert.ok(r.coverage<r.upper);assert.ok(r.modes.every(m=>m.residual<1e-5));
});
