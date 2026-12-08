import {UI_ICONS,uiIcon,createInterfaceState,actionMenu,disclosure,localTabs,localPanel,rememberDisclosure,dismissMenus,interfaceKey,organizeEquipment} from './interface.js';
import {ProjectHistory,historyShortcut,nativeUndoTarget} from './project-history.js';
import {PROJECT_LINKS} from './project-links.js';
import {responseChart} from './response-chart.js';
import {installResponseCharts} from './chart-interactions.js';
import {methodsContent} from './methodology-ui.js';
import {createWorkspaceTools,subwooferControls} from './workspace-tools.js';
import {parseSpectrumText} from './comparison.js';
import {speakerPosition,setSubCount} from './subwoofers.js';
import {speakerGuidance,speakerGuidanceNote} from './dolby-guidance.js';
import {createRoomPreset} from './presets.js';
import {calculationSpeed,methodLabel} from './calculation-policy.js';
import {pairedDelays} from './advanced.js';
import {LAYOUTS,BANDS,clone,clamp,toDisplay,toMetres,defaultProject,hobartDemoProject,linkedPair,positionSpeaker,relayout,expandSpeakers,geometry,analyze,roomModes,reflections,combResponse,sampleCombResponse,measuredAverages,rtLimits,commissioningDelays,validateProject,rad,acousticRoom,acousticProject,effectiveRT} from './model.js';

import {createEnhancements} from './enhancements.js';
import {importExcelWorkbook} from './workbook-import.js';
import {createGeometryEditor,mountControls,changeMount,elevationSVG} from './geometry-editor.js';
import {createNumericalTools} from './numerical-ui.js';
import {pairedMountChange,setSpeakerMount} from './speaker-mounts.js';
import {outline,roomBounds,roomMetrics,pointInRoom,closestRoomPoint,ceilingHeight,needsNumericalModes} from './room-geometry.js';
import {modePressure} from './mode-field.js';

const $=s=>document.querySelector(s);
const app=$('#app'),modal=$('#modal');
const KEY='room-designer-project-v1';
installResponseCharts();
const icons={...UI_ICONS,
 room:'M3 4h18v16H3z M3 14h6v6 M9 4v4 M21 12h-4',
 speaker:'M6 3h12v18H6z M9 8h6 M15.5 15a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 wave:'M2 12h2l2-7 3 14 3-16 3 16 3-14 2 7h2',
 check:'M5 12l4 4L19 6',
 clipboard:'M9 5H5v16h14V5h-4 M9 3h6v4H9z M8 12h8 M8 16h5',
 report:'M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7',
 export:'M12 3v12 m-4-4 4 4 4-4 M4 16v5h16v-5',
 import:'M12 16V4 m-4 4 4-4 4 4 M4 16v5h16v-5',
 edit:'m15 4 5 5 M4 20l5-1L21 7l-5-5L4 14z',
 close:'m6 6 12 12 M18 6 6 18',
 search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0 m-1 5 6 6',
 chevron:'m9 5 7 7-7 7',
 info:'M12 8h.01 M12 11v6 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
 warning:'m12 3 10 18H2z M12 9v5 M12 17h.01',
 plus:'M12 4v16 M4 12h16',
 trash:'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',
 reset:'M4 9a8 8 0 1 1 0 7 M4 3v6h6',
 settings:'M4 7h16 M4 17h16 M8 4v6 M16 14v6',
 print:'M7 8V3h10v5 M7 17H3V8h18v9h-4 M7 14h10v7H7z M17 11h.01',
 headphones:'M4 13v-2a8 8 0 0 1 16 0v2 M4 12h4v9H4z M16 12h4v9h-4z',
 layers:'m12 3 10 6-10 6L2 9z M2 14l10 6 10-6',
 lock:'M6 10h12v11H6z M8 10V6a4 4 0 0 1 8 0v4',
 undo:'M4 10h9a7 7 0 0 1 7 7 M4 10l5-5 M4 10l5 5',
 help:'M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 4 M12 18h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
};
const icon=n=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[n]||icons.info}"/></svg>`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,n=2)=>Number.isFinite(v)?v.toLocaleString('en-AU',{minimumFractionDigits:n,maximumFractionDigits:n}):'—';
const signed=(v,n=1)=>v===null||!Number.isFinite(v)?'—':`${v>=0?'+':''}${fmt(v,n)}`;
const uid=()=>crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
let catalogue,p,analysis,tab='room',view='3d',selected='L',allFeedback=false;
const history=new ProjectHistory();
const ui=createInterfaceState();
function selectSpeaker(id){selected=id;ui.roomPanel='speaker';}
let catalogueContext=null,drag=null,toastTimeout,lastSaveError=false,pendingMountPair=null;
modal.addEventListener('close',()=>pendingMountPair=null);
const workspaceTools=createWorkspaceTools({project:()=>p,mutate:commit,render,toast,replace:value=>p=value,ui});
const geometryEditor=createGeometryEditor({project:()=>p,mutate:commit,render,toast,openLayout:()=>{tab='room';view='3d';render();}});
const numericalTools=createNumericalTools({project:()=>p,mutate:commit,render,toast});
const features=createEnhancements({project:()=>p,analysis:()=>analysis,catalogue:()=>catalogue,selected:()=>selected,select:selectSpeaker,tab:()=>tab,view:()=>view,mutate:commit,render,modal:showModal,form:formModal,toast,uid,replace:value=>p=value,setTab:value=>tab=value,context:()=>catalogueContext,setContext:value=>catalogueContext=value,close:()=>modal.close(),openCatalogue,rawCustomSpeaker:customSpeakerDialog,ui});

try{
  const response=await fetch('./data/catalogue.json');
  if(!response.ok)throw Error('The equipment catalogue could not be loaded.');
  catalogue=await response.json();
  await features.load();
  p=hobartDemoProject(catalogue);
  try{const saved=localStorage.getItem(KEY);if(saved)p=validateProject(JSON.parse(saved));}catch(e){setTimeout(()=>toast('The saved project could not be opened. A new example has been loaded.',true),300);}
  render();
}catch(e){app.innerHTML=`<div class="loading"><h1>Workspace unavailable</h1><p>${esc(e.message)}</p><button onclick="location.reload()">Try again</button></div>`;}

function unit(){return p.units==='imperial'?'ft':'m';}
function dist(v,n=2){return fmt(toDisplay(v,p.units),n);}
function toast(message,error=false){const el=$('#toast');el.textContent=message;el.className=`show${error?' error':''}`;clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>el.className='',4500);}
function savedLabel(){return lastSaveError?`${icon('warning')}Not saved · export JSON`:`${icon('check')}Saved in this browser`;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(p));lastSaveError=false;}catch(e){lastSaveError=true;toast('Browser storage is full or unavailable. Export your project to keep a copy.',true);}const status=$('.saved');if(status)status.innerHTML=savedLabel();}
function commit(fn,{repaint=true}={}){const before={project:clone(p),selected};try{fn();}catch(error){p=before.project;selected=before.selected;throw error;}history.record(before,{project:p,selected});save();if(repaint)render();}
function changeHistory(direction){if(drag){p=drag.original;selected=drag.selectedBefore;drag=null;}const state=history[direction]({project:p,selected});if(!state)return;p=state.project;selected=state.selected;save();render();toast(direction==='undo'?'Change undone':'Change redone');}
function groupFor(id=selected){return p.speakers.find(g=>g.labels.includes(id))||p.speakers[0];}
function selectedSpeaker(){return analysis.speakers.find(s=>s.id===selected)||analysis.speakers.find(s=>s.groupId===groupFor()?.id)||analysis.speakers[0];}
function specFor(g){return [...catalogue.speakers,...p.customSpeakers].find(s=>s.id===g.modelId);}
function tag(s){const top=/^LT|^LFH|^LRH/.test(s.groupId||s.id);return `<span class="channel-tag${top?' height':['LFE','BM'].includes(s.groupId||s.id)?' sub':''}">${esc(s.label||s.labels.join(' / '))}</span>`;}
function numberField(label,path,value,{unit:u='',min='',max='',step='0.01',dim=false,hint='',id=''}={}){
  const actual=dim?toDisplay(value,p.units):value;
  const attr=dim?'data-dimension="true"':'';
  return `<div class="field"><label for="${id||path}">${label}</label><div class="input-unit"><input id="${id||path}" data-field="${path}" ${attr} type="number" value="${fmt(actual,step==='1'?0:dim?3:2).replaceAll(',','')}" step="${dim?'any':step}" ${min!==''?`min="${min}"`:''} ${max!==''?`max="${max}"`:''} required aria-label="${esc(label)}">${u?`<span>${u}</span>`:''}</div>${hint?`<span class="hint">${hint}</span>`:''}</div>`;
}
function selectField(label,path,value,options){return `<div class="field"><label for="${path}">${label}</label><select id="${path}" data-field="${path}">${options.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${v}" ${v===value?'selected':''}>${esc(l)}</option>`;}).join('')}</select></div>`;}
function readout(label,value,u=''){return `<div><div class="readout-label">${label}</div><div class="readout-value">${value}${u?`<small>${u}</small>`:''}</div></div>`;}
function render(){
  if(!p)return;
  geometryEditor.beforeRender();numericalTools.beforeRender();
  features.beforeRender();
  analysis=analyze(p,catalogue);
  if(!analysis.speakers.some(s=>s.id===selected))selected=analysis.speakers[0]?.id||'L';
  const design=['room','geometry','speakers'].includes(tab);
  app.innerHTML=`
    <header class="topbar app-header"><div class="brand"><span class="brand-mark" aria-hidden="true">${icon('room')}</span><span class="brand-name">Room Designer</span></div>
      <div class="top-actions">
        <span class="saved">${savedLabel()}</span>
        ${actionMenu('project','Project',[
          {label:'New room',attrs:'data-preset="empty"',symbol:'folder'},
          {label:'Example Rooms',attrs:'data-action="presets"'},
          {label:'Project details',attrs:'data-action="project"'},
          {separator:true},
          {label:'Import project',attrs:'data-action="import"'},
          {label:'Export project JSON',attrs:'data-action="export"'},
          {label:'Print design report',attrs:'data-action="print"'},
        ],{symbol:'folder',text:true})}
        <div class="history-actions" aria-label="Project history"><button class="icon-btn" data-action="undo" title="Undo · Ctrl+Z / Cmd+Z" aria-label="Undo last project change" aria-keyshortcuts="Control+Z Meta+Z" ${history.canUndo?'':'disabled'}>${icon('undo')}</button><button class="icon-btn" data-action="redo" title="Redo · Ctrl+Shift+Z / Cmd+Shift+Z" aria-label="Redo last project change" aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y" ${history.canRedo?'':'disabled'}>${icon('redo')}</button></div>
        <button class="btn-primary export-project" data-action="export" aria-label="Export project" title="Download the complete project as JSON">${icon('export')}<span>Export</span></button>
        <a class="icon-btn source-link" href="${PROJECT_LINKS.source}" target="_blank" rel="noopener noreferrer" aria-label="View source code on GitHub (opens in a new tab)" title="Source code on GitHub">${icon('github')}</a>
        ${actionMenu('help','Help and settings',[
          {label:'User guide',href:'./guide.html'},
          {label:'Calculation reference',href:'./calculations.html'},
          {separator:true},
          {label:'Methods & improvements',attrs:'data-action="methods"'},
          {label:'Calculation settings',attrs:'data-action="acoustic-settings"'},
          {label:'Capabilities & limitations',attrs:'data-enhance="coverage"'},
          {separator:true},
          {label:'Keyboard & mouse controls',attrs:'data-action="shortcuts"'},
        ],{symbol:'sliders'})}
      </div></header>
    <main class="workspace">
      <div class="project-head"><div class="project-title"><h1>${esc(p.name)}</h1><span class="project-context">${esc(p.layout)} · ${p.purpose==='music'?'Music':'Home playback'}</span></div><div class="project-context-actions"><button class="method-chip" data-action="methods" title="View active calculation assumptions">${p.advanced.analysisMethod==='engineering'?'Engineering methods':'Dolby reference'}</button><button class="review-chip ${analysis.warnings.some(w=>w.severity==='error')?'has-errors':''}" data-room-panel="review" title="Review room and equipment checks">${icon(analysis.warnings.length?'warning':'check')}${analysis.warnings.length?`${analysis.warnings.length} checks`:'Checks clear'}</button></div></div>
      <nav class="tabs primary-tabs" aria-label="Workspace sections">${[['room','room','Design'],['acoustics','wave','Analyse'],['commissioning','clipboard','Measure'],['compare','layers','Compare'],['report','report','Report']].map(([id,ic,label])=>`<button class="tab ${(id==='room'?design:tab===id)?'active':''}" data-tab="${id}" aria-current="${(id==='room'?design:tab===id)?'page':'false'}">${icon(ic)}${label}</button>`).join('')}</nav>
      ${numericalTools.activity()}
      ${design?localTabs('design',[['room','Room layout'],['geometry','Floor plan & ceiling'],['speakers','Equipment']],tab,'data-tab').replace(/aria-controls="design-panel-(room|geometry|speakers)"/g,'aria-controls="view-content"'):''}
      <section id="view-content" ${design?`role="tabpanel" aria-labelledby="design-tab-${tab}"`:''}>${tab==='room'?roomView():tab==='geometry'?geometryEditor.view():tab==='speakers'?speakersView():tab==='acoustics'?acousticsView():tab==='commissioning'?commissioningView():tab==='compare'?workspaceTools.comparisonView():reportView()}</section>
      <footer class="footer"><span>Room Designer 4.1.0 · ${catalogue.speakers.length.toLocaleString()} speakers · ${catalogue.amplifiers.length} amplifiers</span></footer>
    </main>`;
  features.decorate();
  workspaceTools.decorate();
  geometryEditor.decorate();
  if(tab==='acoustics'&&(needsNumericalModes(acousticRoom(p))||document.getElementById('mode-explorer')))document.querySelector('[aria-label="Acoustic analyses"]')?.insertAdjacentHTML('afterend',numericalTools.panel());
  if(tab==='report')document.querySelector('.report-footnote')?.insertAdjacentHTML('beforebegin',numericalTools.report());
  if(tab==='speakers')organizeEquipment($('#view-content'),ui);
}

function roomView(){
 return `<div class="design-stage">
  <div class="panel visualizer"><div class="viz-heading"><div><h2>Room layout</h2><p class="canvas-summary">${dist(p.room.length)} × ${dist(p.room.width)} × ${needsNumericalModes(p.room)?dist(roomMetrics(p.room).minHeight)+'–'+dist(roomMetrics(p.room).maxHeight):dist(p.room.height)} ${unit()}<span>·</span>${fmt(analysis.volume*(p.units==='imperial'?35.3146667:1),1)} ${unit()}³<span>·</span>${analysis.speakers.length} speakers</p></div><div class="segmented" aria-label="Room view">${[['plan','Top'],['side','Side'],['3d','3D']].map(([id,label])=>`<button data-view="${id}" class="${view===id?'active':''}" aria-pressed="${view===id}">${label}</button>`).join('')}</div></div>
    <div class="diagram-wrap" id="interactive-diagram">${diagram(view)}</div>
    <div class="diagram-footer"><div class="legend"><span><i class="legend-dot"></i>Ear level</span><span><i class="legend-dot top"></i>Overhead</span><span><i class="legend-dot sub"></i>Subwoofer</span></div><span class="diagram-hint">Select a speaker to edit it</span></div>
  </div>
  <aside class="panel room-tools" aria-label="Design tools">
   ${localTabs('room-tools',[['room','Room'],['speaker','Speaker'],['review','Review',analysis.warnings.length]],ui.roomPanel,'data-room-panel')}
   ${localPanel('room-tools','room',ui.roomPanel,roomSetup())}
   ${localPanel('room-tools','speaker',ui.roomPanel,inspector())}
   ${localPanel('room-tools','review',ui.roomPanel,feedbackView(true))}
  </aside>
 </div>`;
}
function roomSetup(){return `<div class="tool-pad room-setup"><div class="tool-section-head"><h2>Room dimensions</h2><div class="unit-switch" aria-label="Measurement units"><button data-units="metric" class="${p.units==='metric'?'active':''}" aria-pressed="${p.units==='metric'}">m</button><button data-units="imperial" class="${p.units==='imperial'?'active':''}" aria-pressed="${p.units==='imperial'}">ft</button></div></div>
 ${needsNumericalModes(p.room)?`<div class="geometry-readouts"><strong>${outline(p.room).length} walls · ${fmt(analysis.area,1)} m²</strong><p class="hint">Ceiling ${dist(roomMetrics(p.room).minHeight)}–${dist(roomMetrics(p.room).maxHeight)} ${unit()} · physical volume ${fmt(analysis.volume,1)} m³</p></div>`:`<div class="fields3">${numberField('Length','room.length',p.room.length,{dim:true,unit:unit(),min:toDisplay(.5,p.units)})}${numberField('Width','room.width',p.room.width,{dim:true,unit:unit(),min:toDisplay(.5,p.units)})}${numberField('Height','room.height',p.room.height,{dim:true,unit:unit(),min:toDisplay(.5,p.units)})}</div>`}
 <button class="geometry-open" data-tab="geometry">${icon('edit')}Edit floor plan & ceiling</button>
 ${selectField('Channel layout','layout',p.layout,LAYOUTS)}
 <div class="tool-section-head"><h3>Listening position</h3></div>
 ${numberField('Listener X','listener.x',p.listener.x,{dim:true,unit:unit(),min:toDisplay(roomBounds(p.room).minX,p.units),max:toDisplay(roomBounds(p.room).maxX,p.units)})}
 ${numberField('Listener Y','listener.y',p.listener.y,{dim:true,unit:unit(),min:toDisplay(roomBounds(p.room).minY,p.units),max:toDisplay(roomBounds(p.room).maxY,p.units)})}
 ${numberField('Ear height','listener.z',p.listener.z,{dim:true,unit:unit(),min:0,max:toDisplay(ceilingHeight(p.room,p.listener.x,p.listener.y),p.units)})}
 <div class="field"><label for="mix-ratio">Room length <span class="mono text-accent">${fmt((p.listener.y-roomBounds(p.room).minY)/p.room.length*100,0)}%</span></label><input id="mix-ratio" type="range" min="10" max="90" step="1" value="${(p.listener.y-roomBounds(p.room).minY)/p.room.length*100}" data-ratio="true" aria-label="Listening position as percentage of room length"><div class="range-labels"><span>Front</span><span>Rear</span></div></div>
 <button class="btn-quiet tool-primary" data-action="placement">${icon('reset')}Auto-place speakers</button>
 ${disclosure('room-options','More room settings',`${selectField('Application','purpose',p.purpose,[['music','Music studio'],['post','Home entertainment']])}<p class="hint">Listening radius: ${dist(p.radius)} ${unit()} · floor area ${fmt(analysis.area*(p.units==='imperial'?10.7639104167:1),1)} ${unit()}².</p><button data-action="acoustic-settings">Physical assumptions</button><button data-enhance="analysis-room">Acoustic enclosure</button>`,ui)}
 </div>`;}
function metric(label,value,u=''){return `<div class="metric"><div class="metric-label">${label}</div><div class="metric-value">${value}<small>${u}</small></div></div>`;}

function inspector(){
 const s=selectedSpeaker();if(!s)return '';
 const g=groupFor(s.id),spec=s.spec,coords=speakerPosition(g,s.id),guidance=speakerGuidance(s,p);
 const equipment=`<section class="inspector-section"><div class="field"><label>Speaker model</label><button class="equipment-button" data-equipment="${g.id}"><span>${esc(spec?.name||'Select speaker model')}</span>${icon('search')}</button>${spec?`<span class="hint">${spec.type==='active'?`Active · ${fmt(spec.peakSPL,0)} dB peak @ 1 m`:`Passive · ${spec.power} W · ${spec.impedance} Ω`}</span>`:''}</div>${selectField('Mounting gain',`speaker.${g.id}.gain`,String(g.gain),[['0',g.id==='LFE'||g.id==='BM'?'Floor / single boundary · 0 dB':'Free space · 0 dB'],['2','Against boundary · +2 dB'],['4','Corner · +4 dB']])}<button data-tab="speakers">Open equipment schedule</button></section>`;
 const headroom=`<section class="inspector-section"><div class="row between"><h3>SPL headroom</h3><button class="icon-btn" data-action="settings" aria-label="SPL calculation settings" title="SPL calculation settings">${icon('settings')}</button></div><div class="readouts">${readout('Continuous',fmt(s.maxSPL,1),'dB')}${readout('Target',fmt(s.target,1),'dB')}</div><div class="margin-label"><span>Estimated reserve</span><span class="mono ${s.margin===null?'':s.margin<0?'text-bad':'text-good'}">${signed(s.margin)} dB</span></div><p class="hint">${s.margin===null?'Select a model to calculate headroom.':s.margin<0?'Review the speaker choice or monitoring level.':s.margin<3?'Less than 3 dB reserve above target.':'At least 3 dB reserve above target.'}</p></section>`;
 return `<div class="inspector"><div class="tool-pad"><label class="field"><span>Selected speaker</span><select class="input" data-scene-select aria-label="Selected speaker">${analysis.speakers.map(a=>`<option value="${a.id}" ${a.id===s.id?'selected':''}>${esc(a.id)} · ${esc(a.name)}</option>`).join('')}</select></label>
 <p class="selected-meta">${g.independentPositions?(['LFE','BM'].includes(g.id)?'Independent subwoofer unit':'Independent channel position'):linkedPair(g)?'Linked pair · mirrored about design axis':'Individual / shared group position'}</p>
 <section class="inspector-section position-section"><div class="tool-section-head"><h3>Position</h3><button class="btn-quiet" data-enhance="angles">Edit angles</button></div><div class="fields3">${numberField('X',`speaker.${g.id}.x`,coords.x,{dim:true,unit:unit(),id:'speaker-x'})}${numberField('Y',`speaker.${g.id}.y`,coords.y,{dim:true,unit:unit(),id:'speaker-y'})}${numberField('Z',`speaker.${g.id}.z`,coords.z,{dim:true,unit:unit(),id:'speaker-z'})}</div><p class="hint coordinate-key">${p.room.outline?'X/Y: fixed plan origin · Z: floor':'X: centre · Y: front wall · Z: floor'}</p><div class="readouts">${readout('Distance',dist(s.distance),unit())}${readout('Azimuth',signed(s.signedAzimuth,1),'°')}${readout('Elevation',fmt(s.elevation,1),'°')}${readout('Added delay',fmt(s.delay,2),'ms')}</div><p class="position-reference"><span>Dolby reference</span>${esc(guidance.reference)}</p></section>
 ${g.id==='LFE'?selectField('LFE subwoofer units','subwooferCount',String(g.labels.length),[1,2,3,4,5,6].map(n=>[String(n),`${n} unit${n>1?'s':''}`])):''}${subwooferControls(p,g,s,{part:'placement',ui})}
 ${disclosure('speaker-mounting','Mounting & wall attachment',mountControls(p,g,s),ui)}
 ${disclosure('speaker-equipment','Equipment & output gain',equipment,ui)}
 ${subwooferControls(p,g,s,{part:'signal',ui})}
 ${disclosure('speaker-dolby',`Dolby guidance <span class="disclosure-meta">${esc(guidance.status)}</span>`,speakerGuidanceNote(s,p),ui)}
 ${disclosure('speaker-headroom',`SPL headroom <span class="disclosure-meta ${s.margin!==null&&s.margin<0?'text-bad':''}">${s.margin===null?'No model':signed(s.margin)+' dB'}</span>`,headroom,ui)}
 </div></div>`;
}

function diagram(mode='plan',report=false){
 const W=680,H=490,room=p.room,l=p.listener,bounds=roomBounds(room);
 const scale=Math.min(490/room.width,362/room.length), rw=room.width*scale,rh=room.length*scale,ox=(W-rw)/2,oy=(H-rh)/2;
 const sx=x=>ox+(x-bounds.minX)*scale,sy=y=>oy+(y-bounds.minY)*scale;
 let base='',projection,projectListener;
 if(mode==='plan'){
  projection=s=>[sx(s.x),sy(s.y)];projectListener=projection(l);
  let grid='';for(let x=0;x<=room.width;x+=0.5)grid+=`<line x1="${ox+x*scale}" y1="${oy}" x2="${ox+x*scale}" y2="${oy+rh}"/>`;for(let y=0;y<=room.length;y+=0.5)grid+=`<line x1="${ox}" y1="${oy+y*scale}" x2="${ox+rw}" y2="${oy+y*scale}"/>`;
  const [lx,ly]=projectListener;
  base=`<defs><clipPath id="room-clip${report?'r':''}"><rect x="${ox}" y="${oy}" width="${rw}" height="${rh}"/></clipPath></defs><rect class="room-fill" x="${ox}" y="${oy}" width="${rw}" height="${rh}" fill="#171714" stroke="#77776d" stroke-width="1.3"/><g stroke="#3b3b34" stroke-width=".5" opacity=".65">${grid}</g><g clip-path="url(#room-clip${report?'r':''})"><circle cx="${lx}" cy="${ly}" r="${p.radius*scale}" fill="none" stroke="#a2a292" stroke-dasharray="4 6" stroke-width="1"/><path d="M${lx} ${oy}V${oy+rh}" fill="none" stroke="#77776d" stroke-dasharray="3 7" opacity=".6"/></g><line x1="${ox-30}" y1="${oy}" x2="${ox-30}" y2="${oy+rh}" stroke="#77776d"/><path d="m${ox-34} ${oy+5} 8-10 m-8 ${rh+10} 8-10" fill="none" stroke="#a2a292"/><text x="${ox-43}" y="${oy+rh/2}" class="dimension" text-anchor="middle" transform="rotate(-90 ${ox-43} ${oy+rh/2})">${dist(room.length)} ${unit()}</text><line x1="${ox}" y1="${oy+rh+31}" x2="${ox+rw}" y2="${oy+rh+31}" stroke="#77776d"/><path d="m${ox+4} ${oy+rh+27}-8 8 m${rw+8}-8-8 8" fill="none" stroke="#a2a292"/><text x="${W/2}" y="${oy+rh+48}" class="dimension" text-anchor="middle">${dist(room.width)} ${unit()}</text><text x="${W/2}" y="${oy-20}" class="edge-label" text-anchor="middle">FRONT WALL</text><text x="${ox+rw+18}" y="${oy+rh/2}" class="edge-label" text-anchor="middle" transform="rotate(90 ${ox+rw+18} ${oy+rh/2})">${esc(p.layout)} MONITORING</text>`;
 }else if(mode==='side'){
  const k=Math.min(540/room.length,300/room.height),x0=(W-room.length*k)/2,z0=378;
  projection=s=>[x0+s.y*k,z0-s.z*k];projectListener=projection(l);
  base=`<rect class="room-fill" x="${x0}" y="${z0-room.height*k}" width="${room.length*k}" height="${room.height*k}" fill="#171714" stroke="#77776d"/><line x1="${x0}" y1="${z0-l.z*k}" x2="${x0+room.length*k}" y2="${z0-l.z*k}" stroke="#77776d" stroke-dasharray="4 7"/><text class="dimension" x="${W/2}" y="${z0+35}" text-anchor="middle">${dist(room.length)} ${unit()}</text><text class="dimension" x="${x0-15}" y="${z0-room.height*k/2}" text-anchor="end">${dist(room.height)} ${unit()}</text><text class="edge-label" x="${x0+15}" y="${z0-room.height*k-18}">FRONT</text><text class="edge-label" x="${x0+room.length*k-15}" y="${z0-room.height*k-18}" text-anchor="end">REAR</text><text class="dimension" x="${W/2}" y="440" text-anchor="middle">Left channels shown · linked pairs overlap</text>`;
 }else{
  const k=Math.min(480/(room.width+room.length)*1.4,90), bx=340,by=390;
  projection=s=>[bx+(s.x-s.y+room.length/2)*k*0.75,by-(s.x+s.y-room.length/2)*k*0.32-s.z*k];projectListener=projection(l);
  const corners=[[-room.width/2,0],[room.width/2,0],[room.width/2,room.length],[-room.width/2,room.length]];
  const points=z=>corners.map(([x,y])=>projection({x,y,z}).join(',')).join(' ');
  base=`<polygon points="${points(0)}" fill="#242420" stroke="#77776d"/><polygon points="${points(room.height)}" fill="none" stroke="#77776d" stroke-dasharray="5 5"/>${corners.map(([x,y])=>{const a=projection({x,y,z:0}),b=projection({x,y,z:room.height});return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#77776d" stroke-dasharray="4 4"/>`;}).join('')}<text class="dimension" x="340" y="470" text-anchor="middle">${dist(room.length)} × ${dist(room.width)} × ${dist(room.height)} ${unit()}</text>`;
 }
 if(needsNumericalModes(room)){
  const vertices=outline(room),metrics=roomMetrics(room);
  if(mode==='plan'){
   const points=vertices.map(v=>`${sx(v.x)},${sy(v.y)}`).join(' '),clip='actual-room-'+(report?'report':'view');let grid='';for(let x=Math.ceil(bounds.minX/.5)*.5;x<=bounds.maxX;x+=.5)grid+=`<line x1="${sx(x)}" y1="${sy(bounds.minY)}" x2="${sx(x)}" y2="${sy(bounds.maxY)}"/>`;for(let y=Math.ceil(bounds.minY/.5)*.5;y<=bounds.maxY;y+=.5)grid+=`<line x1="${sx(bounds.minX)}" y1="${sy(y)}" x2="${sx(bounds.maxX)}" y2="${sy(y)}"/>`;
   base=`<defs><clipPath id="${clip}"><polygon points="${points}"/></clipPath></defs><polygon points="${points}" fill="#171714" stroke="#aaa795" stroke-width="1.5"/><g clip-path="url(#${clip})"><g stroke="#79766955" stroke-width=".5">${grid}</g><circle cx="${sx(l.x)}" cy="${sy(l.y)}" r="${p.radius*scale}" fill="none" stroke="#a2a292" stroke-dasharray="4 6"/></g><text x="340" y="25" class="edge-label" text-anchor="middle">PHYSICAL FLOOR PLAN</text><text x="340" y="477" class="dimension" text-anchor="middle">${vertices.length} walls · ${fmt(metrics.area,1)} m² · ${fmt(metrics.volume,1)} m³</text>`;
  }else if(mode==='side'){
   const k=Math.min(540/room.length,300/metrics.maxHeight),x0=(W-room.length*k)/2,z0=378;projection=s=>[x0+(s.y-bounds.minY)*k,z0-s.z*k];projectListener=projection(l);
   base=vertices.map((a,i)=>{const b=vertices[(i+1)%vertices.length],x=p=>x0+(p.y-bounds.minY)*k;return `<polygon points="${x(a)},${z0} ${x(b)},${z0} ${x(b)},${z0-ceilingHeight(room,b.x,b.y)*k} ${x(a)},${z0-ceilingHeight(room,a.x,a.y)*k}" fill="#83cbd508" stroke="#77776d"/>`;}).join('')+`<text class="dimension" x="340" y="440" text-anchor="middle">Side elevation · projected wall edges · ceiling ${dist(metrics.minHeight)}–${dist(metrics.maxHeight)} ${unit()}</text>`;
  }
 }
 const [lx,ly]=projectListener;
 const visible=analysis.speakers.filter(s=>mode!=='side'||!s.id.startsWith('R'));
 const lines=visible.filter(s=>!['LFE','BM'].includes(s.groupId)).map(s=>{const [x,y]=projection(s);return `<line x1="${lx}" y1="${ly}" x2="${x}" y2="${y}" stroke="${s.id===selected&&!report?'#f6aa1c':'#77776d'}" stroke-width="${s.id===selected&&!report?1.2:0.6}" opacity="${s.id===selected&&!report?.8:.36}"/>`;}).join('');
 const nodes=visible.map(s=>{
  const [x,y]=projection(s),isTop=/^LT|^LFH|^LRH/.test(s.groupId),isSub=['LFE','BM'].includes(s.groupId),color=isTop?'#83cbd5':isSub?'#b0a0d9':'#f6aa1c';
  const active=s.id===selected&&!report,angle=mode==='plan'?(Math.atan2(l.x-s.x,s.y-l.y)*180/Math.PI):0;
  const shape=isSub?`<rect class="node-shape" x="-9" y="-9" width="18" height="18" rx="3" fill="#262622" stroke="${color}" stroke-width="1.5"/><circle r="4" fill="none" stroke="${color}"/>`:isTop?`<path class="node-shape" d="M0-9 9 0 0 9-9 0z" fill="#262622" stroke="${color}" stroke-width="1.5"/><circle r="2" fill="${color}"/>`:`<g transform="rotate(${angle})"><path class="node-shape" d="M-8-9H8L6 8H-6z" fill="#262622" stroke="${color}" stroke-width="1.5"/><path d="M-4 3H4" stroke="${color}"/></g>`;
  const align=mode==='plan'?(s.x<l.x?'end':s.x>l.x?'start':'middle'):'middle',tx=mode==='plan'?(s.x<l.x?-18:s.x>l.x?18:0):0,ty=mode==='plan'&&s.x!==l.x?4:-17;
  return `<g class="speaker-node${active?' selected':''}" transform="translate(${x} ${y})" ${report?'':`data-speaker="${s.id}" tabindex="0" role="button" aria-label="${esc(s.id+' '+s.name+', '+dist(s.distance)+' '+unit())}"`}><title>${esc(s.id)} · ${esc(s.spec?.name||s.name)} · ${dist(s.distance)} ${unit()}</title><circle r="19" fill="transparent"/><circle class="selection-ring" r="18" fill="#f6aa1c12" stroke="#f6aa1c55"/>${shape}<text class="speaker-label" x="${tx}" y="${ty}" text-anchor="${align}"${isTop?` style="fill:${color}"`:''}>${esc(s.id)}</text></g>`;
 }).join('');
 return `<svg class="room-diagram" viewBox="0 0 ${W} ${H}" role="${report?'img':'group'}" aria-label="${mode==='plan'?'Top view':mode==='side'?'Side view':'Isometric view'} of the ${esc(p.layout)} speaker layout" data-diagram="${mode}">${base}${lines}<g ${report?'':`data-listener="true" tabindex="0" role="button" aria-label="Listening position, drag to move"`} transform="translate(${lx} ${ly})" style="cursor:${report?'default':'grab'}"><circle r="23" fill="#111111" stroke="#a2a292" stroke-dasharray="2 4"/><circle r="9" fill="#e5e4db" stroke="#f0f4f7"/><path d="M-6-12 0-19 6-12" fill="none" stroke="#e5e4db" stroke-width="1.5"/><path d="M-5 8v5h10V8" fill="#e5e4db"/><circle r="25" fill="transparent"/></g>${nodes}</svg>`;
}

function feedbackView(full=true){
 const w=analysis.warnings,shown=full||allFeedback?w:w.slice(0,4);
 return `<div class="panel feedback"><div class="feedback-summary"><div class="row gap8">${icon(w.length?'warning':'check')}<h2>Design feedback</h2><span class="pill ${w.length?'accent':''}">${w.length?`${w.length} to review`:'No flagged issues'}</span></div>${!full&&w.length>4?`<button class="btn-quiet" data-action="feedback">${allFeedback?'Show less':`View all ${w.length}`}</button>`:''}</div>${w.length?`<div class="feedback-items">${shown.map(w=>`<div class="feedback-item ${w.severity}">${icon(w.severity==='info'?'info':'warning')}<div><h3>${w.speaker?`<button data-inspect="${w.speaker}">${esc(w.title)}</button>`:esc(w.title)}</h3><p>${esc(w.detail)}</p></div></div>`).join('')}</div>`:`<div class="feedback-good">The implemented geometry and equipment checks found no issues.</div>`}</div>`;
}

function speakersView(){
 return `<div class="page-intro"><div><h2>Loudspeakers & amplification</h2><p>Choose equipment from the equipment catalogue and compare continuous SPL at the listening position. Position changes update every result.</p></div><button class="btn-quiet" data-action="settings">${icon('settings')}SPL settings</button></div>
 <div class="panel"><div class="panel-header"><div class="row"><h2>Equipment schedule</h2><span class="pill">${p.layout}</span></div><button class="btn-quiet" data-action="extra">${icon('plus')}Add channels</button></div><div class="table-wrap"><table><thead><tr><th>Channels</th><th>Speaker model</th><th>Distance</th><th>Target SPL</th><th>Max. continuous</th><th>Reserve</th><th>Amplifier</th><th>Power required</th><th></th></tr></thead><tbody>${p.speakers.filter(g=>g.enabled).map(g=>{
 const s=analysis.speakers.find(s=>s.groupId===g.id),spec=s?.spec;
 return `<tr><td><button class="btn-quiet" data-inspect="${g.labels[0]}" style="border:none;padding:0">${tag(g)}</button><div class="table-sublabel">${esc(g.name)}</div></td><td><button class="table-select" data-equipment="${g.id}"><span>${esc(spec?.name||'Select speaker')}</span>${icon('search')}</button><div class="table-sublabel">${spec?`${spec.type==='active'?'Active':`${spec.impedance} Ω · ${spec.power} W passive`} · ${esc(spec.source||'Custom equipment')}`:'No model selected'}</div></td><td class="table-number">${dist(s.distance)} ${unit()}</td><td class="table-number">${fmt(s.target,1)} dB</td><td class="table-number">${fmt(s.maxSPL,1)} dB</td><td class="table-number ${s.margin===null?'muted':s.margin<0?'text-bad':s.margin<3?'text-warn':'text-good'}">${signed(s.margin)} dB</td><td>${spec?.type==='passive'?`<button class="table-select" data-amplifier="${g.id}">${esc(s.amp?.name||'Select amplifier')}${icon('search')}</button><label class="toggle small" style="margin-top:7px"><input type="checkbox" data-bridged="${g.id}" ${g.bridged?'checked':''}>Bridged</label>${s.watts!==null?`<div class="table-sublabel">${fmt(s.watts,2)} W ${s.wattsEstimated?'estimated':'rated'} · <span class="${s.ampMargin<0?'text-bad':'text-good'}">${signed(s.ampMargin)} dB</span></div>`:''}`:'<span class="muted small">Integrated</span>'}</td><td class="table-number">${s.powerRequired===null?'—':`${s.powerRequired.toLocaleString()} W<div class="table-sublabel">${fmt(s.powerRequiredExact,2)} W exact</div>`}</td><td>${(['BM','LFH','LRH','LS1','LS2','LRS1','LRS2'].includes(g.id)||g.id==='LTM'&&!p.layout.endsWith('.6')||g.id==='LW'&&!p.layout.startsWith('9')||g.id==='LRS'&&p.layout.startsWith('5'))?`<button class="icon-btn btn-quiet" data-remove-group="${g.id}" aria-label="Remove ${esc(g.name)}">${icon('trash')}</button>`:''}</td></tr>`;
 }).join('')}</tbody></table></div><div class="table-foot">Active speakers: catalogue peak SPL − 6 dB − distance loss + mounting gain. Passive speakers: RMS power and sensitivity. Targets include the selected headroom. Amplifier margins are checked separately.</div></div>
 <div class="grid2" style="margin-top:20px"><div class="panel panel-pad"><div class="chart-title"><h2>Headroom at the listener</h2><p>Reserve above target SPL, by speaker group</p></div>${headroomChart()}</div><div class="panel panel-pad"><div class="chart-title"><h2>Your equipment catalogue</h2><p>Included loudspeaker and amplifier ratings</p></div><div class="stat-row"><div><strong>${catalogue.speakers.length.toLocaleString()}</strong><small>speaker models</small></div><div><strong>${catalogue.amplifiers.length}</strong><small>amplifiers</small></div><div><strong>${p.customSpeakers.length+p.customAmps.length}</strong><small>custom entries</small></div></div><p class="small muted">Search the catalogue when assigning a model, or add your own specifications. Custom entries are saved with your project.</p><div class="row wrap" style="margin-top:20px"><button class="btn-quiet" data-action="custom-speaker">${icon('plus')}Custom speaker</button><button class="btn-quiet" data-action="custom-amp">${icon('plus')}Custom amplifier</button></div></div></div>${feedbackView()}`;
}

function headroomChart(){
 const rows=p.speakers.filter(g=>g.enabled).map(g=>({g,s:analysis.speakers.find(s=>s.groupId===g.id)})),h=Math.max(210,rows.length*29+40),x=v=>155+(clamp(v,-12,18)+12)/30*380;
 return `<svg viewBox="0 0 580 ${h}" class="chart" style="height:${h}px" aria-label="Headroom reserve by speaker group">${[-12,-6,0,6,12,18].map(v=>`<line x1="${x(v)}" y1="12" x2="${x(v)}" y2="${h-30}" stroke="${v===0?'#a2a292':'#3b3b34'}" stroke-dasharray="${v===0?'0':'3 5'}"/><text x="${x(v)}" y="${h-8}" text-anchor="middle">${v>0?'+':''}${v}</text>`).join('')}${rows.map(({g,s},i)=>{const y=20+i*29;return `<text x="140" y="${y+4}" text-anchor="end">${esc(g.labels.join('/'))}</text>${s.margin===null?`<text x="${x(0)+7}" y="${y+4}">No model</text>`:`<rect x="${Math.min(x(0),x(s.margin))}" y="${y-7}" width="${Math.max(1,Math.abs(x(s.margin)-x(0)))}" height="14" rx="3" fill="${s.margin<0?'#ef9d98':'#96d3b3'}"/><text x="${s.margin<0?x(0)+6:x(s.margin)+7}" y="${y+4}">${signed(s.margin)}</text>`}`;}).join('')}</svg>`;
}

function acousticsView(){
 if(needsNumericalModes(acousticRoom(p)))return numericalAcousticsView();
 const modes=roomModes(p),s=analysis.speakers.find(s=>s.id===p.acousticSpeaker)||analysis.speakers[0],rs=reflections(s,p);
 const axial=modes.filter(m=>m.type==='axial').slice(0,12);
 return `<div class="page-intro"><div><h2>Understand the room</h2><p>Explore rectangular room modes, boundary interference and reflection paths. These models describe an idealised room; treatment and construction affect measured results.</p></div><button class="btn-quiet" data-action="acoustic-settings">${icon('settings')}Analysis settings</button></div>
 <div class="grid2"><div class="panel panel-pad"><div class="row between chart-title"><div><h2>Theoretical room modes</h2><p>20–300 Hz · up to 20 orders per axis</p></div><span class="pill">${modes.length} modes</span></div><div class="filter-pills">${[['all','All modes'],['axial','Axial'],['tangential','Tangential'],['oblique','Oblique']].map(([v,l])=>`<button data-mode-filter="${v}" class="${p.modeFilter===v?'active':''}">${l}</button>`).join('')}</div>${modeChart(modes)}<div class="legend wrap"><span><i class="axis-key" style="background:#f6aa1c"></i>Length</span><span><i class="axis-key" style="background:#83cbd5"></i>Width</span><span><i class="axis-key" style="background:#b0a0d9"></i>Height</span><span><i class="axis-key" style="background:#a2a292"></i>Combined</span></div></div>
 <div class="panel panel-pad"><div class="chart-title"><h2>Room proportions</h2><p>Dimensions normalised to room height</p></div><div class="stat-row"><div><strong>1.00</strong><small>height</small></div><div><strong>${fmt(acousticRoom(p).width/acousticRoom(p).height)}</strong><small>width / height</small></div><div><strong>${fmt(acousticRoom(p).length/acousticRoom(p).height)}</strong><small>length / height</small></div></div><div class="readouts" style="margin:24px 0">${readout('Schroeder frequency',fmt(analysis.schroeder,0),'Hz')}${readout('RT60 at 500 Hz',fmt(effectiveRT(p),3),'s')}${readout('Reference RT60',fmt(analysis.referenceRT,3),'s')}${readout('Acoustic volume',fmt(analysis.acousticVolume,1),'m³')}</div><p class="small muted">The Schroeder frequency estimates the transition from isolated room modes to a diffuse sound field. RT60 uses the measured 500 Hz average when available, otherwise the selected volume reference or forecast.</p></div>
 <div class="panel panel-pad span2"><div class="chart-title"><h2>Axial modes in the room</h2><p>First four length and width modes. Speaker and listener markers show where they sit in each pressure pattern.</p></div><div class="grid2">${axialPatterns('length')}${axialPatterns('width')}</div></div>
 <div class="panel panel-pad"><div class="row between chart-title"><div><h2>Reflection paths</h2><p>Image-source model at the listening position</p></div><select class="input" data-field="acousticSpeaker" aria-label="Speaker for reflection analysis" style="width:100px">${analysis.speakers.map(a=>`<option value="${a.id}" ${s.id===a.id?'selected':''}>${a.id}</option>`).join('')}</select></div><div class="table-wrap"><table class="mini-table"><thead><tr><th>Boundary</th><th>Distance</th><th>Extra delay</th><th>First null</th></tr></thead><tbody>${rs.map(r=>`<tr><td>${r.boundary}</td><td>${dist(r.distance)} ${unit()}</td><td>${fmt(r.delay)} ms</td><td>${fmt(r.cancellation,0)} Hz</td></tr>`).join('')}</tbody></table></div><p class="hint" style="margin-top:16px">First null = c / (2 × reflected path excess). Boundary distance is from the speaker’s acoustic centre. Simple quarter-wave SBIR estimates are shown in the report.</p></div>
 <div class="panel panel-pad"><div class="chart-title"><h2>Reflection & comb filtering</h2><p>Predicted sum of direct sound and one reflection</p></div><div class="fields2">${p.advanced.reflectionSource==='custom'?numberField('Extra path delay','reflection.delay',p.reflection.delay,{unit:'ms',min:0.01,max:100,step:0.01}):readout('Selected path delay',fmt(features.reflectionDelay(),3),'ms')}${p.advanced.reflectionSource==='custom'||p.advanced.reflectionAttenuation==='manual'?numberField('Reflection amplitude','reflection.coefficient',p.reflection.coefficient,{min:0,max:1,step:.01}):readout('Resulting reflection amplitude',fmt(features.reflectionState().coefficient,3),'relative')}</div>${combChart()}<div class="readouts">${readout('First cancellation',fmt(features.reflectionState().firstNull,0),'Hz')}${readout('Comb spacing',fmt(features.reflectionState().spacing,0),'Hz')}</div><p class="hint" style="margin-top:13px">Amplitude is relative to the direct sound. A value of 1 is an equally strong reflection.</p></div>
 <div class="panel span2"><div class="panel-header"><h2>Low-frequency modal schedule</h2><span class="pill">First ${Math.min(40,modes.length)} modes</span></div><div class="table-wrap" style="max-height:360px"><table><thead><tr><th>Frequency</th><th>Mode</th><th>Type</th><th>Dimension</th><th>Relative strength</th></tr></thead><tbody>${modes.slice(0,40).map(m=>`<tr><td class="table-number"><button class="mode-frequency btn-quiet" data-mode-key="${m.id||`${m.x},${m.y},${m.z}`}">${fmt(m.f)} Hz</button></td><td class="mono">${m.x}, ${m.y}, ${m.z}</td><td>${m.type[0].toUpperCase()+m.type.slice(1)}</td><td>${m.axis||'Combined'}</td><td class="table-number">${fmt(m.weight,2)}</td></tr>`).join('')}</tbody></table></div></div></div>`;
}

function numericalAcousticsView(){
 const acoustic=acousticProject(p),metrics=roomMetrics(acoustic.room),modes=roomModes(p),source=analysis.speakers.find(s=>s.id===p.acousticSpeaker)||analysis.speakers[0],rs=reflections(source,p),pressure=m=>modePressure(m,acoustic.room,[acoustic.listener.x,acoustic.listener.y,acoustic.listener.z]);
 return `<div class="page-intro"><div><h2>Understand the room</h2><p>Numerical modes follow the floor plan and the ceiling’s slopes, ridge and hip ends. First-order reflections use the finite room surfaces.</p></div><button class="btn-quiet" data-action="acoustic-settings">${icon('settings')}Analysis settings</button></div><div class="grid2">
 <section class="panel panel-pad"><div class="chart-title"><h2>Theoretical room modes</h2><p>${modes.length?'Calculated numerical frequencies · equal-height markers':'Calculate the room modes to populate this spectrum.'}</p></div>${modes.length?modeChart(modes,'all'):'<div class="empty">Use Calculate modes above. No rectangular substitute is used for this geometry.</div>'}</section>
 <section class="panel panel-pad"><h2>Room proportions</h2><p class="hint">Physical geometry summary. Rectangular ratio criteria do not apply to this enclosure.</p><div class="geometry-metrics"><div><strong>${fmt(metrics.area,2)} m²</strong><span>Floor area</span></div><div><strong>${fmt(metrics.volume,2)} m³</strong><span>Air volume</span></div><div><strong>${fmt(metrics.minHeight,2)}–${fmt(metrics.maxHeight,2)} m</strong><span>Ceiling height range</span></div><div><strong>${fmt(analysis.schroeder,0)} Hz</strong><span>Estimated Schroeder transition</span></div></div><p class="hint">The transition estimate uses the selected or measured RT60. It is not inferred damping for individual modes.</p></section>
 <section class="panel panel-pad"><div class="row between chart-title"><div><h2>Reflection paths</h2><p>Valid single-bounce paths within the actual enclosure</p></div><select class="input" data-field="acousticSpeaker" aria-label="Speaker for reflection analysis" style="width:100px">${analysis.speakers.map(s=>`<option value="${s.id}" ${source.id===s.id?'selected':''}>${s.id}</option>`).join('')}</select></div><div class="table-wrap"><table class="mini-table"><thead><tr><th>Boundary</th><th>Perpendicular distance</th><th>Extra delay</th><th>First null</th></tr></thead><tbody>${rs.map(r=>`<tr><td>${esc(r.boundary)}</td><td>${dist(r.distance)} ${unit()}</td><td>${fmt(r.delay)} ms</td><td>${fmt(r.cancellation,0)} Hz</td></tr>`).join('')}</tbody></table></div>${rs.length?'':'<p class="notice">No valid first-order paths. Check the source and listener positions.</p>'}<p class="hint">Specular geometry and ideal point sources; diffraction and interacting reflections are excluded. Flush mounting omits its own baffle-wall reflection.</p></section>
 <section class="panel panel-pad"><div class="chart-title"><h2>Reflection & comb filtering</h2><p>Direct sound plus one selected reflection</p></div><div class="fields2">${p.advanced.reflectionSource==='custom'?numberField('Extra path delay','reflection.delay',p.reflection.delay,{unit:'ms',min:.01,max:100,step:.01}):readout('Selected path delay',fmt(features.reflectionDelay(),3),'ms')}${p.advanced.reflectionSource==='custom'||p.advanced.reflectionAttenuation==='manual'?numberField('Reflection amplitude','reflection.coefficient',p.reflection.coefficient,{min:0,max:1,step:.01}):readout('Resulting reflection amplitude',fmt(features.reflectionState().coefficient,3),'relative')}</div>${combChart()}<p class="hint">Amplitude is relative to direct sound; the entered coefficient is an assumption.</p></section>
 <section class="panel span2"><div class="panel-header"><h2>Low-frequency modal schedule</h2><span class="pill">${modes.length} calculated modes</span></div><div class="table-wrap" style="max-height:420px"><table><thead><tr><th>Mode</th><th>Frequency</th><th>Listener pressure magnitude</th><th>Eigenpair residual</th></tr></thead><tbody>${modes.map((m,i)=>`<tr><td>${i+1}</td><td><button class="btn-quiet" data-mode-key="${m.id}">${fmt(m.f,2)} Hz</button></td><td>${pressure(m)===null?'Outside mesh':fmt(Math.abs(pressure(m))*100,1)+'%'}</td><td>${m.residual.toExponential(2)}</td></tr>`).join('')}</tbody></table></div><p class="hint panel-pad">Normalised single-mode pressure, not SPL or predicted treatment benefit. Calculated fields are cached in this session; project exports retain geometry and settings for recalculation.</p></section></div>`;
}
function modeChart(modes,filter=p.modeFilter){
 const W=620,H=260,upper=modes.some(m=>m.type==='numerical')?Math.max(100,Math.ceil(Math.max(...modes.map(m=>m.f))/50)*50):300,x=f=>47+(f-20)/(upper-20)*548,y=v=>215-v*150;
 const filtered=modes.filter(m=>m.f>=20&&(filter==='all'||filter===m.type));
 return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="group" aria-label="Room mode distribution"><line x1="47" y1="215" x2="595" y2="215" stroke="#505048"/>${[20,...Array.from({length:Math.floor(upper/50)},(_,i)=>(i+1)*50)].map(f=>`<line x1="${x(f)}" y1="30" x2="${x(f)}" y2="215" stroke="#3b3b34" stroke-dasharray="3 5"/><text x="${x(f)}" y="241" text-anchor="middle">${f}</text>`).join('')}${filtered.map(m=>`<g data-mode-key="${m.id||`${m.x},${m.y},${m.z}`}" role="button" tabindex="0" aria-label="Explore ${fmt(m.f)} Hz ${m.type} mode"><rect x="${x(m.f)-6}" y="${y(m.type==='numerical'?1:m.weight)}" width="12" height="${215-y(m.type==='numerical'?1:m.weight)}" fill="transparent"/><line x1="${x(m.f)}" y1="215" x2="${x(m.f)}" y2="${y(m.type==='numerical'?1:m.weight)}" stroke="${m.axis==='length'?'#f6aa1c':m.axis==='width'?'#83cbd5':m.axis==='height'?'#b0a0d9':'#a2a292'}" stroke-width="${m.type==='axial'?2:1}" opacity="${m.type==='axial'?1:0.6}"><title>${fmt(m.f)} Hz · ${m.type}${m.type==='numerical'?'':` (${m.x},${m.y},${m.z})`}</title></line></g>`).join('')}<line x1="${x(clamp(analysis.schroeder,20,upper))}" y1="20" x2="${x(clamp(analysis.schroeder,20,upper))}" y2="215" stroke="#96d3b3" stroke-dasharray="5 5"/><text x="${clamp(x(analysis.schroeder),100,500)}" y="16" text-anchor="middle" style="fill:#96d3b3">Schroeder ${fmt(analysis.schroeder,0)} Hz</text></svg>`;
}
function axialPatterns(axis){
 const acoustic=acousticProject(p),room=acoustic.room,dim=room[axis],pos=axis==='length'?acoustic.listener.y:acoustic.listener.x+room.width/2;
 return `<div><h3 style="margin-bottom:14px">${axis==='length'?'Along room length':'Across room width'} · ${dist(dim)} ${unit()}</h3><svg class="chart" viewBox="0 0 570 235" role="img" aria-label="First four axial pressure modes along room ${axis}">${[1,2,3,4].map((n,i)=>{
 const cy=25+i*51,points=Array.from({length:121},(_,j)=>`${68+j/120*460},${cy-Math.cos(n*Math.PI*j/120)*15}`).join(' ');
 return `<text x="5" y="${cy+4}">${fmt(calculationSpeed(p,'modes')*n/(2*dim),1)}</text><line x1="68" y1="${cy}" x2="528" y2="${cy}" stroke="#3b3b34"/><polyline points="${points}" fill="none" stroke="${axis==='length'?'#f6aa1c':'#83cbd5'}" stroke-width="1.5"/>`;
 }).join('')}<line x1="${68+pos/dim*460}" y1="5" x2="${68+pos/dim*460}" y2="203" stroke="#e5e4db" stroke-dasharray="4 4"/><text x="${clamp(68+pos/dim*460,110,480)}" y="226" text-anchor="middle">Listener ${dist(pos)} ${unit()}</text>${analysis.speakers.filter(s=>(['L','R','C'].includes(s.id)||s.groupId==='LFE')).map(s=>{const value=axis==='length'?s.y+(p.advanced.roomOverride.enabled?p.advanced.roomOverride.frontOffset:0):s.x+room.width/2,x=68+value/dim*460;return `<circle cx="${x}" cy="207" r="3" fill="#b0a0d9"><title>${s.id}: ${dist(value)} ${unit()}</title></circle>`;}).join('')}</svg></div>`;
}
function combChart(){
 const reflection=features.reflectionState();
 return responseChart([{name:'Direct + reflection',color:'#83cbd5',values:sampleCombResponse(p.advanced.reflectionMaxFrequency,reflection.delay,reflection.coefficient).map(({f,db})=>({f,spl:db}))}],{label:'Comb filter response for the entered reflection delay',unit:'Level relative to direct sound · dB'});
}

function commissioningView(){
 const done=catalogue.checklist.filter((_,i)=>p.checklist[i]).length;
 const averages=measuredAverages(p),delays=commissioningDelays(p,analysis.speakers),measured=p.measurements.length>0;
 return `<div class="page-intro"><div><h2>Commissioning workspace</h2><p>Record measurements, align the system and keep the handover in one place. Measurements are saved in your project and included in the report.</p></div><span class="pill accent">${done} / ${catalogue.checklist.length} complete</span></div>
 <div class="panel panel-pad"><div class="row between"><h2>System commissioning checklist</h2><span class="mono small muted">${fmt(done/catalogue.checklist.length*100,0)}%</span></div><div class="progress-bar"><span style="width:${done/catalogue.checklist.length*100}%"></span></div><div class="checklist" style="margin-top:14px">${catalogue.checklist.map((text,i)=>`<label class="${p.checklist[i]?'done':''}"><input type="checkbox" data-check="${i}" ${p.checklist[i]?'checked':''}><span>${esc(text)}</span></label>`).join('')}</div></div>
 <div class="panel" style="margin-top:20px"><div class="panel-header"><div><h2>Measured reverberation time</h2><p class="hint" style="margin-top:5px">Octave-band RT60 · seconds · up to 12 measurements</p></div><button class="btn-quiet" data-action="add-measurement" ${p.measurements.length>=12?'disabled':''}>${icon('plus')}Add measurement</button></div><div class="table-wrap"><table class="measure-table"><thead><tr><th>Measurement</th>${BANDS.map(f=>`<th>${f>=1000?`${f/1000}k`:f} Hz</th>`).join('')}<th></th></tr></thead><tbody>${p.measurements.map((row,i)=>`<tr><td>Measurement ${i+1}</td>${BANDS.map((f,j)=>`<td><input class="input measure-input" type="number" value="${row[j]??''}" min="0.001" max="30" step="0.001" data-measurement="${i},${j}" aria-label="Measurement ${i+1}, ${f} Hz, RT60 in seconds"></td>`).join('')}<td><button class="icon-btn btn-quiet" data-remove-measurement="${i}" aria-label="Remove measurement ${i+1}">${icon('trash')}</button></td></tr>`).join('')}${!measured?`<tr><td colspan="9"><div class="empty">Add your first RT60 measurement to compare the room with the reference curves.</div></td></tr>`:''}<tr><td><strong>Average</strong></td>${averages.map(v=>`<td class="table-number text-accent">${fmt(v,3)}</td>`).join('')}<td></td></tr><tr><td>Comparison</td>${BANDS.map((f,j)=>`<td><input class="input measure-input" type="number" value="${p.comparison[j]??''}" min="0.001" max="30" step="0.001" data-comparison="${j}" aria-label="Comparison RT60 at ${f} Hz"></td>`).join('')}<td></td></tr></tbody></table></div></div>
 <div class="grid2" style="margin-top:20px"><div class="panel panel-pad"><div class="chart-title"><h2>RT60 analysis</h2><p>Room-volume reference and frequency-dependent bounds</p></div>${rtChart()}<p class="hint" style="margin-top:15px">Reference T = 0.25 × ∛(V / 100) seconds. The shaded band uses the source’s separate volume-dependent lower/upper equations and octave-band factors. It is an empirical planning benchmark, not a certification assessment.</p></div>
 <div class="panel panel-pad"><div class="chart-title"><h2>Calibration & handover notes</h2><p>Document the final decisions and listening checks</p></div><div class="fields2">${numberField('Calibration level','calibrationSPL',p.calibrationSPL,{unit:'dB',min:0,max:150,step:0.1})}<div class="field"><label for="target-curve">Target curve</label><input id="target-curve" data-field="targetCurve" data-text="true" value="${esc(p.targetCurve)}" placeholder="e.g. house curve / flat"></div></div><div class="field"><label for="notes">Session notes</label><textarea id="notes" data-field="notes" data-text="true" placeholder="Mic positions, measurement conditions, final EQ decisions, known issues…">${esc(p.notes)}</textarea></div></div></div>
 <div class="panel" style="margin-top:20px"><div class="panel-header"><div><h2>Delay alignment</h2><p class="hint" style="margin-top:4px">Enter measured absolute arrival times to include DSP and hardware latency.</p></div><span class="pill">${p.commissioningSpeed} m/s</span></div><div class="table-wrap"><table><thead><tr><th>Channel</th><th>Distance</th><th>Design arrival</th><th>Hardware latency</th><th>Measured arrival</th><th>Reference arrival</th><th>Applied delay (${p.advanced.delayMode==='paired'?'normalized pairs':'individual'})</th></tr></thead><tbody>${analysis.speakers.map((s,i)=>`<tr><td>${tag(s)}</td><td class="table-number">${dist(s.distance)} ${unit()}</td><td class="table-number">${fmt(s.distance/calculationSpeed(p,'commissioning')*1000)} ms</td><td><input class="input measure-input" type="number" value="${s.latency||0}" min="0" max="10000" step="0.01" data-latency="${s.groupId}" aria-label="${s.id} hardware latency in milliseconds"> <span class="small muted">ms</span></td><td><input class="input measure-input" type="number" value="${p.measuredDelays[s.id]??''}" min="0" max="100000" step="0.01" data-measured-delay="${s.id}" placeholder="—" aria-label="${s.id} measured absolute arrival in milliseconds"> <span class="small muted">ms</span></td><td class="table-number">${fmt(delays[i].value)} ms <span class="table-sublabel">${delays[i].measured?'measured':'calculated'}</span></td><td class="table-number text-accent">${fmt(delays[i].delay)} ms</td></tr>`).join('')}</tbody></table></div><div class="table-foot">Delay is relative to the latest channel. Physical calculation assumptions and source conventions are listed in Methods & improvements. Hardware latency is linked across pairs. A measured arrival replaces the calculated arrival for that channel.</div></div>
 <div class="panel panel-pad" style="margin-top:20px"><div class="row between chart-title"><div><h2>Spectrum trace</h2><p>Import a frequency / SPL text export from a measurement tool</p></div><button class="btn-quiet" data-action="trace">${icon('import')}Import trace</button></div>${p.trace.length?`${traceChart()}<div class="row between"><span class="hint">${p.trace.length.toLocaleString()} points imported · informational trace</span><button class="btn-quiet" data-action="clear-trace">Clear trace</button></div>`:'<div class="empty">Supports two-column CSV, TSV and whitespace-separated frequency (Hz) / SPL (dB) files.</div>'}</div>`;
}
function rtChart(){return features.rtChart();}
function traceChart(){
 return responseChart([{name:'Measured response',color:'#83cbd5',values:p.trace.filter(v=>v.f>=20&&v.f<=20000)}],{label:'Imported measured spectrum trace',unit:'Measured level · dB'});
}

function reportView(){
 const today=new Intl.DateTimeFormat('en-AU',{dateStyle:'long',timeZone:'Australia/Hobart'}).format(new Date());
 const averages=measuredAverages(p),delays=pairedDelays(p,analysis.speakers).map(r=>({...r,delay:p.advanced.delayMode==='paired'?r.pairNormalized:r.delay,measured:Number.isFinite(p.measuredDelays[r.id])})),done=catalogue.checklist.filter((_,i)=>p.checklist[i]).length;
 const rs=reflections(analysis.speakers.find(s=>s.id==='L')||analysis.speakers[0],p);
 return `<div class="page-intro"><div><h2>Design report</h2><p>A printable record of the current room, equipment, geometry and measurements. Use your browser’s print dialog to save a PDF.</p></div><button class="btn-primary" data-action="print">${icon('print')}Print / Save PDF</button></div><div class="report"><article class="report-sheet">
 <div class="report-heading"><div><div class="eyebrow" style="margin-bottom:12px">AUDIO ROOM DESIGN REPORT</div><h1>${esc(p.name)}</h1><p class="subtitle" style="margin-top:10px">${esc(p.purpose==='music'?'Music studio':'Home entertainment studio')} · ${p.layout} monitoring · ${today}</p>${p.description?`<p class="small muted" style="margin-top:8px">${esc(p.description)}</p>`:''}${p.roomContact.name||p.roomContact.address?`<p class="small muted" style="margin-top:8px">${esc(p.roomContact.name)} ${esc(p.roomContact.address)}</p>`:''}</div><div class="brand"><span class="brand-mark" aria-hidden="true">${icon('room')}</span><span class="brand-name">Room Designer</span></div></div>
 <dl class="report-data">${[['Working dimensions',`${dist(p.room.length)} × ${dist(p.room.width)} × ${needsNumericalModes(p.room)?dist(roomMetrics(p.room).minHeight)+'–'+dist(roomMetrics(p.room).maxHeight):dist(p.room.height)} ${unit()}`],['Working volume',`${fmt(analysis.volume,1)} m³`],['Listening position',`${dist(p.listener.x)} / ${dist(p.listener.y)} ${unit()} plan X/Y`],['Ear height',`${dist(p.listener.z)} ${unit()}`],['Monitoring level',`${p.monitoring} dB`],['Headroom target',`${p.headroom} dB`],['Surround offset',`${p.surroundOffset} dB`],['RT60 at 500 Hz',`${fmt(effectiveRT(p),3)} s`]].map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
 <section class="report-section"><h2>Speaker layout</h2><div class="report-diagram">${diagram('plan',true)}</div><div class="diagram-footer"><div class="legend"><span><i class="legend-dot"></i>Ear level</span><span><i class="legend-dot top"></i>Overhead</span><span><i class="legend-dot sub"></i>Subwoofer</span></div><span class="small muted">${p.room.outline?'X/Y from fixed plan origin · Z from floor':'X from room centre · Y from front wall · Z from floor'}</span></div></section>
 <section class="report-section page-break"><h2>Equipment & placement</h2><div class="table-wrap"><table><thead><tr><th>Channel</th><th>Model</th><th>X (${unit()})</th><th>Y (${unit()})</th><th>Z (${unit()})</th><th>Distance</th><th>Azimuth</th><th>Elevation</th><th>Max. cont.</th><th>Target</th><th>Reserve</th></tr></thead><tbody>${analysis.speakers.map(s=>`<tr><td>${tag(s)}</td><td>${esc(s.spec?.name||'Not selected')}</td><td class="table-number">${dist(s.x)}</td><td class="table-number">${dist(s.y)}</td><td class="table-number">${dist(s.z)}</td><td class="table-number">${dist(s.distance)}</td><td class="table-number">${signed(s.signedAzimuth,1)}°</td><td class="table-number">${fmt(s.elevation,1)}°</td><td class="table-number">${fmt(s.maxSPL,1)} dB</td><td class="table-number">${fmt(s.target,1)} dB</td><td class="table-number ${s.margin!==null&&s.margin<0?'text-bad':''}">${signed(s.margin)} dB</td></tr>`).join('')}</tbody></table></div></section>
 ${analysis.speakers.some(s=>s.spec?.type==='passive')?`<section class="report-section"><h2>Amplifier schedule</h2><div class="table-wrap"><table><thead><tr><th>Channel</th><th>Amplifier</th><th>Mode</th><th>Speaker impedance</th><th>Exact requirement / recommendation</th><th>Available power</th><th>Reserve</th></tr></thead><tbody>${analysis.speakers.filter(s=>s.spec?.type==='passive').map(s=>`<tr><td>${s.id}</td><td>${esc(s.amp?.name||'Not selected')}</td><td>${s.bridged?'Bridged':'Individual'}</td><td>${s.spec.impedance} Ω</td><td>${fmt(s.powerRequiredExact,2)} W / ${s.powerRequired} W</td><td>${fmt(s.watts,2)} W${s.wattsEstimated?' (estimated)':''}</td><td>${signed(s.ampMargin)} dB</td></tr>`).join('')}</tbody></table></div></section>`:''}
 <section class="report-section"><h2>Design feedback</h2>${analysis.warnings.length?`<div class="feedback-items">${analysis.warnings.map(w=>`<div class="feedback-item ${w.severity}">${icon('warning')}<div><h3>${esc(w.title)}</h3><p>${esc(w.detail)}</p></div></div>`).join('')}</div>`:'<p class="small muted">No issues flagged by the implemented design checks.</p>'}</section>
 <section class="report-section page-break"><h2>Acoustic analysis</h2><dl class="report-data">${[...(needsNumericalModes(acousticRoom(p))?[['Acoustic geometry','Physical plan / ceiling surfaces'],['Rectangular ratio criteria','Not applicable']]:[['Room ratio (H : W : L)',`1 : ${fmt(acousticRoom(p).width/acousticRoom(p).height)} : ${fmt(acousticRoom(p).length/acousticRoom(p).height)}`],['First length mode',`${fmt(calculationSpeed(p,'modes')/(2*acousticRoom(p).length))} Hz`],['First width mode',`${fmt(calculationSpeed(p,'modes')/(2*acousticRoom(p).width))} Hz`],['First height mode',`${fmt(calculationSpeed(p,'modes')/(2*acousticRoom(p).height))} Hz`]]),['Schroeder frequency',`${fmt(analysis.schroeder,0)} Hz`],['Reference RT60',`${fmt(analysis.referenceRT,3)} s`],['Modal speed of sound',`${calculationSpeed(p,'modes')} m/s`],['Commissioning speed',`${calculationSpeed(p,'commissioning')} m/s`]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="grid2" style="margin-top:15px"><div>${modeChart(roomModes(p),'all')}</div><div><h3>Left main: first reflection nulls</h3><table class="mini-table"><thead><tr><th>Boundary</th><th>Delay</th><th>Path null</th><th>c / 4d</th></tr></thead><tbody>${rs.map(r=>`<tr><td>${r.boundary}</td><td>${fmt(r.delay)} ms</td><td>${fmt(r.cancellation,0)} Hz</td><td>${fmt(r.sbir,0)} Hz</td></tr>`).join('')}</tbody></table></div></div></section>
 <section class="report-section"><h2>Reverberation measurements</h2><table><thead><tr><th>RT60 (seconds)</th>${BANDS.map(f=>`<th>${f>=1000?f/1000+'k':f} Hz</th>`).join('')}</tr></thead><tbody>${p.measurements.map((row,i)=>`<tr><td>Measurement ${i+1}</td>${row.map(v=>`<td class="table-number">${fmt(v,3)}</td>`).join('')}</tr>`).join('')}<tr><td>Average</td>${averages.map(v=>`<td class="table-number">${fmt(v,3)}</td>`).join('')}</tr><tr><td>Comparison</td>${p.comparison.map(v=>`<td class="table-number">${fmt(v,3)}</td>`).join('')}</tr></tbody></table>${p.measurements.length||p.comparison.some(v=>v!==null)?rtChart():''}</section>
 <section class="report-section page-break"><h2>Delay alignment</h2><table><thead><tr><th>Channel</th><th>Calculated arrival</th><th>Measured arrival</th><th>Source</th><th>Applied delay (${p.advanced.delayMode==='paired'?'normalized pairs':'individual'})</th></tr></thead><tbody>${analysis.speakers.map((s,i)=>`<tr><td>${s.id}</td><td>${fmt(s.distance/calculationSpeed(p,'commissioning')*1000+s.latency)} ms</td><td>${fmt(p.measuredDelays[s.id])} ms</td><td>${delays[i].measured?'Measured':'Calculated'}</td><td>${fmt(delays[i].delay)} ms</td></tr>`).join('')}</tbody></table></section>
 <section class="report-section"><h2>Commissioning & handover · ${done} / ${catalogue.checklist.length} complete</h2><div class="checklist">${catalogue.checklist.map((text,i)=>`<label class="${p.checklist[i]?'done':''}"><span>${p.checklist[i]?'☑':'☐'}</span><span>${esc(text)}</span></label>`).join('')}</div></section>
 ${p.notes||p.targetCurve?`<section class="report-section"><h2>Calibration notes</h2><p class="small muted">Calibrated at ${p.calibrationSPL} dB${p.targetCurve?` · Target curve: ${esc(p.targetCurve)}`:''}</p><div class="report-notes" style="margin-top:13px">${esc(p.notes)}</div></section>`:''}
 ${p.trace.length?`<section class="report-section"><h2>Imported spectrum trace</h2>${traceChart()}</section>`:''}
 <p class="report-footnote">Room Designer is an independent planning tool, not an official Dolby product or certification assessment. Rectangular room models and equipment estimates have limits. Dolby reference retains selected calculation conventions for comparison; verify the design using manufacturer data and measurements.</p>
 </article></div>`;
}

function showModal(title,body,footer=''){
 modal.innerHTML=`<div class="modal-head"><h2>${title}</h2><button class="icon-btn btn-quiet" data-close aria-label="Close dialog">${icon('close')}</button></div><div class="modal-body">${body}</div>${footer?`<div class="modal-footer">${footer}</div>`:''}`;
 if(!modal.open)modal.showModal();
}
function formModal(title,fields,formId,button='Save changes'){
 showModal(title,`<form id="${formId}">${fields}<button type="submit" hidden></button></form>`,`<button class="btn-quiet" data-close>Cancel</button><button class="btn-primary" form="${formId}" type="submit">${button}</button>`);
}
function promptPairedMount(group,id){
 const next=pairedMountChange(p,group,id);if(!next)return;pendingMountPair=next;
 const label={free:'freestanding',wall:'wall attached',flush:'flush mounted in a rigid baffle'}[next.type];
 showModal(`Apply mounting to ${esc(next.targetId)} too?`,`<p><strong>${esc(id)}</strong> is now ${label}. Apply the same mounting condition to its paired channel, <strong>${esc(next.targetId)}</strong>?</p><p class="hint">${next.type==='free'?`${esc(next.targetId)} will keep its current coordinates and detach from its wall.`:`${esc(next.targetId)} will use ${esc(next.wallName)} at its own along-wall position and height. Review its placement afterwards if the room is asymmetric.`}</p><p class="hint">Equipment, level settings and the entered SPL gain stay as entered. Undo is available for each channel change.</p>`,`<button data-close>Only ${esc(id)}</button><button class="btn-primary" data-mount-pair-apply>Apply to ${esc(next.targetId)}</button>`);
 modal.querySelector('[data-mount-pair-apply]')?.focus();
}
function formNumber(label,name,value,{u='',min=0,max=10000,step='0.01',required=true,hint=''}={}){
 return `<div class="field"><label for="form-${name}">${label}</label><div class="input-unit"><input id="form-${name}" name="${name}" type="number" ${value!==null&&value!==undefined?`value="${value}"`:''} min="${min}" max="${max}" step="${step}" ${required?'required':''}>${u?`<span>${u}</span>`:''}</div>${hint?`<span class="hint">${hint}</span>`:''}</div>`;
}
function openCatalogue(groupId,amp=false){
 const g=p.speakers.find(g=>g.id===groupId);
 catalogueContext={groupId,amp,role:['LFE','BM'].includes(g.id)?'subwoofer':'monitor'};
 const count=amp?catalogue.amplifiers.length:catalogue.speakers.length;
 showModal(amp?'Select amplifier':'Select speaker',`<p style="margin-bottom:18px">Assign to <strong>${esc(g.name)}</strong> (${g.labels.join(' / ')}).</p><div class="catalogue-controls"><div class="search-box">${icon('search')}<input id="catalogue-search" class="input" type="search" placeholder="Search ${count.toLocaleString()} ${amp?'amplifiers':'speaker models'}…" aria-label="Search equipment catalogue"></div><select id="catalogue-type" class="input" aria-label="Filter equipment type">${amp?'<option value="all">All amplifiers</option>':'<option value="all">Active & passive</option><option value="active">Active</option><option value="passive">Passive</option>'}</select></div><div id="catalogue-results" class="catalogue-results"></div><div id="catalogue-meta" class="catalogue-meta"></div>`,`<button class="btn-quiet" data-clear-equipment="${groupId}" data-amp="${amp}">Clear selection</button><button class="btn-quiet" data-action="${amp?'custom-amp':'custom-speaker'}">${icon('plus')}Custom ${amp?'amplifier':'speaker'}</button>`);
 filterCatalogue();
 $('#catalogue-search').focus();
}
function filterCatalogue(){
 if(!catalogueContext)return;
 const {amp,role}=catalogueContext,q=($('#catalogue-search')?.value||'').toLowerCase().trim(),type=$('#catalogue-type')?.value||'all';
 const all=amp?[...catalogue.amplifiers,...p.customAmps]:[...catalogue.speakers,...p.customSpeakers];
 const matches=all.filter(s=>(amp||s.role===role)&&(type==='all'||s.type===type)&&q.split(/\s+/).every(w=>s.name.toLowerCase().includes(w)));
 $('#catalogue-results').innerHTML=matches.length?matches.slice(0,100).map(s=>`<button class="catalogue-item" data-choose-equipment="${s.id}"><span>${esc(s.name)}${s.id.startsWith('custom')?'<span class="pill" style="margin-left:8px">Custom</span>':''}</span><span class="spec">${amp?`${s.stereo['8']??'—'} W / 8 Ω<br>${s.channels||'—'} channels`:s.type==='active'?`${fmt(s.peakSPL,1)} dB peak @ 1 m<br>Active`:`${s.power} W RMS · ${s.impedance} Ω<br>${s.sensitivity} dB / 1 W / 1 m`}</span></button>`).join(''):'<div class="empty">No matching equipment. Try another model name or add a custom entry.</div>';
 $('#catalogue-meta').textContent=`${matches.length.toLocaleString()} matching ${amp?'amplifiers':'speakers'}${matches.length>100?' · showing first 100, refine your search':''} · ${amp?'effective amplifier ratings':'catalogue specifications'}`;
}

function customSpeakerDialog(){
 const context=catalogueContext;
 formModal('Add custom speaker',`<div class="field"><label for="custom-name">Make & model</label><input id="custom-name" name="name" maxlength="160" required placeholder="e.g. My studio monitor"></div><div class="fields2"><div class="field"><label for="custom-type">Speaker type</label><select id="custom-type" name="type"><option value="active">Active</option><option value="passive">Passive</option></select></div><div class="field"><label for="custom-role">Application</label><select id="custom-role" name="role"><option value="monitor">Studio monitor</option><option value="subwoofer" ${context?.role==='subwoofer'?'selected':''}>Subwoofer</option></select></div></div><div id="active-specs">${formNumber('Maximum peak SPL at 1 metre','peakSPL',110,{u:'dB',min:40,max:180,step:.1,hint:'Single speaker, normalised to 1 m. The calculation subtracts 6 dB to estimate continuous output.'})}</div><div id="passive-specs" hidden><div class="fields2">${formNumber('Continuous RMS power','power',100,{u:'W',min:.1,max:100000,required:false})}${formNumber('Impedance','impedance',8,{u:'Ω',min:.1,max:100,required:false})}</div>${formNumber('Free-field sensitivity, 1 W at 1 m','sensitivity',90,{u:'dB',min:30,max:150,required:false})}</div><p class="hint">Use a single-speaker reference at one metre. Manufacturer SPL values measured at other distances, with pairs or different signals need normalisation before entry.</p>`,'custom-speaker-form','Add speaker');
 $('#custom-name').focus();
}
function customAmpDialog(){
 formModal('Add custom amplifier',`<div class="field"><label for="amp-name">Make & model</label><input id="amp-name" name="name" maxlength="160" required></div><p style="margin-bottom:16px">Enter effective continuous watts per channel. Leave unsupported impedances blank.</p><h3>Individual channel</h3><div class="fields2">${[2,4,8,16].map(z=>formNumber(`${z} Ω`,`s${z}`,null,{u:'W',min:.01,max:1000000,required:false})).join('')}</div><h3>Bridged</h3><div class="fields2">${[2,4,8,16].map(z=>formNumber(`${z} Ω`,`b${z}`,null,{u:'W',min:.01,max:1000000,required:false})).join('')}</div>${formNumber('Amplifier channels','channels',2,{min:1,max:128,step:1})}`,'custom-amp-form','Add amplifier');
}
function openSettings(){
 formModal('Monitoring & headroom',`<p style="margin-bottom:20px">Targets combine the monitoring level and desired headroom. The surround offset applies to side, rear and overhead channels; the LFE target is 10 dB higher.</p><div class="fields2">${formNumber('Monitoring level','monitoring',p.monitoring,{u:'dB',min:50,max:100,step:1})}${formNumber('Required headroom','headroom',p.headroom,{u:'dB',min:0,max:40,step:1})}</div>${formNumber('Surround / overhead offset','surroundOffset',p.surroundOffset,{u:'dB',min:0,max:10,step:.5})}<label class="toggle"><input type="checkbox" name="cluster" ${p.cluster?'checked':''}>LFE subwoofers treated as a coupled cluster</label><p class="hint" style="margin-top:10px">For multiple LFE units, cluster gain uses 20 log₁₀(N). Uncoupled units use 10 log₁₀(N). It is an output estimate for the group. Two units can share a reference position or form a mirrored pair; separately positioned units should use the uncoupled estimate.</p>`,'settings-form');
}
function placementDialog(){
 formModal('Auto-place loudspeakers',`<p style="margin-bottom:20px">Regenerate a symmetrical layout around the current listener. Main speakers use a 30° azimuth; sides 100° (110° for 5.1); rears 135°; top front and rear use 45° longitudinal elevation. Equipment selections are retained. Added arrays retain their positions.</p><div class="fields2">${formNumber(`Listening radius (${unit()})`,'radius',toDisplay(p.radius,p.units),{min:toDisplay(.1,p.units),max:toDisplay(50,p.units),step:.01})}${formNumber(`Overhead ceiling inset (${unit()})`,'inset',toDisplay(p.ceilingInset,p.units),{min:0,max:toDisplay(p.room.height-p.listener.z-.01,p.units),step:.01})}</div><div class="notice">Auto-placement replaces the current core speaker coordinates. You can undo this change.</div>`,'placement-form','Place speakers');
}
function projectDialog(){
 formModal('Project details',`<div class="field"><label for="project-name">Project name</label><input id="project-name" name="name" maxlength="200" value="${esc(p.name)}" required></div><div class="field"><label for="project-description">Description</label><textarea id="project-description" name="description" maxlength="2000">${esc(p.description)}</textarea></div><div class="fields2"><div class="field"><label for="contact-name">Contact name</label><input id="contact-name" name="contact" maxlength="200" value="${esc(p.roomContact.name)}"></div><div class="field"><label for="contact-email">Email</label><input id="contact-email" name="email" type="email" maxlength="300" value="${esc(p.roomContact.email)}"></div></div><div class="field"><label for="room-address">Location / room ID</label><input id="room-address" name="address" maxlength="500" value="${esc(p.roomContact.address)}"></div>`,'project-form');
}
function acousticSettings(){
 formModal('Acoustic analysis settings',`<div class="fields2">${formNumber('Design speed of sound','speed',p.speed,{u:'m/s',min:300,max:380,step:.1})}${formNumber('Commissioning speed','commissioningSpeed',p.commissioningSpeed,{u:'m/s',min:300,max:380,step:.1})}</div>${formNumber('Estimated RT60 at 500 Hz','rt60',p.rt60,{u:'s',min:.01,max:10,step:.001,hint:'Used until a measured 500 Hz average is entered on the commissioning page.'})}${formNumber(`Listener lateral offset (${unit()})`,'listenerX',toDisplay(p.listener.x,p.units),{min:toDisplay(-p.room.width/2,p.units),max:toDisplay(p.room.width/2,p.units),step:.01})}<p class="hint">Review the selected propagation assumptions and whether commissioning uses the same sound speed.</p>`,'acoustic-settings-form');
}
function extraDialog(){
 const extras=[['LW','Front wide pair'],['LRS','Rear surround pair'],['LTM','Top middle pair'],['BM','Bass management subwoofer pair'],['LFH','Front height pair'],['LRH','Rear height pair'],['LS1','Side surround 1 pair'],['LS2','Side surround 2 pair'],['LRS1','Rear surround 1 pair'],['LRS2','Rear surround 2 pair']].filter(([id])=>!p.speakers.some(g=>g.id===id));
 showModal('Add speaker channels',`<p style="margin-bottom:15px">Add additional groups to the base layout. The configuration label continues to describe the base layout; extra groups appear in the schedule and report.</p>${extras.length?extras.map(([id,label])=>`<button class="catalogue-item" data-add-group="${id}"><span>${label}</span>${icon('plus')}</button>`).join(''):'<p>All available additional channel groups are present.</p>'}`);
}
function methodsDialog(){showModal('Methods & improvements',methodsContent(p));}

document.addEventListener('click',e=>{
 dismissMenus(e);
 const b=e.target.closest('button,[data-mode-key],[data-listening-point]');if(!b||b.disabled)return;
 if(b.dataset.roomPanel){ui.roomPanel=b.dataset.roomPanel;tab='room';render();return;}
 if(b.dataset.equipmentPage){ui.equipmentPage=b.dataset.equipmentPage;render();return;}
 if(geometryEditor.click(e,b)||numericalTools.click(e,b)||workspaceTools.click(e,b)||features.click(e,b))return;
 if(b.hasAttribute('data-mount-pair-apply')){
  const next=pendingMountPair;if(!next)return;
  try{const group=p.speakers.find(g=>g.id===next.groupId);if(!group?.labels.includes(next.targetId))throw Error('The paired channel is no longer available.');commit(()=>setSpeakerMount(p,group,next.targetId,next.mount));pendingMountPair=null;modal.close();toast(`Mounting applied to ${next.targetId}`);}catch(error){toast(error.message,true);}return;
 }
 if(b.hasAttribute('data-mount-independent')){commit(()=>changeMount(p,groupFor(),selected,'independent'));return;}
 if(b.hasAttribute('data-mount-linked')){commit(()=>selected=changeMount(p,groupFor(),selected,'linked')||selected);return;}
 if(b.hasAttribute('data-close')){modal.close();catalogueContext=null;return;}
 if(b.dataset.tab){tab=b.dataset.tab;render();return;}
 if(b.dataset.view){view=b.dataset.view;render();return;}
 if(b.dataset.units){commit(()=>p.units=b.dataset.units);return;}
 if(b.dataset.inspect){selectSpeaker(b.dataset.inspect);tab='room';render();$('#interactive-diagram')?.scrollIntoView({behavior:'smooth',block:'center'});return;}
 if(b.dataset.equipment){openCatalogue(b.dataset.equipment);return;}
 if(b.dataset.amplifier){openCatalogue(b.dataset.amplifier,true);return;}
 if(b.dataset.chooseEquipment){const ctx=catalogueContext;if(!ctx)return;commit(()=>{const g=p.speakers.find(g=>g.id===ctx.groupId);g[ctx.amp?'ampId':'modelId']=b.dataset.chooseEquipment;});modal.close();catalogueContext=null;toast('Equipment assigned');return;}
 if(b.dataset.clearEquipment){commit(()=>p.speakers.find(g=>g.id===b.dataset.clearEquipment)[b.dataset.amp==='true'?'ampId':'modelId']=null);modal.close();catalogueContext=null;return;}
 if(b.dataset.modeFilter){commit(()=>p.modeFilter=b.dataset.modeFilter);return;}
 if(b.dataset.removeMeasurement!==undefined){commit(()=>p.measurements.splice(+b.dataset.removeMeasurement,1));return;}
 if(b.dataset.removeGroup){commit(()=>p.speakers=p.speakers.filter(g=>g.id!==b.dataset.removeGroup));return;}
 if(b.dataset.preset){
  try{const next=createRoomPreset(catalogue,b.dataset.preset);commit(()=>p=next);modal.close();tab='room';selected='L';render();toast('Example room loaded · undo is available');}catch(error){toast(error.message,true);}return;
 }
 if(b.dataset.addGroup){
  const id=b.dataset.addGroup;commit(()=>{
   const names={LW:'Front wides',LRS:'Rear surrounds',LTM:'Top middle',BM:'Bass management subs',LFH:'Front heights',LRH:'Rear heights',LS1:'Side surround 1',LS2:'Side surround 2',LRS1:'Rear surround 1',LRS2:'Rear surround 2'};
   const labels={LW:['Lw','Rw'],LRS:['Lrs','Rrs'],LTM:['Ltm','Rtm'],BM:['BM1','BM2'],LFH:['Lfh','Rfh'],LRH:['Lrh','Rrh'],LS1:['Ls1','Rs1'],LS2:['Ls2','Rs2'],LRS1:['Lrs1','Rrs1'],LRS2:['Lrs2','Rrs2']};
   const angle={LW:55,LRS:135,LTM:90,LS1:85,LS2:115,LRS1:140,LRS2:155}[id]||30;
   p.speakers.push({id,name:names[id],labels:labels[id],x:-p.radius*Math.sin(rad(angle)),y:id==='BM'?Math.max(.3,p.listener.y-p.radius):id==='LFH'?.3:id==='LRH'?p.room.length-.3:p.listener.y-p.radius*Math.cos(rad(angle)),z:id==='BM'?.3:['LTM','LFH','LRH'].includes(id)?p.room.height-.25:p.listener.z,enabled:true,modelId:null,ampId:null,bridged:false,gain:id==='BM'?0:2,latency:0});
  });modal.close();toast('Channel group added');return;
 }
 const action=b.dataset.action;
 const actions={
  import:()=>$('#project-file').click(),export:exportProject,
  print:()=>{tab='report';render();requestAnimationFrame(()=>window.print());},
  undo:()=>changeHistory('undo'),redo:()=>changeHistory('redo'),
  feedback:()=>{allFeedback=!allFeedback;render();},
  shortcuts:()=>showModal('Keyboard & mouse controls','<h3>Project history</h3><p>Undo: Ctrl+Z / Cmd+Z. Redo: Ctrl+Shift+Z / Cmd+Shift+Z, or Ctrl+Y. Text fields keep native draft undo. Project history resets when the page reloads.</p><h3>3D view</h3><p>Drag to orbit; scroll or pinch to zoom; Shift-drag to pan. In Move speakers mode, drag a cabinet or its label on X/Y; Shift-drag changes height. Arrow keys orbit and F fits the view. Escape closes a menu or exits expanded view.</p><h3>Top and side plans</h3><p>Drag to position, or focus a speaker and use the arrow keys. Shift uses a larger step. Linked pairs stay symmetrical; independent subwoofer units move separately.</p><h3>Navigation</h3><p>Use Tab to move through controls. Within a local tab bar, use Left/Right, Home or End. Menus close with Escape or a click outside.</p>'),
  project:projectDialog,settings:openSettings,placement:placementDialog,
  'acoustic-settings':acousticSettings,methods:methodsDialog,extra:extraDialog,
  'custom-speaker':customSpeakerDialog,'custom-amp':customAmpDialog,
  'add-measurement':()=>{if(p.measurements.length<12)commit(()=>p.measurements.push(BANDS.map(()=>null)));},
  trace:()=>$('#trace-file').click(),'clear-trace':()=>commit(()=>p.trace=[]),

 };
 if(actions[action])actions[action]();
});


function exportProject(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));a.download=`${p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'room'}-design.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Project exported');
}

document.addEventListener('input',e=>{
 features.input(e);
 if(['catalogue-search','catalogue-type'].includes(e.target.id))filterCatalogue();
 if(e.target.dataset.ratio){const label=e.target.closest('.field').querySelector('.text-accent');if(label)label.textContent=`${e.target.value}%`;}
});

document.addEventListener('change',e=>{
 if(e.target.hasAttribute('data-delay-details')){ui.delayDetails=e.target.checked;render();return;}
 if(geometryEditor.change(e)||numericalTools.change(e)||workspaceTools.change(e)||features.change(e))return;
 const el=e.target;
 if(el.dataset.mountField){if(!el.checkValidity()||el.value===''){el.reportValidity();return;}try{const group=groupFor(),id=selected,oldType=group.mounts?.[id]?.type||'free';commit(()=>changeMount(p,group,id,el.dataset.mountField,el.type==='number'?toMetres(Number(el.value),p.units):el.value));if(el.dataset.mountField==='type'&&oldType!==el.value)promptPairedMount(group,id);}catch(error){toast(error.message,true);render();}return;}
 if(el.id==='catalogue-type'){filterCatalogue();return;}
 if(el.id==='custom-type'){
  const passive=el.value==='passive';$('#active-specs').hidden=passive;$('#passive-specs').hidden=!passive;
  $('#active-specs input').required=!passive;$('#passive-specs').querySelectorAll('input').forEach(i=>i.required=passive);return;
 }
 if(el.dataset.ratio){commit(()=>{const b=roomBounds(p.room);p.listener=closestRoomPoint(p.room,{...p.listener,y:b.minY+p.room.length*+el.value/100});});return;}
 if(el.dataset.check!==undefined){commit(()=>p.checklist[+el.dataset.check]=el.checked);return;}
 if(el.dataset.bridged){commit(()=>p.speakers.find(g=>g.id===el.dataset.bridged).bridged=el.checked);return;}
 if(el.dataset.measurement!==undefined||el.dataset.comparison!==undefined){
  const value=el.value===''?null:+el.value;if(value!==null&&(!Number.isFinite(value)||value<=0||value>30)){toast('Enter RT60 between 0.001 and 30 seconds, or leave blank.',true);render();return;}
  commit(()=>{if(el.dataset.measurement!==undefined){const [i,j]=el.dataset.measurement.split(',').map(Number);p.measurements[i][j]=value;}else p.comparison[+el.dataset.comparison]=value;});return;
 }
 if(el.dataset.measuredDelay){const value=el.value===''?null:el.dataset.delayDistance?toMetres(+el.value,p.units)/calculationSpeed(p,'commissioning')*1000:+el.value;if(value!==null&&(!Number.isFinite(value)||value<0||value>100000)){toast('Enter a valid non-negative delay.',true);render();return;}commit(()=>{if(value===null)delete p.measuredDelays[el.dataset.measuredDelay];else p.measuredDelays[el.dataset.measuredDelay]=value;});return;}
 if(el.dataset.latency){const value=+el.value;if(!el.checkValidity()||!Number.isFinite(value)){toast('Enter a valid hardware latency.',true);render();return;}commit(()=>p.speakers.find(g=>g.id===el.dataset.latency).latency=value);return;}
 if(el.dataset.field){
  const path=el.dataset.field;let value=el.dataset.text?el.value:el.type==='number'?+el.value:el.value;
  if(el.type==='number'&&(!el.checkValidity()||el.value===''||!Number.isFinite(value))){el.reportValidity();render();return;}
  if(el.dataset.dimension)value=toMetres(value,p.units);
  if(path.startsWith('room.')&&(value<.5||value>100)){toast('Room dimensions must be between 0.5 and 100 metres.',true);render();return;}
  if(path.startsWith('listener.')&&!pointInRoom(p.room,{...p.listener,[path.split('.')[1]]:value})){toast('The listener must be inside the floor plan and below the local ceiling.',true);render();return;}
  if(path==='reflection.delay'&&(value<.01||value>100)||path==='reflection.coefficient'&&(value<0||value>1)){toast('Reflection values are outside the supported range.',true);render();return;}
  commit(()=>{
   if(path==='subwooferCount'){const g=p.speakers.find(g=>g.id==='LFE');setSubCount(g,+value,p.room);}
   else if(path.startsWith('speaker.')){const [,id,k]=path.split('.'),g=p.speakers.find(g=>g.id===id);if(k==='gain')value=+value;if(k==='mirrorPair'){value=value==='true';if(value){p.cluster=false;g.x=-Math.abs(g.x);}}if(['x','y','z'].includes(k)){const pos=speakerPosition(g,selected);pos[k]=value;selected=positionSpeaker(g,selected,[pos.x,pos.y,pos.z]);}else g[k]=value;}
   else if(path.includes('.')){const [a,b]=path.split('.');p[a][b]=value;if(a==='room')p.listener=closestRoomPoint(p.room,p.listener);}
   else{p[path]=value;if(path==='layout'){relayout(p);p.preset='Custom project';}}
  });
 }
});

document.addEventListener('submit',e=>{
 if(features.submit(e))return;
 if(!e.target.closest('dialog'))return;
 e.preventDefault();const f=new FormData(e.target),n=k=>Number(f.get(k)),str=k=>String(f.get(k)||'').trim(),id=e.target.id;
 try{
  if(id==='project-form'){commit(()=>{p.name=str('name');p.description=str('description');p.roomContact={name:str('contact'),email:str('email'),address:str('address')};});}
  else if(id==='settings-form'){commit(()=>{for(const k of ['monitoring','headroom','surroundOffset'])p[k]=n(k);p.cluster=f.has('cluster');});}
  else if(id==='placement-form'){commit(()=>{p.radius=toMetres(n('radius'),p.units);p.ceilingInset=toMetres(n('inset'),p.units);relayout(p);});toast('Speaker placement updated');}
  else if(id==='acoustic-settings-form'){commit(()=>{for(const k of ['speed','commissioningSpeed','rt60'])p[k]=n(k);p.listener.x=toMetres(n('listenerX'),p.units);});}
  else if(id==='custom-speaker-form'){
   if(!str('name'))throw Error('Enter a make and model.');
   const s={id:`custom-spk-${uid()}`,name:str('name'),type:str('type'),role:str('role'),source:'Custom equipment'};
   if(s.type==='active')s.peakSPL=n('peakSPL');else Object.assign(s,{power:n('power'),impedance:n('impedance'),sensitivity:n('sensitivity'),sensitivityCorrection:0});
   const ctx=catalogueContext;
   if(ctx&&!ctx.amp&&ctx.role!==s.role)throw Error(`This channel requires a ${ctx.role==='monitor'?'studio monitor':'subwoofer'}.`);
   commit(()=>{p.customSpeakers.push(s);if(ctx&&!ctx.amp)p.speakers.find(g=>g.id===ctx.groupId).modelId=s.id;});toast('Custom speaker added');
  }else if(id==='custom-amp-form'){
   if(!str('name'))throw Error('Enter a make and model.');
   const a={id:`custom-amp-${uid()}`,name:str('name'),channels:n('channels'),stereo:{},bridged:{},source:'Custom equipment'};
   for(const z of [2,4,8,16]){if(f.get(`s${z}`))a.stereo[z]=n(`s${z}`);if(f.get(`b${z}`))a.bridged[z]=n(`b${z}`);}
   if(!Object.keys(a.stereo).length&&!Object.keys(a.bridged).length)throw Error('Enter at least one supported power rating.');
   const ctx=catalogueContext;commit(()=>{p.customAmps.push(a);if(ctx?.amp)p.speakers.find(g=>g.id===ctx.groupId).ampId=a.id;});toast('Custom amplifier added');
  }else return;
  modal.close();catalogueContext=null;
 }catch(err){toast(err.message,true);}
});

$('#project-file').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{const button=document.querySelector('[data-action="import"]');if(button)button.disabled=true;let incoming;if(/\.(xlsb|xlsx)$/i.test(file.name)){toast('Reading saved design data…');incoming=await importExcelWorkbook(file,catalogue);}else{if(file.size>5e6)throw Error('The project file exceeds 5 MB.');incoming=validateProject(JSON.parse(await file.text()));}commit(()=>p=incoming);toast('Project imported');}catch(err){toast(err instanceof SyntaxError?'This file does not contain valid project JSON.':String(err.message).replace(/workbook/gi,'design file'),true);}finally{e.target.value='';const button=document.querySelector('[data-action="import"]');if(button)button.disabled=false;}
});
$('#trace-file').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>5e6)throw Error('The trace exceeds 5 MB.');
  const sampled=parseSpectrumText(await file.text());
  commit(()=>{p.trace=sampled;p.traceInfo={name:file.name.slice(0,300),date:new Date().toISOString()};});toast(`${sampled.length.toLocaleString()} spectrum points imported`);
 }catch(err){toast(err.message,true);}finally{e.target.value='';}
});
$('#compare-trace-file').addEventListener('change',workspaceTools.importMeasurement);
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){modal.close();catalogueContext=null;}}});
modal.addEventListener('cancel',()=>catalogueContext=null);

// Dragging changes physical coordinates. Recalculation runs on release; SVG markers follow the pointer.
document.addEventListener('pointerdown',e=>{
 const node=e.target.closest('[data-speaker],[data-listener]');if(!node||!$('#interactive-diagram')?.contains(node)||e.button!==0)return;
 const svg=node.closest('svg'),mode=svg.dataset.diagram;
 if(mode==='3d'){if(node.dataset.speaker){selected=node.dataset.speaker;render();}toast('Use the top or side view to move speakers.');return;}
 const point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const local=point.matrixTransform(svg.getScreenCTM().inverse());
 const isListener=node.hasAttribute('data-listener'),selectedBefore=selected;
 if(!isListener)selectSpeaker(node.dataset.speaker);
 drag={pointerId:e.pointerId,mode,isListener,id:node.dataset.speaker,selectedBefore,svg,node,start:{x:local.x,y:local.y},original:clone(p),moved:false};
 svg.setPointerCapture(e.pointerId);e.preventDefault();
});
document.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.pointerId)return;
 const {svg,start,original,mode}=drag,point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const local=point.matrixTransform(svg.getScreenCTM().inverse());
 if(Math.hypot(local.x-start.x,local.y-start.y)>2)drag.moved=true;
 if(!drag.moved)return;
 const g=drag.isListener?null:groupFor(drag.id),old=g?original.speakers.find(s=>s.id===g.id):original.listener;
 const scale=mode==='plan'?Math.min(490/p.room.width,362/p.room.length):Math.min(540/p.room.length,300/roomMetrics(p.room).maxHeight);
 const dx=(local.x-start.x)/scale,dy=(local.y-start.y)/scale;
 const target=drag.isListener?p.listener:speakerPosition(g,drag.nextId||drag.id),startCoords=drag.isListener?original.listener:speakerPosition(old,drag.id);
 if(mode==='plan'){
  const q=closestRoomPoint(p.room,{x:startCoords.x+dx,y:startCoords.y+dy,z:startCoords.z}),x=q.x,y=q.y;
  if(drag.isListener){target.x=x;target.y=y;}else selected=drag.nextId=positionSpeaker(g,drag.nextId||drag.id,[x,y,startCoords.z]);
 }else{Object.assign(target,closestRoomPoint(p.room,{...startCoords,y:startCoords.y+dx,z:startCoords.z-dy}));if(!drag.isListener)selected=drag.nextId=positionSpeaker(g,drag.nextId||drag.id,[target.x,target.y,target.z]);}
 const ox=(680-p.room.width*scale)/2,oy=(490-p.room.length*scale)/2;
 const b=roomBounds(p.room),project=s=>mode==='plan'?[ox+(s.x-b.minX)*scale,oy+(s.y-b.minY)*scale]:[(680-p.room.length*scale)/2+(s.y-b.minY)*scale,378-s.z*scale];
 const coords=drag.isListener?[{selector:'[data-listener]',...p.listener}]:expandSpeakers(p).filter(s=>s.groupId===g.id).map(s=>({selector:`[data-speaker="${s.id}"]`,...s}));
 for(const s of coords){const [x,y]=project(s);const node=svg.querySelector(s.selector);node?.setAttribute('transform',`translate(${x} ${y})`);node?.classList.toggle('selected',s.id===selected);}
});
document.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.pointerId)return;
 if(drag.moved){history.record({project:drag.original,selected:drag.selectedBefore},{project:p,selected});save();}
 drag=null;render();
});
document.addEventListener('pointercancel',()=>{if(drag){p=drag.original;selected=drag.selectedBefore;drag=null;render();}});
document.addEventListener('keydown',e=>{
 if(geometryEditor.key(e))return;
 const shortcut=historyShortcut(e);if(shortcut&&!nativeUndoTarget(e.target)&&!modal.open){e.preventDefault();changeHistory(shortcut);return;}
 if(interfaceKey(e))return;
 workspaceTools.key(e);features.key(e);
 const node=e.target.closest('[data-speaker],[data-listener]');
 if(!node||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter',' '].includes(e.key))return;
 if(node.dataset.speaker)selectSpeaker(node.dataset.speaker);
 e.preventDefault();
 if(['Enter',' '].includes(e.key)){render();return;}
 const mode=node.closest('svg').dataset.diagram;if(mode==='3d')return;
 const delta=e.shiftKey?.1:.05,isListener=node.hasAttribute('data-listener');
 const speakerId=node.dataset.speaker;
 commit(()=>{
  const group=isListener?null:groupFor(speakerId),target=isListener?p.listener:speakerPosition(group,speakerId);
  if(mode==='plan'){
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){const x=clamp(target.x+(e.key==='ArrowLeft'?-1:1)*delta,roomBounds(p.room).minX,roomBounds(p.room).maxX);target.x=x;}
   else target.y=clamp(target.y+(e.key==='ArrowUp'?-1:1)*delta,roomBounds(p.room).minY,roomBounds(p.room).maxY);
  }else{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')target.y=clamp(target.y+(e.key==='ArrowLeft'?-1:1)*delta,roomBounds(p.room).minY,roomBounds(p.room).maxY);
   else target.z=clamp(target.z+(e.key==='ArrowUp'?1:-1)*delta,0,ceilingHeight(p.room,target.x,target.y));
  }
  Object.assign(target,closestRoomPoint(p.room,target));if(!isListener)selected=positionSpeaker(group,speakerId,[target.x,target.y,target.z]);
 });
 document.querySelector(isListener?'#interactive-diagram [data-listener]':`#interactive-diagram [data-speaker="${selected}"]`)?.focus();
});

document.addEventListener('toggle',e=>rememberDisclosure(e,ui),true);
