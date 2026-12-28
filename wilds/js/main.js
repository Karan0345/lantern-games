'use strict';
/* Starting up, the frame loop, and listening to keys, mouse and touch. */
(async()=>{
const G=LW.Game,W=LW.Walk,U=LW.U,S=LW.Sound,q=location.hash.slice(1);
const fail=t=>{$('load').innerHTML=`<h1>Lantern Wilds</h1><p>${t}</p>`};
let R;try{R=new THREE.WebGLRenderer({canvas:$('view'),antialias:false,powerPreference:'high-performance'})}catch{return fail('This game needs 3D graphics, and this browser has them turned off. Try another browser or device.')}
if(!R.capabilities.isWebGL2)return fail('This game needs a newer browser with WebGL 2.');
LW.R=R;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NoToneMapping;R.shadowMap.autoUpdate=false;LW.errs=[];R.debug.onShaderError=(gl,p,v,f)=>{if(LW.errs.length<5)LW.errs.push((gl.getShaderInfoLog(v)||'')+(gl.getShaderInfoLog(f)||''))};
const touch=matchMedia('(pointer:coarse)').matches,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;LW.touch=touch;
const scene=LW.scene=new THREE.Scene(),cam=LW.cam=new THREE.PerspectiveCamera(48,1,.12,2600);cam.layers.enable(1);scene.add(cam);LW.mode='load';

/* ---------- Picture quality, adjusted to keep things smooth ---------- */
const Q={dpr:1,max:Math.min(devicePixelRatio||1,touch?1.6:2),near:58,grass:1,refl:true};LW.Qy=Q;
LW.setQuality=v=>{const lo=v==='low'||v==='auto'&&touch;LW.low=lo;Q.auto=v==='auto';Q.max=v==='high'?Math.min(devicePixelRatio||1,2):v==='low'?1:Math.min(devicePixelRatio||1,touch?1.5:1.75);Q.dpr=Q.max;Q.grass=v==='high'?1:lo?.42:.85;Q.near=lo?36:v==='high'?66:56;Q.refl=v!=='low';Q.shadow=lo?46:62;const s=lo?2048:4096;if(LW.Sky.sun.shadow.mapSize.x!==s){LW.Sky.sun.shadow.mapSize.set(s,s);LW.Sky.sun.shadow.map?.dispose();LW.Sky.sun.shadow.map=null}LW.Post.S.samples=lo?2:4;LW.Post.S.rays=v!=='low';LW.Critters.Q.shellsNear=lo?14:22;LW.Critters.Q.shellsFar=lo?6:9;LW.Nature.density?.(Q.grass)};
let ft=16,slowT=0;function tune(ms){ft=ft*.95+ms*.05;slowT+=ms;if(!Q.auto||slowT<1400)return;slowT=0;if(ft>21&&Q.dpr>.72){Q.dpr=Math.max(.7,Q.dpr*.87);if(Q.dpr<1.05){LW.Nature.density(Math.max(.35,Q.grass*=.9))}if(Q.dpr<.9)Q.refl=false}else if(ft<11.5&&Q.dpr<Q.max)Q.dpr=Math.min(Q.max,Q.dpr*1.07)}

/* ---------- Load ---------- */
const save=G.load();G.use(save||G.fresh());LW.setQuality(G.S.quality);S.on.sound=!!G.S.sound;S.on.music=!!G.S.music;
const lamp=new THREE.PointLight(0xffb866,0,16,1.7),posts=[0,1].map(()=>new THREE.PointLight(0xffa64d,0,15,1.6));LW.lights=[lamp,...posts];LW.lights.forEach(l=>l.layers.enable(1));
for(const id in LW.Species)LW.step('Sketching the '+LW.Species[id].n,()=>{if(LW.lastSketch===undefined)LW.Sky.set(14.3,R,scene,true);LW.lastSketch=id;LW.Portrait.shoot(R,id)});
try{await LW.boot((n,k)=>{$('lt').textContent=n||'Ready';$('lb').style.width=k*100+'%'})}catch(e){console.error(e);return fail('Something went wrong while building the valley. Reload the page to try again.')}
scene.add(LW.Sky.dome,LW.Sky.sun,LW.Sky.sun.target,LW.Land.group,LW.Nature.group,LW.Village.group,LW.Motes.pts,LW.Motes.air);LW.Nature.density(Q.grass);
scene.add(...LW.lights);
for(const b of LW.Village.bells)b.ready=G.S.bells[b.i]||0;W.start(G.S.look);LW.UI.init();LW.UI.hud();
let hour=G.S.hour;LW.setClock=v=>{if(v==='flow')return;hour=v==='clock'?new Date().getHours()+new Date().getMinutes()/60:+v;LW.Post.S.cut=true};LW.setClock(G.S.clock);Object.defineProperty(LW,'hour',{get:()=>hour,set:v=>{hour=v}});
function clock(dt){const c=G.S.clock;if(c==='flow'){const n=hour>20||hour<5.5;hour=(hour+dt/ (n?95:125))%24;G.S.hour=hour}else if(c==='clock')hour=new Date().getHours()+new Date().getMinutes()/60}

/* ---------- Title ---------- */
$('tGo').textContent=save?'Continue walking':'Start walking';$('load').style.opacity=0;setTimeout(()=>$('load').remove(),950);$('title').hidden=false;LW.mode='title';
// a rabbit waits near the start, so there is someone to meet at once
function begin(){S.wake();S.tap();$('title').hidden=true;LW.mode='walk';W.C.yaw=W.P.yaw+Math.PI;W.look(0,cam,true);LW.Post.S.cut=true;$('hud').hidden=false;$('stick').hidden=!touch;LW.UI.hud();if(!save){for(let i=0;i<40;i++){const a=W.P.yaw+(Math.random()-.5)*1.1,d=9+Math.random()*4,x=W.P.x+Math.sin(a)*d,z=W.P.z+Math.cos(a)*d;if(LW.Land.ground(x,z)>.5&&W.clearOf(x,z,1.2)){const o=W.appear(x,z,'cobbit',{s:96,alt:false});o.wait=9;break}}setTimeout(()=>LW.mode==='walk'&&LW.UI.toast(touch?'Use the thumb pad to walk. Someone is waiting just ahead.':'Walk with WASD or click the ground. Someone is waiting just ahead.'),900)}else LW.UI.toast('Welcome back to the valley.');$('view').focus()}
$('tGo').onclick=begin;

/* ---------- Mouse and touch ---------- */
const pts=new Map(),v=$('view');let moved=0,pinch=0,t0=0;
v.addEventListener('pointerdown',e=>{S.wake();v.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);moved=0;t0=e.timeStamp;if(LW.mode==='meet'&&pts.size===1)LW.Meet.down(e.clientX,e.clientY,e.timeStamp);if(pts.size===2){const[a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}});
v.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;moved+=Math.hypot(dx,dy);if(LW.mode==='meet'){LW.Meet.move(e.clientX,e.clientY,e.timeStamp);return}if(LW.mode==='show'){LW.Show.spin(dx*.009);return}if(LW.mode!=='walk')return;if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);W.C.dist=clamp(W.C.dist*pinch/Math.max(20,d),3,70);pinch=d;moved=99;return}if(moved>7){const k=touch?.0075:.0052;W.C.yaw-=dx*k;W.C.pitch=clamp(W.C.pitch+dy*k*.72,-.12,1.1)}});
const lift=e=>{const p=pts.get(e.pointerId);pts.delete(e.pointerId);if(!p)return;if(LW.mode==='meet'){LW.Meet.up(e.clientX,e.clientY,e.timeStamp);return}if(LW.mode==='ring'){if(moved>46){LW.Ring.dodge(e.clientX>p[0]?1:-1)}else LW.Ring.strike();return}if(LW.mode==='walk'&&moved<9&&e.timeStamp-t0<420&&e.type==='pointerup')tapWorld(e.clientX,e.clientY)};v.addEventListener('pointerup',lift);v.addEventListener('pointercancel',lift);
let sx=0;v.addEventListener('pointerdown',e=>{sx=e.clientX},true);v.addEventListener('pointerup',e=>{if(LW.mode==='ring'&&Math.abs(e.clientX-sx)>46)LW.Ring.R&&(LW.Ring.R.dir=Math.sign(e.clientX-sx))},true);
function tapWorld(x,y){let best=null;const p=new V3();for(const o of W.herd){if(o.busy||o.d>60&&!o.legend)continue;p.set(o.x,o.c.g.position.y+(o.sp.fly||o.c.height*.5),o.z).project(cam);if(p.z>1)continue;const d=Math.hypot((p.x*.5+.5)*innerWidth-x,(.5-p.y*.5)*innerHeight-y),r=Math.max(34,o.sp.r*innerHeight/Math.max(2,o.d));if(d<r&&(!best||d<best.d))best={d,o}}if(best){S.tap();LW.UI.meetNear(best.o);return}const g=W.groundAt(x,y,cam);if(!g)return;for(const b of LW.Village.bells)if(Math.hypot(b.x-g.x,b.z-g.z)<2.6){const o=b;W.go(b.x+(W.P.x-b.x)*.01,b.z+(W.P.z-b.z)*.01,{r:2.2,then:()=>LW.UI.ringBell(o)});return}if(Math.hypot(g.x-W.P.x,g.z-W.P.z)<150)W.go(g.x,g.z)}
v.addEventListener('wheel',e=>{e.preventDefault();if(LW.mode==='walk')W.C.dist=clamp(W.C.dist*Math.exp(e.deltaY*.0011),3,70)},{passive:false});
const st=$('stick'),nub=st.firstElementChild;const sm=e=>{const r=st.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/44,y=(e.clientY-r.top-r.height/2)/44,l=Math.max(1,Math.hypot(x,y));W.stick.x=x/l;W.stick.y=y/l;nub.style.transform=`translate(${W.stick.x*36}px,${W.stick.y*36}px)`};st.addEventListener('pointerdown',e=>{S.wake();st.setPointerCapture(e.pointerId);W.stick.on=true;sm(e)});st.addEventListener('pointermove',e=>{if(W.stick.on)sm(e)});for(const n of['pointerup','pointercancel'])st.addEventListener(n,()=>{W.stick.on=false;W.stick.x=W.stick.y=0;nub.style.transform=''});
/* ---------- Keys ---------- */
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const k=e.code,typing=e.target.matches?.('button,input')&&(k==='Space'||k==='Enter');S.wake();if(LW.mode==='title'){if(k==='Enter'&&!typing)begin();return}if(k==='Escape'){if(LW.UI.isOpen)LW.UI.close();else if(LW.mode==='meet'&&!$('leave').hidden)LW.Meet.leave();else if(LW.mode==='ring'&&LW.Ring.R?.phase!=='end')LW.Ring.leave();return}if(LW.UI.isOpen||typing)return;
  if(LW.mode==='walk'){if(/^(Key[WASD]|Arrow|Shift)/.test(k)){W.keys.add(k);if(k.startsWith('Arrow'))e.preventDefault()}else if(k==='KeyE'||k==='Space'){e.preventDefault();if(!e.repeat)LW.UI.doAct()}else if(k==='KeyJ')LW.UI.journal();else if(k==='KeyM')LW.UI.map();else if(k==='KeyB')LW.UI.satchel();else if(k==='KeyN')LW.UI.notes();else if(k==='KeyQ')W.C.yaw+=.2}
  else if(LW.mode==='meet'){if((k==='Space'||k==='Enter')&&!e.repeat){e.preventDefault();LW.Meet.toss((Math.random()-.5)*.1,1.8)}else if(k==='Digit1')LW.Meet.pick('tin');else if(k==='Digit2')LW.Meet.pick('brass');else if(k==='Digit3')LW.Meet.pick('moon');else if(k==='KeyH')LW.Meet.treat('honey')}
  else if(LW.mode==='ring'){if(k==='Space'||k==='KeyJ'){e.preventDefault();LW.Ring.strike()}else if(k==='KeyE'||k==='Enter')LW.Ring.heavy();else if(k==='KeyA'||k==='ArrowLeft')LW.Ring.dodge(-1);else if(k==='KeyD'||k==='ArrowRight')LW.Ring.dodge(1)}});
addEventListener('keyup',e=>W.keys.delete(e.code));addEventListener('blur',()=>{W.keys.clear();W.stick.on=false});addEventListener('contextmenu',e=>{if(e.target===v)e.preventDefault()});

/* ---------- Camera and footsteps, where the device shares them ---------- */
LW.canAR=!!navigator.mediaDevices?.getUserMedia&&isSecureContext;LW.canStep=touch&&'DeviceMotionEvent'in window;
(async()=>{try{const p=await window.claude?.use?.('permissions');if(p?.state){const f=async n=>{const s=await p.state(n);return(s?.state??s)==='unavailable'};if(await f('camera'))LW.canAR=false;if(await f('motion'))LW.canStep=false;LW.perm=p}}catch{}})();
let avg=9.8,pk=0,lastStep=0,heard=0;const onMotion=e=>{const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;heard=1;const m=Math.hypot(a.x,a.y,a.z);avg=avg*.92+m*.08;const d=m-avg,t=performance.now();if(d>1.25&&pk<=1.25&&t-lastStep>290){lastStep=t;LW.steps2=Math.min(3,(LW.steps2||0)+1.05)}pk=d};
LW.steps=async()=>{if(LW.stepping){removeEventListener('devicemotion',onMotion);LW.stepping=false;return}try{await LW.perm?.request?.(['motion']);if(DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission();addEventListener('devicemotion',onMotion);LW.stepping=true;LW.UI.toast('Start walking. Turn your view to steer.');setTimeout(()=>{if(!heard&&LW.stepping){removeEventListener('devicemotion',onMotion);LW.stepping=false;LW.canStep=false;LW.UI.toast('Footsteps aren’t available on this device.')}},2600)}catch{LW.canStep=false;LW.UI.toast('Footsteps aren’t available on this device.')}};

/* ---------- Every frame ---------- */
const focus=new V3(),f2=new V3();let last=performance.now(),T=0,envT=0,posT=0;
function frame(now){requestAnimationFrame(frame);const ms=now-last;last=now;if(document.hidden)return;if(ms<250)tune(Math.min(100,ms));advance(Math.min(.05,ms/1000))}
/* Move the game on by dt seconds and draw it. Tests call this directly to run faster than the clock. */
function advance(dt,draw=true){T+=dt;
  const w=innerWidth,h=innerHeight,pw=Math.max(2,Math.round(w*Q.dpr)),ph=Math.max(2,Math.round(h*Q.dpr));if(R.domElement.width!==pw||R.domElement.height!==ph)R.setSize(pw,ph,false);LW.Post.size(pw,ph);cam.aspect=w/h;
  U.uTime.value=calm?T*.35:T;U.uWind.value.z=.45+.35*(.5+.5*Math.sin(T*.13)*Math.sin(T*.071+1));U.uCl.value.y+=dt*.00085;U.uCl.value.z+=dt*.00022;clock(dt);LW.Sky.set(hour,R,scene);
  const m=LW.mode;
  if(m==='title'){const a=-2.02+Math.sin(T*.045)*.34,[x,z]=LW.Land.shore(a,20+Math.sin(T*.06)*4);cam.position.set(x,Math.max(LW.Land.ground(x,z),0)+2.1+Math.sin(T*.08)*.5,z);cam.fov=cam.aspect<.8?62:46;cam.lookAt(LW.Land.LX+36+Math.sin(T*.04)*20,6.2,LW.Land.LZ+34);cam.updateProjectionMatrix();cam.updateMatrixWorld();W.ranger.g.visible=false;W.update(dt,cam,false);W.ranger.g.visible=false;if(W.pal)W.pal.c.g.visible=false;focus.set(x,0,z)}
  else{if(m==='walk'){W.ranger.g.visible=true;if(W.pal)W.pal.c.g.visible=true;W.update(dt,cam,!LW.UI.isOpen);W.look(dt,cam)}else if(m==='meet'){for(const o of W.herd)if(!o.busy&&o.c.g.visible)o.c.update(dt);LW.Meet.update(dt,cam);LW.Meet.frame()}else if(m==='show')LW.Show.update(dt,cam);LW.Ring.update(dt)}
  // shadows and grass follow what the camera is looking at
  const act=LW.mode;if(act==='meet'&&LW.Meet.M){const M=LW.Meet.M;focus.set(M.o.x,M.gy,M.o.z);LW.Sky.aim(focus,M.sp.legend?42:M.D*1.7+2)}else if(act==='ring'&&LW.Ring.R){focus.set(LW.Ring.R.mid[0],LW.Land.ground(...LW.Ring.R.mid),LW.Ring.R.mid[1]);LW.Sky.aim(focus,16)}else if(act==='show'){cam.getWorldDirection(f2);focus.copy(cam.position).addScaledVector(f2,3);LW.Sky.aim(focus,9)}else{cam.getWorldDirection(f2);f2.y=0;f2.normalize();const s=Q.shadow+clamp((W.C.dist-14)*1.5,0,70);focus.copy(act==='title'?cam.position:f2.clone().multiplyScalar(0).add(new V3(W.P.x,W.P.y,W.P.z))).addScaledVector(f2,s*.62);LW.Sky.aim(focus,s)}
  LW.Land.lod(cam.position.x,cam.position.z,LW.low?.7:1.1);LW.Nature.sortTrees(cam,Q.near,Q.near*2.4);LW.Nature.sowAt(cam);
  // lamplight after dusk
  const dk=smooth(.13,-.05,LW.sunEl);if(act==='meet'&&LW.Meet.M?.lamp){LW.Meet.M.lamp.getWorldPosition(lamp.position);lamp.position.y+=.1;lamp.color.set(LW.Meet.M.lamp.userData.light);lamp.intensity=.5+dk*lerp(4,1.1,U.uNight.value);lamp.distance=14}else if(W.ranger.g.visible){W.ranger.lampPos(lamp.position);lamp.position.y+=.35;lamp.color.set(0xffb866);lamp.intensity=dk*lerp(12,3.6,U.uNight.value)*(W.ranger.flick||1);lamp.distance=17}else lamp.intensity=dk*3;
  envT-=dt;if(envT<0){envT=.5;const near=[...LW.Village.lamps].sort((a,b)=>a.distanceToSquared(focus)-b.distanceToSquared(focus));posts.forEach((l,i)=>{if(near[i])l.position.copy(near[i])})}posts.forEach(l=>l.intensity=dk*lerp(15,5,U.uNight.value));
  for(const t of LW.tick)t(dt,T,cam);LW.Motes.update(dt);LW.UI.update(dt);const px=ph/(2*Math.tan(cam.fov*Math.PI/360));LW.Motes.px.value=px;if(LW.Smoke)LW.Smoke.uniforms.uPx.value=px;
  LW.Post.S.flash=damp(LW.Post.S.flash,0,7,dt);if(LW.Post.S.flash<.004)LW.Post.S.flash=0;
  const g=LW.Land,cp=cam.position,lk=clamp(1-Math.max(0,g.lakeD(cp.x,cp.z))/45);S.world(dt,U.uWind.value.z,lk,g.woods(cp.x,cp.z),U.uNight.value);
  posT-=dt;if(posT<0&&act==='walk'){posT=3;G.S.pos=[+W.P.x.toFixed(1),+W.P.z.toFixed(1)];G.save()}
  R.info.autoReset=false;R.info.reset();R.shadowMap.needsUpdate=true;if(!draw)return;LW.Nature.reflect(R,scene,cam,Q.refl&&!(LW.Meet.M?.ar),LW.low?.34:.5);LW.Post.render(R,scene,cam,T);LW.ft=ft}
LW.advance=advance;LW.skip=(s,step=1/60)=>{for(let t=0;t<s;t+=step)advance(step,t+step>=s)};
requestAnimationFrame(frame);
/* Keep your place if the page is refreshed under you. */
window.claude?.hot?.snapshot?.(()=>({S:G.S}));window.claude?.hot?.ready?.(d=>{if(G.ok(d?.S)&&d.S.xp>=G.S.xp&&LW.mode==='title'){G.use(d.S);LW.UI.hud()}});LW.ready=true;
})();
