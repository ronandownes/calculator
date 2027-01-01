import {QrCode,QrSegment} from "./vendor/qrcodegen.mjs?v=4";
import {decimal} from "./math.mjs?v=4";
import {label,escape} from "./editor.mjs?v=4";

// A phone can read the working directly, with no request to a remote service.
// Only the current result or data table is included, never the history.
export function payload(d) {
  const num=x=>typeof x==="number"?Number.isFinite(x)?decimal(x,d.s):"—":x;
  if(d.error)return d.error;
  if(d.view==="sheet")return d.sheet.map(([k,x])=>k+" = "+num(x)).join("\n");
  if(d.view==="simulation")return [d.headings,...d.outcomes].map(r=>r.map(num).join("\t")).join("\n");
  if(d.view==="table"&&d.table.length){
    const headers=d.s.dual?["x","f(x)","g(x)"]:["x","f(x)"];
    return [headers,...d.table.map((_,i)=>headers.map((_,j)=>num(d.tableValue(i,j))))].map(r=>r.join("\t")).join("\n");
  }
  if(d.view==="stats"&&d.rows.length){
    const cols=d.columnKeys();
    return [cols.map(k=>k==="w"?"Freq":k),...d.rows.map(row=>cols.map(k=>num(row[k])))].map(r=>r.join("\t")).join("\n");
  }
  if(d.result){
    const value=d.result.pair?d.result.pair.map(num).join(", "):num(d.result.value);
    return d.ed.tokens().map(label).join("")+" = "+value+"\n"+d.s.angle.toUpperCase();
  }
  return "";
}
export function split(text,version){
  const max=version===3?38:233,bytes=new TextEncoder(),pages=[];
  let page="",length=0;
  for(const char of text){
    const n=bytes.encode(char).length;
    if(length+n>max){pages.push(page);page="";length=0}
    page+=char;length+=n;
  }
  if(page)pages.push(page);
  return pages;
}
export function qrImage(q){
  const text=q.pages[q.at],segs=QrSegment.makeSegments(text);
  const qr=QrCode.encodeSegments(segs,QrCode.Ecc.MEDIUM,1,q.version);
  const n=qr.size+8;
  let path="";
  for(let y=0;y<qr.size;y++)for(let x=0;x<qr.size;x++)if(qr.getModule(x,y))path+="M"+(x+4)+" "+(y+4)+"h1v1h-1Z";
  return '<div class="wc-qr"><svg role="img" aria-label="'+escape("QR Code "+(q.at+1)+" of "+q.pages.length)+'" viewBox="0 0 '+n+' '+n+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="black" d="'+path+'"/></svg><span>QR Code<br>'+(q.at+1)+" / "+q.pages.length+'<br>↶ Back</span></div>';
}
