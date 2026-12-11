import * as L from '/home/claude/cozyplay/src/games/snail-knight/logic.js';
let dup=0,n=0;
for(let seed=1;seed<=3000;seed++){for(const st of [L.newGame(seed),L.newDaily?L.newDaily(20261200+seed%28):null]){if(!st)continue;
 for(const d of [50,300,900,2000,5000]){const f=L.makeFork(st,d);n++;const k=f.routes.map(r=>r.b+':'+r.d+':'+r.loot);if(new Set(k).size<k.length)dup++;}}}
console.log({forks:n,duplicates:dup});
