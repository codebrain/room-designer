import {acousticProject,expandSpeakers} from './model.js';
import {calculationSpeed} from './calculation-policy.js';
import {modePressure} from './mode-field.js';
import {isSubGroup,subSettings} from './subwoofers.js';
import {pointInRoom,roomMetrics,roomFrame,needsNumericalModes} from './room-geometry.js';
import {numericalResult} from './numerical-results.js';
import {locateInMesh,interpolatedValue} from './fem-mesh.js';
const db=(re,im)=>20*Math.log10(Math.max(1e-8,Math.hypot(re,im)));
export function listeningPoints(p){
 const a=p.listeningArea,points=[],excluded=[],frame=roomFrame(p.room);
 for(let row=0;row<a.grid;row++)for(let col=0;col<a.grid;col++){
  const across=(col/(a.grid-1)-.5)*a.width,back=(row/(a.grid-1)-.5)*a.depth,point={id:row===(a.grid>>1)&&col===(a.grid>>1)?'MLP':`P${row*a.grid+col+1}`,row,col,x:p.listener.x+across*frame.right[0]+back*frame.rear[0],y:p.listener.y+across*frame.right[1]+back*frame.rear[1],z:p.listener.z};
  (pointInRoom(p.room,point)?points:excluded).push(point);
 }return {points,excluded};
}
export function modalBasis(room,c){
 const cutoff=Math.min(400,c*20/(2*Math.max(room.length,room.width,room.height)));
 if(cutoff<250)throw Error('This listening-area model needs room dimensions below '+(c*20/500).toFixed(1)+' m. Use measured A/B traces for larger rooms.');
 const modes=[],counts=[room.length,room.width,room.height].map(d=>Math.min(20,Math.floor(2*cutoff*d/c)));
 for(let x=0;x<=counts[0];x++)for(let y=0;y<=counts[1];y++)for(let z=0;z<=counts[2];z++){
  const f=c/2*Math.hypot(x/room.length,y/room.width,z/room.height);if(f>cutoff+1e-9)continue;
  modes.push({x,y,z,f,weight:(x?2:1)*(y?2:1)*(z?2:1)});
 }if(modes.length>5000)throw Error('This enclosure exceeds the 5,000-mode listening-area budget. Use measured A/B traces.');
 return {modes,cutoff};
}
export function sourceFilter(f,settings){
 const ratio=f/settings.lowpass,d=1-ratio*ratio,j=Math.SQRT2*ratio,den=d*d+j*j,phase=-2*Math.PI*f*settings.delayMs/1000,gain=10**(settings.gainDb/20)*settings.polarity;
 const re=d/den,im=-j/den;return {re:gain*(re*Math.cos(phase)-im*Math.sin(phase)),im:gain*(re*Math.sin(phase)+im*Math.cos(phase))};
}
export function modalResponses({room,c,modes,sources,points,frequencies,decay}){
 const volume=roomMetrics(room).volume,scale=c*c/(Math.PI*volume),damping=3*Math.log(10)/(Math.PI*decay),numerical=modes[0]?.type==='numerical';
 const shapes=point=>{const location=numerical?locateInMesh(modes[0].mesh,[point.x,point.y,point.z]):null;if(numerical&&!location)throw Error('An analysis point could not be located in the numerical mesh.');return modes.map(m=>numerical?interpolatedValue(m.values,location):modePressure(m,room,[point.x,point.y,point.z]));};
 const sourceShapes=sources.map(shapes),receiverShapes=points.map(shapes);
 const traces=points.map(()=>[]);
 for(const f of frequencies){const sr=new Float64Array(modes.length),si=new Float64Array(modes.length);
  for(let i=0;i<sources.length;i++){const filter=sources[i].settings?sourceFilter(f,sources[i].settings):{re:1,im:0};for(let n=0;n<modes.length;n++){sr[n]+=sourceShapes[i][n]*filter.re;si[n]+=sourceShapes[i][n]*filter.im;}}
  const hr=new Float64Array(modes.length),hi=new Float64Array(modes.length);
  for(let n=0;n<modes.length;n++){const m=modes[n],d=m.f*m.f-f*f,j=damping*f,den=d*d+j*j,k=scale*(numerical?volume:m.weight)/den;hr[n]=k*(sr[n]*d+si[n]*j);hi[n]=k*(si[n]*d-sr[n]*j);}
  for(let i=0;i<points.length;i++){let re=0,im=0;for(let n=0;n<modes.length;n++){re+=receiverShapes[i][n]*hr[n];im+=receiverShapes[i][n]*hi[n];}traces[i].push({f,spl:db(re,im)});}
 }return traces;
}
export function spatialSummary(traces){
 if(!traces.length)return [];
 return traces[0].map((r,i)=>{const values=traces.map(t=>t[i].spl),min=Math.min(...values),max=Math.max(...values),mean=10*Math.log10(values.reduce((sum,v)=>sum+10**(v/10),0)/values.length);return {f:r.f,min,max,mean,spread:max-min};});
}
export function analyzeListeningArea(project){
 const p=acousticProject(project),area=project.listeningArea,c=calculationSpeed(project,'modes'),numerical=needsNumericalModes(p.room),result=numerical?numericalResult(p.room,c):null;
 if(numerical&&!result)throw Error('Calculate the numerical room modes for this geometry in Analyse / Room modes first.');
 const {modes,cutoff}=numerical?{modes:[{id:'constant',f:0,type:'numerical',values:result.constant,mesh:result.mesh},...result.modes],cutoff:result.coverage}:modalBasis(p.room,c),maxFrequency=numerical?Math.min(200,Math.floor(cutoff/1.5)):200,all=expandSpeakers(project),offset=p.listener.y-project.listener.y;
 if(maxFrequency<40)throw Error('Calculate more numerical modes to support listening-area response (at least 60 Hz modal coverage).');
 if(area.frequency>maxFrequency)throw Error(`The current numerical basis supports response through ${maxFrequency} Hz. Lower the map frequency or calculate more modes with a higher frequency limit.`);
 const sources=all.filter(s=>area.sources==='subs'?isSubGroup(s):area.sources==='mains'?s.groupId==='LR':isSubGroup(s)||s.groupId==='LR').map(s=>({...s,y:s.y+offset,settings:{...(isSubGroup(s)?subSettings(s,s.id):{gainDb:0,delayMs:0,polarity:1,lowpass:Infinity,enabled:true}),delayMs:(isSubGroup(s)?subSettings(s,s.id).delayMs:0)+(s.latency||0)}})).filter(s=>!s.settings||s.settings.enabled);
 if(!sources.length)throw Error('No enabled '+(area.sources==='subs'?'subwoofers':'sources')+' in this project. Add or enable a subwoofer, or choose the mains.');
 if(sources.some(s=>!pointInRoom(p.room,s)))throw Error('Move the analysis sources inside the acoustic enclosure and below its local ceiling.');
 const {points:working,excluded}=listeningPoints(project),points=[],near=[];
 for(const point of working){const q={...point,y:point.y+offset};if(!pointInRoom(p.room,q)){excluded.push(point);continue;}if(sources.some(s=>Math.hypot(s.x-q.x,s.y-q.y,s.z-q.z)<.5)){near.push(point);continue;}points.push(q);}
 if(!points.some(p=>p.id==='MLP'))throw Error('The main listening position must be inside the acoustic enclosure and at least 0.5 m from every analysis source.');
 const base=Array.from({length:97},(_,i)=>20*(maxFrequency/20)**(i/96)),frequencies=[...new Set([...base,area.frequency])].sort((a,b)=>a-b),traces=modalResponses({room:p.room,c,modes,sources,points,frequencies,decay:area.decay}),summary=spatialSummary(traces),main=points.findIndex(p=>p.id==='MLP'),slice=frequencies.indexOf(area.frequency),band=summary.filter(s=>base.includes(s.f));
 return {points:points.map((q,i)=>({...q,y:q.y-offset,trace:traces[i],level:traces[i][slice].spl})),excluded,near,sources,summary,main:traces[main],cutoff,maxFrequency,numerical,modes:modes.length,frequency:area.frequency,spread:summary[slice].spread,mean:summary[slice].mean,worstSpread:Math.max(...band.map(s=>s.spread)),meanSpread:band.reduce((sum,s)=>sum+s.spread,0)/band.length};
}
