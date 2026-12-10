// Procedural models for Snow Globe Village (all geometry built in code).
import*as V from'three';
import{RoundedBoxGeometry as RBG}from'three/addons/geometries/RoundedBoxGeometry.js';
import{mergeGeometries}from'three/addons/utils/BufferGeometryUtils.js';
const{PI,abs,atan2,cos,hypot,max,sin}=Math;
const cache={};
export const mat=(c,o={})=>{const k=c+JSON.stringify(o);return cache[k]||(cache[k]=new V.MeshStandardMaterial({color:c,roughness:.8,...o}));};
export const SNOW=mat('#f6f9ff',{roughness:.95});
export const GLOWS=[],HALOS=[];
const glow=(c,e,day,night)=>{const g=new V.MeshStandardMaterial({color:c,emissive:e,roughness:.45});g.userData={day,night};g.emissiveIntensity=day;GLOWS.push(g);return g;};
const WIN=glow('#ffe2a6','#ffa94a',.3,4);
const GOLD=glow('#ffd65e','#ffb300',.6,2);
const LANT=['#ff6b5e','#ffc23d','#52d6c8'].map((c)=>glow(c,c,.3,2.2));
const ICE=mat('#d3ecff',{roughness:.12,metalness:.15});
const WOOD=mat('#a8714a'),DARK=mat('#3a2a22'),WHITE=mat('#ffffff'),COAL=mat('#2b2b33');
let haloTex;
export function haloTexture(){
if(haloTex)return haloTex;
const c=document.createElement('canvas');c.width=c.height=64;
const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');
x.fillStyle=g;x.fillRect(0,0,64,64);
haloTex=new V.CanvasTexture(c);haloTex.colorSpace=V.SRGBColorSpace;return haloTex;
}
const hmats={};
function halo(par,color,s,x,y,z){
let m=hmats[color];
if(!m){m=hmats[color]=new V.SpriteMaterial({map:haloTexture(),color,blending:V.AdditiveBlending,depthWrite:false,transparent:true,opacity:.12});m.userData={day:.12,night:.85};HALOS.push(m);}
const sp=new V.Sprite(m);sp.scale.setScalar(s);sp.position.set(x,y,z);sp.raycast=()=>{};par.add(sp);return sp;
}
const P=(geo,mt,x=0,y=0,z=0,par,rx=0,ry=0,rz=0)=>{const o=new V.Mesh(geo,mt);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;par&&par.add(o);return o;};
const B=(w,h,d,r=.06)=>new RBG(w,h,d,2,r);
const C=(rt,rb,h,s=16)=>new V.CylinderGeometry(rt,rb,h,s);
const S=(r,w=14,h=10)=>new V.SphereGeometry(r,w,h);
const K=(r,h,s=16)=>new V.ConeGeometry(r,h,s);
const T=(r,t,rs=8,ts=28)=>new V.TorusGeometry(r,t,rs,ts);
const G=(par,x=0,y=0,z=0,ry=0)=>{const g=new V.Group();g.position.set(x,y,z);g.rotation.y=ry;par.add(g);return g;};
const dyn=(o)=>{o.userData.dyn=1;return o;};
export function bake(root){
root.updateMatrixWorld(true);
const inv=root.matrixWorld.clone().invert(),by=new Map(),dyns=[],m4=new V.Matrix4();
(function walk(o){
for(const c of[...o.children]){
if(c.userData.dyn){if(!c.isMesh)dyns.push(c);continue;}
if(c.isMesh&&!c.isInstancedMesh){
let g=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone();
for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
g.applyMatrix4(m4.multiplyMatrices(inv,c.matrixWorld));
const l=by.get(c.material)||[];l.push(g);by.set(c.material,l);c.parent.remove(c);
}
walk(c);
}
})(root);
for(const[m,l]of by){const mm=new V.Mesh(mergeGeometries(l),m);mm.castShadow=m!==ICE;mm.receiveShadow=true;root.add(mm);l.forEach((g)=>g.dispose());}
dyns.forEach(bake);
}
function win(par,x,y,z,ry=0,w=.36,h=.42){
const g=G(par,x,y,z,ry);
P(B(w+.1,h+.1,.05,.02),WHITE,0,0,-.01,g);
P(B(w,h,.07,.02),WIN,0,0,0,g);
P(B(.04,h,.09,.01),WHITE,0,0,0,g);P(B(w,.04,.09,.01),WHITE,0,0,0,g);
P(B(w+.16,.06,.14,.02),SNOW,0,-h/2-.06,.04,g);
}
function house(g,w,h,d,wall,roof,rh,chim=1){
P(B(w+.14,.16,d+.14,.04),mat('#9aa3b5'),0,.08,0,g);
P(B(w,h,d,.05),mat(wall),0,h/2+.1,0,g);
const s=new V.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,rh);s.closePath();
const eg=new V.ExtrudeGeometry(s,{depth:d-.04,bevelEnabled:false});eg.translate(0,h+.1,-(d-.04)/2);
P(eg,mat(wall),0,0,0,g);
const a=atan2(rh,w/2),L=hypot(w/2,rh)+.28;
for(const sx of[-1,1]){
const p=G(g,sx*w/4-sx*.02,h+.1+rh/2+.06);p.rotation.z=-sx*a;
P(B(L,.14,d+.36,.05),mat(roof),0,0,0,p);
P(B(L*.97,.13,d+.3,.06),SNOW,0,.1,0,p);
}
if(chim){P(B(.3,.8,.3,.03),mat('#b5654a'),w*.28,h+rh*.6+.3,-d*.2,g);P(B(.38,.12,.38,.05),SNOW,w*.28,h+rh*.6+.74,-d*.2,g);}
return h+.1;
}
const PUFF=mat('#eef2f8',{roughness:1,emissive:'#7d8699'});
function smoke(g,o){
const ps=[0,1,2].map(()=>{const m=dyn(P(S(.2,8,6),PUFF,0,0,0,g));m.castShadow=false;return m;});
return(t)=>ps.forEach((p,i)=>{const f=(t*.3+i/3)%1;p.position.set(o.x+f*.5,o.y+f*1.5,o.z);p.scale.setScalar(.15+sin(f*PI)*.85);});
}
function door(g,x,z,col='#6b3f2a'){
P(B(.46,.76,.08,.04),mat(col),x,.5,z,g);
P(S(.035),GOLD,x+.14,.5,z+.05,g);
P(T(.13,.045,6,16),mat('#2f7d4f'),x,.74,z+.06,g);
P(S(.045),mat('#e03b4b'),x,.62,z+.1,g);
}
function cottage(wall,roof){
return(g)=>{
const w=1.7,d=1.4,h=house(g,w,1.15,d,wall,roof,.8);
door(g,0,d/2+.02);
win(g,-.55,.78,d/2+.02);win(g,.55,.78,d/2+.02);
win(g,w/2+.02,.78,0,PI/2);win(g,-w/2-.02,.78,0,-PI/2);
win(g,0,h+.38,d/2-.01,0,.26,.26);
return smoke(g,new V.Vector3(w*.28,h+1.35,-d*.2));
};
}
let stripe;
function bakery(g){
if(!stripe){const c=document.createElement('canvas');c.width=64;c.height=4;const x=c.getContext('2d');for(let i=0;i<8;i++){x.fillStyle=i%2?'#fff6ee':'#e8506b';x.fillRect(i*8,0,8,4);}stripe=new V.CanvasTexture(c);stripe.colorSpace=V.SRGBColorSpace;}
const w=2.3,d=1.6,h=house(g,w,1.45,d,'#f7c4d2','#8f5a46',.95);
P(B(1.05,.62,.07,.03),WIN,-.42,.72,d/2+.02,g);
P(B(1.2,.07,.08),WHITE,-.42,1.06,d/2+.03,g);
P(B(1.3,.05,.55,.02),new V.MeshStandardMaterial({map:stripe,roughness:.8}),-.42,1.22,d/2+.25,g,.35);
door(g,.66,d/2+.02,'#8f5a46');
win(g,w/2+.02,.85,0,PI/2);win(g,-w/2-.02,.85,0,-PI/2);
const sg=G(g,0,h+.38,d/2+.03);
P(C(.34,.34,.06,24),mat('#fff3e2'),0,0,0,sg,PI/2);
P(T(.17,.08,10,24),mat('#c98a4b'),0,0,.05,sg);
P(T(.17,.06,10,24),mat('#ff8fb1'),0,0,.09,sg);
const cg=G(g,-w*.28,h+.62,-.1);
P(C(.24,.17,.3,14),mat('#ff8fb1'),0,0,0,cg);P(S(.27),mat('#fff3e6'),0,.2,0,cg);P(S(.08),mat('#e03b4b'),0,.47,0,cg);
return smoke(g,new V.Vector3(w*.28,h+1.5,-d*.2));
}
function person(par,col){
const g=dyn(G(par));
P(new V.CapsuleGeometry(.12,.28,4,8),mat(col),0,.32,0,g);
P(S(.11),mat('#ffd9b8'),0,.64,0,g);
P(K(.1,.2,10),mat(col),0,.8,0,g);P(S(.045),WHITE,0,.9,0,g);
P(T(.1,.035,6,14),mat('#fff3d6'),0,.52,0,g,PI/2);
P(B(.08,.06,.22),DARK,0,.05,0,g);
return g;
}
function rink(g){
P(C(1.62,1.7,.12,40),SNOW,0,.06,0,g);
P(C(1.4,1.4,.06,40),ICE,0,.13,0,g);
P(T(1.45,.07,8,48),mat('#e8506b'),0,.18,0,g,PI/2);
for(let i=0;i<10;i++){const a=i/10*6.283;P(C(.05,.05,.4,8),WHITE,cos(a)*1.45,.3,sin(a)*1.45,g);P(S(.07),i%2?GOLD:LANT[0],cos(a)*1.45,.52,sin(a)*1.45,g);}
const ring=dyn(G(g,0,.15)),sk=['#5aa9e6','#ff7aa2','#8bd17c'].map((c,i)=>{const p=person(ring,c);return p;});
return(t)=>{ring.rotation.y=-t*.5;sk.forEach((p,i)=>{const a=i*2.09+sin(t*.7+i)*.3,r=.55+i*.22+sin(t+i*2)*.1;p.position.set(cos(a)*r,0,sin(a)*r);p.rotation.y=-a;p.rotation.x=sin(t*2.2+i)*.12;});};
}
function starShape(r1,r2){const s=new V.Shape();for(let i=0;i<10;i++){const r=i%2?r2:r1,a=i/10*6.283+PI/2;i?s.lineTo(cos(a)*r,sin(a)*r):s.moveTo(cos(a)*r,sin(a)*r);}return s;}
function xtree(g){
P(C(.18,.24,.6),mat('#6b4630'),0,.3,0,g);
const green=mat('#2f7a4c'),tiers=[[1.3,1.3,.95],[1.04,1.15,1.6],[.76,1,2.2],[.46,.8,2.75]];
tiers.forEach(([r,h,y])=>{P(K(r,h,18),green,0,y,0,g);P(T(r*.82,.08,6,24),SNOW,0,y-h/2+.1,0,g,PI/2);});
const cols=[mat('#e8506b',{roughness:.3}),GOLD,mat('#5aa9e6',{roughness:.3})];
for(let i=0;i<16;i++){const y=.6+(i/16)*2.3,r=1.2*(1-(y-.4)/2.95)+.06,a=i*2.4;P(S(.085,10,8),cols[i%3],cos(a)*r,y,sin(a)*r,g);}
const st=new V.ExtrudeGeometry(starShape(.34,.15),{depth:.08,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1});
P(st,GOLD,0,3.4,-.04,g);
halo(g,'#ffd27a',2.4,0,3.4,.1);
[[.55,.4,'#e8506b'],[-.5,.3,'#5aa9e6'],[.1,.62,'#ffc23d']].forEach(([x,z,c],i)=>{P(B(.36,.3,.36),mat(c),x,.15,z,g);P(B(.38,.06,.1,.02),WHITE,x,.2,z,g);});
const n=40,im=new V.InstancedMesh(S(.055,6,5),new V.MeshBasicMaterial(),n),base=[],m=new V.Matrix4(),pal=['#ff5252','#ffd54a','#69c9ff','#8cff8a','#ff8ad8'].map((c)=>new V.Color(c));
for(let i=0;i<n;i++){const u=i/n,y=.5+u*2.55,r=1.25*(1-(y-.38)/2.95)+.07,a=u*6.283*5;m.setPosition(cos(a)*r,y,sin(a)*r);im.setMatrixAt(i,m);base.push(pal[i%5]);im.setColorAt(i,pal[i%5]);}
dyn(im);g.add(im);
const c=new V.Color();
return(t,ni)=>{for(let i=0;i<n;i++){const k=.35+.65*max(0,sin(t*2.2+i*1.9));im.setColorAt(i,c.copy(base[i]).multiplyScalar(k*(1+ni*2.2)));}im.instanceColor.needsUpdate=true;};
}
function snowman(g){
P(S(.58,18,14),SNOW,0,.5,0,g);P(S(.43,18,14),SNOW,0,1.2,0,g);P(S(.31,18,14),SNOW,0,1.74,0,g);
[-.11,.11].forEach((x)=>P(S(.04,8,6),COAL,x,1.82,.27,g));
P(K(.06,.34,10),mat('#ff8a2a'),0,1.74,.44,g,PI/2);
[1.05,1.25,1.45].forEach((y,i)=>P(S(.045,8,6),COAL,0,y-.1,.42-i*.03,g));
P(T(.28,.08,8,20),mat('#e8506b'),0,1.5,0,g,PI/2);
P(B(.14,.4,.06,.03),mat('#e8506b'),.16,1.32,.26,g,0,0,.2);
P(C(.36,.36,.05,20),COAL,0,2.0,0,g);P(C(.22,.24,.38,20),COAL,0,2.2,0,g);P(C(.245,.245,.08,20),mat('#e8506b'),0,2.08,0,g);
[-1,1].forEach((s)=>P(C(.025,.035,.75,6),mat('#6b4630'),s*.62,1.35,0,g,0,0,s*1.05));
}
function lamp(g){
const iron=mat('#2f3b48',{roughness:.5});
P(C(.2,.26,.24,12),iron,0,.12,0,g);P(C(.05,.07,2.3,10),iron,0,1.3,0,g);
P(B(.3,.4,.3,.04),glow('#fff0c8','#ffb347',.5,3),0,2.62,0,g);
P(K(.3,.26,4),iron,0,2.95,0,g,0,PI/4);P(S(.06),GOLD,0,3.1,0,g);
P(C(.2,.16,.06,4),iron,0,2.4,0,g,0,PI/4);
halo(g,'#ffc26b',2.2,0,2.62,0);
}
function gifts(g){
[[.75,.6,.75,'#e8506b',-.25,.3,.1],[.6,.5,.6,'#4fb0c6',.45,.25,-.3],[.55,.75,.55,'#ffc23d',.1,.37,-.55],[.45,.4,.45,'#7bc96f',.5,.2,.5]].forEach(([w,h,d,c,x,y,z],i)=>{
const r=mat(i%2?'#ffffff':'#ffd65e'),gg=G(g,x,y,z,i*.5);
P(B(w,h,d,.04),mat(c),0,0,0,gg);P(B(w+.02,h+.02,.1,.02),r,0,0,0,gg);P(B(.1,h+.02,d+.02,.02),r,0,0,0,gg);
P(T(.1,.035,6,12),r,-.08,h/2+.06,0,gg,0,0,.6);P(T(.1,.035,6,12),r,.08,h/2+.06,0,gg,0,0,-.6);
});
}
function critter(g){
const fur=mat('#c4935f'),cream=mat('#f6ead6'),hoof=mat('#5a3d2a'),ant=mat('#f1dfba');
P(new V.CapsuleGeometry(.3,.62,4,12),fur,0,.95,0,g,0,0,PI/2);
P(S(.27),cream,0,.86,0,g).scale.set(1.3,.8,.9);
[[-.32,.17],[-.32,-.17],[.3,.17],[.3,-.17]].forEach(([x,z])=>{P(C(.06,.05,.62,8),fur,x,.45,z,g);P(C(.065,.07,.1,8),hoof,x,.1,z,g);});
P(S(.12),cream,-.62,1.08,0,g);
const hd=dyn(G(g,.42,1.1,0));
P(C(.11,.15,.55,10),fur,.08,.22,0,hd,0,0,-.35);
P(S(.25),fur,.2,.55,0,hd);P(S(.15),cream,.42,.48,0,hd).scale.set(1.2,.8,.9);
P(S(.06),mat('#3b2a20',{roughness:.3}),.58,.52,0,hd);
[-.1,.1].forEach((z)=>{P(S(.04,8,6),COAL,.34,.64,z*1.3,hd);P(K(.07,.22,8),fur,.1,.78,z*2,hd,z*4,0,-.5);});
[-1,1].forEach((s)=>{const a=G(hd,.2,.75,s*.12);a.rotation.x=s*-.35;P(C(.025,.035,.55,6),ant,0,.25,0,a);P(C(.02,.025,.25,6),ant,.1,.32,0,a,0,0,-.9);P(C(.02,.025,.22,6),ant,-.08,.42,0,a,0,0,.9);});
P(T(.17,.07,8,18),mat('#3fb9a8'),.1,.22,0,hd,PI/2,0,-.35);P(S(.07),GOLD,.26,.12,0,hd);
return(t)=>{hd.rotation.z=sin(t*1.1)*.12-max(0,sin(t*.35))*.5;g.position.y=abs(sin(t*1.6))*.04;};
}
export const TRACK_R=8.45;
function car(par,engine,col){
const g=dyn(G(par)),blk=mat('#262a33');
P(B(1.25,.14,.52,.04),blk,0,.3,0,g);
[-.38,.38].forEach((x)=>[-.27,.27].forEach((z)=>P(C(.15,.15,.07,14),blk,x,.2,z,g,PI/2)));
if(engine){
P(C(.27,.27,.85,18),mat('#d64545'),.12,.62,0,g,0,0,PI/2);
P(T(.27,.03,6,18),GOLD,.3,.62,0,g,0,PI/2);P(T(.27,.03,6,18),GOLD,-.1,.62,0,g,0,PI/2);
P(B(.5,.7,.56,.05),mat('#2e6b4f'),-.42,.72,0,g);P(B(.66,.08,.7,.04),mat('#d64545'),-.42,1.1,0,g);
P(B(.06,.2,.3,.02),WIN,-.68,.85,0,g);
P(C(.13,.08,.36,12),blk,.4,1.02,0,g);P(S(.07),WIN,.6,.62,0,g);
}else{
P(B(1.1,.4,.5,.05),mat(col),0,.56,0,g);
P(B(.3,.28,.3,.03),mat('#ffc23d'),-.25,.9,0,g);P(B(.28,.24,.28,.03),mat('#e8506b'),.2,.88,.05,g);
}
return g;
}
function train(g){
const rail=mat('#8b93a6',{metalness:.4,roughness:.4});
P(T(TRACK_R-.2,.045,5,140),rail,0,.12,0,g,PI/2);P(T(TRACK_R+.2,.045,5,140),rail,0,.12,0,g,PI/2);
for(let i=0;i<90;i++){const a=i/90*6.283;P(B(.14,.06,.62,.02),WOOD,cos(a)*TRACK_R,.05,sin(a)*TRACK_R,g,0,-a);}
const cars=[car(g,1),car(g,0,'#5aa9e6'),car(g,0,'#ffc23d')],sp=new V.Vector3(),pf=smoke(g,sp);
return(t,ni)=>{
const a0=t*.14;
cars.forEach((c,i)=>{const a=a0-i*.17;c.position.set(cos(a)*TRACK_R,0,sin(a)*TRACK_R);c.rotation.y=-a-PI/2;c.position.y=abs(sin(t*9+i))*.015;});
const a=a0+.05;sp.set(cos(a)*TRACK_R,1.1,sin(a)*TRACK_R);pf(t*1.6);
};
}
function lantern(g){
P(C(.07,.09,2.3,10),WOOD,0,1.15,0,g);P(B(1.5,.1,.1,.03),WOOD,0,2.2,0,g);
P(S(.3,12,8),SNOW,0,0,0,g).scale.set(1,.4,1);
const sw=dyn(G(g,0,2.15));
[-.6,0,.6].forEach((x,i)=>{
P(C(.01,.01,.3,4),DARK,x,-.15,0,sw);
P(S(.19,14,10),LANT[i],x,-.45,0,sw).scale.set(1,1.2,1);
P(C(.09,.11,.06,10),GOLD,x,-.22,0,sw);P(C(.11,.09,.06,10),GOLD,x,-.68,0,sw);
halo(sw,['#ff8a70','#ffcf6b','#7fffe9'][i],1.3,x,-.45,0);
});
return(t)=>{sw.rotation.x=sin(t*1.3)*.07;};
}
function fir(par,x,z,s){
const g=G(par,x,0,z),green=mat('#3a8a5c');
g.scale.setScalar(s);
P(C(.1,.13,.35,8),mat('#6b4630'),0,.17,0,g);
[[.8,1,.75],[.62,.85,1.25],[.42,.7,1.7]].forEach(([r,h,y])=>{P(K(r,h,12),green,0,y,0,g);P(K(r*.55,h*.42,12),SNOW,0,y+h*.29,0,g);});
}
function firs(g){fir(g,-.45,-.25,1.15);fir(g,.55,-.1,.85);fir(g,.05,.55,.7);P(S(.3,10,8),SNOW,-.5,0,.5,g).scale.set(1.4,.5,1);}
function pond(g){
P(C(1.35,1.35,.05,40),ICE,0,.04,0,g).scale.z=.75;
for(let i=0;i<16;i++){const a=i/16*6.283;P(S(.16+(i%3)*.04,8,6),i%2?SNOW:mat('#a6b0c2'),cos(a)*1.4,.05,sin(a)*1.05,g).scale.y=.6;}
const pts=[],n=9;
for(let i=0;i<n;i++){const u=i/(n-1),x=-1.6+u*3.2,y=.12+sin(u*PI)*.55;pts.push(new V.Vector3(x,y,0));const sl=cos(u*PI)*.55*PI/3.2;P(B(.36,.07,.78,.02),WOOD,x,y,0,g,0,0,sl);}
[-.36,.36].forEach((z)=>{const rc=new V.CatmullRomCurve3(pts.map((p)=>new V.Vector3(p.x,p.y+.35,z)));P(new V.TubeGeometry(rc,24,.035,5),mat('#7a4b2f'),0,0,0,g);[0,4,8].forEach((i)=>P(C(.04,.04,.38,6),mat('#7a4b2f'),pts[i].x,pts[i].y+.18,z,g));});
}
function fwtower(g){
const red=mat('#d9534f'),cream=mat('#fff3e2');
[[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]].forEach(([x,z])=>P(C(.07,.09,2.7,8),WOOD,x,1.35,z,g));
[.8,1.8].forEach((y)=>[0,1,2,3].forEach((i)=>{const a=i*PI/2;P(B(1,.07,.07,.02),cream,sin(a)*.45,y,cos(a)*.45,g,0,a);}));
P(C(.82,.82,.14,8),WOOD,0,2.72,0,g);
for(let i=0;i<8;i++){const a=i/8*6.283;P(S(.07,8,6),LANT[i%3],cos(a)*.82,2.72,sin(a)*.82,g);P(C(.035,.035,.45,6),cream,cos(a)*.72,2.98,sin(a)*.72,g);}
P(K(.95,.85,8),red,0,3.6,0,g);P(K(.55,.5,8),cream,0,3.78,0,g);P(S(.1),GOLD,0,4.1,0,g);
P(C(.02,.02,.6,4),DARK,0,4.35,0,g);P(B(.4,.24,.03,.02),mat('#ffc23d'),.2,4.5,0,g);
[[-.8,.5,.4],[.85,.45,-.4],[0,.9,0]].forEach(([x,z,r])=>{P(C(.09,.09,.55,10),red,x,.3,z,g,r*.5,0,-x*.3);P(C(.1,.1,.06,10),GOLD,x,.02,z,g);});
}
export const TYPES={
'cottage-red':{n:'Red Cottage',c:25,l:1,p:6,f:cottage('#ef8a7e','#8c3b3b')},
fir:{n:'Fir Grove',c:10,l:1,p:1,f:firs},
snowman:{n:'Snowman',c:15,l:1,p:2,f:snowman},
lamp:{n:'Lamp Post',c:20,l:2,p:2,f:lamp},
tree:{n:'Holiday Tree',c:60,l:2,p:8,f:xtree},
'cottage-blue':{n:'Blue Cottage',c:40,l:2,p:8,f:cottage('#8bbbe6','#3d5a8a')},
gifts:{n:'Gift Pile',c:30,l:3,p:4,f:gifts},
bakery:{n:'Bakery',c:120,l:3,p:18,f:bakery,big:1},
critter:{n:'Snowfawn',c:80,l:4,p:8,f:critter},
'cottage-green':{n:'Mint Cottage',c:70,l:4,p:11,f:cottage('#9fd6b0','#3f6e57')},
lantern:{n:'Lanterns',c:45,l:4,p:5,f:lantern},
rink:{n:'Ice Rink',c:200,l:5,p:25,f:rink,big:1},
pond:{n:'Pond Bridge',c:160,l:5,p:16,f:pond,big:1},
'cottage-plum':{n:'Plum Cottage',c:120,l:6,p:15,f:cottage('#c3aee6','#5e4b8b')},
train:{n:'Toy Train',c:350,l:6,p:35,f:train,rim:1},
fireworks:{n:'Firework Tower',c:500,l:7,p:40,f:fwtower,big:1},
};
// v2: Advent collection — one small decoration per door (doors 6/12/18/24 are golden and animated). Parametric parts only.
const RED=mat('#d9474f'),GRN=mat('#3a8a5c'),BRN=mat('#8a5a3c'),GING=mat('#c98a4b');
const fig=(g,x,z,c,s=1)=>{const f=G(g,x,0,z);f.scale.setScalar(s);P(C(.16,.22,.5,12),mat(c),0,.25,0,f);P(S(.14,12,10),mat('#ffe0c4'),0,.62,0,f);P(C(.15,.15,.08,12),mat(c),0,.75,0,f);P(B(.16,.12,.03,.01),WHITE,0,.38,.16,f);return f;};
const star5=(r)=>{const sh=new V.Shape();for(let i=0;i<10;i++){const a=i/10*PI*2+PI/2,q=i%2?r*.45:r;sh[i?'lineTo':'moveTo'](cos(a)*q,sin(a)*q);}return new V.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:false});};
export const ADVENT=[
['Candy Cane',(g)=>{for(let i=0;i<6;i++)P(C(.07,.07,.16,10),i%2?WHITE:RED,0,.08+i*.16,0,g);const h=new V.TorusGeometry(.18,.07,8,16,PI);P(h,RED,-.18,1.0,0,g);}],
['Gift Box',(g)=>{P(B(.6,.5,.6,.05),mat('#5aa9e6'),0,.25,0,g);P(B(.62,.52,.12,.02),GOLD,0,.25,0,g);P(B(.12,.52,.62,.02),GOLD,0,.25,0,g);P(T(.1,.035,6,12),GOLD,-.08,.56,0,g,0,.5);P(T(.1,.035,6,12),GOLD,.08,.56,0,g,0,-.5);}],
['Snowball Pile',(g)=>{[[-.2,0,.2],[.2,0,.2],[0,0,-.15],[0,.28,.08]].forEach(([x,y,z])=>P(S(.2,12,9),SNOW,x,y+.18,z,g));}],
['Letters-to-Santa Box',(g)=>{P(C(.04,.05,.8,8),WOOD,0,.4,0,g);P(B(.42,.3,.3,.08),RED,0,.92,0,g);P(B(.3,.03,.02,.01),GOLD,0,.98,.16,g);P(B(.46,.06,.34,.03),SNOW,0,1.1,0,g);}],
['Little Penguin',(g)=>{P(S(.3,14,10),COAL,0,.38,0,g).scale.set(1,1.3,.9);P(S(.22,12,9),WHITE,0,.34,.1,g).scale.set(1,1.3,.8);P(S(.18,12,9),COAL,0,.86,0,g);[-.07,.07].forEach((x)=>P(S(.03,6,5),WHITE,x,.9,.15,g));P(K(.05,.14,8),mat('#ffa23a'),0,.84,.22,g,PI/2);[-.1,.1].forEach((x)=>P(B(.12,.04,.18,.02),mat('#ffa23a'),x,.02,.06,g));}],
['Twinkling Star',(g)=>{P(C(.05,.06,1.3,8),GOLD,0,.65,0,g);P(S(.22,10,8),SNOW,0,.05,0,g).scale.y=.4;const sp=dyn(G(g,0,1.5));P(star5(.32),GOLD,0,0,-.04,sp);halo(sp,'#ffe27a',1.6,0,0,0);return(t)=>{sp.rotation.y=t*1.6;sp.position.y=1.5+sin(t*2)*.06;};},1],
['Wooden Sled',(g)=>{P(B(.9,.08,.42,.03),WOOD,0,.3,0,g);[-.2,.2].forEach((z)=>{P(B(1,.05,.05,.02),RED,0,.12,z,g);P(B(.05,.2,.05,.01),RED,-.3,.2,z,g);P(B(.05,.2,.05,.01),RED,.3,.2,z,g);P(T(.1,.025,6,12,PI/2),RED,.5,.22,z,g,0,0,-PI/2);});}],
['Gingerbread Pal',(g)=>{P(S(.25,12,9),GING,0,.72,0,g).scale.z=.4;P(B(.42,.46,.14,.07),GING,0,.36,0,g);[-1,1].forEach((s)=>{P(C(.07,.07,.3,8),GING,s*.28,.5,0,g,0,0,s*1.1);P(C(.07,.07,.3,8),GING,s*.12,.1,0,g,0,0,s*.3);});[.46,.3].forEach((y)=>P(S(.035,6,5),RED,0,y,.08,g));[-.08,.08].forEach((x)=>P(S(.03,6,5),WHITE,x,.76,.1,g));}],
['Holly Wreath',(g)=>{P(C(.04,.04,.9,8),WOOD,0,.45,0,g);P(T(.3,.1,8,20),GRN,0,1.05,0,g);for(let i=0;i<6;i++){const a=i/6*PI*2;P(S(.05,6,5),RED,cos(a)*.3,1.05+sin(a)*.3,.09,g);}P(B(.2,.12,.06,.03),RED,0,.76,.1,g);}],
['Park Bench',(g)=>{P(B(1,.06,.34,.02),WOOD,0,.42,0,g);P(B(1,.26,.05,.02),WOOD,0,.62,-.16,g,-.2);[-.42,.42].forEach((x)=>P(B(.06,.42,.3,.02),DARK,x,.21,0,g));P(B(.9,.06,.3,.03),SNOW,0,.48,0,g);}],
['Ice Lantern',(g)=>{P(C(.2,.24,.56,8),ICE,0,.28,0,g);P(S(.11,10,8),LANT[1],0,.3,0,g);halo(g,'#ffcf6b',1.1,0,.32,0);P(C(.26,.26,.05,8),SNOW,0,.58,0,g);}],
['Merry Carousel',(g)=>{P(C(.6,.62,.12,18),mat('#ffe9c7'),0,.06,0,g);P(C(.05,.05,1.1,8),GOLD,0,.6,0,g);const r=dyn(G(g,0,0));P(K(.68,.4,12),RED,0,1.3,0,r);P(S(.08,8,6),GOLD,0,1.55,0,r);for(let i=0;i<4;i++){const a=i/4*PI*2,x=cos(a)*.45,z=sin(a)*.45;P(C(.02,.02,.95,6),GOLD,x,.62,z,r);P(S(.12,10,8),[WHITE,mat('#ff9cc2'),mat('#9fd6ff'),mat('#ffd65e')][i],x,.45,z,r).scale.set(1.4,1,.8);}halo(r,'#ffd88a',2.2,0,1.1,0);return(t)=>{r.rotation.y=t*.9;};},1],
['Reindeer',(g)=>{const b=mat('#a0714f');P(B(.6,.3,.26,.12),b,0,.55,0,g);[[-.22,-.08],[-.22,.08],[.22,-.08],[.22,.08]].forEach(([x,z])=>P(C(.04,.04,.4,6),b,x,.2,z,g));P(C(.06,.08,.32,8),b,.3,.8,0,g,0,0,-.5);P(B(.26,.18,.18,.07),b,.42,.96,0,g);P(S(.05,8,6),RED,.56,.96,0,g);[-.07,.07].forEach((z)=>{P(C(.015,.015,.26,5),BRN,.36,1.18,z,g,z*4,0,.2);P(C(.015,.015,.14,5),BRN,.3,1.24,z*1.6,g,z*8,0,-.8);});}],
['Silver Bell',(g)=>{P(C(.04,.04,.9,6),WOOD,-.3,.45,0,g);P(B(.7,.05,.05,.02),WOOD,0,.9,0,g);P(new V.LatheGeometry([[0,.32],[.08,.3],[.16,.18],[.2,.02],[.26,0]].map(([x,y])=>new V.Vector2(x,y)),14),mat('#cfd8e6',{metalness:.6,roughness:.3}),.15,.5,0,g);P(S(.05,8,6),GOLD,.15,.48,0,g);P(B(.12,.08,.06,.03),RED,.15,.86,0,g);}],
['Cozy Stocking',(g)=>{P(C(.035,.035,.8,6),WOOD,0,.4,0,g);P(B(.24,.42,.1,.05),RED,0,.7,.07,g);P(B(.3,.14,.1,.05),RED,.06,.5,.07,g);P(B(.28,.1,.12,.04),WHITE,0,.92,.07,g);}],
['Nutcracker',(g)=>{P(C(.13,.15,.34,12),mat('#2e6b4f'),0,.17,0,g);P(C(.15,.15,.38,12),RED,0,.53,0,g);P(B(.32,.05,.32,.02),GOLD,0,.5,0,g);P(S(.13,12,9),mat('#ffe0c4'),0,.84,0,g);P(C(.14,.14,.3,12),COAL,0,1.08,0,g);P(B(.12,.06,.08,.02),WHITE,0,.78,.12,g);}],
['Ornament Fir',(g)=>{P(C(.05,.06,.2,6),BRN,0,.1,0,g);P(K(.38,.9,10),GRN,0,.62,0,g);P(K(.2,.36,10),SNOW,0,.98,0,g);for(let i=0;i<7;i++){const a=i*2.4,y=.35+i*.07;P(S(.045,6,5),[RED,GOLD,LANT[2]][i%3],cos(a)*(.34-i*.035),y,sin(a)*(.34-i*.035),g);}}],
['Dancing Snowman',(g)=>{const d=dyn(G(g,0,0));P(S(.3,14,10),SNOW,0,.28,0,d);P(S(.22,14,10),SNOW,0,.68,0,d);P(S(.16,12,9),SNOW,0,.98,0,d);P(K(.035,.16,8),mat('#ff8a2a'),0,.98,.2,d,PI/2);[-.06,.06].forEach((x)=>P(S(.025,6,5),COAL,x,1.03,.14,d));P(T(.15,.045,6,16),mat('#5aa9e6'),0,.84,0,d,PI/2);P(C(.12,.14,.18,12),GOLD,0,1.18,0,d);halo(d,'#bfe3ff',1.4,0,.8,0);return(t)=>{d.rotation.y=sin(t*2.2)*.6;d.position.y=abs(sin(t*4.4))*.1;d.rotation.z=sin(t*4.4)*.08;};},1],
['Cocoa Stand',(g)=>{P(B(.8,.5,.4,.04),WOOD,0,.25,0,g);[-.36,.36].forEach((x)=>P(C(.03,.03,.5,6),WOOD,x,.75,-.15,g));P(B(.94,.08,.5,.03),mat('#e8506b'),0,1.02,-.05,g,-.2);P(B(.94,.06,.5,.03),SNOW,0,1.08,-.05,g,-.2);[-.2,0,.2].forEach((x)=>P(C(.05,.04,.1,8),WHITE,x,.55,.05,g));}],
['Birdhouse',(g)=>{P(C(.04,.04,.8,6),WOOD,0,.4,0,g);P(B(.32,.32,.3,.03),mat('#9fd6b0'),0,.95,0,g);P(K(.3,.22,4),RED,0,1.22,0,g,0,PI/4);P(S(.06,8,6),DARK,0,.98,.15,g);P(K(.24,.06,4),SNOW,0,1.32,0,g,0,PI/4);}],
['Carolers',(g)=>{fig(g,-.32,0,'#3d5a8a',.85);fig(g,0,.12,'#d9474f',.95);fig(g,.32,0,'#3f6e57',.85);P(B(.18,.12,.02,.01),WHITE,0,.48,.3,g);}],
['Candle Trio',(g)=>{[[-.18,.5],[0,.7],[.18,.4]].forEach(([x,h])=>{P(C(.07,.07,h,10),mat('#fff3e2'),x,h/2,0,g);P(S(.045,8,6),LANT[1],x,h+.06,0,g).scale.y=1.6;halo(g,'#ffcf6b',.7,x,h+.07,0);});P(C(.34,.34,.04,14),GOLD,0,.02,0,g);}],
['Polar Bear',(g)=>{P(S(.3,14,10),WHITE,0,.38,0,g).scale.set(1.5,1,1);P(S(.2,12,9),WHITE,.42,.52,0,g);P(S(.06,8,6),COAL,.6,.5,0,g);[-.1,.1].forEach((z)=>P(S(.06,8,6),WHITE,.38,.7,z,g));[[-.25,-.14],[-.25,.14],[.2,-.14],[.2,.14]].forEach(([x,z])=>P(C(.09,.09,.24,8),WHITE,x,.12,z,g));}],
['Wish Lantern',(g)=>{P(C(.18,.22,.08,12),WOOD,0,.04,0,g);const f=dyn(G(g,0,.9));P(C(.22,.16,.4,12),mat('#ffb36b',{emissive:'#ff7a2a',emissiveIntensity:.7}),0,0,0,f);halo(f,'#ffb36b',2,0,0,0);return(t)=>{f.position.y=.9+sin(t*1.4)*.22;f.rotation.y=t*.5;};},1],
];
// 24 fixed spots between the build plots (12 on r=5.0, 12 on r=7.55), interleaved so doors spread around the globe
export const ADV_SPOTS=Array.from({length:24},(_,i)=>{const a=(i>>1)/12*PI*2+PI/12+(i%2?PI/36:0),r=i%2?7.55:5;return{x:sin(a)*r,z:cos(a)*r};});
export function makeAdvent(i){const g=new V.Group(),tick=ADVENT[i][1](g);bake(g);g.userData.tick=tick;return g;}
export function makeModel(type){
const g=new V.Group(),tick=TYPES[type].f(g);
bake(g);g.userData.tick=tick;
return g;
}
