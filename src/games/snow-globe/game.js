// Snow Globe Village (CozyPlay, slug snow-globe). Debug API on window.__game:
// state: loading|title|playing|paused|levelup|photo|catch|catchover; start(); place(type, slot)->bool (costs cheer)
// shake(); debugCheer(n); debugUnlockAll(); debugLevelUp(); items [{type,slot}]; types; slots (0 centre, 1-6 inner, 7-18 outer, 19 train rim)
// setNight(b); fireworks(); collectAll(); openAdvent(); photo(b); tutorialSkip(); startCatch(daily); catchTap(); endCatch()
// v2: advent -> {owned, shown} (read-only; decorations are hidden only when no free spot is left)
import*as V from'three';
import{Ads}from'../_shared/ads.js';
import{LB}from'../_shared/leaderboard.js';
import{TYPES,makeModel,GLOWS,HALOS,mat,TRACK_R,haloTexture,ADVENT,ADV_SPOTS,makeAdvent}from'./models.js';
import{makeSky,makeSnow,makeFx,makeConfetti,Au}from'./fx.js';
import{createDaily,dayIndex,msToReset}from'../_shared/daily.js';
import{nextGoal}from'../_shared/nextgoal.js';
const{PI,abs,acos,atan2,ceil,cos,floor,hypot,imul,max,min,random:rnd,round,sign,sin,sqrt,tan}=Math;
const SLUG='snow-globe',KEY='cozyplay.'+SLUG,URL_='https://cozyplay-games.pages.dev/'+SLUG+'/';
const $=(id)=>document.getElementById(id),q=(m,s)=>m.querySelector(s),cl=(id,c,on)=>$(id).classList.toggle(c,!!on),rect=(e)=>e.getBoundingClientRect(),has=(id,c)=>$(id).classList.contains(c);
const TAU=PI*2,CY=2.4,R=10,BASE=4.2;
const groundY=(r)=>(r<8.9?0:.55*((r-8.9)/.85)**2);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse=matchMedia('(pointer:coarse)').matches;
const IC={
star:'<path class="f" d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/>',
flake:'<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
gear:'<path d="M4 7h16M4 12h16M4 17h16"/>',
moon:'<path class="f" d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
sun:'<circle class="f" cx="12" cy="12" r="4.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>',
cam:'<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.5"/>',
build:'<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-5h4v5"/>',
cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
goal:'<path d="M6 21V3M6 4h11l-2.5 4L17 12H6"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
play:'<path class="f" d="M7 4.5v15l12.5-7.5z"/>',
gift:'<path d="M4 11h16v10H4zM2.5 7h19v4h-19zM12 7v14M12 7C10 3 6 3.5 7 6.5M12 7c2-4 6-3.5 5-.5"/>',
cup:'<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3.5a3.5 3.5 0 0 0 4 4M17 5h3.5a3.5 3.5 0 0 1-4 4M12 14v4M8 21h8"/>',
fire:'<path class="f" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 2-5 0 2 1 3 2 3 0-4-1-6 2-10z"/>',
share:'<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
globe:'<circle cx="12" cy="10" r="7.5"/><path d="M5 21h14M8 17.5L7 21M16 17.5l1 3.5M7.5 12.5c3 1.5 6 1.5 9 0"/>',
hand:'<path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10h.5V8.5a1.5 1.5 0 0 1 3 0V10.5a1.5 1.5 0 0 1 3 0V16a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.8 15a1.5 1.5 0 0 1 2.4-1.8L9 16z"/>',
};
const svg=(k)=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const icons=(root)=>root.querySelectorAll('[data-i]').forEach((e)=>{if(!q(e,'svg'))e.insertAdjacentHTML('afterbegin',svg(e.dataset.i));});
const fmt=(n)=>floor(n).toLocaleString('en-US');
// v2: ONE reset clock for everything daily (advent door, extra gift, streak, Daily Challenge): UTC midnight, shown in local time.
// The day number and reset come from the shared kit (_shared/daily.js), the same clock as the streak and LB.dailySeed().
const day=()=>dayIndex(Date.now()),utc=()=>new Date(),untilReset=()=>msToReset(Date.now());
const k2d=(v)=>{if(typeof v==='number')return v;const m=/^(\d+)-(\d+)-(\d+)$/.exec(v||'');return m?Date.UTC(+m[1],m[2]-1,+m[3])/864e5:-1;};
const cln=(v)=>v.replace(/[^\p{L}\p{N} '_-]/gu,'').trim().slice(0,16);
const esc=(s)=>String(s).replace(/[&<>"]/g,(c)=>'&#'+c.charCodeAt(0)+';');
const DEF=()=>({name:'',cheer:40,xp:0,lvl:1,items:[{t:'tree',s:0,b:6},{t:'cottage-red',s:1,b:4},{t:'fir',s:4,b:0},{t:'snowman',s:3,b:1},{t:'fir',s:13,b:0},{t:'lamp',s:7,b:0}],
st:{b:{},shakes:0,adv:0,col:0,night:0,fw:0,cat:0},gd:[],adv:{n:0,day:-1,extra:-1,got:[]},dbl:0,night:false,sound:true,music:true,tut:0,seen:Date.now(),streak:{d:-1,n:0},best:0,earned:0});
let S;
try{S=Object.assign(DEF(),JSON.parse(localStorage.getItem(KEY))||{});}catch(e){S=DEF();}
let dirty=false,migAdv=0;
// v2 save migration (v1 -> v2): local-date keys 'Y-M-D' become UTC day numbers for the same calendar date;
// doors already opened (adv.n) are credited with their advent decorations 1..min(n,24).
if(!(S.v>=2)){
S.adv=Object.assign({n:0,day:-1,extra:-1},S.adv);S.adv.day=k2d(S.adv.day);S.adv.extra=k2d(S.adv.extra);
S.streak={d:k2d(S.streak&&S.streak.d),n:(S.streak&&S.streak.n)||0};
if(!Array.isArray(S.adv.got)){S.adv.got=Array.from({length:min(24,S.adv.n|0)},(_,i)=>i+1);migAdv=S.adv.got.length;}
S.v=2;dirty=true;
}
const save=()=>{S.seen=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S,(k,v)=>(k==='g'||k==='bub'?undefined:v)));}catch(e){}dirty=false;};
setInterval(()=>dirty&&save(),4000);
addEventListener('pagehide',save);
// v2 shared daily kit = the ONE streak (migrates S.streak once; S.streak is kept for older builds, no longer written).
// A day counts when the player collects cheer, finishes a Snowflake Catch or collects an advent gift.
// v2.1 (#2): milestones 3/7/14/30 unlock a globe trim (colour of the brass rings and name plate frame), picked in Goals.
const DL=createDaily(SLUG);let NG=null;
const TRIM={3:['#c9d3dc','Silver'],7:['#e8a598','Rose gold'],14:['#8fc8ff','Frost'],30:['#9fe8c4','Aurora']};
function trims(){const t=[];for(const m of DL.pendingMilestones())if(TRIM[m]){S.trims=S.trims||[];if(!S.trims.includes(m))S.trims.push(m);DL.claim(m);t.push(`🎁 ${TRIM[m][1]} globe trim unlocked! (Goals)`);dirty=true;}return t.join(' ');}
function setTrim(){const k=S.trim&&(S.trims||[]).includes(S.trim)?TRIM[S.trim][0]:'#e2b457';brass.color.set(k);drawPlate();}
function played(ev,quiet){ev=ev||DL.play();if(!ev.counted)return'';const t=[ev.milestones.length?`🔥 ${ev.milestones[ev.milestones.length-1]}-day streak!`:'',trims(),ev.earnedFreeze?'❄️ Streak freeze earned':'',ev.usedFreezes?'❄️ A freeze saved your streak!':''].filter(Boolean).join(' ');if(t&&!quiet)setTimeout(()=>toast(t),900);return t;}
const G={state:'loading'};
window.__game=G;G.daily=DL;G.trimInfo=()=>({trims:S.trims||[],trim:S.trim||0,color:"#"+brass.color.getHexString()});
const NEED=[0,50,150,330,620,1050,1700,2600,3800,5300,7200,9500];
const need=(l)=>NEED[l]??9500+(l-11)*2500;
const RANKS=[['Bronze',0],['Silver',150],['Gold',300],['Platinum',500],['Diamond',800]];
const rankOf=(b)=>{let i=0;RANKS.forEach((r,k)=>{if(b>=r[1])i=k;});return i;};
const GOALS=[
['Build 2 new cottages',(s)=>Object.keys(s.st.b).filter((k)=>k.startsWith('cottage')).reduce((a,k)=>a+s.st.b[k],0),2,30],
['Shake the globe 3 times',(s)=>s.st.shakes,3,20],
['Open an advent door',(s)=>s.st.adv,1,30],
['Collect 150 cheer',(s)=>s.st.col,150,40],
['Light up the night',(s)=>s.st.night,1,25],
['Catch 15 golden flakes',(s)=>s.st.cat,15,50],
['Place 2 more lamp posts',(s)=>s.st.b.lamp||0,2,40],
['Open the Bakery',(s)=>s.st.b.bakery||0,1,60],
['Decorate with 12 items',(s)=>s.items.length,12,100],
['Build the Toy Train',(s)=>s.st.b.train||0,1,150],
['Launch a fireworks show',(s)=>s.st.fw,1,120],
['Fill every plot',(s)=>s.items.length,20,300],
['Collect 5,000 cheer',(s)=>s.st.col,5000,400],
];
const canvas=$('c');
let renderer;
try{
renderer=new V.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
}catch(e){
$('load').innerHTML='<p style="max-width:300px;text-align:center">Sorry, your browser cannot show 3D graphics (WebGL). Try another browser or enable hardware acceleration.</p>';
throw e;
}
renderer.setPixelRatio(min(devicePixelRatio,2));
renderer.toneMapping=V.ACESFilmicToneMapping;
renderer.outputColorSpace=V.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=V.PCFShadowMap;
const scene=new V.Scene();
const cam=new V.PerspectiveCamera(40,1,.5,1000);
const sky=makeSky(scene);
const pivot=new V.Group();pivot.position.y=-BASE;scene.add(pivot);
const inner=new V.Group();inner.position.y=BASE;pivot.add(inner);
const hemi=new V.HemisphereLight('#dceeff','#f2dccb',1.3);scene.add(hemi);
const sun=new V.DirectionalLight('#fff0dc',2.6);sun.position.set(9,20,12);sun.castShadow=true;
const sm=sun.shadow;sm.mapSize.setScalar(coarse?1024:2048);Object.assign(sm.camera,{left:-12,right:12,top:12,bottom:-12,near:2,far:50});sm.bias=-.0004;sm.normalBias=.03;
scene.add(sun);scene.add(sun.target);
const warm=new V.PointLight('#ffb35c',0,16,1.5);warm.position.set(0,3.5,0);inner.add(warm);
const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new V.CanvasTexture(c);t.colorSpace=V.SRGBColorSpace;t.anisotropy=4;return t;};
const gGeo=new V.RingGeometry(0,9.8,96,24);gGeo.rotateX(-PI/2);
{const p=gGeo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,groundY(hypot(p.getX(i),p.getZ(i))));gGeo.computeVertexNormals();}
const ground=new V.Mesh(gGeo,new V.MeshStandardMaterial({roughness:.92,map:tex(512,512,(x,w)=>{
x.fillStyle='#f7faff';x.fillRect(0,0,w,w);
for(let i=0;i<2500;i++){x.fillStyle=`rgba(${150+rnd()*60},${180+rnd()*40},255,.08)`;x.beginPath();x.arc(rnd()*w,rnd()*w,2+rnd()*10,0,TAU);x.fill();}
x.strokeStyle='rgba(170,190,225,.35)';x.lineWidth=16;x.beginPath();x.arc(256,256,129,0,TAU);x.stroke();
})}));
ground.material.map.flipY=false;
ground.receiveShadow=true;inner.add(ground);
const wood=new V.MeshStandardMaterial({roughness:.55,map:tex(256,64,(x,w,h)=>{x.fillStyle='#7a4a2e';x.fillRect(0,0,w,h);for(let i=0;i<40;i++){x.strokeStyle=`rgba(${40+rnd()*40},20,10,${.15+rnd()*.2})`;x.lineWidth=1+rnd()*2;x.beginPath();const y=rnd()*h;x.moveTo(0,y);x.bezierCurveTo(w/3,y+6,w/2,y-6,w,y+rnd()*4);x.stroke();}})});
const standPts=[[0,-4.2],[11.5,-4.2],[11.9,-3.95],[11.9,-3.55],[11.35,-3.25],[10.95,-1.6],[10.5,-.6],[10.05,-.18],[9.9,.06],[9.7,.06]].map(([r,y])=>new V.Vector2(r,y));
const stand=new V.Mesh(new V.LatheGeometry(standPts,96),wood);stand.receiveShadow=true;stand.castShadow=true;inner.add(stand);
const brass=mat('#e2b457',{metalness:.55,roughness:.3});
[[9.92,.02,.16],[11.4,-3.27,.12],[11.92,-3.75,.1]].forEach(([r,y,t])=>{const m=new V.Mesh(new V.TorusGeometry(r,t,10,120),brass);m.rotation.x=PI/2;m.position.y=y;inner.add(m);});
const plate=new V.Group();plate.position.set(0,-2.25,11.1);plate.rotation.x=-.24;inner.add(plate);
const plateCv=document.createElement('canvas');plateCv.width=640;plateCv.height=128;
const plateTex=new V.CanvasTexture(plateCv);plateTex.colorSpace=V.SRGBColorSpace;plateTex.anisotropy=4;
plate.add(new V.Mesh(new V.BoxGeometry(5.3,1.15,.1),brass));
const pf=new V.Mesh(new V.PlaneGeometry(5.05,.95),new V.MeshStandardMaterial({map:plateTex,roughness:.5,emissive:'#ffffff',emissiveMap:plateTex,emissiveIntensity:.12}));pf.position.z=.06;plate.add(pf);
function drawPlate(){
const x=plateCv.getContext('2d'),w=640,h=128,g=x.createLinearGradient(0,0,0,h);
g.addColorStop(0,'#3b2416');g.addColorStop(1,'#22140c');x.fillStyle=g;x.fillRect(0,0,w,h);
x.strokeStyle=S.trim&&(S.trims||[]).includes(S.trim)?TRIM[S.trim][0]:'#e8c06a';x.lineWidth=5;x.strokeRect(10,10,w-20,h-20);
x.fillStyle='#ffd77a';x.textAlign='center';x.textBaseline='middle';
const t=(S.name||'Snow Globe')+' Village';let fs=58;x.font=`900 ${fs}px Nunito, ui-rounded, system-ui, sans-serif`;
while(x.measureText(t).width>w-80&&fs>26){fs-=2;x.font=`900 ${fs}px Nunito, ui-rounded, system-ui, sans-serif`;}
x.fillText(t,w/2,h/2+3);plateTex.needsUpdate=true;
}
const blob=new V.Mesh(new V.PlaneGeometry(34,34),new V.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(128,128,(x)=>{const g=x.createRadialGradient(64,64,10,64,64,64);g.addColorStop(0,'rgba(10,15,50,.55)');g.addColorStop(1,'rgba(10,15,50,0)');x.fillStyle=g;x.fillRect(0,0,128,128);})}));
blob.rotation.x=-PI/2;blob.position.y=-BASE-.02;scene.add(blob);
const nightU={value:0};
const glass=(side,k)=>{
const m=new V.Mesh(new V.SphereGeometry(R,64,40,0,TAU,0,acos(-CY/R)),new V.ShaderMaterial({
transparent:true,depthWrite:false,side,uniforms:{uN:nightU},
vertexShader:'varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
fragmentShader:`uniform float uN;varying vec3 vN,vV;void main(){vec3 n=normalize(vN)*${side===V.BackSide?'-1.':'1.'};float f=1.-abs(dot(n,vV));float fr=pow(f,3.);vec3 r=reflect(-vV,n);
float sp=pow(max(dot(r,normalize(vec3(-.45,.6,.65))),0.),120.);float sp2=pow(max(dot(r,normalize(vec3(.7,.2,.7))),0.),30.)*.25;
vec3 c=mix(vec3(.78,.9,1.),vec3(1.),fr);gl_FragColor=vec4(c*(1.+sp*2.),(.012+fr*.42+sp*1.3+sp2)*${k.toFixed(2)}*(1.-uN*.3));}`,
}));
m.position.y=CY;m.renderOrder=side===V.BackSide?3:4;inner.add(m);return m;
};
glass(V.BackSide,.45);glass(V.FrontSide,1);
const snow=makeSnow(inner,reduce?1000:coarse?2600:4000,new V.Vector3(0,CY,0),R-.35,groundY);
const fx=makeFx(inner);
fx.onBoom=()=>Au.boom();
const conf=makeConfetti($('cf'));
const SLOTS=[{x:0,z:0,r:0}];
for(let i=0;i<6;i++){const a=i/6*TAU+TAU/12;SLOTS.push({x:sin(a)*3.4,z:cos(a)*3.4,r:1});}
for(let i=0;i<12;i++){const a=i/12*TAU;SLOTS.push({x:sin(a)*6.5,z:cos(a)*6.5,r:2});}
SLOTS.push({x:0,z:0,r:3});
const okSlot=(t,s)=>{const d=TYPES[t],r=SLOTS[s].r;return d.rim?r===3:d.big?r===0||r===2:r<3;};
const markMat=new V.MeshBasicMaterial({color:'#ff5f8a',transparent:true,opacity:1,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4});
const markers=SLOTS.map((s)=>{const m=new V.Mesh(s.r===3?new V.RingGeometry(TRACK_R-.4,TRACK_R+.4,96):new V.RingGeometry(.8,1.3,40),markMat);m.rotation.x=-PI/2;m.position.set(s.x,.08,s.z);m.visible=false;m.renderOrder=1;inner.add(m);return m;});
const bubTex=tex(128,128,(x)=>{x.fillStyle='#fff';x.shadowColor='rgba(0,0,60,.3)';x.shadowBlur=10;x.beginPath();x.arc(64,64,50,0,TAU);x.fill();x.shadowBlur=0;x.fillStyle='#f5b301';x.beginPath();for(let i=0;i<10;i++){const r=i%2?17:38,a=i/10*TAU-PI/2;x.lineTo(64+cos(a)*r,66+sin(a)*r);}x.fill();});
const bubMat=new V.SpriteMaterial({map:bubTex,depthTest:false});
const items=[];
const prodCap=(p)=>max(10,p*8),ready=(it)=>it.b>=max(2,TYPES[it.t].p*.5);
function spawn(it,drop){
const s=SLOTS[it.s],g=makeModel(it.t),d=TYPES[it.t];
g.scale.setScalar(it.k=d.rim?1:d.big?1.1:1.3);
g.position.set(s.x,0,s.z);g.rotation.y=s.r===3||s.r===0?0:atan2(s.x,s.z);
const box=new V.Box3().setFromObject(g);it.h=it.t==='train'?1.6:box.max.y/it.k;
const bub=new V.Sprite(bubMat);bub.scale.setScalar(0);bub.renderOrder=6;
bub.position.set(it.t==='train'?TRACK_R:0,it.h+.8,0);g.add(bub);
g.userData.it=it;it.g=g;it.bub=bub;it.a=drop?0:1;it.ph=rnd()*9;
inner.add(g);items.push(it);layoutAdv();
}
function clearItems(){items.forEach((it)=>inner.remove(it.g));items.length=0;advs.forEach((o)=>inner.remove(o.g));advs.length=0;}
const advs=[];
// Advent decorations never sit on built items: each takes the free candidate spot nearest its preferred spot
// (96 candidates on r=5.0 and r=7.55), re-laid out whenever the village changes; hidden if nothing fits (still owned).
const ADV_C=[];for(let k=0;k<96;k++){const a=(k>>1)/48*TAU+PI/12,r=k%2?7.55:5;ADV_C.push({x:sin(a)*r,z:cos(a)*r});}
const itemR=(it)=>{const d=TYPES[it.t];return d.rim?0:d.big?2.15:['lamp','snowman','lantern'].includes(it.t)?.85:1.2;};
function layoutAdv(){
const used=[];
advs.slice().sort((a,b)=>a.d-b.d).forEach((o)=>{
const pref=ADV_SPOTS[o.d-1];let best=null,bd=1e9;
for(const c of ADV_C){
if(items.some((it)=>{const r=itemR(it);if(!r)return false;const sl=SLOTS[it.s];return hypot(c.x-sl.x,c.z-sl.z)<r+.45;}))continue;
if(used.some((u)=>hypot(c.x-u.x,c.z-u.z)<.95))continue;
const d=hypot(c.x-pref.x,c.z-pref.z);if(d<bd){bd=d;best=c;}
}
o.g.visible=!!best;if(!best)return;used.push(best);
o.g.position.x=best.x;o.g.position.z=best.z;o.g.rotation.y=atan2(best.x,best.z);
});
}
function spawnAdv(door,drop){
if(advs.some((o)=>o.d===door))return;
const i=door-1,g=makeAdvent(i);g.scale.setScalar(1.15);
inner.add(g);const o={d:door,g,a:drop?0:1,ph:rnd()*9};advs.push(o);layoutAdv();
if(drop&&g.visible)setTimeout(()=>fx.sparkle(new V.Vector3(g.position.x,.4,g.position.z),'#ffe27a',30,2.6,.35),650);
}
const camS={yaw:.5,pitch:.4,dist:40,ty:3.4},camT={...camS};
let fitD=40,fitTy=3.4;
function resize(){
const w=innerWidth,h=innerHeight,a=w/h;
renderer.setPixelRatio(min(devicePixelRatio,2));renderer.setSize(w,h,false);
cam.aspect=a;cam.fov=a<.8?48:36;cam.updateProjectionMatrix();
const tv=tan(cam.fov*PI/360);
fitD=max(8.8/tv,(a<.8?11.6:13)/(tv*a))+(a<.8?3:8);fitTy=a<.8?1.4:4;
camT.dist=min(max(camT.dist,fitD*.45),fitD*1.25);
const uS=h*renderer.getPixelRatio()/(2*tv);snow.u.uS.value=uS;fx.u.uS.value=uS;sky.u.uPR.value=renderer.getPixelRatio();
}
addEventListener('resize',resize);
const ptrs=new Map();let drag=null,pinch=0,rev=[],lastDx=0;
canvas.addEventListener('pointerdown',(e)=>{
Au.init();try{canvas.setPointerCapture(e.pointerId);}catch(er){}ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
if(ptrs.size===1)drag={x:e.clientX,y:e.clientY,t:performance.now(),moved:0};
if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch=hypot(a.x-b.x,a.y-b.y);drag&&(drag.moved=99);}
});
canvas.addEventListener('pointermove',(e)=>{
const p=ptrs.get(e.pointerId);if(!p)return;
const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
if(ptrs.size===2){const[a,b]=[...ptrs.values()],d=hypot(a.x-b.x,a.y-b.y);if(pinch)zoom(pinch/d);pinch=d;return;}
if(!drag)return;
drag.moved+=abs(dx)+abs(dy);
if(drag.moved>8&&G.state!=='catch'){camT.yaw-=dx*.006;camT.pitch=min(1.15,max(.02,camT.pitch+dy*.004));}
if(abs(dx)>9&&sign(dx)!==sign(lastDx)){const now=performance.now();rev=rev.filter((t)=>now-t<700);rev.push(now);lastDx=dx;if(rev.length>=5){rev=[];shake();}}
});
const up=(e)=>{
if(!ptrs.has(e.pointerId))return;
ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=0;
if(drag&&ptrs.size===0){if(drag.moved<10&&performance.now()-drag.t<600)tap(e.clientX,e.clientY);drag=null;}
};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('wheel',(e)=>{e.preventDefault();zoom(1+sign(e.deltaY)*.1);},{passive:false});
const zoom=(k)=>{if(G.state!=='catch')camT.dist=min(fitD*1.25,max(fitD*.45,camT.dist*k));};
addEventListener('keydown',(e)=>{
if(e.target.tagName==='INPUT')return;
if(e.key==='s'||e.key==='S')shake();
else if(e.key==='n'||e.key==='N')setNight(!S.night);
else if(e.key==='Escape'){if(photoOn)photo(false);else if(!has('modal','off'))closeModal();else cancelPlace();}
else if(e.key==='ArrowLeft')camT.yaw+=.2;else if(e.key==='ArrowRight')camT.yaw-=.2;
});
const ray=new V.Raycaster();ray.camera=cam;
const v2=new V.Vector2(),v3=new V.Vector3();
function screenOf(obj,off=0){obj.getWorldPosition(v3);v3.y+=off;v3.project(cam);return{x:(v3.x+1)/2*innerWidth,y:(1-v3.y)/2*innerHeight,z:v3.z};}
function tap(x,y){
if(photoOn){photoPing();return;}
if(G.state==='catch')return catchTap(x,y);
if(G.state!=='playing')return;
v2.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(v2,cam);
if(sel){
const h=ray.intersectObject(ground)[0];if(!h)return;
const p=inner.worldToLocal(h.point.clone()),r=hypot(p.x,p.z);
let best=-1,bd=1.9;
SLOTS.forEach((s,i)=>{if(!okSlot(sel,i)||items.some((it)=>it.s===i))return;const d=s.r===3?(r>7.6?0:99):hypot(p.x-s.x,p.z-s.z);if(d<bd){bd=d;best=i;}});
if(best>=0)place(sel,best);else Au.fail();
return;
}
const hit=ray.intersectObjects(items.map((i)=>i.g),true)[0];
if(!hit)return;
let o=hit.object;while(o&&!o.userData.it)o=o.parent;
if(!o)return;
const it=o.userData.it;
if(ready(it))collect(it);
else if(it.t==='fireworks')fireworks(8);
else{it.a=.55;Au.pop();fx.sparkle(it.g.position.clone().setY(it.h*.7),'#ffffff',14,2,.25);itemInfo(it);}
}
const mult=()=>(S.dbl>Date.now()?2:1);
function addCheer(n,from){
n=round(n);S.cheer+=n;S.earned+=max(0,n);dirty=true;
if(from)flyStars(from,n);else hud();
}
function addXP(n){
S.xp+=n;let up=0;
while(S.xp>=need(S.lvl)){S.lvl++;up=1;}
if(up)setTimeout(()=>levelUp(S.lvl),700);
hud();
}
function collect(it,quiet){
const n=floor(it.b);if(n<1)return 0;
it.b-=n;S.st.col+=n;addXP(ceil(n/2));played();
const p=screenOf(it.bub);
addCheer(n,p);floatTxt(p.x,p.y,'+'+n);
fx.sparkle(it.bub.getWorldPosition(new V.Vector3()).sub(inner.getWorldPosition(new V.Vector3())),'#ffd65e',quiet?8:22);
if(!quiet)Au.coin();
if(S.tut===0)tutNext();
goalsUI();
return n;
}
function collectAll(){let k=0;items.forEach((it)=>{if(ready(it))k+=collect(it,1);});if(k)Au.coin();return k;}
function place(type,s){
const d=TYPES[type];
if(!d||s<0||s>=SLOTS.length||!okSlot(type,s)||items.some((i)=>i.s===s))return false;
if(d.l>S.lvl||S.cheer<d.c){Au.fail();toast(d.l>S.lvl?`Unlocks at level ${d.l}`:'Not enough cheer yet');return false;}
S.cheer-=d.c;const it={t:type,s,b:0};S.items.push(it);S.st.b[type]=(S.st.b[type]||0)+1;
spawn(it,1);Au.whoosh();setTimeout(()=>{Au.tone(160,.25,'sine',.35,60);fx.sparkle(new V.Vector3(SLOTS[s].x,.3,SLOTS[s].z),'#ffffff',40,3.2,.4);},420);
addXP(d.c);cancelPlace();if(S.tut===3)tutNext();goalsUI();dirty=true;buildCards();
return true;
}
function removeItem(it){
inner.remove(it.g);items.splice(items.indexOf(it),1);S.items.splice(S.items.indexOf(it),1);layoutAdv();
addCheer(floor(TYPES[it.t].c/2),screenOf(it.g,1));Au.pop();dirty=true;
}
function hud(){
$('cheer').textContent=fmt(S.cheer);$('lv').textContent=S.lvl;
$('xpb').style.width=min(100,(S.xp-need(S.lvl-1))/(need(S.lvl)-need(S.lvl-1))*100)+'%';
$('bNight').innerHTML=svg(S.night?'sun':'moon');
}
function floatTxt(x,y,t,col){
const e=document.createElement('div');e.className='ft';e.textContent=t;if(col)e.style.textShadow=`0 2px 0 ${col},0 3px 8px rgba(0,0,0,.35)`;e.style.left=x+'px';e.style.top=y+'px';$('fly').appendChild(e);
e.animate([{transform:'translate(-50%,-50%) scale(.5)',opacity:0},{transform:'translate(-50%,-110%) scale(1.15)',opacity:1,offset:.25},{transform:'translate(-50%,-260%) scale(1)',opacity:0}],{duration:1100,easing:'ease-out'}).onfinish=()=>e.remove();
}
function flyStars(from,n){
const r=rect($('pCheer')),tx=r.left+22,ty=r.top+r.height/2,k=min(7,1+(n/6|0));
for(let i=0;i<k;i++){
const e=document.createElement('div');e.className='fs';e.innerHTML=svg('star');$('fly').appendChild(e);
const ox=from.x+(rnd()-.5)*60,oy=from.y+(rnd()-.5)*40;
e.animate([{left:from.x+'px',top:from.y+'px',transform:'scale(.3)'},{left:ox+'px',top:oy+'px',transform:'scale(1.2)',offset:.3},{left:tx+'px',top:ty+'px',transform:'scale(.7)'}],{duration:750+i*70,easing:'cubic-bezier(.5,0,.6,1)'}).onfinish=()=>{e.remove();cl('pCheer','bump',0);void $('pCheer').offsetWidth;cl('pCheer','bump',1);hud();};
}
}
let toastT;
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),2200);}
const confettiAt=(el)=>{const r=(el||$('mc')).getBoundingClientRect();conf.burst(r.left+r.width/2,r.top+40,reduce?40:140);};
let sel=null;
const thumbs={};
function buildCards(){
$('cards').innerHTML=Object.entries(TYPES).map(([k,d])=>`<button class="card ${d.l>S.lvl?'lock':S.cheer<d.c?'poor':''}" data-t="${k}" aria-label="${d.n}, costs ${d.c} cheer${d.l>S.lvl?', unlocks at level '+d.l:''}"><img alt="" src="${thumbs[k]||''}"><div>${d.n}</div><span class="cost">${d.l>S.lvl?'Lv '+d.l:svg('star')+d.c}</span></button>`).join('');
$('cards').querySelectorAll('.card').forEach((b)=>{b.onclick=()=>selectType(b.dataset.t);});
}
function openDrawer(o){cl('drawer','open',o);if(o){buildCards();Au.click();if(S.tut===1)tutNext();}}
function selectType(t){
const d=TYPES[t];
if(d.l>S.lvl){toast(`${d.n} unlocks at village level ${d.l}`);Au.fail();return;}
if(S.cheer<d.c){toast(`Need ${d.c-S.cheer} more cheer — tap the stars!`);Au.fail();return;}
if(!SLOTS.some((s,i)=>okSlot(t,i)&&!items.some((it)=>it.s===i))){toast(d.rim?'Only one train track fits':'No free spot — store something first');Au.fail();return;}
sel=t;Au.click();openDrawer(false);cl('placeBar','on',1);$('placeTxt').textContent='Tap a glowing spot';
$('bottom').style.visibility='hidden';
markers.forEach((m,i)=>{m.visible=okSlot(t,i)&&!items.some((it)=>it.s===i);});
if(S.tut===2)tutNext();
}
function cancelPlace(){sel=null;markers.forEach((m)=>{m.visible=false;});cl('placeBar','on',0);$('bottom').style.visibility='';}
const wob={x:0,z:0,vx:0,vz:0};
let lastShake=-99,motionAsked=false,tNow=0;
function shake(){
if(!['playing','catch','title'].includes(G.state))return;
Au.init();const a=reduce?.12:.4;
wob.vx+=(rnd()<.5?-1:1)*a*(.7+rnd()*.5);wob.vz+=(rnd()-.5)*a;
snow.shake(1);Au.whoosh();Au.jingle();S.st.shakes++;dirty=true;
if(G.state==='playing'&&tNow-lastShake>20){
lastShake=tNow;const n=(3+S.lvl*2)*mult(),r=rect($('bShake'));
addCheer(n,{x:r.left+r.width/2,y:r.top});floatTxt(r.left+r.width/2,r.top-10,'+'+n);
}
if(S.tut===4)tutNext();
goalsUI();
}
function askMotion(){
if(motionAsked)return;motionAsked=true;
const DM=window.DeviceMotionEvent;if(!DM)return;
const go=()=>{let last=0,lm=0;addEventListener('devicemotion',(e)=>{const g=e.accelerationIncludingGravity;if(!g||g.x==null)return;const m=hypot(g.x,g.y,g.z),d=abs(m-lm);lm=m;if(d>14&&performance.now()-last>1500){last=performance.now();shake();}});};
try{if(typeof DM.requestPermission==='function')DM.requestPermission().then((r)=>r==='granted'&&go()).catch(()=>{});else go();}catch(e){}
}
let nf=S.night?1:0,showNight=0;
function setNight(on){S.night=!!on;if(on)S.st.night++;dirty=true;hud();goalsUI();}
const cA=new V.Color(),cB=new V.Color();
function applyNight(k){
hemi.color.lerpColors(cA.set('#dceeff'),cB.set('#7080d8'),k);hemi.groundColor.lerpColors(cA.set('#f2dccb'),cB.set('#4a3a70'),k);hemi.intensity=1.3-.5*k;
sun.color.lerpColors(cA.set('#fff0dc'),cB.set('#a8bfff'),k);sun.intensity=2.6-1.6*k;
warm.intensity=k*55;renderer.toneMappingExposure=1+.15*k;
GLOWS.forEach((m)=>{m.emissiveIntensity=m.userData.day+(m.userData.night-m.userData.day)*k;});
HALOS.forEach((m)=>{m.opacity=m.userData.day+(m.userData.night-m.userData.day)*k;});
snow.u.uB.value=1-.12*k;nightU.value=k;pf.material.emissiveIntensity=.12+.5*k;
}
let fwQ=[],fwCool=-99;
const PALS=[['#ff5a7a','#ffd65e'],['#5ec8ff','#ffffff'],['#8cff8a','#ffe36b'],['#c58cff','#ff8ad8'],['#ffb347','#ff5a5a']];
function fireworks(n=10){
if(tNow-fwCool<8)return;fwCool=tNow;
const pads=items.filter((i)=>i.t==='fireworks').map((i)=>i.g.position);
for(let k=0;k<n;k++)fwQ.push({at:tNow+.5+k*(reduce?.9:.5),pad:pads.length?pads[k%pads.length]:null});
showNight=tNow+2+n*.5;S.st.fw++;dirty=true;goalsUI();
}
let photoOn=false,photoT=0;
function photo(on){
photoOn=on;G.state=on?'photo':'playing';
cl('ui','off',on);cl('photoUI','off',!on);photoPing();
if(on){camT.pitch=.26;camT.dist=fitD*.98;cancelPlace();openDrawer(false);hand(null);}
}
function photoPing(){photoT=tNow;cl('photoUI','dim',0);}
async function share(text){
if(window.CZ_PORTAL)return;
const data={title:'Snow Globe Village',text,url:URL_};
try{if(navigator.share){await navigator.share(data);return;}}catch(e){return;}
try{await navigator.clipboard.writeText(text+' '+URL_);toast('Copied to clipboard!');}catch(e){toast('Share: '+URL_);}
}
let onClose=null;
function modal(html,bind,close){
$('mc').innerHTML=html;icons($('mc'));cl('modal','off',0);onClose=close||null;
const x=q($('mc'),'.x');if(x)x.onclick=closeModal;
bind&&bind($('mc'));const f=q($('mc'),'button:not(.x)');f&&f.focus({preventScroll:true});
}
function closeModal(){cl('modal','off',1);const f=onClose;onClose=null;Au.click();f&&f();}
const X='<button class="rb sm x" aria-label="Close" data-i="x"></button>';
const tog=(id,on,label)=>`<div class="row2"><span>${label}</span><button class="tog" id="${id}" role="switch" aria-checked="${on}" aria-label="${label}"></button></div>`;
function settings(){
G.state='paused';
modal(`${X}<h2>Settings</h2>${tog('tS',S.sound,'Sound effects')}${tog('tM',S.music,'Music box')}
  <div class="row2" style="flex-direction:column;align-items:stretch;gap:8px"><span>Village name</span><input class="txt" id="nm" maxlength="16" value="${esc(S.name)}" placeholder="Frostvale"></div>
  <div class="acts"><button class="btn blue" id="bHow">How to play</button><button class="btn ghost" id="bRes">Reset progress</button></div>`,(m)=>{
q(m,'#tS').onclick=(e)=>{S.sound=Au.sfx=!S.sound;e.target.setAttribute('aria-checked',S.sound);dirty=true;Au.click();};
q(m,'#tM').onclick=(e)=>{S.music=!S.music;Au.setMusic(S.music);e.target.setAttribute('aria-checked',S.music);dirty=true;};
q(m,'#nm').onchange=(e)=>{S.name=cln(e.target.value);drawPlate();dirty=true;};
q(m,'#bHow').onclick=howTo;
q(m,'#bRes').onclick=()=>modal(`<h2>Start over?</h2><p>Your village, cheer and calendar will be cleared for good.</p><div class="acts"><button class="btn" id="yes">Yes, reset</button><button class="btn ghost" id="no">Keep my village</button></div>`,(mm)=>{
q(mm,'#yes').onclick=()=>{try{localStorage.removeItem(KEY);}catch(e){}DL.reset();S=DEF();S.v=2;S.tut=5;clearItems();S.items.forEach((i)=>spawn(i));drawPlate();hud();goalsUI();closeModal();toast('A fresh snow globe!');};
q(mm,'#no').onclick=closeModal;
},resume);
},resume);
}
const resume=()=>{if(G.state==='paused')G.state='playing';};
function howTo(){
modal(`${X}<h2>How to play</h2><ul class="how"><li>Drag to spin the globe, pinch or scroll to zoom.</li><li><b>Build</b>: pick a decoration, tap a glowing spot.</li><li>Tap gold stars to collect <b>cheer</b>.</li><li><b>Shake</b> (button, S key, wiggle-drag or phone shake) for a bonus.</li><li>Open a daily <b>advent door</b>, finish <b>goals</b>, and climb the <b>Snowflake Catch</b> leaderboards.</li></ul><div class="acts"><button class="btn" id="ok">Got it!</button></div>`,(m)=>{q(m,'#ok').onclick=closeModal;},resume);
}
function itemInfo(it){
const d=TYPES[it.t];
modal(`${X}<h2>${d.n}</h2><div class="thumbs"><img alt="" src="${thumbs[it.t]}"></div><p>Makes <b>${d.p} cheer</b> per minute${mult()>1?' (doubled now!)':''}.</p><div class="acts"><button class="btn blue" id="ok">Lovely!</button><button class="btn ghost" id="rm">Store it (+${floor(d.c/2)} cheer)</button></div>`,(m)=>{
q(m,'#ok').onclick=closeModal;q(m,'#rm').onclick=()=>{closeModal();removeItem(it);};
});
}
function levelUp(l){
if(G.state==='catch'){setTimeout(()=>levelUp(l),2000);return;}
const un=Object.entries(TYPES).filter(([,d])=>d.l===l),bonus=15*l;
G.state='levelup';Au.jingle();S.cheer+=bonus;dirty=true;hud();
if(S.earned)LB.submit(SLUG,'cheer',S.earned);
modal(`<h2>Village level ${l}!</h2><p>Your snow globe is getting cozier.</p>${un.length?`<p><b>New decorations:</b></p><div class="thumbs">${un.map(([k,d])=>`<img alt="${d.n}" title="${d.n}" src="${thumbs[k]}">`).join('')}</div>`:''}<div class="num">${svg('star')}+${bonus}</div><div class="acts"><button class="btn" id="go">Continue</button></div>`,(m)=>{
q(m,'#go').onclick=async()=>{closeModal();G.state='playing';await Ads.interstitial('levelup');if([5,7,10].includes(l)||l%5===0)fireworks(12);};
});
setTimeout(()=>confettiAt(),120);
}
function advCan(){const d=utc();return S.adv.day!==day()||(d.getUTCMonth()===11&&S.adv.n<min(24,d.getUTCDate()));}
const atLocal=(ms)=>new Date(Date.now()+ms).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const hms=(ms)=>{const s=max(0,ms/1000|0);return`${s/3600|0}h ${String((s/60|0)%60).padStart(2,'0')}m`;};
function advent(){
const can=advCan(),cyc=S.adv.n%24,door=cyc+1,dec=utc().getUTCMonth()===11,got=S.adv.got;
const doors=Array.from({length:24},(_,i)=>{const own=got.includes(i+1),nm=ADVENT[i][0];return`<div class="door ${own?'open':''} ${i===cyc&&can?'today':''} ${(i+1)%6?'':'gd'}" title="${own?nm:'Door '+(i+1)}" aria-label="${own?'Door '+(i+1)+': '+nm:'Door '+(i+1)+(i===cyc&&can?', ready to open':'')}">${own&&thumbs['a'+i]?`<img alt="" src="${thumbs['a'+i]}">`:i+1}</div>`;}).join('');
const extra=!can&&S.adv.extra!==day(),ms=untilReset();
modal(`${X}<h2>Advent Calendar</h2><p>Every door hides a decoration for your globe${dec?' — missed a day? Catch up any time in December.':'. Doors 6, 12, 18 and 24 are golden.'}</p><p class="advc"><b>Advent collection ${got.length}/24</b></p><div class="adv">${doors}</div>
  <div class="acts">${can?`<button class="btn" id="op">${svg('gift')} Open door ${door}</button>`:`<p>Next door opens in <b>${hms(ms)}</b> <small>(${atLocal(ms)} your time)</small></p>`}${extra?`<button class="btn gold" id="ex">${svg('play')} Watch ad: open an extra gift</button>`:''}</div>`,(m)=>{
q(m,'#op')&&(q(m,'#op').onclick=openAdvent);
q(m,'#ex')&&(q(m,'#ex').onclick=async()=>{const ok=await Ads.reward('extra_gift');if(ok){S.adv.extra=day();dirty=true;giftReveal(30+S.lvl*15,'Extra gift!',0);}});
});
}
function openAdvent(){
if(!advCan())return false;
const door=S.adv.n%24+1,gold=door%6===0,n=(20+door*6)*(gold?3:1),fresh=!S.adv.got.includes(door);
S.adv.n++;S.adv.day=day();S.st.adv++;if(fresh)S.adv.got.push(door);dirty=true;
giftReveal(n,`Door ${door}${gold?' — golden gift!':''}`,fresh?door:0);
return true;
}
// v2: the reveal shows the door's decoration; Collect drops it into the globe. No interstitial after a gift.
function giftReveal(n,title,door){
const a=door?ADVENT[door-1]:null;
modal(`<h2>${title}</h2>${a&&thumbs['a'+(door-1)]?`<img class="advimg" alt="" src="${thumbs['a'+(door-1)]}">`:svg('gift').replace('<svg','<svg class="gift"')}${a?`<p class="advn"><b>${a[0]}</b>${a[2]?' · animated!':''}<br><small>New for your village · Advent ${S.adv.got.length}/24</small></p>`:''}<div class="num" id="gn" style="opacity:0">${svg('star')}+${n}</div><div class="acts"><button class="btn" id="ok">Collect</button></div>`,(m)=>{
setTimeout(()=>{q(m,'#gn').style.opacity=1;Au.jingle();confettiAt();},450);
q(m,'#ok').onclick=()=>{const r=rect($('mc'));closeModal();played();addCheer(n,{x:r.left+r.width/2,y:r.top+r.height/2});if(door){spawnAdv(door,1);toast(`${a[0]} added to your village!`);}goalsUI();};
});
q($('bAdv'),'.dot').hidden=true;
}
const activeGoals=()=>GOALS.map((g,i)=>({g,i})).filter((x)=>!S.gd.includes(x.i)).slice(0,3);
function goalsUI(){
const a=activeGoals(),f=a[0];
const done=a.some((x)=>x.g[1](S)>=x.g[2]);
q($('bGoals'),'.dot').hidden=!done;
q($('bAdv'),'.dot').hidden=!advCan();
const gc=$('goalCard');
if(!f){gc.innerHTML='<small>Season goals</small>All done — you are a winter legend!';return;}
const v=min(f.g[1](S),f.g[2]);
gc.className=v>=f.g[2]?'done':'';gc.innerHTML=`<small>${v>=f.g[2]?'Goal complete — tap!':'Season goal'}</small>${f.g[0]}<div class="bar"><i style="width:${v/f.g[2]*100}%"></i></div>`;
}
function goals(){
const a=activeGoals();
modal(`${X}<h2>Season Goals</h2><p>${S.gd.length} of ${GOALS.length} complete</p>${a.map(({g,i})=>{const v=min(g[1](S),g[2]);return`<div class="goal"><div>${g[0]}<div class="bar"><i style="width:${v/g[2]*100}%"></i></div><small>${fmt(v)} / ${fmt(g[2])}</small></div><button class="chip" data-g="${i}" ${v<g[2]?'disabled':''}>${svg('star')}${g[3]}</button></div>`;}).join('')||'<p>Every goal is complete!</p>'}<div class="trims"><small>Globe trim · 🔥 streak rewards</small><div>${[0,3,7,14,30].map((k)=>{const ok=!k||(S.trims||[]).includes(k),on=(S.trim||0)===k&&ok;return`<button class="trim${ok?'':' lock'}${on?' on':''}" data-tr="${k}" style="--c:${k?TRIM[k][0]:'#e2b457'}" aria-label="${k?TRIM[k][1]:'Brass'} trim${ok?'':', locked: '+k+'-day streak'}"><i></i>${k?TRIM[k][1]:'Brass'}<small>${ok?(on?'In use':'Use'):'🔒 '+k+' days'}</small></button>`;}).join('')}</div></div>${S.tut>=5&&S.dbl<=Date.now()?`<div class="boost"><small>Optional boost</small><button class="btn gold" id="dbl">${svg('play')} Watch ad: 2× cheer for 5 min</button></div>`:''}`,(m)=>{
q(m,'#dbl')&&(q(m,'#dbl').onclick=(e)=>dblCheer(e.currentTarget));
m.querySelectorAll('[data-tr]').forEach((b)=>{b.onclick=()=>{const k=+b.dataset.tr;if(k&&!(S.trims||[]).includes(k)){toast(`Keep a ${k}-day streak to unlock it`);return;}S.trim=k;dirty=true;setTrim();Au.click&&Au.click();goals();};});
m.querySelectorAll('[data-g]').forEach((b)=>{b.onclick=()=>{const i=+b.dataset.g,r=rect(b);S.gd.push(i);addCheer(GOALS[i][3],{x:r.left,y:r.top});Au.jingle();confettiAt();if(S.gd.length===GOALS.length)fireworks(14);goalsUI();goals();};});
});
}
function nameFirst(then){
modal(`<h2>Name your village</h2><p>It shines on your globe's golden plate.</p><input class="txt" id="nm" maxlength="16" placeholder="Frostvale" value="${esc(S.name)}"><div class="acts"><button class="btn" id="ok">Let it snow!</button></div>`,(m)=>{
const i=q(m,'#nm');setTimeout(()=>i.focus(),50);
const ok=()=>{S.name=cln(i.value)||'Frostvale';drawPlate();dirty=true;closeModal();then();};
q(m,'#ok').onclick=ok;i.onkeydown=(e)=>{if(e.key==='Enter')ok();};
});
}
const boards=()=>[{id:'daily-'+LB.dailySeed(),label:'Daily'},{id:'catch',label:'Best catch'},{id:'cheer',label:'Village cheer'}];
function openLB(){if(S.earned)LB.submit(SLUG,'cheer',S.earned);LB.openPanel(SLUG,boards());}
let handTarget=null;
function hand(t,txt,upTxt){handTarget=t;cl('hand','off',!t);cl('hand','up',!!upTxt);if(txt)$('handTxt').textContent=txt;}
function tutNext(){S.tut++;dirty=true;if(S.tut===5){hand(null);toast('Lovely! Your village is yours to grow.');}}
function tutUpdate(){
const T=S.tut,at=(el,dy)=>{if(!el)return null;const r=rect(el);return{x:r.left+r.width/2,y:r.top+dy};};
if(G.state!=='playing'||!has('modal','off')||T>4)return hand(null);
if(!T){const it=items.find(ready);if(!it)S.tut=1;else if(has('drawer','open')||sel)hand(null);else hand(screenOf(it.bub),'Tap the star to collect cheer');}
else if(T===1)hand(S.cheer<25?null:at($('bBuild'),10),'Tap Build',1);
else if(T===2)hand(has('drawer','open')&&at(q($('cards'),'[data-t="cottage-red"]'),40),'Pick a cottage',1);
else if(T===3){const m=sel&&markers.find((k)=>k.visible);hand(m&&screenOf(m),'Tap a glowing spot');}
else hand(at($('bShake'),10),'Shake the globe!',1);
if(handTarget){$('hand').style.left=handTarget.x+'px';$('hand').style.top=handTarget.y+'px';}
}
const flakeShape=new V.Shape();
for(let i=0;i<24;i++){const a=i/24*TAU,r=[.5,.2,.34,.2][i%4];i?flakeShape.lineTo(cos(a)*r,sin(a)*r):flakeShape.moveTo(r,0);}
const flakeGeo=new V.ExtrudeGeometry(flakeShape,{depth:.06,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1});flakeGeo.center();
const FK=[['#ffd65e','#ffb300',10],['#9fe3ff','#3fa9ff',-15],['#ff9ad5','#ff4fb0',40]].map(([c,e,pts])=>({m:new V.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:1.1,roughness:.3,metalness:.3}),pts,h:new V.SpriteMaterial({map:haloTexture(),color:e,blending:V.AdditiveBlending,transparent:true,depthWrite:false,opacity:.8})}));
const pool=Array.from({length:18},()=>{const g=new V.Group(),m=new V.Mesh(flakeGeo,FK[0].m),h=new V.Sprite(FK[0].h);h.scale.setScalar(2.2);g.add(h,m);g.visible=false;inner.add(g);return{g,m,h,on:0};});
const C={on:0};
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=imul(t^(t>>>15),t|1);t^=t+imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function schedule(seed){
const r=rng(seed),out=[];let t=1.2;
while(t<29.3){const k=t/30,q=r(),a=r()*TAU,d=sqrt(r())*5.2;out.push({t,x:cos(a)*d,z:sin(a)*d,k:q<.07?2:t>4&&q<.27?1:0,sp:1.8+k*2.6+r()*.7,ph:r()*6});t+=.64-.3*k+r()*.18;}
return out;
}
function startCatch(daily){
closeModal();cancelPlace();openDrawer(false);hand(null);Au.init();
const seed=daily?LB.dailySeed():(rnd()*1e9)|0;
Object.assign(C,{on:1,daily:!!daily,seed,t:-1.2,score:0,combo:0,last:-9,list:schedule(seed),i:0,caught:0});
pool.forEach((p)=>{p.on=0;p.g.visible=false;});
G.state='catch';cl('title','off',1);cl('ui','off',1);cl('catchHud','off',0);
const pt=innerWidth/innerHeight<.8;camT.pitch=.22;camT.dist=fitD*(pt?.88:.72);camT.ty=pt?fitTy+.2:CY+2;
catchHud();toast(daily?'Daily Challenge — same snowfall for everyone!':'Catch the golden snowflakes!');
setTimeout(()=>shake(),300);
}
function catchHud(){$('cScore').textContent=fmt(C.score);$('cTime').textContent=max(0,ceil(30-max(0,C.t)));$('cCombo').textContent=C.combo>1?`Combo ×${C.combo}`:'';}
function catchUpdate(dt){
C.t+=dt;
while(C.i<C.list.length&&C.list[C.i].t<=C.t){
const f=C.list[C.i++],p=pool.find((q)=>!q.on);if(!p)continue;
Object.assign(p,{on:1,f,y:10.2});p.m.material=FK[f.k].m;p.h.material=FK[f.k].h;p.g.visible=true;p.g.scale.setScalar(f.k===2?1.5:f.k===1?1.15:1.3);
}
pool.forEach((p)=>{
if(!p.on)return;const f=p.f;
p.y-=f.sp*(f.k===2?1.25:1)*dt;
p.g.position.set(f.x+sin(tNow*1.8+f.ph)*.7,p.y,f.z+cos(tNow*1.3+f.ph)*.4);
p.m.rotation.set(sin(tNow*2+f.ph)*.35,cos(tNow*1.7+f.ph)*.35,tNow*1.5+f.ph);
p.g.quaternion.copy(cam.quaternion).premultiply(inner.getWorldQuaternion(new V.Quaternion()).invert());
if(p.y<.5){p.on=0;p.g.visible=false;if(f.k!==1)C.combo=0;fx.sparkle(p.g.position.clone(),'#bcd7ff',6,1,.2);}
});
if(C.t>=30)endCatch();
catchHud();
}
function catchTap(x,y){
if(!C.on)return;
let best=null,bd=coarse?52:44;
pool.forEach((p)=>{if(!p.on)return;const s=screenOf(p.g),d=hypot(s.x-x,s.y-y);if(d<bd){bd=d;best=p;}});
if(!best)return false;
const f=best.f,s=screenOf(best.g),k=FK[f.k];
best.on=0;best.g.visible=false;
if(k.pts<0){C.combo=0;C.score=max(0,C.score+k.pts);Au.fail();floatTxt(s.x,s.y,String(k.pts),'#2f7fbf');}
else{
C.combo=C.t-C.last<1.6?C.combo+1:1;C.last=C.t;
const n=round(k.pts*(1+min(C.combo-1,10)*.1));C.score+=n;C.caught++;S.st.cat++;
Au.tone(880+min(C.combo,12)*70,.15,'triangle',.14);Au.coin();floatTxt(s.x,s.y,'+'+n);
}
fx.sparkle(best.g.position.clone(),k.h.color.getStyle(),26,3,.35);
catchHud();return true;
}
async function endCatch(){
if(!C.on)return;C.on=0;G.state='catchover';
pool.forEach((p)=>{p.on=0;p.g.visible=false;});
cl('catchHud','off',1);
const sc=C.score,prev=S.best,nb=sc>prev&&sc>0,reward=round(sc/4);
if(nb)S.best=sc;dirty=true;
const rk=rankOf(S.best),seed=C.seed,daily=C.daily,sm=played(daily&&seed===DL.seed()?DL.dailyDone({score:sc}):null,1);
const subs=[LB.submit(SLUG,'catch',sc)];if(daily)subs.push(LB.submit(SLUG,'daily-'+seed,sc));if(S.earned)LB.submit(SLUG,'cheer',S.earned);
Au.jingle();
modal(`<h2>${daily?'Daily Challenge':"Time's up!"}</h2><p>${C.caught} snowflakes caught</p><div class="num">${svg('flake')}${fmt(sc)}</div>${nb?'<span class="nb">New best!</span>':`<p>Best: <b>${fmt(S.best)}</b></p>`}
  <p><span class="badge r${rk}">${RANKS[rk][0]} catcher</span> <span class="badge fire">${svg('fire')}${DL.view().n}-day streak</span></p>${sm?`<p class="msl">${sm}</p>`:''}<p id="rkTxt" class="rkt"></p><div id="cGoal"></div>
  <p>+${reward} cheer for your village</p>
  <div class="acts"><div class="grid2"><button class="btn" id="again">Play again</button><button class="btn blue" id="back">Village</button><button class="btn gold" id="lb">${svg('cup')} Leaders</button><button class="btn ghost" id="sh" data-share>${svg('share')} Share</button></div></div>
  ${!LB.name()?'<p>Pick a nickname for the leaderboard:</p><div style="display:flex;gap:8px"><input class="txt" id="nn" maxlength="16" placeholder="Nickname"><button class="btn blue" id="ns">Save</button></div>'+LB.privacyNote():''}`,(m)=>{
q(m,'#again').onclick=()=>startCatch(daily);
q(m,'#back').onclick=()=>{closeModal();backToVillage();};
q(m,'#lb').onclick=()=>openLB();
q(m,'#sh').onclick=()=>share(daily?DL.share({title:'Snow Globe Village',label:'Daily Catch',parts:[`❄️ ${fmt(sc)}`,`${C.caught} flakes`]}):`I scored ${fmt(sc)} in Snow Globe Village Snowflake Catch! Rank: ${RANKS[rk][0]}. Beat me?`);
if(NG)NG.destroy();NG=nextGoal({goal:goalData(),daily:DL,compact:innerHeight<760||innerWidth<500});q(m,'#cGoal').replaceWith(NG.el);
const ns=q(m,'#ns');if(ns)ns.onclick=async()=>{const v=LB.setName(q(m,'#nn').value);if(!v)return;const pv=ns.parentElement.nextElementSibling;if(pv&&pv.matches('.cz-pv'))pv.remove();ns.parentElement.remove();const r=await LB.submit(SLUG,'catch',S.best);if(daily)LB.submit(SLUG,'daily-'+seed,sc);toast(`Welcome, ${v}!`);if(r.rank)$('rkTxt').textContent=`Global rank #${r.rank}`;};
},backToVillage);
addCheer(reward);if(nb)setTimeout(()=>confettiAt(),200);
const r=await Promise.all(subs);
const el=$('rkTxt');if(el&&r[r.length-1].rank)el.textContent=`${daily?'Daily':'Global'} rank #${r[r.length-1].rank}`;
}
function backToVillage(){if(G.state==='catchover'||G.state==='catch'){C.on=0;G.state='playing';}cl('catchHud','off',1);cl('ui','off',0);camT.dist=fitD;camT.ty=fitTy;camT.pitch=.4;hud();}
// next-goal panel: XP to the next village level and the first decoration it unlocks
function goalData(){
const a=need(S.lvl-1),b=need(S.lvl),u=Object.values(TYPES).find((d)=>d.l===S.lvl+1);
return{label:'Next village level',name:`Level ${S.lvl+1}`+(u?` · unlocks ${u.n}`:''),cur:S.xp-a,max:b-a,unit:'XP',icon:'⭐',doneText:'Level up!'};
}
function titleChips(){
const rk=rankOf(S.best);
const h=`<span class="badge fire">${esc(DL.streakLabel())}</span><span class="badge r${rk}">${RANKS[rk][0]}${S.best?' · best '+fmt(S.best):''}</span>`;if($('tChips').innerHTML!==h)$('tChips').innerHTML=h;
}
function dailyCountdown(){const l=DL.label();$('dailyT').textContent=l.short;$('bDaily').setAttribute('aria-label','Daily Challenge: '+l.long);cl('bDaily','dn',l.done);}
setInterval(()=>{if(G.state==='title'){dailyCountdown();titleChips();}},1000);
function start(){
if(G.state!=='title'&&G.state!=='loading')return;
Au.init();cl('title','off',1);cl('ui','off',0);
G.state='playing';camT.dist=fitD;camT.pitch=.4;camT.ty=fitTy;
hud();goalsUI();Ads.gameplayStart();
const nyd=new Date();if((nyd.getMonth()===11&&nyd.getDate()===31)||(nyd.getMonth()===0&&nyd.getDate()===1))setTimeout(()=>{toast('Happy New Year!');fireworks(14);},1200);
}
let last=performance.now(),raf=0,adPaused=false;
function frame(now){
raf=requestAnimationFrame(frame);
const dt=min(.05,(now-last)/1000);last=now;tNow+=dt;
const tgt=S.night||tNow<showNight?1:0;nf+=(tgt-nf)*min(1,dt*2.5);
applyNight(nf);sky.set(nf,tNow);
if(G.state==='title'||(photoOn&&tNow-photoT>3))camT.yaw-=dt*.08;
for(const k in camS)camS[k]+=(camT[k]-camS[k])*min(1,dt*5);
const cp=cos(camS.pitch);
cam.position.set(sin(camS.yaw)*cp*camS.dist,camS.ty+sin(camS.pitch)*camS.dist,cos(camS.yaw)*cp*camS.dist);
cam.lookAt(0,camS.ty,0);
wob.vx+=(-wob.x*30-wob.vx*2.2)*dt;wob.vz+=(-wob.z*30-wob.vz*2.2)*dt;wob.x+=wob.vx*dt;wob.z+=wob.vz*dt;
pivot.rotation.set(wob.x,0,wob.z);
snow.update(dt,tNow);fx.update(dt);
for(let i=fwQ.length-1;i>=0;i--){const q=fwQ[i];if(tNow<q.at)continue;fwQ.splice(i,1);const a=rnd()*TAU,from=q.pad?new V.Vector3(q.pad.x,4.2,q.pad.z):new V.Vector3(cos(a)*3,.5,sin(a)*3);fx.rocket(from,new V.Vector3((rnd()-.5)*6,6+rnd()*3,(rnd()-.5)*6),PALS[(rnd()*5)|0]);Au.tone(300,.6,'sine',.06,1200);}
const m=mult();
items.forEach((it)=>{
const g=it.g,d=TYPES[it.t];
if(it.a<1){it.a=min(1,it.a+dt/.8);const a=it.a,e=a<.5?1-(a/.5)**2:0;g.position.y=e*7;const sq=a>.5?sin((a-.5)/.5*PI*2)*.2*(1-a)*2:0;g.scale.set((1+sq*.6)*it.k,(1-sq)*it.k,(1+sq*.6)*it.k);}
g.userData.tick&&g.userData.tick(tNow+it.ph,nf);
if(G.state!=='title')it.b=min(prodCap(d.p),it.b+d.p/60*dt*m);
const want=ready(it)&&G.state==='playing'?1.1:0,sc=it.bub.scale.x;
it.bub.scale.setScalar(sc+(want-sc)*min(1,dt*8));it.bub.position.y=it.h+.9+sin(tNow*3+it.ph)*.12;
});
advs.forEach((o)=>{if(o.a<1){o.a=min(1,o.a+dt/.8);const a=o.a,e=a<.5?1-(a/.5)**2:0;o.g.position.y=e*6;const sq=a>.5?sin((a-.5)/.5*PI*2)*.2*(1-a)*2:0;o.g.scale.set(1.15*(1+sq*.6),1.15*(1-sq),1.15*(1+sq*.6));}o.g.userData.tick&&o.g.userData.tick(tNow+o.ph,nf);});
if(G.state==='catch')catchUpdate(dt);
if(sel){markMat.opacity=.8+.2*sin(tNow*5);markers.forEach((m)=>m.scale.setScalar(1+.08*sin(tNow*5)));}
if((tNow*4|0)!==((tNow-dt)*4|0)&&G.state==='playing'){
const nr=items.filter(ready).length;$('bCollect').hidden=nr<3;
const dl=S.dbl-Date.now();$('pDbl').hidden=dl<=0;
if(dl>0)$('dblT').textContent=`${dl/60000|0}:${String((dl/1000|0)%60).padStart(2,'0')}`;
const cd=max(0,1-(tNow-lastShake)/20);$('cool').style.width=cd*100+'%';
}
if(photoOn&&tNow-photoT>2.5)cl('photoUI','dim',1);
tutUpdate();
conf.update(dt);
renderer.render(scene,cam);
}
function run(on){cancelAnimationFrame(raf);if(on&&!document.hidden&&!adPaused){last=performance.now();raf=requestAnimationFrame(frame);}}
document.addEventListener('visibilitychange',()=>{run(!document.hidden);if(document.hidden){save();Au.c&&Au.c.suspend();}else if(Au.c&&!adPaused)Au.c.resume();});
icons(document);
const on=(id,f)=>{$(id).onclick=(e)=>{Au.init();f(e);};};
on('bPlay',()=>{Au.click();if(!S.name)nameFirst(start);else start();});
on('bDaily',()=>{if(!S.name)S.name='Frostvale',drawPlate();start();startCatch(true);});
on('bTLB',openLB);on('bLB',openLB);
on('bBuild',()=>openDrawer(!has('drawer','open')));
on('bDrawX',()=>openDrawer(false));on('bCancel',()=>{cancelPlace();Au.click();});
on('bShake',()=>{askMotion();shake();});
on('bNight',()=>{setNight(!S.night);Au.bell(S.night?660:990);});
on('bPhoto',()=>photo(true));on('bPhotoX',()=>photo(false));
on('bShare2',()=>share(`Come see ${S.name||'my'} snow globe village — level ${S.lvl} and sparkling!`));
on('bSet',settings);on('bAdv',advent);on('bGoals',goals);on('goalCard',goals);
on('bCatch',()=>modal(`${X}<h2>Snowflake Catch</h2><p>Tap the <b>golden flakes</b> before they land! Pink stars score big, icy blue ones cost points. Be quick for combos.</p><p>30 seconds · best: <b>${fmt(S.best)}</b></p><div class="acts"><button class="btn" id="go">Play</button><button class="btn gold" id="dy">Daily Challenge</button></div>`,(m)=>{q(m,'#go').onclick=()=>startCatch(false);q(m,'#dy').onclick=()=>startCatch(true);}));
on('bCollect',collectAll);
const dblCheer=async(b)=>{b.disabled=true;const ok=await Ads.reward('double_cheer');if(ok){S.dbl=Date.now()+5*60000;dirty=true;toast('Double cheer for 5 minutes!');Au.jingle();b.remove();}else b.disabled=false;};
$('modal').addEventListener('click',(e)=>{if(e.target.id==='modal'&&q($('mc'),'.x'))closeModal();});
$('photoUI').addEventListener('pointerdown',photoPing);
Ads.init({onPause:()=>{adPaused=true;run(false);},onResume:()=>{adPaused=false;run(true);},onMute:()=>Au.mute(true),onUnmute:()=>Au.mute(false)});
Au.sfx=S.sound;Au.mus=S.music;
Object.assign(G,{
start,place,shake,setNight(b){setNight(b);nf=b?1:0;},fireworks,collectAll,openAdvent,photo,startCatch,endCatch,
debugCheer(n=1000){addCheer(n);buildCards();},
debugUnlockAll(){S.lvl=max(S.lvl,8);S.xp=max(S.xp,need(7));S.cheer+=99999;hud();buildCards();},
debugLevelUp(){addXP(need(S.lvl)-S.xp);},
tutorialSkip(){S.tut=5;hand(null);},
catchTap(){const p=pool.filter((q)=>q.on).sort((a,b)=>a.y-b.y)[0];if(!p)return false;const s=screenOf(p.g);return catchTap(s.x,s.y);},
slots:SLOTS.length,types:Object.keys(TYPES),
});
Object.defineProperties(G,{items:{get:()=>S.items.map((i)=>({type:i.t,slot:i.s}))},save:{get:()=>S},advent:{get:()=>({owned:S.adv.got.length,shown:advs.filter((o)=>o.g.visible).length})}});
async function boot(){
const step=(k)=>{$('lbar').style.width=k*100+'%';return new Promise((r)=>setTimeout(r,0));};
drawPlate();await step(.1);
const ts=new V.Scene(),tc=new V.PerspectiveCamera(30,1,.1,200);
ts.add(new V.HemisphereLight('#ffffff','#c9d6ee',2.4));const dl=new V.DirectionalLight('#fff4e0',2.4);dl.position.set(3,6,5);ts.add(dl);
renderer.setPixelRatio(1);renderer.setSize(176,176,false);renderer.setClearColor(0,0);
const keys=Object.keys(TYPES),tcv=document.createElement('canvas');tcv.width=tcv.height=176;
for(let i=0;i<keys.length;i++){
const g=makeModel(keys[i]);g.userData.tick&&g.userData.tick(1.3,0);ts.add(g);
let box=new V.Box3().setFromObject(g);
if(keys[i]==='train'){box=new V.Box3();g.children.filter((c)=>c.userData.dyn&&!c.isMesh).forEach((c)=>box.expandByObject(c));}
const ctr=box.getCenter(new V.Vector3()),sz=box.getSize(new V.Vector3()).length();
tc.position.copy(ctr).add(new V.Vector3(.75,.55,1).normalize().multiplyScalar(sz*1.75));tc.lookAt(ctr);
renderer.render(ts,tc);const x=tcv.getContext('2d');x.clearRect(0,0,176,176);x.drawImage(canvas,0,0,176,176);
thumbs[keys[i]]=tcv.toDataURL();ts.remove(g);
await step(.15+.7*i/keys.length);
}
for(let i=0;i<ADVENT.length;i++){
const g=makeAdvent(i);g.userData.tick&&g.userData.tick(0,0);ts.add(g);g.updateMatrixWorld(true);
const box=new V.Box3();g.traverse((o)=>{if(o.isMesh)box.expandByObject(o);});const ctr=box.getCenter(new V.Vector3()),sz=box.getSize(new V.Vector3()).length();
tc.position.copy(ctr).add(new V.Vector3(.75,.55,1).normalize().multiplyScalar(sz*1.6));tc.lookAt(ctr);
renderer.render(ts,tc);const x=tcv.getContext('2d');x.clearRect(0,0,176,176);x.drawImage(canvas,0,0,176,176);
thumbs['a'+i]=tcv.toDataURL();ts.remove(g);
if(i%6===5)await step(.85+.1*i/24);
}
renderer.setClearColor(0,1);
S.adv.got.forEach((d)=>spawnAdv(d));
const away=min(8*3600,max(0,(Date.now()-S.seen)/1000));
S.items.forEach((it)=>{it.b=min(prodCap(TYPES[it.t].p),(it.b||0)+TYPES[it.t].p*away/60);spawn(it);});
resize();Object.assign(camS,camT,{dist:fitD*1.15,ty:fitTy+1,pitch:.38});Object.assign(camT,{dist:fitD*1.05,ty:fitTy+.6});
{const t=trims();if(t)setTimeout(()=>toast('🔥 Streak reward: '+t),3200);}setTrim();applyNight(nf);hud();buildCards();goalsUI();titleChips();dailyCountdown();if(migAdv)setTimeout(()=>toast(`Your ${migAdv} advent gift${migAdv>1?'s are':' is'} now in your globe!`),2500);
await step(1);
run(true);
setTimeout(()=>{cl('load','gone',1);if(G.state==='loading'){cl('title','off',0);G.state='title';}snow.shake(.7);},250);
}
boot();
