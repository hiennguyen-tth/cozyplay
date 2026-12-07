// Camo Critter — actors: the critter (with cosmetic skins), seeker bot, lantern drone, light cones, particles.
import*as THREE from'three';
import{RoundedBoxGeometry}from'three/addons/geometries/RoundedBoxGeometry.js';
const{PI,cos,min,random,sin,tan}=Math;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,...o});
const mesh=(g,m,p,parent,cast=true)=>{const o=new THREE.Mesh(g,m);if(p)o.position.copy(p);o.castShadow=cast;parent&&parent.add(o);return o;};
export const SKINS=[
 {id:'mochi',name:'Mochi',need:0,col:'#ff8fb1'},
 {id:'bun',name:'Bunbun',need:5,col:'#c9a7ff'},
 {id:'kit',name:'Kit',need:12,col:'#ffb067'},
 {id:'frog',name:'Hopper',need:20,col:'#7fd66b'},
 {id:'sprout',name:'Sprout',need:30,col:'#7fd8c8'},
 {id:'crown',name:'Majesty',need:48,col:'#ff7a7a'},
 {id:'star',name:'Twinkle',need:70,col:'#ffd34d'},
];
export const POSES={flat:{s:[1.45,.48,1.45],fr:.42},ball:{s:[1,1,1],fr:.3},tall:{s:[.74,1.6,.74],fr:.22}};
const R=.3;
export function makeCritter(){
 const root=new THREE.Group(),pose=new THREE.Group(),jig=new THREE.Group();
 root.add(jig);jig.add(pose);
 const mat=std('#ff8fb1',{roughness:.45});
 const body=mesh(new THREE.SphereGeometry(R,36,24).translate(0,R,0),mat,null,pose);
 const white=std('#ffffff',{roughness:.3}),black=std('#1d1a2b',{roughness:.2});
 const eg=new THREE.SphereGeometry(.075,16,12),pg=new THREE.SphereGeometry(.043,12,10),hg=new THREE.SphereGeometry(.015,8,6);
 const eyes=[-1,1].map(s=>{
  const e=mesh(eg,white,null,pose,false),p=mesh(pg,black,V(0,0,.05),e,false);
  mesh(hg,white,V(.015,.02,.035),p,false);e.userData.s=s;return e;
 });
 const acc=new THREE.Group();pose.add(acc);
 const C={root,jig,pose,body,mat,eyes,acc,skin:SKINS[0],blink:0,look:new THREE.Vector2()};
 C.setSkin=sk=>{
  C.skin=sk;acc.clear();
  const gold=std('#ffcf3f',{metalness:.4,roughness:.3,emissive:'#5a3a00'});
  const add=(g,m,x,y,z,rx=0,rz=0,sc)=>{const o=mesh(g,m,V(x,y,z),acc);o.rotation.set(rx,0,rz);if(sc)o.scale.set(...sc);return o;};
  const S=r=>new THREE.SphereGeometry(r,14,10);
  if(sk.id==='mochi')for(const s of[-1,1])add(S(.085),mat,s*.17,.54,-.02);
  if(sk.id==='bun')for(const s of[-1,1])add(S(.08),mat,s*.1,.7,-.04,0,-s*.25,[.55,1.9,.45]);
  if(sk.id==='kit')for(const s of[-1,1])add(new THREE.ConeGeometry(.09,.17,12),mat,s*.15,.6,-.02,0,-s*.35);
  if(sk.id==='sprout'){add(new THREE.CylinderGeometry(.012,.012,.12),std('#3f8f4a'),0,.64,0);for(const s of[-1,1])add(S(.06),std('#5fc06a'),s*.06,.71,0,0,s*.6,[1.4,.45,.8]);}
  if(sk.id==='crown'){add(new THREE.CylinderGeometry(.11,.1,.07,12,1,true),gold,0,.61,0);for(let i=0;i<5;i++){const a=i/5*PI*2;add(new THREE.ConeGeometry(.025,.07,6),gold,sin(a)*.1,.67,cos(a)*.1);}}
  if(sk.id==='star'){add(new THREE.CylinderGeometry(.01,.01,.16),gold,0,.67,0);add(new THREE.OctahedronGeometry(.06),gold,0,.78,0);}
 };
 C.setPose=sc=>{
  pose.scale.set(...sc);
  const up=C.skin.id==='frog'?.5:.28;
  eyes.forEach(e=>{
   const d=V(e.userData.s*.34,up,.88).normalize().multiplyScalar(R*1.02);
   e.position.set(d.x,d.y+R,d.z);
   e.userData.base=[1/sc[0],1/sc[1],1/sc[2]];
   e.scale.set(...e.userData.base);
  });
 };
 C.update=(t,dt)=>{
  C.blink-=dt;if(C.blink<-.12)C.blink=2+random()*3;
  const bl=C.blink<0?.12:1;
  eyes.forEach(e=>{const b=e.userData.base||[1,1,1];e.scale.set(b[0],b[1]*bl,b[2]);e.children[0].position.set(C.look.x*.025,C.look.y*.02,.05);});
 };
 C.setSkin(SKINS[0]);C.setPose(POSES.ball.s);
 return C;
}
const coneVS='uniform float len;varying float vz;varying vec3 vN,vV;void main(){vz=position.z/len;vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*mv;}';
const coneFS='uniform vec3 col;uniform float op;varying float vz;varying vec3 vN,vV;void main(){float f=abs(dot(vN,vV));float a=op*pow(clamp(1.-vz,0.,1.),1.4)*(.25+.75*f);gl_FragColor=vec4(col*a,a);}';
export function makeCone(len,half,col){
 const g=new THREE.ConeGeometry(tan(half)*len,len,28,1,true).rotateX(-PI/2).translate(0,0,len/2);
 const m=new THREE.ShaderMaterial({uniforms:{len:{value:len},col:{value:new THREE.Color(col)},op:{value:0}},vertexShader:coneVS,fragmentShader:coneFS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
 const c=new THREE.Mesh(g,m);c.renderOrder=5;return c;
}
function spot(col){const s=new THREE.SpotLight(col,0,7.5,.5,.55,1.2);s.castShadow=false;return s;}
const BOT_ACC=['#ff8a5c','#3fbfb0','#9b7bd0'];
export function makeBot(k){
 const g=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group();
 g.add(body);body.add(head);
 const cream=std('#fbf3e6',{roughness:.4}),acc=std(BOT_ACC[k%3]),dark=std('#2a2f45',{roughness:.25});
 mesh(new THREE.SphereGeometry(.17,16,12),dark,V(0,.17,0),body);
 mesh(new RoundedBoxGeometry(.52,.46,.42,3,.14),cream,V(0,.5,0),body);
 mesh(new RoundedBoxGeometry(.54,.08,.44,2,.04),acc,V(0,.32,0),body);
 head.position.set(0,.78,0);
 mesh(new RoundedBoxGeometry(.6,.42,.48,3,.15),cream,V(0,.21,0),head);
 mesh(new RoundedBoxGeometry(.46,.28,.06,2,.03),dark,V(0,.22,.22),head);
 const em=new THREE.MeshBasicMaterial({color:'#7ff3ff'});
 const eyes=[-1,1].map(s=>mesh(new RoundedBoxGeometry(.08,.12,.03,2,.015),em,V(s*.1,.23,.255),head,false));
 mesh(new THREE.CylinderGeometry(.012,.012,.16),dark,V(0,.5,0),head);
 const bulb=mesh(new THREE.SphereGeometry(.05,12,8),new THREE.MeshBasicMaterial({color:BOT_ACC[k%3]}),V(0,.6,0),head,false);
 const arms=[-1,1].map(s=>{const a=mesh(new RoundedBoxGeometry(.1,.3,.12,2,.05),acc,V(s*.32,.5,0),body);a.geometry.translate(0,-.1,0);return a;});
 const torch=new THREE.Group();torch.position.set(.3,.12,.2);head.add(torch);
 mesh(new THREE.CylinderGeometry(.05,.04,.22,12).rotateX(PI/2),dark,null,torch);
 mesh(new THREE.CircleGeometry(.05,12),new THREE.MeshBasicMaterial({color:'#fff3b0'}),V(0,0,.111),torch,false);
 const tip=new THREE.Object3D();tip.position.set(0,0,.12);torch.add(tip);
 g.scale.setScalar(1.12);
 return{kind:'bot',g,body,head,eyes,bulb,arms,tip,torch,len:4.6,half:.4,col:'#fff1b8'};
}
export function makeDrone(){
 const g=new THREE.Group(),body=new THREE.Group();g.add(body);
 const glow=new THREE.MeshStandardMaterial({color:'#fff2b0',emissive:'#ffcf55',emissiveIntensity:1.4,roughness:.3});
 mesh(new THREE.SphereGeometry(.22,20,14),glow,null,body,false);
 const cap=std('#6b4a8a',{roughness:.4});
 mesh(new THREE.CylinderGeometry(.12,.2,.1,16),cap,V(0,.2,0),body);
 mesh(new THREE.CylinderGeometry(.16,.1,.08,16),cap,V(0,-.2,0),body);
 const rot=new THREE.Group();rot.position.y=.3;body.add(rot);
 mesh(new THREE.CylinderGeometry(.015,.015,.08),cap,V(0,-.03,0),rot);
 for(const s of[-1,1])mesh(new THREE.SphereGeometry(.12,12,6),std('#f4ecff',{transparent:true,opacity:.8}),V(s*.14,0,0),rot,false).scale.set(1.2,.12,.45);
 const tip=new THREE.Object3D();tip.position.set(0,-.15,.1);body.add(tip);
 return{kind:'drone',g,body,rot,tip,len:3.4,half:.44,col:'#ffe08a'};
}
export function equipLight(s,scene){
 s.cone=makeCone(s.len,s.half,s.col);scene.add(s.cone);
 s.light=spot(s.col);s.light.angle=s.half*1.05;s.light.distance=s.len+2;scene.add(s.light,s.light.target);
}
export class Particles{
 constructor(scene,n=220){
  this.n=n;this.i=0;
  this.m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.05,1),new THREE.MeshStandardMaterial({roughness:.5}),n);
  this.m.frustumCulled=false;this.m.castShadow=false;
  this.p=Array.from({length:n},()=>({life:0,pos:V(0,0,0),vel:V(0,0,0),s:1,flat:0,rot:0}));
  this.o=new THREE.Object3D();this.c=new THREE.Color();
  for(let i=0;i<n;i++){this.o.scale.setScalar(0);this.o.updateMatrix();this.m.setMatrixAt(i,this.o.matrix);this.m.setColorAt(i,this.c);}
  scene.add(this.m);
 }
 burst(pos,cols,count,sp=2.2,opt={}){
  for(let k=0;k<count;k++){
   const p=this.p[this.i];this.m.setColorAt(this.i,this.c.set(cols[k%cols.length]));this.i=(this.i+1)%this.n;
   p.pos.copy(pos);const a=random()*6.283,u=random();
   p.vel.set(cos(a)*sp*(.4+u),sp*(opt.up??1.3)*(.6+random()*.6),sin(a)*sp*(.4+u));
   p.life=p.max=(opt.life||.9)*(.7+random()*.6);p.s=(opt.size||1)*(.6+random()*.8);p.flat=opt.flat?1:0;p.rot=random()*6;
   p.g=opt.g??9;
  }
  this.m.instanceColor.needsUpdate=true;
 }
 update(dt){
  const o=this.o;
  this.p.forEach((p,i)=>{
   if(p.life<=0)return;
   p.life-=dt;p.vel.y-=p.g*dt;p.vel.multiplyScalar(1-(p.flat?2.5:.6)*dt);p.pos.addScaledVector(p.vel,dt);p.rot+=dt*8;
   const k=p.life<=0?0:min(1,p.life/p.max*3)*p.s;
   o.position.copy(p.pos);o.rotation.set(p.rot,p.rot*.7,0);o.scale.set(k*(p.flat?1.6:1),k*(p.flat?.25:1),k*(p.flat?1:1));
   o.updateMatrix();this.m.setMatrixAt(i,o.matrix);
  });
  this.m.instanceMatrix.needsUpdate=true;
 }
}
