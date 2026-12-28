/* Lantern Arena: the rules.
   Nothing in this file touches the page, so whole battles can run on their own (see test.js). */
const Engine=(()=>{
'use strict';

/* Kinds form a ring. Each beats the next one along, and Water beats Ember. Glow sits outside the ring. */
const RING=['Ember','Moss','Stone','Wind','Water'];
const spot=k=>RING.indexOf(k);
const edge=(a,b)=>spot(a)<0||spot(b)<0||a===b?1:(spot(a)+1)%5===spot(b)?1.5:(spot(b)+1)%5===spot(a)?.67:1;
const beats=k=>spot(k)<0?null:RING[(spot(k)+1)%5],fears=k=>spot(k)<0?null:RING[(spot(k)+4)%5];

/* Effects that sit on a tideling. "turns" counts that tideling's own turns. */
const STATUS={
  scorch:{n:'Scorched',turns:3,t:'Loses health at the start of each turn.'},
  soak:{n:'Soaked',turns:2,t:'Gains no spark at the start of its turn.'},
  tangle:{n:'Tangled',turns:2,t:'Slower, and cannot swap out.'},
  dizzy:{n:'Dizzy',turns:2,t:'Often misses, unless the strike is perfect.'},
  crack:{n:'Cracked',turns:3,t:'Takes a quarter more damage.'},
  mend:{n:'Mending',turns:3,good:1,t:'Heals at the start of each turn.'},
  bristle:{n:'Bristling',turns:3,good:1,t:'Returns a third of every hit.'},
  swift:{n:'Swift',turns:3,good:1,t:'Acts sooner.'}};

/* n name, k kind, p power, c spark cost, w wait before the next turn (1 is normal), s short note, fx picture.
   Everything else is an effect that perform() reads. */
const free=(n,k)=>({n,k,p:26,c:0,w:.85,gain:1,s:'builds spark',fx:'jab'}),MOVES={
  flick:free('Ember Flick','Ember'),splash:free('Splash Jab','Water'),snap:free('Leaf Snap','Moss'),nip:free('Air Nip','Wind'),kick:free('Grit Kick','Stone'),tap:free('Glimmer Tap','Glow'),

  coal:{n:'Hot Coal',k:'Ember',p:50,c:2,w:1,st:'scorch',s:'scorches',fx:'coal'},
  jet:{n:'Water Jet',k:'Water',p:50,c:2,w:1,st:'soak',s:'soaks',fx:'jet'},
  shard:{n:'Ice Shard',k:'Water',p:50,c:2,w:1,st:'crack',s:'cracks',fx:'shard'},
  frond:{n:'Frond Whip',k:'Moss',p:50,c:2,w:1,st:'tangle',s:'tangles',fx:'whip'},
  gust:{n:'Side Gust',k:'Wind',p:50,c:2,w:1,st:'dizzy',s:'makes dizzy',fx:'gust'},
  toss:{n:'Pebble Toss',k:'Stone',p:50,c:2,w:1,st:'crack',s:'cracks',fx:'toss'},
  beam:{n:'Moonbeam',k:'Glow',p:50,c:2,w:1,drain:.5,s:'drains health',fx:'beam'},

  stoke:{n:'Stoke',k:'Ember',c:1,w:.7,up:1,s:'attack up',fx:'aura'},
  iron:{n:'Iron Curl',k:'Ember',c:2,w:.8,shield:.28,s:'big shield',fx:'guard'},
  glaze:{n:'Warm Glaze',k:'Ember',c:2,w:.9,heal:.22,cure:1,s:'heals and cleanses',fx:'heal'},
  song:{n:'Tide Song',k:'Water',c:2,w:.7,self:'mend',s:'heals for 3 turns',fx:'heal'},
  thaw:{n:'Quick Thaw',k:'Water',c:1,w:.65,self:'swift',cure:1,s:'speed up, cleanses',fx:'aura'},
  dazzle:{n:'Dazzle',k:'Glow',c:1,w:.85,st:'dizzy',push:.15,s:'dizzies and delays',fx:'flash'},
  sap:{n:'Sweet Sap',k:'Moss',c:2,w:.7,self:'mend',s:'heals for 3 turns',fx:'heal'},
  quill:{n:'Bristle Up',k:'Moss',c:1,w:.65,self:'bristle',s:'returns damage',fx:'aura'},
  trim:{n:'Quick Trim',k:'Moss',c:1,w:.7,self:'swift',cure:1,s:'speed up, cleanses',fx:'aura'},
  dig:{n:'Dig In',k:'Stone',c:1,w:.7,shield:.18,s:'shield',fx:'guard'},
  hum:{n:'Low Hum',k:'Stone',c:1,w:.8,down:1,push:.25,s:'weakens and delays',fx:'call'},
  growl:{n:'Low Growl',k:'Stone',c:1,w:.8,down:1,st:'crack',s:'weakens and cracks',fx:'call'},
  tail:{n:'Tailwind',k:'Wind',c:1,w:.65,self:'swift',s:'speed up',fx:'aura'},
  wrap:{n:'Cloud Wrap',k:'Wind',c:1,w:.75,shield:.16,cure:1,s:'shields and cleanses',fx:'guard'},
  hush:{n:'Hush',k:'Glow',c:0,w:.9,steal:2,s:'steals 2 spark',fx:'steal'},

  pond:{n:'Pond Crash',k:'Water',p:99,c:4,w:1.1,push:.5,big:1,s:'delays the foe',fx:'wave'},
  chorus:{n:'Moon Chorus',k:'Water',p:92,c:4,w:.55,big:1,s:'very quick',fx:'chorus'},
  icicle:{n:'Icicle Storm',k:'Water',p:21,hits:5,c:4,w:1,big:1,s:'five hits',fx:'icicle'},
  roll:{n:'Furnace Roll',k:'Ember',p:92,c:4,w:1,vs:'scorch',big:1,s:'more on scorched foes',fx:'roll'},
  bellows:{n:'Bellows Blast',k:'Ember',p:28,c:3,all:1,w:1.1,big:1,s:'power per spark, uses all',fx:'blast'},
  kiln:{n:'Full Kiln',k:'Ember',p:136,c:5,w:1.35,big:1,s:'huge but slow',fx:'pillar'},
  bloom:{n:'Snooze Bloom',k:'Moss',p:88,c:4,w:1.1,drain:.5,big:1,s:'drains health',fx:'bloom'},
  rush:{n:'Thicket Rush',k:'Moss',p:130,c:4,w:1.15,recoil:.15,big:1,s:'hurts you a little',fx:'rush'},
  shear:{n:'Shear Storm',k:'Moss',p:36,hits:3,c:4,w:1.1,big:1,s:'three hits',fx:'shear'},
  tumble:{n:'Tumble Stack',k:'Stone',p:75,c:4,w:1.1,hurt:1,big:1,s:'more when hurt',fx:'tumble'},
  geode:{n:'Geode Crash',k:'Stone',p:132,c:5,w:1.35,big:1,s:'huge but slow',fx:'geode'},
  howl:{n:'Stone Howl',k:'Stone',p:95,c:4,w:1.1,down:1,big:1,s:'weakens the foe',fx:'howl'},
  dive:{n:'Skydive',k:'Wind',p:119,c:5,w:1,big:1,s:'huge',fx:'dive'},
  cyclone:{n:'Cyclone',k:'Wind',p:90,c:4,w:1.1,blow:1,big:1,s:'blows the foe out',fx:'cyclone'},
  skyfall:{n:'Skyfall',k:'Wind',p:97,c:4,w:1.15,shield:.14,big:1,s:'adds a shield',fx:'skyfall'},
  eclipse:{n:'Eclipse',k:'Glow',p:110,c:5,w:1.2,steal:2,big:1,s:'steals 2 spark',fx:'eclipse'},
  blackout:{n:'Blackout',k:'Glow',p:110,c:5,w:1.15,st:'dizzy',big:1,s:'makes dizzy',fx:'blackout'}};

/* Stats run from 1 to 10. */
const mon=(n,k,hp,atk,def,spd,mv)=>({n,k,hp,atk,def,spd,mv});
const MONS={
  lilybara:mon('Lilybara','Water',8,5,7,4,['splash','jet','song','pond']),
  lumibbit:mon('Lumibbit','Water',4,5,5,7,['splash','beam','dazzle','chorus']),
  frostoat:mon('Frostoat','Water',3,7,4,9,['splash','shard','thaw','icicle']),
  smoldrin:mon('Smoldrin','Ember',7,6,8,4,['flick','coal','iron','roll']),
  huffbelly:mon('Huffbelly','Ember',8,6,5,4,['flick','gust','stoke','bellows']),
  cindle:mon('Cindle','Ember',5,8,5,6,['flick','coal','glaze','kiln']),
  fernip:mon('Fernip','Moss',9,5,8,3,['snap','frond','sap','bloom']),
  thicketusk:mon('Thicketusk','Moss',8,8,5,4,['snap','frond','quill','rush']),
  hedgeron:mon('Hedgeron','Moss',4,7,4,7,['snap','jet','trim','shear']),
  cobbit:mon('Cobbit','Stone',6,6,8,5,['kick','toss','dig','tumble']),
  amethorn:mon('Amethorn','Stone',7,8,7,3,['kick','beam','hum','geode']),
  gargruff:mon('Gargruff','Stone',7,7,6,4,['kick','coal','growl','howl']),
  zephyrail:mon('Zephyrail','Wind',5,7,4,7,['nip','gust','tail','dive']),
  veilmoth:mon('Veilmoth','Wind',4,6,5,7,['nip','beam','dazzle','cyclone']),
  nimbaleen:mon('Nimbaleen','Wind',9,7,6,3,['nip','jet','wrap','skyfall']),
  gloamowl:mon('Gloamowl','Glow',6,6,4,5,['tap','beam','hush','eclipse']),
  murkmantle:mon('Murkmantle','Glow',7,7,5,5,['tap','beam','dazzle','blackout'])};

/* Charms are won in the cup and last for the whole run. */
const BASE={hp:1,atk:1,def:1,spd:1,start:2,quick:1,strong:1,wide:1,short:0,thorn:0,feast:0,breath:0};
const CHARMS={
  basket:{n:'Picnic Basket',t:'Your team has 12% more health.',m:{hp:1.12}},
  whet:{n:'Whetstone',t:'Your team has 8% more attack.',m:{atk:1.08}},
  wool:{n:'Wool Wrap',t:'Your team has 8% more defence.',m:{def:1.08}},
  vane:{n:'Fair Wind',t:'Your team is 7% faster.',m:{spd:1.07}},
  jar:{n:'Glow Jar',t:'Start each match with 2 more spark.',m:{start:2}},
  button:{n:'Lucky Button',t:'Strikes and blocks are easier to time.',m:{wide:1.35}},
  bell:{n:'Echo Bell',t:'Free moves hit 25% harder.',m:{quick:1.25}},
  lens:{n:'Storm Lens',t:'Strong hits do 15% more damage.',m:{strong:1.15}},
  salts:{n:'Smelling Salts',t:'Bad effects wear off one turn sooner.',m:{short:1}},
  locket:{n:'Thorn Locket',t:'Guarding sends back a third of the hit.',m:{thorn:.33}},
  ribbon:{n:'Harvest Ribbon',t:'Knocking out a foe heals you by a fifth.',m:{feast:.2}},
  breath:{n:'Second Breath',t:'Once a match, survive a knockout with 1 health.',m:{breath:1}}};
const ADD=new Set(['start','short','thorn','feast','breath']);
const charmed=(ids,o={})=>{const m={...BASE,...o};for(const id of ids)for(const [k,v] of Object.entries(CHARMS[id].m))m[k]=ADD.has(k)?m[k]+v:m[k]*v;return m};

/* ---------- Battle ---------- */
const MAX=6,scale=s=>.7+.06*s;
const now=s=>s.mons[s.a];
const alive=s=>s.mons.filter(m=>m.hp>0).length;
const wait=s=>{const u=now(s);return 100/(scale(MONS[u.id].spd)*s.m.spd*(u.st.swift?1.3:1)*(u.st.tangle?.75:1))};
const clear=u=>{u.st={};u.up=0;u.sh=0;u.gd=0;u.tired=0};
/* After this many turns the lanterns burn low, and every hit grows stronger. */
const LONG=28,heat=b=>1+.07*Math.max(0,b.n-LONG);
const copy=b=>({...b,s:b.s.map(s=>({...s,mons:s.mons.map(m=>({...m,st:{...m.st}}))}))});
const view=b=>({t:b.t,s:b.s.map(s=>({a:s.a,sp:s.sp,ck:s.ck,mons:s.mons.map(m=>({...m,st:{...m.st}}))}))});

/* teams: two lists of ids. mods: what each side's charms or difficulty change. */
function make(teams,mods=[{},{}]){
  const b={t:0,n:0,cur:-1,win:-1,s:teams.map((ids,i)=>{const m={...BASE,...mods[i]};
    return{m,a:0,sp:m.start,ck:0,need:0,saved:0,mons:ids.map(id=>{const hp=Math.round(156*scale(MONS[id].hp)*m.hp*(m.boss?.[id]||1));return{id,hp,max:hp,up:0,sh:0,gd:0,tired:0,st:{}}})}})};
  for(const s of b.s)s.ck=.5*wait(s);
  return b}

/* Start the next turn. Whoever has waited longest goes. */
function begin(b,quiet){
  const i=b.s[0].ck<=b.s[1].ck?0:1,s=b.s[i],u=now(s),ev=[],say=quiet?()=>{}:o=>ev.push({...o,s:i,v:view(b)});
  b.t=s.ck;b.cur=i;b.n++;u.gd=0;if(b.n===LONG)say({e:'low'});
  if(u.st.soak)say({e:'dry'});else if(s.sp<MAX){s.sp++;say({e:'spark'})}
  if(u.st.scorch){const d=Math.min(u.hp-1,Math.round(u.max*.05));u.hp-=d;if(d>0)say({e:'burn',d})}
  if(u.st.mend&&u.hp<u.max){const d=Math.min(u.max-u.hp,Math.round(u.max*.09));u.hp+=d;say({e:'heal',d})}
  return ev}

const options=b=>{const s=b.s[b.cur],u=now(s),out=[];
  MONS[u.id].mv.forEach((m,i)=>{if(MOVES[m].c<=s.sp)out.push({t:'move',i})});
  if(!u.tired)out.push({t:'guard'});                         // nobody can guard twice in a row
  if(!u.st.tangle)s.mons.forEach((m,i)=>{if(i!==s.a&&m.hp>0)out.push({t:'swap',to:i})});
  return out};

/* strike and block are 0 (missed the beat), 1 (good) or 2 (perfect). */
function damage(b,i,id,{strike=1,block=1}={},r=.5,spent=MOVES[id].c){
  const S=b.s[i],F=b.s[1-i],u=now(S),v=now(F),mv=MOVES[id],x=edge(mv.k,MONS[v.id].k);
  let p=mv.all?mv.p*spent:mv.p;
  if(mv.vs&&v.st[mv.vs])p*=1.5;
  if(mv.hurt)p*=2-u.hp/u.max;
  if(!mv.c)p*=S.m.quick;
  p*=scale(MONS[u.id].atk)*S.m.atk*(1+.2*u.up)/(scale(MONS[v.id].def)*F.m.def);
  p*=x>1?x*S.m.strong:x;
  p*=[1,1.12,1.25][strike]*[1,.87,.72][block]*(v.gd?.5:1)*(v.st.crack?1.25:1)*heat(b);
  return{d:Math.max(1,Math.round(p*(.94+r*.12))),x}}

/* Carry out one action and return a list of what happened, in order. */
function perform(b,a,tm={},rng=Math.random,quiet=false){
  const i=b.cur,j=1-i,S=b.s[i],F=b.s[j],u=now(S),v=now(F),ev=[],say=quiet?()=>{}:o=>ev.push({...o,v:view(b)});
  const had=Object.keys(u.st),fresh=new Set();let w=1;
  const heal=(m,s,d)=>{d=Math.min(m.max-m.hp,Math.round(d));if(d>0){m.hp+=d;say({e:'heal',s,d})}};
  u.tired=a.t==='guard'?1:0;
  if(a.t==='guard'){u.gd=1;w=.7;say({e:'guard',s:i})}
  else if(a.t==='swap'){clear(u);S.a=a.to;w=.8;say({e:'swap',s:i})}
  else{
    const id=MONS[u.id].mv[a.i],mv=MOVES[id],spent=mv.all?S.sp:mv.c;
    w=mv.w;S.sp-=spent;say({e:'use',s:i,mv:id});
    let ok=true,dealt=0;
    if(mv.p){
      if(u.st.dizzy&&(tm.strike??1)<2&&rng()<.4){ok=false;say({e:'miss',s:i})}
      for(let h=0;ok&&h<(mv.hits||1)&&v.hp>0;h++){
        const {d,x}=damage(b,i,id,tm,rng(),spent),sh=Math.min(v.sh,d);
        v.sh-=sh;v.hp=Math.max(0,v.hp-(d-sh));dealt+=d;
        const saved=v.hp<=0&&F.m.breath>0&&!F.saved;if(saved){v.hp=1;F.saved=1}
        say({e:'hit',s:j,d,x,sh,h,mv:id,gd:v.gd,strike:tm.strike??1,block:tm.block??1,saved});
        const back=(v.st.bristle?.33:0)+(v.gd?F.m.thorn:0),r=Math.min(u.hp-1,Math.round(d*back));
        if(back&&r>0){u.hp-=r;say({e:'sting',s:i,d:r})}
        if(saved)break}}
    if(ok){
      if(mv.gain&&S.sp<MAX){S.sp+=mv.gain;say({e:'spark',s:i})}
      if(mv.drain)heal(u,i,dealt*mv.drain);
      if(mv.recoil){const r=Math.min(u.hp-1,Math.round(dealt*mv.recoil));if(r>0){u.hp-=r;say({e:'recoil',s:i,d:r})}}
      if(mv.cure){for(const k in u.st)if(!STATUS[k].good)delete u.st[k];u.up=Math.max(0,u.up)}
      if(mv.heal)heal(u,i,u.max*mv.heal);
      if(mv.up){u.up=Math.min(3,u.up+mv.up);say({e:'up',s:i})}
      if(mv.shield){u.sh=Math.min(Math.round(u.max*.4),u.sh+Math.round(u.max*mv.shield));say({e:'shield',s:i})}
      if(mv.self){u.st[mv.self]=STATUS[mv.self].turns;fresh.add(mv.self);say({e:'status',s:i,st:mv.self})}
      if(v.hp>0){
        if(mv.st){v.st[mv.st]=Math.max(1,STATUS[mv.st].turns-F.m.short);say({e:'status',s:j,st:mv.st})}
        if(mv.down){v.up=Math.max(-2,v.up-mv.down);say({e:'down',s:j})}
        if(mv.push){F.ck+=mv.push*wait(F);say({e:'push',s:j})}
        if(mv.steal){const n=Math.min(F.sp,mv.steal);F.sp-=n;S.sp=Math.min(MAX,S.sp+n);say({e:'steal',s:j,n})}
        if(mv.blow&&alive(F)>1){const o=F.mons.map((m,k)=>k).filter(k=>k!==F.a&&F.mons[k].hp>0);clear(v);F.a=o[Math.floor(rng()*o.length)];say({e:'blow',s:j})}}}
    if(v.hp<=0){say({e:'faint',s:j});if(S.m.feast)heal(u,i,u.max*S.m.feast);if(alive(F))F.need=1;else b.win=i}}
  if(a.t!=='swap')for(const k of had)if(!fresh.has(k)&&u.st[k]&&--u.st[k]<=0)delete u.st[k];
  S.ck=b.t+w*wait(S);b.cur=-1;
  say({e:'done',s:i});
  return ev}

/* Send in a replacement after a knockout. */
function send(b,i,to){const s=b.s[i];s.a=to;s.need=0;s.ck=b.t+.5*wait(s);return view(b)}

/* Whose turns come next. Pass an action to see how it would change the order. */
function forecast(b,n=6,a=null){
  const out=[];let c=b;
  if(b.cur>=0){out.push(b.cur);c=copy(b);perform(c,a||{t:'move',i:0},{},()=>.5,true)}
  const ck=c.s.map(s=>s.ck),d=c.s.map(wait);
  while(out.length<n){const i=ck[0]<=ck[1]?0:1;out.push(i);ck[i]+=d[i]}
  return out}

/* ---------- Computer rival ---------- */
const WORTH={scorch:-.05,soak:-.06,tangle:-.045,dizzy:-.07,crack:-.05,mend:.075,bristle:.045,swift:.055};
const match=(a,b)=>{const x=k=>k>1?1:k<1?-1:0;return x(edge(a,b))-x(edge(b,a))};
function score(b,i){
  if(b.win>=0)return b.win===i?9:-9;
  const side=k=>{const s=b.s[k],u=now(s);let v=s.sp*.044+(s.sp>=4?.05:0);for(const m of s.mons)if(m.hp>0)v+=.4+.6*m.hp/m.max;
    if(u.hp>0){v+=.55*u.sh/u.max+u.up*.06+(u.gd?.02:0);for(const q in u.st)v+=WORTH[q]*u.st[q]}return v};
  const A=b.s[i],B=b.s[1-i],ka=MONS[now(A).id].k,kb=MONS[now(B).id].k;
  return side(i)-side(1-i)+(A.need||B.need?0:.07*match(ka,kb))+.05*Math.max(-1.5,Math.min(1.5,(B.ck-A.ck)/100))}
const bestIn=(b,i)=>{const s=b.s[i],foe=MONS[now(b.s[1-i]).id].k;let top=-9,at=0;s.mons.forEach((m,k)=>{if(m.hp<=0)return;const v=match(MONS[m.id].k,foe)*.5+m.hp/m.max;if(v>top){top=v;at=k}});return at};
const settle=b=>{for(const i of [0,1])if(b.s[i].need)send(b,i,bestIn(b,i));if(b.cur<0)begin(b,true)};
const HALF=()=>.5;
function look(b,i,deep){
  if(b.win>=0||deep<=0)return score(b,i);
  settle(b);const mine=b.cur===i;let top=mine?-99:99;
  for(const a of options(b)){const c=copy(b);perform(c,a,{},HALF,true);const v=look(c,i,deep-1);top=mine?Math.max(top,v):Math.min(top,v)}
  return top}
/* skill runs from 0 (guesses) to 1 (thinks three turns ahead). */
function choose(b,skill=.5,rng=Math.random){
  const i=b.cur,deep=skill<.3?0:skill<.7?1:2;let top=-99,pick=null;
  for(const a of options(b)){const c=copy(b);perform(c,a,{},HALF,true);const v=look(c,i,deep)+(rng()-.5)*(1-skill)*.55;if(v>top){top=v;pick=a}}
  return pick}
const reflex=(skill,rng=Math.random)=>{const r=rng();return r<.08+.34*skill?2:r<.5+.28*skill?1:0};

return{LONG,RING,STATUS,MOVES,MONS,CHARMS,BASE,MAX,edge,beats,fears,charmed,make,begin,options,perform,damage,send,forecast,view,copy,choose,bestIn,reflex,alive,now};
})();
if(typeof module!=='undefined')module.exports=Engine;
