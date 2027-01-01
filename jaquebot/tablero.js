/* JAQUEBOT · tablero 3D (Three.js). Se empaqueta en tablero.min.js con herramientas/empaqueta.sh */
import{Scene,PerspectiveCamera,WebGLRenderer,Group,Mesh,Vector2,Vector3,Color,Raycaster,Plane,LatheGeometry,SphereGeometry,BoxGeometry,CylinderGeometry,ConeGeometry,TorusGeometry,ExtrudeGeometry,PlaneGeometry,CircleGeometry,RingGeometry,IcosahedronGeometry,Shape,MeshPhysicalMaterial,MeshStandardMaterial,MeshBasicMaterial,SpriteMaterial,Sprite,CanvasTexture,TextureLoader,SRGBColorSpace,AdditiveBlending,DoubleSide,DirectionalLight,HemisphereLight,PointLight,PMREMGenerator,PCFSoftShadowMap,NeutralToneMapping,InstancedMesh,Object3D,BufferGeometry,BufferAttribute,Points,ShaderMaterial,DynamicDrawUsage,MathUtils}from'three';
import{RoomEnvironment}from'three/addons/environments/RoomEnvironment.js';
import{GLTFLoader}from'three/addons/loaders/GLTFLoader.js';
import{mergeGeometries}from'three/addons/utils/BufferGeometryUtils.js';
const PI=Math.PI,az=(a,b)=>a+Math.random()*(b-a),lim=(v,a,b)=>Math.max(a,Math.min(b,v));
/* ---------- colecciones de piezas y tableros ---------- */
export const PIEZAS={
 real:{n:'Marfil y obsidiana',b:{c:0xfffaf0,r:.34,m:0,ojo:0x19e08a},k:{c:0x1c2126,r:.3,m:.35,ojo:0xff5a36},oro:0xe3aa3c},
 madera:{n:'Madera noble',b:{c:0xe0b578,r:.5,m:0,ojo:0x3fe08f},k:{c:0x5b2c17,r:.45,m:0,ojo:0xffb02e},oro:0xb98a45},
 oroplata:{n:'Oro y plata',b:{c:0xdfe6ea,r:.2,m:.95,ojo:0x38d6ff},k:{c:0xe0a130,r:.24,m:.95,ojo:0xff3d3d},oro:0x4a4f57},
 hielofuego:{n:'Hielo y fuego',b:{c:0x9fdcff,r:.14,m:.05,ojo:0xffffff,t:.16},k:{c:0x8f1d10,r:.3,m:.1,ojo:0xffc02e,t:.1},oro:0xe9eef2},
 caramelo:{n:'Caramelo',b:{c:0xffa9cf,r:.22,m:0,ojo:0xffffff},k:{c:0x6a4be0,r:.22,m:0,ojo:0xffe14d},oro:0xffe9a8},
 esmeralda:{n:'Cromo y esmeralda',b:{c:0xcfd9d8,r:.16,m:.9,ojo:0x19e08a},k:{c:0x0a6b46,r:.14,m:.35,ojo:0xffd23e},oro:0x22282c}};
export const TABLEROS={
 esmeralda:{n:'Esmeralda',a:'#b8a473',b:'#125239',v:'#082c1e',borde:0x14231d,luz:0x20e08a},
 marmol:{n:'Mármol negro',a:'#c9c5bd',b:'#3a3e45',v:'#202329',borde:0x15171b,luz:0xbcd0e0},
 nogal:{n:'Nogal',a:'#d1a873',b:'#6f3d20',v:'#5d3219',borde:0x341b0f,luz:0xffb35c},
 lava:{n:'Lava',a:'#d69c70',b:'#651d11',v:'#3c0f0a',borde:0x200b09,luz:0xff6a1f},
 hielo:{n:'Hielo',a:'#b9dbee',b:'#2f74a8',v:'#26618f',borde:0x143b5c,luz:0x7fd8ff},
 arena:{n:'Arena',a:'#dcc084',b:'#8f5a20',v:'#7c4f1c',borde:0x4a2e12,luz:0xffcf5c},
 mar:{n:'Fondo marino',a:'#98cfc0',b:'#0e5b70',v:'#0a4257',borde:0x07293a,luz:0x39e6dc},
 noche:{n:'Noche',a:'#a99bc9',b:'#3f2d70',v:'#2d1f57',borde:0x191030,luz:0xa46bff},
 chapa:{n:'Chapa',a:'#9fb0b5',b:'#2c444d',v:'#22363d',borde:0x141d21,luz:0x35f0a0}};

/* ---------- formas ---------- */
const torno=(pts,seg=36)=>new LatheGeometry(pts.map(p=>new Vector2(p[0],p[1])),seg);
const mov=(g,x,y,z,rx=0,ry=0,rz=0)=>{if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);g.translate(x,y,z);return g};
const junta=l=>{const q=l.map(g=>{const h=g.index?g.toNonIndexed():g;for(const k of Object.keys(h.attributes))if(k!=='position'&&k!=='normal')h.deleteAttribute(k);return h});return mergeGeometries(q,false)};
const base=(R,h)=>[[0,0],[R,0],[R,.055],[R*.96,.085],[R*.86,.1],[R*.84,.135],[R*.7,.17],[R*.52,.22],...h];
/* visera negra con dos ojos, mirando a +Z */
const visera=(r,y,al=.62)=>{const g=new SphereGeometry(r*1.045,28,14,PI/2-1.02,2.04,PI/2-al*.62,al*1.2);g.translate(0,y,0);return g};
const ojos=(r,y,s=.3,t=.2)=>[-1,1].map(k=>{const g=new SphereGeometry(r*t,12,10);g.scale(1,1.35,.45);g.translate(0,0,r*1.04);g.rotateY(k*s*1.25);g.translate(0,y,0);return g});
function formas(){const F={};
 {const R=.29,hy=.56,r=.165;F[1]={cuerpo:[torno(base(R,[[.1,.32],[.085,.4],[.12,.42],[.12,.44],[0,.45]])),mov(new SphereGeometry(r,28,20),0,hy,0)],oro:[mov(new TorusGeometry(R*.9,.018,8,36),0,.1,0,PI/2),mov(new TorusGeometry(.118,.02,8,30),0,.425,0,PI/2),mov(new CylinderGeometry(.01,.014,.09,8),0,hy+r+.03,0),mov(new SphereGeometry(.03,12,10),0,hy+r+.085,0)],negro:[visera(r,hy)],ojos:ojos(r,hy),alto:.82}}
 {const R=.33,t=.215;const al=[];for(let i=0;i<6;i++){const a=i/6*2*PI+PI/6;al.push(mov(new BoxGeometry(.115,.1,.075),Math.sin(a)*(t-.02),.79,Math.cos(a)*(t-.02),0,a))}
  F[4]={cuerpo:[torno(base(R,[[.185,.28],[.17,.5],[.19,.57],[.235,.62],[.235,.74],[.17,.74],[.17,.69],[0,.69]])),...al],oro:[mov(new TorusGeometry(R*.9,.019,8,40),0,.1,0,PI/2),mov(new TorusGeometry(.238,.019,8,40),0,.63,0,PI/2),mov(new TorusGeometry(.185,.016,8,40),0,.3,0,PI/2)],negro:[mov(new CylinderGeometry(.183,.177,.13,28,1,true,-.95,1.9),0,.46,0)],ojos:[-1,1].map(k=>{const g=new BoxGeometry(.055,.065,.03);g.translate(0,0,.187);g.rotateY(k*.34);g.translate(0,.46,0);return g}),alto:.85}}
 {const R=.33,s=new Shape();const P=[[-.17,.24],[-.215,.45],[-.2,.66],[-.12,.84],[-.05,.9],[-.01,1.02],[.045,.9],[.12,.83],[.27,.66],[.315,.57],[.28,.49],[.2,.49],[.1,.55],[.05,.51],[.09,.41],[.18,.24]];s.moveTo(...P[0]);for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];if([1,2,3,8,13,14].includes(i))s.quadraticCurveTo(a[0]+(b[0]-a[0])*.35+(i<4?-.02:0),a[1]+(b[1]-a[1])*.6,...b);else s.lineTo(...b)}s.closePath();
  const g=new ExtrudeGeometry(s,{depth:.15,bevelEnabled:true,bevelThickness:.05,bevelSize:.035,bevelSegments:4,curveSegments:8});g.translate(0,0,-.075);g.rotateY(-PI/2);
  const cr=[[-.215,.5,.5],[-.2,.62,.3],[-.155,.74,-.05],[-.09,.84,-.35]].map(([u,v,a])=>mov(new BoxGeometry(.05,.105,.07),0,v,u-.02,a));
  F[2]={cuerpo:[torno(base(R,[[.2,.25],[.18,.28],[0,.28]])),g],oro:[mov(new TorusGeometry(R*.9,.019,8,40),0,.1,0,PI/2),mov(new TorusGeometry(.19,.018,8,36),0,.265,0,PI/2),...cr,mov(new BoxGeometry(.27,.03,.035),0,.6,.2,-.7)],negro:[-1,1].map(k=>{const c=new CylinderGeometry(.068,.068,.02,20);c.rotateZ(PI/2);c.translate(k*.128,.735,.075);return c}),ojos:[-1,1].map(k=>{const c=new SphereGeometry(.04,12,10);c.scale(.5,1.1,1);c.translate(k*.139,.735,.082);return c}),alto:1.04}}
 {const R=.33,hy=.69,r=.155;F[3]={cuerpo:[torno(base(R,[[.115,.36],[.095,.5],[.15,.53],[.15,.55],[.1,.57],[0,.575]])),torno([[0,.55],[.1,.56],[.148,.62],[.155,.69],[.135,.79],[.085,.88],[.03,.945],[0,.955]])],oro:[mov(new TorusGeometry(R*.9,.019,8,40),0,.1,0,PI/2),mov(new TorusGeometry(.148,.02,8,32),0,.54,0,PI/2),mov(new SphereGeometry(.042,14,12),0,.975,0),mov(new TorusGeometry(.115,.014,8,30),0,.845,.0,PI/2-.55)],negro:[visera(r,hy,.55)],ojos:ojos(r,hy,.3,.19),alto:1.02}}
 {const R=.36,hy=.86,r=.165,co=[];for(let i=0;i<8;i++){const a=i/8*2*PI;co.push(mov(new ConeGeometry(.034,.13,10),Math.sin(a)*.158,1.06,Math.cos(a)*.158,Math.cos(a)*.22,0,-Math.sin(a)*.22),mov(new SphereGeometry(.022,10,8),Math.sin(a)*.174,1.13,Math.cos(a)*.174))}
  F[5]={cuerpo:[torno(base(R,[[.135,.34],[.1,.55],[.12,.62],[.19,.665],[.19,.69],[.12,.71],[0,.715]])),mov(new SphereGeometry(r,30,22),0,hy,0)],oro:[mov(new TorusGeometry(R*.9,.021,8,44),0,.1,0,PI/2),mov(new TorusGeometry(.19,.021,8,36),0,.678,0,PI/2),mov(new CylinderGeometry(.155,.135,.06,30,1,true),0,.995,0),mov(new TorusGeometry(.15,.016,8,30),0,.97,0,PI/2),...co,mov(new SphereGeometry(.05,14,12),0,1.06,0)],negro:[visera(r,hy)],ojos:ojos(r,hy),alto:1.18}}
 {const R=.37,hy=.9,r=.175;F[6]={cuerpo:[torno(base(R,[[.15,.34],[.115,.56],[.13,.64],[.205,.69],[.205,.72],[.13,.745],[0,.75]])),mov(new SphereGeometry(r,30,22),0,hy,0)],oro:[mov(new TorusGeometry(R*.9,.022,8,44),0,.1,0,PI/2),mov(new TorusGeometry(.205,.022,8,36),0,.705,0,PI/2),torno([[.135,1.02],[.165,1.03],[.185,1.12],[.15,1.125],[.1,1.16],[.04,1.18],[0,1.18]]),mov(new BoxGeometry(.045,.19,.04),0,1.27,0),mov(new BoxGeometry(.14,.045,.04),0,1.285,0)],negro:[visera(r,hy)],ojos:ojos(r,hy),alto:1.36}}
 for(const k in F)for(const n of['cuerpo','oro','negro','ojos'])F[k][n]=junta(F[k][n]);return F}

/* ---------- texturas dibujadas ---------- */
const lienzo=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t};
const texLuz=()=>lienzo(128,128,x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffffb0');g.addColorStop(.6,'#ffffff28');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,128,128)});
const texFuego=()=>lienzo(64,256,g=>{const r=g.createLinearGradient(0,0,0,256);r.addColorStop(0,'rgba(255,255,235,1)');r.addColorStop(.18,'rgba(255,230,90,1)');r.addColorStop(.5,'rgba(255,120,20,.85)');r.addColorStop(1,'rgba(255,40,0,0)');g.fillStyle=r;g.beginPath();g.moveTo(8,0);g.lineTo(56,0);g.quadraticCurveTo(52,140,32,256);g.quadraticCurveTo(12,140,8,0);g.fill()});
function texTablero(T,giro){return lienzo(1152,1152,(x,W)=>{const u=128,m=64;x.fillStyle='#'+new Color(T.borde).getHexString();x.fillRect(0,0,W,W);
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){const X=m+c*u,Y=m+r*u,cl=(r+c)%2===0;x.save();x.beginPath();x.rect(X,Y,u,u);x.clip();x.fillStyle=cl?T.a:T.b;x.fillRect(X,Y,u,u);
  x.lineWidth=1.6;for(let i=0;i<5;i++){x.strokeStyle=cl?'rgba(90,80,60,.10)':'rgba(255,255,255,.07)';x.beginPath();let a=X+Math.random()*u,b=Y-10;x.moveTo(a,b);while(b<Y+u+10){a+=(Math.random()-.5)*50;b+=22;x.lineTo(a,b)}x.stroke()}
  const g=x.createLinearGradient(X,Y,X+u,Y+u);g.addColorStop(0,'rgba(255,255,255,.16)');g.addColorStop(.5,'rgba(255,255,255,0)');g.addColorStop(1,cl?'rgba(0,0,0,.08)':T.v+'aa');x.fillStyle=g;x.fillRect(X,Y,u,u);x.restore()}
 x.strokeStyle='#e3aa3c';x.lineWidth=6;x.strokeRect(m-4,m-4,u*8+8,u*8+8);x.fillStyle='#f0cf86';x.font='800 34px Nunito,Arial';x.textAlign='center';x.textBaseline='middle';
 for(let i=0;i<8;i++){const l='abcdefgh'[i],n=8-i,p=m+i*u+u/2;for(const[t,X,Y,a]of[[l,p,W-30,0],[l,p,30,1],[n,30,p,0],[n,W-30,p,1]]){x.save();x.translate(X,Y);if(giro)x.rotate(PI);x.fillText(t,0,2);x.restore()}}})}

export function crea(lienzoEl,{alTocar,alSoltar,puedeArrastrar}){
 const R=new WebGLRenderer({canvas:lienzoEl,antialias:true,alpha:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=PCFSoftShadowMap;R.toneMapping=NeutralToneMapping;R.toneMappingExposure=1;
 const E=new Scene(),C=new PerspectiveCamera(34,1,.1,120);{const p=new PMREMGenerator(R);E.environment=p.fromScene(new RoomEnvironment(),.04).texture;E.environmentIntensity=.5;p.dispose()}
 E.add(new HemisphereLight(0xffffff,0x2c3a34,.35));const sol=new DirectionalLight(0xfff1dc,2.1);sol.position.set(-5,11,5);sol.castShadow=true;sol.shadow.mapSize.set(1024,1024);Object.assign(sol.shadow.camera,{left:-6.4,right:6.4,top:6.4,bottom:-6.4,near:2,far:26});sol.shadow.bias=-.0006;sol.shadow.normalBias=.03;E.add(sol);
 const contra=new DirectionalLight(0xffffff,1.1);contra.position.set(5,5,-8);E.add(contra);const flash=new PointLight(0xffffff,0,9,1.6);flash.position.y=1.5;E.add(flash);
 const LUZ=texLuz(),FUE=texFuego(),F=formas();
 let prop=1,W=1,H=1,piel='real',tema='esmeralda',plano=false,giro=false,rapido=false,quieto=false;
 const mesa=new Group();E.add(mesa);
 /* tablero */
 const cara=new Mesh(new PlaneGeometry(9,9).rotateX(-PI/2),new MeshPhysicalMaterial({roughness:.34,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:.55}));cara.receiveShadow=true;mesa.add(cara);
 const mCanto=new MeshPhysicalMaterial({roughness:.4,metalness:.3}),mOroT=new MeshStandardMaterial({color:0xe3aa3c,metalness:1,roughness:.28});
 const canto=new Mesh(new BoxGeometry(9.02,.5,9.02),mCanto);canto.position.y=-.262;mesa.add(canto);
 const filo=new Group();for(const[w,d,x,z]of[[9.16,.09,0,4.53],[9.16,.09,0,-4.53],[.09,9.16,4.53,0],[.09,9.16,-4.53,0]])for(const y of[-.02,-.5]){const f=new Mesh(new BoxGeometry(w,.09,d),mOroT);f.position.set(x,y,z);filo.add(f)}for(const x of[-4.5,4.5])for(const z of[-4.5,4.5]){const f=new Mesh(new CylinderGeometry(.16,.19,.62,8),mOroT);f.position.set(x,-.26,z);filo.add(f)}mesa.add(filo);
 const halo=new Mesh(new PlaneGeometry(19,19).rotateX(-PI/2),new MeshBasicMaterial({map:LUZ,transparent:true,blending:AdditiveBlending,depthWrite:false,opacity:.5}));halo.position.y=-.9;mesa.add(halo);
 /* materiales de las piezas */
 const mt={};function materiales(s){const P=PIEZAS[s];return[P.b,P.k].map(q=>({cuerpo:new MeshPhysicalMaterial({color:q.c,roughness:q.r,metalness:q.m,clearcoat:.6,clearcoatRoughness:.2,emissive:q.c,emissiveIntensity:q.t||0}),oro:new MeshStandardMaterial({color:P.oro,metalness:1,roughness:.25}),negro:new MeshPhysicalMaterial({color:0x07090b,roughness:.08,metalness:.2,clearcoat:1}),ojos:new MeshBasicMaterial({color:q.ojo,toneMapped:false}),c:q.c,ojo:q.ojo}))}
 const mats=s=>mt[s]||(mt[s]=materiales(s));
 const gPl=new PlaneGeometry(.96,.96).rotateX(-PI/2),icoT={};
 /* dibujos planos de cada pieza, sacados del propio modelo 3D */
 const icos={};function iconos(s){if(icos[s])return icos[s];const r=new WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(160,160);r.toneMapping=NeutralToneMapping;r.toneMappingExposure=1.25;const e=new Scene(),pm=new PMREMGenerator(r);e.environment=pm.fromScene(new RoomEnvironment(),.04).texture;e.environmentIntensity=.8;const l=new DirectionalLight(0xffffff,2.6);l.position.set(-3,5,6);e.add(l);const c=new PerspectiveCamera(16,1,.1,20),o={},M=materiales(s);
  for(const q of[0,1])for(let k=1;k<7;k++){const g=new Group();for(const n of['cuerpo','oro','negro','ojos'])g.add(new Mesh(F[k][n],M[q][n]));g.rotation.y=k===2?-1.15:.18;e.add(g);const a=F[k].alto;c.position.set(0,a*.5+.55,5);c.lookAt(0,a*.47,0);c.fov=MathUtils.radToDeg(2*Math.atan((Math.max(a,.86)*.53)/5));c.updateProjectionMatrix();r.render(e,c);o[k|q*8]=r.domElement.toDataURL();e.remove(g)}
  pm.dispose();r.dispose();r.forceContextLoss();return icos[s]=o}
 const sitio=s=>new Vector3((s&7)-3.5,0,3.5-(s>>4));
 const P=new Map();let rocas=[],estrellas=new Map();
 function pieza(c){const k=c&7,q=c>>3,g=new Group(),t=new Group(),M=mats(piel)[q];for(const n of['cuerpo','oro','negro','ojos']){const m=new Mesh(F[k][n],M[n]);m.castShadow=n==='cuerpo'||n==='oro';m.receiveShadow=n==='cuerpo';t.add(m);if(n==='ojos')g.userData.oj=m}
  t.rotation.y=(q?0:PI)+(k===2?(q?-.62:.62):0);t.scale.set(1.1,1.2,1.1);g.add(t);const pl=new Mesh(gPl,new MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));pl.position.y=.02;pl.visible=false;g.add(pl);Object.assign(g.userData,{c,k,q,t,pl,base:t.rotation.y,par:az(0,5)});viste(g);mesa.add(g);return g}
 function viste(g){const u=g.userData;u.t.visible=!plano;u.pl.visible=plano;if(plano){const id=piel+u.c;if(!icoT[id])icoT[id]=(()=>{const t=new TextureLoader().load(iconos(piel)[u.c]);t.colorSpace=SRGBColorSpace;return t})();u.pl.material.map=icoT[id];u.pl.rotation.y=giro?PI:0}}
 const quita=s=>{const g=P.get(s);if(g){mesa.remove(g);g.userData.pl.material.dispose();P.delete(s)}};
 const gRoca=new IcosahedronGeometry(.4,1),mRoca=new MeshStandardMaterial({color:0x7d858a,roughness:.95,flatShading:true});{const a=gRoca.attributes.position;const h={};for(let i=0;i<a.count;i++){const k=[a.getX(i),a.getY(i),a.getZ(i)].map(v=>v.toFixed(2)).join();h[k]=h[k]||az(.8,1.1);a.setXYZ(i,a.getX(i)*h[k],a.getY(i)*h[k]*.8,a.getZ(i)*h[k])}gRoca.computeVertexNormals()}
 const gEst=(()=>{const s=new Shape();for(let i=0;i<10;i++){const a=i*PI/5+PI/2,r=i%2?.15:.32;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}s.closePath();const g=new ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelThickness:.045,bevelSize:.04,bevelSegments:3});g.translate(0,0,-.03);return g})(),mEst=new MeshStandardMaterial({color:0xffc62e,metalness:.55,roughness:.25,emissive:0xff9d00,emissiveIntensity:.35});
 function pon(b,extra={}){for(const s of[...P.keys()])quita(s);for(const r of rocas)mesa.remove(r);rocas=[];for(const e of estrellas.values())mesa.remove(e);estrellas.clear();
  for(let s=0;s<128;s++){if(s&136||!b[s])continue;if(b[s]===15){const r=new Mesh(gRoca,mRoca);r.castShadow=r.receiveShadow=true;r.position.copy(sitio(s)).setY(.27);r.rotation.y=s*1.7;mesa.add(r);rocas.push(r);continue}const g=pieza(b[s]);g.position.copy(sitio(s));P.set(s,g)}
  for(const s of extra.estrellas||[]){const e=new Mesh(gEst,mEst);e.castShadow=true;e.position.copy(sitio(s)).setY(.5);mesa.add(e);estrellas.set(s,e)}marca({});
  if(extra.entra&&!quieto){let i=0;for(const[s,g]of P){const d=quieto?0:i++*16+(g.userData.q?120:0),z=g.position.y;g.position.y=7;g.visible=false;setTimeout(()=>{g.visible=true;anima(420,t=>{g.position.y=z+7*(1-t)},rebota)},d)}}activo(900)}
 /* ---------- marcas en las casillas ---------- */
 const marcas=new Group();mesa.add(marcas);const gCas=new PlaneGeometry(.98,.98).rotateX(-PI/2),gPto=new CircleGeometry(.15,28).rotateX(-PI/2),gAro=new RingGeometry(.37,.465,40).rotateX(-PI/2);
 const mk=(c,o,a)=>new MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,toneMapped:false,...a});const MK={ult:mk(0xffd447,.42),sel:mk(0x35f0a0,.6),pto:mk(0x0f9d63,.85),aro:mk(0xff4b2e,.9),jaq:mk(0xff2413,.75),pis:mk(0x3fb4ff,.75),mal:mk(0xff2413,.5),meta:mk(0xffc62e,.5)};
 let puls=[];function marca({ult=[],sel=-1,pts=[],aros=[],jaque=-1,pista=[],mal=[],meta=[]}){marcas.clear();puls=[];const pon=(s,g,m,y)=>{const x=new Mesh(g,m);x.position.copy(sitio(s)).setY(y);x.renderOrder=1;marcas.add(x);return x};
  for(const s of mal)pon(s,gCas,MK.mal,.006);for(const s of meta)pon(s,gCas,MK.meta,.007);for(const s of ult)pon(s,gCas,MK.ult,.008);if(jaque>=0)puls.push(pon(jaque,gCas,MK.jaq,.01));if(sel>=0)pon(sel,gCas,MK.sel,.011);for(const s of pista)puls.push(pon(s,gCas,MK.pis,.012));for(const s of pts)pon(s,gPto,MK.pto,.014);for(const s of aros)puls.push(pon(s,gAro,MK.aro,.015));activo(200)}
 /* ---------- animación ---------- */
 const anims=new Set(),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,sale=t=>1-Math.pow(1-t,3),entra=t=>t*t*t,lin=t=>t,rebota=t=>{const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375};
 const anima=(ms,f,e=ease)=>new Promise(ok=>{anims.add({t:0,ms:Math.max(1,ms),f,e,ok});activo(ms+100)});
 const espera=ms=>anima(ms,()=>{},lin);
 /* partículas de luz */
 const NP=700,pp=new Float32Array(NP*3),pc=new Float32Array(NP*3),ps=new Float32Array(NP),pv=Array.from({length:NP},()=>({v:0,m:1,x:0,y:0,z:0,g:0,s:0,r:0,gr:0,gb:0,fr:0})),gP=new BufferGeometry();gP.setAttribute('position',new BufferAttribute(pp,3).setUsage(DynamicDrawUsage));gP.setAttribute('color',new BufferAttribute(pc,3).setUsage(DynamicDrawUsage));gP.setAttribute('tam',new BufferAttribute(ps,1).setUsage(DynamicDrawUsage));
 const mP=new ShaderMaterial({uniforms:{map:{value:LUZ},k:{value:500}},vertexShader:'attribute float tam;attribute vec3 color;varying vec3 c;uniform float k;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=tam*k/-p.z;}',fragmentShader:'uniform sampler2D map;varying vec3 c;void main(){gl_FragColor=vec4(c,1.)*texture2D(map,gl_PointCoord).a;}',transparent:true,blending:AdditiveBlending,depthWrite:false});
 const pts=new Points(gP,mP);pts.frustumCulled=false;pts.renderOrder=5;E.add(pts);let ip=0;const col=new Color();
 function chispa(x,y,z,vx,vy,vz,c,s,v,g=-4,fr=1.5){const p=pv[ip],i=ip*3;ip=(ip+1)%NP;pp[i]=x;pp[i+1]=y;pp[i+2]=z;col.set(c);Object.assign(p,{v,m:v,x:vx,y:vy,z:vz,g,s,r:col.r,gr:col.g,gb:col.b,fr})}
 const estalla=(q,c,n=36,f=3.4,s=.28)=>{n=rapido?n>>1:n;for(let i=0;i<n;i++){const a=az(0,2*PI),b=az(-.2,1),v=az(.4,1)*f;chispa(q.x,q.y+.35,q.z,Math.cos(a)*v*Math.sqrt(1-b*b*.8),b*v+.8,Math.sin(a)*v*Math.sqrt(1-b*b*.8),i%3?c:0xfff2c0,az(.4,1)*s,az(.35,.85),-7)}};
 /* trozos de la pieza rota */
 const NT=70,tro=new InstancedMesh(new IcosahedronGeometry(.075,0),new MeshStandardMaterial({roughness:.4,metalness:.2,flatShading:true}),NT),td=Array.from({length:NT},()=>({v:0,p:new Vector3,d:new Vector3,r:new Vector3,s:1})),ob=new Object3D();tro.castShadow=true;tro.frustumCulled=false;for(let i=0;i<NT;i++){ob.scale.setScalar(0);ob.updateMatrix();tro.setMatrixAt(i,ob.matrix);tro.setColorAt(i,col.set(0xffffff))}E.add(tro);let it=0;
 function rompe(q,c,oro,alto,dir){for(let i=0;i<(rapido?12:24);i++){const t=td[it];t.v=az(.9,1.6);t.m=t.v;t.p.set(q.x+az(-.15,.15),az(.1,alto),q.z+az(-.15,.15));t.d.set(az(-1.6,1.6)+dir.x*2.6,az(1.4,4.4),az(-1.6,1.6)+dir.z*2.6);t.r.set(az(-9,9),az(-9,9),az(-9,9));t.s=az(.6,1.7);tro.setColorAt(it,col.set(i%5?c:oro));it=(it+1)%NT}tro.instanceColor.needsUpdate=true}
 const suelta=(o,ms,f,e=sale)=>{mesa.add(o);return anima(ms,f,e).then(()=>{mesa.remove(o);o.material.dispose()})};
 const aditivo=(c,o=1,a={})=>new MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:AdditiveBlending,depthWrite:false,side:DoubleSide,toneMapped:false,...a});
 function onda(q,c,r=1.6,ms=480){const m=new Mesh(new RingGeometry(.8,1,48).rotateX(-PI/2),aditivo(c,.9));m.position.set(q.x,.05,q.z);suelta(m,ms,t=>{m.scale.setScalar(.1+r*t);m.material.opacity=.9*(1-t)})}
 function destello(q,c,f=14,ms=260){flash.color.set(c);flash.position.set(q.x,1.1,q.z);anima(ms,t=>{flash.intensity=f*(1-t)},lin)}
 function rayo(a,b,c,g=.09,ms=300){const d=b.clone().sub(a),l=d.length();for(const[w,o,k]of[[g,1,0xffffff],[g*3,.5,c]]){const m=new Mesh(new CylinderGeometry(w,w,l,10,1,true),aditivo(k,o));m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new Vector3(0,1,0),d.clone().normalize());suelta(m,ms,t=>{m.scale.set(1-t,1,1-t);m.material.opacity=o*(1-t*t)})}for(let i=0;i<14;i++){const p=a.clone().addScaledVector(d,Math.random());chispa(p.x,p.y,p.z,az(-.6,.6),az(-.2,1),az(-.6,.6),c,.16,az(.2,.5),-1)}}
 function zigzag(a,b,c,ms=300){let p=a.clone();const N=7;for(let i=1;i<=N;i++){const q=a.clone().lerp(b,i/N);if(i<N)q.add(new Vector3(az(-.28,.28),az(-.2,.28),az(-.28,.28)));rayo(p,q,c,.035,ms);p=q}}
 let temb=0;const tiembla=f=>{if(!quieto&&!rapido)temb=Math.max(temb,f)};
 const aire=p=>p.clone().setY(.55);
 /* mover una pieza. o: {de,a,come:casilla o -1,corona,enroque:[de,a]} */
 async function mueve(o,son=()=>{}){const g=P.get(o.de);if(!g)return;P.delete(o.de);const u=g.userData,A=sitio(o.de),B=sitio(o.a),d=B.clone().sub(A),L=d.length(),dir=d.clone().normalize(),v=o.come>=0?P.get(o.come):null,rp=rapido?.5:1,M=mats(piel)[u.q];
  const enr=o.enroque&&P.get(o.enroque[0]);if(enr){P.delete(o.enroque[0]);P.set(o.enroque[1],enr)}if(v)P.delete(o.come);P.set(o.a,g);
  const arco=async(h,ms,e=ease)=>{await anima(ms*rp,t=>{g.position.lerpVectors(g.userData.ini||A,B,t);g.position.y=plano?Math.sin(t*PI)*.3:Math.sin(t*PI)*h},e);g.position.copy(B)};
  const pf=()=>{const c=P.get(o.a)===g;return c};
  if(o.soltada){g.userData.ini=null;await anima(90,t=>{g.position.lerpVectors(o.soltada,B,t);g.position.y=o.soltada.y*(1-t)},sale);if(v)golpe()}
  else if(!v){const sal=u.k===2;son(sal?'salta':'desliza',u.k);if(sal){await arco(1.5,430);onda(B,M.ojo,.9,300);son('posa',u.k)}else{u.t.rotation.x=0;const ms=230+L*36;if(!plano)anima(ms*rp,t=>{const k=Math.sin(t*PI)*.16;u.t.rotation.set(dir.z*k,u.base,-dir.x*k)},lin);await arco(.14,ms);son('posa',u.k)}}
  else{const V=v.position.clone(),vk=v.userData;
   if(plano||rapido){await arco(.3,260);golpe()}
   else if(u.k===2){son('salta',2);await arco(2.7,520,t=>t*t*(3-2*t));golpe(1.5)}
   else if(u.k===1){son('carga',1);await anima(150,t=>{g.position.copy(A).addScaledVector(dir,-.22*t);u.t.rotation.set(-dir.z*.25*t,u.base,dir.x*.25*t)});await anima(150,t=>{g.position.copy(A).addScaledVector(dir,-.22+(L+.22)*t)},entra);golpe()}
   else if(u.k===6){son('carga',6);await anima(260,t=>{g.position.copy(A).setY(1.1*t)},sale);await anima(210,t=>{g.position.lerpVectors(A,B,t);g.position.y=1.1*(1-t*t)},entra);golpe(1.4)}
   else{const ar=aire(A).addScaledVector(dir,.25),bo=aire(V);son('carga',u.k);await anima(190,t=>{u.t.scale.set(1.1+.14*t,1.2-.12*t,1.1+.14*t);if(Math.random()<.7)chispa(ar.x+az(-.5,.5),ar.y+az(-.4,.5),ar.z+az(-.5,.5),0,0,0,M.ojo,.2,.25,0)});u.t.scale.set(1.1,1.2,1.1);
    if(u.k===4){son('rayo',4);rayo(ar,bo,M.ojo,.1,360)}else if(u.k===3){son('rayo',3);rayo(ar,bo,M.ojo,.05,330);await espera(70);rayo(ar,bo,M.ojo,.05,300)}else{son('rayo',5);for(let i=0;i<3;i++){zigzag(ar.clone().add(new Vector3(0,.35,0)),bo,M.ojo,280);if(i<2)await espera(60)}}
    await espera(50);golpe(1.2);await anima(60,()=>{});await arco(.12,190+L*32);son('posa',u.k)}
   function golpe(f=1){}
   }
  function golpe(f=1){if(!v||!v.parent)return;const V=v.position,vk=v.userData,Mv=mats(piel)[vk.q];son('rompe',vk.k);if(!plano)rompe(V,Mv.c,PIEZAS[piel].oro,F[vk.k].alto,dir);estalla(V,Mv.ojo,plano?18:34*f,3.2*f);onda(V,Mv.ojo,1.5*f);destello(V,Mv.ojo,16*f);tiembla(.06*f*(vk.k===5?2:vk.k===1?.7:1.2));mesa.remove(v);vk.pl.material.dispose()}
  if(v&&v.parent)golpe();
  g.position.copy(B);u.t.rotation.set(0,u.base,0);
  if(enr){son('salta',2);const a=sitio(o.enroque[0]),b=sitio(o.enroque[1]);await anima(360*rp,t=>{enr.position.lerpVectors(a,b,t);enr.position.y=plano?0:Math.sin(t*PI)*1.1});enr.position.copy(b);son('posa',4)}
  if(o.corona&&pf()){son('corona');estalla(B,0xffd23e,60,4);onda(B,0xffd23e,2.2,700);destello(B,0xffd23e,20,500);mesa.remove(g);const n=pieza(o.corona|u.q*8);n.position.copy(B);P.set(o.a,n);await anima(520*rp,t=>{n.scale.setScalar(.2+.8*t);n.userData.t.rotation.y=n.userData.base+(1-t)*PI*3},sale)}
  const es=estrellas.get(o.a);if(es){estrellas.delete(o.a);son('estrella');estalla(B,0xffc62e,30,3);anima(420,t=>{es.position.y=.5+t*1.6;es.scale.setScalar(1-t*.9);es.rotation.y+=.5},sale).then(()=>mesa.remove(es))}}
 /* seleccionar: la pieza se gira y te mira */
 let sel=null;function elige(s){if(sel&&sel.parent){const g=sel,u=g.userData,y=u.t.rotation.y,h=g.position.y;if(!arr)anima(160,t=>{if(sel!==g){u.t.rotation.y=y+(u.base-y)*t;g.position.y=h*(1-t)}})}sel=s>=0?P.get(s)||null:null;if(sel&&!plano){const g=sel,u=g.userData,b=u.base+(u.q===(giro?1:0)?(u.k===2?PI*.55:PI*.86):0),y=u.t.rotation.y;anima(230,t=>{if(sel===g){u.t.rotation.y=y+(b-y)*t;g.position.y=.14*t}},sale)}}
 const niega=s=>{const g=P.get(s);if(g)anima(260,t=>{g.position.x=sitio(s).x+Math.sin(t*PI*5)*.07*(1-t)},lin)};
 /* el rey cae y la cámara da una vuelta */
 async function mate(s,son){const g=P.get(s);if(!g)return;const q=sitio(s);const c0={...cam};son('mate');if(!plano&&!quieto&&!rapido){cine={s:q,k:0};anima(700,t=>{if(cine)cine.k=t})}
  await espera(rapido?100:650);tiembla(.12);onda(q,0xffd23e,3.4,900);estalla(q,0xffd23e,90,5,.34);destello(q,0xffd23e,26,900);if(!plano){const d=g.userData.q?1:-1;await anima(900,t=>{g.rotation.x=d*t*PI/2*.97;g.position.y=.3*Math.sin(t*PI)+.2*t},rebota)}else g.scale.setScalar(.7);await espera(rapido?100:900);if(cine){await anima(500,t=>{if(cine)cine.k=1-t});cine=null}}
 const festeja=q=>{let i=0;for(const g of P.values())if(g.userData.q===q&&!plano){const z=i++*55;setTimeout(()=>{let n=0;const s=()=>anima(300,t=>{g.position.y=Math.sin(t*PI)*.55;g.userData.t.rotation.y=g.userData.base+t*PI*2}).then(()=>{g.position.y=0;g.userData.t.rotation.y=g.userData.base;if(++n<3&&g.parent)s()});s()},z)}};
 /* ---------- Lucas en 3D y rival de cartel ---------- */
 let lucas=null,lucasOK=false,riv=null;const fue=[];function ponLucas(ver){if(ver&&!lucas){lucas=new Group();E.add(lucas);new GLTFLoader().load('img/lucas.glb',g=>{const m=g.scene;m.traverse(o=>{if(o.isMesh){o.material.metalness=.35;o.material.roughness=.45;o.castShadow=true}});m.scale.setScalar(2.9);m.position.y=1.45;lucas.add(m);lucasOK=true;
   for(const[x,z]of[[-.139,.002],[.134,.001],[-.002,.097],[-.001,-.096]])for(const[w,c,o]of[[.38,0xff7a1a,.85],[.2,0xfff0a0,1]]){const s=new Sprite(new SpriteMaterial({map:FUE,color:c,blending:AdditiveBlending,depthWrite:false,opacity:o}));s.center.set(.5,1);s.position.set(x*2.9,.04,z*2.9);s.userData={w,f:az(0,9)};lucas.add(s);fue.push(s)}activo(500)},undefined,()=>{})}if(lucas)lucas.visible=!!ver;colocaLucas()}
 const colocaLucas=()=>{if(lucas)lucas.userData.p=new Vector3(0,1.5,.2)};
 const carga=new TextureLoader();let rivId=0,cartel=true;function rival(url){const n=++rivId;if(riv){E.remove(riv);riv=null}if(!url)return;carga.load(url,t=>{if(n!==rivId)return;t.colorSpace=SRGBColorSpace;const h=3.5,w=h*t.image.width/t.image.height;riv=new Mesh(new PlaneGeometry(w,h),new MeshBasicMaterial({map:t,transparent:true,toneMapped:false,alphaTest:.02}));riv.userData={h,g:0};E.add(riv);anima(600,x=>{if(riv)riv.userData.e=x},sale)})}
 function gesto(t){if(!riv)return;const r=riv;if(t==='golpe')anima(520,x=>{r.userData.g=Math.sin(x*PI*6)*(1-x)*.35;r.material.color.setRGB(1,x,x)},lin);else if(t==='rie')anima(900,x=>{r.userData.s=Math.abs(Math.sin(x*PI*5))*(1-x)*.35},lin);else if(t==='cae')anima(1100,x=>{r.userData.c=x},entra)}
 /* ---------- ambiente del mundo ---------- */
 const NA=90,ap=new Float32Array(NA*3),ac=new Float32Array(NA*3),as=new Float32Array(NA),ad=[],gA=new BufferGeometry();gA.setAttribute('position',new BufferAttribute(ap,3).setUsage(DynamicDrawUsage));gA.setAttribute('color',new BufferAttribute(ac,3));gA.setAttribute('tam',new BufferAttribute(as,1));const mA=mP.clone();mA.uniforms.map.value=LUZ;const amb=new Points(gA,mA);amb.frustumCulled=false;E.add(amb);amb.visible=false;
 const AMB={hojas:[[0xbfff6a,0x35f0a0],-.35,.5,.16],brasas:[[0xff7a1a,0xffc02e],.9,.5,.16],nieve:[[0xffffff,0xbfe8ff],-.8,.35,.15],arena:[[0xffdf8a,0xe0a850],.05,2.2,.1],burbujas:[[0x8ffcff,0xffffff],.7,.15,.2],niebla:[[0xa46bff,0x5d6bff],.15,.4,.34],datos:[[0x35f0a0,0x9dffd6],-1.5,0,.13],estrellas:[[0xffffff,0xc9a6ff],0,.05,.12]};let ab=null;
 function ambiente(n){ab=AMB[n]||null;amb.visible=!!ab;if(!ab)return;for(let i=0;i<NA;i++){ap[i*3]=az(-9,9);ap[i*3+1]=az(-2,8);ap[i*3+2]=az(-9,6);col.set(ab[0][i%ab[0].length]);const k=az(.35,1);ac[i*3]=col.r*k;ac[i*3+1]=col.g*k;ac[i*3+2]=col.b*k;as[i]=ab[3]*az(.5,1.3);ad[i]=az(0,6)}gA.attributes.color.needsUpdate=gA.attributes.tam.needsUpdate=true}
 /* ---------- cámara ---------- */
 const cam={a:0,e:1.02,z:1,a1:0,e1:1.02,z1:1};let hueco={x:0,y:0,w:1,h:1},cine=null,demo=false;
 const esq=[];for(const x of[-4.6,4.6])for(const z of[-4.6,4.6])for(const y of[-.5,0])esq.push(new Vector3(x,y,z));for(const x of[-3.6,3.6])for(const z of[-3.6,3.6])esq.push(new Vector3(x,1.1,z));
 const tmp=new Vector3();let huella='',dist=14,dx=0,dy=0;
 function encuadra(){const a=cam.a,e=lim(cam.e,.25,PI/2-.0005),dv=new Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));const k=[a,e,cam.z,hueco.x,hueco.y,hueco.w,hueco.h,W,H].map(v=>v.toFixed(4)).join();
  C.up.set(0,1,0);if(e>PI/2-.02)C.up.set(-Math.sin(a),0,-Math.cos(a));
  if(k!==huella){huella=k;C.clearViewOffset();C.aspect=W/H;let b;const mide=D=>{C.position.copy(dv).multiplyScalar(D);C.lookAt(0,0,0);C.updateMatrixWorld();C.updateProjectionMatrix();let x0=9,x1=-9,y0=9,y1=-9;for(const q of esq){if(plano&&q.y>0)continue;tmp.copy(q).project(C);x0=Math.min(x0,tmp.x);x1=Math.max(x1,tmp.x);y0=Math.min(y0,tmp.y);y1=Math.max(y1,tmp.y)}return{w:(x1-x0)/2*W,h:(y1-y0)/2*H,cx:((x0+x1)/2+1)/2*W,cy:(1-(y0+y1)/2)/2*H}};let lo=7,hi=90;for(let i=0;i<18;i++){const m=(lo+hi)/2;b=mide(m);if(b.w>hueco.w||b.h>hueco.h)lo=m;else hi=m}dist=hi/cam.z;b=mide(hi);dx=b.cx-(hueco.x+hueco.w/2);dy=b.cy-(hueco.y+hueco.h/2)}
  C.position.copy(dv).multiplyScalar(dist);C.lookAt(0,0,0);
  if(cine){const t=reloj*.0009,q=cine.s,c=new Vector3(q.x+Math.sin(t)*4.2,2.5,q.z+Math.cos(t)*4.2),kk=ease(cine.k);C.position.lerp(c,kk);tmp.set(0,0,0).lerp(new Vector3(q.x,.5,q.z),kk);C.lookAt(tmp);C.setViewOffset(W,H,dx*(1-kk),dy*(1-kk),W,H)}else C.setViewOffset(W,H,dx,dy,W,H);
  if(temb>.001){C.position.x+=az(-1,1)*temb;C.position.y+=az(-1,1)*temb;temb*=.86}C.updateMatrixWorld()}
 /* ---------- bucle ---------- */
 let reloj=0,ant=0,hasta=0,visible=true,lento=0,cal=2,ultPinta=0;const activo=ms=>{hasta=Math.max(hasta,performance.now()+ms)};
 function cuadro(t){requestAnimationFrame(cuadro);if(!visible||document.hidden){ant=t;return}const act=t<hasta||anims.size;if(!act&&t-ultPinta<31)return;const dt=Math.min((t-ant)/1000,.05);if(act&&t-ant<200){lento=lento*.96+(t-ant)*.04;if(lento>30&&cal>0&&t>6000){cal--;lento=16;calidad()}}ant=t;ultPinta=t;reloj=t;
  for(const a of[...anims]){a.t+=dt*1000;const k=Math.min(1,a.t/a.ms);a.f(a.e(k));if(k>=1){anims.delete(a);a.ok()}}
  const s=1-Math.pow(.001,dt);if(demo)cam.a1+=dt*.09;cam.a+=(cam.a1-cam.a)*s*1.3;cam.e+=(cam.e1-cam.e)*s*1.3;cam.z+=(cam.z1-cam.z)*s;if(Math.abs(cam.a1-cam.a)<1e-4)cam.a=cam.a1;if(Math.abs(cam.e1-cam.e)<1e-4)cam.e=cam.e1;if(Math.abs(cam.z1-cam.z)<1e-4)cam.z=cam.z1;
  let vivos=false;for(let i=0;i<NP;i++){const p=pv[i];if(p.v<=0){if(ps[i]){ps[i]=0}continue}vivos=true;p.v-=dt;const k=Math.max(0,p.v/p.m);p.y+=p.g*dt;const f=1-p.fr*dt;p.x*=f;p.z*=f;const j=i*3;pp[j]+=p.x*dt;pp[j+1]+=p.y*dt;pp[j+2]+=p.z*dt;if(pp[j+1]<.04&&p.g<0&&Math.abs(pp[j])<4.6){pp[j+1]=.04;p.y*=-.4}ps[i]=p.s*(.3+.7*k);pc[j]=p.r*k;pc[j+1]=p.gr*k;pc[j+2]=p.gb*k}if(vivos)activo(60);for(const n of['position','color','tam'])gP.attributes[n].needsUpdate=true;
  let tv=false;for(let i=0;i<NT;i++){const q=td[i];if(q.v<=0)continue;tv=true;q.v-=dt;q.d.y-=13*dt;q.p.addScaledVector(q.d,dt);if(q.p.y<.06&&Math.abs(q.p.x)<4.5&&Math.abs(q.p.z)<4.5){q.p.y=.06;q.d.y*=-.38;q.d.x*=.7;q.d.z*=.7}ob.position.copy(q.p);ob.rotation.set(q.r.x*q.v,q.r.y*q.v,q.r.z*q.v);ob.scale.setScalar(q.v<=0?0:q.s*Math.min(1,q.v/.35));ob.updateMatrix();tro.setMatrixAt(i,ob.matrix)}if(tv){tro.instanceMatrix.needsUpdate=true;activo(60)}
  for(const[q,e]of estrellas){e.rotation.y=t*.0022+q;e.position.y=.5+Math.sin(t*.003+q)*.07}for(const m of puls)m.scale.setScalar(.93+.07*Math.sin(t*.008));
  for(const g of P.values()){const u=g.userData;if(t*.001>u.par){const k=(t*.001-u.par)/.16;u.oj.scale.y=1;if(k<1){const a=F[u.k].alto;u.oj.scale.y=Math.abs(1-2*k)*.9+.1;u.oj.position.y=(1-u.oj.scale.y)*(u.k===4?.46:u.k===2?.735:u.k===1?.56:u.k===3?.69:u.k===5?.86:.9)}else{u.oj.position.y=0;u.par=t*.001+az(2,8)}}}
  if(ab&&amb.visible){for(let i=0;i<NA;i++){const j=i*3;ap[j]+=(ab[2]*.5+Math.sin(t*.0008+ad[i])*.3*Math.min(1,ab[2]+.3))*dt;ap[j+1]+=ab[1]*dt*(.6+ad[i]/10);if(ap[j+1]<-2.5)ap[j+1]=8;if(ap[j+1]>8)ap[j+1]=-2.4;if(ap[j]>9.5)ap[j]=-9.5}gA.attributes.position.needsUpdate=true}
  mesa.position.y=quieto||arr?mesa.position.y*.9:Math.sin(t*.0009)*.05;halo.material.opacity=.42+.1*Math.sin(t*.0013);
  encuadra();
  if(lucas&&lucas.visible&&lucasOK){const p=lucas.userData.p;lucas.position.set(p.x+Math.sin(t*.0007)*.5,p.y+Math.sin(t*.0017)*.18,p.z+Math.cos(t*.0009)*.3);lucas.rotation.y=Math.atan2(C.position.x-lucas.position.x,C.position.z-lucas.position.z)+Math.sin(t*.0006)*.35;lucas.rotation.z=Math.sin(t*.0011)*.05;for(const s of fue){const b=.8+.25*Math.sin(t/37+s.userData.f)+.15*Math.sin(t/13+s.userData.f*2);s.scale.set(s.userData.w,1.25*b,1)}}
  if(riv){const u=riv.userData,z=Math.cos(cam.a)>=0?-1:1;riv.visible=!plano&&cartel;riv.position.set(Math.sin(cam.a)*-6.1+(u.g||0),u.h/2-.25+Math.sin(t*.0014)*.14+(u.s||0)-(u.c||0)*6+(1-(u.e??1))*3,Math.cos(cam.a)*-6.1);riv.quaternion.copy(C.quaternion);if(u.c)riv.rotateZ(u.c*1.4);riv.material.opacity=u.e??1}
  R.render(E,C)}
 function calidad(){prop=[1,1.4,2][cal];R.setPixelRatio(Math.min(devicePixelRatio||1,prop));if(cal===0){R.shadowMap.enabled=false;sol.castShadow=false}mide()}
 function mide(){W=lienzoEl.clientWidth||innerWidth;H=lienzoEl.clientHeight||innerHeight;R.setSize(W,H,false);const k=H*R.getPixelRatio()/(2*Math.tan(C.fov*PI/360));mP.uniforms.k.value=k;mA.uniforms.k.value=k;huella='';activo(200)}
 addEventListener('resize',mide);
 /* ---------- dedos y ratón ---------- */
 const ray=new Raycaster(),suelo=new Plane(new Vector3(0,1,0),0),v2=new Vector2();let arr=null,ori=null;const dedos=new Map();let pz=0;
 const punto=(e,y=0)=>{const r=lienzoEl.getBoundingClientRect();v2.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(v2,C);suelo.constant=-y-mesa.position.y;const p=new Vector3();return ray.ray.intersectPlane(suelo,p)};
 const casDe=p=>{if(!p)return-1;const x=Math.floor(p.x+4),z=Math.floor(4-p.z);return x<0||x>7||z<0||z>7?-1:z*16+x};
 function bajo(e){const s=casDe(punto(e));let pz=-1;if(!plano){const o=ray.intersectObjects([...P.values()].map(g=>g.userData.t),true)[0];if(o){let g=o.object.parent.parent;for(const[k,x]of P)if(x===g)pz=k}}return{s,pz}}
 lienzoEl.addEventListener('pointerdown',e=>{lienzoEl.setPointerCapture(e.pointerId);dedos.set(e.pointerId,[e.clientX,e.clientY]);if(dedos.size===2){const[a,b]=[...dedos.values()];pz=Math.hypot(a[0]-b[0],a[1]-b[1]);if(arr)suelta_(null);ori=null;return}if(dedos.size>2)return;const q=bajo(e);ori={x:e.clientX,y:e.clientY,a:cam.a1,e:cam.e1,q,mov:false,pz:q.pz>=0&&puedeArrastrar(q.pz)?q.pz:q.s>=0&&puedeArrastrar(q.s)?q.s:-1};activo(300)});
 lienzoEl.addEventListener('pointermove',e=>{if(!dedos.has(e.pointerId))return;dedos.set(e.pointerId,[e.clientX,e.clientY]);if(dedos.size===2){const[a,b]=[...dedos.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);cam.z1=lim(cam.z1*d/(pz||d),.8,2.2);pz=d;activo(300);return}if(!ori)return;const dx=e.clientX-ori.x,dy=e.clientY-ori.y;if(!ori.mov&&Math.hypot(dx,dy)<9)return;
  if(!ori.mov){ori.mov=true;if(ori.pz>=0){const g=P.get(ori.pz);if(g){alTocar(ori.pz,ori.pz,true);arr={g,s:ori.pz};g.userData.t.rotation.set(0,g.userData.base,0)}}}
  if(arr){const p=punto(e,.5);if(p){arr.g.position.set(lim(p.x,-4.6,4.6),plano?.3:.5,lim(p.z,-4.6,4.6));arr.a=casDe(punto(e,.15))}activo(200)}else if(!plano){cam.a1=ori.a-dx*.0065;cam.e1=lim(ori.e+dy*.005,.35,1.45);activo(300)}});
 function suelta_(e){const x=arr;arr=null;if(!x)return;const d=e&&x.a>=0&&x.a!==x.s?x.a:-1,pos=x.g.position.clone();if(d>=0&&alSoltar(x.s,d,pos))return;const q=sitio(x.s);anima(170,t=>{x.g.position.lerpVectors(pos,q,t)},sale)}
 const arriba=e=>{const estaba=dedos.delete(e.pointerId);if(!estaba)return;if(arr){suelta_(e);ori=null;return}if(ori&&!ori.mov&&e.type==='pointerup')alTocar(ori.q.s,ori.q.pz,false);if(!dedos.size)ori=null};
 lienzoEl.addEventListener('pointerup',arriba);lienzoEl.addEventListener('pointercancel',arriba);lienzoEl.addEventListener('wheel',e=>{e.preventDefault();cam.z1=lim(cam.z1*(e.deltaY<0?1.08:.93),.8,2.2);activo(400)},{passive:false});
 function estilo(p,t){if(p)piel=p;if(t&&TABLEROS[t])tema=t;const T=TABLEROS[tema];if(cara.material.map)cara.material.map.dispose();cara.material.map=texTablero(T,giro);cara.material.needsUpdate=true;mCanto.color.set(T.borde);halo.material.color.set(T.luz);contra.color.set(T.luz);const b=new Uint8Array(128);for(const[s,g]of P)b[s]=g.userData.c;if(p){const ro=rocas.slice(),es=[...estrellas.keys()];for(const s of[...P.keys()])quita(s);for(let s=0;s<128;s++)if(b[s]){const g=pieza(b[s]);g.position.copy(sitio(s));P.set(s,g)}}activo(300)}
 calidad();estilo('real','esmeralda');requestAnimationFrame(cuadro);
 document.fonts&&document.fonts.load('800 34px Nunito').then(()=>estilo(null,tema)).catch(()=>{});
 return{cartel(v){cartel=v;activo(100)},pon,mueve,marca,elige,niega,mate,festeja,rival,gesto,ambiente,estilo,iconos,lucas:ponLucas,tiembla,estalla:(s,c,n,f)=>estalla(sitio(s),c,n,f),onda:(s,c,r)=>onda(sitio(s),c,r),
  hueco(r){hueco=r;activo(200)},
  gira(g,ya){giro=g;const d=g?PI:0;cam.a1=d+Math.round((cam.a1-d)/(2*PI))*2*PI;if(ya)cam.a=cam.a1;estilo(null,tema);for(const x of P.values())viste(x)},
  vista(p){plano=p;cam.e1=p?PI/2:1.02;cam.z1=1;const d=giro?PI:0;cam.a1=d+Math.round((cam.a1-d)/(2*PI))*2*PI;for(const g of P.values())viste(g);sel=null;huella='';activo(900)},
  centra(){const d=giro?PI:0;cam.a1=d+Math.round((cam.a1-d)/(2*PI))*2*PI;cam.e1=plano?PI/2:1.02;cam.z1=1;activo(700)},
  demo(v){demo=v;if(!v){const d=giro?PI:0;cam.a1=d+Math.round((cam.a-d)/(2*PI))*2*PI;cam.e1=plano?PI/2:1.02}else{cam.e1=.62;cam.z1=1}},
  rapido(v){rapido=v},quieto(v){quieto=v},mide,listas:()=>[...P.keys()],pantalla(s){const p=sitio(s);p.y=.5;p.project(C);return[(p.x+1)/2*W,(1-p.y)/2*H]},get info(){return{llamadas:R.info.render.calls,tri:R.info.render.triangles,cal,dist}}}
}
