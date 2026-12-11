// Satisfying Wash 3D — CozyPlay (slug wash-3d)
// Debug / QA API on window.__game:
//   state ('loading'|'title'|'ready' (pre-job card)|'playing'|'paused'|'reveal'|'won'), mode ('career'|'speed'|'daily'), jobCount
//   start()                 skip title -> playing (career, current job)
//   loadJob(i)              start career job i (0-based)
//   startSpeed(), startDaily()  competitive timed modes
//   sprayAt(u,v,radius)     erase dirt at atlas uv (radius in uv units, default .03) -> cleanPercent
//   sprayScreen(x,y,frames) spray from the nozzle at client pixel (x,y) for N simulated frames -> hit?
//   aim(x,y,on)             hold the virtual trigger at (x,y) in real time (for screenshots); aim() releases
//   cleanPercent(), parts(), debugCleanAll(), debugWin(), setTool('water'|'soap'), rotate(rad), compare(x01)
//   daily                   the shared daily-kit instance (_shared/daily.js): daily.view(), daily.state
import*as THREE from 'three';
import{RoundedBoxGeometry}from 'three/addons/geometries/RoundedBoxGeometry.js';
import{RoomEnvironment}from 'three/addons/environments/RoomEnvironment.js';
import{mergeGeometries}from 'three/addons/utils/BufferGeometryUtils.js';
import{Ads}from '../_shared/ads.js';
import{LB}from '../_shared/leaderboard.js';
import{createDaily}from '../_shared/daily.js';
import{nextGoal}from '../_shared/nextgoal.js';
import{createMetrics}from '../_shared/metrics.js';
import{JOBS}from './jobs.js';
const V3=THREE.Vector3,V2=THREE.Vector2,Col=THREE.Color,TAU=Math.PI*2,SLUG='wash-3d';
const PAGE='https://cozyplay-games.pages.dev/wash-3d/';
const $=(s)=>document.getElementById(s);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rnd=(a,b)=>a+Math.random()*(b-a);
const ease=(t)=>1-Math.pow(1-clamp(t,0,1),3);
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mul=(a)=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0) / 4294967296;};
const S={coins:0,job:0,done:[],up:{noz:1,pow:1,soap:0,pol:0},snd:1,mus:0,tut:0,total:0,best:0,dBest:{},st:{d:'',n:0},stars:[],sty:{noz:'',water:''},gift:[]};
try{const o=JSON.parse(localStorage.getItem('cozyplay.'+SLUG));if(o)Object.assign(S,o);}catch(e){}
const save=()=>{try{localStorage.setItem('cozyplay.'+SLUG,JSON.stringify(S));}catch(e){}};
// shared daily kit: UTC reset, forgiving streak (migrates S.st once), labels, share line. Metrics: off by default.
const DL=createDaily(SLUG),MX=createMetrics(SLUG);let NG=null;
const cv=$('c');
let R=null;
try{if(cv.getContext('webgl2'))R=new THREE.WebGLRenderer({canvas:cv,antialias:true});}catch(e){R=null;}
if(!R){$('load').classList.add('hidden');$('nogl').classList.remove('hidden');}
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.05,120);
const std=(c,r=.8,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,...o});
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const ctex=(c)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
let tt,pop,sun,clouds=[],trees;
function buildWorld(){
R.setPixelRatio(Math.min(devicePixelRatio,2));
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1;
const pm=new THREE.PMREMGenerator(R);
scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.42;pm.dispose();
const sk=canvas(4,256),g=sk.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
gr.addColorStop(0,'#6fc0ff');gr.addColorStop(.5,'#b5e2ff');gr.addColorStop(1,'#fff1d8');
g.fillStyle=gr;g.fillRect(0,0,4,256);scene.background=ctex(sk);
scene.fog=new THREE.Fog(0xdcefff,18,48);
scene.add(new THREE.HemisphereLight(0xfff4e6,0x8fcf7a,.55));
sun=new THREE.DirectionalLight(0xfff0d8,2.6);sun.position.set(3.5,7.5,4.5);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=sc.bottom=-3.4;sc.right=sc.top=3.4;sc.near=1;sc.far=22;
sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;sun.shadow.radius=4;scene.add(sun);
const gc=canvas(256,256),x=gc.getContext('2d');x.fillStyle='#8fd46c';x.fillRect(0,0,256,256);
for(let i=0;i<2600;i++){x.fillStyle=`hsla(${92 + Math.random() * 28},62%,${54 + Math.random() * 16}%,.55)`;x.fillRect(Math.random()*256,Math.random()*256,2,5);}
const gt=ctex(gc);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(16,16);
const ground=new THREE.Mesh(new THREE.CircleGeometry(48,48).rotateX(-Math.PI / 2),std(0xffffff,1,{map:gt}));ground.receiveShadow=true;scene.add(ground);
const patio=new THREE.Mesh(new THREE.CylinderGeometry(2.7,2.8,.1,48),std(0xf6e8d2,.9));patio.position.y=.05;patio.receiveShadow=true;scene.add(patio);
const base=new THREE.Mesh(new THREE.CylinderGeometry(1.52,1.62,.26,48),std(0xfffaf3,.5));base.position.y=.23;base.castShadow=base.receiveShadow=true;scene.add(base);
const wc=canvas(256,256),w=wc.getContext('2d');w.fillStyle='#9ff0d8';w.fillRect(0,0,256,256);
for(let i=0;i<16;i++){w.fillStyle=i%2?'#c9fbe9':'#8be6cc';w.beginPath();w.moveTo(128,128);w.arc(128,128,140,i / 16*TAU,(i+1) / 16*TAU);w.fill();}
w.fillStyle='#fff';w.beginPath();w.arc(128,128,24,0,TAU);w.fill();
tt=new THREE.Group();tt.position.y=.39;scene.add(tt);
const top=new THREE.Mesh(new THREE.CylinderGeometry(1.44,1.44,.05,48),[std(0x8be6cc,.4),std(0xffffff,.35,{map:ctex(wc)}),std(0x8be6cc)]);
top.position.y=-.025;top.receiveShadow=true;tt.add(top);
const rim=new THREE.Mesh(new THREE.TorusGeometry(1.45,.045,10,64).rotateX(Math.PI / 2),std(0xffffff,.3));rim.position.y=-.01;rim.castShadow=true;tt.add(rim);
pop=new THREE.Group();tt.add(pop);
const pk=new THREE.InstancedMesh(new RoundedBoxGeometry(.24,1.3,.08,2,.04),std(0xfffaf0,.7),76),m=new THREE.Matrix4();
for(let i=0;i<76;i++){const a=(i-37.5)*.042;m.makeRotationY(-a);m.setPosition(Math.sin(a)*8.5,.62+(i%2)*.05,-Math.cos(a)*8.5+1.5);pk.setMatrixAt(i,m);}
pk.castShadow=pk.receiveShadow=true;scene.add(pk);
const rail=new THREE.Mesh(new THREE.TorusGeometry(8.5,.05,6,90,3.2).rotateX(Math.PI / 2).rotateY(Math.PI / 2-1.6+Math.PI),std(0xfffaf0,.7));
rail.position.set(0,.85,1.5);scene.add(rail);const r2=rail.clone();r2.position.y=.4;scene.add(r2);
const N=14,tr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.18,1.6,8),std(0xb07a50),N);
trees=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),std(0xffffff,.9),N*3);
const tc=[0x7fd67a,0x9be37f,0x6cc98a,0xa8e07a],cc=new Col();
for(let i=0;i<N;i++){
const a=(i-N / 2+.5)*.24+rnd(-.05,.05),d=rnd(11,14),px=Math.sin(a)*d,pz=-Math.cos(a)*d+1.5,s=rnd(.9,1.4);
m.makeScale(s,s,s);m.setPosition(px,.8*s,pz);tr.setMatrixAt(i,m);
for(let k=0;k<3;k++){const ss=s*rnd(.8,1.15);m.makeScale(ss,ss*.9,ss);m.setPosition(px+rnd(-.6,.6),s*(1.9+k*.45),pz+rnd(-.4,.4));trees.setMatrixAt(i*3+k,m);trees.setColorAt(i*3+k,cc.setHex(tc[(i+k)%4]));}
}
tr.castShadow=trees.castShadow=true;scene.add(tr,trees);
const NB=22,bu=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,2),std(0xffffff,.9),NB),fl=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),std(0xffffff,.5),NB*5);
const fc=[0xff9ec7,0xfff3a0,0xffffff,0xc9a8ff,0xff8f8f];
for(let i=0;i<NB;i++){
const a=(i-NB / 2+.5)*.13,d=8.1,px=Math.sin(a)*d,pz=-Math.cos(a)*d+1.5,s=rnd(.45,.7);
m.makeScale(s*1.3,s,s);m.setPosition(px,s*.55,pz);bu.setMatrixAt(i,m);bu.setColorAt(i,cc.setHex(tc[i%4]).multiplyScalar(.9));
for(let k=0;k<5;k++){m.makeScale(.07,.07,.07);m.setPosition(px+rnd(-.6,.6)*s*1.3,s*rnd(.6,1.05),pz+rnd(.1,.5)*s);fl.setMatrixAt(i*5+k,m);fl.setColorAt(i*5+k,cc.setHex(fc[(i+k)%5]));}
}
bu.castShadow=true;scene.add(bu,fl);
const bk=new THREE.Group();bk.position.set(2.15,.1,.9);
const bkt=new THREE.Mesh(new THREE.LatheGeometry([new V2(0,0),new V2(.22,0),new V2(.28,.4),new V2(.26,.42)],24),std(0x5ab4ff,.3,{side:THREE.DoubleSide}));
const foam=new THREE.Mesh(new THREE.SphereGeometry(.24,16,8),std(0xffe1f0,.6));foam.scale.y=.35;foam.position.y=.38;
const hd=new THREE.Mesh(new THREE.TorusGeometry(.27,.015,6,24,Math.PI),std(0xd0d8e0,.2,{metalness:1}));hd.position.y=.4;hd.rotation.y=.6;
bk.add(bkt,foam,hd);bk.traverse((o)=>o.castShadow=true);scene.add(bk);
const pt=new THREE.Group();pt.position.set(-2.2,.1,.7);
const pot=new THREE.Mesh(new THREE.CylinderGeometry(.24,.18,.36,20),std(0xff9a6b,.6));pot.position.y=.18;
pt.add(pot);for(let k=0;k<4;k++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(.18,1),std(k?0x7fd67a:0xff9ec7,.8));b.position.set(rnd(-.12,.12),.45+k*.08,rnd(-.12,.12));pt.add(b);}
pt.traverse((o)=>o.castShadow=true);scene.add(pt);
const cm=std(0xffffff,1,{emissive:0xffffff,emissiveIntensity:.35});
for(let i=0;i<6;i++){
const gs=[];for(let k=0;k<5;k++){const s=rnd(.8,1.4)*(k===2?1.4:1);gs.push(new THREE.SphereGeometry(s,12,8).translate((k-2)*1.1,k===2?.4:0,rnd(-.3,.3)));}
const c=new THREE.Mesh(mergeGeometries(gs),cm);c.scale.set(1,.7,.6);c.position.set(rnd(-26,26),rnd(7,11),rnd(-34,-28));clouds.push(c);scene.add(c);
}
}
const AW=512,G=128,CS=AW / G,PAD=3;
const mc=canvas(AW,AW),X=mc.getContext('2d',{willReadFrequently:true});
const bc=canvas(AW,AW),BX=bc.getContext('2d');
const maskT=new THREE.CanvasTexture(mc),beforeT=new THREE.CanvasTexture(bc),stageT=new THREE.Texture(mc);
for(const t of[maskT,beforeT,stageT]){t.flipY=false;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.colorSpace=THREE.NoColorSpace;}
const UT={value:0},UCMP={value:-1};
const cleanT=new THREE.CanvasTexture(canvas(4,4));cleanT.colorSpace=THREE.NoColorSpace;
const DIRT=[[0x8a6440,0x5a3e26,0x7d8f3c],[0x6f8240,0x46582a,0x8a6440],[0xb0602c,0x6e3a1e,0x7a5a40],[0x5c5752,0x37332f,0x8a6440]];
const FRAG_HEAD=`uniform sampler2D uD,uB;uniform float uCmp,uT,uHi,uFl,uSh,uSw,uWet,uPat,uPF;uniform vec3 uC2,uM1,uM2,uV;varying vec2 vA;varying vec3 vP;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float dv,fv;
`;
const FRAG_COLOR=`#include <color_fragment>
vec4 mk=gl_FragCoord.x<uCmp?texture2D(uB,vA):texture2D(uD,vA);
float n1=n3(vP*6.5),n2=n3(vP*21.+3.),n4=n3(vP*55.);
float th=.16+.5*n1+.12*n2;
dv=smoothstep(th-.04,th+.04,mk.r);
float rim=smoothstep(th-.16,th-.03,mk.r)*(1.-dv);
float pt=0.;
if(uPat>.5){if(uPat<1.5)pt=step(.5,fract(vP.y*uPF));else if(uPat<2.5)pt=1.-smoothstep(.24,.27,length(fract(vP*uPF)-.5));
else if(uPat<3.5)pt=mod(floor(vP.x*uPF)+floor(vP.y*uPF)+floor(vP.z*uPF),2.);else if(uPat<4.5)pt=step(.5,fract(vP.x*uPF));else pt=step(.5,fract(vP.z*uPF));}
diffuseColor.rgb=mix(diffuseColor.rgb,uC2,pt);
vec3 dc=mix(uM1,uM2,n2*.8+n4*.3);dc=mix(dc,uV,smoothstep(.3,.7,mk.b)*(.5+.5*n1));dc*=.82+.36*n4;
diffuseColor.rgb*=1.-rim*.28;
diffuseColor.rgb=mix(diffuseColor.rgb,dc,dv);
fv=smoothstep(.3,.62,mk.g+(n3(vP*70.)-.5)*.5);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.66,.82)*(.8+.3*n3(vP*120.)),fv);`;
const FRAG_ROUGH=`#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor*(1.-.55*uWet),.95,dv);roughnessFactor=mix(roughnessFactor,.45,fv);`;
const FRAG_METAL=`#include <metalnessmap_fragment>
metalnessFactor*=1.-dv;`;
const FRAG_EMIS=`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(1.,.96,.75)*uFl*.55+vec3(1.,.75,.2)*dv*uHi*(.25+.25*sin(uT*6.));
float band=exp(-pow((vP.x*.7+vP.y-uSw)*3.,2.))*uSh;
float gl=pow(n3(vP*45.+vec3(0.,uT*.5,0.)),48.)*uSh*(1.-dv)*(1.-fv);
totalEmissiveRadiance+=vec3(1.,.97,.9)*(gl*9.+band*.45)*(1.-dv);`;
const FRAG_CC=`#include <lights_physical_fragment>
#ifdef USE_CLEARCOAT
material.clearcoat*=(1.-dv)*(1.-fv);
#endif`;
function mkU(d){
const c=DIRT[d];
return{uD:{value:maskT},uB:{value:beforeT},uCmp:UCMP,uT:UT,uHi:{value:0},uSh:{value:0},uSw:{value:-9},uWet:{value:0},uRI:{value:new THREE.Matrix4()},
uM1:{value:new Col(c[0])},uM2:{value:new Col(c[1])},uV:{value:new Col(c[2])}};
}
function mkMat(c,U){
const a=Array.isArray(c)?c:[c],metal=a[4]||0;
const m=new THREE.MeshPhysicalMaterial({color:a[0],roughness:a[5]??.3,metalness:metal,clearcoat:metal?0:.7,clearcoatRoughness:.1});
const own={uFl:{value:0},uPat:{value:a[2]||0},uPF:{value:a[3]||6},uC2:{value:new Col(a[1]||a[0])}};
m.userData.u=own;
m.onBeforeCompile=(s)=>{
Object.assign(s.uniforms,U,own);
s.vertexShader='uniform mat4 uRI;varying vec2 vA;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvA=uv;vP=(uRI*modelMatrix*vec4(position,1.)).xyz;');
s.fragmentShader=FRAG_HEAD+s.fragmentShader.replace('#include <color_fragment>',FRAG_COLOR).replace('#include <roughnessmap_fragment>',FRAG_ROUGH)
.replace('#include <metalnessmap_fragment>',FRAG_METAL).replace('#include <emissivemap_fragment>',FRAG_EMIS).replace('#include <lights_physical_fragment>',FRAG_CC);
};
m.customProgramCacheKey=()=>'wash1';
return m;
}
function mkB(root,mk){
const st=[root];let part='Body';
const add=(geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
const m=new THREE.Mesh(geo,mk(c));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);
m.castShadow=m.receiveShadow=true;m.userData.part=part;st[st.length-1].add(m);return m;
};
return{
p:(n)=>{part=n;},
g:(x,y,z,rx,ry,rz)=>{const o=new THREE.Group();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);st[st.length-1].add(o);st.push(o);return o;},
e:()=>st.pop(),
bx:(w,h,d,c,...a)=>add(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.3),c,...a),
cy:(t,b,h,c,x,y,z,rx,ry,rz,s=24)=>add(new THREE.CylinderGeometry(t,b,h,s),c,x,y,z,rx,ry,rz),
co:(r,h,c,x,y,z,rx,ry,rz,s=24)=>add(new THREE.ConeGeometry(r,h,s),c,x,y,z,rx,ry,rz),
sp:(r,c,x,y,z)=>add(new THREE.SphereGeometry(r,26,18),c,x,y,z),
hs:(r,c,x,y,z,top)=>add(new THREE.SphereGeometry(r,26,9,0,TAU,top?0:Math.PI / 2,Math.PI / 2),c,x,y,z),
to:(r,t,c,x,y,z,rx,ry,rz,arc=TAU)=>add(new THREE.TorusGeometry(r,t,10,30,arc),c,x,y,z,rx,ry,rz),
ca:(r,l,c,...a)=>add(new THREE.CapsuleGeometry(r,l,4,12),c,...a),
la:(p,c,...a)=>{const v=[];for(let i=0;i<p.length;i+=2)v.push(new V2(p[i],p[i+1]));return add(new THREE.LatheGeometry(new THREE.SplineCurve(v).getPoints(30),30),c,...a);},
tb:(p,r,c)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((a)=>new V3(...a))),24,r,10),c),
rod:(a,b,r,c)=>{
const A=new V3(...a),B2=new V3(...b),m=add(new THREE.CylinderGeometry(r,r,A.distanceTo(B2),10),c);
m.position.copy(A).add(B2).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new V3(0,1,0),B2.sub(A).normalize());return m;
},
};
}
let J=null;
const _p=[new V3(),new V3(),new V3()],_t=[new V2(),new V2(),new V2()],_e1=new V3(),_e2=new V3(),_du=new V3();
function jac(P,UV,i0,i1,i2,mw){
[i0,i1,i2].forEach((k,i)=>{_p[i].fromBufferAttribute(P,k).applyMatrix4(mw);_t[i].fromBufferAttribute(UV,k);});
_e1.subVectors(_p[1],_p[0]);_e2.subVectors(_p[2],_p[0]);
const area=_du.crossVectors(_e1,_e2).length() / 2;
const d1x=_t[1].x-_t[0].x,d1y=_t[1].y-_t[0].y,d2x=_t[2].x-_t[0].x,d2y=_t[2].y-_t[0].y,det=d1x*d2y-d2x*d1y;
if(Math.abs(det)<1e-12)return null;
const lu=_du.copy(_e1).multiplyScalar(d2y).addScaledVector(_e2,-d1y).divideScalar(det).length();
const lv=_du.copy(_e2).multiplyScalar(d1x).addScaledVector(_e1,-d2x).divideScalar(det).length();
return[area,lu,lv];
}
function atlas(meshes){
const units=[];let tot=0;
for(const m of meshes){
let g=m.geometry;if(g.index){const n=g.toNonIndexed();g.dispose();g=m.geometry=n;}
const P=g.attributes.position,UV=g.attributes.uv,gs=g.groups.length?g.groups:[{start:0,count:P.count}];
for(const gr of gs){
let A=0,Lu=0,Lv=0,u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
for(let i=gr.start;i<gr.start+gr.count;i++){const u=UV.getX(i),v=UV.getY(i);u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
for(let i=gr.start;i<gr.start+gr.count;i+=3){const j=jac(P,UV,i,i+1,i+2,m.matrixWorld);if(!j||j[0]<1e-9)continue;A+=j[0];Lu+=j[1]*j[0];Lv+=j[2]*j[0];}
const ru=(u1-u0)||1,rv=(v1-v0)||1;
units.push({m,gr,A,ru,rv,u0,v0,Lu:A?Lu / A*ru:.01,Lv:A?Lv / A*rv:.01});tot+=A;
}
}
let s=Math.sqrt(AW*AW*.78 / tot),ok=false;
units.sort((a,b)=>b.Lv-a.Lv);
while(!ok){
ok=true;let x=0,y=0,rh=0;
for(const u of units){
u.w=clamp(Math.round(u.Lu*s),3,AW-2*PAD-2);u.h=clamp(Math.round(u.Lv*s),3,AW-2*PAD-2);
const W=u.w+2*PAD,H=u.h+2*PAD;
if(x+W>AW){x=0;y+=rh;rh=0;}
if(y+H>AW){ok=false;break;}
u.x=x;u.y=y;u.W=W;u.H=H;x+=W;rh=Math.max(rh,H);
}
s*=.93;
}
for(const u of units){
const UV=u.m.geometry.attributes.uv;
for(let i=u.gr.start;i<u.gr.start+u.gr.count;i++)
UV.setXY(i,(u.x+PAD+(UV.getX(i)-u.u0) / u.ru*u.w) / AW,(u.y+PAD+(UV.getY(i)-u.v0) / u.rv*u.h) / AW);
UV.needsUpdate=true;
}
return units;
}
const blob=(x,y,r,c,a)=>{const g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${c},${a})`);g.addColorStop(1,`rgba(${c},0)`);X.fillStyle=g;X.fillRect(x-r,y-r,2*r,2*r);};
function paintDirt(rng){
X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;X.globalCompositeOperation='source-over';
X.fillStyle='rgb(212,0,0)';X.fillRect(0,0,AW,AW);
X.globalCompositeOperation='lighter';
for(let i=0;i<240;i++)blob(rng()*AW,rng()*AW,5+rng()*26,'43,0,0',1);
for(let i=0;i<34;i++)blob(rng()*AW,rng()*AW,10+rng()*34,'0,0,255',.75);
X.globalCompositeOperation='multiply';
for(let i=0;i<14;i++)blob(rng()*AW,rng()*AW,4+rng()*12,'150,255,255',1);
X.globalCompositeOperation='source-over';
}
const bakeMat=new THREE.ShaderMaterial({vertexShader:'varying vec2 v;varying vec3 n,q;void main(){v=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);q=p.xyz;gl_Position=projectionMatrix*p;}',
fragmentShader:'varying vec2 v;varying vec3 n,q;void main(){gl_FragColor=vec4(v,step(.45,dot(normalize(n),-normalize(q))),1.);}'});
const occMat=new THREE.MeshBasicMaterial({color:0});
function bake(j){
const RS=160,rt=new THREE.WebGLRenderTarget(RS,RS),bc2=new THREE.PerspectiveCamera(40,1,.05,50),sc=new THREE.Scene();
sc.add(j.root);const occ=new THREE.Mesh(new THREE.CylinderGeometry(3,3,.02,24),occMat);occ.position.y=-.012;sc.add(occ);
const old=j.meshes.map((m)=>m.material);j.meshes.forEach((m)=>{m.material=bakeMat;});
const buf=new Uint8Array(RS*RS*4),vis=new Uint8Array(G*G),c=new V3(0,j.h / 2,0),d=j.r / Math.sin(.33)*1.05;
const prevC=R.getClearColor(new Col()),prevA=R.getClearAlpha();R.setClearColor(0,0);R.setRenderTarget(rt);
for(const el of[.1,.4,.75,1.15])for(let a=0;a<8;a++){
const az=a / 8*TAU+el;bc2.position.set(Math.sin(az)*Math.cos(el)*d,c.y+Math.sin(el)*d,Math.cos(az)*Math.cos(el)*d);bc2.lookAt(c);
R.clear();R.render(sc,bc2);R.readRenderTargetPixels(rt,0,0,RS,RS,buf);
for(let i=0;i<RS*RS;i++)if(buf[i*4+2]>128)vis[Math.min(G-1,buf[i*4+1]*G>>8)*G+Math.min(G-1,buf[i*4]*G>>8)]=1;
}
R.setRenderTarget(null);R.setClearColor(prevC,prevA);rt.dispose();occ.geometry.dispose();
j.meshes.forEach((m,i)=>{m.material=old[i];});sc.remove(j.root);
return vis;
}
function disposeJob(){
if(!J)return;pop.remove(J.root);
J.root.traverse((o)=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});J=null;
}
function buildJob(i,seed,mode){
disposeJob();
const def=JOBS[i],root=new THREE.Group(),U=mkU(def.d),mats=[];
def.b(mkB(root,(c)=>{const m=mkMat(c,U);mats.push(m);return m;}));
root.updateMatrixWorld(true);
const bb=new THREE.Box3().setFromObject(root),sz=bb.getSize(new V3()),s=Math.min(1.08,2.35 / Math.max(sz.x,sz.z),2.3 / sz.y);
root.scale.setScalar(s);root.position.set(-(bb.min.x+bb.max.x) / 2*s,-bb.min.y*s,-(bb.min.z+bb.max.z) / 2*s);root.updateMatrixWorld(true);
const meshes=[];root.traverse((o)=>o.isMesh&&meshes.push(o));
const j={i,seed,mode,def,root,U,mats,meshes,h:sz.y*s,r:Math.max(Math.hypot(sz.x,sz.z)*s / 2,sz.y*s*.62),parts:[],fades:[],pct:0,t:0,started:false,cnt:true,turbo:false};
const units=atlas(meshes);const pmap={};
for(const m of meshes){const n=m.userData.part;if(!(n in pmap)){pmap[n]=j.parts.length;j.parts.push({n,meshes:[],tot:0,c:0,done:false});}j.parts[pmap[n]].meshes.push(m);}
j.tiles=units.map((u)=>({x:u.x,y:u.y,W:u.W,H:u.H,part:pmap[u.m.userData.part],u}));
j.cp=new Int16Array(G*G).fill(-1);j.cd=new Uint8Array(G*G).fill(255);
for(const t of j.tiles){
const x0=t.x+PAD,y0=t.y+PAD,x1=x0+t.u.w,y1=y0+t.u.h;
for(let cy=Math.floor(y0 / CS);cy*CS<y1;cy++)for(let cx=Math.floor(x0 / CS);cx*CS<x1;cx++){
const px=cx*CS+2,py=cy*CS+2;if(px>=x0&&px<x1&&py>=y0&&py<y1)j.cp[cy*G+cx]=t.part;
}
}
paintDirt(mul(seed));BX.drawImage(mc,0,0);beforeT.needsUpdate=true;maskT.needsUpdate=true;
j.vis=bake(j);
for(let k=0;k<G*G;k++)if(j.cp[k]>=0&&j.vis[k])j.parts[j.cp[k]].tot++;
for(const p of j.parts)if(p.tot<8){p.done=true;p.tot=0;}
j.totCells=j.parts.reduce((a,p)=>a+p.tot,0);
pop.add(root);J=j;count();
return j;
}
const grad=(c)=>{const g=X.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(${c},1)`);g.addColorStop(.5,`rgba(${c},.8)`);g.addColorStop(1,`rgba(${c},0)`);return g;};
const GW=grad('0,0,255'),GR=grad('255,0,255'),GF=grad('0,255,0'),GL=grad('105,255,255');
let dr=null;
const mark=(x0,y0,x1,y1)=>{
x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(AW,Math.ceil(x1));y1=Math.min(AW,Math.ceil(y1));
if(x1<=x0||y1<=y0)return;
if(!dr)dr=[x0,y0,x1,y1];else{dr[0]=Math.min(dr[0],x0);dr[1]=Math.min(dr[1],y0);dr[2]=Math.max(dr[2],x1);dr[3]=Math.max(dr[3],y1);}
};
function stamp(t,cx,cy,rx,ry,op,g,a){
X.save();X.beginPath();X.rect(t.x,t.y,t.W,t.H);X.clip();
X.globalCompositeOperation=op;X.globalAlpha=clamp(a,0,1);X.setTransform(rx,0,0,ry,cx,cy);X.fillStyle=g;X.fillRect(-1,-1,2,2);X.restore();
mark(Math.max(t.x,cx-rx),Math.max(t.y,cy-ry),Math.min(t.x+t.W,cx+rx),Math.min(t.y+t.H,cy+ry));
}
const tileAt=(px,py)=>J.tiles.find((t)=>px>=t.x&&px<t.x+t.W&&py>=t.y&&py<t.y+t.H);
function brushAt(px,py,rx,ry,k,soap){
const t=tileAt(px,py);if(!t)return-1;
if(soap){stamp(t,px,py,rx*1.15,ry*1.15,'lighter',GF,k*1.6);stamp(t,px,py,rx,ry,'multiply',GL,k*.9);}
else{stamp(t,px,py,rx,ry,'multiply',GW,k);stamp(t,px,py,rx*1.1,ry*1.1,'multiply',GR,k*1.6);}
J.cnt=true;
return J.cd[Math.min(G-1,py / CS|0)*G+Math.min(G-1,px / CS|0)];
}
function sprayHit(h,R0,k,soap){
const g=h.object.geometry,f=h.face,jj=jac(g.attributes.position,g.attributes.uv,f.a,f.b,f.c,h.object.matrixWorld);
const su=jj?jj[1] / AW:.01,sv=jj?jj[2] / AW:.01;
return brushAt(h.uv.x*AW,h.uv.y*AW,clamp(R0 / su,1.5,110),clamp(R0 / sv,1.5,110),k,soap);
}
function flushMask(){
if(!dr||!J)return;
const b=new THREE.Box2(new V2(dr[0],dr[1]),new V2(dr[2],dr[3]));
R.copyTextureToTexture(stageT,maskT,b,new V2(dr[0],dr[1]));
dr=null;
}
function count(){
if(!J)return;J.cnt=false;
const d=X.getImageData(0,0,AW,AW).data,P=J.parts;
for(const p of P)p.c=0;
for(let i=0;i<G*G;i++){
const pi=J.cp[i];if(pi<0)continue;
const k=(((i / G|0)*CS+2)*AW+(i%G)*CS+2)*4;J.cd[i]=Math.max(d[k],d[k+1]);
if(J.vis[i]&&d[k]<85&&d[k+1]<80)P[pi].c++;
}
let c=0;for(const p of P)c+=p.done?p.tot:Math.min(p.c,p.tot);
J.pct=J.totCells?c / J.totCells:1;
if(state==='playing'){
P.forEach((p,i)=>{if(!p.done&&p.tot&&p.c / p.tot>=.94)partDone(i);});
if(J.pct>=.955||P.every((p)=>p.done))finishJob();
}
}
function fadeTiles(ts,n=9){J.fades.push({ts,n});}
function runFades(){
if(!J)return;
for(const f of J.fades){
X.globalCompositeOperation='multiply';X.fillStyle='rgba(0,0,255,.42)';
for(const t of f.ts){X.fillRect(t.x,t.y,t.W,t.H);mark(t.x,t.y,t.x+t.W,t.y+t.H);}
X.globalCompositeOperation='source-over';f.n--;
}
if(J.fades.length){J.fades=J.fades.filter((f)=>f.n>0);J.cnt=true;}
}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_up=new V3(0,1,0),_v=new V3(),_w=new V3();
class PS{
constructor(g,m,n,col){
this.m=new THREE.InstancedMesh(g,m,n);this.m.count=0;this.m.frustumCulled=false;this.n=n;this.a=[];
if(col)this.m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);
scene.add(this.m);
}
add(p){if(this.a.length<this.n){p.age=0;p.q=p.q||new THREE.Quaternion();p.sc=p.sc||new V3(1,1,1);this.a.push(p);}return p;}
upd(dt,f){
const a=this.a;let j=0;
for(const p of a){p.age+=dt;if(p.age>=p.life||f(p,dt)===false)continue;a[j++]=p;}
a.length=j;
for(let i=0;i<j;i++){const p=a[i];_m.compose(p.pos,p.q,p.sc);this.m.setMatrixAt(i,_m);if(p.col)this.m.setColorAt(i,p.col);}
this.m.count=j;this.m.instanceMatrix.needsUpdate=true;if(this.m.instanceColor)this.m.instanceColor.needsUpdate=true;
}
}
let drops,mist,spark,conf;
function buildFx(){
drops=new PS(new THREE.SphereGeometry(1,7,5),new THREE.MeshStandardMaterial({color:0xdff6ff,roughness:.04,metalness:.1,transparent:true,opacity:.82,envMapIntensity:2.2}),RM?220:520);
mist=new PS(new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.2,depthWrite:false}),50);
spark=new PS(new THREE.OctahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),240,true);
conf=new PS(new THREE.PlaneGeometry(1,.55),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.6}),RM?60:220,true);
}
const SPK=[0xffffff,0xfff3a0,0xffc8e6,0xbff4ff].map((c)=>new Col(c));
const CFC=[0xff7eb6,0x38b6ff,0xffd84a,0x6ff0c8,0xb98cff,0xff9a6b].map((c)=>new Col(c));
function sparkle(pos,n,sp=.5){
for(let i=0;i<(RM?n / 3:n);i++)spark.add({pos:pos.clone().add(_v.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(sp)),vel:new V3(rnd(-1,1),rnd(.2,1.6),rnd(-1,1)),life:rnd(.6,1.2),s:rnd(.025,.06),col:SPK[i%4],sp:rnd(-8,8)});
}
function confetti(){
for(let i=0;i<(RM?40:160);i++)conf.add({pos:new V3(rnd(-1.5,1.5),rnd(2.6,4),rnd(-1.2,1.5)),vel:new V3(rnd(-1.5,1.5),rnd(0,2),rnd(-1,1.5)),life:rnd(2.2,3.6),s:rnd(.06,.1),col:CFC[i%6],r:new V3(rnd(0,6),rnd(0,6),rnd(0,6)),w:new V3(rnd(-6,6),rnd(-6,6),rnd(-6,6))});
}
const _e=new THREE.Euler();
function fxUpd(dt){
drops.upd(dt,(p)=>{
if(p.k===0){
p.t+=dt / p.dur;if(p.t>=1){if(p.hit)splash(p.E,p.n);return false;}
p.pos.lerpVectors(p.S,p.E,p.t).addScaledVector(p.off,Math.sin(p.t*Math.PI));p.pos.y-=p.t*p.t*.05;
p.q.setFromUnitVectors(_up,_v.subVectors(p.E,p.S).normalize());p.sc.set(p.s,p.s*5,p.s);
}else{
if(p.k===2&&p.age<p.st){p.pos.y-=.1*dt;p.sc.set(p.s,p.s*1.6,p.s);return;}
p.vel.y-=9*dt;p.pos.addScaledVector(p.vel,dt);if(p.pos.y<0.05)return false;
const l=p.vel.length();p.q.setFromUnitVectors(_up,_v.copy(p.vel).divideScalar(l||1));p.sc.set(p.s,p.s*(1+l*.35),p.s);
}
});
mist.upd(dt,(p)=>{const t=p.age / p.life;p.pos.addScaledVector(p.vel,dt);p.sc.setScalar(p.s*(.4+t)*(1-t*t));});
spark.upd(dt,(p)=>{const t=p.age / p.life;p.pos.addScaledVector(p.vel,dt);p.vel.multiplyScalar(.96);p.q.setFromEuler(_e.set(0,p.age*p.sp,p.age*p.sp*.5));p.sc.set(p.s,p.s*2,p.s).multiplyScalar(Math.sin(t*Math.PI));});
conf.upd(dt,(p)=>{p.vel.y-=2.2*dt;p.vel.multiplyScalar(.985);p.pos.addScaledVector(p.vel,dt);if(p.pos.y<.45){p.pos.y=.45;p.vel.set(0,0,0);p.w.set(0,0,0);}
p.r.addScaledVector(p.w,dt);p.q.setFromEuler(_e.set(p.r.x,p.r.y,p.r.z));p.sc.setScalar(p.s*Math.min(1,(p.life-p.age)*2));});
}
function splash(E,n){
for(let i=0;i<2;i++)drops.add({k:1,pos:E.clone(),vel:n.clone().multiplyScalar(rnd(.6,2)).add(_w.set(rnd(-1.2,1.2),rnd(.2,1.6),rnd(-1.2,1.2))),life:rnd(.35,.7),s:rnd(.008,.018)});
if(Math.random()<.12)mist.add({pos:E.clone().addScaledVector(n,.05),vel:n.clone().multiplyScalar(.25).add(_w.set(0,.15,0)),life:rnd(.5,.9),s:rnd(.08,.16)});
if(Math.random()<.03)drops.add({k:2,pos:E.clone().addScaledVector(n,.02),vel:new V3(),st:rnd(.4,.9),life:2,s:.014});
}
let gun,tipL=new V3(0,0,.24),jet,hose,hoseG=null;
function buildGun(){
gun=new THREE.Group();const M=(g,c,r=.35,mt=0)=>{const m=new THREE.Mesh(g,std(c,r,{metalness:mt}));gun.add(m);return m;};
M(new RoundedBoxGeometry(.07,.085,.2,2,.025),0xffd15c,.3).position.z=.0;
M(new RoundedBoxGeometry(.055,.14,.06,2,.022),0x3fcfc0,.4).position.set(0,-.09,-.06);
M(new THREE.CylinderGeometry(.016,.022,.16,14).rotateX(Math.PI / 2),0xe6ebf2,.15,1).position.z=.16;
M(new THREE.TorusGeometry(.024,.008,8,18),0xff7eb6,.3).position.z=.1;
M(new THREE.CylinderGeometry(.03,.022,.03,14).rotateX(Math.PI / 2),0xff7eb6,.3).position.z=.235;
M(new RoundedBoxGeometry(.02,.05,.02,2,.008),0xff7eb6,.3).position.set(0,-.065,.03);
gun.traverse((o)=>{if(o.isMesh)o.material.envMapIntensity=1.4;});scene.add(gun);
jet=new THREE.Mesh(new THREE.CylinderGeometry(1.8,.5,1,10,1,true).translate(0,.5,0).rotateX(Math.PI / 2),new THREE.MeshBasicMaterial({color:0xeefaff,transparent:true,opacity:.5,depthWrite:false}));
jet.visible=false;scene.add(jet);
hose=new THREE.Mesh(new THREE.BufferGeometry(),std(0x5fcf7a,.45));hose.frustumCulled=false;scene.add(hose);
}
const ray=new THREE.Raycaster(),ndc=new V2();
const toN=(x,y)=>ndc.set(x / innerWidth*2-1,-(y / innerHeight)*2+1);
const aim={x:innerWidth / 2,y:innerHeight / 2,has:false};
let target=new V3(),hitNow=null,hoseT=0;
function gunUpd(dt,show){
gun.visible=hose.visible=show;if(!show){jet.visible=false;return;}
const gs=clamp(cam.aspect,.62,1)*.9,ax=aim.has?aim.x:innerWidth*.62,ay=aim.has?aim.y:innerHeight*.7;
toN(ax+120*gs,ay+95*gs);ray.setFromCamera(ndc,cam);
const want=_v.copy(ray.ray.origin).addScaledVector(ray.ray.direction,1.1);
gun.position.lerp(want,1-Math.exp(-dt*22));gun.scale.setScalar(gs*.62);
if(!hitNow){toN(ax,ay);ray.setFromCamera(ndc,cam);target.copy(ray.ray.origin).addScaledVector(ray.ray.direction,cam.position.length());}
gun.lookAt(target);
if(firing){gun.rotateX(Math.sin(T*47)*.012);gun.rotateY(Math.sin(T*31)*.012);gun.translateZ(-.004-Math.sin(T*60)*.003);}
const tip=gun.localToWorld(_w.copy(tipL));
jet.visible=firing;
if(firing){jet.position.copy(tip);jet.lookAt(target);const w=.009*(turbo()?1.3:1)*(1+Math.sin(T*50)*.08);jet.scale.set(w,w,tip.distanceTo(target));jet.material.opacity=.38+Math.sin(T*37)*.08;}
if((hoseT+=dt)>.033){
hoseT=0;const p0=gun.localToWorld(new V3(0,-.16,-.06)),p3=cam.localToWorld(new V3(.4*cam.aspect+.15,-.62,-1.05));
const p1=p0.clone().add(_v.set(0,-.18*gs,0)),p2=p1.clone().lerp(p3,.5).add(_v.set(Math.sin(T*2.3)*.03,-.12+Math.sin(T*3.1)*.02,0));
const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0,p1,p2,p3]),22,.012*gs,6);
if(hoseG)hoseG.dispose();hose.geometry=hoseG=g;
}
}
let AC=null,MG,SG,MuG,NB,HS={},musT=0,musI=0;
function au(){
if(AC){if(AC.state==='suspended')AC.resume();return;}
try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
MG=AC.createGain();MG.connect(AC.destination);SG=AC.createGain();SG.gain.value=S.snd?1:0;SG.connect(MG);
MuG=AC.createGain();MuG.gain.value=S.mus?.45:0;MuG.connect(MG);
NB=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const src=AC.createBufferSource();src.buffer=NB;src.loop=true;
const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=3000;bp.Q.value=.6;
const hp=AC.createBiquadFilter();hp.type='highshelf';hp.frequency.value=5000;hp.gain.value=-6;
const g=AC.createGain();g.gain.value=0;src.connect(bp).connect(hp).connect(g).connect(SG);
const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;const g2=AC.createGain();g2.gain.value=0;src.connect(lp).connect(g2).connect(SG);
src.start();HS={bp,g,g2,lp};
}
function tone(f,d,type='sine',v=.2,f2=0,dl=0,out=SG){
if(!AC)return;const t=AC.currentTime+dl,o=AC.createOscillator(),g=AC.createGain();
o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+d);
o.connect(g).connect(out);o.start(t);o.stop(t+d+.05);
}
function nz(d,f,v,f2){
if(!AC)return;const t=AC.currentTime,s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain();
s.buffer=NB;b.type='bandpass';b.Q.value=1.2;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f2,t+d);
g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(SG);s.start(t,Math.random());s.stop(t+d);
}
const SFX={
click:()=>tone(720,.07,'triangle',.12),
pop:()=>tone(420,.14,'sine',.22,1100),
ding:()=>{tone(1568,.9,'sine',.16);tone(2349,1,'sine',.09,0,.07);tone(3136,.6,'sine',.04,0,.12);},
coin:()=>{tone(988,.07,'square',.045);tone(1480,.22,'square',.045,0,.06);},
whoosh:()=>nz(.45,500,.25,3500),
win:()=>{[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,.45,'triangle',.14,0,i*.085));nz(.8,3000,.08,8000);},
buy:()=>{tone(660,.1,'triangle',.15);tone(990,.25,'triangle',.15,0,.08);},
};
function hissUpd(on,hit,dirty){
if(!AC||!HS.g)return;const t=AC.currentTime,tb=turbo()?1.25:1;
HS.g.gain.setTargetAtTime(on?(hit?(dirty?.2:.12):.08)*tb:0,t,.04);
HS.bp.frequency.setTargetAtTime(on?(hit?(dirty?1500:2900):4300)*tb:3000,t,.07);
HS.g2.gain.setTargetAtTime(on&&hit?(dirty?.3:.1):0,t,.05);HS.lp.frequency.setTargetAtTime(dirty?340:700,t,.1);
}
const SCALE=[261.6,293.7,329.6,392,440,523.3,587.3,659.3],CH=[[0,2,4],[5,7,2],[3,5,0],[4,6,1]];
function musUpd(dt){
if(!AC||!S.mus||state==='loading')return;musT-=dt;if(musT>0)return;musT=.52;
const ch=CH[(musI>>3)%4],n=SCALE[ch[(musI*5+(musI>>2))%3]];
if(musI%2===0||Math.random()<.4)tone(n*(musI%4===0?1:2),1.3,'triangle',.05,0,0,MuG);
if(musI%8===0)tone(SCALE[ch[0]] / 2,3.6,'sine',.07,0,0,MuG);
musI++;
}
let state='loading',T=0,firing=false,tool='water',adPause=false;
let rot=0,rotT=0,rotV=0,el=.42,elT=.42,zoom=1,zoomT=1,revealT=0,cmpX=.5,cmpAnim=0;
const KIT={noz:2,pow:2};
const turbo=()=>J&&(J.turbo||false);
const lv=(k)=>(J&&J.mode!=='career'?KIT[k]:S.up[k]);
const fmtT=(ms)=>ms<60000?(ms / 1000).toFixed(2)+'s':Math.floor(ms / 60000)+':'+((ms%60000) / 1000).toFixed(1).padStart(4,'0');
const SPEED_JOB=3,SPEED_SEED=4242;
const RANKS=[[30000,'Diamond','💎'],[40000,'Platinum','🔷'],[60000,'Gold','🥇'],[90000,'Silver','🥈'],[1e12,'Bronze','🥉']];
const rankOf=(ms)=>(ms?RANKS.find((r)=>ms<r[0]):null);
const boards=()=>[{id:'speed',label:'Speed Wash',format:(v)=>fmtT(100000-v)},{id:'daily-'+LB.dailySeed(),label:'Daily',format:(v)=>fmtT(100000-v)},{id:'jobs',label:'Jobs done',format:(v)=>v+' jobs'}];
function startJob(i,mode='career',direct=false){
closeModal();$('done').classList.add('hidden');$('cmp').classList.add('hidden');UCMP.value=-1;
const seed=mode==='daily'?LB.dailySeed():mode==='speed'?SPEED_SEED:i*7919+13;
buildJob(i,seed,mode);conf.a.length=spark.a.length=0;
pop.scale.setScalar(.01);popT=0;rotT=rot=rot%TAU;elT=.42;zoomT=1;
// pre-job card (career, after the tutorial): the only place the rewarded turbo nozzle is offered,
// before any spraying starts. First-time players and Speed/Daily runs go straight in.
if(mode==='career'&&S.tut&&!direct){state='ready';$('title').classList.add('hidden');$('hud').classList.add('hidden');jobCard();return;}
beginJob();
}
function beginJob(){
if(!J||state==='playing')return;closeModal();
state='playing';Ads.gameplayStart();showHud();SFX.whoosh();
if(J.mode==='career'&&!S.tut)tutorial(1);
}
function jobCard(){
const j=J,rw=Math.round((40+j.i*7)*(S.up.pol?1.5:1));
modal(`<p class="sub">Job ${j.i + 1} of ${JOBS.length}</p><h2>${j.def.n}</h2><div class="reward"><i class="coin"></i>+${rw}</div>
<div class="col"><button class="btn big" id="jGo">Start washing ▶</button><button class="btn ad" id="jTurbo">▶ Watch ad: turbo nozzle for this job</button></div>`);
$('jGo').onclick=()=>{au();SFX.click();beginJob();};
$('jTurbo').onclick=async()=>{au();$('jTurbo').disabled=true;const ok=await Ads.reward('turbo-nozzle');if(state!=='ready'||!J)return;
if(ok){J.turbo=true;beginJob();toast('Turbo nozzle on for this job! 💨');SFX.buy();}else $('jTurbo').disabled=false;};
}
let popT=1;
function showHud(){
$('title').classList.add('hidden');$('hud').classList.remove('hidden');
const comp=J.mode!=='career';
$('hJob').textContent=comp?(J.mode==='speed'?'Speed Wash · ':'Daily · ')+J.def.n:`Job ${J.i + 1} · ${J.def.n}`;
$('hTimer').classList.toggle('hidden',!comp);$('hTimer').textContent='0.00s';
$('tSoap').classList.toggle('hidden',comp||!S.up.soap);if(comp||!S.up.soap)setTool('water');
$('bShop').classList.toggle('hidden',comp);$('hCoinsP').classList.toggle('hidden',comp);
updHud();
}
function updHud(){
if(!J)return;const p=Math.floor(J.pct*100);
$('hBar').style.width=`calc(${J.pct * 100}% - 6px)`;$('hPct').textContent=p+'%';
document.querySelector('.prog').setAttribute('aria-valuenow',p);
$('hCoins').textContent=S.coins;
}
function setTool(t){
tool=t;$('tWater').classList.toggle('on',t==='water');$('tSoap').classList.toggle('on',t==='soap');
$('tWater').setAttribute('aria-pressed',t==='water');$('tSoap').setAttribute('aria-pressed',t==='soap');
}
function partDone(i){
const p=J.parts[i];p.done=true;fadeTiles(J.tiles.filter((t)=>t.part===i));
SFX.ding();const bb=new THREE.Box3();p.meshes.forEach((m)=>bb.expandByObject(m));const c=bb.getCenter(new V3());
sparkle(c,30,Math.min(.5,bb.getSize(_v).length()*.3));
p.meshes.forEach((m)=>{m.material.userData.u.uFl.value=1;});p.flash=1;
if(J.parts.filter((q)=>q.tot).length>1)floatAt(c,p.n+' ✓');
}
function floatAt(pos,txt,cls=''){
const v=pos.clone().project(cam),e=document.createElement('div');
e.className='ft '+cls;e.textContent=txt;e.style.left=clamp((v.x+1) / 2*innerWidth,70,innerWidth-70)+'px';e.style.top=clamp((1-v.y) / 2*innerHeight,90,innerHeight-90)+'px';
$('fx').appendChild(e);setTimeout(()=>e.remove(),1400);
}
function toast(t){const e=document.createElement('div');e.className='toast';e.textContent=t;$('fx').appendChild(e);setTimeout(()=>e.remove(),2700);}
// v2.1 (#8) Clean shelf: every finished career job is kept on a shelf with its best stars (old saves: finished jobs show ✓
// until washed again). 4 theme sets; a full set unlocks a water colour or nozzle finish (cosmetic, no effect on cleaning).
// v2.1 (#2) streak milestones 3/7/14/30 days each unlock a nozzle finish / water colour (granted once, DL.claim).
const SETS=[['Toy box','🧸',[0,3,7,9,10,19],['water','#ff9ec7','Bubblegum water']],['Garden','🌻',[2,6,8,14,15,16,20],['water','#9be7c4','Mint water']],
['Rides','🚲',[11,12,18,21],['water','#4f8dff','Ocean water']],['Home & yard','🏡',[1,4,5,13,17,22],['noz','#ffc843','Golden nozzle']]];
const MSTY={3:['noz','#ff7eb6','Pink nozzle'],7:['water','#c9a8ff','Lavender water'],14:['noz','#6fcf7f','Leaf nozzle'],30:['noz','#7a5cff','Galaxy nozzle']};
const setOf=(i)=>SETS.find((t)=>t[2].includes(i)),setDone=(t)=>t[2].every((i)=>S.done[i]);
const shelfN=()=>S.done.filter(Boolean).length;
function styles(){// [{k,c,name,ok,how}]
const o=[['noz','','Classic nozzle',1,''],['water','','Clear water',1,'']];
SETS.forEach((t)=>o.push([t[3][0],t[3][1],t[3][2],setDone(t),'Full '+t[0]+' set']));
for(const m in MSTY)o.push([MSTY[m][0],MSTY[m][1],MSTY[m][2],S.gift.includes(+m),m+'-day streak']);
return o.map(([k,c,name,ok,how])=>({k,c,name,ok:!!ok,how}));
}
function applyStyle(){
if(S.sty.noz&&!styles().some((x)=>x.k==='noz'&&x.c===S.sty.noz&&x.ok))S.sty.noz='';
if(S.sty.water&&!styles().some((x)=>x.k==='water'&&x.c===S.sty.water&&x.ok))S.sty.water='';
if(gun)gun.children[0].material.color.set(S.sty.noz||0xffd15c);
if(drops)drops.m.material.color.set(S.sty.water||0xdff6ff);
}
function grantStreak(){// pending streak milestones -> styles; returns the text for the result/toast
const t=[];for(const m of DL.pendingMilestones()){const st=MSTY[m];if(!st)continue;if(!S.gift.includes(m))S.gift.push(m);DL.claim(m);t.push(`🎁 ${st[2]} unlocked!`);}
if(t.length)save();return t.join(' ');
}
const thumbs={};
function thumb(i){// clean, untextured render of job i (no dirt materials), cached as a data URL
if(thumbs[i])return thumbs[i];
const sc=new THREE.Scene(),root=new THREE.Group(),mats=[];sc.add(root);
sc.add(new THREE.HemisphereLight(0xffffff,0xb8c8d8,2.4));const dl=new THREE.DirectionalLight(0xffffff,1.8);dl.position.set(2,4,3);sc.add(dl);
JOBS[i].b(mkB(root,(c)=>{const a=Array.isArray(c)?c:[c],m=std(a[0],a[5]??.45,{metalness:(a[4]||0)*.6});mats.push(m);return m;}));
root.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(root),c=bb.getCenter(new V3()),r=bb.getSize(new V3()).length()/2;
const tc=new THREE.PerspectiveCamera(32,1,.05,50);tc.position.set(c.x+r*1.9,c.y+r*1.15,c.z+r*2.6);tc.lookAt(c);
const RS=128,rt=new THREE.WebGLRenderTarget(RS,RS),buf=new Uint8Array(RS*RS*4),pc=R.getClearColor(new Col()),pa=R.getClearAlpha();
rt.texture.colorSpace=THREE.SRGBColorSpace;R.setClearColor(0,0);R.setRenderTarget(rt);R.clear();R.render(sc,tc);R.readRenderTargetPixels(rt,0,0,RS,RS,buf);R.setRenderTarget(null);R.setClearColor(pc,pa);
const cv2=canvas(RS,RS),x=cv2.getContext('2d'),id=x.createImageData(RS,RS);
for(let y=0;y<RS;y++)id.data.set(buf.subarray((RS-1-y)*RS*4,(RS-y)*RS*4),y*RS*4);x.putImageData(id,0,0);
rt.dispose();root.traverse((o)=>{if(o.isMesh)o.geometry.dispose();});mats.forEach((m)=>m.dispose());
return thumbs[i]=cv2.toDataURL();
}
function shelf(){
const st=(i)=>S.stars[i]?'<s>'+'★'.repeat(S.stars[i])+'<u>'+'★'.repeat(3-S.stars[i])+'</u></s>':'<s>✓</s>';
modal(`<h2>🧸 Clean shelf <small>${shelfN()}/${JOBS.length}</small></h2><p class="sub">Every job you finish is kept here, sparkling. Fill a set to unlock a new look.</p><div class="shs">`+SETS.map((t)=>{const n=t[2].filter((i)=>S.done[i]).length,ok=n===t[2].length;
return `<div class="shset ${ok ? 'ok' : ''}"><h4>${t[1]} ${t[0]} <small>${n}/${t[2].length}</small><em>${ok ? '✓ ' : '🎁 '}${t[3][2]}</em></h4><div class="shelf">${t[2].map((i)=>S.done[i]?`<div class="shi" title="${JOBS[i].n}"><img alt="${JOBS[i].n}" src="${thumb(i)}"><b>${JOBS[i].n}</b>${st(i)}</div>`:`<div class="shi no" title="Job ${i + 1}"><i>?</i><b>Job ${i + 1}</b></div>`).join('')}</div></div>`;}).join('')+
`</div><h4 class="sth">Your look</h4><div class="stys">${styles().map((x)=>`<button class="sty ${x.ok ? '' : 'lock'} ${(S.sty[x.k] || '') === x.c ? 'on' : ''}" data-k="${x.k}" data-c="${x.c}" aria-label="${x.name}${x.ok ? '' : ', locked: ' + x.how}"><i class="${x.k}" style="--c:${x.c || (x.k === 'noz' ? '#ffd15c' : '#dff6ff')}"></i>${x.name}<small>${x.ok ? ((S.sty[x.k] || '') === x.c ? 'In use' : 'Use') : '🔒 ' + x.how}</small></button>`).join('')}</div><button class="btn sm" data-x>Close</button>`);
card.querySelectorAll('.sty').forEach((b)=>{b.onclick=()=>{const x=styles().find((y)=>y.k===b.dataset.k&&y.c===b.dataset.c);if(!x.ok){SFX.click();toast('Unlock it: '+x.how);return;}
S.sty[x.k]=x.c;save();applyStyle();SFX.pop();const sc=card.scrollTop;shelf();card.scrollTop=sc;};});
}
function finishJob(){
if(state!=='playing')return;
state='reveal';revealT=0;firing=false;Ads.gameplayStop();J.time=J.started?J.t:0;
fadeTiles(J.tiles,12);hissUpd(false);SFX.win();confetti();sparkle(new V3(0,J.h*.6+.4,0),60,J.r*.7);
J.revRot=rotT;zoomT=1.12;J.pol=J.mode==='career'&&S.up.pol;
$('hud').classList.add('hidden');$('hand').classList.add('hidden');
}
function revealUpd(dt){
revealT+=dt;const D=RM?1.2:3;
rotT=J.revRot+ease(revealT / D)*TAU*(RM?0:1);elT=.3;
J.U.uSh.value=Math.min(1,revealT)*(J.pol?1:.45);J.U.uSw.value=-1.5+revealT*1.6*(J.pol?1:0)-(J.pol?0:9);
if(J.pol&&Math.random()<.3)sparkle(new V3(rnd(-1,1)*J.r*.6,rnd(.5,J.h+.4),rnd(-1,1)*J.r*.6),2,.1);
if(revealT>D)showDone();
}
let lastReward=0;
function showDone(){
state='won';const j=J,comp=j.mode!=='career',el2=$('done');S.tut=1;tutStep=0;
S.total++;const coins0=S.coins;
LB.submit(SLUG,'jobs',S.total);
let reward,html,isBest=false,shelfMsg='';
const time=j.time||1;
if(!comp){
reward=Math.round((40+j.i*7)*(j.pol?1.5:1));
const fresh=!S.done[j.i];S.done[j.i]=1;if(j.i>=S.job)S.job=Math.min(JOBS.length-1,j.i+1);
const par=j.totCells / 180*1000+8000,stars=time<par?3:time<par*1.8?2:1;S.stars[j.i]=Math.max(S.stars[j.i]||0,stars);
const t=setOf(j.i);if(fresh&&t)shelfMsg=`🧸 New on your shelf! ${t[0]} ${t[2].filter((i)=>S.done[i]).length}/${t[2].length}`+(setDone(t)?` · ${t[3][2]} unlocked!`:'');
html=`<div class="stars">${'<b>★</b>'.repeat(stars)}${'★'.repeat(3 - stars)}</div><h2>Sparkling clean!</h2><p class="sub">${j.def.n} · ${fmtT(time)}${j.pol ? ' · ✨ polish bonus' : ''}</p>`;
}else{
reward=30;const board=j.mode==='speed'?'speed':'daily-'+j.seed,score=Math.max(0,100000-Math.round(time));
const prev=j.mode==='speed'?S.best:S.dBest[j.seed]||0;isBest=!prev||time<prev;
if(isBest){if(j.mode==='speed')S.best=Math.round(time);else S.dBest={[j.seed]:Math.round(time)};}
if(j.mode==='daily'&&j.seed===DL.seed()){j.ev=DL.dailyDone({score:Math.round(time),lowerIsBetter:true});MX.ev('daily_done');}
LB.submit(SLUG,board,score).then((r)=>{if(r.rank&&$('dRank'))$('dRank').textContent=`Global rank #${r.rank}`;});
const rk=rankOf(S.best);
html=`<h2>${fmtT(time)}</h2><p class="sub">${j.mode === 'speed' ? 'Speed Wash' : 'Daily Challenge'} · ${j.def.n}</p>
${isBest ? '<span class="newb">New best!</span>' : `<p class="small">Best: ${fmtT(prev)}</p>`}${rk && j.mode === 'speed' ? `<span class="newb" style="background:#e9ddff;color:#5b2fc9">${rk[2]} ${rk[1]}</span>` : ''}
<p class="small" id="dRank"></p>
${!LB.name() ? '<p class="small">Pick a nickname to join the global board:</p><div class="nick"><input id="nick" maxlength="16" placeholder="Nickname" aria-label="Nickname"><button id="nickOk">Save</button></div>' + LB.privacyNote('margin:0 0 6px') : ''}`;
}
S.coins+=reward;lastReward=reward;save();
const offer=!comp&&S.total%2===1;
const sev=j.ev||DL.play();MX.ev('result_seen');
const gT=grantStreak();const stT=[sev.milestones.length?`🔥 ${sev.milestones[sev.milestones.length-1]}-day streak!`:'',gT,sev.earnedFreeze?'❄️ Streak freeze earned: a missed day won\'t break your streak':'',sev.usedFreezes?'❄️ A streak freeze saved your streak!':''].filter(Boolean).join(' ');
if(stT)setTimeout(()=>{if(state==='won')toast(stT);},900);
html+=`<div class="reward"><i class="coin"></i>+<span id="dRew">${reward}</span></div>${shelfMsg ? `<p class="shm">${shelfMsg}</p>` : ''}<div id="dGoal"></div>
${offer ? '<button id="dAd" class="btn ad">▶ Watch ad: 2× coins</button>' : ''}
<div class="row"><button id="dMenu" class="btn sm">Menu</button>${comp ? '' : '<button id="dShop" class="btn sm">Upgrades</button>'}<button id="dLB" class="btn sm" aria-label="Leaderboards">🏆</button><button id="dShare" data-share class="btn sm">Share</button></div>
<button id="dNext" class="btn big">${comp ? 'Try again' : j.i + 1 < JOBS.length ? 'Next job ▶' : 'Play again ▶'}</button>`;
el2.innerHTML=html;if(NG)NG.destroy();NG=nextGoal({goal:goalData(coins0),daily:DL,compact:innerHeight<760||innerWidth<500});$('dGoal').replaceWith(NG.el);el2.classList.remove('hidden');
coinsFly(Math.min(12,4+(reward / 12|0)),$('dRew'));
if(offer)$('dAd').onclick=async()=>{$('dAd').disabled=true;const ok=await Ads.reward('double-coins');if(ok){S.coins+=lastReward;save();$('dRew').textContent=lastReward*2;coinsFly(8,$('dRew'));SFX.coin();if(NG)NG.update({goal:goalData()});}else $('dAd').disabled=false;};
$('dNext').onclick=async()=>{SFX.click();el2.classList.add('hidden');$('cmp').classList.add('hidden');if(!offer)await Ads.interstitial('next-job');if(comp)startJob(j.i,j.mode);else startJob((j.i+1)%JOBS.length);};
$('dMenu').onclick=()=>{SFX.click();toTitle();};// no midgame ad on a navigation button (CrazyGames ad rules)
$('dLB').onclick=()=>LB.openPanel(SLUG,boards(),{period:'day'});
$('dShare').onclick=()=>share(j.mode==='daily'?DL.share({title:'Satisfying Wash 3D',parts:['⏱ '+fmtT(time),isBest?'✨ new best':null]}):comp?`I washed the ${j.def.n} in ${fmtT(time)} in Satisfying Wash 3D 🫧 Can you beat me?`:`I've washed ${S.total} things sparkling clean in Satisfying Wash 3D ✨`);
if($('dShop'))$('dShop').onclick=()=>shop();
if($('nickOk'))$('nickOk').onclick=()=>{const n=LB.setName($('nick').value);if(n.length>=2){const q=document.createElement('p');q.className='small';q.textContent=`Saved as ${n}!`;const nk=$('nickOk').parentElement;if(nk.previousElementSibling&&nk.previousElementSibling.matches('p.small'))nk.previousElementSibling.remove();if(nk.nextElementSibling&&nk.nextElementSibling.matches('.cz-pv'))nk.nextElementSibling.remove();nk.replaceWith(q);LB.submit(SLUG,j.mode==='speed'?'speed':'daily-'+j.seed,Math.max(0,100000-Math.round(time)));LB.submit(SLUG,'jobs',S.total);}};
$('cmp').classList.remove('hidden');cmpAnim=0;cmpX=1;
}
function coinsFly(n,from){
const r=from.getBoundingClientRect(),tgt={x:innerWidth-120,y:30};
for(let i=0;i<n;i++){
const e=document.createElement('i');e.className='coin cf';e.style.left=r.left+'px';e.style.top=r.top+10+'px';$('fx').appendChild(e);
setTimeout(()=>{e.style.transform=`translate(${tgt.x - r.left + rnd(-10, 10)}px,${tgt.y - r.top}px) scale(.7)`;e.style.opacity=0;},40+i*70);
setTimeout(()=>{e.remove();SFX.coin();},800+i*70);
}
}
async function share(text){
if(window.CZ_PORTAL)return;
try{if(navigator.share){await navigator.share({title:'Satisfying Wash 3D',text,url:PAGE});return;}}catch(e){return;}
try{await navigator.clipboard.writeText(text+' '+PAGE);toast('Copied to clipboard!');}catch(e){toast(PAGE);}
}
const card=$('card');
function modal(html,prev){
card.innerHTML=(/data-x/.test(html)?'<button class="mx" data-x aria-label="Close">✕</button>':'')+html;$('modal').classList.remove('hidden');card.scrollTop=0;if(state==='playing'){state='paused';card.dataset.resume=1;}
card.querySelectorAll('[data-x]').forEach((b)=>{b.onclick=()=>{SFX.click();closeModal();prev&&prev();};});
const f=card.querySelector('button:not(.mx)')||card.querySelector('button');f&&f.focus({preventScroll:true});
}
function closeModal(){$('modal').classList.add('hidden');if(card.dataset.resume){delete card.dataset.resume;if(state==='paused')state='playing';}}
const U=[['noz','Wide Nozzle','Bigger spray circle',4,[0,120,300,650],'#38b6ff','◎'],['pow','Turbo Pressure','Blasts grime faster',4,[0,150,360,760],'#ff9a3c','»'],
['soap','Soap Foam','Pink foam loosens grime, then rinse it away',1,[260],'#ff7eb6','○'],['pol','Shine Polish','Sparkly finale + 50% coins',1,[420],'#ffc23d','✦']];
const lvl=(k)=>k==='noz'||k==='pow'?S.up[k]:S.up[k]+1,max=(u)=>u[3]===4?4:2;
// next-goal panel data: cheapest upgrade not yet bought, else jobs cleaned
function goalData(from){
let best=null;for(const u of U){const l=lvl(u[0]),mx=max(u);if(l>=mx)continue;const c=u[4][u[3]===4?l:0];if(!best||c<best.max)best={label:'Next upgrade',name:u[3]===4?`${u[1]} Lv ${l+1}`:u[1],max:c};}
if(best)return{...best,cur:S.coins,from,unit:'coins',icon:'🪙',doneText:'You can afford it! Open Upgrades to buy it.'};
return{label:'Collection',name:'Jobs sparkling clean',cur:S.done.filter(Boolean).length,max:JOBS.length,icon:'🧽',doneText:'Every job is clean. Try Speed Wash!'};
}
function shop(){
modal(`<h2>Upgrades</h2><div class="coins-bal"><i class="coin"></i>${S.coins}</div>`+U.map((u)=>{
const l=lvl(u[0]),mx=max(u),c=l<mx?u[4][u[3]===4?l:0]:0;
return `<div class="up"><span class="ico" style="background:${u[5]}">${u[6]}</span><div><b>${u[1]}</b><small>${u[2]}</small><div class="pips">${Array.from({ length: mx - (u[3] === 4 ? 0 : 1) }, (_, i) => `<i class="${i < l - (u[3] === 4 ? 0 : 1) ? 'f' : ''}"></i>`).join('')}</div></div>
<button class="buy" data-k="${u[0]}" data-c="${c}" ${l >= mx || S.coins < c ? 'disabled' : ''}>${l >= mx ? 'MAX' : `<i class="coin"></i>${c}`}</button></div>`;
}).join('')+'<button class="btn sm" data-x>Close</button>');
card.querySelectorAll('.buy').forEach((b)=>{b.onclick=()=>{
const c=+b.dataset.c;if(S.coins<c)return;S.coins-=c;S.up[b.dataset.k]++;save();SFX.buy();updHud();if(NG&&state==='won')NG.update({goal:goalData()});
if(b.dataset.k==='soap'&&J&&J.mode==='career'){$('tSoap').classList.remove('hidden');toast('Soap unlocked! Foam it up, then rinse 🫧');}
const r=card.dataset.resume,st=card.scrollTop;delete card.dataset.resume;shop();card.scrollTop=st;if(r)card.dataset.resume=r;
};});
}
function jobsPanel(){
modal('<h2>Jobs</h2><div class="grid">'+JOBS.map((j,i)=>`<button data-j="${i}" class="${S.done[i] ? 'ok' : ''}" ${i > S.job ? 'disabled' : ''}><i>${S.done[i] ? '✓' : i > S.job ? '🔒' : i + 1}</i>${j.n}</button>`).join('')+'</div><button class="btn sm" data-x>Close</button>');
card.querySelectorAll('[data-j]').forEach((b)=>{b.onclick=()=>{SFX.click();delete card.dataset.resume;startJob(+b.dataset.j);};});
}
const tog=(k,l)=>`<button class="btn sm tog" data-t="${k}" aria-pressed="${!!S[k]}">${l}: ${S[k] ? 'On' : 'Off'}</button>`;
function settings(inGame){
modal(`<h2>${inGame ? 'Paused' : 'Settings'}</h2><div class="col">${inGame ? '<button class="btn big" data-x>Resume</button>' : ''}${tog('snd', 'Sound')}${tog('mus', 'Music')}
<button class="btn sm" id="sHow">How to play</button>${inGame ? '<button class="btn sm" id="sJobs">Jobs</button><button class="btn sm" id="sMenu">Main menu</button>' : ''}
<button class="btn sm" id="sReset">Reset progress</button>${inGame ? '' : '<button class="btn sm" data-x>Close</button>'}</div>`);
card.querySelectorAll('.tog').forEach((b)=>{b.onclick=()=>{au();const k=b.dataset.t;S[k]=S[k]?0:1;save();if(SG)SG.gain.value=S.snd?1:0;if(MuG)MuG.gain.value=S.mus?.45:0;b.setAttribute('aria-pressed',!!S[k]);b.textContent=(k==='snd'?'Sound':'Music')+': '+(S[k]?'On':'Off');SFX.click();};});
$('sHow').onclick=()=>how(()=>settings(inGame));
if(inGame){$('sJobs').onclick=jobsPanel;$('sMenu').onclick=()=>{delete card.dataset.resume;closeModal();toTitle();};}
$('sReset').onclick=()=>{modal('<h2>Reset progress?</h2><p>All coins, upgrades and finished jobs will be cleared.</p><div class="col"><button class="btn sm" id="rY" style="background:#ff6b6b;color:#fff">Yes, reset</button><button class="btn sm" data-x>Cancel</button></div>',()=>settings(inGame));
$('rY').onclick=()=>{Object.keys(thumbs).forEach((k)=>delete thumbs[k]);try{localStorage.removeItem('cozyplay.'+SLUG);}catch(er){}DL.reset();location.reload();};};
}
function how(prev){
modal(`<h2>How to play</h2><p>💧 <b>Hold & drag</b> on the object to spray grime away and watch the colours come back.</p>
<p>🔄 <b>Spin & tilt:</b> right-drag (mouse), two fingers (touch), the spin buttons or arrow keys. Zoom with wheel / pinch / + −.</p>
<p>✨ Every part sparkles when it hits 100%. Clean it all to finish the job and earn coins.</p>
<p>🫧 Buy <b>Soap Foam</b>: foam loosens grime — then rinse it off with water. <b>Space</b> sprays too.</p>
<p>⏱ <b>Speed Wash</b> & <b>Daily</b>: race the clock on the global leaderboards.</p><button class="btn sm" data-x>Got it!</button>`,prev);
}
function toTitle(){
state='title';closeModal();$('hud').classList.add('hidden');$('done').classList.add('hidden');$('cmp').classList.add('hidden');$('hand').classList.add('hidden');UCMP.value=-1;
$('title').classList.remove('hidden');firing=false;hissUpd(false);
if(!J||J.mode!=='career'||J.i!==S.job||J.pct>.5){buildJob(S.job,S.job*7919+13,'career');pop.scale.setScalar(1);}
J.U.uSh.value=.5;J.U.uSw.value=-9;J.U.uB.value=cleanT;elT=.36;zoomT=1.08;
$('tJob').textContent=`Job ${S.job + 1} · ${JOBS[S.job].n}`;
const rk=rankOf(S.best);$('tRank').textContent=rk?`${rk[2]} ${rk[1]} · best ${fmtT(S.best)}`:'🏅 Unranked — try Speed Wash';
updDaily();applyStyle();$('tShelf').textContent=`${shelfN()}/${JOBS.length}`;
}
function updDaily(){
const l=DL.label();$('tDaily').textContent=l.short;$('tStreak').textContent=DL.streakLabel();$('bDaily').classList.toggle('dn',l.done);$('bDaily').setAttribute('aria-label',`Daily challenge: ${l.long}`);
}
let tutStep=0;
function tutorial(s){
tutStep=s;const h=$('hand');h.classList.remove('hidden','spin');
if(s===1)$('handTxt').textContent='Hold & drag to spray!';
else{h.classList.add('spin');$('handTxt').textContent=matchMedia('(pointer:coarse)').matches?'Two fingers to spin':'Right-drag or ⟲ ⟳ to spin';setTimeout(()=>{if(tutStep===2){h.classList.add('hidden');tutStep=0;S.tut=1;save();}},3800);}
}
const ptrs=new Map();let two=false,pinch0=0,cen0=null,keySpray=false;
const touches=()=>[...ptrs.values()].filter((p)=>p.t!=='mouse');
cv.addEventListener('contextmenu',(e)=>e.preventDefault());
cv.addEventListener('pointerdown',(e)=>{
au();try{cv.setPointerCapture(e.pointerId);}catch(er){}
ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.pointerType,b:e.button});
const ts=touches();
if(ts.length>=2){two=true;firing=false;pinch0=Math.hypot(ts[0].x-ts[1].x,ts[0].y-ts[1].y);cen0={x:(ts[0].x+ts[1].x) / 2,y:(ts[0].y+ts[1].y) / 2};}
aim.x=e.clientX;aim.y=e.clientY;aim.has=true;
});
cv.addEventListener('pointermove',(e)=>{
const p=ptrs.get(e.pointerId);
if(!p){if(e.pointerType==='mouse'){aim.x=e.clientX;aim.y=e.clientY;aim.has=true;}return;}
const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
if(p.t==='mouse'&&p.b!==0){rotT+=dx*.011;elT=clamp(elT+dy*.005,-.03,1.2);}
else if(two){
const ts=touches();if(ts.length<2)return;
const c={x:(ts[0].x+ts[1].x) / 2,y:(ts[0].y+ts[1].y) / 2},d=Math.hypot(ts[0].x-ts[1].x,ts[0].y-ts[1].y);
rotT+=(c.x-cen0.x)*.012;elT=clamp(elT+(c.y-cen0.y)*.006,-.03,1.2);zoomT=clamp(zoomT*pinch0 / Math.max(d,1),.55,1.6);cen0=c;pinch0=d;
}else{aim.x=e.clientX;aim.y=e.clientY;aim.has=true;}
});
const up=(e)=>{ptrs.delete(e.pointerId);if(!touches().length)two=false;if(e.pointerType!=='mouse'&&!ptrs.size)aim.has=false;};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',(e)=>{e.preventDefault();zoomT=clamp(zoomT*Math.exp(e.deltaY*.001),.55,1.6);},{passive:false});
const wantFire=()=>keySpray||(!two&&[...ptrs.values()].some((p)=>p.t!=='mouse'||p.b===0));
addEventListener('keydown',(e)=>{
au();const k=e.key;
if(k==='ArrowLeft')rotT-=.25;else if(k==='ArrowRight')rotT+=.25;else if(k==='ArrowUp')elT=clamp(elT+.12,-.03,1.2);else if(k==='ArrowDown')elT=clamp(elT-.12,-.03,1.2);
else if(k==='+'||k==='=')zoomT=clamp(zoomT*.9,.55,1.6);else if(k==='-')zoomT=clamp(zoomT*1.1,.55,1.6);
else if(k===' '&&state==='playing'){keySpray=true;if(!aim.has){aim.x=innerWidth / 2;aim.y=innerHeight / 2;}e.preventDefault();}
else if((k==='Escape'||k==='p')&&state==='playing')settings(true);
else if(k==='1')setTool('water');else if(k==='2'&&S.up.soap&&J&&J.mode==='career')setTool('soap');
});
addEventListener('keyup',(e)=>{if(e.key===' ')keySpray=false;});
const hold=(id,v)=>{const b=$(id);b.addEventListener('pointerdown',(e)=>{au();rotV=v;b.setPointerCapture(e.pointerId);});['pointerup','pointercancel','pointerleave'].forEach((n)=>b.addEventListener(n,()=>{rotV=0;}));b.onclick=()=>{rotT+=v*.12;};};
hold('rL',-2.2);hold('rR',2.2);
$('zI').onclick=()=>{zoomT=clamp(zoomT*.85,.55,1.6);SFX.click();};$('zO').onclick=()=>{zoomT=clamp(zoomT*1.15,.55,1.6);SFX.click();};
$('tWater').onclick=()=>{setTool('water');SFX.click();};$('tSoap').onclick=()=>{setTool('soap');SFX.pop();};
$('bShop').onclick=()=>{SFX.click();shop();};$('bPause').onclick=()=>{SFX.click();settings(true);};
$('bPlay').onclick=()=>{au();SFX.click();startJob(S.job);};
$('bSpeed').onclick=()=>{au();SFX.click();startJob(SPEED_JOB,'speed');toast('Timer starts at your first spray — go!');};
$('bDaily').onclick=()=>{au();SFX.click();startJob(LB.dailySeed()%JOBS.length,'daily');toast("Today's challenge — same for everyone!");};
$('bJobs').onclick=()=>{SFX.click();jobsPanel();};$('bShelf').onclick=()=>{SFX.click();shelf();};$('bShop1').onclick=()=>{SFX.click();shop();};
$('bLB1').onclick=()=>{SFX.click();LB.openPanel(SLUG,boards());};$('bHow1').onclick=()=>{SFX.click();how();};$('bSet1').onclick=()=>{SFX.click();settings(false);};
$('modal').addEventListener('click',(e)=>{if(e.target.id==='modal'){if(state==='ready')beginJob();else closeModal();}});
const cmpEl=$('cmp');let cmpDrag=false;
const cmpSet=(x)=>{cmpX=clamp(x / innerWidth,0,1);cmpAnim=9;};
cmpEl.addEventListener('pointerdown',(e)=>{cmpDrag=true;cmpEl.setPointerCapture(e.pointerId);cmpSet(e.clientX);});
cmpEl.addEventListener('pointermove',(e)=>{if(cmpDrag)cmpSet(e.clientX);});
cmpEl.addEventListener('pointerup',()=>{cmpDrag=false;});
const _hits=[];
function sprayFrame(dt,x,y){
const R0=.095*(1+.25*(lv('noz')-1))*(turbo()?1.3:1);
const k=1-Math.pow(1-.3*(1+.45*(lv('pow')-1))*(turbo()?1.8:1),dt*60),soap=tool==='soap';
let hit=null,dirty=false;
for(let r=0;r<2;r++){
const a=Math.random()*TAU,j=r?rnd(8,22):0;
toN(x+Math.cos(a)*j,y+Math.sin(a)*j);ray.setFromCamera(ndc,cam);
_hits.length=0;const h=ray.intersectObjects(J.meshes,false,_hits)[0];
if(h){const d=sprayHit(h,r?R0*.8:R0,k,soap);if(!hit){hit=h;dirty=d>80;}}
}
if(hit&&!J.started){J.started=true;J.t=0;MX.ev('first_action');}
hitNow=hit;if(hit)target.copy(hit.point);
return[hit,dirty];
}
function emit(dt,hit){
if(!gun.visible)return;const tip=gun.localToWorld(_w.copy(tipL)).clone(),n=Math.min(14,Math.round((turbo()?9:6)*dt*60*(RM?.5:1)));
const nrm=hit?hit.face.normal.clone().transformDirection(hit.object.matrixWorld):null,dist=tip.distanceTo(target);
for(let i=0;i<n;i++){
const E=target.clone().add(_v.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(.035));
drops.add({k:0,S:tip.clone(),E,n:nrm,hit:!!hit,t:rnd(0,.15),dur:dist / rnd(7,10),off:new V3(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(.012),life:3,s:rnd(.006,.011),pos:tip.clone()});
}
}
let camX=0,last=performance.now(),raf=0,cntT=0,lastPct=0;
function camUpd(dt){
const k=1-Math.exp(-dt*7);rotT+=rotV*dt;
if(state==='title'||(state==='won'&&!cmpDrag))rotT+=dt*.25;
rot+=(rotT-rot)*k;el+=(elT-el)*k;zoom+=(zoomT-zoom)*k;tt.rotation.y=rot;
const vf=cam.fov*Math.PI / 360,hf=Math.atan(Math.tan(vf)*cam.aspect),r=J?J.r:1.2,h=J?J.h:1;
const d=(r+(cam.aspect<1?.05:.25)) / Math.sin(Math.min(vf,hf))*zoom*(state==='title'?1.25:1),ty=.39+h*.48-(state==='won'&&cam.aspect<1.2?h*.28+.3:0)+(state==='title'?(cam.aspect<1?-.1:.1):0);
const wide=cam.aspect>1.2,px=!wide?0:state==='won'?r*1.1:state==='title'?-r*1.5:0;
camX+=(px-camX)*k;cam.position.set(camX,ty+Math.sin(el)*d,Math.cos(el)*d);cam.lookAt(camX,ty,0);
}
function step(dt){
T+=dt;UT.value=T;
camUpd(dt);
if(state==='title'){const w=cam.aspect>1.2;UCMP.value=((w?.73:.5)+Math.sin(T*.7)*(w?.2:.32))*innerWidth*R.getPixelRatio();}
for(const c of clouds){c.position.x+=dt*.25;if(c.position.x>32)c.position.x=-32;}
if(popT<1){popT=Math.min(1,popT+dt*1.6);const t=popT,s=t<1?1+Math.sin(t*Math.PI*2.2)*(1-t)*.35:1;pop.scale.set(ease(t*1.5)*(2-s),ease(t*1.5)*s,ease(t*1.5)*(2-s));}
const playing=state==='playing';
firing=playing&&popT>.6&&wantFire();
let hit=null,dirty=false;
if(J){
if(playing&&J.started)J.t+=dt*1000;
if(firing){[hit,dirty]=sprayFrame(dt,aim.x,aim.y);J.U.uWet.value=Math.min(1,J.U.uWet.value+dt*2);}else{hitNow=null;J.U.uWet.value=Math.max(0,J.U.uWet.value-dt*.15);}
runFades();flushMask();
if((cntT+=dt)>.2&&J.cnt){cntT=0;count();}
J.U.uRI.value.copy(J.root.matrixWorld).invert();
J.U.uHi.value=playing&&J.pct>.88?1:0;
for(const p of J.parts)if(p.flash>0){p.flash=Math.max(0,p.flash-dt*1.5);p.meshes.forEach((m)=>{m.material.userData.u.uFl.value=p.flash;});}
if(playing){
updHud();if(J.mode!=='career')$('hTimer').textContent=fmtT(J.t);
if(J.pct-lastPct>.1){lastPct=J.pct;}
if(tutStep===1&&J.pct>.06)tutorial(2);
}
if(state==='reveal')revealUpd(dt);
if(state==='won'){
if(cmpAnim<9){cmpAnim+=dt;const t=cmpAnim;cmpX=t<1.6?1-ease(t / 1.6):t<2.6?ease((t-1.6))*.5:.5;if(t>2.6)cmpAnim=9;}
UCMP.value=cmpX*innerWidth*R.getPixelRatio();cmpEl.style.setProperty('--x',cmpX*100+'%');
}
}
gunUpd(dt,playing);
if(firing)emit(dt,hit);
hissUpd(firing,!!hit,dirty);
fxUpd(dt);musUpd(dt);
}
function loop(now){
raf=requestAnimationFrame(loop);
const dt=Math.min(.1,(now-last) / 1000);last=now;
if(adPause)return;
step(dt);R.render(scene,cam);
}
function resize(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth / innerHeight;cam.updateProjectionMatrix();}
document.addEventListener('visibilitychange',()=>{
if(document.hidden){cancelAnimationFrame(raf);raf=0;if(AC)AC.suspend();}
else if(!raf){last=performance.now();raf=requestAnimationFrame(loop);if(AC&&!adPause)AC.resume();}
});
function debugCleanAll(){if(!J)return;X.globalCompositeOperation='multiply';X.fillStyle='rgb(0,0,255)';X.fillRect(0,0,AW,AW);X.globalCompositeOperation='source-over';mark(0,0,AW,AW);count();}
window.__game={
get state(){return state;},get mode(){return J?J.mode:null;},jobCount:JOBS.length,daily:DL,
start(){au();startJob(S.job,'career',true);popT=1;pop.scale.setScalar(1);return state;},
loadJob(i){startJob(clamp(i|0,0,JOBS.length-1),'career',true);popT=1;pop.scale.setScalar(1);return J.def.n;},
startSpeed(){startJob(SPEED_JOB,'speed');popT=1;pop.scale.setScalar(1);},startDaily(){startJob(LB.dailySeed()%JOBS.length,'daily');popT=1;pop.scale.setScalar(1);},
sprayAt(u,v,r=.03){if(!J)return 0;if(!J.started)J.started=true;brushAt(u*AW,v*AW,r*AW,r*AW,1,tool==='soap');count();return this.cleanPercent();},
sprayScreen(x,y,frames=1){if(!J)return false;scene.updateMatrixWorld();let h=null;for(let i=0;i<frames;i++){const r=sprayFrame(1 / 60,x,y);h=h||r[0];if(J.started)J.t+=1000 / 60;}runFades();flushMask();count();return!!h;},
aim(x,y,on=true){if(x===undefined){keySpray=false;return;}aim.x=x;aim.y=y;aim.has=true;keySpray=on;},
cleanPercent(){if(J)count();return J?Math.round(J.pct*1000) / 10:0;},
parts(){return J?J.parts.map((p)=>[p.n,p.tot?Math.round(p.c / p.tot*100):100,p.done]):[];},
debugCleanAll,debugWin(){if(state!=='playing'&&J)state='playing';debugCleanAll();finishJob();revealT=2.9;},
setTool,rotate(a){rotT+=a;},tilt(e){elT=clamp(e,-.03,1.2);},compare(x){cmpX=clamp(x,0,1);cmpAnim=9;},
get coins(){return S.coins;},shelfInfo(){return{done:shelfN(),stars:S.stars.slice(),sty:{...S.sty},gift:S.gift.slice(),styles:styles().filter((x)=>x.ok).map((x)=>x.name),noz:gun&&'#'+gun.children[0].material.color.getHexString(),water:drops&&'#'+drops.m.material.color.getHexString()};},addCoins(n){S.coins+=n;save();updHud();},
};
if(R){
Ads.init({onPause:()=>{adPause=true;},onResume:()=>{adPause=false;last=performance.now();},onMute:()=>{if(MG)MG.gain.value=0;},onUnmute:()=>{if(MG)MG.gain.value=1;}});
MX.start();
$('lbar').style.width='30%';
resize();addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,200));
buildWorld();buildFx();buildGun();
R.initTexture(maskT);
setTimeout(()=>{
$('lbar').style.width='75%';
toTitle();step(.016);R.render(scene,cam);R.initTexture(maskT);
{const g=grantStreak();if(g)setTimeout(()=>toast('🔥 Streak reward: '+g+' Pick it on the Shelf.'),1500);}
$('lbar').style.width='100%';
setTimeout(()=>{$('load').classList.add('hidden');raf=requestAnimationFrame(loop);setInterval(()=>{if(state==='title')updDaily();},30000);},350);
},60);
}
