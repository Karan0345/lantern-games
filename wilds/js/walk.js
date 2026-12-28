'use strict';
/* Walking the valley: movement, the follow camera, collisions, and the creatures that live there. */
LW.Walk=(()=>{
const L=LW.Land,G=LW.Game,SP=LW.Species,V=LW.Village;
const P={x:0,z:0,y:0,yaw:0,v:0,wx:0,wz:0},C={yaw:2.6,pitch:.30,dist:8.6,ty:0,x:0,y:0,z:0,shake:0};
let ranger=null,target=null;const herd=[],keys=new Set(),stick={x:0,y:0,on:false};

/* ---------- Things you cannot walk through ---------- */
const cells=new Map(),CS=8,ck=(x,z)=>Math.floor(x/CS)*4096+Math.floor(z/CS);
function solid(x,z,r){for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=ck(x+i*CS,z+j*CS);if(!cells.has(k))cells.set(k,[]);const q=cells.get(k);if(!q.some(c=>c[0]===x&&c[1]===z))q.push([x,z,r])}}
function build(){for(const t of LW.Nature.trees)solid(t.x,t.z,.34*t.s);for(const[x,z,ry,o]of L.HOUSES){const c=Math.cos(ry),s=Math.sin(ry),n=3;for(let i=-n;i<=n;i++)for(const e of[-1,0,1]){const a=e*o.w*.30,b=i/n*(o.d/2-o.w*.22);solid(x+a*c+b*s,z-a*s+b*c,o.w*.30)}}for(const b of V.bells){const a=b.g.rotation.y;for(const s of[-1,1])solid(b.x+Math.cos(a)*s*.86,b.z-Math.sin(a)*s*.86,.26)}for(const c of V.circles)for(const s of c.stones)solid(s.position.x,s.position.z,.72);solid(-90,78.5,1.25);for(const r of LW.Nature.big||[])solid(...r)}
const JA=Math.PI*.98,J0=L.shore(JA,4),J1=L.shore(JA,-15),JL=Math.hypot(J1[0]-J0[0],J1[1]-J0[1]),jx=(J1[0]-J0[0])/JL,jz=(J1[1]-J0[1])/JL;
const jetty=(x,z)=>{const a=(x-J0[0])*jx+(z-J0[1])*jz,b=Math.abs(-(x-J0[0])*jz+(z-J0[1])*jx);return a>-.6&&a<JL+.1&&b<.95};
const floor=(x,z)=>jetty(x,z)?Math.max(.60,L.ground(x,z)):L.ground(x,z);
/* Slide round anything in the way. */
function push(x,z,r=.32){for(let n=0;n<3;n++)for(const c of cells.get(ck(x,z))||[]){const dx=x-c[0],dz=z-c[1],d=Math.hypot(dx,dz),m=c[2]+r;if(d<m){const k=d>1e-3?m/d:1;x=c[0]+(d>1e-3?dx*k:m);z=c[1]+dz*k}}return[x,z]}
const clearOf=(x,z,r)=>!(cells.get(ck(x,z))||[]).some(c=>Math.hypot(c[0]-x,c[1]-z)<c[2]+r);
function step(dx,dz){let[x,z]=push(P.x+dx,P.z+dz);const R=Math.hypot(x,z);if(R>348){x*=348/R;z*=348/R}
  const y=floor(x,z),y0=P.y;if(y<-.42&&!jetty(x,z)){ // the water is too deep: follow the shore instead
    for(const a of[.6,-.6,1.2,-1.2]){const c=Math.cos(a),s=Math.sin(a),[qx,qz]=push(P.x+(dx*c-dz*s)*.8,P.z+(dx*s+dz*c)*.8);if(floor(qx,qz)>=-.42){x=qx;z=qz;break}}if(floor(x,z)<-.42)return 0}
  const d=Math.hypot(x-P.x,z-P.z);if(d>1e-4&&(floor(x,z)-y0)/d>1.5)return 0;P.x=x;P.z=z;return d}

/* ---------- Creatures choose a home that suits them ---------- */
const habitat=(x,z)=>{const d=L.lakeD(x,z),y=L.ground(x,z);if(Math.hypot(x-L.VILLAGE.x,z-L.VILLAGE.z)<44)return'village';if(d<15)return'shore';if(y>17||L.normal(x,z).y<.86)return'rock';return L.woods(x,z)>.45?'wood':'meadow'};
const HN={village:'the village',shore:'the lakeside',rock:'the high rocks',wood:'the forest',meadow:'the meadow'},RW=[0,1,.62,.30,.12,0];
function choose(h){const n=LW.U.uNight.value,w=[];let t=0;for(const id in SP){const s=SP[id];if(!s.hab[h])continue;let k=s.hab[h]*RW[s.rare];if(s.time==='night')k*=lerp(.12,2.4,n);if(s.time==='day')k*=lerp(1.2,.12,n);if(!G.S.dex[id]?.got)k*=1.35;w.push([id,k]);t+=k}let r=Math.random()*t;for(const[id,k]of w){r-=k;if(r<0)return id}return w[0]?.[0]||'cobbit'}
function appear(x,z,id,o={}){const sp=SP[id];if(!sp)return null;const alt=o.alt??Math.random()<.022,sz=.88+Math.random()*.26,c=LW.Critters.make(id,{alt,size:sz});c.g.position.set(x,L.ground(x,z),z);c.g.rotation.y=Math.random()*TAU;LW.scene.add(c.g);
  const m=sp.mass,q={c,id,sp,x,z,hx:x,hz:z,wait:Math.random()*4,yaw:c.g.rotation.y,s:o.s||G.strength(id),alt,w:+(lerp(m[0],m[1],clamp((sz-.88)/.26))).toFixed(m[1]<10?1:0),h:+(c.height).toFixed(2),life:200+Math.random()*160,at:HN[habitat(x,z)],lift:0,...o};c.hold.scale.setScalar(.01);q.grow=0;herd.push(q);return q}
function gone(q){const i=herd.indexOf(q);if(i>=0)herd.splice(i,1);q.c.dispose()}
let spawnT=0;
function spawn(dt){spawnT-=dt;const want=LW.low?6:9;if(spawnT>0||herd.filter(q=>!q.legend).length>=want)return;spawnT=herd.length<5?.5:2.6;
  for(let k=0;k<24;k++){const a=Math.random()*TAU,d=26+Math.random()*50,x=P.x+Math.sin(a)*d,z=P.z+Math.cos(a)*d;if(Math.hypot(x,z)>338)continue;const y=L.ground(x,z);if(y<.12||L.normal(x,z).y<.74||!clearOf(x,z,1.1)||L.CIRCLES.some(c=>Math.hypot(c.x-x,c.z-z)<13))continue;if(herd.some(q=>Math.hypot(q.x-x,q.z-z)<9))continue;const h=habitat(x,z);if(h==='meadow'&&Math.random()<.2)continue;appear(x,z,choose(h));return}}
function live(dt){
  for(const q of[...herd]){if(q.busy)continue;const c=q.c,dx=P.x-q.x,dz=P.z-q.z,d=Math.hypot(dx,dz);q.d=d;q.life-=dt;if(q.legend){legend(q,dt);continue}if((q.life<0&&d>40)||d>135){gone(q);continue}
    q.grow=Math.min(1,q.grow+dt*1.6);const far=d>95;c.g.visible=!far;if(far)continue;
    let sp=0;const near=d<11&&!q.sp.fly;if(near&&P.v>6&&d<6.5&&!q.bolt){q.bolt=1.7;q.tx=q.x-dx/d*13;q.tz=q.z-dz/d*13;q.wait=0}
    if(q.bolt>0){q.bolt-=dt;sp=q.sp.pace*1.9}else if(near){c.look({x:P.x,y:P.y+1.5,z:P.z});q.wait=Math.max(q.wait,.6);if(d<5.5)c.wantGraze=0}else{c.look(null)}
    if(q.wait>0&&!(q.bolt>0)){q.wait-=dt;if(q.wait<=0){const a=Math.random()*TAU,r=3+Math.random()*9;q.tx=q.hx+Math.sin(a)*r;q.tz=q.hz+Math.cos(a)*r;c.wantGraze=0;if(L.ground(q.tx,q.tz)<.12||!clearOf(q.tx,q.tz,.7)){q.wait=.5}}else if(Math.random()<dt*.12)c.wantGraze=c.wantGraze?0:1;
      if(Math.random()<dt*.05&&d<45){c.play('call',.9);LW.Sound.call(q.id,clamp(1-d/45)*.55)}}
    else if(q.tx!==undefined){const ex=q.tx-q.x,ez=q.tz-q.z,e=Math.hypot(ex,ez);if(e<.4){q.wait=2+Math.random()*6;q.tx=undefined}else{sp=sp||q.sp.pace*.55;const ty=Math.atan2(ex,ez);q.yaw+=clamp(wrapA(ty-q.yaw),-3.2*dt,3.2*dt);if(q.sp.plan==='ray')c.bank=damp(c.bank||0,-wrapA(ty-q.yaw)*.6,3,dt);const k=sp*(c.moveK??1)*dt*Math.max(.15,Math.cos(clamp(wrapA(ty-q.yaw),-1.5,1.5)));let nx=q.x+Math.sin(q.yaw)*k,nz=q.z+Math.cos(q.yaw)*k;if(L.ground(nx,nz)<.05&&!q.sp.fly||!clearOf(nx,nz,q.sp.r*.5)){q.wait=.3;q.tx=undefined;q.bolt=0}else{q.x=nx;q.z=nz}}}
    c.v=damp(c.v,sp,7,dt);const y=Math.max(L.ground(q.x,q.z),q.sp.fly?0:-9);c.g.position.set(q.x,y,q.z);c.g.rotation.y=q.yaw;if(!q.sp.fly){const n=L.normal(q.x,q.z),f=Math.sin(q.yaw)*n.x+Math.cos(q.yaw)*n.z,r=Math.cos(q.yaw)*n.x-Math.sin(q.yaw)*n.z;c.g.rotation.x=damp(c.g.rotation.x,Math.asin(clamp(f,-.6,.6))*.75,6,dt);c.g.rotation.z=damp(c.g.rotation.z,-Math.asin(clamp(r,-.6,.6))*.5,6,dt)}
    c.update(dt);if(q.grow<1)c.hold.scale.multiplyScalar(smooth(0,1,q.grow))}}
/* The sky whale circles the lake once you know enough of the valley. */
let whaleT=20;
function legend(q,dt){const c=q.c;q.ang+=dt*.030;const R=58,x=L.LX+Math.cos(q.ang)*R,z=L.LZ+Math.sin(q.ang)*R;q.x=x;q.z=z;q.yaw=Math.atan2(-Math.sin(q.ang),Math.cos(q.ang));c.g.position.set(x,0,z);c.g.rotation.y=q.yaw;c.bank=-.10;c.update(dt);if(Math.random()<dt*.045)LW.Sound.call('nimbaleen',clamp(1.2-q.d/220)*.8);if(q.life<0&&q.d>90)gone(q)}
function legends(dt){whaleT-=dt;if(whaleT>0)return;whaleT=25;if(herd.some(q=>q.legend)||G.kinds()<7)return;if(Math.random()<.5){const q=appear(L.LX,L.LZ+58,'nimbaleen',{legend:true,ang:Math.random()*TAU,life:420});q.at='the sky above the lake';q.grow=1;LW.UI?.toast('Something vast is drifting over the lake.');LW.Sound.call('nimbaleen',.9)}}

/* ---------- Your companion follows a few steps behind ---------- */
let pal=null;
function friend(){const g=G.S.got.find(q=>q.uid===G.S.buddy);if(pal&&(!g||pal.uid!==g.uid)){pal.c.dispose();pal=null}if(g&&!pal&&g.id!=='nimbaleen'){const c=LW.Critters.make(g.id,{alt:!!g.alt,size:Math.min(1,.95/LW.Species[g.id].h*1.0+.35)*.9});pal={uid:g.uid,id:g.id,c,x:P.x-1.6,z:P.z-1.2,yaw:P.yaw};LW.scene.add(c.g)}}
function follow(dt){if(!pal)return;const nar=jetty(P.x,P.z),bk=nar?1.7:1.2,sd=nar?0:1.3,c=pal.c,dx=P.x-Math.sin(P.yaw)*bk+Math.cos(P.yaw)*sd-pal.x,dz=P.z-Math.cos(P.yaw)*bk-Math.sin(P.yaw)*sd-pal.z,d=Math.hypot(dx,dz);let v=0;if(d>26){pal.x+=dx*.9;pal.z+=dz*.9}else if(d>.9||(pal.go&&d>.4)){pal.go=true;v=clamp(d*2.1,.6,Math.max(9,P.v+2.5));const a=Math.atan2(dx,dz);pal.yaw+=clamp(wrapA(a-pal.yaw),-7*dt,7*dt);const k=Math.min(d,v*clamp(c.moveK??1,.25,1.6)*dt),[nx,nz]=push(pal.x+dx/d*k,pal.z+dz/d*k,.2);pal.x=nx;pal.z=nz}else pal.go=false;
  const y=Math.max(floor(pal.x,pal.z),-.25);c.g.position.set(pal.x,y,pal.z);c.g.rotation.y=pal.yaw;c.v=damp(c.v,Math.min(v,c.sp.pace*1.6),8,dt);if(!pal.go)c.look({x:P.x,y:P.y+1.4,z:P.z});else c.look(null);c.update(dt)}

/* ---------- Every frame ---------- */
let stepT=0,distT=0;
function update(dt,cam,move=true){
  let ix=0,iz=0;if(move){if(keys.has('KeyW')||keys.has('ArrowUp'))iz-=1;if(keys.has('KeyS')||keys.has('ArrowDown'))iz+=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))ix-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))ix+=1;if(stick.on){ix+=stick.x;iz+=stick.y}}
  let sp=0,dirx=0,dirz=0;const m=Math.min(1,Math.hypot(ix,iz));
  if(m>.08){target=null;const a=Math.atan2(ix,iz)+C.yaw;dirx=Math.sin(a);dirz=Math.cos(a);sp=(keys.has('ShiftLeft')||keys.has('ShiftRight')||stick.on&&m>.93?8.2:4.6)*m}
  else if(target&&move){const dx=target.x-P.x,dz=target.z-P.z,d=Math.hypot(dx,dz);if(d<(target.r||.35)){const f=target.then;target=null;f?.()}else{dirx=dx/d;dirz=dz/d;sp=target.fast?8.2:Math.min(d>16?8.2:4.6,1.4+d*2.4)}}
  if(LW.steps2>0){LW.steps2-=dt*2.4;dirx=-Math.sin(C.yaw);dirz=-Math.cos(C.yaw);sp=Math.max(sp,3.2)}          // real footsteps, when the phone shares them
  if(L.ground(P.x,P.z)<-.12&&!jetty(P.x,P.z))sp*=.55;P.v=damp(P.v,sp,sp>P.v?7:10,dt);
  if(sp>0){const ty=Math.atan2(dirx,dirz),w=wrapA(ty-P.yaw);P.yaw+=clamp(w,-11*dt,11*dt)*Math.min(1,Math.abs(w)*3+.2);ranger.turn=w}else ranger.turn=0;
  if(P.v>.05){const d=P.v*dt,n=Math.ceil(d/.22);let g=0;const sx=sp>0?dirx:Math.sin(P.yaw),sz=sp>0?dirz:Math.cos(P.yaw);for(let i=0;i<n;i++){P.y=floor(P.x,P.z);g+=step(sx*d/n,sz*d/n)}if(g<d*.15&&target){target.stuck=(target.stuck||0)+dt;if(target.stuck>.5)target=null}
    G.S.walked+=g;distT+=g;if(distT>10){distT-=10;G.mark('walk',undefined,10);if(G.S.walked%500<10&&pal){const k=pickOf(['tin','tin','honey','clover']);G.S.bag[k]+=k==='tin'?2:1;pal.c.play('happy',1);LW.UI?.toast(`${SP[pal.id].n} found ${k==='tin'?'2 tin lanterns':k==='honey'?'some honeycomb':'a silver clover'} on the trail`);G.save()}}
    stepT+=g;const sl=lerp(.74,1.5,smooth(3.2,6.2,P.v));if(stepT>sl){stepT=0;LW.Sound.step(jetty(P.x,P.z)?'wood':L.ground(P.x,P.z)<.1?'wet':L.mk(P.x,P.z,0)>.45?'path':'grass')}}
  P.y=damp(P.y,floor(P.x,P.z),18,dt);ranger.v=P.v;const g=ranger.g;g.position.set(P.x,P.y,P.z);g.rotation.y=P.yaw;ranger.update(dt);LW.U.uMe.value.set(P.x,P.y,P.z,.85);
  spawn(dt);live(dt);legends(dt);friend();follow(dt)}
/* The camera floats behind and above, and stays out of the ground. */
function look(dt,cam,snap){const zo=smooth(4,60,C.dist),pt=clamp(C.pitch+zo*.62,-.12,1.45),ty=lerp(1.45,.4,zo);C.ty=snap?ty:damp(C.ty,ty,5,dt);const k=snap?1:1-Math.exp(-11*dt);C.x+=(P.x-C.x)*k;C.y+=(P.y+C.ty-C.y)*k;C.z+=(P.z-C.z)*k;const cp=Math.cos(pt);let d=C.dist,x,y,z;
  for(let i=0;i<9;i++){x=C.x+Math.sin(C.yaw)*cp*d;y=C.y+Math.sin(pt)*d;z=C.z+Math.cos(C.yaw)*cp*d;if(y>L.ground(x,z)+.45)break;d*=.88}
  // houses: come closer rather than looking through a wall
  if(y<C.y+7.5&&Math.hypot(C.x-L.VILLAGE.x,C.z-L.VILLAGE.z)<70)for(let t=.12;t<=1;t+=.08){const qx=lerp(C.x,x,t),qz=lerp(C.z,z,t);if((cells.get(ck(qx,qz))||[]).some(c=>c[2]>1.3&&Math.hypot(c[0]-qx,c[1]-qz)<c[2]+.25)){const k=Math.max(.16,t-.1);x=lerp(C.x,x,k);y=lerp(C.y,y,k);z=lerp(C.z,z,k);break}}y=Math.max(y,Math.max(0,L.ground(x,z))+.45);
  cam.position.set(x,y,z);cam.up.set(0,1,0);cam.lookAt(C.x,C.y,C.z);cam.fov=cam.aspect<.8?62:cam.aspect<1.2?54:48;cam.updateProjectionMatrix();cam.updateMatrixWorld()}
/* Where on the ground a tap points. */
const ray=new THREE.Raycaster(),nd=new THREE.Vector2(),pt=new V3();
function groundAt(px,py,cam){nd.set(px/innerWidth*2-1,1-py/innerHeight*2);ray.setFromCamera(nd,cam);const o=ray.ray.origin,d=ray.ray.direction;let t=1,s=.6;for(let i=0;i<260&&t<420;i++){pt.copy(o).addScaledVector(d,t);const h=pt.y-Math.max(floor(pt.x,pt.z),-.1);if(h<0){for(let k=0;k<8;k++){s*=.5;t+=h<0?-s:s;pt.copy(o).addScaledVector(d,t)}return pt.clone()}s=Math.max(.3,h*.42);t+=s}return null}
function start(look){ranger=new LW.Ranger.Ranger(look);LW.scene.add(ranger.g);build();const p=G.S.pos;if(p){P.x=p[0];P.z=p[1]}else{const t=L.trails[0],a=t[6];P.x=a[0];P.z=a[1]}P.y=floor(P.x,P.z);P.yaw=.9;C.x=P.x;C.y=P.y+1.4;C.z=P.z}
const go=(x,z,o={})=>{target={x,z,...o}};
return{P,C,herd,keys,stick,start,update,look,groundAt,go,appear,gone,habitat,HN,floor,push,clearOf,cells,ck,solid,get ranger(){return ranger},get pal(){return pal},get target(){return target},stop(){target=null},reset(){if(pal){pal.c.dispose();pal=null}}}})();
