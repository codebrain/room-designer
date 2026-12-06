const copy=v=>JSON.parse(JSON.stringify(v));
export const defaultComparison=()=>({A:null,B:null,normalise:false,display:'overlay'});
export const defaultListeningArea=()=>({width:1.2,depth:.8,grid:3,frequency:63,decay:.3,sources:'subs'});
export function captureComparison(project,name,date=new Date().toISOString()){
 const snapshot=copy(project);delete snapshot.compareAB;
 return {name:name.slice(0,120),date,project:snapshot};
}
export function restoreComparison(project,slot){const record=project.compareAB[slot];if(!record)throw Error('Capture '+slot+' first.');return {...copy(record.project),compareAB:copy(project.compareAB)};}
export function parseSpectrumText(text){
 const byFrequency=new Map();
 for(const line of text.split(/\r?\n/)){if(!/^\s*[+\-\d.]/.test(line))continue;const fields=line.trim().split(/[,;\t\s]+/);if(fields.length<2)continue;const [f,spl]=fields.map(Number);if(Number.isFinite(f)&&Number.isFinite(spl)&&f>=1&&f<=100000&&spl>=-200&&spl<=250)byFrequency.set(f,{f,spl});}
 const trace=[...byFrequency.values()].sort((a,b)=>a.f-b.f);
 if(trace.length<2)throw Error('No usable frequency / SPL data. Use at least two distinct numeric frequencies.');
 if(!trace.some(v=>v.f>=20&&v.f<=20000))throw Error('The trace has no points between 20 Hz and 20 kHz.');
 if(trace.length<=10000)return trace;
 return Array.from({length:10000},(_,i)=>trace[Math.round(i*(trace.length-1)/9999)]);
}
export function interpolateTrace(trace,f){
 if(!trace.length||f<trace[0].f||f>trace.at(-1).f)return null;
 let lo=0,hi=trace.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(trace[mid].f<=f)lo=mid;else hi=mid;}
 const a=trace[lo],b=trace[hi];if(a.f===f||a.f===b.f)return a.spl;return a.spl+(b.spl-a.spl)*Math.log(f/a.f)/Math.log(b.f/a.f);
}
export function compareTraces(a,b,normalise=false){
 if(a.length<2||b.length<2)return null;const low=Math.max(20,a[0].f,b[0].f),high=Math.min(20000,a.at(-1).f,b.at(-1).f);if(low>=high)return null;
 const rows=Array.from({length:241},(_,i)=>{const f=i===240?high:low*(high/low)**(i/240);return {f,a:interpolateTrace(a,f),b:interpolateTrace(b,f)};});
 const offset=normalise?rows.reduce((sum,r)=>sum+r.a-r.b,0)/rows.length:0;
 for(const r of rows){r.b+=offset;r.delta=r.b-r.a;}
 const mean=rows.reduce((n,r)=>n+r.delta,0)/rows.length,rms=Math.sqrt(rows.reduce((n,r)=>n+r.delta**2,0)/rows.length),max=Math.max(...rows.map(r=>Math.abs(r.delta)));
 return {rows,offset,mean,rms,max,low,high};
}
