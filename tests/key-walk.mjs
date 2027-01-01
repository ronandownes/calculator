// Reproduce a stress run with node tests/key-walk.mjs 6528. The regular
// node:test suite separately checks known answers and key sequences.
import {Device} from "../classwiz/device.mjs";
import {panel} from "../classwiz/lcd.mjs";
const seed0=Number(process.argv[2]||5685);let seed=seed0;
const rng=()=> (seed=seed*16807%2147483647)/2147483647;
for (const mode of ["EX","CW"]){
  const keys=(mode==="EX"?"angle angle alpha opt opt sto dms = = = = AC AC AC DEL ^ frac sd mplus + sin negate inversepower eng 7 8 9 tenexp cube abs logbase":"home settings catalog tools tools variables function x ok ok ok ok ok exe exe exe ac ac back back del power fraction format page-up page-down exp10 x").split(" ").concat("shift shift down down down up left left right right right 1 1 2 3 4 5 0 6 7 8 9 + − × ÷ sqrt log ( ) square sin .".split(" "));
  const starts=mode==="EX"?["angle 3 alpha ) square = = = = =","angle 2 1 1 = 2 = 3 = opt 3","angle 2 2 1 = 3 =","shift angle","1 ÷ 3 =","sqrt 8 =",""]:["home right ok down ok 1 exe 2 exe","home right right ok function down down ok x square exe","home down ok ok up ok down ok","home down ok down ok","1 ÷ 3 exe format","settings","catalog",""];
  for(let k=0;k<1100;k++){
    const d=new Device(mode,rng);
    let seq=starts[k%starts.length].split(" ").filter(Boolean);
    try{
      for (const t of seq)d.press(t);
      for(let i=0;i<350;i++){
        const t=keys[Math.floor(rng()*keys.length)];seq.push(t);d.press(t);
        const html=panel(d);d.output;d.ed.html();
        if((!d.error&&!d.notice&&!d.prompt&&["home","range","sheet","stats","simulation","table"].includes(d.view)&&!html)||html.includes("undefined")||html.includes("NaN")) throw Error("invalid render "+html.slice(0,200));
        if(d.menu&&d.menu.index>=d.menu.items.length)throw Error("menu index");
        if(d.view==="stats"&&d.cell[1]>=d.columnKeys().length)throw Error("column");
      }
    }catch(e){console.error(mode,d.view,seq.slice(-50).join(" "),e.stack);process.exit(1)}
  }
  console.log(mode,"385000 key presses OK");
}
