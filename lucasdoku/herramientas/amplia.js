/* node herramientas/amplia.js · añade niveles a niveles.js hasta 1000 sin tocar los que ya hay */
const M=require('../motor.js');let s=41009;const R=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},az=a=>a[R()*a.length|0];
const vec=(n,k)=>{const r=k/n|0,c=k%n,o=[];if(r)o.push(k-n);if(r<n-1)o.push(k+n);if(c)o.push(k-1);if(c<n-1)o.push(k+1);return o};
function perm(n){for(;;){const c=[...Array(n).keys()];for(let i=n-1;i;i--){const j=R()*(i+1)|0;[c[i],c[j]]=[c[j],c[i]]}if(c.every((x,i)=>!i||Math.abs(x-c[i-1])>1))return c.map((x,i)=>i*n+x)}}
function conexa(n,reg,g,sin){const a=[];for(let k=0;k<n*n;k++)if(reg[k]===g&&k!==sin)a.push(k);if(!a.length)return false;const v=new Set([a[0]]),q=[a[0]];while(q.length)for(const x of vec(n,q.pop()))if(reg[x]===g&&x!==sin&&!v.has(x)){v.add(x);q.push(x)}return v.size===a.length}
function crea(n){const sol=perm(n),reg=Array(n*n).fill(-1),w=sol.map(()=>.15+R()*R()*2);sol.forEach((k,i)=>reg[k]=i);
  let faltan=n*n-n;while(faltan){const f=[];for(let k=0;k<n*n;k++)if(reg[k]<0)for(const x of vec(n,k))if(reg[x]>=0)f.push([k,reg[x],w[reg[x]]]);let t=f.reduce((a,b)=>a+b[2],0)*R();for(const[k,g,p]of f)if((t-=p)<=0){reg[k]=g;faltan--;break}}
  for(let i=0;i<250;i++){const alt=M.soluciones(n,reg,3).find(a=>a.some((k,j)=>k!==sol[j]));if(!alt){const r=M.resuelve(n,reg);return r&&{n,reg,sol,...r}}
    let hecho=false;for(let j=0;j<12&&!hecho;j++){const k=az(alt);if(sol.includes(k))continue;const o=vec(n,k).map(x=>reg[x]).filter(g=>g!==reg[k]);if(!o.length||!conexa(n,reg,reg[k],k))continue;reg[k]=az(o);hecho=true}
    if(!hecho)return null}
  return null}
const vistos=new Set();function lote(n,cuantos){const o=[];while(o.length<cuantos){const x=crea(n);if(!x)continue;const c=x.reg.join();if(vistos.has(c))continue;const t=Array(n).fill(0);x.reg.forEach(g=>t[g]++);if(t.filter(v=>v===1).length>(n<7?2:1))continue;vistos.add(c);o.push(x)}return o.sort((a,b)=>a.peso-b.peso)}
/* renumera las zonas al azar para que los colores varíen */
const cod=x=>{const p=[...Array(x.n).keys()];for(let i=x.n-1;i;i--){const j=R()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}return x.reg.map(g=>p[g]).join('')};
const fs=require('fs'),F=__dirname+'/../niveles.js',txt=fs.readFileSync(F,'utf8'),{N,D}=new Function(txt+';return{N:NIVELES,D:DIARIOS}')();if(N.length>=1000){console.log('ya hay',N.length);process.exit()}
[...N,...D].forEach(t=>vistos.add([...t].join()));
const W=(1000-N.length)/20,pool={};for(const[n,c]of[[8,4],[9,6],[10,10]]){const l=lote(n,Math.round(W*c*1.6));pool[n]=[l.slice(-W*c),c]}
/* cada mundo va de menos a más, y cada mundo es algo más difícil que el anterior */
for(let w=0;w<W;w++)for(const n of[8,9,10]){const[l,c]=pool[n];l.slice(w*c,w*c+c).forEach(x=>N.push(cod(x)))}
fs.writeFileSync(F,'/* generado con herramientas/genera.js (1-200 y retos) y herramientas/amplia.js (201-1000) */\nconst NIVELES="'+N.join(' ')+'".split(" "),DIARIOS="'+D.join(' ')+'".split(" ");\n');console.log(N.length,'niveles');
