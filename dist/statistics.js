// Student t CDF via the regularized incomplete beta function. Quantiles are
// bracketed and bisected; no normal approximation is used for small samples.
function logGamma(z) {
  const c=[676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
  if(z<.5)return Math.log(Math.PI)-Math.log(Math.sin(Math.PI*z))-logGamma(1-z);
  z--;let x=.99999999999980993;for(let i=0;i<c.length;i++)x+=c[i]/(z+i+1);
  const t=z+c.length-.5;return .5*Math.log(2*Math.PI)+(z+.5)*Math.log(t)-t+Math.log(x);
}
function betaFraction(a,b,x) {
  const tiny=1e-300;let c=1,d=1-(a+b)*x/(a+1);if(Math.abs(d)<tiny)d=tiny;d=1/d;let h=d;
  for(let m=1;m<=300;m++){
    let aa=m*(b-m)*x/((a+2*m-1)*(a+2*m));d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;h*=d*c;
    aa=-(a+m)*(a+b+m)*x/((a+2*m)*(a+2*m+1));d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;const delta=d*c;h*=delta;
    if(Math.abs(delta-1)<3e-14)return h;
  }
  throw Error('Statistical calculation did not converge.');
}
function betaRegularized(x,a,b) {
  if(x<=0)return 0;if(x>=1)return 1;
  const scale=Math.exp(logGamma(a+b)-logGamma(a)-logGamma(b)+a*Math.log(x)+b*Math.log1p(-x));
  return x<(a+1)/(a+b+2)?scale*betaFraction(a,b,x)/a:1-scale*betaFraction(b,a,1-x)/b;
}
export function studentTCdf(t,df) {
  if(!Number.isFinite(t)||!Number.isFinite(df)||df<1)throw Error('Invalid t distribution inputs.');
  const tail=.5*betaRegularized(df/(df+t*t),df/2,.5);return t>=0?1-tail:tail;
}
export function studentTQuantile(p,df) {
  if(!(p>0&&p<1)||!Number.isFinite(df)||df<1)throw Error('Invalid t probability or degrees of freedom.');
  if(p===.5)return 0;if(p<.5)return -studentTQuantile(1-p,df);
  let low=0,high=1;while(studentTCdf(high,df)<p){high*=2;if(high>1e10)throw Error('t quantile is outside the supported range.');}
  for(let i=0;i<80;i++){const mid=(low+high)/2;if(studentTCdf(mid,df)<p)low=mid;else high=mid;}
  return (low+high)/2;
}
export function sampleQuantile(values,p) {
  const sorted=[...values].sort((a,b)=>a-b);if(!sorted.length)return null;
  const index=(sorted.length-1)*p,lo=Math.floor(index);return sorted[lo]+(sorted[Math.ceil(index)]-sorted[lo])*(index-lo);
}
export function reviewFences(values) {
  if(values.length<4)return null;
  const q1=sampleQuantile(values,.25),q3=sampleQuantile(values,.75),iqr=q3-q1;
  return {lower:q1-1.5*iqr,upper:q3+1.5*iqr,q1,q3};
}
