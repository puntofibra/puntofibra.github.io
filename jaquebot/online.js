/* JAQUEBOT · partida online entre dos móviles, estén donde estén. La conexión (directa o por relé cifrado) está en enlace.js.
   El Apps Script solo guarda la invitación para emparejarlos. Cada móvil comprueba las jugadas del otro con las reglas. */
const D2=(()=>{
 const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
 let pc=null,L=null,yo=-1,cod='',nom=['',''],sonda=0,limite=0,rev=[false,false],turno=0,col=2,min=10,juego=null,tab=false;
 const limpio=n=>String(n||'').replace(/[<>"]/g,'').trim().slice(0,12);
 async function api(accion,d,ms=20000){if(API==='PENDIENTE')return{ok:false,error:'El online se está activando. Prueba en un rato.'};const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await(await fetch(API,{method:'POST',body:JSON.stringify({accion,...d}),signal:c.signal})).json();return r}catch(e){return{ok:false,error:'No hay conexión. Inténtalo otra vez.'}}finally{clearTimeout(t)}}
 async function pide(a,d){const r=await api(a,d);if(!r.ok)throw new Error(String(r.error||'Algo ha fallado').replace(/^Error:\s*/,''));return r}
 const manda=o=>{L&&L.manda(o)};
 const hielo=()=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,3500);pc.addEventListener('icegatheringstatechange',()=>{if(pc&&pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
 function corta(adios){turno++;if(adios)manda({t:'adios'});clearInterval(sonda);clearTimeout(limite);const l=L,p=pc;VOZ.fin();L=pc=null;yo=-1;l&&l.cierra(adios?700:0);setTimeout(()=>{try{p&&p.close()}catch(e){}},adios?700:0)}
 function enlaza(){const l=L=Enlace.nuevo({recibe:m=>{if(L===l)recibe(m)},cae:()=>{if(L===l)seFue()},bruto:b=>VOZ.llega(b)});VOZ.une(l);l.manda({t:'hola',j:'jaquebot',n:nom[yo]});return l}
 addEventListener('pagehide',()=>{if(yo>=0)manda({t:'adios'})});
 const aMenu=()=>{if(pant!=='inicio')ir('inicio');menu()};
 function seFue(){const r=esc(nom[1-yo]||'Tu rival'),viva=P&&P.tipo==='online'&&!P.fin&&P.h.length>3;if(viva){G.on[0]++;guarda()}corta();if(P)P.fin=true;abre(`<h2>Partida cortada</h2><p>${r} se ha desconectado.${viva?' La partida es tuya.':''}</p><button class="btn oro" id="d2f">Volver al inicio</button>`,true);$('#d2f').onclick=()=>ir('inicio');if(viva)C2.sube()}
 function fallida(){if(!pc)return;corta();abre('<h2>No se han encontrado</h2><p>No he podido unir los dos móviles. Comprobad que los dos tenéis internet y probad con un código nuevo.</p><button class="btn oro" id="d2f">Volver</button>',true);$('#d2f').onclick=aMenu}
 const problema=e=>{corta();abre(`<h2>Vaya</h2><p>${esc(e.message||e)}</p><button class="btn oro" id="d2f">Volver</button>`,true);$('#d2f').onclick=aMenu};
 function menu(){if(!('RTCPeerConnection'in window)){abre('<h2>Online</h2><p>Este navegador no permite jugar online.</p><button class="btn oro" data-c>Vale</button>');return}
  abre(`<h2>Online</h2><p>Crea la partida y pásale el código o el enlace a quien quieras, esté donde esté.</p><label class="campo">Tu nombre<input id="d2n" maxlength="12" autocomplete="nickname" value="${esc(G.nom||G.user||'')}" placeholder="Jugador 1"></label><p class="et">Tus piezas</p><div class="seg" id="sC">${[['Blancas',0],['Negras',1],['Al azar',2]].map(([t,v])=>`<button data-v="${v}" aria-pressed="${col===v}">${t}</button>`).join('')}</div><p class="et">Reloj para cada uno</p><div class="seg" id="sT">${[['Sin reloj',0],['5 min',5],['10 min',10],['30 min',30]].map(([t,v])=>`<button data-v="${v}" aria-pressed="${min===v}">${t}</button>`).join('')}</div><button class="btn oro" id="d2c"><b>Crear partida</b></button><div class="unir"><input id="d2k" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="Código" aria-label="Código de la partida"><button class="btn" id="d2u">Unirme</button></div><button class="btn" data-c>Volver</button>`);
  const nombre=()=>{G.nom=limpio($('#d2n').value);guarda()};seg('#sC',v=>col=v);seg('#sT',v=>min=v);$('#d2c').onclick=()=>{SON('toca');nombre();crear()};
  $('#d2u').onclick=()=>{const k=$('#d2k').value.toUpperCase().replace(/[^A-Z]/g,'');if(k.length!==4){SON('no');$('#d2k').focus();return}SON('toca');nombre();unir(k)}}
 const espero=t=>{abre(`<h2>Online</h2><div class="rueda"></div><p id="d2t">${t}</p><button class="btn" id="d2x">Cancelar</button>`,true);$('#d2x').onclick=()=>{corta();menu()}};
 async function crear(){corta();yo=0;nom=[G.nom||G.user||'Jugador 1',''];const v=turno;espero('Preparando la partida…');
  try{const p=pc=new RTCPeerConnection(ICE);VOZ.prepara(p,true);enlaza().directo(p.createDataChannel('jaquebot',{ordered:true}));await p.setLocalDescription(await p.createOffer());await hielo();if(v!==turno)return;
   const mia=p.localDescription.sdp,r=await pide('salaCrear',{sdp:mia,nombre:nom[0]});if(v!==turno)return;cod=r.code;const url=URLJ+'?sala='+cod;
   abre(`<h2>Que escanee esto</h2><div class="qr"></div><p>con la cámara de su móvil, o que entre en «Online» y escriba</p><div class="cod">${esc(cod)}</div><p id="d2t">Esperando a tu rival…</p><div class="fila"><button class="btn oro" id="d2e">Enviar enlace</button><button class="btn" id="d2x">Cancelar</button></div>`,true);
   const q=qrcode(0,'M');q.addData(url);q.make();$('.qr').innerHTML=`<img alt="Código QR de la partida" src="${q.createDataURL(6,0)}">`;
   $('#d2x').onclick=()=>{corta();menu()};$('#d2e').onclick=()=>{const t='¡Te reto a una partida de ajedrez en JAQUEBOT! '+url;navigator.share?navigator.share({text:t}).catch(()=>{}):open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')};
   let ocupado=false;sonda=setInterval(async()=>{if(ocupado)return;ocupado=true;const s=await api('salaVer',{code:cod,rol:'host'},8000);ocupado=false;if(v!==turno)return;
    if(!s.ok){if(/caducado|no existe/.test(s.error||'')){clearInterval(sonda);const e=$('#d2t');if(e)e.textContent='El código ha caducado. Crea otra partida.'}return}
    if(s.a&&!p.remoteDescription){clearInterval(sonda);const e=$('#d2t');if(e)e.textContent=(s.gn||'Tu rival')+' está entrando…';limite=setTimeout(fallida,30000);L.rele(mia,s.a,0);try{await p.setRemoteDescription({type:'answer',sdp:s.a})}catch(_){}}},1300)
  }catch(e){if(v===turno)problema(e)}}
 async function unir(c){corta();yo=1;cod=c;nom=['',G.nom||G.user||'Jugador 2'];const v=turno;espero('Buscando la partida '+esc(c)+'…');
  try{const s=await pide('salaVer',{code:c,rol:'guest'});if(v!==turno)return;nom[0]=limpio(s.hn)||'Jugador 1';const p=pc=new RTCPeerConnection(ICE);const l=enlaza();p.ondatachannel=e=>l.directo(e.channel);VOZ.prepara(p,false);
   await p.setRemoteDescription({type:'offer',sdp:s.o});VOZ.responde(p);await p.setLocalDescription(await p.createAnswer());await hielo();if(v!==turno)return;const mia=p.localDescription.sdp;await pide('salaUnir',{code:c,sdp:mia,nombre:nom[1]});if(v!==turno)return;l.rele(s.o,mia,1);
   const e=$('#d2t');if(e)e.textContent='Conectando con '+nom[0]+'…';limite=setTimeout(fallida,30000)}catch(e){if(v===turno)problema(e)}}
 /* llega desde el QR o el enlace */
 function invitado(c){abre(`<img class="lucas" src="${lu('saltando')}" alt=""><h2>¡Te han retado!</h2><p>Partida de ajedrez <b>${esc(c)}</b></p><label class="campo">Tu nombre<input id="d2n" maxlength="12" autocomplete="nickname" value="${esc(G.nom||G.user||'')}" placeholder="Jugador 2"></label><button class="btn oro" id="d2c"><b>Entrar</b></button><button class="btn" data-c>Ahora no</button>`,true);$('#d2c').onclick=()=>{SON('toca');G.nom=limpio($('#d2n').value);guarda();unir(c)}}
 /* ---------- mensajes ---------- */
 function empezar(alterna){if(alterna&&juego)juego={h:1-juego.h,min:juego.min};else juego={h:col===2?Math.random()*2|0:col,min};manda({t:'empieza',...juego,nom});arranca()}
 function arranca(){clearTimeout(limite);clearInterval(sonda);rev=[false,false];tab=false;const mi=yo===0?juego.h:1-juego.h;empieza({tipo:'online',tit:`Contra ${nom[1-yo]}`,sub:mi?'Llevas las negras':'Llevas las blancas',yo:mi,rival:{n:nom[1-yo],img:'img/r_blue.webp'},sinCartel:true,reloj:juego.min*60000,dice:mi?`Empieza ${nom[1-yo]}. ¡Suerte!`:'¡Empiezas tú! ¡Suerte!',final:(f,g)=>final(f,g)});VOZ.pinta()}
 const enJ=()=>P&&P.tipo==='online'&&!P.fin;let cola=Promise.resolve();
 function recibe(m){if(!m||typeof m!=='object')return;
  if(m.t==='hola'){clearTimeout(limite);if(m.j!=='jaquebot'){problema('Ese código es de otro juego.');return}nom[1-yo]=limpio(m.n)||nom[1-yo]||'Rival';if(yo===0)setTimeout(()=>L&&empezar(),350)}
  else if(m.t==='empieza'&&yo===1){if(Array.isArray(m.nom))nom=[limpio(m.nom[0])||'Jugador 1',nom[1]];juego={h:m.h?1:0,min:[0,5,10,30].includes(m.min)?m.min:0};arranca()}
  else if(m.t==='m'){const id=P&&P.id;cola=cola.then(async()=>{for(let i=0;i<80&&P&&P.id===id&&(P.ocup||P.h.length<m.n);i++)await espera(100);if(!enJ()||P.id!==id||P.h.length!==m.n||P.pos.t===P.yo)return;const j=P.pos.deUci(String(m.u));if(!j)return problema('Ha llegado una jugada que no es legal. Empezad otra partida.');if(P.reloj&&m.r>=0){const r=Math.min(P.reloj[P.pos.t],Number(m.r)||0);await hacer(j,{remota:true});if(enJ())P.reloj[P.pos.t^1]=r;hud()}else await hacer(j,{remota:true})})}
  else if(m.t==='rinde'){if(enJ())acaba({g:P.yo,por:'rinde'})}
  else if(m.t==='tiempo'){if(enJ())acaba({g:P.yo,por:'tiempo'})}
  else if(m.t==='tablas'){if(enJ()){SON('pista');dice(`${nom[1-yo]} te ofrece tablas.`,{p:'serio',b:[['Aceptar',()=>{manda({t:'pacto'});acaba({g:-1,por:'pacto'})},'verde'],['Seguir',()=>{manda({t:'notablas'});dice('¡La partida sigue!')}]]})}}
  else if(m.t==='pacto'){if(enJ()&&tab)acaba({g:-1,por:'pacto'})}
  else if(m.t==='notablas'){tab=false;if(enJ())dice(`${nom[1-yo]} quiere seguir jugando.`)}
  else if(m.t==='cara'){if(['celebrando','serio','golpeado'].includes(m.c))cara(1-yo,m.c)}
  else if(m.t==='rev'){rev[1-yo]=true;const e=$('#d2r');if(e&&!rev[yo])e.querySelector('b').textContent='¡Aceptar revancha!';ambos()}
  else if(m.t==='voz')VOZ.avisa(m.v===true,nom[1-yo]);
  else if(m.t==='adios')seFue()}
 const ambos=()=>{if(yo===0&&rev[0]&&rev[1])empezar(true)};
 function cara(q,c){const j=$(q===yo?'#jYo':'#jRiv').getBoundingClientRect(),i=document.createElement('img');i.src=lu(c);i.style.cssText=`position:fixed;z-index:14;height:96px;left:${j.left+j.width/2}px;top:${q===yo?j.top-100:j.bottom+4}px;pointer-events:none`;document.body.append(i);SON('salta');i.animate([{transform:'translateX(-50%) scale(0)'},{transform:'translateX(-50%) scale(1.15)',offset:.12},{transform:'translateX(-50%)',offset:.2},{transform:'translateX(-50%) rotate(6deg)',offset:.5},{transform:'translateX(-50%)',offset:.85},{transform:'translateX(-50%) scale(0)'}],{duration:1900}).finished.then(()=>i.remove())}
 function final(f,gano){G.on[f.g<0?1:gano?0:2]++;guarda();C2.sube();const r=esc(nom[1-yo]);let mon=gano?25:f.g<0?10:5;const pinta=()=>{abre(`<img class="lucas" src="${lu(f.g<0?'serio':gano?'celebrando':'golpeado')}" alt=""><h2>${f.g<0?'Tablas':gano?'¡Has ganado!':`Gana ${r}`}</h2><p>${ARTE[f.por]}.</p>${premio(mon)}<button class="btn oro" id="d2r"><b>${rev[yo]?'Esperando…':rev[1-yo]?'¡Aceptar revancha!':'Revancha'}</b></button>${P.h.length>5?'<button class="btn" id="d2a">Repasar con Lucas</button>':''}<button class="btn" id="d2f">Salir</button>`,true);mon=0;
   $('#d2r').onclick=()=>{if(rev[yo])return;rev[yo]=true;SON('toca');$('#d2r').disabled=true;$('#d2r b').textContent='Esperando…';manda({t:'rev'});ambos()};if($('#d2a'))$('#d2a').onclick=()=>{SON('toca');analiza(pinta)};$('#d2f').onclick=()=>ir('inicio')};pinta()}
 return{menu,invitado,corta,get yo(){return yo},get activo(){return yo>=0},get via(){return L?L.via:''},avisa:t=>manda({t}),jugada(u){manda({t:'m',u,n:P.h.length-1,r:P.reloj?Math.round(P.reloj[P.pos.t^1]):-1})},
  tablas(){if(!enJ())return;tab=true;manda({t:'tablas'});dice('Has ofrecido tablas. A ver qué dice.')},cara(c){cara(yo,c);manda({t:'cara',c})},
  salir(){abre('<h2>¿Dejar la partida?</h2><p>Si te vas, gana tu rival.</p><div class="fila"><button class="btn oro" data-c>Seguir</button><button class="btn" id="d2f">Salir</button></div>');$('#d2f').onclick=()=>{if(P)P.fin=true;G.on[2]++;guarda();ir('inicio')}}}
})();
