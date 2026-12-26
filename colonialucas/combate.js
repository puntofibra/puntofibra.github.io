/* COLONIA LUCAS · héroes y combates (sin pantalla: se puede probar con node) */
const HEROES={
 lucas:{n:'Lucas',rar:'Común',rol:'Frente',et:0,hp:560,atk:44,it:1.15,frente:1,hab:'Turbo propulsor',hd:'Golpea a todos los enemigos con el 170 % de su ataque.',c:'#35d07f'},
 chispas:{n:'Chispas',rar:'Común',rol:'Protector',et:2,hp:820,atk:28,it:1.3,frente:1,hab:'Ladrido eléctrico',hd:'Paraliza a los enemigos 2 segundos y se protege con un escudo.',c:'#ff9a3c'},
 byte:{n:'Byte',rar:'Raro',rol:'Apoyo',et:5,hp:430,atk:32,it:1.35,hab:'Parche de sistema',hd:'Repara el 24 % de la vida de todo el equipo.',c:'#a56cf0'},
 rojo:{n:'Rojo',rar:'Raro',rol:'Ataque',et:10,hp:420,atk:58,it:1,hab:'Ráfaga láser',hd:'Lanza 6 disparos al 110 % contra enemigos al azar.',c:'#f0483c'},
 blue:{n:'Blue',rar:'Épico',rol:'Defensa',et:18,hp:640,atk:50,it:1.15,hab:'Escudo azul',hd:'Da a todo el equipo un escudo del 20 % de la vida de Blue.',c:'#39b8ff'},
 dorado:{n:'Dorado',rar:'Legendario',rol:'Ataque',et:30,hp:560,atk:74,it:1.05,hab:'Golpe dorado',hd:'Un golpe del 520 % al enemigo con más vida.',c:'#f7c52d'}};
const EST=[10,20,40,80,150];
const migra=s=>{s.h=s.h||{lucas:{l:1,s:0,f:0}};s.eq=s.eq||['lucas'];s.et=s.et||0;s.auto=s.auto??1;return s};
const topeH=s=>lv(s,'base')*5;
const subeH=l=>({ch:Math.round(55*Math.pow(1.165,l-1)),cr:Math.round(4*Math.pow(1.15,l-1))});
const stat=(s,id,h)=>{h=h||s.h[id]||{l:1,s:0};const k=Math.pow(1.09,h.l-1)*(1+h.s*.15)*(1+lv(s,'han')*.04);return{hp:HEROES[id].hp*k,atk:HEROES[id].atk*k}};
const fuerza=(hp,atk,it)=>Math.sqrt(hp*atk/it)*2;
const poder=(s,ids)=>Math.round((ids||s.eq).reduce((a,id)=>{const q=stat(s,id);return a+fuerza(q.hp,q.atk,HEROES[id].it)},0));
const ENE=[['dron','patrulla','alien'],['escorpion','erizo','alien'],['cangrejo','sierra','patrulla'],['oxidado','sierra','erizo'],['dron','oxidado','cangrejo']];
const SALAS=['hangar','desierto','mina','volcan','hielo'],JEFES=[1,6,4,3,2,7,5,8,9,10];
const NJ={1:'El Guardián',2:'Glaciar',3:'Volcánix',4:'Musgorrón',5:'Tentáculos',6:'Tragarena',7:'Dragón Voltio',8:'Caja Sorpresa',9:'Chatarrón',10:'Ojo Rojo'};
const tema=n=>Math.floor((n-1)/10)%5,jefeDe=n=>n%10?0:JEFES[(n/10-1)%10];
function oleadas(n){const t=ENE[tema(n)],k=Math.pow(1.064,n-1)*(1+Math.min(n-1,24)*.045),q=1+Object.values(HEROES).filter(h=>h.et&&h.et<n).length,j=jefeDe(n),
 e=(i,o)=>({t:t[(i*7+n+o)%3],hp:165*k,atk:19*k,it:1.5}),W=[];
 for(let o=0;o<(n<3?2:3);o++){const L=[];if(j&&o===2){L.push({jefe:j,t:'jefe',hp:165*k*(2.4+q*1.35),atk:19*k*(1.25+q*.22),it:1.6});if(q>2)L.push(e(1,o),e(2,o))}else{const c=Math.min(5,Math.max(1,Math.round(q*.75)+(o>0&&n>1?1:0)+(o===2&&n%3===0&&n>8?1:0)));for(let i=0;i<c;i++)L.push(e(i,o))}W.push(L)}return W}
const poderEt=n=>Math.round(Math.max(...oleadas(n).map(w=>w.reduce((a,e)=>a+fuerza(e.hp,e.atk,e.it),0)))*.6);
const premio=(n,rep)=>{const f=(n%10?1:4)*(rep?.2:1);return{ch:Math.round(80*Math.pow(1.09,n)*f),en:Math.round(60*Math.pow(1.09,n)*f),cr:Math.round(12*Math.pow(1.085,n)*f)}};
class Combate{
 constructor(s,n,azar=Math.random){this.n=n;this.az=azar;this.t=0;this.ev=[];this.fin=0;this.auto=true;this.W=oleadas(n);this.o=-1;this.pausa=0;
  this.H=[...s.eq].sort((a,b)=>(HEROES[b].frente||0)-(HEROES[a].frente||0)).map((id,i)=>{const q=stat(s,id);return this.u({id,lado:0,i,hp:q.hp,atk:q.atk,it:HEROES[id].it,frente:HEROES[id].frente})});this.sig()}
 u(o){return Object.assign({max:o.hp,cd:o.it*(.4+this.az()*.6),en:0,esc:0,par:0},o)}
 sig(){this.o++;this.E=this.W[this.o].map((e,i)=>this.u({...e,lado:1,i,frente:i<2}));if(this.o)for(const h of this.H)if(h.hp>0)h.hp=Math.min(h.max,h.hp+h.max*.15);this.ev.push({k:'oleada',o:this.o})}
 vivos(l){return(l?this.E:this.H).filter(u=>u.hp>0)}
 dano(de,a,d,hab){if(a.hp<=0||de.hp<=0)return;const cr=this.az()<.1;d*=(.9+this.az()*.2)*(cr?1.6:1);const q=Math.min(a.esc,d);a.esc-=q;a.hp-=d-q;a.en=Math.min(100,a.en+7);this.ev.push({k:'golpe',de,a,d,cr,hab});if(a.hp<=0){a.hp=0;this.ev.push({k:'cae',a})}}
 objetivo(u){const v=this.vivos(1-u.lado),f=v.filter(x=>x.frente);return f.length&&this.az()<.75?f[this.az()*f.length|0]:v[this.az()*v.length|0]}
 habil(u){if(u.lado||u.en<100||u.hp<=0||u.par>0||this.fin||this.pausa>0)return false;u.en=0;this.ev.push({k:'hab',de:u});const E=this.vivos(1),H=this.vivos(0);
  if(u.id==='lucas')E.forEach(e=>this.dano(u,e,u.atk*1.7,1));
  if(u.id==='chispas'){E.forEach(e=>{e.par=e.jefe?1:2;this.dano(u,e,u.atk*.8,1)});u.esc=Math.max(u.esc,u.max*.3)}
  if(u.id==='byte')H.forEach(h=>{const c=Math.min(h.max-h.hp,h.max*.24);h.hp+=c;this.ev.push({k:'cura',a:h,d:c})});
  if(u.id==='rojo')for(let i=0;i<6;i++){const v=this.vivos(1);if(v.length)this.dano(u,v[this.az()*v.length|0],u.atk*1.1,1)}
  if(u.id==='blue')H.forEach(h=>{h.esc=Math.max(h.esc,u.max*.2);this.ev.push({k:'escudo',a:h})});
  if(u.id==='dorado'&&E.length)this.dano(u,E.sort((a,b)=>b.hp-a.hp)[0],u.atk*5.2,1);return true}
 paso(dt){if(this.fin)return;if(this.pausa>0){this.pausa-=dt;if(this.pausa<=0)this.sig();return}this.t+=dt;
  for(const u of[...this.H,...this.E]){if(u.hp<=0)continue;if(u.par>0){u.par-=dt;continue}if(!u.lado&&this.auto&&u.en>=100&&this.vivos(1).length)this.habil(u);
   if((u.cd-=dt)<=0){const a=this.objetivo(u);if(!a)break;u.cd+=u.it;u.en=Math.min(100,u.en+17);this.dano(u,a,u.atk)}}
  if(!this.vivos(0).length||this.t>150)return this.acaba(-1);if(!this.vivos(1).length){if(this.o>=this.W.length-1)this.acaba(1);else this.pausa=1.3}}
 acaba(r){this.fin=r;this.ev.push({k:'fin',r})}}
/* cobra la victoria: devuelve lo ganado */
function victoria(s,n,azar=Math.random){const rep=n<=s.et,r=premio(n,rep),g={r,rep,nuevo:null,pz:null};for(const k in r)s[k]+=r[k];
 if(!rep){s.et=n;const id=Object.keys(HEROES).find(i=>HEROES[i].et===n);if(id&&!s.h[id]){s.h[id]={l:Math.max(1,Math.min(topeH(s),Math.floor(n*.6))),s:0,f:0};if(s.eq.length<5)s.eq.push(id);g.nuevo=id}}
 if(!rep||azar()<.4){const id=s.eq[azar()*s.eq.length|0],c=rep?1:n%10?2:8;s.h[id].f+=c;g.pz={id,c}}return g}
if(typeof module!=='undefined')module.exports={HEROES,migra,topeH,subeH,stat,poder,poderEt,Combate,victoria,premio};
