let ac,out,sfx,mus,noiseBuf,musT,step=0;
let st={s:true,m:true,muted:false};
function init(){
if(ac){if(ac.state==='suspended')ac.resume();return}
try{
ac=new(window.AudioContext||window.webkitAudioContext)();
out=ac.createGain();out.connect(ac.destination);
sfx=ac.createGain();sfx.gain.value=.9;sfx.connect(out);
let lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2200;lp.connect(out);
mus=ac.createGain();mus.gain.value=0;mus.connect(lp);
noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
let d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
apply();musT=setInterval(tickMusic,250);
}catch(e){ac=null}
}
function apply(){
if(!ac)return;
out.gain.value=st.muted?0:1;sfx.gain.value=st.s?.9:0;
mus.gain.setTargetAtTime(st.m?.5:0,ac.currentTime,.4);
}
function tone(f,d,type='sine',v=.2,t0=0,f2,dest=sfx){
if(!ac||(dest===sfx&&!st.s))return;
let t=ac.currentTime+t0,o=ac.createOscillator(),g=ac.createGain();
o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+d);
o.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.05);
}
let CH=[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]],PENT=[72,74,76,79,81,84];
let hz=n=>440*2**((n-69)/12);
function tickMusic(){
if(!ac||!st.m||st.muted||ac.state!=='running')return;
let bar=(step>>4)%4,s=step%16;
if(s===0)CH[bar].forEach((n,i)=>tone(hz(n),3.6,'triangle',.05,i*.03,0,mus));
if(s===0||s===8)tone(hz(CH[bar][0]-12),1.6,'sine',.08,0,0,mus);
if((s%4===2&&Math.random()<.45)||s===6)tone(hz(PENT[Math.random()*6|0]),.7,'sine',.035,0,0,mus);
step++;
}
export let Sfx={
init,st,
set(k,v){st[k]=v;apply()},
pop(){tone(420,.13,'sine',.22,0,880)},
click(){tone(900,.05,'triangle',.08)},
coin(){tone(1320,.07,'square',.05);tone(1980,.16,'square',.05,.06)},
sparkle(){[1568,2093,2637].forEach((f,i)=>tone(f,.25,'sine',.07,i*.06))},
jingle(){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.4,'triangle',.14,i*.09))},
fail(){tone(330,.3,'triangle',.12,0,180)},
meow(){
if(!ac||!st.s)return;let t=ac.currentTime,o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),p=.9+Math.random()*.4;
o.type='sawtooth';o.frequency.setValueAtTime(480*p,t);o.frequency.linearRampToValueAtTime(720*p,t+.15);o.frequency.linearRampToValueAtTime(420*p,t+.45);
f.type='bandpass';f.Q.value=4;f.frequency.setValueAtTime(900,t);f.frequency.linearRampToValueAtTime(1800,t+.18);f.frequency.linearRampToValueAtTime(800,t+.45);
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.05);g.gain.exponentialRampToValueAtTime(.001,t+.5);
o.connect(f);f.connect(g);g.connect(sfx);o.start(t);o.stop(t+.55);
},
purr(){
if(!ac||!st.s)return;let t=ac.currentTime,s=ac.createBufferSource(),lp=ac.createBiquadFilter(),g=ac.createGain(),am=ac.createGain(),lfo=ac.createOscillator();
s.buffer=noiseBuf;s.loop=true;lp.type='lowpass';lp.frequency.value=220;
lfo.frequency.value=26;lfo.connect(am.gain);am.gain.value=.5;
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.9,t+.15);g.gain.setValueAtTime(.9,t+1.1);g.gain.exponentialRampToValueAtTime(.001,t+1.6);
s.connect(lp);lp.connect(am);am.connect(g);g.connect(sfx);s.start(t);lfo.start(t);s.stop(t+1.7);lfo.stop(t+1.7);
},
};
