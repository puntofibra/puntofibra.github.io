import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {SIMBOLOS} from './simbolos.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function lienzo(w,h,fn,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
const R=(a=1,b=0)=>b+Math.random()*(a-b);

/* ---------- Texturas y materiales ---------- */
function vetas(base,osc,cl){return lienzo(256,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<150;i++){g.strokeStyle=Math.random()<.6?osc:cl;g.globalAlpha=R(.28,.05);g.lineWidth=R(3,.5);const x=R(w),a=R(9),f=R(.02,.006),p=R(6);g.beginPath();for(let y=0;y<=h;y+=12)g.lineTo(x+Math.sin(y*f+p)*a,y);g.stroke()}
  g.globalAlpha=1})}
const texMadera=vetas('#4a2a1a','#1e0e07','#8a5631'); texMadera.wrapS=texMadera.wrapT=THREE.RepeatWrapping;
const texSuelo=lienzo(512,512,(g,w,h)=>{const t=texMadera.image;for(let i=0;i<4;i++){g.drawImage(t,0,0,256,512,i*128,0,128,512);g.fillStyle=`rgba(10,5,2,${R(.45,.1)})`;g.fillRect(i*128,0,128,h);g.fillStyle='#0b0502';g.fillRect(i*128,0,3,h);g.fillRect(i*128,(i*190)%h,128,3)}});texSuelo.wrapS=texSuelo.wrapT=THREE.RepeatWrapping;
const texPiedra=lienzo(256,256,(g,w,h)=>{g.fillStyle='#77796f';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=Math.random()<.5?'#3f4540':'#a3a595';g.globalAlpha=R(.25);g.beginPath();g.arc(R(w),R(h),R(5,.5),0,7);g.fill()}g.globalAlpha=1});texPiedra.wrapS=texPiedra.wrapT=THREE.RepeatWrapping;texPiedra.repeat.set(1.5,1.5);
export const M={
  madera:new THREE.MeshStandardMaterial({map:texMadera,roughness:.5,metalness:.05}),
  oscura:new THREE.MeshStandardMaterial({map:texMadera,color:0x8d7266,roughness:.55}),
  laton:new THREE.MeshStandardMaterial({color:0xc9973f,metalness:.95,roughness:.28}),
  oro:new THREE.MeshStandardMaterial({color:0xe0ac4a,metalness:1,roughness:.22,emissive:0x3a2200,emissiveIntensity:.4}),
  hierro:new THREE.MeshStandardMaterial({color:0x23372f,metalness:.6,roughness:.42}),
  negro:new THREE.MeshStandardMaterial({color:0x10100f,metalness:.5,roughness:.5}),
  piedra:new THREE.MeshStandardMaterial({map:texPiedra,roughness:.95}),
  hueco:new THREE.MeshBasicMaterial({color:0x050403}),
};
const malla=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);return m};
const caja=(w,h,d,mat,x,y,z,r=.008)=>malla(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1)),mat,x,y,z);
const cil=(a,b,h,mat,x,y,z,s=28)=>malla(new THREE.CylinderGeometry(a,b,h,s),mat,x,y,z);
const torno=(p,mat,s=32)=>new THREE.Mesh(new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),s),mat);

export const BRILLO=lienzo(128,128,g=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});
export function halo(color,tam,op=.8){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:BRILLO,color,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op}));s.scale.setScalar(tam);return s}
const sombraMat=new THREE.MeshBasicMaterial({map:BRILLO,color:0x000000,transparent:true,opacity:.65,depthWrite:false});
export function sombra(w,d){const m=malla(new THREE.PlaneGeometry(w,d),sombraMat,0,.004,0);m.rotation.x=-Math.PI/2;return m}
export function texSimbolo(id,color,fondo){return lienzo(128,128,g=>{if(fondo){g.fillStyle=fondo;g.fillRect(0,0,128,128)}g.translate(14,14);g.fillStyle=color;g.fill(new Path2D(SIMBOLOS[id].d),'evenodd')})}

/* ---------- Sello ---------- */
export function sello(id){
  const g=new THREE.Group(),b=cil(.052,.052,.014,M.oro,0,0,0,40);b.rotation.x=Math.PI/2;
  const aro=malla(new THREE.TorusGeometry(.05,.007,10,40),M.oro);
  const c=malla(new THREE.PlaneGeometry(.075,.075),new THREE.MeshBasicMaterial({map:texSimbolo(id,'#3a1d05'),transparent:true}),0,0,.0085);
  const d=c.clone();d.rotation.y=Math.PI;d.position.z=-.0085;g.add(b,aro,c,d,halo(0xffc860,.3,.5));return g}

/* ---------- Caja fuerte ---------- */
export function cajaFuerte(){
  const g=new THREE.Group();g.add(sombra(.7,.6));
  // cuerpo hueco
  const W=.4,H=.46,D=.34,e=.03,y=.05;
  g.add(caja(W,e,D,M.hierro,0,y+e/2,0),caja(W,e,D,M.hierro,0,y+H-e/2,0),caja(e,H,D,M.hierro,-W/2+e/2,y+H/2,0),caja(e,H,D,M.hierro,W/2-e/2,y+H/2,0),caja(W,H,e,M.hierro,0,y+H/2,-D/2+e/2));
  g.add(malla(new THREE.BoxGeometry(W-.06,H-.06,.01),M.hueco,0,y+H/2,-D/2+.04));
  for(const x of[-.15,.15])for(const z of[-.12,.12]){const p=torno([[0,0],[.024,0],[.03,.015],[.02,.035],[.026,.052],[0,.052]],M.laton);p.position.set(x,0,z);g.add(p)}
  g.add(caja(W+.03,.022,D+.03,M.laton,0,y+H+.008,0),caja(W+.03,.022,D+.03,M.laton,0,y,0));
  // puerta con bisagra
  const p=new THREE.Group();p.position.set(-W/2,y+H/2,D/2);
  p.add(caja(W,H-.03,.034,M.hierro,W/2,0,.012,.012));
  const marco=new THREE.Shape();const mw=.15,mh=.18;marco.moveTo(-mw,-mh);marco.lineTo(mw,-mh);marco.lineTo(mw,mh);marco.lineTo(-mw,mh);marco.closePath();
  const ag=new THREE.Path();ag.moveTo(-mw+.009,-mh+.009);ag.lineTo(-mw+.009,mh-.009);ag.lineTo(mw-.009,mh-.009);ag.lineTo(mw-.009,-mh+.009);ag.closePath();marco.holes.push(ag);
  p.add(malla(new THREE.ExtrudeGeometry(marco,{depth:.004,bevelSize:.002,bevelThickness:.002,bevelSegments:2}),M.laton,W/2,0,.029));
  // dial
  const dial=new THREE.Group();dial.position.set(W/2,.07,.032);
  const cara=lienzo(256,256,c=>{c.fillStyle='#12100c';c.fillRect(0,0,256,256);c.translate(128,128);c.strokeStyle=c.fillStyle='#e9c983';for(let i=0;i<50;i++){c.save();c.rotate(i/50*Math.PI*2);c.lineWidth=i%5?2:5;c.beginPath();c.moveTo(0,-122);c.lineTo(0,i%5?-110:-102);c.stroke();if(i%5===0){c.font='bold 22px serif';c.textAlign='center';c.fillText(i,0,-78)}c.restore()}});
  const d1=cil(.056,.06,.016,[M.laton,new THREE.MeshStandardMaterial({map:cara,roughness:.4,metalness:.3}),M.laton],0,0,.006,48);d1.rotation.x=Math.PI/2;const d2=cil(.02,.024,.03,M.laton,0,0,.022);d2.rotation.x=Math.PI/2;dial.add(d1,d2);p.add(dial);
  // volante
  const vol=new THREE.Group();vol.position.set(W/2,-.09,.055);vol.add(malla(new THREE.TorusGeometry(.05,.0065,10,40),M.laton));
  for(let i=0;i<3;i++){const r=cil(.0045,.0045,.13,M.laton);r.rotation.z=i*Math.PI/3;vol.add(r)}const cu=cil(.014,.016,.04,M.laton,0,0,-.012);cu.rotation.x=Math.PI/2;vol.add(cu);p.add(vol);
  g.add(p);g.userData={puerta:p,dial,vol,alto:.5};return g}

/* ---------- Reloj de péndulo ---------- */
export function reloj(){
  const g=new THREE.Group();g.add(sombra(.7,.5));
  g.add(caja(.44,.1,.28,M.madera,0,.05,0),caja(.38,.2,.23,M.madera,0,.2,0),caja(.42,.025,.26,M.oscura,0,.31,0));
  // cuerpo hueco
  g.add(caja(.05,.5,.2,M.madera,-.135,.57,0),caja(.05,.5,.2,M.madera,.135,.57,0),caja(.3,.5,.02,M.oscura,0,.57,-.09),malla(new THREE.PlaneGeometry(.22,.5),M.hueco,0,.57,-.075));
  g.add(caja(.42,.03,.26,M.oscura,0,.83,0),caja(.4,.38,.23,M.madera,0,1.03,0),caja(.45,.03,.27,M.oscura,0,1.235,0));
  const f=new THREE.Shape();f.moveTo(-.2,0);f.lineTo(.2,0);f.quadraticCurveTo(.19,.05,.1,.055);f.quadraticCurveTo(.03,.06,.0,.12);f.quadraticCurveTo(-.03,.06,-.1,.055);f.quadraticCurveTo(-.19,.05,-.2,0);
  g.add(malla(new THREE.ExtrudeGeometry(f,{depth:.18,bevelSize:.008,bevelThickness:.008}),M.madera,0,1.25,-.09));
  const bola=torno([[0,0],[.02,.005],[.012,.02],[.028,.05],[.012,.08],[0,.1]],M.laton);bola.position.set(0,1.37,0);g.add(bola);
  for(const x of[-.175,.175]){const c=torno([[0,0],[.02,0],[.013,.03],[.012,.3],[.02,.34],[0,.34]],M.laton);c.position.set(x,.86,.12);g.add(c)}
  const cara=lienzo(512,512,c=>{const r=c.createRadialGradient(256,256,40,256,256,256);r.addColorStop(0,'#f1ead2');r.addColorStop(1,'#c9b98d');c.fillStyle=r;c.fillRect(0,0,512,512);c.translate(256,256);c.fillStyle=c.strokeStyle='#1b1510';
    c.lineWidth=4;for(const q of[236,180]){c.beginPath();c.arc(0,0,q,0,7);c.stroke()}
    c.textAlign='center';c.textBaseline='middle';c.font='bold 46px Georgia,serif';
    ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'].forEach((t,i)=>{c.save();c.rotate(i*Math.PI/6);c.fillText(t,0,-207);c.restore()});for(let i=0;i<60;i++){c.save();c.rotate(i*Math.PI/30);c.fillRect(-1.5,-180,3,i%5?8:16);c.restore()}});
  const esf=malla(new THREE.CircleGeometry(.145,48),new THREE.MeshStandardMaterial({map:cara,roughness:.6}),0,1.04,.118);g.add(esf,malla(new THREE.TorusGeometry(.15,.011,12,56),M.laton,0,1.04,.118));
  const aguja=(l,w)=>{const s=new THREE.Shape();s.moveTo(-w*.4,-.02);s.lineTo(w*.4,-.02);s.lineTo(w,l*.6);s.lineTo(0,l);s.lineTo(-w,l*.6);const m=malla(new THREE.ShapeGeometry(s),new THREE.MeshBasicMaterial({color:0x14100c,side:THREE.DoubleSide}));return m};
  const hh=aguja(.075,.009),mm=aguja(.115,.006);hh.position.set(0,1.04,.122);mm.position.set(0,1.04,.125);g.add(hh,mm);const pin=cil(.008,.008,.01,M.laton,0,1.04,.126);pin.rotation.x=Math.PI/2;g.add(pin);
  const pen=new THREE.Group();pen.position.set(0,.8,-.02);pen.add(cil(.004,.004,.36,M.laton,0,-.18,0));const len=cil(.045,.045,.012,M.oro,0,-.37,0,40);len.rotation.x=Math.PI/2;pen.add(len);g.add(pen);
  g.userData={pen,hh,mm,poner(m){hh.rotation.z=-m/720*Math.PI*2;mm.rotation.z=-m/60*Math.PI*2},alto:1.4};return g}

/* ---------- Vela ---------- */
const texLlama=lienzo(64,128,g=>{const r=g.createRadialGradient(32,88,2,32,78,46);r.addColorStop(0,'rgba(255,255,240,1)');r.addColorStop(.3,'rgba(255,225,130,1)');r.addColorStop(.65,'rgba(255,130,30,.75)');r.addColorStop(1,'rgba(255,60,0,0)');g.fillStyle=r;g.beginPath();g.moveTo(32,2);g.bezierCurveTo(44,40,58,62,54,92);g.bezierCurveTo(50,122,14,122,10,92);g.bezierCurveTo(6,62,24,40,32,2);g.fill()});
export function llama(color=0xffffff,t=1){const g=new THREE.Group();const f=new THREE.Sprite(new THREE.SpriteMaterial({map:texLlama,color,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));f.center.set(.5,.1);f.scale.set(.045*t,.1*t,1);const h=halo(0xffa040,.4*t,.45);h.position.y=.035*t;g.add(f,h);g.userData={f,h,t,fase:Math.random()*9,anima(s){const k=.88+.12*Math.sin(s*9+this.fase)+.08*Math.sin(s*23+this.fase);f.scale.set(.045*t*(2-k),.1*t*k,1);h.material.opacity=.4*k}};return g}
export function vela(id){
  const g=new THREE.Group();g.add(sombra(.42,.42));const col=new THREE.Color(SIMBOLOS[id].color);
  g.add(torno([[0,0],[.075,0],[.078,.012],[.05,.022],[.018,.035],[.013,.06],[.024,.075],[.013,.09],[.013,.16],[.026,.175],[.05,.182],[.054,.195],[.03,.195],[0,.19]],M.laton));
  const cera=new THREE.MeshStandardMaterial({color:col.clone().lerp(new THREE.Color(0xf2e6cc),.25),roughness:.45});
  g.add(torno([[0,.19],[.027,.19],[.027,.35],[.023,.362],[.014,.358],[0,.355]],cera));
  for(let i=0;i<6;i++){const a=i*1.05+R(.4),l=R(.09,.03);const d=malla(new THREE.CapsuleGeometry(.006,l,4,8),cera,Math.cos(a)*.026,.352-l/2,Math.sin(a)*.026);g.add(d)}
  g.add(cil(.0018,.0018,.02,M.negro,0,.366,0,6));
  // medallón con el símbolo por delante y por detrás
  const med=new THREE.MeshStandardMaterial({map:texSimbolo(id,'#1a0f06','#e6bd6a'),roughness:.4,metalness:.4});
  for(const s of[1,-1]){const d=malla(new THREE.CircleGeometry(.036,36),med,0,.268,s*.032),a=malla(new THREE.TorusGeometry(.037,.004,8,36),M.laton,0,.268,s*.031);if(s<0)d.rotation.y=Math.PI;g.add(d,a)}
  const ll=llama();ll.position.y=.37;ll.visible=false;g.add(ll);g.userData={llama:ll,alto:.42};return g}

/* ---------- Retrato pintado ---------- */
function pintura(p){return lienzo(384,512,(g,w,h)=>{
  const f=p.sexo==='f',r=g.createRadialGradient(w*.5,h*.38,20,w*.5,h*.45,h*.65);r.addColorStop(0,'#5d6a4c');r.addColorStop(.6,'#2b3427');r.addColorStop(1,'#0e120d');g.fillStyle=r;g.fillRect(0,0,w,h);
  for(let i=0;i<500;i++){g.fillStyle=Math.random()<.5?'#0c100b':'#7b7f5b';g.globalAlpha=R(.09);g.beginPath();g.ellipse(R(w),R(h),R(26),R(5),R(3),0,7);g.fill()}g.globalAlpha=1;
  const cx=w/2,cy=205,pelo=p.pelo;
  if(f){g.fillStyle=pelo;g.beginPath();g.ellipse(cx,cy-12,92,108,0,0,7);g.fill();g.beginPath();g.arc(cx,cy-118,38,0,7);g.fill()}
  // hombros
  const s=g.createLinearGradient(0,320,0,h);s.addColorStop(0,p.ropa);s.addColorStop(1,'#0b0a0a');g.fillStyle=s;g.beginPath();g.moveTo(20,h);g.bezierCurveTo(30,360,110,345,150,325);g.lineTo(234,325);g.bezierCurveTo(274,345,354,360,364,h);g.fill();
  // cuello y camisa
  g.fillStyle='#a9ab8c';g.fillRect(cx-30,265,60,70);g.fillStyle='#d9d5bf';g.beginPath();g.moveTo(cx-44,322);g.lineTo(cx+44,322);g.lineTo(cx,430);g.fill();
  if(f){g.strokeStyle='#d9d5bf';g.lineWidth=9;g.setLineDash([2,12]);g.lineCap='round';g.beginPath();g.arc(cx,300,48,.2,2.94);g.stroke();g.setLineDash([])}
  else{g.strokeStyle='#0b0a0a';g.lineWidth=5;g.beginPath();g.moveTo(cx-44,322);g.lineTo(cx-10,430);g.moveTo(cx+44,322);g.lineTo(cx+10,430);g.stroke()}
  // cara
  const c=g.createRadialGradient(cx-22,cy-30,10,cx,cy,105);c.addColorStop(0,'#e3e1c4');c.addColorStop(.6,'#b7bb9b');c.addColorStop(1,'#6d765f');g.fillStyle=c;g.beginPath();g.ellipse(cx,cy,70,90,0,0,7);g.fill();
  // ojeras y cuencas
  for(const x of[-28,28]){const o=g.createRadialGradient(cx+x,cy-12,3,cx+x,cy-10,27);o.addColorStop(0,'#11130f');o.addColorStop(.55,'#23281f');o.addColorStop(1,'rgba(60,66,50,0)');g.fillStyle=o;g.beginPath();g.ellipse(cx+x,cy-10,27,25,0,0,7);g.fill();
    g.strokeStyle='#33352a';g.lineWidth=f?4:7;g.beginPath();g.moveTo(cx+x-20,cy-42+(x<0?0:-4));g.quadraticCurveTo(cx+x,cy-54,cx+x+20,cy-42+(x<0?-4:0));g.stroke()}
  g.strokeStyle='#767c62';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(cx+4,cy-8);g.quadraticCurveTo(cx+18,cy+24,cx-2,cy+28);g.stroke();
  g.strokeStyle='#4b2f2a';g.lineWidth=f?8:5;g.beginPath();g.moveTo(cx-20,cy+55);g.quadraticCurveTo(cx,cy+(p.i%2?48:63),cx+20,cy+53);g.stroke();
  if(!f){g.fillStyle=pelo;g.beginPath();g.moveTo(cx-72,cy-8);g.quadraticCurveTo(cx-82,cy-98,cx,cy-98);g.quadraticCurveTo(cx+82,cy-98,cx+72,cy-8);g.quadraticCurveTo(cx+62,cy-60,cx+10,cy-68);g.quadraticCurveTo(cx-55,cy-70,cx-72,cy-8);g.fill();
    if(p.i%2===0){g.beginPath();g.moveTo(cx,cy+38);g.bezierCurveTo(cx-20,cy+30,cx-40,cy+48,cx-56,cy+34);g.bezierCurveTo(cx-44,cy+64,cx-16,cy+58,cx,cy+46);g.bezierCurveTo(cx+16,cy+58,cx+44,cy+64,cx+56,cy+34);g.bezierCurveTo(cx+40,cy+48,cx+20,cy+30,cx,cy+38);g.fill()}}
  else{g.fillStyle=pelo;g.beginPath();g.moveTo(cx-74,cy);g.quadraticCurveTo(cx-78,cy-98,cx,cy-96);g.quadraticCurveTo(cx+78,cy-98,cx+74,cy);g.quadraticCurveTo(cx+50,cy-64,cx,cy-70);g.quadraticCurveTo(cx-50,cy-64,cx-74,cy);g.fill()}
  const T=x=>p.rasgos.includes(x);
  if(T('sombrero')){g.fillStyle='#15120f';if(f){g.beginPath();g.ellipse(cx,cy-82,128,26,-.05,0,7);g.fill();g.beginPath();g.ellipse(cx,cy-100,72,44,0,Math.PI,0);g.fill();g.fillStyle='#9c3b46';g.fillRect(cx-72,cy-106,144,16)}else{g.beginPath();g.ellipse(cx,cy-74,108,20,0,0,7);g.fill();g.fillRect(cx-64,cy-190,128,116);g.fillStyle='#9c3b46';g.fillRect(cx-64,cy-104,128,20)}}
  if(T('gafas')){g.strokeStyle='#e0b356';g.lineWidth=6;for(const x of[-30,30]){g.beginPath();g.arc(cx+x,cy-9,27,0,7);g.stroke()}g.beginPath();g.moveTo(cx-4,cy-12);g.lineTo(cx+4,cy-12);g.stroke()}
  if(T('parche')){g.strokeStyle='#0b0908';g.lineWidth=6;g.beginPath();g.moveTo(cx-70,cy-52);g.lineTo(cx+72,cy+6);g.stroke();g.fillStyle='#0b0908';g.beginPath();g.ellipse(cx+28,cy-8,28,26,.2,0,7);g.fill()}
  if(T('lazo')){g.fillStyle='#b8323f';g.beginPath();g.moveTo(cx,332);g.lineTo(cx-52,304);g.lineTo(cx-52,364);g.closePath();g.moveTo(cx,332);g.lineTo(cx+52,304);g.lineTo(cx+52,364);g.closePath();g.fill();g.fillStyle='#8a1f2c';g.beginPath();g.arc(cx,333,13,0,7);g.fill()}
  const v=g.createRadialGradient(cx,h*.45,h*.3,cx,h*.5,h*.72);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.75)');g.fillStyle=v;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(8,9,5,.35)';g.lineWidth=1;for(let i=0;i<60;i++){let x=R(w),y=R(h);g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++)g.lineTo(x+=R(16,-16),y+=R(20,-4));g.stroke()}
})}
const PELOS=['#2a1a12','#6d6a63','#4c2a16','#171412'],ROPAS=['#3a1f2b','#1f2f3a','#2b2a1a','#331a14'];
export function retrato(p,i,conPata){
  const g=new THREE.Group(),y0=conPata?.62:0,cu=new THREE.Group();cu.position.y=y0+.27;g.add(cu);
  const W=.36,H=.48;const tex=pintura({...p,i,pelo:PELOS[i%4],ropa:ROPAS[i%4]});
  cu.add(malla(new THREE.PlaneGeometry(W,H),new THREE.MeshStandardMaterial({map:tex,roughness:.6,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.22})));
  const marco=(a,b,z,d,b2)=>{const s=new THREE.Shape();s.moveTo(-W/2-a,-H/2-a);s.lineTo(W/2+a,-H/2-a);s.lineTo(W/2+a,H/2+a);s.lineTo(-W/2-a,H/2+a);s.closePath();const h=new THREE.Path();h.moveTo(-W/2-b,-H/2-b);h.lineTo(-W/2-b,H/2+b);h.lineTo(W/2+b,H/2+b);h.lineTo(W/2+b,-H/2-b);h.closePath();s.holes.push(h);return malla(new THREE.ExtrudeGeometry(s,{depth:d,bevelSize:b2,bevelThickness:b2,bevelSegments:3}),M.oro,0,0,z)};
  cu.add(marco(.05,.008,-.012,.012,.008),marco(.012,-.002,.0,.012,.003));
  for(const x of[-1,1])for(const y of[-1,1])cu.add(malla(new THREE.SphereGeometry(.024,16,12),M.oro,x*(W/2+.03),y*(H/2+.03),.008));
  cu.add(malla(new THREE.BoxGeometry(W+.08,H+.08,.012),M.oscura,0,0,-.02));
  // ojos que te siguen
  const ojos=[];const esc=W/384;for(const x of[-28,28]){if(x>0&&p.rasgos.includes('parche'))continue;const o=malla(new THREE.CircleGeometry(.0065,16),new THREE.MeshBasicMaterial({color:0xd8ffc4}),x*esc,(256-195)*esc,.004);o.userData.x0=o.position.x;o.userData.y0=o.position.y;const h=halo(0xaaff90,.05,.6);h.position.z=.003;o.add(h);cu.add(o);ojos.push(o)}
  if(conPata){for(const x of[-.16,.16]){const l=cil(.011,.014,.98,M.madera,x,.47,-.05,12);l.rotation.z=x*.5;l.rotation.x=-.08;g.add(l)}const t=cil(.011,.014,.95,M.madera,0,.45,-.2,12);t.rotation.x=.28;g.add(t,caja(.46,.025,.05,M.madera,0,.56,0),sombra(.6,.5))}
  g.userData={ojos,cuadro:cu,alto:y0+.55,mira(cam){const l=cu.worldToLocal(cam.clone());const n=Math.max(.3,l.length());for(const o of ojos){o.position.x=o.userData.x0+THREE.MathUtils.clamp(l.x/n,-1,1)*.007;o.position.y=o.userData.y0+THREE.MathUtils.clamp(l.y/n,-1,1)*.005}}};return g}

/* ---------- Caja de música con cuatro campanas ---------- */
export function cajaMusica(ids){
  const g=new THREE.Group();g.add(sombra(.65,.5),caja(.44,.14,.28,M.madera,0,.09,0,.012),caja(.48,.024,.32,M.oscura,0,.018,0),caja(.46,.014,.3,M.laton,0,.165,0));
  const tapa=new THREE.Group();tapa.position.set(0,.172,-.15);tapa.add(caja(.46,.3,.02,M.madera,0,.15,0),caja(.4,.24,.006,M.oro,0,.15,.011));tapa.rotation.x=-.25;g.add(tapa);
  const camp=ids.map((id,i)=>{const c=new THREE.Group();c.position.set(-.15+i*.1,.17,.03);const mat=new THREE.MeshStandardMaterial({color:SIMBOLOS[id].color,metalness:.75,roughness:.25,emissive:SIMBOLOS[id].color,emissiveIntensity:.08});
    c.add(torno([[.0,.1],[.012,.098],[.02,.085],[.024,.05],[.03,.028],[.042,.014],[.042,.01],[0,.012]],mat),malla(new THREE.SphereGeometry(.009,12,10),M.laton,0,.106,0));const h=halo(SIMBOLOS[id].color,.24,0);h.position.y=.06;c.add(h);c.userData={mat,h,k:0};g.add(c);return c});
  const man=new THREE.Group();man.position.set(.23,.09,.03);const e=cil(.007,.007,.06,M.laton,.02,0,0);e.rotation.z=Math.PI/2;man.add(e,cil(.006,.006,.07,M.laton,.05,.03,0),malla(new THREE.SphereGeometry(.013,14,10),M.oscura,.05,.07,0));g.add(man);
  g.userData={camp,man,alto:.45,toca(i){camp[i].userData.k=1},anima(dt){for(const c of camp){const u=c.userData;u.k=Math.max(0,u.k-dt*2);u.h.material.opacity=u.k;u.mat.emissiveIntensity=.08+u.k;c.rotation.z=Math.sin(u.k*22)*.18*u.k}}};return g}

/* ---------- Pergamino flotante ---------- */
export function pergamino(){
  const t=lienzo(256,340,(g,w,h)=>{g.fillStyle='#d9c597';g.beginPath();g.moveTo(8,10);for(let x=8;x<=248;x+=12)g.lineTo(x,8+R(7));for(let y=10;y<=330;y+=12)g.lineTo(247+R(7),y);for(let x=248;x>=8;x-=12)g.lineTo(x,328+R(8));for(let y=330;y>=10;y-=12)g.lineTo(4+R(7),y);g.fill();
    g.globalCompositeOperation='source-atop';for(let i=0;i<90;i++){g.fillStyle='#8a6430';g.globalAlpha=R(.12);g.beginPath();g.arc(R(w),R(h),R(34),0,7);g.fill()}g.globalAlpha=.75;g.strokeStyle='#2a1a10';g.lineWidth=3;for(let y=50;y<250;y+=22){g.beginPath();g.moveTo(34,y);for(let x=34;x<220-(y%3)*18;x+=6)g.lineTo(x,y+R(5,-5));g.stroke()}g.globalAlpha=1;g.fillStyle='#8d1f2b';g.beginPath();g.arc(128,285,24,0,7);g.fill()});
  const geo=new THREE.PlaneGeometry(.24,.32,1,16);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/.16;p.setZ(i,Math.pow(Math.abs(y),4)*.035)}geo.computeVertexNormals();
  const g=new THREE.Group();g.add(malla(geo,new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,side:THREE.DoubleSide,roughness:.9,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.35})),halo(0xffd890,.65,.3));return g}

/* ---------- Tinta fantasma ---------- */
export function tinta(num,orden){
  const t=lienzo(256,256,g=>{g.shadowColor='#6fffb0';g.shadowBlur=22;g.fillStyle='#d6ffe6';g.textAlign='center';g.textBaseline='middle';g.font='600 190px Grenze,Georgia,serif';g.fillText(num,128,118);g.fillText(num,128,118);for(let i=0;i<=orden;i++){g.beginPath();g.arc(128+(i-orden/2)*26,226,8,0,7);g.fill()}});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.34,.34),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));return m}

/* ---------- Fantasma ---------- */
export function fantasma(){
  const u={t:{value:0},color:{value:new THREE.Color(0xbfffe0)},op:{value:.85},susto:{value:0}};
  const mat=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:true,side:THREE.FrontSide,
    vertexShader:`uniform float t,susto;varying vec3 vN,vV;varying float vY;void main(){vec3 p=position;vY=uv.y;float k=pow(1.-uv.y,1.6);float a=atan(p.x,p.z);p.xz*=1.+k*(.16*sin(a*6.+t*3.)+.1*sin(a*3.-t*2.));p.y+=k*.05*sin(a*5.+t*4.);p.x+=k*.09*sin(t*2.2)+susto*.02*sin(t*60.);vec4 m=modelViewMatrix*vec4(p,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader:`uniform vec3 color;uniform float op,susto;varying vec3 vN,vV;varying float vY;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));vec3 c=mix(color*.62,vec3(1.),pow(f,1.8));c=mix(c,vec3(1.,.75,.45),susto*.5);float a=op*smoothstep(0.,.42,vY)*(.6+.4*f);gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }`});
  const pts=[[.2,0],[.17,.08],[.15,.18],[.142,.28],[.14,.36],[.125,.44],[.085,.505],[.04,.53],[.001,.537]];
  const curva=new THREE.SplineCurve(pts.map(p=>new THREE.Vector2(...p))).getPoints(36);
  const g=new THREE.Group(),c=new THREE.Group();g.add(c);c.add(new THREE.Mesh(new THREE.LatheGeometry(curva,56),mat));
  const neg=new THREE.MeshBasicMaterial({color:0x07130f});
  for(const x of[-.048,.048]){const o=malla(new THREE.SphereGeometry(1,20,16),neg,x,.4,.122);o.scale.set(.019,.028,.01);c.add(o);c.add(malla(new THREE.SphereGeometry(.0055,8,8),new THREE.MeshBasicMaterial({color:0xffffff}),x+.006,.41,.132))}
  const boca=malla(new THREE.SphereGeometry(1,20,16),neg,0,.335,.138);boca.scale.set(.014,.012,.008);c.add(boca);
  for(const x of[-1,1]){const b=malla(new THREE.CapsuleGeometry(.026,.07,6,14),mat,x*.16,.27,.05);b.rotation.set(-.7,0,x*.9);b.geometry=b.geometry.clone();const uv=b.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,.7);c.add(b)}
  const som=new THREE.Group();som.add(cil(.1,.1,.008,M.negro,0,0,0),cil(.062,.058,.095,M.negro,0,.05,0),cil(.061,.061,.018,new THREE.MeshStandardMaterial({color:0x9c2f3b,roughness:.6}),0,.018,0));som.position.set(.012,.512,0);som.rotation.z=-.14;c.add(som);
  const laz=new THREE.MeshStandardMaterial({color:0x9c2f3b,roughness:.6});for(const x of[-1,1]){const l=malla(new THREE.ConeGeometry(.024,.045,14),laz,x*.024,.275,.15);l.rotation.z=x*Math.PI/2;c.add(l)}
  const h=halo(0x9dffd0,1.05,.28);h.position.y=.28;g.add(h);
  g.userData={u,cuerpo:c,boca,h,alto:.6,anima(t){u.t.value=t;c.position.y=Math.sin(t*1.7)*.035;c.rotation.z=Math.sin(t*1.1)*.05},op(v){u.op.value=v;h.material.opacity=.28*v;som.visible=v>.15}};return g}

/* ---------- Portal con jardín al otro lado ---------- */
export function portal(n){
  const g=new THREE.Group(),w=.46,yS=1.42;g.add(sombra(1.9,.8));
  const arco=(r,b)=>{const s=new THREE.Shape();s.moveTo(-r,0);s.lineTo(-r,yS);s.absarc(0,yS,r,Math.PI,0,true);s.lineTo(r,0);if(b){s.lineTo(b,0);s.lineTo(b,yS);s.absarc(0,yS,b,0,Math.PI,false);s.lineTo(-b,0)}s.closePath();return s};
  // dovelas de piedra
  const ex={bevelSize:.01,bevelThickness:.01,bevelSegments:2,depth:.2,curveSegments:6};
  const tono=()=>{const m=M.piedra.clone();m.color.setScalar(R(1,.72));return m},tonos=[tono(),tono(),tono()];
  for(const x of[-1,1])for(let i=0;i<5;i++)g.add(caja(.17,yS/5-.006,.24,tonos[i%3],x*(w+.085),(i+.5)*yS/5,0,.014));
  const N=9;for(let i=0;i<N;i++){const a0=i/N*Math.PI+.008,a1=(i+1)/N*Math.PI-.008,k=i===4,ro=w+(k?.23:.17),s=new THREE.Shape();s.moveTo(Math.cos(a0)*w,Math.sin(a0)*w);s.absarc(0,0,ro,a0,a1,false);s.lineTo(Math.cos(a1)*w,Math.sin(a1)*w);s.absarc(0,0,w,a1,a0,true);g.add(malla(new THREE.ExtrudeGeometry(s,{...ex,depth:k?.24:.2}),tonos[i%3],0,yS,k?-.12:-.1))}
  g.add(caja(1.42,.06,.36,tonos[1],0,.0,.0));
  // huecos para los sellos
  const huecos=[];for(let i=0;i<n;i++){const a=Math.PI*(n===1?.5:.86-.72*i/(n-1)),r=w+.09,h=malla(new THREE.CircleGeometry(.056,32),new THREE.MeshBasicMaterial({color:0x060505}),Math.cos(a)*r,yS+Math.sin(a)*r,.142);const ar=malla(new THREE.TorusGeometry(.058,.006,8,32),M.laton,h.position.x,h.position.y,.142);g.add(h,ar);huecos.push(h)}
  // ventana al otro lado (el hueco se recorta con stencil)
  const mask=new THREE.Mesh(new THREE.ShapeGeometry(arco(w),24),new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragDepth=1.;gl_FragColor=vec4(0.);}',colorWrite:false,depthFunc:THREE.AlwaysDepth,stencilWrite:true,stencilRef:1,stencilZPass:THREE.ReplaceStencilOp,side:THREE.FrontSide}));mask.position.z=.02;mask.renderOrder=-50;
  const dentro=new THREE.Group();g.add(mask,dentro);
  const st=m=>{m.stencilWrite=true;m.stencilRef=1;m.stencilFunc=THREE.EqualStencilFunc;return m};
  const cielo=new THREE.Mesh(new THREE.SphereGeometry(14,32,20),st(new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}void main(){vec3 d=normalize(p);vec3 c=mix(vec3(.95,.55,.32),vec3(.14,.22,.42),smoothstep(.02,.2,d.y));c=mix(c,vec3(.03,.05,.14),smoothstep(.18,.6,d.y));vec3 l=normalize(vec3(-.035,.215,-1.));float m=dot(d,l);c+=vec3(1.,.8,.5)*pow(max(m,0.),40.)*.55;c=mix(c,vec3(1.,.96,.82),smoothstep(.9925,.9935,m));vec2 g=floor(d.xy*90.);c+=step(.992,h(g))*smoothstep(.12,.3,d.y)*.8*(1.-smoothstep(.96,.985,m));gl_FragColor=vec4(c,1.);}`})));cielo.renderOrder=-45;
  const verde=st(new THREE.MeshStandardMaterial({color:0x2f4a33,roughness:1})),somb=st(new THREE.MeshBasicMaterial({color:0x14201f})),pied=st(new THREE.MeshStandardMaterial({map:texPiedra,color:0xc9b79a,roughness:1}));
  const D=(m,o=-40)=>{m.renderOrder=o;dentro.add(m);return m};dentro.add(cielo);
  const su=D(malla(new THREE.CircleGeometry(13,40),verde,0,-.01,-13));su.rotation.x=-Math.PI/2;
  for(let i=0;i<9;i++){const b=D(cil(.3+R(.08),.32,.04,pied,Math.sin(i*.75)*.35,.01,-.5-i*.75,9),-39);b.scale.z=.6}
  for(let i=0;i<26;i++){const z=-2-R(9),x=(i%2?1:-1)*(.75+R(1.6)+(-z)*.1),h=D(malla(new THREE.IcosahedronGeometry(.3+R(.45),1),verde,x,.15,z),-39);h.scale.y=.8+R(.5)}
  for(const[x,z,e]of[[-1.05,-3.4,.85],[1.25,-4.6,1],[-2,-7,1.4],[2.3,-8.5,1.5],[-.5,-11,1.2]]){const t=new THREE.Group();const rama=(p,d,l,r,k)=>{const f=p.clone().addScaledVector(d,l),m=cil(r*.6,r,l,somb,0,0,0,7);m.position.copy(p).lerp(f,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d);m.renderOrder=-39;t.add(m);if(k)for(let i=0;i<3;i++)rama(f,d.clone().add(V(R(.9,-.9),R(.5),R(.9,-.9))).normalize(),l*.68,r*.6,k-1)};rama(V(0,0,0),V(R(.2,-.2),1,0).normalize(),1.1,.1,3);t.position.set(x,0,z);t.scale.setScalar(e);dentro.add(t)}
  const luces=[];for(let i=0;i<22;i++){const s=halo(0xffe08a,.09,.9);st(s.material);s.position.set(R(2.4,-2.4),R(1.8,.2),-1-R(6));s.renderOrder=-30;s.userData={p:s.position.clone(),f:R(9)};dentro.add(s);luces.push(s)}
  const luz=new THREE.DirectionalLight(0xffc98a,0);
  dentro.visible=mask.visible=false;
  // hojas de madera
  const hoja=lado=>{const s=new THREE.Shape(),r=w-.006;s.moveTo(0,0);s.lineTo(r,0);s.lineTo(r,yS+r);s.absarc(r,yS,r,Math.PI/2,Math.PI,false);s.closePath();const geo=new THREE.ExtrudeGeometry(s,{depth:.045,bevelSize:.004,bevelThickness:.004,curveSegments:20});const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2.6,uv.getY(i)*1.1);
    const p=new THREE.Group();p.add(malla(geo,M.madera,0,.03,-.02));
    for(let i=1;i<4;i++)p.add(malla(new THREE.BoxGeometry(.006,yS+.2+i*.05,.004),M.hueco,i*r/4,(yS+.2)/2,.031));
    for(const y of[.35,1.25]){p.add(caja(r*.86,.055,.012,M.negro,r*.43,y,.036,.005));for(let i=0;i<4;i++)p.add(malla(new THREE.SphereGeometry(.013,12,8),M.laton,.05+i*.1,y,.044))}
    const an=malla(new THREE.TorusGeometry(.045,.008,10,28),M.laton,r-.075,.82,.05);p.add(an,malla(new THREE.SphereGeometry(.018,12,10),M.laton,r-.075,.865,.045));
    p.position.set(lado*-w,0,0);p.scale.x=lado;return p};
  const iz=hoja(1),de=hoja(-1);g.add(iz,de);
  // antorchas
  const ants=[];for(const x of[-1,1]){const a=new THREE.Group();a.position.set(x*.55,1.02,.16);a.add(torno([[0,-.12],[.014,-.1],[.018,0],[.04,.03],[.035,.035],[0,.02]],M.negro));const l=llama(0xffffff,1.7);l.position.y=.03;a.add(l);g.add(a);ants.push(l)}
  g.userData={huecos,alto:2,ants,luces,dentro,mask,
    abrir(k){const e=k*k*(3-2*k);iz.rotation.y=-e*1.95;de.rotation.y=e*1.95;dentro.visible=mask.visible=k>0},
    anima(t){ants.forEach(a=>a.userData.anima(t));if(dentro.visible)for(const s of luces){const u=s.userData;s.position.set(u.p.x+Math.sin(t*.6+u.f)*.3,u.p.y+Math.sin(t+u.f*2)*.2,u.p.z);s.material.opacity=.5+.5*Math.sin(t*2+u.f)}}};
  return g}

/* ---------- Mansión virtual (portada y modo sin realidad aumentada) ---------- */
export function salon(){
  const g=new THREE.Group(),A=5.6,P=5.2,H=2.9;
  const papel=lienzo(256,256,(c,w)=>{c.fillStyle='#17332f';c.fillRect(0,0,w,w);const f=(x,y,s)=>{c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='#24503f';for(const k of[1,-1]){c.save();c.scale(k,1);c.beginPath();c.moveTo(0,-58);c.bezierCurveTo(26,-40,44,-24,30,4);c.bezierCurveTo(24,18,8,12,12,0);c.bezierCurveTo(16,-10,8,-20,0,-24);c.fill();c.beginPath();c.moveTo(0,10);c.bezierCurveTo(14,18,46,16,40,-6);c.bezierCurveTo(60,20,34,44,0,56);c.fill();c.restore()}c.fillStyle='#3b7257';c.beginPath();c.arc(0,-4,7,0,7);c.fill();c.restore()};f(64,64,.95);f(192,192,.95);f(192,64,.4);f(64,192,.4)});papel.wrapS=papel.wrapT=THREE.RepeatWrapping;
  const pared=(w,x,z,r)=>{const t=papel.clone();t.repeat.set(w/.9,(H-.9)/.9);const q=new THREE.Group();q.position.set(x,0,z);q.rotation.y=r;q.add(malla(new THREE.PlaneGeometry(w,H-.9),new THREE.MeshStandardMaterial({map:t,roughness:.9}),0,.9+(H-.9)/2,0));
    const m=texMadera.clone();m.repeat.set(w/.6,1);m.needsUpdate=true;q.add(malla(new THREE.BoxGeometry(w,.86,.03),new THREE.MeshStandardMaterial({map:m,color:0x8f7566,roughness:.6}),0,.43,0),malla(new THREE.BoxGeometry(w,.05,.07),M.oscura,0,.88,.01),malla(new THREE.BoxGeometry(w,.12,.05),M.oscura,0,.06,.015),malla(new THREE.BoxGeometry(w,.1,.08),M.oscura,0,H-.05,.02));
    for(let i=0;i<Math.floor(w/.7);i++)q.add(malla(new THREE.BoxGeometry(.5,.5,.012),M.oscura,-w/2+.36+i*.7,.46,.02));g.add(q)};
  pared(A,0,-P/2,0);pared(A,0,P/2,Math.PI);pared(P,-A/2,0,Math.PI/2);pared(P,A/2,0,-Math.PI/2);
  const s=texSuelo;s.repeat.set(4,3);const su=malla(new THREE.PlaneGeometry(A,P),new THREE.MeshStandardMaterial({map:s,roughness:.45}));su.rotation.x=-Math.PI/2;g.add(su);
  const te=malla(new THREE.PlaneGeometry(A,P),new THREE.MeshStandardMaterial({color:0x0d1714}),0,H,0);te.rotation.x=Math.PI/2;g.add(te);
  const alf=lienzo(512,340,(c,w,h)=>{c.fillStyle='#4e1420';c.fillRect(0,0,w,h);c.strokeStyle='#c08a3c';c.lineWidth=8;c.strokeRect(18,18,w-36,h-36);c.lineWidth=2;c.strokeRect(34,34,w-68,h-68);for(let i=0;i<9;i++)for(let j=0;j<5;j++){c.save();c.translate(72+i*46,66+j*52);c.rotate(Math.PI/4);c.strokeStyle='#8d5a2c';c.strokeRect(-11,-11,22,22);c.restore()}});
  const al=malla(new THREE.PlaneGeometry(3,2),new THREE.MeshStandardMaterial({map:alf,roughness:1}),0,.006,0);al.rotation.x=-Math.PI/2;g.add(al);
  // mesa
  const me=new THREE.Group();me.add(caja(.95,.045,.5,M.madera,0,.72,0),caja(.85,.1,.42,M.oscura,0,.65,0));for(const x of[-.4,.4])for(const z of[-.18,.18]){const p=torno([[0,0],[.018,0],[.03,.05],[.018,.12],[.034,.4],[.02,.52],[.034,.6],[0,.62]],M.madera);p.position.set(x,0,z);me.add(p)}me.position.set(2.2,0,.9);me.rotation.y=-Math.PI/2;g.add(me);
  g.traverse(o=>o.renderOrder=-100);return g}
/** Puntos «escaneados» para jugar sin realidad aumentada */
export function puntosSalon(camara){
  const l=[];
  if(camara){ for(let i=0;i<40;i++){const a=i/40*Math.PI*2;for(const r of[1.7,2.1])l.push({t:'suelo',p:V(Math.sin(a)*r,0,Math.cos(a)*r)});l.push({t:'pared',p:V(Math.sin(a)*2.3,1.4,Math.cos(a)*2.3),n:V(-Math.sin(a),0,-Math.cos(a))})}return l}
  for(let x=-2.2;x<=2.21;x+=.4)for(let z=-2;z<=2;z+=.4)if(Math.hypot(x,z)>1.1&&!(x>1.5&&z>0&&z<1.8))l.push({t:'suelo',p:V(x,0,z)});
  for(let x=-2.2;x<=2.2;x+=.4)l.push({t:'pared',p:V(x,1.5,-2.56),n:V(0,0,1)},{t:'pared',p:V(x,1.5,2.56),n:V(0,0,-1)});
  for(let z=-1.9;z<=1.9;z+=.4){l.push({t:'pared',p:V(-2.76,1.5,z),n:V(1,0,0)});if(z<-.1)l.push({t:'pared',p:V(2.76,1.5,z),n:V(-1,0,0)})}
  for(const z of[.6,.95,1.25])l.push({t:'mesa',p:V(2.15,.745,z)});return l}
