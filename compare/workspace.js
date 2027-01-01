/* Presentation layer only. Same-origin DOM mirrors preserve the calculators' own maths. */
(()=>{
"use strict";
const panels=document.getElementById("panels"),toggle=document.getElementById("workspaceToggle"),header=document.querySelector("header");
if(!panels||!toggle)return;
let preference=null,view=location.hash.slice(1)||"both";
const data={};
let dualStage="";
const clamp=(x,lo,hi)=>Math.min(Math.max(x,lo),Math.max(lo,hi));
function resetLayout(item){
 item.host.style.removeProperty("--wc-device-width");
 item.splitter.setAttribute("aria-valuenow",String(view==="both"?48:42));
 for(const el of [item.frame,item.panel,item.sequence]){
   for(const prop of ["left","top","width","height"])if(el!==item.frame||!["width","height"].includes(prop))el.style.removeProperty(prop);
 }
 item.keyScale=1;
 fitKeys(item);
}
function fitKeys(item){
 const w=item.history.clientWidth,h=item.history.clientHeight;
 if(!w||!h)return;
 const size=clamp(Math.min(w/7,h/3.7)*item.keyScale,16,112);
 item.sequence.style.setProperty("--wc-key-font",Math.round(size)+"px");
}
function updateMode(){
 const on=view!=="both";
 dualStage="";
 panels.classList.toggle("wc-workspace",on);toggle.setAttribute("aria-pressed",String(on));
 for(const item of Object.values(data)){
   resetLayout(item);
   item.roundStage="";showRounding(item);
   if(view===item.kind||view==="both")requestAnimationFrame(()=>item.frame.contentDocument?.getElementById(item.kind==="scientific"?"fitHeight":"menuFitHeight")?.click());
 }
 resize();
}
function resize(){
 panels.style.setProperty("--wc-header-height",header.offsetHeight+"px");
 for(const item of Object.values(data)){item.frame.contentWindow?.dispatchEvent(new Event("resize"));fitText(item);fitPhysicalLesson(item);requestAnimationFrame(()=>requestAnimationFrame(()=>fitPhysicalLesson(item)));fitKeys(item)}
}
toggle.addEventListener("click",()=>{preference=!panels.classList.contains("wc-workspace");updateMode()});
panels.addEventListener("wc-view-change",e=>{view=e.detail;updateMode()});
window.addEventListener("resize",resize);
new ResizeObserver(resize).observe(header);
function cloneInto(source,target){
 if(!source){target.replaceChildren();return}
 const clone=source.cloneNode(true);
 clone.querySelectorAll("[id]").forEach(n=>n.removeAttribute("id"));
 clone.querySelectorAll("script,style,.template-insertion-caret").forEach(n=>n.remove());
 // The projected control activates the same live button as the physical LCD.
 const original=source.querySelectorAll("button.wc-choice");
 clone.querySelectorAll("button.wc-choice").forEach((n,i)=>{
   n.addEventListener("click",()=>{
     const key=original[i];if(!key?.isConnected||key.disabled)return;
     key.ownerDocument.defaultView.focus();key.click();
   });
 });
 target.replaceChildren(...clone.childNodes);
}
function fitText(item){
 if(!item.live.clientHeight||!item.live.clientWidth)return;
 if(!item.menu.hidden){
   for(const el of item.menu.querySelectorAll(".wc-choice,.wc-line,.wc-field,.wc-caption")){
     el.style.removeProperty("font-size");
     if(!el.clientWidth||!el.clientHeight)continue;
     const factor=Math.min(el.clientWidth/Math.max(el.scrollWidth,1),el.clientHeight/Math.max(el.scrollHeight,1));
     if(factor<.998)el.style.setProperty("font-size",Math.max(6,Math.floor(parseFloat(getComputedStyle(el).fontSize)*factor*.97))+"px","important");
   }
   return;
 }
 const active=!item.roundLesson.hidden;
 const css=getComputedStyle(item.live);
 const height=item.live.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);
 const width=item.live.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
 const budget=Math.max(24,height-item.indicators.offsetHeight-10);
 const rows=[[item.expression,.44,42],[active?item.roundLesson:item.result,.46,48]];
 for(const [el,ratio,cap] of rows){
   if(el.hidden||getComputedStyle(el).display==="none")continue;
   let size=Math.max(10,Math.min(cap,budget*ratio/1.25,width*.11));
   const limit=budget*ratio;
   el.style.setProperty("font-size",size+"px","important");
   while(size>10&&(el.scrollWidth>width+1||el.scrollHeight>limit+1)){
     size*=.9;el.style.setProperty("font-size",size+"px","important");
   }
 }
}
let dp=2;
try{const saved=localStorage.getItem("wc-round-dp-v2");if(saved!==null&&/^[0-9]$/.test(saved))dp=Number(saved)}catch(_){}
const teachingStyle=document.createElement("style");
teachingStyle.textContent=`
.wc-round-controls{display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:0 9px 6px;font:13px system-ui;flex-wrap:wrap}
.wc-round-controls[hidden],.wc-round-lesson[hidden],.wc-dual-lesson[hidden]{display:none!important}
.wc-round-controls button,.wc-round-controls select{font:inherit;background:#fff;color:#31465b;border:1px solid #c4cbc6;border-radius:6px;padding:4px 8px;cursor:pointer}
.wc-round-controls button[aria-pressed=true]{background:#31465b;color:white}
.wc-round-controls button:disabled{opacity:.35;cursor:default}
.wc-live-lcd{justify-content:space-between;gap:3px;padding:clamp(5px,1.3vw,18px);overflow:hidden!important;min-height:0!important}
.wc-live-expression,.wc-live-result{flex:0 0 auto!important;overflow:visible!important;line-height:1.15!important;max-height:none!important;margin:0!important}.wc-live-expression math,.wc-live-result math,.wc-live-expression math *,.wc-live-result math *{font-size:inherit} .wc-live-expression math,.wc-live-result math{font-size:inherit!important}
.wc-round-lesson,.wc-dual-lesson{font:600 25px/1.15 ui-monospace,monospace;text-align:right;white-space:nowrap;min-height:0}
.wc-round-lesson{flex:0 0 auto!important;overflow:hidden!important;font-family:"Cambria Math",Georgia,serif;font-weight:700;line-height:1.15;white-space:nowrap;text-align:right}
 .wc-round-dp{font-size:.38em;white-space:nowrap;margin-left:.35em}
.wc-round-lesson .boundary,.wc-dual-lesson .boundary{display:inline-block;font-size:.75em;margin:0 .18em;color:#24634b}
.wc-round-lesson .approx,.wc-dual-lesson .approx{display:block;margin-top:.12em;font-size:.88em}
.wc-round-lesson .why,.wc-dual-lesson .why{display:block;font:12px/1.2 system-ui;white-space:normal}
.pane-head .wc-round-controls{padding:0;gap:5px;flex-wrap:nowrap;margin-left:auto;font:13px Arial,sans-serif}
 .panels .pane-head{height:32px}
 .panels.wc-workspace .pane-head{height:32px}
 .panels.wc-workspace .pane iframe{top:32px}
 .pane-head .wc-round-controls button,.pane-head .wc-round-controls select{padding:4px 8px;border-radius:5px;line-height:1.15;min-height:25px}
 .wc-round-lesson .discard,.wc-dual-lesson .discard{color:#66736b}
 .wc-dual-lesson{box-sizing:border-box;margin:2px auto;padding:3px 8px;background:#d8e5d8;color:#17251b;border:1px solid #a4aea7;border-radius:5px;width:96%;height:32px;overflow:hidden;font-size:18px;text-align:center;display:flex;align-items:center;justify-content:center;gap:.55em}
 .wc-dual-lesson .approx{display:inline-block;margin:0}
 @media(max-width:960px){.mode-both .pane-head h2{display:none}.mode-both .pane-head .focus-view{font-size:0}.mode-both .pane-head .focus-view::before{content:"⛶";font-size:16px}}
 @media(max-width:550px){.panels.mode-both .pane-head{height:auto;min-height:32px;flex-wrap:wrap;justify-content:center}.mode-both .pane-head .wc-round-controls{margin:0;gap:2px}.mode-both .pane-head .wc-round-controls button,.mode-both .pane-head .wc-round-controls select{padding:3px;font-size:11px}}
.wc-dual-lesson .why{font-size:10px}
`;
document.head.append(teachingStyle);
const controlsMarkup='<button type="button" data-round="exact" title="Restore the exact mathematical answer where available">Exact</button><button type="button" data-round="decimal" title="Restore normal calculator decimal precision (10 significant digits in normal mode)">Decimal</button><button type="button" data-round="truncate">Truncate</button><button type="button" data-round="round">Round</button><select aria-label="DP" title="DP">'+Array.from({length:10},(_,n)=>'<option value="'+n+'">'+n+' DP</option>').join("")+'</select>';
function decimalParts(raw){
 const m=raw.trim().replace(/−/g,"-").match(/^([+-]?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
 if(!m)return null;
 let whole=m[2],frac=m[3]||"";
 if(m[4]){const digits=whole+frac,point=whole.length+Number(m[4]);if(Math.abs(point)>110)return null;if(point<=0){whole="0";frac="0".repeat(-point)+digits}else if(point>=digits.length){whole=digits.padEnd(point,"0");frac=""}else{whole=digits.slice(0,point);frac=digits.slice(point)}}
 return {sign:m[1],whole,frac};
}
function numericParts(item){
 if(!item.menu.hidden)return null;
 const raw=item.result.textContent.trim();
 const n=item.frame.contentWindow?.wcEngine?.getNumericResult?.();
 if(typeof n==="number"&&Number.isFinite(n))return decimalParts(n.toString());
 if(item.result.querySelector("math,mfrac,msqrt")||!raw)return null;
 return decimalParts(raw);
}
function lessonValue(parts,stage,places){
   const {sign,whole,frac}=parts;
   if(stage==="truncate"){
     const kept=frac.padEnd(places+1,"0").slice(0,places+1);
     return {value:sign+whole+"."+kept+"…",note:""};
   }
   const kept=frac.padEnd(places,"0").slice(0,places),discard=frac.slice(places);
   const units=BigInt(whole+kept)+(Number(discard[0]||0)>=5?1n:0n);
   const str=units.toString().padStart(places+1,"0");
   const rounded=(sign==="-"&&units!==0n?"-":"")+(places?str.slice(0,-places)+"."+str.slice(-places):str);
   return {value:(/[1-9]/.test(discard)?"≈ ":"")+rounded,note:"("+places+"dp)"};
 }
 function renderLesson(lesson,parts,stage){
   const {value,note}=lessonValue(parts,stage,dp);
   const doc=lesson.ownerDocument;
   const number=doc.createElement("span");number.textContent=value;
   lesson.replaceChildren(number);
   if(note){const label=doc.createElement("span");label.className="wc-round-dp";label.textContent=note;lesson.append(label);}
 }
 function fitPhysicalLesson(item){
   const el=item.physicalLesson,root=el?.parentElement,result=item.physicalResult;
   if(!el||el.hidden||!root||!result?.isConnected||!root.clientWidth)return;
   const rr=root.getBoundingClientRect(),br=result.getBoundingClientRect();
   const sx=rr.width/Math.max(1,root.offsetWidth)||1,sy=rr.height/Math.max(1,root.offsetHeight)||1;
   const css=root.ownerDocument.defaultView.getComputedStyle(result);
   el.style.left=((br.left-rr.left)/sx-root.clientLeft)+"px";
   el.style.top=((br.top-rr.top)/sy-root.clientTop)+"px";
   el.style.width=(br.width/sx)+"px";
   el.style.height=(br.height/sy)+"px";
   el.style.padding=css.padding;
   el.style.fontFamily=css.fontFamily;el.style.fontWeight=css.fontWeight;
   el.style.fontStyle=css.fontStyle;el.style.letterSpacing=css.letterSpacing;
   el.style.lineHeight=css.lineHeight;el.style.color=css.color;
   let size=parseFloat(css.fontSize)||32;
   el.style.fontSize=size+"px";
   while(size>1&&el.scrollWidth>el.clientWidth+1){size--;el.style.fontSize=size+"px";}
 }
 function updatePhysicalLesson(item,parts,stage){
   const doc=item.frame.contentDocument;if(!doc)return;
   const root=doc.querySelector(item.kind==="scientific"?".calculator .screen":".device .lcd");
   if(!root)return;
   const result=doc.querySelector(item.kind==="scientific"?"#result":"#display .result");
   const active=!!(parts&&stage&&result&&result.textContent.trim()&&item.menu.hidden);
   if(item.physicalResult&&(!active||item.physicalResult!==result))item.physicalResult.removeAttribute("data-wc-rounded-result");
   if(!active){if(item.physicalLesson)item.physicalLesson.hidden=true;item.physicalResult=null;return;}
   if(!doc.getElementById("wc-round-lcd-style")){
     const style=doc.createElement("style");style.id="wc-round-lcd-style";
     style.textContent=`
       .screen,.lcd{position:relative!important}
       [data-wc-rounded-result]{visibility:hidden!important;pointer-events:none!important}
       .wc-physical-lesson{position:absolute!important;z-index:8;box-sizing:border-box;display:block;text-align:right;overflow:hidden;white-space:nowrap;pointer-events:none;font-variant-numeric:lining-nums tabular-nums}
       .wc-physical-lesson[hidden]{display:none!important}
       .wc-physical-lesson .wc-round-dp{font-size:.38em;white-space:nowrap;margin-left:.35em}
     `;
     doc.head.append(style);
   }
   if(!item.physicalLesson||item.physicalLesson.ownerDocument!==doc||item.physicalLesson.parentElement!==root){
     item.physicalLesson=doc.createElement("div");item.physicalLesson.className="wc-physical-lesson";item.physicalLesson.hidden=true;root.append(item.physicalLesson);
   }
   item.physicalResult=result;result.setAttribute("data-wc-rounded-result","");
   const key=JSON.stringify([parts,stage,dp]);
   if(item.physicalKey!==key||!item.physicalLesson.hasChildNodes()){renderLesson(item.physicalLesson,parts,stage);item.physicalKey=key;}
   item.physicalLesson.hidden=false;
   fitPhysicalLesson(item);
   requestAnimationFrame(()=>requestAnimationFrame(()=>fitPhysicalLesson(item)));
 }
 function syncControls(controls,stage,available){
 controls.querySelector("select").value=String(dp);
 controls.querySelectorAll("button").forEach(b=>{b.disabled=!available;b.setAttribute("aria-pressed",String(b.dataset.round===stage))});
}
function showRounding(item){
  const parts=numericParts(item),stage=view==="both"?dualStage:item.roundStage;
  item.roundLesson.hidden=true;item.result.style.display="";
  const any=Object.values(data).some(x=>!!numericParts(x));
  syncControls(item.roundControls,stage,view==="both"?any:!!parts);
  const teaching=stage==="truncate"||stage==="round";
  if(parts&&teaching){renderLesson(item.roundLesson,parts,stage);item.result.style.display="none";item.roundLesson.hidden=false;}
  updatePhysicalLesson(item,parts,teaching?stage:"");
  if(view==="both")for(const other of Object.values(data))syncControls(other.roundControls,dualStage,any);
  fitText(item);
 }
 function applyDp(value){
 dp=Number(value);try{localStorage.setItem("wc-round-dp-v2",String(dp))}catch(_){}
 for(const item of Object.values(data))showRounding(item);
}
 function resetTeaching(item){
 item.roundStage="";updatePhysicalLesson(item,null,"");
 if(dualStage){dualStage="";for(const obj of Object.values(data))showRounding(obj);window.dispatchEvent(new Event("resize"));}
}
function refresh(item){
 const doc=item.frame.contentDocument;if(!doc)return;
 const sci=item.kind==="scientific";
 const expr=sci?doc.querySelector("#expression"):doc.querySelector("#display .expression");
 const result=sci?doc.querySelector("#result"):doc.querySelector("#display .result");
 const mode=sci?doc.querySelector("#mode"):doc.querySelector("#angle");
 const shift=sci?doc.querySelector("#shiftStatus"):doc.querySelector("#shift-state");
 const angle=mode?.textContent?.trim();item.indicators.textContent=[({D:"D · Degrees",R:"R · Radians",G:"G · Gradians"})[angle]||angle,shift?.textContent].filter(Boolean).join("   ");
 const screen=sci?doc.querySelector(".screen"):doc.querySelector("#display");
 const isMenu=sci?!!screen?.classList.contains("lcd-menu-mode"):!expr;
 const modeName=doc.querySelector(".wc-lcd")?.dataset.title||(isMenu?"Menu":"Calculate");
 item.panel.querySelector(".wc-display-mode").textContent=modeName;
 item.menu.hidden=!isMenu;item.indicators.hidden=isMenu;item.expression.hidden=isMenu;item.result.hidden=isMenu;
 if(isMenu){cloneInto(screen,item.menu);item.menu.querySelectorAll(".status,.expression,.result").forEach(n=>n.remove());item.menu.querySelectorAll(".wc-physical-lesson").forEach(n=>n.remove());}
 else{cloneInto(expr,item.expression);cloneInto(result,item.result);}
 showRounding(item);
 fitText(item);
}
function log(item,label){
 if(!label)return;
 if(["AC","Clear"].includes(label)){item.chips.replaceChildren();return;}
 const chip=document.createElement("span");chip.className="wc-key-chip";
 if(label==="□/□"){
   chip.setAttribute("aria-label","Fraction");chip.title="Fraction";
   chip.innerHTML='<svg aria-hidden="true" viewBox="0 0 42 54" style="display:block;width:.84em;height:1.04em" fill="none" stroke="currentColor" stroke-width="3"><rect x="11" y="3" width="20" height="16"/><path d="M1 27H41"/><rect x="11" y="35" width="20" height="16"/></svg>';
 }else if(label==="√"){
   chip.setAttribute("aria-label","Square root");chip.title="Square root";
   chip.innerHTML='<svg aria-hidden="true" viewBox="0 0 96 64" style="display:block;width:1.55em;height:1em;overflow:visible" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="miter" stroke-linecap="square"><path d="M4 34 L15 30 L27 58 L40 7 H91"/><rect x="49" y="18" width="28" height="27" stroke-width="1.5" stroke-dasharray="3 3"/></svg>';
 }else chip.textContent=label;
 item.chips.append(chip);
 while(item.chips.children.length>200)item.chips.firstElementChild.remove();
 fitKeys(item);
 item.history.scrollTop=item.history.scrollHeight;
}
function labelFor(item,b){
 if(item.kind==="scientific"){
   if(b.id==="angle")return "MENU";
   if(b.id==="shift")return "SHIFT";
   if(b.id==="alpha")return "ALPHA";
   if(b.dataset.nav)return ({up:"↑",down:"↓",left:"←",right:"→"})[b.dataset.nav];
   if(b.dataset.key==="frac")return "□/□";
   if(b.dataset.key==="sqrt")return "√";
   if(b.dataset.key==="=")return "=";
   return b.dataset.main||b.getAttribute("aria-label")||b.textContent.trim();
 }
 if(b.classList.contains("wc-choice"))return b.getAttribute("aria-label")||b.textContent.trim();
 const cmd=b.dataset.cmd;
 const names={log:"logₐ□",exp10:"×10ˣ",ans:"Ans",shift:"SHIFT",home:"HOME",settings:"SETTINGS",variables:"VARIABLE",function:"FUNCTION",catalog:"CATALOG",tools:"TOOLS",fraction:"□/□",sqrt:"√",square:"x²",power:"xʸ",del:"DEL",ac:"AC",exe:"EXE",format:"FORMAT",up:"↑",down:"↓",back:"↶",left:"←",right:"→","page-up":"⇈","page-down":"⇊"};
 return names[cmd]||b.textContent.trim()||b.getAttribute("aria-label");
}
function attach(item){
 item.observer?.disconnect();
 const doc=item.frame.contentDocument;if(!doc)return;
 const root=doc.querySelector(item.kind==="scientific"?".calculator .screen":".device .lcd");if(!root)return;
 const previous=item.attachedDoc;item.attachedDoc=doc;
 let pending=false;
 function queue(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;refresh(item)})}
 item.observer=new MutationObserver(records=>{if(records.some(record=>{const el=item.physicalLesson;if(!el)return true;if(el===record.target||el.contains(record.target))return false;if(record.type==="childList"&&[...record.addedNodes,...record.removedNodes].every(n=>n===el))return false;return true;}))queue();});item.observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class"]});
 if(previous===doc){refresh(item);return;}
 const inputWindow=doc.defaultView;
 inputWindow.addEventListener("click",e=>{
   const b=e.target.closest?.("button");
   if(!b||e.defaultPrevented||b.closest(".wc-focus-hidden"))return;
   if(!b.closest(item.kind==="scientific"?".calculator":".device"))return;
   resetTeaching(item);
   const label=labelFor(item,b);if(label)log(item,label);
   queue();
 },true);
 inputWindow.addEventListener("keydown",e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||["INPUT","TEXTAREA","SELECT"].includes(doc.activeElement?.tagName))return;
   const k=e.key, mapped={Enter:item.kind==="scientific"?"=":"EXE",Backspace:"DEL",Escape:"AC","*":"×","/":"÷","-":"−",ArrowLeft:"←",ArrowRight:"→",ArrowUp:"↑",ArrowDown:"↓"};
   if(k==="="&&item.kind==="menu"){resetTeaching(item);log(item,"EXE");queue();return;}
   if(mapped[k]||/^[0-9.+()^=]$/.test(k)){resetTeaching(item);log(item,mapped[k]||k);queue();}
 },true);
 // In a single workspace, drag the body of the calculator itself.
 const surface=doc.querySelector(item.kind==="scientific"?".calc-viewport":".menu-fit-viewport");
 let drag=null;
 doc.addEventListener("pointerdown",e=>{
   if(!panels.classList.contains("wc-workspace")||e.button!==0||!e.target.closest(item.kind==="scientific"?".calculator":".device")||e.target.closest("button,a,input,select,textarea,.screen,.lcd"))return;
   // An enlarged, scrollable keypad retains its normal panning behaviour.
   if(surface?.classList.contains("zoomed")||surface?.classList.contains("detail-zoom"))return;
   drag={x:e.screenX,y:e.screenY,left:item.frame.offsetLeft,top:item.frame.offsetTop};
 },true);
 doc.addEventListener("pointermove",e=>{
   if(!drag)return;
   const dx=e.screenX-drag.x,dy=e.screenY-drag.y;
   if(Math.hypot(dx,dy)<6&&!drag.started)return;
   if(!drag.started){drag.started=true;try{surface.setPointerCapture(e.pointerId)}catch(_){}}
   item.frame.style.left=clamp(drag.left+dx,0,item.host.clientWidth-80)+"px";
   item.frame.style.top=clamp(drag.top+dy,26,item.host.clientHeight-80)+"px";
   e.preventDefault();
 },true);
 for(const name of ["pointerup","pointercancel","lostpointercapture"])doc.addEventListener(name,()=>{drag=null},true);
 refresh(item);
}
function split(item){
 const {host,splitter,frame,panel,sequence}=item;
 let dragging=false;
 function change(percent){
   const value=clamp(percent,23,76);
   host.style.setProperty("--wc-device-width",value+"%");
   splitter.setAttribute("aria-valuenow",String(Math.round(value)));
   // Re-dock floating panels to the new divider, retaining their independent heights.
   frame.style.left="";frame.style.top="";
   for(const el of [panel,sequence]){el.style.removeProperty("left");el.style.removeProperty("width");}
   frame.contentWindow?.dispatchEvent(new Event("resize"));fitText(item);fitKeys(item);
 }
 splitter.addEventListener("pointerdown",e=>{
   if(e.button!==0)return;dragging=true;splitter.setPointerCapture(e.pointerId);
   splitter.classList.add("wc-splitting");e.preventDefault();
 });
 splitter.addEventListener("pointermove",e=>{
   if(dragging)change((e.clientX-host.getBoundingClientRect().left)/host.clientWidth*100);
 });
 for(const event of ["pointerup","pointercancel","lostpointercapture"])splitter.addEventListener(event,()=>{dragging=false;splitter.classList.remove("wc-splitting")});
 splitter.addEventListener("keydown",e=>{
   if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
   const current=frame.getBoundingClientRect().width/host.clientWidth*100;
   change(e.key==="Home"?23:e.key==="End"?76:current+(e.key==="ArrowRight"?3:-3));e.preventDefault();
 });
}
function movable(handle,element,host){
 let drag=null;
 handle.addEventListener("pointerdown",e=>{
   if(e.button!==0||e.target.closest("button")&&e.target!==handle)return;
   const a=element.getBoundingClientRect(),b=host.getBoundingClientRect();
   drag={x:e.clientX,y:e.clientY,left:a.left-b.left,top:a.top-b.top};handle.setPointerCapture(e.pointerId);e.preventDefault();
 });
 handle.addEventListener("pointermove",e=>{
   if(!drag)return;
   element.style.left=clamp(drag.left+e.clientX-drag.x,0,host.clientWidth-50)+"px";
   element.style.top=clamp(drag.top+e.clientY-drag.y,26,host.clientHeight-65)+"px";
 });
 for(const event of ["pointerup","pointercancel","lostpointercapture"])handle.addEventListener(event,()=>drag=null);
 handle.addEventListener("keydown",e=>{
   const d={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];if(!d)return;
   const a=element.getBoundingClientRect(),b=host.getBoundingClientRect();
   element.style.left=clamp(a.left-b.left+d[0],0,host.clientWidth-50)+"px";
   element.style.top=clamp(a.top-b.top+d[1],26,host.clientHeight-65)+"px";e.preventDefault();
 });
}
for(const kind of ["scientific","menu"]){
 const frame=document.getElementById(kind),host=document.getElementById(kind+"-pane"),head=host.querySelector(".pane-head");
 const reset=document.createElement("button");reset.className="wc-dock-reset";reset.textContent="Reset layout";
 head.insertBefore(reset,head.lastElementChild);
 const panel=document.createElement("aside");panel.className="wc-lcd-panel";panel.setAttribute("aria-label","Calculator display");
 panel.innerHTML='<div class="wc-lcd-head" tabindex="0" aria-label="Drag to move display or use arrow keys"><span class="wc-display-mode">Calculate</span></div><div class="wc-live-lcd"><div class="wc-live-indicators"></div><div class="wc-live-expression"></div><div class="wc-live-result"></div><div class="wc-live-menu" hidden></div></div>';
 const sequence=document.createElement("aside");sequence.className="wc-sequence-panel";sequence.setAttribute("aria-label","Key sequence");
 sequence.innerHTML='<div class="wc-lcd-head" tabindex="0" aria-label="Drag to move key sequence or use arrow keys"><span>⠿ Key sequence</span><div class="wc-sequence-size"><button type="button" data-key-size="smaller" aria-label="Smaller keys">−</button><button type="button" data-key-size="larger" aria-label="Larger keys">+</button><button type="button" class="wc-clear-sequence">Clear</button></div></div><div class="wc-key-history"><div class="wc-key-chips" aria-live="polite"></div></div>';
 const splitter=document.createElement("div");splitter.className="wc-splitter";splitter.tabIndex=0;splitter.setAttribute("role","separator");splitter.setAttribute("aria-orientation","vertical");splitter.setAttribute("aria-label","Resize calculator and display areas");splitter.setAttribute("aria-valuemin","23");splitter.setAttribute("aria-valuemax","76");splitter.setAttribute("aria-valuenow","42");splitter.title="Drag left or right to change emphasis";
 const roundControls=document.createElement("div");roundControls.className="wc-round-controls";
 roundControls.innerHTML=controlsMarkup;
 const roundLesson=document.createElement("div");roundLesson.className="wc-round-lesson";roundLesson.hidden=true;
 panel.querySelector(".wc-live-lcd").append(roundLesson);head.insertBefore(roundControls,head.lastElementChild);

 host.append(panel,sequence,splitter);
 const item=data[kind]={kind,frame,host,panel,sequence,splitter,keyScale:1,live:panel.querySelector(".wc-live-lcd"),expression:panel.querySelector(".wc-live-expression"),result:panel.querySelector(".wc-live-result"),menu:panel.querySelector(".wc-live-menu"),indicators:panel.querySelector(".wc-live-indicators"),chips:sequence.querySelector(".wc-key-chips"),history:sequence.querySelector(".wc-key-history")};
 item.roundControls=roundControls;item.roundLesson=roundLesson;item.roundStage="";
 roundControls.querySelector("select").addEventListener("change",e=>applyDp(e.target.value));
 roundControls.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
   const stage=b.dataset.round,format=stage==="exact"||stage==="decimal";
   const targets=view==="both"?Object.values(data):[item];
   if(view==="both")dualStage=stage;
   else item.roundStage=stage;
   for(const obj of targets){
     if(format){
       updatePhysicalLesson(obj,null,"");
       obj.frame.contentWindow?.wcSetAnswerFormat?.(stage);
       refresh(obj);
     }else showRounding(obj);
   }
   window.dispatchEvent(new Event("resize"));
  }));
 movable(panel.querySelector(".wc-lcd-head"),panel,host);movable(sequence.querySelector(".wc-lcd-head"),sequence,host);split(item);
 reset.addEventListener("click",()=>{resetLayout(item);resize()});
 sequence.querySelector(".wc-clear-sequence").addEventListener("click",()=>panels.dispatchEvent(new CustomEvent("wc-clear-request",{detail:kind})));
 panels.addEventListener("wc-clear-history",e=>{if(e.detail===kind){item.chips.replaceChildren();refresh(item);}});
 sequence.querySelectorAll("[data-key-size]").forEach(b=>b.addEventListener("click",()=>{item.keyScale=clamp(item.keyScale*(b.dataset.keySize==="larger"?1.2:1/1.2),.35,3);fitKeys(item)}));
 new ResizeObserver(()=>fitText(item)).observe(panel);
 new ResizeObserver(()=>fitKeys(item)).observe(sequence);
 frame.addEventListener("load",()=>attach(item));
 if(frame.contentDocument?.readyState==="complete")attach(item);
}
updateMode();
})();
