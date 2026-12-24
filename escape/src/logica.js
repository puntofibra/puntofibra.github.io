import {al,uno,mezcla,permutaciones} from './azar.js';
import {SIMBOLOS} from './simbolos.js';
const may=s=>s[0].toUpperCase()+s.slice(1);
const lista=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1];
const deArt=s=>s.replace(/^el /,'del ').replace(/^la /,'de la ');

/* VELAS: orden de encendido. En difícil, solo pistas, siempre con UNA solución. */
export function crearVelas(dif){
  const n=dif===1?3:dif===2?4:5;
  const orden=mezcla(Object.keys(SIMBOLOS)).slice(0,n), A=id=>SIMBOLOS[id].art;
  if(dif===1) return {orden,pistas:[`Primero ${A(orden[0])}.`,`Después ${A(orden[1])}.`,`Al final ${A(orden[2])}.`]};
  const pos=(p,id)=>p.indexOf(id), cand=[];
  for(const a of orden){
    for(const b of orden){ if(a===b)continue;
      if(pos(orden,a)<pos(orden,b)) cand.push({t:`${may(A(a))} arde antes que ${A(b)}.`,f:p=>pos(p,a)<pos(p,b),k:a+b});
      if(pos(orden,a)+1===pos(orden,b)) cand.push({t:`Justo después ${deArt(A(a))} arde ${A(b)}.`,f:p=>pos(p,a)+1===pos(p,b),k:a+b});
    }
    if(pos(orden,a)!==0) cand.push({t:`${may(A(a))} no es la primera llama.`,f:p=>pos(p,a)!==0,k:a+'p'});
    if(pos(orden,a)!==n-1) cand.push({t:`${may(A(a))} no es la última llama.`,f:p=>pos(p,a)!==n-1,k:a+'u'});
  }
  const todas=permutaciones(orden); let vivas=todas; const usadas=[];
  for(const c of mezcla(cand)){
    if(vivas.length===1)break;
    const q=vivas.filter(c.f); if(q.length<vivas.length){usadas.push(c);vivas=q}
  }
  // quitar las que sobran
  for(const c of [...usadas]){const r=usadas.filter(x=>x!==c); if(todas.filter(p=>r.every(x=>x.f(p))).length===1)usadas.splice(usadas.indexOf(c),1)}
  return {orden,pistas:usadas.map(c=>c.t)};
}

/* RELOJ: suma de horas contada como una historia */
const HORAS=['','una','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce'];
export const horaTexto=m=>{ m=((m%720)+720)%720; let h=Math.floor(m/60)||12; const r=m%60;
  if(r===45){h=h%12+1;return `${h===1?'la':'las'} ${HORAS[h]} menos cuarto`}
  return `${h===1?'la':'las'} ${HORAS[h]}${r===0?' en punto':r===15?' y cuarto':' y media'}`};
export function crearReloj(dif){
  const paso=dif===1?60:dif===2?30:15, ini=al(1,12)*60+(dif===1?0:al(0,60/paso-1)*paso);
  const cosas=mezcla(['llamaron a la puerta','se apagaron todas las velas','aulló el perro del jardín','se rompió el espejo del salón']);
  const dur=()=>{const m=al(1,dif===1?3:4)*60+(dif===1?0:al(0,60/paso-1)*paso);const h=Math.floor(m/60),r=m%60;
    return {m,t:`${h===1?'Una hora':HORAS[h][0].toUpperCase()+HORAS[h].slice(1)+' horas'}${r===15?' y cuarto':r===30?' y media':r===45?' y tres cuartos':''}`}};
  let m=ini; const f=[`La cena se sirvió a ${horaTexto(ini)}.`];
  for(let i=0;i<(dif===1?1:dif===2?1:2);i++){const d=dur();m+=d.m;f.push(`${d.t} después, ${cosas[i]}.`)}
  if(dif===3){const d=dur();m-=d.m;f.push(`${d.t} antes de eso, se paró el reloj.`)} else f.push('En ese instante se paró el reloj.');
  return {minutos:((m%720)+720)%720,frases:f};
}

/* TINTA: código de la caja fuerte */
export const crearTinta=dif=>({codigo:mezcla([1,2,3,4,5,6,7,8,9]).slice(0,dif===1?3:4)});

/* MÚSICA: melodías cada vez más largas */
export const crearMusica=dif=>{const campanas=mezcla(Object.keys(SIMBOLOS)).slice(0,4);
  const largo=dif===1?[2,3]:dif===2?[3,4,5]:[4,5,6]; let ant=-1;
  const sec=Array.from({length:largo.at(-1)},()=>{let x;do x=al(0,3);while(x===ant);ant=x;return x});
  return {campanas,sec,largo}};

/* RETRATOS */
const GENTE=[['Don Anselmo','m'],['Doña Úrsula','f'],['Don Hilario','m'],['Doña Remedios','f'],['Don Casimiro','m'],['Doña Leonor','f'],['Don Fermín','m'],['Doña Brígida','f']];
const RASGOS={sombrero:'sombrero',gafas:'gafas',lazo:'lazo',parche:'un parche en el ojo'};
export function crearRetratos(dif){
  const gente=mezcla(GENTE).slice(0,dif===3?4:3);
  const n=gente.length, culpable=al(0,n-1), claves=Object.keys(RASGOS);
  if(dif===1){
    // para peques: descripción visual que solo cumple uno
    for(;;){
      const r=gente.map(()=>mezcla(claves).slice(0,2)); const [a,b]=r[culpable];
      if(r.filter(x=>x.includes(a)&&x.includes(b)).length===1)
        return {tipo:'visual',gente:gente.map((g,i)=>({nombre:g[0],sexo:g[1],rasgos:r[i],frase:'Mírame bien… ¿soy yo?'})),culpable,
          pistas:[`Quien guarda el sello lleva ${RASGOS[a]}.`,`Y también lleva ${RASGOS[b]}.`]};
    }
  }
  const rasgos=gente.map(()=>mezcla(claves).slice(0,al(0,2)));
  for(;;){
    const dichos=gente.map((g,i)=>{const j=al(0,n-1),si=Math.random()<.45;
      return {j,si,t:j===i?(si?'El sello lo guardo yo.':'Yo no tengo el sello.'):(si?`Lo guarda ${gente[j][0]}.`:`${gente[j][0]} no lo tiene.`)}});
    const verdades=k=>dichos.filter(d=>(d.j===k)===d.si).length;
    const sol=gente.map((_,k)=>k).filter(k=>verdades(k)===1);
    if(sol.length===1&&sol[0]===culpable&&new Set(dichos.map(d=>d.j+'_'+d.si)).size===n)
      return {tipo:'logica',gente:gente.map((g,i)=>({nombre:g[0],sexo:g[1],rasgos:rasgos[i],frase:dichos[i].t})),culpable,dichos,
        pistas:['Uno de los retratos guarda el sello.','Solo UNO dice la verdad.','Los demás mienten.']};
  }
}

/* HISTORIA: cambia de familia, secreto y anfitrión en cada partida */
export function crearHistoria(){
  const casa=uno(['los Valcárcel','los Montenegro','los Altamira','los Peñascal','los Corvino','los Santángel']);
  const f=uno([
    {n:'Don Baltasar',de:'el relojero',s:'escondió su fortuna y se olvidó de dónde',fin:'Por fin recuerda dónde dejó las cosas. Ya puede descansar.'},
    {n:'Doña Celestina',de:'la pianista',s:'dejó a medias su última canción',fin:'Su canción ya tiene final, y la casa suena otra vez.'},
    {n:'Don Evaristo',de:'el mago',s:'hizo desaparecer la casa entera… con él dentro',fin:'El truco ha terminado. Hace una reverencia y se esfuma.'},
    {n:'Doña Hortensia',de:'la cocinera',s:'juró no irse hasta que alguien probara su tarta',fin:'Se marcha contenta, aunque deja la receta en la cocina.'},
  ]);
  const año=al(1862,1911), hoy=uno(['Cada cien años','Una noche al año','Cuando nadie mira']);
  return {casa,anfitrion:f.n,oficio:f.de,año,fin:f.fin,
    carta:[`En ${año}, la mansión de ${casa} desapareció en una sola noche.`,`${hoy} vuelve, y se cuela dentro de otra casa. Hoy ha elegido la vuestra.`,`${f.n}, ${f.de}, ${f.s}. No es mala gente, pero no os dejará salir así como así.`]};
}
