'use strict';
/* One match, from the first bow to the last lantern. */
LW.Fight=(()=>{
const E=Engine,Fx=LW.Fx,St=LW.Stage,S=LW.Sound,SP=LW.Species,wait=s=>Fx.wait(s);let F=null;
/* Bring every fighter to a similar height, so a frog can face a ram. */
const fit=id=>id==='nimbaleen'?.17:id==='murkmantle'?.80:clamp(1.02/SP[id].h,.84,1.62),radius=c=>c.sp.r*c.size/(c.sp.scale||1);
const act=i=>F.V.s[i].mons[F.V.s[i].a],nm=i=>SP[act(i).id].n,own=i=>F.human[1]&&F.human[0]?`Player ${i?'two':'one'}’s ${nm(i)}`:i?'The rival’s '+nm(i):nm(i);
/* When both teams bring the same creature, the right-hand one wears its other colours. */
const alt=(i,id)=>i===1&&F.teams[0].includes(id);
const TT={jab:.72,coal:1.05,jet:1.0,shard:1.0,whip:.95,gust:.95,toss:1.0,beam:1.05,wave:1.45,chorus:1.1,icicle:1.25,roll:1.25,blast:1.35,pillar:1.5,bloom:1.4,rush:1.25,shear:1.3,tumble:1.25,geode:1.5,howl:1.3,dive:1.45,cyclone:1.45,skyfall:1.5,eclipse:1.6,blackout:1.55};
function make(i){const id=act(i).id,c=LW.Critters.make(id,{near:true,alt:alt(i,id),size:fit(id)});if(id==='nimbaleen')c.high=5.4;F.c[i]?.dispose();F.c[i]=c;LW.scene.add(c.g);stand();return c}
function stand(){const[a,b]=F.c;if(!a&&!b)return;const ra=a?radius(a):.4,rb=b?radius(b):.4,sep=clamp(ra+rb+1.75,2.9,4.4),tall=LW.cam.aspect<.85;F.sep=sep;F.big=Math.max(...F.c.map(c=>c?c.height+(c.sp.fly?.55:0):.8));
  F.c.forEach((c,i)=>{if(!c)return;const s=i?1:-1,p=St.spot(s*sep/2*(tall?.70:1),tall?s*sep*.33:0);c.g.position.copy(p);if(c.sp.fly)c.g.position.y=Math.max(p.y,0)});
  F.c.forEach((c,i)=>{if(c)c.g.rotation.y=Math.atan2(Math.cos(St.now.a),-Math.sin(St.now.a))+(i?Math.PI:0)});
  if(a&&b){a.g.rotation.y=Math.atan2(b.g.position.x-a.g.position.x,b.g.position.z-a.g.position.z);b.g.rotation.y=a.g.rotation.y+Math.PI;a.reach=(sep-ra*.6-rb*.7)/a.sp.r;b.reach=(sep-rb*.6-ra*.7)/b.sp.r}St.placeMen(sep)}
const wide=(o={})=>St.wide(F.sep,F.big,o);
/* Lean the camera towards one side. */
const lean=(i,o={})=>{const t=LW.cam.aspect<.85;wide({near:t?.94:.80,x:(i?1:-1)*F.sep*.15,lx:(i?1:-1)*F.sep*(t?.08:.12),...o})};

/* ---------- The beat: tap when the light fills the ring ---------- */
function tap(side){const b=F?.beat;if(!b||b.t<b.T*.34)return false;const k=b.by===side?'strike':'block';if(!F.human[side]||b.res[k]>=0)return false;const d=Math.abs(b.t-b.T),w=F.b.s[side].m.wide*(LW.S.easy?1.5:1),q=d<=.075*w?2:d<=.175*w?1:0;b.res[k]=q;b.at[k]=b.t;if(q===2)F.stats.perfect+=side===0?1:0;q===2?S.perfect():q?S.tap():S.back();LW.UI.mark(side,q,k,b.t<b.T);return true}
async function swing(i,id){const mv=E.MOVES[id],T=TT[mv.fx]||1,A=F.c[i],B=F.c[1-i];F.beat={t:0,T,by:i,to:1-i,res:{strike:-1,block:-1},at:{},auto:LW.S.taps===0};const b=F.beat;Fx.CAST[mv.fx](A,B,T,mv.k,mv.hits);S.cast(mv.k,mv.big);St.pose(i,'point',.9);LW.UI.beatText();
  await wait(T);for(let n=0;n<9&&!b.auto&&(F.human[i]&&b.res.strike<0||F.human[1-i]&&b.res.block<0);n++)await wait(.02);
  const pick=(k,s)=>b.auto&&F.human[s]?1:b.res[k]>=0?b.res[k]:F.human[s]?0:E.reflex(F.skill[s]),r={strike:pick('strike',i),block:pick('block',1-i)};F.beat=null;return r}

/* ---------- Telling the story of a turn ---------- */
const see=e=>{F.V=e.v;LW.UI.hud()},line=t=>LW.UI.line(t);
const SAY={scorch:n=>`${n} is scorched.`,soak:n=>`${n} is soaked and will gain no spark.`,tangle:n=>`${n} is tangled in vines.`,dizzy:n=>`${n} sees stars.`,crack:n=>`${n} is cracked and takes more damage.`,mend:n=>`${n} begins to mend.`,bristle:n=>`${n} bristles with thorns.`,swift:n=>`${n} feels lighter.`};
async function play(ev){for(const e of ev){if(!F||F.gone)return;const i=e.s,c=F.c[i];
  switch(e.e){
    case'low':line('The lanterns burn low. Every hit is stronger now.');S.heat(1);await wait(1.3);break;
    case'dry':see(e);line(`${own(i)} is soaked and gains no spark.`);await wait(.55);break;
    case'burn':see(e);Fx.fire(Fx.mid(c),.6,.9,.5);LW.UI.num(c,e.d,'w');c.play('hurt',.3);await wait(.45);break;
    case'heal':see(e);LW.UI.num(c,'+'+e.d,'h');Fx.AID.heal(c,'Moss');S.item(1);await wait(.5);break;
    case'miss':line(`${own(i)} is too dizzy. It missed!`);F.c[1-i].play('dodge',.6);LW.UI.pop(F.c[1-i],'Miss');await wait(.8);break;
    case'hit':{const mv=E.MOVES[e.mv],big=mv.big&&!mv.hits||e.d>62;if(e.h)await wait(mv.fx==='shear'?.20:.15);see(e);Fx.land(mv.k,c,big);c.play('hurt',big?.7:.42);S.strike(big);St.jolt(big?.14:.05);if(big)LW.Post.S.flash=.16;LW.UI.num(c,e.d,e.x>1?'s':e.x<1?'w':'');if(e.h===0){if(e.x>1)LW.UI.pop(c,'Strong!',1);else if(e.x<1)LW.UI.pop(c,'Weak');if(big){St.cheer(true);LW.slow=.35;Fx.at(.10,()=>LW.slow=1)}else if(R()<.4)St.cheer()}if(e.d>F.stats.best&&F.human[1-i]&&i===1)F.stats.best=e.d;if(e.saved){line(`${own(i)} holds on with Second Breath!`);await wait(.8)}break}
    case'sting':see(e);LW.UI.num(c,e.d,'w');Fx.land('Moss',c);await wait(.35);break;
    case'recoil':see(e);LW.UI.num(c,e.d,'w');c.play('hurt',.35);await wait(.35);break;
    case'status':await wait(.12);see(e);line(SAY[e.st](own(i)));LW.UI.pop(c,E.STATUS[e.st].n);await wait(.5);break;
    case'up':see(e);line(`${own(i)} burns brighter. Attack up!`);await wait(.4);break;
    case'down':see(e);line(`${own(i)} loses heart. Attack down.`);LW.UI.pop(c,'Attack down');await wait(.45);break;
    case'shield':see(e);line(`${own(i)} raises a shield.`);S.clink(.8);await wait(.35);break;
    case'push':line(`${own(i)} is knocked back. Its turn comes later.`);see(e);await wait(.45);break;
    case'steal':see(e);if(e.n)line(`${e.n} spark stolen.`);await wait(.45);break;
    case'guard':see(e);Fx.AID.guard(c,'Glow',i);S.clink(.7);line(`${own(i)} guards. The next hit does half.`);await wait(.65);break;
    case'swap':case'blow':{const m=St.men[i],to=m?m.g.position.clone().add(new THREE.Vector3(0,1.1,0)):c.g.position.clone();line(e.e==='swap'?`${own(i)} steps back.`:`${own(i)} is blown out of the ring!`);S.gather();if(e.e==='blow'){c.play('spin',.8)}await Fx.vanish(c,to);see(e);const n=make(i);n.grow=.001;Fx.appear(n);S.caught&&S.item(3);S.call(act(i).id,.7);line(`${own(i)} steps in!`);wide();await wait(.75);break}
    case'faint':see(e);LW.slow=.4;Fx.at(.28,()=>LW.slow=1);St.shot({x:(i?1:-1)*F.sep*.30,d:4.2,y:1.0,lx:(i?1:-1)*F.sep*.45,ly:.45,f:40,rate:6});c.play('faint',1.15);S.call(act(i).id,.55);line(`${own(i)} is worn out!`);St.cheer(true);St.pose(i,'slump',1.7);await wait(1.25);await Fx.vanish(c,(St.men[i]?.g.position||c.g.position).clone().add(new THREE.Vector3(0,1,0)));c.g.visible=false;wide({rate:3});break;
    default:see(e)}}}
const R=Math.random;
async function turn(i,a){const b=F.b,u=act(i),c=F.c[i];LW.UI.panel(null);F.stats.turns++;
  if(a.t==='move'){const id=E.MONS[u.id].mv[a.i],mv=E.MOVES[id];line(mv.big?'':`${own(i)} uses ${mv.n}!`);LW.UI.hud();
    if(mv.big){const tall=LW.cam.aspect<.85,f=tall?46:34,sx=(i?1:-1)*F.sep*(tall?.35:.46);St.shot({x:(i?1:-1)*F.sep*.12,d:Math.max(3.1,radius(c)*1.2/(Math.tan(f*Math.PI/360)*LW.cam.aspect)+(tall?.4:0)),y:.95,lx:sx,lb:tall?(i?1:-1)*F.sep*.33:0,ly:.28+c.height*.42+Fx.lift(c)*.8,f,rate:9,drift:.03});LW.UI.banner(i,u.id,mv);S.charge();c.play('call',.8);Fx.shock(Fx.foot(c),{color:Fx.KC[mv.k],r:2.2,d:.7});await wait(.95)}
    if(mv.p){lean(i,{rate:mv.big?7:4});F.b.cur=i;Fx.at((TT[mv.fx]||1)*.55,()=>F&&lean(1-i,{rate:3.4}));const tm=await swing(i,id);if(F.gone)return;await play(E.perform(b,a,tm))}
    else{lean(i,{rate:4});Fx.AID[mv.fx](c,mv.k,i,F.c[1-i]);S.cast(mv.k);await wait(.62);await play(E.perform(b,a))}}
  else await play(E.perform(b,a));
  if(F.gone)return;F.V=E.view(b);LW.UI.hud();await wait(.34);wide({rate:2.4})}

/* ---------- The match ---------- */
async function start(o){
  F={c:[null,null],skill:[.6,.6],stats:{best:0,perfect:0,turns:0},gone:false,...o};const me=F;F.b=E.make(o.teams,o.mods||[{},{}]);F.V=E.view(F.b);LW.mode='fight';LW.slow=1;S.heat(0);S.band(o.song||'battle');
  // introduce the teams while the models are made ready behind the board
  LW.UI.fight(F);LW.UI.versus(o);let seen=0;const pause=s=>{seen+=s;return wait(s)};await pause(.30);if(me.gone)return;LW.Critters.free();St.set(o.place,[...o.teams[0],...o.teams[1]],o.looks||[]);await pause(.05);
  for(const i of[0,1])for(const id of o.teams[i]){if(me.gone)return;LW.Critters.warm(id,alt(i,id));await pause(.05)}if(seen<1.35)await pause(1.35-seen);if(me.gone)return;F.big=1;F.sep=3.4;St.placeMen(3.6);St.shot({x:-4.6,y:2.9,d:11.5,ly:1.0,f:46,cut:'hard'});St.shot({x:0,y:1.65,d:8.8,ly:1.0,f:42,rate:1.9});LW.UI.versus(null);await wait(.95);
  for(const i of[0,1]){if(me.gone)return;const c=make(i);c.grow=.001;Fx.appear(c);S.item(i*2);S.call(act(i).id,.8);St.pose(i,'point',1);await wait(.55)}wide({rate:2.6});await wait(.4);
  while(F.b.win<0&&!me.gone){
    for(const i of[0,1])if(F.b.s[i].need){const live=F.b.s[i].mons.map((m,k)=>k).filter(k=>F.b.s[i].mons[k].hp>0);let to=live[0];if(live.length>1)to=F.human[i]?await LW.UI.next(i,live):E.bestIn(F.b,i);if(me.gone)return;F.V=E.send(F.b,i,to);const c=make(i);c.grow=.001;Fx.appear(c);S.item(2);S.call(act(i).id,.7);line(`${own(i)} steps in!`);LW.UI.hud();wide();await wait(.8)}
    await play(E.begin(F.b));if(me.gone)return;const i=F.b.cur;F.V=E.view(F.b);LW.UI.hud();
    let a;if(F.human[i]){line(`What should ${nm(i)} do?`);a=await LW.UI.choose(i);if(!a||me.gone)return}else{LW.UI.panel(null);await wait(.55);a=E.choose(F.b,F.skill[i])}
    await turn(i,a);if(me.gone)return}
  const w=F.b.win;F.won=w;LW.UI.panel(null);S.band(null);(F.human[w]?S.win:S.lose)();St.pose(w,'cheer',4);St.pose(1-w,'slump',4);const c=F.c[w];c.play('happy',1.3);St.cheer(true);Fx.at(.9,()=>St.cheer(true));for(let k=0;k<4;k++)Fx.at(k*.28,()=>LW.Motes.burst(Fx.mid(c).add(new THREE.Vector3((R()-.5)*2,1+R(),(R()-.5)*2)),34,{color:pickOf([0xffb04a,0x59c4e8,0xffe6a0,0x9ed84a]),speed:2.6,size:.09,life:1.2,fall:1.6}));
  const tall=LW.cam.aspect<.85,f=tall?50:40,wx=(w?1:-1)*F.sep*(tall?.35:.62);St.shot({x:(w?1:-1)*F.sep*.25,d:Math.max(4.6,radius(c)*1.5/(Math.tan(f*Math.PI/360)*LW.cam.aspect)+(tall?1:0)),y:1.05,lx:wx,lb:tall?(w?1:-1)*F.sep*.33:0,ly:.75,f,rate:2.2,drift:.16});line(o.names[w]==='You'?'You win the match!':`${o.names[w]} wins the match!`);await wait(2.1);if(me.gone)return;o.done(w,F.stats)}
function stop(){if(F){F.gone=true;for(const c of F.c)c?.dispose();F=null}LW.UI.quit();Fx.reset();LW.slow=1;St.clear()}
function update(dt,t){if(!F)return;if(F.beat)F.beat.t+=dt;F.c.forEach((c,i)=>{if(!c||c.gone)return;const o=F.c[1-i];if(o&&!o.gone&&o.g.visible)c.look(Fx.mid(o));c.update(dt);const u=F.V?.s[i];if(u&&c.g.visible)Fx.linger(c,u.mons[u.a],i,dt)});LW.UI.beat(F.beat)}
return{alt,start,stop,update,tap,restage(){if(F){stand();wide({rate:8})}},fit,radius,TT,own,get F(){return F}}})();
