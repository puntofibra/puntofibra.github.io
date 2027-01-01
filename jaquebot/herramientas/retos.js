/* busca posiciones de mate en 1, 2 y 3 y jugadas maestras con partidas de la IA contra sí misma. node retos.js semilla segundos salida */
const M=require('../motor.js'),fs=require('fs');const[,,sem,seg,sal]=process.argv;let s=(+sem*7919)|1;const rnd=()=>{s=Math.imul(s^s>>>15,s|1);s^=s+Math.imul(s^s>>>7,s|61);return((s^s>>>14)>>>0)/4294967296};
const gira=f=>{const[b,t,c]=f.split(' ');const x=b.split('/').reverse().map(r=>[...r].map(k=>k===k.toUpperCase()?k.toLowerCase():k.toUpperCase()).join('')).join('/');const k=[...c].map(q=>q===q.toUpperCase()?q.toLowerCase():q.toUpperCase()).sort().join('');return`${x} ${t==='w'?'b':'w'} ${k} - 0 1`};
const fin=Date.now()+seg*1000,out={m1:[],m2:[],m3:[],t:[]},vis=new Set();
const cuenta=p=>{let n=0;for(let i=0;i<128;i++)if(!(i&136)&&p.b[i])n++;return n};
while(Date.now()<fin){const p=new M.Pos(),nb=2+(rnd()*7|0),nn=2+(rnd()*7|0);let ult='';
 for(let j=0;j<140&&!p.estado();j++){if(j>12&&p.ep<0){const q=M.piensa(p,{ms:140,prof:6}),v=q.v,n=(M.MATE-v+1)/2;
   if(v>M.MATE-10&&n<=3){const f=(p.t?gira(p.fen()):p.fen().split(' ').slice(0,4).join(' ')+' 0 1'),k=f.split(' ')[0];if(!vis.has(k)&&ult!==n+'x'){const x=new M.Pos(f);let sol=null;if(n<=2){const l=M.mates(x,n);if(l.length===1&&(n===1||!M.mates(x,1).length))sol=l[0]}else{const r=M.piensa(x,{ms:6000,prof:6,lista:true});if(r.d>=5&&r.v===M.MATE-5&&r.lista[1]&&r.lista[1].v<M.MATE-100)sol=r.m}
     if(sol){vis.add(k);out['m'+n].push([f,x.uci(sol),cuenta(x),x.b[sol&127]&7,sol>>14&15?1:0,x.legales().length]);ult=n+'x'}}}
   else if(v>230&&v<1400&&rnd()<.5){const e=M.valora(p);if(e<140&&e>-500){const f=(p.t?gira(p.fen()):p.fen().split(' ').slice(0,4).join(' ')+' 0 1'),k=f.split(' ')[0];if(!vis.has(k)){const x=new M.Pos(f),r=M.piensa(x,{ms:2500,prof:7,lista:true}),c=x.b[r.m>>7&127]&7,y=x.b[r.m&127]&7;if(r.lista[1]&&r.d>=6&&r.v>230&&r.lista[1].v<60&&(!c||M.VAL[c]+100<M.VAL[y])){vis.add(k);out.t.push([f,x.uci(r.m),cuenta(x),y,c?1:0,x.legales().length,r.v])}}}}}
  const m=M.juega(p,p.t?nn:nb,rnd).m;if(!m)break;p.haz(m)}}
fs.writeFileSync(sal,JSON.stringify(out));console.log(sem,Object.entries(out).map(([k,v])=>k+':'+v.length).join(' '));
