import { makeIsland, HARBOR } from '/home/claude/cozyplay/src/games/inkfog-isles/island.js';
const per=[],H=[];
for(let s=20260101;s<20260101+60;s++){const isl=makeIsland(s);const pts=[];
 for(let k=0;k<180;k++){const a=k/180*Math.PI*2;let r=114;while(r>5&&isl.height(Math.sin(a)*r,Math.cos(a)*r)<-2.4)r-=0.5;r+=6;pts.push([Math.sin(a)*r,Math.cos(a)*r]);}
 let P=0;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];P+=Math.hypot(a[0]-b[0],a[1]-b[1]);}
 const h=Math.min(...pts.map(p=>Math.hypot(p[0]-HARBOR.x,p[1]-HARBOR.z)));per.push(P);H.push(h);}
const st=v=>{v=[...v].sort((a,b)=>a-b);return `min ${v[0].toFixed(0)} med ${v[v.length>>1].toFixed(0)} max ${v[v.length-1].toFixed(0)}`};
console.log('ring perimeter (6 m off the shallows edge):',st(per));console.log('harbour to ring:',st(H));
const mpo=7.2/0.84; // metres per oil at full speed
console.log('metres per oil at full speed',mpo.toFixed(2),'tank 100 =',(100*mpo).toFixed(0),'m; 5 casks =',(60*mpo).toFixed(0),'m; hut =',(25*mpo).toFixed(0));
for(const tank of [100,70,60,50]){const lapCost=per.map((P,i)=>(P+2*H[i])/mpo);const ok=lapCost.filter(c=>c<=tank).length,okc=lapCost.filter(c=>c<=tank+60).length;
 const cov=per.map((P,i)=>Math.min(1,((tank+30)*mpo-2*H[i])/(2*P)));
 console.log(`tank ${tank}: lap affordable on tank alone ${ok}/60, with all 5 casks ${okc}/60; out-and-back coverage with half the casks: ${st(cov.map(x=>x*100))} %`);}
