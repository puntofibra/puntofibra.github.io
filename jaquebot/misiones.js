/* JAQUEBOT · misiones en las que solo mueve el jugador: recoger estrellas, colarse sin que le vean y comerse a todos.
   Un reto = {f: fen, r:[rocas], s:[estrellas], g:1 si los enemigos vigilan, n: jugadas mínimas} */
const Misiones=(()=>{const M=typeof Motor!=='undefined'?Motor:require('./motor.js');
 const ROCA=15;
 function crea(d){const p=new M.Pos(d.f);for(const r of d.r||[])p.b[M.cas(r)]=ROCA;p.c=0;return{p,s:new Set((d.s||[]).map(M.cas)),g:!!d.g,d}}
 /* movimientos permitidos (las rocas no se comen; si vigilan, no se puede caer en una casilla atacada) */
 function jugadas(e,desde){const p=e.p;p.t=0;p.ep=-1;return p.pseudo().filter(m=>{if(desde!=null&&(m&127)!==desde)return false;if((m>>14&15)===ROCA)return false;if(!e.g)return true;p.haz(m);const x=p.ataca(m>>7&127,1);p.des();return!x})}
 function mueve(e,m){e.p.haz(m);e.p.t=0;const x=m>>7&127,st=e.s.delete(x);return{estrella:st,come:(m>>14&15)>0}}
 const quedan=e=>{let n=e.s.size;if(!e.d.s||!e.d.s.length||e.d.t)for(let s=0;s<128;s++)if(!(s&136)){const c=e.p.b[s];if(c>8&&c!==ROCA)n++}return n};
 /* mínimo de jugadas y una solución (búsqueda por anchura) */
 function resuelve(d,tope=14,max=400000){const e=crea(d);return desde(e,tope,max)}
 function desde(e0,tope=14,max=400000){const clave=e=>{let k='';for(let s=0;s<128;s++)if(!(s&136)&&e.p.b[s]&&e.p.b[s]!==ROCA)k+=String.fromCharCode(s+32,e.p.b[s]+32);return k+'|'+[...e.s].sort().join()};
  const pone=(b,s)=>{const p=new M.Pos('8/8/8/8/8/8/8/8 w - - 0 1');p.b.set(b);return{p,s:new Set(s),g:e0.g,d:e0.d}};let cola=[{b:e0.p.b.slice(),s:[...e0.s],v:[]}],vis=new Set([clave(e0)]);if(!quedan(e0))return{n:0,v:[]};
  for(let n=1;n<=tope&&cola.length;n++){const sig=[];for(const x of cola){const e=pone(x.b,x.s);for(const m of jugadas(e)){if((m>>18&7)&&(m>>18&7)!==M.Q)continue;const y=pone(x.b,x.s);mueve(y,m);const v=[...x.v,m];if(!quedan(y))return{n,v};const k=clave(y);if(!vis.has(k)){vis.add(k);sig.push({b:y.p.b,s:[...y.s],v})}if(vis.size>max)return null}}cola=sig}return null}
 return{ROCA,crea,jugadas,mueve,quedan,resuelve,desde}
})();
if(typeof module!=='undefined')module.exports=Misiones;
