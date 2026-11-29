/* Appearance only: never changes calculation or key mappings. */
(()=>{
 "use strict";
 const body=document.body;
 const neutral=document.querySelector('[data-science-skin="neutral"],[data-menu-skin="neutral"]');
 const toneButtons=[...document.querySelectorAll("[data-wc-tone]")];
 const colours=[...document.querySelectorAll("[data-science-skin],[data-menu-skin]")];
 const sun='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></svg>';
 const star='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2l2.9 6.1 6.7 1-4.8 4.7 1.1 6.7-5.9-3.2-5.9 3.2 1.1-6.7-4.8-4.7 6.7-1Z"/></svg>';
 if(!neutral)return;
 function notify(){document.dispatchEvent(new Event("wc-appearance-change"))}
 function update(){
   toneButtons.forEach(b=>b.setAttribute("aria-pressed",String(body.dataset.caseFamily==="neutral"&&b.dataset.wcTone===body.dataset.caseTone)));
   for(const b of colours){const selected=b.getAttribute("aria-pressed")==="true";const dark=selected&&body.dataset.caseTone==="dark";b.dataset.wcSwatchTone=dark?"dark":"light";b.innerHTML=dark?star:sun;}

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
