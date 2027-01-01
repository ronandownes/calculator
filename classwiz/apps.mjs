import {compute,models,names,coeff,predict,one,two} from "./statistics.mjs?v=3";
import {Editor,clone} from "./editor.mjs?v=3";
import {checked,domain,decimal} from "./math.mjs?v=3";

const move=(i,key,n,d=4)=>Math.max(0,Math.min(n-1,i+({down:1,up:-1,"page-down":d,"page-up":-d}[key]||0)));
const select=op=>op==="exe"||op==="ok";
const sub=(title,fn)=>[title,fn,"more"];
const axes=["Start","End","Step"];
const vars=["x","y","w"];
export const apps={
  statsType(){
    this.open((this.cw?["1-Variable","2-Variable"]:models).map((name,i)=>this.entry(name,()=>{
      if(Boolean(i)!==this.isPair)this.rows=[];
      this.modelIndex=i;this.startGrid("stats");
    })),"Statistics",{cancel:()=>this.home()});
  },
  startGrid(view){
    this.view=view;this.cell=[0,0];this.result=null;this.ed.reset();this.editing=false;
  },
  columnKeys(){return ["x",...this.isPair?["y"]:[],...this.s.frequency?["w"]:[]]},
  compute(){return compute(this.rows,this.isPair,this.modelIndex)},
  stat(k){return checked(this.compute()[k])},
  predict(op,n){return predict(this.compute(),this.modelIndex,op,n)},
  statsOptions(){
    const paired=this.isPair;
    const type=sub("Select Type",()=>this.statsType());
    const results=this.entry((paired?"2":"1")+"-Variable Calc",()=>this.statsResults());
    const regression=this.entry("Regression Calc",()=>this.statsResults(true));
    if(this.view==="stats"){
      this.open([type,sub("Editor",()=>this.editMenu()),results,paired?regression:null,this.entry("Statistics Calc",()=>this.statsCalc())]);
    }else{
      this.open([type,results,...paired?[regression]:[],this.entry("Data",()=>this.startGrid("stats")),...paired?[]:[null],...this.statGroups()]);
    }
  },
  editMenu(){
    this.open([this.entry("Insert Row",()=>{
      if(this.rows.length>=this.maxRows())throw Error("Data Full ERROR");
      this.rows.splice(this.cell[0],0,{x:0,y:0,w:1});
    }),this.entry("Delete All",()=>{this.rows=[];this.cell=[0,0]})],"Edit");
  },
  statsTools(){
    if(this.view==="calc"){
      this.open([this.entry("Data",()=>this.startGrid("stats")), ...this.isPair?[sub("Regression Type",()=>this.regressionType(false))]:[]],"Tools");return;
    }
    const sort=dir=>this.open(this.columnKeys().map(k=>this.entry(k==="w"?"Freq":k,()=>{
      this.rows.sort((a,b)=>dir*(a[k]-b[k]));this.cell=[0,0];
    })),"Sort");
    this.open([sub("Edit",()=>this.editMenu()),sub("Frequency",()=>this.choices("Frequency","frequency",[["On",true],["Off",false]])),
      sub("Sort",()=>this.open([sub("Ascending",()=>sort(1)),sub("Descending",()=>sort(-1))],"Sort"))],"Tools");
  },
  statsCalc(){
    this.clear();this.view="calc";
  },
  statsSelect(){
    this.open([this.entry(this.isPair?"2-Var Results":"1-Var Results",()=>this.statsResults()),
      ...this.isPair?[sub("Reg Results",()=>this.regressionType(true))]:[],
      this.isPair?sub("Statistics Calc",()=>this.regressionType(false)):this.entry("Statistics Calc",()=>this.statsCalc())],"Statistics");
  },
  regressionType(show){
    this.open(models.slice(1).map((name,i)=>this.entry(name,()=>{this.modelIndex=i+1;if(show)this.statsResults(true);else this.statsCalc()})),"Regression Type");
  },
  statsResults(reg=false){
    const data=this.compute(),keys=reg?coeff(this.modelIndex):this.isPair?two:one;
    this.sheet=keys.map(k=>[k,data[k]]);this.sheetOffset=0;this.sheetFrom=this.view;this.view="sheet";
  },
  maxRows(){return Math.floor(160/this.columnKeys().length)},
  define(f){
    this.prevDefinitionView=this.mode==="table"?"table":this.view;
    this.view="define";this.editing=false;this.fn=f;this.ed.reset(this.functions[f]);this.result=null;
  },
  acceptFunction(){
    if(!this.ed.empty){
      const tokens=this.ed.tokens(),other=this.fn==="f"?"g":"f";
      if(tokens.includes(this.fn+"(")||tokens.includes(other+"(")&&new Editor(this.functions[other]).tokens().includes(this.fn+"("))throw Error("Circular ERROR");
      // A function can be well formed even when x = 1 is outside its domain.
      try{this.value()}catch(e){if(e.message!=="Math ERROR")throw e}
    }
    this.functions[this.fn]=clone(this.ed.root);this.ed.reset();
    if(!this.cw){
      if(this.fn==="f"&&this.s.dual)this.define("g");else this.rangeEditor();
    }else{
      this.view=this.prevDefinitionView;
      if(this.view==="table")this.buildTable();
    }
  },
  tableTools(){
    this.open([this.entry("Table Range",()=>this.rangeEditor()),sub("Define f(x)/g(x)",()=>this.open([
      this.entry("Define f(x)",()=>this.define("f")),this.entry("Define g(x)",()=>this.define("g"))])),
      sub("Table Type",()=>this.choices("Table Type","dual",[["f(x)",false],["f(x)/g(x)",true]])),
      sub("Edit",()=>this.open([this.entry("Insert Row",()=>{
        if(this.table.length>=this.tableLimit())throw Error("Range ERROR");
        this.table.splice(this.cell[0],0,null);
      }),this.entry("Delete All",()=>{this.table=[];this.cell=[0,0]})]))],"Tools");
  },
  rangeEditor(){this.view="range";this.rangeAt=0;this.ed.reset();this.editing=false;this.draft=[...this.range]},
  tableLimit(){return this.s.dual?30:45},
  buildTable(){
    const [a,b,d]=this.range;
    if(!d||(b-a)/d<0)throw Error("Range ERROR");
    const count=Math.floor((b-a)/d+1e-10)+1;
    if(count>this.tableLimit())throw Error("Range ERROR");
    this.table=this.functions.f.length||(this.s.dual&&this.functions.g.length)?Array.from({length:count},(_,i)=>Number((a+i*d).toPrecision(14))):[];
    if(!this.cw&&this.table.length)this.vars.x=this.table.at(-1);
    this.startGrid("table");
  },
  tableValue(i,k){
    const x=this.table[i];if(x==null)return "";
    if(k===0)return x;
    const f=k===1?"f":"g";if(!this.functions[f].length)return "";
    try{return this.call(f,x)}catch{return "ERROR"}
  },
  rangeKey(op){
    const max=this.cw?4:3;
    if(op==="back"||op==="ac"&&!this.editing){if(this.cw)this.back();else this.define("f");return true}
    if(["up","down"].includes(op)){
      this.rangeAt=(this.rangeAt+(op==="up"?max-1:1))%max;this.ed.reset();this.editing=false;return true;
    }
    if(select(op)){
      if(this.editing){this.draft[this.rangeAt]=this.value();this.ed.reset();this.editing=false}
      if(this.rangeAt===max-1){
        const prev=this.range;this.range=[...this.draft];
        try{this.buildTable()}catch(e){this.range=prev;this.rangeAt=0;throw e}
      }else this.rangeAt++;
      return true;
    }
    if(this.rangeAt===3)return true;
    return this.beginEditing(op);
  },
  beginEditing(op){
    if(["opt","tools","variables","function","catalog","format"].includes(op))return false;
    if(op==="ac"){this.ed.reset();this.editing=false;return true}
    if(!this.editing){this.ed.reset();this.editing=true}
    this.input(op);return true;
  },
  gridKey(op){
    const table=this.view==="table",[i,j]=this.cell;
    const cols=table?this.s.dual?3:2:this.columnKeys().length;
    const limit=table?this.tableLimit():this.maxRows();
    const length=table?this.table.length:this.rows.length;
    const n=Math.min(limit,length+1);
    if(op==="ac"&&!this.editing&&!table&&this.cw)return true;
    if(op==="back"||op==="ac"&&!this.editing){
      if(this.editing){this.ed.reset();this.editing=false;return true}
      if(table){if(!this.cw)this.define("f");else if(op==="back")this.home();else this.cell=[0,0]}
      else if(this.cw)this.statsSelect();else this.statsCalc();
      return true;
    }
    if(!this.editing){
      if(["up","down","page-down","page-up"].includes(op)){this.cell[0]=move(i,op,n);return true}
      if(["left","right"].includes(op)){this.cell[1]=(j+(op==="right"?1:cols-1))%cols;return true}
      if(op==="del"){
        (table?this.table:this.rows).splice(i,1);this.cell[0]=Math.max(0,Math.min(i,length-1));return true;
      }
      if(table&&j!==0&&!["tools","function","opt"].includes(op))return true;
      if(table&&(op==="+"||op==="−"||!this.cw&&op==="exe")&&i>0&&this.table[i-1]!=null){
        this.table[i]=checked(this.table[i-1]+(op==="−"?-1:1)*this.range[2]);
        if(!this.cw)this.vars.x=this.table[i];
        this.cell[0]=Math.min(i+1,limit-1);return true;
      }
    }
    if(select(op)){
      if(!this.editing){
        if(!table&&this.cw)this.statsSelect();
        else if(i<length)this.cell[0]=Math.min(i+1,n-1);
        return true;
      }
      const x=this.value();
      if(table){this.table[i]=x;if(!this.cw)this.vars.x=x}
      else {
        const k=this.columnKeys()[j];
        if(Math.abs(x)>=1e50||k==="w"&&(!Number.isInteger(x)||x<=0||x>=1e10))domain();
        this.rows[i]??={x:0,y:0,w:1};this.rows[i][k]=x;
      }
      this.ed.reset();this.editing=false;this.cell[0]=Math.min(i+1,limit-1);return true;
    }
    return this.beginEditing(op);
  },
  boxMenu(){
    this.box=null;this.attempt=null;
    this.open(["Dice Roll","Coin Toss"].map((name,i)=>this.entry(name,()=>{
      this.box=this.boxState[i]??={coin:!!i,count:1,attempts:5,seed:0};this.boxAt=0;this.view="box";
    })),"Math Box",{cancel:()=>this.home()});
  },
  attemptKey(op){
    const a=this.attempt;
    if(op==="ac"||op==="back"){
      if(a.typing){this.ed.reset();a.typing=false}
      else {this.attempt=null;this.view="box"}
    }else if(op==="up"||op==="down"){
      if(!a.typing)a.confirm=!a.confirm;
    }else if(select(op)){
      if(a.confirm){
        this.box.attempts=a.value;this.attempt=null;this.ed.reset();this.view="box";this.boxAt=2;
      }else{
        const n=a.typing?this.value():a.value;
        if(!Number.isInteger(n)||n<1||n>250)throw Error("Range ERROR");
        a.value=n;a.confirm=true;a.typing=false;this.ed.reset();
      }
    }else if(!a.confirm&&!["function","catalog","variables","tools","format","page-up","page-down"].includes(op)){
      if(!a.typing){this.ed.reset(["left","right","del"].includes(op)?[...String(a.value)]:[]);a.typing=true}
      this.input(op);
    }
    return true;
  },
  boxKey(op){
    if(!this.box){this.boxMenu();return true}
    if(op==="back"||op==="ac"){this.boxMenu();return true}
    if(op==="up"||op==="down"){this.boxAt=(this.boxAt+(op==="up"?3:1))%4;return true}
    if(this.boxAt===1&&(select(op)||op==="right"||/^\d$/.test(op))){
      this.view="attempt";this.ed.reset();
      this.attempt={value:this.box.attempts,typing:false,confirm:false};
      if(/^\d$/.test(op))this.attemptKey(op);
      return true;
    }
    if(select(op)||op==="right"){
      if(this.boxAt===3){this.simulate();this.simMenu();return true}
      const count=this.boxAt===0,key=count?"count":"seed";
      const arr=count?["1","2","3"]:["Off","#1","#2","#3"];
      this.open(arr.map((name,i)=>[name,this.close(()=>{this.box[key]=i+Number(count);this.boxAt++}),this.box[key]===i+Number(count)?"yes":"no"]));
    }
    return true;
  },
  simulate(){
    const {coin,count,attempts,seed}=this.box;
    let state=seed*1009+count*17+Number(coin);
    const random=()=>seed?(state=(state*48271)%2147483647)/2147483647:this.random();
    this.trials=Array.from({length:attempts},()=>Array.from({length:count},()=>coin?Number(random()<.5):1+Math.floor(random()*6)));
  },
  simMenu(){
    const {coin,count}=this.box;
    const relative=coin||count!==2?this.entry("Relative Freq",()=>this.simResults("sum")):
      sub("Relative Freq",()=>this.open([this.entry("Sum",()=>this.simResults("sum")),this.entry("Difference",()=>this.simResults("diff"))]));
    this.open([this.entry("List",()=>this.simResults("list")),relative],"Result Type",{heading:true,cancel:()=>{this.view="box"}});
  },
  simResults(type){
    const {coin,count,attempts}=this.box;
    this.startGrid("simulation");this.relative=type!=="list";if(this.relative)this.cell[1]=2;
    const sum=row=>row.reduce((a,b)=>a+b,0),diff=row=>Math.abs(row[0]-row[1]);
    if(type==="list"){
      this.headings=[..."ABC".slice(0,count),...coin?["Heads"]:count===2?["Sum","Diff"]:count===3?["Sum"]:[]];
      this.outcomes=this.trials.map(row=>[...row.map(x=>coin?x?"H":"T":x),...coin||count>1?[sum(row)]:[],...!coin&&count===2?[diff(row)]:[]]);
    }else{
      this.headings=[coin?"Heads":type==="diff"?"Diff":"Sum","Freq","Rel Fr"];
      const min=type==="diff"||coin?0:count,max=coin?count:type==="diff"?5:count*6;
      this.outcomes=Array.from({length:max-min+1},(_,i)=>{
        const x=i+min,n=this.trials.filter(row=>(type==="diff"?diff(row):sum(row))===x).length;
        return [x,n,n/attempts];
      });
    }
  },
  appPress(op){
    if(this.view==="contrast"){
      if(op==="left"||op==="right")this.s.contrast=Math.max(-5,Math.min(5,this.s.contrast+(op==="left"?-1:1)));
      if(["back","ac","ok","exe"].includes(op))this.view=this.prevView;
      return true;
    }
    if(this.view==="sheet"){
      if(["back","ac","exe","ok"].includes(op)){this.view=this.sheetFrom;return true}
      const rows=this.s.font?8:6;
      this.sheetOffset=move(this.sheetOffset,this.cw?op:op==="down"?"page-down":op==="up"?"page-up":op,this.cw?Math.max(1,this.sheet.length-rows+1):Math.ceil(this.sheet.length/rows)*rows-rows+1,rows);
      return true;
    }
    if(this.view==="range")return this.rangeKey(op);
    if(this.view==="box")return this.boxKey(op);
    if(this.view==="attempt")return this.attemptKey(op);
    if(this.view==="simulation"){
      if(op==="back"||op==="ac"){this.view="box";this.simMenu()}
      else if(op==="variables"&&this.relative)return false;
      else if(op==="left"||op==="right"){if(!this.relative)this.cell[1]=move(this.cell[1],op==="left"?"up":"down",this.headings.length)}
      else this.cell[0]=move(this.cell[0],op,this.outcomes.length);
      return true;
    }
    return this.gridKey(op);
  }
};
export {axes,vars};
