import*as THREE from 'three';
import{RoundedBoxGeometry}from 'three/addons/geometries/RoundedBoxGeometry.js';
import{mergeGeometries}from 'three/addons/utils/BufferGeometryUtils.js';
export{THREE};
const{atan2,cos,hypot,min,random,round,sin}=Math;
export let V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export let G=()=>new THREE.Group();
let MC={},GC={},PI=Math.PI;
let MSM=o=>new THREE.MeshStandardMaterial({roughness:.8,...o});
export let mat=(c,o)=>{let k=c+(o?JSON.stringify(o):'');return MC[k]||(MC[k]=MSM({color:c,...o}))};
export let SPH=new THREE.SphereGeometry(1,16,12);
let HEMI=new THREE.SphereGeometry(1,16,8,0,PI*2,0,PI/2);
let CONE=new THREE.ConeGeometry(1,1,12);
export let rbox=(w,h,d,r=.05)=>{let k='b'+[w,h,d,r];return GC[k]||(GC[k]=new RoundedBoxGeometry(w,h,d,2,min(r,w/2-.004,h/2-.004,d/2-.004)))};
export let cyl=(a,b=a,h=1,n=16)=>{let k='c'+[a,b,h,n];return GC[k]||(GC[k]=new THREE.CylinderGeometry(a,b,h,n))};
export let bx=(p,c,w,h,d,x,y,z,r)=>add(p,rbox(w,h,d,r),c,x,y,z);
export function add(p,g,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx){
let o=new THREE.Mesh(g,m.isMaterial?m:mat(m));
o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.receiveShadow=true;o.castShadow=!o.material.transparent;p.add(o);return o;
}
let glass=MSM({color:'#dff4ff',transparent:true,opacity:.28,roughness:.1,depthWrite:false});
let glow=c=>mat(c,{emissive:c,emissiveIntensity:1.2});
export function bake(root){
root.updateMatrixWorld(true);
let inv=root.matrixWorld.clone().invert(),by=new Map(),kill=[];
root.traverse(o=>{if(o.isMesh&&!o.userData.live&&!o.isInstancedMesh){if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(o);kill.push(o)}});
kill.forEach(o=>o.parent.remove(o));
for(const[m,list]of by){
let gs=list.map(o=>{
let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
for(let k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
g.morphAttributes={};
return g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));
});
let mm=new THREE.Mesh(mergeGeometries(gs),m);
mm.castShadow=!m.transparent;mm.receiveShadow=true;root.add(mm);
}
return root;
}
let rnd=(a,b)=>a+random()*(b-a);
function tex(w,h,f,rx=1,ry=1){
let c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);
let t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.repeat.set(rx,ry);return t;
}
let planks=(rx,ry,hue=28,l=62)=>tex(256,256,(g,w)=>{
for(let i=0;i<8;i++){
g.fillStyle=`hsl(${hue+rnd(-3,3)},${rnd(42,55)}%,${l+rnd(-5,5)}%)`;g.fillRect(0,i*32,w,32);
g.fillStyle='rgba(70,35,15,.3)';g.fillRect(0,i*32+30,w,2);g.fillRect((i*97)%200+20,i*32,2,32);
}
},rx,ry);
function paw(g,x,y,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,7,6,0,0,7);g.fill();[[-8,-7],[-3,-11],[3,-11],[8,-7]].forEach(([a,b])=>{g.beginPath();g.arc(x+a,y+b,2.6,0,7);g.fill()})}
let wallTex=rx=>tex(128,128,g=>{g.fillStyle='#fff';g.fillRect(0,0,128,128);g.fillStyle='rgba(0,0,0,.045)';for(let i=0;i<4;i++)g.fillRect(i*32+12,0,8,128);paw(g,32,44,'rgba(150,80,60,.14)');paw(g,96,108,'rgba(150,80,60,.14)')},rx,2);
let stripeTex=tex(128,64,g=>{g.fillStyle='#fff';g.fillRect(0,0,128,64);g.strokeStyle='rgba(80,40,10,.38)';g.lineWidth=4;for(let i=0;i<10;i++){g.beginPath();for(let y=8;y<=56;y+=4)g.lineTo(i*12.8+sin(y*.2+i)*2.5,y);g.stroke()}});
let grassTex=(rx,ry)=>tex(128,128,g=>{g.fillStyle='#8fd17a';g.fillRect(0,0,128,128);for(let i=0;i<500;i++){g.fillStyle=`hsl(${rnd(90,115)},50%,${rnd(48,66)}%)`;g.fillRect(rnd(0,128),rnd(0,128),2,rnd(2,5))}},rx,ry);
let cells=(base,nx,ny,hue)=>(rx,ry)=>tex(128,128,g=>{g.fillStyle=base;g.fillRect(0,0,128,128);let w=128/nx,h=128/ny;for(let j=0;j<ny;j++)for(let i=-1;i<nx;i++){g.fillStyle=`hsl(${hue+rnd(-5,5)},${rnd(40,58)}%,${rnd(56,68)}%)`;g.fillRect(i*w+(ny>4?(j%2)*w/2:0)+2,j*h+2,w-4,h-4)}},rx,ry);
let tileTex=cells('#e8cfb4',4,4,19),brickTex=cells('#e9c6a8',4,8,15);
export let skyTex=()=>{let t=tex(4,256,g=>{let gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#f9b9c9');gr.addColorStop(.55,'#ffd9c4');gr.addColorStop(1,'#ffeccf');g.fillStyle=gr;g.fillRect(0,0,4,256)});return t};
let menuTex=()=>tex(256,128,g=>{
g.fillStyle='#3d5a4c';g.fillRect(0,0,256,128);g.fillStyle='#fff8e8';g.font='bold 30px ui-rounded,system-ui,sans-serif';g.textAlign='center';g.fillText('~ MENU ~',128,36);
g.font='bold 17px ui-rounded,system-ui,sans-serif';g.textAlign='left';
['Latte','Cake','Tea','Shake'].forEach((s,i)=>{let x=18+(i%2)*118,y=74+(i>>1)*32;g.fillText('♥ '+s,x,y)});
});
export let BREEDS=[
['Mochi','Ginger Tabby','#f2a04e','#fff1dc','#e07f2e','tabby','#3a2414','Playful',0,'c',5],
['Oreo','Tuxedo','#34323c','#ffffff','#34323c','','#2a2018','Cuddly',120,'c',6],
['Pumpkin','Calico','#fffaf2','#ffffff','#f09a3e','calico','#3a2414','Curious',15,'h',8],
['Miso','Siamese','#f3e6cf','#fbf3e4','#5a3d2e','point','#2f7fd0','Sassy',900,'c',8],
['Earl','Grey Blue','#8f9bb0','#c9d1de','#7a869b','','#c99a1c','Gentle',5000,'c',10],
['Snowball','Fluffy White','#fbfbff','#ffffff','#ffd0dc','','#2f7fd0','Sleepy',40,'h',10],
['Licorice','Black Velvet','#2a2830','#3a3742','#2a2830','','#b5cf2a','Curious',25000,'c',12],
['Biscuit','Cream Tabby','#f5dcae','#fff4e0','#e8c28a','tabby','#3a2414','Sleepy',120000,'c',14],
['Toffee','Tortoiseshell','#5a3e2e','#7a5440','#e88a3a','calico','#c99a1c','Sassy',90,'h',15],
['Sterling','Silver Tabby','#c3c8d2','#eef0f4','#8d94a3','tabby','#3f9a3f','Playful',700000,'c',18],
['Cocoa','Chocolate','#7b5238','#a87a58','#6a4530','','#c99a1c','Cuddly',4e6,'c',22],
['Peaches','Peach Point','#f8d2b8','#fff3ea','#e9a083','point','#2f7fd0','Gentle',200,'h',25],
];
export function makeCat(d){
const[,,cb,cbe,cac,pat,eye]=d,root=G(),b=G();root.add(b);
let bm=pat==='tabby'?MSM({color:cb,map:stripeTex}):mat(cb),belly=mat(cbe),acc=mat(cac);
add(b,SPH,bm,0,.34,0,.36,.32,.46);
add(b,SPH,belly,0,.32,.2,.27,.24,.28);
if(pat==='calico'){add(b,SPH,acc,.14,.5,-.1,.22,.12,.24);add(b,SPH,'#2d2a30',-.14,.48,.1,.17,.1,.18)}
let head=G();head.position.set(0,.66,.32);b.add(head);
add(head,SPH,bm,0,0,0,.31,.27,.27);
add(head,SPH,belly,0,-.08,.13,.17,.12,.13);
if(pat==='point')add(head,SPH,acc,0,-.05,.16,.13,.1,.1);
if(pat==='calico')add(head,SPH,acc,.13,.1,.05,.17,.15,.2);
let ears=[-1,1].map(s=>{let e=G();e.position.set(s*.17,.19,0);e.rotation.z=-s*.32;head.add(e);add(e,CONE,pat==='point'||(pat==='calico'&&s>0)?acc:bm,0,.07,0,.11,.17,.08);add(e,CONE,'#ffb3c1',0,.06,.035,.06,.11,.03);return e});
let eyes=[-1,1].map(s=>{let e=add(head,SPH,mat(eye,{roughness:.25}),s*.115,.02,.22,.052,.062,.035);add(e,SPH,glow('#ffffff'),.3,.35,.7,.34);e;return e});
add(head,SPH,'#ff8fa3',0,-.05,.265,.032,.022,.02);
[-1,1].forEach(s=>add(head,SPH,mat('#ff9fb2',{transparent:true,opacity:.55}),s*.18,-.07,.17,.05,.03,.02));
let paws=[[-.15,.3],[.15,.3],[-.16,-.26],[.16,-.26]].map(([x,z])=>add(b,SPH,belly,x,.07,z,.09,.07,.11));
let tail=G();tail.position.set(0,.34,-.42);tail.rotation.x=-1.1;b.add(tail);
let par=tail;let segs=[];
for(let i=0;i<5;i++){let s=G();s.position.y=i?.11:0;s.rotation.x=i?.28:0;par.add(s);add(s,SPH,i===4?acc:bm,0,.06,0,.07-i*.004,.085,.07-i*.004);segs.push(s);par=s}
root.scale.setScalar(.95);
return{root,b,head,eyes,ears,paws,tail,segs};
}
let HAIR=['#3b2a22','#6b4226','#e0b25a','#c2543a','#1f1c24','#8a5a9e','#f3d9a4'];
let SKIN=['#ffd9bf','#f1c09a','#d79a6e','#a86b45','#7a4b2e'];
let SHIRT=['#ff8fa3','#7fc4b8','#ffd36b','#9ec5ff','#c7a7ff','#ffa86b','#8fd17a','#f5f0e6'];
let pick=a=>a[random()*a.length|0];
export function makePerson(o={}){
o={skin:pick(SKIN),shirt:pick(SHIRT),pants:pick(['#4a5a7a','#6b4a3a','#3a3a48','#7a8aa0']),hair:pick(HAIR),style:random()*4|0,...o};
let root=G(),b=G();root.add(b);
let legs=[-1,1].map(s=>{let p=G();p.position.set(s*.1,.42,0);b.add(p);add(p,cyl(.07,.06,.38),o.pants,0,-.19,0);add(p,SPH,'#4a3a34',0,-.39,.04,.08,.05,.11);return p});
add(b,cyl(.19,.27,.6),o.shirt,0,.72,0);
add(b,SPH,o.shirt,0,1.0,0,.2,.08,.2);
if(o.apron)add(b,rbox(.34,.44,.04,.02),o.apron,0,.66,.23);
let arms=[-1,1].map(s=>{let p=G();p.position.set(s*.24,.98,0);p.rotation.z=s*.14;b.add(p);add(p,cyl(.055,.05,.4),o.shirt,0,-.2,0);add(p,SPH,o.skin,0,-.42,0,.06);return p});
let head=G();head.position.y=1.32;b.add(head);
add(head,SPH,o.skin,0,0,0,.25,.24,.24);
let hm=mat(o.hair);add(head,HEMI,hm,0,.03,-.02,.27,.25,.27).rotation.x=-.45;
add(head,SPH,hm,0,-.03,-.08,.25,.24,.19);
if(o.style===1)add(head,SPH,hm,0,.27,-.08,.11);
if(o.style===2)add(head,SPH,hm,0,-.2,-.12,.23,.3,.13);
if(o.style===3){add(head,HEMI,o.hat||pick(SHIRT),0,.07,0,.275,.25,.275);add(head,SPH,'#fff',0,.32,0,.06)}
if(o.cap){add(head,HEMI,o.cap,0,.1,0,.26,.22,.26);add(head,cyl(.16,.16,.03),o.cap,0,.1,.2,1,1,.9)}
[-1,1].forEach(s=>{add(head,SPH,'#2a2228',s*.085,.0,.225,.03,.04,.02);add(head,SPH,mat('#ff9fb2',{transparent:true,opacity:.5}),s*.14,-.07,.19,.045,.028,.02)});
return{root,b,legs,arms,head};
}
let TIER=[['#ef8f8f','#fff3e6'],['#7fc4b8','#ffffff'],['#b98cf0','#ffe08a'],['#f6c945','#fff7d6']];
export function buildStation(i,t){
let g=G(),[mc,tc]=TIER[t],n=min(4,t+1);
bx(g,tc,1.05,.06,.7,0,.03,0,.03);
if(i===0){
let w=.6+t*.1;
bx(g,mc,w,.62,.48,0,.36,-.05,.08);bx(g,tc,w+.06,.08,.54,0,.7,-.05,.03);
for(let k=0;k<min(3,n);k++){let x=(k-(min(3,n)-1)/2)*.22;add(g,cyl(.05,.05,.1),'#8a8a92',x,.42,.22);add(g,cyl(.045,.036,.08),'#fff',x,.12,.22)}
bx(g,'#6a6a72',w-.1,.04,.18,0,.07,.2,.02);
if(t>0)for(let k=0;k<3;k++)add(g,cyl(.04,.033,.06),'#fff',-.15+k*.15,.78,-.05);
if(t>1)add(g,HEMI,tc,0,.74,-.05,.16);
if(t>2)add(g,SPH,'#ff6b8b',0,.95,-.05,.06);
g.userData.steam=V(0,.75,.1);
}else if(i===1){
bx(g,mc,1,.14,.6,0,.1,0);
let cakes=['#f7c9a3','#8b5a3c','#f6a9c1','#fff2b3'];
for(let k=0;k<n;k++){let x=(k-(n-1)/2)*.23;add(g,cyl(.1,.1,.16),cakes[k],x,.25,0);add(g,cyl(.106,.106,.05),k%2?'#ffd6e0':'#fffaf0',x,.35,0);add(g,SPH,'#e63950',x,.4,0,.035)}
if(t>1){bx(g,tc,.9,.03,.5,0,.48,0);for(let k=0;k<3;k++){add(g,cyl(.06,.045,.07),'#f0a35e',-.25+k*.25,.54,0);add(g,SPH,['#ff9fb2','#9ee6ff','#fff'][k],-.25+k*.25,.59,0,.055)}}
bx(g,glass,.96,t>1?.62:.42,.56,0,t>1?.48:.38,0,.05);
}else if(i===2){
bx(g,'#a8754f',.95,.1,.55,0,.08,0);
for(let k=0;k<min(2,n);k++){let x=-.22+k*.44;add(g,SPH,mc,x,.26,0,.15,.12,.15);add(g,cyl(.02,.03,.16),mc,x+.14,.3,0).rotation.z=-.9;add(g,SPH,tc,x,.38,0,.04)}
for(let k=0;k<n+1;k++){let x=-.36+k*.24;add(g,cyl(.055,.055,.16),glass,x,.3+(t>1?.2:0),-.2);add(g,cyl(.045,.045,.08),['#8bc34a','#d4a373','#e57373','#ffd54f','#ba68c8'][k],x,.26+(t>1?.2:0),-.2)}
if(t>1)bx(g,tc,.95,.04,.2,0,.2,-.2);
g.userData.steam=V(.1,.45,0);
}else{
bx(g,'#8a8a92',.9,.1,.5,0,.08,0);
g.userData.spin=[];
for(let k=0;k<min(3,n);k++){
let x=(k-(min(3,n)-1)/2)*.3;
bx(g,mc,.22,.16,.22,x,.2,0,.05);
add(g,cyl(.1,.08,.34),glass,x,.45,0);
let s=add(g,cyl(.085,.07,.2),['#ff9fb2','#c79a6b','#9ee6ff'][k],x,.38,0);s.userData.live=1;g.userData.spin.push(s);
add(g,cyl(.11,.11,.04),tc,x,.63,0);
}
if(t>0){add(g,cyl(.06,.045,.2),glass,.38,.2,.15);add(g,SPH,'#fff',.38,.33,.15,.06)}
}
g.userData.steam||=V(0,.7,0);
g.scale.setScalar(1.35);g.userData.steam.multiplyScalar(1.35);
let o=G();o.add(g);o.userData=g.userData;return o;
}
function table(p,x,y,z,top,chair,seats,room){
let t=G();t.position.set(x,y,z);p.add(t);
add(t,cyl(.55,.55,.07,24),top,0,.76,0);add(t,cyl(.06,.06,.7),'#6b4a3a',0,.4,0);add(t,cyl(.3,.35,.05),'#6b4a3a',0,.03,0);
[-1,1].forEach(s=>{
let cx=s*.8;bx(t,chair,.46,.08,.46,cx,.45,0,.03);bx(t,chair,.08,.55,.46,cx+s*.22,.72,0,.03);
[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,c])=>add(t,cyl(.03,.03,.42,6),'#6b4a3a',cx+a*.17,.21,c*.17));
let cup=G();cup.position.set(x+s*.28,y+.8,z);cup.visible=false;p.add(cup);
add(cup,cyl(.06,.045,.1),'#fff',0,.05,0).userData.live=1;add(cup,cyl(.1,.1,.015),'#fff',0,.005,0).userData.live=1;
seats.push({p:V(x+cx,y,z),face:-s*PI/2,t:V(x,y,z),cup,room,who:null,dirty:false});
});
}
function plant(p,x,y,z,s=1,pot='#e2895f',leaf='#5fae5a'){
let g=G();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);
add(g,cyl(.24,.18,.4),pot,0,.2,0);add(g,cyl(.22,.22,.03),'#6b4a3a',0,.39,0);
for(let k=0;k<6;k++){let a=k*1.05;add(g,SPH,leaf,cos(a)*.17,.6+(k%3)*.14,sin(a)*.17,.2,.13,.2)}
return g;
}
function fence(p,x0,z0,x1,z1,y,c='#fff8ef'){
let L=hypot(x1-x0,z1-z0),n=round(L/.7),a=atan2(x1-x0,z1-z0);
for(let k=0;k<=n;k++)add(p,rbox(.12,.9,.12,.03),c,x0+(x1-x0)*k/n,y+.45,z0+(z1-z0)*k/n);
[.35,.72].forEach(h=>{add(p,rbox(.05,.08,L,.02),c,(x0+x1)/2,y+h,(z0+z1)/2).rotation.y=a});
}
let LIGHTC=['#ffd36b','#ff9eb5','#9ee6ff','#b8ff9e','#ffb36b'].map(c=>new THREE.Color(c));
export function lights(p,pts,n,sag,list){
let curve=new THREE.CatmullRomCurve3(pts.map(q=>V(...q)));
let mid=curve.getPoints(n*2).map((q,i,a)=>{q.y-=sin(i/(a.length-1)*PI*(pts.length-1))**2*sag;return q});
let c2=new THREE.CatmullRomCurve3(mid);
add(p,new THREE.TubeGeometry(c2,n*2,.012,4),'#5a4a3a');
let im=new THREE.InstancedMesh(SPH,new THREE.MeshBasicMaterial({color:'#fff'}),n),m4=new THREE.Matrix4();
for(let i=0;i<n;i++){let q=c2.getPoint((i+.5)/n);m4.makeScale(.06,.075,.06).setPosition(q.x,q.y-.05,q.z);im.setMatrixAt(i,m4);im.setColorAt(i,LIGHTC[i%5])}
p.add(im);list.push(im);return im;
}
export let DECOR=[
{id:'cush',n:'Comfy Cushions',c:5,cost:60,sp:[[-5,0,1.6],[-4.9,0,3.5],[-3.5,0,4.4]]},
{id:'rug',n:'Round Rug',c:6,cost:250},
{id:'plant',n:'Monstera Plants',c:6,cost:700},
{id:'tree',n:'Cat Tree',c:10,cost:1800,sp:[[-5.1,1.62,-.9,-4.3,-.2],[-4.95,.95,-1.2,-4.3,-.2]]},
{id:'books',n:'Bookshelf',c:8,cost:6000,sp:[[3.9,2.05,-4.75,3.9,-4]]},
{id:'perch',n:'Window Perch',c:10,cost:15000,sp:[[2.5,1.58,-4.6,2.5,-3.8]]},
{id:'lant',n:'Paper Lanterns',c:10,cost:40000},
{id:'sofa',n:'Cozy Sofa',c:15,cost:300000,sp:[[4.3,.55,4.35,4.3,3.6]]},
];
export function buildDecor(id){
let g=G();
if(id==='cush')[[-5,1.6,'#ff9fb2'],[-4.9,3.5,'#9ec5ff'],[-3.5,4.4,'#ffd36b']].forEach(([x,z,c])=>{bx(g,c,.75,.16,.75,x,.08,z,.08);add(g,SPH,'#fff',x,.17,z,.06,.03,.06)});
if(id==='rug')add(g,cyl(2.3,2.3,.03,40),'#f6c1b0',3,.015,-1).receiveShadow=true,add(g,cyl(1.9,1.9,.035,40),'#fbe3d6',3,.02,-1);
if(id==='plant'){plant(g,.9,0,-4.4,1.5,'#7fc4b8');plant(g,5.6,0,-1.2,1.4,'#e2895f','#4f9e4f')}
if(id==='tree'){add(g,cyl(.08,.08,1.6),'#e9d5b5',-5.1,.8,-.9);bx(g,'#b98cf0',.7,.1,.7,-5.1,1.6,-.9);bx(g,'#b98cf0',.6,.08,.55,-4.95,.92,-1.2);bx(g,'#b98cf0',.9,.12,.9,-5.1,.06,-.9);add(g,SPH,'#ff9fb2',-4.7,1.3,-.9,.07);add(g,cyl(.005,.005,.3),'#5a4a3a',-4.7,1.45,-.9)}
if(id==='books'){bx(g,'#a8754f',.95,2.1,.4,3.9,1.05,-4.75);for(let r=0;r<3;r++)for(let k=0;k<6;k++)add(g,rbox(.1,.4,.26,.01),pick(SHIRT),3.6+k*.12,.35+r*.62,-4.68)}
if(id==='perch'){bx(g,'#ffd36b',1.2,.12,.55,2.5,1.5,-4.62,.06);bx(g,'#fff3e6',1,.1,.45,2.5,1.58,-4.6,.05)}
if(id==='lant')[[0,-1,'#ff9fb2'],[2.5,.5,'#ffd36b'],[4.5,-1.5,'#9ee6ff'],[1,2.5,'#c7a7ff']].forEach(([x,z,c])=>{add(g,SPH,glow(c),x,3.4,z,.28,.34,.28);add(g,cyl(.006,.006,.8),'#5a4a3a',x,4.1,z)});
if(id==='sofa'){bx(g,'#e57373',1.9,.45,.8,4.3,.3,4.35,.15);bx(g,'#e57373',1.9,.7,.25,4.3,.65,4.7,.12);[-1,1].forEach(s=>bx(g,'#d65f5f',.25,.6,.8,4.3+s*.95,.4,4.35,.12));bx(g,'#ffd36b',.5,.3,.15,3.7,.7,4.5,.1)}
return bake(g);
}
export let WALLS=['#fff1e0','#d8f0e3','#ffd9cc','#e6dcf7','#d6eaf8','#f9e7a8'];
export function buildWorld(scene){
let W={seats:[],spots:[[],[],[]],lights:[],rooms:[],twinkle:[]};
let m=G(),mc=G();m.add(mc);scene.add(m);
bx(mc,'#9c6b4c',12.6,.7,10.6,0,-.37,0,.12);
add(mc,new THREE.BoxGeometry(12,.06,10),MSM({map:planks(3,2.5)}),0,-.02,0);
W.wallMs=[MSM({map:wallTex(6),color:WALLS[0]}),MSM({map:wallTex(5),color:WALLS[0]})];
add(mc,new THREE.BoxGeometry(12.3,4.2,.3),W.wallMs[0],-.15,2.1,-5.15);
add(mc,new THREE.BoxGeometry(.3,4.2,10),W.wallMs[1],-6.15,2.1,0);
bx(mc,'#c98a5e',12,1.1,.1,0,.55,-4.97,.02);bx(mc,'#c98a5e',.1,1.1,10,-5.97,.55,0,.02);
bx(mc,'#8a5a3c',12,.1,.16,0,1.12,-4.95,.03);bx(mc,'#8a5a3c',.16,.1,10,-5.95,1.12,0,.03);
bx(mc,'#fff6ea',12.5,.2,.45,-.15,4.28,-5.15,.05);bx(mc,'#fff6ea',.45,.2,10.2,-6.15,4.28,0,.05);
bx(mc,'#fff8ef',1.8,1.6,.16,2.5,2.3,-4.96);add(mc,rbox(1.5,1.3,.05),mat('#bfe6ff',{emissive:'#bfe6ff',emissiveIntensity:.7}),2.5,2.3,-4.88);
bx(mc,'#fff8ef',.06,1.3,.08,2.5,2.3,-4.84);bx(mc,'#fff8ef',1.5,.06,.08,2.5,2.3,-4.84);bx(mc,'#fff8ef',2,.1,.35,2.5,1.48,-4.85);
[1.4,3.6].forEach(x=>bx(mc,'#ff9fb2',.38,1.95,.08,x,2.3,-4.84,.04));
bx(mc,'#8a5a3c',1.2,2.4,.12,5,1.2,-4.97);bx(mc,'#c98a5e',1,2.2,.1,5,1.1,-4.9);add(mc,SPH,'#f6c945',5.35,1.1,-4.83,.06);
bx(mc,'#8a5a3c',3.2,1.7,.1,-2.6,2.75,-4.97);add(mc,new THREE.PlaneGeometry(3,1.5),MSM({map:menuTex()}),-2.6,2.75,-4.91);
[[1.4,1.5],[3,2.2]].forEach(([z,y])=>{bx(mc,'#c98a5e',.55,.08,1.1,-5.72,y,z,.03);W.spots[0].push({p:V(-5.7,y+.04,z),fl:V(-4.9,0,z)})});
bx(mc,'#d9a274',6.4,1,.85,-2.55,.5,-4.5,.06);bx(mc,'#f4efe8',6.5,.08,.95,-2.55,1.02,-4.5,.03);
bx(mc,'#7fc4b8',5.4,1,.8,-2.9,.5,-2.6,.06);bx(mc,'#c98a5e',5.6,.1,.95,-2.9,1.04,-2.6,.03);
bx(mc,'#f6d365',.5,.3,.4,-1.4,1.25,-2.7);bx(mc,'#3d5a4c',.4,.22,.04,-1.4,1.52,-2.8).rotation.x=-.4;
add(mc,cyl(.13,.13,.26),glass,-3.4,1.22,-2.4);
add(mc,cyl(.16,.16,.3),glass,-4.9,1.24,-2.45);for(let k=0;k<3;k++)add(mc,cyl(.1,.1,.03),'#c98a5e',-4.9,1.14+k*.05,-2.45);
bx(mc,'#e57373',1.4,.03,.7,2.2,.02,4.75,.01);
bx(mc,'#3d5a4c',.7,.9,.08,.9,.5,4.6).rotation.x=-.15;
lights(mc,[[-6,4.05,-4.9],[0,4.05,-4.9],[6,4.05,-4.9]],26,.35,W.twinkle);
lights(mc,[[-5.9,4.05,-5],[-5.9,4.05,0],[-5.9,4.05,5]],22,.35,W.twinkle);
[[1.9,-2.7,'#fff8ef','#e9a86b'],[4.4,-2.7,'#fff8ef','#7fc4b8'],[1.6,.7,'#fff8ef','#ff9fb2'],[4.3,1.4,'#fff8ef','#e9a86b']].forEach(([x,z,a,b])=>table(mc,x,0,z,a,b,W.seats,0));
plant(mc,-.4,0,4.4,1.1,'#9ec5ff');
W.spots[0].push({p:V(-1,0,3.6)},{p:V(3,0,-.9)},{p:V(.2,0,2.2)});
bake(mc);W.rooms.push({g:m,c:mc,y:0});
let t=G(),tc=G();t.add(tc);scene.add(t);
bx(t,'#8c6a4a',7.2,.7,10.6,9.9,-.37,0,.12);add(t,new THREE.BoxGeometry(7,.06,10),MSM({map:grassTex(4,6)}),9.9,-.02,0);
add(tc,new THREE.BoxGeometry(5.4,.08,6.6),MSM({map:planks(2,2.5,32,70)}),9.7,.02,-1.2);
fence(tc,6.5,-5,13.3,-5,0);fence(tc,13.3,-5,13.3,5,0);
[[8.4,-3,'#ff8fa3'],[11.4,-3,'#7fd1c7'],[9.9,.9,'#ffd36b']].forEach(([x,z,c])=>{table(tc,x,0,z,'#fffaf0','#fff',W.seats,1);add(tc,cyl(.03,.03,2.4),'#fff',x,1.2,z);add(tc,new THREE.ConeGeometry(1.25,.5,8),c,x,2.45,z)});
for(let k=0;k<7;k++){let z=-4.3+k*1.35;add(tc,SPH,'#5fae5a',12.7,.3,z,.45,.4,.5);for(let f=0;f<3;f++)add(tc,SPH,pick(['#ff9fb2','#ffd36b','#fff','#c7a7ff']),12.5+rnd(-.2,.2),.55+rnd(0,.15),z+rnd(-.3,.3),.08)}
[[6.8,-4.6],[13,-4.6],[13,4.6]].forEach(([x,z])=>add(tc,cyl(.05,.05,3.2),'#fff8ef',x,1.6,z));
lights(tc,[[6.8,3.1,-4.6],[13,3.1,-4.6],[13,3.1,4.6]],26,.5,W.twinkle);
add(tc,cyl(.5,.55,.14,20),'#ff9fb2',11.6,.07,3);bx(tc,'#c98a5e',.9,.7,.9,7.4,.35,3.6);add(tc,new THREE.ConeGeometry(.75,.5,4),'#e57373',7.4,.95,3.6).rotation.y=PI/4;
W.spots[1].push({p:V(11.6,.14,3)},{p:V(7.4,1.2,3.6),fl:V(8.2,0,3.6)},{p:V(10,0,3.4)},{p:V(8.6,0,-1)});
bake(tc);
W.rooms.push({g:t,c:tc,y:0});
let r=G(),rc=G();r.add(rc);scene.add(r);let Y=4.6;
add(r,new THREE.BoxGeometry(12.6,Y,10.6),MSM({map:brickTex(6,3)}),0,Y/2-.3,-10.6);
bx(r,'#c98a5e',12.8,.2,10.8,0,Y-.2,-10.6);add(r,new THREE.BoxGeometry(12.2,.06,10.2),MSM({map:tileTex(6,5)}),0,Y-.07,-10.6);
fence(rc,-6.1,-15.7,6.1,-15.7,Y,'#6b5a8a');fence(rc,-6.1,-15.7,-6.1,-5.6,Y,'#6b5a8a');fence(rc,6.1,-15.7,6.1,-8,Y,'#6b5a8a');
[[-3,-8.4],[.8,-9.8],[-2,-12.8],[3.2,-12.6]].forEach(([x,z])=>table(rc,x,Y,z,'#f3e6cf','#6b5a8a',W.seats,2));
bx(rc,'#e9c9a8',1.3,2,1.3,5.2,Y+1,-6.3);bx(rc,'#8a5a3c',1.5,.15,1.5,5.2,Y+2.05,-6.3);bx(rc,'#8a5a3c',.1,1.5,.8,4.55,Y+.75,-6.3);
[[-5.3,-6.3],[5.3,-15],[-5.3,-15]].forEach(([x,z])=>plant(rc,x,Y,z,1.3,'#f3e6cf','#4f9e4f'));
[[-5.6,-15.4],[5.6,-15.4],[5.6,-8.2],[-5.6,-6]].forEach(([x,z])=>add(rc,cyl(.05,.05,3),'#6b5a8a',x,Y+1.5,z));
lights(rc,[[-5.6,Y+2.9,-6],[-5.6,Y+2.9,-15.4],[5.6,Y+2.9,-15.4],[5.6,Y+2.9,-8.2]],34,.45,W.twinkle);
bx(rc,'#9ec5ff',1.6,.25,.7,3.6,Y+.25,-15,.1);bx(rc,'#ffd36b',.9,.2,.9,-4.6,Y+.1,-10.6,.1);
W.spots[2].push({p:V(3.6,Y+.38,-15),fl:V(3.6,Y,-14.2)},{p:V(-4.6,Y+.2,-10.6)},{p:V(0,Y,-7)},{p:V(-.8,Y,-14.6)});
bake(rc);
W.rooms.push({g:r,c:rc,y:Y});
return W;
}
