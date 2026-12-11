// Camo Critter — world: canvas patterns, colour science, procedural diorama rooms, level defs.
import*as THREE from'three';
import{RoundedBoxGeometry}from'three/addons/geometries/RoundedBoxGeometry.js';
const{PI,cbrt,floor,hypot,imul,max,min,round}=Math;
export const W=7,D=5.5,WH=2.8;
const COVER={plain:0,stripes:.5,dots:.25,checker:.5,wood:.3,plaid:.45};
const tc=new Map(),mc=new Map(),gc=new Map(),lc=new Map();
export const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=imul(a^a>>>15,1|a);t=t+imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
function drawPat(x,p,a,b,S){
 x.fillStyle=a;x.fillRect(0,0,S,S);x.fillStyle=b;x.strokeStyle=b;
 const h=S/2;
 if(p==='stripes'){x.fillRect(0,0,S/4,S);x.fillRect(h,0,S/4,S);}
 else if(p==='dots')for(const[u,v]of[[S/4,S/4],[3*S/4,3*S/4]]){x.beginPath();x.arc(u,v,S*.12,0,7);x.fill();}
 else if(p==='checker'){x.fillRect(0,0,h,h);x.fillRect(h,h,h,h);}
 else if(p==='wood'){
  x.globalAlpha=.45;x.lineWidth=S/36;
  for(let i=0;i<8;i++){const y=(i+.5)*S/8;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(S*.3,y+S*.05*((i%3)-1),S*.7,y-S*.04,S,y);x.stroke();}
  x.globalAlpha=.9;x.fillRect(0,0,S,S/40);x.fillRect(S*.6,0,S/40,h);x.fillRect(S*.2,h,S/40,h);x.fillRect(0,h,S,S/40);x.globalAlpha=1;
 }else if(p==='plaid'){
  x.globalAlpha=.45;x.fillRect(0,S*.12,S,S*.3);x.fillRect(S*.12,0,S*.3,S);
  x.globalAlpha=.85;x.fillRect(0,S*.7,S,S*.05);x.fillRect(S*.7,0,S*.05,S);x.globalAlpha=1;
 }
}
export function tex(p,a,b,r=1){
 const k=p+a+b+r;
 let t=tc.get(k);
 if(!t){
  const base=tc.get(p+a+b);
  if(base)t=base.clone();
  else{const c=document.createElement('canvas');c.width=c.height=64;drawPat(c.getContext('2d'),p,a,b,64);t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=THREE.RepeatWrapping;tc.set(p+a+b,t);if(r!==1)t=t.clone();}
  t.repeat.set(r,r);tc.set(k,t);
 }
 return t;
}
export function mat(s,ru=1,rv=1){
 ru=max(1,round(ru));rv=max(1,round(rv));
 const k=s.p+s.a+s.b+ru+'x'+rv;
 let m=mc.get(k);
 if(!m){
  m=new THREE.MeshStandardMaterial({color:s.p==='plain'?s.a:'#fff',roughness:.78});
  if(s.p!=='plain'){const t=tex(s.p,s.a,s.b).clone();t.repeat.set(ru,rv);m.map=t;}
  mc.set(k,m);
 }
 return m;
}
const _c=new THREE.Color();
function labOf(c){
 const f=t=>(t>.008856?cbrt(t):7.787*t+16/116);
 const X=(c.r*.4124+c.g*.3576+c.b*.1805)/.95047,Y=c.r*.2126+c.g*.7152+c.b*.0722,Z=(c.r*.0193+c.g*.1192+c.b*.9505)/1.08883;
 return[116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))];
}
const lab=h=>{let l=lc.get(h);if(!l){l=labOf(_c.set(h));lc.set(h,l);}return l;};
const avgLab=s=>{const k=s.p+s.a+s.b;let l=lc.get(k);if(!l){const cv=COVER[s.p]||0;l=labOf(new THREE.Color(s.a).lerp(_c.set(s.b),cv));lc.set(k,l);}return l;};
export const dE=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const sim=(a,b)=>max(0,1-dE(a,b)/42);
export function match(pt,s){
 if(!s)return.1;
 if(pt.p===s.p)return pt.p==='plain'?sim(lab(pt.a),lab(s.a)):.97*(sim(lab(pt.a),lab(s.a))+sim(lab(pt.b),lab(s.b)))/2;
 return(s.p==='plain'||pt.p==='plain'?.8:.7)*sim(avgLab(pt),avgLab(s));
}
function gBox(w,h,d,r){
 const k=[w,h,d,r].map(v=>v.toFixed(2)).join();
 let g=gc.get(k);
 if(!g){r=min(r,w/2-.002,h/2-.002,d/2-.002);g=r>.006?new RoundedBoxGeometry(w,h,d,2,r):new THREE.BoxGeometry(w,h,d);g.translate(0,h/2,0);gc.set(k,g);}
 return g;
}
function gCyl(rt,rb,h,s){const k='c'+[rt,rb,h,s].join();let g=gc.get(k);if(!g){g=new THREE.CylinderGeometry(rt,rb,h,s);g.translate(0,h/2,0);gc.set(k,g);}return g;}
function gSph(r){const k='s'+r;let g=gc.get(k);if(!g){g=new THREE.SphereGeometry(r,24,16);gc.set(k,g);}return g;}
const UNIT=new RoundedBoxGeometry(1,1,1,2,.08).translate(0,.5,0);
const PAIRS=[['#f4b6c2','#fff1f4'],['#8fc8e8','#f2fbff'],['#b8d98f','#f3ffe6'],['#f6c453','#fff6d8'],['#c9b3e6','#f6f0ff'],['#f29e7d','#ffe9df'],['#7fc8b8','#e9fffa'],['#e86f6f','#ffe4e4'],['#6f8fd8','#e4ecff'],['#e9d7b9','#c9a97f'],['#9b7bd0','#f1e9ff'],['#5fae8f','#d8f3e7']];
const WOODS=[['#dcae7e','#b98756'],['#c38d5d','#9b6a40'],['#e9cfa6','#caa676'],['#a4704a','#7f5234']];
const BOOKS=['#e86f6f','#6f8fd8','#f6c453','#5fae8f','#c9b3e6','#f29e7d','#8fc8e8','#9b7bd0','#fff4e0'];
export const PALETTE=['#fff4e0','#e9d7b9','#c38d5d','#7f5234','#f4b6c2','#e86f6f','#f6c453','#b8d98f','#5fae8f','#8fc8e8','#6f8fd8','#9b7bd0'];
function makeP(root,R,pPat){
 const hide=[],bits=[];
 const P={
  hide,R,
  pick:a=>a[(R()*a.length)|0],
  rr:(a,b)=>a+R()*(b-a),
  s:(p,a,b=a)=>({p,a,b}),
  pair:()=>P.pick(PAIRS),
  ms:(pr,extra=0,pats=['stripes','dots','checker','plaid'])=>(R()<pPat+extra?P.s(P.pick(pats),pr[0],pr[1]):P.s('plain',pr[R()<.7?0:1])),
  mp:(e,pt)=>P.ms(P.pair(),e,pt),
 wood:()=>{const w=P.pick(WOODS);return P.s('wood',w[0],w[1]);},
  plain:c=>P.s('plain',c),
  add(m,s,fit,cast=true){m.userData.surf=s;m.userData.fit=fit;m.castShadow=cast;m.receiveShadow=true;root.add(m);hide.push(m);return m;},
  box(w,h,d,x,y,z,s,o={}){
   const t=o.t||.7,m=new THREE.Mesh(gBox(w,h,d,o.r??.05),mat(s,w/t,max(h,d)/t));
   m.position.set(x,y,z);m.rotation.set(o.rx||0,o.ry||0,o.rz||0);
   return P.add(m,s,o.fit||(h>1.8*max(w,d)?'tall':'flat'),o.cast!==false);
  },
  cyl(rt,rb,h,x,y,z,s,o={}){
   const m=new THREE.Mesh(gCyl(rt,rb,h,o.seg||24),mat(s,2*PI*rb/.7,h/.7));
   m.position.set(x,y,z);m.rotation.set(o.rx||0,0,o.rz||0);
   return P.add(m,s,o.fit||(h>2.2*rb?'tall':'flat'));
  },
  ball(r,x,y,z,s,o={}){
   const m=new THREE.Mesh(gSph(r),mat(s,3,2));m.position.set(x,y,z);m.scale.set(o.sx||1,o.sy||1,o.sz||o.sx||1);
   return P.add(m,s,'ball');
  },
  bit(w,h,d,x,y,z,c,fit='tall',ry=0){bits.push([w,h,d,x,y,z,c,fit,ry]);},
  done(){
   if(!bits.length)return;
   const m=new THREE.InstancedMesh(UNIT,new THREE.MeshStandardMaterial({roughness:.7}),bits.length);
   const o=new THREE.Object3D();
   bits.forEach((b,i)=>{o.position.set(b[3],b[4],b[5]);o.scale.set(b[0],b[1],b[2]);o.rotation.set(0,b[8],0);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,_c.set(b[6]));});
   m.userData.surfs=bits.map(b=>P.s('plain',b[6]));m.userData.fits=bits.map(b=>b[7]);
   m.computeBoundingSphere();m.castShadow=m.receiveShadow=true;root.add(m);hide.push(m);
  },
 };
 return P;
}
const legs=(P,x,z,w,d,h,c,t=.06)=>{for(const sx of[-1,1])for(const sz of[-1,1])P.bit(t,h,t,x+sx*(w/2-.08),0,z+sz*(d/2-.08),c,'tall');};
function room(P,fl,wall,low){
 const h=low?1.3:WH;
 P.box(W+.7,.55,D+.7,-.12,-.8,-.12,P.plain('#8a6a55'),{r:.18});
 P.box(W,.25,D,0,-.25,0,fl,{r:.04,t:.7,cast:false});
 P.box(W+.25,h,.25,-.125,0,-D/2-.125,wall,{r:.05});
 P.box(.25,h,D,-W/2-.125,0,0,wall,{r:.05});
}
const table=(P,x,z,w,d,h,top,leg)=>{P.box(w,.08,d,x,h-.08,z,top,{r:.03});legs(P,x,z,w,d,h-.08,leg);};
function chair(P,x,z,f,seat,leg){
 P.box(.48,.08,.48,x,.45,z,seat,{r:.03});legs(P,x,z,.48,.48,.45,leg,.05);
 const bx=f==='e'?-.21:f==='w'?.21:0,bz=f==='s'?-.21:f==='n'?.21:0;
 P.box(bx?.07:.48,.5,bz?.07:.48,x+bx,.53,z+bz,seat,{r:.03});
}
function shelf(P,x,z,ax,w,h,fr,rows){
 const X=ax==='x',dp=.4,sw=(a,b)=>(X?[a,b]:[b,a]);
 const[bw,bd]=sw(w,dp);
 const back=sw(0,-dp/2+.03);
 P.box(...(X?[w,h,.05]:[.05,h,w]),x+(X?0:back[1]),0,z+(X?back[1]:0),fr,{r:.02});
 for(const s of[-1,1]){const o=s*(w/2-.03);P.box(X?.06:bw,h,X?bd:.06,x+(X?o:0),0,z+(X?0:o),fr,{r:.02,fit:'tall'});}
 for(let r=0;r<=rows;r++){
  const y=r===0?.02:r*(h-.06)/rows;
  P.box(bw,.06,bd,x,y,z,fr,{r:.02});
  if(r===rows)break;
  let u=-w/2+.1;
  const top=(h-.06)/rows-.12;
  while(u<w/2-.14){
   const bt=P.rr(.07,.13),bh=min(top,P.rr(.24,.38)),c=P.pick(BOOKS);
   if(P.R()<.82)P.bit(X?bt:.26,bh,X?.26:bt,x+(X?u+bt/2:0),y+.06,z+(X?0:u+bt/2),c,'tall');
   u+=bt+.015;
  }
 }
}
function bed(P,x,z,fr,sheet){
 P.box(2,.32,1.2,x,0,z,fr,{r:.06});
 P.box(1.92,.2,1.14,x+.02,.3,z,P.plain('#fffaf0'),{r:.09});
 P.box(1.3,.08,1.18,x+.35,.44,z,sheet,{r:.04,t:.5});
 P.box(.45,.16,.78,x-.62,.48,z,P.plain('#ffffff'),{r:.08,fit:'ball'});
 P.box(.1,.95,1.2,x-1.02,0,z,fr,{r:.05});
}
function sofa(P,x,z,ax,w,s,cu){
 const X=ax==='x',sw=(a,b)=>(X?[a,b]:[b,a]);
 const[bw,bd]=sw(w,.8);
 P.box(bw,.42,bd,x,0,z,s,{r:.1});
 P.box(...(X?[w,.5,.22]:[.22,.5,w]),x-(X?0:.29),.38,z-(X?.29:0),s,{r:.1});
 for(const k of[-1,1])P.box(X?.22:.8,.62,X?.8:.22,x+(X?k*(w/2-.11):0),0,z+(X?0:k*(w/2-.11)),s,{r:.1});
 P.box(...(X?[.5,.42,.18]:[.18,.42,.5]),x+(X?-w/4+.1:-.12),.42,z+(X?-.12:-w/4+.1),cu,{r:.12,fit:'ball',t:.4});
}
function plant(P,x,z,sc,pot){
 P.cyl(.22*sc,.16*sc,.36*sc,x,0,z,pot,{seg:18});
 const lf=P.plain(P.pick(['#6fb46b','#5fae8f','#83c26a']));
 P.ball(.3*sc,x,.62*sc,z,lf);P.ball(.22*sc,x+.17*sc,.85*sc,z+.05,lf);P.ball(.2*sc,x-.14*sc,.9*sc,z-.06,lf);
}
function lamp(P,x,z,y,h,shade){
 P.cyl(.14,.16,.05,x,y,z,P.plain('#6b5a4e'),{seg:16});
 P.cyl(.025,.025,h,x,y,z,P.plain('#6b5a4e'),{seg:8});
 P.cyl(.16,.26,.3,x,y+h-.05,z,shade,{seg:20,fit:'tall'});
}
function art(P,wall,u,y,w,h,s,fr){
 const B=wall==='b';
 P.box(B?w+.1:.06,h+.1,B?.06:w+.1,B?u:-W/2+.03,y-.05,B?-D/2+.03:u,fr,{r:.02});
 P.box(B?w:.03,h,B?.03:w,B?u:-W/2+.07,y,B?-D/2+.07:u,s,{r:.01,t:.4});
}
const crate=(P,x,y,z,sz,s,ry=0)=>P.box(sz,sz,sz,x,y,z,s,{r:.04,ry,t:.5});
const blocks=(P,x,z,n)=>{for(let i=0;i<n;i++)P.bit(.22,.22,.22,x+(i%3)*.26-.26,floor(i/3)*.22,z+(i%2)*.08,P.pick(BOOKS),'flat',P.rr(-.3,.3));};
function counter(P,x,z,w,h,d,s,top){P.box(w,h-.06,d,x,0,z,s,{r:.03});P.box(w+.04,.06,d+.06,x,h-.06,z+.02,top,{r:.02});}
const THEMES=[
 {name:'Cosy Bedroom',bg:['#ffd9c2','#ffeede'],build(P,{box:B,cyl:C,ball:O,plain:L,mp:M,ms,pick,wood,s:Sf}=P){
  room(P,wood(),M(.5,['stripes','dots','plaid']));
  const f=wood();
  bed(P,-2.4,-2.05,f,M(.2));
  B(.55,.5,.45,-.9,0,-2.4,f);lamp(P,-.9,-2.4,.5,.3,M());
  table(P,1.4,-2.25,1.3,.7,.75,f,f.b);chair(P,1.4,-1.6,'s',M(),f.b);
  blocks(P,1.1,-2.35,2);C(.1,.1,.12,1.8,.75,-2.3,L(pick(BOOKS)));
  B(.8,2.05,1.3,3.05,0,-.6,M(.2),{r:.05});
  shelf(P,-3.25,.9,'z',1.5,1.4,f,3);
  B(2.6,.04,1.8,.1,0,.45,M(.4),{r:.02,t:.5});
  O(.42,-.6,.32,.55,M(.2),{sy:.75});
  blocks(P,.6,.6,5);
  plant(P,3.05,1.7,1.1,M());
  art(P,'b',.3,1.5,.8,.6,M(.4),L('#fff8ee'));
  art(P,'l',-.6,1.6,.9,.7,M(.4),f);
 }},
 {name:'Busy Kitchen',bg:['#cfeee6','#f3fff9'],build(P,{box:B,cyl:C,ball:O,plain:L,mp:M,ms,pick,wood,s:Sf}=P){
  room(P,Sf('checker','#fff8ee',pick(['#e86f6f','#6f8fd8','#5fae8f','#f6c453'])),M(.5,['checker','stripes','dots']));
  const cab=M(.1),top=L('#f1ece4');
  counter(P,-1.3,-2.38,4.2,.9,.7,cab,top);
  B(.7,.06,.5,-1.6,.9,-2.4,L('#b9c4cc'),{r:.02});
  for(let i=0;i<4;i++)C(.1,.1,.02,-.4+(i%2)*.3,.9,-2.5+(i>>1)*.28,L('#3b3b48'),{seg:16});
  B(3,.7,.35,-1.6,1.75,-2.55,cab,{r:.03});
  B(.85,2,.75,2.95,0,-2.3,L(pick(['#fff8ee','#8fc8e8','#f4b6c2'])),{r:.12});
  table(P,.1,.4,1.8,1.1,.78,M(.4,['checker','plaid','stripes']),'#c38d5d');
  const fr=L('#f29e7d');C(.25,.15,.12,.1,.78,.4,L('#fff8ee'));
  O(.09,.05,.95,.38,fr);O(.09,.2,.95,.45,L('#f6c453'));O(.08,.1,.95,.25,L('#b8d98f'));
  chair(P,-1.1,.4,'e',M(),'#9b6a40');chair(P,1.3,.4,'w',M(),'#9b6a40');
  shelf(P,-3.25,.4,'z',1.6,1.2,wood(),2);
  for(let i=0;i<4;i++)C(.1,.1,.25,-3.25,1.22,-.2+i*.35,M(.2),{seg:14});
  C(.25,.22,.6,3.05,0,.9,L('#9aa6ad'),{seg:18});
  plant(P,3.05,1.9,1,M());
  B(1.1,.04,.8,-2.7,0,2,M(.4),{r:.02});
 }},
 {name:'Secret Garden',bg:['#bfe6ff','#eefaff'],build(P,{box:B,cyl:C,ball:O,plain:L,mp:M,ms,pick,wood,s:Sf}=P){
  room(P,Sf('plaid','#8fcf6f','#7bbf5f'),Sf('plain','#5f9e54'),true);
  const lf=L('#6fb46b'),lf2=L('#83c26a');
  for(let i=0;i<5;i++)O(P.rr(.4,.55),-2.6+i*1.3,.3,-2.4,i%2?lf:lf2,{sy:.8});
  for(let i=0;i<3;i++)O(.45,-3.05,.3,-.6+i*1.2,i%2?lf2:lf,{sy:.8});
  B(1,1.3,1,3,0,-2.1,ms(['#e86f6f','#fff1f4'],.3,['stripes']),{r:.05});
  B(1.15,.1,1.15,3,1.3,-2.1,L('#7f5234'),{r:.04,rz:.0});
  B(2.2,.04,1.5,.1,0,.5,M(.6,['checker','plaid']),{r:.02,t:.5});
  B(.5,.3,.35,-.5,.04,.4,ms(['#c38d5d','#9b6a40'],.5,['wood']),{r:.04});
  C(.22,.15,.3,.7,.04,.7,L('#f6c453'));
  for(let i=0;i<4;i++)C(.04,.05,.18,2.9+(i%2)*.3,0,.4+i*.35,L('#fff4e0'),{seg:10}),O(.12,2.9+(i%2)*.3,.2,.4+i*.35,L(pick(['#e86f6f','#f29e7d','#c9b3e6'])),{sy:.55});
  plant(P,-3,1.9,1.2,L('#f29e7d'));
  C(.05,.05,1.2,3.1,0,1.9,L('#9b6a40'),{seg:8});
  B(.4,.35,.4,3.1,1.2,1.9,M(),{r:.04});
 }},
 {name:'Toy Shop',bg:['#ffe3a8','#fff6dd'],build(P,{box:B,cyl:C,ball:O,plain:L,mp:M,ms,pick,wood,s:Sf}=P){
  room(P,wood(),M(.6,['dots','stripes']));
  const f=wood();
  shelf(P,-1.2,-2.5,'x',2.2,1.6,f,3);shelf(P,1.4,-2.5,'x',1.6,1.6,M(),3);
  counter(P,3.05,.2,.8,.95,1.8,M(.3),wood());
  B(.4,.25,.3,3.05,.95,.3,L('#e86f6f'),{r:.05});
  blocks(P,.2,.3,6);O(.35,-.7,.35,.8,ms(['#e86f6f','#fff4e0'],.5,['stripes']));
  B(2.4,.04,1.6,0,0,.5,M(.5),{r:.02,t:.5});
  const ted=L(pick(['#c38d5d','#e9cfa6','#f4b6c2']));
  O(.28,.9,.26,.9,ted,{sy:.95});O(.2,.9,.66,.9,ted);O(.08,.77,.82,.9,ted);O(.08,1.03,.82,.9,ted);
  for(let i=0;i<3;i++)crate(P,-3.1,i*.5,-.6+(i%2)*.1,.5,M(.3),i*.2);
  crate(P,-3.1,0,1.3,.6,M(.3));
  art(P,'l',1,1.7,1,.5,M(.5),L('#fff8ee'));
 }},
 {name:'Quiet Library',bg:['#e3d6ff','#f6f1ff'],build(P,{box:B,cyl:C,ball:O,plain:L,mp:M,ms,pick,wood,s:Sf}=P){
  room(P,Sf('plaid',pick(['#9b4a4a','#4a6fa5','#4f8f6b']),'#e9d7b9'),ms(['#e9d7b9','#c9a97f'],.3,['stripes']));
  const f=wood();
  shelf(P,-1.9,-2.5,'x',2.6,2.2,f,4);shelf(P,1.5,-2.5,'x',2.2,2.2,f,4);
  shelf(P,-3.25,.6,'z',2.2,1.8,f,3);
  sofa(P,3.05,.5,'z',1.4,M(.2),M(.5));
  C(.6,.6,.06,.1,.7,.5,f,{seg:28});C(.06,.2,.7,.1,0,.5,f,{seg:12});
  for(let i=0;i<3;i++)P.bit(.4,.07,.3,-.1,.76+i*.07,.4,pick(BOOKS),'flat',i*.3);
  lamp(P,.4,.7,.76,.25,M());
  O(.22,-2.95,2.25,1.9,ms(['#8fc8e8','#b8d98f'],.5,['dots']));
  B(2.6,.04,1.8,.1,0,.5,M(.5),{r:.02,t:.5});
 }},
 {name:'Beach Hut',bg:['#a8e6ff','#fff3d6'],build(P,{box:B,cyl:C,ball:O,plain:L,mp:M,ms,pick,wood,s:Sf}=P){
  room(P,Sf('stripes','#f1dcb5','#e6cb9a'),ms(['#e9cfa6','#caa676'],.5,['stripes']));
  const tow=M(.6,['stripes']);
  B(1.8,.04,1,-.2,0,.3,tow,{r:.02,t:.5});
  C(.03,.03,1.7,.9,0,.9,L('#fff4e0'),{seg:8});
  C(.02,1,.45,.9,1.55,.9,ms(['#e86f6f','#fff4e0'],.6,['stripes']),{seg:16});
  O(.25,-.9,.25,.9,ms(['#f6c453','#6f8fd8'],.6,['stripes']));
  B(.6,.4,.4,.6,0,-.3,ms(['#8fc8e8','#fff'],.3,['stripes']),{r:.08});
  B(.5,2,.12,-2.9,0,-2.4,M(.5,['stripes']),{r:.1,rz:.12,fit:'tall'});
  B(.5,1.8,.12,-2.2,0,-2.45,M(.5,['stripes']),{r:.1,rz:-.08,fit:'tall'});
  const f=wood();table(P,1.4,-2.3,1.4,.6,.8,f,'#9b6a40');
  for(let i=0;i<3;i++)O(.1,1+i*.4,.87,-2.3,L(pick(['#fff1f4','#f29e7d','#f4b6c2'])),{sy:.6});
  B(.8,.05,1.6,-3.1,1.2,.5,f,{r:.02});B(.8,.05,1.6,-3.1,.5,.5,f,{r:.02});
  for(let i=0;i<3;i++)C(.13,.1,.3,-3.1,1.25,i*.5,M(),{seg:14});
  plant(P,3.05,-1.9,1.3,M());
  B(.7,.5,1.3,3.05,0,1.2,M(.4),{r:.1});
 }},
 {name:'Tiny Museum',bg:['#ffd6d6','#fff2ef'],build(P,{box:B,cyl:C,ball:O,plain:L,mp:M,ms,pick,wood,s:Sf}=P){
  room(P,Sf('checker','#f3efe8','#3b3b48'),L(pick(['#9b4a4a','#3f6f78','#5b4a8a'])));
  const fr=L('#d9a53a');
  for(let i=0;i<3;i++)art(P,'b',-2.2+i*2,1.5,.9,.7,M(.6),fr);
  art(P,'l',-.5,1.5,1.2,.8,M(.6),fr);
  const ped=L('#f3efe8');
  B(.5,.9,.5,-3,0,1.6,ped);C(.15,.2,.45,-3,.9,1.6,M(.5),{seg:18});
  B(.5,.9,.5,-3,0,-.4,ped);O(.2,-3,1.1,-.4,L('#d9d4cc'));O(.13,-3,1.4,-.4,L('#d9d4cc'));
  B(.5,.9,.5,3,0,-1.9,ped);B(.3,.3,.3,3,.9,-1.9,M(.5),{ry:.6});
  B(.5,.9,.5,3,0,.6,ped);C(.12,.12,.5,3,.9,.6,L('#9fd7c9'));
  B(1.6,.45,.5,.1,0,.5,wood(),{r:.06});
  B(2.6,.04,1.4,.1,0,.5,L('#9b4a4a'),{r:.02});
  for(let i=0;i<4;i++)C(.04,.07,.7,-1.4+i*1.1,0,-1.65,fr,{seg:10});
 }}
];
export const NLEVELS=32;
const RING=[[-2.15,2],[-2.15,.4],[-2.15,-1.15],[0,-1.15],[2.2,-1.15],[2.2,.4],[2.2,2],[0,2]];
function ringPath(start,dir,n,R){
 const p=[];
 for(let i=0;i<=n;i++){const r=RING[(((start+dir*i)%8)+8)%8];p.push({x:r[0],z:r[1],w:i&&i<n&&R()<.3?.9+R():0});}
 return p;
}
function makeDef(i,seed,diff){
 const R=rng(seed);
 const th=i%THEMES.length;
 const bots=[ringPath(7,R()<.5?1:-1,9,R)];
 if(diff>=8)bots.push(ringPath(3,R()<.5?1:-1,8,R));
 if(diff>=20)bots.push(ringPath(R()<.5?1:5,1,8,R));
 const drones=[];
 if(diff>=5)drones.push({y:2.35,pts:[[-2.6,-1.9],[2.6,-1.9],[2.6,1.2],[-2.6,1.2]],off:R()*4|0});
 if(diff>=16)drones.push({y:2.5,pts:[[-2.9,1.6],[-2.9,-2],[2.8,-2],[2.8,1.6]],off:R()*4|0});
 return{
  i,seed,theme:th,name:THEMES[th].name,bg:THEMES[th].bg,
  pPat:min(.75,.15+diff*.022),
  hide:round(max(16,30-diff*.45)),
  sens:.7+diff*.035,speed:.95+diff*.012,bots,drones,
 };
}
export const levelDef=i=>makeDef(i,1000+i*7919,i);
export const dailyDef=seed=>{const d=makeDef(seed%THEMES.length,seed,14);d.daily=true;d.name='Daily: '+d.name;return d;};
// v2.1 weekly remix (#10): one seeded room per UTC week (Monday start). Same builders and maths as the levels; the seed
// re-rolls the room's paints and patterns, the theme rotates through all 7 (3 is coprime with 7).
export const weeklyDef=w=>{const d=makeDef((w*3+1)%THEMES.length,700001+w*104729,12);d.weekly=true;d.name='Remix: '+d.name;return d;};
export const THEME_NAMES=THEMES.map(t=>t.name);
export function buildRoom(def,root){
 const P=makeP(root,rng(def.seed+17),def.pPat);
 THEMES[def.theme].build(P);P.done();
 return P.hide;
}
