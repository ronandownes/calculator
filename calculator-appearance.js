/* Appearance only: never changes calculation or key mappings. */
(()=>{
 "use strict";
 const body=document.body;
 const neutral=document.querySelector('[data-science-skin="neutral"],[data-menu-skin="neutral"]');
 const toneButtons=[...document.querySelectorAll("[data-wc-tone]")];
 const mono=document.querySelector("[data-wc-monochrome]");
 if(!neutral||!mono)return;
 function notify(){document.dispatchEvent(new Event("wc-appearance-change"))}
 function update(){
   toneButtons.forEach(b=>b.setAttribute("aria-pressed",String(body.dataset.caseFamily==="neutral"&&b.dataset.wcTone===body.dataset.caseTone)));
   mono.setAttribute("aria-pressed",String(body.classList.contains("wc-monochrome")));
 }
 function setTone(tone){
   if(!["light","dark"].includes(tone))return;
   if(body.dataset.caseFamily!=="neutral")neutral.click();
   if(body.dataset.caseTone!==tone)neutral.click();
   update();notify();
 }
 function setMono(on){
   body.classList.toggle("wc-monochrome",Boolean(on));
   update();notify();
 }
 toneButtons.forEach(b=>b.addEventListener("click",()=>setTone(b.dataset.wcTone)));
 mono.addEventListener("click",()=>setMono(!body.classList.contains("wc-monochrome")));
 document.querySelectorAll("[data-science-skin],[data-menu-skin]").forEach(b=>b.addEventListener("click",()=>{update();notify();}));
 window.wcAppearance={setTone,setMono,isMono:()=>body.classList.contains("wc-monochrome")};
 update();
})();
