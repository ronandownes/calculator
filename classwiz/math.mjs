import {radical,combine} from "./radicals.mjs?v=4";
// The keypad supplies tokens, never JavaScript. Keep the calculator's priorities
// separate from JavaScript's (notably unary minus and implied multiplication).
export const syntax = () => { throw Error("Syntax ERROR") };
export const domain = () => { throw Error("Math ERROR") };
export function checked(x) {
  if (!Number.isFinite(x) || Math.abs(x) >= 1e100) domain();
  return Math.abs(x) < 1e-99 ? 0 : x;
}
export const unit = a => ({deg: Math.PI / 180, rad: 1, grad: Math.PI / 200})[a];
export const sup = s => [...String(s)].map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺"["0123456789-+".indexOf(c)] || c).join("");
const near = (x,y) => Math.abs(x-y) <= 3e-13 * Math.max(Math.abs(x),Math.abs(y));
export function ratio(x, max=1e7) {
  if (!Number.isFinite(x) || Math.abs(x) > 1e10) return null;
  let a=0, b=1, c=1, d=0, y=Math.abs(x);
  for (let i=0;i<35;i++) {
    const n=Math.floor(y), p=n*c+a, q=n*d+b;
    if (q>max || !Number.isSafeInteger(p)) return null;
    if (near(p/q,Math.abs(x))) return [x<0?-p:p,q];
    [a,b,c,d]=[c,d,p,q];
    y=1/(y-n);
  }
  return null;
}
function power(a,b) {
  if (a===0 && b<=0) domain();
  if (a>=0 || Number.isInteger(b)) return checked(a**b);
  const [p,q]=ratio(b,1e5)||[0,0];
  if (q%2!==1) domain();
  return checked((Math.abs(p)%2?-1:1)*(-a)**b);
}
function counting(n,r,combine) {
  if (!Number.isInteger(n)||!Number.isInteger(r)||n>=1e10||r<0||r>n) domain();
  if (combine) r=Math.min(r,n-r);
  let v=1;
  for (let i=1;i<=r;i++) v=checked(v*(n-i+1)/(combine?i:1));
  return Math.round(v);
}
export function rounded(x,s) {
  if(s.form==="fix"&&Math.abs(x)<1e10){
    // Shift decimal digits before rounding so a tie such as 2.675 rounds
    // away from zero even when its binary representation lies just below.
    const [digits,e]=Math.abs(x).toExponential(14).split("e");
    if(+e+s.fix<15)return Math.sign(x)*Math.round(Number(digits+"e"+(+e+s.fix)))/10**s.fix;
  }
  return s.form==="fix"?x:Number(x.toPrecision(s.form==="sci"?(s.sci||10):10));
}
export function decimal(x,s) {
  const sci=s.form==="sci", fix=s.form==="fix", v=rounded(checked(x),s), a=Math.abs(v);
  let str;
  if (sci || a>=1e10 || (!fix && a && a<(s.norm===1?1e-2:1e-9))) {
    const [m,e]=Math.abs(x).toExponential(sci?(s.sci||10)-1:9).split("e");
    str=(sci?m:String(Number(m)))+"×10"+sup(Number(e));
  } else if (fix) str=a.toFixed(s.fix);
  else if (a && a<1e-6) str=a.toFixed(18).replace(/0+$/,"");
  else str=String(a);
  if (s.comma) str=str.replace(".",",");
  if (s.groups) str=str.replace(/^\d+/,t=>t.replace(/\B(?=(\d{3})+(?!\d))/g," "));
  return (v<0?"−":"")+str;
}
export function sexagesimal(x) {
  if (Math.abs(x)>=1e8) domain();
  const ticks=Math.round(Math.abs(x)*360000);
  return (x<0?"−":"")+Math.floor(ticks/360000)+"°"+Math.floor(ticks/6000)%60+"′"+(ticks%6000)/100+"″";
}
export function primeFactors(x) {
  if (!Number.isInteger(x)||x<=1||x>=1e10) domain();
  const terms=[];
  for (let p=2;p*p<=x;p+=p===2?1:2) {
    if (x%p) continue;
    let count=0;
    do { x/=p;count++; } while (x%p===0);
    terms.push(String(p)+(count>1?sup(count):""));
  }
  if (x>1) terms.push(String(x));
  return terms.join("×");
}
function trig(f,x,angle) {
  const t=x*unit(angle);
  if (Math.abs(t)>=1e10*Math.PI/180) domain();
  // Only snap axis angles. Very small non-zero angles must survive.
  const k=Math.round(t/(Math.PI/2));
  if (near(t,k*Math.PI/2)) {
    const i=(k%4+4)%4;
    if (f==="tan"&&i%2) domain();
    return f==="sin"?[0,1,0,-1][i]:f==="cos"?[1,0,-1,0][i]:0;
  }
  return Math[f](t);
}
const unary=new Set(["sin","cos","tan","asin","acos","atan","sinh","cosh","tanh","asinh","acosh","atanh","sqrt","cbrt","abs","ln","exp","rnd","f","g"]);
function apply(f,args,ctx) {
  const [a,b]=args, s=ctx.settings, t=unit(s.angle);
  if (args.length!==(unary.has(f)||f==="log"&&args.length===1?1:2)) syntax();
  switch(f) {
    case "sin": case "cos": case "tan": return trig(f,a,s.angle);
    case "asin": case "acos": case "atan": return Math[f](a)/t;
    case "sinh": case "cosh": case "tanh": case "asinh": case "acosh": case "atanh":
    case "sqrt": case "cbrt": case "abs": case "exp": return Math[f](a);
    case "log": case "logbase":
      if(a<=0||b!==undefined&&(a===1||b<=0))domain();
      return b===undefined?Math.log10(a):Math.log(b)/Math.log(a);
    case "ln": return Math.log(a);
    case "root": return power(b,1/a);
    case "rnd": return rounded(a,s);
    case "f": case "g": return ctx.call(f,a);
    case "ranInt":
      if (![a,b].every(Number.isInteger)||a>=b||Math.max(Math.abs(a),Math.abs(b),b-a)>=1e10) domain();
      return a+Math.floor(ctx.random()*(b-a+1));
    case "Pol": case "Rec": {
      if (f==="Pol"&&!a&&!b || f==="Rec"&&a<0) domain();
      const p=f==="Pol"?[Math.hypot(a,b),Math.atan2(b,a)/t]:[a*trig("cos",b,s.angle),a*trig("sin",b,s.angle)];
      ctx.pair=p.map(checked);
      ctx.polar=f==="Pol";
      return p[0];
    }
    default: syntax();
  }
}
const opPriority={"+":10,"−":10,"×":20,"÷":20,"P":30,"Cₙ":30,"implicit":40,"⌟":60,"^":70,"ⁿ√":70};
const suffix=new Set(["!","%","°","ʳ","ᵍ","²","³","⁻¹","°′″","ŷ","x̂","x̂₁","x̂₂"]);
const digit=t=>typeof t==="string"&&/^[0-9.]$/.test(t);
const variable=t=>typeof t==="string"&&/^[A-FMxyz]$/.test(t);
export function evaluate(tokens,ctx) {
  let pos=0,last=null;
  const track=Boolean(ctx.ansTerms&&tokens.includes("Ans"))||tokens.some(t=>["sqrt(","sin(","cos(","tan("].includes(t));
  function atom(x,root=false){
    const r=ratio(root?x*x:x,10000);
    return r&&radical(r,root,Math.sign(x));
  }
  const peek=()=>tokens[pos], take=()=>tokens[pos++];
  function number() {
    let v="";
    while (digit(peek())) v+=take();
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)) syntax();
    return checked(Number(v));
  }
  function primary() {
    const tok=take();
    if (digit(tok)) {pos--;return number()}
    if (tok==="−"||tok==="neg"||tok==="+"){
      const v=parse(50);
      if(tok==="+")return v;
      if(track)last=combine(atom(-1),"×",last);
      return -v;
    }
    if (tok==="Ans"){last=ctx.ansTerms;return ctx.ans}
    if (tok==="π") return Math.PI;
    if (tok==="e") return Math.E;
    if (tok==="Ran#") return Math.floor(ctx.random()*1000)/1000;
    if (variable(tok)) return ctx.vars[tok];
    if (tok?.startsWith("stat:")) return ctx.stat(tok.slice(5));
    if (tok?.endsWith("(")) {
      const args=[parse(0)];
      while(peek()===","){take();args.push(parse(0))}
      if (peek()===")") take();
      else if (pos!==tokens.length) syntax();
      if (tok==="(") return args.length===1?args[0]:syntax();
      const v=checked(apply(tok.slice(0,-1),args,ctx));
      if(track)last=atom(v,["sqrt(","sin(","cos(","tan("].includes(tok)&&v!==0);
      return v;
    }
    syntax();
  }
  function parse(min) {
    last=null;
    let a=checked(primary());
    let terms=track?last||atom(a):null;
    while (pos<tokens.length) {
      let op=peek();
      if (op===")"||op===","||op===":") break;
      if (suffix.has(op)) {
        if (min>75) break;
        take();
        if (op==="!") a=counting(a,a,false);
        else if (op==="%") a/=100;
        else if (op==="²"||op==="³"||op==="⁻¹") a=power(a,{"²":2,"³":3,"⁻¹":-1}[op]);
        else if (op==="°′″") {
          ctx.dms=true;
          for(let factor=60;factor<=3600&&digit(peek());factor*=60){
            a+=number()/factor;
            if (take()!==op) syntax();
          }
        } else if (/^[xŷ]/.test(op)) a=ctx.predict(op,a);
        else a*=unit({"°":"deg","ʳ":"rad","ᵍ":"grad"}[op])/unit(ctx.settings.angle);
        a=checked(a);
        if(track)terms=["²","³","⁻¹"].includes(op)?combine(terms,"^",atom({"²":2,"³":3,"⁻¹":-1}[op])):atom(a);
        continue;
      }
      if (!Object.hasOwn(opPriority,op)) op="implicit";
      const p=opPriority[op];
      if (p<min) break;
      if (op!=="implicit") take();
      const b=parse(p+1);
      if(track)terms=combine(terms,op,last);
      switch(op){
        case "+":case "−":{
          const y=op==="+"?b:-b;
          a=Math.abs(a+y)<=Number.EPSILON*2*Math.max(Math.abs(a),Math.abs(y))?0:a+y;
          break;
        }
        case "÷":a/=b;break;
        case "⌟":
          if (peek()==="⌟"){take();a+=b/parse(61)} else a/=b;
          break;
        case "^":a=power(a,b);break;
        case "ⁿ√":a=power(b,1/a);break;
        case "P": case "Cₙ":a=counting(a,b,op==="Cₙ");break;
        default:a*=b;
      }
      a=checked(a);
    }
    last=terms;
    return a;
  }
  const value=parse(0);
  if (pos!==tokens.length) syntax();
  return {value:checked(value),terms:last,pair:ctx.pair,polar:ctx.polar,dms:ctx.dms};
}
