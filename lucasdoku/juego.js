/* LUCASDOKU · pantallas y partida */
const VER='12',URLJ='https://puntofibra.github.io/lucasdoku/',$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let G={son:1,vib:1,tacha:0,voz:1,peq:0,tut:0,niv:{},dia:{},curso:null,cursoD:null,acum:null,skin:'lucas',skinT:0,ses:'',user:'',dob:[0,0,0],log:null};
try{Object.assign(G,JSON.parse(localStorage.getItem('lucasdoku')||'{}'))}catch(e){}
if(G.skin==='osito')G.skin='gatito';
const guarda=()=>{try{localStorage.setItem('lucasdoku',JSON.stringify(G))}catch(e){}};
const vib=p=>{if(G.vib&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}};
const espera=ms=>new Promise(r=>setTimeout(r,ms)),mmss=s=>(s/60|0)+':'+String(s%60).padStart(2,'0');
const EST='<svg viewBox="0 0 24 24" class="@"><path stroke-linejoin="round" d="m12 2 3 6.5 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z"/></svg>',estrellas=n=>[1,2,3].map(i=>EST.replace('@',i<=n?'on':'')).join('');
const hoy=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const numDia=()=>{const d=new Date();return Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const siguiente=()=>{for(let i=0;i<NIVELES.length;i++)if(!G.niv[i])return i;return 0};
const hechos=()=>Object.keys(G.niv).length;

/* ---------- skins ---------- */
let S,COL,MUNDOS,CAN;const img=(p,peq)=>`skins/${S.id}/${p}${peq?'_p':''}.webp`;
const FONDOS={
 engranajes(){const g=(d,x,y,s,r)=>{let p='';for(let i=0;i<d*4;i++){const a=(i-.5)/(d*4)*6.2832,R=(i%4<2)?50:41;p+=(i?'L':'M')+(50+R*Math.cos(a)).toFixed(1)+' '+(50+R*Math.sin(a)).toFixed(1)}
  return`<svg viewBox="0 0 100 100" style="left:${x}%;top:${y}%;width:${s}vmax;margin:-${s/2}vmax;animation-duration:${Math.abs(r)}s;animation-direction:${r<0?'reverse':'normal'}"><path fill-rule="evenodd" d="${p}ZM50 32a18 18 0 1 0 .01 0z"/></svg>`};
  return g(16,8,14,46,90)+g(12,96,42,38,-70)+g(20,22,94,60,-120)+g(9,78,98,24,50)},
 circuitos(){const W=1200,H=1200;let s=7,a='',b='';const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<26;i++){let x=Math.round(r()*30)*40,y=i%2?-10:H+10,v=i%2?1:-1,d=`M${x} ${y}`;for(let k=0;k<4;k++){y+=v*(80+Math.round(r()*4)*40);d+=`L${x} ${y}`;const q=(r()<.5?-1:1)*(1+Math.round(r()*2))*40;x+=q;y+=v*Math.abs(q);d+=`L${x} ${y}`}
   a+=`<path class="pista" d="${d}"/><circle class="nodo" cx="${x}" cy="${y}" r="9"/>`;if(i%3===0)b+=`<path class="pulso" d="${d}" style="animation-duration:${7+r()*7}s;animation-delay:-${r()*12}s"/>`}
  return`<svg class="circ" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${a}${b}</svg>`},
 nubes(){const nube=(x,y,e,o,s)=>`<g class="n" style="animation-duration:${s}s"><path transform="translate(${x} ${y}) scale(${e})" fill="#fff" fill-opacity="${o}" d="M20 60a26 26 0 0 1 6-51 36 36 0 0 1 66-6 28 28 0 0 1 42 20 20 20 0 0 1-4 37z"/></g>`,es=(x,y,r,d)=>`<path class="e" style="animation-delay:-${d}s" transform="translate(${x} ${y}) scale(${r})" fill="#fff6c9" d="M0-10 2.500-2.500 10 0 2.500 2.500 0 10-2.500 2.500-10 0-2.500-2.500z"/>`;
  return`<svg class="nub" viewBox="0 0 1200 1200" preserveAspectRatio="xMidYMid slice">${['#ff9fb8','#ffc28f','#ffeb9a','#b4efae','#a8dcff','#cfb4ff'].map((c,i)=>`<circle cx="930" cy="1130" r="${620-i*36}" fill="none" stroke="${c}" stroke-opacity=".34" stroke-width="36"/>`).join('')}${nube(300,150,1.5,.32,26)}${nube(720,300,1.1,.24,34)}${nube(420,560,1.9,.16,40)}${nube(250,960,2.4,.3,30)}${nube(620,1040,2.8,.36,44)}${nube(900,760,1.4,.22,28)}${es(380,90,1.5,0)}${es(830,150,2,.7)}${es(560,430,1.3,1.2)}${es(760,620,1.7,.4)}${es(340,760,1.8,.9)}${es(880,440,1.2,1.5)}</svg>`},
 placa(){return`<svg class="placa"><defs><pattern id="pl" width="58" height="58" patternUnits="userSpaceOnUse"><circle cx="29" cy="33" r="18" fill="#000" fill-opacity=".2"/><circle cx="29" cy="29" r="18" fill="var(--f1)"/><circle cx="29" cy="29" r="18" fill="#fff" fill-opacity=".09"/><path d="M14 23a17 17 0 0 1 22-9" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.500" stroke-linecap="round"/></pattern></defs><rect width="100%" height="100%" fill="url(#pl)"/></svg>`}};
FONDOS.mantel=()=>{const fr=(x,y,e,g,d)=>`<g transform="translate(${x} ${y}) rotate(${g}) scale(${e})"><g class="n" style="animation-duration:${d}s"><path d="M0 34C-44 4-34-26 0-18 34-26 44 4 0 34z" fill="#ff7385" stroke="#5a1f3d" stroke-width="4"/><path d="M0-14c-8-12-22-10-26-6 6 8 18 10 26 6 8 4 20 2 26-6-4-4-18-6-26 6z" fill="#7cc95a" stroke="#5a1f3d" stroke-width="3"/><g fill="#fff3c4"><circle cx="-13" cy="0" r="2.600"/><circle cx="12" cy="0" r="2.600"/><circle cy="9" r="2.600"/><circle cx="-6" cy="19" r="2.200"/><circle cx="8" cy="18" r="2.200"/></g></g></g>`;
 return`<svg class="placa"><defs><pattern id="mt" width="84" height="84" patternUnits="userSpaceOnUse"><path d="M0 0h42v84H0z" fill="var(--f1)" fill-opacity=".5"/><path d="M0 0h84v42H0z" fill="var(--f1)" fill-opacity=".5"/></pattern></defs><rect width="100%" height="100%" fill="url(#mt)"/></svg><svg class="nub" viewBox="0 0 1200 1200" preserveAspectRatio="xMidYMid slice" style="opacity:.85!important">${fr(340,210,1.1,-18,9)}${fr(860,130,.8,20,11)}${fr(420,640,.7,14,12)}${fr(840,560,.95,-12,10)}${fr(350,1010,1,22,9)}${fr(800,1060,1.2,-20,12)}${fr(120,460,1.3,12,10)}${fr(1090,820,1.3,-16,11)}</svg>`};
const VIDA={fresa:on=>`<svg viewBox="0 0 34 36" class="@"><path d="M17 34C-2 22 0 8 17 11 34 8 36 22 17 34z" fill="${on?'#ff5d73':'#fff9'}" stroke="#5a1f3d" stroke-width="2.600"/><path d="M17 13c-4-7-11-6-13-4 3 5 9 6 13 4 4 2 10 1 13-4-2-2-9-3-13 4z" fill="${on?'#7cc95a':'#fff9'}" stroke="#5a1f3d" stroke-width="2"/>${on?'<g fill="#fff3c4"><circle cx="11" cy="19" r="1.500"/><circle cx="22" cy="19" r="1.500"/><circle cx="16.500" cy="25" r="1.500"/></g>':''}</svg>`,bateria:(on)=>`<svg viewBox="0 0 21 36" class="@"><rect x="6" width="9" height="5" rx="2" fill="#fff"/><rect y="3" width="21" height="33" rx="6" fill="#fff"/><rect class="car" x="3.500" y="6.500" width="14" height="26" rx="3.500"/><path fill="${on?'#0a5a35':'none'}" d="M11.800 11 6 21h4l-1 7 6-10h-4z"/></svg>`,
 corazon:on=>`<svg viewBox="0 0 34 36" class="@"><path d="M17 32C-3 18 3 4 11 5c4 0 6 4 6 4s2-4 6-4c8-1 14 13-6 27z" fill="${on?'#ff4f8f':'#0003'}" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>${on?'<path d="M9 11c-2 1-3 4-2 6" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/>':''}</svg>`,
 bloque:on=>`<svg viewBox="0 0 34 36" class="@"><g fill="${on?'#ffd21f':'#0004'}" stroke="#10202c" stroke-width="2.500"><rect x="5" y="6" width="9" height="9" rx="2"/><rect x="20" y="6" width="9" height="9" rx="2"/><rect x="1.500" y="12" width="31" height="21" rx="3"/></g></svg>`};
const hayS=id=>SKINS.some(k=>k.id===id&&!k.proxima);
function ponSkin(id){S=SKINS.find(k=>k.id===id&&!k.proxima)||SKINS[0];COL=S.col;CAN=S.can||{};MUNDOS=S.mundos;FX.skin(S);
 const h=`skins/${S.id}/skin.css?v=${VER}`;if($('#piel').getAttribute('href')!==h)$('#piel').href=h;$('#fondo').innerHTML=FONDOS[S.fondo]();
 $('#heroe').src=img('saltando');$('#heroe').alt=S.personaje+' volando';$('#coach').src=img('quieto');for(const p of['quieto','saltando','celebrando','golpeado','serio'])for(const q of[0,1])new Image().src=img(p,q);
 $('#logo').innerHTML=[...'LUCASDOKU'].map((l,i)=>`<span style="--k:${COL[[0,1,3,4,5,6,7,8,1][i]]}">${l}</span>`).join('')}
const llamas=(el,p,...r)=>CAN[p]?FX.fuego(el,CAN[p],...r):()=>{};
ponSkin(G.skin);
function skins(){abre(`<h2>Skins</h2><p>Cambia el personaje y el estilo del juego.</p><div id="pieles">${SKINS.map(k=>k.proxima?`<div class="piel pr"><span>?</span>${k.nombre?`<b>${k.nombre}</b><span class="gotas">${k.col.slice(0,6).map(c=>`<i style="background:${c}"></i>`).join('')}</span>`:''}<em>Próximamente</em></div>`:`<button class="piel" data-id="${k.id}" aria-pressed="${k.id===S.id}"><img src="skins/${k.id}/celebrando_p.webp" alt=""><b>${k.nombre}</b><span class="gotas">${k.col.slice(0,6).map(c=>`<i style="background:${c}"></i>`).join('')}</span><span>${k.id===S.id?'En uso':'Usar'}</span></button>`).join('')}</div><button class="btn oro" data-c>Listo</button>`);
 $$('.piel[data-id]').forEach(b=>b.onclick=()=>{SON('pista');if(b.dataset.id===S.id){const i=b.querySelector('img');i.animate([{transform:'none'},{transform:'translateY(-18%)'},{transform:'none'}],{duration:340,easing:'ease-out'});return}
  G.skin=b.dataset.id;G.skinT=Date.now();ponSkin(G.skin);guarda();C2.sube();if(pant==='juego'){if(!oc)salva();if(P.tipo!=='2')vidas();losas();P.e.forEach((v,k)=>dibuja(k));tema(P.tipo==='n'?P.i/20|0:1);if(P.tipo==='k')K.marca()}else pinta(pant);skins()})}
/* 50 mundos: los 10 de la skin, en 5 vueltas */
const nomMundo=m=>MUNDOS[m%10][0]+(m>9?' '+((m/10|0)+1):'');
function tema(m){const[,a]=MUNDOS[m%10];document.documentElement.style.setProperty('--f1',a);$('meta[name=theme-color]').content=a}

/* ---------- pantallas ---------- */
let pant='inicio',apagaFuego=null;
function pinta(id){pant=id;if(G.skin!==S.id&&hayS(G.skin))ponSkin(G.skin);$$('.pant').forEach(p=>p.hidden=p.id!==id);if(apagaFuego){apagaFuego();apagaFuego=null}
 if(id==='inicio'){tema(0);const n=siguiente(),d=G.dia[hoy()];$('#tJugar').textContent=hechos()>=NIVELES.length?'¡Has completado los '+NIVELES.length+'!':G.curso&&G.curso.tipo==='n'?'Seguir en el nivel '+(G.curso.i+1):'Nivel '+(n+1);
  $('#tDiario').textContent=d?'Hecho en '+mmss(d[1])+'':(rachaViva()?'Racha de '+rachaViva()+(rachaViva()>1?' días':' día'):'Uno nuevo cada día');
  enciende();mira()}
 C2.chapa();if(id==='niveles')lista();if(id==='logros'){tema(0);C2.logros()};if(id==='peques')K.pantalla();if(id==='ranking'){tema(0);C2.ranking()}}
const enciende=()=>{if(apagaFuego)apagaFuego();apagaFuego=pant==='inicio'?llamas($('#heroe'),'saltando',1e12,.75,26):null};
async function ir(id,antes){const t=$('#telon');SON('toca');await t.animate([{clipPath:'circle(0 at 50% 50%)'},{clipPath:'circle(75% at 50% 50%)'}],{duration:260,easing:'ease-in',fill:'forwards'}).finished;
 cierra();if(antes)antes();pinta(id);if(id==='juego')monta();
 t.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 0 100% 0)'}],{duration:340,easing:'cubic-bezier(.7,0,.2,1)',fill:'forwards'})}
const rachaViva=()=>{const a=new Date();a.setDate(a.getDate()-1);const r=C2.rachas(),u=Date.parse(hoy(a)+'T00:00:00Z')/864e5;return r.ult===u||r.ult===u+1?r.fin:0};
$$('#logo span').forEach((s,i)=>{s.animate([{transform:'translateY(-90vh) rotate(-30deg)'},{transform:'none',offset:.6},{transform:'translateY(-22%) scale(.96,1.05)',offset:.75},{transform:'none'}],{duration:800,delay:i*70,fill:'backwards',easing:'ease-in'});
});
$('#logo').onpointerdown=e=>{const s=e.target.closest('span');if(!s)return;SON('salto',[...s.parentNode.children].indexOf(s));s.animate([{transform:'none'},{transform:'translateY(-45%) rotate(10deg)'},{transform:'none'}],{duration:380,easing:'ease-out'})};
$('#heroe').onpointerdown=()=>{SON('baja');const r=$('#heroe').getBoundingClientRect();FX.chispas(r.left+r.width/2,r.bottom,40,COL,20);if(S.blando)SON('boing');$('#heroe').animate(S.blando?[{transform:'none'},{transform:'scale(1.35,.55) translateY(28%)'},{transform:'scale(.78,1.24) translateY(-8%)'},{transform:'scale(1.14,.88)'},{transform:'scale(.95,1.06)'},{transform:'none'}]:[{transform:'none'},{transform:'translateY(-14%) rotate(360deg)'},{transform:'none'}],{duration:950,easing:S.blando?'ease-out':'ease-in-out'})};
function lista(){const s=siguiente();$('#total').textContent=hechos()+' / '+NIVELES.length;
 $('#lista').innerHTML=Array.from({length:NIVELES.length/20},(_,m)=>{const n=nomMundo(m),a=MUNDOS[m%10][1];let h='';for(let i=m*20;i<m*20+20;i++){const v=G.niv[i],ab=v||i<=s+2;h+=`<button class="niv ${v?'ya':ab?'':'no'} ${i===s?'act':''}" data-n="${i}" ${ab?'':'disabled'} aria-label="Nivel ${i+1}">${i+1}${v?`<span class="est">${estrellas(v[0])}</span>`:''}</button>`}
  const e=Object.entries(G.niv).filter(([i])=>(i/20|0)===m).reduce((x,[,v])=>x+v[0],0);return`<div class="mundo" style="--a:${a};--b:${a}"><h3>${n}<small>${e} de 60 estrellas</small></h3><div class="rej">${h}</div></div>`}).join('');
 $$('.niv').forEach(b=>b.onclick=()=>empieza('n',+b.dataset.n));const a=$('.niv.act');if(a)a.scrollIntoView({block:'center'})}

/* ---------- partida ---------- */
let P=null,oc=true,celdas=[],U=[],tam=40,hist=[],pistaAct=null,ultFrase=0;
function empieza(tipo,i){oc=true;const d=tipo==='d',c=d?G.cursoD:G.curso,a=d&&G.acum&&G.acum.i===i?G.acum:{ay:0,f:0,t:0};P=c&&c.tipo===tipo&&c.i===i&&c.v>0?c:{tipo,i,m:'',v:3,p:3,ay:a.ay,f:a.f,t:a.t};ir('juego')}
/* en el reto del día, repetir no borra ni el tiempo ni los fallos */
const suelta1=()=>{if(P.tipo==='d'){G.cursoD=null;if(!G.dia[hoy()])G.acum={i:P.i,ay:P.ay,f:P.f,t:P.t}}else G.curso=null;guarda()};
function monta(){const dos=P.tipo==='2',pq=P.tipo==='k',cod=dos||pq?P.cod:P.tipo==='n'?NIVELES[P.i]:DIARIOS[P.i%DIARIOS.length];P.reg=[...cod].map(Number);P.n=Math.sqrt(cod.length);if(!pq)P.sol=new Set(Motor.soluciones(P.n,P.reg,1)[0]);
 if(P.m.length!==cod.length)P.m='.'.repeat(cod.length);P.e=[...P.m];if(pq)K.lista();/* . vacío, x tachada, a tachada sola, m error, L Lucas */
 hist=[];pistaAct=null;oc=true;U=Motor.unidades(P.n,P.reg);tema(P.tipo==='n'?P.i/20|0:pq?(P.i/10|0)*2%9:dos?4:1);
 $('.tit').hidden=dos;$('#vidas').hidden=$('.herr').hidden=dos||pq;$('.hk').hidden=!pq;if(!pq)$('#bicho').hidden=true;$('#reloj').hidden=pq;$('#celdas').classList.toggle('kk',pq);if(pq)K.voz();if(dos)VOZ.pinta();D2.boton();$('#marcador').hidden=$('.caras').hidden=!dos;if(dos){D2.marcador();$$('.caras [data-cara]').forEach(b=>b.innerHTML=`<img src="${img(b.dataset.cara,1)}" alt="">`)}
 $('#nivTit').textContent=P.tipo==='n'||pq?'Nivel '+(P.i+1):'Reto del día';$('#reloj').textContent=mmss(P.t);vidas();$('#nPistas').textContent=P.p;
 const N=P.n;$('#celdas').style.gridTemplate=`repeat(${N},1fr)/repeat(${N},1fr)`;$('#celdas').innerHTML=P.e.map((_,k)=>`<button class="cel" data-k="${k}" tabindex="${k?-1:0}"></button>`).join('');celdas=$$('.cel');
 losas();mide();P.e.forEach((v,k)=>dibuja(k));
 const gs=$$('.losa'),orden=gs.map((g,i)=>i).sort(()=>Math.random()-.5);
 orden.forEach((g,i)=>{gs[g].animate([{transform:'translateY(-120vh) rotate(8deg)'},{transform:'none',offset:.62},{transform:'translateY(-3%)',offset:.78},{transform:'none'}],{duration:620,delay:240+i*60,fill:'backwards',easing:'ease-in'});setTimeout(()=>{if(pant==='juego')SON('losa',i)},620+i*60)});
 celdas.forEach(c=>c.animate([{opacity:0},{opacity:1}],{duration:200,delay:800+gs.length*60,fill:'backwards'}));
 coach('quieto');dice(pq?'¡Allá vamos!':dos?D2.lema():P.tipo==='n'&&P.i<3?['Toca una casilla para tacharla. Toca dos veces seguidas para aparcar a un '+S.personaje+'.','Un '+S.personaje+' por fila, por columna y por color. ¡Y no se pueden tocar!','Empieza por el color más pequeño: tiene menos sitios posibles.'][P.i]:P.tipo==='d'?'El reto de hoy. ¡Mismo tablero para todo el mundo!':['¿Dónde aparcamos hoy?','Busca primero el color más pequeño.','Con calma, que siempre hay una pista lógica.'][P.i%3]);
 setTimeout(()=>{if(dos)return D2.cuenta();if(pq)return pant==='juego'&&P.tipo==='k'&&K.arranca();oc=false;if(!G.tut)como(true)},900+gs.length*60)}
/* cada color es una sola losa con grosor, en su propia capa para que se mueva fluido */
function losas(){const N=P.n,r=P.reg,u=100,z=5,R=(x,y,w,h,q=24)=>`M${x+q} ${y}h${w-2*q}a${q} ${q} 0 0 1 ${q} ${q}v${h-2*q}a${q} ${q} 0 0 1-${q} ${q}h-${w-2*q}a${q} ${q} 0 0 1-${q}-${q}v-${h-2*q}a${q} ${q} 0 0 1 ${q}-${q}z`;
 let h='';for(let g=0;g<N&&r.includes(g);g++){let f='',hu='';for(let k=0;k<N*N;k++)if(r[k]===g){const x=k%N*u,y=(k/N|0)*u,d=k%N<N-1&&r[k+1]===g,b=k+N<N*N&&r[k+N]===g,l=u-2*z;f+=R(x+z,y+z,l,l);if(d)f+=R(x+z,y+z,l+u,l);if(b)f+=R(x+z,y+z,l,l+u);if(d&&b&&r[k+N+1]===g)f+=R(x+u-30,y+u-30,60,60,1);hu+=S.hueco==='boton'?`M${x+20} ${y+46}a30 30 0 1 0 60 0a30 30 0 1 0-60 0z`:R(x+13,y+13,74,74,S.hueco==='redondo'?37:18)}
  const p=`<path d="${f}"/>`;h+=`<svg class="losa" data-g="${g}" style="--c:${P.tono&&!P.colores?P.tono:COL[g]}" viewBox="0 0 ${N*u} ${N*u}"><g class="sombra" transform="translate(0 20)">${p}</g><g class="canto" transform="translate(0 10)">${p}</g><g class="cara">${p}</g><g class="hsom" transform="translate(0 7)"><path d="${hu}"/></g><g class="hueco"><path d="${hu}"/></g><path class="luz" d="${f}"/></svg>`}
 $('#losas').innerHTML=h;$$('.losa').forEach((e,g)=>{let x=0,y=0,c=0;r.forEach((q,k)=>{if(q===g){x+=k%N+.5;y+=(k/N|0)+.5;c++}});e.style.transformOrigin=`${x/c/N*100}% ${y/c/N*100}%`})}
const destello=(g,f=.55,ms=600)=>g.querySelector('.luz').animate([{opacity:f},{opacity:0}],{duration:ms});
function mide(){if(!P)return;const h=innerWidth>=innerHeight&&innerWidth>=640,a=$('#zonaTab');$('#tab').style.width=$('#tab').style.height='10px';
 const W=h?Math.min(innerWidth*.6,innerWidth-350):innerWidth-24,H=h?innerHeight-44:a.clientHeight-14,l=Math.floor(Math.min(W,H,760));tam=l/P.n;$('#tab').style.width=$('#tab').style.height=l+'px'}
addEventListener('resize',()=>pant==='juego'&&mide());
const X=c=>`<svg class="x ${c}" viewBox="0 0 24 24"><path d="M4 4 20 20"/><path d="M20 4 4 20"/></svg>`;
function dibuja(k,ret=0){const c=celdas[k],v=P.e[k];c.innerHTML=v==='L'?`<img src="${img('quieto',1)}" alt="">`:v==='x'?X(P.tipo==='2'&&P.q[k]!==D2.yo?'riv':''):v==='a'?X('auto'):v==='m'?X('mal'):'';
 if(P.tipo==='2'){c.classList.toggle('mio',v==='L'&&P.q[k]===D2.yo);c.classList.toggle('suyo',v==='L'&&P.q[k]!==D2.yo);if(v==='L')c.insertAdjacentHTML('beforeend',D2.chapa(P.q[k]))}
 if(ret)c.querySelectorAll('path').forEach((p,i)=>p.style.animationDelay=ret+i*90+'ms');
 c.setAttribute('aria-label',`Fila ${(k/P.n|0)+1}, columna ${k%P.n+1}, color ${P.reg[k]+1}, ${v==='L'?'Lucas':v==='.'?'vacía':'tachada'}`)}
const centro=k=>{const r=celdas[k].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.bottom]};
const puestos=()=>P.e.flatMap((v,k)=>v==='L'?[k]:[]);
function salva(){if(P.tipo==='2'||P.tipo==='k')return;P.m=P.e.join('');const{tipo,i,m,v,p,ay,f,t}=P;G[tipo==='d'?'cursoD':'curso']={tipo,i,m,v,p,ay,f,t};guarda()}
function vidas(rota){$('#vidas').setAttribute('aria-label',P.v+' '+S.vida.varias+' de 3');$('#vidas').innerHTML=[0,1,2].map(i=>VIDA[S.vida.dibujo](i<P.v).replace('class="@"',`class="${i<P.v?'':'gast'}" style="${i===P.v&&rota?'':'animation:none'}"`)).join('')}
let coachT;function coach(p,ms){const c=$('#coach');c.src=img(p);clearTimeout(coachT);if(p!=='quieto')c.animate([{transform:'none'},{transform:'scale(1.12,.88)'},{transform:'translateY(-12%) scale(.94,1.08)'},{transform:'none'}],{duration:420});if(ms)coachT=setTimeout(()=>c.src=img('quieto'),ms)}
function dice(t,ap){$('#frase').textContent=t;$('#bAplica').hidden=!ap;$('#bocadillo').animate([{scale:.94},{scale:1}],{duration:220,easing:'cubic-bezier(.2,2,.4,1)'})}
function limpiaPista(){pistaAct=null;$('#bAplica').hidden=true;celdas.forEach(c=>c.classList.remove('foco','quita'))}
const vista=k=>puestos().some(l=>Motor.ve(P.n,P.reg,l,k));
function tacha(k,v){if(P.tipo==='k')return false;if(P.tipo==='2'&&!D2.puedo())return false;if('Lm'.includes(P.e[k])||(P.e[k]==='x')===v)return false;if(P.e[k]==='a')return false;if(P.tipo==='2'){P.q[k]=D2.yo;D2.tacha(k,v)}hist.push([k,P.e[k]]);if(hist.length>300)hist.shift();P.e[k]=v?'x':'.';dibuja(k);SON(v?'x':'quita');return true}

function pon(k){if(P.tipo==='k')return K.toca(k);if(oc||P.e[k]==='L')return;if(P.tipo==='2')return D2.pon(k);if(P.e[k]==='m'||vista(k)){choca(k,false);return}
 if(pistaAct)limpiaPista();if(!P.sol.has(k)){fallo(k);return}coloca(k)}
function coloca(k){const dos=P.tipo==='2';P.e[k]='L';hist=hist.filter(h=>h[0]!==k);dibuja(k);const n=puestos().length,im=celdas[k].firstChild,fin=n===P.n;if(fin)oc=true;const yoP=P;
 celdas[k].style.zIndex=5;im.src=img('saltando',1);SON('baja');vib(12);
 im.animate([{transform:`translateY(-${tam*3.4}px) scale(1.5)`,opacity:0},{opacity:1,offset:.25},{transform:'translateY(0) scale(1)'}],{duration:330,easing:'cubic-bezier(.5,0,.9,.6)'});
 llamas(im,'saltando',340,1.5,60);
 setTimeout(()=>{if(!im.isConnected||P!==yoP)return;im.src=img('quieto',1);celdas[k].style.zIndex='';const[x,y,b]=centro(k),c=COL[P.reg[k]];
  if(S.blando){SON('boing');im.animate([{transform:'scale(1.7,.38)'},{transform:'scale(.72,1.36) translateY(-8%)'},{transform:'scale(1.3,.74)'},{transform:'scale(.88,1.14)'},{transform:'scale(1.08,.94)'},{transform:'none'}],{duration:900,easing:'ease-out'})}else im.animate([{transform:'scale(1.35,.62)'},{transform:'scale(.86,1.2) translateY(-10%)'},{transform:'scale(1.08,.93)'},{transform:'none'}],{duration:480,easing:'ease-out'});
  FX.humo(x,b-tam*.12,tam);FX.onda(x,y,tam*1.7,'#fff');FX.chispas(x,y,tam*.8,[c,'#fff'],14);SON('pon',n-1);vib(25);
  const g=$$('.losa')[P.reg[k]];g.animate([{transform:'none'},{transform:'translateY(1%) scale(.97)'},{transform:'scale(1.03)'},{transform:'none'}],{duration:420});destello(g);
  if((G.tacha||dos)&&P.tipo!=='k'){const R=k/P.n|0,Q=k%P.n;P.e.forEach((v,j)=>{if(v==='.'&&Motor.ve(P.n,P.reg,k,j)){P.e[j]='a';dibuja(j,60*Math.max(Math.abs((j/P.n|0)-R),Math.abs(j%P.n-Q)))}})}
  if(fin)gana();else if(P.tipo==='k')K.tras(k);else if(dos)coach(P.q[k]===D2.yo?'celebrando':'serio',1300);else{salva();if(n===P.n-1||(n===1?G.tacha||P.tipo!=='n'||P.i>2:Math.random()<.35)){coach('celebrando',1300);dice(n===P.n-1?'¡Solo falta uno!':['¡Aterrizaje perfecto!','¡Ahí, clavado!','¡Bien visto!','¡Ese era su sitio!'][n%4])}else if(!G.tacha&&P.tipo==='n'&&P.i<3)dice('Ahora tacha su fila, su columna, su color y lo que tiene pegado.');else dice('Quedan '+(P.n-n)+' por aparcar.')}},335)}
/* casilla que ya está vigilada por otro Lucas: se avisa y no gasta batería */
function choca(k){const q=puestos().filter(l=>Motor.ve(P.n,P.reg,l,k));SON('no');vib(30);celdas[k].animate([{translate:'0'},{translate:'-6px'},{translate:'6px'},{translate:'0'}],{duration:200});
 q.forEach(l=>{const i=celdas[l].querySelector('img');i&&i.animate([{transform:'none'},{transform:'translateY(-24%)'},{transform:'none'}],{duration:320,easing:'ease-out'})});dice(q.length?'Ahí no puede ser: ya vigila ese '+S.personaje+'. Este no cuenta como fallo.':'Ahí ya hemos probado y no era.')}
function fallo(k){P.v--;P.f++;estropea(k)}
function estropea(k){const dos=P.tipo==='2',mio=!dos||P.q[k]===D2.yo,yoP=P;P.e[k]='L';dibuja(k);const im=celdas[k].firstChild;P.e[k]='m';if(mio)oc=true;celdas[k].style.zIndex=5;im.src=img('golpeado',1);
 SON('baja');im.animate([{transform:`translateY(-${tam*3}px)`,opacity:0},{opacity:1,offset:.3},{transform:'none'}],{duration:240,easing:'ease-in'});
 setTimeout(()=>{if(P!==yoP)return;const[x,y]=centro(k);SON('mal');if(mio)vib([60,40,90]);celdas[k].classList.add('choca');FX.chispas(x,y,tam,['#ff3b4e','#ffd23f','#fff'],26);FX.onda(x,y,tam*1.5,'#ff3b4e');if(mio)$('#tab').classList.add('tiembla');if(!dos)vidas(true);coach(mio?'golpeado':'celebrando',1800);
  if(!dos)dice(P.v?'¡Ay! Ese no era su sitio. '+(P.v===1?'Me queda '+S.vida.una+'.':'Me quedan '+P.v+' '+S.vida.varias+'.'):'Me he quedado sin '+S.vida.varias+'…')},240);
 setTimeout(()=>{im.animate([{transform:'none',opacity:1},{transform:`translate(${tam*1.5}px,${tam*4}px) rotate(200deg)`,opacity:0}],{duration:420,easing:'ease-in',fill:'forwards'})},900);
 setTimeout(()=>{if(P!==yoP)return;celdas[k].classList.remove('choca');celdas[k].style.zIndex='';$('#tab').classList.remove('tiembla');dibuja(k);if(dos){if(mio&&P.vivo&&puestos().length<P.n)oc=false}else if(P.v<=0)pierde();else{oc=false;salva()}},1300)}

/* ---------- dedos ---------- */
let D=null,ult={k:-1,t:0};const T=$('#tab');
const enCelda=e=>{const r=T.getBoundingClientRect(),x=(e.clientX-r.left)/tam|0,y=(e.clientY-r.top)/tam|0;return e.clientX<r.left||e.clientY<r.top||x>=P.n||y>=P.n?-1:y*P.n+x};
T.addEventListener('pointerdown',e=>{if(oc||D||e.button)return;const k=enCelda(e);if(k<0)return;e.preventDefault();celdas[k].focus({preventScroll:true});if(P.tipo==='k'){K.toca(k);return}const t=performance.now();
 if(ult.k===k&&t-ult.t<380){ult.k=-1;pon(k);return}ult={k,t};
 if(P.e[k]==='L'){if(S.blando){SON('boing');celdas[k].firstChild.animate([{transform:'none'},{transform:'scale(1.5,.5)'},{transform:'scale(.85,1.2)'},{transform:'scale(1.08,.94)'},{transform:'none'}],{duration:620,easing:'ease-out'})}else celdas[k].firstChild.animate([{transform:'none'},{transform:'translateY(-26%) rotate(-8deg)'},{transform:'none'}],{duration:340,easing:'ease-out'});SON('salto',puestos().indexOf(k));return}
 if(P.tipo==='2'&&!D2.puedo())return D2.noToca();
 try{T.setPointerCapture(e.pointerId)}catch(_){}
 D={id:e.pointerId,k,v:P.e[k]==='.',mov:false};tacha(k,D.v);if('.x'.includes(P.e[k]))celdas[k].classList.add('carga');D.lar=setTimeout(()=>{celdas[k].classList.remove('carga');if(D){D=null;ult.k=-1;pon(k)}},430)});
T.addEventListener('pointermove',e=>{if(!D||e.pointerId!==D.id)return;const k=enCelda(e);if(k<0||k===D.k)return;clearTimeout(D.lar);celdas.forEach(c=>c.classList.remove('carga'));D.k=k;D.mov=true;ult.k=-1;if((P.e[k]==='.')===D.v)tacha(k,D.v)});
const suelta=e=>{if(!D||e.pointerId!==D.id)return;clearTimeout(D.lar);celdas.forEach(c=>c.classList.remove('carga'));D=null;salva();if(pistaAct&&!pistaAct.quita.some(k=>P.e[k]==='.')&&pistaAct.pon==null)limpiaPista()};
T.addEventListener('pointerup',suelta);T.addEventListener('pointercancel',suelta);T.addEventListener('contextmenu',e=>e.preventDefault());
T.addEventListener('keydown',e=>{if(oc)return;const k=celdas.indexOf(document.activeElement);if(k<0)return;const N=P.n,m={ArrowUp:-N,ArrowDown:N,ArrowLeft:k%N?-1:0,ArrowRight:k%N<N-1?1:0}[e.key];
 if(m!=null){e.preventDefault();celdas[k+m]&&celdas[k+m].focus()}else if(e.key===' '||e.key==='x'){e.preventDefault();tacha(k,P.e[k]==='.');salva()}else if(e.key==='Enter'||e.key==='l'){e.preventDefault();pon(k)}});

/* ---------- pistas ---------- */
const UN=u=>['la fila '+(u.i+1),'la columna '+(u.i+1),'este color'][u.t],linea=(e,l)=>(e?'las columnas ':'las filas ')+l.map(x=>x+1).join(', ').replace(/, (\d+)$/,' y $1');
function calcula(){const mal=P.e.findIndex((v,k)=>v==='x'&&P.sol.has(k));if(mal>=0)return{pon:null,quita:[],zona:[mal],mal,txt:'Esa casilla marcada no debería estar tachada. Yo la quitaría.'};
 const ps=new Set(puestos()),cand=P.e.map((v,k)=>v==='.'&&![...ps].some(l=>Motor.ve(P.n,P.reg,l,k))),d=Motor.deduce(P.n,P.reg,cand,ps,U);if(!d)return null;
 d.txt=d.tipo===1?`En ${UN(d.u)} solo queda un sitio libre. ${d.zona.some(k=>k!==d.pon&&P.e[k]==='.')?'Las demás casillas las tapa otro '+S.personaje+'.':'¡Ahí va un '+S.personaje+'!'}`:d.tipo===2?`En ${UN(d.u)} el ${S.personaje} irá en una casilla con borde blanco. Vaya en la que vaya, las oscuras quedan tapadas: táchalas.`:
  d.tipo===3?`Estos ${d.k} colores solo caben en ${linea(d.eje,d.lineas)}. Nadie más puede ir ahí: tacha las oscuras.`:`En ${linea(d.eje,d.lineas)} solo caben estos ${d.k} colores. Fuera de ahí no pueden ir: tacha las oscuras.`;return d}
$('#bPista').onclick=()=>{if(oc)return;if(pistaAct){celdas[pistaAct.zona[0]].animate([{scale:1},{scale:1.15},{scale:1}],{duration:300});return}
 if(P.p<=0){SON('no');dice('Ya no me quedan pistas en este nivel. ¡Tú puedes!');return}const d=calcula();if(!d)return;P.p--;P.ay++;$('#nPistas').textContent=P.p;SON('pista');pistaAct=d;coach('serio');
 (d.pon!=null?[d.pon]:d.zona).forEach(k=>celdas[k].classList.add('foco'));d.quita.forEach(k=>celdas[k].classList.add('quita'));dice(d.txt,true);salva()};
$('#bAplica').onclick=async()=>{const d=pistaAct;if(!d||oc)return;limpiaPista();coach('quieto');if(d.mal!=null)tacha(d.mal,false);else if(d.pon!=null)return pon(d.pon);else for(const k of d.quita){tacha(k,true);await espera(45)}dice('¡Hecho! Sigue tú.');salva()};
$('#bDeshacer').onclick=()=>{if(oc)return;const h=hist.pop();if(!h){SON('no');return}if('Lma'.includes(P.e[h[0]]))return $('#bDeshacer').onclick();P.e[h[0]]=h[1];dibuja(h[0]);SON('quita');salva()};
$('#bReinicia').onclick=()=>{if(oc)return;abre(`<h2>¿Empezar de cero?</h2><p>Se borra lo que llevas en este tablero.</p><div class="fila"><button class="btn claro" data-c>Seguir</button><button class="btn oro" id="pR">Reiniciar</button></div>`);$('#pR').onclick=repite};
function repite(){const{tipo,i}=P;suelta1();empieza(tipo,i)}

/* ---------- final ---------- */
async function gana(){oc=true;const dos=P.tipo==='2'||P.tipo==='k';if(P.tipo==='k'){K.calla();celdas.forEach(c=>c.classList.remove('apag','mira'))}if(!dos)suelta1();const L=puestos(),est=Math.max(1,3-P.f-Math.min(P.ay,2)),yo=P;let nl='';let mejor=false;
 if(P.tipo==='n'){const a=G.niv[P.i];mejor=!a||P.t<a[1];G.niv[P.i]=[Math.max(est,a?a[0]:0),a?Math.min(a[1],P.t):P.t]}
 else if(!dos&&!G.dia[hoy()]){G.dia[hoy()]=[est,P.t,P.f,P.ay];G.acum=null}
 if(!dos){nl=C2.nuevos();C2.sube()}guarda();const sigo=()=>pant==='juego'&&P===yo;coach('celebrando');dice(P.tipo==='k'?'¡Todos a por '+BICHOS[P.i]+'!':'¡TODOS APARCADOS!');
 await espera(480);if(!sigo())return;$$('.cel .x').forEach(x=>x.animate([{opacity:.3},{opacity:0,scale:.2}],{duration:300,fill:'forwards'}));
 const gs=$$('.losa');for(let i=0;i<L.length;i++){const im=celdas[L[i]].querySelector('img'),g=gs[P.reg[L[i]]];im.src=img('celebrando',1);celdas[L[i]].style.zIndex=6;SON('salto',i);const[x,y]=centro(L[i]);FX.chispas(x,y,tam*.7,[COL[P.reg[L[i]]],'#fff'],8);
  im.animate([{transform:'none'},{transform:'translateY(-55%) scale(.92,1.12)'},{transform:'scale(1.15,.85)'},{transform:'none'}],{duration:460,easing:'ease-out'});g.animate([{transform:'none'},{transform:'translateY(-4%) scale(1.04)'},{transform:'none'}],{duration:420,easing:'ease-out'});destello(g,.5,480);await espera(105)}
 await espera(420);if(!sigo())return;if(P.tipo==='k'){await K.asalto(L);if(sigo())K.final();return}SON('despega');vib([30,30,30,30,200]);$('#tab').classList.add('tiembla');
 L.forEach((k,i)=>{const im=celdas[k].querySelector('img');llamas(im,'celebrando',1900,1.8,60);const[x,,b]=centro(k);FX.humo(x,b,tam,7);
  im.animate([{transform:'none'},{transform:'translateY(6%) scale(1.12,.88)',offset:.18},{transform:`translateY(-${innerHeight*1.25}px) rotate(${(i%2?1:-1)*7}deg)`}],{duration:1250,delay:i*70,easing:'cubic-bezier(.6,0,.9,.5)',fill:'forwards'})});
 await espera(1150);if(!sigo())return;if(dos)return D2.activo&&D2.final();SON('gana');FX.confeti(innerWidth*.15,innerHeight*.75,70,COL);FX.confeti(innerWidth*.85,innerHeight*.75,70,COL);await espera(350);if(!sigo())return;
 const n=P.tipo==='n',ult=n&&P.i>=NIVELES.length-1,m=n&&P.i%20===19&&!ult;
 abre(`<img class="lucas" src="${img('celebrando')}" alt=""><h2>${ult?'¡LOS '+NIVELES.length+' COMPLETADOS!':m?'¡'+nomMundo(P.i/20|0)+' superado!':n?'¡Nivel '+(P.i+1)+' superado!':'¡Reto del día hecho!'}</h2><div class="grandes">${estrellas(est)}</div>
 <div class="datos"><span><b>${mmss(P.t)}</b>${n&&mejor?'mejor tiempo':'tiempo'}</span>${n?`<span><b>${mmss(G.niv[P.i][1])}</b>récord</span>`:`<span><b>${rachaViva()}</b>${rachaViva()===1?'día seguido':'días seguidos'}</span>`}</div>
 ${est<3?`<p>${P.f?'Sin fallos':'Sin pistas'} te llevas las 3 estrellas.</p>`:'<p>Perfecto: sin fallos y sin pistas.</p>'}
 ${nl}${n?'':'<button class="btn oro" id="pR">Ver el ranking de hoy</button>'}${!G.ses&&(!n||P.i%5===4)?'<button class="enl" id="pE">Entra para guardar tu progreso y salir en el ranking</button>':''}${n&&!ult?'<button class="btn oro grande" id="pS"><b>SIGUIENTE</b></button>':''}<div class="fila"><button class="btn claro" id="pI">Inicio</button><button class="btn claro" id="pC">Compartir</button>${n?'<button class="btn claro" id="pO">Repetir</button>':''}</div>`,true);
 $('#panel .lucas').animate([{transform:'translateY(-70vh)'},{transform:'none',offset:.6},{transform:'scale(1.15,.82)',offset:.72},{transform:'none'}],{duration:800,easing:'ease-in'});
 $$('#panel .grandes .on').forEach((s,i)=>{s.style.animationDelay=.55+i*.28+'s';setTimeout(()=>{if(!s.isConnected)return;SON('estrella',i);const r=s.getBoundingClientRect();FX.chispas(r.left+r.width/2,r.top+r.height/2,34,['#ffc93c','#fff'],14)},750+i*280)});
 const sg=$('#pS');if(sg)sg.onclick=()=>empieza('n',P.i+1);$('#pI').onclick=()=>ir('inicio');if($('#pE'))$('#pE').onclick=()=>ir('inicio').then(()=>C2.acceso('crear'));if($('#pR'))$('#pR').onclick=()=>ir('ranking',()=>C2.cual('reto'));if(n)$('#pO').onclick=repite;$('#pC').onclick=()=>compartir(n?`He superado el nivel ${P.i+1} de LUCASDOKU en ${mmss(P.t)}. ¿Me ganas?`:`Reto del día de LUCASDOKU hecho en ${mmss(P.t)}. ¿Me ganas?`)}
function pierde(){suelta1();SON('pierde');abre(`<img class="lucas" src="${img('golpeado')}" alt=""><h2>Sin ${S.vida.varias}</h2><p>Llevabas ${puestos().length} de ${P.n} aparcados. Siempre hay una casilla que sale por lógica: si dudas, pide pista.</p><button class="btn oro grande" id="pO"><b>OTRA VEZ</b></button><button class="btn claro" id="pI">Inicio</button>`,true);$('#pO').onclick=repite;$('#pI').onclick=()=>ir('inicio')}

/* ---------- paneles ---------- */
let fijo=false;function abre(h,f){fijo=!!f;if(apagaFuego){apagaFuego();apagaFuego=null}$('#panel').hidden=true;$('#panel').innerHTML=h;void $('#panel').offsetWidth;$('#panel').hidden=$('#velo').hidden=false;$('#panel').scrollTop=0;$$('#panel [data-c]').forEach(b=>b.onclick=()=>{SON('toca');cierra()})}
function cierra(){$('#panel').hidden=$('#velo').hidden=true;enciende()}
$('#velo').onclick=()=>{if(!fijo)cierra()};
function mini(cs,ls,xs=[],ws=[]){let s='<svg viewBox="0 0 92 92">';cs.forEach((c,i)=>s+=`<rect x="${i%3*31+1}" y="${(i/3|0)*31+1}" width="28" height="28" rx="8" fill="${COL[c]}"/>`);[...xs,...ws].forEach(i=>s+=`<path d="M${i%3*31+10} ${(i/3|0)*31+10}l10 10m0-10-10 10" stroke="${ws.includes(i)?'#fff':'#0a2e36'}" stroke-opacity="${ws.includes(i)?1:.65}" stroke-width="3.5" stroke-linecap="round"/>`);ls.forEach(i=>s+=`<image href="${img('quieto_p')}" x="${i%3*31+2}" y="${(i/3|0)*31}" width="26" height="29"/>`);return s+'</svg>'}
function como(primera,dos,vuelve){G.tut=1;guarda();const n=S.personaje;
 abre(`<h2>Cómo se juega</h2><div class="pest" role="tablist"><button role="tab" aria-selected="${!dos}">Un jugador</button><button role="tab" aria-selected="${!!dos}">Multijugador</button></div>
 ${dos?`<div class="regla">${mini([0,0,3,0,3,3,8,8,3],[3],[0,1])}<p>De 2 a 4 jugadores en <b>el mismo tablero</b>. Las reglas son las mismas que con un jugador.</p></div>
 <div class="regla"><div class="ptsr"><b>+1</b><b class="neg">−1</b></div><p>Quien aparca a un ${n} se lleva <b>un punto</b>. Si fallas, <b>pierdes un punto</b>, y puedes quedarte en negativo.</p></div>
 <div class="regla">${mini([5,5,5,5,5,5,5,5,5],[],[0,4],[2,6])}<p>Ves lo que tachan los demás: <b>lo tuyo en oscuro y lo suyo en blanco</b>. ¡Ojo, pueden tachar mal para despistarte!</p></div>
 <p><b>Todos a la vez</b>: sin turnos, el punto es del más rápido.<br><b>Por turnos</b>: en tu turno tacha lo que quieras. Cuando aparcas a uno, aciertes o no, le toca al siguiente. Si no lo ves claro, pulsa <b>Pasar turno</b>. Hay un tiempo por turno: si se acaba, pasa solo. La siguiente partida la empieza quien ha ganado.</p>
 <p>Uno pulsa <b>Multijugador › Crear partida</b> y los demás escanean el QR. Al llenar el tablero gana quien tenga más puntos, y se van contando las partidas que gana cada uno. No hay pistas ni ${S.vida.varias}.</p><p>Si sois dos y los dos encendéis el <b>altavoz</b>, podéis hablar mientras jugáis.</p>`:
 `<div class="regla">${mini([5,5,5,5,5,5,5,5,5],[1],[0,2,4,7])}<p>Un solo ${n} en cada <b>fila</b> y en cada <b>columna</b>.</p></div>
 <div class="regla">${mini([0,0,3,0,3,3,8,8,3],[3],[0,1])}<p>Un solo ${n} en cada <b>color</b>.</p></div>
 <div class="regla">${mini([2,2,2,2,2,2,2,2,2],[4],[0,1,2,3,5,6,7,8])}<p>No se pueden <b>tocar</b>, ni en diagonal.</p></div>
 <p><b>Un toque</b>: tachar. Arrastra para tachar varias.<br><b>Dos toques</b> o mantener pulsado: aparcar a ${n}.</p><p>Tienes 3 ${S.vida.varias}: cada fallo gasta ${S.vida.gasta}. Sin fallos ni pistas, 3 estrellas.</p>`}
 <button class="btn oro grande" id="cOk"><b>${primera?'¡VAMOS!':'ENTENDIDO'}</b></button>`,!!vuelve);
 $$('.pest button').forEach((b,i)=>b.onclick=()=>{SON('toca');como(primera,!!i,vuelve)});$('#cOk').onclick=()=>{SON('toca');vuelve?vuelve():cierra()}}
function ajustes(){const s=(k,t,d)=>`<button class="sw" role="switch" aria-checked="${!!G[k]}" data-k="${k}"><span>${t}<small>${d}</small></span><i></i></button>`;
 abre(`<h2>Ajustes</h2><button class="sw" id="aSk"><span>Skins<small>Personaje y estilo del juego</small></span><em>${S.nombre} ›</em></button>${s('son','Sonido','Efectos del juego')}${s('vib','Vibración','Solo en móviles que la tengan')}${s('tacha','Tachar solo','Al aparcar se tachan las casillas que tapa')}<button class="btn oro" data-c>Listo</button>`);
 $('#aSk').onclick=()=>{SON('toca');skins()};$$('.sw[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;G[k]=G[k]?0:1;b.setAttribute('aria-checked',!!G[k]);guarda();SON('toca');if(k==='vib')vib(40)})}
/* instalar: el aviso de Chrome se recoge en index.html (window.avisoInst) y puede tardar unos 30 s en llegar la primera vez */
const puesta=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone;
async function lanzaInst(){const e=window.avisoInst;window.avisoInst=null;cierra();try{await e.prompt();await e.userChoice}catch(x){}}
addEventListener('appinstalled',()=>{window.avisoInst=null;SON('gana');abre('<h2>¡Instalado!</h2><p>Ya tienes LUCASDOKU con tus aplicaciones.</p><button class="btn oro" data-c>Genial</button>')});
async function instalar(){if(puesta())return abre('<h2>Instalar</h2><p>Ya lo tienes instalado: lo estás usando.</p><button class="btn oro" data-c>Entendido</button>');
 if(window.avisoInst)return lanzaInst();
 const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),fin=(t,b='')=>abre(`<h2>Instalar</h2>${t}${b}<button class="btn ${b?'claro':'oro'}" data-c>Entendido</button>`),mano='<p>Abre el menú ⋮ de tu navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».</p>';
 if(ios)return fin('<p>1. Abre el juego en Safari.<br>2. Pulsa el botón Compartir.<br>3. Elige «Añadir a pantalla de inicio».</p>');
 if(/Android/.test(ua)&&/; wv\)|FBAN|FBAV|Instagram|Line\//.test(ua))return fin('<p>Estás dentro de otra aplicación y desde aquí no se puede instalar.</p>',`<a class="btn oro grande" href="intent://puntofibra.github.io/lucasdoku/#Intent;scheme=https;package=com.android.chrome;end"><b>ABRIR EN CHROME</b></a>`);
 if(!('onbeforeinstallprompt'in window))return fin(mano);
 try{if((await navigator.getInstalledRelatedApps()).length)return fin('<p>Ya lo tienes instalado. Búscalo entre tus aplicaciones: se llama «Lucasdoku».</p>')}catch(x){}
 abre('<h2>Instalar</h2><div id="iE"><div class="rueda"></div><p>Preparando la instalación. La primera vez Chrome tarda hasta medio minuto. No cierres esta ventana.</p></div><button class="btn claro" data-c>Ahora no</button>');
 for(let n=0;n<90;n++){await espera(500);const e=$('#iE');if(!e||$('#panel').hidden)return;
  if(window.avisoInst){SON('pista');e.innerHTML='<p>¡Listo!</p><button class="btn oro grande" id="iB" style="width:100%"><b>INSTALAR</b></button>';$('#iB').onclick=()=>window.avisoInst?lanzaInst():instalar();return}}
 const e=$('#iE');if(e)e.innerHTML='<p>Chrome no ha ofrecido la instalación. Puede que ya lo tengas instalado: míralo entre tus aplicaciones.</p>'+mano}
function compartir(t){t=(typeof t==='string'?t:'¿Eres capaz de aparcar a todos los Lucas? Juega a LUCASDOKU:')+' '+URLJ;if(navigator.share)navigator.share({text:t}).catch(()=>{});else open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')}
$$('[data-a]').forEach(b=>b.onclick=()=>{SON('toca');({instalar,compartir,ajustes})[b.dataset.a]()});
$$('[data-ir]').forEach(b=>b.onclick=()=>ir(b.dataset.ir));
$('#bJugar').onclick=()=>{const c=G.curso;empieza('n',c&&c.tipo==='n'&&c.v>0?c.i:siguiente())};
$('#bDobles').onclick=()=>{SON('toca');D2.menu()};$$('.caras [data-cara]').forEach(b=>b.onclick=()=>P&&P.vivo&&D2.cara(b.dataset.cara));$('#bHablar').onclick=()=>VOZ.cambia();$('#bPasa').onclick=()=>D2.pasa();
$('#bPeques').onclick=()=>ir('peques');$('#kJ').onclick=()=>K.seguir();$('#kAl').onclick=()=>{SON('toca');K.album()};$('#kR').onclick=()=>K.pista();$('#coach').onclick=()=>{if(P&&P.tipo==='k'&&!oc)K.repite()};$('#kN').onclick=()=>{if(!oc)K.empieza(P.i)};$$('.bVoz').forEach(b=>b.onclick=()=>K.cambiaVoz());
$('#bDiario').onclick=()=>G.dia[hoy()]?ir('ranking',()=>C2.cual('reto')):empieza('d',numDia());
$('#bRanking').onclick=()=>ir('ranking');$('#bLogros').onclick=()=>ir('logros');$('#bCuenta').onclick=()=>{SON('toca');G.ses?C2.perfil():C2.acceso()};$$('#rkPest button').forEach(b=>b.onclick=()=>{SON('toca');C2.cual(b.dataset.c)});
$('#bNiveles').onclick=()=>ir('niveles');$('#bComo').onclick=()=>{SON('toca');como()};
$('#bAtras').onclick=()=>{if(P.tipo==='k'){K.calla();return ir('peques')}if(P.tipo==='2')return D2.salir();if(oc&&$('#panel').hidden&&puestos().length===P.n)return;if(P.v>0&&puestos().length<P.n)salva();ir(P.tipo==='n'?'niveles':'inicio')};
setInterval(()=>{if(pant==='juego'&&P&&P.e&&!oc&&!document.hidden&&$('#panel').hidden){P.t++;$('#reloj').textContent=mmss(P.t);if(P.t%5===0)salva();
 const l=puestos();if(l.length&&P.t%4===0){const i=celdas[l[Math.random()*l.length|0]].querySelector('img');i&&i.animate([{transform:'none'},{transform:'rotate(-7deg)'},{transform:'rotate(7deg)'},{transform:'none'}],{duration:600})}}},1000);
/* se actualiza solo, nunca a mitad de partida */
async function mira(){try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'}),v=(await r.json()).v;if(v!==VER&&pant==='inicio'&&$('#panel').hidden&&!D2.activo&&sessionStorage.getItem('act')!==v){sessionStorage.setItem('act',v);location.replace('./?r='+v)}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&pant==='inicio')pinta('inicio')});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
/* arranca cuando ya está cargado dobles.js */
addEventListener('DOMContentLoaded',()=>{if(!G.log)G.log=C2.logrados();pinta('inicio');C2.sube();const c=(new URLSearchParams(location.search).get('dobles')||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);if(c.length===4){history.replaceState(null,'',location.pathname);D2.invitado(c)}});
