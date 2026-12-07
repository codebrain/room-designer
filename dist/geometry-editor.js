import {outline,roomBounds,roomMetrics,ceilingHeight,geometryErrors,enableOutline,insertWallVertex,deleteWallVertex,setWallLengthAngle,syncRoomExtents,roomFrame,wallSurfaces} from './room-geometry.js';
import {applyRoomGeometry,independentChannels,setSpeakerMount} from './speaker-mounts.js';
import {speakerPosition} from './subwoofers.js';
import {toDisplay,toMetres,clone,positionSpeaker} from './model.js';
import {escapeHTML as esc} from './response-chart.js';
import {uiIcon} from './interface.js';
const uid=prefix=>prefix+'-'+(crypto.randomUUID?.()||Math.random().toString(36).slice(2));
const fmt=(n,d=2)=>Number.isFinite(n)?n.toFixed(d):'—';
export function elevationSVG(room,axis='length'){
 const v=outline(room),metrics=roomMetrics(room),horizontal=p=>axis==='length'?p.y:p.x,min=axis==='length'?metrics.minY:metrics.minX,max=axis==='length'?metrics.maxY:metrics.maxX,k=Math.min(440/(max-min),140/metrics.maxHeight),x=p=>30+(horizontal(p)-min)*k,y=z=>180-z*k;
 return `<svg viewBox="0 0 500 210" role="img" aria-label="${axis==='length'?'Side':'Front'} elevation of room and sloped ceiling">${v.map((a,i)=>{const b=v[(i+1)%v.length];return `<polygon points="${x(a)},180 ${x(b)},180 ${x(b)},${y(ceilingHeight(room,b.x,b.y))} ${x(a)},${y(ceilingHeight(room,a.x,a.y))}" fill="#83cbd512" stroke="#83cbd5" stroke-width="1"/>`;}).join('')}<line x1="20" y1="180" x2="480" y2="180" stroke="#aaa"/><text x="30" y="202" fill="#b9b8ad" font-size="12">${axis==='length'?'FRONT → REAR':'LEFT → RIGHT'} · projected wall edges</text></svg>`;
}
export function createGeometryEditor(api){
 let selected={kind:'wall',id:'wall-front'},section='plan',grid=.1,snap=true,showSpeakers=false,drawing=null,preview=null,drag=null,controller=null,zoom=1,pan={x:0,y:0},lastFrame=null,error='';
 const p=()=>api.project(),unit=()=>p().units==='imperial'?'ft':'m',display=n=>toDisplay(n,p().units),dimension=n=>fmt(display(n),3);
 const num=(label,key,value,{dim=true,min,max,step='any'}={})=>`<label class="field"><span>${esc(label)}${dim?' ('+unit()+')':''}</span><input class="input" type="number" data-geometry-field="${key}" value="${dim?dimension(value):fmt(value,2)}" step="${step}" ${min!==undefined?`min="${dim?display(min):min}"`:''} ${max!==undefined?`max="${dim?display(max):max}"`:''} aria-label="${esc(label)}" required></label>`;
 function edit(fn){try{const next=clone(p().room);enableOutline(next);const follow=fn(next);syncRoomExtents(next);const errors=geometryErrors(next);if(errors.length)throw Error(errors.join(' '));error='';api.mutate(()=>{if(typeof follow==='function')follow();applyRoomGeometry(p(),next);});return true;}catch(e){error=e.message;api.toast(e.message,true);api.render();return false;}}
 function current(){return preview||p().room;}
 function frame(room){if(drag?.frame)return drag.frame;const b=roomBounds(room),all=drawing?.length?drawing:[],minX=Math.min(b.minX,...all.map(v=>v.x)),maxX=Math.max(b.maxX,...all.map(v=>v.x)),minY=Math.min(b.minY,...all.map(v=>v.y)),maxY=Math.max(b.maxY,...all.map(v=>v.y)),scale=Math.min(730/Math.max(1,maxX-minX+1),475/Math.max(1,maxY-minY+1))*zoom;return {scale,ox:450-((minX+maxX)/2-pan.x)*scale,oy:300-((minY+maxY)/2-pan.y)*scale};}
 function svgContent(){
  const room=current(),f=frame(room);lastFrame=f;const x=n=>f.ox+n*f.scale,y=n=>f.oy+n*f.scale,v=outline(room),invalid=geometryErrors(room).length>0,path=v.map(a=>`${x(a.x)},${y(a.y)}`).join(' '),step=Math.max(grid,Math.pow(10,Math.floor(Math.log10(40/f.scale)))),loX=-f.ox/f.scale,hiX=(900-f.ox)/f.scale,loY=-f.oy/f.scale,hiY=(620-f.oy)/f.scale;let lines='';
  for(let n=Math.ceil(loX/step)*step;n<=hiX;n+=step)lines+=`<line x1="${x(n)}" y1="0" x2="${x(n)}" y2="620"/>`;
  for(let n=Math.ceil(loY/step)*step;n<=hiY;n+=step)lines+=`<line x1="0" y1="${y(n)}" x2="900" y2="${y(n)}"/>`;
  const fdir=roomFrame(room),origin={x:(roomBounds(room).minX+roomBounds(room).maxX)/2,y:roomBounds(room).minY-.5},arrow={x:origin.x-fdir.rear[0]*.45,y:origin.y-fdir.rear[1]*.45};
  return `<defs><marker id="geometry-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5 0 7z" fill="#f6aa1c"/></marker></defs><rect width="900" height="620" fill="#11120f"/><g stroke="#8d8a7040" stroke-width=".6">${lines}</g><line x1="${x(0)}" y1="0" x2="${x(0)}" y2="620" stroke="#b0a0d940"/><line x1="0" y1="${y(0)}" x2="900" y2="${y(0)}" stroke="#b0a0d940"/>
   ${drawing===null?`<polygon points="${path}" fill="${invalid?'#ef9d981c':'#f6aa1c0c'}" stroke="${invalid?'#ef9d98':'#9b998a'}" stroke-width="2"/>${v.map((a,i)=>{const b=v[(i+1)%v.length],length=Math.hypot(b.x-a.x,b.y-a.y),active=selected.kind==='wall'&&selected.id===a.wallId;return `<g data-geometry-wall="${a.wallId}" tabindex="0" role="button" aria-label="${esc(a.name)}, ${dimension(length)} ${unit()}"><line x1="${x(a.x)}" y1="${y(a.y)}" x2="${x(b.x)}" y2="${y(b.y)}" stroke="transparent" stroke-width="18"/><line x1="${x(a.x)}" y1="${y(a.y)}" x2="${x(b.x)}" y2="${y(b.y)}" stroke="${active?'#f6aa1c':invalid?'#ef9d98':'#b9b7a4'}" stroke-width="${active?4:2}"/><text x="${(x(a.x)+x(b.x))/2}" y="${(y(a.y)+y(b.y))/2-10}" text-anchor="middle" class="geometry-dimension">${esc(a.name)} · ${dimension(length)} ${unit()}</text></g>`;}).join('')}${v.map((a,i)=>`<g data-geometry-vertex="${a.id}" tabindex="0" role="button" aria-label="Vertex ${i+1}, X ${dimension(a.x)}, Y ${dimension(a.y)} ${unit()}"><circle cx="${x(a.x)}" cy="${y(a.y)}" r="17" fill="transparent"/><circle cx="${x(a.x)}" cy="${y(a.y)}" r="${selected.kind==='vertex'&&selected.id===a.id?8:6}" fill="#111" stroke="${selected.kind==='vertex'&&selected.id===a.id?'#f6aa1c':'#83cbd5'}" stroke-width="2"/><text x="${x(a.x)+12}" y="${y(a.y)+22}" class="geometry-dimension">V${i+1}</text></g>`).join('')}`:`<polyline points="${drawing.map(v=>x(v.x)+','+y(v.y)).join(' ')}" fill="none" stroke="#f6aa1c" stroke-width="3"/>${drawing.map((v,i)=>`<circle cx="${x(v.x)}" cy="${y(v.y)}" r="7" fill="${i?'#83cbd5':'#f6aa1c'}"/>`).join('')}`}
   <line x1="${x(origin.x)}" y1="${y(origin.y)}" x2="${x(arrow.x)}" y2="${y(arrow.y)}" stroke="#f6aa1c" stroke-width="2" marker-end="url(#geometry-arrow)"/><text x="${x(origin.x)+15}" y="${y(origin.y)+4}" class="geometry-dimension">FRONT</text>
   ${showSpeakers&&drawing===null?p().speakers.filter(g=>g.enabled).flatMap(g=>g.labels.map(id=>({id,...speakerPosition(g,id)}))).map(s=>`<circle cx="${x(s.x)}" cy="${y(s.y)}" r="4" fill="#b0a0d9"><title>${esc(s.id)}</title></circle>`).join(''):''}
   <text x="20" y="598" class="geometry-dimension">${drawing!==null?'Click to add vertices · close the outline to save':`Grid ${dimension(grid)} ${unit()} · drag a vertex or wall · scroll to zoom · middle/right-drag to pan`}</text>`;
 }
 function inspector(){
  const room=p().room,v=outline(room),metrics=roomMetrics(room),wall=v.find(a=>a.wallId===selected.id),vertex=v.find(a=>a.id===selected.id);
  let content='';
  if(section==='ceiling')content=`<h3>Ceiling plane</h3><p class="hint">A flat floor with one ceiling plane. Positive rises lift the rear or right side. Both slopes can be used together.</p>${num('Front centre height','height',room.height,{min:.5,max:100})}<div class="fields2">${num('Rise front → rear','riseY',room.ceiling?.riseY||0,{min:-100,max:100})}${num('Rise left → right','riseX',room.ceiling?.riseX||0,{min:-100,max:100})}</div><div class="readouts"><div><span class="readout-label">Lowest point</span><strong>${dimension(metrics.minHeight)} ${unit()}</strong></div><div><span class="readout-label">Highest point</span><strong>${dimension(metrics.maxHeight)} ${unit()}</strong></div></div><p class="hint">Reference height is at the front of the bounding extent, halfway between its left and right limits. The ceiling remains planar over concave plans.</p><button data-geometry-action="flat">Make ceiling level</button>`;
  else if(section==='selection'){
   if(vertex){const index=v.indexOf(vertex);content=`<h3>Vertex ${index+1}</h3><div class="fields2">${num('Vertex X','vertexX',vertex.x,{min:-100,max:100})}${num('Vertex Y','vertexY',vertex.y,{min:-100,max:100})}</div><button data-geometry-action="delete" ${v.length<=3?'disabled':''}>Delete vertex</button><p class="hint">Neighbouring walls remain connected. Coordinates use the shared design origin.</p>`;}
   else if(wall){const index=v.indexOf(wall),end=v[(index+1)%v.length],length=Math.hypot(end.x-wall.x,end.y-wall.y),angle=Math.atan2(end.y-wall.y,end.x-wall.x)*180/Math.PI;content=`<h3>Wall ${index+1}</h3><label class="field"><span>Wall name</span><input class="input" data-geometry-field="wallName" value="${esc(wall.name)}" maxlength="80" aria-label="Wall name"></label><div class="fields2">${num('Wall length','wallLength',length,{min:.05,max:140})}${num('Bearing from +X','wallAngle',angle,{dim:false,min:-360,max:360})}</div><p class="hint">Length and bearing edits hold V${index+1} fixed and move V${(index+1)%v.length+1}. Connected walls follow the moved endpoint.</p><button data-geometry-action="insert">Insert midpoint vertex</button><p class="hint">Attached speakers follow this wall when its endpoints move.</p>`;}
   else content='<p>Select a wall or vertex in the plan to enter exact dimensions.</p>';
  }else content=`<h3>Floor plan</h3><p class="hint">Drag connected vertices or entire walls. Select a wall or vertex for exact dimensions.</p><div class="row wrap"><button data-geometry-action="draw">Draw new outline</button><button data-geometry-action="rectangle">Rectangle</button><button data-geometry-action="chamfer">Chamfered room</button><button data-geometry-action="lshape">L-shaped room</button></div><label class="field"><span>Grid spacing (${unit()})</span><select class="input" data-geometry-grid aria-label="Grid spacing">${[.05,.1,.25,.5,1].map(n=>`<option value="${n}" ${grid===n?'selected':''}>${dimension(n)} ${unit()}</option>`).join('')}</select></label><div class="row wrap"><label class="toggle"><input type="checkbox" data-geometry-snap ${snap?'checked':''}>Snap to grid</label><label class="toggle"><input type="checkbox" data-geometry-speakers ${showSpeakers?'checked':''}>Speaker markers</label></div><details class="ui-disclosure"><summary>Front direction & symmetry</summary><div class="disclosure-body">${num('Front direction rotation','yaw',room.frame?.yaw||0,{dim:false,min:-180,max:180})}<div class="fields2">${num('Symmetry origin X','axisX',room.frame?.x||0,{min:-100,max:100})}${num('Symmetry origin Y','axisY',room.frame?.y||0,{min:-100,max:100})}</div><p class="hint">0° faces −Y. Positive rotation turns the front direction toward +X. Linked pairs mirror about the axis through this origin; independent and mounted channels retain their positions.</p></div></details><details class="ui-disclosure"><summary>Vertex coordinates</summary><div class="disclosure-body table-wrap"><table class="mini-table"><thead><tr><th>Vertex</th><th>X (${unit()})</th><th>Y (${unit()})</th></tr></thead><tbody>${v.map((a,i)=>`<tr><td><button data-geometry-select="${a.id}">V${i+1}</button></td><td>${dimension(a.x)}</td><td>${dimension(a.y)}</td></tr>`).join('')}</tbody></table></div></details>`;
  return `<div class="geometry-inspector-tabs" role="tablist" aria-label="Geometry controls">${[['plan','Plan'],['ceiling','Ceiling'],['selection','Selection']].map(([key,label])=>`<button role="tab" data-geometry-section="${key}" aria-selected="${section===key}" class="${section===key?'active':''}">${label}</button>`).join('')}</div><div class="tool-pad geometry-inspector-body">${content}<button class="btn-primary" data-geometry-action="apply">Apply dimensions</button></div>`;
 }
 function view(){const metrics=roomMetrics(p().room);return `<div class="page-intro"><div><h2>Floor plan & ceiling</h2><p>Draw the physical room, enter exact wall dimensions and slope the ceiling along either or both axes.</p></div><button data-geometry-action="preview">${uiIcon('image')}View in 3D</button></div><div class="geometry-workspace"><section class="panel geometry-plan"><div class="panel-header"><div><h3>${drawing!==null?'Drawing a new outline':`${outline(p().room).length} connected walls`}</h3><p class="hint">${drawing!==null?'Click the grid to add each corner, then close the outline.':'Changes autosave · Ctrl+Z / Cmd+Z to undo'}</p></div><div class="row wrap">${drawing!==null?'<button data-geometry-action="finish" class="btn-primary">Close outline</button><button data-geometry-action="back">Remove last point</button><button data-geometry-action="cancel">Cancel</button>':'<button data-geometry-action="fit" aria-label="Fit floor plan">'+uiIcon('fit')+'</button>'}</div></div><div class="geometry-status" role="status" ${error?'':'hidden'}>${esc(error)}</div><svg id="geometry-plan" class="geometry-svg" viewBox="0 0 900 620" tabindex="0" role="group" aria-label="Editable floor plan. Drag vertices and walls or use arrow keys on a selected item.">${svgContent()}</svg><div class="geometry-summary"><span>Floor ${fmt(metrics.area,2)} m²</span><span>Volume ${fmt(metrics.volume,2)} m³</span><span>Height ${dimension(metrics.minHeight)}–${dimension(metrics.maxHeight)} ${unit()}</span></div></section><aside class="panel geometry-inspector">${inspector()}</aside></div><div class="grid2 geometry-elevations"><section class="panel panel-pad"><h3>Side elevation</h3>${elevationSVG(p().room,'length')}</section><section class="panel panel-pad"><h3>Front elevation</h3>${elevationSVG(p().room,'width')}</section></div>`;}
 function repaintCanvas(){const svg=document.getElementById('geometry-plan');if(svg)svg.innerHTML=svgContent();}
 function coordinates(e){const svg=document.getElementById('geometry-plan'),point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const local=point.matrixTransform(svg.getScreenCTM().inverse()),f=lastFrame||frame(current());return {x:(local.x-f.ox)/f.scale,y:(local.y-f.oy)/f.scale};}
 const snapped=n=>snap?Math.round(n/grid)*grid:n;
 function decorate(){
  const svg=document.getElementById('geometry-plan');if(!svg)return;controller=new AbortController();const options={signal:controller.signal};
  svg.addEventListener('contextmenu',e=>e.preventDefault(),options);
  svg.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.35,Math.min(5,zoom*Math.exp(-e.deltaY*.001)));repaintCanvas();},{...options,passive:false});
  svg.addEventListener('pointerdown',e=>{
   if(e.button===2||e.button===1){e.preventDefault();svg.setPointerCapture(e.pointerId);drag={kind:'pan',pointerId:e.pointerId,start:coordinates(e),pan:{...pan},frame:frame(current())};return;}
   if(e.button!==0)return;e.preventDefault();svg.focus();
   if(drawing!==null){const point=coordinates(e);drawing.push({x:snapped(point.x),y:snapped(point.y)});repaintCanvas();return;}
   const vertex=e.target.closest('[data-geometry-vertex]'),wall=e.target.closest('[data-geometry-wall]');if(!vertex&&!wall)return;
   selected=vertex?{kind:'vertex',id:vertex.dataset.geometryVertex}:{kind:'wall',id:wall.dataset.geometryWall};section='selection';svg.setPointerCapture(e.pointerId);drag={...selected,pointerId:e.pointerId,start:coordinates(e),frame:frame(p().room),original:clone(p().room),moved:false};
  },options);
  svg.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointerId)return;const q=coordinates(e),dx=q.x-drag.start.x,dy=q.y-drag.start.y;
   if(drag.kind==='pan'){pan={x:drag.pan.x+dx,y:drag.pan.y+dy};drag.frame=null;repaintCanvas();return;}
   if(Math.hypot(dx,dy)*drag.frame.scale<2&&!drag.moved)return;drag.moved=true;preview=clone(drag.original);enableOutline(preview);const v=preview.outline,index=v.findIndex(a=>drag.kind==='vertex'?a.id===drag.id:a.wallId===drag.id),indices=drag.kind==='vertex'?[index]:[index,(index+1)%v.length],sx=snapped(v[index].x+dx)-v[index].x,sy=snapped(v[index].y+dy)-v[index].y;
   for(const i of indices){v[i].x+=sx;v[i].y+=sy;}syncRoomExtents(preview);repaintCanvas();
   const status=document.querySelector('.geometry-status'),errors=geometryErrors(preview);status.hidden=!errors.length;status.textContent=errors.join(' ');
  },options);
  svg.addEventListener('pointerup',e=>{if(!drag||e.pointerId!==drag.pointerId)return;const d=drag,next=preview;drag=null;preview=null;if(d.kind==='pan'){repaintCanvas();return;}if(d.moved&&next)edit(room=>Object.assign(room,next));else api.render();},options);
  svg.addEventListener('pointercancel',()=>{drag=null;preview=null;api.render();},options);
 }
 function beforeRender(){controller?.abort();controller=null;drag=null;preview=null;}
 function click(e,b){
  if(b.dataset.geometrySection){section=b.dataset.geometrySection;api.render();return true;}
  if(b.dataset.geometrySelect){selected={kind:'vertex',id:b.dataset.geometrySelect};section='selection';api.render();return true;}
  const action=b.dataset.geometryAction;if(!action)return false;
  if(action==='apply'){applyFields();return true;}
  if(action==='preview'){drawing=null;api.openLayout();return true;}
  if(action==='fit'){zoom=1;pan={x:0,y:0};repaintCanvas();return true;}
  if(action==='draw'){drawing=[];error='';api.render();return true;}
  if(action==='cancel'){drawing=null;error='';api.render();return true;}
  if(action==='back'){drawing?.pop();repaintCanvas();return true;}
  if(action==='finish'){
   if(!drawing||drawing.length<3){error='Draw at least three wall vertices.';api.render();return true;}
   const vertices=drawing.map((v,i)=>({...v,id:uid('v'),wallId:uid('wall'),name:'Wall '+(i+1)}));if(edit(r=>r.outline=vertices)){drawing=null;selected={kind:'wall',id:vertices[0].wallId};api.render();}return true;
  }
  if(action==='flat')edit(r=>r.ceiling={riseX:0,riseY:0});
  if(action==='insert'){if(selected.kind!=='wall')return true;edit(r=>{const wall=wallSurfaces(r).find(w=>w.id===selected.id),point=insertWallVertex(r,selected.id),transfers=[];for(const g of p().speakers)for(const m of Object.values(g.mounts||{}))if(m.wallId===selected.id&&m.offset>wall.length/2)transfers.push(m);selected={kind:'vertex',id:point.id};return ()=>{for(const mount of transfers){mount.wallId=point.wallId;mount.offset-=wall.length/2;}};});}
  if(action==='delete'&&selected.kind==='vertex')edit(r=>{deleteWallVertex(r,selected.id);selected={kind:'wall',id:outline(r)[0].wallId};});
  if(['rectangle','chamfer','lshape'].includes(action))edit(r=>{
   const w=r.width,l=r.length,x=-w/2,y=0,coords=action==='rectangle'?[[x,y],[x+w,y],[x+w,l],[x,l]]:action==='chamfer'?[[x+w*.15,y],[x+w*.85,y],[x+w,l*.15],[x+w,l],[x,l],[x,l*.15]]:[[x,y],[x+w,y],[x+w,l*.58],[x+w*.58,l*.58],[x+w*.58,l],[x,l]];
   r.outline=coords.map(([x,y],i)=>({id:uid('v'),wallId:uid('wall'),name:'Wall '+(i+1),x,y}));selected={kind:'wall',id:r.outline[0].wallId};zoom=1;pan={x:0,y:0};
  });return true;
 }
 function setField(r,key,metres,value){
   const v=r.outline,wall=v.find(a=>a.wallId===selected.id),vertex=v.find(a=>a.id===selected.id);
   if(key==='height')r.height=metres;
   else if(['riseX','riseY'].includes(key)){r.ceiling??={riseX:0,riseY:0};r.ceiling[key]=metres;}
   else if(key==='wallName'){if(wall)wall.name=value;}
   else if(['vertexX','vertexY'].includes(key)){if(vertex)vertex[key==='vertexX'?'x':'y']=metres;}
   else if(['wallLength','wallAngle'].includes(key)&&wall){const next=v[(v.indexOf(wall)+1)%v.length],length=key==='wallLength'?metres:Math.hypot(next.x-wall.x,next.y-wall.y),angle=key==='wallAngle'?value:Math.atan2(next.y-wall.y,next.x-wall.x)*180/Math.PI;setWallLengthAngle(r,wall.wallId,length,angle);}
   else if(['yaw','axisX','axisY'].includes(key)){r.frame??={yaw:0,x:0,y:0};r.frame[key==='yaw'?'yaw':key==='axisX'?'x':'y']=key==='yaw'?value:metres;}
 }
 function applyFields(){
  const fields=[...document.querySelectorAll('.geometry-inspector [data-geometry-field]')];
  if(fields.some(el=>!el.checkValidity()||el.value==='')){fields.find(el=>!el.checkValidity()||el.value==='')?.reportValidity();return;}
  const values=fields.map(el=>{const key=el.dataset.geometryField,value=key==='wallName'?el.value:Number(el.value);return {key,value,metres:key==='wallName'||['wallAngle','yaw'].includes(key)?value:toMetres(value,p().units)};});
  edit(room=>{for(const field of values)setField(room,field.key,field.metres,field.value);});
 }
 function change(e){const el=e.target;
  if(el.hasAttribute('data-geometry-grid')){grid=Number(el.value);repaintCanvas();return true;}
  if(el.hasAttribute('data-geometry-snap')){snap=el.checked;return true;}
  if(el.hasAttribute('data-geometry-speakers')){showSpeakers=el.checked;repaintCanvas();return true;}
  const key=el.dataset.geometryField;if(!key)return false;
  if(!el.checkValidity()||el.value===''){el.reportValidity();return true;}
  const value=key==='wallName'?el.value:Number(el.value),metres=key==='wallName'||['wallAngle','yaw'].includes(key)?value:toMetres(value,p().units);
  edit(r=>setField(r,key,metres,value));return true;
 }
 function key(e){
  if(e.target.hasAttribute('data-geometry-field')&&e.key==='Enter'){e.preventDefault();applyFields();return true;}
  if(drawing!==null&&document.getElementById('geometry-plan')){if(e.key==='Escape'){e.preventDefault();drawing=null;api.render();return true;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.closest('input,textarea')){e.preventDefault();drawing.pop();repaintCanvas();return true;}}
  const node=e.target.closest('[data-geometry-vertex],[data-geometry-wall]');if(!node)return false;
  const kind=node.hasAttribute('data-geometry-vertex')?'vertex':'wall',id=node.dataset.geometryVertex||node.dataset.geometryWall;selected={kind,id};section='selection';
  if(['Enter',' '].includes(e.key)){e.preventDefault();api.render();return true;}
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return false;e.preventDefault();const step=grid*(e.shiftKey?10:1),dx=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0,dy=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0;
  edit(r=>{const v=r.outline,i=v.findIndex(a=>kind==='vertex'?a.id===id:a.wallId===id);for(const j of kind==='vertex'?[i]:[i,(i+1)%v.length]){v[j].x+=dx;v[j].y+=dy;}});document.querySelector(`[data-geometry-${kind}="${id}"]`)?.focus();return true;
 }
 return {view,decorate,beforeRender,click,change,key};
}

export function mountControls(p,group,speaker){
 const mount=group.mounts?.[speaker.id],type=mount?.type||'free',walls=wallSurfaces(p.room),unit=p.units==='imperial'?'ft':'m',display=v=>fmt(toDisplay(v,p.units),3);
 return `<section class="speaker-mount-controls"><label class="field"><span>Mounting condition · ${esc(speaker.id)}</span><select class="input" data-mount-field="type" aria-label="Speaker mounting condition">${[['free','Freestanding'],['wall','Wall attached'],['flush','Flush mounted in rigid baffle']].map(([value,label])=>`<option value="${value}" ${type===value?'selected':''}>${label}</option>`).join('')}</select></label>${type==='free'?'':`<label class="field"><span>Mounting wall</span><select class="input" data-mount-field="wallId" aria-label="Mounting wall">${walls.map(w=>`<option value="${w.id}" ${mount.wallId===w.id?'selected':''}>${esc(w.name)}</option>`).join('')}</select></label><div class="fields2">${[['offset','Along wall',mount.offset],['z','Acoustic centre height',mount.z],...(type==='wall'?[['standOff','Stand-off from wall',mount.standOff||0]]:[])].map(([key,label,value])=>`<label class="field"><span>${label} (${unit})</span><input class="input" type="number" min="0" max="${toDisplay(key==='standOff'?5:200,p.units)}" step="any" value="${display(value)}" data-mount-field="${key}" aria-label="${label}" required></label>`).join('')}</div><p class="hint">${type==='flush'?'Acoustic centre lies in the wall plane and faces into the room. The same-wall first reflection is omitted. Other reflections and room modes remain.':'Position follows the selected wall and its inward normal.'} Mounting does not automatically change the entered SPL gain or manufacturer calibration. Coordinate dragging detaches this channel.</p>`}${group.labels.length===2&&!group.independentPositions?'<button data-mount-independent>Move these channels independently</button>':group.labels.length===2&&group.independentPositions&&!['LFE','BM'].includes(group.id)&&!Object.keys(group.mounts||{}).length?'<button data-mount-linked>Link pair about symmetry axis</button>':''}</section>`;
}
export function changeMount(project,group,id,field,value){
 if(field==='independent'){independentChannels(group);return;}
 if(field==='linked'){if(group.labels.length!==2||Object.keys(group.mounts||{}).length)throw Error('Detach mounted channels before linking the pair.');const point=speakerPosition(group,id);delete group.independentPositions;if(project.room.frame)group.mirrorFrame=clone(project.room.frame);else delete group.mirrorFrame;group.mirrorPair=true;return positionSpeaker(group,id,[point.x,point.y,point.z]);}
 const position=speakerPosition(group,id),walls=wallSurfaces(project.room),candidates=walls.map(w=>{const t=Math.max(0,Math.min(1,((position.x-w.a.x)*(w.b.x-w.a.x)+(position.y-w.a.y)*(w.b.y-w.a.y))/(w.length*w.length)));return {wall:w,offset:t*w.length,distance:Math.hypot(position.x-w.a.x-t*(w.b.x-w.a.x),position.y-w.a.y-t*(w.b.y-w.a.y))};}).sort((a,b)=>a.distance-b.distance),nearest=candidates[0],next={type:'free',wallId:nearest.wall.id,offset:nearest.offset,z:position.z,standOff:.1,...group.mounts?.[id],[field]:value};setSpeakerMount(project,group,id,next);
}
