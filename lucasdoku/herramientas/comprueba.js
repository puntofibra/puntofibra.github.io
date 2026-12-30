const fs=require('fs'),M=require('../motor.js');const{N,D}=new Function(fs.readFileSync(__dirname+'/../niveles.js','utf8')+';return{N:NIVELES,D:DIARIOS}')();
let mal=0;for(const t of[...N,...D]){const n=Math.sqrt(t.length),r=[...t].map(Number),s=M.soluciones(n,r,3),l=M.resuelve(n,r);if(s.length!==1||!l||l.sol.join()!==s[0].join()||new Set(r).size!==n)mal++}
console.log(N.length,D.length,'mal:',mal,'repetidos:',N.length+D.length-new Set([...N,...D]).size);
