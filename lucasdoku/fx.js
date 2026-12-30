/* LUCASDOKU · partículas y sonido */
const FX=(()=>{
 const c=document.getElementById('fx'),x=c.getContext('2d');let F=['#ff7a1a','#ffd23f','#fffbe0'],P=[],E=[],W,H,dpr,vivo=false,ant=0;
 const suave=matchMedia('(prefers-reduced-motion:reduce)').matches?.35:1;
 function mide(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*dpr;c.height=H*dpr}
 addEventListener('resize',mide);mide();
 const az=(a,b)=>a+Math.random()*(b-a);
 function arranca(){if(!vivo){vivo=true;ant=performance.now();requestAnimationFrame(bucle)}}
 function mete(p){if(P.length<900){P.push(p);arranca()}}
 function bucle(t){const d=Math.min((t-ant)/1000,.05);ant=t;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
  E=E.filter(e=>e.el.isConnected&&t<e.fin);
  for(const e of E){const r=e.el.getBoundingClientRect();if(!r.width)continue;const k=r.height;
   for(const[px,py]of e.pts){e.ac=(e.ac||0)+d*e.ritmo/e.pts.length;const X=r.left+r.width*px,Y=r.top+r.height*py;
    /* chorro sólido */const L=k*(.2+Math.random()*.09)*e.f;x.globalCompositeOperation='source-over';
    for(const[a,l,col]of[[.052,1,F[0]],[.036,.72,F[1]],[.018,.42,F[2]]]){x.fillStyle=col;x.beginPath();x.moveTo(X-k*a,Y);x.quadraticCurveTo(X-k*a*1.1,Y+L*l*.5,X,Y+L*l);x.quadraticCurveTo(X+k*a*1.1,Y+L*l*.5,X+k*a,Y);x.fill()}
    while(e.ac>1){e.ac--;P.length<900&&P.push({x:X,y:Y+L*.6,vx:az(-.12,.12)*k,vy:az(.5,1.1)*k,v:az(.2,.42),m:.42,r:k*az(.02,.045),col:Math.random()<.5?F[0]:F[1],t:'c'})}}}
  P=P.filter(p=>(p.v-=d)>0);
  for(const p of P){p.vy+=(p.g||0)*d;p.vx*=1-(p.fr||0)*d;p.vy*=1-(p.fr||0)*d;p.x+=p.vx*d;p.y+=p.vy*d;const a=Math.min(1,p.v/p.m);x.globalAlpha=a*(p.a||1);x.fillStyle=p.col;
   if(p.t==='c'){x.beginPath();x.arc(p.x,p.y,p.r*(p.cre?2-a:a),0,7);x.fill()}
   else if(p.t==='o'){x.strokeStyle=p.col;x.lineWidth=p.r*.16*a+.5;x.beginPath();x.arc(p.x,p.y,p.r*(1.15-a*a*.85),0,7);x.stroke()}
   else if(p.t==='l'){x.strokeStyle=p.col;x.lineWidth=p.r;x.lineCap='round';x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*.045,p.y-p.vy*.045);x.stroke()}
   else{p.an+=p.va*d;x.save();x.translate(p.x,p.y);x.rotate(p.an);x.scale(1,Math.cos(p.an*2.3));x.fillRect(-p.r,-p.r*.55,p.r*2,p.r*1.1);x.restore()}}
  x.globalAlpha=1;
  if(P.length||E.length)requestAnimationFrame(bucle);else{vivo=false;x.clearRect(0,0,W,H)}}
 return{
  /* los 3 cañones de Lucas echan fuego */
  fuego(el,pts,ms,f=1,ritmo=70){const e={el,pts,f,ritmo:ritmo*suave,fin:performance.now()+ms};E.push(e);arranca();return()=>{e.fin=0}},
  humo(X,Y,k,n=12){for(let i=0;i<n*suave;i++){const s=i%2?1:-1;mete({x:X+s*az(0,k*.2),y:Y,vx:s*az(.5,2.4)*k,vy:az(-.5,.05)*k,fr:4,v:az(.3,.6),m:.6,r:k*az(.07,.15),col:'#f6fbf4',a:.75,cre:1,t:'c'})}},
  onda(X,Y,r,col){mete({x:X,y:Y,vx:0,vy:0,v:.5,m:.5,r,col,t:'o'})},
  chispas(X,Y,k,cols,n=16){for(let i=0;i<n*suave;i++){const a=az(0,6.283),v=az(2,6)*k;mete({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,fr:3.5,g:k*7,v:az(.35,.7),m:.6,r:Math.max(2,k*.06),col:cols[i%cols.length],t:'l'})}},
  confeti(X,Y,n,cols,f=1){for(let i=0;i<n*suave;i++){const a=az(-2.6,-.55),v=az(350,1050)*f;mete({x:X,y:Y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,fr:1.1,g:900,v:az(1.4,2.8),m:.6,r:az(4,8),an:az(0,6),va:az(-7,7),col:cols[i%cols.length],t:'p'})}},
  fuegoCol(c){if(c)F=c},para(){E=[];P=[]}
 }})();
const SON=(()=>{let a,sal;const ESC=[0,2,4,7,9,12,14,16,19,21,24];
 function ctx(){if(!a){a=new(window.AudioContext||window.webkitAudioContext)();sal=a.createGain();sal.gain.value=.5;const k=a.createDynamicsCompressor();sal.connect(k);k.connect(a.destination)}if(a.state==='suspended')a.resume();return a}
 function nota(f,t=0,d=.2,v=.3,tipo='triangle',f2){const c=ctx(),o=c.createOscillator(),g=c.createGain(),T=c.currentTime+t;o.type=tipo;o.frequency.setValueAtTime(f,T);if(f2)o.frequency.exponentialRampToValueAtTime(f2,T+d);g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(v,T+.008);g.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(g);g.connect(sal);o.start(T);o.stop(T+d+.05)}
 function ruido(t,d,v,f1,f2,q=.8){const c=ctx(),n=c.sampleRate*d|0,b=c.createBuffer(1,n,c.sampleRate),y=b.getChannelData(0);for(let i=0;i<n;i++)y[i]=Math.random()*2-1;const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain(),T=c.currentTime+t;s.buffer=b;fl.type='bandpass';fl.Q.value=q;fl.frequency.setValueAtTime(f1,T);fl.frequency.exponentialRampToValueAtTime(f2,T+d);g.gain.setValueAtTime(v,T);g.gain.exponentialRampToValueAtTime(.001,T+d);s.connect(fl);fl.connect(g);g.connect(sal);s.start(T)}
 const h=i=>392*2**(ESC[Math.min(i,10)]/12);
 const S={toca(){nota(520,0,.07,.16,'sine',760)},x(){ruido(0,.05,.25,2600,1500);nota(300,0,.05,.1,'square')},quita(){nota(420,0,.06,.1,'sine',260)},no(){nota(190,0,.09,.16,'square')},
  baja(){ruido(0,.34,.5,2200,350)},pon(i=0){nota(110,0,.13,.5,'sine',55);nota(h(i),.02,.45,.26);nota(h(i)*2,.05,.5,.1,'sine');nota(h(i)*1.5,.09,.4,.12)},
  mal(){nota(230,0,.32,.26,'sawtooth',70);ruido(.02,.28,.5,900,160);nota(110,.13,.35,.2,'square',48)},
  pista(){[0,2,4].forEach((k,i)=>nota(h(k)*1.5,i*.07,.35,.16,'sine'))},salto(i){nota(h(i),0,.22,.2);nota(h(i)*.5,0,.2,.12,'square')},
  despega(){ruido(0,1.3,.7,180,2600,.5);nota(60,0,1.1,.3,'sawtooth',240)},estrella(i){nota(h(3+i*2),0,.5,.25);nota(h(3+i*2)*2,.05,.6,.12,'sine')},
  gana(){[0,2,3,5].forEach((k,i)=>{nota(h(k),i*.1,.5,.22);nota(h(k)/2,i*.1,.4,.13,'square')})},pierde(){[330,277,220,165].forEach((f,i)=>nota(f,i*.17,.3,.2,'sawtooth',f*.94))},losa(i){nota(170+i*28,0,.1,.13,'sine',100+i*14)}};
 return(n,...r)=>{if(G.son)try{S[n](...r)}catch(e){}}})();
