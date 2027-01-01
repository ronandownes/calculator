import {syntax} from "./math.mjs?v=4";

export const escape=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export const clone=x=>JSON.parse(JSON.stringify(x));
export const label=t=>({
  neg:"−","sqrt(":"√(","cbrt(":"∛(","logbase(":"log(","Cₙ":"C","rnd(":"Rnd(","ranInt(":"RanInt#(",
  "asin(":"sin⁻¹(","acos(":"cos⁻¹(","atan(":"tan⁻¹(","asinh(":"sinh⁻¹(","acosh(":"cosh⁻¹(","atanh(":"tanh⁻¹(",
  "abs(":"Abs(","exp(":"e^(","°′″":"°"
})[t]??t.replace(/^stat:/,"");
const grouping=/^(?:[0-9.]|°′″)$/;
const sizes={frac:2,mixed:3,sqrt:1,cbrt:1,nth:2,logbase:2,power:1,exp:1,ten:1,tenexp:1,abs:1};
const lines={frac:"⌟",mixed:"⌟",sqrt:"sqrt(",cbrt:"cbrt(",nth:"ⁿ√",logbase:"log(",power:"^",exp:"exp(",ten:["1","0","^","("],tenexp:["×","1","0","^","("],abs:"abs("};
function before(row,at){
  let i=at-1;
  if(i<0||["+","−","×","÷",",",":","neg"].includes(row[i])||String(row[i]).endsWith("(")) return at;
  while(i>0&&["²","³","⁻¹","!","%","°","ʳ","ᵍ"].includes(row[i])) i--;
  if(row[i]===")"){
    let n=1;
    while(i&&n){i--;if(row[i]===")")n++;else if(String(row[i]).endsWith("("))n--}
  }else if(grouping.test(row[i])){
    while(i&&grouping.test(row[i-1])) i--;
  }
  return i;
}
export class Editor {
  constructor(row=[]){this.reset(row)}
  reset(row=[]){this.root=clone(row);this.path=[];this.at=row.length;this.overwrite=false;this.wrap=false}
  get empty(){return !this.root.length}
  get row(){return this.path.reduce((r,[i,j])=>r[i].slots[j],this.root)}
  get parent(){const p=this.path.pop();const node=this.row[p[0]];this.path.push(p);return node}
  move(dir,jump=false){
    const row=this.row,fw=dir==="right";
    if(jump){
      if(this.path.length){const [i]=this.path.pop();this.at=i+Number(fw)}
      else this.at=fw?this.root.length:0;
      return true;
    }
    if(dir==="up"||dir==="down"){
      for(let k=this.path.length-1;k>=0;k--){
        const [i,j]=this.path[k],n=this.path.slice(0,k).reduce((r,[a,b])=>r[a].slots[b],this.root)[i];
        if(!["frac","mixed","logbase","nth"].includes(n.kind))continue;
        const to=(dir==="up")!==(n.kind==="logbase")?n.slots.length-2:n.slots.length-1;
        if(to===j)continue;
        this.path=this.path.slice(0,k).concat([[i,to]]);this.at=Math.min(this.at,this.row.length);return true;
      }
      return false;
    }
    const i=fw?this.at:this.at-1;
    if(i>=0&&i<row.length){
      if(typeof row[i]==="string")this.at+=fw?1:-1;
      else {this.path.push([i,fw?0:row[i].slots.length-1]);this.at=fw?0:this.row.length}
    }else if(this.path.length){
      const n=this.parent,[a,b]=this.path.pop(),j=b+(fw?1:-1);
      if(j>=0&&j<n.slots.length){this.path.push([a,j]);this.at=fw?0:this.row.length}
      else this.at=a+(fw?1:0);
    }else return false;
    return true;
  }
  del(){
    const row=this.row;
    if(this.overwrite&&this.at<row.length){row.splice(this.at,1);return}
    if(this.at>0){row.splice(--this.at,1);return}
    if(!this.path.length)return;
    const node=this.parent,[i,j]=this.path.pop();
    const a=node.slots.slice(0,j).flat(),b=node.slots.slice(j).flat();
    this.row.splice(i,1,...a,...b);this.at=i+a.length;
  }
  put(t,linear=false) {
    if(this.root.length>200||this.path.length>=18)throw Error("Stack ERROR");
    const row=this.row;
    if(!Object.hasOwn(sizes,t)||linear){
      const ins=linear&&Object.hasOwn(lines,t)?[lines[t]].flat():[t];
      row.splice(this.at,this.overwrite?1:0,...ins);this.at+=ins.length;this.wrap=false;return;
    }
    const slots=Array.from({length:sizes[t]},()=>[]);
    let focus=0;
    if(["frac","mixed","nth"].includes(t)){
      const i=before(row,this.at);
      if(i<this.at){slots[0]=row.splice(i,this.at-i);this.at=i;focus=1}
    }
    if(this.wrap&&this.at<row.length)slots[focus]=row.splice(this.at);
    this.wrap=false;
    row.splice(this.at,0,{kind:t,slots});
    this.path.push([this.at,focus]);this.at=this.row.length;
  }
  tokens(){return flatten(this.root)}
  html(caret=true,comma=false){
    const focus=this.row;
    const render=row=>{
      let h="";
      for(let i=0;i<=row.length;i++){
        if(caret&&focus===row&&i===this.at) h+='<mo class="wc-caret" lspace="0" rspace="0">'+(this.overwrite?"▂":this.wrap?"◂":"│")+'</mo>';
        if(i===row.length)break;
        const item=row[i];
        if(typeof item==="string"){
          const shown=comma&&item==="."?",":comma&&item===","?";":label(item);
          h+='<mtext>'+escape(shown)+'</mtext>';continue;
        }
        const [a,b,c]=item.slots.map(render), blank="<mrow></mrow>";
        switch(item.kind){
          case "frac":h+="<mfrac>"+a+b+"</mfrac>";break;
          case "mixed":h+=a+"<mfrac>"+b+c+"</mfrac>";break;
          case "sqrt":h+="<msqrt>"+a+"</msqrt>";break;
          case "cbrt":h+="<mroot>"+a+"<mn>3</mn></mroot>";break;
          case "nth":h+="<mroot>"+b+a+"</mroot>";break;
          case "logbase":h+="<msub><mtext>log</mtext>"+a+"</msub><mo>(</mo>"+b+"<mo>)</mo>";break;
          case "abs":h+="<mo>|</mo>"+a+"<mo>|</mo>";break;
          default:h+=(item.kind==="tenexp"?"<mo>×</mo>":"")+"<msup>"+(item.kind==="power"?blank:item.kind==="exp"?"<mi>e</mi>":"<mn>10</mn>")+a+"</msup>";
        }
      }
      if(!row.length&&row!==this.root&&(!caret||row!==focus))h="<mo>□</mo>";
      return "<mrow>"+h+"</mrow>";
    };
    return render(this.root);
  }
}
function flatten(row) {
  const tokens=[];
  for(const item of row){
    if(typeof item==="string"){tokens.push(item);continue}
    const [a,b,c]=item.slots.map(slot=>{
      if(!slot.length)syntax();
      const seq=flatten(slot);
      let depth=0;
      for(const token of seq){
        if(token.endsWith("("))depth++;
        if(token===")"&&--depth<0)syntax();
        if(!depth&&(token===","||token===":"))syntax();
      }
      return seq.concat(Array(depth).fill(")"));
    });
    switch(item.kind){
      case "frac":tokens.push("(","(",...a,")","÷","(",...b,")",")");break;
      case "mixed":tokens.push("(","(",...a,")","+","(",...b,")","÷","(",...c,")",")");break;
      case "nth":tokens.push("root(",...a,",",...b,")");break;
      case "logbase":tokens.push("logbase(",...a,",",...b,")");break;
      case "power":tokens.push("^","(",...a,")");break;
      case "tenexp":tokens.push("×","1","0","^","(",...a,")");break;
      case "ten":tokens.push("1","0","^","(",...a,")");break;
      default:tokens.push(item.kind+"(",...a,")");
    }
  }
  return tokens;
}
