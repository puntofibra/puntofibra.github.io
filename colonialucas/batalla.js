/* COLONIA LUCAS · pantalla de héroes y combates */
const IH={};
const imgH=n=>{if(!IH[n]){IH[n]=new Image;IH[n].src='img/'+n+'.webp'}return IH[n]};
for(const i in HEROES)imgH('h_'+i);
const RARC={'Común':'#6f8f6a','Raro':'#2f7fc4','Épico':'#8a45c9','Legendario':'#d18a00'};
const estr=n=>'★'.repeat(n)+'☆'.repeat(5-n);
const PUEDE=()=>lv(S,'base')>=2;
const cara=(id,x='')=>`<img src="img/h_${id}.webp" alt="${HEROES[id].n}"${x}>`;
/* ---- héroes ---- */
function heroes(){const m=PUEDE();
 abrePanel(`<h2>Héroes</h2><p>Equipo: ${S.eq.length} de 5 · Poder <b>${fmt(poder(S))}</b></p><div class="rejilla">${Object.keys(HEROES).map(id=>{const h=S.h[id],H=HEROES[id];return`<button class="carta${h?'':' cerrada'}" data-h="${id}" style="--r:${RARC[H.rar]}">${cara(id)}<b>${H.n}</b><small>${h?'Nivel '+h.l:'Combate '+H.et}</small>${S.eq.includes(id)?'<i>Equipo</i>':''}</button>`}).join('')}</div>${m?'':'<p>Los combates se abren con el Centro de mando a nivel 2.</p>'}`);
 document.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{son('toca');heroe(b.dataset.h)})}
function heroe(id){const H=HEROES[id],h=S.h[id];
 let t=`<div class="cab">${cara(id)}<div><h2>${H.n}</h2><span style="color:${RARC[H.rar]}">${H.rar}</span> · ${H.rol}<br>${h?'Nivel '+h.l+' <span class="estr">'+estr(h.s)+'</span>':'Sin reclutar'}</div></div><p><b>${H.hab}.</b> ${H.hd}</p>`;
 if(!h)t+=`<p>Se unirá a la colonia cuando superes el combate ${H.et}.</p>`;
 else{const a=stat(S,id),b=stat(S,id,{l:h.l+1,s:h.s}),c=subeH(h.l),tp=h.l>=topeH(S),m=tp?'Sube antes el Centro de mando':puede(S,c)?'':'Te faltan recursos',e=EST[h.s];
  t+=`<div class="dato">Vida<b>${fmt(a.hp)}${tp?'':' → '+fmt(b.hp)}</b></div><div class="dato">Ataque<b>${fmt(a.atk)}${tp?'':' → '+fmt(b.atk)}</b></div>${tp?'':costeH(c)}<button class="btn" id="hS" ${m?'disabled':''}>${m||'Subir al nivel '+(h.l+1)}</button>`;
  if(e)t+=`<div class="dato">Piezas para la estrella ${h.s+1}<b>${h.f} de ${e}</b></div><button class="btn sec" id="hE" ${h.f<e?'disabled':''}>${h.f<e?'Consigue piezas ganando combates':'Añadir estrella: +15 % de fuerza'}</button>`;
  const d=S.eq.includes(id);t+=`<button class="btn sec" id="hQ" ${(d&&S.eq.length<2)||(!d&&S.eq.length>4)?'disabled':''}>${d?(S.eq.length<2?'Es tu único héroe en el equipo':'Quitar del equipo'):S.eq.length>4?'Equipo completo: quita a otro antes':'Meter en el equipo'}</button>`}
 t+='<button class="btn sec" id="hV">Ver todos</button>';abrePanel(t);$('#hV').onclick=heroes;if(!h)return;
 $('#hS').onclick=()=>{const c=subeH(h.l);if(h.l>=topeH(S)||!puede(S,c))return son('no');paga(S,c);h.l++;son('coge');guarda();pinta();heroe(id)};
 if($('#hE'))$('#hE').onclick=()=>{const e=EST[h.s];if(!e||h.f<e)return;h.f-=e;h.s++;son('sube');guarda();heroe(id)};
 $('#hQ').onclick=()=>{if(S.eq.includes(id)){if(S.eq.length>1)S.eq=S.eq.filter(x=>x!==id)}else if(S.eq.length<5)S.eq.push(id);son('toca');guarda();heroe(id)}}
/* ---- antes del combate ---- */
function combates(n){n=typeof n==='number'?n:S.et+1;if(!PUEDE())return abrePanel('<h2>Combates</h2><p>Sube el Centro de mando al nivel 2 y Lucas podrá salir a explorar el planeta.</p>');
 const rep=n<=S.et,p=premio(n,rep),mio=poder(S),su=poderEt(n),j=jefeDe(n),sig=Object.keys(HEROES).find(i=>HEROES[i].et>=n&&!S.h[i]);
 abrePanel(`<h2>Combate ${n}</h2>${j?`<div class="cab"><img src="img/jefe${j}.webp" alt=""><div><b>Jefe: ${NJ[j]}</b><br>Premio cuatro veces mayor</div></div>`:''}<div class="dato">Tu poder<b>${fmt(mio)}</b></div><div class="dato">Poder recomendado<b style="${mio<su?'color:#b3261a':''}">${fmt(su)}</b></div><div class="fotos">${S.eq.map(i=>cara(i)).join('')}</div><p>${rep?'Ya lo has superado: al repetirlo ganas menos.':'Premio por superarlo:'}</p><div class="coste">${Object.keys(p).map(k=>`<span><img src="img/r_${k}.webp" alt="${RES[k]}">${fmt(p[k])}</span>`).join('')}</div>${sig&&!rep?`<p>Supera el combate ${HEROES[sig].et} para reclutar a <b>${HEROES[sig].n}</b>.</p>`:''}<button class="btn" id="cG">Combatir</button><button class="btn sec" id="cH">Mejorar héroes</button>${S.et&&!rep?`<button class="btn sec" id="cR">Repetir el combate ${S.et}</button>`:rep?'<button class="btn sec" id="cR">Volver al combate '+(S.et+1)+'</button>':''}`);
 $('#cG').onclick=()=>empieza(n);$('#cH').onclick=heroes;if($('#cR'))$('#cR').onclick=()=>combates(rep?S.et+1:S.et)}
$('#bHeroes').onclick=()=>{son('toca');heroes()};$('#bCombate').onclick=()=>{son('toca');combates()};
/* ---- combate ---- */
function empieza(n){cierra();globo=null;part=[];flot=[];const c=new Combate(S,n);c.auto=!!S.auto;BAT={c,n,ef:[],vis:new Map(),t:0,fin:0,tit:2,txt:jefeDe(n)?'¡Jefe a la vista!':'Combate '+n};imgH('sala_'+SALAS[tema(n)]);
 for(const i of['#hud','#mision','#nav','#lado'])$(i).hidden=true;$('#lucha').hidden=false;
 $('#habs').innerHTML=c.H.map((h,i)=>`<button data-i="${i}" style="--c:${HEROES[h.id].c}">${cara(h.id)}<span class="bv"><i></i></span><span class="be"><i></i></span></button>`).join('');
 document.querySelectorAll('#habs button').forEach(b=>b.onclick=()=>{const u=c.H[+b.dataset.i];if(!c.habil(u))son('no')});botonesL();son('obra')}
function botonesL(){$('#lAuto').textContent=S.auto?'Auto: sí':'Auto: no';$('#lVel').textContent=S.vel===2?'Velocidad x2':'Velocidad x1'}
$('#lAuto').onclick=()=>{S.auto=S.auto?0:1;if(BAT)BAT.c.auto=!!S.auto;botonesL();guarda()};$('#lVel').onclick=()=>{S.vel=S.vel===2?1:2;botonesL();guarda()};
$('#lSal').onclick=()=>saleBat();
function saleBat(){BAT=null;part=[];flot=[];$('#lucha').hidden=true;if(jugando)for(const i of['#hud','#mision','#nav','#lado'])$(i).hidden=false;pinta()}
function acabaBat(){const b=BAT,n=b.n,g=b.c.fin>0?victoria(S,n):null;guarda();saleBat();
 if(!g)return abrePanel(`<h2>Esta vez no ha podido ser</h2><p>No pierdes nada. Sube de nivel a tus héroes o mejora el Hangar y vuelve a intentarlo.</p><div class="dato">Tu poder<b>${fmt(poder(S))}</b></div><div class="dato">Recomendado<b>${fmt(poderEt(n))}</b></div><button class="btn" id="fH">Mejorar héroes</button><button class="btn sec" id="fO">Intentarlo otra vez</button>`),$('#fH').onclick=heroes,void($('#fO').onclick=()=>empieza(n));
 abrePanel(`<h2>¡Victoria!</h2>${g.nuevo?`<div class="cab">${cara(g.nuevo)}<div><b>¡${HEROES[g.nuevo].n} se une a la colonia!</b><br><span style="color:${RARC[HEROES[g.nuevo].rar]}">${HEROES[g.nuevo].rar}</span></div></div>`:''}<div class="coste">${Object.keys(g.r).map(k=>`<span><img src="img/r_${k}.webp" alt="${RES[k]}">+${fmt(g.r[k])}</span>`).join('')}</div>${g.pz?`<p>${g.pz.c>1?g.pz.c+' piezas':'1 pieza'} de estrella para ${HEROES[g.pz.id].n}.</p>`:''}<button class="btn" id="fS">${g.rep?'Repetir':'Siguiente combate'}</button><button class="btn sec" id="fC">Volver a la colonia</button>`);
 $('#fS').onclick=()=>combates(g.rep?n:S.et+1);$('#fC').onclick=cierra}
/* ---- dibujo ---- */
const HUEH=[[.4,.2],[.34,.8],[.22,0],[.09,.45],[.15,1]],HUEE=[[.62,.2],[.68,.8],[.8,0],[.92,.45],[.86,1]];
function escena(){const ver=vw<vh*1.1,s=ver?Math.min(vh*.7,vw*1.6):vh,y0=ver?s*.6:vh*.5,y1=ver?s*.95:vh*.76,u=ver?Math.min(112,vw*.23,vh*.14):Math.min(150,vh*.2,vw*.12);return{ver,s,y0,y1,u}}
function sitio(b,u,e){const L=u.lado?b.c.E:b.c.H,n=L.length;let q;if(u.jefe)q=[.74,.62];else if(n===1)q=[u.lado?.7:.3,.5];else{let i=u.i;if(u.lado&&L[0].jefe)i+=1;q=(u.lado?HUEE:HUEH)[i]}const an=e.ver?vw:Math.min(vw,vh*1.7);return[(vw-an)/2+q[0]*an,e.y0+(e.y1-e.y0)*q[1]]}
function vis(b,u){let v=b.vis.get(u);if(!v)b.vis.set(u,v={ent:.5,at:0,go:0,cae:0,hab:0});return v}
function eventos(b,e){for(const v of b.c.ev.splice(0)){
 if(v.k==='golpe'){const A=sitio(b,v.de,e),B=sitio(b,v.a,e);vis(b,v.a).go=.22;if(!v.hab)vis(b,v.de).at=.28;const col=v.de.lado?'#ff5a48':HEROES[v.de.id].c;b.ef.push({k:'rayo',A:[A[0],A[1]-e.u*.5],B:[B[0],B[1]-e.u*.45],t:.18,m:.18,c:col,w:v.hab?9:4});
  b.ef.push({k:'num',x:B[0]+(Math.random()-.5)*30,y:B[1]-e.u*(v.a.jefe?1.5:.95),t:.9,m:.9,s:(v.cr?'¡':'')+fmt(Math.max(1,v.d))+(v.cr?'!':''),c:v.cr?'#f7c52d':v.a.lado?'#fff':'#ff9a8c',z:v.cr?28:21});for(let i=0;i<4;i++)b.ef.push({k:'ch',x:B[0],y:B[1]-e.u*.45,vx:(Math.random()-.5)*240,vy:-Math.random()*200,t:.4,m:.4,c:col})}
 if(v.k==='cura'||v.k==='escudo'){const B=sitio(b,v.a,e);b.ef.push({k:'num',x:B[0],y:B[1]-e.u,t:1,m:1,s:v.k==='cura'?'+'+fmt(v.d):'Escudo',c:v.k==='cura'?'#7df09a':'#8fdcff',z:21})}
 if(v.k==='hab'){vis(b,v.de).hab=.8;b.lema={t:1.3,id:v.de.id};son('sube')}
 if(v.k==='cae'){vis(b,v.a).cae=.001;son('obra')}
 if(v.k==='oleada'&&v.o){b.txt=b.c.E[0].jefe?'¡'+NJ[b.c.E[0].jefe]+'!':'Oleada '+(v.o+1);b.tit=1.3}
 if(v.k==='fin'){b.fin=1.5;b.txt=v.r>0?'¡Victoria!':'Derrota';b.tit=1.5;son(v.r>0?'sube':'no')}}}
function dUni(b,u,e,dt){const v=vis(b,u);v.ent=Math.max(0,v.ent-dt);v.at=Math.max(0,v.at-dt);v.go=Math.max(0,v.go-dt);v.hab=Math.max(0,v.hab-dt);if(u.hp<=0){v.cae+=dt;if(v.cae>.55)return}
 let[x,y]=sitio(b,u,e);const d=u.lado?-1:1;x+=-d*v.ent*vw*.8+d*Math.sin(v.at/.28*Math.PI)*e.u*.32+(v.go?Math.sin(v.go*70)*5:0);
 let im,sx=0,sw,sh,h=e.u*(u.jefe?1.75:u.lado?.86:1.05),fl=1;
 if(u.jefe){im=imgH('jefe'+u.jefe);sw=im.naturalWidth}else if(u.lado){im=imgH('e_'+u.t);sw=im.naturalWidth/4;sx=(u.par>0?0:(b.t*6+u.i)|0)%4*sw;if(['patrulla','oxidado','cangrejo','escorpion'].includes(u.t))fl=-1;if(u.t==='dron')y-=e.u*.2+Math.sin(b.t*4+u.i)*5}
 else{im=b.c.fin>0&&u.id==='blue'?imgH('h_blue_ok'):b.c.fin>0&&u.id==='lucas'?imgH('lucas'):imgH('h_'+u.id);sw=im.naturalWidth;if(u.id==='chispas')fl=-1}
 if(!ok(im))return;sh=im.naturalHeight;const w=h*sw/sh,res=1+Math.sin(b.t*4+u.i*1.7)*.02;let salto=b.c.fin>0&&!u.lado?Math.abs(Math.sin(b.t*7+u.i))*e.u*.16:0;
 g.fillStyle='#0006';g.beginPath();g.ellipse(x,sitio(b,u,e)[1]+2,w*.4,w*.11,0,0,7);g.fill();
 g.save();g.globalAlpha=v.cae?Math.max(0,1-v.cae/.55):1;g.translate(x,y-salto);if(v.cae)g.rotate(-d*v.cae*1.6);const k=1+(v.hab?Math.sin(v.hab/.8*Math.PI)*.18:0);
 if(u.id==='lucas'&&u.hp>0){const q=h/480;for(const cx of[-52,0,52]){const L=(16+Math.random()*9)*e.u/110;for(const[c2,a,m]of[['#ff7a1a',5,1],['#ffd23c',3,.6]]){g.fillStyle=c2;g.beginPath();g.moveTo(cx*q-a,-5);g.lineTo(cx*q,L*m);g.lineTo(cx*q+a,-5);g.fill()}}g.translate(0,-5)}
 g.scale(fl*k,k*res);g.drawImage(im,sx,0,sw,sh,-w/2,-h,w,h);if(v.go>.1){g.globalCompositeOperation='lighter';g.globalAlpha=.45;g.drawImage(im,sx,0,sw,sh,-w/2,-h,w,h)}g.restore();
 if(u.hp>0){if(u.esc>1){g.strokeStyle='#8fdcffcc';g.lineWidth=4;g.beginPath();g.ellipse(x,y-h/2,w*.62,h*.6,0,0,7);g.stroke()}if(u.par>0)texto('✶ ✶',x,y-h-22,20,'#f7c52d');
  const bw=u.jefe?e.u*1.5:e.u*.66,by=y-h-11;g.fillStyle='#24130d';caja(x-bw/2-2,by-2,bw+4,u.jefe?14:10,5);g.fill();g.fillStyle=u.lado?'#e8503f':'#4fd07a';caja(x-bw/2,by,Math.max(4,bw*u.hp/u.max),u.jefe?10:6,3);g.fill()}}
function dBatalla(dt){const b=BAT,vel=S.vel===2?2:1,e=escena();dt*=vel;b.t+=dt;b.tit-=dt;if(b.t>.9)b.c.paso(dt);eventos(b,e);
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=['#31406a','#2a1526','#352a73','#250f26','#1a205e'][tema(b.n)];g.fillRect(0,0,vw,vh);const im=imgH('sala_'+SALAS[tema(b.n)]);
 if(ok(im)){const k=Math.max(vw/im.naturalWidth,e.s/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;g.save();g.beginPath();g.rect(0,0,vw,e.s);g.clip();g.drawImage(im,(vw-w)/2,e.s-h,w,h);g.restore()}
 [...b.c.H,...b.c.E].sort((p,q)=>sitio(b,p,e)[1]-sitio(b,q,e)[1]).forEach(u=>dUni(b,u,e,dt));
 b.ef=b.ef.filter(f=>(f.t-=dt)>0);for(const f of b.ef){const a=f.t/f.m;g.globalAlpha=Math.min(1,a*1.6);if(f.k==='rayo'){g.lineCap='round';g.strokeStyle=f.c;g.lineWidth=f.w;const q=1-a;g.beginPath();g.moveTo(f.A[0]+(f.B[0]-f.A[0])*q*.6,f.A[1]+(f.B[1]-f.A[1])*q*.6);g.lineTo(...f.B);g.stroke();g.strokeStyle='#fff';g.lineWidth=f.w*.35;g.stroke()}else if(f.k==='num')texto(f.s,f.x,f.y-(1-a)*36,f.z,f.c,'#24130d');else{f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=500*dt;g.fillStyle=f.c;g.beginPath();g.arc(f.x,f.y,4,0,7);g.fill()}}g.globalAlpha=1;
 if(b.lema&&(b.lema.t-=dt)>0){const H=HEROES[b.lema.id],y=e.ver?e.s*.2:vh*.13;g.globalAlpha=Math.min(1,b.lema.t*3);g.fillStyle=H.c;g.fillRect(0,y-24,vw,48);texto(H.n+': '+H.hab,vw/2,y,Math.min(27,vw/15));g.globalAlpha=1}
 if(b.tit>0&&!(b.lema&&b.lema.t>0))texto(b.txt,vw/2,e.ver?e.s*.22:vh*.15,Math.min(46,vw/9),'#f7c52d','#24130d');
 $('#lInfo').textContent='Combate '+b.n+' · Oleada '+(b.c.o+1)+' de '+b.c.W.length;
 document.querySelectorAll('#habs button').forEach((q,i)=>{const h=b.c.H[i];q.children[1].firstChild.style.width=h.hp/h.max*100+'%';q.children[2].firstChild.style.width=h.en+'%';q.className=h.hp<=0?'ko':h.en>=100?'lista':''});
 if(b.c.fin&&(b.fin-=dt)<=0)acabaBat()}
