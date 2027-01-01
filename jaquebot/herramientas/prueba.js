/* comprueba el motor: nº de jugadas legales (perft) con valores conocidos y comparación con chess.js si está instalado */
const M=require('../motor.js');
const pf=(p,d)=>{const l=p.legales();if(d===1)return l.length;let n=0;for(const m of l){p.haz(m);n+=pf(p,d-1);p.des()}return n};
const C=[[M.INI,4,197281],['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',3,97862],['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',5,674624],['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',4,422333],['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',3,62379]];
let mal=0;for(const[f,d,n]of C){const p=new M.Pos(f),x=pf(p,d);if(x!==n||p.fen()!==f)mal++;console.log(x===n?'bien':'MAL',x,n)}
try{const{Chess}=require(process.env.CHESSJS||'chess.js');for(let g=0;g<60;g++){const c=new Chess(),p=new M.Pos();for(let i=0;i<160;i++){const a=c.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||'')).sort().join(),l=p.legales(),b=l.map(m=>p.uci(m)).sort().join();if(a!==b){mal++;console.log('DIFERENTE',p.fen());break}
 const fin=p.estado();if((c.isCheckmate()!==(fin==='mate'))||(c.isStalemate()!==(fin==='ahogado'))||(c.isThreefoldRepetition()&&!fin)||(c.isInsufficientMaterial()&&!fin)){mal++;console.log('FINAL',fin,p.fen())}if(!l.length||c.isGameOver())break;const m=l[Math.random()*l.length|0];c.move(p.uci(m).length>4?{from:p.uci(m).slice(0,2),to:p.uci(m).slice(2,4),promotion:p.uci(m)[4]}:{from:p.uci(m).slice(0,2),to:p.uci(m).slice(2,4)});p.haz(m);
 const q=new M.Pos(p.fen());if(q.A!==p.A||q.Z!==p.Z){mal++;console.log('HUELLA',p.fen());break}}}console.log('60 partidas comparadas con chess.js')}catch(e){console.log('sin chess.js',e.message)}
console.log(mal?mal+' FALLOS':'TODO BIEN');process.exit(mal?1:0);
