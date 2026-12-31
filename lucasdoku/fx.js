/* LUCASDOKU · partículas y sonido */
const FX=(()=>{
 const c=document.getElementById('fx'),x=c.getContext('2d');let F=['#ff4a12','#ff9a1f','#ffe27a','#fffdf0'],EST='fuego',FO={},P=[],E=[],W,H,dpr,vivo=false,ant=0;
 const suave=matchMedia('(prefers-reduced-motion:reduce)').matches?.35:1;
 function mide(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*dpr;c.height=H*dpr}
 addEventListener('resize',mide);mide();
 const az=(a,b)=>a+Math.random()*(b-a);
 function arranca(){if(!vivo){vivo=true;ant=performance.now();requestAnimationFrame(bucle)}}
 function mete(p){if(P.length<900){P.push(p);arranca()}}
 function bucle(t){const d=Math.min((t-ant)/1000,.05);ant=t;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
  E=E.filter(e=>e.el.isConnected&&t<e.fin);
  const L=[];for(const e of E){const m=caja(e.el);if(m)L.push([e,m])}
  for(const[e,m]of L){x.setTransform(...m.t);const h=m.h;
   if(EST==='fuego')e.pts.forEach(([px,py,ang=0],i)=>llama(px*m.w,py*h,ang,h,e,i,t));else if(EST==='arcoiris')arco(e.pts[0][0]*m.w,e.pts[0][1]*h,h,e,t);
   /* brasas y humo que caen */e.ac=(e.ac||0)+d*e.ritmo;while(e.ac>1){e.ac--;const[px,py,ang=0]=e.pts[Math.random()*e.pts.length|0],a=ang*Math.PI/180,l=h*(.12+Math.random()*.16)*e.f,p=new DOMPoint(px*m.w-Math.sin(a)*l,py*h+Math.cos(a)*l).matrixTransform(new DOMMatrix(m.t)),k=m.k;
    mete({x:p.x/dpr+az(-.02,.02)*k,y:p.y/dpr,vx:az(-.16,.16)*k-Math.sin(a)*k*.3,vy:az(.5,1.1)*k,v:az(.18,.5),m:.45,r:k*(FO.brasa?az(.018,.036):az(.003,.0085)),an:az(0,6),va:az(-5,5),col:F[FO.brasa?Math.random()*F.length|0:1+(Math.random()*2|0)],t:FO.brasa||'c'})}}
  /* se borra el fuego que tapa el propio robot: así sale de DENTRO de los cañones */
  x.globalCompositeOperation='destination-out';for(const[e,m]of L){x.setTransform(...m.t);try{x.drawImage(e.el,0,0,m.w,m.h)}catch(_){}}
  x.globalCompositeOperation='source-over';x.setTransform(dpr,0,0,dpr,0,0);
  P=P.filter(p=>(p.v-=d)>0);
  for(const p of P){p.vy+=(p.g||0)*d;p.vx*=1-(p.fr||0)*d;p.vy*=1-(p.fr||0)*d;p.x+=p.vx*d;p.y+=p.vy*d;const a=Math.min(1,p.v/p.m);x.globalAlpha=a*(p.a||1);x.fillStyle=p.col;
   if(p.t==='c'){x.beginPath();x.arc(p.x,p.y,p.r*(p.cre?2-a:a),0,7);x.fill()}
   else if(p.t==='o'){x.strokeStyle=p.col;x.lineWidth=p.r*.16*a+.5;x.beginPath();x.arc(p.x,p.y,p.r*(1.15-a*a*.85),0,7);x.stroke()}
   else if(p.t==='l'){x.strokeStyle=p.col;x.lineWidth=p.r;x.lineCap='round';x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*.045,p.y-p.vy*.045);x.stroke()}
   else if('shbf'.includes(p.t)){p.an+=p.va*d;x.save();x.translate(p.x,p.y);x.rotate(p.t==='h'?Math.sin(p.an)*.6:p.an);const r=p.r;x.beginPath();if(p.t==='s'){for(let i=0;i<10;i++){const q=i%2?r*.48:r*1.15,a=i*.6283-1.571;x.lineTo(q*Math.cos(a),q*Math.sin(a))}}else if(p.t==='h'){x.moveTo(0,r);x.bezierCurveTo(-r*1.7,-r*.2,-r*.8,-r*1.4,0,-r*.45);x.bezierCurveTo(r*.8,-r*1.4,r*1.7,-r*.2,0,r)}else if(p.t==='f'){x.fillStyle='#ff5d73';x.moveTo(0,r*1.15);x.bezierCurveTo(-r*1.5,r*.1,-r*1.1,-r*.8,0,-r*.6);x.bezierCurveTo(r*1.1,-r*.8,r*1.5,r*.1,0,r*1.15)}else{x.rect(-r,-r*.5,r*2,r*1.1);x.rect(-r*.75,-r*.85,r*.55,r*.4);x.rect(r*.2,-r*.85,r*.55,r*.4)}x.fill();if(p.t==='f'){x.fillStyle='#6cbf4b';x.beginPath();x.ellipse(-r*.35,-r*.68,r*.42,r*.2,.4,0,7);x.ellipse(r*.35,-r*.68,r*.42,r*.2,-.4,0,7);x.fill();x.fillStyle='#fff3c4';for(const[a,b]of[[-.4,-.1],[.4,-.1],[0,.25],[0,-.3]]){x.beginPath();x.arc(a*r,b*r,r*.1,0,7);x.fill()}}if(p.t==='b'){x.fillStyle='#0003';x.fillRect(-r,r*.28,r*2,r*.32)}x.restore()}
   else{p.an+=p.va*d;x.save();x.translate(p.x,p.y);x.rotate(p.an);x.scale(1,Math.cos(p.an*2.3));x.fillRect(-p.r,-p.r*.55,p.r*2,p.r*1.1);x.restore()}}
  x.globalAlpha=1;
  if(P.length||E.length)requestAnimationFrame(bucle);else{vivo=false;x.clearRect(0,0,W,H)}}
 /* sitio exacto del dibujo en pantalla, con su giro y su estirón */
 function caja(el){const r=el.getBoundingClientRect();if(!r.width||!el.naturalWidth)return null;const W0=el.offsetWidth,H0=el.offsetHeight,k=Math.min(W0/el.naturalWidth,H0/el.naturalHeight),w=el.naturalWidth*k,h=el.naturalHeight*k,s=getComputedStyle(el);
  let m=new DOMMatrix();if(s.rotate&&s.rotate!=='none')m=m.rotate(parseFloat(s.rotate));if(s.scale&&s.scale!=='none'){const[a,b]=s.scale.split(' ').map(Number);m=m.scale(a,b||a)}if(s.transform!=='none')m=m.multiply(new DOMMatrix(s.transform));
  const cx=r.left+r.width/2,cy=r.top+r.height/2;return{w,h,k:h*Math.hypot(m.c,m.d),t:[m.a*dpr,m.b*dpr,m.c*dpr,m.d*dpr,(cx-(m.a*w+m.c*h)/2)*dpr,(cy-(m.b*w+m.d*h)/2)*dpr]}}
 const rgba=(c,a)=>{const n=parseInt(c.slice(1),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`};
 /* estela de arcoíris */
 function arco(X,Y,h,e,t){const C=['#ff7f9f','#ffb066','#ffe56b','#8fe58a','#7fd0ff','#b99bff'],l=h*.52*e.f,b=h*.036,q=t/1000;for(let i=0;i<6;i++){const D=[],I=[],o=(i-3)*b;for(let n=0;n<=14;n++){const u=n/14,y=Y-h*.06+l*u,s=X+Math.sin(u*5-q*6)*h*.035*u,k=.62+u*.55;D.push([s+o*k,y]);I.unshift([s+(o+b*1.04)*k,y])}const g=x.createLinearGradient(0,Y-h*.06,0,Y-h*.06+l);g.addColorStop(0,rgba(C[i],1));g.addColorStop(.5,rgba(C[i],.9));g.addColorStop(1,rgba(C[i],0));x.fillStyle=g;x.beginPath();[...D,...I].forEach(p=>x.lineTo(...p));x.closePath();x.fill()}}
 /* una llamarada: cuatro capas que ondulan, sin bordes duros y afinándose hacia la punta */
 function llama(X,Y,ang,h,e,i,t){x.save();x.translate(X,Y);x.rotate(ang*Math.PI/180);const q=t/1000,fs=i*2.1,pul=1+.1*Math.sin(q*31+fs)+.07*Math.sin(q*53+fs*3)+(Math.random()-.5)*.05,largo=h*.34*e.f*pul*(i===1?1.12:1),y0=-h*.03,N=14;
  const g0=x.createRadialGradient(0,h*.03,0,0,h*.03,h*.13);g0.addColorStop(0,rgba(F[1],.42));g0.addColorStop(1,rgba(F[0],0));x.fillStyle=g0;x.fillRect(-h*.14,-h*.1,h*.28,h*.28);
  for(const[an,la,c,c2,a]of[[.05,1,F[0],F[0],.8],[.041,.8,F[1],F[0],.95],[.029,.58,F[2],F[1],1],[.017,.36,F[3],F[2],1]]){const l=largo*la,D=[],I=[];
   for(let n=0;n<=N;n++){const u=n/N,y=y0+(l-y0)*u,on=Math.sin(u*5.5-q*17+fs)*h*.016*u*u+Math.sin(u*11-q*29+fs)*h*.006*u,ab=h*an*(.62+.5*Math.sin(Math.PI*Math.min(1,.12+u*1.5)))*Math.pow(1-u,.62+.25*u)*(1+.07*Math.sin(u*14-q*36+fs));D.push([on+ab,y]);I.unshift([on-ab,y])}
   const g=x.createLinearGradient(0,y0,0,l);g.addColorStop(0,rgba(c,a));g.addColorStop(.45,rgba(c,a));g.addColorStop(.8,rgba(c2,a*.55));g.addColorStop(1,rgba(c2,0));x.fillStyle=g;
   const T=[...D,...I];x.beginPath();x.moveTo(...T[0]);for(let n=1;n<T.length-1;n++)x.quadraticCurveTo(...T[n],(T[n][0]+T[n+1][0])/2,(T[n][1]+T[n+1][1])/2);x.closePath();x.fill()}
  x.restore()}
 return{
  /* los 3 cañones de Lucas echan fuego */
  fuego(el,pts,ms,f=1,ritmo=70){const e={el,pts,f,ritmo:ritmo*suave,fin:performance.now()+ms};E.push(e);arranca();return()=>{e.fin=0}},
  humo(X,Y,k,n=12){for(let i=0;i<n*suave;i++){const s=i%2?1:-1;mete({x:X+s*az(0,k*.2),y:Y,vx:s*az(.5,2.4)*k,vy:az(-.5,.05)*k,fr:4,v:az(.3,.6),m:.6,r:k*az(.07,.15),col:'#f6fbf4',a:.75,cre:1,t:'c'})}},
  onda(X,Y,r,col){mete({x:X,y:Y,vx:0,vy:0,v:.5,m:.5,r,col,t:'o'})},
  chispas(X,Y,k,cols,n=16){for(let i=0;i<n*suave;i++){const a=az(0,6.283),v=az(2,6)*k;mete({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,fr:3.5,g:k*7,v:az(.35,.7),m:.6,r:Math.max(FO.chispa?4:2,k*(FO.chispa?.13:.06)),an:az(0,6),va:az(-6,6),col:cols[i%cols.length],t:FO.chispa||'l'})}},
  confeti(X,Y,n,cols,f=1){for(let i=0;i<n*suave;i++){const a=az(-2.6,-.55),v=az(350,1050)*f;mete({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,fr:1.1,g:900,v:az(1.4,2.8),m:.6,r:az(4,8)*(FO.confeti?1.35:1),an:az(0,6),va:az(-7,7),col:cols[i%cols.length],t:FO.confeti||'p'})}},
  skin(S){F=S.fuego;EST=S.estela||'fuego';FO=S.formas||{}},para(){E=[];P=[]}
 }})();
const SON=(()=>{let a,sal;const ESC=[0,2,4,7,9,12,14,16,19,21,24];
 function ctx(){if(!a){a=new(window.AudioContext||window.webkitAudioContext)();sal=a.createGain();sal.gain.value=.5;const k=a.createDynamicsCompressor();sal.connect(k);k.connect(a.destination)}if(a.state==='suspended')a.resume();return a}
 function nota(f,t=0,d=.2,v=.3,tipo='triangle',f2){const c=ctx(),w=S.son||{};if(w.tipo&&tipo!=='sine')tipo=w.tipo==='sine'?'triangle':w.tipo;f*=w.oct||1;if(f2)f2*=w.oct||1;if(tipo==='square'||tipo==='sawtooth')v*=.45;const o=c.createOscillator(),g=c.createGain(),T=c.currentTime+t;o.type=tipo;o.frequency.setValueAtTime(f,T);if(f2)o.frequency.exponentialRampToValueAtTime(f2,T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.008);g.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(g);g.connect(sal);o.start(T);o.stop(T+d+.05)}
 function ruido(t,d,v,f1,f2,q=.8){const c=ctx(),n=c.sampleRate*d|0,b=c.createBuffer(1,n,c.sampleRate),y=b.getChannelData(0);for(let i=0;i<n;i++)y[i]=Math.random()*2-1;const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain(),T=c.currentTime+t;s.buffer=b;fl.type='bandpass';fl.Q.value=q;fl.frequency.setValueAtTime(f1,T);fl.frequency.exponentialRampToValueAtTime(f2,T+d);g.gain.setValueAtTime(v,T);g.gain.exponentialRampToValueAtTime(.001,T+d);s.connect(fl);fl.connect(g);g.connect(sal);s.start(T)}
 const h=i=>392*2**(ESC[Math.min(i,10)]/12);
 const SO={toca(){nota(520,0,.07,.16,'sine',760)},x(){ruido(0,.05,.25,2600,1500);nota(300,0,.05,.1,'square')},quita(){nota(420,0,.06,.1,'sine',260)},no(){nota(190,0,.09,.16,'square')},
  boing(){nota(210,0,.13,.3,'sine',420);nota(420,.12,.2,.2,'sine',250)},
  baja(){ruido(0,.34,.5,2200,350)},pon(i=0){nota(110,0,.13,.5,'sine',55);nota(h(i),.02,.45,.26);nota(h(i)*2,.05,.5,.1,'sine');nota(h(i)*1.5,.09,.4,.12)},
  mal(){nota(230,0,.32,.26,'sawtooth',70);ruido(.02,.28,.5,900,160);nota(110,.13,.35,.2,'square',48)},
  pista(){[0,2,4].forEach((k,i)=>nota(h(k)*1.5,i*.07,.35,.16,'sine'))},salto(i){nota(h(i),0,.22,.2);nota(h(i)*.5,0,.2,.12,'square')},
  despega(){ruido(0,1.3,.7,180,2600,.5);nota(60,0,1.1,.3,'sawtooth',240)},estrella(i){nota(h(3+i*2),0,.5,.25);nota(h(3+i*2)*2,.05,.6,.12,'sine')},
  gana(){[0,2,3,5].forEach((k,i)=>{nota(h(k),i*.1,.5,.22);nota(h(k)/2,i*.1,.4,.13,'square')})},pierde(){[330,277,220,165].forEach((f,i)=>nota(f,i*.17,.3,.2,'sawtooth',f*.94))},risa(){[0,.13,.26,.39].forEach((t,i)=>nota(330-i*32,t,.12,.24,'sawtooth',220-i*22))},grr(j){nota(j?95:140,0,.5,.34,'sawtooth',j?48:75);ruido(0,.45,.28,420,130)},escupe(){ruido(0,.14,.5,700,2400);nota(180,.02,.14,.2,'sine',520)},moco(){nota(300,0,.16,.32,'sine',85);ruido(.01,.13,.4,900,240)},limpia(){nota(420,0,.09,.26,'sine',1150);ruido(0,.16,.3,1500,4200)},tiro(i=0){nota(520+i*70,0,.26,.24,'sine',1500+i*120)},golpe(){ruido(0,.16,.7,1400,170);nota(170,0,.17,.5,'sine',58)},bum(){ruido(0,.7,1,1100,70,.5);nota(120,0,.6,.6,'sine',32);[0,2,4,6].forEach((k,i)=>nota(h(k)*2,.12+i*.07,.4,.14,'sine'))},losa(i){nota(170+i*28,0,.1,.13,'sine',100+i*14)}};
 return(n,...r)=>{if(G.son)try{SO[n](...r)}catch(e){}}})();
