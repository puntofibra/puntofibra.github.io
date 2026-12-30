/* node herramientas/genera.js > niveles.js · genera 200 niveles y 366 retos diarios con solución única */
const M=require('../motor.js');let s=20261230;const R=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},az=a=>a[R()*a.length|0];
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
const plan=[[5,8,40],[6,17,60],[7,30,90],[8,45,110],[9,50,110],[10,50,100]],N=[];
for(const[n,c,m]of plan){const l=lote(n,m);for(let i=0;i<c;i++)N.push(l[Math.round(i*(l.length-1)/(c-1))]);process.stderr.write(n+' '+l[0].peso+'-'+l.at(-1).peso+'\n')}
const D=lote(8,366);for(let i=365;i;i--){const j=R()*(i+1)|0;[D[i],D[j]]=[D[j],D[i]]}
console.log('/* generado con herramientas/genera.js */\nconst NIVELES="'+N.map(cod).join(' ')+'".split(" "),DIARIOS="'+D.map(cod).join(' ')+'".split(" ");');
