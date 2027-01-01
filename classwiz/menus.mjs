import {rational} from "./format.mjs?v=4";
import {one,two,coeff} from "./statistics.mjs?v=4";
import {label} from "./editor.mjs?v=4";
const hyper=["sinh(","cosh(","tanh(","asinh(","acosh(","atanh("];
const trig=["sin(","cos(","tan(","asin(","acos(","atan("];
const symbols={"%":"%","!":"Factorial(!)",P:"Permutation(P)","Cₙ":"Combination(C)","Ran#":"Random Number","ranInt(":"Random Integer",
  abs:"Absolute Value","rnd(":"Round Off","°":"Degrees","ʳ":"Radians","ᵍ":"Gradians","Pol(":"Rect to Polar","Rec(":"Polar to Rect",
  "°′″":"Degs Mins Secs",logbase:"logₐb","log(":"log","ln(":"ln",sqrt:"√",nth:"ⁿ√",cbrt:"∛",power:"□ⁿ",ten:"10ˣ",exp:"eˣ",frac:"Fraction",mixed:"Mixed Fraction",neg:"(−)"};
const item=(name,fn)=>[name,fn,"more"];
export const menus={
  open(items,title="",opts={}){
    const active=opts.index||0;
    this.menus.push({items,title,index:active,start:this.cw?Math.max(0,active-3):0,cols:1,rows:4,...opts});
  },
  close(fn){return ()=>{this.menus=[];fn()}},
  entry(name,fn){return [name,this.close(fn)]},
  tokensMenu(tokens,title="",cols=1,verbose=this.cw){
    this.open(tokens.map(t=>this.entry(verbose&&symbols[t]||label(t).replace(/\($/,""),()=>this.input(t))),title,{cols});
  },
  cancelMenu(){
    if(this.view==="box"&&!this.box)this.home();
    if(this.view==="stats"&&!this.cell)this.cell=[0,0];
  },
  choose(i){
    const m=this.menu;
    if(!m||i<0||i>=m.items.length||!m.items[i]?.[1])return;
    if(this.cw)m.index=i;
    m.items[i][1]();
  },
  menuPress(op,raw){
    const m=this.menu,len=m.items.length,size=m.cols*m.rows;
    if(m.recall&&!this.cw){
      const v={negate:"A",dms:"B",inversepower:"C",sin:"D",cos:"E",tan:"F",")":"x",sd:"y",mplus:"M"}[raw];
      if(v){this.menus=[];this.input(v);return}
    }
    if(op==="back"||op==="left"&&m.cols===1){
      this.menus.pop();if(!this.menu){if(m.cancel)m.cancel();else this.cancelMenu()}return;
    }
    if(m.digits&&/^\d$/.test(op))return m.digits(+op);
    if(!this.cw&&!m.recall){
      if(/^[1-9]$/.test(op)&&+op<=size)return this.choose(m.start+Number(op)-1);
      const pages=Math.ceil(len/size);
      if(["down","up","page-up","page-down"].includes(op))m.start=(m.start/size+(op.includes("up")?pages-1:1))%pages*size;
      return;
    }
    if(["ok","exe"].includes(op)||op==="right"&&m.cols===1&&m.items[m.index][2]==="more")return this.choose(m.index);
    if(!["up","down","left","right","page-up","page-down"].includes(op))return;
    const step={up:-m.cols,down:m.cols,left:-1,right:1,"page-down":size,"page-up":-size}[op];
    let i=m.index+step;
    if(i<0)i=len-1;
    if(i>=len)i=0;
    m.index=i;
    if(i<m.start)m.start=Math.floor(i/m.cols)*m.cols;
    if(i>=m.start+size)m.start=(Math.floor(i/m.cols)-m.rows+1)*m.cols;
  },
  variables(recall=false,index=0){
    const keys=this.cw?"ABCDEFxyz":"ABCDEFMxy";
    this.open([...keys].map(v=>[v,()=>{
      if(recall){this.menus=[];this.input(v);return}
      const source=this.variableSource(),actions=[];
      if(Number.isFinite(source))actions.push(this.entry("Store",()=>{
        this.vars[v]=source;
        if(this.view==="calc")this.store(v);
      }));
      if(this.view!=="simulation"&&!(this.view==="table"&&this.cell[1]!==0))
        actions.push(this.entry("Recall",()=>this.input(v)));
      actions.push(this.entry("Edit",()=>this.editVariable(v)));
      this.open(actions,v);
    }]),"Variable",{cols:2,rows:5,recall:true,index,start:0});
  },
  functionMenu(){
    this.open([this.entry("f(x)",()=>this.insertFunction("f")),this.entry("g(x)",()=>this.insertFunction("g")),
      this.entry("Define f(x)",()=>this.define("f")),this.entry("Define g(x)",()=>this.define("g"))],"Function");
  },
  insertFunction(f){
    if(["stats","table"].includes(this.view))this.editing=true;
    this.input(f+"(");
  },
  formatMenu(){
    const r=this.result;if(!r||r.pair)return;
    const items=[["Standard","standard"],["Decimal","decimal"]];
    if(rational(r.value))items.push(["Improper Fraction","improper"],["Mixed Fraction","mixed"]);
    if(Number.isInteger(r.value)&&r.value>1&&r.value<1e10)items.push(["Prime Factor","prime"]);
    items.push(["ENG Notation","eng"]);
    if(Math.abs(r.value)<1e8)items.push(["Sexagesimal","dms"]);
    this.open(items.map(([name,f])=>this.entry(name,()=>this.setFormat(f))),"Format");
  },
  options(){
    if(this.mode==="statistics")return this.statsOptions();
    this.open([item("Hyperbolic Func",()=>this.tokensMenu(hyper,"",2,false)),
      item("Angle Unit",()=>this.tokensMenu(["°","ʳ","ᵍ"],"",2,false))]);
  },
  catalog(){
    const groups=[
      ["Func Analysis",["logbase","log(","ln("]],
      ["Probability",["%","!","P","Cₙ","Ran#","ranInt("]],
      ["Numeric Calc",["abs","rnd("]],
      ["Angle/Coord/Sexa",["°","ʳ","ᵍ","Pol(","Rec(","°′″"]],
      ["Hyperbolic/Trig",hyper.concat(trig)],
      ["Other",["Ans","π","e","sqrt","nth","⁻¹","²","power","³","cbrt","ten","exp","frac","mixed","neg",","]]
    ];
    const items=groups.map(([name,tokens])=>item(name,()=>this.tokensMenu(tokens,name,name==="Other"?2:1)));
    if(this.mode==="statistics"&&this.view==="calc")items.unshift(...this.statGroups());
    this.open(items,"Catalog");
  },
  tools(){
    if(this.mode==="statistics")return this.statsTools();
    if(this.mode==="table"&&this.view==="table")return this.tableTools();
    this.open([this.entry("Undo",()=>this.input("undo"))],"Tools");
  },
  statGroups(){
    const keys=this.isPair?two:one;
    const group=(title,list)=>item(title,()=>this.open(list.map(k=>this.entry(k,()=>this.input(["ŷ","x̂","x̂₁","x̂₂"].includes(k)?k:"stat:"+k))),title,{cols:2}));
    return [group("Summation",keys.filter(k=>k.startsWith("Σ"))),
      group("Variable",keys.filter(k=>!k.startsWith("Σ")&&!/^(min|max|Med|Q)/.test(k))),
      group("Min/Max",keys.filter(k=>/^(min|max|Med|Q)/.test(k))),
      ...this.isPair?[group("Regression",coeff(this.modelIndex).concat(this.modelIndex===2?["x̂₁","x̂₂","ŷ"]:["x̂","ŷ"]))]:[]];
  },
  setting(key,value){
    if(this.s[key]!==value){
      if(key==="io"){if(this.view==="variable")this.view=this.varEdit.saved.view;this.clear();this.history=[];this.functions={f:[],g:[]};this.table=[]}
      if(key==="frequency"){this.rows=[];this.cell=[0,0]}
      if(key==="dual"){this.cell=[0,0];this.table=[]}
      this.s[key]=value;
      if(this.view==="table"&&this.cw)this.buildTable();
    }
    this.menus=[];
  },
  choices(title,key,pairs){
    const index=Math.max(0,pairs.findIndex(([,v])=>v===this.s[key]));
    this.open(pairs.map(([name,v])=>[name,()=>this.setting(key,v),this.s[key]===v?"yes":"no"]),title,{index:0});
  },
  numbers(){
    const digits=(key,caption,min)=>{
      const set=n=>{if(n>=min){this.s.form=key;this.setting(key,n)}};
      if(this.cw){
        const arr=Array.from({length:10},(_,i)=>[caption+i+":"+(key==="fix"?(0.123456789).toFixed(i):"1."+"2".repeat(Math.max(0,i-1))),()=>set(i),this.s[key]===i?"yes":"no"]);
        this.open(arr,caption,{digits:set,index:0});
      }else this.open([[caption+" 0~9?"]],caption,{digits:set,prompt:true});
    };
    this.open([item("Fix",()=>digits("fix","Fix",0)),item("Sci",()=>digits("sci","Sci",0)),
      item("Norm",()=>this.open([1,2].map(n=>["Norm "+n,()=>{this.s.form="norm";this.setting("norm",n)},this.s.norm===n?"yes":"no"])) )],"Number Format");
  },
  settings(){
    this.menus=[];
    const pick=(title,key,pairs)=>item(title,()=>this.choices(title,key,pairs));
    const yesno=[["On",true],["Off",false]];
    const calc=[
      pick("Input/Output","io",[["MathI/MathO",0],["MathI/DecimalO",1],["LineI/LineO",2],["LineI/DecimalO",3]]),
      pick("Angle Unit","angle",[[this.cw?"Degree":"Degree","deg"],["Radian","rad"],["Gradian","grad"]]),
      item("Number Format",()=>this.numbers()),
      pick("Fraction Result","mixed",[["Mixed Fraction",true],["Improp Fraction",false]]),
      pick("Decimal Mark","comma",[["Dot",false],["Comma",true]]),
      pick("Digit Separator","groups",yesno)
    ];
    const contrast=this.entry("Contrast",()=>{this.prevView=this.view;this.view="contrast"});
    const font=pick("MultiLine Font","font",[["Normal Font",0],["Small Font",1]]);
    if(!this.cw){
      calc.splice(4,0,item("Statistics",()=>this.choices("Frequency","frequency",yesno)),
        pick("Table","dual",[["f(x)",false],["f(x),g(x)",true]]));
      this.open([...calc,font,contrast],"Setup");return;
    }
    const system=[contrast,pick("Auto Power Off","timeout",[["10 Min.",10],["60 Min.",60]]),font,
      pick("QR Code","qr",[["Version 3",3],["Version 11",11]])];
    this.open([item("Calc Settings",()=>this.open(calc,"Calc Settings")),item("System Settings",()=>this.open(system,"System Settings")),
      item("Reset",()=>this.resetMenu()),this.entry("Get Started",()=>{this.notice=["Get Started","HOME  Select an app","OK  Select     ↶  Back"]})],"Settings");
  },
  resetMenu(){
    const names=this.cw?["Settings & Data","Variable Memory","Initialize All"]:["Setup Data","Memory","Initialize All"];
    this.open(names.map((name,i)=>this.entry(name,()=>{
      const confirm=()=>{
        if(i!==0){this.clearVars();if(i===2){this.ans=0;this.ansTerms=null}}
        if(i!==1){
          const {contrast,timeout}=this.s;const d=new this.constructor(this.model,this.random);
          Object.assign(this,{s:{...d.s,contrast,timeout},rows:[],table:[],range:d.range,history:[],functions:d.functions,boxState:{}});
          this.go("calculate");
        }
        this.notice=["Completed","[AC]"];
      };
      if(this.cw)this.open([this.entry("Yes",confirm),this.entry("No",()=>{})],name+"?",{question:true});
      else this.prompt={title:name+"?",confirm};
    })),"Reset");
  }
};
