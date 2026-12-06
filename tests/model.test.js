import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LAYOUTS,BANDS,defaultProject,clone,relayout,expandSpeakers,geometry,analyze,ampPower,speakerPerformance,roomModes,reflections,combResponse,measuredAverages,effectiveRT,rtLimits,commissioningDelays,validateProject,toDisplay,toMetres} from '../dist/model.js';

const catalogue=JSON.parse(readFileSync(new URL('../dist/data/catalogue.json',import.meta.url)));
const near=(actual,expected,tolerance=1e-8)=>assert.ok(Math.abs(actual-expected)<tolerance,`${actual} differs from ${expected}`);
const project=()=>defaultProject(catalogue);

test('original cached catalogue contains real speaker and effective amplifier ratings',()=>{
 assert.equal(catalogue.speakers.length,1733);assert.equal(catalogue.amplifiers.length,441);
 const atc=catalogue.speakers.find(s=>s.name==='ATC SCM110ASL Pro');assert.equal(atc.peakSPL,118);assert.equal(atc.source,'HT-Active!E53');
 const neumann=catalogue.speakers.find(s=>s.name==='Neumann KH 120 II');assert.equal(neumann.peakSPL,113);
 const amp=catalogue.amplifiers.find(s=>s.name==='Alcons Sentinel 3');assert.equal(amp.stereo['8'],380);assert.equal(amp.bridged['8'],1400);
 assert.equal(new Set(catalogue.speakers.map(s=>s.id)).size,1733);
 assert.equal(catalogue.checklist.length,18);
});

test('every supported configuration produces the correct channel count and unique labels',()=>{
 for(const layout of LAYOUTS){const p=project();p.layout=layout;relayout(p);const [bed,sub,top=0]=layout.split('.').map(Number),speakers=expandSpeakers(p);assert.equal(speakers.length,bed+sub+top,layout);assert.equal(new Set(speakers.map(s=>s.id)).size,speakers.length);}
});

test('generated main speakers have a 30 degree azimuth and exact listening radius',()=>{
 const p=project(),s=expandSpeakers(p).find(s=>s.id==='L'),g=geometry(s,p);
 near(g.distance,2.37);near(g.azimuth,30);near(g.elevation,0);
 const right=expandSpeakers(p).find(s=>s.id==='R');near(s.x,-right.x);near(s.y,right.y);
 const top=geometry(expandSpeakers(p).find(s=>s.id==='Ltf'),p);near(top.longitudinal,45);
});

test('changing geometry changes distance, headroom and alignment',()=>{
 const p=project(),before=analyze(p,catalogue).speakers.find(s=>s.id==='L');p.speakers.find(s=>s.id==='LR').y-=1;
 const after=analyze(p,catalogue).speakers.find(s=>s.id==='L');assert.ok(after.distance>before.distance);assert.ok(after.maxSPL<before.maxSPL);assert.ok(after.arrival>before.arrival);
});

test('active continuous output and target match Design Creation AL16 and Y16',()=>{
 const p=project(),s={...expandSpeakers(p).find(s=>s.id==='L'),x:0,y:p.listener.y-2,z:p.listener.z,gain:2};
 const out=speakerPerformance(s,p,catalogue);
 near(out.maxSPL,118-6-20*Math.log10(2)+2);near(out.target,99);near(out.margin,out.maxSPL-99);
 const side={...s,groupId:'LS'};near(speakerPerformance(side,p,catalogue).target,96);
 const sub={...s,groupId:'LFE'};near(speakerPerformance(sub,p,catalogue).target,109);
});

test('passive speaker watts and SPL match AJ16 and Z16',()=>{
 const p=project(),spec={id:'custom-spk-test',name:'Test',type:'passive',role:'monitor',power:100,sensitivity:90,impedance:8,sensitivityCorrection:0};p.customSpeakers.push(spec);
 const s={...expandSpeakers(p)[0],groupId:'LR',modelId:spec.id,x:0,y:p.listener.y-2,z:p.listener.z,gain:2};
 const out=speakerPerformance(s,p,catalogue);near(out.maxSPL,90+20-20*Math.log10(2)+2);assert.equal(out.powerRequired,Math.ceil(10**((99-90-2)/10)*4));
 assert.equal(out.ampMargin,null);
});

test('amplifier ratings use exact endpoints and workbook log-log interpolation',()=>{
 const amp={stereo:{4:800,8:400,16:200},bridged:{8:1600}};
 assert.equal(ampPower(amp,8),400);near(ampPower(amp,6),800*4/6);assert.equal(ampPower(amp,8,true),1600);
 assert.equal(ampPower(amp,2),null);assert.equal(ampPower(amp,3),null);assert.equal(ampPower(amp,20),null);assert.equal(ampPower(amp,6,true),null);
});

test('missing equipment remains unavailable and creates actionable feedback',()=>{
 const p=project();p.speakers[0].modelId=null;const a=analyze(p,catalogue);assert.equal(a.speakers[0].maxSPL,null);assert.equal(a.minMargin,null);assert.ok(a.warnings.some(w=>w.key==='models'));
});

test('room mode frequency, category and relative strength agree with rectangular mode equation',()=>{
 const p=project(),modes=roomModes(p),first=modes[0];near(first.f,343/16);assert.equal(first.type,'axial');assert.equal(first.axis,'length');near(first.weight,1);
 const tang=modes.find(m=>m.x===1&&m.y===1&&m.z===0);near(tang.f,343/2*Math.hypot(1/8,1/5.625));assert.equal(tang.type,'tangential');near(tang.weight,.5);
 const oblique=modes.find(m=>m.x===1&&m.y===1&&m.z===1);near(oblique.weight,.25);
 p.room.length=16;near(roomModes(p)[0].f,343/32);
});

test('floor image reflection produces expected delay and cancellation',()=>{
 const p=project();p.listener={x:0,y:2,z:1};const s={x:0,y:0,z:1};const floor=reflections(s,p).find(r=>r.boundary==='Floor');
 const excess=Math.sqrt(8)-2;near(floor.delta,excess);near(floor.delay,excess/343*1000);near(floor.cancellation,343/(2*excess));near(floor.sbir,343/4);
});

test('comb filter cancellation and constructive interference follow reflection delay',()=>{
 near(combResponse(0,2,1),20*Math.log10(2));assert.ok(combResponse(250,2,1)<-100);near(combResponse(500,2,1),20*Math.log10(2));near(combResponse(200,2,0),0);
});

test('RT60 averages exclude blank measurements and feed the Schroeder calculation',()=>{
 const p=project();p.advanced.rtEstimateMode='estimate';assert.equal(effectiveRT(p),.25);p.measurements=[[.4,null,.2,.2,.2,.2,.2],[.6,.3,.4,null,null,null,null]];
 const av=measuredAverages(p);near(av[0],.5);near(av[1],.3);near(av[2],.3);near(effectiveRT(p),.3);
 near(analyze(p,catalogue).schroeder,2000*Math.sqrt(.3/121.5));
 const limits=rtLimits(p);near(limits[0].upper,.53834507217875);near(limits[6].lower,.0658366001771746);
});

test('commissioning explicit speed override and measured arrivals are retained',()=>{
 const p=project();p.advanced.linkPropagationSpeed=false;const speakers=[{id:'L',distance:3.4,latency:0},{id:'R',distance:1.7,latency:1}];
 let d=commissioningDelays(p,speakers);near(d[0].value,10);near(d[1].value,6);near(d[1].delay,4);
 p.measuredDelays.R=12;d=commissioningDelays(p,speakers);near(d[0].delay,2);near(d[1].delay,0);assert.equal(d[1].measured,true);
 p.measuredDelays.L=0;assert.equal(commissioningDelays(p,speakers)[0].measured,true);
});

test('units round-trip without changing physical geometry',()=>{
 const p=project(),before=geometry(expandSpeakers(p)[1],p);p.units='imperial';const after=geometry(expandSpeakers(p)[1],p);
 near(before.distance,after.distance);near(toDisplay(1,'imperial'),3.28083989501312);near(toMetres(toDisplay(5.625,'imperial'),'imperial'),5.625);
});

test('saved projects validate after realistic edits and JSON round-trip',()=>{
 const p=project();p.measurements=[BANDS.map(()=>.25)];p.notes='Measured at listening position';p.measuredDelays.L=12;p.trace=[{f:20,spl:80},{f:20000,spl:70}];
 assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))),p);
});

test('invalid imports reject missing drivers, unsupported schemas and unsafe identifiers',()=>{
 for(const change of [p=>p.room.height=0,p=>p.room.length=null,p=>p.schemaVersion=2,p=>p.listener.y=1000,p=>p.speakers[0].labels=['x\" onclick=evil'],p=>p.measurements=[[.2]],p=>p.speakers.forEach(s=>s.enabled=false),p=>p.customSpeakers.push({id:'bad\"',name:'bad',type:'active',role:'monitor',peakSPL:110})]){
  const p=project();change(p);assert.throws(()=>validateProject(p));
 }
});

test('bounds, angle and speaker power problems remain visible in design feedback',()=>{
 const p=project();p.speakers.find(g=>g.id==='LR').x=-10;p.speakers.find(g=>g.id==='LR').y=5;const a=analyze(p,catalogue);assert.ok(a.warnings.some(w=>w.key==='bounds-LR'));assert.ok(a.warnings.some(w=>w.key==='angle-LR'));assert.ok(a.warnings.some(w=>w.key==='spl-LR'));
});

test('multiple LFE units use coupled or uncoupled gain without duplicating feedback',()=>{
 const p=project(),sub=p.speakers.find(g=>g.id==='LFE'),baseline=analyze(p,catalogue).speakers.find(s=>s.id==='LFE');
 sub.labels=['LFE1','LFE2'];let a=analyze(p,catalogue),units=a.speakers.filter(s=>s.groupId==='LFE');
 near(units[0].x,units[1].x);near(units[0].maxSPL-baseline.maxSPL,20*Math.log10(2));
 p.cluster=false;a=analyze(p,catalogue);near(a.speakers.find(s=>s.id==='LFE1').maxSPL-baseline.maxSPL,10*Math.log10(2));
 assert.ok(a.warnings.filter(w=>w.key==='spl-LFE').length<=1);assert.equal(validateProject(p),p);
});

test('large rooms have bounded mode analysis',()=>{
 const p=project();p.room={length:100,width:100,height:100};const modes=roomModes(p);assert.ok(modes.length<=21**3-1);assert.ok(modes.every(m=>m.x<=20&&m.y<=20&&m.z<=20));
});
