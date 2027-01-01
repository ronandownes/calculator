import {payload,split} from "./qr.mjs?v=4";
import {Editor,clone} from "./editor.mjs?v=4";
import {evaluate,domain,syntax,checked} from "./math.mjs?v=4";
import {formatted,rational} from "./format.mjs?v=4";
import {menus} from "./menus.mjs?v=4";
import {apps} from "./apps.mjs?v=4";

export const defaults=()=>({angle:"deg",io:0,form:"norm",fix:3,sci:0,norm:1,mixed:false,comma:false,groups:false,
  frequency:false,dual:true,font:0,contrast:0,timeout:10,qr:11});
const plain={fraction:"frac",square:"²",cube:"³","^":"power",inversepower:"⁻¹",negate:"neg",dms:"°′″",tenexp:"tenexp",exp10:"tenexp",
  sin:"sin(",cos:"cos(",tan:"tan(",ln:"ln(",ans:"Ans","=":"exe",AC:"ac",DEL:"del",angle:"menu"};
const cwShift={x:"qr",fraction:"mixed",sqrt:"cbrt",power:"⁻¹",square:"log(",log:"ln(",sin:"asin(",cos:"acos(",tan:"atan(",")":",",
  7:"π",8:"e",4:"A",5:"B",6:"C",1:"D",2:"E",3:"F",0:"x",".":"y",exp10:"z","+":"°′″","−":"neg",exe:"approx",ac:"off",del:"ins"};
const exShift={angle:"settings",menu:"settings",frac:"mixed",sqrt:"cbrt",square:"³","^":"nth",log:"ten",ln:"exp",dms:"fact",
  inversepower:"!",sin:"asin(",cos:"acos(",tan:"atan(",sto:"recall",eng:"reng",")":",",sd:"toggleMixed",mplus:"mminus",
  9:"reset",DEL:"ins",AC:"off","×":"P","÷":"Cₙ","+":"Pol(","−":"Rec(",0:"rnd(",".":"Ran#",tenexp:"π",ans:"%","=":"approx"};
export const letters={negate:"A",dms:"B",inversepower:"C",sin:"D",cos:"E",tan:"F",")":"x",sd:"y",mplus:"M",".":"ranInt(",cube:":"};
// Local memory, user-defined functions and random draws differ between
// devices. Never relay the remainder of such a calculation as bare digits.
const localOnly=new Set(["x","y","z","A","B","C","D","E","F","M",":","f(","g(","Ran#","ranInt("]);
const nav=["left","right","up","down","page-down","page-up"];
const continues=new Set(["+","−","×","÷","power","²","³","⁻¹","!","%","P","Cₙ","°","ʳ","ᵍ","ŷ","x̂","x̂₁","x̂₂"]);
const variableNames="ABCDEFxyzM";
export class Device {
  constructor(model,random=Math.random){
    if(!["CW","EX"].includes(model))throw Error("Unknown model");
    this.model=model;this.cw=model==="CW";this.random=random;this.s=defaults();
    this.ed=new Editor();this.menus=[];this.ans=0;this.vars={};this.clearVars();
    this.functions={f:[],g:[]};this.range=[1,5,1];this.table=[];this.rows=[];this.modelIndex=0;
    this.mode="calculate";this.view="calc";this.boxState={};this.clear();this.history=[];
  }
  clearVars(){for(const v of variableNames)this.vars[v]=0}
  clear(){
    this.ed.reset();this.menus=[];this.result=null;this.error=null;this.notice=null;this.prompt=null;
    this.localEntry=false;this.varEdit=null;this.shift=this.alpha=false;this.replay=null;this.undo=null;this.pending=[];this.editing=false;this.qr=null;this.engineering=false;
  }
  get menu(){return this.menus.at(-1)}
  get output(){return this.result?formatted(this.result,this.s):""}
  get calculating(){return !this.qr&&!this.engineering&&this.view==="calc"&&this.mode==="calculate"&&!this.menu&&!this.error&&!this.notice&&!this.prompt}
  get isLinear(){return this.s.io>=2}
  get isPair(){return this.modelIndex>0}
  restore(saved){
    if(!saved||saved.model!==this.model)return;
    for(const k of Object.keys(this.s))if(typeof saved.s?.[k]===typeof this.s[k])this.s[k]=saved.s[k];
    if(!["deg","rad","grad"].includes(this.s.angle))this.s.angle="deg";
    for(const k of variableNames)if(Number.isFinite(saved.vars?.[k]))this.vars[k]=saved.vars[k];
    if(Number.isFinite(saved.ans))this.ans=saved.ans;
  }
  save(){return {model:this.model,s:this.s,vars:this.vars,ans:this.ans}}
  context(extra={},depth=0){
    return {settings:this.s,vars:{...this.vars,...extra},ans:this.ans,ansTerms:this.ansTerms,random:this.random,
      call:(f,x)=>this.call(f,x,depth+1),stat:k=>this.stat(k),predict:(op,n)=>this.predict(op,n)};
  }
  call(f,x,depth=0){
    if(depth>3)throw Error("Circular ERROR");
    if(!this.functions[f].length)domain();
    return evaluate(new Editor(this.functions[f]).tokens(),this.context({x},depth)).value;
  }
  value(){
    if(this.ed.empty)return this.ans;
    return evaluate(this.ed.tokens(),this.context()).value;
  }
  normal(key){
    const alt=this.shift,alpha=this.alpha;
    this.shift=this.alpha=false;
    if(alpha&&key==="DEL")return "undo";
    if(alpha&&letters[key])return letters[key];
    if(alt&&["left","right"].includes(key))return "jump-"+key;
    if(alt&&(this.cw?cwShift:exShift)[key])return (this.cw?cwShift:exShift)[key];
    if(key==="log")return this.cw?"logbase":"log(";
    return plain[key]??key;
  }
  press(key,normalized=false,remote=normalized){
    try{
      if(this.view==="off"&&key!=="on")return;
      if(key==="on"){
        const wasOff=this.view==="off";this.clear();this.history=[];
        if(wasOff&&this.cw){this.view="calc";this.home()}else this.go(this.mode,true);
        return;
      }
      if(this.qr){
        const q=this.qr,n=q.pages.length;
        if(["right","down","page-down","exe"].includes(key)&&n>1)q.at=(q.at+1)%n;
        else if(["left","up","page-up"].includes(key)&&n>1)q.at=(q.at+n-1)%n;
        else this.qr=null;
        return;
      }
      if(this.cw&&this.shift&&key==="x"&&!this.menu){
        this.shift=false;const text=payload(this);
        if(text)this.qr={pages:split(text,this.s.qr),at:0,version:this.s.qr};return;
      }
      if(this.cw&&this.error&&key==="shift"){this.shift=!this.shift;return}
      if(this.notice){this.notice=null;return}
      if(this.error){
        if((this.cw?["ac","back","ok","exe"]:["left","right","AC"]).includes(key)){
          this.error=null;
          if(key==="AC"||key==="ac"){
            if(this.view==="attempt")this.attempt.typing=false;
            if(!remote&&this.mode==="calculate"&&this.view==="calc")this.onOperation?.("ac");
            this.ed.reset();this.result=null;this.editing=false;this.pending=[];
          }
          else if(key==="right"&&this.ed.at>0)this.ed.move("right",true);
        }
        return;
      }
      if(this.prompt){
        if(key==="ac"||key==="AC"||key==="back"){this.prompt=null;return}
        if(this.prompt.confirm){
          if(["=","exe","ok"].includes(key)){const f=this.prompt.confirm;this.prompt=null;f()}
          return;
        }
        const v=letters[key];
        if(v&&v.length===1&&variableNames.includes(v)){
          const f=this.prompt.run;this.prompt=null;f(v);
        }
        return;
      }
      if(key==="shift"||key==="alpha"){
        const active=!this[key];this.shift=this.alpha=false;this[key]=active;return;
      }
      const op=normalized?key:this.normal(key);
      if(this.engineering){
        if(op==="left"||op==="right"){this.input(op==="left"?"reng":"eng",true);return}
        if(["ac","back","ok","exe","format","home","settings"].includes(op))this.engineering=false;
        if(["ok","exe","back"].includes(op))return;
        if(this.engineering)return;
      }
      if(op==="off"){this.clear();this.view="off";return}
      if(op==="home"||op==="menu"){this.home();return}
      if(op==="settings"){this.settings();return}
      if(this.menu){
        if(op==="ac"){this.menus=[];this.cancelMenu();return}
        return this.menuPress(op,key);
      }
      if(this.view==="home")return this.homePress(op);
      if(this.view==="variable"){
        if(op==="exe"||op==="ok"||op==="back")return this.finishVariable(op!=="back");
        if(op==="ac"){this.ed.reset();return}
        if(["variables","tools","function","format"].includes(op))return;
      }
      if(["stats","table","range","sheet","box","attempt","contrast","simulation"].includes(this.view)&&this.appPress(op))return;
      if(op==="back"){this.back();return}
      if(op==="opt")return this.options();
      if(op==="catalog")return this.catalog();
      if(op==="tools")return this.tools();
      if(op==="variables")return this.variables();
      if(op==="function")return this.functionMenu();
      if(op==="reset")return this.resetMenu();
      if(op==="qr")return;
      if(op==="format")return this.formatMenu();
      if(op==="sto"||op==="recall"){
        if(op==="recall")return this.variables(true);
        this.prompt={title:"STO",run:v=>this.store(v)};return;
      }
      if(op==="mplus"||op==="mminus"){
        if(!this.ed.empty&&!this.result)this.execute();
        this.vars.M=checked(this.vars.M+(op==="mplus"?1:-1)*this.ans);return;
      }

      return this.input(op,remote);
    }catch(e){
      if(!/ERROR|Range|Time Out/.test(e.message))throw e;
      this.error=e.message;this.menus=[];this.shift=this.alpha=false;
    }
  }
  variableSource(){
    if(this.view==="simulation")return this.outcomes[this.cell[0]]?.[2];
    if(!this.editing&&this.view==="stats")return this.rows[this.cell[0]]?.[this.columnKeys()[this.cell[1]]];
    if(!this.editing&&this.view==="table")return this.tableValue(...this.cell);
    return this.result?.value;
  }
  editVariable(v){
    const {view,ed,result,editing,undo,pending}=this;
    this.varEdit={v,saved:{view,ed,result,editing,undo,pending}};
    this.view="variable";this.ed=new Editor();this.result=null;
    this.editing=false;this.pending=[];this.undo=null;
  }
  finishVariable(commit){
    const {v,saved}=this.varEdit;
    if(commit&&!this.ed.empty)this.vars[v]=this.value();
    Object.assign(this,saved);this.varEdit=null;
    this.variables(false,"ABCDEFxyz".indexOf(v));
  }
  store(v){
    const n=this.result?.value??this.value();
    this.vars[v]=n;this.ans=n;this.ansTerms=null;this.localEntry=true;
    this.result={value:n,format:"standard",store:v};
  }
  input(op,remote=false){
    if(["stats","table","range"].includes(this.view)&&!this.editing){
      this.ed.reset();this.editing=true;
    }
    if(this.calculating&&localOnly.has(op))this.localEntry=true;
    const shared=this.calculating&&!remote&&(!this.localEntry||op==="ac");
    if(shared)this.onOperation?.(op);
    if(op==="ac"){
      if(this.view==="define"){if(this.ed.empty)this.back();else this.ed.reset();return}
      this.clear();return;
    }
    if(["exe","approx","ok"].includes(op)){
      if(this.view==="define")return this.acceptFunction();
      return this.execute(op==="approx");
    }
    if(nav.includes(op)||op.startsWith("jump-")){
      const dir=op.replace("jump-","");
      if(dir==="up"||dir==="down"){
        if(!this.ed.move(dir)&&this.view==="calc")this.historyMove(dir);
      }else if(dir==="left"||dir==="right"){
        if(this.result){this.result=null;this.pending=[];this.ed.path=[];this.ed.move(dir==="left"?"right":"left",true)}
        else this.ed.move(dir,op!==dir);
      }
      return;
    }
    if(["sd","toggleMixed","eng","reng","fact"].includes(op)||op==="°′″"&&this.result){
      if(op==="eng"&&!this.result)return;
      if(!this.result)return;
      const r=this.result;
      if(op==="sd"){
        const exact=["mixed","improper","dms","exact"].includes(r.format)||r.format==="standard"&&(this.s.io<2||r.linearFraction);
        return this.setFormat(exact?"decimal":"exact");
      }
      if(op==="toggleMixed")return this.setFormat(r.format==="mixed"||r.format==="standard"&&this.s.mixed?"improper":"mixed");
      if(op==="fact")return this.setFormat(r.format==="prime"?"standard":"prime");
      if(op==="°′″")return this.setFormat(r.format==="dms"?"decimal":"dms");
      const d=op==="eng"?-1:1;
      r.eng=r.format==="eng"?r.eng+d:d===1?1:0;
      r.eng=Math.min(32,Math.max(-32,r.eng));r.format="eng";return;
    }
    if(op==="ins"){
      if(this.isLinear)this.ed.overwrite=!this.ed.overwrite;else this.ed.wrap=!this.ed.wrap;
      return;
    }
    if(op==="undo"){if(this.undo&&!this.isLinear){const redo=clone(this.ed);Object.assign(this.ed,this.undo);this.undo=redo}return}
    if(this.result){
      if(op==="del")return;
      this.result=null;this.ed.reset();this.replay=null;this.pending=[];
      if(continues.has(op))this.ed.put("Ans");
    }
    this.undo=clone(this.ed);
    if(op==="del")this.ed.del();
    else this.ed.put(op,this.isLinear);
  }
  setFormat(f){
    const r=this.result;if(!r||r.pair)return;
    if(f==="prime"&&(!Number.isInteger(r.value)||r.value<=1||r.value>=1e10))return;
    if(f==="dms"&&Math.abs(r.value)>=1e8)return;
    if((f==="mixed"||f==="improper")&&!rational(r.value))return;
    this.engineering=this.cw&&f==="eng";r.eng=0;r.format=f;
  }
  execute(approx=false){
    if(this.ed.empty)return;
    let tokens=this.ed.tokens();
    if(this.pending.length)tokens=this.pending.splice(0);
    const stop=tokens.indexOf(":");
    if(stop!==-1){this.pending=tokens.splice(stop+1);tokens.pop();if(!this.pending.length)syntax()}
    const r=evaluate(tokens,this.context());
    if(r.pair)[this.vars.x,this.vars.y]=r.pair;
    r.format=approx||this.s.io%2?"decimal":r.dms&&Math.abs(r.value)<1e8?"dms":"standard";
    r.linearFraction=tokens.includes("⌟")&&!tokens.includes(".");r.symbolic=!tokens.includes("Ran#");
    this.result=r;this.ans=r.value;this.ansTerms=r.symbolic?r.terms:null;this.replay=null;
    this.history.push({row:clone(this.ed.root),result:clone(r),local:this.localEntry});
    if(this.history.length>100)this.history.shift();
  }
  historyMove(dir){
    if(!this.history.length)return;
    let i=this.replay??(this.history.length-(this.result?1:0));
    i+=dir==="up"?-1:1;
    if(i<0||i>this.history.length)return;
    const h=this.history[i];this.ed.reset(h?.row||[]);this.result=h?clone(h.result):null;
    this.localEntry=!!h?.local;this.replay=i;this.pending=[];
  }
  home(){
    this.menus=[];this.view="home";this.homeIndex=["calculate","statistics","table","box"].indexOf(this.mode);
  }
  homePress(op){
    const n=this.cw?4:3;
    if(!this.cw&&["1","2","3"].includes(op)){this.homeIndex=Number(op)-1;op="exe"}
    if(["exe","ok"].includes(op))return this.go(["calculate","statistics","table","box"][this.homeIndex]);
    if(["back","ac"].includes(op))return this.cw?undefined:this.go(this.mode,true);
    if(op==="left"||op==="right")this.homeIndex=(this.homeIndex+(op==="right"?1:n-1))%n;
    if(this.cw&&(op==="up"||op==="down"))this.homeIndex=this.homeIndex===3?0:3;
  }
  go(mode,resume=false){
    const changed=this.mode!==mode;
    this.clear();this.view="calc";
    if(changed){this.history=[];this.rows=[];if(!this.cw)this.functions={f:[],g:[]}}
    this.mode=mode;
    if(mode==="statistics"){this.view="stats";this.cell=[0,0];if(!resume)this.statsType()}
    if(mode==="table"){
      this.view="table";this.cell=[0,0];
      if(this.cw)this.buildTable();else this.define("f");
    }
    if(mode==="box"){this.view="box";this.boxMenu()}
  }
  back(){
    if(this.editing){this.editing=false;this.ed.reset();return}
    if(this.view==="define"||this.view==="range"){
      this.ed.reset();this.view=this.mode==="table"?"table":"calc";return;
    }
    if(this.view==="calc"&&this.mode==="statistics"){this.view="stats";this.ed.reset();this.result=null;return}
    this.home();
  }
}
Object.assign(Device.prototype,menus,apps);
