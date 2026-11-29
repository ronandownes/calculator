/* Teaching focus is a reversible keypad presentation, not a restricted exam mode. */
(()=>{
 "use strict";
 const body=document.body;
 const sci=!!document.getElementById("keys");
 const picker=document.getElementById("wcFocus");
 if(!picker)return;
 const focusButtons=[...document.querySelectorAll("[data-focus-choice]")];
 picker.hidden=false;picker.removeAttribute("aria-hidden");picker.removeAttribute("tabindex");
 picker.style.cssText="display:block!important;width:100%;font:13px system-ui;padding:6px;border:1px solid #b7c1ca;border-radius:5px;";
 focusButtons.forEach(b=>b.hidden=true);
 if(focusButtons[0]?.parentElement)focusButtons[0].parentElement.style.display="none";
 const controls=[...document.querySelectorAll(sci?".calculator button[data-key],.calculator button[data-nav],.calculator #shift,.calculator #alpha,.calculator #on,.calculator #menu":".device button[data-cmd]")];
 const groups={
   trig:new Set(["sin","cos","tan","dms"]),
   indices:new Set(["sqrt","square","cube","^","power","inversepower","tenexp","exp10"]),
   logs:new Set(["log","ln","logbase",...(sci?[]:["square"])])
 };
 const style=document.createElement("style");
 style.textContent="html body button.wc-topic-dim{opacity:.4!important}";
 document.head.append(style);
 function set(value){
   if(!["full","trig","indices","logs"].includes(value))return;
   body.dataset.learningFocus=value;
   picker.value=value;
   focusButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.focusChoice===value)));
   for(const b of controls){
     const key=sci?b.dataset.key:b.dataset.cmd;
     b.classList.remove("wc-focus-hidden","wc-hide-secondary","wc-log-locator","wc-log-dim");
     b.classList.remove("wc-topic-highlight");
     b.classList.toggle("wc-topic-dim",value!=="full"&&!groups[value]?.has(key));
   }
   document.querySelectorAll(".wc-focus-hidden,.wc-hide-secondary,.wc-log-dim").forEach(el=>el.classList.remove("wc-focus-hidden","wc-hide-secondary","wc-log-dim"));
   document.dispatchEvent(new Event("wc-focus-change"));
 }
 picker.addEventListener("change",()=>set(picker.value));
 focusButtons.forEach(b=>b.addEventListener("click",()=>set(b.dataset.focusChoice)));
 window.wcFocus={set,get:()=>body.dataset.learningFocus||"full"};
 const requested=new URLSearchParams(location.search).get("focus");set(["trig","indices","logs"].includes(requested)?requested:"full");
})();
