// Sky, snow, sparkles/fireworks, 2D confetti and WebAudio synth.
import*as V from'three';
const{PI,abs,cos,exp,hypot,max,min,random:rnd,round,sin,sqrt}=Math;
const OUT='\n#include <colorspace_fragment>\n}';
const DAY={t:new V.Color('#4f8fe0'),m:new V.Color('#9cc6f2'),b:new V.Color('#f2c3d6')};
const NIGHT={t:new V.Color('#030716'),m:new V.Color('#101845'),b:new V.Color('#2c2160')};
export function makeSky(scene){
const u={uT:{value:new V.Color()},uM:{value:new V.Color()},uB:{value:new V.Color()},uN:{value:0},uTime:{value:0}};
const sky=new V.Mesh(new V.SphereGeometry(400,32,16),new V.ShaderMaterial({
uniforms:u,side:V.BackSide,depthWrite:false,
vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
fragmentShader:`uniform vec3 uT,uM,uB;uniform float uN,uTime;varying vec3 vP;void main(){float h=vP.y;vec3 c=mix(uM,uT,smoothstep(.0,.7,h));c=mix(uB,c,smoothstep(-.35,.08,h));
float a=atan(vP.z,vP.x);float w=sin(a*3.+uTime*.07)*.06+sin(a*7.-uTime*.11)*.03;float band=smoothstep(.16,0.,abs(h-.32-w))*(.55+.45*sin(a*11.+uTime*.3));
c+=uN*band*mix(vec3(.05,.55,.42),vec3(.45,.2,.7),smoothstep(.2,.5,h))*.55;gl_FragColor=vec4(c,1.);${OUT}`,
}));
sky.renderOrder=-10;scene.add(sky);
const n=900,p=new Float32Array(n*3),s=new Float32Array(n);
for(let i=0;i<n;i++){const v=new V.Vector3().randomDirection();v.y=abs(v.y)*.95+.05;v.normalize().multiplyScalar(350);p.set([v.x,v.y,v.z],i*3);s[i]=rnd();}
const g=new V.BufferGeometry();g.setAttribute('position',new V.BufferAttribute(p,3));g.setAttribute('sd',new V.BufferAttribute(s,1));
const su={uN:u.uN,uTime:u.uTime,uPR:{value:1}};
const stars=new V.Points(g,new V.ShaderMaterial({
uniforms:su,transparent:true,depthWrite:false,blending:V.AdditiveBlending,
vertexShader:'attribute float sd;uniform float uTime,uPR;varying float vA;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);vA=.5+.5*sin(uTime*(1.+sd*3.)+sd*50.);gl_PointSize=(1.+sd*2.2)*uPR;}',
fragmentShader:'uniform float uN;varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.95,.85),smoothstep(.5,.0,d)*uN*(.35+.65*vA));}',
}));
stars.renderOrder=-9;scene.add(stars);
return{
u:su,
set(nf,t){
u.uN.value=nf;u.uTime.value=t;
u.uT.value.lerpColors(DAY.t,NIGHT.t,nf);u.uM.value.lerpColors(DAY.m,NIGHT.m,nf);u.uB.value.lerpColors(DAY.b,NIGHT.b,nf);
},
};
}
export function makeSnow(par,N,C,R,groundY){
const p=new Float32Array(N*3),v=new Float32Array(N*3),mv=new Float32Array(N),sd=new Float32Array(N),sz=new Float32Array(N);
const AMB=round(N*.12);
const spawnTop=(i,anywhere)=>{const a=rnd()*6.283,r=sqrt(rnd())*7.5,y=anywhere?rnd()*10+.5:C.y+5+rnd()*2;p[i*3]=cos(a)*r;p[i*3+1]=y;p[i*3+2]=sin(a)*r;};
const rest=(i)=>{const a=rnd()*6.283,r=sqrt(rnd())*9.3,x=cos(a)*r,z=sin(a)*r;p[i*3]=x;p[i*3+2]=z;p[i*3+1]=groundY(r)+.03;};
for(let i=0;i<N;i++){sd[i]=rnd();sz[i]=.08+rnd()*.1;if(i<AMB){spawnTop(i,1);mv[i]=1;}else rest(i);}
const g=new V.BufferGeometry();
const pa=new V.BufferAttribute(p,3),ma=new V.BufferAttribute(mv,1);
pa.setUsage(V.DynamicDrawUsage);ma.setUsage(V.DynamicDrawUsage);
g.setAttribute('position',pa);g.setAttribute('mv',ma);g.setAttribute('sd',new V.BufferAttribute(sd,1));g.setAttribute('sz',new V.BufferAttribute(sz,1));
g.boundingSphere=new V.Sphere(C.clone(),R+1);
const u={uS:{value:800},uT:{value:0},uB:{value:1}};
const pts=new V.Points(g,new V.ShaderMaterial({
uniforms:u,transparent:true,depthWrite:false,
vertexShader:'attribute float mv,sd,sz;uniform float uS,uT;varying float vA;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;float tw=.5+.5*sin(uT*(1.5+sd*5.)+sd*80.);gl_PointSize=max(1.2,sz*mix(.6,1.,mv)*uS/-m.z);vA=mix(pow(tw,6.)*.95+.18,.9,mv);}',
fragmentShader:'uniform float uB;varying float vA;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float a=smoothstep(.5,.05,d);gl_FragColor=vec4(vec3(1.,1.,1.04)*uB,a*vA);}',
}));
pts.renderOrder=1;pts.frustumCulled=false;par.add(pts);
let E=0;
return{
u,
shake(k=1){
E=min(1.6,E+k);
for(let i=AMB;i<N;i++){
if(mv[i]&&rnd()<.5)continue;
if(rnd()<.93){mv[i]=1;const j=i*3;v[j+1]=3+rnd()*7*k;v[j]=(rnd()-.5)*4;v[j+2]=(rnd()-.5)*4;}
}
},
energy:()=>E,
update(dt,t){
u.uT.value=t;
E*=exp(-.45*dt);
const drag=exp(-1.5*dt),sw=1.3*E;
for(let i=0;i<N;i++){
if(!mv[i])continue;
const j=i*3;let x=p[j],y=p[j+1],z=p[j+2];
const s=sd[i],tb=.35+E*1.5;
v[j]=(v[j]+(-z*sw+sin(t*1.1+s*40+y*.5)*tb)*dt)*drag;
v[j+2]=(v[j+2]+(x*sw+cos(t*.9+s*30+x*.4)*tb)*dt)*drag;
v[j+1]=(v[j+1]+(-(1+s*.9)+E*1.6*(.4+sin(t*1.7+s*25)))*dt)*drag;
x+=v[j]*dt;y+=v[j+1]*dt;z+=v[j+2]*dt;
const dx=x-C.x,dy=y-C.y,dz=z-C.z,d=hypot(dx,dy,dz);
if(d>R){const k=R/d;x=C.x+dx*k;y=C.y+dy*k;z=C.z+dz*k;const vn=(v[j]*dx+v[j+1]*dy+v[j+2]*dz)/d;if(vn>0){v[j]-=vn*dx/d*1.6;v[j+1]-=vn*dy/d*1.6;v[j+2]-=vn*dz/d*1.6;}}
const gy=groundY(hypot(x,z))+.03;
if(y<gy){
if(i<AMB){spawnTop(i);continue;}
y=gy;mv[i]=0;v[j]=v[j+1]=v[j+2]=0;
}
p[j]=x;p[j+1]=y;p[j+2]=z;
}
pa.needsUpdate=true;ma.needsUpdate=true;
},
};
}
export function makeFx(par,N=1800){
const p=new Float32Array(N*3),v=new Float32Array(N*3),c=new Float32Array(N*3),a=new Float32Array(N),s=new Float32Array(N),life=new Float32Array(N),mx=new Float32Array(N),gr=new Float32Array(N);
const g=new V.BufferGeometry();
const attrs=[['position',p,3],['color',c,3],['al',a,1],['sz',s,1]].map(([n,arr,k])=>{const at=new V.BufferAttribute(arr,k);at.setUsage(V.DynamicDrawUsage);g.setAttribute(n,at);return at;});
const u={uS:{value:800}};
const pts=new V.Points(g,new V.ShaderMaterial({
uniforms:u,transparent:true,depthWrite:false,blending:V.AdditiveBlending,vertexColors:true,
vertexShader:'attribute float al,sz;uniform float uS;varying vec3 vC;varying float vA;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=sz*uS/-m.z;vC=color;vA=al;}',
fragmentShader:'varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float k=smoothstep(.5,.0,d);gl_FragColor=vec4(vC*(k+k*k*2.),k*vA);}',
}));
pts.renderOrder=2;pts.frustumCulled=false;par.add(pts);
let head=0;
const rockets=[],col=new V.Color();
function emit(x,y,z,vx,vy,vz,color,size,l,grav=3){
const i=head;head=(head+1)%N;const j=i*3;
p[j]=x;p[j+1]=y;p[j+2]=z;v[j]=vx;v[j+1]=vy;v[j+2]=vz;
col.set(color);c[j]=col.r;c[j+1]=col.g;c[j+2]=col.b;s[i]=size;life[i]=mx[i]=l;gr[i]=grav;a[i]=1;
}
const api={
u,
sparkle(pos,color='#ffd65e',n=30,sp=3,size=.35){
for(let k=0;k<n;k++){const d=new V.Vector3().randomDirection().multiplyScalar(sp*(.4+rnd()*.6));emit(pos.x,pos.y,pos.z,d.x,abs(d.y)+1,d.z,color,size*(.6+rnd()*.6),.7+rnd()*.7,4);}
},
burst(pos,colors,n=90){
const sp=3+rnd()*1.5;
for(let k=0;k<n;k++){const d=new V.Vector3().randomDirection().multiplyScalar(sp*(.85+rnd()*.15));emit(pos.x,pos.y,pos.z,d.x,d.y,d.z,colors[k%colors.length],.42,1.4+rnd()*.8,1.4);}
for(let k=0;k<14;k++)emit(pos.x,pos.y,pos.z,0,0,0,'#ffffff',1.6-k*.08,.25,0);
},
rocket(from,to,colors){rockets.push({p:from.clone(),to,v:to.clone().sub(from).multiplyScalar(1/1.1),t:1.1,colors});},
update(dt){
for(let r=rockets.length-1;r>=0;r--){
const k=rockets[r];k.t-=dt;k.p.addScaledVector(k.v,dt);
emit(k.p.x,k.p.y,k.p.z,(rnd()-.5)*.3,-.5,(rnd()-.5)*.3,'#ffd9a0',.3,.45,0);
if(k.t<=0){api.burst(k.to,k.colors);rockets.splice(r,1);api.onBoom&&api.onBoom();}
}
const dr=exp(-1.1*dt);
for(let i=0;i<N;i++){
if(life[i]<=0){if(a[i])a[i]=0;continue;}
const j=i*3;life[i]-=dt;
v[j]*=dr;v[j+1]=v[j+1]*dr-gr[i]*dt;v[j+2]*=dr;
p[j]+=v[j]*dt;p[j+1]+=v[j+1]*dt;p[j+2]+=v[j+2]*dt;
const f=life[i]/mx[i];a[i]=max(0,min(1,f*2.5))*(f<.35?(.6+.4*sin(life[i]*40)):1);
}
attrs.forEach((x)=>{x.needsUpdate=true;});
},
};
return api;
}
export function makeConfetti(cv){
const x=cv.getContext('2d'),ps=[];
const cols=['#ff6b8a','#ffc94d','#5ec8ff','#7ee08a','#b58cff','#ffffff'];
return{
burst(cx,cy,n=120){
for(let i=0;i<n;i++){const a=-PI/2+(rnd()-.5)*2.2,sp=6+rnd()*10;ps.push({x:cx,y:cy,vx:cos(a)*sp,vy:sin(a)*sp,r:rnd()*6,vr:(rnd()-.5)*.4,c:cols[i%6],w:6+rnd()*6,l:2.5+rnd()});}
},
update(dt){
const W=cv.width=cv.clientWidth*min(devicePixelRatio,2),H=cv.height=cv.clientHeight*min(devicePixelRatio,2);
if(!ps.length)return;
const k=W/cv.clientWidth;x.clearRect(0,0,W,H);
for(let i=ps.length-1;i>=0;i--){
const q=ps[i];q.l-=dt;q.vy+=22*dt;q.vx*=.99;q.x+=q.vx*dt*60;q.y+=q.vy*dt*60;q.r+=q.vr;
if(q.l<=0||q.y>H/k+20){ps.splice(i,1);continue;}
x.save();x.translate(q.x*k,q.y*k);x.rotate(q.r);x.scale(1,cos(q.r*2));x.fillStyle=q.c;x.globalAlpha=min(1,q.l);x.fillRect(-q.w*k/2,-q.w*k/4,q.w*k,q.w*k/2);x.restore();
}
},
};
}
export const Au={
c:null,sfx:true,mus:true,muted:false,
init(){
if(this.c){if(this.c.state==='suspended')this.c.resume();return;}
try{
const c=this.c=new(window.AudioContext||window.webkitAudioContext)();
this.out=c.createGain();this.out.connect(c.destination);
this.bus=c.createGain();this.bus.gain.value=.55;this.bus.connect(this.out);
this.mbus=c.createGain();this.mbus.gain.value=this.mus?.16:0;this.mbus.connect(this.out);
const d=c.createDelay();d.delayTime.value=.33;const fb=c.createGain();fb.gain.value=.35;const wet=c.createGain();wet.gain.value=.4;
this.mbus.connect(d);d.connect(fb);fb.connect(d);d.connect(wet);wet.connect(this.out);
this.music();
}catch(e){this.c=null;}
},
mute(m){this.muted=m;if(this.out)this.out.gain.value=m?0:1;},
setMusic(on){this.mus=on;if(this.mbus)this.mbus.gain.value=on?.16:0;},
tone(f,d=.15,type='sine',vol=.2,f2=0,at=0,bus){
const c=this.c;if(!c||(!this.sfx&&!bus))return;
const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();
o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);
o.connect(g);g.connect(bus||this.bus);o.start(t);o.stop(t+d+.05);
},
noise(d=.5,vol=.2,f1=400,f2=2000,at=0){
const c=this.c;if(!c||!this.sfx)return;
const t=c.currentTime+at,b=c.createBuffer(1,c.sampleRate*d,c.sampleRate),ch=b.getChannelData(0);
for(let i=0;i<ch.length;i++)ch[i]=rnd()*2-1;
const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();
s.buffer=b;fl.type='bandpass';fl.Q.value=1.2;fl.frequency.setValueAtTime(f1,t);fl.frequency.exponentialRampToValueAtTime(f2,t+d);
g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
s.connect(fl);fl.connect(g);g.connect(this.bus);s.start(t);
},
bell(f,at=0,vol=.12,bus){this.tone(f,1.2,'sine',vol,0,at,bus);this.tone(f*2.76,.5,'sine',vol*.3,0,at,bus);this.tone(f*5.4,.25,'sine',vol*.12,0,at,bus);},
pop(){this.tone(420,.12,'sine',.25,880);},
click(){this.tone(880,.05,'triangle',.12);},
coin(){this.tone(1318,.09,'square',.05);this.tone(1976,.22,'square',.05,0,.07);},
whoosh(){this.noise(.9,.3,300,2400);this.noise(.7,.12,1800,500,.25);},
jingle(){[784,988,1175,1568].forEach((f,i)=>this.bell(f,i*.11,.14));this.noise(.25,.05,6000,9000);this.noise(.25,.05,6000,9000,.22);},
boom(){this.noise(.8,.3,900,80);this.tone(90,.5,'sine',.25,40);for(let i=0;i<6;i++)this.noise(.06,.06,5000,7000,.15+rnd()*.4);},
fail(){this.tone(330,.25,'triangle',.14,200);},
music(){
const c=this.c,scale=[523,587,659,784,880,1046,1175,1318],bass=[262,220,175,196];
const mel=[0,2,4,2,5,4,2,1,0,2,4,7,6,4,3,2,3,4,2,0,1,2,4,5,4,2,1,2,0,-1,-1,-1];
let step=0,next=c.currentTime+.2;
setInterval(()=>{
if(c.state!=='running'){next=c.currentTime+.2;return;}
while(next<c.currentTime+.6){
const at=next-c.currentTime,m=mel[step%32];
if(m>=0)this.bell(scale[m],at,.09,this.mbus);
if(step%8===0)this.tone(bass[(step/8|0)%4],2.4,'sine',.07,0,at,this.mbus);
step++;next+=.36;
}
},150);
},
};
