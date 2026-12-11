/* Purrfect Cat Café — CozyPlay idle tycoon.
Debug API window.__game: state ('loading'|'title'|'playing'|'paused'|'rush'|'rushdone'), start(),
debugCoins(n), debugHearts(n), upgrade(i|'coffee'|'cake'|'tea'|'shake') (free), adoptCat(i) (free, 0-11),
spawnCustomer(), tick(sec) (fast-forward economy), petCat(i) (i-th owned cat), stats(), serve() (finish order),
unlockRoom(1|2), buyDecor(id), hire(0 barista|1 cleaner), branch(), startRush(), rushServe(), endRush(), away(sec) */
import{Ads}from '../_shared/ads.js';
import{LB}from '../_shared/leaderboard.js';
import{THREE,V,add,SPH,mat,BREEDS,DECOR,WALLS,makeCat,makePerson,buildStation,buildDecor,buildWorld,skyTex}from './world.js';
import{Sfx}from './audio.js';
import{createDaily}from '../_shared/daily.js';
import{nextGoal}from '../_shared/nextgoal.js';
const{abs,atan2,ceil,cos,exp,floor,hypot,log10,max,min,random,round,sign,sin}=Math;
let now=()=>Date.now();
let SLUG='cat-cafe',KEY='cozyplay.'+SLUG,URL_='https://cozyplay-games.pages.dev/'+SLUG+'/';
let $=id=>document.getElementById(id),txt=(id,v)=>{$(id).textContent=v},PI=Math.PI,RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
let pick=a=>a[random()*a.length|0],clamp=(v,a,b)=>max(a,min(b,v)),rnd=(a,b)=>a+random()*(b-a),avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
let SU=['','K','M','B','T','Qa','Qi'];
let fmt=n=>{n=floor(n);if(n<1000)return ''+n;let e=min(6,floor(log10(n)/3)),v=n/1000**e;return(v<10?v.toFixed(1):floor(v))+SU[e]};
let P=(d,f='none',s='#8a5a3c',w=1.6)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
let svg=b=>`<svg viewBox="0 0 24 24">${b}</svg>`;
let E=(x,y,rx,ry,f,s,w=1.6)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${s?` stroke="${s}" stroke-width="${w}"`:''}/>`;
let C=(x,y,r,f,s,w)=>E(x,y,r,r,f,s,w);
let B=(x,y,w,h,r,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
let IC={
coin:svg(C(12,12,10,'#ffc93c','#e09b1a',2)+C(12,12,5.5,'none','#fff3c4',2)),
heart:svg(P('M12 21s-8.5-5.3-8.5-11.2A4.6 4.6 0 0112 7a4.6 4.6 0 018.5 2.8C20.5 15.7 12 21 12 21z','#ff6f91','#e0456d',1.5)),
smile:svg(C(12,12,10,'#ffd36b','#e09b1a')+C(8.5,10,1.4,'#4a2f2a')+C(15.5,10,1.4,'#4a2f2a')+P('M7.5 14q4.5 4 9 0','none','#4a2f2a')),
cup:svg(P('M5 9h11v6a5 5 0 01-5 5h-1a5 5 0 01-5-5z','#fff')+P('M16 11h1.5a2.5 2.5 0 010 5H16')+P('M6.5 10h8','none','#b07a52',2.5)+P('M9 3c-1 1.5 1 2 0 3.5M12.5 3c-1 1.5 1 2 0 3.5','none','#d9c6b5',1.4)),
cake:svg(P('M3 13l16-5v11H3z','#f7c9a3','#a8754f')+P('M3 13l16-5v3.5L3 16z','#ffd6e0','#a8754f',1)+C(17,6,2.2,'#e63950')),
tea:svg(E(11,14,7,6,'#7fc4b8','#3a8a7a')+P('M17.5 12.5l4-3M4.5 11.5a3 3 0 00-1.5 5','none','#3a8a7a',2)+B(8,6,6,2.5,1,'#3a8a7a')+C(11,5,1.3,'#ffd36b')),
shake:svg(P('M6 9h12l-2 12H8z','#ff9fb2','#d65f7a')+P('M6 9a6 4 0 0112 0z','#fff','#e0c9c9',1)+P('M14 9l3-7','none','#5fb3e0',1.8)+C(12,5.6,1.3,'#e63950')),
sofa:svg(B(5,8,14,7,3,'#e57373')+B(2,11,5,8,2.5,'#d65f5f')+B(17,11,5,8,2.5,'#d65f5f')+B(6,13,12,5,2,'#ef8f8f')),
chef:svg(P('M7 13a4 4 0 01-.5-7.9A5 5 0 0112 3a5 5 0 015.5 2.1A4 4 0 0117 13v6H7z','#fff')+P('M7 16h10')),
house:svg(P('M3 11l9-7 9 7v9a1 1 0 01-1 1H4a1 1 0 01-1-1z','#ffd36b','#b07a1a')+B(9.5,14,5,7,1,'#c98a5e')),
list:svg(P('M7 4H5.5Q4 4 4 6v14q0 2 2 2h12q2 0 2-2V6q0-2-1.5-2H17','#fff')+B(8,2,8,4,1.5,'#7fc4b8')+P('M8 11h8M8 15h8M8 19h5','none','#c9a88a',1.8)),
gear:svg(`<circle cx="12" cy="12" r="7" fill="none" stroke="#8a5a3c" stroke-width="4" stroke-dasharray="3.2 2.3"/>`+C(12,12,5,'#ffd36b','#8a5a3c')+C(12,12,1.8,'#8a5a3c')),
trophy:svg(P('M7 3h10v5a5 5 0 01-10 0z','#ffc93c','#c98a1a')+P('M7 5H4a3 3 0 003 4M17 5h3a3 3 0 01-3 4M12 13v4','none','#c98a1a')+B(7.5,17,9,4,1.5,'#c98a5e')),
clock:svg(C(12,13,8.5,'#fff','#8b5cf6',2)+P('M12 8v5l3 2','none','#ec4899',2)+P('M9 2.5h6','none','#8b5cf6',2.4)),
share:svg(C(6,12,3,'#7fc4b8')+C(18,6,3,'#ff8fa3')+C(18,18,3,'#ffc93c')+P('M8.5 10.5l7-3.5M8.5 13.5l7 3.5')),
star:svg(P('M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5-4.9-4.6 6.6-.8z','#ffc93c','#e09b1a',1.3)),
};
let catSvg=d=>`<svg viewBox="0 0 64 64">${P('M12 30L14 8l14 12M52 30L50 8 36 20',d[5]==='point'?d[4]:d[2],'#4a2f2a',2)+E(32,36,22,19,d[2],'#4a2f2a',2)}${d[5]==='calico'?P('M38 18a16 14 0 0115 16c-7 0-12-7-15-16z',d[4],'none'):''}${d[5]==='tabby'?P('M27 18l1 6M32 17v7M37 18l-1 6','none','#0004',2.5):''}${E(32,45,10,7,d[5]==='point'?d[4]:d[3])+E(23,35,3.6,4.4,d[6])+E(41,35,3.6,4.4,d[6])+C(24.2,33.5,1.3,'#fff')+C(42.2,33.5,1.3,'#fff')+P('M30 41h4l-2 2z','#ff8fa3','#ff8fa3',1)+P('M32 43q-2 3-5 1M32 43q2 3 5 1','none','#4a2f2a',1.4)+E(17,42,3.5,2,'#ff9fb280')+E(47,42,3.5,2,'#ff9fb280')}</svg>`;
IC.cat=catSvg(BREEDS[0]);
let ic=k=>`<i data-i>${IC[k]}</i>`;
document.querySelectorAll('i[data-i]').forEach(e=>{e.innerHTML=IC[e.dataset.i]});
let ST=[
{n:'Coffee Machine',base:2,t:3,unlock:0,c0:8},{n:'Cake Display',base:14,t:5,unlock:150,c0:100},
{n:'Tea Bar',base:80,t:7,unlock:2500,c0:1500},{n:'Milkshake Blender',base:450,t:9,unlock:30000,c0:18000}];
let SIC=['cup','cake','tea','shake'],SNAME=['coffee','cake','tea','shake'];
let STAFF=[{n:'Barista',d:'Brews every order for you',c:[150,6000,150000],lv:['Trainee','Senior','Master']},{n:'Cleaner',d:'Clears tables so guests can sit',c:[400,25000],lv:['Helper','Pro']}];
let ROOMS=[{n:'Cozy Café'},{n:'Garden Terrace',cost:25000,m:1.5,d:'Sunny seats & flower beds'},{n:'Rooftop Lounge',cost:400000,m:2,d:'Lanterns and sunset views'}];
let WCOST=[0,100,600,3000,15000,80000];
let PERS={Playful:[1,1,5,1,1,3],Sleepy:[6,2,.5,1,1,1],Curious:[1,1,1,5,1,3],Cuddly:[1,2,1,1,6,1],Sassy:[2,5,1,2,1,2],Gentle:[2,1,1,1,4,2]};
let PDESC={Playful:'Chases the yarn ball all day',Sleepy:'Naps in the comfiest spot',Curious:'Loves high shelves & windows',Cuddly:'Visits every guest for pets',Sassy:'Kneads with attitude',Gentle:'Calms guests for extra tips'};
let RANKS=[['Bronze',0,'#cd7f32'],['Silver',5e4,'#8a96a3'],['Gold',1e6,'#d49a00'],['Platinum',5e7,'#2fa892'],['Diamond',1e9,'#5a7dff']];
let MT=[['serve','Serve {n} customers',[15,30,50]],['pet','Pet cats {n} times',[8,15,25]],['up','Upgrade stations {n} times',[3,6,10]],['earn','Earn {n} coins'],['clean','Clean {n} tables',[5,10,15]],['rush','Play Rush Hour',[1,1,1]]];
let def=()=>({coins:0,hearts:0,earned:0,life:0,st:[1,0,0,0],cats:[0],decor:[],walls:[0],wall:0,staff:[0,0],rooms:[1,0,0],br:0,boost:0,mis:null,tut:0,last:now(),sfx:1,mus:1,served:0,pets:0,rushBest:0,streak:0,vday:0,adUp:0,bond:{},acc:0,accs:[]});
let S=def();
try{let j=JSON.parse(localStorage.getItem(KEY));if(j)S={...S,...j}}catch(e){/* storage off */}
let save=()=>{S.last=now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){/* ignore */}};
// v2 shared daily kit = the one streak (migrates streak/vday once; those fields stay for older builds, no longer written).
// A day counts when the first order is served or Rush Hour is finished. Milestones: toast only, left unclaimed
// (no streak cosmetic yet). NG = next-goal panel on the Rush result.
let DL=createDaily(SLUG,{now:()=>now()}),NG=null;
// v2.1 (#2): streak milestones 3/7/14/30 unlock cat accessories (cosmetic only, no earnings effect), worn by every cat;
// pick one in Cats. Old saves: acc 0 (none), accs [].
let ACC={3:'Bell collar',7:'Flower crown',14:'Chef hat',30:'Gold collar'};
function accGrant(){let t=[];for(let m of DL.pendingMilestones())if(ACC[m]){if(!S.accs.includes(m))S.accs.push(m);DL.claim(m);t.push(`🎁 ${ACC[m]} for your cats! (Cats)`)}if(t.length)save();return t.join(' ')}
function dress(c){if(c.acc){c.m.head.remove(c.acc);c.acc=null}let k=S.accs.includes(S.acc)?S.acc:0;if(!k)return;let g=new THREE.Group(),T=new THREE.TorusGeometry(1,.2,8,20);
if(k==3||k==30){let o=add(g,T,k==3?'#e0413c':'#f5c542',0,-.22,.03,.25,.25,.25);o.rotation.x=PI/2-.35;add(g,SPH,k==3?'#ffd36b':'#7fd3ff',0,-.3,.26,.07)}
if(k==7)for(let j=0;j<7;j++){let a=j/7*PI*2;add(g,SPH,['#ff8fb8','#fff1a8','#ffffff'][j%3],Math.sin(a)*.17,.2,Math.cos(a)*.13-.02,.055)}
if(k==14){add(g,new THREE.CylinderGeometry(.13,.12,.16,14),'#ffffff',0,.3,-.02);add(g,SPH,'#ffffff',0,.42,-.02,.17,.1,.17)}
c.m.head.add(g);c.acc=g}
function acc(k){if(k&&!S.accs.includes(k)){toast(`Keep a ${k}-day streak to unlock it`);return}S.acc=k;save();cats.forEach(dress);refresh()}
function played(ev){ev=ev||DL.play();if(!ev.counted)return;let t=[ev.milestones.length?`🔥 ${ev.milestones[ev.milestones.length-1]}-day streak!`:'',accGrant(),ev.earnedFreeze?'❄️ Streak freeze earned':'',ev.usedFreezes?'❄️ A freeze saved your streak!':''].filter(Boolean).join(' ');if(t)setTimeout(()=>toast(t),900)}
let tierOf=L=>L>=50?3:L>=25?2:L>=10?1:0;
let price=i=>{let L=S.st[i];return ST[i].base*(1+.45*(L-1))*2**floor(L/10)};
let prepT=i=>ST[i].t*max(.3,.95**(S.st[i]-1));
let upCost=i=>S.st[i]?ST[i].c0*1.16**(S.st[i]-1):ST[i].unlock;
let brew=()=>[.45,1,1.5,2.2][S.staff[0]];
let boostOn=()=>now()<S.boost;
let roomMult=()=>(S.rooms[1]?1.5:1)*(S.rooms[2]?2:1);
let catMult=()=>1+S.cats.reduce((a,i)=>a+BREEDS[i][10],0)/100;
let mult=()=>catMult()*roomMult()*(1+S.br)*(boostOn()?2:1);
let comfort=()=>10+S.decor.reduce((a,id)=>a+DECOR.find(d=>d.id===id).c,0)+(S.walls.length-1)*3+S.rooms[1]*15+S.rooms[2]*25;
let petBoost=0;
let happy=()=>min(100,30+comfort()*.5+S.cats.length*3+petBoost);
let tipRate=()=>.15+.85*happy()/100;
let spawnInt=()=>max(1.3,6.5/(1+comfort()/60+S.cats.length*.06)/(S.rooms[1]?1.25:1)/(S.rooms[2]?1.25:1));
let unl=()=>[0,1,2,3].filter(i=>S.st[i]);
function estRate(nb){let u=unl(),r=min(1/(avg(u.map(prepT))/brew()+1.4),1/spawnInt());return r*avg(u.map(price))*(1+.7*tipRate())*mult()/(nb&&boostOn()?2:1)}
let worth=()=>S.life;
let rankOf=v=>RANKS.filter(r=>v>=r[1]).pop();
let branchReq=()=>5e6*4**S.br;
function missions(){
let d=LB.dailySeed();
if(!S.mis||S.mis.d!==d){
let s=d%233280;let r=()=>(s=(s*9301+49297)%233280)/233280,pool=[0,1,2,3,4,5],L=[];
while(L.length<3){let k=pool.splice(r()*pool.length|0,1)[0];L.push({k,n:k===3?max(300,round(estRate(1)*90)*10):MT[k][2][r()*3|0],p:0,c:0})}
S.mis={d,L};
}
return S.mis.L;
}
let prog=(kind,a=1)=>missions().forEach(m=>{if(MT[m.k][0]===kind)m.p=min(m.n,m.p+a)});
function gain(a,p){S.coins+=a;S.earned+=a;S.life+=a;prog('earn',a);if(p)coinFly(p,a)}
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch(e){renderer=null}
if(!renderer){$('load').hidden=true;$('nogl').hidden=false;await new Promise(()=>{})}
renderer.setPixelRatio(min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.outputColorSpace=THREE.SRGBColorSpace;
let scene=new THREE.Scene();scene.background=skyTex();
let cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,300);
scene.add(new THREE.HemisphereLight('#fff4e6','#c9906a',1.5));
let sun=new THREE.DirectionalLight('#fff1dc',2.3);sun.position.set(11,16,4);sun.target.position.set(3,0,-5);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:60});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;
scene.add(sun,sun.target);
let W;
let camT=V(.4,0,-.6),camTgt=camT.clone();let zoom=1,zoomT=1,az=PI/4,T=0;
function placeCam(){let d=V(sin(az),1.2,cos(az)).normalize().multiplyScalar(60);cam.position.copy(camT).add(d);cam.lookAt(camT);cam.zoom=zoom;cam.updateProjectionMatrix()}
function resize(){let w=innerWidth,h=innerHeight,a=w/h,hh=a>=1?8.2:max(8.2,9.6/a);renderer.setSize(w,h,false);Object.assign(cam,{left:-hh*a,right:hh*a,top:hh,bottom:-hh});cam.updateProjectionMatrix()}
addEventListener('resize',resize);
let ray=new THREE.Raycaster(),plane=new THREE.Plane(V(0,1,0),0),tv=V();
let ground=(x,y)=>{ray.setFromCamera({x:x/innerWidth*2-1,y:-y/innerHeight*2+1},cam);let p=V();ray.ray.intersectPlane(plane,p);return p};
let scr=(p,dy=0)=>{tv.set(p.x,p.y+dy,p.z).project(cam);return[(tv.x+1)/2*innerWidth,(1-tv.y)/2*innerHeight]};
let home=()=>{let f=!S.rooms[1]&&!S.br;camTgt.set(f?-.6:.4,0,f?-.8:-.6);zoomT=innerWidth<innerHeight?(f?1.3:1.2):f?1.2:1};
let clampCam=()=>{camTgt.x=clamp(camTgt.x,-4,11);camTgt.z=clamp(camTgt.z,-12,4)};
let STP=[V(-5,1.06,-4.5),V(-3.5,1.06,-4.5),V(-2,1.06,-4.5),V(-.5,1.06,-4.5)];
let stG=[],stAnim=[0,0,0,0],decG={},Y2=4.6;
let RECT=[[-5,5.2,-1.4,4.2],[7,12.4,-4.2,4.2],[-5.2,5.2,-15,-6.4]];
let LANE=[-1,-1,-11.2],H=V(0,0,-1),EXIT=V(2.2,0,4.9),QX=-2.2,qpos=k=>V(QX,0,-1.7+k);
let IN=[[],[V(0,0,3.3),V(6.3,0,3.2),V(6.6,0,-1)],[V(3.15,0,-1),V(3.15,0,-3.8),V(5,0,-4.4),{p:V(4.1,Y2,-6.3),tele:1},V(4.4,Y2,-11.2)]];
let OUT=IN.map(a=>{let b=a.slice().reverse();return b.map((q,i)=>i&&b[i-1].tele?{p:q.p||q,tele:1}:q.p||q).concat(a.length?[H]:[])});
let wp=a=>a.map(q=>q.isVector3?{p:q.clone()}:{p:q.p.clone(),tele:1});
let roomOf=p=>p.y>3?2:p.x>6.2?1:0;
function route(from,to,lane=true){
let A=roomOf(from),B=roomOf(to),L=[];
if(A!==B){if(lane)L.push({p:V(from.x,from.y,LANE[A])});L.push(...wp(OUT[A]));if(!A)L.push({p:H.clone()});L.push(...wp(IN[B]))}
if(lane)L.push({p:V(to.x,to.y,LANE[B])});
L.push({p:to.clone()});return L;
}
let randPt=r=>{let R=RECT[r];return V(rnd(R[0],R[1]),W.rooms[r].y,rnd(R[2],R[3]))};
function setStation(i,fx){
if(stG[i])scene.remove(stG[i]);
stG[i]=null;if(!S.st[i])return;
let g=buildStation(i,tierOf(S.st[i]));g.position.copy(STP[i]);g.rotation.y=0;scene.add(g);stG[i]=g;g.userData.t=tierOf(S.st[i]);
if(fx)stAnim[i]=1;
}
function applyDecor(){
for(let id in decG)if(!S.decor.includes(id)){scene.remove(decG[id]);delete decG[id]}
S.decor.forEach(id=>{if(!decG[id]){decG[id]=buildDecor(id);scene.add(decG[id]);decG[id].userData.pop=0}});
W.wallMs.forEach(m=>m.color.set(WALLS[S.wall]));
}
function applyRooms(){for(let r=1;r<3;r++){W.rooms[r].c.visible=!!S.rooms[r]}}
let toy,barista=null,cleaner=null,puffs=[];
let cats=[],custs=[],queue=[],tmp=V();
function walk(e,dt,sp){
e.moving=false;
if(!e.path||!e.path.length)return true;
let w=e.path[0];
if(w.tele){poof(e.p);e.p.copy(w.p);e.path.shift();e.pop=0;poof(e.p);return false}
tmp.subVectors(w.p,e.p);tmp.y=0;let L=tmp.length();
if(L<.04){e.p.copy(w.p);e.path.shift();return!e.path.length}
e.p.addScaledVector(tmp.normalize(),min(L,sp*dt));e.p.y=w.p.y;e.face=atan2(tmp.x,tmp.z);e.moving=true;return false;
}
let turn=(e,dt,k=10)=>{let d=e.face-e.rot;d=atan2(sin(d),cos(d));e.rot+=d*min(1,dt*k)};
function spawnCat(i,fx){
let m=makeCat(BREEDS[i]);scene.add(m.root);
let c={i,m,p:fx?V(rnd(-1,2),0,rnd(1,3)):randPt(0),st:'idle',t:rnd(.5,3),rot:rnd(0,6),face:0,blink:rnd(1,4),bt:0,ph:rnd(0,9),pet:0,pop:fx?0:1,hop:0,lift:0};
c.face=c.rot;cats.push(c);if(bondLv(i)>=3)bow(c);dress(c);return c;
}
function freeSpots(r){return W.spots[r].filter(s=>!s.taken&&(!s.dec||S.decor.includes(s.dec)))}
function catThink(c){
if(c.spot){c.spot.taken=null;if(c.spot.fl){c.jump={a:c.p.clone(),b:c.spot.fl.clone(),t:0};c.st='jump';c.after='idle';c.spot=null;return}c.spot=null}
let w=PERS[BREEDS[c.i][7]],tot=w.reduce((a,b)=>a+b);let r=random()*tot,a=0;
while(r>w[a])r-=w[a++];
let room=roomOf(c.p);
if(a===0||a===3){
let sp=freeSpots(room).filter(s=>a===3?s.fl:true);
if(sp.length){let s=pick(sp);s.taken=c;c.spot=s;c.path=route(c.p,s.fl||s.p,false);c.st='walk';c.after=s.fl?'up':'nap';c.dur=rnd(8,16);return}
}
if(a===1){c.st='knead';c.t=rnd(3,5);return}
if(a===2&&room===0&&!toy.busy){toy.busy=c;c.st='chase';c.n=3;kick();return}
if(a===4){
let g=custs.filter(u=>u.st==='sit'&&!u.cat&&roomOf(u.p)===room);
if(g.length){let u=pick(g);u.cat=c;c.vis=u;let s=u.seat,sx=sign(s.p.x-s.t.x);c.path=route(c.p,V(s.p.x+sx*.55,s.p.y,s.p.z+.5),false);c.st='walk';c.after='visit';return}
}
let rooms=[0,1,2].filter(k=>S.rooms[k]),dest=random()<.25?pick(rooms):room;
c.path=route(c.p,randPt(dest),false);c.st='walk';c.after='idle';
}
function kick(){let p=randPt(0);toy.from=toy.g.position.clone();toy.to=p;toy.k=0;toy.busy.path=[{p:p.clone()}]}
function catSim(c,dt){
if(c.pet>0){c.pet-=dt;return}
c.t-=dt;
if(c.st==='walk'){if(walk(c,dt,1.3)){let a=c.after;if(a==='up'){c.jump={a:c.p.clone(),b:c.spot.p.clone(),t:0};c.st='jump';c.after='perch'}else{c.st=a;c.t=a==='nap'?c.dur:rnd(2,5);if(a==='visit'){c.t=12;c.face=atan2(c.vis.p.x-c.p.x,c.vis.p.z-c.p.z)}}}}
else if(c.st==='jump'){let j=c.jump;j.t+=dt/.55;let k=min(1,j.t);c.p.lerpVectors(j.a,j.b,k);c.lift=sin(k*PI)*.9;c.face=atan2(j.b.x-j.a.x,j.b.z-j.a.z)||c.face;if(k>=1){c.lift=0;c.hop=.5;c.st=c.after==='perch'?(random()<.5?'nap':'perch'):'idle';c.t=c.st==='idle'?1:c.dur}}
else if(c.st==='chase'){toy.k=min(1,toy.k+dt*1.2);if(walk(c,dt,2.6)){c.hop=.6;if(--c.n>0)kick();else{toy.busy=null;c.st='idle';c.t=rnd(1,3)}}}
else if(c.st==='visit'){if(!c.vis||c.vis.st!=='sit')c.t=0}
if(c.st!=='walk'&&c.st!=='jump'&&c.st!=='chase'&&c.t<=0){if(c.vis){c.vis.cat=null;c.vis=null}catThink(c)}
}
function catPose(c,dt){
let m=c.m,mv=c.moving||c.st==='jump',nap=c.st==='nap',t=T+c.ph;
turn(c,dt,8);c.pop=min(1,c.pop+dt*2.5);c.hop=max(0,c.hop-dt*2);
m.root.position.set(c.p.x,c.p.y+c.lift+(c.pet>0?abs(sin(c.pet*9))*.12:0),c.p.z);m.root.rotation.y=c.rot;
let sq=c.pet>0?sin(c.pet*9)*.08:c.hop*.25,el=1-(1-c.pop)**3*(c.pop<1?1:0),ps=c.pop<1?.95*(el+sin(c.pop*PI)*.25):.95;
m.root.scale.setScalar(ps);
m.b.scale.set((nap?1.12:1)+sq*.5,(nap?.8:1)-sq,(nap?1.05:1)+sq*.5);
m.b.position.y=mv&&c.st!=='jump'?abs(sin(t*13))*.05:0;
m.head.position.set(0,nap?.45:.66,nap?.38:.32);m.head.rotation.x=nap?.35:c.st==='knead'?-.15:0;
m.head.rotation.y=mv||nap?0:sin(t*.6)*.4;m.head.rotation.z=c.pet>0?sin(c.pet*6)*.15:0;
c.blink-=dt;if(c.blink<0){c.bt=.13;c.blink=rnd(1.5,5)}c.bt-=dt;
let eh=nap?.1:c.pet>0?.2:c.st==='knead'?.45:c.bt>0?.12:1;
m.eyes.forEach(e=>{e.scale.y+=(.062*eh-e.scale.y)*min(1,dt*20)});
m.ears.forEach((e,k)=>{e.rotation.x=sin(t*3+k)>.97?-.4:0});
m.paws.forEach((p,k)=>{p.position.z=[.3,.3,-.26,-.26][k]+(mv?sin(t*13+(k===0||k===3?0:PI))*.09:0);p.position.y=.07+(c.st==='knead'&&k<2?max(0,sin(t*7+k*PI))*.1:0);p.visible=!nap||k<2});
m.tail.rotation.x=nap?-1.7:mv?-.5:-1.1;
m.segs.forEach((s,k)=>{s.rotation.z=sin(t*(mv?5:2)+k*.7)*(nap?.05:.22);s.rotation.x=k?(nap?.55:.28):0});
}
function spawnCustomer(rush){
if(custs.length>=14||queue.length>=6)return null;
let m=makePerson();scene.add(m.root);
let c={m,p:EXIT.clone(),st:'in',path:[{p:qpos(queue.length)}],face:PI,rot:PI,pop:0,rush};
if(rush){let k=R.k++,n=1+(R.rng()<min(.65,.15+k*.025))+(R.rng()<k*.012);c.ord=Array.from({length:n},()=>R.rng()*4|0);c.done=c.ord.map(()=>0);c.pat=c.patMax=max(4,9.5-k*.09)}
queue.push(c);custs.push(c);Sfx.pop();return c;
}
function restack(){queue.forEach((c,k)=>{if(c.st!=='ord'){c.path=[{p:qpos(k)}];if(c.st==='q')c.st='in'}})}
function leaveQueue(c){queue.splice(queue.indexOf(c),1);restack()}
function exitPath(c){let p=route(c.p,H,true);p.push({p:V(0,0,3.3)},{p:EXIT.clone()});return p}
function served(c){
let i=c.ord;leaveQueue(c);S.served++;prog('serve');played();
gain(price(i)*mult(),V(c.p.x,1.2,c.p.z));Sfx.coin();
let free=W.seats.filter(s=>S.rooms[s.room]&&!s.who&&!s.dirty);
if(free.length){let s=pick(free);s.who=c;c.seat=s;c.path=route(c.p,s.p);c.st='toSeat'}
else{c.path=exitPath(c);c.st='out'}
if(S.tut===0&&PL())S.tut=1;
}
function custSim(c,dt){
let sp=c.rush?3.2:1.6;
if(c.st==='in'){if(walk(c,dt,sp)){c.st='q';c.face=PI}}
else if(c.st==='q'){if(queue[0]===c){c.st='ord';if(!c.rush){let u=unl();c.ord=pick(u);c.prog=0}}}
else if(c.st==='ord'){
if(c.rush){c.pat-=dt;if(c.pat<=0){leaveQueue(c);c.st='out';c.path=exitPath(c);float(c.p,'Bye!');Sfx.fail();spawnCustomer(1)}}
else{c.prog+=dt*brew()/prepT(c.ord);if(c.prog>=1)served(c)}
}else if(c.st==='toSeat'){if(walk(c,dt,sp)){c.st='sit';c.t=rnd(7,11);c.face=c.seat.face;c.seat.cup.visible=true}}
else if(c.st==='sit'){
c.t-=dt;if(c.cat&&random()<dt*.5){hearts(c.p,1.7,2)}
if(c.t<=0){
let tip=price(c.ord)*mult()*tipRate()*(c.cat?1.5:1);gain(tip,V(c.p.x,1.4,c.p.z));
if(random()<(c.cat?.45:.15)*happy()/100){S.hearts++;float(c.p,'+1',1)}
c.seat.dirty=true;c.seat.who=null;c.p.copy(c.seat.p);c.path=exitPath(c);c.st='out';
}
}else if(c.st==='out'){if(walk(c,dt,sp)){c.st='gone';c.pop=0;poof(c.p)}}
}
function custPose(c,dt){
let m=c.m,t=T*9+(c.ph||=rnd(0,9)),sit=c.st==='sit';
turn(c,dt);c.pop=min(1,c.pop+dt*3);
let s=c.st==='gone'?0:c.pop<1?1-(1-c.pop)**3+sin(c.pop*PI)*.15:1;
m.root.position.set(c.p.x,c.p.y+(sit?.04:0),c.p.z);m.root.rotation.y=c.rot;m.root.scale.setScalar(s);
m.b.position.y=c.moving?abs(sin(t))*.05:0;
m.legs.forEach((l,k)=>{l.rotation.x=sit?-1.5:c.moving?sin(t+k*PI)*.55:0});
m.arms.forEach((a,k)=>{a.rotation.x=sit?(k&&sin(T*1.3+c.ph)>.6?-1.6:-.5):c.moving?-sin(t+k*PI)*.45:c.st==='ord'&&k?-.4+sin(T*3)*.1:0});
m.head.rotation.y=sit?sin(T*.8+c.ph)*.3:0;m.head.rotation.z=c.cat?sin(T*3)*.1:0;
}
function staffSync(){
if(S.staff[0]&&!barista){let m=makePerson({shirt:'#fff8ef',apron:'#3fbfa6',cap:'#3fbfa6',style:0});barista={m,p:V(-2.2,0,-3.55),rot:PI,face:PI,pop:0,st:'staff'};scene.add(m.root)}
if(!S.staff[0]&&barista){scene.remove(barista.m.root);barista=null}
if(S.staff[1]&&!cleaner){let m=makePerson({shirt:'#9ec5ff',apron:'#ffd36b',style:3,hat:'#ffd36b'});cleaner={m,p:V(5.4,0,-3.6),rot:0,face:0,pop:0,st:'staff',job:null};scene.add(m.root)}
if(!S.staff[1]&&cleaner){scene.remove(cleaner.m.root);cleaner=null}
}
function staffSim(dt){
if(barista){
let h=queue[0],job=h&&h.st==='ord'?(h.rush?R.last:h.ord):-1,tx=job>=0?STP[job].x:-2.2;
barista.path=[{p:V(tx,0,-3.55)}];walk(barista,dt,3);if(!barista.moving)barista.face=job>=0?PI:0;
custPose(barista,dt);if(job>=0&&!barista.moving)barista.m.arms.forEach((a,k)=>{a.rotation.x=-1.2+sin(T*12+k*PI)*.3});
}
if(cleaner){
let c=cleaner;
if(!c.job){let s=W.seats.find(s=>s.dirty&&!s.clean&&S.rooms[s.room]);if(s){c.job=s;s.clean=c;c.path=route(c.p,V(s.p.x,s.p.y,s.t.z+(LANE[s.room]>s.t.z?.7:-.7)));c.w=0}else if(!c.path||!c.path.length){if(c.p.distanceTo(V(5.4,0,-3.6))>.2)c.path=route(c.p,V(5.4,0,-3.6))}}
if(c.job){if(walk(c,dt,2)){c.face=atan2(c.job.t.x-c.p.x,c.job.t.z-c.p.z);c.w+=dt;if(c.w>2/S.staff[1]){cleanSeat(c.job);c.job=null}}}else walk(c,dt,2);
custPose(c,dt);if(c.job&&!c.moving)c.m.arms[1].rotation.x=-1.3+sin(T*14)*.4;
}
}
function cleanSeat(s){if(!s.dirty)return;s.dirty=false;s.clean=null;s.cup.visible=false;prog('clean');sparkle(s.t,1.2,4);Sfx.sparkle()}
let R={on:false,t:60,score:0,k:0,rng:random,last:0,lock:0};
function startRush(){
closeSheet();closeModal();clearCusts();
let s=LB.dailySeed()%2147483647;Object.assign(R,{seed:LB.dailySeed(),on:true,t:60,score:0,k:0,lock:0,rng:()=>(s=s*16807%2147483647)/2147483647});
state='rush';S.rushDay=LB.dailySeed();$('rush').hidden=false;$('hud').classList.add('rushing');
for(let k=0;k<6;k++)spawnCustomer(1);
camTgt.set(-1.6,0,-.6);zoomT=innerWidth<innerHeight?1.5:1.25;toast('Rush Hour! Match orders!');prog('rush');
}
function rushTap(i){
if(!R.on||R.lock>0)return;
let c=queue[0];if(!c||c.st!=='ord')return;
let b=$('rBtns').children[i],k=c.ord.findIndex((o,j)=>o===i&&!c.done[j]);
if(k<0){R.lock=.45;Sfx.fail();b.classList.remove('bad');void b.offsetWidth;b.classList.add('bad');return}
c.done[k]=1;R.last=i;stAnim[i]=.6;Sfx.pop();bubTap();
if(c.done.every(d=>d)){R.score++;leaveQueue(c);c.st='out';c.path=exitPath(c);Sfx.coin();float(c.p,'Yum!');hearts(c.p,1.6,3);spawnCustomer(1)}
}
function endRush(){
if(!R.on)return;R.on=false;state='rushdone';$('rush').hidden=true;
let sc=R.score,nb=sc>S.rushBest,reward=max(50,estRate(1)*6*sc+10*sc),hh=ceil(sc/4);
S.rushBest=max(S.rushBest,sc);gain(reward);S.hearts+=hh;save();
let seed=LB.dailySeed();LB.submit(SLUG,'daily-'+seed,sc);LB.submit(SLUG,'rush',sc);played(R.seed===DL.seed()?DL.dailyDone({score:sc}):null);
let stars=(sc>=8)+(sc>=16)+(sc>=26),rk=RANKS[min(4,floor(sc/8))];
modal(`<div class="stars">${[0,1,2].map(k=>`<i data-i style="opacity:${k<stars?1:.2}">${IC.star}</i>`).join('')}</div><h2>${nb&&sc?'New best!':'Rush Hour over!'}</h2>
<p>You served <b>${sc}</b> customers${nb?'':` (best ${S.rushBest})`}.<br><span class="badge" style="background:${rk[2]};color:#fff">${rk[0]} Rusher</span></p>
<div class="reward">${ic('coin')}+${fmt(reward)} &nbsp;${ic('heart')}+${hh}</div><div id="rGoal"></div>
<button class="pbtn" data-m="lb">${ic('trophy')} Leaderboard</button><button class="pbtn" data-m="share" data-share>${ic('share')} Share</button><button class="big" data-m="back">Back to café</button>${nickHtml()}`,{back:()=>{closeModal();state='playing';clearCusts();$('hud').classList.remove('rushing');home()},share:()=>share(DL.share({title:'Purrfect Cat Café',label:'Rush Hour',parts:[`☕ ${sc} served`,'⭐'.repeat(stars)||null]})+' Can you beat me?')});
if(NG)NG.destroy();NG=nextGoal({goal:goalData(),daily:DL,compact:innerHeight<760||innerWidth<500});$('rGoal').replaceWith(NG.el);
if(stars)confetti();
}
function clearCusts(){custs.forEach(c=>{poof(c.p);scene.remove(c.m.root);if(c.seat)c.seat.who=null;if(c.cat)c.cat.t=0});custs.length=queue.length=0;W.seats.forEach(s=>{s.who=null})}
let fx=$('fx');
function el(cls,html,x,y){let e=document.createElement('div');e.className=cls;e.innerHTML=html;e.style.transform=`translate(${x}px,${y}px)`;fx.appendChild(e);return e}
let fly=(e,x,y,x2,y2,d,s2=1,extra='')=>e.animate([{transform:`translate(${x}px,${y}px) scale(.3)`,opacity:1},{transform:`translate(${x2}px,${y2}px) scale(${s2})${extra}`,opacity:0}],{duration:d,easing:'ease-out'}).onfinish=()=>e.remove();
function float(p,t,h){const[x,y]=scr(p,2);fly(el('ft',t+(h?' ♥':''),x,y),x,y,x,y-70,1100,1.1)}
function coinFly(p,a){
const[x,y]=scr(p,.6);float(p,'+'+fmt(a));if(fx.childElementCount>70)return;
let r=$('pC').getBoundingClientRect(),n=RM?1:min(4,1+floor(log10(a+1)));
for(let k=0;k<n;k++){let e=el('fc',IC.coin,x,y);e.animate([{transform:`translate(${x}px,${y}px) scale(.4)`},{transform:`translate(${x+rnd(-40,40)}px,${y-50-rnd(0,30)}px)`,offset:.3},{transform:`translate(${r.left+20}px,${r.top+19}px) scale(.8)`}],{duration:750+k*90,easing:'cubic-bezier(.5,0,.7,1)'}).onfinish=()=>{e.remove();pulse('pC')}}
}
function hearts(p,dy,n,ic=IC.heart,sp){const[x,y]=scr(p,dy);for(let k=0;k<(RM?1:n);k++){let a=sp?rnd(0,6.3):rnd(-2.2,-.9),d=sp?rnd(30,70):rnd(70,110);fly(el('fc',ic,x,y),x,y,x+cos(a)*d,y+sin(a)*d,sp?700:1000+rnd(0,400),sp?.9:1.2,` rotate(${rnd(-30,90)}deg)`)}}
let sparkle=(p,dy,n)=>hearts(p,dy,RM?2:n,IC.star,1);
function poof(p){for(let k=0;k<5;k++){let m=puffs.find(q=>q.t<=0);if(m){m.t=.5;m.mesh.position.set(p.x+rnd(-.3,.3),p.y+rnd(.2,1),p.z+rnd(-.3,.3));m.v=.5}}}
function confetti(){let C=['#ff6f91','#ffc93c','#3fbfa6','#8b5cf6','#9ec5ff'];for(let k=0;k<(RM?8:50);k++){let x=rnd(0,innerWidth),e=el('conf','',x,-20);e.style.background=C[k%5];e.style.zIndex=20;e.animate([{transform:`translate(${x}px,-20px) rotate(0)`},{transform:`translate(${x+rnd(-80,80)}px,${innerHeight+20}px) rotate(${rnd(300,900)}deg)`}],{duration:rnd(1800,3200),delay:rnd(0,500),easing:'cubic-bezier(.3,.1,.7,1)'}).onfinish=()=>e.remove()}}
let pulse=id=>{let e=$(id);e.classList.remove('pulse');void e.offsetWidth;e.classList.add('pulse')};
let toastT;function toast(t){let e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2400)}
function petCat(c){
if(!c||c.pet>0||c.st==='jump')return;c.pet=1.4;S.pets++;prog('pet');petBoost=min(25,petBoost+5);
Sfx.purr();if(random()<.35)Sfx.meow();hearts(c.p,.9+c.lift,6);
if(!c.petCd||T>c.petCd){S.hearts++;float(c.p,'+1',1);c.petCd=T+6}
if(S.tut===1)S.tut=2;
if(!c.petCd2||T>c.petCd2){c.petCd2=T+6;bondUp(c)}
}
let BL=[3,10,25,50,100],BN=['Friend','Buddy','Bestie','Soulmate','Family'],BH=[0,1,2,3,5,10];
let bondLv=i=>BL.filter(x=>(S.bond[i]||0)>=x).length;
function bondUp(c){let i=c.i,l0=bondLv(i);S.bond[i]=(S.bond[i]||0)+1;let l=bondLv(i);if(l>l0){S.hearts+=BH[l];hearts(c.p,1,10);Sfx.jingle();if(l>=3)bow(c);toast(`💞 ${BREEDS[i][0]}: ${BN[l-1]}! +${BH[l]} hearts${l==3?' · bow':l>4?' · photo card':''}`);refresh()}}
function bow(c){if(c.bow)return;let g=new THREE.Group();add(g,SPH,'#ff3f7f',-.11,0,0,.11,.08,.05);add(g,SPH,'#ff3f7f',.11,0,0,.11,.08,.05);add(g,SPH,'#ffd36b',0,0,.03,.05);g.position.set(0,-.2,.2);c.m.head.add(g);c.bow=g}
function bubTap(){let b=fx.querySelector('.bub');if(b){b.classList.remove('tap');void b.offsetWidth;b.classList.add('tap')}}
function tapBrew(){
let c=queue[0];if(!c||c.st!=='ord'||c.rush)return;
c.prog+=.2+S.st[c.ord]*.002;stAnim[c.ord]=.5;Sfx.click();bubTap();sparkle(STP[c.ord],.8,2);if(c.prog>=1)served(c);
}
function tap(x,y){
if(!PL()&&state!=='rush')return;
let best=null,bd=46;
cats.forEach(c=>{const[sx,sy]=scr(c.p,.4+c.lift),d=hypot(sx-x,sy-y);if(d<bd){bd=d;best=c}});
if(best)return petCat(best);
if(R.on)return;
for(let i=0;i<4;i++){const[sx,sy]=scr(STP[i],.35);if(hypot(sx-x,sy-y)<48){if(queue[0]&&queue[0].ord===i)tapBrew();else if(!S.st[i])openSheet('st');else stAnim[i]=.4;return}}
if(queue[0]){const[sx,sy]=scr(queue[0].p,.9);if(hypot(sx-x,sy-y)<60)tapBrew()}
}
let cv=$('c'),ptr=new Map();let drag=null,pinch=null;
cv.addEventListener('pointerdown',e=>{Sfx.init();cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,m:0};else{const[a,b]=[...ptr.values()];pinch={d:hypot(a[0]-b[0],a[1]-b[1]),z:zoomT};drag=null}});
cv.addEventListener('pointermove',e=>{
if(!ptr.has(e.pointerId))return;ptr.set(e.pointerId,[e.clientX,e.clientY]);
if(pinch&&ptr.size>1){const[a,b]=[...ptr.values()];zoomT=clamp(pinch.z*hypot(a[0]-b[0],a[1]-b[1])/pinch.d,.6,2.4);return}
if(!drag||!PL())return;
if(hypot(e.clientX-drag.sx,e.clientY-drag.sy)>9)drag.m=1;
if(drag.m){let d=ground(drag.x,drag.y).sub(ground(e.clientX,e.clientY));camTgt.add(d);camT.add(d);clampCam();drag.x=e.clientX;drag.y=e.clientY}
});
let pup=e=>{if(drag&&!drag.m&&ptr.size===1)tap(e.clientX,e.clientY);ptr.delete(e.pointerId);if(ptr.size<2)pinch=null;drag=null};
cv.addEventListener('pointerup',pup);cv.addEventListener('pointercancel',e=>{ptr.delete(e.pointerId);drag=pinch=null});
cv.addEventListener('wheel',e=>{e.preventDefault();zoomT=clamp(zoomT*exp(-e.deltaY*.0012),.6,2.4)},{passive:false});
addEventListener('keydown',e=>{
if(e.target.tagName==='INPUT')return;
let k=e.key;
if(k==='Escape'){if(!$('sheet').hidden)closeSheet();else if(!$('modal').hidden&&PL())closeModal();else if(PL())openSettings();else if(state==='paused')resume();return}
if(state==='rush'&&'1234'.includes(k))return rushTap(+k-1);
if(!PL())return;
if(k>='1'&&k<='6')openSheet(NAV[+k-1][0]);
if(k===' '){e.preventDefault();tapBrew()}
if(k==='+'||k==='=')zoomT=min(2.4,zoomT*1.15);if(k==='-')zoomT=max(.6,zoomT/1.15);
});
let afford=(c,h)=>h?S.hearts>=c:S.coins>=c;
function buyUp(i,free){
let c=upCost(i);if(!free&&S.coins<c)return Sfx.fail();
if(!free)S.coins-=c;let t0=S.st[i]?tierOf(S.st[i]):-1;S.st[i]++;prog('up');
let evo=tierOf(S.st[i])!==t0;setStation(i,1);sparkle(STP[i],.6,evo?12:5);evo?Sfx.jingle():Sfx.pop();
if(evo)toast(t0<0?`${ST[i].n} unlocked!`:`${ST[i].n} got a fancy new look!`);
if(S.tut===2){S.tut=3;setTimeout(()=>toast('Great! Faster coffee, more coins!'),600)}refresh();
}
function adopt(i,free){
if(S.cats.includes(i))return;let d=BREEDS[i],h=d[9]==='h';
if(!free){if(!afford(d[8],h))return Sfx.fail();h?S.hearts-=d[8]:S.coins-=d[8]}
S.cats.push(i);let c=spawnCat(i,1);Sfx.meow();Sfx.jingle();hearts(c.p,.6,8);LB.submit(SLUG,'cats',S.cats.length);save();
if(!free)modal(`<div style="width:120px;margin:auto">${catSvg(d)}</div><h2>Welcome, ${d[0]}!</h2><p><b>${d[1]}</b> · ${d[7]}<br>${PDESC[d[7]]}<br><b style="color:#3a9a5a">+${d[10]}% café earnings</b></p><button class="big" data-m="x">Aww!</button>`);
refresh();
}
function buyDecor(id,free){
let d=DECOR.find(x=>x.id===id);if(!d||S.decor.includes(id))return;
if(!free){if(S.coins<d.cost)return Sfx.fail();S.coins-=d.cost}
S.decor.push(id);applyDecor();Sfx.sparkle();toast(`${d.n} placed! Comfort +${d.c}`);refresh();
}
function wall(k){if(!S.walls.includes(k)){if(S.coins<WCOST[k])return Sfx.fail();S.coins-=WCOST[k];S.walls.push(k);Sfx.sparkle()}S.wall=k;applyDecor();refresh()}
function hire(k,free){let c=STAFF[k].c[S.staff[k]];if(c==null)return;if(!free){if(S.coins<c)return Sfx.fail();S.coins-=c}S.staff[k]++;staffSync();Sfx.jingle();toast(`${STAFF[k].n}: ${STAFF[k].lv[S.staff[k]-1]}!`);refresh()}
function unlockRoom(r,free){
if(S.rooms[r])return;if(!free){if(S.coins<ROOMS[r].cost)return Sfx.fail();S.coins-=ROOMS[r].cost}
S.rooms[r]=1;applyRooms();closeSheet();save();Sfx.jingle();confetti();camTgt.set(r===1?8:0,0,r===1?0:-9);
modal(`<div class="stars">${ic('star').repeat(3)}</div><h2>${ROOMS[r].n} is open!</h2><p>${ROOMS[r].d}.<br>Café income <b>×${ROOMS[r].m}</b>, more seats and new cat spots.</p><button class="big" data-m="x">Yay!</button>`,{onClose:()=>brk('expansion')});
}
function branch(free){
if(!free&&!(S.rooms[2]&&S.earned>=branchReq()))return Sfx.fail();
S.br++;Object.assign(S,{coins:100*S.br,earned:0,st:[1,0,0,0],decor:[],walls:[0],wall:0,staff:[0,0],rooms:[1,0,0]});
clearCusts();W.seats.forEach(s=>{s.dirty=false;s.cup.visible=false});for(let i=0;i<4;i++)setStation(i,1);
applyDecor();applyRooms();staffSync();cats.forEach(c=>{c.p.copy(randPt(0));c.spot=null;c.st='idle';c.t=1;c.path=null});W.spots.flat().forEach(s=>{s.taken=null});
closeSheet();save();LB.submit(SLUG,'worth',worth());Sfx.jingle();confetti();home();
modal(`<div class="stars">${ic('star').repeat(3)}</div><h2>New Café Branch!</h2><p>Branch #${S.br+1} opens with your cats and hearts.<br>Permanent earnings <b>×${1+S.br}</b></p><button class="big" data-m="x">Let's go!</button>`,{onClose:()=>brk('branch')});
}
let lastRw=0,rw=n=>{lastRw=now();return Ads.reward(n)},brk=n=>now()-lastRw<9e4?Promise.resolve():Ads.interstitial(n);
async function adBoost(){if(boostOn())return;let ok=await rw('boost2x');if(ok){S.boost=max(now(),S.boost)+3e5;toast('2× earnings for 5 minutes!');Sfx.jingle()}}
function adTarget(){let u=unl().filter(i=>upCost(i)>S.coins);return u.sort((a,b)=>upCost(a)-upCost(b))[0]}
async function adUp(){let i=adTarget();if(i==null||now()<S.adUp)return;let ok=await rw('instant_upgrade');if(ok){S.adUp=now()+18e4;buyUp(i,1)}}
let NAV=[['st','cup','Menu'],['cats','cat','Cats'],['decor','sofa','Decor'],['staff','chef','Staff'],['exp','house','Expand'],['mis','list','Missions']];
$('nav').innerHTML=NAV.map(([k,i,l])=>`<button data-p="${k}" aria-label="${l}">${ic(i)}${l}<span class="dot" hidden></span></button>`).join('');
$('nav').onclick=e=>{let b=e.target.closest('button');if(b){Sfx.init();Sfx.click();openSheet(b.dataset.p)}};
let buy=(a,c,h,lbl)=>`<button class="buy" data-a="${a}" data-c="${c}"${h?' data-h="1"':''}>${lbl||''}${ic(h?'heart':'coin')}${fmt(c)}</button>`;
let own=t=>`<button class="buy own" disabled>${t}</button>`;
let card=(icon,title,body,btn)=>`<div class="card2"><div class="ic">${icon}</div><div class="tx"><b>${title}</b>${body}</div>${btn}</div>`;
let R_={
st:()=>{let a=adTarget();return(S.tut>=3&&!boostOn()?`<button class="buy ad" style="width:100%;margin:4px 0" data-a="adBoost">▶ Watch ad: 2× earnings for 5 min</button>`:'')+(a!=null&&now()>S.adUp?`<button class="buy ad" style="width:100%;margin:4px 0" data-a="adUp">▶ Watch ad: instant upgrade (${ST[a].n})</button>`:'')+ST.map((s,i)=>{let L=S.st[i],nt=[10,25,50].find(x=>x>L);return card(IC[SIC[i]],`${s.n}${L?`<span class="lv">Lv ${L}</span>`:''}`,L?`<em>${fmt(price(i)*mult())} each · ${prepT(i).toFixed(1)}s</em>${nt?`<div class="prog"><i style="width:${L/nt*100}%"></i></div><em>New look at Lv ${nt}</em>`:'<em>Max style!</em>'}`:'<em>Unlock a new treat for your menu</em>',buy('up:'+i,upCost(i),0,L?'':'Unlock ').replace('class="buy"',S.tut===2&&!i?'class="buy hl"':'class="buy"'))}).join('')},
cats:()=>`<p class="note">${S.cats.length}/${BREEDS.length} cats · +${round((catMult()-1)*100)}% earnings · pet cats to raise bonds (♥ 3: bow, ♥ 5: photo card)</p><div class="accs"><b>🔥 Streak styles</b>${[0,3,7,14,30].map(k=>{let ok=!k||S.accs.includes(k),on=(S.accs.includes(S.acc)?S.acc:0)==k;return`<button class="acc${ok?'':' lockd'}${on?' on':''}" data-a="acc:${k}" aria-label="${k?ACC[k]:'No accessory'}${ok?'':', locked: '+k+'-day streak'}">${['🚫','🔔','🌸','👨‍🍳','✨'][[0,3,7,14,30].indexOf(k)]}<small>${k?ACC[k]:'None'}</small><em>${ok?(on?'Worn':'Wear'):'🔒 '+k+' days'}</em></button>`}).join('')}</div><div class="grid">`+BREEDS.map((d,i)=>{let o=S.cats.includes(i),l=bondLv(i),pt=S.bond[i]||0;return `<div class="cat${o?'':' lockd'}${l>=5?' gold':''}">${l>=5?'<span class="pc">📸 Photo card</span>':''}${catSvg(d)}<b>${d[0]}</b>${o?`<span class="bond" title="Bond level ${l}/5"><span aria-hidden="true">${'♥'.repeat(l)}${'♡'.repeat(5-l)}</span> ${l?BN[l-1]:'New friend'}${l<5?` · ${pt}/${BL[l]}`:''}</span>`:''}${d[1]} · ${d[7]}<br><em style="font-style:normal;color:#9a6a4a">${PDESC[d[7]]}</em><br><b style="color:#3a9a5a;font-size:12px">+${d[10]}% earnings</b>${o?`<button class="buy own" data-a="pet:${i}">Pet ${d[0]}</button>`:buy('adopt:'+i,d[8],d[9]==='h','Adopt ')}</div>`}).join('')+'</div>',
decor:()=>`<p class="note">Comfort ${comfort()} → happiness ${round(happy())}% → bigger tips.</p><h3>Wallpaper</h3><div class="sw">${WALLS.map((c,k)=>`<button style="background:${c}" class="${S.wall===k?'on':''}" data-a="wall:${k}" ${S.walls.includes(k)?'':`data-c="${WCOST[k]}"`} aria-label="Wallpaper ${k+1}">${S.walls.includes(k)?'':fmt(WCOST[k])}</button>`).join('')}</div>`+DECOR.map(d=>card(IC.sofa,d.n,`<em>Comfort +${d.c}${d.sp?' · new cat spot':''}</em>`,S.decor.includes(d.id)?own('Placed ✓'):buy('decor:'+d.id,d.cost))).join(''),
staff:()=>STAFF.map((s,k)=>{let L=S.staff[k],c=s.c[L];return card(IC[k?'smile':'chef'],`${s.n}${L?`<span class="lv">${s.lv[L-1]}</span>`:''}`,`<em>${s.d}${k?'':` · speed ×${brew().toFixed(2)}`}</em>`,c==null?own('Max ✓'):buy('hire:'+k,c,0,L?'Train ':'Hire '))}).join('')+`<p class="note">Away earnings: up to ${capH()}h (best with a barista).</p>`,
exp:()=>ROOMS.slice(1).map((r,k)=>card(IC.house,r.n,`<em>${r.d} · income ×${r.m}</em>`,S.rooms[k+1]?own('Open ✓'):buy('room:'+(k+1),r.cost))).join('')+`<h3>New Café Branch</h3>`+card(IC.star,`Branch #${S.br+2}`,`<em>Restart with your cats & hearts for a permanent <b>×${2+S.br}</b> boost. Needs the Rooftop + ${fmt(branchReq())} earned (now ${fmt(S.earned)}).</em>`,`<button class="buy${S.rooms[2]&&S.earned>=branchReq()?'':' no'}" data-a="branch">Open</button>`),
mis:()=>{let ms=(864e5-now()%864e5)/6e4;return `<p class="note">New missions in ${floor(ms/60)}h ${floor(ms%60)}m</p>`+missions().map((m,k)=>card(IC[['cup','heart','star','coin','smile','clock'][m.k]],MT[m.k][1].replace('{n}',fmt(m.n)),`<div class="prog"><i style="width:${m.p/m.n*100}%"></i></div><em>${fmt(m.p)}/${fmt(m.n)} · reward ${fmt(misReward())} coins + 5 hearts</em>`,m.c?own('Done ✓'):`<button class="buy${m.p>=m.n?'':' no'}" data-a="claim:${k}">Claim</button>`)).join('')},
};
let misReward=()=>max(100,estRate(1)*240);
let sheet=null;
function openSheet(k){if(!PL())return;sheet=k;txt('shT',{st:'Menu Stations',cats:'Café Cats',decor:'Decor Shop',staff:'Staff',exp:'Expand',mis:'Daily Missions'}[k]);$('sheet').hidden=false;refresh();$('shX').focus()}
function closeSheet(){sheet=null;$('sheet').hidden=true}
function refresh(){if(sheet){let b=$('shB'),s=b.scrollTop;b.innerHTML=R_[sheet]();b.scrollTop=s}afford_()}
function afford_(){document.querySelectorAll('#shB [data-c]').forEach(b=>b.classList.toggle('no',!afford(+b.dataset.c,b.dataset.h)))}
$('shX').onclick=closeSheet;$('sheet').onclick=e=>{if(e.target.id==='sheet')closeSheet()};
$('shB').onclick=e=>{
let b=e.target.closest('[data-a]');if(!b)return;const[a,v]=b.dataset.a.split(':'),n=+v;Sfx.click();
let f={up:buyUp,adopt,wall,hire,room:unlockRoom,branch,adUp,adBoost,decor:buyDecor,acc}[a];f&&f(a==='decor'?v:n);
if(a==='pet'){let c=cats.find(c=>c.i===n);closeSheet();if(c){camTgt.set(c.p.x,0,c.p.z);setTimeout(()=>petCat(c),400)}}
if(a==='claim'){let m=missions()[n];if(m.p>=m.n&&!m.c){m.c=1;gain(misReward());S.hearts+=5;Sfx.jingle();confetti();refresh()}}
};
let mAct={};
function modal(html,acts={}){$('mC').innerHTML=html;mAct=acts;$('modal').hidden=false;let f=$('mC').querySelector('button');f&&f.focus()}
function closeModal(){$('modal').hidden=true;let c=mAct.onClose;mAct={};c&&c()}
$('mC').onclick=e=>{
let b=e.target.closest('[data-m]');if(!b)return;let k=b.dataset.m;Sfx.click();
if(mAct[k])return mAct[k](b);if(k==='x')closeModal();if(k==='lb')openLB();if(k==='share')share();
if(k==='nick'){let v=LB.setName($('nickI').value);if(v){toast('Hi, '+v+'!');(b.closest('.nickw')||b.parentNode).remove();[['daily-'+LB.dailySeed(),R.score],['rush',S.rushBest],['worth',worth()],['cats',S.cats.length]].forEach(([k,v])=>LB.submit(SLUG,k,v))}}
};
let nickHtml=()=>LB.name()?'':`<p style="font-size:13px">Set a nickname to join the leaderboard!</p><div class="nickw"><div class="nick"><input id="nickI" maxlength="16" placeholder="Nickname" aria-label="Nickname"><button class="buy" data-m="nick">Save</button></div>${LB.privacyNote()}</div>`;
let capH=()=>2+2*S.rooms[1]+2*S.rooms[2];
function openSettings(){
if(!PL())return;state='paused';closeSheet();
let tg=(k,l)=>`<div class="tg">${l}<button data-m="${k}" aria-pressed="${!!S[k]}">${S[k]?'On':'Off'}</button></div>`;
modal(`<h2>Paused</h2>${tg('sfx','Sound')}${tg('mus','Music')}<button class="pbtn" data-m="how">How to play</button><button class="pbtn" data-m="lb">${ic('trophy')} Leaderboards</button><button class="pbtn" data-m="share" data-share>${ic('share')} Share café</button><button class="pbtn" data-m="reset" style="color:#c0392b">Reset progress</button><button class="big" data-m="resume">Resume</button>`,{
sfx:b=>tgl(b,'sfx','s'),mus:b=>tgl(b,'mus','m'),
how:()=>{resume();howTo()},resume,
reset:b=>{if(b.dataset.ok){try{localStorage.removeItem(KEY)}catch(e){/* ignore */}DL.reset();S=def();save();location.reload()}else{b.dataset.ok=1;b.textContent='Tap again to erase everything'}},
});
}
function tgl(b,k,a){S[k]^=1;Sfx.set(a,!!S[k]);b.textContent=S[k]?'On':'Off';b.setAttribute('aria-pressed',!!S[k])}
function resume(){closeModal();state='playing'}
function howTo(){modal(`<h2>How to play</h2><ol class="how"><li><b>Tap order bubbles</b> to brew faster.</li><li>Earn coins from orders & tips. <b>Upgrade stations</b> in Menu.</li><li><b>Tap cats to pet them</b> for happier guests & bigger tips.</li><li>Adopt cats, buy decor, hire staff, then expand!</li><li>Drag to look around; pinch/scroll to zoom.</li><li><b>Daily Rush Hour</b>: tap the matching treats for 60 seconds.</li></ol><button class="big" data-m="x">OK!</button>`)}
let boards=()=>[{id:'worth',label:'Net worth',format:fmt},{id:'cats',label:'Cats'},{id:'daily-'+LB.dailySeed(),label:'Rush today'},{id:'rush',label:'Rush best'}];
function openLB(){LB.submit(SLUG,'worth',worth());LB.openPanel(SLUG,boards())}
async function share(t){
if(window.CZ_PORTAL)return;
let text=t||`My cozy cat café is worth ${fmt(worth())} coins with ${S.cats.length} cat${S.cats.length===1?'':'s'}! Come visit in Purrfect Cat Café.`;
try{if(navigator.share){await navigator.share({title:'Purrfect Cat Café',text,url:URL_});return}}catch(e){if(e.name==='AbortError')return}
try{await navigator.clipboard.writeText(text+' '+URL_);toast('Link copied!')}catch(e){toast(URL_)}
}
$('bSet').onclick=()=>{Sfx.click();openSettings()};
$('bLB').onclick=$('tLB').onclick=()=>{Sfx.init();Sfx.click();openLB()};
$('tShare').onclick=()=>share();
$('bRush').onclick=()=>{Sfx.click();if(PL())startRush()};
let pendRush=false;
$('tRush').onclick=()=>{start(1);if($('modal').hidden)startRush();else pendRush=true};
$('bPlay').onclick=()=>start();
let RB=$('rBtns');RB.innerHTML=SIC.map((k,i)=>`<button aria-label="${SNAME[i]}">${ic(k)}</button>`).join('');
[...RB.children].forEach((b,i)=>b.addEventListener('pointerdown',e=>{e.preventDefault();rushTap(i)}));
let bub=null;let dirt=new Map(),locks=[];
let pos=(e,p,dy,c=0)=>{const[x,y]=scr(p,dy);e.style.left=clamp(x,c,innerWidth-c)+'px';e.style.top=y+'px'};
let uiT=0;
function ui(dt){
let h=queue[0],show=h&&h.st==='ord'&&(PL()||state==='rush');
if(show){
if(!bub||bub._c!==h){bub&&bub.remove();bub=el('bub',h.rush?h.ord.map(o=>ic(SIC[o])).join('')+'<div class="pat"><i></i></div>':ic(SIC[h.ord])+'<div class="pat"><i style="background:#3fbfa6"></i></div>',0,0);bub._c=h;bub.onpointerdown=e=>{e.preventDefault();tapBrew()}}
pos(bub,h.p,1.9);let bar=bub.querySelector('.pat i');
if(h.rush){bar.style.transform=`scaleX(${h.pat/h.patMax})`;bub.querySelectorAll('i[data-i]').forEach((e,k)=>e.classList.toggle('done',!!h.done[k]))}else bar.style.transform=`scaleX(${h.prog})`;
}else if(bub){bub.remove();bub=null}
W.seats.forEach(s=>{
let e=dirt.get(s);let need=s.dirty&&!s.clean&&S.rooms[s.room]&&PL();
if(need&&!e){e=el('dirt',ic('cup'),0,0);e.setAttribute('role','button');e.onpointerdown=ev=>{ev.preventDefault();cleanSeat(s);gain(price(0)*mult(),s.t)};dirt.set(s,e)}
if(!need&&e){e.remove();dirt.delete(s)}if(e)pos(e,s.t,1);
});
[[1,V(9.9,1.2,0)],[2,V(0,Y2+1.4,-10.6)]].forEach(([r,p])=>{
let e=locks[r];let need=!S.rooms[r]&&PL();
if(need&&!e){e=locks[r]=el('lock',`${ROOMS[r].n}<small>${ic('coin')}${fmt(ROOMS[r].cost)}</small>`,0,0);e.onclick=()=>openSheet('exp')}
if(!need&&e){e.remove();locks[r]=null}if(e){pos(e,p,0,84);let nt=$('nav').getBoundingClientRect().top;if(parseFloat(e.style.top)>nt-26)e.style.top=(nt-26)+'px'}
});
uiT-=dt;if(uiT>0)return;uiT=.2;
txt('vC',fmt(S.coins));txt('vH',fmt(S.hearts));txt('vJ',round(happy())+'%');let er=estRate();txt('vR','+'+(er<10?er.toFixed(1):fmt(er))+'/s');
let bo=boostOn();$('pB').hidden=!bo;$('bRush').hidden=S.tut<3;if(bo){let s=ceil((S.boost-now())/1000);txt('vB',`${floor(s/60)}:${String(s%60).padStart(2,'0')}`)}
let rk=rankOf(worth());txt('badge',rk[0]+' café');$('badge').style.cssText=`background:${rk[2]};color:#fff`;
let dv=DL.view();txt('streak',dv.n>1?`🔥 ${dv.n}-day streak`:'');
txt('rushCd',dv.dailyDone?DL.label().short:'Not played yet');
let nd=[0,0,0,0,0,missions().filter(m=>m.p>=m.n&&!m.c).length];
nd[0]=unl().some(i=>upCost(i)<=S.coins)?'!':0;nd[1]=BREEDS.some((d,i)=>!S.cats.includes(i)&&afford(d[8],d[9]==='h'))?'!':0;
document.querySelectorAll('#nav .dot').forEach((d,k)=>{d.hidden=!nd[k];d.textContent=nd[k]});
if(R.on){txt('rT',ceil(R.t));txt('rS',R.score);$('rBar').style.transform=`scaleX(${R.t/60})`}
afford_();tutorial();
}
function tutorial(){
let hd=$('hand');let p=null,m='',up=false;
if(PL()&&$('sheet').hidden&&$('modal').hidden){
if(S.tut===0&&bub){let r=bub.getBoundingClientRect();p=[r.left+r.width/2,r.top+r.height/2];m='Tap the order to brew it!'}
else if(S.tut===1&&cats[0]){p=scr(cats[0].p,.5+cats[0].lift);m=`Pet ${BREEDS[cats[0].i][0]}: happy guests tip more!`}
else if(S.tut===2&&S.coins<upCost(0)&&bub){let r=bub.getBoundingClientRect();p=[r.left+r.width/2,r.top+r.height/2];m='Keep brewing to earn coins!'}
else if(S.tut===2&&S.coins>=upCost(0)){let r=$('nav').children[0].getBoundingClientRect();p=[r.left+r.width/2,r.top+20];m='Upgrade your coffee machine!';up=true}
}
let g=PL()&&S.tut===2&&S.coins<upCost(0)?`Goal: ${fmt(upCost(0))} coins to upgrade coffee · ${fmt(S.coins)}/${fmt(upCost(0))}`:'';if($('goal').textContent!==g)txt('goal',g);
hd.hidden=!p;if(p){hd.style.transform=`translate(${p[0]}px,${p[1]}px)`;hd.classList.toggle('up',up);txt('handT',m);$('handT').style.left=clamp(-90,8-p[0],innerWidth-188-p[0])+'px'}
}
let PL=()=>state==='playing';
let state='loading',spawnT=2,saveT=5,worthT=30,adPause=false,last=performance.now();
let live=()=>PL()||state==='title'||state==='rush'||state==='rushdone';
function sim(dt){
if(state==='rush'){R.t-=dt;R.lock-=dt;if(R.t<=0){R.t=0;endRush()}}
else if(state!=='rushdone'){spawnT-=dt;if(spawnT<=0){spawnT=spawnInt()*rnd(.7,1.3);spawnCustomer()}}
petBoost=max(0,petBoost-dt*.3);
cats.forEach(c=>catSim(c,dt));
custs.forEach(c=>custSim(c,dt));
for(let i=custs.length-1;i>=0;i--)if(custs[i].st==='gone'&&custs[i].pop>=1){scene.remove(custs[i].m.root);if(custs[i].seat&&custs[i].seat.who===custs[i])custs[i].seat.who=null;custs.splice(i,1)}
staffSim(dt);
if(PL()){saveT-=dt;if(saveT<0){saveT=5;save()}worthT-=dt;if(worthT<0){worthT=60;LB.submit(SLUG,'worth',worth())}}
}
function anim(dt){
cats.forEach(c=>catPose(c,dt));
custs.forEach(c=>{if(c.st==='gone'){c.pop+=dt*3;c.m.root.scale.setScalar(max(0,1-c.pop))}else custPose(c,dt)});
if(toy.busy){let k=toy.k,e=k*(2-k);toy.g.position.lerpVectors(toy.from,toy.to,e);toy.g.rotation.x+=dt*8*(1-k)}
stG.forEach((g,i)=>{
if(!g)return;stAnim[i]=max(0,stAnim[i]-dt*2.2);let a=stAnim[i],h=queue[0],work=h&&h.st==='ord'&&!h.rush&&h.ord===i;
let w=work?sin(T*30)*.015:0;g.scale.set(1+sin(a*9)*a*.25+w,1-sin(a*9)*a*.2-w,1+sin(a*9)*a*.25+w);
if(g.userData.spin)g.userData.spin.forEach(s=>{s.rotation.y+=dt*(work?25:1)});
if(work&&random()<dt*6){let m=puffs.find(q=>q.t<=0);if(m){m.t=.9;m.mesh.position.copy(g.userData.steam).add(STP[i]);m.v=.7}}
});
puffs.forEach(q=>{q.t-=dt;q.mesh.visible=q.t>0;if(q.t>0){q.mesh.position.y+=q.v*dt;q.mesh.scale.setScalar(sin(min(1,q.t)*PI)*.14+.02)}});
for(let id in decG){let g=decG[id];g.userData.pop=min(1,g.userData.pop+dt*2.5);let p=g.userData.pop;g.scale.set(1,p<1?1-(1-p)**3+sin(p*PI)*.2:1,1)}
W.twinkle.forEach((im,j)=>{if(random()<.3){let k=random()*im.count|0,c=new THREE.Color(['#ffd36b','#ff9eb5','#9ee6ff','#b8ff9e','#ffb36b'][k%5]);im.setColorAt(k,c.multiplyScalar(.45+random()*.7));im.instanceColor.needsUpdate=true}});
if(state==='title'){az=PI/4+sin(T*.15)*.35;camTgt.set(1.5,0,-3);zoomT=.85}else az+=(PI/4-az)*min(1,dt*3);
camT.lerp(camTgt,min(1,dt*4));zoom+=(zoomT-zoom)*min(1,dt*6);
}
function frame(now){
requestAnimationFrame(frame);
let dt=min(.05,(now-last)/1000);last=now;
if(document.hidden||adPause||state==='loading')return;
T+=dt;if(live())sim(dt);anim(dt);placeCam();renderer.render(scene,cam);ui(dt);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state!=='loading')save()});
addEventListener('pagehide',()=>{if(state!=='loading')save()});
function start(q){
if(state!=='title')return;Sfx.init();Sfx.click();
$('title').hidden=true;$('hud').hidden=false;state='playing';home();
let away=(now()-S.last)/1000;
if(away>60&&S.earned>0){
let amt=estRate(1)*min(away,capH()*3600)*(S.staff[0]?.5:.2);
if(amt>=1)modal(`<h2>While you were away…</h2><div style="width:90px;margin:auto">${catSvg(BREEDS[S.cats[S.cats.length-1]])}</div><p>Your cats kept the café cozy for ${away>3600?(away/3600).toFixed(1)+' h':round(away/60)+' min'}.</p><div class="reward">${ic('coin')}+${fmt(amt)}</div><button class="pbtn ad" data-m="dbl">▶ Watch ad: double offline earnings</button><button class="big" data-m="col">Collect</button>`,
{col:()=>{gain(amt);closeModal();Sfx.coin();confetti()},dbl:async()=>{let ok=await rw('double_offline');gain(ok?amt*2:amt);closeModal();Sfx.jingle();confetti()},onClose:()=>{if(pendRush){pendRush=false;setTimeout(startRush,300)}}});
}else if(!S.served&&!q)firstRun();
save();
}
function firstRun(){let c=spawnCustomer();if(c){c.p.set(-.9,0,.9);c.path=[{p:qpos(0)}]}spawnT=6;toast('Your first guest is here!')}
let steps=p=>new Promise(r=>{$('lBar').style.width=p+'%';setTimeout(r,30)});
(async function boot(){
Ads.init({onPause:()=>{adPause=true;Sfx.set('muted',true)},onResume:()=>{adPause=false;last=performance.now()},onMute:()=>Sfx.set('muted',true),onUnmute:()=>Sfx.set('muted',false)});
Sfx.set('s',!!S.sfx);Sfx.set('m',!!S.mus);
await steps(20);resize();W=buildWorld(scene);
await steps(55);
DECOR.forEach(d=>(d.sp||[]).forEach(s=>W.spots[0].push({p:V(s[0],s[1],s[2]),fl:s[3]!=null?V(s[3],0,s[4]):null,dec:d.id})));
toy={g:new THREE.Group(),busy:null};add(toy.g,SPH,'#ff8fb0',0,.14,0,.14);add(toy.g,new THREE.TorusGeometry(.14,.015,6,20),'#fff',0,.14,0).rotation.y=1;toy.g.position.set(1,0,2.5);scene.add(toy.g);
let pm=mat('#ffffff',{transparent:true,opacity:.7});for(let k=0;k<18;k++){let m=add(scene,SPH,pm);m.visible=false;puffs.push({mesh:m,t:0,v:0})}
for(let i=0;i<4;i++)setStation(i);applyDecor();applyRooms();staffSync();S.cats.forEach(i=>spawnCat(i));{let t=accGrant();if(t){cats.forEach(dress);setTimeout(()=>toast('🔥 Streak reward: '+t),2500)}}
W.seats.forEach(s=>{if(s.dirty)s.cup.visible=true});
await steps(85);placeCam();renderer.render(scene,cam);await steps(100);
$('logoT').innerHTML=['Purrfect','Cat Café'].map((w,k)=>`<span class="${k?'l2':''}">${[...w].map((ch,j)=>`<b style="animation-delay:${(j+k*8)*.08}s">${ch===' '?'&nbsp;':ch}</b>`).join('')}</span>`).join('');
$('logoCat').innerHTML=catSvg(BREEDS[0]);
tInfo();setInterval(()=>{if(state==='title')tInfo()},30000);
$('load').hidden=true;$('title').hidden=false;state='title';$('bPlay').focus();
requestAnimationFrame(frame);
})();
// title: café rank, cats, streak; Rush button sub-label = shared daily label (UTC reset, shown as a countdown)
function tInfo(){let rk=rankOf(worth()),l=DL.label();$('tInfo').textContent=`${rk[0]} café · ${S.cats.length} cat${S.cats.length===1?'':'s'} · ${DL.streakLabel()}`;txt('tRushL',l.short);$('tRush').setAttribute('aria-label','Daily Rush Hour: '+l.long);$('tRush').classList.toggle('dn',l.done)}
// next-goal panel: net worth to the next café rank
function goalData(){let w=worth(),n=RANKS.find(r=>r[1]>w);return n?{label:'Next café rank',name:n[0]+' café',cur:floor(w),max:n[1],unit:'coins',icon:'🏆',leftText:`${(n[1]-floor(w)).toLocaleString('en-US')} more coins of net worth`,doneText:'Rank up!'}:null}
let findSt=s=>typeof s==='number'?s:SNAME.indexOf(s);
window.__game={accInfo:()=>({acc:S.acc,accs:S.accs.slice(),worn:cats.filter(c=>c.acc).length,cats:cats.length}),
daily:DL,get state(){return state},start,startRush,endRush,rushServe(){let c=queue[0];if(c&&c.rush&&c.st==='ord')rushTap(c.ord[c.done.indexOf(0)]);return R.score},
debugCoins(n){S.coins+=n;S.earned+=n;S.life+=n;return S.coins},debugHearts(n){S.hearts+=n;return S.hearts},
upgrade(s){buyUp(findSt(s),1);return S.st},adoptCat(i){adopt(i,1);return S.cats.length},spawnCustomer:()=>!!spawnCustomer(),
tick(sec){let r=estRate();gain(r*sec);let n=floor(sec/max(spawnInt(),2));S.served+=n;prog('serve',n);return this.stats()},
petCat(i=0){petCat(cats[i]);return S.pets},serve(){let c=queue[0];if(c&&c.st==='ord'&&!c.rush)served(c);return S.served},
unlockRoom:r=>unlockRoom(r,1),buyDecor:id=>buyDecor(id,1),hire:k=>hire(k,1),branch:()=>branch(1),openSheet,closeSheet,closeModal,
view(x,z,zm){camTgt.set(x,0,z);zoomT=zm},
away(sec){S.last=now()-sec*1000},
stats:()=>({state,coins:floor(S.coins),hearts:S.hearts,rate:+estRate().toFixed(2),mult:+mult().toFixed(2),comfort:comfort(),happy:round(happy()),stations:S.st.slice(),cats:S.cats.length,rooms:S.rooms.slice(),staff:S.staff.slice(),customers:custs.length,queue:queue.length,served:S.served,worth:floor(worth()),branches:S.br,rush:R.on?{t:R.t,score:R.score}:null,rushBest:S.rushBest}),
};
