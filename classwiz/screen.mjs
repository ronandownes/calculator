import {Device,letters} from "./device.mjs?v=4";
import {math,panel} from "./lcd.mjs?v=4";
import {textNode} from "./format.mjs?v=4";

const $=id=>document.getElementById(id);
const cw=!!document.querySelector(".device .lcd"),d=new Device(cw?"CW":"EX");
const screen=document.querySelector(cw?".device .lcd":".calculator .screen");
const display=cw?$("display"):screen;
const angle=$(cw?"angle":"mode"),status=$(cw?"shift-state":"shiftStatus");
const keyStore="wc-classwiz-"+d.model+"-1";
const params=new URLSearchParams(location.search);
try{d.restore(JSON.parse(sessionStorage.getItem(keyStore)))}catch{}
const panelNode=document.createElement("div");
panelNode.className="wc-panel";
screen.classList.add("wc-lcd");
screen.setAttribute("aria-label",cw?"CW display":"EX display");
const shift=cw?document.querySelector('button[data-cmd="shift"]'):$("shift");
if(!cw){
  for(const key of document.querySelectorAll("#keys [data-alpha]")){
    const a=letters[key.dataset.key];if(!a)continue;
    const legend=document.createElement("span");legend.className="alpha-legend";legend.ariaHidden="true";
    legend.textContent=a==="ranInt("?"RanInt":a;key.append(legend);
  }
  for(const [key,alt,action] of [["9","RESET","reset"],["AC","OFF","off"],["DEL","INS","ins"],["sd","a b/c ⇔ d/c","toggleMixed"],["+","Pol","pol"],["−","Rec","rec"]]){
    const b=document.querySelector('#keys [data-key="'+key+'"]');
    b.dataset.alt=alt;b.dataset.altkey=action;b.querySelector(".upper").textContent=alt;
  }
}
// Name the physical key first, then its modifiers. Symbols on the printed
// face (particularly the fraction and square-root templates) are often SVGs.
const spoken={frac:"Fraction",fraction:"Fraction",sqrt:"Square root",square:"Square",cube:"Cube",power:"Power","^":"Power",
  inversepower:"Reciprocal",negate:"Negative sign",dms:"Degrees, minutes, seconds",sd:"Switch exact and decimal",
  sto:"Store",eng:"Engineering notation",mplus:"Add to memory",tenexp:"Times ten to the power",exp10:"Times ten to the power",
  ans:"Previous answer",exe:"Execute","=":"Equals",opt:"Options",logbase:"Logarithm with a base",log:cw?"Logarithm with a base":"Logarithm base ten",
  ln:"Natural logarithm",abs:"Absolute value","×":"Multiply","÷":"Divide","+":"Add","−":"Subtract",DEL:"Delete",del:"Delete",
  ac:"All clear",AC:"All clear",sin:"Sine",cos:"Cosine",tan:"Tangent","(":"Open bracket",")":"Close bracket",".":"Decimal point"};
const secondary={"▣":"Mixed fraction","∛":"Cube root","∛□":"Cube root","ⁿ√□":"Nth root","x⁻¹":"Reciprocal","x!":"Factorial",
  "sin⁻¹":"Inverse sine","cos⁻¹":"Inverse cosine","tan⁻¹":"Inverse tangent","π":"Pi","%":"Percent","≈":"Decimal answer",
  "a b/c ⇔ d/c":"Switch mixed and improper fractions","FACT":"Prime factors",nPr:"Permutation",nCr:"Combination",
  Pol:"Rectangular to polar",Rec:"Polar to rectangular","°′″":"Degrees, minutes, seconds",INS:"Insert","(−)":"Negative sign"};
for(const b of document.querySelectorAll(cw?".device button[data-cmd]":"#keys button[data-key]")){
  const k=cw?b.dataset.cmd:b.dataset.key;
  const name=spoken[k]||b.getAttribute("aria-label")||k;
  const alt=cw?b.dataset.shiftLabel:b.dataset.altkey&&b.dataset.altkey!==k?b.dataset.alt:null;
  const letter=!cw&&letters[k];
  const parts=[name];
  if(alt&&alt!==letter)parts.push("Shift for "+(secondary[alt]||alt));
  if(letter)parts.push("Alpha for "+(letter==="ranInt("?"random integer":letter));
  b.setAttribute("aria-label",parts.join(". "));
}
let idle=0;
function resetTimer(){
  clearTimeout(idle);
  if(d.view!=="off")idle=setTimeout(()=>{d.press("off",true);draw()},(cw?d.s.timeout:10)*60000);
}
function fitMenus(){
  if(!panelNode.isConnected)return;
  // Measure native widths before the outer calculator is scaled for a projector.
  for(const el of panelNode.querySelectorAll(".wc-choice,.wc-line,.wc-field,.wc-caption")){
    el.style.removeProperty("font-size");
    const width=el.clientWidth, height=el.clientHeight;
    if(!width||!height)continue;
    const factor=Math.min(width/Math.max(1,el.scrollWidth),height/Math.max(1,el.scrollHeight));
    if(factor<.998)el.style.setProperty("font-size",Math.max(6,Math.floor(parseFloat(getComputedStyle(el).fontSize)*factor*.97))+"px","important");
  }
}
let nextFit=0;
function fit(){cancelAnimationFrame(nextFit);nextFit=requestAnimationFrame(fitMenus)}
new ResizeObserver(fit).observe(screen);
document.fonts.ready.then(fit);
function draw(){
  const plain=!d.qr&&!d.notice&&!d.prompt&&!d.menu&&!d.error&&["calc","define","variable"].includes(d.view);
  const oldFocus=document.activeElement?.closest(".wc-panel")===panelNode;
  screen.dataset.view=d.view;
  const title={home:"Home",calc:d.mode==="statistics"?"Statistics Calc":"Calculate",stats:"Statistics",table:"Table",
    define:"Define "+d.fn+"(x)",variable:"Edit variable",box:"Math Box",attempt:"Attempts",range:"Table Range",contrast:"Contrast",
    simulation:d.relative?"Relative Freq":"List",off:"Off",sheet:"Statistics results"};
  screen.dataset.title=d.qr?"QR Code":d.error||d.prompt?.title||(d.menu?d.menu.title||"Options":title[d.view]);
  screen.classList.toggle("wc-list-mode",!plain);
  screen.style.filter=d.s.contrast?"contrast("+(100+d.s.contrast*6)+"%)":"";
  if(!cw){
    screen.classList.toggle("lcd-menu-mode",!plain);
    $("alpha").classList.toggle("active",d.alpha);
    $("alpha").setAttribute("aria-pressed",String(d.alpha));
    for(const key of document.querySelectorAll("#keys button")){
      key.classList.toggle("shift-ready",d.shift&&!!key.dataset.altkey&&key.dataset.altkey!==key.dataset.key);
    }
  }else{
    document.body.classList.toggle("calc-mode-active",plain);
    document.body.classList.toggle("shift-active",d.shift);
    $("screen-hint").textContent=plain?"":d.menu?"menu":d.view;
  }
  shift?.classList.toggle("active",d.shift);
  shift?.setAttribute("aria-pressed",String(d.shift));
  $("calc-root-indicator").style.visibility=d.isLinear?"hidden":"";
  angle.textContent=d.s.angle[0].toUpperCase();
  status.textContent=[d.shift?"S":d.alpha?"A":"",!cw&&d.vars.M?"M":"",d.s.form==="norm"?"":d.s.form.toUpperCase(),
    d.engineering?"◀ ENG ▶":d.pending.length?"Disp":"",d.history.length&&d.view==="calc"?"▲":"",d.replay!==null?"▼":""].filter(Boolean).join(" ");
  if(plain){
    panelNode.remove();
    if(cw&&!display.querySelector(".expression"))display.innerHTML='<div class="expression"></div><div class="result"></div>';
    const expr=display.querySelector(".expression"),result=display.querySelector(".result");
    const prefix=d.view==="define"?textNode(d.fn+"(x)="):d.view==="variable"?textNode(d.varEdit.v+"="):"";
    const store=d.result?.store?textNode("→"+d.result.store):"";
    expr.innerHTML=math(prefix+d.ed.html(!d.result,false)+store);
    result.innerHTML=d.result?math(d.output):"";
    if(d.mode==="statistics"&&d.ed.empty&&!d.result)result.innerHTML=math(textNode("Statistics   "+(d.isPair?"2":"1")+"-Variable"));
  }else{
    if(cw)display.replaceChildren(panelNode);
    else{$("expression").replaceChildren();$("result").replaceChildren();screen.append(panelNode)}
    panelNode.innerHTML=panel(d);fit();
    if(oldFocus)panelNode.querySelector(".wc-selected")?.focus({preventScroll:true});
  }
  try{sessionStorage.setItem(keyStore,JSON.stringify(d.save()))}catch{}
  resetTimer();
}
function press(k,normalized=false){d.press(k,normalized);draw()}
d.onOperation=op=>document.dispatchEvent(new CustomEvent("wc-operation",{detail:op}));
document.addEventListener("click",ev=>{
  const b=ev.target.closest("button");if(!b||b.disabled)return;
  if(panelNode.contains(b)){
    const info=b.dataset;
    if(info.option!=null&&d.menu){
      d.menu.index=+info.option;
      try{d.choose(+info.option)}catch(e){if(!/ERROR/.test(e.message))throw e;d.menus=[];d.error=e.message}
    }else if(info.home!=null){d.homeIndex=+info.home;d.homePress("exe")}
    else if(info.cell){
      d.cell=info.cell.split("-").map(Number);
      if(d.view==="simulation"&&d.relative)d.cell[1]=2;
      d.editing=false;d.ed.reset();
    }
    else if(info.attempt){
      if(info.attempt==="edit")d.attempt.confirm=false;
      else {
        if(!d.attempt.confirm)d.press("ok");
        if(d.attempt?.confirm&&!d.error)d.press("ok");
      }
    }
    else if(info.field!=null){
      const index=+info.field,prop=d.view==="box"?"boxAt":"rangeAt";
      const activate=index===d[prop]||d.view==="box"||index===3;d[prop]=index;
      if(activate)d.press("ok");
    }
    else if(info.dismiss)d.press("back");
    draw();return;
  }
  const key=cw?b.dataset.cmd:b.dataset.key||b.dataset.nav||(["angle","on","shift","alpha"].includes(b.id)?b.id:null);
  if(key)press(key);
});
const keyboard={Enter:cw?"exe":"=","=":cw?"exe":"=",Escape:cw?"ac":"AC",Backspace:cw?"del":"DEL",Delete:cw?"del":"DEL",
  "*":"×","/":"÷","-":"−","^":cw?"power":"^",ArrowUp:"up",ArrowDown:"down",ArrowRight:"right",ArrowLeft:"left",
  PageUp:"page-up",PageDown:"page-down",Home:cw?"home":"menu",Insert:"ins",F2:"settings"};
document.addEventListener("keydown",ev=>{
  if(ev.ctrlKey||ev.altKey||ev.metaKey||ev.target.closest("input,textarea,select,[contenteditable=true]"))return;
  if(ev.key==="Enter"&&ev.target.matches("button:focus-visible")&&ev.target.matches(":focus-visible")&&ev.target.dataset.tabFocus)return;
  if(ev.key==="Escape"&&document.fullscreenElement)return;
  const k=keyboard[ev.key]||(/^[0-9+().,]$/.test(ev.key)?ev.key:null);
  if(k){ev.preventDefault();press(k);return}
  const op={s:"sin(",c:"cos(",t:"tan(",p:"π",r:"sqrt",l:"ln(",a:"Ans",x:"x","!":"!","%":"%" }[ev.key];
  if(op&&d.view==="calc"&&!d.menu){ev.preventDefault();d.press(op,true,false);draw()}
});
let tabbing=false;
document.addEventListener("keydown",e=>{if(e.key==="Tab")tabbing=true},true);
document.addEventListener("pointerdown",()=>{tabbing=false},true);
document.addEventListener("focusin",e=>{if(e.target.matches("button"))e.target.dataset.tabFocus=tabbing?"yes":""});
window.wcEngine={
  clear(){d.go("calculate");draw()},
  getNumericResult(){return d.view==="calc"&&!d.menu&&!d.error&&!d.result?.pair?d.result?.value??null:null},
  getAngle(){return d.s.angle},
  setAngle(angle){if(["deg","rad","grad"].includes(angle)){d.s.angle=angle;draw()}},
  receive(op){
    if(op==="ac"&&d.error&&d.view==="calc"&&d.mode==="calculate"){press(cw?"ac":"AC",true);return true}
    if(!d.calculating||d.shift||d.alpha||d.localEntry&&op!=="ac")return false;
    press(op,true);return true;
  }
};
window.wcSetAnswerFormat=f=>{if(!d.menu&&d.view==="calc"){d.setFormat(f);draw()}};
if(!params.has("compare")&&params.get("example")==="7-factorial"&&!cw)for(const k of ["7","shift","inversepower","="])d.press(k);
if(cw&&!params.has("compare"))d.home();
draw();
