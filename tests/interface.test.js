import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hobartDemoProject,clone} from '../dist/model.js';
import {captureComparison} from '../dist/comparison.js';
import {createWorkspaceTools,subwooferControls} from '../dist/workspace-tools.js';
import {createInterfaceState} from '../dist/interface.js';
import {setSubCount} from '../dist/subwoofers.js';
const catalogue=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url)));
test('all four comparison views expose their results without mutating saved designs or measurements',()=>{
 const p=hobartDemoProject(catalogue);p.trace=[{f:20,spl:70},{f:200,spl:75}];p.measurements=[[.2,.2,.3,.3,.25,.2,.2]];p.compareAB.A=captureComparison(p,'Baseline');p.trace=p.trace.map(v=>({...v,spl:v.spl+3}));p.compareAB.B=captureComparison(p,'Alternative');const before=clone(p),ui=createInterfaceState(),tools=createWorkspaceTools({project:()=>p,ui,mutate(){throw Error('Rendering must not edit a project.');}});
 for(const [page,label]of [['measurements','A and B measured frequency responses'],['layout','A and B speaker layouts overlaid in metres, front wall at top'],['rt60','A and B measured RT60'],['bass','Saved designs modelled bass response']]){ui.comparePage=page;const html=tools.comparisonView();assert.ok(html.includes('aria-label="'+label+'"'),page);assert.ok(html.includes('id="comparison-panel-'+page+'"'));assert.ok(html.includes('data-workspace="capture-A"'));assert.ok(html.includes('data-workspace="restore-B"'));assert.deepEqual(p,before);}
});
test('sub placement and signal controls remain bound to the selected unit when shown separately',()=>{
 const p=hobartDemoProject(catalogue),g=p.speakers.find(g=>g.id==='LFE');setSubCount(g,2,p.room);const s={...g,id:'LFE2'},ui=createInterfaceState(),before=clone(p),placement=subwooferControls(p,g,s,{part:'placement',ui}),signal=subwooferControls(p,g,s,{part:'signal',ui});
 assert.match(placement,/data-sub-arrangement/);assert.doesNotMatch(placement,/data-sub-setting/);assert.doesNotMatch(signal,/data-sub-arrangement/);for(const name of ['gainDb','delayMs','lowpass','polarity','enabled'])assert.ok(signal.includes('data-sub-setting="'+name+'"'));assert.ok(signal.includes('data-sub-unit="LFE2"'));assert.deepEqual(p,before);
 ui.disclosures['sub-signal']=true;assert.match(subwooferControls(p,g,s,{part:'signal',ui}),/data-ui-disclosure="sub-signal" open/);
});
