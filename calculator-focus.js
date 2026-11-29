/* Teaching focus is a reversible keypad presentation, not a restricted exam mode. */
(()=>{
 "use strict";
 const body=document.body;
 const sci=!!document.getElementById("keys");
 const picker=document.getElementById("wcFocus");
 if(!picker)return;
 const common=["0","1","2","3","4","5","6","7","8","9",".","+","−","×","÷","(",")","sqrt","square","sin","cos","tan","ans"];
 const allowed=new Set([...common,...(sci?["frac","^","negate","dms","sd","inversepower","DEL","AC","=","tenexp"]:["fraction","power","del","ac","exe","format","exp10","shift","x","function","variables","catalog","tools"])]);
 const shiftedSci=new Set(["asin","acos","atan","pi","negate","=","+","−","right","reset","mixed","root"]);
 const shiftedMenu=new Set(["fraction","sin","cos","tan","7","+","−","exe","power","del"]);
 const indices=new Set([...common.filter(k=>!["sin","cos","tan"].includes(k)),...(sci?["frac","^","negate","sd","inversepower","DEL","AC","=","tenexp","cube","abs","log","ln","logbase"]:["fraction","power","del","ac","exe","format","exp10","shift","x","function","variables","catalog","tools","log"])]);
 const indexShiftSci=new Set(["cube","cbrt","root","pow10","exp","mixed","=","right","reset"]);
 const indexShiftMenu=new Set(["fraction","sqrt","power","square","log","8","exe","del"]);
 const controls=[...document.querySelectorAll(sci?"#keys button[data-key]":".cw-upper-keys button[data-cmd],.cw-number-keys button[data-cmd],.cw-functions button[data-cmd]")];
 const keyOf=b=>sci?b.dataset.key:b.dataset.cmd;
 const alpha=document.getElementById("alpha");
 const alphaGroup=alpha?.closest(".roundgroup");
 const hiddenFunctions=[];
 const shifted=()=>sci?document.getElementById("shift")?.classList.contains("active"):body.classList.contains("shift-active");
 function set(value){
   if(!["full","trig","indices"].includes(value))return;
   const trig=value==="trig",focused=value!=="full",activeKeys=trig?allowed:indices;
   const activeShift=sci?(trig?shiftedSci:indexShiftSci):(trig?shiftedMenu:indexShiftMenu);
   if(focused&&alpha?.classList.contains("active"))alpha.click();
   body.dataset.learningFocus=value;
   picker.value=value;
   for(const b of controls){
     const key=keyOf(b);
     b.classList.toggle("wc-focus-hidden",focused&&!activeKeys.has(key));
     const secondary=sci?b.dataset.altkey:b.dataset.shiftLabel;
     b.classList.toggle("wc-hide-secondary",focused&&!!secondary&&!activeShift.has(sci?secondary:key));
   }
   alphaGroup?.classList.toggle("wc-focus-hidden",focused);
   hiddenFunctions.forEach(e=>e.classList.toggle("wc-focus-hidden",trig));
   document.dispatchEvent(new Event("wc-focus-change"));
 }
 document.addEventListener("click",e=>{
   if(!["trig","indices"].includes(body.dataset.learningFocus))return;
   const b=e.target?.closest?.("button");
   if(!b)return;
   if(b.closest(".wc-focus-hidden")){e.preventDefault();e.stopImmediatePropagation();return}
   if(!controls.includes(b)||!shifted())return;
   // An invisible alternate function must not accidentally be selected.
   if(b.classList.contains("wc-hide-secondary")){
     e.preventDefault();e.stopImmediatePropagation();
     (sci?document.getElementById("shift"):document.querySelector('.cw-functions [data-cmd="shift"]'))?.click();
   }
 },true);
 picker.addEventListener("change",()=>set(picker.value));
 window.wcFocus={set,get:()=>body.dataset.learningFocus||"full"};
 const requested=new URLSearchParams(location.search).get("focus");set(["trig","indices"].includes(requested)?requested:"full");
})();
