let A=null,master,eco,amb=null;export let conVoz=true;export const ponerVoz=v=>{conVoz=v;if(!v)callar()};
export function iniciar(){ if(!A){A=new (window.AudioContext||window.webkitAudioContext)();master=A.createGain();master.gain.value=.9;const c=A.createDynamicsCompressor();master.connect(c).connect(A.destination);
  eco=A.createConvolver();const n=A.sampleRate*2.6,b=A.createBuffer(2,n,A.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.8)}eco.buffer=b;const g=A.createGain();g.gain.value=.5;eco.connect(g).connect(master)}A.resume()}
export function silencio(){if(amb){clearTimeout(amb.id);amb.g.gain.linearRampToValueAtTime(0,A.currentTime+.6);const s=amb.src;setTimeout(()=>s.forEach(x=>x.stop()),800);amb=null}callar()}
function nota(f,d=.4,{tipo='sine',v=.2,en=0,a=.008,hasta,pan=0,seco=false}={}){if(!A)return;const t=A.currentTime+en,o=A.createOscillator(),g=A.createGain(),p=A.createStereoPanner();o.type=tipo;o.frequency.setValueAtTime(f,t);if(hasta)o.frequency.exponentialRampToValueAtTime(hasta,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);p.pan.value=pan;o.connect(g).connect(p);p.connect(master);if(!seco)p.connect(eco);o.start(t);o.stop(t+d+.05)}
function ruido(d,{v=.3,f0=800,f1=200,q=.8,en=0,tipo='lowpass',a=.02}={}){if(!A)return;const t=A.currentTime+en,n=Math.ceil(A.sampleRate*d),b=A.createBuffer(1,n,A.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=b;f.type=tipo;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g);g.connect(master);g.connect(eco);s.start(t)}
const campana=(f,v=.2,en=0)=>{[[1,1,1.8],[2.01,.5,1.1],[2.99,.28,.7],[4.2,.16,.4]].forEach(([m,k,d])=>nota(f*m,d,{v:v*k,en}))};
export const NOTAS=[392,523.25,659.25,783.99];
export const S={
  toque:()=>nota(660,.09,{tipo:'triangle',v:.12,seco:true}),
  tecla:()=>{ruido(.05,{v:.3,f0:3000,f1:900,a:.002});nota(210,.06,{v:.15,seco:true})},
  polvo:()=>nota(1400+Math.random()*1500,.25,{v:.025}),
  mal:()=>{nota(180,.5,{tipo:'sawtooth',v:.12,hasta:85});nota(127,.6,{tipo:'sawtooth',v:.1,hasta:60})},
  bien:()=>[523,659,784,1046].forEach((f,i)=>campana(f,.11,i*.09)),
  sello:()=>{[392,523,659,784,1046,1318].forEach((f,i)=>campana(f,.12,i*.1));ruido(1.2,{v:.05,f0:6000,f1:2000,tipo:'highpass'})},
  clac:()=>{ruido(.12,{v:.8,f0:1800,f1:200,a:.002});nota(95,.25,{v:.45,hasta:50})},
  chirrido:()=>{for(let i=0;i<9;i++)nota(210+Math.random()*130,.22,{tipo:'sawtooth',v:.035,en:i*.14,hasta:180+Math.random()*220})},
  puerta:()=>{S.chirrido();ruido(2.2,{v:.5,f0:220,f1:70});nota(48,2.4,{v:.4})},
  trueno:()=>{ruido(.25,{v:.9,f0:4500,f1:600,a:.003});ruido(3.4,{v:.75,f0:420,f1:45,en:.1})},
  fuego:()=>ruido(.4,{v:.25,f0:700,f1:2600,tipo:'bandpass'}),
  soplo:()=>ruido(.6,{v:.35,f0:1800,f1:300,tipo:'bandpass'}),
  aparece:()=>{ruido(1.2,{v:.2,f0:300,f1:2200,tipo:'bandpass'});nota(110,1.2,{v:.12,hasta:440})},
  tic:()=>ruido(.03,{v:.18,f0:3600,f1:1800,tipo:'bandpass',q:4,a:.002}),
  gong:()=>campana(130,.4),
  campana:i=>campana(NOTAS[i],.28),
  uuh:(pan=0)=>{nota(420,1.3,{v:.15,a:.3,hasta:270,pan});nota(424,1.3,{v:.1,a:.3,hasta:262,pan})},
  risa:()=>{for(let i=0;i<5;i++)nota(520-i*35,.13,{tipo:'triangle',v:.16,en:i*.15,hasta:380-i*30})},
  victoria:()=>{[[392,523,659],[440,587,698],[523,659,784,1046]].forEach((c,i)=>c.forEach(f=>{campana(f,.12,i*.45);nota(f/2,1.3,{tipo:'triangle',v:.07,en:i*.45,a:.05})}))},
};
export function ambiente(){ if(!A||amb)return;const g=A.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(1,A.currentTime+3);g.connect(master);const src=[];
  const n=A.sampleRate*6,b=A.createBuffer(1,n,A.sampleRate),x=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=(l+.02*(Math.random()*2-1))/1.02;x[i]=l*3.2}for(let i=0;i<8000;i++){const k=i/8000;x[i]=x[i]*k+x[n-8000+i]*(1-k)}const s=A.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=(n-8000)/A.sampleRate;const f=A.createBiquadFilter();f.type='bandpass';f.frequency.value=340;f.Q.value=1.4;const lfo=A.createOscillator(),lg=A.createGain();lfo.frequency.value=.09;lg.gain.value=190;lfo.connect(lg).connect(f.frequency);const vg=A.createGain();vg.gain.value=.5;s.connect(f).connect(vg).connect(g);
  s.start();lfo.start();src.push(s,lfo);for(const q of[55,82.6,65.4]){const o=A.createOscillator(),og=A.createGain(),m=A.createOscillator(),mg=A.createGain();o.type='triangle';o.frequency.value=q;og.gain.value=.035;m.frequency.value=.04+Math.random()*.06;mg.gain.value=.025;m.connect(mg).connect(og.gain);o.connect(og).connect(g);o.start();m.start();src.push(o,m)}
  amb={g,src};const extra=()=>{if(!amb)return;const r=Math.random();if(r<.35)S.chirrido();else if(r<.6)[0,.45,.75].forEach(en=>{nota(95,.14,{v:.3,en,hasta:60});ruido(.07,{v:.2,f0:500,f1:120,en,a:.003})});else if(r<.8){nota(390,.5,{v:.05,a:.12,hasta:345});nota(380,.9,{v:.05,a:.12,en:.7,hasta:330})}else S.uuh(Math.random()*2-1);amb.id=setTimeout(extra,14000+Math.random()*16000)};amb.id=setTimeout(extra,9000)}
let voces=[];const cargar=()=>{voces=speechSynthesis.getVoices().filter(v=>/^es/i.test(v.lang))};if('speechSynthesis' in window){cargar();speechSynthesis.onvoiceschanged=cargar}
export function callar(){if('speechSynthesis' in window)speechSynthesis.cancel()}
export function hablar(t,tono=.55,vel=.95){if(!conVoz||!('speechSynthesis' in window))return;callar();const u=new SpeechSynthesisUtterance(t.replace(/[«»]/g,''));u.lang='es-ES';const v=voces.find(x=>/es[-_]ES/i.test(x.lang))||voces[0];if(v)u.voice=v;u.pitch=tono;u.rate=vel;speechSynthesis.speak(u)}
