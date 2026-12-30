/* LUCASDOKU · reglas, deducciones (pistas) y dificultad. Sirve en el navegador y en Node. */
(function(g){
const ve=(n,reg,a,b)=>{ if(a===b)return false; const ra=a/n|0,ca=a%n,rb=b/n|0,cb=b%n;
  return ra===rb||ca===cb||reg[a]===reg[b]||(Math.abs(ra-rb)<=1&&Math.abs(ca-cb)<=1) };
function unidades(n,reg){const u=[];for(let t=0;t<3;t++)for(let i=0;i<n;i++)u.push({t,i,c:[]});
  for(let k=0;k<n*n;k++){u[k/n|0].c.push(k);u[n+k%n].c.push(k);u[2*n+reg[k]].c.push(k)}return u}
function combos(a,k,f,ini=0,acc=[]){if(acc.length===k)return f(acc);for(let i=ini;i<a.length;i++){const r=combos(a,k,f,i+1,[...acc,a[i]]);if(r)return r}return null}
/* cand: casillas aún posibles (sin las ocupadas) · puestos: casillas con Lucas */
function deduce(n,reg,cand,puestos,U){
  U=U||unidades(n,reg);
  const libres=U.filter(u=>!u.c.some(k=>puestos.has(k))).map(u=>({t:u.t,i:u.i,todas:u.c,c:u.c.filter(k=>cand[k])}));
  for(const t of [2,0,1])for(const u of libres)if(u.t===t&&u.c.length===1)return{tipo:1,peso:1,pon:u.c[0],quita:[],zona:u.todas,u};
  const ord=[...libres].sort((a,b)=>a.c.length-b.c.length);
  for(const u of ord){ if(!u.c.length||u.c.length>n)continue; const q=[];
    for(let k=0;k<n*n;k++)if(cand[k]&&!u.c.includes(k)&&u.c.every(x=>ve(n,reg,x,k)))q.push(k);
    if(q.length)return{tipo:2,peso:1+u.c.length,quita:q,zona:u.c,u}}
  const R=libres.filter(u=>u.t===2);
  for(let k=2;k<=4;k++)for(const eje of [0,1]){
    const lin=x=>eje?x%n:x/n|0, L=libres.filter(u=>u.t===eje);
    let r=combos(R,k,g=>{const s=new Set();g.forEach(u=>u.c.forEach(x=>s.add(lin(x))));if(s.size!==k)return null;
      const zona=g.flatMap(u=>u.c),q=[];for(let x=0;x<n*n;x++)if(cand[x]&&s.has(lin(x))&&!zona.includes(x))q.push(x);
      return q.length?{tipo:3,peso:k*5,quita:q,zona,k,eje,lineas:[...s].sort((a,b)=>a-b)}:null});
    if(r)return r;
    r=combos(L,k,g=>{const s=new Set();g.forEach(u=>u.c.forEach(x=>s.add(reg[x])));if(s.size!==k)return null;
      const zona=g.flatMap(u=>u.c),q=[];for(let x=0;x<n*n;x++)if(cand[x]&&s.has(reg[x])&&!zona.includes(x))q.push(x);
      return q.length?{tipo:4,peso:k*6,quita:q,zona,k,eje,lineas:g.map(u=>u.i)}:null});
    if(r)return r}
  return null}
/* resuelve solo con lógica; null si haría falta adivinar */
function resuelve(n,reg){const cand=Array(n*n).fill(true),p=new Set(),U=unidades(n,reg);let peso=0,max=0,pasos=0;
  while(p.size<n){const d=deduce(n,reg,cand,p,U);if(!d||++pasos>400)return null;peso+=d.peso;max=Math.max(max,d.peso);
    if(d.pon!=null){p.add(d.pon);for(let k=0;k<n*n;k++)if(k===d.pon||ve(n,reg,d.pon,k))cand[k]=false}
    else d.quita.forEach(k=>cand[k]=false)}
  return{peso,max,pasos,sol:[...p].sort((a,b)=>a-b)}}
/* cuenta soluciones por fuerza bruta (tope) */
function soluciones(n,reg,tope=2){const out=[],cols=Array(n);(function f(r,mc,mr){if(out.length>=tope)return;if(r===n){out.push(cols.map((c,i)=>i*n+c));return}
  for(let c=0;c<n;c++){const g=reg[r*n+c];if(mc>>c&1||mr>>g&1||(r&&Math.abs(cols[r-1]-c)<2))continue;cols[r]=c;f(r+1,mc|1<<c,mr|1<<g)}})(0,0,0);return out}
const M={ve,unidades,deduce,resuelve,soluciones};
if(typeof module!=='undefined')module.exports=M;else g.Motor=M;
})(typeof window!=='undefined'?window:globalThis);
