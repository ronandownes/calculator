import {test} from "node:test";
import assert from "node:assert/strict";
import {Device} from "../classwiz/device.mjs";
import {panel} from "../classwiz/lcd.mjs";
import {compute,predict} from "../classwiz/statistics.mjs";
import {decimal,primeFactors,sexagesimal,ratio} from "../classwiz/math.mjs";
function tap(d,seq){
  for(const key of seq.split(" ").filter(Boolean)){
    d.press(key);panel(d);d.output;d.ed.html();
  }
  return d;
}
const ex=(seq="")=>tap(new Device("EX"),seq),cw=(seq="")=>tap(new Device("CW"),seq);
function near(x,y){assert.ok(Math.abs(x-y)<1e-10*Math.max(1,Math.abs(y)),x+" ≠ "+y)}
for(const [model,run,exe] of [["EX",ex,"="],["CW",cw,"exe"]]){
  for(const [keys,expected] of [
    ["1 + 2 × 3",7],["( 1 + 2 ) × 3",9],["− 2 square",-4],["( − 2 ) square",4],
    ["2 ( 3 + 4 )",14],["6 ÷ 2 ( 1 + 2 )",1],["sin 3 0",.5],["shift sin 0 . 5",30],["cos 9 0",0],
    ["sqrt 8",Math.sqrt(8)],["shift sqrt 2 7",3],["0 . 1 + 0 . 2",.3],
    [model==="EX"?"3 ^ 2 right + 1":"3 power 2 right + 1",10],
    [model==="EX"?"2 frac 3 right + 1 frac 6":"2 fraction 3 right + 1 fraction 6",5/6],
    [model==="EX"?"shift frac 1 right 2 right 3":"shift fraction 1 right 2 right 3",5/3],
    [model==="EX"?"logbase 2 right 8":"log 2 right 8",3],
    [model==="EX"?"7 shift inversepower":"7 catalog down ok down ok",5040],
    [model==="EX"?"6 shift ÷ 2":"6 catalog down ok down down down ok 2",15],
    [model==="EX"?"6 shift × 2":"6 catalog down ok down down ok 2",30],
    [model==="EX"?"shift tenexp ÷ 2":"shift 7 ÷ 2",Math.PI/2],
    [model==="EX"?"3 dms 3 0 dms":"3 shift + 3 0 shift +",3.5],
    ["5 "+exe+" + 3",8],["4 "+exe+" left + 2",6],["2 + 3 "+exe+" right 1",15],
  ])test(model+" "+keys,()=>{const d=run(keys+" "+exe);assert.equal(d.error,null);near(d.result?.value,expected)});
  for(const [keys,msg] of [["1 ÷ 0","Math"],["tan 9 0","Math"],["sqrt − 1","Math"],["1 +","Syntax"],[". .","Syntax"],["(","Syntax"]]){
    test(model+" "+keys+" error",()=>assert.equal(run(keys+" "+exe).error,msg+" ERROR"));
  }
  test(model+" answer history",()=>{
    const d=run("1 "+exe+" 2 "+exe+" up");assert.equal(d.result.value,1);
    tap(d,"down");assert.equal(d.result.value,2);
  });
  test(model+" exact third",()=>{
    const d=run("1 ÷ 3 "+exe);assert.match(d.output,/mfrac/);d.setFormat("decimal");assert.match(d.output,/0\.3333333333/);
  });
  test(model+" surd",()=>assert.match(run("sqrt 8 "+exe).output,/2.*msqrt.*2/));
  test(model+" math to decimal",()=>assert.match(run("1 ÷ 3 shift "+exe).output,/0\.3333333333/));
  test(model+" menu never relays numeric clicks",()=>{
    const d=run(),events=[];d.onOperation=x=>events.push(x);tap(d,model==="EX"?"shift angle 2 2":"settings ok down ok down ok");
    assert.deepEqual(events,[]);assert.equal(d.s.angle,"rad");
  });
}
test("EX setup has distinct pages and numbered options",()=>{
  const d=ex("shift angle down");assert.equal(d.menu.items[d.menu.start][0],"Statistics");
  tap(d,"down");assert.equal(d.menu.items[d.menu.start][0],"MultiLine Font");tap(d,"down 1 4");assert.equal(d.s.io,3);
});
test("EX degree suffix in radian mode",()=>near(ex("shift angle 2 2 sin 3 0 opt 2 1 =").ans,.5));
test("EX OPTN hyperbolic",()=>near(ex("opt 1 2 0 =").ans,1));
test("EX prime factorisation",()=>assert.match(ex("1 2 = shift dms").output,/2²×3/));
test("EX STO, RCL and ALPHA",()=>{
  const d=ex("4 2 sto negate AC alpha negate + 1 =");assert.equal(d.ans,43);tap(d,"AC shift sto negate =");assert.equal(d.ans,42);
});
test("EX independent memory",()=>assert.equal(ex("5 mplus AC 3 shift mplus AC alpha mplus =").ans,2));
test("EX multi statement",()=>{
  const d=ex("3 + 4 alpha cube ans × 2 =");assert.equal(d.ans,7);tap(d,"=");assert.equal(d.ans,14);
});
test("EX syntax error recovery",()=>assert.equal(ex("1 + = left 2 =").ans,3));
test("EX data editor with separate result pages",()=>{
  const d=ex("angle 2 1 1 = 2 = 3 = opt 3");assert.equal(d.view,"sheet");near(d.sheet[0][1],2);
  tap(d,"down");assert.equal(d.sheetOffset,6);assert.equal(d.sheet[9][1],1);tap(d,"AC AC opt down 2 1 =");near(d.ans,2);
});
test("EX Table f, g, start, end, step",()=>{
  const d=ex("angle 3 alpha ) square = = = = =");assert.equal(d.view,"table");near(d.tableValue(3,1),16);assert.equal(d.tableValue(3,2),"");
  tap(d,"AC");assert.equal(d.view,"define");assert.equal(d.fn,"f");
});
test("EX reset cancelled",()=>assert.equal(ex("7 sto dms shift 9 3 AC").vars.B,7));
test("EX reset confirmed",()=>assert.equal(ex("7 sto dms shift 9 3 = AC").vars.B,0));
test("EX shift AC off then ON",()=>{const d=ex("shift AC 1");assert.equal(d.view,"off");tap(d,"on");assert.equal(d.view,"calc")});
test("EX powers, polar conversion",()=>{
  near(ex("3 shift ^ 2 7 =").ans,3);near(ex("shift log 3 =").ans,1000);
  const d=ex("shift + 3 shift ) 4 =");near(d.vars.x,5);near(d.vars.y,53.13010235415598);
});
test("CW root icons and scrolling",()=>{
  const d=cw("home right right right");assert.equal(d.homeIndex,3);tap(d,"ok");assert.equal(d.menu.items[0][0],"Dice Roll");
});
test("CW FORMAT choices depend on the result",()=>{
  const d=cw("1 ÷ 3 exe format");assert.equal(d.menu.items.length,6);tap(d,"up");assert.equal(d.menu.start,2);tap(d,"down down ok");assert.match(d.output,/3333333333/);
  tap(d,"ac 1 2 exe format down down ok");assert.match(d.output,/2²×3/);
});
test("CW OK evaluates",()=>assert.equal(cw("2 + 1 ok").ans,3));
test("CW Back to error",()=>assert.equal(cw("2 + exe ok 4 exe").ans,6));
test("CW variable store/recall",()=>assert.equal(cw("4 2 exe variables ok ok ac shift 4 + 1 exe").ans,43));
test("CW undo",()=>assert.equal(cw("4 2 tools ok exe").ans,4));
test("CW function and evaluation",()=>assert.equal(cw("function down down ok x square exe function ok 6 exe").ans,36));
test("CW table and range",()=>{
  const d=cw("home right right ok function down down ok x square exe tools ok 2 exe 1 0 exe 2 exe exe");
  assert.deepEqual(d.table,[2,4,6,8,10]);near(d.tableValue(4,1),100);
});
test("CW table rejects zero step",()=>assert.equal(cw("home right right ok tools ok exe exe 0 exe exe").error,"Range ERROR"));
test("CW one-variable results",()=>{
  const d=cw("home right ok ok 1 exe 2 exe 3 exe ac exe ok");assert.equal(d.view,"sheet");near(d.sheet[3][1],2/3);
});
test("CW frequency",()=>{
  const d=cw("home right ok ok tools down ok ok 1 exe 3 exe up up right 3 exe");
  near(d.stat("x̄"),1.5);assert.equal(d.stat("n"),4);
});
test("CW 2-variable regression",()=>{
  const d=cw("home right ok down ok 1 exe 2 exe 3 exe up up up right 3 exe 5 exe 7 exe exe down ok ok");
  assert.equal(d.view,"sheet");near(d.sheet[0][1],1);near(d.sheet[1][1],2);near(d.sheet[2][1],1);
});
test("CW math box and relative frequency",()=>{
  const d=cw("home down ok ok up ok down ok");assert.equal(d.outcomes.length,6);near(d.outcomes.reduce((a,r)=>a+r[2],0),1);
});
test("CW repeatable three-coin trials",()=>{
  const d=cw("home down ok down ok ok down down ok 1 0 0 exe ok ok down ok ok ok");
  assert.equal(d.outcomes.length,100);const copy=d.trials;d.simulate();assert.deepEqual(d.trials,copy);
});
test("numeric conventions",()=>{
  const s=cw().s;assert.equal(decimal(.001,s),"1×10⁻³");s.norm=2;assert.equal(decimal(.001,s),"0.001");
  assert.equal(sexagesimal(3.5),"3°30′0″");assert.equal(primeFactors(72),"2³×3²");assert.deepEqual(ratio(5/9),[5,9]);
});
for(const [i,f] of [null,x=>2+3*x,x=>2+3*x+4*x*x,x=>2+3*Math.log(x),x=>2*Math.exp(3*x),x=>2*3**x,x=>2*x**3,x=>2+3/x].entries()){
  if(i)test("Regression model "+i,()=>{
    const data=compute([1,2,3,4,5].map(x=>({x,y:f(x),w:2})),true,i);
    near(data.a,2);near(data.b,3);near(predict(data,i,"ŷ",2.5),f(2.5));near(predict(data,i,"x̂",f(2.5)),2.5);
  });
}
test("EX undo and redo with ALPHA DEL",()=>{
  const d=ex("4 2 alpha DEL");assert.deepEqual(d.ed.tokens(),["4"]);tap(d,"alpha DEL =");assert.equal(d.ans,42);
});
test("EX S⇔D restores an exact root in MathI/DecimalO",()=>{
  const d=ex("shift angle 1 2 sqrt 2 =");assert.match(d.output,/1.414213562/);
  tap(d,"sd");assert.match(d.output,/msqrt/);tap(d,"sd");assert.match(d.output,/1.414213562/);
});
test("EX LineI/LineO distinguishes division from a fraction and a decimal input",()=>{
  const d=ex("shift angle 1 3 1 ÷ 3 =");assert.match(d.output,/0.33333/);
  tap(d,"sd");assert.match(d.output,/1⌟3/);tap(d,"sd");assert.match(d.output,/0.33333/);
  tap(d,"1 frac 3 =");assert.match(d.output,/1⌟3/);
  tap(d,"1 frac 3 + 0 . 5 =");assert.match(d.output,/0.83333/);
});
test("CW engineering arrows move in powers of three",()=>{
  const d=cw("1 2 3 4 exe format up up ok");assert.ok(d.engineering);assert.match(d.output,/1.234×10³/);
  tap(d,"right");assert.match(d.output,/1234×10⁰/);tap(d,"left left");assert.match(d.output,/0.001234×10⁶/);
  tap(d,"back");assert.ok(!d.engineering);assert.match(d.output,/0.001234×10⁶/);
});
test("CW QR represents the current calculation and Back returns to it",()=>{
  const d=cw("9 exe 1 ÷ 3 exe shift x");assert.ok(d.qr);assert.match(panel(d),/<svg/);
  assert.match(d.qr.pages[0],/^1÷3 = 0\.3333333333/);
  tap(d,"back");assert.equal(d.qr,null);assert.equal(d.ans,1/3);
});
test("CW QR version 3 splits long data and cycles through the pages",()=>{
  const d=cw("home right ok ok");d.s.qr=3;
  tap(d,"1 2 3 4 5 6 7 8 exe ".repeat(9)+"shift x");assert.ok(d.qr.pages.length>1);
  tap(d,"left");assert.equal(d.qr.at,d.qr.pages.length-1);
  tap(d,"right back");assert.equal(d.qr,null);assert.equal(d.rows.length,9);
});
test("CW catalog operation starts editing a statistics cell",()=>{
  const d=cw("home right ok ok catalog down down ok ok − 2 exe");
  assert.equal(d.rows[0].x,2);
});
test("CW shows decimal inputs as exact fractions in MathI/MathO",()=>{
  const d=cw("0 . 1 + 0 . 2 exe");assert.match(d.output,/mfrac.*>3<.*>10</);
});
for(const [model,run,exe] of [["EX",ex,"="],["CW",cw,"exe"]]){
  test(model+" two distinct square roots",()=>{
    assert.match(run("sqrt 2 right + sqrt 3 "+exe).output,/msqrt.*>3<.*\+.*msqrt.*>2</);
  });
  test(model+" expansion and collection of square roots",()=>{
    const d=run("( sqrt 2 right + 2 ) × sqrt 3 "+exe);
    near(d.ans,Math.sqrt(6)+2*Math.sqrt(3));assert.match(d.output,/>6<.*\+2.*>3</);
    tap(d,"sqrt 8 right − sqrt 2 "+exe);assert.match(d.output,/msqrt.*>2</);
  });
  test(model+" rationalise denominator",()=>{
    const d=run("1 ÷ ( sqrt 3 right + sqrt 2 right ) "+exe);
    assert.match(d.output,/>3<.*−.*>2</);
  });
  test(model+" subtraction cancels decimal noise",()=>assert.equal(run("0 . 3 − 0 . 2 − 0 . 1 "+exe).ans,0));
  test(model+" a small nonzero number is retained",()=>assert.equal(run("0 . 0 0 0 0 0 1 "+exe).ans,1e-6));
}
test("Fix 2 rounds halfway values away from zero",()=>{
  const s={...cw().s,form:"fix",fix:2};
  assert.equal(decimal(2.675,s),"2.68");assert.equal(decimal(-1.005,s),"−1.01");
});
test("EX presents 1 before the surd",()=>assert.match(ex("sqrt 2 right + 1 =").output,/>1<.*\+.*msqrt.*>2</));
test("EX clears linked calculate errors without feeding back",()=>{
  const d=ex("1 ÷ 0 ="),events=[];d.onOperation=k=>events.push(k);tap(d,"AC");assert.deepEqual(events,["ac"]);
  const other=cw("1 ÷ 0 exe");other.onOperation=k=>events.push(k);other.press("ac",true);assert.equal(events.length,1);assert.equal(other.error,null);
});
test("EX SHIFT arrows jump outside the current template",()=>{
  const d=ex("4 + sqrt 1 frac 2 shift right + 3 shift right =");assert.equal(d.error,null);near(d.ans,4+Math.sqrt(3.5));
  tap(d,"AC 2 + sqrt 9 shift left 4 =");near(d.ans,14);
});
test("EX equals extends the table by the step",()=>{
  const d=ex("angle 3 alpha ) square = = = = = down down down down down =");
  assert.equal(d.table[5],6);assert.equal(d.tableValue(5,1),36);assert.equal(d.vars.x,6);
});
test("EX oversized degrees result falls back to a number",()=>{
  const d=ex("1 dms × 1 tenexp 9 =");assert.match(d.output,/1000000000/);
});
test("CW trial count needs both the expression and confirmation",()=>{
  const d=cw("home down ok ok down ok 2 0 × 5 exe");assert.equal(d.view,"attempt");
  assert.equal(d.attempt.value,100);assert.equal(d.box.attempts,5);
  tap(d,"ok down ok down ok");assert.equal(d.box.attempts,100);assert.equal(d.trials.length,100);
  assert.deepEqual(d.cell,[0,2]);tap(d,"down right");assert.deepEqual(d.cell,[1,2]);
  tap(d,"ac");assert.equal(d.menu.title,"Result Type");
});
test("CW rejects 251 trials and allows correction",()=>{
  const d=cw("home down ok down ok down ok 2 5 1 exe");assert.equal(d.error,"Range ERROR");
  tap(d,"back del 0 exe ok");assert.equal(d.box.attempts,250);
});
test("CW variable commands depend on the input state",()=>{
  const d=cw("2 + variables ok");
  assert.deepEqual(d.menu.items.map(i=>i[0]),["Recall","Edit"]);
  tap(d,"down ok 3 + 4 back back");assert.equal(d.vars.A,0);assert.deepEqual(d.ed.tokens(),["2","+"]);
  tap(d,"variables ok down ok 3 + 4 exe back shift 4 exe");assert.equal(d.ans,9);
  tap(d,"variables ok");assert.deepEqual(d.menu.items.map(i=>i[0]),["Store","Recall","Edit"]);
});
test("CW variable store uses selected relative frequency",()=>{
  const d=cw("home down ok ok up ok down ok down variables ok");
  assert.deepEqual(d.menu.items.map(i=>i[0]),["Store","Edit"]);tap(d,"ok");
  assert.equal(d.vars.A,d.outcomes[1][2]);assert.equal(d.view,"simulation");
});
test("CW Back returns from Calculate to Home with an unfinished line",()=>{
  const d=cw("2 + back");assert.equal(d.view,"home");tap(d,"ac");assert.equal(d.view,"home");
});
test("CW variables can store a selected grid cell",()=>{
  const d=cw("home right ok ok 5 exe up variables ok ok");assert.equal(d.vars.A,5);
});
for(const [model,run,exe] of [["EX",ex,"="],["CW",cw,"exe"]]){
  test(model+" keeps exact roots through an Ans calculation",()=>{
    const d=run("sqrt 2 right + sqrt 3 "+exe+" × 2 "+exe);
    assert.match(d.output,/>2<.*msqrt.*>3<.*\+2.*msqrt.*>2</);
  });
  test(model+" does not relay part of a variable calculation",()=>{
    const d=run(),events=[];d.onOperation=k=>events.push(k);
    tap(d,(model==="EX"?"alpha negate":"shift 4")+" + 2 "+exe);assert.deepEqual(events,[]);
    tap(d,(model==="EX"?"AC":"ac")+" 3 + 4 "+exe);assert.deepEqual(events,["ac","3","+","4","exe"]);
  });
}
