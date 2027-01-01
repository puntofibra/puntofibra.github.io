/* JAQUEBOT · arranque */
(()=>{const s=new URLSearchParams(location.search).get('sala');ir('inicio');if(s&&/^[A-Za-z]{4}$/.test(s)){history.replaceState(null,'',location.pathname);D2.invitado(s.toUpperCase())}
 /* el sonido solo puede empezar tras el primer toque */
 const a=()=>{try{AU.ctx();MUSICA.vol()}catch(e){}};addEventListener('pointerdown',a,{once:true});addEventListener('pointerup',a,{once:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){habla.calla();AU.a&&AU.a.suspend()}else AU.a&&AU.a.resume()});
 if(G.ses)C2.sube();
 if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
 /* si hay versión nueva publicada, se recarga sola cuando no se está jugando */
 const mira=async()=>{try{const v=(await(await fetch('version.json?'+Date.now(),{cache:'no-store'})).json()).v;if(v>VER&&pant==='inicio'&&$('#panel').hidden&&sessionStorage.v!=v){sessionStorage.v=v;location.reload()}}catch(e){}};setTimeout(mira,4000);setInterval(mira,6e5)})();
