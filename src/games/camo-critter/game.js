/* Camo Critter (CozyPlay) — 3D hide-and-seek camouflage puzzle.
 window.__game QA API: state ('loading'|'title'|'playing'|'paused'|'won'|'lost'), phase ('hide'|'seek'|'caught'|'done'),
 start(), loadLevel(i 0..31), daily(), hideAt(x,y,z)->{ok,camo}, bestSpot()->{x,y,z,pose}, paintFromSurface(),
 paintColor(hex), setPose('flat'|'ball'|'tall'), rotate(), skipToSeek(), debugWin(), debugLose(), camoScore(), speed(n), info()
 v2: seek phase has 'Hold still' (1 charge/level: suspicion can't rise for 2 s) and a x2 fast-forward (after the first win, or in
 the Daily). No ad buttons during play: +10 s / X-ray live in the pause menu (level 4+); the Spotted screen shows EITHER the
 rewarded second chance (level 4+, once per level per session, then Retry has no interstitial) OR an interstitial on Retry.
 v2: dailyKit = the shared daily-kit instance (_shared/daily.js): dailyKit.view(), dailyKit.state
*/
import*as THREE from'three';
import{Ads}from'../_shared/ads.js';
import{LB}from'../_shared/leaderboard.js';
import{tex,match,levelDef,dailyDef,weeklyDef,THEME_NAMES,rng,buildRoom,NLEVELS,PALETTE}from'./world.js';
import{makeCritter,makeBot,makeDrone,equipLight,Particles,SKINS,POSES}from'./actors.js';
import{Sfx}from'./audio.js';
import{createDaily,emojiBar}from'../_shared/daily.js';
import{nextGoal}from'../_shared/nextgoal.js';
const sfx=(n,a)=>Sfx.play(n,a);
const{PI,abs,atan,atan2,ceil,cos,exp,floor,hypot,max,min,pow,random,round,sin,tan}=Math;
const SLUG='camo-critter',SHARE_URL='https://cozyplay-games.pages.dev/camo-critter/',KEY='cozyplay.'+SLUG;
const $=id=>document.getElementById(id),tx=(id,v)=>{$(id).textContent=v;};
const ICONS={drop:'<path d="M15 3l6 6-2 2-1-1-8 8H6v-4l8-8-1-1zM3 21l3-3" stroke-width="2.4"/>',pal:'<path d="M12 2.5c-5.5 0-9.5 4-9.5 9s4 9 9 9c1.4 0 2-1 1.6-2.1-.5-1.2.2-2.4 1.5-2.4h2.3c2.6 0 4.6-2 4.6-4.6 0-5-4.2-8.9-9.5-8.9z"/><circle cx="7.5" cy="11" r="1.7" fill="#ff7a7a"/><circle cx="10" cy="6.8" r="1.7" fill="#ffd34d"/><circle cx="15" cy="6.8" r="1.7" fill="#7fd66b"/>',flat:'<ellipse cx="12" cy="15" rx="10" ry="4.5"/>',ball:'<circle cx="12" cy="12.5" r="8"/>',tall:'<ellipse cx="12" cy="12" rx="5" ry="10"/>',rot:'<path d="M12 4a8 8 0 1 1-7.4 5H2l3.6-4.6L9.4 9H6.8A6 6 0 1 0 12 6z"/>',eye:'<path d="M12 5C6.5 5 2.7 9.5 1.5 12c1.2 2.5 5 7 10.5 7s9.3-4.5 10.5-7C21.3 9.5 17.5 5 12 5zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8z"/>',hide:'<path d="M3 11c2 3 5 4.5 9 4.5s7-1.5 9-4.5M6 14.5 4.5 17M12 15.5V18M18 14.5l1.5 2.5" stroke-width="2.4" fill="none"/>',clock:'<circle cx="12" cy="13" r="8.5" fill="none" stroke-width="2.6"/><path d="M12 8.5V13l3 2M9 2.5h6" stroke-width="2.6" fill="none"/>',pause:'<path d="M6 5h4v14H6zm8 0h4v14h-4z"/>',star:'<path d="M12 2.3l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.1 1.3-6.5-4.9-4.5 6.6-.8z"/>',lock:'<rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" stroke-width="2.4" fill="none"/>',share:'<path d="M8.5 10.7l7-3.8M8.5 13.3l7 3.8" stroke-width="2.2"/><circle cx="18" cy="5.5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="18.5" r="3"/>',play:'<path d="M7 4v16l13-8z" stroke-width="2"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3.5"/><path d="M7.5 3v4M16.5 3v4" stroke-width="2.4"/><path d="M12 10l1.4 2.8 3 .4-2.2 2.1.6 3L12 17l-2.8 1.3.6-3-2.2-2.1 3-.4z" fill="#fff"/>',grid:'<path d="M3 3h7.5v7.5H3zm10.5 0H21v7.5h-7.5zM3 13.5h7.5V21H3zm10.5 0H21V21h-7.5z" stroke-width="1.5"/>',crit:'<circle cx="7" cy="6.5" r="2.6"/><circle cx="17" cy="6.5" r="2.6"/><ellipse cx="12" cy="14" rx="9" ry="7.5"/><circle cx="9" cy="13" r="1.9" fill="#fff"/><circle cx="15" cy="13" r="1.9" fill="#fff"/>',help:'<circle cx="12" cy="12" r="10"/><path d="M9.2 9.3a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1.1-1.4 2.1m0 3v.5" stroke="#fff" stroke-width="2.3" fill="none"/>',gear:'<circle cx="12" cy="12" r="6" fill="none" stroke-width="5" stroke-dasharray="3.1 3.2"/><circle cx="12" cy="12" r="5.5" fill="none" stroke-width="3"/>',fire:'<path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.4 1.3-3.8 2.3-4.8.3 1.6 1 2.4 1.9 2.8C11 8.5 10.6 5 12 2z" fill="#ff7a3d"/>',gem:'<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M8 9l4 12 4-12" stroke="#fff" stroke-opacity=".5" fill="none"/>'};
const ic=(n,c='ic')=>`<svg class="${c}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
document.querySelectorAll('[data-ic]').forEach(e=>{e.outerHTML=ic(e.dataset.ic,e.className||'ic');});
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const V3=THREE.Vector3,UP=new V3(0,1,0);
const clamp=(v,a,b)=>max(a,min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,damp=(k,dt)=>1-exp(-k*dt);
const easeOut=t=>1-pow(1-t,3),easeBack=t=>1+2.7*pow(t-1,3)+1.7*pow(t-1,2);
const t1=new V3(),t2=new V3(),t3=new V3(),m4=new THREE.Matrix4(),nm=new THREE.Matrix3(),q1=new THREE.Quaternion();
const save={stars:[],skin:0,sound:true,music:true,blur:true,tut:false,streak:0,sday:0,dbest:{},ff:false,gift:[],stk:[],coat:-1,wk:{},rib:[],stHint:0};
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY))||{});}catch(e){/* storage unavailable */}
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch(e){/* ignore */}};
// v2 shared daily kit: UTC day, forgiving streak (ANY level win counts; migrates streak/sday once), labels, share line.
// The old streak/sday fields stay in the save for older builds but are no longer written.
const DL=createDaily(SLUG);let NG=null;
const totalStars=()=>save.stars.reduce((a,b)=>a+(b||0),0);
const RANKS=[['Bronze',0],['Silver',15],['Gold',35],['Platinum',60],['Diamond',85]];
const rankOf=n=>RANKS.reduce((r,x,i)=>(n>=x[1]?i:r),0);
const streakNow=()=>DL.view().n;
const unlocked=i=>i===0||save.stars[i-1]>0||save.stars[i]>0;
const nextLevel=()=>{for(let i=0;i<NLEVELS;i++)if(!save.stars[i])return i;return NLEVELS-1;};
// v2.1 (#8) sticker hunt: one sticker per room (32), grouped by the 7 themes (room i has theme i%7). Hide on it with 80%+
// camo and survive the seek to peel it. A full theme set unlocks a critter coat (cosmetic starting paint; camo maths unchanged).
// v2.1 (#10) weekly remix: one seeded room per UTC week (Monday 00:00 UTC), board week-<n>; surviving with 90%+ camo
// (3 stars) earns that week's ribbon. Old saves: the new fields default to empty.
const COATS=[['Quilt','plaid','#ff8fb1','#fff1e6'],['Gingham','checker','#7fd8c8','#ffffff'],['Ladybird','dots','#7fd66b','#ffe066'],['Candy','stripes','#ffd34d','#ff7a7a'],['Bookworm','wood','#c9a7ff','#5b3f8f'],['Deckchair','stripes','#6fa8ff','#ffffff'],['Mosaic','checker','#ff7a7a','#fff4e0']];
const roomsOf=t=>Array.from({length:NLEVELS},(_,i)=>i).filter(i=>i%7===t);
const setDone=t=>roomsOf(t).every(i=>save.stk.includes(i));
const weekNo=()=>floor((DL.view().day+3)/7),weekLeft=()=>((weekNo()+1)*7-3)*864e5-Date.now();
const fmtLeft=ms=>{const h=max(0,floor(ms/36e5));return h>=24?`${floor(h/24)}d ${h%24}h`:`${h}h ${max(0,floor(ms/6e4)%60)}m`;};
let renderer;
try{
 const c=$('c');if(!c.getContext('webgl2'))throw new Error('no webgl2');
 renderer=new THREE.WebGLRenderer({canvas:c,antialias:false,powerPreference:'high-performance'});
}catch(e){renderer=null;}
window.__booted=true;
if(!renderer){$('loading').classList.add('hidden');$('nogl').classList.remove('hidden');}else boot();
function boot(){
const MOB=matchMedia('(pointer:coarse)').matches||min(innerWidth,innerHeight)<600;
let PR=min(devicePixelRatio,2);
renderer.setPixelRatio(PR);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(30,1,.5,150);
const bgC=document.createElement('canvas');bgC.width=2;bgC.height=256;
const bgT=new THREE.CanvasTexture(bgC);bgT.colorSpace=THREE.SRGBColorSpace;scene.background=bgT;
function setBg(a,b){const x=bgC.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,2,256);bgT.needsUpdate=true;document.querySelector('meta[name=theme-color]').content=a;}
scene.add(new THREE.HemisphereLight('#fff3e2','#b48a6c',1.7));
const sun=new THREE.DirectionalLight('#ffe2bd',2.4);
sun.position.set(5,10,6);sun.castShadow=true;
sun.shadow.mapSize.set(MOB?1024:2048,MOB?1024:2048);
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:2,far:26});
sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;sun.shadow.radius=4;
scene.add(sun);
const fill=new THREE.DirectionalLight('#d6e4ff',.55);fill.position.set(-6,4,8);scene.add(fill);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(40,40).rotateX(-PI/2),new THREE.ShadowMaterial({opacity:.16}));
ground.position.y=-1.08;ground.receiveShadow=true;scene.add(ground);
const roomG=new THREE.Group();scene.add(roomG);
const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});
const post=new THREE.ShaderMaterial({
 uniforms:{t:{value:rt.texture},px:{value:new THREE.Vector2()},focus:{value:.5},amt:{value:1}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform sampler2D t;uniform vec2 px;uniform float focus,amt;varying vec2 vUv;
void main(){vec4 c=texture2D(t,vUv);float b=smoothstep(.13,.5,abs(vUv.y-focus))*amt;
if(b>.05){vec4 a=c;for(int i=0;i<12;i++){float f=float(i);float r=sqrt((f+.5)/12.);float an=f*2.39996;a+=texture2D(t,vUv+vec2(cos(an),sin(an))*r*b*px);}c=a/13.;}
vec2 q=vUv-.5;c.rgb*=1.-dot(q,q)*.4;c.rgb=mix(vec3(dot(c.rgb,vec3(.299,.587,.114))),c.rgb,1.15);gl_FragColor=vec4(c.rgb,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,depthTest:false,depthWrite:false});
const postScene=new THREE.Scene(),postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));
const crit=makeCritter();scene.add(crit.root);
const parts=new Particles(scene);
const blob=new THREE.Mesh(new THREE.SphereGeometry(.09,14,10),new THREE.MeshStandardMaterial({roughness:.3}));
blob.visible=false;scene.add(blob);
const rc=new THREE.Raycaster();
const S={state:'loading',ph:'none',level:0,time:0,camo:0,paint:null,pose:'ball',yaw:0,p:new V3(),n:new V3(0,1,0),
 sus:0,peak:0,lastSeen:0,slow:0,ts:1,speed:1,tut:0,flash:0,sq:0,sqv:0,heart:0,endT:0,ad:{},hold:0,held:false};
const offered=new Set();// levels whose Spotted screen already offered the rewarded second chance this session
let def=null,hideList=[],seekers=[],xray=null,T=0,tweens=[];
const tween=(d,f,done,ez=easeOut)=>{const o={d,t:0,f,done,ez};tweens.push(o);f(0);return o;};
const fx=$('fx');
function floatText(txt,x,y,col){const d=document.createElement('div');d.className='float';d.textContent=txt;d.style.left=x+'px';d.style.top=y+'px';if(col)d.style.color=col;fx.appendChild(d);setTimeout(()=>d.remove(),1250);}
function toScreen(v){t3.copy(v).project(camera);return[(t3.x*.5+.5)*innerWidth,(-t3.y*.5+.5)*innerHeight,t3.z];}
function banner(txt){const b=$('banner');b.textContent=txt;b.classList.remove('show');void b.offsetWidth;b.classList.add('show');clearTimeout(b.t);b.t=setTimeout(()=>b.classList.remove('show'),1700);}
let toastT;function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),2200);}
const show=(id,on=true)=>$(id).classList.toggle('hidden',!on);
function openModal(id){show(id);const b=$(id).querySelector('.primary')||$(id).querySelector('button');b&&setTimeout(()=>b.focus({preventScroll:true}),50);}
const critCenter=(o=t1)=>o.copy(S.p).addScaledVector(S.n,.3*POSES[S.pose].s[1]);
const surfOf=h=>(h.object.userData.surfs?h.object.userData.surfs[h.instanceId]:h.object.userData.surf);
const fitOf=h=>(h.object.userData.fits?h.object.userData.fits[h.instanceId]:h.object.userData.fit);
function worldNormal(h){
 const n=h.face.normal.clone();
 if(h.instanceId!=null){h.object.getMatrixAt(h.instanceId,m4);m4.premultiply(h.object.matrixWorld);}else m4.copy(h.object.matrixWorld);
 return n.applyMatrix3(nm.getNormalMatrix(m4)).normalize();
}
function cast(o,d,far=50){rc.set(o,d);rc.far=far;return rc.intersectObjects(hideList,false)[0];}
const FIT={flat:{flat:1,ball:.93,tall:.84},ball:{ball:1,flat:.9,tall:.88},tall:{tall:1,ball:.93,flat:.85}};
function camoAt(p,n,paint,pose,yaw=0){
 const fr=POSES[pose].fr;
 t1.set(1,0,0);if(abs(n.x)>.8)t1.set(0,0,1);
 const a=t1.clone().addScaledVector(n,-t1.dot(n)).normalize(),b=new V3().crossVectors(n,a);
 let sum=0,ws=0,fit='flat';
 for(let k=-1;k<8;k++){
  const an=k*PI/4+yaw,off=k<0?0:fr;
  const o=p.clone().addScaledVector(n,.25).addScaledVector(a,cos(an)*off).addScaledVector(b,sin(an)*off);
  const h=cast(o,n.clone().negate(),.6);
  let m=.1;
  if(h){m=match(paint,surfOf(h));if(abs(h.distance-.25)>.12)m*=.55;if(k<0){fit=fitOf(h)||'flat';if(fit==='tall'&&n.y>.8)fit='flat';}}
  const w=k<0?2:1;sum+=m*w;ws+=w;
 }
 return round(clamp(sum/ws*FIT[fit][pose],0,1)*100);
}
const camoScore=()=>camoAt(S.p,S.n,S.paint,S.pose,S.yaw);
const WORDS=[[40,'Visible!'],[65,'Hmm…'],[80,'Sneaky'],[92,'Camo!'],[101,'Invisible!']];
function updateCamo(pop){
 S.camo=camoScore();
 const bar=$('camoBar');bar.style.width=S.camo+'%';bar.style.background=`hsl(${S.camo*1.25},70%,52%)`;
 tx('camoVal',S.camo+'%');tx('camoWord',WORDS.find(w=>S.camo<w[0])[1]);
 if(pop){const m=$('camo');m.classList.remove('pop');void m.offsetWidth;m.classList.add('pop');}
 stkUI();
}
function orient(p,n,yaw){
 const f=camera.position.clone().sub(p);f.addScaledVector(n,-f.dot(n));
 if(f.lengthSq()<1e-4)f.set(0,0,1).addScaledVector(n,-n.z);
 f.normalize();const x=new V3().crossVectors(n,f).normalize();f.crossVectors(x,n);
 return new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(x,n,f)).multiply(q1.setFromAxisAngle(UP,yaw));
}
function setCritMat(pt){
 const m=crit.mat;
 if(pt.p==='plain'){if(m.map){m.map=null;m.needsUpdate=true;}m.color.set(pt.a);}
 else{if(!m.map)m.needsUpdate=true;m.map=tex(pt.p,pt.a,pt.b,3);m.color.set('#ffffff');}
}
const kick=(v=5)=>{S.sqv+=v;};
function moveTo(h,instant){
 const n=worldNormal(h);
 if(n.y<-.35){toast('Too wobbly — try another spot!');return false;}
 const p0=crit.root.position.clone(),p1=h.point.clone(),qa=crit.root.quaternion.clone();
 S.p.copy(p1);S.n.copy(n);
 const qb=orient(p1,n,S.yaw);
 if(instant){crit.root.position.copy(p1);crit.root.quaternion.copy(qb);updateCamo();return true;}
 const ht=.5+p0.distanceTo(p1)*.12;S.hop=true;
 sfx('hop');kick(-4);
 tween(.42,t=>{crit.root.position.lerpVectors(p0,p1,t).y+=sin(PI*t)*ht;crit.root.quaternion.slerpQuaternions(qa,qb,t);},()=>{
  S.hop=false;kick(7);sfx('land');
  parts.burst(p1,['#fff8ee','#f0e2d4'],RM?3:8,1.1,{up:.6,life:.5,size:.7});
  updateCamo(true);tutStep('moved');
 },t=>t);
 return true;
}
function applyPaint(s){
 const old=S.camo;
 S.paint={p:s.p,a:s.a,b:s.b};setCritMat(S.paint);S.flash=1;kick(8);
 parts.burst(critCenter(t2),[s.a,s.b],RM?8:24,2.2,{life:.8,size:1.3,flat:true});
 updateCamo(true);
 {
  sfx('splat');
  const[x,y]=toScreen(critCenter(t2)),dlt=S.camo-old;
  floatText(dlt>=0?`+${dlt}%`:`${dlt}%`,x,y-40,dlt>=0?'#7fe08a':'#ff8a7a');
 }
 tutStep('painted');
}
function sampleAt(h){
 const s=surfOf(h);if(!s)return;
 setDropper(false);sfx('drop');
 const from=h.point.clone(),mid=from.clone().lerp(critCenter(t2),.5).add(new V3(0,.7,0));
 blob.material.color.set(s.a);blob.visible=true;
 tween(.32,t=>{new THREE.QuadraticBezierCurve3(from,mid,critCenter(t2)).getPoint(t,blob.position);blob.scale.setScalar(1+sin(t*PI)*.6);},
  ()=>{blob.visible=false;applyPaint(s);},t=>t*t);
}
function setPose(name){
 if(!POSES[name])return;
 const from=crit.pose.scale.toArray(),to=POSES[name].s;S.pose=name;
 poseUI(name);
 tween(.3,t=>crit.setPose(from.map((v,i)=>lerp(v,to[i],t))),null,easeBack);
 kick(4);sfx('pop');updateCamo(true);
}
const poseUI=n=>['Flat','Ball','Tall'].forEach(k=>$('p'+k).classList.toggle('on',k.toLowerCase()===n));
function rotate(){S.yaw+=PI/4;const qa=crit.root.quaternion.clone(),qb=orient(S.p,S.n,S.yaw);tween(.25,t=>crit.root.quaternion.slerpQuaternions(qa,qb,t));sfx('click');kick(3);updateCamo();}
function setDropper(on){S.dropper=on;$('tDrop').classList.toggle('on',on);if(on)show('palette',false);$('c').style.cursor=on?'crosshair':'';}
function surfaceUnder(){return cast(S.p.clone().addScaledVector(S.n,.25),S.n.clone().negate(),.6);}
const disposeTree=o=>o.traverse(c=>c.geometry&&c.geometry.dispose());
function clearLevel(){
 roomG.children.forEach(c=>{if(c.isInstancedMesh){c.dispose();c.material.dispose();}});
 roomG.clear();
 seekers.forEach(s=>{scene.remove(s.g,s.cone,s.light,s.light.target);disposeTree(s.g);s.cone.geometry.dispose();s.cone.material.dispose();s.light.dispose();s.bub.remove();});
 seekers=[];clearXray();
}
function makeSeekers(){
 def.bots.forEach((path,k)=>{
  const s=makeBot(k);Object.assign(s,{path,i:0,wait:0,done:false,heading:0,want:0,look:0,ph:k*2.1,sus:0,sens:def.sens,speed:def.speed});
  s.g.position.set(path[0].x,0,path[0].z);seekers.push(s);
 });
 def.drones.forEach((d,k)=>{
  const s=makeDrone();Object.assign(s,{pts:d.pts,y:d.y,seg:d.off,u:0,heading:0,look:0,ph:k*1.7+1,sus:0,sens:def.sens*.9,speed:def.speed*.8,laps:0});
  const p=d.pts[d.off];s.g.position.set(p[0],d.y,p[1]);seekers.push(s);
 });
 seekers.forEach(s=>{scene.add(s.g);equipLight(s,scene);s.bub=document.createElement('div');s.bub.className='bubble';s.bub.style.opacity=0;fx.appendChild(s.bub);});
}
function buildWorld(d){
 clearLevel();def=d;
 hideList=buildRoom(def,roomG);roomG.updateMatrixWorld(true);
 setBg(def.bg[0],def.bg[1]);makeSeekers();
}
function placeStart(){
 tweens.length=0;S.hop=false;blob.visible=false;
 crit.jig.position.set(0,0,0);crit.jig.rotation.set(0,0,0);
 S.yaw=0;S.paint=basePaint();setCritMat(S.paint);
 crit.pose.scale.set(1,1,1);crit.setPose(POSES.ball.s);S.pose='ball';
 poseUI('ball');
 const h=cast(new V3(1.2,4,2.4),new V3(0,-1,0));
 if(h)moveTo(h,true);
}
function beginLevel(i,daily,weekly){
 S.daily=!!daily;S.weekly=!daily&&!!weekly;S.week=S.weekly?weekNo():0;S.seed=daily?LB.dailySeed():0;S.level=daily||S.weekly?0:clamp(i|0,0,NLEVELS-1);
 buildWorld(daily?dailyDef(LB.dailySeed()):S.weekly?weeklyDef(S.week):levelDef(S.level));
 placeStart();S.ad={};S.gotStk=-1;S.gotRib=0;
 Object.assign(S,{state:'playing',ph:'hide',time:def.hide,sus:0,peak:0,slow:0,paused:false,busy:false,hold:0,held:false,holdTip:false});show('seekCtl',false);S.uiK='';
 ['title','winM','loseM','levelsP','skinsP','pauseP','howP'].forEach(id=>show(id,false));
 show('hud');show('dock');show('camo');show('seekBar',false);show('palette',false);setDropper(false);
 $('adTime').disabled=$('adXray').disabled=false;
 tx('lvPill',daily||S.weekly?def.name:`Lv ${S.level+1} · ${def.name}`);
 cam.zoom=1;cam.dy=0;cam.dp=0;
 Sfx.music('hide');Ads.gameplayStart();
 banner(`Hide! ${def.hide}s`);sfx('whoosh');
 updateCamo();
 show('tut',false);if(!save.tut&&!daily&&!S.weekly&&S.level===0){S.tut=1;setTimeout(showTut,300);}else S.tut=0;
 $('dock').classList.toggle('basic',!!S.tut);// first level: only Copy + Ready until the tutorial is skipped
 S.stk=!daily&&!S.weekly&&!save.stk.includes(S.level)?stickerSpot(def.seed):null;stkM=null;
 if(S.stk){stkM=new THREE.Mesh(stkGeo,stkMat);stkM.position.copy(S.stk.p).addScaledVector(S.stk.n,.012);stkM.quaternion.setFromUnitVectors(ZV,S.stk.n);stkM.renderOrder=2;roomG.add(stkM);
  if(!save.stHint&&!S.tut){save.stHint=1;persist();setTimeout(()=>S.ph==='hide'&&toast('✨ Find the sticker: hide on it with 80%+ camo!'),1700);}}
 stkUI();
}
// sticker spot: a deterministic pick (level seed) among the room's upward surfaces that allow 85%+ camo when copied,
// at least 0.9 m from the critter's start; null if the room has none (then the room has no sticker)
const ZV=new V3(0,0,1),stkGeo=new THREE.CircleGeometry(.16,28),stkMat=(()=>{
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
 x.fillStyle='#fff';x.beginPath();x.arc(64,64,62,0,7);x.fill();x.fillStyle='#ffcf3f';x.beginPath();x.arc(64,64,54,0,7);x.fill();
 x.fillStyle='#fff8d8';x.beginPath();for(let i=0;i<10;i++){const r=i%2?17:40,a=i/10*PI*2-PI/2;x.lineTo(64+cos(a)*r,66+sin(a)*r);}x.fill();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 return new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});})();
let stkM=null;
function stickerSpot(seed){
 const c=[];
 hideList.forEach(m=>{
  if(m.isInstancedMesh)return;
  const bb=new THREE.Box3().setFromObject(m),ct=bb.getCenter(new V3());
  if(abs(ct.x)>3.4||abs(ct.z)>2.7||bb.max.y<-.05)return;
  const h=cast(new V3(ct.x,bb.max.y+.4,ct.z),new V3(0,-1,0));
  if(!h||h.object!==m)return;
  const n=worldNormal(h);if(n.y<.8||h.point.distanceTo(S.p)<.9)return;
  let best=0;for(const fit in POSES)best=max(best,camoAt(h.point,n,surfOf(h),fit));
  if(best>=85)c.push({p:h.point.clone(),n});
 });
 return c.length?c[floor(rng(seed+99)()*c.length)]:null;
}
const stkNear=()=>!!S.stk&&S.p.distanceTo(S.stk.p)<.6;
function stkUI(){
 const on=!!S.stk&&!S.tut&&S.ph==='hide'&&(S.state==='playing'||S.state==='paused');show('stkPill',on);if(!on)return;// hidden during the first-level tutorial
 const near=stkNear();$('stkPill').classList.toggle('on',near);
 tx('stkPill',near?(S.camo>=80?'✨ On the sticker! Survive to peel it':'✨ On the sticker · needs 80% camo'):'✨ A sticker is hidden in this room');
}
function rehide(){
 seekers.forEach(s=>{
  s.sus=0;s.done=false;s.i=0;s.wait=0;s.heading=0;s.laps=0;s.u=0;
  if(s.kind==='bot')s.g.position.set(s.path[0].x,0,s.path[0].z);
 });
 const old=S.p.clone(),on=S.n.clone();
 Object.assign(S,{state:'playing',ph:'hide',time:12,sus:0,peak:0,slow:0});
 setCritMat(S.paint);S.p.copy(old);S.n.copy(on);
 show('loseM',false);show('dock');show('seekBar',false);cam.zoom=1;S.hold=0;S.held=false;show('seekCtl',false);S.uiK='';
 Sfx.music('hide');banner('Hide again!');updateCamo();
}
function startSeek(){
 if(S.ph!=='hide')return;
 S.ph='seek';endTut();setDropper(false);show('palette',false);show('dock',false);show('seekBar');
 clearXray();banner('Ready or not!');sfx('go');Sfx.music('seek');updateCamo();
 seekers.forEach(s=>{s.bub.style.opacity=0;});
 seekUI();stkUI();
}
const ffOk=()=>S.daily||S.weekly||totalStars()>0;
function seekUI(){
 const on=S.ph==='seek'&&S.state!=='title',k=[on,S.held,S.hold>0,!S.held&&S.sus>.25,ffOk(),save.ff].join();
 if(S.hold>0||S.uiK!==k)$('holdRing').style.width=(S.hold>0?S.hold/2*100:0)+'%';
 if(S.uiK===k)return;S.uiK=k;show('seekCtl',on);if(!on)return;
 const hb=$('holdBtn');hb.disabled=S.held&&S.hold<=0;hb.classList.toggle('on',S.hold>0);hb.classList.toggle('pulse',!S.held&&S.sus>.25);
 hb.querySelector('span').textContent=S.hold>0?'Holding…':S.held?'Used':'Hold still';
 show('ffBtn',ffOk());$('ffBtn').setAttribute('aria-pressed',!!save.ff);
}
function holdStill(){
 if(S.ph!=='seek'||S.state!=='playing'||S.held)return;
 S.held=true;S.hold=2;sfx('pop');kick(6);banner('Holding still…');seekUI();
}
function win(){
 if(S.ph!=='seek')return;
 S.ph='done';S.state='won';Ads.gameplayStop();show('seekCtl',false);S.uiK='';
 const stars=S.camo>=90?3:S.camo>=75?2:1,ts0=totalStars();
 let newBest=false,board,score;
 if(S.daily){
  const seed=LB.dailySeed();score=1000+S.camo*10;board='daily-'+seed;
  newBest=score>(save.dbest[seed]||0);save.dbest={[seed]:max(score,save.dbest[seed]||0)};
 }else if(S.weekly){
  const w=S.week;score=1000+S.camo*10;board='week-'+w;
  newBest=score>(save.wk[w]||0);save.wk={[w]:max(score,save.wk[w]||0)};
  if(stars===3&&!save.rib.includes(w)){save.rib.push(w);S.gotRib=1;}
 }else{
  if(stkNear()&&S.camo>=80&&!save.stk.includes(S.level)){save.stk.push(S.level);S.gotStk=S.level;if(stkM)stkM.visible=false;}
  newBest=stars>(save.stars[S.level]||0);save.stars[S.level]=max(stars,save.stars[S.level]||0);
  board='stars';score=totalStars();
 }
 persist();
 S.ev=S.daily&&S.seed===DL.seed()?DL.dailyDone({score}):DL.play();grantGifts();
 Sfx.music(null);sfx('win');
 const c=critCenter(t2).clone();
 parts.burst(c,['#ff7a7a','#ffd34d','#7fd66b','#6fa8ff','#c9a7ff'],RM?20:60,3.2,{flat:true,life:1.6,g:5});
 kick(10);setCritMat(S.paint);
 tween(.7,t=>{crit.jig.position.y=sin(PI*t)*.7;crit.jig.rotation.y=t*PI*2;},()=>{crit.jig.position.y=0;crit.jig.rotation.y=0;});
 setTimeout(()=>showWin(stars,newBest,board,score,ts0),1100);
}
function caught(s){
 if(S.ph!=='seek')return;
 S.ph='caught';Ads.gameplayStop();show('seekCtl',false);S.uiK='';
 bub(s,'!','x');
 sfx('alert');Sfx.music(null);setTimeout(()=>sfx('caught'),350);
 S.slow=RM?0:.8;cam.zoom=.55;cam.shake=RM?0:.25;
 setTimeout(()=>{
  parts.burst(critCenter(t2),[S.paint.a,S.paint.b],RM?10:30,2.6,{flat:true,life:1});
  setCritMat({p:'plain',a:crit.skin.col});kick(9);
  tween(.5,t=>{crit.jig.position.y=sin(PI*t)*.5;});
 },500);
 let score=S.camo*4;
 if(S.daily){const seed=LB.dailySeed();save.dbest={[seed]:max(score,save.dbest[seed]||0)};persist();LB.submit(SLUG,'daily-'+seed,score);}
 else if(S.weekly){const w=S.week;save.wk={[w]:max(score,save.wk[w]||0)};persist();LB.submit(SLUG,'week-'+w,score);}
 setTimeout(()=>{S.state='lost';showLose();},1800);
}
const angLerp=(a,b,k)=>{let d=(b-a)%(PI*2);if(d>PI)d-=PI*2;if(d<-PI)d+=PI*2;return a+d*k;};
const eye=new V3(),dir=new V3(),bub=(s,t,c)=>{s.bub.textContent=t;s.bub.className='bubble '+c;s.bub.style.opacity=1;};
function updSeekers(dt){
 const seek=S.ph==='seek',hide=S.ph==='hide';
 let anySeen=false;
 seekers.forEach(s=>{
  const on=seek||S.state==='title'||S.ph==='caught';
  if(s.kind==='bot'){
   if(seek&&!s.done){
    if(s.wait>0){s.wait-=dt;s.amp=1.25;}
    else{
     const tg=s.path[s.i+1],dx=tg.x-s.g.position.x,dz=tg.z-s.g.position.z,d=hypot(dx,dz);
     if(d<.04){s.i++;s.wait=s.path[s.i].w;if(s.i>=s.path.length-1){s.done=true;bub(s,'Hmm…','q');sfx('hop');}}
     else{const st=min(d,s.speed*dt);s.g.position.x+=dx/d*st;s.g.position.z+=dz/d*st;s.want=atan2(dx,dz);}
     s.amp=.7;
    }
   }else s.amp=S.state==='title'?.9:.5;
   s.heading=angLerp(s.heading,s.want,damp(5,dt));
   s.g.rotation.y=s.heading;
   const counting=S.ph==='hide'&&S.state==='playing';
   s.look=sin(T*1.3+s.ph)*s.amp;
   s.head.rotation.y=lerp(s.head.rotation.y,counting?0:s.look,damp(6,dt));
   s.torch.rotation.x=.22;
   s.arms.forEach((a,i)=>{a.rotation.x=lerp(a.rotation.x,counting?-2.5:(i?-1.2:sin(T*6+s.ph)*.3*(seek&&!s.wait?1:0)),damp(8,dt));a.rotation.z=counting?(i?.5:-.5)*.6:0;});
   s.eyes.forEach(e=>{e.scale.y=counting?.2:(sin(T*2.2+s.ph)>.97?.2:1);});
   s.body.position.y=abs(sin(T*(seek&&!s.wait?9:2)))*(seek&&!s.wait?.03:.01);
   s.bulb.material.color.setHSL(counting?.08:seek?0:.5,.9,.55+sin(T*8)*.15);
   if(counting){bub(s,S.tut&&S.tut<3?'Counting…':max(0,ceil(S.time)),'cnt');}
  }else{
   if(seek){
    const a=s.pts[s.seg%4],b=s.pts[(s.seg+1)%4],L=hypot(b[0]-a[0],b[1]-a[1]);
    s.u+=s.speed*dt/L;if(s.u>=1){s.u=0;s.seg++;if(++s.laps>=4)s.done=true;}
    s.g.position.set(lerp(a[0],b[0],s.u),s.y,lerp(a[1],b[1],s.u));s.want=atan2(b[0]-a[0],b[1]-a[1]);
   }
   s.heading=angLerp(s.heading,s.want||0,damp(3,dt));
   s.g.rotation.y=s.heading+sin(T*.9+s.ph)*.9;
   s.body.position.y=sin(T*2+s.ph)*.06;s.rot.rotation.y+=dt*25;
   s.tip.rotation.x=.95;
  }
  s.g.updateMatrixWorld(true);
  s.tip.getWorldPosition(eye);s.tip.getWorldDirection(dir);
  s.cone.position.copy(eye);s.cone.quaternion.setFromUnitVectors(new V3(0,0,1),dir);
  s.light.position.copy(eye);s.light.target.position.copy(eye).addScaledVector(dir,4);
  s.light.intensity=lerp(s.light.intensity,on?22:0,damp(4,dt));
  s.cone.material.uniforms.op.value=lerp(s.cone.material.uniforms.op.value,on?.7:0,damp(4,dt));
  s.cone.visible=s.cone.material.uniforms.op.value>.01;
  if(seek)anySeen=detect(s,dt)||anySeen;
  if(s.kind==='drone'||!(S.ph==='hide'&&S.state==='playing')){
   if(seek&&!s.done){
    const sv=s.sus;s.bub.style.opacity=sv>.25?1:0;
    if(sv>.25){const t=sv>.65?'?!':'?';if(s.bub.textContent!==t){s.bub.textContent=t;s.bub.className='bubble q';sv>.65&&sfx('alert');}}
   }else if(S.state==='title'||hide)s.bub.style.opacity=0;
  }
  const[x,y]=toScreen(t2.copy(s.g.position).add(t3.set(0,s.kind==='bot'?1.45:.35,0)));
  s.bub.style.left=x+'px';s.bub.style.top=y+'px';
 });
 if(seek){
  if(S.hold>0){S.hold=max(0,S.hold-dt);}
  if(!S.held&&!S.holdTip&&S.sus>.25){S.holdTip=true;toast('A light is close — tap Hold still!');}
  seekUI();
  S.sus=max(0,...seekers.map(s=>s.sus));
  $('susBar').style.width=S.sus*100+'%';
  if(anySeen){S.lastSeen=T;S.peak=max(S.peak,S.sus);S.heart-=dt;if(S.heart<=0){sfx('heart');S.heart=.85-S.sus*.4;}}
  else if(S.peak>.45&&T-S.lastSeen>.35){S.peak=0;S.slow=RM?0:.7;sfx('phew');const[x,y]=toScreen(critCenter(t2));floatText('Phew!',x,y-50,'#ffd34d');}
  const c=seekers.find(s=>s.sus>=1);if(c)caught(c);
  else if(seekers.every(s=>s.kind!=='bot'||s.done)){S.endT+=dt;if(S.endT>1.3)win();}else S.endT=0;
 }
}
const cv=new V3();
function detect(s,dt){
 critCenter(cv);const v=cv.clone().sub(eye),d=v.length();v.divideScalar(d);
 const inCone=d<s.len&&v.angleTo(dir)<s.half,near=s.kind==='bot'&&d<1.1;
 let seen=false;
 if(inCone||near){const h=cast(eye,v,d);seen=!h||h.distance>d-.3;}
 if(seen&&S.hold>0)return seen; // holding still: the seeker can't get more suspicious
 if(seen){
  const rate=s.sens*pow(1-S.camo/100,1.5)*2.4*(1.25-.6*d/s.len)*(inCone?1:.6);
  s.sus=min(1,s.sus+rate*dt);
 }else s.sus=max(0,s.sus-.12*dt);
 return seen;
}
function clearXray(){if(xray){scene.remove(xray);xray.geometry.dispose();xray.material.dispose();xray=null;}}
function showXray(){
 clearXray();
 const pts=[];
 seekers.forEach((s,k)=>{
  const poly=s.kind==='bot'?s.path.map(p=>[p.x,p.z]):[...s.pts,s.pts[0]];
  for(let i=0;i<poly.length-1;i++){const a=poly[i],b=poly[i+1],L=hypot(b[0]-a[0],b[1]-a[1]);for(let u=0;u<L;u+=.28)pts.push([lerp(a[0],b[0],u/L),lerp(a[1],b[1],u/L),s.kind==='bot'?['#ff8a5c','#3fbfb0','#9b7bd0'][k%3]:'#ffd34d']);}
 });
 xray=new THREE.InstancedMesh(new THREE.CylinderGeometry(.06,.06,.02,10),new THREE.MeshBasicMaterial({depthTest:false,transparent:true,opacity:.9}),pts.length);
 const o=new THREE.Object3D(),c=new THREE.Color();
 pts.forEach((p,i)=>{o.position.set(p[0],.03,p[1]);o.updateMatrix();xray.setMatrixAt(i,o.matrix);xray.setColorAt(i,c.set(p[2]));});
 xray.renderOrder=10;scene.add(xray);
}
const cam={yaw:.55,pitch:.62,dy:0,dp:0,zoom:1,z:1,foc:new V3(0,.7,0),shake:0,off:0};
const ROOMC=new V3(-.2,.7,-.2);
function updCam(dt,rdt){
 const asp=innerWidth/innerHeight,vf=THREE.MathUtils.degToRad(camera.fov)/2,hf=atan(tan(vf)*asp);
 const dist=4.6/sin(min(vf,hf))*(asp<1?1.04:1)*(cam.z=lerp(cam.z,cam.zoom,damp(5,rdt)));
 const pitch=cam.pitch+cam.dp+(asp<.8?.42:0),yaw=cam.yaw+cam.dy+(S.state==='title'?sin(T*.2)*.22:0);
 const k=S.ph==='caught'||S.state==='lost'?.9:clamp((1-cam.z)*1.9,0,.85);
 cam.foc.lerp(t2.copy(ROOMC).lerp(critCenter(t3),k),damp(5,rdt));
 camera.position.set(cam.foc.x+dist*cos(pitch)*sin(yaw),cam.foc.y+dist*sin(pitch),cam.foc.z+dist*cos(pitch)*cos(yaw));
 camera.lookAt(cam.foc);
 if(cam.shake>0){cam.shake-=rdt;camera.position.x+=(random()-.5)*cam.shake*.4;camera.position.y+=(random()-.5)*cam.shake*.4;}
 let off=0;
 const sk=$('skinsP');if(!sk.classList.contains('hidden'))off=sk.firstElementChild.offsetHeight/2;else if(S.state==='playing'&&innerHeight>innerWidth)off=($('dock').classList.contains('hidden')?20:$('dock').offsetHeight-190)/2;
 cam.off=lerp(cam.off,off,damp(4,rdt));
 camera.setViewOffset(innerWidth,innerHeight,0,cam.off,innerWidth,innerHeight);
}
function resize(){
 const w=innerWidth,h=innerHeight;
 renderer.setPixelRatio(PR);renderer.setSize(w,h,false);
 camera.aspect=w/h;camera.updateProjectionMatrix();
 rt.setSize(floor(w*PR),floor(h*PR));post.uniforms.px.value.set(1/(w*PR),1/(h*PR));
}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));
const canvas=$('c'),ptrs=new Map();let pinch=0;
const ptDist=()=>{const a=[...ptrs.values()];return hypot(a[0].x-a[1].x,a[0].y-a[1].y);};
canvas.addEventListener('pointerdown',e=>{
 Sfx.unlock();canvas.setPointerCapture(e.pointerId);
 ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:ptrs.size>0});
 if(ptrs.size===2){pinch=ptDist();ptrs.forEach(p=>{p.moved=true;});}
});
canvas.addEventListener('pointermove',e=>{
 const p=ptrs.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptrs.size===1){
  if(hypot(p.x-p.sx,p.y-p.sy)>9)p.moved=true;
  if(p.moved){cam.dy=clamp(cam.dy-dx*.005,-.6,.6);cam.dp=clamp(cam.dp+dy*.004,-.3,.35);}
 }else if(ptrs.size===2){const d=ptDist();if(pinch)cam.zoom=clamp(cam.zoom*pinch/d,.45,1.1);pinch=d;}
});
const pUp=e=>{const p=ptrs.get(e.pointerId);ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=0;if(p&&!p.moved&&!ptrs.size&&e.type==='pointerup')tap(e.clientX,e.clientY);};
canvas.addEventListener('pointerup',pUp);canvas.addEventListener('pointercancel',pUp);
canvas.addEventListener('wheel',e=>{e.preventDefault();cam.zoom=clamp(cam.zoom*(1+e.deltaY*.0012),.45,1.1);},{passive:false});
const ndc=new THREE.Vector2();
function pick(x,y){ndc.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);rc.setFromCamera(ndc,camera);rc.far=200;return rc.intersectObjects(hideList,false)[0];}
function tap(x,y){
 if(S.state!=='playing'||S.ph!=='hide'||S.busy||S.hop)return;
 const h=pick(x,y);if(!h)return;
 if(S.dropper)sampleAt(h);else{show('palette',false);moveTo(h);}
}
addEventListener('keydown',e=>{
 if(e.target.tagName==='INPUT')return;
 if(e.key==='Escape'||e.code==='KeyP'){if(S.state==='playing')openPause();else if(S.state==='paused')resume();return;}// P: pause without leaving fullscreen
 if(S.state==='playing'&&S.ph==='seek'&&(e.key===' '||e.key.toLowerCase()==='h')&&e.target.tagName!=='BUTTON'){e.preventDefault();holdStill();return;}
 if(S.state!=='playing'||S.ph!=='hide'||S.busy)return;
 const k=e.key.toLowerCase();
 const ps=['flat','ball','tall'][k-1];if(ps)setPose(ps);
 else if(k==='r')rotate();else if(k==='e'){const h=surfaceUnder();h&&sampleAt(h);}
 else if((k===' '||k==='enter')&&e.target.tagName!=='BUTTON'){e.preventDefault();startSeek();}
});
const hiding=()=>S.ph==='hide';
const on=(id,f)=>$(id).addEventListener('click',e=>{Sfx.unlock();f(e);});
const click=()=>sfx('click');
on('tDrop',()=>{if(!hiding())return;click();setDropper(!S.dropper);if(S.dropper)toast('Tap any surface to copy its colour');tutStep('dropper');});
on('tPal',()=>{if(!hiding())return;click();setDropper(false);show('palette',$('palette').classList.contains('hidden'));});
PALETTE.forEach(c=>{const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label','Paint '+c);b.onclick=()=>{if(!hiding())return;show('palette',false);applyPaint({p:'plain',a:c,b:c});};$('palette').appendChild(b);});
for(const k in POSES)on('p'+k[0].toUpperCase()+k.slice(1),()=>hiding()&&setPose(k));
on('tRot',()=>hiding()&&rotate());
on('readyBtn',()=>{click();startSeek();});
on('holdBtn',holdStill);
on('ffBtn',()=>{click();save.ff=!save.ff;persist();seekUI();toast(save.ff?'Fast-forward on':'Normal speed');});
const adBtn=(id,name,ok,grant)=>on(id,async()=>{if(!ok()||S.ad[id]||S.busy)return;S.busy=true;$(id).disabled=true;const r=await Ads.reward(name);S.busy=false;if(r&&ok()){S.ad[id]=1;grant();}else $(id).disabled=false;});
adBtn('adTime','hide_time',hiding,()=>{S.time+=10;sfx('coin');tx('adTime','✓ +10 s added');toast('+10 s hiding time');});
adBtn('adXray','xray_hint',hiding,()=>{showXray();sfx('coin');tx('adXray','✓ Seeker paths shown');toast('Seeker paths revealed!');});
adBtn('adSecond','second_chance',()=>S.state==='lost',rehide);
on('pauseBtn',()=>{click();openPause();});
function openPause(){if(S.state!=='playing')return;S.prev=S.state;S.state='paused';S.paused=true;tx('pauseH','Paused');tx('resumeBtn','Resume');show('resumeBtn');show('quitBtn');
 show('helpRow',S.ph==='hide'&&(S.daily||S.weekly||S.level>=3));
 if(!S.ad.adTime){tx('adTime','▶ Watch ad: +10 s hiding time');$('adTime').disabled=false;}else $('adTime').disabled=true;
 if(!S.ad.adXray){tx('adXray','▶ Watch ad: X-ray seeker paths');$('adXray').disabled=false;}else $('adXray').disabled=true;
 openModal('pauseP');Sfx.suspend(true);}
function resume(){show('pauseP',false);if(S.state==='paused'){S.state=S.prev;S.paused=false;}Sfx.suspend(false);}
on('resumeBtn',()=>{resume();click();});
on('quitBtn',()=>{resume();toTitle();});
on('setBtn',()=>{click();show('helpRow',false);tx('pauseH','Settings');tx('resumeBtn','Close');show('resumeBtn');show('quitBtn',false);openModal('pauseP');});
on('resetBtn',()=>{openModal('confirmP');});
on('cfNo',()=>show('confirmP',false));
on('cfYes',()=>{Object.assign(save,{stars:[],skin:0,tut:false,streak:0,sday:0,dbest:{},gift:[],stk:[],coat:-1,wk:{},rib:[],stHint:0});persist();DL.reset();crit.setSkin(SKINS[0]);show('confirmP',false);show('pauseP',false);S.paused=false;toTitle();toast('Progress reset');});
[['optSound','sound'],['optMusic','music'],['optBlur','blur']].forEach(([id,k])=>{const el=$(id);el.checked=save[k];el.addEventListener('change',()=>{save[k]=el.checked;persist();Sfx.set(save.sound,save.music);});});
Sfx.set(save.sound,save.music);
on('pHow',()=>openModal('howP'));on('howBtn',()=>{click();openModal('howP');});
document.querySelectorAll('.modal .close').forEach(b=>b.addEventListener('click',()=>{b.closest('.modal').classList.add('hidden');if(b.closest('#skinsP')||b.closest('#stkP')){cam.zoom=1;S.state==='title'&&show('title');}sfx('click');}));
on('playBtn',()=>{sfx('pop');beginLevel(nextLevel());});
on('dailyBtn',()=>{sfx('pop');beginLevel(0,true);});
on('weekBtn',()=>{sfx('pop');beginLevel(0,false,true);});
on('stkBtn',()=>{click();openStickers();});
on('lvBtn',()=>{click();openLevels();});
on('skinBtn',()=>{click();openSkins();});
const boards=()=>[{id:'daily-'+LB.dailySeed(),label:'Daily',format:v=>v+' pts'},{id:'stars',label:'Total stars',format:v=>'★ '+v},{id:'week-'+weekNo(),label:'Weekly Remix',format:v=>v+' pts'}];
const openLB=()=>{click();const b=boards();LB.openPanel(SLUG,S.weekly?[b[2],b[0],b[1]]:S.daily?b:[b[1],b[0],b[2]],{onName:v=>{if(v){show('nickBox',false);LB.submit(SLUG,'stars',totalStars());}}});};
on('lbBtn',openLB);on('nickBox',openLB);on('winLb',openLB);on('loseLb',openLB);
// v2.1: no midgame ad on navigation buttons (Levels); ads only on Next / Retry (CrazyGames ad rules)
on('winLv',()=>openLevels());
on('loseLv',()=>openLevels());
on('winNext',async()=>{
 show('winM',false);await Ads.interstitial('next_level');
 if(S.daily||S.weekly)toTitle();else if(S.level+1<NLEVELS)beginLevel(S.level+1);else{toTitle();toast('You finished every room!');}
});
on('retryBtn',async()=>{show('loseM',false);if(!S.loseOffer)await Ads.interstitial('retry');beginLevel(S.level,S.daily,S.weekly);});
on('winShare',async()=>{
 if(window.CZ_PORTAL)return;
 const txt=S.daily?DL.share({title:'Camo Critter',parts:[`${emojiBar(S.camo/100)} ${S.camo}% camo`]})+' Can you blend in better?':S.weekly?`I hid at ${S.camo}% camo in this week's Camo Critter Remix room. Can you spot me?`:`I hid at ${S.camo}% camo on level ${S.level+1} of Camo Critter (${'★'.repeat(save.stars[S.level]||1)}). Can you spot me?`;
 try{if(navigator.share){await navigator.share({title:'Camo Critter',text:txt,url:SHARE_URL});return;}}catch(e){if(e&&e.name==='AbortError')return;}
 try{await navigator.clipboard.writeText(txt+' '+SHARE_URL);toast('Copied to clipboard!');}catch(e){toast(SHARE_URL);}
});
function starsSvg(n,cls=''){return[0,1,2].map(i=>`${ic('star',i<n?'on':'')}`).join('');}
function openLevels(){
 show('winM',false);show('loseM',false);
 tx('lvStars',`★ ${totalStars()} / ${NLEVELS*3}`);
 $('lvGrid').innerHTML=Array.from({length:NLEVELS},(_,i)=>{
  const u=unlocked(i);
  return`<button class="lvl ${u?'':'lock'} ${i===nextLevel()?'cur':''}" data-i="${i}" ${u?'':'disabled'} aria-label="Level ${i+1}${u?'':' locked'}">${u?i + 1:ic('lock')}<span>${u?starsSvg(save.stars[i]||0):''}</span></button>`;
 }).join('');
 $('lvGrid').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{sfx('pop');beginLevel(+b.dataset.i);}));
 openModal('levelsP');
}
function openSkins(){
 const ts=totalStars(),ok=(k,i)=>ts>=k.need||save.gift.includes(i);tx('skStars',`★ ${ts}`);
 $('skGrid').innerHTML=SKINS.map((k,i)=>`<button class="skin ${ok(k,i)?'':'lock'} ${save.skin===i?'on':''}" data-i="${i}" aria-label="${k.name}${ok(k,i)?'':', needs ' + k.need + ' stars'}"><i style="background:${k.col}"></i>${k.name}<small>${ok(k,i)?(save.skin===i?'Selected':ts<k.need?'🔥 Streak gift':'Tap to wear'):'★ ' + k.need}</small></button>`).join('');
 $('skGrid').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
  const i=+b.dataset.i,k=SKINS[i];
  if(!ok(k,i)){toast(`Collect ${k.need} stars to unlock ${k.name}`);sfx('click');return;}
  save.skin=i;persist();applySkin();sfx('pop');openSkins();
 }));
 cam.zoom=.5;show('title',false);openModal('skinsP');
}
function applySkin(){crit.setSkin(SKINS[save.skin]||SKINS[0]);crit.setPose(POSES[S.pose].s);S.paint=basePaint();setCritMat(S.paint);kick(8);}
// starting paint: the worn coat (if its sticker set is complete), else the critter's own colour
function basePaint(){const c=save.coat>=0&&setDone(save.coat)&&COATS[save.coat];return c?{p:c[1],a:c[2],b:c[3]}:{p:'plain',a:crit.skin.col,b:crit.skin.col};}
function openStickers(){
 const sw=c=>`<i class=sw style="background-image:url(${tex(c[1],c[2],c[3]).image.toDataURL()})"></i>`;
 tx('stCount',`${save.stk.length}/${NLEVELS}`);
 $('stList').innerHTML=THEME_NAMES.map((nm,t)=>{const rs=roomsOf(t),got=rs.filter(i=>save.stk.includes(i)).length,ok=setDone(t),c=COATS[t];
  return`<div class="stset ${ok?'done':''}"><h3>${nm} <small>${got}/${rs.length}</small></h3><div class=slots>${rs.map(i=>`<span class="sl ${save.stk.includes(i)?'on':''}" title="Room ${i+1}">${save.stk.includes(i)?'★':i+1}</span>`).join('')}</div>
  <button class="coat ${ok?'':'lock'} ${save.coat===t&&ok?'on':''}" data-t="${t}" aria-label="${c[0]} coat${ok?'':', locked: collect all '+nm+' stickers'}">${sw(c)}${c[0]} coat<small>${ok?(save.coat===t?'Wearing ✓':'Tap to wear'):'🔒 full set'}</small></button></div>`;}).join('')
  +`<p class="sub rib">🎀 Weekly Remix ribbons: <b>${save.rib.length}</b>${save.coat>=0?' · <button class="sec mini" id=coatOff>Plain coat</button>':''}</p>`;
 $('stList').querySelectorAll('.coat').forEach(b=>b.addEventListener('click',()=>{const t=+b.dataset.t;
  if(!setDone(t)){sfx('click');toast(`Peel every ${THEME_NAMES[t]} sticker to unlock this coat`);return;}
  save.coat=save.coat===t?-1:t;persist();applySkin();sfx('pop');openStickers();}));
 const off=$('coatOff');if(off)off.addEventListener('click',()=>{save.coat=-1;persist();applySkin();sfx('pop');openStickers();});
 cam.zoom=.5;show('title',false);openModal('stkP');
}
function showWin(stars,newBest,board,score,ts0){
 tx('winH',S.daily?'Daily done!':S.weekly?'Remix done!':['','Hidden!','Sneaky!','Invisible!'][stars]);
 tx('winCamo',S.camo);show('winBest',newBest);
 const sts=$('winM').querySelectorAll('.st');sts.forEach(s=>s.classList.remove('on'));
 const ts=totalStars(),r=RANKS[rankOf(ts)][0];
 tx('winSub',S.daily?`Score ${score} · ${streakNow()}-day streak`:S.weekly?`Score ${score} · new room in ${fmtLeft(weekLeft())}`:`${ts} stars total · ${r} rank`);
 tx('winNext',S.daily||S.weekly?'Done':'Next ▶');
 let sm='';
 if(S.gotStk>=0){const t=S.gotStk%7,rs=roomsOf(t);sm=`✨ Sticker peeled! ${THEME_NAMES[t]} ${rs.filter(i=>save.stk.includes(i)).length}/${rs.length}`+(setDone(t)?` · ${COATS[t][0]} coat unlocked! Wear it in Stickers.`:'');}
 else if(S.weekly)sm=S.gotRib?'🎀 This week\'s Remix ribbon is yours!':save.rib.includes(S.week)?'🎀 Ribbon already earned this week':'🎀 Survive with 90%+ camo to earn this week\'s ribbon';
 tx('winStk',sm);show('winStk',!!sm);
 show('nickBox',!LB.name());
 if(NG)NG.destroy();NG=nextGoal({goal:goalData(ts0),daily:DL,compact:innerHeight<760||innerWidth<500});$('winGoal').replaceChildren(NG.el);
 const ev=S.ev||{},msg=[ev.milestones&&ev.milestones.length?`🔥 ${ev.milestones[ev.milestones.length-1]}-day streak!${S.giftMsg||''}`:'',ev.earnedFreeze?'❄️ Streak freeze earned: a missed day won\'t break your streak':'',ev.usedFreezes?'❄️ A streak freeze saved your streak!':''].filter(Boolean).join(' ');S.giftMsg='';
 tx('winMs',msg);show('winMs',!!msg);
  openModal('winM');
 for(let i=0;i<stars;i++)setTimeout(()=>{sts[i].classList.add('on');sfx('star',i);},350+i*280);
 LB.submit(SLUG,board,score).then(res=>{if(res.ok&&res.rank&&S.state==='won')$('winSub').textContent+=` · #${res.rank} worldwide`;});
 if(S.daily||S.weekly)LB.submit(SLUG,'stars',ts);
}
const TIPS=['Tip: use the dropper on the spot you sit on to copy its exact colour.','Tip: avoid edges — your outline gives you away.','Tip: hide behind furniture so the light can\'t reach you.','Tip: Flat for flat things, Ball for round things, Tall beside books.'];
function showLose(){
 tx('loseCamo',S.camo);
 tx('loseTip',S.camo<60?TIPS[0]:def.drones.length&&S.p.y>.5?'Tip: the lantern drone looks down — high spots aren\'t safe!':TIPS[1+(random()*3|0)]);
 const key=S.daily?'d':S.weekly?'w':S.level;S.loseOffer=(S.daily||S.weekly||S.level>=3)&&!S.ad.adSecond&&!offered.has(key);
 if(S.loseOffer)offered.add(key);show('adSecond',S.loseOffer);$('adSecond').disabled=false;
 openModal('loseM');
}
// next-goal panel: stars to the next critter (gifted ones skipped), else rooms cleared
function goalData(from){
 const ts=totalStars(),i=SKINS.findIndex((k,j)=>k.need>ts&&!save.gift.includes(j));
 if(i>0)return{label:'Next critter',name:SKINS[i].name,cur:ts,max:SKINS[i].need,from,unit:'stars',icon:'⭐',doneText:'Unlocked! Open Critters to wear it.'};
 return{label:'Collection',name:'Rooms cleared',cur:save.stars.filter(Boolean).length,max:NLEVELS,icon:'🏠',doneText:'Every room cleared!'};
}
// streak milestones (3/7/14/30 days): each gifts the next locked critter (cosmetic only); kept unclaimed if none is left
function grantGifts(boot){
 for(const m of DL.pendingMilestones()){
  const ts=totalStars(),i=SKINS.findIndex((k,j)=>j>0&&k.need>ts&&!save.gift.includes(j));if(i<0)return;
  save.gift.push(i);persist();DL.claim(m);
  const t=` ${SKINS[i].name} joins your critters!`;if(boot)setTimeout(()=>toast(`🔥 ${m}-day streak!`+t),1500);else S.giftMsg=t;
 }
}
function updTitle(){
 const ts=totalStars(),r=rankOf(ts);
 tx('starTotal',ts);
 const rc_=$('rankChip');rc_.style.background=`hsl(${[28,215,45,180,265][r]},55%,55%)`;rc_.innerHTML=ic('gem')+RANKS[r][0];
 const v=DL.view(),sl=DL.streakLabel(),fz=v.freezes?` · ❄️${v.freezes}`:'';$('streakChip').title=sl;
 tx('streakChip',innerWidth>=500?sl:v.n<=0?'🔥 Start a streak':v.atRisk?`🔥${v.n} · play today${fz}`:`🔥 ${v.n}-day streak${fz}`);// short form fits one chip row on phones
 tx('playLv','Level '+(nextLevel()+1));
 const wk=save.wk[weekNo()];tx('weekCd',save.rib.includes(weekNo())?`🎀 earned · new in ${fmtLeft(weekLeft())}`:wk?`Best ${wk} · ${fmtLeft(weekLeft())} left`:`New room · ${fmtLeft(weekLeft())} left`);
 tx('stkN',`${save.stk.length}/${NLEVELS}`);$('stkBtn').setAttribute('aria-label',`Sticker album, ${save.stk.length} of ${NLEVELS}`);
 const l=DL.label();tx('dailyCd',l.short);$('dailyBtn').setAttribute('aria-label','Daily Challenge: '+l.long);$('dailyBtn').classList.toggle('dn',l.done);
}
setInterval(()=>S.state==='title'&&updTitle(),1000);
function toTitle(){
 if(S.state!=='loading'&&S.state!=='title')Ads.gameplayStop();// no stray stop at boot
 ['hud','winM','loseM','levelsP','pauseP','skinsP'].forEach(id=>show(id,false));
 S.state='title';S.ph='none';S.daily=false;S.weekly=false;S.stk=null;show('stkPill',false);S.tut=0;endTut();show('seekCtl',false);S.uiK='';
 buildWorld(levelDef(max(0,nextLevel()-1)%7));
 placeStart();const h=cast(new V3(.2,4,.9),new V3(0,-1,0));h&&moveTo(h,true);cam.zoom=1;cam.dy=0;cam.dp=0;
 seekers.forEach(s=>{s.want=-.5;});
 Sfx.music('hide');updTitle();show('title');
}
let tutTarget=null;
function showTut(){
 if(!S.tut)return;
 show('tut');const tip=$('tut').querySelector('.tip');
 if(S.tut===1){const b=bestSpot();tutTarget=new V3(b.x,b.y,b.z);tip.textContent='Tap a spot to hide there!';}
 else if(S.tut===2){tutTarget=$('tDrop');tip.textContent=S.dropper?'Now tap the spot you\'re sitting on to copy its colour':'Tap the dropper to copy a colour';if(S.dropper)tutTarget='crit';}
 else{tutTarget=$('readyBtn');tip.textContent='Great camo! Tap Ready when you\'re hidden';}
}
function tutStep(ev){
 if(!S.tut||S.state!=='playing')return;
 if(S.tut===1&&ev==='moved')S.tut=2;
 else if(S.tut===2&&ev==='painted')S.tut=3;
 showTut();
}
function endTut(){if(S.tut){save.tut=true;persist();}S.tut=0;show('tut',false);}
on('tutSkip',()=>{click();endTut();$('dock').classList.remove('basic');toast('Tutorial skipped: all tools are open');stkUI();});
function updTut(){
 if(!S.tut||!tutTarget)return;
 const h=$('tut').querySelector('.hand');
 let x,y;
 if(tutTarget instanceof V3)[x,y]=toScreen(tutTarget);
 else if(tutTarget==='crit')[x,y]=toScreen(critCenter(t2));
 else{const r=tutTarget.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2;}
 h.style.left=x+'px';h.style.top=y+'px';
}
function bestSpot(){
 let best={camo:-1};
 hideList.forEach(m=>{
  if(m.isInstancedMesh)return;
  const bb=new THREE.Box3().setFromObject(m),c=bb.getCenter(new V3());
  if(abs(c.x)>3.4||abs(c.z)>2.7||bb.max.y<-.05)return;
  const h=cast(new V3(c.x,bb.max.y+.4,c.z),new V3(0,-1,0));
  if(!h||h.object!==m)return;
  const n=worldNormal(h);if(n.y<.8)return;
  for(const fit in POSES){const camo=camoAt(h.point,n,surfOf(h),fit);
  if(camo>best.camo)best={camo,x:+h.point.x.toFixed(3),y:+h.point.y.toFixed(3),z:+h.point.z.toFixed(3),pose:fit};}
 });
 return best;
}
let last=performance.now(),qa={n:0,t:0,done:false};
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden||$('cozy-lb')){last=now;return;}
 const raw=min(.1,(now-last)/1000);last=now;
 const rdt=S.paused||S.adPause?0:raw;
 S.slow-=rdt;S.ts=lerp(S.ts,S.slow>0?.3:1,damp(8,rdt));
 const dt=rdt*S.ts*S.speed*(save.ff&&ffOk()&&S.ph==='seek'&&S.state==='playing'?2:1);T+=dt;
 for(let i=tweens.length-1;i>=0;i--){const o=tweens[i];o.t=min(1,o.t+dt/o.d);o.f(o.ez(o.t));if(o.t>=1){tweens.splice(i,1);o.done&&o.done();}}
 S.sqv+=(-170*S.sq-11*S.sqv)*dt;S.sq+=S.sqv*dt;S.sq=clamp(S.sq,-.35,.35);
 const br=sin(T*(S.ph==='seek'?1.2:2.4))*(S.ph==='seek'?.012:.03),tr=S.ph==='seek'&&S.sus>.3?sin(T*60)*.02*S.sus:0;
 crit.jig.scale.set(1+S.sq*.6+tr,1-S.sq+br,1+S.sq*.6-tr);
 S.flash=max(0,S.flash-dt*3.5);crit.mat.emissive.setScalar(S.flash*.55);
 if(S.ph==='seek'&&seekers[0]){crit.root.worldToLocal(t2.copy(seekers.reduce((a,s)=>(s.sus>a.sus?s:a)).g.position)).normalize();crit.look.set(clamp(t2.x*2,-1,1),clamp(t2.y,-1,1));}
 else crit.look.set(sin(T*.7)*.6,sin(T*.5)*.3);
 crit.update(T,dt);
 if(S.state==='playing'&&S.ph==='hide'&&!S.busy&&S.tut!==1&&S.tut!==2){
  const before=ceil(S.time);S.time-=dt;const after=ceil(S.time);
  if(after!==before&&after<=5&&after>0)sfx('tick');
  if(S.time<=0){S.time=0;startSeek();}
 }
 if(S.state==='playing'&&S.ph==='hide'){const tv=max(0,ceil(S.time));tx('tval',tv);$('timer').classList.toggle('warn',tv<=5);}
 else if(S.state==='playing'){tx('tval',S.ph==='seek'?'Seek!':'—');$('timer').classList.remove('warn');}
  updSeekers(dt);
 if(xray)xray.material.opacity=.6+sin(T*5)*.3;
 if(stkM&&stkM.visible){stkM.rotateZ(dt*.8);const k=1+sin(T*4)*.08;stkM.scale.set(k,k,1);}
 parts.update(dt);
 updCam(dt,raw);
 updTut();
 const fy=toScreen(critCenter(t2))[1]-cam.off;
 post.uniforms.focus.value=lerp(post.uniforms.focus.value,clamp(1-fy/innerHeight,.3,.7),damp(3,raw));
 post.uniforms.amt.value=save.blur&&!qa.low?2.2*PR*(innerHeight>innerWidth?.7:1):0;
 renderer.setRenderTarget(rt);renderer.render(scene,camera);
 renderer.setRenderTarget(null);renderer.render(postScene,postCam);
 if(!qa.done&&S.state==='playing'&&raw>0){qa.n++;qa.t+=raw;if(qa.n===120){qa.done=true;if(qa.t/qa.n>.045&&PR>1){PR=1;qa.low=true;resize();}}}
}
Ads.init({onPause:()=>{S.adPause=true;Sfx.suspend(true);},onResume:()=>{S.adPause=false;Sfx.suspend(false);},onMute:()=>Sfx.mute(true),onUnmute:()=>Sfx.mute(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(S.state==='playing'&&(S.ph==='hide'||S.ph==='seek'))openPause();Sfx.suspend(true);}else if(!S.paused)Sfx.suspend(false);});
window.__game={
 dailyKit:DL,get state(){return S.state;},get phase(){return S.ph;},get level(){return S.level;},get time(){return S.time;},
 start(){beginLevel(nextLevel());return S.state;},
 loadLevel(i){beginLevel(i);return{level:S.level,name:def.name,hide:def.hide,seekers:seekers.length};},
 daily(){beginLevel(0,true);return def.name;},
 weekly(){beginLevel(0,false,true);return{name:def.name,week:S.week,seed:def.seed};},
 stickers(){return{have:save.stk.slice(),coat:save.coat,ribbons:save.rib.slice(),spot:S.stk?S.stk.p.toArray().map(v=>+v.toFixed(3)):null,near:stkNear()};},
 hideAt(x,y,z){
  const p=new V3(x,y,z);let h=cast(new V3(x,y+.25,z),new V3(0,-1,0),.6);
  if(!h){rc.set(camera.position,p.clone().sub(camera.position).normalize());rc.far=200;h=rc.intersectObjects(hideList,false)[0];}
  if(!h||S.ph!=='hide')return{ok:false};
  const ok=moveTo(h,true);S.tut===1&&tutStep('moved');return{ok,camo:S.camo,at:h.point.toArray().map(v=>+v.toFixed(2))};
 },
 bestSpot,paintFromSurface(){const h=surfaceUnder();if(!h)return null;const s=surfOf(h);applyPaint(s);return{surf:s,camo:S.camo};},
 paintColor(c){applyPaint({p:'plain',a:c,b:c});return S.camo;},
 setPose(n){setPose(n);return S.camo;},rotate(){rotate();return S.camo;},
 skipToSeek(){startSeek();return S.ph;},
 debugWin(){if(S.ph==='hide')startSeek();win();return S.state;},
 debugLose(){if(S.ph==='hide')startSeek();caught(seekers[0]);return S.ph;},
 camoScore(){return camoScore();},speed(n){S.speed=n;return n;},
 scr(x,y,z){return toScreen(new V3(x,y,z)).slice(0,2).map(v=>+v.toFixed(1));},
 info(){return{state:S.state,phase:S.ph,level:S.level,camo:S.camo,sus:+S.sus.toFixed(2),time:+S.time.toFixed(1),stars:totalStars(),seekers:seekers.map(s=>({kind:s.kind,done:!!s.done,sus:+s.sus.toFixed(2)}))};},
};
resize();updCam(0,1);
crit.setSkin(SKINS[save.skin]||SKINS[0]);
grantGifts(true);
// v2.1: a first-time player (no stars, tutorial never finished) lands directly in Level 1; the title is one Pause > Quit away
if(!save.tut&&!totalStars()&&!save.stk.length){toTitle();beginLevel(0);}else toTitle();
renderer.compile(scene,camera);
show('loading',false);
requestAnimationFrame(loop);
}
