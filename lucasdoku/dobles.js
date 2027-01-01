/* LUCASDOKU · MULTIJUGADOR, de 2 a 4. La conexión (directa o por relé) está en enlace.js.
   El Apps Script solo guarda la invitación del QR para emparejarlos.
   El anfitrión es el asiento 0 y está unido a cada invitado (asientos 1 a 3): decide cada jugada y se la cuenta a todos.
   Dos modos: 'libre' (todos a la vez) y 'turnos' (aparcar o pulsar PASAR TURNO da paso al siguiente). */
const D2=(()=>{
 const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
 const TONO=['#5aa2ff','#ff9a3d','#f27be8','#ffe14d'],COPA='<svg viewBox="0 0 24 24" class="copa" aria-hidden="true"><path d="M6 3h12v2h4v3a5 5 0 0 1-5 5 5 5 0 0 1-4 3v2h4v3H7v-3h4v-2a5 5 0 0 1-4-3 5 5 0 0 1-5-5V5h4zm0 4H4v1a3 3 0 0 0 2 2.800zm12 0v3.800A3 3 0 0 0 20 8V7z"/></svg>';
 /* hu: uniones (el anfitrión, una por hueco; el invitado, solo la suya) · J: asientos en juego · vic: partidas ganadas · sal: quién abre la siguiente */
 let yo=-1,hu=[],cod='',llave='',nom=['','','',''],J=[],todos=[],vic=[0,0,0,0],jugadas=0,sal=-1,tam=8,modo='libre',sonda=0,rev=[],turno=0,enSala=false,tT=0,seg=10,tope=0,tR=0,truco=false,golpes=[];
 const limpio=n=>String(n||'').replace(/[<>"]/g,'').trim().slice(0,12),menos=x=>String(x).replace('-','−'),asiento=q=>Number.isInteger(q)&&q>=0&&q<4,azar=l=>l[Math.random()*l.length|0];
 const lista=l=>Array.isArray(l)?[...new Set(l.filter(asiento))]:[],cuatro=l=>[0,1,2,3].map(i=>Array.isArray(l)?l[i]|0:0),y=l=>l.join(', ').replace(/, ([^,]*)$/,' y $1');
 async function api(accion,d,ms=20000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await(await fetch(API,{method:'POST',body:JSON.stringify({accion,...d}),signal:c.signal})).json();return r}catch(e){return{ok:false,error:'No hay conexión. Inténtalo otra vez.'}}finally{clearTimeout(t)}}
 async function pide(a,d){const r=await api(a,d);if(!r.ok)throw new Error(String(r.error||'Algo ha fallado').replace(/^Error:\s*/,''));return r}
 const manda=o=>hu.forEach(h=>h.on&&h.L&&h.L.manda(o));
 const hielo=p=>new Promise(r=>{if(p.iceGatheringState==='complete')return r();const t=setTimeout(r,3500);p.addEventListener('icegatheringstatechange',()=>{if(p.iceGatheringState==='complete'){clearTimeout(t);r()}})});
 function suelta(h,ms=0){clearTimeout(h.lim);const l=h.L,p=h.pc;h.L=h.pc=null;h.on=false;l&&l.cierra(ms);setTimeout(()=>{try{p&&p.close()}catch(e){}},ms)}
 function corta(adios){turno++;if(adios)manda({t:'adios'});if(enSala&&llave)api('salaCerrar',{code:cod,llave});clearInterval(sonda);clearTimeout(tT);clearInterval(tR);VOZ.fin();hu.forEach(h=>suelta(h,adios?700:0));hu=[];yo=-1;llave='';enSala=false;truco=false;golpes=[];puntos()}
 function enlaza(h){const l=h.L=Enlace.nuevo({recibe:m=>{if(h.L===l)recibe(m,h)},cae:()=>{if(h.L===l)cayo(h)},bruto:b=>{if(h.L===l)VOZ.llega(b)}});l.manda({t:'hola',j:'lucasdoku',v:2,n:limpio(G.nom||G.user)});return l}
 addEventListener('pagehide',()=>{if(yo>=0)manda({t:'adios'})});
 const problema=e=>{corta();abre(`<h2>Vaya</h2><p>${esc(e.message||e)}</p><button class="btn oro" id="d2f">Volver</button>`,true);$('#d2f').onclick=menu};
 const fallida=()=>{corta();abre('<h2>No os habéis encontrado</h2><p>No he podido unir los móviles. Comprobad que todos tenéis internet y probad otra vez con el código.</p><button class="btn oro" id="d2f">Volver</button>',true);$('#d2f').onclick=menu};

 /* ---------- clasificación de la sesión ---------- */
 const nombre=(q,y0=yo)=>q===y0?'Tú':esc(nom[q]);
 function clasif(y0=yo){const o=[...todos].sort((a,b)=>vic[b]-vic[a]),m=vic[o[0]],l=o.filter(q=>vic[q]===m);
  return`<table class="clas"><tr><th></th><th>Partidas ganadas</th></tr>${o.map(q=>`<tr class="${vic[q]===m&&m?'va':''}"><td>${nombre(q,y0)}</td><td>${COPA}<b>${vic[q]}</b></td></tr>`).join('')}</table><p><b>${!m?'Nadie ha ganado ninguna':l.length>1?'Empate a partidas entre '+y(l.map(q=>q===y0?'ti':esc(nom[q]))):l[0]===y0?'¡Eres el mejor jugador!':'Mejor jugador: '+esc(nom[l[0]])}</b><br>${jugadas===1?'1 partida jugada':jugadas+' partidas jugadas'}</p>`}
 function cierre(t,p,y0){if(P)P.vivo=false;oc=true;abre(`<h2>${jugadas?'Clasificación final':t}</h2>${p?`<p>${p}</p>`:''}${jugadas?clasif(y0):''}<button class="btn oro" id="d2f">Volver al inicio</button>`,true);$('#d2f').onclick=()=>ir('inicio')}
 function seFue(n){const y0=yo,en=pant==='juego';corta();cierre(en?'Partida cortada':'Partida cancelada',esc(n||'El otro jugador')+(en?' ha dejado la partida.':' ha cerrado la partida.'),y0)}
 function adios(){const y0=yo;corta(true);if(jugadas)cierre('','',y0);else ir('inicio')}

 /* ---------- menús ---------- */
 function menu(){if(!('RTCPeerConnection'in window)){abre('<h2>Multijugador</h2><p>Este navegador no permite jugar con otras personas.</p><button class="btn oro" data-c>Vale</button>');return}
  abre(`<h2>Multijugador</h2><p>De 2 a 4 jugadores en el mismo tablero. Gana quien consiga más puntos.</p><label class="campo">Tu nombre<input id="d2n" maxlength="12" autocomplete="nickname" value="${esc(G.nom||G.user||'')}" placeholder="Jugador 1"></label>
  <button class="btn oro grande" id="d2c"><b>CREAR PARTIDA</b></button><div class="unir"><input id="d2k" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="Código" aria-label="Código de la partida"><button class="btn claro" id="d2u">Unirme</button></div><div class="fila"><button class="btn claro" id="d2h">Cómo se juega</button><button class="btn claro" data-c>Volver</button></div>`);
  const apunta=()=>{G.nom=limpio($('#d2n').value);guarda()};
  $('#d2c').onclick=()=>{SON('toca');apunta();elige()};$('#d2h').onclick=()=>{apunta();SON('toca');como(false,true)};
  $('#d2u').onclick=()=>{const k=$('#d2k').value.toUpperCase().replace(/[^A-Z]/g,'');if(k.length!==4){SON('no');$('#d2k').focus();return}SON('toca');apunta();unir(k)}}
 function elige(){abre(`<h2>¿Cómo queréis jugar?</h2><div class="tams" id="d2a" role="radiogroup" aria-label="Tamaño del tablero">${[[7,'Rápida'],[8,'Normal'],[10,'Larga']].map(([n,t])=>`<button role="radio" aria-checked="${n===tam}" data-n="${n}">${t}<small>${n} × ${n}</small></button>`).join('')}</div>
  <button class="btn oro modo" data-m="libre"><b>TODOS A LA VEZ</b><small>Sin turnos: el punto es del más rápido</small></button><button class="btn azul modo" data-m="turnos"><b>POR TURNOS</b><small>Aparcas uno o pasas, y le toca al siguiente</small></button><p class="mini2">Tiempo de cada turno</p><div class="tams" id="d2s" role="radiogroup" aria-label="Tiempo de cada turno">${[10,20,30].map(n=>`<button role="radio" aria-checked="${n===seg}" data-n="${n}">${n} s</button>`).join('')}</div><button class="btn claro" id="d2f">Volver</button>`);
  const radio=(id,f)=>$$(id+' button').forEach(b=>b.onclick=()=>{SON('toca');f(+b.dataset.n);$$(id+' button').forEach(x=>x.setAttribute('aria-checked',x===b))});radio('#d2a',n=>tam=n);radio('#d2s',n=>seg=n);
  $$('.modo').forEach(b=>b.onclick=()=>{SON('toca');modo=b.dataset.m;crear()});$('#d2f').onclick=()=>{SON('toca');menu()}}
 const espero=t=>{abre(`<h2>Multijugador</h2><div class="rueda"></div><p id="d2t">${t}</p><button class="btn claro" id="d2x">Cancelar</button>`,true);$('#d2x').onclick=()=>{corta(true);menu()}};
 const limpiaSesion=()=>{J=[];todos=[];vic=[0,0,0,0];jugadas=0;sal=-1;rev=[];nom=['','','','']};

 /* ---------- sala del anfitrión ---------- */
 async function prepara(h){const p=h.pc=new RTCPeerConnection(ICE);h.on=h.usada=h.lista=false;VOZ.prepara(p,true);enlaza(h).directo(p.createDataChannel('lucasdoku',{ordered:true}));await p.setLocalDescription(await p.createOffer());await hielo(p);if(h.pc===p)h.oferta=p.localDescription.sdp}
 async function crear(){corta();limpiaSesion();yo=0;J=[0];nom[0]=limpio(G.nom||G.user)||'Jugador 1';const v=turno;espero('Preparando la partida…');
  try{hu=[1,2,3].map(s=>({s}));await Promise.all(hu.map(prepara));if(v!==turno)return;const r=await pide('salaCrear',{sdps:hu.map(h=>h.oferta),nombre:nom[0]});if(v!==turno)return;
   cod=r.code;llave=r.llave;enSala=true;hu.forEach(h=>h.lista=true);const url=URLJ+'?dobles='+cod;
   abre(`<h2>Que escaneen esto</h2><div class="qr"></div><p>con la cámara del móvil, o que entren en «Multijugador» y escriban</p><div class="cod">${esc(cod)}</div><div class="gente" id="d2g"></div><p id="d2t"></p><button class="btn oro grande" id="d2i" disabled><b>EMPEZAR</b></button><div class="fila"><button class="btn claro" id="d2e">Enviar enlace</button><button class="btn claro" id="d2x">Cancelar</button></div>`,true);
   const q=qrcode(0,'M');q.addData(url);q.make();$('.qr').innerHTML=`<img alt="Código QR de la partida" src="${q.createDataURL(6,0)}">`;gente();
   $('#d2x').onclick=()=>{corta(true);menu()};$('#d2i').onclick=()=>{SON('toca');empezar()};$('#d2e').onclick=()=>{const t='¡Juega conmigo a LUCASDOKU! '+url;navigator.share?navigator.share({text:t}).catch(()=>{}):open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')};
   let ocupado=false;sonda=setInterval(async()=>{if(ocupado||!hu.some(h=>h.lista&&!h.usada))return;ocupado=true;const s=await api('salaVer',{code:cod,rol:'host'},8000);ocupado=false;if(v!==turno||!enSala)return;
    if(!s.ok){if(/caducado|no existe/.test(s.error||'')){clearInterval(sonda);aviso('El código ha caducado. '+(J.length>1?'Ya no puede entrar nadie más.':'Crea otra partida.'))}return}
    hu.forEach(h=>{const a=(s.A||[])[h.s-1];if(!a||!h.lista||h.usada||a===h.vieja)return;h.usada=true;h.vieja=a;aviso(((s.GN||[])[h.s-1]||'Alguien')+' está entrando…');h.lim=setTimeout(()=>{if(!h.on){aviso('Un jugador no ha podido entrar. Que lo intente otra vez.');reabre(h)}},30000);h.L.rele(h.oferta,a,0);h.pc.setRemoteDescription({type:'answer',sdp:a}).catch(()=>{})})},1300)
  }catch(e){if(v===turno)problema(e)}}
 const aviso=t=>{const e=$('#d2t');if(e)e.textContent=t};
 /* un hueco que se queda libre se vuelve a ofrecer con el mismo código */
 async function reabre(h){const v=turno;h.lista=false;suelta(h);try{await prepara(h);if(v!==turno||!enSala)return;await pide('salaOferta',{code:cod,llave,h:h.s-1,sdp:h.oferta});if(v===turno&&enSala)h.lista=true}catch(e){}}
 function gente(){const e=$('#d2g');if(!e)return;const l=[...J];e.innerHTML=[0,1,2,3].map(i=>{const q=l[i];return q==null?'<span class="libre">Libre</span>':`<span class="${q===yo?'yo':''}" style="--j:${TONO[q]}">${nombre(q)}</span>`}).join('');const b=$('#d2i');if(b){b.disabled=J.length<2;b.querySelector('b').textContent=J.length<2?'EMPEZAR':'EMPEZAR ('+J.length+')'}}
 function difunde(){hu.forEach(h=>h.on&&h.L.manda({t:'sala',tu:h.s,nom,J,modo,seg}));gente()}
 function entra(m,h){if(!enSala||h.on)return;if(m.j!=='lucasdoku'||m.v!==2){h.L.manda({t:'adios'});aviso('Ese jugador tiene una versión antigua. Que cierre el juego y lo vuelva a abrir.');setTimeout(()=>{if(enSala&&!h.on)reabre(h)},800);return}
  clearTimeout(h.lim);h.on=true;let n=limpio(m.n);if(!n){let i=2;while(nom.some((x,q)=>J.includes(q)&&x==='Jugador '+i))i++;n='Jugador '+i}nom[h.s]=n;J.push(h.s);SON('pista');vib(25);aviso(J.length<4?'¿Falta alguien? Puede entrar con el mismo código.':'¡Ya estáis los cuatro!');difunde()}

 /* ---------- invitado ---------- */
 async function unir(c){corta();limpiaSesion();yo=1;cod=c;const v=turno;espero('Buscando la partida '+esc(c)+'…');
  try{for(let i=0;;i++){const s=await pide('salaVer',{code:c,rol:'guest'});if(v!==turno)return;nom[0]=limpio(s.hn)||'Jugador 1';const h={s:0};hu=[h];const p=h.pc=new RTCPeerConnection(ICE),l=enlaza(h);p.ondatachannel=e=>l.directo(e.channel);VOZ.prepara(p,false);
   await p.setRemoteDescription({type:'offer',sdp:s.o});VOZ.responde(p);await p.setLocalDescription(await p.createAnswer());await hielo(p);if(v!==turno)return;const mia=p.localDescription.sdp,r=await api('salaUnir',{code:c,h:s.h,sdp:mia,nombre:limpio(G.nom||G.user)});if(v!==turno)return;
   if(!r.ok){if(/ocupado/i.test(r.error||'')&&i<4){suelta(h);continue}throw new Error(r.error||'Algo ha fallado')}
   h.on=true;l.rele(s.o,mia,1);aviso('Conectando con '+nom[0]+'…');h.lim=setTimeout(fallida,30000);return}}catch(e){if(v===turno)problema(e)}}
 function saluda(m,h){clearTimeout(h.lim);if(m.j!=='lucasdoku')problema('Ese código es de otro juego.');else if(m.v!==2)problema('Quien ha creado la partida tiene una versión antigua del juego. Que lo cierre y lo vuelva a abrir.')}
 function enEspera(){if(!$('#d2g')||$('#panel').hidden){SON('pista');abre(`<img class="lucas" src="${img('celebrando')}" alt=""><h2>¡Estás dentro!</h2><p>${modo==='turnos'?'Partida por turnos, de '+seg+' segundos.':'Partida sin turnos: todos a la vez.'} Empieza cuando ${esc(nom[0])} lo diga.</p><div class="gente" id="d2g"></div><button class="btn claro" id="d2x">Salir</button>`,true);$('#d2x').onclick=()=>{corta(true);menu()}}gente()}
 /* llega desde el QR */
 function invitado(c){abre(`<img class="lucas" src="${img('saltando')}" alt=""><h2>¡Te han retado!</h2><p>Partida <b>${esc(c)}</b></p><label class="campo">Tu nombre<input id="d2n" maxlength="12" autocomplete="nickname" value="${esc(G.nom||G.user||'')}" placeholder="Jugador 2"></label><button class="btn oro grande" id="d2c"><b>ENTRAR</b></button><button class="btn claro" id="d2h">Cómo se juega</button>`,true);
  const apunta=()=>{G.nom=limpio($('#d2n').value);guarda()};$('#d2c').onclick=()=>{SON('toca');apunta();unir(c)};$('#d2h').onclick=()=>{apunta();como(false,true,()=>invitado(c))}}

 /* ---------- empezar ---------- */
 function empezar(){if(J.length<2)return;if(enSala){api('salaCerrar',{code:cod,llave});enSala=false;clearInterval(sonda);hu.filter(h=>!h.on).forEach(h=>suelta(h));hu=hu.filter(h=>h.on);todos=[...J]}
  J.sort((a,b)=>a-b);if(!J.includes(sal))sal=azar(J);const pos=[...NIVELES,...DIARIOS].filter(x=>x.length===tam*tam),m={t:'empieza',c:azar(pos),nom,J,todos,vic,jugadas,modo,seg,tq:sal};manda(m);arranca(m)}
 function arranca(m){hu.forEach(h=>clearTimeout(h.lim));clearTimeout(tT);rev=[];P={tipo:'2',cod:m.c,m:'',v:3,p:0,ay:0,f:0,t:0,q:[],pts:[0,0,0,0],fal:[0,0,0,0],vivo:false,fin:null,modo:m.modo,J:[...J],tq:m.tq,tv:-1,pend:false,cola:[]};ponVoz();FX.para();ir('juego')}
 /* la voz es entre dos: con tres o cuatro no hay altavoz */
 const ponVoz=()=>{const h=hu[0];if(J.length===2&&h&&h.L)VOZ.une(h.L,h.pc);else{VOZ.fin();VOZ.pinta()}};

 /* ---------- mensajes ---------- */
 const porTurnos=()=>!!P&&P.modo==='turnos',casilla=k=>Number.isInteger(k)&&P&&P.e&&k>=0&&k<P.e.length,sig=q=>{for(let i=1;i<5;i++)if(J.includes((q+i)%4))return(q+i)%4;return q};
 const segs=n=>[10,20,30].includes(n)?n:10,JUGADA=['x','p','pasa','r','tu','sale'];
 function recibe(m,h){if(!m||typeof m!=='object')return;const soy0=yo===0;
  if(m.t==='hola')return soy0?entra(m,h):saluda(m,h);if(m.t==='adios')return cayo(h);if(soy0&&!J.includes(h.s))return;
  /* lo que llega durante la cuenta atrás espera su momento */
  if(JUGADA.includes(m.t)){if(!P||P.tipo!=='2')return;if(!P.vivo&&!P.fin){P.cola.push([m,h]);return}}
  if(m.t==='cara'){const q=soy0?h.s:m.q;if(asiento(q)&&['celebrando','serio','golpeado'].includes(m.c)){if(q!==yo)cara(q,m.c);if(soy0)manda({t:'cara',q,c:m.c})}return}
  if(m.t==='voz')return J.length===2&&VOZ.avisa(m.v===true,nom[soy0?h.s:0]);
  if(m.t==='rev'){const q=soy0?h.s:m.q;if(!asiento(q))return;rev[q]=true;if(soy0)manda({t:'rev',q});pintaRev();return ambos()}
  if(soy0){const suyo=!porTurnos()||P.tq===h.s;
   if(m.t==='x'){if(casilla(m.k)&&P.vivo&&suyo&&'.x'.includes(P.e[m.k])){marca(m.k,!!m.v,h.s);manda({t:'x',k:m.k,v:!!m.v,q:h.s})}}
   else if(m.t==='p'){if(!(casilla(m.k)&&P.vivo&&suyo&&resuelve(h.s,m.k))&&porTurnos())h.L.manda({t:'tu',q:P.tq})}
   else if(m.t==='pasa'){if(P.vivo&&porTurnos()){if(suyo&&!P.fin)avanza();else h.L.manda({t:'tu',q:P.tq})}}
   return}
  if(m.t==='sala'){if(!asiento(m.tu))return;yo=m.tu;nom=[0,1,2,3].map(i=>limpio((m.nom||[])[i]));J=lista(m.J);modo=m.modo==='turnos'?'turnos':'libre';seg=segs(m.seg);enEspera()}
  else if(m.t==='empieza'){if(!/^\d+$/.test(m.c)||![49,64,100].includes(m.c.length))return;nom=[0,1,2,3].map(i=>limpio((m.nom||[])[i]));J=lista(m.J);todos=lista(m.todos);vic=cuatro(m.vic);jugadas=m.jugadas|0;modo=m.modo==='turnos'?'turnos':'libre';seg=segs(m.seg);arranca({c:m.c,modo,tq:asiento(m.tq)?m.tq:0})}
  else if(m.t==='x'){if(casilla(m.k)&&asiento(m.q)&&'.x'.includes(P.e[m.k]))marca(m.k,!!m.v,m.q)}
  else if(m.t==='r'){if(casilla(m.k)&&asiento(m.q)&&P.e[m.k]!=='L')aplica(m)}
  else if(m.t==='tu'){if(asiento(m.q)){P.tq=m.q;P.pend=false;ponTurno(0)}}
  else if(m.t==='sale'){if(asiento(m.q))seVa(m.q,m.tq)}}
 function marca(k,v,q){if((P.e[k]==='x')===v&&(!v||P.q[k]===q))return;P.e[k]=v?'x':'.';P.q[k]=q;dibuja(k);if(q!==yo)SON(v?'x':'quita')}
 const ambos=()=>{if(yo===0&&P&&P.fin&&J.length>1&&J.every(q=>rev[q]))empezar()};
 /* alguien se desconecta o se va */
 function cayo(h){if(yo!==0)return seFue(nom[0]);
  if(enSala){const n=nom[h.s];if(J.includes(h.s)){J=J.filter(q=>q!==h.s);SON('no');aviso(n+' se ha ido.')}reabre(h);difunde();return}
  const tq=P.tq===h.s?sig(h.s):P.tq;suelta(h);hu=hu.filter(x=>x!==h);if(J.filter(q=>q!==h.s).length<2)return seFue(nom[h.s]);manda({t:'sale',q:h.s,tq});seVa(h.s,tq);ambos()}
 function seVa(q,tq){J=J.filter(x=>x!==q);ponVoz();if(pant==='juego'&&P.e)marcador();if(P.fin){const e=$('#d2v');if(e)e.textContent=nom[q]+' se ha ido.';pintaRev();return}
  if(P.vivo)dice(nom[q]+' se ha ido. ¡Seguimos!');if(porTurnos()&&asiento(tq)&&tq!==P.tq){P.tq=tq;P.pend=false;if(P.vivo)ponTurno(1100)}}

 /* ---------- turnos ---------- */
 /* tq: a quién le toca de verdad · tv: a quién se le ha enseñado ya que le toca */
 const puedo=()=>!porTurnos()||(P.vivo&&!P.fin&&P.tv===yo&&P.tq===yo&&!P.pend);
 function avanza(){P.tq=sig(P.tq);manda({t:'tu',q:P.tq});ponTurno(0)}
 function ponTurno(ms){const yoP=P;clearTimeout(tT);clearInterval(tR);P.tv=-1;boton();tT=setTimeout(()=>{if(P!==yoP||!P.vivo||P.fin||yo<0)return;P.tv=P.tq;marcador();corre();boton();
  if(P.tv===yo){dice('¡Te toca! Tacha lo que quieras y aparca a uno, o pasa el turno.');SON('pista');vib([30,40,30]);const e=document.createElement('div');e.className='cuenta toca';e.textContent='¡TE TOCA!';document.body.append(e);e.animate([{transform:'scale(1.8)',opacity:0},{transform:'scale(1)',opacity:1,offset:.25},{transform:'scale(1)',opacity:1,offset:.7},{transform:'scale(.7)',opacity:0}],{duration:850}).finished.then(()=>e.remove())}
  else dice('Turno de '+nom[P.tv]+'.')},ms)}
 /* cuenta atrás: cada móvil pasa su propio turno al llegar a 0; si no responde, lo pasa el anfitrión un poco después */
 const queda=()=>Math.max(0,Math.ceil((tope-performance.now())/1000));
 function corre(){const yoP=P;let u=seg;tope=performance.now()+seg*1000;clearInterval(tR);tR=setInterval(()=>{if(P!==yoP||!P.vivo||P.fin||P.tv<0){clearInterval(tR);return}
  const s=queda();if(s!==u){u=s;const e=$('#bPasa i');if(e){e.textContent=s;e.classList.toggle('poco',s<=3)}if(s<=3&&s>0&&puedo()){SON('losa',3-s);vib(15)}}
  if(!s&&puedo())pasa();else if(yo===0&&P.tq===P.tv&&performance.now()-tope>2500)avanza()},150)}
 function boton(){const b=$('#bPasa');b.parentNode.hidden=!(P&&P.tipo==='2'&&porTurnos());if(b.parentNode.hidden){$('#tab').classList.remove('mitad');return}const s=puedo();b.disabled=!s;const q=P.vivo&&P.tv>=0&&!P.pend?queda():-1;b.innerHTML=(s?'PASAR TURNO':q>=0&&P.tv!==yo?'Turno de '+esc(nom[P.tv]):'…')+(q>=0?` <i class="${q<=3?'poco':''}">${q}</i>`:'');$('#tab').classList.toggle('mitad',s)}
 function pasa(){if(!porTurnos()||!puedo())return;SON('toca');if(yo===0)avanza();else{P.pend=true;boton();manda({t:'pasa'})}}
 function noToca(){if(!P.vivo||P.fin)return;SON('no');if(P.tv>=0&&P.tv!==yo)dice('Espera, es el turno de '+nom[P.tv]+'.')}

 /* ---------- jugadas: el anfitrión decide ---------- */
 function resuelve(q,k){if('Lm'.includes(P.e[k])||vista(k))return false;const ok=P.sol.has(k),lleno=ok&&puestos().length+1===P.n;P.pts[q]+=ok?1:-1;const m={t:'r',k,q,ok,pts:[...P.pts],tq:porTurnos()&&!lleno?sig(q):P.tq};
  if(lleno){const x=Math.max(...J.map(j=>P.pts[j])),g=J.filter(j=>P.pts[j]===x);jugadas++;if(g.length===1)vic[g[0]]++;sal=azar(g);m.fin={g,vic:[...vic],jugadas}}
  manda(m);aplica(m);return true}
 function aplica({k,q,ok,pts,tq,fin}){ok=!!ok;celdas[k].classList.remove('carga');P.pts=cuatro(pts);if(!ok)P.fal[q]++;P.q[k]=q;
  if(fin){P.fin={g:lista(fin.g)};vic=cuatro(fin.vic);jugadas=fin.jugadas|0;clearTimeout(tT);clearInterval(tR);P.tv=-1;boton()}else if(porTurnos()){P.tq=asiento(tq)?tq:P.tq;P.pend=false;ponTurno(1100)}
  if(ok)coloca(k);else estropea(k);vuela(k,q,ok);const r=nom[q],me=q===yo,yoP=P;setTimeout(()=>{if(P===yoP&&P.vivo&&!P.fin)dice(ok?me?'¡Punto para ti!':r+' se lleva ese.':me?'¡Ay! Ese no era: pierdes un punto.':r+' ha fallado y pierde un punto.')},ok?340:260)}
 const ficha=q=>$(`.jug[data-q="${q}"]`);
 function vuela(k,q,ok){const yoP=P;setTimeout(()=>{const j=ficha(q);if(P!==yoP||!j)return;const[x,y]=centro(k),e=document.createElement('b'),r=j.getBoundingClientRect();e.className='vuela'+(ok?'':' neg');e.textContent=ok?'+1':'−1';document.body.append(e);
  e.animate([{transform:`translate(${x}px,${y}px) translate(-50%,-50%) scale(.3)`},{transform:`translate(${x}px,${y-46}px) translate(-50%,-50%) scale(1.5)`,offset:.3},{transform:`translate(${x}px,${y-46}px) translate(-50%,-50%) scale(1.3)`,offset:.5},{transform:`translate(${r.left+r.width/2}px,${r.top+r.height/2}px) translate(-50%,-50%) scale(.7)`}],{duration:950,easing:'ease-in-out'}).finished.then(()=>{e.remove();if(P===yoP)marcador(q)})},ok?340:240)}
 /* inicial de cada jugador; si dos coinciden, con su número */
 const ini=q=>{const f=x=>(nom[x]||'?')[0].toUpperCase();return f(q)+(P.J.some(x=>x!==q&&f(x)===f(q))?q+1:'')};
 function marcador(late){const l=[...J].sort((a,b)=>(a-yo+4)%4-(b-yo+4)%4),m=$('#marcador');m.className='n'+l.length;
  m.innerHTML=l.map(q=>`<div class="jug ${q===yo?'yo':'riv'}${P.tv===q?' tur':''}" data-q="${q}" style="--j:${TONO[q]}">${P.J.length>2&&q!==yo?`<i class="ini">${esc(ini(q))}</i>`:''}<span>${nombre(q)}</span>${jugadas-(P.fin?1:0)>0?`<small aria-label="Partidas ganadas: ${vic[q]}">${COPA}${vic[q]}</small>`:''}<b>${menos(P.pts[q])}</b></div>`).join('');
  if(late!=null){const e=ficha(late);e&&e.animate([{scale:1},{scale:1.22},{scale:1}],{duration:320})}}
 function cara(q,c){const j=ficha(q);if(!j)return;$$('.cara2').forEach(x=>x.dataset.q==q&&x.remove());const i=document.createElement('img');i.className='cara2';i.dataset.q=q;i.src=img(c);const r=j.getBoundingClientRect();i.style.left=r.left+r.width/2+'px';i.style.top=r.bottom+4+'px';document.body.append(i);SON('salto',c==='celebrando'?6:c==='serio'?2:0);
  i.animate([{transform:'translateX(-50%) scale(0)'},{transform:'translateX(-50%) scale(1.15)',offset:.12},{transform:'translateX(-50%)',offset:.2},{transform:'translateX(-50%) rotate(6deg)',offset:.5},{transform:'translateX(-50%)',offset:.85},{transform:'translateX(-50%) scale(0)'}],{duration:1900}).finished.then(()=>i.remove())}
 async function cuenta(){const yoP=P;puntos();for(const t of['3','2','1','¡YA!']){if(P!==yoP||pant!=='juego'||yo<0)return;const e=document.createElement('div');e.className='cuenta';e.textContent=t;document.body.append(e);SON(t==='¡YA!'?'gana':'losa',4);vib(20);e.animate([{transform:'scale(2.4)',opacity:0},{transform:'scale(1)',opacity:1,offset:.3},{transform:'scale(1)',opacity:1,offset:.7},{transform:'scale(.5)',opacity:0}],{duration:620}).finished.then(()=>e.remove());
   if(t==='¡YA!'){P.vivo=true;oc=false;if(porTurnos())ponTurno(500);const c=P.cola;P.cola=[];c.forEach(([m,h])=>{if(P===yoP)recibe(m,h)})}else await espera(640)}}

 /* truco: 5 toques en «Tú» en menos de 2 s. Solo en este móvil y hasta salir del multijugador */
 const puntos=()=>{if(P&&P.tipo==='2'&&P.sol)celdas.forEach((c,k)=>c.classList.toggle('pt',truco&&P.sol.has(k)))};
 $('#marcador').addEventListener('pointerdown',e=>{if(yo<0||!e.target.closest('.jug.yo'))return;const t=performance.now();golpes=[...golpes,t].filter(x=>t-x<2000);if(golpes.length>=5){golpes=[];truco=!truco;puntos()}});

 /* ---------- final ---------- */
 function final(){P.vivo=false;const g=P.fin?P.fin.g:[],gano=g.length===1&&g[0]===yo,e=g.length>1,mio=g.includes(yo),o=[...P.J].sort((a,b)=>P.pts[b]-P.pts[a]);G.dob[gano?0:mio?1:2]++;guarda();const nl=C2.nuevos();C2.sube();SON(mio?'gana':'pierde');if(gano)FX.confeti(innerWidth/2,innerHeight*.7,120,COL,1.1);
  const m=Math.max(...todos.map(q=>vic[q])),l=todos.filter(q=>vic[q]===m);
  abre(`<img class="lucas" src="${img(gano?'celebrando':mio?'serio':'golpeado')}" alt=""><h2>${gano?'¡HAS GANADO!':e?o.length>2?'Empate: '+y(g.map(q=>nombre(q))):'¡Empate!':'Gana '+esc(nom[g[0]])}</h2>
  <table class="clas"><tr><th></th><th>Fallos</th><th>Puntos</th><th>Ganadas</th></tr>${o.map(q=>`<tr class="${g.includes(q)?'va':''}"><td>${nombre(q)}</td><td>${P.fal[q]}</td><td><b>${menos(P.pts[q])}</b></td><td>${COPA}<b>${vic[q]}</b></td></tr>`).join('')}</table>
  <p>${jugadas===1?'1 partida jugada':jugadas+' partidas jugadas'}${jugadas>1&&m?'. '+(l.length>1?'Vais empatados en cabeza.':l[0]===yo?'¡Vas en cabeza!':'Va en cabeza '+esc(nom[l[0]])+'.'):''}${P.modo==='turnos'&&!e?`<br>La siguiente la ${gano?'empiezas tú':'empieza '+esc(nom[g[0]])}.`:''}</p>${nl}<button class="btn oro grande" id="d2r"><b>OTRA PARTIDA</b></button><p id="d2v" aria-live="polite"></p><button class="btn claro" id="d2f">Terminar</button>`,true);
  pintaRev();$('#d2r').onclick=()=>{if(rev[yo])return;rev[yo]=true;SON('toca');manda({t:'rev',q:yo});pintaRev();ambos()};$('#d2f').onclick=()=>{SON('toca');adios()}}
 function pintaRev(){const b=$('#d2r');if(!b||!P||!P.fin)return;const f=J.filter(q=>!rev[q]&&q!==yo),s=J.filter(q=>rev[q]&&q!==yo);if(rev[yo]){b.disabled=true;b.querySelector('b').textContent='Esperando…';if(f.length)$('#d2v').textContent='Falta que acepte'+(f.length>1?'n ':' ')+y(f.map(q=>nom[q]))+'.'}else if(s.length)$('#d2v').textContent=y(s.map(q=>nom[q]))+(s.length>1?' quieren':' quiere')+' otra partida.'}
 return{menu,invitado,cuenta,marcador,final,corta,boton,pasa,puedo,noToca,get yo(){return yo},get activo(){return yo>=0},get via(){return hu[0]&&hu[0].L?hu[0].L.via:''},
  lema:()=>P.modo==='turnos'?'Por turnos: aparca a uno o pasa. +1 por acierto, −1 por fallo.':'¡El mismo tablero para todos! +1 por acierto, −1 por fallo.',
  chapa:q=>P.J.length>2&&q!==yo?`<i class="ini" style="--j:${TONO[q]}">${esc(ini(q))}</i>`:'',
  tacha(k,v){manda({t:'x',k,v,q:yo})},
  pon(k){if(!P.vivo||P.fin||P.e[k]==='L')return;if(!puedo())return noToca();if(P.e[k]==='m'||vista(k))return choca(k);if(yo===0)resuelve(0,k);else{if(porTurnos()){P.pend=true;boton()}manda({t:'p',k});celdas[k].classList.add('carga');setTimeout(()=>celdas[k]&&celdas[k].classList.remove('carga'),900)}},
  cara(c){cara(yo,c);manda({t:'cara',q:yo,c})},
  salir(){const sigue=yo>0&&J.length>2;abre(`<h2>¿Dejar la partida?</h2><p>${sigue?'Los demás seguirán jugando sin ti.':J.length>2?'Se acaba para todos.':'Se acaba para los dos.'}</p><div class="fila"><button class="btn oro" data-c>Seguir</button><button class="btn claro" id="d2f">Salir</button></div>`);$('#d2f').onclick=adios}}
})();
