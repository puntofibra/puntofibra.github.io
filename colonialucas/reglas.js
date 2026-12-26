/* COLONIA LUCAS · reglas (sin pantalla: se pueden probar con node) */
const RES={ch:'chatarra',en:'energía',cr:'cristales'};
const TIPOS={
 base:{n:'Centro de mando',img:'base',d:'El corazón de la colonia. Ningún edificio puede superar su nivel. En el nivel 4 tendrás un segundo obrero.',c:{ch:180,en:140},t:25,w:190},
 gen:{n:'Generador',img:'generador',d:'Produce energía.',c:{ch:50},t:6,p:['en',34],w:150},
 cha:{n:'Chatarrería',img:'chatarreria',d:'Tus robots rebuscan piezas y producen chatarra.',c:{ch:40,en:20},t:6,p:['ch',40],w:155},
 min:{n:'Mina de cristales',img:'mina',d:'Extrae cristales del subsuelo.',c:{ch:160,en:120},t:20,p:['cr',6],w:155},
 alm:{n:'Almacén',img:'almacen',d:'Alarga las horas que tus robots trabajan mientras no estás.',c:{ch:150,en:90},t:18,w:140},
 tal:{n:'Taller de robots',img:'taller',d:'Mejora a los obreros: +5 % de producción en toda la colonia por nivel.',c:{ch:220,en:160,cr:15},t:30,w:155},
 lab:{n:'Laboratorio',img:'laboratorio',d:'Las obras tardan un 3 % menos por nivel.',c:{ch:400,en:350,cr:60},t:60,w:160},
 han:{n:'Hangar',img:'hangar',d:'La base de tus héroes: +4 % de vida y ataque para todos por nivel.',c:{ch:420,en:360,cr:45},t:60,w:175}};
const PARC=[['base','base',750,800,0],['gen1','gen',520,960,0],['cha1','cha',975,970,0],['alm','alm',750,1130,0],['min1','min',525,730,0],['tal','tal',985,725,0],
 ['lab','lab',750,370,1],['gen2','gen',550,440,1],['cha2','cha',955,440,1],['min2','min',1290,640,2],['gen3','gen',1290,860,2],['cha3','cha',210,640,3],['min3','min',210,870,3],['han','han',620,250,1],['min4','min',750,1530,4],['cha4','cha',540,1430,4],['gen4','gen',965,1430,4]].map(a=>({id:a[0],t:a[1],x:a[2],y:a[3],z:a[4]}));
const ZONAS=[{n:'Punto de aterrizaje',x:750,y:920,r:430},{n:'Meseta Norte',x:750,y:400,r:350,b:3,c:{ch:1500,en:1200}},{n:'Cañón Este',x:1290,y:750,r:330,b:5,c:{ch:9000,en:7500,cr:500}},{n:'Dunas del Oeste',x:210,y:755,r:330,b:7,c:{ch:45000,en:38000,cr:3000}},{n:'Cráter Sur',x:750,y:1480,r:380,b:9,c:{ch:220000,en:180000,cr:16000}}];
const MAX=20;
const nuevo=t=>({v:1,ch:200,en:120,cr:0,b:{base:{l:1,t}},z:[0],m:0,dia:'',racha:0,son:1,rec:0,met:0,ult:t});
const lv=(s,id)=>s.b[id]?s.b[id].l:0;
const bono=s=>1+lv(s,'tal')*.05;
const ritmo=(s,p,l)=>{const T=TIPOS[p.t];l=l??lv(s,p.id);return T.p&&l?T.p[1]*l*Math.pow(1.13,l-1)*bono(s):0};
const horas=s=>2+lv(s,'alm');
const guardado=(s,p,t)=>{const b=s.b[p.id];if(!b||!b.l||b.up||!TIPOS[p.t].p)return 0;return ritmo(s,p)*Math.min(Math.max(0,t-b.t)/6e4,horas(s)*60)};
const lleno=(s,p,t)=>{const b=s.b[p.id];return !!b&&!b.up&&t-b.t>=horas(s)*36e5};
const coste=(p,l)=>{const r={},f=p.t==='base'?1.95:1.76;for(const k in TIPOS[p.t].c)r[k]=Math.round(TIPOS[p.t].c[k]*Math.pow(f,p.t==='base'?l-1:l));if(p.t==='base'&&l>=3)r.cr=Math.round(25*Math.pow(1.7,l-3));return r};
const dura=(s,p,l)=>Math.round(TIPOS[p.t].t*Math.pow(1.72,p.t==='base'?l-1:l)*(1-Math.min(.6,lv(s,'lab')*.03)));
const puede=(s,c)=>Object.keys(c).every(k=>s[k]>=c[k]);
const paga=(s,c)=>{for(const k in c)s[k]-=c[k]};
const obreros=s=>lv(s,'base')>=4?2:1;
const obras=s=>Object.values(s.b).filter(b=>b.up).length;
const tope=(s,p)=>p.t==='base'?MAX:lv(s,'base');
const faltaBase=s=>['gen1','cha1'].find(i=>lv(s,i)<lv(s,'base'));
function motivo(s,p){const l=lv(s,p.id);if(s.b[p.id]?.up)return'En obras';if(l>=MAX)return'Nivel máximo';if(l>=tope(s,p))return'Sube antes el Centro de mando';
 if(p.t==='base'&&faltaBase(s))return'Sube antes '+(faltaBase(s)==='gen1'?'el Generador':'la Chatarrería')+' a nivel '+l;
 if(!puede(s,coste(p,l)))return'Te faltan recursos';if(obras(s)>=obreros(s))return'Tus obreros están ocupados';return''}
function recoge(s,p,t){const g=Math.floor(guardado(s,p,t));if(g<1)return 0;s[TIPOS[p.t].p[0]]+=g;s.b[p.id].t=t;s.rec++;return g}
function obra(s,p,t){if(motivo(s,p))return false;recoge(s,p,t);const l=lv(s,p.id),d=dura(s,p,l);paga(s,coste(p,l));s.b[p.id]=s.b[p.id]||{l:0,t};s.b[p.id].up=t+d*1e3;s.b[p.id].d=d*1e3;return true}
function avanza(s,t){const f=[];for(const p of PARC){const b=s.b[p.id];if(b&&b.up&&b.up<=t){b.l++;b.t=b.up;delete b.up;delete b.d;f.push(p)}}return f}
const prisa=(b,t)=>{const s=Math.max(0,(b.up-t)/1e3);return s<=10?0:Math.ceil(s/15)};
const abre=(s,i)=>{const z=ZONAS[i];if(s.z.includes(i)||lv(s,'base')<z.b||!puede(s,z.c))return false;paga(s,z.c);s.z.push(i);return true};
const nv=(id,l,x,r)=>({x,r,f:s=>lv(s,id)>=l});
const MIS=[nv('gen1',1,'Construye el Generador',{ch:60}),nv('cha1',1,'Construye la Chatarrería',{ch:80,en:40}),{x:'Recoge recursos 3 veces',r:{ch:80,en:60},f:s=>s.rec>=3},nv('base',2,'Sube el Centro de mando al nivel 2',{ch:150,en:120}),nv('min1',1,'Construye la Mina de cristales',{cr:20}),nv('gen1',2,'Sube el Generador al nivel 2',{ch:120}),nv('alm',1,'Construye el Almacén',{ch:150,en:120}),{x:'Atrapa un meteorito caído (tócalo)',r:{cr:15},f:s=>s.met>=1},nv('base',3,'Sube el Centro de mando al nivel 3',{ch:350,en:300,cr:20}),{x:'Despeja la Meseta Norte',r:{ch:500,en:400},f:s=>s.z.includes(1)},nv('tal',1,'Construye el Taller de robots',{cr:40}),nv('base',4,'Nivel 4: consigue el segundo obrero',{ch:800,en:700,cr:50}),nv('lab',1,'Construye el Laboratorio',{cr:80}),nv('base',5,'Sube el Centro de mando al nivel 5',{ch:1800,en:1500,cr:100}),{x:'Despeja el Cañón Este',r:{ch:2000,en:2000,cr:150},f:s=>s.z.includes(2)},nv('min2',3,'Sube la segunda mina al nivel 3',{cr:250}),nv('base',7,'Sube el Centro de mando al nivel 7',{ch:6000,en:5000,cr:300}),{x:'Despeja las Dunas del Oeste',r:{ch:7000,en:6000,cr:500},f:s=>s.z.includes(3)},nv('base',9,'Sube el Centro de mando al nivel 9',{ch:20000,en:16000,cr:1000}),{x:'Despeja el Cráter Sur',r:{ch:20000,en:20000,cr:1500},f:s=>s.z.includes(4)},nv('han',1,'Construye el Hangar de los héroes',{cr:3000}),...[20,30,40,60,80,100].map(n=>({x:'Supera el combate '+n,r:{cr:n*150,ch:n*3000},f:s=>(s.et||0)>=n}))];
const regalo=(s,d)=>{const k=Math.pow(1.6,lv(s,'base')-1)*(1+d*.35);return{ch:Math.round(120*k),en:Math.round(90*k),cr:Math.round((d===6?40:8)*k)}};
if(typeof module!=='undefined')module.exports={TIPOS,PARC,ZONAS,MIS,nuevo,lv,motivo,obra,avanza,recoge,abre,coste,puede,dura,guardado,ritmo};
