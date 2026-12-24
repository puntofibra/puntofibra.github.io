import * as THREE from 'three';
import * as O from './objetos.js';
import * as L from './logica.js';
import {S} from './sonido.js';
import {svg,SIMBOLOS} from './simbolos.js';
import {al} from './azar.js';
const lista=l=>`<ul class="versos">${l.map(x=>`<li>${x}</li>`).join('')}</ul>`;

/* Cada enigma: montar() pone objetos en la casa; objetivos() dice hacia dónde guía la flecha; resolver() es para pruebas */
export const ENIGMAS={
  velas(J){
    const d=L.crearVelas(J.dif);let paso=0,obj=[];
    const e={titulo:'Las velas dormidas',dice:'Mis velas llevan un siglo apagadas. Despertadlas, pero en el orden correcto.',
      nota:lista(d.pistas),pistas:['Lee el pergamino: dice en qué orden se encienden las velas.',`La primera es ${SIMBOLOS[d.orden[0]].art}.`,`El orden es: ${d.orden.map(i=>SIMBOLOS[i].art).join(', ')}.`],
      montar(){J.pergamino(e);
        for(const id of [...d.orden].sort()){const v=O.vela(id);J.poner(v,'mesa|suelo',.22);obj.push({id,v});J.tocar(v,[.2,.5,.2],.21,()=>tocar(id))}},
      tick(dt,t){obj.forEach(o=>o.v.userData.llama.visible&&o.v.userData.llama.userData.anima(t))},
      objetivos:()=>obj.filter(o=>!o.v.userData.llama.visible).map(o=>o.v),
      resolver(){d.orden.slice(paso).forEach(tocar)}};
    function tocar(id){const o=obj.find(x=>x.id===id),ll=o.v.userData.llama;if(ll.visible||e.hecho)return;
      if(id===d.orden[paso]){paso++;ll.visible=true;S.fuego();S.campana(Math.min(3,paso-1));if(paso===d.orden.length){J.resuelto(o.v,.5)}else J.decir(`${SIMBOLOS[id].art.replace(/^./,c=>c.toUpperCase())} arde. ${d.orden.length-paso===1?'Queda una.':'Quedan '+(d.orden.length-paso)+'.'}`)}
      else{obj.forEach(x=>{if(x.v.userData.llama.visible)J.humo(J.pos(x.v,.4),0x9aa39a,6);x.v.userData.llama.visible=false});paso=0;S.soplo();J.fallo('Un soplido helado apaga todas las velas. Volved a empezar.')}}
    return e},

  tinta(J){
    const d=L.crearTinta(J.dif),n=d.codigo.length;let marcas=[],caja,vistos=new Set();
    const casillas=()=>`<div class="codigo">${d.codigo.map((c,i)=>`<b class="${vistos.has(i)?'si':''}">${vistos.has(i)?c:'?'}</b>`).join('')}</div>`;
    const e={titulo:'La caja fuerte',dice:'Escribí la combinación por toda la casa… con tinta de fantasma.',
      get nota(){return `<p>Solo la <b>linterna espectral</b> descubre la tinta. Hay ${n} números escondidos por las paredes y el suelo. Los puntos de debajo dicen su orden.</p>${casillas()}`},
      pistas:['Enciende la linterna y barre despacio las paredes y el suelo.','Al apuntar cerca de un número oirás un tintineo cada vez más agudo.',`La combinación es ${d.codigo.join(' - ')}.`],
      montar(){J.pergamino(e);caja=O.cajaFuerte();J.poner(caja,'suelo',.4);J.tocar(caja,[.5,.6,.45],.28,()=>J.teclado(caja,n,c=>c===d.codigo.join(''),abrir));
        d.codigo.forEach((c,i)=>{const m=O.tinta(c,i);J.poner(m,i%3===2?'plano':'pared|plano',.25,{plano:true});marcas.push({m,i,k:0,tin:0})})},
      tick(dt){for(const x of marcas){const a=J.linterna?J.angulo(x.m):9,dist=J.dist(x.m),ve=a<.24&&dist<4.5;
          x.k=THREE.MathUtils.clamp(x.k+(ve?dt*1.1:-dt*.5),vistos.has(x.i)?.35:0,1);x.m.material.opacity=x.k;
          if(a<.6&&!vistos.has(x.i)&&(x.tin-=dt)<0){x.tin=.12+a*.7;S.polvo()}
          if(x.k>.85&&!vistos.has(x.i)){vistos.add(x.i);S.campana(2);J.vibra(60);J.decir(vistos.size===n?'¡Tenéis todos los números! Abrid la caja fuerte.':`El ${d.codigo[x.i]} va en la posición ${x.i+1}. Faltan ${n-vistos.size}.`);J.refrescarNota()}}},
      objetivos:()=>vistos.size===n?[caja]:[],resolver(){d.codigo.forEach((_,i)=>vistos.add(i));abrir()}};
    function abrir(){S.clac();const u=caja.userData;J.anim(1.1,k=>{u.vol.rotation.z=-k*7});J.anim(1.5,k=>{u.puerta.rotation.y=-k*1.9},null,.8);setTimeout(()=>S.chirrido(),800);J.resuelto(caja,.3,2)}
    return e},

  reloj(J){
    const d=L.crearReloj(J.dif);let r,m=((d.minutos+al(2,9)*60+30)%720),ult=0;
    const e={titulo:'La hora exacta',dice:'Mi reloj se paró en un momento muy concreto. ¿Sabréis cuál?',nota:lista(d.frases),
      pistas:['Haz la suma paso a paso: empieza en la hora de la cena y ve sumando.','Toca el reloj y mueve las agujas con los botones. Al acabar, pulsa «Poner en hora».',`El reloj se paró a ${L.horaTexto(d.minutos)}.`],
      montar(){J.pergamino(e);r=O.reloj();r.userData.poner(m);J.poner(r,'suelo',.4);J.tocar(r,[.55,1.5,.45],.7,panel)},
      tick(dt,t){const u=r.userData;u.pen.rotation.z=Math.sin(t*3.1)*(e.hecho?.16:.03);const s=Math.sign(Math.cos(t*3.1));if(s!==ult){ult=s;if(J.dist(r)<3)S.tic()}},
      objetivos:()=>[r],resolver(){m=d.minutos;ok()}};
    const ok=()=>{r.userData.poner(m);S.gong();setTimeout(S.gong,900);J.resuelto(r,1,1.4)};
    function panel(){if(e.hecho)return;J.panel('El reloj del salón',`<svg class="esfera" viewBox="-110 -110 220 220">${'<circle r="106" class="aro"/><circle r="97" class="cara"/>'}${['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'].map((x,i)=>`<text x="${Math.sin(i*Math.PI/6)*78}" y="${-Math.cos(i*Math.PI/6)*78+5.5}">${x}</text>`).join('')}<path id="ah" class="aguja" d="M-3 10L3 10L6-32L0-50L-6-32Z"/><path id="am" class="aguja" d="M-2 12L2 12L3.5-55L0-76L-3.5-55Z"/><circle r="5" class="aro"/></svg>
        <div class="ajuste"><button data-m="-60">−</button><span>Hora</span><button data-m="60">+</button></div>${J.dif>1?`<div class="ajuste"><button data-m="${J.dif===3?-15:-30}">−</button><span>Minutos</span><button data-m="${J.dif===3?15:30}">+</button></div>`:''}<button class="placa" id="ponHora">Poner en hora</button>`,p=>{
        if(J.dif===1)m=Math.round(m/60)*60%720;
        const pinta=()=>{p.querySelector('#ah').setAttribute('transform',`rotate(${m/2})`);p.querySelector('#am').setAttribute('transform',`rotate(${m*6%360})`);r.userData.poner(m)};pinta();
        p.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{m=(m+Number(b.dataset.m)+720)%720;S.tecla();pinta()});
        p.querySelector('#ponHora').onclick=()=>{if(m===d.minutos){J.cerrar();ok()}else{J.tiembla();J.fallo('El reloj tose polvo y sigue parado. No es esa hora.')}}})}
    return e},

  fantasma(J){
    let f,k=0,veces=0,mov=null,visible=0,pide=0;const total=J.dif===1?2:J.dif===2?3:4,hace=J.dif===3?2.6:2;
    const e={titulo:'El fantasma del sombrero',dice:'¿Buscáis un sello? Lo tiene mi sobrino. Le da vergüenza la luz.',
      nota:`<p>Un fantasma se ha llevado el sello. Enciende la <b>linterna espectral</b> y mantenlo dentro de la luz hasta que se llene el círculo. Se escapará ${total-1===1?'una vez':(total-1)+' veces'}.</p>`,
      pistas:['Enciende la linterna. Sin ella el fantasma casi no se ve.','Sigue la flecha del borde de la pantalla: apunta hacia él.','No lo sueltes: mantén el centro de la pantalla encima hasta llenar el círculo.'],
      montar(){J.leida(e);f=O.fantasma();J.poner(f,'suelo',.35,{y:.55});f.scale.setScalar(1.15);J.decir('El sobrino anda por aquí. Encended la linterna y seguid la flecha.')},
      tick(dt,t){const u=f.userData;u.anima(t);const a=J.angulo(f,.3),ve=J.linterna&&a<.2&&J.dist(f)<5&&!mov;
        visible+=((mov?.35:J.linterna&&a<.5?1:.3)-visible)*Math.min(1,dt*4);u.op(visible);u.u.susto.value+=((ve?1:0)-u.u.susto.value)*Math.min(1,dt*6);u.boca.scale.set(.014,ve?.024:.012,.008);
        f.parent.lookAt(J.cam.x,f.parent.getWorldPosition(new THREE.Vector3()).y,J.cam.z);
        if(e.hecho)return;k=THREE.MathUtils.clamp(k+(ve?dt/hace:-dt*.35),0,1);J.mira(k,ve);if(ve&&(pide-=dt)<0){pide=.16;S.polvo()}
        if(k>=1){k=0;veces++;J.vibra(120);if(veces>=total){J.mira(0);J.decir('¡Vale, vale! Me rindo. Tomad el sello.');S.uuh();J.resuelto(f,.3,1.2);return}
          S.risa();J.decir(['¡Cosquillas! ¡A que no me pilláis!','¡Uy, casi! ¡Aquí no estoy!','¡Qué luz más pesada!'][veces%3]);const r=f.parent,de=r.position.clone(),a=J.sitio('suelo',.35,de);a.y+=.55;mov=1;J.anim(1.5,q=>{const s=q*q*(3-2*q);r.position.lerpVectors(de,a,s);r.position.y+=Math.sin(q*Math.PI)*.55},()=>mov=null)}},
      objetivos:()=>[f],limpiar(){J.mira(0)},resolver(){J.mira(0);J.resuelto(f,.3)}};
    return e},

  musica(J){
    const d=L.crearMusica(J.dif);let c,ronda=0;
    const e={titulo:'La caja de música',dice:'Hace tanto que nadie toca mi melodía… ¿La repetís conmigo?',
      nota:`<p>Toca la caja, escucha qué campanas suenan y repítelas en el mismo orden. Son ${d.largo.length} rondas, cada una más larga.</p>`,
      pistas:['Fíjate en qué campana se ilumina además de escucharla.','Entre dos: uno dice los símbolos en voz alta y el otro los toca.',`La melodía completa es: ${d.sec.map(i=>SIMBOLOS[d.campanas[i]].art).join(', ')}.`],
      montar(){J.pergamino(e);c=O.cajaMusica(d.campanas);J.poner(c,'mesa|suelo',.38);J.tocar(c,[.55,.5,.4],.2,panel)},
      tick(dt){c.userData.anima(dt)},objetivos:()=>[c],resolver(){fin()}};
    const fin=()=>{d.sec.forEach((n,i)=>setTimeout(()=>{S.campana(n);c.userData.toca(n)},i*180));J.resuelto(c,.3,1.6)};
    function panel(){if(e.hecho)return;J.panel('La caja de música',`<p class="aviso" id="avMus">Escucha…</p><div class="campanas">${d.campanas.map((id,i)=>`<button data-i="${i}" style="--c:${SIMBOLOS[id].color}" aria-label="${SIMBOLOS[id].art}">${svg(id,'#1a0f06',54)}</button>`).join('')}</div><div class="rondas">${d.largo.map((_,i)=>`<i class="${i<ronda?'si':''}"></i>`).join('')}</div><button class="hilo" id="otraVez">Oírla otra vez</button>`,p=>{
        let paso=0,oye=true,tk=0;const bs=[...p.querySelectorAll('[data-i]')],av=p.querySelector('#avMus');
        const luce=i=>{S.campana(i);c.userData.toca(i);bs[i].classList.add('on');setTimeout(()=>bs[i].classList.remove('on'),300)};
        const suena=()=>{const yo=++tk;oye=true;paso=0;av.textContent='Escucha…';const s=d.sec.slice(0,d.largo[ronda]);s.forEach((n,i)=>setTimeout(()=>{if(yo===tk&&p.isConnected&&J.abierto)luce(n)},700+i*620));setTimeout(()=>{if(yo===tk){oye=false;av.textContent='Te toca'}},700+s.length*620)};
        p.querySelector('#otraVez').onclick=suena;
        bs.forEach((b,i)=>b.onclick=()=>{if(oye)return;luce(i);if(i!==d.sec[paso]){oye=true;J.tiembla();J.fallo('Esa no era. La caja vuelve a empezar la ronda.');setTimeout(suena,900);return}
          if(++paso===d.largo[ronda]){oye=true;p.querySelectorAll('.rondas i')[ronda].classList.add('si');ronda++;if(ronda===d.largo.length)setTimeout(()=>{J.cerrar();fin()},700);else{av.textContent='¡Bien!';setTimeout(suena,900)}}});suena()})}
    return e},

  retratos(J){
    const d=L.crearRetratos(J.dif);let r=[];
    const e={titulo:'Los retratos habladores',dice:'Mi familia cuelga por toda la casa. Uno guarda el sello… y casi todos mienten.',
      nota:lista(d.pistas),pistas:d.tipo==='visual'?['Lee el pergamino y mira bien qué lleva puesto cada retrato.','Tiene que cumplir las dos cosas a la vez.',`Es ${d.gente[d.culpable].nombre}.`]
        :['Toca cada retrato para oír lo que dice.','Prueba con cada uno: si fuera el culpable, ¿cuántos dirían la verdad? Tiene que salir solo uno.',`El sello lo guarda ${d.gente[d.culpable].nombre}.`],
      montar(){if(d.tipo==='visual')e.dice='Mi familia cuelga por toda la casa. Uno de ellos guarda el sello. ¿Adivináis quién?';J.pergamino(e);
        d.gente.forEach((g,i)=>{let o;J.poner(pata=>o=O.retrato(g,i,pata),'pared|suelo',.36,{alto:1.25});r.push(o);J.tocar(o,[.5,.65,.25],o.userData.cuadro.position.y,()=>habla(i))})},
      tick(){r.forEach(o=>o.userData.mira(J.cam))},objetivos:()=>r,resolver(){si(d.culpable)}};
    const si=i=>{J.decir('Me habéis pillado. Tomad, que pesa mucho.',g(i));J.resuelto(r[i],r[i].userData.cuadro.position.y,1)};
    const g=i=>({tono:d.gente[i].sexo==='f'?1.35:.5+i*.12});
    function habla(i){if(e.hecho)return;const p=d.gente[i];S.uuh();J.voz(p.frase,g(i).tono);J.nombres??={};
      J.panel(p.nombre,`<p class="frase">«${p.frase}»</p><button class="placa" id="acusa">Tú tienes el sello</button><button class="hilo" id="sigue">Seguir mirando</button>`,q=>{q.querySelector('#sigue').onclick=J.cerrar;q.querySelector('#acusa').onclick=()=>{J.cerrar();if(i===d.culpable)si(i);else{S.risa();J.fallo(`${p.nombre} se ríe a carcajadas. No era el sello, era su dentadura.`)}}},true)}
    return e},
};
