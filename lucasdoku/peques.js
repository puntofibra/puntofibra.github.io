/* LUCASDOKU · MODO PEQUES: un toque, una regla cada vez, sin vidas ni tiempo, y todo hablado.
   40 niveles: 1-10 tablero de 3 · 11-20 de 4 (filas y columnas) · 21-30 colores · 31-40 además no se tocan. G.peq = niveles hechos. */
const K=(()=>{
 const COLOR4='1111331033103222 1222102200330333 3000320022012111 2200221133113331 3322332022201100 1222102210031103 3332112201220111 0000110011231223 3300330021102111 2233211011001100'.split(' ');
 const gira=t=>[...t].map((_,k)=>t[(k%5)*5+(k/5|0)]).join('');
 /* frases con nombre: si existe voz/<nombre>.mp3 en AUDIOS suena esa grabación; si no, la voz del móvil */
 const AUDIOS=[];
 const F={hola:'¡Hola! Ayúdame a colocar a mis amigos. Toca una casilla con luz.',sitio:'Cada amigo quiere una fila y una columna para él solo.',luz:'Busca una casilla con luz.',colores:'¡Ahora hay colores! Un amigo en cada color.',tocar:'A los amigos les gusta tener sitio. ¡No se pueden tocar!',no:'¡Uy! Aquí no quepo. Busca una casilla con luz.',casi:'¡Uy! Así no cabemos todos. Prueba en otra casilla.',bien1:'¡Muy bien!',bien2:'¡Qué buen sitio!',bien3:'¡Genial!',ultimo:'¡Solo falta uno!',gana1:'¡Lo has conseguido!',gana2:'¡Todos en su sitio!',pega:'¡Una pegatina nueva para tu álbum!',fiesta:'¡Fiesta! ¡Han venido todos los amigos!',elige:'¿Con quién quieres jugar?',fin:'¡Eres una estrella! Ya puedes jugar al juego de los mayores.'};
 let audio=null,reloj=0;
 function calla(){try{speechSynthesis.cancel()}catch(e){}if(audio){audio.pause();audio=null}}
 function di(...ids){if(!G.voz)return;calla();if(ids.every(i=>AUDIOS.includes(i))){const s=()=>{const i=ids.shift();if(!i)return;audio=new Audio(`voz/${i}.mp3`);audio.onended=s;audio.play().catch(()=>{})};return s()}
  try{const u=new SpeechSynthesisUtterance(ids.map(i=>F[i]).join(' ')),v=speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang));u.lang='es-ES';u.voice=v.find(x=>/es.ES/i.test(x.lang))||v[0]||null;u.rate=.95;u.pitch=1.35;speechSynthesis.speak(u)}catch(e){}}
 let ultima=['luz'];const habla=(...ids)=>{ultima=ids;dice(ids.map(i=>F[i]).join(' '));di(...ids)};

 /* ---------- niveles y reglas ---------- */
 function nivel(i){const n=i<10?3:i<30?4:5,colores=i>=20,tocar=i>=30;let cod=colores?tocar?[...NIVELES.slice(0,8),gira(NIVELES[2]),gira(NIVELES[5])][i-30]:COLOR4[i-20]:'0'.repeat(n*n);
  const x={tipo:'k',i,cod,colores,tocar,v:3,p:0,ay:0,f:0,t:0,m:''};x.n=n;x.reg=[...cod].map(Number);
  const s=completa(x,[],i*7+3),nf=i<10?1:i<20?(i<15?1:0):i<25?1:i<30?0:i<35?2:1;x.fijos=s.filter((_,j)=>[(i*2+1)%n,(i*2+3)%n].slice(0,nf).includes(j));return x}
 const choca=(x,a,b)=>{const n=x.n,A=a/n|0,B=b/n|0,c=a%n,d=b%n;return A===B||c===d||(x.colores&&x.reg[a]===x.reg[b])||(x.tocar&&Math.abs(A-B)<=1&&Math.abs(c-d)<=1)};
 /* una forma de terminar respetando lo ya puesto, o null; «g» varía cuál sale */
 function completa(x,ps,g=0){const n=x.n,r=[...ps],filas=[...Array(n).keys()].filter(f=>!ps.some(p=>(p/n|0)===f));return(function f(j){if(j===filas.length)return[...r].sort((a,b)=>a-b);for(let q=0;q<n;q++){const k=filas[j]*n+(q*(n===4?3:2)+g+j)%n;if(r.some(p=>choca(x,p,k)))continue;r.push(k);const s=f(j+1);if(s)return s;r.pop()}return null})(0)}

 /* ---------- partida ---------- */
 function empieza(i){calla();P=nivel(i);ir('juego')}
 function lista(){P.fijos.forEach(k=>P.e[k]='L');P.sol=new Set(completa(P,P.fijos));P.tono=COL[(P.i*3+4)%9]}
 function arranca(){oc=false;marca();P.fijos.forEach((k,j)=>setTimeout(()=>rayos(k),j*350));const i=P.i;habla(...(i===0?['hola']:i===1?['sitio','luz']:i===20?['colores']:i===30?['tocar']:['luz']));vigila()}
 const usadas=()=>puestos();
 function marca(){const ps=usadas();celdas.forEach((c,k)=>{const v=P.e[k],l=v==='.'&&!ps.some(p=>choca(P,p,k));c.classList.toggle('luzk',l);c.classList.toggle('apag',v!=='L'&&!l);c.classList.remove('brilla')})}
 function rayos(k){if(!celdas[k])return;const n=P.n,f=k/n|0,c=k%n,t=100/n,col=P.colores?COL[P.reg[k]]:'#fff';for(const[l,a,w,h,d]of[[0,f*t,100,t,'X'],[c*t,0,t,100,'Y']]){const e=document.createElement('div');e.className='rayo';e.style.cssText=`left:${l}%;top:${a}%;width:${w}%;height:${h}%;--r:${col};transform-origin:${(c+.5)*t}% ${(f+.5)*t}%`;if(d==='X')e.style.transformOrigin=(c+.5)*t+'% 50%';else e.style.transformOrigin='50% '+(f+.5)*t+'%';$('#tab').insertBefore(e,$('#celdas'));e.animate([{transform:`scale${d}(0)`,opacity:1},{transform:`scale${d}(1)`,opacity:.8,offset:.55},{transform:`scale${d}(1)`,opacity:0}],{duration:820,easing:'ease-out'}).finished.then(()=>e.remove())}}
 /* si no toca nada, la casilla buena brilla y se repite la ayuda */
 function vigila(){clearTimeout(reloj);const yo=P;reloj=setTimeout(()=>{if(P!==yo||pant!=='juego'||oc)return;const s=completa(P,usadas(),P.i),k=s&&s.find(x=>P.e[x]==='.');if(k!=null&&celdas[k])celdas[k].classList.add('brilla');coach('serio',1600);if(!document.hidden)di(...ultima)},8000)}
 function toca(k){if(oc)return;const im=celdas[k].querySelector('img');vigila();
  if(P.e[k]==='L'){SON(S.blando?'boing':'salto',usadas().indexOf(k));im&&im.animate(S.blando?[{transform:'none'},{transform:'scale(1.5,.5)'},{transform:'scale(.85,1.2)'},{transform:'none'}]:[{transform:'none'},{transform:'translateY(-26%) rotate(-8deg)'},{transform:'none'}],{duration:420,easing:'ease-out'});rayos(k);return}
  const q=usadas().filter(p=>choca(P,p,k));if(q.length||P.e[k]==='z'){SON('no');celdas[k].animate([{translate:'0'},{translate:'-7px'},{translate:'7px'},{translate:'0'}],{duration:240});q.forEach(p=>{rayos(p);const i=celdas[p].querySelector('img');i&&i.animate([{transform:'none'},{transform:'translateY(-30%) scale(1.12)'},{transform:'none'}],{duration:460,easing:'ease-out'})});coach('serio',1600);habla(q.length?'no':'casi');return}
  if(!completa(P,[...usadas(),k])){casi(k);return}
  coloca(k)}
 /* respeta las reglas, pero así no cabrían todos: aterriza, se lo piensa y se vuelve */
 function casi(k){oc=true;const yo=P,c=celdas[k];c.innerHTML=`<img src="${img('saltando',1)}" alt="">`;const m=c.firstChild;c.style.zIndex=5;SON('baja');m.animate([{transform:`translateY(-${tam*3}px)`,opacity:0},{opacity:1,offset:.3},{transform:'none'}],{duration:330,easing:'ease-in'});llamas(m,'saltando',330,1.3,50);
  setTimeout(()=>{if(P!==yo)return;m.src=img('serio',1);coach('serio',2200);habla('casi')},340);setTimeout(()=>{if(P!==yo)return;m.src=img('saltando',1);SON('baja');llamas(m,'saltando',700,1.4,50);m.animate([{transform:'none'},{transform:'scale(1.12,.86)',offset:.2},{transform:`translateY(-${innerHeight}px)`}],{duration:760,easing:'ease-in',fill:'forwards'})},1500);
  setTimeout(()=>{if(P!==yo)return;c.style.zIndex='';P.e[k]='z';dibuja(k);marca();oc=false;vigila()},2250)}
 function tras(k){marca();rayos(k);const q=P.n-usadas().length;coach('celebrando',1300);habla(q===1?'ultimo':'bien'+(1+Math.random()*3|0));vigila()}
 function final(){clearTimeout(reloj);const i=P.i,nueva=i>=(G.peq||0),fiesta=i%10===9;if(nueva)G.peq=i+1;guarda();C2.sube();SON('gana');FX.confeti(innerWidth*.15,innerHeight*.7,80,COL);FX.confeti(innerWidth*.85,innerHeight*.7,80,COL);
  const todos=SKINS.filter(s=>!s.proxima);
  abre(`<h2>${i===39?'¡ERES UNA ESTRELLA!':fiesta?'¡FIESTA!':'¡MUY BIEN!'}</h2>${fiesta?`<div class="baile">${todos.map((s,j)=>`<img src="skins/${s.id}/celebrando.webp" alt="" style="animation-delay:-${j*.17}s">`).join('')}</div>`:''}<div class="premio">${pega(i,true)}</div><p>${nueva?'¡Pegatina nueva!':'¡Otra vez perfecto!'}</p>${i<39?'<button class="btn oro grande" id="kS" aria-label="Siguiente"><svg viewBox="0 0 24 24" class="ico"><path d="M7 4v16l13-8z"/></svg></button>':''}<div class="fila"><button class="btn claro" id="kA">Mi álbum</button><button class="btn claro" id="kO">Otra vez</button></div>`,true);
  di(i===39?'fin':fiesta?'fiesta':'gana'+(1+i%2),...(nueva&&!fiesta&&i<39?['pega']:[]));const e=$('.premio .pega');e.animate([{transform:'scale(3) rotate(-40deg)',opacity:0},{transform:'scale(.85) rotate(8deg)',opacity:1,offset:.6},{transform:'none'}],{duration:700,delay:350,fill:'backwards',easing:'ease-in'});setTimeout(()=>{if(!e.isConnected)return;SON('estrella',2);const r=e.getBoundingClientRect();FX.chispas(r.left+r.width/2,r.top+r.height/2,60,COL,26)},800);
  if($('#kS'))$('#kS').onclick=()=>empieza(i+1);$('#kO').onclick=()=>empieza(i);$('#kA').onclick=()=>ir('peques').then(album)}

 /* ---------- pantalla y álbum ---------- */
 const POSES=['celebrando','quieto','saltando','serio','golpeado'];
 function pega(i,ya){const L=SKINS.filter(s=>!s.proxima),s=L[i%4],oro=i>=20,p=POSES[oro?4-(i/4|0)%5:(i/4|0)%5];return`<div class="pega ${ya?'':'falta'} ${oro?'oro':''}" style="--k:${s.col[(i*3)%9]}">${ya?`<img src="skins/${s.id}/${p}_p.webp" alt="Pegatina ${i+1}">`:`<b>${i+1}</b>`}</div>`}
 function album(){const n=G.peq||0;abre(`<h2>Mi álbum</h2><p>${n} de 40 pegatinas</p><div class="album">${Array.from({length:40},(_,i)=>pega(i,i<n)).join('')}</div><button class="btn oro" data-c>Cerrar</button>`);$$('.album .pega:not(.falta)').forEach(e=>e.onclick=()=>{SON(S.blando?'boing':'salto',Math.random()*8|0);e.animate([{transform:'none'},{transform:'scale(1.3) rotate(12deg)'},{transform:'none'}],{duration:380})})}
 function pantalla(){tema(0);calla();clearTimeout(reloj);const n=G.peq||0,L=SKINS.filter(s=>!s.proxima);
  $('#kAmigos').innerHTML=L.map(s=>`<button data-id="${s.id}" aria-pressed="${s.id===S.id}" aria-label="${s.nombre}"><img src="skins/${s.id}/${s.id===S.id?'celebrando':'quieto'}.webp" alt=""></button>`).join('');
  $$('#kAmigos button').forEach(b=>b.onclick=()=>{SON('pista');if(b.dataset.id===S.id)return;G.skin=b.dataset.id;G.skinT=Date.now();ponSkin(G.skin);guarda();C2.sube();pantalla()});const a=$('#kAmigos [aria-pressed=true] img');a.animate([{transform:'none'},{transform:'translateY(-16%) scale(.95,1.06)'},{transform:'scale(1.08,.92)'},{transform:'none'}],{duration:520,easing:'ease-out'});
  $('#kNiv').innerHTML=Array.from({length:40},(_,i)=>`<button class="niv ${i<n?'ya':i===n?'act':'no'}" data-i="${i}" ${i>n?'disabled':''} aria-label="Nivel ${i+1}">${i+1}</button>`).join('');$$('#kNiv .niv').forEach(b=>b.onclick=()=>empieza(+b.dataset.i));const x=$('#kNiv .act');if(x)x.scrollIntoView({block:'center'});voz()}
 function voz(){$$('.bVoz').forEach(b=>{b.classList.toggle('off',!G.voz);b.setAttribute('aria-pressed',!!G.voz)})}
 function cambiaVoz(){G.voz=G.voz?0:1;guarda();voz();if(G.voz)di(...(pant==='juego'?ultima:['elige']));else calla()}
 return{empieza,lista,arranca,toca,tras,final,marca,pantalla,album,cambiaVoz,voz,calla,repite:()=>{di(...ultima);$('#coach').animate([{transform:'none'},{transform:'translateY(-10%)'},{transform:'none'}],{duration:350})},nivel,completa,choca,seguir:()=>empieza(Math.min(G.peq||0,39))}
})();
