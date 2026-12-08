import {sourceSensitivityCorrection} from './source-ratings.js';
import {defaultComparison,defaultListeningArea} from './comparison.js';
import {speakerPosition} from './subwoofers.js';
import {workbookFeedback} from './workbook-feedback.js';
import {calculationSpeed,engineeringMethod,referenceRTForRoom} from './calculation-policy.js';
import {roomMetrics,roomBounds,roomFrame,ceilingHeight,pointInRoom,closestRoomPoint,assertRoomGeometry,needsNumericalModes,surfaceReflections,mirrorPosition,lateralCoordinate,roomSurfaces} from './room-geometry.js';
import {numericalModes} from './numerical-results.js';
import {updateMountPositions} from './speaker-mounts.js';
export {roomMetrics,roomBounds,ceilingHeight,needsNumericalModes};
export const SCHEMA_VERSION = 1;
export const LAYOUTS = ['2.0','2.1','2.2','5.1','5.1.2','5.1.4','7.1','7.1.2','7.2.2','7.1.4','7.2.4','7.1.6','9.1.4','9.1.6'];
export const BANDS = [125,250,500,1000,2000,4000,8000];
export const FT = 3.28083989501312;
export const clone = v => JSON.parse(JSON.stringify(v));
export const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
export const rad = a => a*Math.PI/180;
export const deg = a => a*180/Math.PI;
export const toDisplay = (m, units) => m*(units==='imperial'?FT:1);
export const toMetres = (v, units) => v/(units==='imperial'?FT:1);
export const finite = (v,min,max) => typeof v==='number' && Number.isFinite(v) && v>=min && v<=max;

export function defaultAdvanced(p){const current=p.calculationRevision===2;return {dolbyProfile:p.purpose==='music'?'studio':'home',analysisMethod:'engineering',linkPropagationSpeed:current,rtEstimateMode:current?'reference':'estimate',reflectionAttenuation:'distance',surfaceReflection:.7,reflectionMaxFrequency:2000,confidence:.99,statsMode:current?'student':'workbook',highlightRT:true,delayMode:'individual',arrivalEntry:'time',showBolt:true,ratioView:'height',trial:{...p.room},roomOverride:{enabled:false,...p.room,frontOffset:0},reflectionSource:'custom',reflectionBoundary:'Floor',feedbackCategory:'All',placementMethod:'workbook',boundarySetback:.3,expMode:false,passiveAdvanced:true,rtReference:'both',boundaryCompare:{speakerA:'L',speakerB:'R',boundaryA:'Front wall',boundaryB:'Front wall',cutoffA:40,cutoffB:40,widthA:.2,widthB:.2,absorption:1}};}
export function upgradeProject(p){if(p.name==='Future State Studios')p.name='Hobart music studio';if(p.preset==='Future State example')p.preset='Hobart music studio example';p.advanced={...defaultAdvanced(p),...(p.advanced||{})};p.roomDetails={certification:'',street:'',city:'',state:'',postalCode:'',country:'',submissionDate:'',...(p.roomDetails||{})};p.compareAB??=defaultComparison();p.listeningArea??=defaultListeningArea();p.numerical??={meshSize:.4,maxModes:60,upper:200};return p;}
export function acousticRoom(p){return p.advanced?.roomOverride?.enabled?p.advanced.roomOverride:p.room;}
export function acousticProject(p){const room=acousticRoom(p),offset=p.advanced?.roomOverride?.enabled?p.advanced.roomOverride.frontOffset:0;return {...p,room,listener:{...p.listener,y:p.listener.y+offset}};}

export function defaultProject(catalogue) {
  const find = name => catalogue.speakers.find(s=>s.name===name)?.id || null;
  const p = {
    schemaVersion:SCHEMA_VERSION, calculationRevision:2, name:'Untitled room', description:'', preset:'New room', purpose:'music', units:'metric',
    room:{length:8,width:5.625,height:2.7}, listener:{x:0,y:3.04,z:1.2},
    layout:'7.1.4', radius:2.37, ceilingInset:0.25, monitoring:79, headroom:20, surroundOffset:3,
    speed:343, commissioningSpeed:340, rt60:0.25, cluster:true,
    speakers:[], customSpeakers:[], customAmps:[], measurements:[], comparison:BANDS.map(()=>null),
    checklist:[], notes:'', measuredDelays:{}, acousticSpeaker:'L', modeFilter:'all',
    reflection:{delay:2,coefficient:0.7}, trace:[], targetCurve:'', calibrationSPL:79,
    roomContact:{name:'',email:'',address:''}
  };
  p.speakers = generateLayout(p);
  for(const g of p.speakers) g.modelId = g.id==='LR'?find('ATC SCM110ASL Pro'):g.id==='LFE'?find('ATC SCM0.1-15'):find('Neumann KH 120 II');
  return upgradeProject(p);
}

export function hobartDemoProject(catalogue){
 const p=defaultProject(catalogue);p.name='Hobart music studio';p.preset='Hobart music studio demo';p.room={length:7.45,width:5.45,height:2.6};p.layout='7.1.2';p.cluster=false;p.advanced.placementMethod='circle';p.advanced.trial={...p.room};p.advanced.roomOverride={enabled:false,...p.room,frontOffset:0};relayout(p);
 const monitor=catalogue.speakers.find(s=>s.name==='Neumann KH 120 II')?.id||null;
 for(const g of p.speakers)if(!g.modelId)g.modelId=monitor;
 return p;
}
export const linkedPair=g=>!g?.independentPositions&&g?.labels?.length===2&&(g.id==='LFE'?g.mirrorPair===true:g.id==='BM'?g.mirrorPair!==false:true);
// Channel identity follows room side for linked pairs. At X=0 keep the last side.
// Saved/imported designs are not rewritten until the user moves or edits a speaker.
export function positionSpeaker(group,id,[x,y,z]){
 if(!group?.labels.includes(id))throw Error('Speaker does not belong to this group.');
 if(group.mounts?.[id])delete group.mounts[id];
 if(group.independentPositions){Object.assign(group.independentPositions[id],{x,y,z});if(id===group.labels[0])Object.assign(group,{x,y,z});return id;}
 const paired=linkedPair(group),point={x,y,z},side=lateralCoordinate(point,group.mirrorFrame),next=paired&&Math.abs(side)>1e-10?group.labels[side<0?0:1]:id;
 Object.assign(group,paired&&side>0?mirrorPosition(point,group.mirrorFrame):point);return next;
}

export function generateLayout(p) {
  const [bed,subs,top] = p.layout.split('.').map(Number);
  const {listener:l,room,radius:r} = p;
  const zTop=room.height-p.ceilingInset, dz=zTop-l.z;
  const xTop=-Math.min(r/2,room.width/2-p.ceilingInset);
  const defaults={modelId:null,ampId:null,bridged:false,gain:2,latency:0};
  const groups=[];
  const group=(id,name,labels,x,y,z,extra={})=>groups.push({...defaults,id,name,labels,x,y,z,enabled:true,...extra});
  const polar=(id,name,labels,a)=>group(id,name,labels,l.x-r*Math.sin(rad(a)),l.y-r*Math.cos(rad(a)),l.z);
  if(bed>=5)group('C','Center',['C'],l.x,l.y-r,l.z);
  polar('LR','Left / Right',['L','R'],30);
  if(bed>=9)polar('LW','Front wides',['Lw','Rw'],55);
  if(bed>=5)polar('LS','Side surrounds',['Ls','Rs'],bed===5?110:100);
  if(bed>=7)polar('LRS','Rear surrounds',['Lrs','Rrs'],135);
  if(top===2)group('LTM','Top middle',['Ltm','Rtm'],l.x+xTop,l.y,zTop);
  if(top>=4){
    group('LTF','Top front',['Ltf','Rtf'],l.x+xTop,l.y-dz,zTop);
    if(top===6)group('LTM','Top middle',['Ltm','Rtm'],l.x+xTop,l.y,zTop);
    group('LTR','Top rear',['Ltr','Rtr'],l.x+xTop,l.y+dz,zTop);
  }
  if(subs)group('LFE','LFE subwoofer',subs===1?['LFE']:Array.from({length:subs},(_,i)=>'LFE'+(i+1)),Math.max(-room.width/2+0.3,l.x-r*0.8),Math.max(0.3,l.y-r),0.3,{gain:0,...(subs===2?{mirrorPair:true}:{})});
  if(p.room.frame){const f=roomFrame(p.room);for(const g of groups){const dx=g.x-l.x,dy=g.y-l.y;g.x=l.x+dx*f.right[0]+dy*f.rear[0];g.y=l.y+dx*f.right[1]+dy*f.rear[1];g.mirrorFrame={yaw:f.yaw,x:f.x,y:f.y};}}
  if(needsNumericalModes(room))for(const g of groups){const positions=Object.fromEntries(g.labels.map(id=>{let point=speakerPosition(g,id);if(/^LT|^LFH|^LRH/.test(g.id))point.z=Math.max(0,ceilingHeight(room,point.x,point.y)-p.ceilingInset);point=closestRoomPoint(room,point);return [id,point];})),left=positions[g.labels[0]],right=g.labels.length===2?positions[g.labels[1]]:null,mirrored=mirrorPosition(left,g.mirrorFrame);Object.assign(g,left);if(right&&(Math.hypot(right.x-mirrored.x,right.y-mirrored.y,right.z-mirrored.z)>1e-8))g.independentPositions=positions;}
  return groups;
}

export function relayout(p) {
  const old=new Map(p.speakers.map(g=>[g.id,g]));
  const generated=generateLayout(p).map(g=>({...g,...Object.fromEntries(['modelId','ampId','bridged','gain','latency'].map(k=>[k,old.get(g.id)?.[k]??g[k]]))}));
  for(const g of generated){const prior=old.get(g.id);if(prior?.independentPositions){const previous=expandSpeakers({speakers:[prior]});g.independentPositions=Object.fromEntries(g.labels.map((id,i)=>[id,clone(previous[i]?{x:previous[i].x,y:previous[i].y,z:previous[i].z}:speakerPosition(g,id))]));g.mirrorPair=false;}if(prior?.subSettings)g.subSettings=Object.fromEntries(g.labels.map((id,i)=>[id,clone(prior.subSettings[prior.labels[i]]||{gainDb:0,delayMs:0,polarity:1,lowpass:120,enabled:true})]));}
  const extra=p.speakers.filter(g=>['BM','LFH','LRH','LS1','LS2','LRS1','LRS2'].includes(g.id));
  p.speakers=[...generated,...extra];for(const g of p.speakers){const prior=old.get(g.id);if(prior?.mounts)g.mounts=clone(prior.mounts);}updateMountPositions(p);
  return p;
}

export function expandSpeakers(p) {
  return p.speakers.filter(g=>g.enabled).flatMap(g=>g.labels.map((label,i)=>({
    ...g,groupId:g.id,id:label,label,
    ...speakerPosition(g,label),...(g.mounts?.[label]?{mount:g.mounts[label]}:{}),
  })));
}

export function geometry(s,p) {
  const frame=roomFrame(p.room),deltaX=s.x-p.listener.x,deltaY=s.y-p.listener.y,dx=deltaX*frame.right[0]+deltaY*frame.right[1],dy=-(deltaX*frame.rear[0]+deltaY*frame.rear[1]),dz=s.z-p.listener.z;
  const horizontal=Math.hypot(dx,dy), distance=Math.hypot(horizontal,dz);
  return {distance,horizontal,azimuthDefined:horizontal>1e-9,signedAzimuth:horizontal>1e-9?deg(Math.atan2(dx,dy)):null,azimuth:Math.abs(deg(Math.atan2(dx,dy))),
    elevation:deg(Math.atan2(dz,horizontal)),
    longitudinal:deg(Math.atan2(dz,Math.abs(dy))),lateral:deg(Math.atan2(dz,Math.abs(dx))),
    arrival:distance/calculationSpeed(p,'design')*1000+(s.latency||0)};
}

export function ampPower(amp,impedance,bridged=false) {
  if(!amp || !finite(impedance,0.1,100))return null;
  const entries=Object.entries(bridged?amp.bridged:amp.stereo).filter(([,v])=>finite(v,0.001,1e7)).map(([k,v])=>[+k,v]).sort((a,b)=>a[0]-b[0]);
  const exact=entries.find(([z])=>z===impedance);
  if(exact)return exact[1];
  // Design Creation!AS16/AT16 use a power law between adjacent rated impedances.
  // Require both ratings rather than assuming an unrated output is zero watts.
  for(const [a,b] of [[2,4],[4,8],[8,16]]) {
    const ratings=bridged?amp.bridged:amp.stereo,pa=ratings[a],pb=ratings[b];
    if(impedance>a && impedance<b && finite(pa,0.001,1e7)&&finite(pb,0.001,1e7)){
      const interpolated=pa*Math.exp(Math.log(impedance/a)*Math.log(pb/pa)/Math.log(b/a));
      return Math.min(Math.max(pa,pb),Math.max(Math.min(pa,pb),interpolated),a===8?pa-1e-9:Infinity);
    }
  }
  return null;
}

export function speakerPerformance(s,p,catalogue) {
  const g=geometry(s,p), all=[...catalogue.speakers,...p.customSpeakers], spec=all.find(x=>x.id===s.modelId);
  const isSub = ['LFE','BM'].includes(s.groupId||s.id);
  const isSurround = !['C','LR','LFE','BM'].includes(s.groupId||s.id);
  const exp=p.advanced?.expMode?3:0;
  const target = p.monitoring+p.headroom+(s.groupId==='LFE'||s.id==='LFE'?10:0)-(isSurround?p.surroundOffset:0)-exp-((s.groupId||s.id)==='BM'?exp:0);
  const count=s.independentPositions?1:s.labels?.length||1;
  const clusterGain=isSub && (s.groupId==='LFE'||s.id==='LFE') && count>1?(p.cluster?20:10)*Math.log10(count):0;
  const loss=g.distance>0?20*Math.log10(g.distance):null;
  if(!spec || loss===null)return {...g,target,spec:null,maxSPL:null,margin:null,amp:null,powerRequired:null,ampMargin:null};
  const gain=s.gain||0;
  if(spec.type==='active'){
    const maxSPL=spec.peakSPL-6-loss+gain+clusterGain;
    return {...g,target,spec,maxSPL,margin:maxSPL-target,amp:null,powerRequired:null,ampMargin:null};
  }
  const sensitivity=spec.sensitivity+(spec.sensitivityCorrection||0)+(!engineeringMethod(p)?sourceSensitivityCorrection(spec):0);
  const maxSPL=sensitivity+10*Math.log10(spec.power)-loss+gain+clusterGain;
  const powerRequiredExact=10**((target-sensitivity-gain-clusterGain)/10)*g.distance**2,powerRequired=Math.ceil(powerRequiredExact);
  const amp=[...catalogue.amplifiers,...p.customAmps].find(a=>a.id===s.ampId);
  const watts=ampPower(amp,spec.impedance,s.bridged);
  const ampSPL=watts!==null?sensitivity+10*Math.log10(watts)-loss+gain+clusterGain:null;
  const offsets=s.bridged?amp?.bridgedOffset:amp?.stereoOffset,z=spec.impedance,band=[2,4,8,16].find(v=>v>=z)||16;
  const burstOffset=engineeringMethod(p)?Math.max(Number(offsets?.[band])||0,Number(offsets?.[[2,4,8,16].filter(v=>v<=z).at(-1)])||0):Number(offsets?.[[2,4,8].includes(z)?z:16])||0;
  const acousticAmpMargin=ampSPL===null?null:ampSPL-target,ampMargin=watts===null?null:10*Math.log10(watts/(engineeringMethod(p)?powerRequiredExact:powerRequired));
  const ratings=s.bridged?amp?.bridged:amp?.stereo;
  return {...g,target,spec,maxSPL,margin:maxSPL-target,amp,powerRequired,powerRequiredExact,effectiveSensitivity:sensitivity,watts,wattsEstimated:watts!==null&&!Object.hasOwn(ratings||{},z),ampSPL,burstOffset,ampMargin,acousticAmpMargin};
}

export function analyze(p,catalogue) {
  const speakers=expandSpeakers(p).map(s=>({...s,...speakerPerformance(s,p,catalogue)}));
  const maxArrival=Math.max(0,...speakers.map(s=>s.arrival));
  for(const s of speakers)s.delay=maxArrival-s.arrival;
  const metrics=roomMetrics(p.room),volume=metrics.volume,room=acousticRoom(p),acousticVolume=roomMetrics(room).volume;
  return {speakers,volume,acousticVolume,area:metrics.area,
    schroeder:2000*Math.sqrt(effectiveRT(p)/(engineeringMethod(p)?acousticVolume:volume)),
    referenceRT:0.25*Math.cbrt(acousticVolume/100),
    warnings:designFeedback(p,speakers),
    minMargin:speakers.every(s=>s.margin!==null)?Math.min(...speakers.map(s=>s.margin)):null};
}

export function designFeedback(p,speakers) {
  const warnings=[];
  const add=(key,title,detail,severity='warning',speaker=null)=>warnings.push({key,title,detail,severity,speaker});
  const vol=roomMetrics(p.room).volume,studioLayout=Number(p.layout.split('.')[0])>=5&&p.advanced?.dolbyProfile!=='home';
  if(studioLayout&&vol<50)add('volume','Small room volume',`${vol.toFixed(1)} m³ is below the selected Dolby reference planning benchmark of 50 m³.`);
  if(studioLayout&&roomMetrics(p.room).minHeight<2.4)add('height','Low room height','Review ceiling clearance against the selected Dolby reference benchmark of 2.4 m.');
  if(studioLayout&&p.room.width<3)add('width','Narrow room','The selected Dolby reference uses a speaker layout width of at least 3 m.');
  if(studioLayout&&p.room.length<3.5)add('length','Short room','The selected Dolby reference uses a speaker layout length of at least 3.5 m.');
  if(!pointInRoom(p.room,p.listener))add('listener-bounds','Listener is outside the room','Move the listener inside the floor plan and below the local ceiling.','error');
  const ratio=(p.listener.y-roomBounds(p.room).minY)/p.room.length;
  if(ratio<0.3 || ratio>0.6)add('mix','Review the listening position',`The listener is ${(ratio*100).toFixed(0)}% of room length from the front wall; the selected planning range is 30–60%.`);
  const top=speakers.filter(s=>s.groupId.startsWith('LT')||s.groupId.endsWith('FH')||s.groupId.endsWith('RH'));
  const lowestTop=Math.min(...top.map(s=>s.z));
  for(const s of speakers.filter((s,i,a)=>s.independentPositions||a.findIndex(t=>t.groupId===s.groupId)===i)){
    const gid=s.groupId, isTop=top.includes(s),isSub=['LFE','BM'].includes(gid);
    if(!s.independentPositions&&s.labels.length===2&&/^L/.test(s.labels[0])&&/^R/.test(s.labels[1])&&lateralCoordinate(s,p.room.frame)>=0)add(`handedness-${gid}`,`${s.name}: review left / right positions`,'The saved left channel is on or to the right of the design symmetry axis. Check coordinates with the listener facing the front direction.', 'warning',s.id);
    const range=gid==='LR'?[20,45]:gid==='LS'?[90,p.layout.startsWith('5')?120:110]:gid==='LRS'?[120,160]:gid==='LS1'?[70,95]:gid==='LS2'?[105,130]:null;
    if(range && (s.azimuth<range[0]-0.05 || s.azimuth>range[1]+0.05))add(`angle-${gid}`,`${s.name}: horizontal angle`,`${s.azimuth.toFixed(1)}° is outside ${range[0]}–${range[1]}°.`, 'warning',s.id);
    if(gid==='LTF' && (s.longitudinal<30 || s.longitudinal>60))add(`front-${gid}`,'Top front: elevation angle',`Longitudinal angle is ${s.longitudinal.toFixed(1)}°; planning range is 30–60°.`, 'warning',s.id);
    if(gid==='LTR' && (s.longitudinal<30 || s.longitudinal>60))add(`rear-${gid}`,'Top rear: elevation angle',`Longitudinal angle behind the listener is ${s.longitudinal.toFixed(1)}°; planning range is 30–60°.`, 'warning',s.id);
    if(!isTop && !isSub && s.elevation>(gid==='LRS'?25:20))add(`elev-${gid}`,`${s.name}: elevation`,`Elevation is ${s.elevation.toFixed(1)}°; lower the speaker below ${gid==='LRS'?25:20}°.`, 'warning',s.id);
    if(!isTop && !isSub && top.length && s.z>lowestTop*(gid==='LRS'?0.75:0.7))add(`sep-${gid}`,`${s.name}: height separation`,'The ear-level speaker is high relative to the lowest overhead. Review vertical separation.', 'warning',s.id);
    if(!pointInRoom(p.room,s))add(`bounds-${s.independentPositions?s.id:gid}`,`${s.id} is outside the room`,'Move the speaker’s acoustic centre inside the floor plan and below the local ceiling.', 'error',s.id);
    if(s.distance<0.01)add(`zero-${gid}`,`${s.name} overlaps the listener`,'Separate the speaker from the listening position.', 'error',s.id);
    if(s.distance>5)add(`distance-${gid}`,`${s.name}: long listening distance`,`${s.distance.toFixed(2)} m exceeds the selected planning benchmark of 5 m listening distance.`, 'warning',s.id);
    if(s.delay>10)add(`delay-${gid}`,`${s.name}: delay spread`,`The design requires ${s.delay.toFixed(2)} ms of added delay, above the selected 10 ms planning benchmark.`, 'warning',s.id);
    if(s.margin!==null && s.margin<3)add(`spl-${gid}`,`${s.name}: ${s.margin<0?'SPL shortfall':'limited SPL reserve'}`,`Estimated continuous SPL ${s.maxSPL.toFixed(1)} dB vs target ${s.target.toFixed(1)} dB (${s.margin>=0?'+':''}${s.margin.toFixed(1)} dB).`, s.margin<0?'error':'warning',s.id);
    if(s.spec?.type==='passive' && !s.amp)add(`amp-missing-${gid}`,`${s.name}: amplifier needed`,'Select an amplifier to check power delivery.', 'info',s.id);
    if(s.amp && s.watts===null)add(`amp-range-${gid}`,`${s.name}: amplifier rating unavailable`,'The selected mode has no supported power rating at this impedance.', 'warning',s.id);
    if(s.ampMargin!==null && s.ampMargin<0)add(`amp-${gid}`,`${s.name}: amplifier power shortfall`,`Available output is ${s.watts.toFixed(0)} W; required output is ${s.powerRequired} W.`, 'error',s.id);
  }
  const missing=speakers.filter(s=>!s.spec);
  if(missing.length)add('models','Equipment selection incomplete',`${missing.length} channels need a speaker model before headroom can be assessed.`, 'info');
  const l=speakers.find(s=>s.id==='L'), w=speakers.find(s=>s.id==='Lw'), side=speakers.find(s=>s.id==='Ls'),rear=speakers.find(s=>s.id==='Lrs');
  if(l&&w&&(w.azimuth-l.azimuth<15||w.azimuth-l.azimuth>25))add('wide-gap','Front wide spacing','The selected planning guidance uses 15–25° between the main and front wide speakers.');
  if(w&&side&&side.azimuth-w.azimuth<30)add('wide-side','Wide / surround spacing','The selected planning guidance uses at least 30° between front wides and side surrounds.');
  if(side&&rear&&rear.azimuth-side.azimuth<30)add('side-rear','Side / rear spacing','The selected planning guidance uses at least 30° between side and rear surrounds.');
  const workbook=needsNumericalModes(p.room)?null:workbookFeedback(p,speakers);if(!workbook)return warnings;
  const retained=warnings.filter(w=>w.key==='volume'||w.key==='models'||/^(bounds|zero|distance|delay|amp-missing|amp-range|handedness)-/.test(w.key)).map(w=>({...w,category:'App checks'}));
  if(workbook.errors.length)retained.push({key:'rules-unmapped',title:'Reference feedback incomplete',detail:workbook.errors.map(e=>e.id+': '+e.error).join('; '),severity:'error',category:'App checks'});
  return [...retained,...workbook.warnings];
}

export function roomModes(p,upper) {
  if(needsNumericalModes(acousticRoom(p)))return numericalModes(p,upper??Infinity);
  upper??=300;
  const {length:l,width:w,height:h}=acousticRoom(p), c=calculationSpeed(p,'modes');
  // Keep analysis bounded for very large rooms; the UI states the 20-order limit.
  const limits=[l,w,h].map(d=>Math.min(20,Math.ceil(upper*2*d/c)));
  const modes=[];
  for(let x=0;x<=limits[0];x++)for(let y=0;y<=limits[1];y++)for(let z=0;z<=limits[2];z++){
    const nonzero=!!x+!!y+!!z;
    if(!nonzero)continue;
    const f=c/2*Math.hypot(x/l,y/w,z/h);
    if(f>upper)continue;
    const type=nonzero===1?'axial':nonzero===2?'tangential':'oblique';
    modes.push({f,x,y,z,type,axis:nonzero===1?(x?'length':y?'width':'height'):null,weight:1/2**(nonzero-1)});
  }
  return modes.sort((a,b)=>a.f-b.f);
}

export function reflections(s,p) {
  const offset=p.advanced?.roomOverride?.enabled?p.advanced.roomOverride.frontOffset:0;p=acousticProject(p);s={...s,y:s.y+offset};
  if(needsNumericalModes(p.room)||s.mount)return surfaceReflections(s,p.listener,p.room,calculationSpeed(p,'reflections'));
  const d=geometry(s,p).distance,l=p.listener,c=calculationSpeed(p,'reflections');
  const mirrored={
    'Front wall':{...s,y:-s.y},'Rear wall':{...s,y:2*p.room.length-s.y},
    'Left wall':{...s,x:-p.room.width-s.x},'Right wall':{...s,x:p.room.width-s.x},
    'Floor':{...s,z:-s.z},'Ceiling':{...s,z:2*p.room.height-s.z}
  };
  return Object.entries(mirrored).map(([boundary,im])=>{
    const path=Math.hypot(im.x-l.x,im.y-l.y,im.z-l.z),delta=path-d;
    const delay=delta/c*1000;
    const distance=boundary==='Front wall'?s.y:boundary==='Rear wall'?p.room.length-s.y:boundary==='Left wall'?s.x+p.room.width/2:boundary==='Right wall'?p.room.width/2-s.x:boundary==='Floor'?s.z:p.room.height-s.z;
    return {boundary,path,direct:d,spreading:path>0?Math.min(1,d/path):0,delta,delay,cancellation:delta>1e-8?c/(2*delta):null,sbir:distance>1e-8?c/(4*distance):null,distance};
  });
}
export function combResponse(f,delayMs,coefficient=0.7) {
  return 10*Math.log10(Math.max(1e-12,1+coefficient**2+2*coefficient*Math.cos(2*Math.PI*f*delayMs/1000)));
}
export function sampleCombResponse(upper,delayMs,coefficient){
  if(![1000,2000,20000].includes(upper)||!finite(delayMs,0,100)||!finite(coefficient,0,1))throw Error('Invalid comb response range.');
  const count=Math.max(900,Math.min(24000,Math.ceil((upper-20)*delayMs/1000*12)+1));
  return Array.from({length:count},(_,i)=>{const f=20+(upper-20)*i/(count-1);return {f,db:combResponse(f,delayMs,coefficient)};});
}
export function effectiveReflection(p,speaker){
  const custom=p.advanced?.reflectionSource!=='boundary',r=custom?null:reflections(speaker,p).find(r=>r.boundary===p.advanced.reflectionBoundary||r.surfaceId===p.advanced.reflectionBoundary),delay=custom?p.reflection.delay:r?.delay??0;
  const coefficient=custom||p.advanced?.reflectionAttenuation==='manual'?p.reflection.coefficient:(r?.spreading??0)*(p.advanced?.surfaceReflection??.7);
  return {delay,coefficient,boundary:custom?'Custom delay':r?.boundary,spreading:r?.spreading??null,firstNull:delay>1e-8?500/delay:null,spacing:delay>1e-8?1000/delay:null};
}
export function measuredAverages(p) {
  return BANDS.map((_,i)=>{
    const vals=p.measurements.map(row=>row[i]).filter(v=>finite(v,0.001,30));
    return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null;
  });
}
export function effectiveRT(p) {return measuredAverages(p)[2]??(p.advanced?.rtEstimateMode==='reference'?referenceRTForRoom(acousticRoom(p)):p.rt60);}
export function rtLimits(p) {
  const room=acousticRoom(p),volume=roomMetrics(room).volume,t=referenceRTForRoom(room),lower500=Math.max(.032*volume**.3412,0),upper500=.0779*volume**.2822+.05;
  return BANDS.map((f,i)=>({f,reference:t,lower:Math.max(0,lower500*[1,1,1,.85,.7,.55,.4][i]),upper:upper500*[1.53,1.21,1,.98,.98,.96,.88][i]}));
}
export function commissioningDelays(p,speakers) {
  const vals=speakers.map(s=>({id:s.id,value:finite(p.measuredDelays[s.id],0,1e5)?p.measuredDelays[s.id]:s.distance/calculationSpeed(p,'commissioning')*1000+(s.latency||0),measured:finite(p.measuredDelays[s.id],0,1e5)}));
  const max=Math.max(...vals.map(s=>s.value),0);
  return vals.map(s=>({...s,delay:max-s.value}));
}

export function validateProject(p,{snapshot=false}={}) {
  if(!p || typeof p!=='object' || p.schemaVersion!==1)throw Error('This file is not a supported Room Designer project.');
  if(typeof p.name!=='string' || p.name.length>200)throw Error('The project name is invalid.');
  if(!LAYOUTS.includes(p.layout))throw Error('The channel layout is not supported.');
  if(!['metric','imperial'].includes(p.units))throw Error('The project units are invalid.');
  if(!p.room || !['length','width','height'].every(k=>finite(p.room[k],0.5,100)))throw Error('Room dimensions must be between 0.5 and 100 metres.');
  assertRoomGeometry(p.room);
  if(p.room.outline){const b=roomBounds(p.room);if(Math.abs(p.room.width-(b.maxX-b.minX))>1e-6||Math.abs(p.room.length-(b.maxY-b.minY))>1e-6)throw Error('Room extents do not match the saved floor plan.');}
  if(!p.listener || !pointInRoom(p.room,p.listener))throw Error('The listener must be inside the room and below the local ceiling.');
  for(const [k,min,max] of [['monitoring',50,100],['headroom',0,40],['surroundOffset',0,10],['speed',300,380],['commissioningSpeed',300,380],['radius',0.1,50],['ceilingInset',0,10],['rt60',0.01,10]])if(!finite(p[k],min,max))throw Error(`The project’s ${k} value is invalid.`);
  if(!Array.isArray(p.speakers)||p.speakers.length>30||p.speakers.length<1||!p.speakers.some(s=>s.enabled))throw Error('The speaker list is invalid.');
  const groupIds=new Set(['C','LR','LW','LS','LRS','LTF','LTM','LTR','LFE','BM','LFH','LRH','LS1','LS2','LRS1','LRS2']);
  const labels=new Set();const ids=new Set();
  for(const s of p.speakers){
    if(!groupIds.has(s.id)||ids.has(s.id))throw Error('The speaker group identifiers are invalid.');ids.add(s.id);
    if(typeof s.name!=='string'||s.name.length>200||!['x','y','z'].every(k=>finite(s[k],-200,200)) || !finite(s.gain,0,4)||!finite(s.latency,0,10000)||typeof s.enabled!=='boolean')throw Error('A speaker has invalid parameters.');
    if(!Array.isArray(s.labels)||s.labels.length<1||s.labels.length>6||s.labels.some(l=>typeof l!=='string'||!/^\w{1,10}$/.test(l)||labels.has(l)))throw Error('Speaker channel labels are invalid.');
    if(s.mirrorPair!==undefined&&typeof s.mirrorPair!=='boolean')throw Error('The subwoofer arrangement is invalid.');
    if(s.independentPositions!==undefined){if(!s.independentPositions||typeof s.independentPositions!=='object'||Array.isArray(s.independentPositions)||Object.keys(s.independentPositions).length!==s.labels.length||s.labels.some(id=>!s.independentPositions[id]||!['x','y','z'].every(k=>finite(s.independentPositions[id][k],-200,200))))throw Error('Independent channel positions are invalid.');}
    if(s.mirrorFrame&&(!finite(s.mirrorFrame.yaw,-180,180)||!finite(s.mirrorFrame.x,-100,100)||!finite(s.mirrorFrame.y,-100,100)))throw Error('Speaker symmetry axis is invalid.');
    if(s.mounts){if(typeof s.mounts!=='object'||Array.isArray(s.mounts)||Object.keys(s.mounts).length>s.labels.length)throw Error('Speaker mounts are invalid.');for(const [id,m]of Object.entries(s.mounts)){if(!s.labels.includes(id)||!m||!['wall','flush'].includes(m.type)||typeof m.wallId!=='string'||!finite(m.offset,0,200)||!finite(m.z,0,100)||!finite(m.standOff??0,0,5))throw Error('Speaker mount dimensions are invalid.');}}
    if(s.subSettings!==undefined){if(!['LFE','BM'].includes(s.id)||!s.subSettings||typeof s.subSettings!=='object'||Array.isArray(s.subSettings))throw Error('Subwoofer settings are invalid.');for(const [id,v]of Object.entries(s.subSettings))if(!s.labels.includes(id)||!v||!finite(v.gainDb,-30,12)||!finite(v.delayMs,0,100)||![1,-1].includes(v.polarity)||!finite(v.lowpass,20,300)||typeof v.enabled!=='boolean')throw Error('Subwoofer settings are invalid.');}
    s.labels.forEach(l=>labels.add(l));
  }
  updateMountPositions(p);
  if(!Array.isArray(p.customSpeakers)||p.customSpeakers.length>500||!Array.isArray(p.customAmps)||p.customAmps.length>500)throw Error('The custom equipment list is invalid.');
  for(const s of p.customSpeakers){
    if(typeof s.id!=='string'||!/^custom-spk-[a-zA-Z0-9-]+$/.test(s.id)||typeof s.name!=='string'||s.name.length>200||!['active','passive'].includes(s.type)||!['monitor','subwoofer'].includes(s.role))throw Error('A custom speaker is invalid.');
    if(s.type==='active'?!finite(s.peakSPL,40,180):!finite(s.power,0.1,1e5)||!finite(s.sensitivity,30,150)||!finite(s.impedance,0.1,100)||!finite(s.sensitivityCorrection??0,-20,20))throw Error('Custom speaker specifications are invalid.');
  }
  for(const a of p.customAmps){
    if(typeof a.id!=='string'||!/^custom-amp-[a-zA-Z0-9-]+$/.test(a.id)||typeof a.name!=='string'||a.name.length>200||!a.stereo||!a.bridged)throw Error('A custom amplifier is invalid.');
    for(const ratings of [a.stereo,a.bridged])for(const [z,v] of Object.entries(ratings))if(!['2','4','8','16'].includes(z)||!finite(v,0.01,1e6))throw Error('Custom amplifier ratings are invalid.');
  }
  if(!Array.isArray(p.measurements)||p.measurements.length>100||p.measurements.some(r=>!Array.isArray(r)||r.length!==7||r.some(v=>v!==null&&!finite(v,0.001,30))))throw Error('RT60 measurements are invalid.');
  if(!Array.isArray(p.comparison)||p.comparison.length!==7||p.comparison.some(v=>v!==null&&!finite(v,0.001,30)))throw Error('RT60 comparison values are invalid.');
  if(!Array.isArray(p.checklist)||p.checklist.some(v=>typeof v!=='boolean')||typeof p.notes!=='string'||p.notes.length>100000)throw Error('Commissioning notes are invalid.');
  if(!p.measuredDelays||Object.values(p.measuredDelays).some(v=>!finite(v,0,1e5)))throw Error('Measured delays are invalid.');
  if(!p.reflection||!finite(p.reflection.delay,0.01,100)||!finite(p.reflection.coefficient,0,1))throw Error('Reflection parameters are invalid.');
  if(!Array.isArray(p.trace)||p.trace.length>10000||p.trace.some(v=>!finite(v.f,1,100000)||!finite(v.spl,-200,250)))throw Error('The spectrum trace is invalid.');
  if(typeof p.targetCurve!=='string'||p.targetCurve.length>300||!finite(p.calibrationSPL,0,150))throw Error('Calibration details are invalid.');
  if(!p.roomContact||Object.values(p.roomContact).some(v=>typeof v!=='string'||v.length>500))throw Error('Room contact details are invalid.');
  upgradeProject(p);const a=p.advanced;
  if(!p.numerical||!Number.isFinite(p.numerical.meshSize)||p.numerical.meshSize<=0||!Number.isSafeInteger(p.numerical.maxModes)||p.numerical.maxModes<1||!Number.isFinite(p.numerical.upper)||p.numerical.upper<=0)throw Error('Numerical mode settings need positive spacing, a positive whole mode count and a positive upper frequency.');
  const ab=p.compareAB,area=p.listeningArea;
  if(!ab||typeof ab!=='object'||!['overlay','difference'].includes(ab.display)||typeof ab.normalise!=='boolean')throw Error('A/B comparison settings are invalid.');
  for(const slot of ['A','B']){const record=ab[slot];if(record===null)continue;if(snapshot)throw Error('Nested A/B snapshots are not supported.');if(!record||typeof record.name!=='string'||record.name.length>120||typeof record.date!=='string'||record.date.length>50||!record.project||record.project.compareAB!==undefined)throw Error('A/B snapshot is invalid.');validateProject(record.project,{snapshot:true});delete record.project.compareAB;}
  if(!area||!finite(area.width,.1,20)||!finite(area.depth,.1,20)||![3,5,7].includes(area.grid)||!finite(area.frequency,20,200)||!finite(area.decay,.05,3)||!['subs','mains','both'].includes(area.sources))throw Error('Listening-area settings are invalid.');
  if(p.traceInfo!==undefined&&(!p.traceInfo||typeof p.traceInfo.name!=='string'||p.traceInfo.name.length>300||typeof p.traceInfo.date!=='string'||p.traceInfo.date.length>50))throw Error('Spectrum trace metadata is invalid.');
  if(!finite(a.confidence,.8,.9999)||!['workbook','two-sided','student'].includes(a.statsMode)||!['individual','paired'].includes(a.delayMode)||!['time','distance'].includes(a.arrivalEntry)||!['height','width'].includes(a.ratioView)||!['both','workbook','itu','measured'].includes(a.rtReference))throw Error('Advanced options are invalid.');
  if(!['studio','home'].includes(a.dolbyProfile))throw Error('Dolby reference is invalid.');
  if(!['engineering','workbook'].includes(a.analysisMethod)||typeof a.linkPropagationSpeed!=='boolean'||!['reference','estimate'].includes(a.rtEstimateMode)||!['manual','distance'].includes(a.reflectionAttenuation)||!finite(a.surfaceReflection,0,1)||![1000,2000,20000].includes(a.reflectionMaxFrequency))throw Error('Calculation methods are invalid.');
  if(a.temperature!==undefined&&!finite(a.temperature,-20,60)||a.speedOrigin!==undefined&&!['manual','temperature'].includes(a.speedOrigin))throw Error('Sound-speed assumptions are invalid.');
  for(const room of [a.trial,a.roomOverride])if(!room||!['length','width','height'].every(k=>finite(room[k],.5,100)))throw Error('Advanced room dimensions are invalid.');
  if(!finite(a.roomOverride.frontOffset,-100,100)||typeof a.roomOverride.enabled!=='boolean'||typeof a.expMode!=='boolean'||typeof a.passiveAdvanced!=='boolean'||typeof a.showBolt!=='boolean'||typeof a.highlightRT!=='boolean'||!finite(a.boundarySetback,0,10)||!['workbook','circle'].includes(a.placementMethod))throw Error('Advanced state is invalid.');
  const boundaries=['Front wall','Rear wall','Left wall','Right wall','Floor','Ceiling'],reflectionBoundaries=[...boundaries,...roomSurfaces(acousticRoom(p)).flatMap(s=>[s.id,s.name])],bc=a.boundaryCompare;
  if(!['custom','boundary'].includes(a.reflectionSource)||!reflectionBoundaries.includes(a.reflectionBoundary)||!bc||!['cutoffA','cutoffB'].every(k=>finite(bc[k],1,1000))||!['widthA','widthB'].every(k=>finite(bc[k],.01,5))||!finite(bc.absorption,0,1)||!['boundaryA','boundaryB'].every(k=>boundaries.includes(bc[k]))||!['speakerA','speakerB'].every(k=>typeof bc[k]==='string'&&/^\w{1,10}$/.test(bc[k]))||Object.values(p.roomDetails).some(v=>typeof v!=='string'||v.length>500))throw Error('Advanced inputs are invalid.');
  return p;
}
