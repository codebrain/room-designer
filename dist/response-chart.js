export const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeColor=c=>/^#[\da-f]{3,8}$/i.test(c||'')?c:'#f6aa1c';
const cleanValues=values=>[...new Map(values.filter(v=>Number.isFinite(v.f)&&v.f>0).map(v=>[v.f,{f:v.f,spl:Number.isFinite(v.spl)?v.spl:null}])).values()].sort((a,b)=>a.f-b.f);
export function responseData(series,{label='Frequency response',unit='dB',zero=false,band=null,bandLabel='Minimum–maximum across points',range=null}={}){
 const valid=series.map(s=>({name:s.name,color:safeColor(s.color),width:s.width||2,dashed:!!s.dashed,points:!!s.points,values:cleanValues(s.values)})).filter(s=>s.values.some(v=>v.spl!==null));
 const envelope=(band||[]).filter(v=>Number.isFinite(v.f)&&v.f>0&&Number.isFinite(v.min)&&Number.isFinite(v.max)).map(v=>({f:v.f,min:v.min,max:v.max})).sort((a,b)=>a.f-b.f);
 const rows=valid.flatMap(s=>s.values).filter(v=>v.spl!==null),frequencies=[...rows.map(v=>v.f),...envelope.map(v=>v.f)];if(!frequencies.length)return null;
 const low=range?.[0]??Math.min(...frequencies),high=range?.[1]??Math.max(...frequencies);if(!(low>0&&high>low))return null;
 return {label,unit,zero,series:valid,band:envelope,bandLabel,low,high};
}
export function responseBounds(data,{expanded=false,detail=false}={}){
 const seconds=data.unit.includes('seconds'),step=seconds?.05:5,levels=[...data.series.flatMap(s=>s.values.map(v=>v.spl).filter(Number.isFinite)),...data.band.flatMap(v=>[v.min,v.max])];
 let min=Math.min(...levels),max=Math.max(...levels);if(!detail){min=Math.min(0,min);max=Math.max(0,max);}
 let bottom=Math.floor(min/step)*step,top=Math.ceil(max/step)*step;
 if(detail){const pad=Math.max((max-min)*.08,seconds?.001:.1);bottom=min-pad;top=max+pad;}
 if(data.zero&&!detail){const extent=Math.max(seconds?.05:2,Math.abs(bottom),Math.abs(top));bottom=-extent;top=extent;}
 if(!detail&&top-bottom<step){bottom-=step/2;top+=step/2;}
 return {low:data.low,high:data.high,bottom,top,left:100,right:1055,plotTop:42,plotBottom:expanded?555:270,width:1100,height:expanded?635:350,seconds};
}
function levelTicks(bottom,top){const rough=(top-bottom)/6,power=10**Math.floor(Math.log10(rough)),step=[1,2,2.5,5,10].find(n=>n>=rough/power)*power,values=[];for(let i=Math.ceil(bottom/step-1e-10);i*step<=top+step*1e-10;i++)values.push(Math.abs(i*step)<step*1e-10?0:i*step);return values;}
// Matches the straight segments drawn on a logarithmic frequency axis; never crosses gaps or extrapolates.
export function responseValue(values,f){
 if(!values.length||f<values[0].f||f>values.at(-1).f)return null;
 let low=0,high=values.length-1;
 while(high-low>1){const mid=(low+high)>>1;if(values[mid].f<=f)low=mid;else high=mid;}
 const a=values[low],b=values[high];
 if(f===a.f)return Number.isFinite(a.spl)?{value:a.spl,interpolated:false}:null;
 if(f===b.f)return Number.isFinite(b.spl)?{value:b.spl,interpolated:false}:null;
 if(!Number.isFinite(a.spl)||!Number.isFinite(b.spl))return null;
 return {value:a.spl+(b.spl-a.spl)*Math.log(f/a.f)/Math.log(b.f/a.f),interpolated:true};
}
export function responseReadout(data,f){
 return {frequency:f,unit:data.unit.includes('seconds')?'s':'dB',curves:data.series.map(s=>({name:s.name,color:s.color,...(responseValue(s.values,f)||{value:null,interpolated:false})})),band:data.band.length?{
  name:data.bandLabel,min:responseValue(data.band.map(v=>({f:v.f,spl:v.min})),f)?.value??null,max:responseValue(data.band.map(v=>({f:v.f,spl:v.max})),f)?.value??null
 }:null};
}
export function renderResponseSVG(data,options={}){
 const b=responseBounds(data,options),x=f=>b.left+Math.log(f/b.low)/Math.log(b.high/b.low)*(b.right-b.left),y=v=>b.plotBottom-(v-b.bottom)/(b.top-b.bottom)*(b.plotBottom-b.plotTop),points=values=>values.map(v=>`${x(v.f).toFixed(2)},${y(v.spl).toFixed(2)}`).join(' '),rows=[];
 const zeroVisible=b.bottom<=0&&b.top>=0,ticks=[...new Set([b.low,...[10,20,30,50,80,100,125,150,200,250,500,1000,2000,4000,5000,8000,10000,20000],b.high])].filter(f=>f>=b.low&&f<=b.high).sort((a,c)=>a-c),visibleTicks=[];
 for(const f of ticks)if(!visibleTicks.length||x(f)-x(visibleTicks.at(-1))>=62)visibleTicks.push(f);
 for(const s of data.series){let segment=[];const flush=()=>{if(segment.length)rows.push(`<polyline points="${points(segment)}" fill="none" stroke="${s.color}" stroke-width="${s.width}" ${s.dashed?'stroke-dasharray="6 4"':''}><title>${escapeHTML(s.name)}</title></polyline>`);segment=[];};for(const v of s.values){if(v.spl===null)flush();else segment.push(v);}flush();if(s.points)for(const v of s.values)if(v.spl!==null)rows.push(`<circle cx="${x(v.f)}" cy="${y(v.spl)}" r="3" fill="${s.color}"/>`);}
 return `<svg class="chart response-chart" data-response-svg viewBox="0 0 ${b.width} ${b.height}" tabindex="0" role="img" aria-label="${escapeHTML(data.label)}"><title>${escapeHTML(data.label)}. Move the pointer or use Left/Right to inspect frequencies; Home/End reach the limits.</title>${levelTicks(b.bottom,b.top).map(level=>`<line x1="${b.left}" x2="${b.right}" y1="${y(level)}" y2="${y(level)}" stroke="#373737"/><text x="${b.left-12}" y="${y(level)+4}" text-anchor="end">${level.toFixed(b.seconds?3:1)}</text>`).join('')}${visibleTicks.map(f=>`<line x1="${x(f)}" x2="${x(f)}" y1="${b.plotTop}" y2="${b.plotBottom}" stroke="#343434" stroke-dasharray="3 5"/><text x="${x(f)}" y="${b.plotBottom+30}" text-anchor="middle">${f>=1000?Number((f/1000).toFixed(2))+'k':Number(f.toFixed(1))}</text>`).join('')}${data.band.length?`<polygon points="${points(data.band.map(v=>({f:v.f,spl:v.max})))} ${points([...data.band].reverse().map(v=>({f:v.f,spl:v.min})))}" fill="#83cbd526"/>`:''}${zeroVisible?`<line class="response-zero" x1="${b.left}" x2="${b.right}" y1="${y(0)}" y2="${y(0)}"/><text class="zero-label" x="${b.left+7}" y="${y(0)-7}">0 ${b.seconds?'s':'dB'} reference</text>`:''}${rows.join('')}<g class="response-cursor" hidden><line class="cursor-line" y1="${b.plotTop}" y2="${b.plotBottom}"/><g data-cursor-markers></g></g><text x="${b.left}" y="22">${escapeHTML(data.unit)}</text><text x="${b.right}" y="${b.height-13}" text-anchor="end">Frequency · Hz · logarithmic</text></svg>`;
}
export function responseWidget(data,{expanded=false,detail=false}={}){
 return `<div class="response-widget" data-response-chart="${escapeHTML(JSON.stringify(data))}" data-chart-expanded="${expanded}" data-chart-detail="${detail}"><div class="response-tools no-print"><span class="chart-help">Hover, touch or use arrow keys to inspect</span><label class="chart-scale">Scale <select data-chart-scale aria-label="Graph vertical scale"><option value="zero" ${detail?'':'selected'}>Include zero</option><option value="detail" ${detail?'selected':''}>Fit curves</option></select></label>${expanded?'':`<button class="icon-btn" type="button" data-chart-expand aria-label="Expand graph: ${escapeHTML(data.label)}" title="Expand graph"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3H3v6 M15 3h6v6 M3 15v6h6 M21 15v6h-6"/></svg></button>`}</div><div class="response-plot">${renderResponseSVG(data,{expanded,detail})}<div class="chart-tooltip" role="tooltip" hidden></div></div><p class="chart-readout no-print" role="status" aria-live="off">${detail?'Detail scale fits the curves; zero can be outside the visible range.':'Zero reference shown; values retain their original units and levels.'}</p><div class="legend wrap">${data.series.map(s=>`<span><i class="axis-key" style="background:${s.color}"></i>${escapeHTML(s.name)}</span>`).join('')}${data.band.length?`<span>Shaded: ${escapeHTML(data.bandLabel)}</span>`:''}</div></div>`;
}
export function responseChart(series,options={}){
 const data=responseData(series,options);return data?responseWidget(data):'<div class="empty">No response data available. At least two distinct frequencies are needed.</div>';
}
