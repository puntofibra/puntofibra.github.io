export const al=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
export const uno=l=>l[Math.floor(Math.random()*l.length)];
export const mezcla=l=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export const permutaciones=l=>l.length<2?[l]:l.flatMap((x,i)=>permutaciones([...l.slice(0,i),...l.slice(i+1)]).map(p=>[x,...p]));
