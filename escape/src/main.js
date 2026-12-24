import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import * as O from './objetos.js';
import {ENIGMAS} from './enigmas.js';
import {crearHistoria} from './logica.js';
import {mezcla,uno} from './azar.js';
import {svg} from './simbolos.js';
import * as Son from './sonido.js';
const {S}=Son,$=id=>document.getElementById(id),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{clamp}=THREE.MathUtils;
const TEST=new URLSearchParams(location.search).has('test');
const guarda={lee(k,d){try{const v=localStorage.getItem('mansion_'+k);return v===null?d:JSON.parse(v)}catch{return d}},pon(k,v){try{localStorage.setItem('mansion_'+k,JSON.stringify(v))}catch{}}};

/* ================= Escena ================= */
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,stencil:true,preserveDrawingBuffer:TEST})}catch(e){$('jugar').disabled=true;$('jugar').style.opacity=.4;$('avisoIni').hidden=false;$('avisoIni').textContent='Este navegador tiene desactivados los gráficos 3D. Ábrelo con Chrome en un móvil Android.';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.xr.enabled=true;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(62,1,.02,40);
{const p=new THREE.PMREMGenerator(renderer);scene.environment=p.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.4}
const hemi=new THREE.HemisphereLight(0xb8d4d0,0x3a2a1c,1.1),sol=new THREE.DirectionalLight(0xffdcae,1.3);sol.position.set(1.5,3,2);
const foco=new THREE.SpotLight(0xb8ffd8,0,7,.34,.55,1.2),calor=new THREE.PointLight(0xff9a45,0,5,1.6);scene.add(hemi,sol,foco,foco.target,calor);
function medida(){renderer.xr.isPresenting||renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?68:58;camera.updateProjectionMatrix()}addEventListener('resize',medida);medida();

/* La noche: oscurece tu casa de verdad y la linterna abre un círculo de luz */
const uNoche={osc:{value:0},luz:{value:0},rayo:{value:0},asp:{value:1}};
const noche=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:uNoche,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`uniform float osc,luz,rayo,asp;varying vec2 p;void main(){vec2 q=asp<1.?vec2(p.x,p.y/asp):vec2(p.x*asp,p.y);float r=length(q);float a=osc*(.72+.4*smoothstep(.4,1.6,r));float c=smoothstep(.62,.36,r);a=mix(a,mix(min(a*1.25,.9),osc*.12,c),luz);vec3 t=mix(vec3(.01,.035,.045),vec3(.25,1.,.62),luz*c*.35);a=max(a,luz*c*.2);t=mix(t,vec3(.85,.93,1.),rayo);a=mix(a,.75,rayo);gl_FragColor=vec4(t*a,a);}`}));
noche.frustumCulled=false;noche.renderOrder=-999;scene.add(noche);

/* Oclusión (experimental): los muebles reales tapan los objetos, si el móvil da profundidad */
const uProf={tex:{value:null},m:{value:new THREE.Matrix4()},P:{value:new THREE.Matrix4()},esc:{value:0},flo:{value:0}};
const prof=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:uProf,colorWrite:false,depthFunc:THREE.AlwaysDepth,
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D tex;uniform mat4 m,P;uniform float esc,flo;varying vec2 p;void main(){vec2 v=vec2(p.x*.5+.5,.5-p.y*.5);vec2 u=(m*vec4(v,0.,1.)).xy;vec4 s=texture2D(tex,u);float d=(flo>.5?s.r:(s.r*255.+s.g*65280.))*esc;if(d<=.05){gl_FragDepth=1.;}else{d=d*1.06+.12;gl_FragDepth=clamp((P[3][2]/d-P[2][2])*.5+.5,0.,1.);}gl_FragColor=vec4(0.);}`}));
prof.frustumCulled=false;prof.renderOrder=-900;prof.visible=false;scene.add(prof);let profMal=false;
function leerProfundidad(frame,view){ if(profMal)return;try{const d=frame.getDepthInformation?.(view);if(!d){prof.visible=false;return}
  const f=sesion.depthDataFormat==='float32';let t=uProf.tex.value;if(!t||t.image.width!==d.width||t.image.height!==d.height){t?.dispose();t=new THREE.DataTexture(null,d.width,d.height,f?THREE.RedFormat:THREE.RGFormat,f?THREE.FloatType:THREE.UnsignedByteType);uProf.tex.value=t}
  t.image.data=f?new Float32Array(d.data):new Uint8Array(d.data);t.needsUpdate=true;uProf.flo.value=f?1:0;uProf.esc.value=d.rawValueToMeters;uProf.m.value.fromArray(d.normDepthBufferFromNormView.matrix);uProf.P.value.fromArray(view.projectionMatrix);prof.visible=!(portal&&portal.userData.dentro.visible)}catch(e){profMal=true;prof.visible=false}}

/* ================= Utilidades ================= */
const anims=[],particulas=[];
function anim(dur,fn,fin,espera=0){anims.push({t:-espera,dur,fn,fin})}
function humo(pos,color=0x9fd8bd,n=16,fuerza=1){for(let i=0;i<n;i++){const s=O.halo(color,.12+Math.random()*.2,.5);s.position.copy(pos).add(V((Math.random()-.5)*.2,(Math.random()-.5)*.2,(Math.random()-.5)*.2));scene.add(s);particulas.push({s,v:V((Math.random()-.5)*fuerza,Math.random()*.7*fuerza,(Math.random()-.5)*fuerza),l:1,d:.7+Math.random()*.6})}}
function anima(dt){
  for(let i=anims.length-1;i>=0;i--){const a=anims[i];a.t+=dt;if(a.t<0)continue;const k=Math.min(1,a.t/a.dur);a.fn(k);if(k>=1){anims.splice(anims.indexOf(a),1);a.fin?.()}}
  for(let i=particulas.length-1;i>=0;i--){const p=particulas[i];p.l-=dt*p.d;p.s.position.addScaledVector(p.v,dt);p.v.multiplyScalar(1-dt*1.5);p.s.material.opacity=Math.max(0,p.l)*.5;p.s.scale.addScalar(dt*.12);if(p.l<=0){scene.remove(p.s);p.s.material.dispose();particulas.splice(i,1)}}}
function rayo(){S.trueno();J.vibra([60,60,200]);anim(.9,k=>{uNoche.rayo.value=(k<.08||(k>.16&&k<.24)||(k>.4&&k<.45))?.8:0;hemi.intensity=1.1+uNoche.rayo.value*3},()=>{uNoche.rayo.value=0;hemi.intensity=1.1})}

/* ================= Estado ================= */
let fase='portada',modo='virtual',sesion=null,ref=null,hits=[],puntos=[],sueloY=0,ocupados=[],tocables=[],colocados=[],anclar=[];
let portal=null,enigma=null,cola=[],hechos=0,total=0,resta=0,usado=0,pistasUsadas=0,fallos=0,historia=null,salon=null,fantasmaPortada=null,camLista=false;
const cam=V(0,1.5,0),camQ=new THREE.Quaternion(),mirada=V(0,0,-1),giro={y:0,x:0,gy:0};
const ICONOS=['luna','sol','ojo','llave','corona','estrella'];

/* ================= API para los enigmas ================= */
const J={dif:2,cam,linterna:false,abierto:false,anim,humo,
  pos(o,y=0){const p=o.getWorldPosition(V());p.y+=y;return p},
  dist(o){const p=o.getWorldPosition(V());return Math.hypot(p.x-cam.x,p.z-cam.z)},
  angulo(o,y=0){return J.pos(o,y).sub(cam).angleTo(mirada)},
  vibra(p){try{navigator.vibrate?.(p)}catch{}},
  voz:(t,tono)=>Son.hablar(t,tono),
  decir(t,{tono=.55,dur=0,voz=true}={}){const d=$('dicho');d.textContent=t;d.classList.add('si');clearTimeout(J._d);J._d=setTimeout(()=>d.classList.remove('si'),dur||2600+t.length*62);if(voz)Son.hablar(t,tono)},
  fallo(t){fallos++;S.mal();J.vibra([70,50,70]);J.decir(t);resta=Math.max(1,resta-(J.dif===1?0:10))},
  tiembla(){const p=$('panel');p.classList.remove('tiembla');void p.offsetWidth;p.classList.add('tiembla')},
  sitio(tipo,r,lejosDe){const s=elegir(tipo,r,lejosDe)||anillo(r);return s.p.clone()},
  poner(obj,tipos,r,{y=0,plano=false,alto=1.35}={}){
    let s=null,tipo;for(tipo of tipos.split('|')){s=elegir(tipo==='plano'?'suelo':tipo,r);if(s)break}
    if(!s){tipo='suelo';s=anillo(r)}
    const enPared=tipo==='pared';if(typeof obj==='function')obj=obj(!enPared);
    const raiz=new THREE.Group();raiz.position.copy(s.p);
    if(enPared){raiz.position.y=sueloY+alto-(plano?0:.27);raiz.position.addScaledVector(s.n,plano?.02:.045);raiz.rotation.y=Math.atan2(s.n.x,s.n.z)}
    else{raiz.rotation.y=Math.atan2(cam.x-s.p.x,cam.z-s.p.z);if(plano){obj.rotation.x=-Math.PI/2;raiz.position.y+=.015}}
    raiz.position.y+=y;raiz.add(obj);scene.add(raiz);ocupados.push({p:s.p,r,de:enigma});colocados.push({raiz,de:enigma});if(!y)anclar.push(raiz);
    if(!plano){const e=obj.scale.x;obj.scale.setScalar(.001);anim(.9,k=>obj.scale.setScalar(e*Math.max(.001,1-Math.pow(1-k,3)*Math.cos(k*7))));humo(J.pos(raiz,.25),0x9fd8bd,14)}
    return raiz},
  tocar(obj,[w,h,d],y,fn){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({visible:false}));m.position.y=y;obj.add(m);tocables.push({m,fn,de:enigma})},
  pergamino(e){const p=O.pergamino();J.poner(p,'suelo',.25,{y:1.02});e.papel=p;J.tocar(p,[.4,.5,.3],0,()=>{J.leida(e);J.verNota()})},
  leida(e){if(!e.leida){e.leida=true;const b=$('bNota');b.disabled=false;b.classList.add('nuevo')}},
  verNota(){if(!enigma)return;$('bNota').classList.remove('nuevo');S.soplo();J.panel(enigma.titulo,enigma.nota+'<button class="placa" id="ok">Entendido</button>',p=>p.querySelector('#ok').onclick=J.cerrar);J.enNota=true},
  refrescarNota(){if(J.enNota&&J.abierto)J.verNota()},
  panel(t,html,monta,bajo=false){J.abierto=true;J.enNota=false;const p=$('panel');p.innerHTML=(t?`<h2>${t}</h2>`:'')+html;$('velo').hidden=false;$('velo').classList.toggle('bajo',bajo);p.scrollTop=0;monta?.(p)},
  cerrar(){J.abierto=false;$('velo').hidden=true;$('panel').innerHTML=''},
  teclado(caja,n,vale,ok){if(enigma?.hecho)return;let c='';J.panel('Caja fuerte',`<div class="codigo" id="vis"></div><div class="teclas">${[1,2,3,4,5,6,7,8,9].map(x=>`<button data-n="${x}">${x}</button>`).join('')}<button class="t" data-n="x">Borrar</button><button data-n="0">0</button><button class="t" data-n="s">Cerrar</button></div>`,p=>{
      const pinta=()=>p.querySelector('#vis').innerHTML=Array.from({length:n},(_,i)=>`<b class="si">${c[i]??''}</b>`).join('');pinta();
      p.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{const k=b.dataset.n;if(k==='s')return J.cerrar();S.tecla();if(k==='x')c='';else if(c.length<n){c+=k;caja.userData.dial.rotation.z-=.63}pinta();if(c.length===n){const v=c;setTimeout(()=>{if(c!==v)return;if(vale(v)){J.cerrar();ok()}else{c='';pinta();J.tiembla();J.fallo('La caja fuerte suelta un gruñido. Esa no es.')}},260)}})})},
  mira(k,ve){const p=$('punto');p.classList.toggle('si',k>.01||!!ve);$('arco').style.strokeDasharray=`${k*100} 100`},
  resuelto(obj,y=.3,espera=.4){const e=enigma;if(!e||e.hecho)return;e.hecho=true;J.cerrar();setTimeout(()=>{if(enigma!==e)return;S.sello();const s=O.sello(ICONOS[hechos]),de=J.pos(obj,y);s.position.copy(de);scene.add(s);humo(de,0xffd27a,26);J.vibra([50,40,50,40,160]);
      anim(1.3,k=>{s.position.y=de.y+.35*Math.sin(k*Math.PI/2);s.rotation.y=k*12;s.scale.setScalar(.3+1.3*k)},()=>{const a=s.position.clone(),h=portal.userData.huecos[hechos],b=h.getWorldPosition(V()),q=portal.getWorldQuaternion(new THREE.Quaternion()),sq=s.quaternion.clone();
        anim(1.5,k=>{const m=k*k*(3-2*k);s.position.lerpVectors(a,b,m);s.position.y+=Math.sin(k*Math.PI)*.4;s.quaternion.slerpQuaternions(sq,q,m);s.scale.setScalar(1.6-.6*m)},()=>{scene.remove(s);portal.add(s);s.position.copy(h.position);s.position.z+=.008;s.rotation.set(0,0,0);S.clac();humo(b,0xffd27a,18);hechos++;pintaSellos();terminar(e)})})},espera*1000)},
};

/* ================= Colocar cosas en TU habitación ================= */
function elegir(tipo,r,lejosDe){
  const l=puntos.filter(p=>p.t===tipo);if(!l.length)return null;
  for(const f of[1.7,1.25,.95,.7,.5]){const c=l.filter(s=>{const d=Math.hypot(s.p.x-cam.x,s.p.z-cam.z);return d>.45+r*f&&d<6.5&&(!lejosDe||s.p.distanceTo(lejosDe)>1.6*f)&&ocupados.every(o=>Math.hypot(s.p.x-o.p.x,s.p.z-o.p.z)>(r+o.r)*f)});if(c.length)return uno(c)}
  return tipo==='suelo'?uno(l):null}
function anillo(r){const a=Math.random()*Math.PI*2,d=1.3+Math.random()*.6;return{p:V(cam.x+Math.sin(a)*d,sueloY,cam.z+Math.cos(a)*d)}}
function ponerPortal(){
  portal=O.portal(total);let s=null;
  if(modo==='virtual')s={p:V(0,0,-2.42),n:V(0,0,1)};
  else{const l=puntos.filter(p=>p.t==='pared').map(p=>({p:V(p.p.x,sueloY,p.p.z).addScaledVector(p.n,.14),n:p.n})).filter(x=>{const d=Math.hypot(x.p.x-cam.x,x.p.z-cam.z);return d>1.3&&d<5});
    // mejor una pared con el suelo libre delante (sin sofás ni muebles)
    const su=puntos.filter(p=>p.t==='suelo'),libre=l.filter(x=>{const f=x.p.clone().addScaledVector(x.n,.3);return su.some(q=>q.p.distanceTo(f)<.42)});
    if(libre.length)s=libre.sort((a,b)=>J_ang(a.p)-J_ang(b.p))[0];
    else{const f=puntos.filter(p=>p.t==='suelo').sort((a,b)=>b.p.distanceTo(cam)-a.p.distanceTo(cam)).find(p=>p.p.distanceTo(cam)<4.2);const p=(f||anillo(1)).p.clone();s={p,n:V(cam.x-p.x,0,cam.z-p.z).normalize()}}}
  portal.position.copy(s.p);portal.rotation.y=Math.atan2(s.n.x,s.n.z);scene.add(portal);anclar.push(portal);ocupados.push({p:s.p.clone(),r:.75},{p:s.p.clone().addScaledVector(s.n,.6),r:.3});
  calor.position.copy(s.p).addScaledVector(s.n,.6);calor.position.y+=1.3;calor.intensity=5}
const J_ang=p=>{const v=p.clone().sub(cam);v.y=0;return v.angleTo(V(mirada.x,0,mirada.z))};

/* ================= Escaneo ================= */
const MAX=900,geoP=new THREE.BufferGeometry(),posP=new Float32Array(MAX*3);geoP.setAttribute('position',new THREE.BufferAttribute(posP,3));geoP.setDrawRange(0,0);
const polvo=new THREE.Points(geoP,new THREE.PointsMaterial({map:O.BRILLO,color:0xffc86a,size:.1,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));polvo.frustumCulled=false;scene.add(polvo);
let crudos=[];
function muestra(p,n){if(crudos.length>=MAX||crudos.some(c=>c.p.distanceToSquared(p)<.04))return;crudos.push({p,n});posP.set([p.x,p.y,p.z],(crudos.length-1)*3);geoP.attributes.position.needsUpdate=true;geoP.setDrawRange(0,crudos.length);if(crudos.length%2)S.polvo()}
function clasificar(){
  const h=crudos.filter(c=>c.n.y>.8),y=h.map(c=>c.p.y).sort((a,b)=>a-b);
  let s=y.find(v=>v<cam.y-.6&&y.filter(w=>w>=v&&w-v<.09).length>=4);if(s===undefined)return{suelo:[],pared:[],mesa:[]};
  const g=y.filter(w=>w>=s&&w-s<.09);sueloY=g[Math.floor(g.length/2)];
  return{suelo:h.filter(c=>Math.abs(c.p.y-sueloY)<.12).map(c=>({t:'suelo',p:V(c.p.x,sueloY,c.p.z)})),mesa:h.filter(c=>c.p.y-sueloY>.3&&c.p.y-sueloY<1.25).map(c=>({t:'mesa',p:c.p.clone()})),
    pared:crudos.filter(c=>Math.abs(c.n.y)<.3&&c.p.y-sueloY>.95).map(c=>({t:'pared',p:c.p.clone(),n:V(c.n.x,0,c.n.z).normalize()}))}}
let ultEsc=0;
function progreso(){const c=clasificar(),a=Math.min(1,c.suelo.length/16),b=Math.min(1,(c.pared.length+c.mesa.length)/12),k=a*.65+b*.35;
  $('escBar').style.width=k*100+'%';$('cSuelo').classList.toggle('si',a>=1);$('cPared').classList.toggle('si',c.pared.length>=5);$('cMesa').classList.toggle('si',c.mesa.length>=3);
  $('escTxt').textContent=a<1?(crudos.length?'Sigue por el suelo, despacio. El polvo dorado marca lo que ya conoce.':'Mueve el móvil despacio apuntando al suelo.'):b<1?'Ahora las paredes, los cuadros y las mesas. Si una pared es muy lisa, no pasa nada.':'¡La mansión ya conoce tu casa!';
  $('escListo').hidden=c.suelo.length<9;return c}

/* ================= Partida ================= */
const T=s=>`${Math.floor(Math.max(0,s)/60)}:${String(Math.floor(Math.max(0,s)%60)).padStart(2,'0')}`;
function ver(id){for(const s of['portada','escaneo','hud'])$(s).hidden=s!==id;document.body.classList.toggle('ar',modo!=='virtual'&&id!=='portada')}
function pintaSellos(){$('sellos').innerHTML=Array.from({length:total},(_,i)=>`<i class="${i<hechos?'si':''}">${svg(ICONOS[i],'#2a1804',18)}</i>`).join('')}
function quitar(de){for(let i=colocados.length-1;i>=0;i--){const c=colocados[i];if(de!==undefined&&c.de!==de)continue;colocados.splice(i,1);if(de)humo(J.pos(c.raiz,.25),0x9fd8bd,12);const r=c.raiz;anclar=anclar.filter(x=>x!==r);soltar(r);if(de)anim(.45,k=>r.scale.setScalar(Math.max(.001,1-k)),()=>scene.remove(r));else scene.remove(r)}
  tocables=tocables.filter(t=>de!==undefined&&t.de!==de);ocupados=ocupados.filter(o=>de!==undefined&&o.de!==de)}
function limpiar(){enigma?.limpiar?.();enigma=null;quitar();if(portal){soltar(portal);scene.remove(portal);portal=null}anims.length=0;particulas.splice(0).forEach(p=>scene.remove(p.s));anclar=[];anclas.clear();crudos=[];geoP.setDrawRange(0,0);puntos=[];calor.intensity=0;luz(false);J.cerrar();J.mira(0);$('dicho').classList.remove('si');$('blanco').style.opacity=0;$('flecha').classList.remove('si');uNoche.rayo.value=0;hemi.intensity=1.1;prof.visible=false}
function luz(v){J.linterna=v;$('bLuz').setAttribute('aria-pressed',v)}

function empezar(lista){
  puntos=lista;fase='intro';ver('hud');total=Number(ops.dur);hechos=0;fallos=0;pistasUsadas=0;usado=0;resta=60*(total===3?(J.dif===1?15:12):(J.dif===1?30:25));historia=crearHistoria();enigma=null;
  const t=mezcla(Object.keys(ENIGMAS));cola=t.slice(0,total);
  pintaSellos();$('tiempo').textContent=T(resta);$('bNota').disabled=true;polvo.material.opacity=1;anim(2.2,k=>{polvo.material.opacity=1-k;for(let i=0;i<crudos.length;i++)posP[i*3+1]+=.004;geoP.attributes.position.needsUpdate=true},()=>geoP.setDrawRange(0,0));
  rayo();Son.ambiente();setTimeout(()=>{if(fase!=='intro')return;ponerPortal();S.aparece();const p=portal;p.position.y-=0;p.scale.set(1,.01,1);anim(1.8,k=>p.scale.y=Math.max(.01,1-Math.pow(1-k,3)));humo(J.pos(p,.4),0x8fd0b4,40,1.6);S.puerta()},900);
  setTimeout(()=>{if(fase!=='intro')return;J.panel(`La mansión de ${historia.casa}`,historia.carta.map(x=>`<p>${x}</p>`).join('')+`<p><b>Conseguid ${total===3?'los tres':'los seis'} sellos y encajadlos en la puerta antes de que se acabe el tiempo.</b></p><button class="placa" id="ok">Aceptamos el reto</button>`,p=>p.querySelector('#ok').onclick=()=>{Son.callar();J.cerrar();fase='juego';siguiente()});Son.hablar(historia.carta.join(' '))},3600)}
function siguiente(){
  if(!cola.length)return abrirPortal();
  const id=cola.shift();enigma=ENIGMAS[id](J);enigma.id=id;enigma.dadas=0;enigma.t0=0;$('bNota').disabled=true;S.aparece();enigma.montar();J.decir(enigma.dice)}
function terminar(e){e.limpiar?.();luz(false);const q=total-hechos;J.decir(q?(q===1?'¡Otro sello en su sitio! Solo falta uno.':`¡Sello conseguido! Faltan ${q}.`):'¡La puerta tiene todos sus sellos!');
  setTimeout(()=>{if(enigma!==e)return;quitar(e);enigma=null;$('bNota').disabled=true;setTimeout(()=>fase==='juego'&&siguiente(),900)},2300)}
function abrirPortal(){fase='salida';luz(false);rayo();S.puerta();anim(3.2,k=>portal.userData.abrir(k),()=>{});setTimeout(()=>{S.victoria();J.decir(modo==='ar'?'¡La puerta está abierta! Acercaos y cruzadla.':'¡La puerta está abierta! Tócala para salir.',{dur:9000})},2200);
  J.tocar(portal,[1,1.9,.3],.95,()=>{if(modo!=='ar'||J.dist(portal)<2)salirPorPuerta()})}
function salirPorPuerta(){if(fase!=='salida')return;fase='fin';S.victoria();anim(1.4,k=>$('blanco').style.opacity=k,()=>{final(true);anim(1.2,k=>$('blanco').style.opacity=(1-k)*.9+.0)})}
function final(ok){fase='fin';const rango=fallos+pistasUsadas===0?'Maestros del misterio':fallos+pistasUsadas<=3?'Cazafantasmas de primera':fallos+pistasUsadas<=8?'Exploradores valientes':'Supervivientes por los pelos';
  const clave=`rec_${total}_${J.dif}`,rec=guarda.lee(clave,0),nuevo=ok&&(!rec||usado<rec);if(nuevo)guarda.pon(clave,Math.round(usado));
  J.panel(ok?'¡Habéis escapado!':'Se acabó el tiempo',ok?`<p>${historia.anfitrion} ya no está. ${historia.fin}</p><p class="frase"><b>${rango}</b></p><div class="tabla"><span>Tiempo</span><b>${T(usado)}</b><span>Pistas usadas</span><b>${pistasUsadas}</b><span>Fallos</span><b>${fallos}</b></div>${nuevo?'<p><b>¡Nuevo récord!</b></p>':''}<button class="placa" id="otra">Jugar otra vez</button><button class="hilo" id="contar">Contárselo a alguien</button><button class="hilo" id="fuera">Salir</button>`
    :`<p>Las campanas dan la medianoche. ${historia.anfitrion} se frota las manos… pero os ve cara de buena gente.</p><button class="placa" id="mas">Pedir 5 minutos más</button><button class="hilo" id="fuera">Rendirse</button>`,p=>{
    if(ok){p.querySelector('#otra').onclick=()=>{const l=puntos,ps=crudos;limpiar();crudos=ps;J.cerrar();empezar(l)};p.querySelector('#contar').onclick=()=>compartir(`Hemos escapado de La mansión en tu casa en ${T(usado)}. ¿Podéis hacerlo más rápido?`)}
    else p.querySelector('#mas').onclick=()=>{resta=300;fallos+=2;J.cerrar();fase='juego';J.decir('Cinco minutos. Ni uno más.')};
    p.querySelector('#fuera').onclick=salir});if(ok)Son.hablar('¡Habéis escapado! '+rango)}

/* ================= Entradas ================= */
const rc=new THREE.Raycaster();
function rayoToque(o,d){if(J.abierto||(fase!=='juego'&&fase!=='salida'))return;rc.set(o,d);let m=null;for(const t of tocables){t.m.updateWorldMatrix(true,false);const h=rc.intersectObject(t.m)[0];if(h&&(!m||h.distance<m.d))m={d:h.distance,t}}
  if(!m)return;if(modo==='ar'&&m.d>2.4){J.decir('Acércate un poco más.',{voz:false,dur:1500});return}S.toque();J.vibra(20);m.t.fn()}
const cv=renderer.domElement;let ini=null;
cv.addEventListener('pointerdown',e=>{ini={x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture?.(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!ini||modo==='ar'||fase==='portada')return;const dx=e.clientX-ini.x,dy=e.clientY-ini.y;ini.m+=Math.abs(dx)+Math.abs(dy);ini.x=e.clientX;ini.y=e.clientY;giro.y+=dx*.0045;if(!orient)giro.x=clamp(giro.x+dy*.0045,-1.2,1.2)});
cv.addEventListener('pointerup',e=>{const c=ini;ini=null;if(!c||c.m>12||modo==='ar')return;const n=new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);rc.setFromCamera(n,camera);rayoToque(rc.ray.origin.clone(),rc.ray.direction.clone())});
const tec={};addEventListener('keydown',e=>{tec[e.code]=true;if(e.code==='KeyL')$('bLuz').click();if(e.code==='Escape'&&J.abierto&&fase==='juego')J.cerrar()});addEventListener('keyup',e=>tec[e.code]=false);
let orient=null;const alGirar=e=>{if(e.alpha!==null&&e.beta!==null)orient={a:e.alpha,b:e.beta,g:e.gamma}};
$('bLuz').onclick=()=>{S.tecla();luz(!J.linterna)};$('bNota').onclick=()=>J.verNota();$('salir').onclick=()=>{if(fase==='fin')return salir();J.panel('¿Abandonar?','<p>La mansión se quedará con vuestros sellos.</p><button class="placa" id="no">Seguir jugando</button><button class="hilo" id="si">Salir de la partida</button>',p=>{p.querySelector('#no').onclick=J.cerrar;p.querySelector('#si').onclick=salir})};
$('bPista').onclick=()=>{if(!enigma||enigma.hecho||fase!=='juego')return;const i=enigma.dadas;if(i>=enigma.pistas.length){J.panel('Pistas',`<ul class="versos">${enigma.pistas.map(x=>`<li>${x}</li>`).join('')}</ul><button class="placa" id="ok">Entendido</button>`,p=>p.querySelector('#ok').onclick=J.cerrar);return}
  enigma.dadas++;pistasUsadas++;if(J.dif>1)resta=Math.max(1,resta-20);S.campana(1);J.decir(enigma.pistas[i],{dur:9000})};

/* ================= Modos ================= */
const ops={dif:guarda.lee('dif',2),dur:guarda.lee('dur',3),voz:guarda.lee('voz',true),prof:guarda.lee('prof',false),noche:guarda.lee('noche',true)};Son.ponerVoz(ops.voz);
for(const[id,k]of[['gDif','dif'],['gDur','dur']]){const bs=[...$(id).children],pinta=()=>{bs.forEach(b=>{b.setAttribute('role','radio');b.setAttribute('aria-checked',Number(b.dataset.v)===ops[k])});const r=guarda.lee(`rec_${ops.dur}_${ops.dif}`,0);$('record').textContent=r?`Vuestro récord: ${T(r)}`:''};bs.forEach(b=>b.onclick=()=>{ops[k]=Number(b.dataset.v);guarda.pon(k,ops[k]);pinta()});pinta()}
let hayAR=false;(async()=>{try{hayAR=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar')}catch{}$('sinAR').hidden=!hayAR;if(!hayAR){$('jugar').textContent='Jugar aquí mismo';$('avisoIni').hidden=false;$('avisoIni').textContent='Este dispositivo no permite colocar objetos entre tus muebles. Para eso, ábrelo con Chrome en un móvil Android.'}})();
function escenaPortada(){modo='virtual';fase='portada';salon??=O.salon();salon.visible=true;scene.add(salon);total=6;ponerPortalPortada();ver('portada');$('video').hidden=true;$('video').srcObject?.getTracks().forEach(t=>t.stop());$('video').srcObject=null}
let reloP=null;function ponerPortalPortada(){sueloY=0;ponerPortal();ICONOS.slice(0,6).forEach((id,i)=>{const s=O.sello(id);s.position.copy(portal.userData.huecos[i].position);s.position.z+=.008;portal.add(s)});portal.userData.abrir(.55);
  if(!fantasmaPortada){fantasmaPortada=O.fantasma();reloP=O.reloj();reloP.position.set(-1.25,0,-2.2);reloP.rotation.y=.35;reloP.userData.poner(357)}fantasmaPortada.scale.setScalar(1.5);scene.add(fantasmaPortada,reloP)}
function dejarPortada(){limpiar();if(fantasmaPortada)scene.remove(fantasmaPortada,reloP);if(salon)salon.visible=false}
async function entrarAR(){
  const op={requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay','anchors','light-estimation'],domOverlay:{root:$('capa')}};
  if(ops.prof){op.optionalFeatures.push('depth-sensing');op.depthSensing={usagePreference:['cpu-optimized'],dataFormatPreference:['luminance-alpha','float32']}}
  sesion=await navigator.xr.requestSession('immersive-ar',op);
  dejarPortada();modo='ar';profMal=!ops.prof;renderer.xr.setReferenceSpaceType('local');await renderer.xr.setSession(sesion);ref=renderer.xr.getReferenceSpace();
  const vista=await sesion.requestReferenceSpace('viewer');hits=[];
  // cinco rayos a la vez para reconocer la habitación más deprisa
  for(const[x,y]of[[0,0],[-.22,-.2],[.22,-.2],[-.2,.24],[.2,.24]]){try{hits.push(await sesion.requestHitTestSource({space:vista,offsetRay:x||y?new XRRay({x:0,y:0,z:0,w:1},{x,y,z:-1,w:0}):new XRRay()}))}catch(e){if(!hits.length&&!x)hits.push(await sesion.requestHitTestSource({space:vista}))}}
  sesion.addEventListener('end',()=>{sesion=null;hits=[];Son.silencio();limpiar();escenaPortada();medida()});
  sesion.addEventListener('select',e=>{const p=e.frame.getPose(e.inputSource.targetRaySpace,ref);if(!p)return;const o=p.transform.position,q=p.transform.orientation;rayoToque(V(o.x,o.y,o.z),V(0,0,-1).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w)))});
  fase='escaneo';ver('escaneo');progreso();Son.hablar('Enséñame tu casa. Mueve el móvil despacio por el suelo y las paredes.')}
$('capa').addEventListener('beforexrselect',e=>{if(e.target.closest?.('.clic,#velo:not(.bajo)'))e.preventDefault()});
async function entrarSin(camara){
  dejarPortada();modo='virtual';sueloY=0;cam.set(0,1.5,0);giro.x=giro.y=0;orient=null;
  if(camara){try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});const v=$('video');v.srcObject=st;v.hidden=false;await v.play();modo='camara'}catch{modo='virtual'}}
  if(modo==='virtual'){salon??=O.salon();scene.add(salon);salon.visible=true}
  addEventListener('deviceorientation',alGirar);empezar(O.puntosSalon(modo==='camara'))}
function sinRealidad(){J.panel('Sin realidad aumentada','<p>Hay dos maneras de jugar. En las dos, gira para mirar a tu alrededor y toca los objetos.</p><button class="placa" id="mv">En una mansión virtual</button><button class="placa" id="mc">Con la cámara de fondo</button><button class="hilo" id="no">Volver</button>',p=>{
  const giroOk=async()=>{Son.iniciar();try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)await DeviceOrientationEvent.requestPermission()}catch{}};
  p.querySelector('#mv').onclick=async()=>{await giroOk();J.cerrar();entrarSin(false)};p.querySelector('#mc').onclick=async()=>{await giroOk();J.cerrar();entrarSin(true)};p.querySelector('#no').onclick=J.cerrar})}
$('jugar').onclick=async()=>{J.dif=Number(ops.dif);Son.iniciar();if(!hayAR)return sinRealidad();$('jugar').disabled=true;try{await entrarAR()}catch(e){sesion?.end().catch(()=>{});$('avisoIni').hidden=false;$('avisoIni').textContent=e.name==='NotAllowedError'?'Hace falta permiso para usar la cámara. Acéptalo y vuelve a entrar.':'No se ha podido abrir la realidad aumentada ('+(e.message||e.name)+').'}$('jugar').disabled=false};
$('sinAR').onclick=()=>{J.dif=Number(ops.dif);sinRealidad()};
$('escListo').onclick=()=>{const c=clasificar();S.sello();empezar([...c.suelo,...c.pared,...c.mesa])};$('escSalir').onclick=()=>salir();
function salir(){Son.silencio();J.cerrar();removeEventListener('deviceorientation',alGirar);if(sesion){sesion.end();return}limpiar();escenaPortada()}
$('ajustes').onclick=()=>J.panel('Ajustes',`${[['voz','Voces de los personajes','Leen en voz alta lo que pasa'],['noche','Oscurecer la habitación','Tu casa se ve como de noche'],['prof','Los muebles tapan los objetos','En pruebas. Si algo desaparece, quítalo']].map(([k,t,s])=>`<label class="ajus"><span><b>${t}</b><small>${s}</small></span><input type="checkbox" data-k="${k}" ${ops[k]?'checked':''}></label>`).join('')}<button class="placa" id="ok">Guardar</button>`,p=>{p.querySelectorAll('[data-k]').forEach(i=>i.onchange=()=>{ops[i.dataset.k]=i.checked;guarda.pon(i.dataset.k,i.checked);Son.ponerVoz(ops.voz)});p.querySelector('#ok').onclick=J.cerrar});
async function compartir(t){const url='https://puntofibra.github.io/escape/';try{if(navigator.share)await navigator.share({text:t+' '+url});else{await navigator.clipboard.writeText(t+' '+url);$('compartir').textContent='Enlace copiado';setTimeout(()=>$('compartir').textContent='Compartir',2000)}}catch{}}
$('compartir').onclick=()=>compartir('Una mansión encantada se ha colado en mi casa. ¿Te atreves a escapar de la tuya?');
let inst=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();inst=e});if(matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches)$('instalar').hidden=true;
$('instalar').onclick=()=>{if(inst){inst.prompt();inst=null;return}const i=/iPhone|iPad/.test(navigator.userAgent);J.panel('Instalar',`<p>${i?'En Safari, pulsa Compartir y elige «Añadir a pantalla de inicio».':'Abre el menú de Chrome (los tres puntos) y elige «Instalar aplicación» o «Añadir a pantalla de inicio».'}</p><button class="placa" id="ok">Entendido</button>`,p=>p.querySelector('#ok').onclick=J.cerrar)};
if('serviceWorker'in navigator&&!TEST)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});

/* ================= Bucle ================= */
const anclas=new Map();function soltar(r){const a=anclas.get(r);if(a){try{a.delete()}catch{}anclas.delete(r)}}
function anclado(frame){
  if(frame.createAnchor)for(const r of anclar.splice(0)){const p=r.position,q=r.quaternion;anclas.set(r,null);frame.createAnchor(new XRRigidTransform({x:p.x,y:p.y,z:p.z},{x:q.x,y:q.y,z:q.z,w:q.w}),ref).then(a=>{if(anclas.has(r))anclas.set(r,a);else a.delete()}).catch(()=>anclas.delete(r))}
  for(const[r,a]of anclas){if(!a)continue;const s=frame.getPose(a.anchorSpace,ref);if(s){const p=s.transform.position,q=s.transform.orientation;r.position.lerp(V(p.x,p.y,p.z),.25);r.quaternion.slerp(new THREE.Quaternion(q.x,q.y,q.z,q.w),.25)}}}
const qA=new THREE.Quaternion(),eu=new THREE.Euler(),q1=new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),ejeZ=V(0,0,1);
function camaraLibre(dt,t){
  if(fase==='portada'){const a=innerWidth>=800;camera.position.set(Math.sin(t*.17)*.35+(a?-.9:.15),1.35,a?1.6:2.2);camera.lookAt(a?-.95:-.1,a?1.05:.72,-2.3)}
  else{if(orient){const r=Math.PI/180;eu.set(orient.b*r,orient.a*r,-orient.g*r,'YXZ');camera.quaternion.setFromEuler(eu).multiply(q1).multiply(qA.setFromAxisAngle(ejeZ,-(screen.orientation?.angle||0)*r));camera.quaternion.premultiply(qA.setFromAxisAngle(V(0,1,0),giro.y))}else camera.quaternion.setFromEuler(eu.set(giro.x,giro.y,0,'YXZ'));
    if(modo==='virtual'){const v=V((tec.KeyD||tec.ArrowRight?1:0)-(tec.KeyA||tec.ArrowLeft?1:0),0,(tec.KeyS||tec.ArrowDown?1:0)-(tec.KeyW||tec.ArrowUp?1:0));if(v.lengthSq()){v.applyAxisAngle(V(0,1,0),giro.y).multiplyScalar(dt*1.8);cam.x=clamp(cam.x+v.x,-2,2);cam.z=clamp(cam.z+v.z,-1.8,1.9)}}camera.position.copy(cam)}
  cam.copy(camera.position);camQ.copy(camera.quaternion);mirada.set(0,0,-1).applyQuaternion(camQ)}
const fl=$('flecha');function flecha(){let o=null;if(fase==='salida')o=portal;else if(fase==='juego'&&enigma&&!enigma.hecho&&!J.abierto){const l=enigma.leida||!enigma.papel?enigma.objetivos():[enigma.papel];o=l.sort((a,b)=>J.dist(a)-J.dist(b))[0]}
  if(!o){fl.classList.remove('si');return}const v=J.pos(o,.3).sub(cam).applyQuaternion(camQ.clone().invert()),dentro=v.z<0&&Math.abs(v.x/v.z)<.36&&Math.abs(v.y/v.z)<.62;fl.classList.toggle('si',!dentro);if(dentro)return;const a=Math.atan2(v.x,v.z>0&&Math.abs(v.y)<Math.abs(v.x)?0.0001:v.y),rx=innerWidth/2-42,ry=innerHeight*.27;fl.style.transform=`translate(${Math.sin(a)*rx}px,${-Math.cos(a)*ry}px) rotate(${a}rad)`}
let ant=0;
function paso(ms,frame){
  const t=ms/1000,dt=Math.min(.05,Math.max(0,t-ant));ant=t;
  if(frame&&sesion){const ps=frame.getViewerPose(ref);if(ps){const p=ps.transform.position,o=ps.transform.orientation;cam.set(p.x,p.y,p.z);camQ.set(o.x,o.y,o.z,o.w);mirada.set(0,0,-1).applyQuaternion(camQ);if(ops.prof)leerProfundidad(frame,ps.views[0])}
    if(fase==='escaneo'){for(const h of hits){const r=frame.getHitTestResults(h)[0]?.getPose(ref);if(r){const m=r.transform.matrix;muestra(V(m[12],m[13],m[14]),V(m[4],m[5],m[6]).normalize())}}if(t-ultEsc>.25){ultEsc=t;progreso()}}else anclado(frame)}
  else if(modo!=='ar')camaraLibre(dt,t);
  anima(dt);
  if(portal)portal.userData.anima(t);if(calor.intensity)calor.intensity=5+Math.sin(t*11)*.4+Math.sin(t*23)*.3;
  if(fase==='portada'&&fantasmaPortada){const f=fantasmaPortada;f.userData.anima(t);f.position.set(.62+Math.sin(t*.5)*.14,.72,-1.15+Math.cos(t*.4)*.12);f.lookAt(cam.x,.72,cam.z);reloP.userData.pen.rotation.z=Math.sin(t*3.1)*.14}
  if(fase==='juego'){resta-=dt;usado+=dt;const s=$('tiempo'),x=T(resta);if(s.textContent!==x){s.textContent=x;s.classList.toggle('poco',resta<60);if(resta<11)S.tic()}if(resta<=0){J.cerrar();S.gong();final(false)}}
  if(enigma){enigma.tick?.(dt,t);if(enigma.papel){enigma.papel.rotation.y=Math.sin(t*.8)*.35;enigma.papel.position.y=Math.sin(t*1.6)*.03}}
  if(fase==='salida'&&modo==='ar'&&portal){const l=portal.worldToLocal(cam.clone());if(Math.abs(l.x)<.5&&l.z<.35&&l.z>-1.2)salirPorPuerta()}
  const on=J.linterna?1:0;uNoche.luz.value+=(on-uNoche.luz.value)*Math.min(1,dt*9);foco.intensity=uNoche.luz.value*22;foco.position.copy(cam);foco.target.position.copy(cam).addScaledVector(mirada,3);
  noche.visible=modo!=='virtual'&&fase!=='portada';uNoche.asp.value=innerWidth/innerHeight;const ob=!ops.noche?0:fase==='escaneo'?.12:.52;uNoche.osc.value+=(ob-uNoche.osc.value)*Math.min(1,dt*1.5);
  scene.environmentIntensity=modo==='virtual'?.26:.45;sol.intensity=modo==='virtual'?.55:1.3;
  flecha();renderer.render(scene,camera)}
escenaPortada();document.fonts?.load('600 100px Grenze').catch(()=>{});
if(TEST){let r=0;window.__m={J,S,THREE,scene,camera,renderer,cam,giro,get fase(){return fase},get modo(){return modo},get enigma(){return enigma},get portal(){return portal},get puntos(){return puntos},get crudos(){return crudos},get colocados(){return colocados},get tocables(){return tocables},get hechos(){return hechos},get anclas(){return anclas},ops,entrarSin,forzar(l){cola=l},avanza(s,paso_=.04){for(let i=0;i<s/paso_;i++){r+=paso_*1000;const o=renderer.render;if(i<s/paso_-1)renderer.render=()=>{};try{paso(r)}finally{renderer.render=o}}}};
  if(new URLSearchParams(location.search).get('test')==='xr')renderer.setAnimationLoop(paso)}
else renderer.setAnimationLoop(paso);
