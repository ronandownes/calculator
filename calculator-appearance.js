/* Appearance only: never changes calculation or key mappings. */
(()=>{
 "use strict";
 const body=document.body;
 const neutral=document.querySelector('[data-science-skin="neutral"],[data-menu-skin="neutral"]');
 const toneButtons=[...document.querySelectorAll("[data-wc-tone]")];
 if(!neutral)return;
 function notify(){document.dispatchEvent(new Event("wc-appearance-change"))}
 function update(){
   toneButtons.forEach(b=>b.setAttribute("aria-pressed",String(body.dataset.caseFamily==="neutral"&&b.dataset.wcTone===body.dataset.caseTone)));

 }
 function setTone(tone){
   if(!["light","dark"].includes(tone))return;
   if(body.dataset.caseFamily!=="neutral")neutral.click();
   if(body.dataset.caseTone!==tone)neutral.click();
   update();notify();
 }
 toneButtons.forEach(b=>b.addEventListener("click",()=>setTone(b.dataset.wcTone)));
 document.querySelectorAll("[data-science-skin],[data-menu-skin]").forEach(b=>b.addEventListener("click",()=>{update();notify();}));
 window.wcAppearance={setTone};
 const gear=document.getElementById("toggleCalculatorRail")||document.getElementById("menuRailToggle");
 if(gear)document.body.append(gear);
 update();
})();
