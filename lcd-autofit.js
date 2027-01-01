/* Fit complete mathematical input and output within the physical LCD.
   No scrolling, clipping, or alteration of calculated values. */
(()=>{
 "use strict";
 const sci=!!document.getElementById("expression");
 const screen=document.querySelector(sci?".calculator .screen":".menu-fit-viewport .lcd");
 const display=sci?screen:document.getElementById("display");
 if(!screen||!display)return;
 const css=document.createElement("style");
 css.textContent=`
 html body .calculator .screen:not(.lcd-menu-mode) #expression,
 html body .calculator .screen:not(.lcd-menu-mode) #result,
 html body.calc-mode-active .menu-fit-viewport #display .expression,
 html body.calc-mode-active .menu-fit-viewport #display .result{
   box-sizing:border-box!important;min-height:0!important;max-height:none!important;
   height:auto!important;min-width:0!important;max-width:100%!important;
   margin:0!important;padding:3px 2px!important;white-space:nowrap!important;
   overflow:clip!important;scrollbar-width:none!important;line-height:1.12!important;
   font-size:var(--wc-fit-font,32px)!important;
 }
 html body .calculator .screen:not(.lcd-menu-mode) #expression{
   position:absolute!important;top:var(--wc-input-top,24px)!important;bottom:auto!important;left:12px!important;right:12px!important;width:auto!important;
 }
 html body .calculator .screen:not(.lcd-menu-mode) #result{
   position:absolute!important;bottom:6px!important;left:12px!important;right:12px!important;width:auto!important;
 }
 html body.calc-mode-active .menu-fit-viewport #display{
   display:flex!important;flex-direction:column!important;min-height:0!important;overflow:clip!important;scrollbar-width:none!important;
 }
 html body.calc-mode-active .menu-fit-viewport #display .expression,
 html body.calc-mode-active .menu-fit-viewport #display .result{flex:0 0 auto!important}
 html body.calc-mode-active .menu-fit-viewport #display .result{margin-top:auto!important;text-align:right!important}
 html body .calculator .screen:not(.lcd-menu-mode) #expression math,
 html body .calculator .screen:not(.lcd-menu-mode) #result math,
 html body.calc-mode-active .menu-fit-viewport #display .expression math,
 html body.calc-mode-active .menu-fit-viewport #display .result math{
   font-size:inherit!important;max-width:none!important;vertical-align:middle!important;display:inline-block!important;
 }
 html body .lcd-scroll-arrow{display:none!important}
 `;
 document.head.append(css);
 let pending=false;
 function fit(row,width,height,cap){
   if(!row)return;
   // Measure native layout, independent of the instrument's CSS transform.
   row.style.setProperty("--wc-fit-font",cap+"px");
   row.style.setProperty("font-size",cap+"px","important");
   const math=row.querySelector("math");
   if(math)math.style.setProperty("font-size","inherit","important");
   for(let size=cap;size>=1;size-=1){
     row.style.setProperty("--wc-fit-font",size+"px");
     row.style.setProperty("font-size",size+"px","important");
     if(row.scrollWidth<=width+1&&row.scrollHeight<=height+1&&row.offsetHeight<=height+1)break;
   }
   row.scrollLeft=0;row.scrollTop=0;
 }
 function refresh(){
   pending=false;
   if(sci?screen.classList.contains("lcd-menu-mode"):!document.body.classList.contains("calc-mode-active"))return;
   const expr=display.querySelector(sci?"#expression":".expression"),result=display.querySelector(sci?"#result":".result");
   if(!expr)return;
   const status=screen.querySelector(sci?".status":".indicators");
   const style=getComputedStyle(screen);
   const top=(status?.offsetHeight||18)+parseFloat(style.paddingTop||0)+3;
   if(sci)screen.style.setProperty("--wc-input-top",top+"px");
   const room=Math.max(10,sci?screen.clientHeight-top-8:display.clientHeight);
   const width=Math.max(10,sci?screen.clientWidth-24:display.clientWidth);
   const hasResult=!!result?.textContent?.trim();
   const hasExpr=!!expr.textContent?.trim();
   const message=sci?null:display.querySelector(".mini");
   const usable=Math.max(8,room-(message?.offsetHeight||0)-4);
   const both=hasResult&&hasExpr;
   const inputStack=!!expr.querySelector("mfrac"),outputStack=!!result?.querySelector("mfrac");
   if(!sci&&result)result.style.removeProperty("margin-top");
   // A narrow fraction on the left and its answer on the right can use
   // some of the same vertical space. Check the actual ink bounds first.
   if(both&&inputStack&&outputStack){
     fit(expr,width,Math.floor(usable*.60),sci?58:56);
     fit(result,width,Math.floor(usable*.64),sci?70:67);
     const left=expr.querySelector("math")?.getBoundingClientRect();
     const right=result.querySelector("math")?.getBoundingClientRect();
     if(left&&right&&left.width&&right.width&&left.right+screen.getBoundingClientRect().width*.08<right.left){
       if(!sci)result.style.setProperty("margin-top",Math.floor(usable-expr.offsetHeight-result.offsetHeight)+"px","important");
       display.scrollTop=display.scrollLeft=0;return;
     }
   }
   const share=inputStack===outputStack ? .47 : inputStack ? .61 : .36;
   const inputRoom=both?Math.floor(usable*share):usable;
   fit(expr,width,inputRoom,sci?58:56);
   if(result)fit(result,width,both?usable-expr.offsetHeight:usable,sci?70:67);
   display.scrollTop=0;display.scrollLeft=0;
 }
 function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh)}}
 new MutationObserver(schedule).observe(display,{childList:true,characterData:true,subtree:true});
 new MutationObserver(schedule).observe(sci?screen:document.body,{attributes:true,attributeFilter:["class"]});
 if(window.ResizeObserver)new ResizeObserver(schedule).observe(screen);
 window.addEventListener("resize",schedule,{passive:true});document.fonts?.ready.then(schedule);schedule();
})();
