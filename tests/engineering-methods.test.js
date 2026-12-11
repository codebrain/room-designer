import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as model from '../dist/model.js';
import {calculationSpeed,applyAnalysisMethod,speedFromTemperature,METHOD_CHANGES} from '../dist/calculation-policy.js';
import {studentTQuantile} from '../dist/statistics.js';
import {rtStatistics,pairedDelays,boundaryResponse} from '../dist/advanced.js';
import {workbookContext,configureWorkbookFeedback} from '../dist/workbook-feedback.js';
import {projectFromWorkbookSheets} from '../dist/workbook-import.js';
import {methodReport,methodsContent} from '../dist/methodology-ui.js';
import {normalizeEquipmentInput,normalizeAmplifierRatings} from '../dist/equipment-normalization.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url))),cat=read('../dist/data/catalogue.json'),near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} differs from ${b}`),project=()=>model.defaultProject(cat);
configureWorkbookFeedback(read('../dist/data/workbook-rules.json'));

test('Student t quantiles match independent SciPy fixtures including small samples and tails',()=>{
 for(const r of read('./fixtures/student-t-reference.json').cases)near(studentTQuantile(r.p,r.df),r.q,Math.max(1e-8,Math.abs(r.q)*1e-9));
 assert.throws(()=>studentTQuantile(.99,0));assert.throws(()=>studentTQuantile(1,11));near(studentTQuantile(.005,11),-studentTQuantile(.995,11));
});
test('engineering RT60 mean uncertainty uses all twelve readings and the independent t interval',()=>{
 const p=project();p.measurements=Array.from({length:12},(_,i)=>Array(7).fill(.2+i*.01));const s=rtStatistics(p)[2];
 assert.equal(s.n,12);near(s.mean,.255);near(s.sd,.0360555127546399);near(s.coefficient,3.10580651553928);near(s.lower,.2226737408784075);near(s.upper,.2873262591215925);
 assert.deepEqual(s.outliers,[],'Readings outside the mean CI are not automatically outliers');
 p.measurements[11][2]=1;assert.ok(rtStatistics(p)[2].outliers.includes(11));assert.equal(rtStatistics(p)[2].total,12);
});
test('legacy statistics retain their first-ten-row convention while engineering includes later variance',()=>{
 const p=project();p.measurements=Array.from({length:12},(_,i)=>Array(7).fill(.2+i*.01));p.advanced.statsMode='workbook';const before=rtStatistics(p)[0];p.measurements[11][0]=.8;near(rtStatistics(p)[0].sd,before.sd);assert.equal(before.n,10);
 p.advanced.statsMode='student';assert.ok(rtStatistics(p)[0].sd>before.sd);
});
test('sound speed is consistent across engineering subsystems with an explicit override and source alternative',()=>{
 const p=project();p.speed=350;for(const domain of ['modes','design','reflections','boundary','commissioning'])assert.equal(calculationSpeed(p,domain),350);
 p.advanced.linkPropagationSpeed=false;p.commissioningSpeed=338;assert.equal(calculationSpeed(p,'commissioning'),338);
 applyAnalysisMethod(p,'workbook');assert.deepEqual(['modes','reflections','boundary','commissioning'].map(k=>calculationSpeed(p,k)),[345,343,344,340]);
 near(model.roomModes(p).find(r=>r.x===1&&!r.y&&!r.z).f,21.5625);near(speedFromTemperature(20),343.23197767690584);assert.throws(()=>speedFromTemperature(-273));
});
test('new projects use reference RT fallback; explicitly entered forecasts and measured means take priority correctly',()=>{
 const p=project();near(model.effectiveRT(p),.2667669978367547);p.advanced.rtEstimateMode='estimate';near(model.effectiveRT(p),.25);p.measurements=[[null,null,.4,null,null,null,null]];near(model.effectiveRT(p),.4);
});
test('RT60 reference envelope matches the recalculated source witness, including distinct 500 Hz bounds',()=>{
 const r=model.rtLimits(project());near(r[2].lower,.164591500442936);near(r[2].upper,.351859524299837);near(r[0].upper,.53834507217875);near(r[6].lower,.0658366001771746);assert.ok(r.every(v=>v.upper>v.lower));
});
test('all source envelope bounds and all 135 shared modal frequencies match retained recalculation evidence in reference mode',()=>{
 const fixture=read('./fixtures/recalculated-source-reference.json'),p=project(),limits=model.rtLimits(p);
 for(const r of fixture.rtEnvelope){const [, ,frequency,side]=r.key.split('.');near(limits.find(v=>v.f===Number(frequency))[side],r.value);}
 applyAnalysisMethod(p,'workbook');const modes=model.roomModes(p);
 for(const r of fixture.modeFrequencies)assert.ok(modes.some(m=>m.type===r.kind&&Math.abs(m.f-r.frequency)<1e-8));
 assert.equal(fixture.modeFrequencies.length,135);assert.equal(fixture.rtEnvelope.length,14);
});
function amplifierProject(){const p=project();p.customSpeakers=[{id:'custom-spk-ref',name:'Reference',type:'passive',role:'monitor',sensitivity:90,power:100,impedance:8}];p.customAmps=[{id:'custom-amp-ref',name:'Reference amp',channels:2,stereo:{8:20.5},bridged:{8:20.5},stereoOffset:{8:0},bridgedOffset:{8:0}}];const c=p.speakers.find(g=>g.id==='C');Object.assign(c,{modelId:'custom-spk-ref',ampId:'custom-amp-ref',x:0,y:p.listener.y-2,z:p.listener.z,gain:2});return p;}
test('exact power reserve is separated from the purchasing recommendation and source rounded-watt decision',()=>{
 const p=amplifierProject();let s=model.analyze(p,cat).speakers.find(s=>s.id==='C');near(s.powerRequiredExact,20.0474893450909);assert.equal(s.powerRequired,21);near(s.ampMargin,0.09693869727791939);applyAnalysisMethod(p,'workbook');s=model.analyze(p,cat).speakers.find(s=>s.id==='C');near(s.ampMargin,-.104654336782);near(s.acousticAmpMargin,0.09693869727791939);
 p.advanced.passiveAdvanced=false;assert.equal(workbookContext(p,model.analyze(p,cat).speakers)['dc.AY16'],2);
});
test('reference sensitivity adjustment is explicit and applies only to original type-12 source models',()=>{
 const p=project(),g=p.speakers.find(g=>g.id==='C');Object.assign(g,{modelId:cat.speakers.find(s=>s.name==='Alcons CR1').id,x:0,y:p.listener.y-2,z:p.listener.z,gain:2});p.monitoring=85;
 let s=model.analyze(p,cat).speakers.find(s=>s.id==='C');near(s.effectiveSensitivity,98);applyAnalysisMethod(p,'workbook');s=model.analyze(p,cat).speakers.find(s=>s.id==='C');near(s.effectiveSensitivity,100);assert.equal(s.powerRequired,8);
});
test('burst reserve uses the neighboring rated loads in engineering and original lookup in reference mode',()=>{
 const p=amplifierProject();p.customSpeakers[0].impedance=6;Object.assign(p.customAmps[0],{stereo:{4:40,8:20,16:10},stereoOffset:{4:0,8:0,16:3}});
 let s=model.analyze(p,cat).speakers.find(s=>s.id==='C');near(s.watts,26.6666666666667);assert.equal(s.wattsEstimated,true);assert.equal(s.burstOffset,0);
 applyAnalysisMethod(p,'workbook');s=model.analyze(p,cat).speakers.find(s=>s.id==='C');assert.equal(s.burstOffset,3);
});
test('setback and effective optional layout drive mix-position guidance',()=>{
 const p=project();p.advanced.boundarySetback=.5;p.listener.y=2.62;p.speakers.find(g=>g.id==='C').y=.5;near(workbookContext(p,model.analyze(p,cat).speakers)['mixpos.ratio'],.30);
 p.layout='5.1.4';model.relayout(p);p.speakers.find(g=>g.id==='C').y=.5;p.speakers.push({id:'LFH',name:'Front heights',labels:['Lfh','Rfh'],enabled:true,x:-1,y:.4,z:2.4,gain:2,latency:0});p.advanced.boundarySetback=.3;const c=workbookContext(p,model.analyze(p,cat).speakers);assert.equal(c['layout.config'],'5.1.6');near(c['mixpos.ratio'],.29);
});
test('precise-angle engineering feedback and source rounded-angle feedback are intentionally distinct',()=>{
 const p=project(),g=p.speakers.find(g=>g.id==='LR');Object.assign(g,{y:p.listener.y-2,x:-2*Math.tan(19.6*Math.PI/180),z:p.listener.z});
 near(workbookContext(p,model.analyze(p,cat).speakers)['left.latHorizAngle'],19.6);applyAnalysisMethod(p,'workbook');near(workbookContext(p,model.analyze(p,cat).speakers)['left.latHorizAngle'],20);
});
test('one reflection state controls delay, geometry attenuation and nulls while preserving custom inputs',()=>{
 const p=project(),s=model.analyze(p,cat).speakers.find(s=>s.id==='L'),custom=model.clone(p.reflection);p.advanced.reflectionSource='boundary';const r=model.effectiveReflection(p,s),path=model.reflections(s,p).find(r=>r.boundary==='Floor');near(r.firstNull,500/path.delay);near(r.coefficient,path.direct/path.path*.7);assert.deepEqual(p.reflection,custom);
 p.advanced.reflectionAttenuation='manual';near(model.effectiveReflection(p,s).coefficient,.7);p.advanced.reflectionSource='custom';near(model.effectiveReflection(p,s).firstNull,250);
});
test('full-range comb sampling resolves the fastest supported ripple without unbounded work',()=>{
 const points=model.sampleCombResponse(20000,100,.7);assert.ok(points.length<=24000);near(points[0].f,20);near(points.at(-1).f,20000);assert.ok((points[1].f-points[0].f)*.1<=1/12+1e-9);assert.ok(points.every(p=>Number.isFinite(p.db)));
});
test('phase-aware boundary response matches an independent complex transfer with transparent heuristic terms',()=>{
 const input={cutoff:40,distance:.7,width:.2,absorption:0,index:10,method:'engineering',speed:343},f=100,a=.132*(40/f)**2,hp=1/((a*a+1.8478*a+1)*(a*a+.7654*a+1)),transition=380*2.5406*12/20,tau=(8/(Math.SQRT2-1)-8)/(2*Math.PI*transition),amplitude=8/(2*Math.PI*f*tau+8),phase=2*Math.PI*f/343*1.4;
 const real=1+amplitude*Math.cos(phase),imag=amplitude*Math.sin(phase);near(boundaryResponse(f,input),20*Math.log10(hp*Math.hypot(real,imag)));
 assert.notEqual(boundaryResponse(f,input),boundaryResponse(f,{...input,method:'workbook'}));
});
test('workbook import preserves Basic mode and setback and records reference-method assumptions',()=>{
 const p=projectFromWorkbookSheets({'Design Creation':{G8:8,H8:5.625,I8:2.7,CD30:1,CJ5:.5}},cat);assert.equal(p.advanced.passiveAdvanced,false);near(p.advanced.boundarySetback,.5);assert.equal(p.advanced.analysisMethod,'workbook');assert.equal(p.advanced.statsMode,'workbook');assert.equal(calculationSpeed(p,'commissioning'),340);
});
test('old project migration preserves explicit methods and rejects invalid new assumptions',()=>{
 const p=project();delete p.calculationRevision;delete p.advanced.analysisMethod;delete p.advanced.linkPropagationSpeed;p.advanced.statsMode='workbook';p.speed=347;p.commissioningSpeed=338;model.validateProject(p);assert.equal(p.advanced.statsMode,'workbook');assert.equal(calculationSpeed(p,'commissioning'),338);
 p.advanced.temperature='bad';assert.throws(()=>model.validateProject(p),/Sound-speed/);
});
test('Hobart music studio is a named demo; generic projects and custom titles are independent',()=>{
 const p=project();assert.equal(p.name,'Untitled room');assert.equal(model.hobartDemoProject(cat).name,'Hobart music studio');p.name='Future State Studios';p.preset='Future State example';const geometry=model.clone(p.speakers);model.validateProject(p);assert.equal(p.name,'Hobart music studio');assert.equal(p.preset,'Hobart music studio example');assert.deepEqual(p.speakers,geometry);
 p.name='My custom room';model.validateProject(p);assert.equal(p.name,'My custom room');
});
test('method notes distinguish improvements, conversion fixes and remaining limitations',()=>{
 const p=project(),html=methodsContent(p),report=methodReport(p);assert.ok(METHOD_CHANGES.some(c=>c.kind==='App fix'));assert.ok(METHOD_CHANGES.some(c=>c.kind==='Limit retained'));assert.doesNotMatch(html.replace(/<[^>]*>/g,''),/workbook|XLSB|XLSX|Excel/i);assert.match(html,/independent/);assert.match(html,/Use Dolby reference/);assert.doesNotMatch(html,/Use workbook reference/);assert.match(html,/not a full external-tool emulator/);assert.match(report,/Student t/);assert.match(report,/no automatic exclusion/);
});
test('normalized SPL-derived power aligns distance and crest references without early rounding',()=>{
 const raw={name:'Reference monitor',role:'monitor',type:'passive',spl:110,basis:'peak',crest:12,distance:2,space:'free',sensitivity:90,impedance:8,sensitivityReference:'watt',method:'spl',correctedSPLPower:true,precision:'full'};
 const s=normalizeEquipmentInput(raw);near(s.power,25.2382937792077);assert.equal(s.normalization.distance,2);assert.equal(s.normalization.precision,'full');
 const continuous=normalizeEquipmentInput({...raw,basis:'continuous',crest:6,distance:1});near(continuous.power,100);
 const amp=normalizeAmplifierRatings({stereo:{8:1000}},{bandwidth:'1khz',precision:'full'});near(amp.stereo[8],707.945784384138);
});
test('unchanged report render source uses the physical enclosure and selected applied delay mode',()=>{
 const p=project();p.advanced.roomOverride={enabled:true,length:10,width:6,height:3,frontOffset:.4};p.advanced.delayMode='paired';p.measuredDelays={C:9,L:10,R:6,LFE:7,Ls:8,Rs:8.4,Lrs:7,Rrs:7.5,Ltf:5,Rtf:6,Ltr:5.5,Rtr:5.7};
 const source=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8'),start=source.indexOf('function reportView('),end=source.indexOf('\n}\n',start),analysis=model.analyze(p,cat),fmt=(v,n=2)=>Number.isFinite(v)?v.toFixed(n):'—';
 const context={...model,p,analysis,catalogue:cat,pairedDelays,calculationSpeed,Math,Intl,Date,fmt,esc:String,unit:()=> 'm',dist:fmt,signed:fmt,tag:s=>s.id,icon:()=>'',diagram:()=>'',modeChart:()=>'',rtChart:()=>'',traceChart:()=>'',heightLabel(){const m=model.roomMetrics(p.room);if(!model.needsNumericalModes(p.room)||Math.abs(m.maxHeight-m.minHeight)<.001)return fmt(model.needsNumericalModes(p.room)?m.maxHeight:p.room.height);return `${fmt(m.minHeight)}–${fmt(m.maxHeight)}`;}};
 const html=vm.runInNewContext(source.slice(start,end+2)+';reportView()',context);assert.match(html,/<dt>First length mode<\/dt><dd>17.15 Hz/);assert.match(html,/Applied delay \(normalized pairs\)/);assert.match(html,/<td>L<\/td>[\s\S]*?<td>1.00 ms<\/td>/);
});
