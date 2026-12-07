import {numericalPressure} from './numerical-results.js';
import {roomBounds,roomMetrics,pointInRoom} from './room-geometry.js';
// Analytic or finite-element rigid-boundary eigenfunction; never a measured SPL map.
// Modal indices x/y/z mean length/width/height; spatial coordinates X/Y/Z mean width/length/height.
export function modePressure(mode,room,[x,y,z]){if(mode.type==='numerical')return numericalPressure(mode,[x,y,z]);return Math.cos(mode.x*Math.PI*y/room.length)*Math.cos(mode.y*Math.PI*(x+room.width/2)/room.width)*Math.cos(mode.z*Math.PI*z/room.height);}
export function modeSamples(mode,room,kind='volume',slice=.5){
 if(mode.type==='numerical'){
  const b=roomBounds(room),h=roomMetrics(room).maxHeight,samples=[],nx=kind==='volume'?18:34,ny=kind==='volume'?26:40,nz=kind==='volume'?12:28;
  const put=(x,y,z)=>{if(!pointInRoom(room,{x,y,z}))return;const point=[x,y,z],pressure=numericalPressure(mode,point);if(pressure!==null)samples.push({point,pressure});};
  if(kind==='volume')for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)for(let k=0;k<=nz;k++)put(b.minX+i*room.width/nx,b.minY+j*room.length/ny,k*h/nz);
  else if(kind==='height')for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)put(b.minX+i*room.width/nx,b.minY+j*room.length/ny,slice*h);
  else if(kind==='length')for(let i=0;i<=nx;i++)for(let k=0;k<=nz;k++)put(b.minX+i*room.width/nx,b.minY+slice*room.length,k*h/nz);
  else if(kind==='width')for(let j=0;j<=ny;j++)for(let k=0;k<=nz;k++)put(b.minX+slice*room.width,b.minY+j*room.length/ny,k*h/nz);
  return samples;
 }
 const samples=[],nx=kind==='volume'?18:34,ny=kind==='volume'?26:40,nz=kind==='volume'?12:28;
 const put=(x,y,z)=>{const point=[x,y,z];samples.push({point,pressure:modePressure(mode,room,point)});};
 if(kind==='volume'){for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)for(let k=0;k<=nz;k++)put(-room.width/2+i*room.width/nx,j*room.length/ny,k*room.height/nz);}
 else if(kind==='height'){for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)put(-room.width/2+i*room.width/nx,j*room.length/ny,slice*room.height);}
 else if(kind==='length'){for(let i=0;i<=nx;i++)for(let k=0;k<=nz;k++)put(-room.width/2+i*room.width/nx,slice*room.length,k*room.height/nz);}
 else if(kind==='width'){for(let j=0;j<=ny;j++)for(let k=0;k<=nz;k++)put(-room.width/2+slice*room.width,j*room.length/ny,k*room.height/nz);}
 return samples;
}
export function drawModeField(scene,samples,volume=true){
 const ctx=scene.ctx,points=samples.map(s=>({...s,screen:scene.projectPoint(s.point)})).filter(s=>s.screen&&Math.abs(s.pressure)>.04).sort((a,b)=>b.screen.depth-a.screen.depth);
 ctx.save();for(const {screen:p,pressure}of points){const magnitude=Math.abs(pressure);ctx.globalAlpha=(volume?.03:.08)+(volume?.19:.7)*magnitude*magnitude;ctx.fillStyle=pressure>=0?'#f6aa1c':'#83cbd5';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(1.2,Math.min(volume?7:9,p.scale*(volume?.08:.11))),0,Math.PI*2);ctx.fill();}ctx.restore();
}
export function modePitch(f){if(!(f>0))return null;const midi=69+12*Math.log2(f/440),nearest=Math.round(midi),names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];return {note:names[((nearest%12)+12)%12]+(Math.floor(nearest/12)-1),cents:(midi-nearest)*100};}

export class ModeTone{
 constructor(factory=()=>new (globalThis.AudioContext||globalThis.webkitAudioContext)()){this.factory=factory;this.context=null;this.oscillator=null;this.gain=null;this.serial=0;}
 async play(f,db=-48){
  if(!Number.isFinite(f)||f<20||f>300||!Number.isFinite(db)||db< -60||db> -18)throw Error('Use 20–300 Hz and −60 to −18 dBFS.');
  this.stop();const serial=this.serial,context=this.context||(this.context=this.factory());if(context.state==='suspended')await context.resume();if(serial!==this.serial)return false;
  const oscillator=context.createOscillator(),gain=context.createGain();oscillator.type='sine';oscillator.frequency.setValueAtTime(f,context.currentTime);gain.gain.setValueAtTime(0,context.currentTime);gain.gain.linearRampToValueAtTime(10**(db/20),context.currentTime+.04);oscillator.connect(gain);gain.connect(context.destination);oscillator.start();this.oscillator=oscillator;this.gain=gain;return true;
 }
 setLevel(db){if(db< -60||db> -18||!Number.isFinite(db))return;this.gain?.gain.setTargetAtTime(10**(db/20),this.context.currentTime,.02);}
 stop(){this.serial++;const oscillator=this.oscillator,gain=this.gain;this.oscillator=null;this.gain=null;if(!oscillator)return;const now=this.context.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(0,now,.008);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};oscillator.stop(now+.05);}
 destroy(){this.stop();const context=this.context;this.context=null;return context?.close();}
}
