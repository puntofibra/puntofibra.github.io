/* COLONIA LUCAS · FuturMovil · fases 1 y 2 */
const $=q=>document.querySelector(q),VER='3',URLJ='https://puntofibra.github.io/colonialucas/';
const W=1500,H=1800,cv=$('#c'),g=cv.getContext('2d');
if(typeof migra==='undefined'){location.replace('./?r='+Date.now());throw new Error('Actualizando')}
let BAT=null,S,cam={x:750,y:930,k:.6},vw,vh,dpr,jugando=false,abierto=null,part=[],flot=[],met=null,proxMet=0,abriendo={},reloj=0,ultT=Date.now();
const ahora=()=>{ultT=Math.max(ultT,Date.now());return ultT};
try{S=JSON.parse(localStorage.getItem('colonialucas'))}catch(e){}
if(!S||S.v!==1)S=nuevo(ahora());
migra(S);
ultT=Math.max(Date.now(),Math.min(S.ult||0,Date.now()+36e5));
const guarda=()=>{S.ult=ahora();try{localStorage.setItem('colonialucas',JSON.stringify(S))}catch(e){}};
const fmt=n=>{n=Math.floor(n);return n<1e4?n.toLocaleString('es-ES'):n<1e6?(n/1e3).toFixed(n<1e5?1:0).replace('.',',')+' k':(n/1e6).toFixed(1).replace('.',',')+' M'};
const tiempo=s=>{s=Math.max(0,Math.ceil(s));const h=s/3600|0,m=s%3600/60|0;return h?h+' h '+m+' min':m?m+' min '+s%60+' s':s+' s'};
const aviso=t=>{const d=document.createElement('div');d.textContent=t;$('#avisos').append(d);setTimeout(()=>d.remove(),3000)};
/* sonido sintetizado */
let ac;function son(n){if(!S.son)return;try{ac=ac||new(window.AudioContext||webkitAudioContext)();ac.resume();
 const N={toca:[[440,.05]],coge:[[660,.07],[990,.09]],obra:[[180,.08],[140,.08],[220,.12]],sube:[[523,.1],[659,.1],[784,.1],[1047,.25]],no:[[190,.12],[150,.15]],met:[[300,.05],[600,.05],[1200,.15]]}[n];let t=ac.currentTime;
 for(const[f,d]of N){const o=ac.createOscillator(),v=ac.createGain();o.type=n==='obra'||n==='no'?'square':'triangle';o.frequency.value=f;v.gain.setValueAtTime(.12,t);v.gain.exponentialRampToValueAtTime(.001,t+d+.08);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+d+.1);t+=d}}catch(e){}}
/* imágenes */
const I={};for(const n of['base','generador','chatarreria','mina','almacen','taller','laboratorio','hangar','r_ch','r_en','r_cr','lucas_anda','obrero','boti','cohete','meteoro','roca','cristales']){I[n]=new Image;I[n].src='img/'+n+'.webp'}
const ok=i=>i.complete&&i.naturalWidth;
/* azar fijo para que el planeta sea siempre igual */
let sem=7;const az=()=>(sem=(sem*16807)%2147483647)/2147483647;
const lienzo=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const suelo=lienzo(W,H),niebla=lienzo(W/2,H/2),nube=lienzo(W/2,H/2);
(function pintaSuelo(){const x=suelo.getContext('2d');const gr=x.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#dc8d58');gr.addColorStop(.5,'#cf7a4b');gr.addColorStop(1,'#bb6541');x.fillStyle=gr;x.fillRect(0,0,W,H);
 for(let i=0;i<70;i++){x.fillStyle=az()>.5?'#e9a26a30':'#9c4d3330';x.beginPath();x.ellipse(az()*W,az()*H,60+az()*170,20+az()*60,az()*.6-.3,0,7);x.fill()}
 x.lineCap='round';for(let i=0;i<150;i++){const a=az()*W,b=az()*H,l=30+az()*70;x.strokeStyle='#a3553844';x.lineWidth=3;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+l/2,b-10,a+l,b);x.stroke()}
 const cam_=(a,b,c,d)=>{for(const[w,co]of[[46,'#a5573a'],[36,'#e6aa75']]){x.strokeStyle=co;x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo((a+c)/2+(b-d)*.08,(b+d)/2+(c-a)*.08,c,d);x.stroke()}};
 for(const p of PARC)if(p.id!=='base'){const z=ZONAS[p.z];p.z?cam_(p.x,p.y+10,z.x,z.y+40):cam_(p.x,p.y+10,750,900)}for(const z of ZONAS.slice(1))cam_(750,900,z.x,z.y+40);
 for(let i=0;i<34;i++){const a=az()*W,b=az()*H,r=16+az()*34;if(PARC.some(p=>Math.hypot(p.x-a,p.y-b)<130))continue;x.fillStyle='#96492f';x.beginPath();x.ellipse(a,b,r,r*.5,0,0,7);x.fill();x.fillStyle='#b9653f';x.beginPath();x.ellipse(a,b+r*.12,r*.82,r*.36,0,0,7);x.fill();x.strokeStyle='#f0b581';x.lineWidth=3;x.beginPath();x.ellipse(a,b,r,r*.5,0,.2,2.9);x.stroke()}
 for(const p of PARC){x.fillStyle='#a5573a';x.beginPath();x.ellipse(p.x,p.y+6,88,36,0,0,7);x.fill();x.fillStyle='#d9c3a5';x.beginPath();x.ellipse(p.x,p.y,86,34,0,0,7);x.fill();x.strokeStyle='#8f7a63';x.lineWidth=3;x.setLineDash([12,9]);x.beginPath();x.ellipse(p.x,p.y,72,27,0,0,7);x.stroke();x.setLineDash([])}
 const n=nube.getContext('2d');n.fillStyle='#e8bd8d';n.fillRect(0,0,W/2,H/2);for(let i=0;i<420;i++){const a=az()*W/2,b=az()*H/2,r=24+az()*46;n.fillStyle='#c48d6266';n.beginPath();n.arc(a,b+7,r,0,7);n.fill();n.fillStyle=az()>.5?'#f3d3a8':'#ebc496';n.beginPath();n.arc(a,b,r,0,7);n.fill()}})();
const ROCAS=[];for(let i=0;i<46;i++){const x=az()*W,y=az()*H,s=.5+az()*.8;if(!PARC.some(p=>Math.hypot(p.x-x,(p.y-y)*1.3)<150)&&Math.hypot(626-x,1080-y)>90&&Math.hypot(750-x,930-y)>90)ROCAS.push({x,y,s,c:az()>.72})}
function pintaNiebla(){const x=niebla.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,W/2,H/2);x.drawImage(nube,0,0);x.globalCompositeOperation='destination-out';
 for(const i of S.z){const z=ZONAS[i],r=z.r/2*(abriendo[i]??1);if(r<2)continue;const q=x.createRadialGradient(z.x/2,z.y/2,r*.8,z.x/2,z.y/2,r*1.12);q.addColorStop(0,'#000');q.addColorStop(1,'#0000');x.fillStyle=q;x.fillRect(0,0,W/2,H/2)}}
pintaNiebla();
/* personajes */
const lucas={x:750,y:950,tx:750,ty:950,d:1,e:0,esp:2},botis=[];let globo=null;
const FRASES=['¡Esto ya parece una colonia!','Si te vas, seguimos trabajando.','He visto algo caer del cielo…','¿Y si subimos el Generador?','Mis cañones propulsores están a punto.','Entre las nubes de arena hay más terreno.','¡Mis amigos y yo estamos listos para combatir!'];
function destino(o){const z=ZONAS[S.z[Math.random()*S.z.length|0]],a=Math.random()*7,r=Math.random()*z.r*.62;o.tx=z.x+Math.cos(a)*r;o.ty=z.y+Math.sin(a)*r*.8}
function mueve(o,dt,v){const dx=o.tx-o.x,dy=o.ty-o.y,d=Math.hypot(dx,dy);if(d<5){o.e=0;if((o.esp-=dt)<0){o.esp=2+Math.random()*5;destino(o)}}else{o.e=1;o.x+=dx/d*v*dt;o.y+=dy/d*v*dt;if(Math.abs(dx)>3)o.d=dx<0?-1:1}}
/* cámara */
function talla(){dpr=Math.min(2,devicePixelRatio||1);vw=innerWidth;vh=innerHeight;cv.width=vw*dpr;cv.height=vh*dpr;limita()}
const kMin=()=>Math.max(vw/W,vh/H);
function limita(){cam.k=Math.min(1.7,Math.max(kMin(),cam.k));const a=vw/2/cam.k,b=vh/2/cam.k;cam.x=Math.min(W-a,Math.max(a,cam.x));cam.y=Math.min(H-b,Math.max(b,cam.y))}
addEventListener('resize',talla);cam.k=Math.min(1,Math.max(.62,innerWidth/800));talla();
const mundo=(x,y)=>[(x-vw/2)/cam.k+cam.x,(y-vh/2)/cam.k+cam.y];
const dedos=new Map();let mov=0,pin=0;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);dedos.set(e.pointerId,[e.clientX,e.clientY]);if(dedos.size===1)mov=0;else mov=99;pin=0};
cv.onpointermove=e=>{const p=dedos.get(e.pointerId);if(!p||!jugando||BAT)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
 cam.x-=dx/cam.k/dedos.size;cam.y-=dy/cam.k/dedos.size;mov+=Math.abs(dx)+Math.abs(dy);
 if(dedos.size===2){const[a,b]=[...dedos.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin)zoom(d/pin,(a[0]+b[0])/2,(a[1]+b[1])/2);pin=d}limita()};
cv.onpointerup=e=>{dedos.delete(e.pointerId);pin=0;if(jugando&&!BAT&&!dedos.size&&mov<10)toca(...mundo(e.clientX,e.clientY))};
cv.onpointercancel=e=>{dedos.delete(e.pointerId);pin=0};
function zoom(f,x,y){const a=mundo(x,y);cam.k=Math.min(1.7,Math.max(kMin(),cam.k*f));const b=mundo(x,y);cam.x+=a[0]-b[0];cam.y+=a[1]-b[1];limita()}
cv.addEventListener('wheel',e=>{e.preventDefault();if(jugando&&!BAT)zoom(Math.exp(-e.deltaY*.0012),e.clientX,e.clientY)},{passive:false});
for(const e of['gesturestart','dblclick'])document.addEventListener(e,x=>x.preventDefault());
const alto=p=>{const T=TIPOS[p.t],i=I[T.img];return ok(i)?T.w*i.naturalHeight/i.naturalWidth:T.w};
function toca(x,y){
 if(met&&met.t<=0&&Math.hypot(met.x-x,met.y-20-y)<75)return cogeMet();
 if(Math.abs(x-lucas.x)<42&&y>lucas.y-100&&y<lucas.y+15){globo={t:4,x:FRASES[Math.random()*FRASES.length|0]};return son('toca')}
 const vis=PARC.filter(p=>S.z.includes(p.z)).sort((a,b)=>b.y-a.y);
 for(const p of vis)if(lv(S,p.id)||S.b[p.id]){const h=alto(p);if(guardado(S,p,ahora())>=1&&Math.abs(x-p.x)<42&&y>p.y-h-52&&y<p.y-h+34)return coge(p)}
 for(const p of vis){const h=S.b[p.id]?alto(p):60;if(Math.abs(x-p.x)<85&&y>p.y-h&&y<p.y+42){son('toca');return edificio(p)}}
 const i=ZONAS.findIndex((z,i)=>i&&!S.z.includes(i)&&Math.hypot(z.x-x,z.y-y)<z.r*.85);if(i>0&&!S.z.some(j=>Math.hypot(ZONAS[j].x-x,ZONAS[j].y-y)<ZONAS[j].r*.95)){son('toca');zona(i)}}
function chispas(x,y,c,n=14){for(let i=0;i<n;i++)part.push({x,y,vx:(Math.random()-.5)*230,vy:-60-Math.random()*190,t:.8,c,r:3+Math.random()*5,g:420})}
function coge(p,mudo){const n=recoge(S,p,ahora());if(!n)return 0;const r=TIPOS[p.t].p[0];flot.push({x:p.x,y:p.y-alto(p)-10,t:1.3,x_:'+'+fmt(n),r});if(!mudo){son('coge');guarda();pinta()}return n}
function cogeMet(){const l=lv(S,'base'),cr=Math.round(6*Math.pow(1.6,l-1)),ch=Math.round(45*Math.pow(1.6,l-1));S.cr+=cr;S.ch+=ch;S.met++;chispas(met.x,met.y,'#4db8ff',26);flot.push({x:met.x,y:met.y-60,t:1.5,x_:'+'+fmt(cr),r:'cr'},{x:met.x,y:met.y-20,t:1.5,x_:'+'+fmt(ch),r:'ch'});met=null;proxMet=80+Math.random()*80;son('met');guarda();pinta()}
/* paneles */
function abrePanel(h,f){$('#panel').innerHTML='<button class="x" aria-label="Cerrar">✕</button>'+h;$('#panel').hidden=$('#fondoPanel').hidden=false;$('#panel .x').onclick=cierra;abierto=f||null}
function cierra(){$('#panel').hidden=$('#fondoPanel').hidden=true;abierto=null}$('#fondoPanel').onclick=cierra;addEventListener('keydown',e=>e.key==='Escape'&&cierra());
const costeH=c=>'<div class="coste">'+Object.keys(c).map(k=>`<span class="${S[k]<c[k]?'no':''}"><img src="img/r_${k}.webp" alt="${RES[k]}">${fmt(c[k])}</span>`).join('')+'</div>';
function edificio(p){const T=TIPOS[p.t],l=lv(S,p.id),b=S.b[p.id],m=motivo(S,p),t=ahora();
 let h=`<div class="cab"><img src="img/${T.img}.webp" alt=""><div><h2>${T.n}</h2>${l?'Nivel '+l:'Sin construir'}</div></div><p>${T.d}</p>`;
 if(T.p)h+=`<div class="dato">Producción por minuto<b>${l?fmt(ritmo(S,p)):0}${l<MAX?' → '+fmt(ritmo(S,p,l+1)):''}</b></div>`;
 if(p.t==='alm')h+=`<div class="dato">Horas trabajando sin ti<b>${horas(S)} h${l<MAX?' → '+(horas(S)+1)+' h':''}</b></div>`;
 if(b&&b.up){const c=prisa(b,t);h+=`<div class="dato">Obra en marcha<b id="cuenta">${tiempo((b.up-t)/1e3)}</b></div><button class="btn" id="prisa" ${S.cr<c?'disabled':''}>${c?'Terminar ya: '+c+' cristales':'Terminar gratis'}</button>`}
 else if(l<MAX)h+=`<div class="dato">Duración de la obra<b>${tiempo(dura(S,p,l))}</b></div>${costeH(coste(p,l))}<button class="btn" id="subir" ${m?'disabled':''}>${m||(l?'Subir al nivel '+(l+1):'Construir')}</button>`;
 else h+='<p><b>Nivel máximo alcanzado.</b></p>';
 abrePanel(h,()=>edificio(p));
 if($('#subir'))$('#subir').onclick=()=>{if(obra(S,p,ahora())){son('obra');chispas(p.x,p.y-20,'#e6aa75',18);guarda();pinta();cierra()}else son('no')};
 if($('#prisa'))$('#prisa').onclick=()=>{const q=S.b[p.id];if(!q||!q.up)return cierra();const c=prisa(q,ahora());if(S.cr<c)return son('no');S.cr-=c;q.up=ahora();cierra();paso()}}
function zona(i){const z=ZONAS[i],falta=lv(S,'base')<z.b,m=falta?'Necesitas el Centro de mando a nivel '+z.b:puede(S,z.c)?'':'Te faltan recursos';
 abrePanel(`<h2>${z.n}</h2><p>Una tormenta de arena cubre esta zona. Despéjala para construir aquí: ${PARC.filter(p=>p.z===i).map(p=>TIPOS[p.t].n).join(', ')}.</p>${costeH(z.c)}<button class="btn" id="abrir" ${m?'disabled':''}>${m||'Despejar la tormenta'}</button>`,()=>zona(i));
 $('#abrir').onclick=()=>{if(!abre(S,i))return son('no');abriendo[i]=0;son('sube');guarda();pinta();cierra();aviso('¡'+z.n+' despejado!'.replace('despejado',/Meseta|Dunas/.test(z.n)?(z.n[0]==='D'?'despejadas':'despejada'):'despejado'))}}
const hoy=()=>{const d=new Date(ahora());return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const ayer=()=>{const d=new Date(ahora());d.setDate(d.getDate()-1);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function regaloP(){const ya=S.dia===hoy(),r=ya?S.racha:S.dia===ayer()?S.racha+1:1,d=(r-1)%7,q=regalo(S,d);
 abrePanel(`<h2>Regalo diario</h2><p>${ya?'Ya has recogido el de hoy. Vuelve mañana para no perder la racha.':'Entra cada día: el séptimo es el mejor.'}</p><div class="dias">${[0,1,2,3,4,5,6].map(i=>`<div class="${i<d||(ya&&i===d)?'ya':i===d?'hoy':''}">${i+1}</div>`).join('')}</div>${ya?'':'<p>Hoy te llevas '+Object.keys(q).map(k=>fmt(q[k])+' de '+RES[k]).join(', ')+'.</p><button class="btn" id="cogeR">Recoger regalo</button>'}`);
 if(!ya)$('#cogeR').onclick=()=>{if(S.dia===hoy())return;S.dia=hoy();S.racha=r;for(const k in q)S[k]+=q[k];son('sube');guarda();pinta();regaloP()}}
function ajustes(){abrePanel(`<h2>Ajustes</h2><p>La partida se guarda en este dispositivo. Las cuentas y el ranking llegarán con la fase online.</p><button class="btn sec" id="aS">Sonido: ${S.son?'activado':'apagado'}</button><button class="btn sec" id="aI">Instalar el juego</button><button class="btn sec" id="aC">Compartir</button><button class="btn sec" id="aB">Empezar de cero</button>`);
 $('#aS').onclick=()=>{S.son=S.son?0:1;guarda();ajustes();son('toca')};$('#aI').onclick=instalar;$('#aC').onclick=compartir;
 $('#aB').onclick=()=>{abrePanel('<h2>¿Empezar de cero?</h2><p>Se borrará toda tu colonia y no se puede recuperar.</p><button class="btn sec" id="no">Cancelar</button><button class="btn" id="si">Borrar mi colonia</button>');$('#no').onclick=ajustes;$('#si').onclick=()=>{S=migra(nuevo(ahora()));abriendo={};pintaNiebla();guarda();pinta();cierra()}}}
let inst;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e});
function instalar(){if(inst){inst.prompt();inst=null;return}const ios=/iPhone|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 abrePanel('<h2>Instalar</h2>'+(matchMedia('(display-mode:standalone)').matches?'<p>Ya lo tienes instalado.</p>':ios?'<p>1. Abre el juego en Safari.<br>2. Pulsa el botón Compartir.<br>3. Elige «Añadir a pantalla de inicio».</p>':'<p>Abre el menú de tu navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».</p>'))}
function compartir(){const t='¡Estoy levantando una colonia de robots en COLONIA LUCAS! Juega aquí: '+URLJ;if(navigator.share)navigator.share({text:t}).catch(()=>{});else open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')}
document.querySelectorAll('[data-a]').forEach(b=>b.onclick=b.dataset.a==='instalar'?instalar:compartir);
$('#bRegalo').onclick=regaloP;$('#bAjustes').onclick=ajustes;
$('#bTodo').onclick=()=>{let n=0;for(const p of PARC)n+=coge(p,1);if(n){son('coge');guarda();pinta()}else aviso('Todavía no hay nada que recoger')};
$('#mision').onclick=()=>{const m=MIS[S.m];if(!m)return;if(m.f(S)){for(const k in m.r)S[k]+=m.r[k];S.m++;son('sube');aviso('Misión cumplida: '+Object.keys(m.r).map(k=>'+'+fmt(m.r[k])+' '+RES[k]).join(', '));guarda();pinta()}else aviso('Premio: '+Object.keys(m.r).map(k=>fmt(m.r[k])+' '+RES[k]).join(', '))};
function pinta(){for(const k in RES){$('#h_'+k).textContent=fmt(S[k]);$('#v_'+k).textContent=fmt(PARC.reduce((a,p)=>a+(TIPOS[p.t].p&&TIPOS[p.t].p[0]===k&&!S.b[p.id]?.up?ritmo(S,p):0),0))+'/min'}
 const m=MIS[S.m],b=$('#mision'),l=m&&m.f(S);b.className=l?'lista':'';b.textContent=m?(l?'¡Hecho! Toca para cobrar: ':'Misión: ')+m.x:'¡Todas las misiones cumplidas!';$('#bRegalo').className=S.dia===hoy()?'':'punto';$('#bCombate').className=lv(S,'base')>=2&&poder(S)>=poderEt(S.et+1)?'punto':''}
function paso(){const f=avanza(S,ahora());for(const p of f){son('sube');chispas(p.x,p.y-60,'#f7c52d',28);aviso(TIPOS[p.t].n+': nivel '+lv(S,p.id))}if(f.length){guarda();pinta()}return f}
$('#bJugar').onclick=()=>{const t=ahora(),fuera=t-(S.ult||t);avanza(S,t);jugando=true;$('#portada').hidden=true;for(const i of['#hud','#mision','#nav','#lado'])$(i).hidden=false;son('sube');proxMet=20;pinta();
 const s={};let n=0;for(const p of PARC){const v=Math.floor(guardado(S,p,t));if(v){const k=TIPOS[p.t].p[0];s[k]=(s[k]||0)+v;n+=v}}
 if(n&&fuera>12e4){abrePanel(`<div class="cab"><img src="img/lucas_ok.webp" alt=""><div><h2>¡Has vuelto!</h2>Has estado fuera ${tiempo(fuera/1e3)}</div></div><p>Mientras tanto, tus robots han producido:</p><div class="coste">${Object.keys(s).map(k=>`<span><img src="img/r_${k}.webp" alt="${RES[k]}">${fmt(s[k])}</span>`).join('')}</div><button class="btn" id="rt">Recoger todo</button>`);$('#rt').onclick=()=>{cierra();$('#bTodo').click()}}
 else if(!S.b.gen1)globo={t:9,x:'¡Hemos aterrizado! Toca una parcela con + para construir.'};guarda()};
/* dibujo */
function texto(t,x,y,s,c='#fff4df',b='#3a2018',al='center'){g.font=`400 ${s}px 'Lilita One',Nunito,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=s*.28;g.strokeStyle=b;g.strokeText(t,x,y);g.fillStyle=c;g.fillText(t,x,y)}
const caja=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
const sombra=(x,y,w)=>{g.fillStyle='#5a261855';g.beginPath();g.ellipse(x,y,w,w*.32,0,0,7);g.fill()};
function dEdif(p,t){const T=TIPOS[p.t],b=S.b[p.id],l=lv(S,p.id),im=I[T.img];
 if(!b){const q=1+Math.sin(reloj*3+p.x)*.06;g.fillStyle=motivo(S,p)?'#b59b80':'#2b6f73';g.strokeStyle='#3a2018';g.lineWidth=4;g.beginPath();g.arc(p.x,p.y-8,25*q,0,7);g.fill();g.stroke();texto('+',p.x,p.y-8,38*q);texto(T.n,p.x,p.y+40,17);return}
 const w=T.w,h=alto(p);sombra(p.x+8,p.y+14,w*.5);
 if(ok(im)){g.globalAlpha=b.up&&!l?.55:1;const s=b.up?1:1+Math.sin(reloj*2+p.x)*.008;g.drawImage(im,p.x-w/2,p.y+20-h*s,w,h*s);g.globalAlpha=1}
 if(l){g.fillStyle='#2b6f73';g.strokeStyle='#3a2018';g.lineWidth=3;g.beginPath();g.arc(p.x+w*.42,p.y+14,17,0,7);g.fill();g.stroke();texto(l,p.x+w*.42,p.y+15,18)}
 if(b.up){const f=Math.min(1,1-(b.up-t)/b.d),i=I.obrero;if(ok(i)){const q=i.naturalWidth/4,k=[1,2][(reloj*4|0)%2];g.drawImage(i,k*q,0,q,i.naturalHeight,p.x-w*.5-34,p.y-46,63,82)}
  g.fillStyle='#3a2018';caja(p.x-62,p.y-h-12,124,24,12);g.fill();g.fillStyle='#f7c52d';caja(p.x-58,p.y-h-8,Math.max(16,116*f),16,8);g.fill();texto(tiempo((b.up-t)/1e3),p.x,p.y-h+.5,15)}
 else if(T.p){const v=guardado(S,p,t);if(v>=1&&(t-b.t>15e3)){const ll=lleno(S,p,t),y=p.y-h-14+Math.sin(reloj*4+p.x)*5,i=I['r_'+T.p[0]];g.fillStyle=ll?'#f7c52d':'#fff4df';g.strokeStyle='#3a2018';g.lineWidth=4;g.beginPath();g.moveTo(p.x-9,y+24);g.lineTo(p.x,y+37);g.lineTo(p.x+9,y+24);g.fill();g.stroke();g.beginPath();g.arc(p.x,y,28,0,7);g.fill();g.stroke();if(ok(i)){const a=36/Math.max(i.naturalWidth,i.naturalHeight);g.drawImage(i,p.x-i.naturalWidth*a/2,y-i.naturalHeight*a/2,i.naturalWidth*a,i.naturalHeight*a)}if(ll)texto('LLENO',p.x,y-38,15,'#f7c52d')}
  if(Math.random()<.02)part.push({x:p.x+(Math.random()-.5)*50,y:p.y-h+20,vx:8,vy:-28,t:2,m:2,c:'#fff4df',r:7,h:1})}}
function dLucas(){const o=lucas,i=I.lucas_anda;if(!ok(i))return;const alt=o.e?Math.sin(reloj*9)*2:Math.sin(reloj*2.4)*3,f=o.e?(reloj*7|0)%4:0,s=.42;sombra(o.x,o.y+6,28);g.save();g.translate(o.x,o.y+alt-8);g.scale(o.d*s,s);
 for(const cx of[94,117.5,141]){const L=(o.e?34:22)+Math.random()*12;for(const[c,a,b]of[['#ff7a1a',11,1],['#ffd23c',7,.7],['#fff',3,.4]]){g.fillStyle=c;g.beginPath();g.moveTo(cx-117.5-a,-6);g.quadraticCurveTo(cx-117.5-a,L*b*.6,cx-117.5,L*b);g.quadraticCurveTo(cx-117.5+a,L*b*.6,cx-117.5+a,-6);g.fill()}}
 g.drawImage(i,f*235,0,235,250,-117.5,-250,235,250);g.restore()}
function dBoti(o){const i=I.boti;if(!ok(i))return;const q=i.naturalWidth/4,f=o.e?[0,3][(reloj*5+o.f|0)%2]:o.f%3;sombra(o.x,o.y+2,17);g.save();g.translate(o.x,o.y-(o.e?Math.abs(Math.sin(reloj*8+o.f))*6:0));g.scale(o.d,1);g.drawImage(i,f*q,0,q,i.naturalHeight,-26,-56,52,59);g.restore()}
function marco(ts){const dt=Math.min(.05,ts/1e3-(marco.a||ts/1e3));marco.a=ts/1e3;reloj+=dt;if(BAT){dBatalla(dt);return requestAnimationFrame(marco)}const t=ahora();let re=false;
 for(const i in abriendo){abriendo[i]+=dt/1.6;re=true;if(abriendo[i]>=1)delete abriendo[i]}if(re)pintaNiebla();
 mueve(lucas,dt,75);const nb=Math.min(8,1+lv(S,'tal'));while(botis.length<nb)botis.push({x:750,y:900,tx:750,ty:900,d:1,e:0,esp:Math.random()*3,f:botis.length});botis.length=nb;botis.forEach(o=>mueve(o,dt,48));
 if(jugando&&!met&&(proxMet-=dt)<0){const o={};destino(o);for(let i=0;i<20&&PARC.some(p=>Math.hypot(p.x-o.tx,p.y-40-o.ty)<135);i++)destino(o);met={x:o.tx,y:o.ty,t:1.1,v:50}}
 if(met){if(met.t>0){met.t-=dt;if(met.t<=0){chispas(met.x,met.y,'#ff9a3c',24);son('obra')}}else if((met.v-=dt)<0){met=null;proxMet=60}}
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#c9764a';g.fillRect(0,0,cv.width,cv.height);const k=cam.k*dpr;g.setTransform(k,0,0,k,cv.width/2-cam.x*k,cv.height/2-cam.y*k);g.drawImage(suelo,0,0);
 const L=[];for(const r of ROCAS)L.push([r.y,()=>{const i=r.c?I.cristales:I.roca;if(!ok(i))return;const w=(r.c?44:48)*r.s,h=w*i.naturalHeight/i.naturalWidth;sombra(r.x,r.y,w*.5);g.drawImage(i,r.x-w/2,r.y-h+6,w,h)}]);
 L.push([1100,()=>{const i=I.cohete;if(ok(i)){sombra(626,1096,48);g.drawImage(i,572,958,96,139)}}]);
 for(const p of PARC)if(S.z.includes(p.z))L.push([p.y,()=>dEdif(p,t)]);
 L.push([lucas.y,dLucas]);botis.forEach(o=>L.push([o.y,()=>dBoti(o)]));
 if(met&&met.t<=0)L.push([met.y,()=>{const q=1+Math.sin(reloj*6)*.08;g.strokeStyle='#4db8ff';g.lineWidth=5;g.beginPath();g.ellipse(met.x,met.y,52*q,22*q,0,0,7);g.stroke();const i=I.cristales;if(ok(i))g.drawImage(i,met.x-28,met.y-66,56,73);texto('¡Toca!',met.x,met.y-84,19,'#f7c52d')}]);
 L.sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]());
 g.drawImage(niebla,0,0,W,H);
 ZONAS.forEach((z,i)=>{if(!i||!jugando||S.z.includes(i))return;const l=lv(S,'base')>=z.b;texto(z.n,z.x,z.y-14,30);texto(l?'Toca para despejar':'Centro de mando nivel '+z.b,z.x,z.y+20,20,l?'#f7c52d':'#fff4df')});
 if(met&&met.t>0&&ok(I.meteoro))g.drawImage(I.meteoro,met.x-50+met.t*420,met.y-100-met.t*620,120,110);
 part=part.filter(p=>(p.t-=dt)>0);for(const p of part){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.g)p.vy+=p.g*dt;g.globalAlpha=Math.min(1,p.t/(p.m||.8))*(p.h?.6:1);g.fillStyle=p.c;g.beginPath();g.arc(p.x,p.y,p.r*(p.h?2-p.t/2:1),0,7);g.fill()}g.globalAlpha=1;
 flot=flot.filter(f=>(f.t-=dt)>0);for(const f of flot){f.y-=55*dt;g.globalAlpha=Math.min(1,f.t*2);texto(f.x_,f.x+12,f.y,28,'#f7c52d');const i=I['r_'+f.r];if(ok(i))g.drawImage(i,f.x-52,f.y-15,30*i.naturalWidth/i.naturalHeight,30);g.globalAlpha=1}
 if(globo&&(globo.t-=dt)>0){g.font="800 19px Nunito,sans-serif";const pal=globo.x.split(' '),li=[''];for(const w of pal){if((li[li.length-1]+w).length>24)li.push('');li[li.length-1]+=w+' '}const w=Math.max(...li.map(a=>g.measureText(a).width))+28,h=li.length*24+18,x=lucas.x,y=lucas.y-128-h;g.fillStyle='#fff4df';g.strokeStyle='#3a2018';g.lineWidth=4;caja(x-w/2,y,w,h,14);g.fill();g.stroke();g.fillStyle='#3a2018';g.textAlign='center';g.textBaseline='middle';li.forEach((a,i)=>g.fillText(a.trim(),x,y+21+i*24))}
 requestAnimationFrame(marco)}
requestAnimationFrame(marco);
setInterval(()=>{if(!jugando)return;paso();pinta();const c=$('#cuenta');if(c&&abierto){abierto()}},1000);setInterval(()=>jugando&&guarda(),10000);
/* actualización sola: nunca a mitad de partida */
async function mira(){try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'}),v=(await r.json()).v;if(v!==VER&&!jugando&&sessionStorage.getItem('act')!==v){sessionStorage.setItem('act',v);location.replace('./?r='+v)}}catch(e){}}
mira();setInterval(mira,6e4);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(jugando)guarda()}else if(jugando&&ahora()-S.ult>12e4){if(BAT)saleBat();jugando=false;$('#portada').hidden=false;for(const i of['#hud','#mision','#nav','#lado'])$(i).hidden=true;cierra();mira()}});
addEventListener('pagehide',()=>jugando&&guarda());
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
