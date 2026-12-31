/* node herramientas/peques.js · genera los 60 tableros del Modo Peques (solución única, sin adivinar) */
let s=7301;const R=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ve=(n,r,a,b,toc)=>{if(a===b)return false;const A=a/n|0,B=b/n|0,c=a%n,d=b%n;return A===B||c===d||r[a]===r[b]||(toc&&Math.abs(A-B)<=1&&Math.abs(c-d)<=1)};
function cuenta(n,r,toc,tope){const o=[];(function f(ps){if(o.length>=tope)return;const q=ps.length;if(q===n){o.push([...ps]);return}for(let c=0;c<n;c++){const k=q*n+c;if(!ps.some(p=>ve(n,r,p,k,toc)))f([...ps,k])}})([]);return o}
/* g1: «este color/fila/columna solo tiene un sitio». g2: «ponga donde ponga este color, aquí no puede haber nadie». */
function grado(n,r,toc){const U=[];for(let i=0;i<n;i++){U.push([...Array(n).keys()].map(c=>i*n+c),[...Array(n).keys()].map(c=>c*n+i),r.flatMap((g,k)=>g===i?[k]:[]))}
 let c=r.map(()=>true),p=[],g2=0,max=0;while(p.length<n){const L=U.map((u,i)=>[u,i%3]).filter(([u])=>!u.some(k=>p.includes(k))).map(([u,t])=>[u.filter(k=>c[k]),t]);
  const u=L.find(([u,t])=>t===2&&u.length===1)||(L.find(([u])=>u.length===1));if(u){if(u[1]!==2)g2++;p.push(u[0][0]);c=c.map((v,k)=>v&&k!==u[0][0]&&!ve(n,r,u[0][0],k,toc));continue}
  let hecho=false;for(const[u]of L.sort((a,b)=>a[0].length-b[0].length)){if(u.length>4)continue;const q=c.flatMap((v,k)=>v&&!u.includes(k)&&u.every(x=>ve(n,r,x,k,toc))?[k]:[]);if(q.length){q.forEach(k=>c[k]=false);g2+=u.length;max=Math.max(max,u.length);hecho=true;break}}
  if(!hecho)return null}
 return{g2,max}}
function crea(n,toc){let sol;do{const c=[...Array(n).keys()].sort(()=>R()-.5);sol=c.map((x,i)=>i*n+x)}while(toc&&sol.some((k,i)=>i&&Math.abs(k%n-sol[i-1]%n)<2));
 const r=Array(n*n).fill(-1),w=sol.map(()=>.08+R()*R()*2);sol.forEach((k,i)=>r[k]=i);let f=n*n-n;const vec=k=>[k>=n&&k-n,k<n*n-n&&k+n,k%n&&k-1,k%n<n-1&&k+1].filter(x=>x!==false&&x!==0||(x===0&&(k===1||k===n)));
 while(f){const o=[];for(let k=0;k<n*n;k++)if(r[k]<0)for(const x of vec(k))if(r[x]>=0)o.push([k,r[x],w[r[x]]]);let t=o.reduce((a,b)=>a+b[2],0)*R();for(const[k,g,p]of o)if((t-=p)<=0){r[k]=g;f--;break}}
 return r}
/* [cuántos, n, se tocan, casillas sueltas al empezar, pasos de pensar mín, máx] */
const PLAN=[[2,4,0,2,0,0],[3,4,0,1,0,2],[5,5,0,1,0,2],[5,5,0,1,1,9],[4,5,1,1,0,3],[6,6,1,1,0,3],[5,6,1,1,2,9],[10,6,1,0,3,12],[8,7,1,1,1,9],[12,7,1,0,4,20]];
const out=[];for(const[q,n,toc,su,a,b]of PLAN)for(let j=0,v=0;j<q;){if(++v>3e6)throw'no sale '+[n,toc,su];const r=crea(n,toc),t=Array(n).fill(0);r.forEach(g=>t[g]++);if(t.filter(x=>x===1).length!==su)continue;if(cuenta(n,r,toc,2).length!==1)continue;const g=grado(n,r,toc);if(!g||g.g2<a||g.g2>b)continue;
 const m={};let z=0;const c=r.map(g=>m[g]??=z++).join('');if(out.some(o=>o.c===c))continue;out.push({c,n,toc,g:g.g2});j++}
require('fs').writeFileSync(__dirname+'/../peques-niveles.js',"/* generado con herramientas/peques.js: 60 tableros; los que empiezan por * añaden «no se tocan» */\nconst PEQUES='"+out.map(o=>(o.toc?'*':'')+o.c).join(' ')+"'.split(' ');\n");
console.log(out.map((o,i)=>`${i+1}:${o.n}${o.toc?'*':''}/${o.g}`).join(' '));
