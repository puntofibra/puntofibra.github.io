/* LUCASDOKU · A DOBLES: los dos móviles conectados directamente (WebRTC).
   El Apps Script de LUCAS EVOLUCIONA solo guarda la invitación del QR para emparejarlos.
   El anfitrión (0) decide quién llega antes a cada casilla; el invitado (1) pide y recibe. */
const API='https://script.google.com/macros/s/AKfycbxuAnsDCHTgzEPETftmWm6Zoeb7BVfad9bydoFH6mk860tnN4Q3CFWXPDHmhojbCYsvKg/exec';
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const D2=(()=>{
 const ICE={iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']}]};
 let pc=null,dc=null,yo=-1,cod='',nom=['',''],tam=8,sonda=0,limite=0,rev=[false,false],turno=0;
 const limpio=n=>String(n||'').replace(/[<>"]/g,'').trim().slice(0,12);
 async function api(accion,d,ms=20000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await(await fetch(API,{method:'POST',body:JSON.stringify({accion,...d}),signal:c.signal})).json();return r}catch(e){return{ok:false,error:'No hay conexión. Inténtalo otra vez.'}}finally{clearTimeout(t)}}
 async function pide(a,d){const r=await api(a,d);if(!r.ok)throw new Error(String(r.error||'Algo ha fallado').replace(/^Error:\s*/,''));return r}
 const manda=o=>{try{dc&&dc.readyState==='open'&&dc.send(JSON.stringify(o))}catch(e){}};
 const hielo=()=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,3500);pc.addEventListener('icegatheringstatechange',()=>{if(pc&&pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
 function corta(adios){turno++;if(adios)manda({t:'adios'});clearInterval(sonda);clearTimeout(limite);const d=dc,p=pc;dc=pc=null;yo=-1;setTimeout(()=>{try{d&&d.close();p&&p.close()}catch(e){}},adios?250:0)}
 function canal(c){dc=c;c.onopen=()=>{manda({t:'hola',j:'lucasdoku',n:nom[yo]})};c.onclose=()=>{if(dc===c)seFue()};c.onmessage=e=>{if(dc!==c)return;let m;try{m=JSON.parse(e.data)}catch(_){return}recibe(m)}}
 function vigila(p){p.onconnectionstatechange=()=>{if(pc!==p)return;if(p.connectionState==='failed')dc&&dc.readyState==='open'?seFue():fallida()}}
 function seFue(){const r=esc(nom[1-yo]||'Tu rival');corta();if(P)P.vivo=false;oc=true;abre(`<h2>Partida cortada</h2><p>${r} se ha desconectado.</p><button class="btn oro" id="d2f">Volver al inicio</button>`,true);$('#d2f').onclick=()=>ir('inicio')}
 function fallida(){if(!pc)return;corta();abre('<h2>No se han encontrado</h2><p>Los dos móviles no han podido conectarse. Poneos en la misma wifi y probad otra vez.</p><button class="btn oro" id="d2f">Volver</button>',true);$('#d2f').onclick=menu}
 const problema=e=>{corta();abre(`<h2>Vaya</h2><p>${esc(e.message||e)}</p><button class="btn oro" id="d2f">Volver</button>`,true);$('#d2f').onclick=menu};

 /* ---------- menús ---------- */
 function menu(){if(!('RTCPeerConnection'in window)){abre('<h2>A dobles</h2><p>Este navegador no permite jugar a dobles.</p><button class="btn oro" data-c>Vale</button>');return}
  abre(`<h2>A dobles</h2><p>Los dos en el mismo tablero, a la vez. Gana quien consiga más puntos.</p><label class="campo">Tu nombre<input id="d2n" maxlength="12" autocomplete="nickname" value="${esc(G.nom||'')}" placeholder="Jugador 1"></label>
  <div class="tams" role="radiogroup" aria-label="Tamaño">${[[7,'Rápida'],[8,'Normal'],[10,'Larga']].map(([n,t])=>`<button role="radio" aria-checked="${n===tam}" data-n="${n}">${t}<small>${n} × ${n}</small></button>`).join('')}</div>
  <button class="btn oro grande" id="d2c"><b>CREAR PARTIDA</b></button><div class="unir"><input id="d2k" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="Código" aria-label="Código de la partida"><button class="btn claro" id="d2u">Unirme</button></div><div class="fila"><button class="btn claro" id="d2h">Cómo se juega</button><button class="btn claro" data-c>Volver</button></div>`);
  const nombre=()=>{G.nom=limpio($('#d2n').value);guarda()};
  $$('.tams button').forEach(b=>b.onclick=()=>{SON('toca');tam=+b.dataset.n;$$('.tams button').forEach(x=>x.setAttribute('aria-checked',x===b))});
  $('#d2c').onclick=()=>{SON('toca');nombre();crear()};$('#d2h').onclick=()=>{nombre();SON('toca');como(false,true)};
  $('#d2u').onclick=()=>{const k=$('#d2k').value.toUpperCase().replace(/[^A-Z]/g,'');if(k.length!==4){SON('no');$('#d2k').focus();return}SON('toca');nombre();unir(k)}}
 const espero=t=>{abre(`<h2>A dobles</h2><div class="rueda"></div><p id="d2t">${t}</p><button class="btn claro" id="d2x">Cancelar</button>`,true);$('#d2x').onclick=()=>{corta();menu()}};
 async function crear(){corta();yo=0;nom=[G.nom||'Jugador 1',''];const v=turno;espero('Preparando la partida…');
  try{const p=pc=new RTCPeerConnection(ICE);vigila(p);canal(p.createDataChannel('lucasdoku',{ordered:true}));await p.setLocalDescription(await p.createOffer());await hielo();if(v!==turno)return;
   const r=await pide('salaCrear',{sdp:p.localDescription.sdp,nombre:nom[0]});if(v!==turno)return;cod=r.code;const url=URLJ+'?dobles='+cod;
   abre(`<h2>Que escanee esto</h2><div class="qr"></div><p>con la cámara de su móvil, o que entre en «A dobles» y escriba</p><div class="cod">${esc(cod)}</div><p id="d2t">Esperando a tu rival…</p><div class="fila"><button class="btn oro" id="d2e">Enviar enlace</button><button class="btn claro" id="d2x">Cancelar</button></div>`,true);
   const q=qrcode(0,'M');q.addData(url);q.make();$('.qr').innerHTML=`<img alt="Código QR de la partida" src="${q.createDataURL(6,0)}">`;
   $('#d2x').onclick=()=>{corta();menu()};$('#d2e').onclick=()=>{const t='¡Juega conmigo a dobles en LUCASDOKU! '+url;navigator.share?navigator.share({text:t}).catch(()=>{}):open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')};
   let ocupado=false;sonda=setInterval(async()=>{if(ocupado)return;ocupado=true;const s=await api('salaVer',{code:cod,rol:'host'},8000);ocupado=false;if(v!==turno)return;
    if(!s.ok){if(/caducado|no existe/.test(s.error||'')){clearInterval(sonda);const e=$('#d2t');if(e)e.textContent='El código ha caducado. Crea otra partida.'}return}
    if(s.a&&!p.remoteDescription){clearInterval(sonda);const e=$('#d2t');if(e)e.textContent=(s.gn||'Tu rival')+' está entrando…';limite=setTimeout(fallida,20000);try{await p.setRemoteDescription({type:'answer',sdp:s.a})}catch(_){fallida()}}},1300)
  }catch(e){if(v===turno)problema(e)}}
 async function unir(c){corta();yo=1;cod=c;nom=['',G.nom||'Jugador 2'];const v=turno;espero('Buscando la partida '+esc(c)+'…');
  try{const s=await pide('salaVer',{code:c,rol:'guest'});if(v!==turno)return;nom[0]=limpio(s.hn)||'Jugador 1';const p=pc=new RTCPeerConnection(ICE);vigila(p);p.ondatachannel=e=>canal(e.channel);
   await p.setRemoteDescription({type:'offer',sdp:s.o});await p.setLocalDescription(await p.createAnswer());await hielo();if(v!==turno)return;await pide('salaUnir',{code:c,sdp:p.localDescription.sdp,nombre:nom[1]});if(v!==turno)return;
   const e=$('#d2t');if(e)e.textContent='Conectando con '+nom[0]+'…';limite=setTimeout(fallida,20000)}catch(e){if(v===turno)problema(e)}}
 /* llega desde el QR */
 function invitado(c){abre(`<img class="lucas" src="${img('saltando')}" alt=""><h2>¡Te han retado!</h2><p>Partida a dobles <b>${esc(c)}</b></p><label class="campo">Tu nombre<input id="d2n" maxlength="12" autocomplete="nickname" value="${esc(G.nom||'')}" placeholder="Jugador 2"></label><button class="btn oro grande" id="d2c"><b>ENTRAR</b></button><button class="btn claro" id="d2h">Cómo se juega</button>`,true);
  const nombre=()=>{G.nom=limpio($('#d2n').value);guarda()};$('#d2c').onclick=()=>{SON('toca');nombre();unir(c)};$('#d2h').onclick=()=>{nombre();como(false,true,()=>invitado(c))}}

 /* ---------- mensajes ---------- */
 function empezar(){const pos=[...NIVELES,...DIARIOS].filter(x=>x.length===tam*tam),c=pos[Math.random()*pos.length|0];manda({t:'empieza',c,nom});arranca(c)}
 function arranca(c){clearTimeout(limite);clearInterval(sonda);rev=[false,false];P={tipo:'2',cod:c,m:'',v:3,p:0,ay:0,f:0,t:0,q:[],pts:[0,0],fal:[0,0],vivo:false};FX.para();ir('juego')}
 const casilla=k=>Number.isInteger(k)&&P&&P.e&&k>=0&&k<P.e.length;
 function recibe(m){if(!m||typeof m!=='object')return;
  if(m.t==='hola'){clearTimeout(limite);if(m.j!=='lucasdoku'){problema('Ese código es de otro juego.');return}nom[1-yo]=limpio(m.n)||nom[1-yo]||'Rival';if(yo===0)setTimeout(()=>dc&&empezar(),350)}
  else if(m.t==='empieza'&&yo===1){if(!/^\d+$/.test(m.c)||![49,64,100].includes(m.c.length))return;if(Array.isArray(m.nom))nom=[limpio(m.nom[0])||'Jugador 1',nom[1]];arranca(m.c)}
  else if(m.t==='x'){if(!casilla(m.k)||!P.vivo||!'.x'.includes(P.e[m.k]))return;const q=yo===0?1:(m.q?1:0),v=!!m.v;if((P.e[m.k]==='x')!==v||(v&&P.q[m.k]!==q)){P.e[m.k]=v?'x':'.';P.q[m.k]=q;dibuja(m.k);if(q!==yo)SON(v?'x':'quita')}if(yo===0)manda({t:'x',k:m.k,v,q:1})}
  else if(m.t==='p'&&yo===0){if(casilla(m.k)&&P.vivo)resuelve(1,m.k)}
  else if(m.t==='r'&&yo===1){if(casilla(m.k)&&P.e[m.k]!=='L')aplica(m.k,m.q?1:0,!!m.ok,m.pts)}
  else if(m.t==='cara'){if(['celebrando','serio','golpeado'].includes(m.c))cara(1-yo,m.c)}
  else if(m.t==='rev'){rev[1-yo]=true;const e=$('#d2r');if(e&&!rev[yo])e.querySelector('b').textContent='¡ACEPTAR REVANCHA!';ambos()}
  else if(m.t==='adios')seFue()}
 const ambos=()=>{if(yo===0&&rev[0]&&rev[1])empezar()};
 /* el anfitrión decide */
 function resuelve(q,k){if('Lm'.includes(P.e[k])||vista(k))return;const ok=P.sol.has(k);P.pts[q]+=ok?1:-1;if(!ok)P.fal[q]++;manda({t:'r',k,q,ok,pts:P.pts});aplica(k,q,ok,P.pts)}
 function aplica(k,q,ok,pts){celdas[k].classList.remove('carga');if(Array.isArray(pts))P.pts=[pts[0]|0,pts[1]|0];if(yo===1&&!ok)P.fal[q]++;P.q[k]=q;if(ok)coloca(k);else estropea(k);vuela(k,q,ok);
  const r=nom[1-yo],me=q===yo;setTimeout(()=>{if(P.vivo)dice(ok?me?'¡Punto para ti!':r+' se lleva ese.':me?'¡Ay! Ese no era: pierdes un punto.':r+' ha fallado y pierde un punto.')},ok?340:260)}
 function vuela(k,q,ok){setTimeout(()=>{const[x,y]=centro(k),e=document.createElement('b'),r=$$('.jug')[q===yo?0:1].getBoundingClientRect();e.className='vuela'+(ok?'':' neg');e.textContent=ok?'+1':'−1';document.body.append(e);
  e.animate([{transform:`translate(${x}px,${y}px) translate(-50%,-50%) scale(.3)`},{transform:`translate(${x}px,${y-46}px) translate(-50%,-50%) scale(1.5)`,offset:.3},{transform:`translate(${x}px,${y-46}px) translate(-50%,-50%) scale(1.3)`,offset:.5},{transform:`translate(${r.left+r.width/2}px,${r.top+r.height/2}px) translate(-50%,-50%) scale(.7)`}],{duration:950,easing:'ease-in-out'}).finished.then(()=>{e.remove();marcador(q)})},ok?340:240)}
 function marcador(late){const h=q=>`<div class="jug ${q===yo?'yo':'riv'} ${P.pts[q]>P.pts[1-q]?'va':''}"><span>${q===yo?'Tú':esc(nom[q])}</span><b>${String(P.pts[q]).replace('-','−')}</b></div>`;$('#marcador').innerHTML=h(yo)+h(1-yo);if(late!=null){const e=$$('.jug')[late===yo?0:1];e.animate([{scale:1},{scale:1.22},{scale:1}],{duration:320})}}
 function cara(q,c){const j=$$('.jug')[q===yo?0:1];if(!j)return;$$('.cara2').forEach(x=>x.dataset.q==q&&x.remove());const i=document.createElement('img');i.className='cara2';i.dataset.q=q;i.src=img(c);const r=j.getBoundingClientRect();i.style.left=r.left+r.width/2+'px';i.style.top=r.bottom+4+'px';document.body.append(i);SON('salto',c==='celebrando'?6:c==='serio'?2:0);
  i.animate([{transform:'translateX(-50%) scale(0)'},{transform:'translateX(-50%) scale(1.15)',offset:.12},{transform:'translateX(-50%)',offset:.2},{transform:'translateX(-50%) rotate(6deg)',offset:.5},{transform:'translateX(-50%)',offset:.85},{transform:'translateX(-50%) scale(0)'}],{duration:1900}).finished.then(()=>i.remove())}
 async function cuenta(){const yoP=P;for(const t of['3','2','1','¡YA!']){if(P!==yoP||pant!=='juego'||yo<0)return;const e=document.createElement('div');e.className='cuenta';e.textContent=t;document.body.append(e);SON(t==='¡YA!'?'gana':'losa',4);vib(20);e.animate([{transform:'scale(2.4)',opacity:0},{transform:'scale(1)',opacity:1,offset:.3},{transform:'scale(1)',opacity:1,offset:.7},{transform:'scale(.5)',opacity:0}],{duration:620}).finished.then(()=>e.remove());if(t==='¡YA!'){P.vivo=true;oc=false}else await espera(640)}}
 function final(){P.vivo=false;const a=P.pts[yo],b=P.pts[1-yo],g=a>b,e=a===b,r=esc(nom[1-yo]),n=x=>String(x).replace('-','−');SON(g||e?'gana':'pierde');if(g)FX.confeti(innerWidth/2,innerHeight*.7,120,COL,1.1);
  abre(`<img class="lucas" src="${img(g?'celebrando':e?'serio':'golpeado')}" alt=""><h2>${g?'¡HAS GANADO!':e?'¡Empate!':'Gana '+r}</h2><div class="duelo"><span class="${g?'va':''}">Tú<b>${n(a)}</b><small>${P.fal[yo]} ${P.fal[yo]===1?'fallo':'fallos'}</small></span><span class="${!g&&!e?'va':''}">${r}<b>${n(b)}</b><small>${P.fal[1-yo]} ${P.fal[1-yo]===1?'fallo':'fallos'}</small></span></div><button class="btn oro grande" id="d2r"><b>${rev[1-yo]?'¡ACEPTAR REVANCHA!':'REVANCHA'}</b></button><button class="btn claro" id="d2f">Salir</button>`,true);
  $('#d2r').onclick=()=>{if(rev[yo])return;rev[yo]=true;SON('toca');$('#d2r').disabled=true;$('#d2r b').textContent='Esperando…';manda({t:'rev'});ambos()};$('#d2f').onclick=()=>{corta(true);ir('inicio')}}
 return{menu,invitado,cuenta,marcador,final,corta,get yo(){return yo},get activo(){return yo>=0},
  tacha(k,v){manda({t:'x',k,v,q:yo})},
  pon(k){if(!P.vivo||P.e[k]==='L')return;if(P.e[k]==='m'||vista(k))return choca(k);if(yo===0)resuelve(0,k);else{manda({t:'p',k});celdas[k].classList.add('carga');setTimeout(()=>celdas[k]&&celdas[k].classList.remove('carga'),900)}},
  cara(c){cara(yo,c);manda({t:'cara',c})},
  salir(){abre('<h2>¿Dejar la partida?</h2><p>Se acaba para los dos.</p><div class="fila"><button class="btn oro" data-c>Seguir</button><button class="btn claro" id="d2f">Salir</button></div>');$('#d2f').onclick=()=>{corta(true);ir('inicio')}}}
})();
