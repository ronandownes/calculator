/* Presentation layer only. Same-origin DOM mirrors preserve the calculators' own maths. */
(()=>{
"use strict";
const panels=document.getElementById("panels"),toggle=document.getElementById("workspaceToggle"),header=document.querySelector("header");
if(!panels||!toggle)return;
let preference=null,view=location.hash.slice(1)||"both";
const data={};
const clamp=(x,lo,hi)=>Math.min(Math.max(x,lo),Math.max(lo,hi));
function updateMode(){
 const on=preference===null?(view!=="both"&&innerWidth>=700):preference;
 panels.classList.toggle("wc-workspace",on);toggle.setAttribute("aria-pressed",String(on));
 for(const item of Object.values(data)){item.frame.style.left="";item.frame.style.top="";item.panel.style.left="";item.panel.style.top="";item.panel.style.width="";item.panel.style.height="";}
 resize();
}
function resize(){
 panels.style.setProperty("--wc-header-height",header.offsetHeight+"px");
 for(const item of Object.values(data)){item.frame.contentWindow?.dispatchEvent(new Event("resize"));fitText(item)}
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
 clone.querySelectorAll("button,input,select,textarea").forEach(n=>{n.tabIndex=-1;n.disabled=true});
 target.replaceChildren(...clone.childNodes);
}
function fitText(item){
 for(const [el,ratio] of [[item.expression,.36],[item.result,.50]]){
   if(!el.clientWidth)continue;
   let max=Math.max(17,Math.min(200,item.live.clientHeight*ratio,item.live.clientWidth*.25));
   el.style.fontSize=Math.round(max)+"px";
   while(max>15&&el.scrollWidth>el.clientWidth+2){max*=.92;el.style.fontSize=Math.round(max)+"px";}
 }
}
function refresh(item){
 const doc=item.frame.contentDocument;if(!doc)return;
 const sci=item.kind==="scientific";
 const expr=sci?doc.querySelector("#expression"):doc.querySelector("#display .expression");
 const result=sci?doc.querySelector("#result"):doc.querySelector("#display .result");
 const mode=sci?doc.querySelector("#mode"):doc.querySelector("#angle");
 const shift=sci?doc.querySelector("#shiftStatus"):doc.querySelector("#shift-state");
 item.indicators.textContent=[mode?.textContent,shift?.textContent].filter(Boolean).join("   ");
 const screen=sci?doc.querySelector(".screen"):doc.querySelector("#display");
 const isMenu=sci?!!screen?.classList.contains("lcd-menu-mode"):!expr;
 item.menu.hidden=!isMenu;item.expression.hidden=isMenu;item.result.hidden=isMenu;
 if(isMenu){cloneInto(screen,item.menu);}
 else{cloneInto(expr,item.expression);cloneInto(result,item.result);}
 fitText(item);
}
function log(item,label){
 if(!label)return;
 if(["AC","Clear"].includes(label))item.chips.replaceChildren();
 const chip=document.createElement("span");chip.className="wc-key-chip";chip.textContent=label;item.chips.append(chip);
 while(item.chips.children.length>200)item.chips.firstElementChild.remove();
 item.history.scrollTop=item.history.scrollHeight;
}
function labelFor(item,b){
 if(item.kind==="scientific"){
   if(b.id==="shift")return "SHIFT";
   if(b.id==="alpha")return "ALPHA";
   if(b.dataset.nav)return ({up:"↑",down:"↓",left:"←",right:"→"})[b.dataset.nav];
   return b.dataset.main||b.getAttribute("aria-label")||b.textContent.trim();
 }
 const cmd=b.dataset.cmd;
 const names={shift:"SHIFT",home:"HOME",settings:"SETTINGS",variables:"VARIABLE",function:"FUNCTION",catalog:"CATALOG",tools:"TOOLS",fraction:"□/□",sqrt:"√",square:"x²",power:"xʸ",del:"DEL",ac:"AC",exe:"EXE",format:"FORMAT",up:"↑",down:"↓",back:"←",right:"→"};
 return names[cmd]||b.textContent.trim()||b.getAttribute("aria-label");
}
function attach(item){
 item.observer?.disconnect();
 const doc=item.frame.contentDocument;if(!doc)return;
 const root=doc.querySelector(item.kind==="scientific"?".calculator .screen":".device .lcd");if(!root)return;
 let pending=false;
 function queue(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;refresh(item)})}
 item.observer=new MutationObserver(queue);item.observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["class"]});
 doc.addEventListener("click",e=>{
   const b=e.target.closest?.("button");
   if(!b||e.defaultPrevented||b.closest(".wc-focus-hidden"))return;
   if(!b.closest(item.kind==="scientific"?".calculator":".device"))return;
   const label=labelFor(item,b);if(label)log(item,label);
   queue();
 });
 doc.addEventListener("keydown",e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||["INPUT","TEXTAREA","SELECT","BUTTON"].includes(doc.activeElement?.tagName))return;
   const k=e.key, mapped={Enter:item.kind==="scientific"?"=":"EXE",Backspace:"DEL",Escape:"AC","*":"×","/":"÷","-":"−",ArrowLeft:"←",ArrowRight:"→",ArrowUp:"↑",ArrowDown:"↓"};
   if(mapped[k]||/^[0-9.+()^=]$/.test(k))log(item,mapped[k]||k);
   queue();
 });
 refresh(item);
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
 const drag=document.createElement("button");drag.className="wc-device-handle";drag.textContent="⠿ Move calculator";drag.title="Drag to move calculator, or use arrow keys";
 const reset=document.createElement("button");reset.className="wc-dock-reset";reset.textContent="Reset layout";
 head.insertBefore(drag,head.lastElementChild);head.insertBefore(reset,head.lastElementChild);
 const panel=document.createElement("aside");panel.className="wc-lcd-panel";panel.setAttribute("aria-label","Live enlarged calculator display");
 panel.innerHTML='<div class="wc-lcd-head" tabindex="0" aria-label="Drag to move display or use arrow keys"><span>⠿ Live display</span><button type="button" class="wc-clear-sequence">Clear keys</button></div><div class="wc-live-lcd"><div class="wc-live-indicators"></div><div class="wc-live-expression"></div><div class="wc-live-result"></div><div class="wc-live-menu" hidden></div></div><div class="wc-key-history"><strong>Keys pressed</strong><div class="wc-key-chips"></div></div>';
 host.append(panel);
 const item=data[kind]={kind,frame,panel,live:panel.querySelector(".wc-live-lcd"),expression:panel.querySelector(".wc-live-expression"),result:panel.querySelector(".wc-live-result"),menu:panel.querySelector(".wc-live-menu"),indicators:panel.querySelector(".wc-live-indicators"),chips:panel.querySelector(".wc-key-chips"),history:panel.querySelector(".wc-key-history")};
 movable(drag,frame,host);movable(panel.querySelector(".wc-lcd-head"),panel,host);
 reset.addEventListener("click",()=>{frame.style.left="";frame.style.top="";panel.style.left="";panel.style.top="";panel.style.width="";panel.style.height="";resize()});
 panel.querySelector(".wc-clear-sequence").addEventListener("click",()=>item.chips.replaceChildren());
 new ResizeObserver(()=>fitText(item)).observe(panel);
 frame.addEventListener("load",()=>attach(item));
 if(frame.contentDocument?.readyState==="complete")attach(item);
}
updateMode();
})();
