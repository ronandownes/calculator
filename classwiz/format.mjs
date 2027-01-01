import {ratio,decimal,sup,primeFactors,sexagesimal} from "./math.mjs?v=2";
import {escape} from "./editor.mjs?v=2";
export const textNode=s=>"<mtext>"+escape(s)+"</mtext>";
const row=s=>"<mrow>"+s+"</mrow>";
function fraction(top,q) {
  return q===1?top:"<mfrac>"+row(top)+"<mn>"+q+"</mn></mfrac>";
}
export function rational(x){
  const r=ratio(x);
  if(!r||r[1]===1||String(Math.abs(r[0])).length+String(r[1]).length>9)return null;
  return r;
}
function exact(x,mixed,linear) {
  const r=rational(x),sign=x<0?"−":"";
  if(!r)return null;
  const [p,q]=r,whole=mixed?Math.floor(Math.abs(p)/q):0;
  const n=Math.abs(p)-whole*q;
  if(linear)return textNode(sign+(whole?whole+"⌟":"")+n+"⌟"+q);
  return textNode(sign+(whole||""))+fraction("<mn>"+n+"</mn>",q);
}
function symbol(x){
  const sign=x<0?textNode("−"):"";
  x=Math.abs(x);
  const pi=ratio(x/Math.PI,999);
  if(pi&&pi[0]>0&&pi[0]<10000)return sign+fraction(textNode((pi[0]===1?"":pi[0])+"π"),pi[1]);
  if(x>1e4||x<1e-4)return null;
  const r=ratio(x*x,10000);
  if(!r||r[0]*r[1]>1e8)return null;
  let m=r[0]*r[1],p=1,q=r[1];
  for(let k=2;k*k<=m;k++)while(m%(k*k)===0){m/=k*k;p*=k}
  [p,q]=ratio(p/q,10000);
  if(m<=1||m>999||p>999||q>999)return null;
  return sign+fraction((p>1?textNode(p):"")+"<msqrt><mn>"+m+"</mn></msqrt>",q);
}
function sumOfRoots(x,terms){
  if(!terms||terms.t.length!==2||terms.q>999)return null;
  if(terms.t.some(([r,n])=>r>999||Math.abs(n)>999))return null;
  const y=terms.t.reduce((sum,[r,n])=>sum+n*Math.sqrt(r),0)/terms.q;
  if(Math.abs(x-y)>1e-13*Math.abs(x))return null;
  const parts=[...terms.t].sort(([r,a],[s,b])=>Math.sign(b)-Math.sign(a)||(r===1?-1:s===1?1:s-r));
  const h=parts.map(([r,n],i)=>{
    const prefix=n<0?"−":i?"+":"";
    const coefficient=Math.abs(n)===1&&r!==1?"":Math.abs(n);
    return textNode(prefix+coefficient)+(r===1?"":"<msqrt><mn>"+r+"</mn></msqrt>");
  }).join("");
  return fraction(h,terms.q);
}
export function formatted(result,s){
  const {value:x,format,eng,pair,polar}=result;
  if(pair)return textNode((polar?"r=":"x=")+decimal(pair[0],s)+(polar?"  θ=":"  y=")+decimal(pair[1],s));
  if(format==="prime")return textNode(primeFactors(x));
  if(format==="dms")return textNode(sexagesimal(x));
  if(format==="eng"){
    const exponent=(x?3*Math.floor(Math.log10(Math.abs(x))/3):0)+(eng||0)*3;
    const mantissa=Number((x/10**exponent).toPrecision(10));
    let out=String(mantissa).replace("-","−");
    if(s.comma)out=out.replace(".",",");
    return textNode(out+"×10"+sup(exponent));
  }
  const auto=format==="standard"||format==="exact";
  if(format==="mixed"||format==="improper"||auto&&(s.io<2||result.linearFraction||format==="exact")){
    const h=exact(x,format==="mixed"||auto&&s.mixed,s.io>=2);
    if(h)return h;
    if(s.io<2&&auto&&result.symbolic!==false){
      const z=sumOfRoots(x,result.terms)||symbol(x);if(z)return z;
    }
  }
  return textNode(decimal(x,s));
}
