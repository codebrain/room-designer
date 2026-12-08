// Linear tetrahedral, consistent-mass FEM for -Laplacian(phi)=lambda phi.
// Natural Neumann boundaries represent rigid walls, floor and a planar or pitched roof.
// Block shift-invert Krylov projection uses an M inner product and double reorthogonalisation.
import {buildFEMMesh,assembleFEM,multiply} from './fem-mesh.js';
import {createProgressReporter} from './solver-progress.js';
export const SOLVER_VERSION='tet-p1-consistent-block-2';
const dot=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)n+=a[i]*b[i];return n;};
const norm=a=>Math.sqrt(dot(a,a));
function preconditioner(matrix,values,onProgress=()=>{}){
 const {n,ptr,col,diagonal}=matrix,lower=Array.from({length:n},()=>[]),factor=Array.from({length:n},()=>[]),diag=new Float64Array(n);let valid=true;
 for(let i=0;i<n&&valid;i++){
  if(i%128===0)onProgress({fraction:i/n,detail:`Factorising row ${i+1} / ${n}`});
  for(let k=ptr[i];k<diagonal[i];k++){
   const j=col[k],li=lower[i],lj=lower[j],fi=factor[i],fj=factor[j];let value=values[k],a=0,b=0;
   while(a<li.length&&b<lj.length){if(li[a]===lj[b]){value-=fi[a]*fj[b];a++;b++;}else if(li[a]<lj[b])a++;else b++;}
   lower[i].push(j);factor[i].push(value/diag[j]);
  }
  let d=values[diagonal[i]];for(const value of factor[i])d-=value*value;if(!(d>values[diagonal[i]]*1e-10)){valid=false;break;}diag[i]=Math.sqrt(d);
 }
 if(!valid)return {kind:'Jacobi',apply:(r,out)=>{for(let i=0;i<n;i++)out[i]=r[i]/values[diagonal[i]];return out;}};
 const forward=new Float64Array(n);
 return {kind:'IC(0)',apply:(r,out)=>{
  for(let i=0;i<n;i++){let s=r[i];for(let j=0;j<lower[i].length;j++)s-=factor[i][j]*forward[lower[i][j]];forward[i]=s/diag[i];out[i]=forward[i];}
  for(let i=n-1;i>=0;i--){out[i]/=diag[i];for(let j=0;j<lower[i].length;j++)out[lower[i][j]]-=factor[i][j]*out[i];}return out;
 }};
}
function cgFactory(matrix,values,precondition,onProgress=()=>{}){
 const n=matrix.n,r=new Float64Array(n),z=new Float64Array(n),direction=new Float64Array(n),Ad=new Float64Array(n);let total=0;
 return {get iterations(){return total;},solve(b){
  const x=new Float64Array(n);r.set(b);precondition(r,z);direction.set(z);let rz=dot(r,z),bNorm=norm(b);if(!bNorm)return x;
  // This is a numerical convergence bound, never a wall-clock timeout.
  const maxIterations=Math.max(1200,n*2);
  for(let iteration=0;iteration<maxIterations;iteration++){
   multiply(matrix,values,direction,Ad);const denominator=dot(direction,Ad);if(!(denominator>0))throw Error('The finite-element system lost positive definiteness. Try a coarser mesh or review narrow geometry.');
   const alpha=rz/denominator;for(let i=0;i<n;i++){x[i]+=alpha*direction[i];r[i]-=alpha*Ad[i];}total++;
   const relativeResidual=norm(r)/bNorm;if(iteration%16===0)onProgress(iteration+1,relativeResidual);
   if(relativeResidual<=1e-10)return x;
   precondition(r,z);const next=dot(r,z),beta=next/rz;for(let i=0;i<n;i++)direction[i]=z[i]+beta*direction[i];rz=next;
  }throw Error('The linear solver did not converge. Increase mesh spacing or simplify very narrow features.');
 }};
}
// Symmetric tridiagonal implicit QL. Eigenvectors are columns of z.
export function tridiagonalEigen(diagonal,offDiagonal){
 const d=Float64Array.from(diagonal),n=d.length,e=new Float64Array(n),z=Array.from({length:n},(_,i)=>Float64Array.from({length:n},(_,j)=>i===j?1:0));e.set(offDiagonal.slice(0,n-1));
 for(let l=0;l<n;l++){
  let iterations=0;
  while(true){let m=l;for(;m<n-1;m++)if(Math.abs(e[m])<=1e-14*(Math.abs(d[m])+Math.abs(d[m+1])+1e-30))break;if(m===l)break;if(iterations++>80)throw Error('The modal eigensolver did not converge.');
   let g=(d[l+1]-d[l])/(2*e[l]),r=Math.hypot(g,1);g=d[m]-d[l]+e[l]/(g+(g>=0?r:-r));let s=1,c=1,p=0,interrupted=false;
   for(let i=m-1;i>=l;i--){const f=s*e[i],b=c*e[i];r=Math.hypot(f,g);e[i+1]=r;if(r===0){d[i+1]-=p;e[m]=0;interrupted=true;break;}s=f/r;c=g/r;g=d[i+1]-p;r=(d[i]-g)*s+2*c*b;p=s*r;d[i+1]=g+p;g=c*r-b;
    for(let k=0;k<n;k++){const a=z[k][i+1];z[k][i+1]=s*z[k][i]+c*a;z[k][i]=c*z[k][i]-s*a;}
   }if(interrupted)continue;d[l]-=p;e[l]=g;e[m]=0;
  }
 }
 return Array.from({length:n},(_,i)=>({value:d[i],vector:Float64Array.from({length:n},(_,j)=>z[j][i])})).sort((a,b)=>b.value-a.value);
}
export function symmetricEigen(input,onProgress=()=>{}){
 const n=input.length,a=input.map(row=>Float64Array.from(row)),z=Array.from({length:n},(_,i)=>Float64Array.from({length:n},(_,j)=>i===j?1:0));
 for(let sweep=0;sweep<60;sweep++){
  let off=0,scale=0;for(let i=0;i<n;i++){scale+=Math.abs(a[i][i]);for(let j=i+1;j<n;j++)off+=Math.abs(a[i][j]);}
  onProgress({fraction:sweep/60,detail:`Eigenvalue sweep ${sweep+1} · off-diagonal residual ${(off/Math.max(scale,1)).toExponential(2)}`});
  if(off<1e-13*Math.max(scale,1))return Array.from({length:n},(_,i)=>({value:a[i][i],vector:Float64Array.from({length:n},(_,j)=>z[j][i])})).sort((a,b)=>b.value-a.value);
  const threshold=sweep<4?off/(5*n*n):0;
  for(let p=0;p<n-1;p++){if(p%8===0)onProgress({fraction:(sweep+p/n)/60,detail:`Eigenvalue sweep ${sweep+1} · row ${p+1} / ${n}`});for(let q=p+1;q<n;q++){
   const value=a[p][q];if(Math.abs(value)<=threshold||Math.abs(value)<1e-16*Math.max(Math.abs(a[p][p]),Math.abs(a[q][q]),1))continue;
   const tau=(a[q][q]-a[p][p])/(2*value),t=(tau>=0?1:-1)/(Math.abs(tau)+Math.hypot(1,tau)),c=1/Math.hypot(1,t),s=t*c;
   a[p][p]-=t*value;a[q][q]+=t*value;a[p][q]=a[q][p]=0;
   for(let k=0;k<n;k++){if(k!==p&&k!==q){const x=a[k][p],y=a[k][q];a[k][p]=a[p][k]=c*x-s*y;a[k][q]=a[q][k]=s*x+c*y;}const x=z[k][p],y=z[k][q];z[k][p]=c*x-s*y;z[k][q]=s*x+c*y;}
  }}
 }throw Error('The projected modal eigensolver did not converge.');
}
export function solveRoomModes(room,{meshSize=.55,maxModes=60,upper=200,speed=343,onProgress=()=>{},cancelled=()=>false}={}){
 if(!Number.isSafeInteger(maxModes)||maxModes<1||!Number.isFinite(upper)||upper<=0||!Number.isFinite(speed)||speed<300||speed>380)throw Error('Enter a positive whole mode count, a positive upper frequency, and a sound speed of 300–380 m/s.');
 const start=Date.now(),report=createProgressReporter(onProgress,cancelled);report({stage:'Meshing',fraction:0});
 const mesh=buildFEMMesh(room,meshSize,{onProgress:p=>report({...p,stage:'Meshing',fraction:p.fraction*.08}),cancelled});
 report({stage:'Assembling 3D elements',fraction:.08,nodes:mesh.nodes.length/3,elements:mesh.tetra.length/4});
 const matrix=assembleFEM(mesh,{onProgress:p=>report({...p,stage:'Assembling 3D elements',fraction:.08+p.fraction*.1}),cancelled}),{n}=matrix,shift=.04,system=Float64Array.from(matrix.stiffness,(v,i)=>v+shift*matrix.mass[i]);
 report({stage:'Preparing linear solver',fraction:.18});
 const pre=preconditioner(matrix,system,p=>report({...p,stage:'Preparing linear solver',fraction:.18+p.fraction*.04}));let currentStep=0;
 const steps=Math.min(n-1,Math.max(112,maxModes*4+48)),cg=cgFactory(matrix,system,pre.apply,(iteration,residual)=>report({stage:'Solving rigid-room modes',fraction:.22+.56*currentStep/steps,detail:`Basis ${currentStep+1} / ${steps} · linear iteration ${iteration} · residual ${residual.toExponential(2)}`}));
 const constant=new Float64Array(n).fill(1/Math.sqrt(matrix.volume)),Mconstant=multiply(matrix,matrix.mass,constant);let seed=846930886,length;
 // Keep the established deterministic random stream used by the independent reference fixtures.
 for(let i=0;i<n;i++)seed=(Math.imul(seed,1664525)+1013904223)|0;
 const basis=[],Mbasis=[],columns=[],massWork=new Float64Array(n);
 // Independent block starts retain repeated eigenvalues (a scalar Krylov start can miss them).
 function appendRandom(){
  const v=new Float64Array(n);for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;v[i]=seed/2147483648;}const Mv=multiply(matrix,matrix.mass,v);
  for(let pass=0;pass<2;pass++){const mean=dot(constant,Mv);for(let i=0;i<n;i++){v[i]-=mean*constant[i];Mv[i]-=mean*Mconstant[i];}for(let j=0;j<basis.length;j++){const a=dot(basis[j],Mv);for(let i=0;i<n;i++){v[i]-=a*basis[j][i];Mv[i]-=a*Mbasis[j][i];}}}
  const length=Math.sqrt(dot(v,Mv));if(length<1e-12)return false;for(let i=0;i<n;i++){v[i]/=length;Mv[i]/=length;}basis.push(v);Mbasis.push(Mv);return true;
 }
 for(let j=0;j<Math.min(8,steps);j++)appendRandom();
 for(let j=0;j<steps;j++){
  currentStep=j;report({stage:'Solving rigid-room modes',fraction:.22+.56*j/steps,detail:`Building basis ${j+1} / ${steps}`});
  if(cancelled())throw Error('Calculation cancelled.');if(!basis[j]&&!appendRandom())break;
  const w=cg.solve(Mbasis[j]);multiply(matrix,matrix.mass,w,massWork);columns.push(Float64Array.from(basis,b=>dot(b,massWork)));
  // Two passes also remove accumulated constant-mode components.
  for(let pass=0;pass<2;pass++){
   const projection=dot(constant,massWork);for(let i=0;i<n;i++){w[i]-=projection*constant[i];massWork[i]-=projection*Mconstant[i];}
   for(let k=0;k<basis.length;k++){const projection=dot(basis[k],massWork);for(let i=0;i<n;i++){w[i]-=projection*basis[k][i];massWork[i]-=projection*Mbasis[k][i];}}
  }
  length=Math.sqrt(Math.max(0,dot(w,massWork)));report({stage:'Solving rigid-room modes',fraction:.22+.56*(j+1)/steps,detail:`Basis ${j+1} / ${steps} · ${cg.iterations.toLocaleString()} total linear iterations`});
  if(length>1e-13&&basis.length<steps){const next=Float64Array.from(w,v=>v/length),Mnext=Float64Array.from(massWork,v=>v/length);basis.push(next);Mbasis.push(Mnext);}
 }
 const order=columns.length,projected=Array.from({length:order},()=>new Float64Array(order));for(let j=0;j<order;j++)for(let i=0;i<=j;i++){const value=columns[j][i]??columns[i][j]??0;projected[i][j]=projected[j][i]=value;}
 report({stage:'Resolving mode frequencies',fraction:.78});const eigen=symmetricEigen(projected,p=>report({...p,stage:'Resolving mode frequencies',fraction:.78+p.fraction*.1})),modes=[];let rejected=false,countLimited=false,bandComplete=false;
 report({stage:'Checking mode shapes & residuals',fraction:.88});
 for(const pair of eigen){
  if(!(pair.value>0))continue;const lambda=1/pair.value-shift;if(lambda<1e-9)continue;const f=speed*Math.sqrt(lambda)/(2*Math.PI);if(f>upper){bandComplete=true;break;}if(modes.length>=maxModes){countLimited=true;break;}
  const values=new Float64Array(n);for(let k=0;k<order;k++){if(k%16===0)report({stage:'Checking mode shapes & residuals',fraction:.88+.11*(modes.length+k/order)/Math.min(maxModes,order),detail:`Checking mode ${modes.length+1} / up to ${Math.min(maxModes,order)} · ${f.toFixed(2)} Hz`});for(let i=0;i<n;i++)values[i]+=pair.vector[k]*basis[k][i];}
  const Kv=multiply(matrix,matrix.stiffness,values),Mv=multiply(matrix,matrix.mass,values);let residual=0,denominator=0,maxAbs=0;
  for(let i=0;i<n;i++){residual+=(Kv[i]-lambda*Mv[i])**2;denominator+=Kv[i]**2+(lambda*Mv[i])**2;maxAbs=Math.max(maxAbs,Math.abs(values[i]));}
  residual=Math.sqrt(residual/denominator);if(residual>1e-5){rejected=true;break;}
  modes.push({id:'fem-'+(modes.length+1),f,lambda,values,maxAbs,residual,type:'numerical',axis:null,weight:null});
 }
 if(!modes.length)throw Error('No converged modes were found in this band. Increase the upper frequency, reduce the requested mode count, or revise mesh spacing.');
 const last=modes.at(-1).f,basisLimited=!bandComplete&&!countLimited&&!rejected,coverage=bandComplete&&!countLimited&&!rejected?upper:last;
 report({stage:'Complete',fraction:1,nodes:n,detail:`${modes.length} modes calculated`});
 return {solver:SOLVER_VERSION,mesh,modes,constant,upper,coverage,countLimited,basisLimited,rejected,settings:{meshSize,maxModes,upper,speed},statistics:{nodes:n,elements:mesh.tetra.length/4,nonzeros:matrix.col.length,iterations:order,cgIterations:cg.iterations,preconditioner:pre.kind,seconds:(Date.now()-start)/1000,maxResidual:modes.reduce((max,m)=>Math.max(max,m.residual),0),maxEdge:mesh.maxEdge,volume:matrix.volume}};
}
