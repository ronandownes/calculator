import {qrImage} from "./qr.mjs?v=3";
import {escape as esc} from "./editor.mjs?v=3";
import {decimal} from "./math.mjs?v=3";
import {axes} from "./apps.mjs?v=3";

export const math=h=>'<math display="inline" xmlns="http://www.w3.org/1998/Math/MathML"><mstyle displaystyle="true">'+h+'</mstyle></math>';
const apps=["Calculate","Statistics","Table","Math Box"];
const icons=[
 '<path d="M4 7h12M10 1v12M24 7h12M6 17l8 8m0-8-8 8m18-4h12M30 16v1m0 8v1"/>',
 '<path d="M2 25h36M5 22V10h7v12m5 0V2h7v20m5 0V14h7v8"/>',
 '<path d="M2 3h36v22H2zM2 10h36M2 17h36M14 10v15m12-15v15"/>',
 '<path d="M1 6h16v16H1zM6 11v1m6 5v1m-6-1v1m6-7v1m-3 2v1"/><circle cx="29" cy="14" r="9"/><path d="M29 9v10m-3-7 3-3"/>'
];
const btn=(h,selected,attrs="")=>'<button type="button" class="wc-choice'+(selected?' wc-selected':'')+'" '+attrs+(selected?' aria-current="true"':'')+'>'+h+'</button>';
const grid=(content,n=4,c=1,cl="")=>'<div class="wc-list '+cl+'" style="--rows:'+n+';--cols:'+c+'">'+content+'</div>';
const line=(name,value="")=>'<div class="wc-line"><span>'+esc(name)+'</span><span>'+esc(value)+'</span></div>';
const mathEntry=d=>math(d.ed.html(true,d.s.comma));
function menu(d){
  const m=d.menu,cap=m.rows*m.cols;
  const items=m.items.slice(m.start,m.start+cap).map((a,i)=>{
    if(!a)return '<span></span>';
    let [name,,kind]=a;
    const prefix=m.recall||d.cw||m.prompt?"":i+1+":";
    if(m.recall)name+="="+decimal(d.vars[name],d.s);
    const check=d.cw&&["yes","no"].includes(kind)?kind==="yes"?"◉ ":"○ ":"";
    return btn('<span>'+esc(prefix+check+name)+'</span>'+(kind==="more"&&d.cw?"<span>▶</span>":""),d.cw&&m.index===i+m.start,'data-option="'+(i+m.start)+'"');
  }).join("");
  const bar=m.items.length<=cap?"":'<div class="wc-bar"><i style="height:'+100*cap/m.items.length+'%;top:'+100*m.start/m.items.length+'%"></i></div>';
  if(m.heading)return grid(line(m.title)+items,4);
  if(m.question)return grid(line(m.title)+items,3);
  return grid(items,m.rows,m.cols,bar?"wc-scrolling":"")+bar;
}
function home(d){
  const buttons=apps.slice(0,d.cw?4:3).map((name,i)=>btn(
    '<svg viewBox="0 0 40 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">'+icons[i]+'</svg>'+
    (d.cw?'<span>'+name+'</span>':'<small>'+(i+1)+'</small>'),d.homeIndex===i,'data-home="'+i+'" aria-label="'+name+'"')).join("");
  return grid(buttons,2,3,"wc-apps")+(d.cw?"":'<div class="wc-caption">'+(1+d.homeIndex)+':'+apps[d.homeIndex]+'</div>');
}
function spreadsheet(d){
  const t=d.view==="table",sim=d.view==="simulation";
  const heads=sim?d.headings:t?d.s.dual?["x","f(x)","g(x)"]:["x","f(x)"]:d.columnKeys().map(k=>k==="w"?"Freq":k);
  const [i,j]=d.cell,count=d.s.font?6:4,from=Math.max(0,i-count+1);
  const val=(a,b)=>sim?d.outcomes[a]?.[b]??"":t?d.tableValue(a,b):d.rows[a]?.[d.columnKeys()[b]]??"";
  const str=x=>typeof x==="number"?decimal(x,d.s):x;
  let cells='<span></span>'+heads.map(h=>'<b>'+h+'</b>').join("");
  const n=sim?d.outcomes.length:t?Math.min(d.table.length+1,d.tableLimit()):Math.min(d.rows.length+1,d.maxRows());
  for(let a=from;a<from+count;a++){
    cells+='<span>'+(a+1)+'</span>';
    for(let b=0;b<heads.length;b++){
      const v=val(a,b);
      const short=typeof v==="number"&&str(v).length>9?String(Number(v.toPrecision(5))):str(v);
      cells+=btn(esc(short),i===a&&j===b,'data-cell="'+a+'-'+b+'" aria-label="'+esc(heads[b]+" "+(a+1)+" "+str(v))+'"'+(a>=n?" disabled":""));
    }
  }
  let bottom=d.editing?mathEntry(d):esc(str(val(i,j)));
  if(t&&!bottom&&!d.editing)bottom=!d.functions.f.length?!d.functions.g.length&&d.s.dual?"f(x)/g(x):None":"f(x):None":d.s.dual&&!d.functions.g.length?"g(x):None":"";
  return grid(cells,count+1,heads.length,"wc-data")+'<div class="wc-field">'+bottom+'</div>';
}
export function panel(d){
  if(d.qr)return qrImage(d.qr);
  if(d.view==="off")return "";
  if(d.error&&d.cw)return grid(line(d.error)+line("⚠")+btn("Back",true,'data-dismiss="true"'),3);
  if(d.error)return grid(line(d.error)+"<span></span>"+line("[AC]     Cancel")+line(d.cw?"[◀][▶]  Go to Error":"[◀][▶]  Goto"));
  if(d.notice)return grid(d.notice.map(t=>line(t)).join(""),Math.max(3,d.notice.length));
  if(d.prompt)return grid(line(d.prompt.title)+(d.prompt.confirm?"<span></span>"+line("[=]    Yes")+line("[AC] Cancel"):line("A   B   C   D   E   F   x   y   M")));
  if(d.menu)return menu(d);
  switch(d.view){
    case "home":return home(d);
    case "stats":case "table":case "simulation":{
      const content=spreadsheet(d);
      if(d.view!=="simulation"||!d.relative)return content;
      return '<div class="wc-frequency">'+content+'</div><div class="wc-trial-count">Attempts<br>'+d.box.attempts+'</div>';
    }
    case "attempt":{
      const a=d.attempt;
      return grid(line("Attempts")+btn(":"+(a.typing?mathEntry(d):a.value),!a.confirm,'data-attempt="edit"')+
        line("1~250")+btn("▶ Confirm",a.confirm,'data-attempt="confirm"'));
    }
    case "sheet":{
      const n=d.s.font?8:6;
      return grid(d.sheet.slice(d.sheetOffset,d.sheetOffset+n).map(([k,v])=>line(k+" =",Number.isFinite(v)&&Math.abs(v)<1e100?decimal(v,d.s):"—")).join(""),n,1,"wc-data-sheet");
    }
    case "range":case "box":{
      const box=d.view==="box",b=d.box;
      if(box&&!b)return "";
      const active=box?d.boxAt:d.rangeAt;
      const fields=box?[[b.coin?"Coins":"Dice",b.count],["Attempts",b.attempts],["Same Result",b.seed?"#"+b.seed:"Off"],["Execute"]]:
        axes.map((a,i)=>[a,decimal(d.draft[i],d.s)]).concat(d.cw?[["Execute"]]:[]);
      return grid((d.cw?"":line("Table Range"))+fields.map(([name,v],i)=>btn('<span>'+(box&&i===3?"▶ ":"")+name+(v!==undefined?":":"")+'</span><span>'+(d.editing&&i===active?mathEntry(d):esc(v??""))+'</span>',i===active,'data-field="'+i+'"')).join(""));
    }
    case "contrast":return grid(line("Contrast")+line("◀  "+Array.from({length:11},(_,i)=>d.s.contrast+5===i?"█":"·").join("  ")+"  ▶")+line("[AC]  Close"),3);
    default:return "";
  }
}
