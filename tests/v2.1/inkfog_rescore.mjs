import fs from 'fs';
import { makeIsland, PTS } from '/home/claude/cozyplay/src/games/inkfog-isles/island.js';
const rows=JSON.parse(fs.readFileSync(new URL('./inkfog_rows.json', import.meta.url)));const out=[];
for(const [f,s,cp,lp,w,dk] of rows){const i=makeIsland(s),C=i.cnt[2],L=i.cnt[3],wp=i.disc.reduce((a,d)=>a+d.pts,0),avg=wp/i.disc.length;
 const max=C*PTS.coast+L*PTS.land+wp, got=cp/100*C*PTS.coast+lp/100*L*PTS.land+w*avg;
 out.push([f,s,dk?'docked':'towed',cp,lp,w,(got/max*100).toFixed(1)]);}
for(const r of out)console.log(r.join('\t'));
const v=out.filter(r=>r[2]==='docked').map(r=>+r[6]).sort((a,b)=>a-b);console.log('docked n',v.length,'min',v[0],'median',v[v.length>>1],'max',v[v.length-1]);
