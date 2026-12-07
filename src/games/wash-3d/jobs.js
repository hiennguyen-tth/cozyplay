// Satisfying Wash 3D — procedural job models. Each b(B) builds with the helper API from game.js:
// bx box, cy cylinder, co cone, sp sphere, hs half-sphere, to torus, la lathe, tb tube, rod, g/e group push/pop, p(part)
// colour: hex or [hex, hex2, pattern(1 stripesY 2 dots 3 checker 4 stripesX 5 stripesZ), freq, metal, rough]
const Y=0xffd84a,O=0xff9a3c,R=0xff6b6b,PK=0xff9ec7,BL=0x5aa9ff,SB=0x8ccfff,TQ=0x3fcfc0,
MT=0x9be7c4,GN=0x6fcf7f,LV=0xb9a3ff,W=0xfffaf0,K=0x3d3852,BR=0xb57a50,WD=0xe0a868,
SK=0xffd2b0,GL=0xbfeaff,CH=[0xe6ebf2,0,0,6,1,.18],GD=[0xffc843,0,0,6,1,.22];
const P=Math.PI,H=P / 2;
const wheel=(B,x,y,z,r,t,c,hub)=>{B.to(r,t,c,x,y,z);B.cy(r*.72,r*.72,t*1.4,hub,x,y,z,H);};
export const JOBS=[
{n:'Rubber Duck',d:0,b(B){
B.p('Body');B.sp(.62,Y,0,.52,0).scale.set(1.2,.82,1);B.sp(.22,Y,-.66,.72,0).scale.set(1,.8,.7);
B.p('Head');B.sp(.38,Y,.42,1.12,0);
B.p('Beak');B.sp(.17,O,.8,1.06,0).scale.set(1.25,.45,1);
B.p('Eyes');B.sp(.065,K,.68,1.24,.17);B.sp(.065,K,.68,1.24,-.17);
B.p('Wings');for(const z of[.5,-.5])B.sp(.28,0xffc93c,-.08,.62,z).scale.set(1.3,.7,.45);
}},
{n:'Mailbox',d:0,b(B){
B.p('Post');B.bx(.2,1.05,.2,WD,0,.52,0);B.bx(.6,.08,.6,WD,0,.04,0);
B.p('Box');B.bx(1,.36,.52,BL,0,1.2,0);B.cy(.26,.26,1,BL,0,1.38,0,0,0,H);
B.p('Door');B.cy(.27,.27,.04,W,.5,1.38,0,0,0,H);B.bx(.04,.34,.54,W,.5,1.21,0);B.sp(.05,CH,.54,1.3,0);
B.p('Flag');B.bx(.04,.5,.06,R,.1,1.5,.3);B.bx(.04,.18,.26,R,.1,1.68,.4);
}},
{n:'Garden Gnome',d:1,b(B){
B.p('Boots');for(const z of[.15,-.15])B.sp(.18,BR,.1,.1,z).scale.set(1.35,.6,1);
B.p('Coat');B.la([.06,.08,.42,.14,.46,.5,.36,.86,.2,1.04],BL);B.cy(.455,.46,.09,K,0,.55,0);
B.bx(.12,.11,.05,Y,.45,.55,0,0,H);
B.p('Arms');for(const z of[.4,-.4])B.ca(.09,.3,BL,.12,.72,z,z>0?.5:-.5,0,.3);
B.p('Face');B.sp(.26,SK,0,1.15,0);B.sp(.08,PK,.25,1.13,0);
B.sp(.035,K,.22,1.22,.09);B.sp(.035,K,.22,1.22,-.09);
B.p('Beard');B.sp(.26,W,.1,.95,0).scale.set(.8,1.25,1.05);
B.p('Hat');B.co(.31,.8,R,-.04,1.62,0,0,0,.22);B.sp(.07,W,-.22,2.0,0);
}},
{n:'Toy Car',d:0,b(B){
B.p('Body');B.bx(1.7,.42,.9,[R,W,4,3.5],0,.44,0);
B.p('Cabin');B.bx(.86,.4,.78,W,-.12,.82,0);B.bx(.7,.26,.8,GL,-.12,.85,0);B.bx(.88,.26,.6,GL,-.12,.85,0);
B.p('Wheels');for(const x of[-.52,.52])for(const z of[-.44,.44])B.cy(.23,.23,.18,K,x,.23,z,H),B.cy(.12,.12,.2,CH,x,.23,z,H);
B.p('Lights');for(const z of[.27,-.27])B.sp(.07,Y,.85,.5,z);B.bx(.12,.12,.95,CH,.88,.3,0);B.bx(.12,.12,.95,CH,-.88,.3,0);
}},
{n:'Polka Teapot',d:3,b(B){
B.p('Pot');B.la([.02,0,.42,.03,.6,.25,.62,.46,.5,.68,.3,.78],[PK,W,2,7]);
B.p('Lid');B.la([.33,.76,.3,.86,.15,.93,.01,.95],PK);B.sp(.08,W,0,.99,0);
B.p('Spout');B.tb([[.48,.3,0],[.75,.38,0],[.86,.62,0],[.98,.74,0]],.07,PK);
B.p('Handle');B.to(.25,.055,PK,-.6,.44,0,0,0,H,P);
}},
{n:'Fire Hydrant',d:2,b(B){
B.p('Base');B.cy(.34,.38,.12,R,0,.06,0);
B.p('Body');B.cy(.26,.28,.78,R,0,.5,0);B.cy(.32,.32,.08,R,0,.9,0);B.sp(.27,R,0,.93,0);
B.p('Caps');B.cy(.06,.09,.12,Y,0,1.22,0);for(const s of[1,-1])B.cy(.09,.09,.22,Y,0,.62,s*.3,H);
B.cy(.13,.13,.2,Y,.3,.55,0,0,0,H);
}},
{n:'Birdhouse',d:1,b(B){
B.p('Pole');B.cy(.06,.07,1.05,WD,0,.52,0);B.cy(.3,.34,.08,WD,0,.04,0);
B.p('House');B.bx(.66,.62,.62,[MT,W,4,7],0,1.4,0);B.bx(.78,.06,.78,WD,0,1.07,0);
B.cy(.11,.11,.05,K,0,1.47,.31,H);B.rod([0,1.3,.3],[0,1.3,.45],.025,BR);
B.p('Roof');for(const s of[1,-1])B.bx(.86,.06,.5,R,0,1.84,s*.2,s*.75);
}},
{n:'Skateboard',d:0,b(B){
B.p('Stand');B.bx(.9,.08,.5,WD,0,.04,0);B.bx(.12,.6,.12,WD,0,.36,0);
B.g(0,.74,0,.45,0,0);
B.p('Deck');B.bx(1.5,.06,.55,[TQ,PK,4,4],0,0,0);for(const s of[1,-1])B.bx(.32,.06,.55,TQ,s*.9,.05,0,0,0,s*.3);
B.p('Wheels');for(const x of[-.55,.55]){B.bx(.12,.08,.4,CH,x,-.08,0);for(const z of[-.22,.22])B.cy(.07,.07,.08,Y,x,-.14,z,H);}
B.e();
}},
{n:'Watering Can',d:1,b(B){
B.p('Can');B.cy(.38,.42,.62,[GN,W,2,7],0,.32,0);B.cy(.2,.22,.06,GN,0,.66,0);
B.p('Spout');B.tb([[.3,.2,0],[.6,.45,0],[.92,.85,0]],.05,GN);B.co(.12,.16,Y,.95,.9,0,0,0,-.6);
B.p('Handle');B.to(.3,.045,Y,-.05,.62,0,0,0,0,P);
}},
{n:'Robot Toy',d:2,b(B){
B.p('Legs');for(const z of[.17,-.17])B.bx(.22,.42,.22,LV,0,.21,z);
B.p('Body');B.bx(.7,.62,.5,[SB,W,3,6],0,.72,0);B.bx(.06,.3,.3,Y,.35,.72,0);
B.p('Arms');for(const z of[.36,-.36])B.ca(.08,.4,LV,0,.72,z,z>0?-.3:.3);
B.p('Head');B.bx(.5,.4,.44,LV,0,1.25,0);for(const z of[.11,-.11])B.sp(.07,W,.24,1.28,z);
B.rod([0,1.45,0],[0,1.65,0],.025,CH);B.sp(.07,PK,0,1.68,0);
}},
{n:'Toy Rocket',d:3,b(B){
B.p('Hull');B.la([.01,.12,.3,.2,.38,.62,.35,1.12,.2,1.48,.01,1.7],[W,R,1,4]);
B.p('Fins');for(let i=0;i<3;i++){B.g(0,0,0,0,i*2.094,0);B.bx(.32,.44,.06,R,.42,.3,0);B.e();}
B.p('Window');B.cy(.13,.13,.06,GL,0,1.0,.35,H);B.to(.13,.03,CH,0,1.0,.37);
B.p('Nozzle');B.cy(.22,.14,.14,CH,0,.1,0);
}},
{n:'Bicycle',d:0,b(B){
B.p('Wheels');for(const x of[-.66,.66]){B.to(.44,.045,K,x,.47,0);B.to(.4,.015,CH,x,.47,0);B.cy(.06,.06,.1,CH,x,.47,0,H);
for(let a=0;a<3;a++)B.rod([x+Math.cos(a)*.4,.47+Math.sin(a)*.4,0],[x-Math.cos(a)*.4,.47-Math.sin(a)*.4,0],.008,CH);}
B.p('Frame');const F=TQ,r=.035;
B.rod([-.66,.47,0],[-.2,1.0,0],r,F);B.rod([-.2,1.0,0],[0,.45,0],r,F);B.rod([0,.45,0],[-.66,.47,0],r,F);
B.rod([-.2,.98,0],[.44,1.0,0],r,F);B.rod([.44,.94,0],[0,.45,0],r,F);B.rod([.42,1.18,0],[.66,.47,0],r,F);
B.p('Seat');B.sp(.13,K,-.24,1.08,0).scale.set(1.6,.45,.9);
B.p('Handlebar');B.cy(.03,.03,.6,CH,.42,1.2,0,H);for(const z of[.3,-.3])B.cy(.04,.04,.14,PK,.42,1.2,z,H);
B.p('Basket');B.bx(.34,.24,.38,WD,.7,1.12,0);
B.p('Pedals');B.cy(.12,.12,.03,CH,0,.45,.06,H);B.bx(.12,.03,.08,K,.1,.35,.12);
}},
{n:'Kick Scooter',d:0,b(B){
B.p('Deck');B.bx(1.15,.08,.32,[PK,W,4,5],-.05,.2,0);B.bx(.32,.05,.3,PK,-.6,.3,0,0,0,.3);
B.p('Wheels');for(const x of[-.6,.56])B.cy(.13,.13,.08,W,x,.13,0,H),B.cy(.06,.06,.1,CH,x,.13,0,H);
B.p('Stem');B.rod([.56,.15,0],[.46,1.25,0],.035,CH);B.cy(.03,.03,.62,K,.46,1.25,0,H);
B.p('Grips');for(const z of[.3,-.3])B.cy(.045,.045,.14,Y,.46,1.25,z,H);
}},
{n:'Lantern',d:3,b(B){
B.p('Base');B.cy(.36,.4,.12,K,0,.06,0,0,H / 2,0,4);
B.p('Glass');B.cy(.32,.32,.62,0xfff1a8,0,.45,0,0,H / 2,0,4);
B.p('Frame');for(let i=0;i<4;i++){const a=i*H;B.rod([Math.cos(a)*.32,.12,Math.sin(a)*.32],[Math.cos(a)*.32,.78,Math.sin(a)*.32],.03,K);}
B.p('Roof');B.co(.44,.32,TQ,0,.94,0,0,H / 2,0,4);B.to(.1,.03,K,0,1.16,0);
}},
{n:'Garden Bench',d:1,b(B){
B.p('Seat');for(let i=0;i<4;i++)B.bx(1.9,.06,.14,WD,0,.5,.24-i*.16);
B.p('Backrest');for(let i=0;i<3;i++)B.bx(1.9,.12,.05,WD,0,.72+i*.17,-.33,-.15);
B.p('Frame');for(const x of[-.85,.85]){B.bx(.08,.5,.5,[TQ,0,0,1,.2,.4],x,.25,0);B.bx(.08,.5,.06,TQ,x,.9,-.36,-.15);B.bx(.08,.06,.5,TQ,x,.72,0);}
}},
{n:'Wheelbarrow',d:0,b(B){
B.p('Tray');B.cy(.6,.4,.38,GN,0,.72,0,0,H / 2,0,4).scale.set(1.25,1,.9);
B.p('Wheel');wheel(B,.78,.26,0,.2,.08,K,Y);
B.p('Handles');for(const z of[.3,-.3]){B.rod([.75,.26,z*.4],[-1.05,.66,z],.03,WD);B.cy(.045,.045,.18,R,-1.05,.66,z,0,0,H-.2);
B.rod([-.35,.56,z*.9],[-.42,0,z*.9],.028,WD);}
}},
{n:'Cat Statue',d:1,b(B){
B.p('Pedestal');B.bx(.86,.32,.86,W,0,.16,0);B.bx(.72,.1,.72,W,0,.37,0);
B.p('Cat');const S=LV;B.sp(.36,S,0,.74,0).scale.set(.95,1.1,.85);B.sp(.26,S,.05,1.2,0);
for(const z of[.13,-.13])B.co(.08,.17,S,.03,1.44,z,z*1.5);B.to(.24,.055,S,-.32,.62,0,0,0,P,P);
B.p('Face');for(const z of[.09,-.09])B.sp(.035,K,.29,1.25,z);B.sp(.03,PK,.31,1.18,0);
}},
{n:'BBQ Grill',d:3,b(B){
B.p('Kettle');B.hs(.5,R,0,.95,0,1);B.hs(.5,R,0,.95,0,0);B.to(.5,.025,CH,0,.95,0,H);
B.cy(.08,.08,.08,K,0,1.47,0);B.cy(.03,.03,.3,K,0,1.5,0,H);
B.p('Legs');for(let i=0;i<3;i++){const a=i*2.094;B.rod([Math.cos(a)*.3,.6,Math.sin(a)*.3],[Math.cos(a)*.5,0,Math.sin(a)*.5],.03,CH);}
B.p('Wheels');wheel(B,.5,.1,0,.09,.04,K,W);
B.p('Shelf');B.bx(.6,.04,.6,WD,0,.3,0);
}},
{n:'Sail Boat',d:1,b(B){
B.p('Cradle');for(const x of[-.5,.5])B.bx(.14,.28,.6,WD,x,.14,0);
B.p('Hull');B.hs(.6,[BL,W,1,9],0,.58,0,0).scale.set(1.85,.85,.95);B.cy(.6,.6,.06,WD,0,.58,0).scale.set(1.85,1,.95);
B.p('Cabin');B.bx(.56,.3,.56,W,-.25,.76,0);B.bx(.66,.06,.66,R,-.25,.93,0);
B.p('Mast');B.cy(.03,.035,1.2,WD,.2,1.2,0);B.bx(.04,.3,.02,Y,.38,1.68,0).scale.set(1,1,1);
B.co(.4,.85,W,.36,1.2,0,0,0,0,3).scale.set(1,1,.15);
}},
{n:'Toy Tractor',d:0,b(B){
B.p('Body');B.bx(1.0,.38,.56,GN,.25,.66,0);B.bx(.56,.3,.5,GN,.48,.9,0);
B.p('Cabin');B.bx(.5,.08,.7,Y,-.3,1.32,0);for(const x of[-.52,-.08])for(const z of[.3,-.3])B.rod([x,.8,z],[x,1.3,z],.03,Y);
B.bx(.5,.3,.56,GN,-.3,.66,0);B.bx(.16,.12,.3,K,-.3,.88,0);
B.p('Wheels');for(const z of[.44,-.44]){B.cy(.42,.42,.24,K,-.3,.42,z,H);B.cy(.22,.22,.26,Y,-.3,.42,z,H);
B.cy(.22,.22,.16,K,.6,.22,z*.9,H);B.cy(.11,.11,.18,Y,.6,.22,z*.9,H);}
B.p('Exhaust');B.cy(.04,.04,.45,CH,.6,1.2,.15);
}},
{n:'Treehouse',d:1,b(B){
B.p('Trunk');B.cy(.17,.26,1.3,BR,0,.65,0);
B.p('Deck');B.bx(1.1,.08,1.1,WD,0,1.16,0);
B.p('Cabin');B.bx(.72,.56,.62,[Y,W,4,6],0,1.48,0);B.bx(.2,.32,.04,BR,.1,1.36,.31);B.bx(.18,.18,.04,SB,-.18,1.5,.31);
B.p('Roof');B.co(.62,.45,R,0,1.98,0,0,H / 2,0,4);
B.p('Leaves');for(const[x,y,z,r]of[[.6,1.95,-.35,.36],[-.55,1.8,-.4,.32],[.45,2.3,.1,.26]])B.sp(r,GN,x,y,z);
B.p('Ladder');for(const x of[.42,.62])B.rod([x,0,.55],[x,1.14,.55],.025,WD);for(let i=1;i<6;i++)B.rod([.42,i*.19,.55],[.62,i*.19,.55],.02,WD);
}},
{n:'Vintage Car',d:2,b(B){
B.p('Body');B.bx(1.9,.36,.78,[TQ,W,4,4],0,.58,0);B.bx(.7,.2,.7,TQ,.55,.8,0);
B.p('Fenders');for(const x of[-.62,.62])for(const z of[.36,-.36])B.hs(.3,TQ,x,.46,z,1).scale.set(1,.9,.55);
B.p('Cabin');B.bx(.86,.46,.74,W,-.35,.98,0);B.bx(.7,.26,.76,GL,-.35,1.02,0);B.bx(.88,.26,.6,GL,-.35,1.02,0);B.bx(.96,.06,.8,TQ,-.35,1.23,0);
B.p('Wheels');for(const x of[-.62,.62])for(const z of[.36,-.36])wheel(B,x,.25,z,.2,.08,K,W);
B.p('Chrome');B.bx(.06,.3,.42,CH,.96,.6,0);for(const z of[.26,-.26])B.sp(.1,CH,.92,.86,z);
B.bx(.1,.1,.86,CH,1.0,.4,0);B.bx(.1,.1,.86,CH,-1.0,.4,0);
}},
{n:'Golden Trophy',d:3,b(B){
B.p('Base');B.bx(.7,.26,.7,K,0,.13,0);B.bx(.56,.12,.56,W,0,.32,0);
B.p('Cup');B.la([.18,.38,.08,.5,.06,.8,.12,.9,.36,1.0,.46,1.3,.5,1.6,.02,1.62],GD);
B.p('Handles');for(const s of[1,-1])B.to(.2,.04,GD,s*.5,1.3,0,0,0,s>0?-H:H,P);
B.p('Star');B.sp(.12,Y,0,1.0,.1).scale.set(1,1,.3);
}},
];
