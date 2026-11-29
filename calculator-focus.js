/* Teaching focus is a reversible keypad presentation, not a restricted exam mode. */
(()=>{
 "use strict";
 const body=document.body;
 const sci=!!document.getElementById("keys");
 const picker=document.getElementById("wcFocus");
 if(!picker)return;
 const focusButtons=[...document.querySelectorAll("[data-focus-choice]")];
 const controls=[...document.querySelectorAll(sci?"#keys button[data-key]":".cw-upper-keys button[data-cmd],.cw-number-keys button[data-cmd],.cw-functions button[data-cmd]")];
 const groups={
   trig:new Set(["sin","cos","tan","dms"]),
   indices:new Set(["sqrt","square","cube","^","power","inversepower","tenexp","exp10"]),
   logs:new Set(["log","ln","logbase","catalog"])
 };
 const style=document.createElement("style");
 style.textContent="button.wc-topic-highlight{outline:3px solid #36a5e0!important;outline-offset:2px!important;box-shadow:0 0 0 2px #36a5e033!important;opacity:1!important}";
 document.head.append(style);
 function set(value){
   if(!["full","trig","indices","logs"].includes(value))return;
   body.dataset.learningFocus=value;
   picker.value=value;
   focusButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.focusChoice===value)));
   for(const b of controls){
     const key=sci?b.dataset.key:b.dataset.cmd;
     b.classList.remove("wc-focus-hidden","wc-hide-secondary","wc-log-locator","wc-log-dim");
     b.classList.toggle("wc-topic-highlight",!!groups[value]?.has(key));
   }
   document.querySelectorAll(".wc-focus-hidden,.wc-hide-secondary,.wc-log-dim").forEach(el=>el.classList.remove("wc-focus-hidden","wc-hide-secondary","wc-log-dim"));
   document.dispatchEvent(new Event("wc-focus-change"));
 }
 picker.addEventListener("change",()=>set(picker.value));
 focusButtons.forEach(b=>b.addEventListener("click",()=>set(b.dataset.focusChoice)));
 window.wcFocus={set,get:()=>body.dataset.learningFocus||"full"};
 const requested=new URLSearchParams(location.search).get("focus");set(["trig","indices","logs"].includes(requested)?requested:"full");
})();
