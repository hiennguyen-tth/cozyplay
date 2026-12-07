// Camo Critter — WebAudio synth SFX + procedural music (calm hide theme / suspense seek theme).
const{floor,max,pow,random}=Math;
let ac,master,sfx,mus,nb,timer,mode=null,nextT=0,step=0;
const st={sound:true,music:true,muted:false};
function tone(f,d,o={}){
 if(!ac||!st.sound&&!o.m)return;
 const t=ac.currentTime+(o.at||0),os=ac.createOscillator(),g=ac.createGain();
 os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);
 if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+d);
 g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(o.v||.2,t+(o.a||.006));g.gain.exponentialRampToValueAtTime(.0001,t+d);
 os.connect(g).connect(o.m?mus:sfx);os.start(t);os.stop(t+d+.05);
}
function noise(d,o={}){
 if(!ac||!st.sound)return;
 const t=ac.currentTime+(o.at||0),s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
 s.buffer=nb;f.type=o.type||'lowpass';f.frequency.setValueAtTime(o.f||1200,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+d);f.Q.value=o.q||1;
 g.gain.setValueAtTime(o.v||.2,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 s.connect(f).connect(g).connect(sfx);s.start(t);s.stop(t+d+.05);
}
const SFX={
 pop:()=>tone(520,.14,{to:1100,v:.2}),
 click:()=>tone(880,.06,{type:'triangle',v:.12}),
 hop:()=>{tone(320,.2,{to:760,v:.13});noise(.16,{f:1800,v:.04,type:'bandpass'});},
 land:()=>tone(200,.12,{to:90,v:.22}),
 splat:()=>{noise(.3,{f:1400,to:180,v:.35});tone(240,.16,{to:110,type:'triangle',v:.16});tone(900,.08,{to:1400,v:.06,at:.05});},
 drop:()=>{tone(1250,.12,{to:520,v:.16});tone(700,.1,{at:.1,to:1050,v:.1});},
 tick:()=>tone(1500,.05,{type:'square',v:.04}),
 heart:()=>{tone(62,.14,{v:.55});tone(55,.14,{at:.17,v:.38});},
 alert:()=>{tone(880,.1,{type:'square',v:.06});tone(1320,.16,{at:.1,type:'square',v:.06});},
 caught:()=>[659,523,392,262].forEach((f,i)=>tone(f,.22,{at:i*.13,type:'sawtooth',v:.07})),
 win:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.3,{at:i*.09,type:'triangle',v:.14})),
 star:(i=0)=>{tone(880*pow(1.26,i),.3,{type:'triangle',v:.14});tone(1760*pow(1.26,i),.2,{at:.04,v:.05});},
 coin:()=>{tone(1320,.08,{type:'square',v:.05});tone(1760,.18,{at:.07,type:'square',v:.05});},
 phew:()=>tone(760,.45,{to:300,v:.12}),
 whoosh:()=>noise(.35,{f:500,to:3200,type:'bandpass',v:.14,q:2}),
 go:()=>{tone(392,.15,{type:'triangle',v:.12});tone(523,.3,{at:.14,type:'triangle',v:.14});},
};
const CALM=[523,587,659,784,880,1047],TENSE=[220,233,262,311,330];
function sched(){
 if(!ac||!mode||!st.music||st.muted){if(ac)nextT=ac.currentTime+.1;return;}
 const bpm=mode==='seek'?84:100,sp=60/bpm/2;
 while(nextT<ac.currentTime+.3){
  const at=max(0,nextT-ac.currentTime),s=step%16;
  if(mode==='seek'){
   if(s%4===0)tone(s%8?98:73,.35,{at,v:.16,m:1});
   if(s%2===1)tone(1200,.03,{at,type:'triangle',v:.012,m:1});
   if([3,6,11,14].includes(s))tone(TENSE[(step*7+s)%5]*2,.5,{at,type:'triangle',v:.028,m:1,a:.05});
  }else{
   const ch=floor(step/16)%4,roots=[131,110,147,98];
   if(s%8===0)tone(roots[ch],.9,{at,type:'triangle',v:.06,m:1,a:.03});
   if(s%2===0||s===7)tone(CALM[(s*3+ch*2)%6]*(s>11?1:.5),.32,{at,type:'triangle',v:.035,m:1});
  }
  nextT+=sp;step++;
 }
}
export const Sfx={
 unlock(){
  try{
   if(!ac){
    ac=new(window.AudioContext||window.webkitAudioContext)();
    master=ac.createGain();sfx=ac.createGain();mus=ac.createGain();mus.gain.value=.6;
    sfx.connect(master);mus.connect(master);master.connect(ac.destination);
    nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=random()*2-1;
    nextT=ac.currentTime;timer=setInterval(sched,100);Sfx.apply();
   }
   if(ac.state==='suspended'&&!st.muted)ac.resume();
  }catch(e){ac=null;}
 },
 play(n,a){try{SFX[n]&&SFX[n](a);}catch(e){/* audio optional */}},
 set(sound,music){st.sound=sound;st.music=music;Sfx.apply();},
 mute(b){st.muted=b;Sfx.apply();},
 apply(){if(master)master.gain.value=st.muted?0:1;if(mus)mus.gain.value=st.music?.6:0;},
 suspend(b){try{if(ac)b?ac.suspend():(!st.muted&&ac.resume());}catch(e){/* ignore */}},
 music(m){if(m!==mode){mode=m;step=0;}},
};
