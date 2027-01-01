/* JAQUEBOT · reglas completas del ajedrez e inteligencia artificial propia (sin librerías).
   Sirve igual en la página, en el worker (ia.js) y en node (herramientas). Casillas 0x88: fila*16+columna, fila 0 = fila 1 de las blancas. */
const Motor=(()=>{
 const P=1,N=2,B=3,R=4,Q=5,K=6,NEG=8,L=' PNBRQK',INI='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
 const dirN=[33,31,18,14,-33,-31,-18,-14],dirB=[17,15,-17,-15],dirR=[16,1,-16,-1],dirQ=[...dirB,...dirR],DIR=[,,dirN,dirB,dirR,dirQ,dirQ];
 const VAL=[0,100,320,332,500,930,0];
 /* azar fijo para las huellas de posición */
 let s0=0x2f6e2b1;const az=()=>{s0^=s0<<13;s0^=s0>>>17;s0^=s0<<5;return s0|0};
 const ZA=new Int32Array(16*128),ZB=new Int32Array(16*128);for(let i=0;i<2048;i++){ZA[i]=az();ZB[i]=az()}
 const ZT=[az(),az()],ZC=[...Array(16)].map(()=>[az(),az()]),ZE=[...Array(128)].map(()=>[az(),az()]);
 /* permisos de enroque que se pierden al tocar cada casilla */
 const MC=new Uint8Array(128).fill(15);MC[4]=12;MC[0]=13;MC[7]=14;MC[116]=3;MC[112]=7;MC[119]=11;
 const de=m=>m&127,a=m=>m>>7&127,cap=m=>m>>14&15,cor=m=>m>>18&7,esp=m=>m>>21&7; /* especial: 1 al paso, 2 enroque, 4 doble */
 const nom=s=>'abcdefgh'[s&7]+((s>>4)+1),cas=t=>(t.charCodeAt(0)-97)+((+t[1]-1)<<4);
 class Pos{
  constructor(fen=INI){this.b=new Uint8Array(128);this.pon(fen)}
  pon(fen){const[f,t='w',c='-',e='-',h=0,n=1]=fen.split(' ');this.b.fill(0);this.rey=[-1,-1];let r=7,x=0;for(const ch of f){if(ch==='/'){r--;x=0}else if(ch>'0'&&ch<'9')x+=+ch;else{const k=L.indexOf(ch.toUpperCase()),neg=ch===ch.toLowerCase(),s=r*16+x++;this.b[s]=k|(neg?8:0);if(k===K)this.rey[neg?1:0]=s}}
   this.t=t==='b'?1:0;this.c=(c.includes('K')?1:0)|(c.includes('Q')?2:0)|(c.includes('k')?4:0)|(c.includes('q')?8:0);this.ep=e==='-'?-1:cas(e);this.h=+h;this.n=+n;this.pila=[];
   let A=0,Z=0;for(let s=0;s<128;s++)if(!(s&136)&&this.b[s]){A^=ZA[this.b[s]*128+s];Z^=ZB[this.b[s]*128+s]}if(this.t){A^=ZT[0];Z^=ZT[1]}A^=ZC[this.c][0];Z^=ZC[this.c][1];if(this.ep>=0){A^=ZE[this.ep][0];Z^=ZE[this.ep][1]}this.A=A;this.Z=Z;return this}
  fen(){let f='';for(let r=7;r>=0;r--){let v=0;for(let x=0;x<8;x++){const p=this.b[r*16+x];if(!p)v++;else{if(v)f+=v;v=0;const l=L[p&7];f+=p&8?l.toLowerCase():l}}if(v)f+=v;if(r)f+='/'}const c=(this.c&1?'K':'')+(this.c&2?'Q':'')+(this.c&4?'k':'')+(this.c&8?'q':'');return`${f} ${this.t?'b':'w'} ${c||'-'} ${this.ep<0?'-':nom(this.ep)} ${this.h} ${this.n}`}
  /* ¿ataca el bando q la casilla s? */
  ataca(s,q){const b=this.b,o=q?8:0,d=q?16:-16;let x=s+d+1;if(!(x&136)&&b[x]===(P|o))return true;x=s+d-1;if(!(x&136)&&b[x]===(P|o))return true;
   for(let i=0;i<8;i++){x=s+dirN[i];if(!(x&136)&&b[x]===(N|o))return true;x=s+dirQ[i];if(!(x&136)&&b[x]===(K|o))return true}
   for(let i=0;i<8;i++){const g=dirQ[i],k=i<4?B:R;x=s+g;while(!(x&136)){const p=b[x];if(p){if(p===(k|o)||p===(Q|o))return true;break}x+=g}}return false}
  jaque(q=this.t){const k=this.rey[q];return k>=0&&this.ataca(k,q^1)}
  pseudo(soloCap){const b=this.b,t=this.t,o=t?8:0,l=[],ad=t?-16:16,f2=t?6:1,f8=t?0:7;
   for(let s=0;s<120;s++){if(s&136){s+=7;continue}const p=b[s];if(!p||(p&8)!==o)continue;const k=p&7;
    if(k===P){const mete=(x,c,e)=>{if(x>>4===f8){for(const q of soloCap?[Q]:[Q,N,R,B])l.push(s|x<<7|c<<14|q<<18)}else l.push(s|x<<7|c<<14|e<<21)};
     let x=s+ad;if(!(x&136)&&!b[x]){if(!soloCap||x>>4===f8)mete(x,0,0);if(!soloCap&&s>>4===f2&&!b[x+ad])mete(x+ad,0,4)}
     for(const d of[ad-1,ad+1]){x=s+d;if(x&136)continue;const c=b[x];if(c&&(c&8)!==o)mete(x,c,0);else if(!c&&x===this.ep)mete(x,P|(o^8),1)}continue}
    const D=DIR[k],larga=k>=B&&k<=Q;for(let i=0;i<D.length;i++){let x=s+D[i];while(!(x&136)){const c=b[x];if(c){if((c&8)!==o)l.push(s|x<<7|c<<14);break}if(!soloCap)l.push(s|x<<7);if(!larga)break;x+=D[i]}}
    if(k===K&&!soloCap){const z=t?112:0;if(s===z+4&&!this.ataca(s,t^1)){if(this.c&(t?4:1)&&!b[z+5]&&!b[z+6]&&b[z+7]===(R|o)&&!this.ataca(z+5,t^1))l.push(s|(z+6)<<7|2<<21);if(this.c&(t?8:2)&&!b[z+3]&&!b[z+2]&&!b[z+1]&&b[z]===(R|o)&&!this.ataca(z+3,t^1))l.push(s|(z+2)<<7|2<<21)}}}
   return l}
  haz(m){const b=this.b,f=m&127,x=m>>7&127,c=m>>14&15,q=m>>18&7,e=m>>21&7,p=b[f],o=p&8;this.pila.push(m,this.c,this.ep,this.h,this.A,this.Z);let A=this.A,Z=this.Z;
   A^=ZA[p*128+f];Z^=ZB[p*128+f];if(c){const y=e===1?x+(o?16:-16):x;A^=ZA[c*128+y];Z^=ZB[c*128+y];b[y]=0;if((c&7)===K)this.rey[c>>3]=-1}
   const np=q?q|o:p;b[f]=0;b[x]=np;A^=ZA[np*128+x];Z^=ZB[np*128+x];if((p&7)===K)this.rey[o?1:0]=x;
   if(e===2){const z=x&112,cr=(x&7)===6,d=z+(cr?7:0),h=z+(cr?5:3),r=R|o;b[d]=0;b[h]=r;A^=ZA[r*128+d]^ZA[r*128+h];Z^=ZB[r*128+d]^ZB[r*128+h]}
   A^=ZC[this.c][0];Z^=ZC[this.c][1];this.c&=MC[f]&MC[x];A^=ZC[this.c][0];Z^=ZC[this.c][1];if(this.ep>=0){A^=ZE[this.ep][0];Z^=ZE[this.ep][1]}this.ep=-1;
   if(e===4){const y=(f+x)>>1,en=P|(o^8);if((!(x+1&136)&&b[x+1]===en)||(!(x-1&136)&&b[x-1]===en)){this.ep=y;A^=ZE[y][0];Z^=ZE[y][1]}}
   this.h=c||(p&7)===P?0:this.h+1;if(o)this.n++;this.t^=1;this.A=A^ZT[0];this.Z=Z^ZT[1]}
  des(){const g=this.pila,b=this.b;this.Z=g.pop();this.A=g.pop();this.h=g.pop();this.ep=g.pop();this.c=g.pop();const m=g.pop(),f=m&127,x=m>>7&127,c=m>>14&15,q=m>>18&7,e=m>>21&7;this.t^=1;const o=this.t?8:0;if(o)this.n--;
   const p=q?P|o:b[x];b[x]=0;b[f]=p;if((p&7)===K)this.rey[this.t]=f;if(c){const y=e===1?x+(o?16:-16):x;b[y]=c;if((c&7)===K)this.rey[c>>3]=y}
   if(e===2){const z=x&112,cr=(x&7)===6;b[z+(cr?7:0)]=R|o;b[z+(cr?5:3)]=0}return m}
  legales(){const t=this.t,l=[];for(const m of this.pseudo()){if((m>>14&7)===K)continue;this.haz(m);if(!(this.rey[t]>=0&&this.ataca(this.rey[t],t^1)))l.push(m);this.des()}return l}
  /* pasar turno: lo usan la búsqueda y las misiones en las que solo mueve el jugador */
  pasa(){this.pila.push(0,this.c,this.ep,this.h,this.A,this.Z);if(this.ep>=0){this.A^=ZE[this.ep][0];this.Z^=ZE[this.ep][1]}this.ep=-1;this.t^=1;this.A^=ZT[0];this.Z^=ZT[1];this.h++}
  despasa(){const g=this.pila;this.Z=g.pop();this.A=g.pop();this.h=g.pop();this.ep=g.pop();this.c=g.pop();g.pop();this.t^=1}
  repes(){const g=this.pila;let n=1;for(let i=g.length-12,k=2;i>=0&&k<=this.h;i-=12,k+=2)if(g[i+4]===this.A&&g[i+5]===this.Z)n++;return n}
  poco(){let n=0,al=[];for(let s=0;s<128;s++){if(s&136)continue;const k=this.b[s]&7;if(!k||k===K)continue;if(k===P||k===R||k===Q)return false;n++;al.push([k,(s>>4)+(s&7)&1])}return n<2||al.every(x=>x[0]===B&&x[1]===al[0][1])}
  estado(){const l=this.legales();if(!l.length)return this.jaque()?'mate':'ahogado';if(this.h>=100)return'50';if(this.repes()>=3)return'repe';if(this.rey[0]>=0&&this.rey[1]>=0&&this.poco())return'poco';return''}
  /* notación española: P no se escribe, C caballo, A alfil, T torre, D dama, R rey */
  san(m){const l=this.legales(),f=m&127,x=m>>7&127,k=this.b[f]&7,e=m>>21&7;let r;if(e===2)r=(x&7)===6?'O-O':'O-O-O';else{r=k===P?'':' PCATDR'[k];if(k!==P){const ot=l.filter(y=>y!==m&&(y>>7&127)===x&&this.b[y&127]===this.b[f]);if(ot.length){if(!ot.some(y=>(y&7)===(f&7)))r+=nom(f)[0];else if(!ot.some(y=>(y>>4&7)===(f>>4)))r+=nom(f)[1];else r+=nom(f)}}else if(m>>14&15)r+=nom(f)[0];r+=(m>>14&15?'x':'')+nom(x);if(m>>18&7)r+='='+' PCATDR'[m>>18&7]}
   this.haz(m);if(this.jaque())r+=this.legales().length?'+':'#';this.des();return r}
  uci(m){return nom(m&127)+nom(m>>7&127)+(m>>18&7?' pnbrqk'[m>>18&7]:'')}
  deUci(u){return this.legales().find(m=>this.uci(m)===u)||0}
 }
 /* ---------- valoración ---------- */
 const T=t=>t.trim().split(/\s+/).map(Number),PST=[,
  T(`0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 22 22 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -22 -22 10 10 5 0 0 0 0 0 0 0 0`),
  T(`-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -36 -30 -30 -30 -30 -36 -50`),
  T(`-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 8 0 0 0 0 8 -10 -20 -10 -14 -10 -10 -14 -10 -20`),
  T(`0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 2 6 6 2 0 0`),
  T(`-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20`),
  T(`-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 -5 -10 -10 -5 20 20 20 32 12 -5 0 10 34 20`)],
  RF=T(`-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50`);
 const TB=new Int16Array(16*128),TF=new Int16Array(16*128);for(let k=1;k<7;k++)for(let s=0;s<128;s++)if(!(s&136)){const bl=(7-(s>>4))*8+(s&7),ng=(s>>4)*8+(s&7);TB[k*128+s]=VAL[k]+PST[k][bl];TB[(k|8)*128+s]=VAL[k]+PST[k][ng];TF[k*128+s]=k===K?RF[bl]:k===P?VAL[1]+(s>>4)*12-10:TB[k*128+s];TF[(k|8)*128+s]=k===K?RF[ng]:k===P?VAL[1]+(7-(s>>4))*12-10:TB[(k|8)*128+s]}
 const FASE=[0,0,1,1,2,4,0],MOV=[0,0,4,4,2,1,0],PAS=[0,5,10,20,38,65,105,0],cp=[new Int8Array(10),new Int8Array(10)],mn=[new Int8Array(10),new Int8Array(10)];
 function valora(p){const b=p.b;let me=0,fi=0,fa=0,al=[0,0];cp[0].fill(0);cp[1].fill(0);mn[0].fill(9);mn[1].fill(9);
  for(let s=0;s<120;s++){if(s&136){s+=7;continue}const c=b[s];if((c&7)===P){const q=c>>3,x=(s&7)+1,r=q?7-(s>>4):s>>4;cp[q][x]++;if(r<mn[q][x])mn[q][x]=r}}
  for(let s=0;s<120;s++){if(s&136){s+=7;continue}const c=b[s];if(!c)continue;const k=c&7,q=c>>3,g=q?-1:1,x=(s&7)+1;let e=0,ef=0;fa+=FASE[k];
   if(k===P){const r=q?7-(s>>4):s>>4;if(cp[q][x]>1){e-=7;ef-=12}if(!cp[q][x-1]&&!cp[q][x+1]){e-=11;ef-=14}let pas=true;for(let y=s+(q?-16:16);!(y&136);y+=q?-16:16)for(let d=-1;d<2;d++)if(!(y+d&136)&&b[y+d]===(P|(q?0:8)))pas=false;if(pas){e+=PAS[r]>>1;ef+=PAS[r]}}
   else if(k===K){let esc=0;const d=q?-16:16;for(let i=-1;i<2;i++){const y=s+d+i;if(!(y&136)&&b[y]===(P|c&8))esc++}e+=esc*9}
   else{if(k===B)al[q]++;const D=DIR[k];let n=0;if(k===N){for(let i=0;i<8;i++){const y=s+D[i];if(!(y&136)&&(!b[y]||(b[y]&8)!==(c&8)))n++}}else for(let i=0;i<D.length;i++){let y=s+D[i];while(!(y&136)){n++;if(b[y])break;y+=D[i]}}
    e+=MOV[k]*n;ef+=MOV[k]*n;if(k===R&&!cp[q][x]){e+=cp[q^1][x]?10:20;ef+=10}}
   me+=g*(TB[c*128+s]+e);fi+=g*(TF[c*128+s]+ef)}
  if(al[0]>1){me+=28;fi+=42}if(al[1]>1){me-=28;fi-=42}if(fa>24)fa=24;let v=(me*fa+fi*(24-fa))/24;
  /* para rematar: arrinconar al rey que va perdiendo */
  if(fa<9&&Math.abs(v)>350&&p.rey[0]>=0&&p.rey[1]>=0){const q=v>0?1:0,r=p.rey[q],o=p.rey[q^1],c=Math.max(3-(r&7),(r&7)-4)+Math.max(3-(r>>4),(r>>4)-4),d=Math.abs((r&7)-(o&7))+Math.abs((r>>4)-(o>>4));v+=(q?1:-1)*(c*12+(14-d)*5)}
  v|=0;return(p.t?-v:v)+8}
 /* ---------- búsqueda ---------- */
 const MATE=30000,TAM=1<<18,tA=new Int32Array(TAM),tM=new Int32Array(TAM),tV=new Int16Array(TAM),tD=new Int8Array(TAM),tF=new Uint8Array(TAM);
 let nodos=0,fin=0,para=false,kil=[],his=new Int32Array(16*128);
 const ahora=()=>typeof performance!=='undefined'?performance.now():Date.now();
 const puntua=(p,l,tm,pl)=>{const v=new Int32Array(l.length);for(let i=0;i<l.length;i++){const m=l[i],c=m>>14&7;v[i]=m===tm?1e9:c?1e7+VAL[c]*16-VAL[p.b[m&127]&7]+(c===K?1e6:0):(m>>18&7)===Q?9e6:kil[pl]&&kil[pl][0]===m?8e6:kil[pl]&&kil[pl][1]===m?7e6:his[p.b[m&127]*128+(m>>7&127)]}return v};
 const saca=(l,v,i)=>{let k=i;for(let j=i+1;j<l.length;j++)if(v[j]>v[k])k=j;if(k!==i){const a1=l[i],b1=v[i];l[i]=l[k];v[i]=v[k];l[k]=a1;v[k]=b1}return l[i]};
 function quieta(p,al,be,pl){if((++nodos&1023)===0&&ahora()>fin)para=true;if(para)return 0;const t=p.t,jq=pl<40&&p.jaque();let v=-MATE+pl;if(!jq){v=valora(p);if(v>=be)return v;if(v>al)al=v}
  const l=p.pseudo(!jq),pt=puntua(p,l,0,99);let n=0;for(let i=0;i<l.length;i++){const m=saca(l,pt,i);if(!jq&&v+VAL[m>>14&7]+(m>>18&7?800:0)+160<al)continue;p.haz(m);if(p.rey[t]>=0&&p.ataca(p.rey[t],t^1)){p.des();continue}n++;const r=-quieta(p,-be,-al,pl+1);p.des();if(para)return 0;if(r>v)v=r;if(r>al)al=r;if(al>=be)break}return v}
 function busca(p,d,al,be,pl,nulo){if(pl&&(p.h>=100||p.repes()>1))return 0;const t=p.t,jq=p.jaque();if(jq)d++;if(d<=0||pl>60)return quieta(p,al,be,pl);if((++nodos&1023)===0&&ahora()>fin)para=true;if(para)return 0;
  const ix=p.A&TAM-1,pv=be-al>1;let tm=0;if(tA[ix]===p.Z){tm=tM[ix];if(tD[ix]>=d&&pl&&!pv){let v=tV[ix];if(v>MATE-200)v-=pl;else if(v<-MATE+200)v+=pl;const f=tF[ix];if(f===1||(f===2&&v>=be)||(f===3&&v<=al))return v}}
  let est=0;if(!jq&&!pv){est=valora(p);if(d<3&&est-130*d>=be&&Math.abs(be)<9000)return est;if(nulo&&d>2&&est>=be){let gr=false;const o=t?8:0;for(let s=0;s<120;s++)if(!(s&136)){const c=p.b[s];if(c&&(c&8)===o&&(c&7)>P&&(c&7)<K){gr=true;break}}if(gr){p.pasa();const r=-busca(p,d-3-(d>6?1:0),-be,-be+1,pl+1,false);p.despasa();if(para)return 0;if(r>=be&&r<9000)return r}}}
  const l=p.pseudo(),pt=puntua(p,l,tm,pl);let n=0,me=0,v=-MATE-1,a0=al;
  for(let i=0;i<l.length;i++){const m=saca(l,pt,i),tr=!(m>>14&15)&&!(m>>18&7);p.haz(m);if(p.rey[t]>=0&&p.ataca(p.rey[t],t^1)){p.des();continue}n++;let r;
   if(n===1)r=-busca(p,d-1,-be,-al,pl+1,true);else{let q=0;if(d>2&&n>3&&tr&&!jq&&!p.jaque())q=n>12&&d>4?2:1;r=-busca(p,d-1-q,-al-1,-al,pl+1,true);if(q&&r>al)r=-busca(p,d-1,-al-1,-al,pl+1,true);if(r>al&&r<be)r=-busca(p,d-1,-be,-al,pl+1,true)}
   p.des();if(para)return 0;if(r>v){v=r;me=m;if(r>al){al=r;if(al>=be){if(tr){const k=kil[pl]||(kil[pl]=[0,0]);if(k[0]!==m){k[1]=k[0];k[0]=m}his[p.b[m&127]*128+(m>>7&127)]+=d*d}break}}}}
  if(!n)return jq?-MATE+pl:0;let w=v;if(w>MATE-200)w+=pl;else if(w<-MATE+200)w-=pl;tA[ix]=p.Z;tM[ix]=me;tV[ix]=w;tD[ix]=d;tF[ix]=v>=be?2:v>a0?1:3;return v}
 /* mejor jugada: {m,v (a favor de quien mueve),d,lista con la nota de cada jugada si se pide} */
 function piensa(p,{ms=500,prof=30,lista=false}={}){nodos=0;para=false;fin=ahora()+ms;kil=[];for(let i=0;i<his.length;i++)his[i]>>=3;const l=p.legales();if(!l.length)return{m:0,v:0,d:0,lista:[]};let ord=l.map(m=>({m,v:0})),res={m:l[0],v:0,d:0,lista:ord};
  for(let d=1;d<=prof;d++){const nu=[];let al=-MATE,ok=true;for(const o of ord){p.haz(o.m);let r;if(lista||!nu.length)r=-busca(p,d-1,-MATE,lista?MATE:-al,1,true);else{r=-busca(p,d-1,-al-1,-al,1,true);if(!para&&r>al)r=-busca(p,d-1,-MATE,-al,1,true)}p.des();if(para){ok=false;break}nu.push({m:o.m,v:r});if(r>al)al=r}
   if(!ok){if(nu.length&&!lista){const g=nu.reduce((x,y)=>y.v>x.v?y:x);if(g.v>res.v||d===1)res={...res,m:g.m,v:g.v}}break}
   nu.sort((x,y)=>y.v-x.v);ord=nu;res={m:nu[0].m,v:nu[0].v,d,lista:nu};if(Math.abs(nu[0].v)>MATE-100&&d>=MATE-Math.abs(nu[0].v))break;if(l.length===1&&!lista&&d>3)break}
  res.nodos=nodos;return res}
 const olvida=()=>{tA.fill(0);tM.fill(0);his.fill(0)};
 /* 15 niveles: [profundidad, tiempo, ruido en la nota, probabilidad de jugar al azar] */
 const NIV=[,[1,150,260,.55],[1,150,210,.36],[1,200,160,.22],[2,250,130,.15],[2,250,100,.09],[3,300,80,.05],[3,350,58,.025],[4,400,42,0],[4,500,28,0],[5,600,18,0],[6,800,9,0],[7,1100,4,0],[9,1500,0,0],[12,2200,0,0],[30,3500,0,0]];
 function juega(p,nivel,rnd=Math.random){const[d,ms,ru,az1]=NIV[Math.max(1,Math.min(15,nivel))],l=p.legales();if(!l.length)return{m:0,v:0};if(az1&&rnd()<az1){const m=l[rnd()*l.length|0];return{m,v:0}}
  const r=piensa(p,{ms,prof:d,lista:ru>0});if(!ru)return r;let b=null;for(const o of r.lista){const v=o.v+(rnd()+rnd()-1)*ru;if(!b||v>b.v)b={m:o.m,v}}return b}
 /* mate forzado en n jugadas del que mueve: devuelve las jugadas que lo consiguen */
 function mates(p,n){const r=[];for(const m of p.legales()){p.haz(m);if(cae(p,n-1))r.push(m);p.des()}return r}
 function cae(p,n){const l=p.legales();if(!l.length)return p.jaque();if(!n)return false;for(const m of l){p.haz(m);const ok=p.legales().some(x=>{p.haz(x);const y=cae(p,n-1);p.des();return y});p.des();if(!ok)return false}return true}
 return{Pos,P,N,B,R,Q,K,INI,VAL,MATE,NIV,de,a,cap,cor,esp,nom,cas,valora,piensa,juega,mates,cae,olvida}
})();
if(typeof module!=='undefined')module.exports=Motor;
