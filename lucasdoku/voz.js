/* LUCASDOKU · hablar en el multijugador, cuando sois dos. Solo suena si los DOS tienen el altavoz encendido.
   Con conexión directa va por WebRTC. Si no la hay, por el mismo relé cifrado: voz a 8 kHz (como un teléfono) y sin enviar los silencios. */
const VOZ=(()=>{let yo=false,el=false,micro=null,ctx=null,nodo=null,pistaTx=null,remoto=null,L=null,cuando=0,sec=0,vigia=0,oyendo=0,rele=false,pidiendo=false;
 const RG=new WeakMap();let actual=null;const u8=x=>{x=Math.max(-1,Math.min(1,x));const s=x<0?128:0,m=Math.log(1+255*Math.abs(x))/5.545177;return s|(m*127|0)},f8=b=>{const m=(b&127)/127;return(b&128?-1:1)*(Math.pow(256,m)-1)/255};
 const activo=()=>yo&&el;
 function pinta(){const b=$('#bHablar');if(!b)return;b.hidden=!L;b.className='btn claro '+(activo()?'dos':yo?'espera':el?'llama':'off');b.setAttribute('aria-pressed',yo);b.setAttribute('aria-label',activo()?'Hablando. Tocar para apagar':yo?'Esperando a que el otro encienda su altavoz':'Encender el altavoz para hablar')}
 const TRAB=`registerProcessor('mic',class extends AudioWorkletProcessor{constructor(){super();this.a=[];this.r=sampleRate/8000;this.p=0;this.s=0;this.n=0}process(i){const c=i[0][0];if(c)for(const x of c){this.s+=x;this.n++;this.p++;if(this.p>=this.r){this.a.push(this.s/this.n);this.p-=this.r;this.s=this.n=0;if(this.a.length>=800){this.port.postMessage(new Float32Array(this.a));this.a=[]}}}return true}})`;
 async function enciende(){if(pidiendo)return;pidiendo=true;try{
   if(!ctx)ctx=new(window.AudioContext||window.webkitAudioContext)();ctx.resume();
   micro=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
   if(!D2.activo){apagaMicro();return}
   yo=true;L&&L.manda({t:'voz',v:true});SON('pista');dice(el?'¡Ya podéis hablar!':'Altavoz encendido. Cuando el otro encienda el suyo, podréis hablar.');
   if(ctx.audioWorklet&&!nodo){try{const u=URL.createObjectURL(new Blob([TRAB],{type:'text/javascript'}));await ctx.audioWorklet.addModule(u);URL.revokeObjectURL(u);nodo=new AudioWorkletNode(ctx,'mic');nodo.port.onmessage=e=>captura(e.data)}catch(e){nodo=null}}
   if(nodo&&micro)ctx.createMediaStreamSource(micro).connect(nodo);
   aplica()}catch(e){abre(`<h2>Micrófono</h2><p>${e.name==='NotAllowedError'?'Para hablar tienes que dar permiso al micrófono. Se cambia en el candado o los ajustes de la barra de direcciones.':'No he podido usar el micrófono de este móvil.'}</p><button class="btn oro" data-c>Vale</button>`)}finally{pidiendo=false;pinta()}}
 function apagaMicro(){if(micro)micro.getTracks().forEach(t=>t.stop());micro=null}
 function apaga(avisa=true){if(yo&&avisa&&L)L.manda({t:'voz',v:false});yo=false;apagaMicro();aplica();pinta()}
 let calla=0;function captura(a){if(!activo()||!rele||!L)return;let r=0;for(const x of a)r+=x*x;r=Math.sqrt(r/a.length);if(r>.006)calla=4;else if(calla)calla--;if(!calla)return;const b=new Uint8Array(a.length+3);b[0]=1;sec=(sec+1)&65535;b[1]=sec>>8;b[2]=sec&255;for(let i=0;i<a.length;i++)b[i+3]=u8(a[i]);L.crudo(b)}
 let ultimaRx=-1;function llega(b){if(!activo()||!ctx)return;const n=b[1]<<8|b[2];if(ultimaRx>=0&&((n-ultimaRx)&65535)>32768||n===ultimaRx)return;ultimaRx=n;VOZ.n=(VOZ.n||0)+1;const l=b.length-3;if(l<1||l>4000)return;const B=ctx.createBuffer(1,l,8000),d=B.getChannelData(0);for(let i=0;i<l;i++)d[i]=f8(b[i+3]);const t=ctx.currentTime;if(cuando<t)cuando=t+.16;if(cuando-t>.9)return;const s=ctx.createBufferSource();s.buffer=B;s.connect(ctx.destination);s.start(cuando);cuando+=l/8000;late()}
 function late(){const t=Date.now();if(t-oyendo<260)return;oyendo=t;const j=$$('.jug')[1];j&&j.animate([{boxShadow:'0 0 0 0 var(--led)'},{boxShadow:'0 0 0 7px transparent'}],{duration:520})}
 function oreja(){if(!actual.st)return;if(!remoto){remoto=new Audio();remoto.autoplay=true}remoto.srcObject=actual.st;remoto.muted=true}
 function aplica(){const a=activo();rele=a&&L&&L.via!=='directa';const t=a&&!rele&&micro?micro.getAudioTracks()[0]:null;if(pistaTx&&pistaTx.sender.track!==t)pistaTx.sender.replaceTrack(t).catch(()=>{});if(remoto){remoto.muted=!(a&&!rele);if(a&&!rele)remoto.play().catch(()=>{})}
  clearInterval(vigia);if(a)vigia=setInterval(()=>{if(L&&(L.via!=='directa')!==rele)aplica();if(!rele&&pistaTx&&pistaTx.receiver.getSynchronizationSources){const s=pistaTx.receiver.getSynchronizationSources()[0];if(s&&s.audioLevel>.02)late()}},300)}
 return{pinta,
  /* antes de crear la oferta (anfitrión) o la respuesta (invitado) se deja sitio para la voz; así luego no hay que renegociar */
  prepara(pc,oferta){const g={tx:null,st:null};RG.set(pc,g);try{pc.addEventListener('track',e=>{g.st=new MediaStream([e.track]);if(actual===g)oreja()});if(oferta)g.tx=pc.addTransceiver('audio',{direction:'sendrecv'})}catch(e){}},
  responde(pc){try{const t=pc.getTransceivers().find(t=>t.receiver.track.kind==='audio')||null;if(t)t.direction='sendrecv';RG.get(pc).tx=t}catch(e){}},
  /* se llama al empezar cada partida: con quién se habla */
  une(l,pc){if(L===l)return;this.fin();L=l;actual=RG.get(pc)||null;if(actual){pistaTx=actual.tx;oreja()}pinta()},llega,
  avisa(v,nombre){el=!!v;aplica();pinta();if(el&&!yo){SON('pista');dice(nombre+' quiere hablar. Toca el altavoz.')}else if(activo()){SON('pista');dice('¡Ya podéis hablar!')}else if(yo)dice(nombre+' ha apagado su altavoz.')},
  cambia(){yo?apaga():enciende()},
  fin(){yo=el=false;apagaMicro();clearInterval(vigia);if(remoto){remoto.muted=true;remoto.srcObject=null}pistaTx=remoto=L=actual=null;cuando=0;ultimaRx=-1;pinta()},
  get estado(){return{yo,el,rele,ultimaRx}}}
})();
