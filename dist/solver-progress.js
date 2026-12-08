// Fractions describe completed solver work, not an estimated fraction of running time.
export function createProgressReporter(onProgress=()=>{},cancelled=()=>false,clock=()=>Date.now()){
 const started=clock();let lastSent=-Infinity,state={fraction:0};
 return update=>{
  if(cancelled())throw Error('Calculation cancelled.');
  const changed=update.stage!==undefined&&update.stage!==state.stage;
  if(changed)state={fraction:state.fraction,nodes:state.nodes,elements:state.elements};
  state={...state,...update,fraction:Math.max(state.fraction,Math.min(1,Math.max(0,update.fraction??state.fraction)))};
  const now=clock();if(changed||now-lastSent>=100||state.fraction===1){onProgress({...state,elapsedSeconds:(now-started)/1000});lastSent=now;}
  return state;
 };
}
export function elapsedTime(seconds){
 const total=Math.max(0,Math.floor(seconds)),s=String(total%60).padStart(2,'0'),m=Math.floor(total/60);
 return m<60?`${m}:${s}`:`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}:${s}`;
}
export function progressReadout(progress={},seconds=0){
 const percent=Math.floor(Math.max(0,Math.min(1,progress.fraction||0))*100),counts=[];
 if(progress.nodes)counts.push(`${progress.nodes.toLocaleString()} nodes`);
 if(progress.elements)counts.push(`${progress.elements.toLocaleString()} elements`);
 return {percent,title:`${progress.stage||'Starting solver'} · ${percent}%`,detail:[progress.detail,...counts].filter(Boolean).join(' · '),elapsed:`Elapsed ${elapsedTime(seconds)} · no time limit · cancel at any time`};
}
