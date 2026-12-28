'use strict';
/* All sound is made here as it plays: wind, birds, crickets, footsteps, bells, creature calls and quiet music. */
LW.Sound=(()=>{
let ac=null,out,sfx,amb,mus,rev,buf,N={},next=0,bar=0,birdT=2,ready=false;const on={sound:true,music:true};
const rnd=(a,b)=>a+Math.random()*(b-a);
function wake(){ // browsers only allow sound after a tap or key press
  if(ac){if(ac.state==='suspended')ac.resume();return}
  try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  out=ac.createDynamicsCompressor();out.threshold.value=-14;out.connect(ac.destination);const g=v=>{const n=ac.createGain();n.gain.value=v;n.connect(out);return n};sfx=g(.9);amb=g(0);mus=g(0);
  buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  // a soft valley echo
  const ir=ac.createBuffer(2,ac.sampleRate*2.6,ac.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,3.2)*.5}rev=ac.createConvolver();rev.buffer=ir;const rg=ac.createGain();rg.gain.value=.55;rev.connect(rg);rg.connect(out);
  const loop=(type,f,q,to)=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const v=ac.createGain();v.gain.value=0;s.connect(b);b.connect(v);v.connect(to);s.start(0,Math.random());return{v,b}};
  N.wind=loop('bandpass',420,.6,amb);N.leaf=loop('highpass',3200,.3,amb);N.lake=loop('lowpass',620,.4,amb);const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),cg=ac.createGain();o.type='triangle';o.frequency.value=4350;l.type='square';l.frequency.value=19;lg.gain.value=.5;cg.gain.value=0;l.connect(lg);const am=ac.createGain();am.gain.value=.5;lg.connect(am.gain);o.connect(am);am.connect(cg);cg.connect(amb);o.start();l.start();N.cricket={v:cg};
  ready=true;mix()}
const mix=()=>{if(!ready)return;const t=ac.currentTime;amb.gain.setTargetAtTime(on.sound?.8:0,t,.4);sfx.gain.setTargetAtTime(on.sound?.9:0,t,.05);mus.gain.setTargetAtTime(on.music?.85:0,t,.6)};
function tone(f,d,o={}){if(!ready)return;const{type='sine',to=f,v=.2,at=0,a=.006,echo=.25,dest=sfx,curve}=o,t=ac.currentTime+at,s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.setValueAtTime(Math.max(20,f),t);if(curve)curve.forEach(([k,q])=>s.frequency.linearRampToValueAtTime(Math.max(20,q),t+d*k));else if(to!==f)s.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(g);g.connect(dest);if(echo){const e=ac.createGain();e.gain.value=echo;g.connect(e);e.connect(rev)}s.start(t);s.stop(t+d+.05);return s}
function hiss(d,o={}){if(!ready)return;const{f=1000,to=f,q=1,type='bandpass',v=.2,at=0,a=.004,echo=.1}=o,t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(Math.max(30,to),t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(b);b.connect(g);g.connect(sfx);if(echo){const e=ac.createGain();e.gain.value=echo;g.connect(e);e.connect(rev)}s.start(t,Math.random()*1.5);s.stop(t+d+.05)}
const chime=(notes,gap=.09,v=.16)=>notes.forEach((n,i)=>{tone(n,.9,{v,at:i*gap,echo:.5});tone(n*2.76,.35,{v:v*.25,at:i*gap,echo:.4})});
const FX={
  tap(){tone(620,.07,{v:.09,echo:0});tone(930,.05,{v:.05,at:.012,echo:0})},back(){tone(480,.08,{v:.08,to:330,echo:0})},
  step(k){const g=k==='wood'?[180,.055,.12]:k==='path'?[900,.06,.075]:k==='wet'?[520,.11,.08]:[1500,.085,.045];if(k==='wood')tone(rnd(90,115),.09,{v:.10,echo:.05});hiss(g[1]*rnd(.8,1.3),{f:g[0]*rnd(.8,1.25),q:.8,v:g[2],echo:0})},
  bell(){const f=196;for(const[r,v,d]of[[.5,.10,5],[1,.26,4.2],[1.19,.14,3.2],[1.5,.07,2.6],[2,.16,2.4],[2.74,.08,1.5],[3.76,.05,.9],[5.4,.03,.5]])tone(f*r,d,{v,a:.003,echo:.6});hiss(.05,{f:3200,v:.12})},
  item(i=0){tone([784,880,1047,1175,1319][i%5],.5,{v:.12,echo:.4})},
  wind(){hiss(.34,{f:500,to:2100,q:1.1,v:.20})},throwIt(){hiss(.42,{f:420,to:1700,q:.9,v:.22});tone(300,.18,{v:.04,to:520,echo:0})},
  clink(v=1){for(const f of[2100,3370,5210])tone(f*rnd(.97,1.03),.22,{v:.055*v,echo:.2});hiss(.03,{f:4200,v:.08*v})},
  boom(){hiss(.55,{f:240,to:80,q:.6,v:.30,echo:.6});hiss(.8,{f:4600,q:.4,v:.045,at:.14,a:.05,echo:.4})},
  hit(){for(const f of[1568,2093,2637])tone(f,.5,{v:.08,echo:.5});hiss(.25,{f:3000,to:900,v:.16})},gather(){hiss(.9,{f:700,to:4200,q:2,v:.10});tone(420,.9,{v:.08,to:1680,echo:.6})},
  wobble(i){tone([392,440,494][i],.32,{type:'triangle',v:.16,echo:.4});FX.clink(.5)},free(){hiss(.35,{f:2600,to:500,v:.24});tone(700,.35,{type:'triangle',v:.12,to:220,echo:.4})},
  caught(){chime([523,659,784,1047,1319],.105,.17);tone(261,1.8,{v:.12,echo:.6})},level(){chime([523,659,784,1047],.12,.15);chime([659,784,1047,1319],.12,.10)},flee(){hiss(.5,{f:900,to:300,v:.18})},
  strike(big){hiss(big?.35:.14,{f:big?600:1300,to:big?120:400,q:.7,v:big?.42:.26});tone(big?150:210,big?.4:.16,{type:'triangle',v:big?.34:.18,to:55,echo:.2})},charge(){tone(180,.9,{type:'sawtooth',v:.05,to:520,echo:.3})},dodge(){hiss(.22,{f:700,to:2400,q:1.4,v:.18})},win(){chime([392,523,659,784,1047,1319],.12,.17)},lose(){chime([440,392,330,262],.2,.12)},perfect(){chime([1319,1760],.06,.10)}};
/* Each creature has its own voice. */
const CALL={
  lilybara(v){tone(980,.34,{v:.11*v,curve:[[.3,1250],[.7,900],[1,1100]],echo:.4});for(let i=0;i<7;i++)tone(95,.05,{type:'triangle',v:.10*v,at:.3+i*.06})},
  lumibbit(v){for(const[a,f]of[[0,520],[.17,760]]){const s=tone(f,.15,{type:'square',v:.045*v,at:a,to:f*1.35,echo:.5});tone(f*1.5,.13,{v:.06*v,at:a,to:f*2,echo:.5})}},
  frostoat(v){for(let i=0;i<5;i++)tone(rnd(1500,1900),.06,{type:'triangle',v:.10*v,at:i*.075,to:2300,echo:.3});tone(3140,.5,{v:.03*v,at:.4,echo:.8})},
  fernip(v){tone(330,.5,{v:.10*v,curve:[[.4,440],[1,300]],echo:.4});hiss(.3,{f:900,q:4,v:.05*v,at:.1})},
  thicketusk(v){for(const a of[0,.2,.36]){hiss(.16,{f:260,to:150,q:3,v:.5*v,at:a});tone(92,.15,{type:'sawtooth',v:.10*v,at:a,to:66,echo:.1})}},
  cobbit(v){for(const a of[0,.09,.22]){hiss(.035,{f:2100,q:5,v:.35*v,at:a});tone(840,.05,{type:'triangle',v:.08*v,at:a})}},
  amethorn(v){const s=tone(300,.8,{type:'sawtooth',v:.055*v,curve:[[.2,340],[.35,300],[.5,335],[.65,295],[.8,320],[1,260]],echo:.4});tone(1397,2.4,{v:.05*v,at:.15,echo:.9});tone(2093,2,{v:.03*v,at:.2,echo:.9})},
  smoldrin(v){for(let i=0;i<10;i++)hiss(.02,{f:rnd(1500,4500),q:3,v:.3*v*Math.random(),at:i*.05*Math.random()*2});tone(140,.5,{type:'triangle',v:.12*v,to:90})},
  zephyrail(v){tone(700,1.2,{v:.09*v,curve:[[.35,1180],[.7,980],[1,1500]],echo:.8});hiss(1,{f:1400,to:3000,q:3,v:.05*v})},
  veilmoth(v){for(let i=0;i<9;i++)hiss(.03,{f:1100,q:1,v:.10*v,at:i*.045});tone(2637,.7,{v:.03*v,at:.1,echo:.9})},
  gloamowl(v){tone(392,.26,{v:.15*v,curve:[[.3,420],[1,385]],echo:.7});tone(370,.75,{v:.17*v,at:.42,curve:[[.2,405],[.7,390],[1,350]],echo:.8})},
  huffbelly(v){hiss(.55,{f:300,to:900,q:1.2,v:.30*v});tone(82,.42,{type:'sawtooth',v:.10*v,at:.3,to:60,echo:.2});hiss(.4,{f:1600,to:500,q:1,v:.22*v,at:.5})},
  cindle(v){for(const[a,f]of[[0,1180],[.10,1560],[.20,1320]])tone(f,.26,{v:.10*v,at:a,to:f*.98,echo:.4});hiss(.3,{f:1900,q:.7,v:.06*v})},
  hedgeron(v){for(const a of[0,.16]){tone(470,.13,{type:'sawtooth',v:.07*v,at:a,to:360,echo:.4});hiss(.1,{f:3200,q:.8,v:.07*v,at:a})}},
  gargruff(v){for(const a of[0,.20]){tone(150,.17,{type:'sawtooth',v:.15*v,at:a,to:84,echo:.3});hiss(.13,{f:420,to:180,q:2,v:.45*v,at:a})}},
  murkmantle(v){tone(196,2.2,{v:.13*v,a:.3,curve:[[.4,262],[.7,233],[1,175]],echo:.9});tone(294,1.9,{v:.07*v,at:.3,a:.3,curve:[[.5,392],[1,277]],echo:.9})},
  nimbaleen(v){tone(110,4,{v:.24*v,a:.5,curve:[[.3,165],[.6,130],[1,196]],echo:.9});tone(220,3.4,{v:.12*v,at:.5,a:.5,curve:[[.4,330],[.8,294],[1,392]],echo:.9});tone(440,2.6,{v:.04*v,at:1.3,a:.4,to:587,echo:.9})}};
/* The sound of each kind being thrown, and landing. */
const CASTS={Ember(){hiss(.55,{f:500,to:1700,q:.7,v:.26});tone(120,.5,{type:'triangle',v:.10,to:210,echo:.2})},Water(){hiss(.6,{f:900,to:2600,q:.9,v:.22});for(let i=0;i<5;i++)tone(rnd(500,1100),.09,{v:.05,at:i*.07,to:rnd(900,1600)})},Moss(){for(let i=0;i<6;i++)hiss(.06,{f:rnd(1800,3800),q:1.4,v:.18,at:i*.06})},Stone(){for(let i=0;i<4;i++)hiss(.09,{f:rnd(160,340),q:1.4,v:.42,at:i*.11});tone(70,.5,{type:'triangle',v:.16,to:52,echo:.2})},Wind(){hiss(.75,{f:420,to:2400,q:1.6,v:.28})},Glow(){for(const[a,f]of[[0,523],[.1,784],[.2,1047]])tone(f,.7,{v:.08,at:a,echo:.7})}};
const cast=(k,big)=>{CASTS[k]?.();if(big)tone(98,1.1,{type:'triangle',v:.16,a:.2,to:196,echo:.5})};
const call=(id,v=1)=>{if(v>.02)CALL[id]?.(v)};
/* The band: drums, bass, plucked strings and a lead that makes up a new tune for every match. */
const mid=n=>440*Math.pow(2,(n-69)/12),SETS={menu:{bpm:84,root:50,ch:[0,-4,3,-2],scale:[0,3,5,7,10],drum:0,lead:.5},battle:{bpm:118,root:50,ch:[0,-2,-4,-5],scale:[0,3,5,7,10],drum:1,lead:1},final:{bpm:128,root:47,ch:[0,1,-4,-2],scale:[0,1,5,7,8],drum:1.25,lead:1}};let song=null,tune=null,st=0,tNext=0,heatUp=0;
const motif=()=>{let p=2+Math.random()*3|0;return Array.from({length:8},(_,i)=>{if(Math.random()<(i%2?.42:.16))return null;p=clamp(p+(Math.random()*5|0)-2,0,9);return p})};
function band(n){if(song===n)return;song=n;tune=n?[motif(),motif(),motif()]:null;st=0;tNext=0}
const hit=(at,f,v,d=.22)=>{tone(f,d,{v,to:f*.42,at,echo:.12,dest:mus,a:.002})},brush=(at,v,f=5200,d=.045)=>{if(!ready)return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=buf;b.type='highpass';b.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(b);b.connect(g);g.connect(mus);s.start(t,Math.random());s.stop(t+d+.02)};
function music(){if(!ready||!on.music||!song)return;const o=SETS[song],q=60/o.bpm/4;if(!tNext||tNext<ac.currentTime-.3){tNext=ac.currentTime+.08}
  while(tNext<ac.currentTime+.32){const at=tNext-ac.currentTime,s=st%16,b=(st>>4)%4,sec=(st>>6)%4,R=o.root+o.ch[b],D=o.drum;const deg=k=>R+12+o.scale[k%5]+12*Math.floor(k/5);
    if(D){if([0,6,8,14].includes(s)||heatUp&&s===11)hit(at,s%8?92:78,.42*D*(s===0?1.15:.85),.30);if(s===4||s===12)brush(at,.15*D,1500,.12);if(s%2===0)brush(at,s%4===2?.050:.026);if(sec===3&&b===3&&s>=8)hit(at,130+s*9,.22,.16);if([0,3,6,8,11,14].includes(s))tone(mid(R-12+(s===11?7:0)),q*2.2,{type:'triangle',v:.17,at,echo:0,dest:mus})}
    if(s%4===(D?2:0)||D&&s%4===0&&sec%2)tone(mid(deg((s/2+b)%5)),.7,{type:'triangle',v:D?.045:.10,at,echo:.6,dest:mus,a:.003});if(!D&&s===0){for(const k of[0,2,3])tone(mid(R+o.scale[k]),q*17,{type:'triangle',v:.045,at,a:.9,echo:.7,dest:mus})}
    if(s%2===0&&(D?sec!==1||b>1:b%2===1)){const m=tune[(sec===2?1:b===3?2:0)],k=m[s/2];if(k!==null){const f=mid(deg(k)+(D?0:12));tone(f,q*(D?3.2:7),{type:'triangle',v:.105*o.lead,at,a:.006,echo:.55,dest:mus});if(D)tone(f*2.003,q*1.6,{type:'sine',v:.030,at,echo:.4,dest:mus})}}
    st++;tNext+=q}}
/* w: wind 0 to 1, lake: closeness 0 to 1, wood: 0 to 1, night: 0 to 1. */
function world(dt,w,lake,wood,night){if(!ready)return;const t=ac.currentTime,k=.5+.5*Math.sin(t*.23)*Math.sin(t*.11+1);N.wind.v.gain.setTargetAtTime((.05+.13*k)*w,t,.6);N.wind.b.frequency.setTargetAtTime(330+260*k,t,.8);N.leaf.v.gain.setTargetAtTime(.012*w*(.4+wood)*(.4+k),t,.6);N.lake.v.gain.setTargetAtTime(.10*lake*(.7+.3*Math.sin(t*.9)),t,.5);N.cricket.v.gain.setTargetAtTime(.016*night*(1-lake*.3),t,1.5);
  birdT-=dt;if(birdT<0){birdT=rnd(1.2,5.5)*(night>.4?4:1);if(on.sound){const v=rnd(.012,.045)*(.5+wood*.6);if(night>.4){if(Math.random()<.4)tone(rnd(380,430),.5,{v,to:360,echo:.9})}else{const b=rnd(2100,4200),n=2+Math.random()*5|0,s=rnd(.07,.16),u=Math.random()<.5?1.25:.8;for(let i=0;i<n;i++)tone(b*rnd(.94,1.06),s*.9,{v,at:i*s,to:b*u,echo:.8})}}}music()}
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
return Object.assign({wake,mix,on,call,world,chime,band,heat:v=>{heatUp=v},cast,CASTS},FX)})();
