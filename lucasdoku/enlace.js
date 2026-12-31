/* LUCASDOKU · conexión entre los dos jugadores.
   1) directa entre móviles (WebRTC). 2) si la red no la permite, por un relé público de internet (MQTT por WebSocket),
   con los mensajes cifrados: la clave sale de los datos que los dos intercambian por el Apps Script.
   Cada mensaje va numerado y se reenvía hasta que el otro confirma, así que se puede pasar de una vía a otra sin perder nada. */
const Enlace=(()=>{
 const RELES=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt'],T8=new TextEncoder(),D8=new TextDecoder();
 const cose=(...l)=>{const r=new Uint8Array(l.reduce((s,a)=>s+a.length,0));let i=0;for(const a of l){r.set(a,i);i+=a.length}return r},txt=s=>{const b=T8.encode(s);return cose([b.length>>8,b.length&255],b)};
 const paq=(tipo,...l)=>{const c=cose(...l),n=[];let x=c.length;do{let b=x&127;x>>=7;if(x)b|=128;n.push(b)}while(x);return cose([tipo],n,c)};
 /* cliente MQTT mínimo: conectar, escuchar un canal y publicar en otro */
 function mqtt(url,oye,habla,llega,listo){let ws,ok=false,fin=false,pin,resto=new Uint8Array(0);
  function abre(){if(fin)return;try{ws=new WebSocket(url,'mqtt')}catch(e){return}ws.binaryType='arraybuffer';ws.onopen=()=>ws.send(paq(0x10,txt('MQTT'),[4,2,0,60],txt('ld'+Math.random().toString(36).slice(2,14))));
   ws.onclose=()=>{ok=false;clearInterval(pin);resto=new Uint8Array(0);if(!fin)setTimeout(abre,2500)};
   ws.onmessage=e=>{resto=cose(resto,new Uint8Array(e.data));for(;;){let i=1,n=0,m=1,b;if(resto.length<2)return;do{if(i>=resto.length)return;b=resto[i++];n+=(b&127)*m;m*=128}while(b&128);if(resto.length<i+n)return;const t=resto[0]>>4,c=resto.slice(i,i+n);resto=resto.slice(i+n);
    if(t===2)ws.send(paq(0x82,[0,1],txt(oye),[0]));else if(t===9){ok=true;pin=setInterval(()=>{try{ws.send(paq(0xC0))}catch(e){}},30000);listo()}else if(t===3){const l=c[0]<<8|c[1];llega(c.slice(2+l))}}}}
  abre();return{get ok(){return ok&&ws.readyState===1},manda(d){ws.send(paq(0x30,txt(habla),d))},cierra(){fin=true;clearInterval(pin);try{ws.close()}catch(e){}}}}
 function nuevo({recibe,cae,bruto}){let rOido=null;let dc=null,R=[],clave=null,sal=[],ns=0,nr=0,buf=new Map(),ultTx=0,ultRx=0,vivo=true;
  const sha=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',T8.encode(s)));
  async function tx(m,todas){if(!vivo)return;ultTx=Date.now();const s=JSON.stringify({a:nr,m}),d=dc&&dc.readyState==='open';if(d)try{dc.send(s)}catch(e){}
   if((!d||todas)&&clave&&R.some(r=>r.ok)){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},clave,T8.encode(s))),p=cose(iv,c);for(const r of R)if(r.ok)try{r.manda(p)}catch(e){}}}
  function rx(s){if(!vivo)return;let f;try{f=JSON.parse(s)}catch(e){return}if(!f||!Array.isArray(f.m))return;ultRx=Date.now();sal=sal.filter(x=>x[0]>=f.a);for(const x of f.m)if(Array.isArray(x)&&x[0]>=nr&&x[0]<nr+500)buf.set(x[0],x[1]);const l=[];while(buf.has(nr)){l.push(buf.get(nr));buf.delete(nr++)}if(f.m.length)tx([]);for(const o of l)if(vivo)recibe(o)}
  const reenvia=()=>{if(sal.length)tx(sal.map(x=>[x[0],x[1]]),true)};
  const reloj=setInterval(()=>{const t=Date.now();if(sal.length&&t-sal[0][2]>1200){sal[0][2]=t;reenvia()}else if(t-ultTx>3000)tx([],t-ultRx>5000);if(ultRx&&t-ultRx>25000)cae()},400);
  return{directo(c){dc=c;c.onopen=reenvia;c.onmessage=e=>rx(e.data)},
   async rele(oferta,respuesta,rol){const k=await sha('clave|'+oferta+'|'+respuesta),h=[...await sha('canal|'+oferta+'|'+respuesta)].slice(0,16).map(b=>b.toString(16).padStart(2,'0')).join('');clave=await crypto.subtle.importKey('raw',k,'AES-GCM',false,['encrypt','decrypt']);if(!vivo)return;
    const llega=async(p,i)=>{try{const b=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:p.slice(0,12)},clave,p.slice(12)));if(!vivo)return;rOido=R[i];if(b[0]===1){ultRx=Date.now();bruto&&bruto(b)}else rx(D8.decode(b))}catch(e){}};R=RELES.map((u,i)=>mqtt(u,`lucasdoku/${h}/${1-rol}`,`lucasdoku/${h}/${rol}`,p=>llega(p,i),reenvia))},
   /* voz: sin confirmar ni repetir, y solo por el relé por el que se ha oído al otro */
   async crudo(b){const r=rOido&&rOido.ok?rOido:R.find(x=>x.ok);if(!vivo||!clave||!r)return;const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},clave,b));try{r.manda(cose(iv,c))}catch(e){}},
   manda(o){sal.push([ns++,o,Date.now()]);const x=sal.at(-1);tx([[x[0],x[1]]])},
   get oido(){return ultRx>0},get via(){return dc&&dc.readyState==='open'?'directa':R.some(r=>r.ok)?'rele':''},
   cierra(ms=0){clearInterval(reloj);setTimeout(()=>{vivo=false;R.forEach(r=>r.cierra());try{dc&&dc.close()}catch(e){}},ms)}}}
 return{nuevo}
})();
