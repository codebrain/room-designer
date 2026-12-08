import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createProgressReporter,progressReadout,elapsedTime} from '../dist/solver-progress.js';
import {createNumericalTools} from '../dist/numerical-ui.js';
import {hobartDemoProject} from '../dist/model.js';
import {enableOutline} from '../dist/room-geometry.js';
import {storeNumericalResult,numericalResult,clearNumericalResults} from '../dist/numerical-results.js';

test('progress reports monotonic work, retains mesh counts and allows cancellation between updates',()=>{
 let time=0,cancel=false;const updates=[],report=createProgressReporter(p=>updates.push(p),()=>cancel,()=>time);
 report({stage:'Meshing',fraction:0});time=150;report({stage:'Meshing',fraction:.2,nodes:24000,elements:120000});time=300;report({stage:'Assembly',fraction:.1,detail:'Row 10 / 100'});
 assert.equal(updates.at(-1).fraction,.2);assert.equal(updates.at(-1).nodes,24000);assert.equal(updates.at(-1).elapsedSeconds,.3);const label=progressReadout(updates.at(-1),125);assert.match(label.title,/Assembly · 20%/);assert.match(label.detail,/24,000 nodes/);assert.match(label.elapsed,/2:05/);assert.match(label.elapsed,/no time limit/);cancel=true;assert.throws(()=>report({fraction:.3}),/cancelled/);
 assert.equal(elapsedTime(3601),'1:00:01');assert.equal(elapsedTime(59.9),'0:59');
});

test('a long running UI job stays active, can be cancelled from another view, ignores stale replies and preserves earlier results',()=>{
 const saved={document:globalThis.document,Worker:globalThis.Worker,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval,now:Date.now},workers=[],intervals=new Set();let timerFn,time=1000,renders=0;
 const title={textContent:''},detail={textContent:''},elapsed={textContent:''},bar={value:0,setAttribute(){}};
 try{
  Date.now=()=>time;globalThis.document={querySelectorAll:selector=>({'[data-numerical-status]':[title],'[data-numerical-detail]':[detail],'[data-numerical-elapsed]':[elapsed],'[data-numerical-progress]':[bar]})[selector]||[]};
  globalThis.setInterval=fn=>{timerFn=fn;const id=intervals.size+1;intervals.add(id);return id;};globalThis.clearInterval=id=>intervals.delete(id);
  globalThis.Worker=class{constructor(){workers.push(this);}postMessage(data){this.request=data;}terminate(){this.terminated=true;}};
  const catalogue=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url))),p=hobartDemoProject(catalogue);enableOutline(p.room);p.numerical={meshSize:.1,maxModes:200,upper:800};
  const prior=storeNumericalResult(p.room,343,{modes:[],mesh:{},coverage:80,statistics:{nodes:10,seconds:1,maxResidual:0},settings:{meshSize:.8}}),tools=createNumericalTools({project:()=>p,mutate:fn=>fn(),render:()=>renders++,toast(){}}),click=action=>tools.click({}, {dataset:{numericalAction:action}});
  click('start');const first=workers[0];assert.equal(first.request.settings.maxModes,200);assert.equal(intervals.size,1);
  first.onmessage({data:{job:first.request.job,progress:{stage:'Solving rigid-room modes',fraction:.5,nodes:24000,elements:120000,detail:'Basis 100 / 848'}}});assert.equal(bar.value,.5);assert.match(detail.textContent,/120,000 elements/);
  time+=3600000;timerFn();assert.match(elapsed.textContent,/1:00:00/);assert.equal(first.terminated,undefined);assert.match(tools.activity(),/Cancel calculation/);assert.match(tools.activity(),/50%/);
  click('cancel');assert.ok(first.terminated);assert.equal(intervals.size,0);assert.equal(tools.activity(),'');assert.equal(numericalResult(p.room,343),prior);
  click('start');const second=workers[1];first.onmessage({data:{job:first.request.job,error:'stale failure'}});assert.equal(second.terminated,undefined);assert.doesNotMatch(tools.panel(),/stale failure/);
  p.room.ceiling={riseX:.1,riseY:.2};tools.beforeRender();assert.ok(second.terminated);assert.equal(intervals.size,0);assert.match(tools.panel(),/room or sound speed changed/);assert.ok(renders>=3);
 }finally{clearNumericalResults();Date.now=saved.now;for(const key of ['document','Worker','setInterval','clearInterval']){if(saved[key]===undefined)delete globalThis[key];else globalThis[key]=saved[key];}}
});
