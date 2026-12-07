import {acousticRoom,clone,toDisplay,toMetres,roomModes} from './model.js';
import {needsNumericalModes,roomMetrics} from './room-geometry.js';
import {numericalKey,numericalResult,storeNumericalResult} from './numerical-results.js';
import {calculationSpeed} from './calculation-policy.js';
import {escapeHTML as esc} from './response-chart.js';
let serial=0;
export function createNumericalTools(api){
 let worker=null,job=null,progress=null,error='',errorKey=null,comparison=null;
 const p=()=>api.project(),room=()=>acousticRoom(p()),speed=()=>calculationSpeed(p(),'modes'),result=()=>numericalResult(room(),speed());
 function beforeRender(){const key=numericalKey(room(),speed());if(errorKey&&errorKey!==key){error='';errorKey=null;}if(job&&job.key!==key){worker?.terminate();worker=null;job=null;progress=null;error='The room or sound speed changed. Calculate the updated geometry.';errorKey=key;}}
 function status(){
  if(job)return `${progress?.stage||'Starting solver'}${progress?.iteration?' · '+progress.iteration+' / '+progress.iterations:''}`;
  if(error)return error;const r=result();return r?`${r.modes.length} modes · through ${r.coverage.toFixed(1)} Hz${r.countLimited?' (mode-count limit)':''} · ${r.statistics.nodes.toLocaleString()} nodes · ${r.statistics.seconds.toFixed(1)} s`:'No numerical result for this geometry. Calculate to inspect the actual room modes.';
 }
 function panel(){
  const project=p(),r=result(),comparison=r?.convergence,settings=project.numerical,unit=project.units==='imperial'?'ft':'m',custom=needsNumericalModes(room());
  return `<section class="panel numerical-panel"><div class="panel-header"><div><h2>3D numerical room modes</h2><p class="hint">${custom?'Rigid enclosure with the actual floor plan and ceiling plane.':'Optional numerical cross-check; rectangular analysis retains its analytical solution.'}</p></div><div class="row wrap"><button class="btn-primary" data-numerical-action="start" ${job?'disabled':''}>${r?'Recalculate modes':'Calculate modes'}</button>${job?'<button data-numerical-action="cancel">Cancel</button>':''}</div></div><div class="panel-pad"><div class="numerical-progress" role="status" aria-live="polite"><span data-numerical-status>${esc(status())}</span><progress max="1" value="${progress?.fraction||0}" ${job?'':'hidden'}></progress></div><details class="ui-disclosure"><summary>Solver settings & accuracy</summary><div class="disclosure-body"><div class="fields3">${[['meshSize','Mesh spacing ('+unit+')',toDisplay(settings.meshSize,project.units),toDisplay(.15,project.units),toDisplay(2,project.units),'any'],['maxModes','Maximum modes',settings.maxModes,8,160,1],['upper','Upper frequency (Hz)',settings.upper,40,400,1]].map(([key,label,value,min,max,step])=>`<label class="field"><span>${label}</span><input class="input" type="number" data-numerical-setting="${key}" value="${value}" min="${min}" max="${max}" step="${step}" aria-label="${label}" required></label>`).join('')}</div><p class="hint">Linear tetrahedral finite elements with consistent mass. Mesh spacing is a target, not an accuracy guarantee. Compare a finer mesh before relying on frequencies or pressure patterns. Smaller elements use more memory; the browser budget is 18,000 nodes / 95,000 elements. Up to the requested mode count is retained.</p>${r?`<div class="row wrap"><button data-numerical-action="refine" ${job||r.settings.meshSize<=.150001?'disabled':''}>Compare a finer mesh</button><button data-numerical-action="csv">Export modes CSV</button></div><p class="hint">Calculated spacing: ${toDisplay(r.settings.meshSize,project.units).toFixed(3)} ${unit} · longest element edge: ${toDisplay(r.mesh.maxEdge,project.units).toFixed(3)} ${unit} · maximum eigenpair residual: ${r.statistics.maxResidual.toExponential(2)}. Residual measures algebraic convergence, not physical accuracy.</p>`:''}
   ${r?`<div class="numerical-result-notes"><p>Calculated spectrum through <strong>${r.coverage.toFixed(1)} Hz</strong>${r.countLimited?' · mode-count limit reached':''}${r.rejected?' · higher modes did not meet the residual threshold':''}. ${custom?'Numerical modes have no general axial/tangential/oblique classification.':''}</p><p class="hint">This is a lossless, rigid-boundary eigenmode solution. Finite levels in listening-area graphs use the separately entered uniform decay assumption. Wall construction, absorption, resonators and damping are not inferred from the shape.</p>${comparison?`<p class="${comparison.maxChange>2?'notice':'hint'}">Mesh comparison: ${comparison.count} lowest ordered frequencies changed by up to ${comparison.maxChange.toFixed(2)}% (${comparison.before.toFixed(3)} → ${comparison.after.toFixed(3)} m spacing). Closely spaced modes may mix or exchange order; compare their combined pressure patterns.</p>`:'<p class="hint">Mesh convergence has not yet been checked for this geometry.</p>'}${!custom?rectangularCheck(r):''}</div>`:''}</div></details></div></section>`;
 }
 function rectangularCheck(r){const exact=roomModes(p(),r.upper),count=Math.min(12,exact.length,r.modes.length),error=Math.max(...r.modes.slice(0,count).map((m,i)=>Math.abs(m.f/exact[i].f-1)*100));return `<p class="hint">Rectangular benchmark: first ${count} ordered frequencies differ from the analytical solution by up to ${error.toFixed(2)}%. This comparison checks the numerical mesh; analytical results remain active.</p>`;}
 function start(refine=false){
  if(worker)return;const project=p(),snapshot=clone(room()),c=speed(),prior=result(),settings={...project.numerical,speed:c};for(const el of document.querySelectorAll('[data-numerical-setting]')){if(!el.checkValidity()||el.value===''){el.reportValidity();return;}settings[el.dataset.numericalSetting]=el.dataset.numericalSetting==='meshSize'?toMetres(Number(el.value),project.units):Number(el.value);}
  if(refine&&prior)settings.meshSize=Math.max(.15,prior.settings.meshSize*.85);
  api.mutate(()=>project.numerical={meshSize:settings.meshSize,maxModes:settings.maxModes,upper:settings.upper},{repaint:false});
  const identity=++serial;job={id:identity,key:numericalKey(snapshot,c)};progress={stage:'Starting background calculation',fraction:0};error='';comparison=null;
  try{
   worker=new Worker(new URL('./mode-solver-worker.js',import.meta.url),{type:'module'});
   worker.onmessage=event=>{
    const data=event.data;if(data.job!==job?.id)return;
    if(data.progress){progress=data.progress;const statusEl=document.querySelector('[data-numerical-status]'),bar=document.querySelector('.numerical-progress progress');if(statusEl)statusEl.textContent=status();if(bar){bar.hidden=false;bar.value=progress.fraction;}return;}
    worker.terminate();worker=null;const stillCurrent=job.key===numericalKey(room(),speed());job=null;progress=null;
    if(!stillCurrent)return;
    if(data.error){error=data.error;errorKey=numericalKey(room(),speed());api.render();api.toast(error,true);return;}
    const next=storeNumericalResult(snapshot,c,data.result);
    if(refine&&prior){const count=Math.min(12,prior.modes.length,next.modes.length);comparison={count,maxChange:Math.max(...next.modes.slice(0,count).map((m,i)=>Math.abs(m.f/prior.modes[i].f-1)*100)),before:prior.settings.meshSize,after:next.settings.meshSize};next.convergence=comparison;}
    else comparison=next.convergence||null;
    api.render();api.toast(`${next.modes.length} numerical room modes calculated`);
   };
   worker.onerror=event=>{if(job?.id!==identity)return;event.preventDefault();worker?.terminate();worker=null;job=null;progress=null;errorKey=numericalKey(room(),speed());error='The numerical worker could not finish. Refresh, try a coarser mesh, or reduce the mode count.';api.render();api.toast(error,true);};
   worker.postMessage({job:identity,room:snapshot,settings});api.render();
  }catch(e){worker?.terminate();worker=null;job=null;progress=null;errorKey=numericalKey(room(),speed());error='The background solver could not start: '+e.message;api.render();api.toast(error,true);}
 }
 function click(e,b){const action=b.dataset.numericalAction;if(!action)return false;
  if(action==='start'||action==='refine')start(action==='refine');
  if(action==='cancel'){worker?.terminate();worker=null;job=null;progress=null;errorKey=numericalKey(room(),speed());error='Calculation cancelled. Previous results, if present, remain available.';api.render();}
  if(action==='csv'&&result()){
   const r=result(),text='mode,frequency_hz,eigenpair_residual,wavelength_per_max_element_edge,mesh_spacing_m,solver\n'+r.modes.map((m,i)=>[i+1,m.f,m.residual,speed()/(m.f*r.mesh.maxEdge),r.settings.meshSize,r.solver].join(',')).join('\n'),url=URL.createObjectURL(new Blob([text],{type:'text/csv'})),a=document.createElement('a');a.href=url;a.download='numerical-room-modes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }return true;
 }
 function change(e){const key=e.target.dataset.numericalSetting;if(!key)return false;const el=e.target;if(!el.checkValidity()||el.value===''){el.reportValidity();return true;}const value=key==='meshSize'?toMetres(Number(el.value),p().units):Number(el.value);api.mutate(()=>p().numerical[key]=value);return true;}
 function report(){const r=result();if(!needsNumericalModes(room()))return '';const metrics=roomMetrics(room());return `<section class="report-section"><h2>Physical room geometry & numerical modes</h2><p>${metrics.area.toFixed(2)} m² floor · ${metrics.volume.toFixed(2)} m³ · ceiling ${metrics.minHeight.toFixed(3)}–${metrics.maxHeight.toFixed(3)} m.</p>${r?`<p>${r.modes.length} rigid-room modes through ${r.coverage.toFixed(1)} Hz · ${r.statistics.nodes} nodes · mesh spacing ${r.settings.meshSize.toFixed(3)} m · solver ${esc(r.solver)}.</p><table class="mini-table"><thead><tr><th>Mode</th><th>Frequency</th><th>Residual</th></tr></thead><tbody>${r.modes.slice(0,30).map((m,i)=>`<tr><td>${i+1}</td><td>${m.f.toFixed(2)} Hz</td><td>${m.residual.toExponential(2)}</td></tr>`).join('')}</tbody></table>`:'<p>No current numerical result. Calculate modes for this geometry in Analyse.</p>'}<p class="hint">Rigid boundaries, homogeneous air and one planar ceiling. Refinement and measurements are required to assess real-world accuracy. Cached pressure fields are regenerated after reopening a project.</p></section>`;}
 return {panel,beforeRender,click,change,report};
}
