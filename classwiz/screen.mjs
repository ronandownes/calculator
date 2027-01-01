import {Device,letters} from "./device.mjs";
import {math,panel} from "./lcd.mjs";
import {textNode} from "./format.mjs";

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
  const plain=!d.notice&&!d.prompt&&!d.menu&&!d.error&&["calc","define"].includes(d.view);
  const oldFocus=document.activeElement?.closest(".wc-panel")===panelNode;
  screen.dataset.view=d.view;
  screen.classList.toggle("wc-list-mode",!plain);
  screen.style.filter=d.s.contrast?"contrast("+(100+d.s.contrast*6)+"%)":"";
  if(!cw){
    screen.classList.toggle("lcd-menu-mode",!plain);
    $("alpha").classList.toggle("active",d.alpha);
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
    d.pending.length?"Disp":"",d.history.length&&d.view==="calc"?"▲":"",d.replay!==null?"▼":""].filter(Boolean).join(" ");
  if(plain){
    panelNode.remove();
    if(cw&&!display.querySelector(".expression"))display.innerHTML='<div class="expression"></div><div class="result"></div>';
    const expr=display.querySelector(".expression"),result=display.querySelector(".result");
    const prefix=d.view==="define"?textNode(d.fn+"(x)="):"";
    const store=d.result?.store?textNode("→"+d.result.store):"";
    expr.innerHTML=math(prefix+d.ed.html(!d.result,d.s.comma)+store);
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
    else if(info.cell){d.cell=info.cell.split("-").map(Number);d.editing=false;d.ed.reset()}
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
  if(op&&d.view==="calc"&&!d.menu){ev.preventDefault();press(op,true)}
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
    if(!d.calculating||d.shift||d.alpha)return false;
    press(op,true);return true;
  }
};
window.wcSetAnswerFormat=f=>{if(!d.menu&&d.view==="calc"){d.setFormat(f);draw()}};
if(!params.has("compare")&&params.get("example")==="7-factorial"&&!cw)for(const k of ["7","shift","inversepower","="])d.press(k);
if(cw&&!params.has("compare"))d.home();
draw();
