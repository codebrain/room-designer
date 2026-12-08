import {ceilingFloorMesh,ceilingHeight,roomMetrics,assertRoomGeometry,cross3,dot3,sub3} from './room-geometry.js';

const edgeKey=(a,b)=>a<b?a+','+b:b+','+a;
// Every marked edge is split in both adjacent triangles, so no hanging nodes occur.
export function refineFloor(room,size,{onProgress=()=>{},cancelled=()=>false}={}){
 const {points,triangles:initial}=ceilingFloorMesh(room);let triangles=initial;
 const initialEdge=Math.max(...initial.flatMap(t=>t.map((a,k)=>Math.hypot(points[a][0]-points[t[(k+1)%3]][0],points[a][1]-points[t[(k+1)%3]][1])))),passes=Math.max(1,Math.ceil(Math.log2(initialEdge/size)));
 for(let pass=0;;pass++){
  if(cancelled())throw Error('Calculation cancelled.');onProgress({fraction:Math.min(.95,pass/Math.max(passes,pass+1)),detail:`Floor refinement ${pass+1} · ${points.length.toLocaleString()} floor points`});
  const marked=new Map();for(const t of triangles)for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3],p=points[a],q=points[b],key=edgeKey(a,b);if(Math.hypot(p[0]-q[0],p[1]-q[1])>size*(1+1e-10)&&!marked.has(key)){marked.set(key,points.length);points.push([(p[0]+q[0])/2,(p[1]+q[1])/2]);}}
  if(!marked.size){const used=[...new Set(triangles.flat())].sort((a,b)=>a-b),map=new Map(used.map((v,i)=>[v,i]));return {points:used.map(i=>points[i]),triangles:triangles.map(t=>t.map(i=>map.get(i)))};}
  const next=[];for(const t of triangles){let [a,b,c]=t;const ab=marked.get(edgeKey(a,b)),bc=marked.get(edgeKey(b,c)),ca=marked.get(edgeKey(c,a)),count=[ab,bc,ca].filter(v=>v!==undefined).length;
   if(!count){next.push(t);continue;}
   if(count===3){next.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]);continue;}
   // Rotate into a canonical one-edge or adjacent two-edge split.
   for(let rotate=0;rotate<3;rotate++){const x=marked.get(edgeKey(a,b)),y=marked.get(edgeKey(b,c)),z=marked.get(edgeKey(c,a));if(count===1&&x!==undefined){next.push([a,x,c],[x,b,c]);break;}if(count===2&&x!==undefined&&z!==undefined){next.push([a,x,z],[x,b,c],[x,c,z]);break;}[a,b,c]=[b,c,a];}
  }triangles=next;
 }
}
export function tetraGeometry(nodes,indices){
 const p=indices.map(i=>[nodes[3*i],nodes[3*i+1],nodes[3*i+2]]),a=sub3(p[1],p[0]),b=sub3(p[2],p[0]),c=sub3(p[3],p[0]),det=dot3(a,cross3(b,c));
 if(Math.abs(det)<1e-13)throw Error('The mesh contains a degenerate element. Check narrow or almost collinear walls.');
 const gradients=[null,cross3(b,c).map(v=>v/det),cross3(c,a).map(v=>v/det),cross3(a,b).map(v=>v/det)];gradients[0]=[0,1,2].map(j=>-gradients[1][j]-gradients[2][j]-gradients[3][j]);
 return {volume:Math.abs(det)/6,gradients,origin:p[0]};
}
export function buildFEMMesh(room,size=.55,{onProgress=()=>{},cancelled=()=>false}={}){
 assertRoomGeometry(room);if(!Number.isFinite(size)||size<=0)throw Error('Mesh spacing must be a positive, finite distance.');
 const floor=refineFloor(room,size,{onProgress:p=>onProgress({...p,fraction:p.fraction*.4}),cancelled}),metrics=roomMetrics(room),layers=Math.max(2,Math.ceil(metrics.maxHeight/size)),n=floor.points.length,count=n*(layers+1),elements=floor.triangles.length*layers*3;
 if(!Number.isSafeInteger(count)||count>0xffffffff||!Number.isSafeInteger(elements*4))throw Error('The mesh exceeds the browser’s array indexing capacity. Increase mesh spacing.');
 onProgress({fraction:.4,nodes:count,elements,detail:'Extruding the floor mesh to the ceiling surfaces'});
 const nodes=new Float64Array(count*3),tetra=new Uint32Array(floor.triangles.length*layers*12);
 for(let k=0;k<=layers;k++)for(let i=0;i<n;i++){const [x,y]=floor.points[i],j=3*(k*n+i);nodes[j]=x;nodes[j+1]=y;nodes[j+2]=ceilingHeight(room,x,y)*k/layers;}
 let index=0,maxEdge=0;
 for(let k=0;k<layers;k++)for(const triangle of floor.triangles){if(index%12288===0){if(cancelled())throw Error('Calculation cancelled.');onProgress({fraction:.4+.6*index/tetra.length,nodes:count,elements,detail:`Building elements ${Math.floor(index/4).toLocaleString()} / ${elements.toLocaleString()}`});}const [i,j,l]=triangle.slice().sort((a,b)=>a-b),a=k*n+i,b=k*n+j,c=k*n+l,A=a+n,B=b+n,C=c+n;
  for(const t of [[a,b,c,C],[a,b,B,C],[a,A,B,C]]){tetra.set(t,index);index+=4;for(let u=0;u<4;u++)for(let v=u+1;v<4;v++){const p=t[u]*3,q=t[v]*3;maxEdge=Math.max(maxEdge,Math.hypot(nodes[p]-nodes[q],nodes[p+1]-nodes[q+1],nodes[p+2]-nodes[q+2]));}}
 }
 return {nodes,tetra,size,layers,floorPoints:n,maxEdge,volume:metrics.volume};
}
export function assembleFEM(mesh,{onProgress=()=>{},cancelled=()=>false}={}){
 const n=mesh.nodes.length/3,rows=Array.from({length:n},()=>new Map());let volume=0;
 for(let t=0;t<mesh.tetra.length;t+=4){if(t%4096===0){if(cancelled())throw Error('Calculation cancelled.');onProgress({fraction:.8*t/mesh.tetra.length,detail:`Assembling element ${t/4+1} / ${mesh.tetra.length/4}`});}const ids=Array.from(mesh.tetra.subarray(t,t+4)),g=tetraGeometry(mesh.nodes,ids);volume+=g.volume;
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const row=rows[ids[i]],col=ids[j],value=row.get(col)||[0,0];value[0]+=g.volume*dot3(g.gradients[i],g.gradients[j]);value[1]+=g.volume*(i===j?2:1)/20;row.set(col,value);}
 }
 const nnz=rows.reduce((s,r)=>s+r.size,0),ptr=new Uint32Array(n+1),col=new Uint32Array(nnz),stiffness=new Float64Array(nnz),mass=new Float64Array(nnz),diagonal=new Uint32Array(n);let cursor=0;
 for(let i=0;i<n;i++){if(i%256===0){if(cancelled())throw Error('Calculation cancelled.');onProgress({fraction:.8+.2*i/n,detail:`Storing sparse matrix row ${i+1} / ${n}`});}ptr[i]=cursor;for(const [j,[k,m]]of [...rows[i]].sort((a,b)=>a[0]-b[0])){col[cursor]=j;stiffness[cursor]=k;mass[cursor]=m;if(j===i)diagonal[i]=cursor;cursor++;}}ptr[n]=cursor;
 if(Math.abs(volume-mesh.volume)>1e-7*Math.max(1,mesh.volume))throw Error('Mesh volume does not match the physical enclosure.');
 return {n,ptr,col,stiffness,mass,diagonal,volume};
}
export function multiply(matrix,values,x,out=new Float64Array(matrix.n)){const {n,ptr,col}=matrix;for(let i=0;i<n;i++){let sum=0;for(let j=ptr[i];j<ptr[i+1];j++)sum+=values[j]*x[col[j]];out[i]=sum;}return out;}

const interpolationCache=new WeakMap();
function interpolationIndex(mesh){
 if(interpolationCache.has(mesh))return interpolationCache.get(mesh);
 const bins=new Map(),step=mesh.maxEdge||mesh.size*2,geometry=[];
 for(let t=0;t<mesh.tetra.length;t+=4){const ids=Array.from(mesh.tetra.subarray(t,t+4)),g=tetraGeometry(mesh.nodes,ids);geometry.push(g);
  const lo=[0,1,2].map(k=>Math.floor(Math.min(...ids.map(i=>mesh.nodes[i*3+k]))/step)),hi=[0,1,2].map(k=>Math.floor(Math.max(...ids.map(i=>mesh.nodes[i*3+k]))/step));
  for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){const key=x+','+y+','+z;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(t/4);}
 }const value={bins,step,geometry};interpolationCache.set(mesh,value);return value;
}
export function locateInMesh(mesh,point){
 const index=interpolationIndex(mesh),key=point.map(v=>Math.floor(v/index.step)).join(','),candidates=index.bins.get(key)||[];
 for(const t of candidates){const g=index.geometry[t],delta=sub3(point,g.origin),weights=[0,...g.gradients.slice(1).map(v=>dot3(v,delta))];weights[0]=1-weights[1]-weights[2]-weights[3];if(weights.every(v=>v>=-1e-7&&v<=1+1e-7))return {indices:mesh.tetra.subarray(t*4,t*4+4),weights};}
 return null;
}
export const interpolatedValue=(values,location)=>location?location.weights.reduce((s,w,i)=>s+w*values[location.indices[i]],0):null;
