import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LAYOUTS,defaultProject,hobartDemoProject,relayout,expandSpeakers,analyze} from '../dist/model.js';
import {roomMetrics,enableOutline} from '../dist/room-geometry.js';
import {diagramFrame,roomDiagram} from '../dist/room-diagram.js';
import {isSubGroup,isOverheadGroup,isSubId,channelColor} from '../dist/channels.js';
import {escapeHTML} from '../dist/markup.js';

const catalogue=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url)));
const flat={length:7.45,width:5.45,height:2.6};

test('channel roles stay the same for every generated layout and for group ids without a groupId',()=>{
 const p=defaultProject(catalogue);
 for(const layout of LAYOUTS){p.layout=layout;relayout(p);
  for(const s of expandSpeakers(p)){
   assert.equal(isSubGroup(s),['LFE','BM'].includes(s.groupId),s.id);
   assert.equal(isOverheadGroup(s),/^LT|^LFH|^LRH/.test(s.groupId),s.id);
   assert.equal(isOverheadGroup(s),s.groupId.startsWith('LT')||s.groupId.endsWith('FH')||s.groupId.endsWith('RH'),s.id);
  }
 }
 assert.equal(isSubId('BM'),true);assert.equal(isSubGroup({id:'LFE'}),true);assert.equal(isOverheadGroup({id:'LTR'}),true);assert.equal(isOverheadGroup({id:'LRS'}),false);
 assert.equal(channelColor({id:'LTF'}),'#83cbd5');assert.equal(channelColor({id:'BM'}),'#b0a0d9');assert.equal(channelColor({id:'LR'}),'#f6aa1c');
});

test('plan and side frames keep the drawing and the drag scale on one formula',()=>{
 const plan=diagramFrame(flat,'plan'),scale=Math.min(490/flat.width,362/flat.length);
 assert.equal(plan.scale,scale);
 const listener={x:0,y:3.04,z:1.2},[x,y]=plan.project(listener);
 assert.equal(x,(680-flat.width*scale)/2+(listener.x+flat.width/2)*scale);
 assert.equal(y,(490-flat.length*scale)/2+listener.y*scale);
 assert.equal(roomMetrics(flat).maxHeight,flat.height);assert.equal(roomMetrics(flat).minY,0);
 const side=diagramFrame(flat,'side');
 assert.equal(side.scale,Math.min(540/flat.length,300/flat.height));
 assert.deepEqual(side.project(listener),[(680-flat.length*side.scale)/2+listener.y*side.scale,378-listener.z*side.scale]);
 const sloped={...flat,ceiling:{riseX:.4,riseY:.2}},metrics=roomMetrics(sloped),slopedSide=diagramFrame(sloped,'side');
 assert.ok(metrics.maxHeight>flat.height);
 assert.equal(slopedSide.scale,Math.min(540/sloped.length,300/metrics.maxHeight));
 assert.equal(slopedSide.project({x:1,y:metrics.minY+1,z:0})[0],slopedSide.x0+1*slopedSide.scale);
});

test('diagram markers use that frame, and report drawings drop drag controls',()=>{
 const p=hobartDemoProject(catalogue),analysis=analyze(p,catalogue),svg=roomDiagram(p,analysis,{mode:'plan',selected:'L'});
 const frame=diagramFrame(p.room,'plan'),[lx,ly]=frame.project(p.listener);
 assert.match(svg,/data-diagram="plan"/);assert.match(svg,/FRONT WALL/);
 assert.ok(svg.includes(`data-listener="true" tabindex="0" role="button" aria-label="Listening position, drag to move" transform="translate(${lx} ${ly})"`));
 for(const s of analysis.speakers){const [x,y]=frame.project(s);assert.ok(svg.includes(`transform="translate(${x} ${y})" data-speaker="${s.id}"`),s.id);}
 const report=roomDiagram(p,analysis,{mode:'plan',selected:'L',report:true});
 assert.equal(report.includes('data-speaker='),false);assert.match(report,/role="img"/);assert.match(report,/7\.1\.2 MONITORING/);
 const named=roomDiagram(p,{speakers:[{id:'L',groupId:'LR',name:'Left & <main>',x:-1,y:2,z:1.2,distance:2,spec:{name:'A<B>'}}]},{mode:'plan',selected:'L'});
 assert.match(named,/A&lt;B&gt;/);assert.match(named,/Left &amp; &lt;main&gt;/);assert.equal(escapeHTML('a"b'),'a&quot;b');
});

test('irregular plans and side elevations describe the physical room',()=>{
 const p=hobartDemoProject(catalogue);enableOutline(p.room);p.room.ceiling={riseY:.35};
 const analysis=analyze(p,catalogue),plan=roomDiagram(p,analysis,{mode:'plan',selected:'L'}),side=roomDiagram(p,analysis,{mode:'side',selected:'L'}),iso=roomDiagram(p,analysis,{mode:'3d',selected:'L'});
 assert.match(plan,/PHYSICAL FLOOR PLAN/);assert.match(side,/Side elevation/);assert.match(iso,/data-diagram="3d"/);
 const frame=diagramFrame(p.room,'side'),speaker=analysis.speakers.find(s=>s.id==='L'),[x,y]=frame.project(speaker);
 assert.ok(side.includes(`transform="translate(${x} ${y})" data-speaker="L"`));
});

test('the app drags through the shared frame instead of a second copy of the scale',()=>{
 const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
 assert.match(app,/const frame=diagramFrame\(p\.room,mode\)/);
 assert.match(app,/function diagram\(mode='plan',report=false\)\{return roomDiagram\(p,analysis,\{mode,selected,report\}\);\}/);
});
