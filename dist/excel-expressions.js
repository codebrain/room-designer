// Restricted formula interpreter: no eval, Function constructor or workbook code execution.
const cache=new Map();
export const excelRound=(x,n=0)=>{const m=10**n;return Math.sign(x)*Math.round((Math.abs(x)+Number.EPSILON)*m)/m;};
const num=v=>v===true?1:v===false||v===null||v===''?0:Number(v);
const flat=v=>v.flat(Infinity),bool=v=>typeof v==='string'?v!==''&&v.toLowerCase()!=='false':!!v;
function tokens(source){
 source=source.replace(/^=/,'').replace(/'Design Creation'!\$?([A-Z]+)\$?(\d+)/gi,'dc.$1$2').replace(/\$/g,'');
 const out=[];let p=0;
 while(p<source.length){const rest=source.slice(p),m=/^(\s+|"(?:[^"]|"")*"|(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?|[A-Za-z_][\w.]*|<>|<=|>=|[()+\-*/^&=<>:,])/.exec(rest);if(!m)throw Error('Unsupported formula syntax: '+rest.slice(0,25));p+=m[0].length;if(!/^\s/.test(m[0]))out.push(m[0]);}return out;
}
function parse(source){
 if(cache.has(source))return cache.get(source);const t=tokens(source);let p=0;
 const primary=()=>{let v=t[p++];if(v==='+'||v==='-')return {op:'unary'+v,a:primary()};if(v==='('){const n=expr(0);if(t[p++]!==')')throw Error('Missing closing parenthesis');return n;}
 if(v?.startsWith('"'))return {value:v.slice(1,-1).replaceAll('""','"')};if(v&&/^(?:\d|\.)/.test(v))return {value:Number(v)};
 if(v&&/^[\w.]+$/.test(v)){if(t[p]==='('){p++;const args=[];if(t[p]!==')')do{args.push(expr(0));if(t[p]!==',')break;p++;}while(p<t.length);if(t[p++]!==')')throw Error('Invalid function arguments');return {fn:v.toUpperCase().replace(/^_XLFN\./,''),args};}if(t[p]===':'){p++;v+=':'+t[p++];}return {name:v};}throw Error('Invalid formula token');};
 const precedence={'=':1,'<>':1,'<':1,'>':1,'<=':1,'>=':1,'&':2,'+':3,'-':3,'*':4,'/':4,'^':5};
 const expr=min=>{let a=primary();while(Object.hasOwn(precedence,t[p])&&precedence[t[p]]>=min){const op=t[p++],b=expr(precedence[op]+(op==='^'?0:1));a={op,a,b};}return a;};
 const result=expr(0);if(p!==t.length)throw Error('Unexpected formula suffix');cache.set(source,result);return result;
}
function evaluate(n,resolve){
 if(Object.hasOwn(n,'value'))return n.value;if(n.name){if(n.name.toUpperCase()==='TRUE')return true;if(n.name.toUpperCase()==='FALSE')return false;return resolve(n.name);}
 if(n.fn){const get=i=>evaluate(n.args[i],resolve),all=()=>flat(n.args.map(a=>evaluate(a,resolve))),f=n.fn;
 if(f==='IF')return bool(get(0))?get(1):n.args[2]?get(2):false;if(f==='IFERROR'){try{return get(0);}catch{return get(1);}}
 if(f==='AND')return all().every(bool);if(f==='OR')return all().some(bool);if(f==='NOT')return !bool(get(0));if(f==='TRUE')return true;if(f==='FALSE')return false;if(f==='PI')return Math.PI;
 if(f==='MIN')return Math.min(...all().map(num));if(f==='MAX')return Math.max(...all().map(num));if(f==='SUM')return all().map(num).reduce((a,b)=>a+b,0);if(f==='AVERAGE'){const a=all().filter(v=>typeof v==='number');return a.reduce((a,b)=>a+b,0)/a.length;}
 if(f==='ROUND')return excelRound(num(get(0)),num(get(1)));if(f==='RIGHT')return String(get(0)).slice(-num(n.args[1]?get(1):1));
 const unary={ABS:Math.abs,SQRT:Math.sqrt,SIN:Math.sin,COS:Math.cos,TAN:Math.tan,ATAN:Math.atan,ASIN:Math.asin,ACOS:Math.acos,COT:x=>1/Math.tan(x),RADIANS:x=>x*Math.PI/180,DEGREES:x=>x*180/Math.PI};if(unary[f])return unary[f](num(get(0)));
 if(f==='COUNTIF'){const values=flat([get(0)]),criterion=get(1),m=/^(<>|>=|<=|>|<|=)?(.*)$/.exec(String(criterion)),op=m[1]||'=',rhs=m[2];return values.filter(v=>{if(rhs.includes('*')){const escaped=rhs.replace(/[.+?^${}()|[\]\\]/g,'\\$&').replaceAll('*','.*');const match=new RegExp('^'+escaped+'$','i').test(String(v??''));return op==='<>'?!match:match;}const b=rhs!==''&&Number.isFinite(Number(rhs))?Number(rhs):rhs;return compare(v,b,op);}).length;}
 throw Error('Unsupported workbook function: '+f);
 }
 if(n.op==='unary-')return -num(evaluate(n.a,resolve));if(n.op==='unary+')return num(evaluate(n.a,resolve));const a=evaluate(n.a,resolve),b=evaluate(n.b,resolve);
 if(n.op==='&')return String(a??'')+String(b??'');if(['=','<>','<','>','<=','>='].includes(n.op))return compare(a,b,n.op);
 const x=num(a),y=num(b);if(n.op==='/'){if(y===0)throw Error('Division by zero');return x/y;}return n.op==='+'?x+y:n.op==='-'?x-y:n.op==='*'?x*y:x**y;
}
function compare(a,b,op){if(typeof a==='string'&&typeof b==='string'){a=a.toLowerCase();b=b.toLowerCase();}else if(typeof a==='boolean'||typeof b==='boolean'){a=num(a);b=num(b);}return op==='='?a===b:op==='<>'?a!==b:op==='<'?a<b:op==='>'?a>b:op==='<='?a<=b:a>=b;}
export const expressionValue=(value,resolve)=>typeof value==='string'&&value.startsWith('=')?evaluate(parse(value),resolve):value;
export function expressionContext(context,cells={}){
 const base=Object.fromEntries(Object.entries(context).map(([k,v])=>[k.toLowerCase(),v])),expressions=Object.fromEntries(Object.entries(cells).map(([k,v])=>[k.toLowerCase(),v])),pending=new Set();
 const resolve=name=>{const key=name.toLowerCase();if(key.includes(':')){const m=/^((?:[a-z]+\.)?)([a-z]+)(\d+):((?:[a-z]+\.)?)([a-z]+)(\d+)$/.exec(key);if(!m)throw Error('Unsupported range');const col=s=>[...s].reduce((n,c)=>n*26+c.charCodeAt(0)-96,0),label=n=>{let s='';while(n){n--;s=String.fromCharCode(97+n%26)+s;n=Math.floor(n/26);}return s;};const start=col(m[2]),end=col(m[5]),a=+m[3],b=+m[6],out=[];if((end-start+1)*(b-a+1)>10000)throw Error('Range too large');for(let r=a;r<=b;r++)for(let c=start;c<=end;c++)out.push(resolve(m[1]+label(c)+r));return out;}
 if(Object.hasOwn(base,key))return base[key];if(!Object.hasOwn(expressions,key))throw Error('Unmapped workbook input: '+name);if(pending.has(key))throw Error('Circular workbook expression');pending.add(key);try{const v=expressionValue(expressions[key],resolve);base[key]=v;return v;}finally{pending.delete(key);}};return resolve;
}
