import {domain,checked} from "./math.mjs?v=4";

export const models=["1-Variable","y=a+bx","y=a+bx+cx²","y=a+b·ln(x)","y=a·e^(bx)","y=a·bˣ","y=a·xᵇ","y=a+b/x"];
export const names=["Linear","Quadratic","Logarithmic","e Exponential","ab Exponential","Power","Inverse"];
export const one=["x̄","Σx","Σx²","σ²x","σx","s²x","sx","n","min(x)","Q₁","Med","Q₃","max(x)"];
export const two=one.slice(0,8).concat(["ȳ","Σy","Σy²","σ²y","σy","s²y","sy","Σxy","Σx²y","Σx³","Σx⁴","min(x)","max(x)","min(y)","max(y)"]);
export const coeff=model=>model===2?["a","b","c"]:["a","b","r"];
export function compute(rows,paired=false,model=1) {
  const values={}, n=rows.reduce((s,r)=>s+r.w,0);
  if(!n)domain();
  const sum=f=>rows.reduce((s,{x,y,w})=>s+(w?f(x,y)*w:0),0);
  values.n=n;
  function column(k){
    const sorted=rows.filter(r=>r.w).slice().sort((a,b)=>a[k]-b[k]);
    const get=i=>{for(const r of sorted){if(i<r.w)return r[k];i-=r.w}return NaN};
    const med=(i,m)=>m?(get(i+Math.floor((m-1)/2))+get(i+Math.floor(m/2)))/2:NaN;
    const s=rows.reduce((a,r)=>a+r[k]*r.w,0), mean=s/n;
    const sq=rows.reduce((a,r)=>a+(r[k]-mean)**2*r.w,0);
    values[k==="x"?"x̄":"ȳ"]=mean;
    values["Σ"+k]=s;
    values["Σ"+k+"²"]=rows.reduce((a,r)=>a+r[k]**2*r.w,0);
    values["σ²"+k]=sq/n; values["σ"+k]=Math.sqrt(sq/n);
    values["s²"+k]=sq/(n-1); values["s"+k]=Math.sqrt(sq/(n-1));
    values["min("+k+")"]=get(0); values["max("+k+")"]=get(n-1);
    if(k==="x"){
      values["Q₁"]=med(0,Math.floor(n/2));values.Med=med(0,n);
      values["Q₃"]=med(Math.ceil(n/2),Math.floor(n/2));
    }
  }
  column("x");
  if(!paired)return values;
  column("y");
  values.Σxy=sum((x,y)=>x*y);values["Σx²y"]=sum((x,y)=>x*x*y);
  values["Σx³"]=sum(x=>x**3);values["Σx⁴"]=sum(x=>x**4);
  // Center the observations first. Never expand a frequency into repeated rows.
  const X=x=>[3,6].includes(model)?Math.log(x):model===7?1/x:x;
  const Y=y=>[4,5,6].includes(model)?Math.log(y):y;
  const mx=sum(X)/n,my=sum((x,y)=>Y(y))/n;
  const u=x=>X(x)-mx,v=y=>Y(y)-my;
  const xx=sum(x=>u(x)**2),xy=sum((x,y)=>u(x)*v(y)),yy=sum((x,y)=>v(y)**2);
  if(model===2){
    const z=x=>u(x)**2-xx/n, zz=sum(x=>z(x)**2), xz=sum(x=>u(x)*z(x)), yz=sum((x,y)=>z(x)*v(y));
    const det=xx*zz-xz*xz;
    const c=det>1e-14*xx*zz?(xx*yz-xy*xz)/det:NaN;
    const b=xy/xx- c*(xz/xx+2*mx);
    Object.assign(values,{a:my-b*mx-c*(mx*mx+xx/n),b,c});
  }else{
    const b=xy/xx,a=my-mx*b;
    Object.assign(values,{a:[4,5,6].includes(model)?Math.exp(a):a,b:model===5?Math.exp(b):b,r:xy/Math.sqrt(xx*yy)});
  }
  return values;
}
export function predict({a,b,c},model,op,t){
  if(op==="ŷ") return checked([NaN,a+b*t,a+b*t+c*t*t,a+b*Math.log(t),a*Math.exp(b*t),a*b**t,a*t**b,a+b/t][model]);
  return checked([NaN,(t-a)/b,(-b+(op==="x̂₂"?-1:1)*Math.sqrt(b*b-4*c*(a-t)))/(2*c),
    Math.exp((t-a)/b),Math.log(t/a)/b,Math.log(t/a)/Math.log(b),(t/a)**(1/b),b/(t-a)][model]);
}
