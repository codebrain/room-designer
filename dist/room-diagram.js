import {outline,ceilingHeight,needsNumericalModes,roomBounds,roomMetrics} from './room-geometry.js';
import {toDisplay} from './model.js';
import {escapeHTML as esc} from './markup.js';
import {isSubGroup,isOverheadGroup,channelColor} from './channels.js';

const fmt=(v,n=2)=>Number.isFinite(v)?v.toLocaleString('en-AU',{minimumFractionDigits:n,maximumFractionDigits:n}):'—';

// Plan, side and isometric drawings share this frame with pointer dragging.
export function diagramFrame(room,mode){
 const numerical=needsNumericalModes(room),bounds=roomBounds(room),metrics=roomMetrics(room),width=680,height=490;
 if(mode==='plan'){
  const scale=Math.min(490/room.width,362/room.length),rw=room.width*scale,rh=room.length*scale,ox=(width-rw)/2,oy=(height-rh)/2;
  return {width,height,scale,mode,numerical,bounds,metrics,ox,oy,rw,rh,project:s=>[ox+(s.x-bounds.minX)*scale,oy+(s.y-bounds.minY)*scale]};
 }
 if(mode==='side'){
  const span=numerical?metrics.maxHeight:room.height,scale=Math.min(540/room.length,300/span),x0=(width-room.length*scale)/2,z0=378,originY=numerical?bounds.minY:0;
  return {width,height,scale,mode,numerical,bounds,metrics,x0,z0,originY,project:s=>[x0+(s.y-originY)*scale,z0-s.z*scale]};
 }
 const scale=Math.min(480/(room.width+room.length)*1.4,90),bx=340,by=390;
 return {width,height,scale,mode,numerical,bounds,metrics,project:s=>[bx+(s.x-s.y+room.length/2)*scale*0.75,by-(s.x+s.y-room.length/2)*scale*0.32-s.z*scale]};
}

export function roomDiagram(project,analysis,{mode='plan',selected,report=false}={}){
 const p=project,room=p.room,l=p.listener,frame=diagramFrame(room,mode);
 const W=frame.width,H=frame.height,bounds=frame.bounds,scale=frame.scale,projection=frame.project;
 const dist=(v,n=2)=>fmt(toDisplay(v,p.units),n),unit=()=>p.units==='imperial'?'ft':'m';
 const projectListener=projection(l);
 let base='';
 if(mode==='plan'&&!frame.numerical){
  const {ox,oy,rw,rh}=frame,[lx,ly]=projectListener;
  let grid='';for(let x=0;x<=room.width;x+=0.5)grid+=`<line x1="${ox+x*scale}" y1="${oy}" x2="${ox+x*scale}" y2="${oy+rh}"/>`;for(let y=0;y<=room.length;y+=0.5)grid+=`<line x1="${ox}" y1="${oy+y*scale}" x2="${ox+rw}" y2="${oy+y*scale}"/>`;
  base=`<defs><clipPath id="room-clip${report?'r':''}"><rect x="${ox}" y="${oy}" width="${rw}" height="${rh}"/></clipPath></defs><rect class="room-fill" x="${ox}" y="${oy}" width="${rw}" height="${rh}" fill="#171714" stroke="#77776d" stroke-width="1.3"/><g stroke="#3b3b34" stroke-width=".5" opacity=".65">${grid}</g><g clip-path="url(#room-clip${report?'r':''})"><circle cx="${lx}" cy="${ly}" r="${p.radius*scale}" fill="none" stroke="#a2a292" stroke-dasharray="4 6" stroke-width="1"/><path d="M${lx} ${oy}V${oy+rh}" fill="none" stroke="#77776d" stroke-dasharray="3 7" opacity=".6"/></g><line x1="${ox-30}" y1="${oy}" x2="${ox-30}" y2="${oy+rh}" stroke="#77776d"/><path d="m${ox-34} ${oy+5} 8-10 m-8 ${rh+10} 8-10" fill="none" stroke="#a2a292"/><text x="${ox-43}" y="${oy+rh/2}" class="dimension" text-anchor="middle" transform="rotate(-90 ${ox-43} ${oy+rh/2})">${dist(room.length)} ${unit()}</text><line x1="${ox}" y1="${oy+rh+31}" x2="${ox+rw}" y2="${oy+rh+31}" stroke="#77776d"/><path d="m${ox+4} ${oy+rh+27}-8 8 m${rw+8}-8-8 8" fill="none" stroke="#a2a292"/><text x="${W/2}" y="${oy+rh+48}" class="dimension" text-anchor="middle">${dist(room.width)} ${unit()}</text><text x="${W/2}" y="${oy-20}" class="edge-label" text-anchor="middle">FRONT WALL</text><text x="${ox+rw+18}" y="${oy+rh/2}" class="edge-label" text-anchor="middle" transform="rotate(90 ${ox+rw+18} ${oy+rh/2})">${esc(p.layout)} MONITORING</text>`;
 }else if(mode==='side'&&!frame.numerical){
  const k=scale,x0=frame.x0,z0=frame.z0;
  base=`<rect class="room-fill" x="${x0}" y="${z0-room.height*k}" width="${room.length*k}" height="${room.height*k}" fill="#171714" stroke="#77776d"/><line x1="${x0}" y1="${z0-l.z*k}" x2="${x0+room.length*k}" y2="${z0-l.z*k}" stroke="#77776d" stroke-dasharray="4 7"/><text class="dimension" x="${W/2}" y="${z0+35}" text-anchor="middle">${dist(room.length)} ${unit()}</text><text class="dimension" x="${x0-15}" y="${z0-room.height*k/2}" text-anchor="end">${dist(room.height)} ${unit()}</text><text class="edge-label" x="${x0+15}" y="${z0-room.height*k-18}">FRONT</text><text class="edge-label" x="${x0+room.length*k-15}" y="${z0-room.height*k-18}" text-anchor="end">REAR</text><text class="dimension" x="${W/2}" y="440" text-anchor="middle">Left channels shown · linked pairs overlap</text>`;
 }else if(mode==='3d'){
  const corners=[[-room.width/2,0],[room.width/2,0],[room.width/2,room.length],[-room.width/2,room.length]];
  const points=z=>corners.map(([x,y])=>projection({x,y,z}).join(',')).join(' ');
  base=`<polygon points="${points(0)}" fill="#242420" stroke="#77776d"/><polygon points="${points(room.height)}" fill="none" stroke="#77776d" stroke-dasharray="5 5"/>${corners.map(([x,y])=>{const a=projection({x,y,z:0}),b=projection({x,y,z:room.height});return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#77776d" stroke-dasharray="4 4"/>`;}).join('')}<text class="dimension" x="340" y="470" text-anchor="middle">${dist(room.length)} × ${dist(room.width)} × ${dist(room.height)} ${unit()}</text>`;
 }
 if(frame.numerical&&mode==='plan'){
  const vertices=outline(room),metrics=frame.metrics,sx=x=>projection({x,y:bounds.minY})[0],sy=y=>projection({x:bounds.minX,y})[1];
  const points=vertices.map(v=>`${sx(v.x)},${sy(v.y)}`).join(' '),clip='actual-room-'+(report?'report':'view');let grid='';for(let x=Math.ceil(bounds.minX/.5)*.5;x<=bounds.maxX;x+=.5)grid+=`<line x1="${sx(x)}" y1="${sy(bounds.minY)}" x2="${sx(x)}" y2="${sy(bounds.maxY)}"/>`;for(let y=Math.ceil(bounds.minY/.5)*.5;y<=bounds.maxY;y+=.5)grid+=`<line x1="${sx(bounds.minX)}" y1="${sy(y)}" x2="${sx(bounds.maxX)}" y2="${sy(y)}"/>`;
  base=`<defs><clipPath id="${clip}"><polygon points="${points}"/></clipPath></defs><polygon points="${points}" fill="#171714" stroke="#aaa795" stroke-width="1.5"/><g clip-path="url(#${clip})"><g stroke="#79766955" stroke-width=".5">${grid}</g><circle cx="${sx(l.x)}" cy="${sy(l.y)}" r="${p.radius*scale}" fill="none" stroke="#a2a292" stroke-dasharray="4 6"/></g><text x="340" y="25" class="edge-label" text-anchor="middle">PHYSICAL FLOOR PLAN</text><text x="340" y="477" class="dimension" text-anchor="middle">${vertices.length} walls · ${fmt(metrics.area,1)} m² · ${fmt(metrics.volume,1)} m³</text>`;
 }else if(frame.numerical&&mode==='side'){
  const vertices=outline(room),metrics=frame.metrics,k=scale,x0=frame.x0,z0=frame.z0,x=point=>projection({x:0,y:point.y,z:0})[0];
  base=vertices.map((a,i)=>{const b=vertices[(i+1)%vertices.length];return `<polygon points="${x(a)},${z0} ${x(b)},${z0} ${x(b)},${z0-ceilingHeight(room,b.x,b.y)*k} ${x(a)},${z0-ceilingHeight(room,a.x,a.y)*k}" fill="#83cbd508" stroke="#77776d"/>`;}).join('')+`<text class="dimension" x="340" y="440" text-anchor="middle">Side elevation · projected wall edges · ceiling ${dist(metrics.minHeight)}–${dist(metrics.maxHeight)} ${unit()}</text>`;
 }
 const [lx,ly]=projectListener;
 const visible=analysis.speakers.filter(s=>mode!=='side'||!s.id.startsWith('R'));
 const lines=visible.filter(s=>!isSubGroup(s)).map(s=>{const [x,y]=projection(s);return `<line x1="${lx}" y1="${ly}" x2="${x}" y2="${y}" stroke="${s.id===selected&&!report?'#f6aa1c':'#77776d'}" stroke-width="${s.id===selected&&!report?1.2:0.6}" opacity="${s.id===selected&&!report?.8:.36}"/>`;}).join('');
 const nodes=visible.map(s=>{
  const [x,y]=projection(s),isTop=isOverheadGroup(s),isSub=isSubGroup(s),color=channelColor(s);
  const active=s.id===selected&&!report,angle=mode==='plan'?(Math.atan2(l.x-s.x,s.y-l.y)*180/Math.PI):0;
  const shape=isSub?`<rect class="node-shape" x="-9" y="-9" width="18" height="18" rx="3" fill="#262622" stroke="${color}" stroke-width="1.5"/><circle r="4" fill="none" stroke="${color}"/>`:isTop?`<path class="node-shape" d="M0-9 9 0 0 9-9 0z" fill="#262622" stroke="${color}" stroke-width="1.5"/><circle r="2" fill="${color}"/>`:`<g transform="rotate(${angle})"><path class="node-shape" d="M-8-9H8L6 8H-6z" fill="#262622" stroke="${color}" stroke-width="1.5"/><path d="M-4 3H4" stroke="${color}"/></g>`;
  const align=mode==='plan'?(s.x<l.x?'end':s.x>l.x?'start':'middle'):'middle',tx=mode==='plan'?(s.x<l.x?-18:s.x>l.x?18:0):0,ty=mode==='plan'&&s.x!==l.x?4:-17;
  return `<g class="speaker-node${active?' selected':''}" transform="translate(${x} ${y})" ${report?'':`data-speaker="${s.id}" tabindex="0" role="button" aria-label="${esc(s.id+' '+s.name+', '+dist(s.distance)+' '+unit())}"`}><title>${esc(s.id)} · ${esc(s.spec?.name||s.name)} · ${dist(s.distance)} ${unit()}</title><circle r="19" fill="transparent"/><circle class="selection-ring" r="18" fill="#f6aa1c12" stroke="#f6aa1c55"/>${shape}<text class="speaker-label" x="${tx}" y="${ty}" text-anchor="${align}"${isTop?` style="fill:${color}"`:''}>${esc(s.id)}</text></g>`;
 }).join('');
 return `<svg class="room-diagram" viewBox="0 0 ${W} ${H}" role="${report?'img':'group'}" aria-label="${mode==='plan'?'Top view':mode==='side'?'Side view':'Isometric view'} of the ${esc(p.layout)} speaker layout" data-diagram="${mode}">${base}${lines}<g ${report?'':`data-listener="true" tabindex="0" role="button" aria-label="Listening position, drag to move"`} transform="translate(${lx} ${ly})" style="cursor:${report?'default':'grab'}"><circle r="23" fill="#111111" stroke="#a2a292" stroke-dasharray="2 4"/><circle r="9" fill="#e5e4db" stroke="#f0f4f7"/><path d="M-6-12 0-19 6-12" fill="none" stroke="#e5e4db" stroke-width="1.5"/><path d="M-5 8v5h10V8" fill="#e5e4db"/><circle r="25" fill="transparent"/></g>${nodes}</svg>`;
}
