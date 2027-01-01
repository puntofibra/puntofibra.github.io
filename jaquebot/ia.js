/* JAQUEBOT · la IA piensa aquí, aparte, para que el juego no se pare */
importScripts('motor.js'+location.search);
const arma=d=>{const p=new Motor.Pos(d.ini);for(const u of d.uci||[]){const m=p.deUci(u);if(!m)break;p.haz(m)}return p};
onmessage=e=>{const d=e.data;let r={};try{const p=arma(d);
 if(d.t==='juega'){const x=Motor.juega(p,d.nivel);r={u:x.m?p.uci(x.m):'',v:x.v}}
 else if(d.t==='pista'){const x=Motor.piensa(p,{ms:d.ms||900});r={u:x.m?p.uci(x.m):'',v:x.v,d:x.d}}
 else if(d.t==='juzga'){/* la última jugada de la lista: ¿cuánto se ha perdido? */const q=arma({...d,uci:d.uci.slice(0,-1)}),a=Motor.piensa(q,{ms:260}),b=Motor.piensa(p,{ms:300});r={antes:a.v,tras:-b.v,mejor:a.m?q.uci(a.m):'',resp:b.m?p.uci(b.m):'',come:b.m?Motor.cap(b.m)&7:0}}
 else if(d.t==='sigue'){/* reto: ¿sigue habiendo mate en n? y la mejor defensa */const x=Motor.piensa(p,{ms:5000,prof:2*d.n+1});r={ok:x.v<=-(Motor.MATE-2*d.n),u:x.m?p.uci(x.m):''}}
 else if(d.t==='nota'){const x=Motor.piensa(p,{ms:d.ms||130});r={u:x.m?p.uci(x.m):'',v:x.v}}
 else if(d.t==='olvida')Motor.olvida()}catch(x){r={error:String(x)}}postMessage({id:d.id,...r})};
