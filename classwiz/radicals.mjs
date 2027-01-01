// Keep a common denominator and integer coefficients for small sums of
// square roots. The numeric evaluator remains authoritative when an exact
// intermediate would overflow, or cannot be expressed in this form.
function gcd(a,b){while(b)[a,b]=[b,a%b];return Math.abs(a)}
function form(q,terms){
  const sums=new Map();
  if(!q||!Number.isSafeInteger(q))return null;
  for(const [rad,n] of terms){
    if(!Number.isSafeInteger(n)||rad>1e6)return null;
    const total=(sums.get(rad)||0)+n;
    if(!Number.isSafeInteger(total))return null;
    sums.set(rad,total);
  }
  const t=[...sums].filter(([,n])=>n);
  if(t.length>6)return null;
  const g=t.reduce((a,[,n])=>gcd(a,n),Math.abs(q))*Math.sign(q);
  return {q:q/g,t:t.map(([m,n])=>[m,n/g])};
}
export function radical([p,q],root=false,sign=1){
  if(!root)return form(q,[[1,p]]);
  if(p<=0||p*q>1e8)return null;
  let m=p*q;
  for(let k=2;k*k<=m;k++)while(m%(k*k)===0){m/=k*k;sign*=k}
  return form(q,[[m,sign]]);
}
function multiply(a,b){
  if(!a||!b)return null;
  const t=[];
  for(const [r,u] of a.t)for(const [s,v] of b.t){
    const g=gcd(r,s);
    t.push([(r/g)*(s/g),u*v*g]);
  }
  return form(a.q*b.q,t);
}
function inverse(a){
  if(!a||!a.t.length||a.t.length>2)return null;
  const [[r,u],[s,v]=[1,0]]=a.t;
  if(![r*u*u,s*v*v].every(Number.isSafeInteger))return null;
  return form(r*u*u-s*v*v,[[r,u*a.q],[s,-v*a.q]]);
}
export function combine(a,op,b){
  if(!a||!b)return null;
  switch(op){
    case "+":case "−":return form(a.q*b.q,[...a.t.map(([r,u])=>[r,u*b.q]),...b.t.map(([r,u])=>[r,u*a.q*(op==="+"?1:-1)])]);
    case "×":case "implicit":return multiply(a,b);
    case "÷":case "⌟":return multiply(a,inverse(b));
    case "^":{
      if(b.q!==1||b.t.length!==1||b.t[0][0]!==1||Math.abs(b.t[0][1])>6)return null;
      const n=b.t[0][1];let result=a;
      for(let i=1;i<Math.abs(n);i++)result=multiply(result,a);
      return n<0?inverse(result):result;
    }
  }
  return null;
}
