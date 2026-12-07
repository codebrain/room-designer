import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {responseData,responseBounds,responseValue,responseReadout,responseChart,responseWidget} from '../dist/response-chart.js';
import {hobartDemoProject,clone,BANDS,rtLimits} from '../dist/model.js';
import {renderRTChart,boundaryComparisonPanel} from '../dist/advanced-ui.js';
import {expandSpeakers} from '../dist/model.js';
const series=values=>[{name:'Measured',color:'#83cbd5',values}],near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const decode=html=>JSON.parse(html.match(/data-response-chart="([^"]+)"/)[1].replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&'));
test('positive and negative response scales include a real zero reference without normalising values',()=>{
 for(const values of [[{f:20,spl:70},{f:200,spl:80}],[{f:20,spl:-30},{f:200,spl:-10}],[{f:20,spl:-5},{f:200,spl:5}]]){
  const data=responseData(series(values)),bounds=responseBounds(data);assert.ok(bounds.bottom<=0&&bounds.top>=0);assert.deepEqual(data.series[0].values,values);assert.match(responseChart(series(values)),/0 dB reference/);
 }
 const data=responseData(series([{f:20,spl:70},{f:200,spl:80}]));assert.ok(responseBounds(data,{detail:true}).bottom>0);
});
test('cursor interpolation agrees with log-frequency plot segments and never bridges missing readings',()=>{
 const values=[{f:20,spl:0},{f:500,spl:20}];near(responseValue(values,100).value,10);assert.equal(responseValue(values,20).interpolated,false);assert.equal(responseValue(values,100).interpolated,true);assert.equal(responseValue(values,19),null);assert.equal(responseValue(values,501),null);
 const gaps=[{f:125,spl:.2},{f:250,spl:null},{f:500,spl:.4}];assert.equal(responseValue(gaps,250),null);assert.equal(responseValue(gaps,200),null);assert.equal(responseValue(gaps,400),null);near(responseValue(gaps,500).value,.4);
});
test('cursor shows separate curve values and min/max bounds in the correct units',()=>{
 const data=responseData([{name:'A',color:'#f00',values:[{f:20,spl:.2},{f:500,spl:.4}]},{name:'B',color:'#0ff',values:[{f:100,spl:.5},{f:500,spl:.5}]}],{unit:'RT60 · seconds',band:[{f:20,min:.1,max:.6},{f:500,min:.3,max:.8}]});
 const r=responseReadout(data,100);assert.equal(r.unit,'s');near(r.curves[0].value,.3);near(r.curves[1].value,.5);near(r.band.min,.2);near(r.band.max,.7);assert.equal(responseReadout(data,50).curves[1].value,null);assert.match(responseWidget(data),/0 s reference/);
});
test('expanded charts retain the exact data and domains, escape names, and expose keyboard and scale controls',()=>{
 const data=responseData([{name:'<script>unsafe</script>',color:'red" onload="bad',values:[{f:20,spl:70},{f:200,spl:75}]}]),before=clone(data),normal=responseWidget(data),large=responseWidget(data,{expanded:true});
 assert.deepEqual(decode(normal),data);assert.deepEqual(decode(large),data);assert.deepEqual(data,before);assert.ok(responseBounds(data,{expanded:true}).plotBottom>responseBounds(data).plotBottom);assert.doesNotMatch(large,/<script>|onload=/);assert.match(normal,/data-chart-expand /);assert.doesNotMatch(large,/data-chart-expand /);assert.match(normal,/data-chart-scale/);assert.match(normal,/tabindex="0"/);assert.match(normal,/Home\/End/);
});
test('RT60 graph preserves missing bands, reference envelopes and seconds in shared interactive rendering',()=>{
 const cat=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url))),p=hobartDemoProject(cat);p.measurements=[[.2,null,.3,.25,.2,.2,.2]];p.advanced.rtReference='both';const before=clone(p),html=renderRTChart(p),data=decode(html),limits=rtLimits(p);assert.deepEqual(p,before);assert.equal(data.unit,'RT60 · seconds');assert.equal(data.series.find(s=>s.name==='Measured RT60').values.find(v=>v.f===BANDS[1]).spl,null);assert.deepEqual(data.band.map(v=>[v.min,v.max]),limits.map(v=>[v.lower,v.upper]));assert.ok(data.series.some(s=>s.name==='ITU reference lower'));assert.match(html,/0 s reference/);assert.doesNotMatch(html,/NaN/);
});
test('boundary comparison retains two physical curves and gains zero, expansion and cursor support',()=>{
 const cat=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url))),maps=JSON.parse(readFileSync(new URL('../dist/data/room-ratios.json',import.meta.url))),p=hobartDemoProject(cat),before=clone(p),html=boundaryComparisonPanel(p,expandSpeakers(p),maps),data=decode(html);assert.deepEqual(p,before);assert.equal(data.series.length,2);assert.equal(data.series[0].values.length,maps.boundaryFrequencies.length);assert.match(html,/0 dB reference/);assert.match(html,/data-chart-expand/);assert.match(html,/response-cursor/);assert.ok(data.series.every(s=>s.values.every(v=>Number.isFinite(v.spl))));
});
