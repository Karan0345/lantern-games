'use strict';
/* Eight arenas around the valley, each at its own hour, with a crowd of creatures and a camera that knows where to look. */
LW.Stage=(()=>{
const L=LW.Land,V=LW.Village,W3=THREE.Vector3;
const sh=(a,o)=>{const[x,z]=L.shore(a,o);return{x,z}};
/* a: where the camera stands, seen from the middle of the ring. */
const PLACES={
  green:{n:'Willow Green',x:-14,z:-70,hour:9.4,a:-.62},jetty:{lake:1,n:'Jetty Shore',...sh(Math.PI*1.10,11),hour:17.45,a:-1.75},glade:{n:'Fernlight Glade',x:-152,z:-92,hour:14.1,a:2.35},
  square:{n:'Lakefoot Square',x:-82,z:87,hour:20.8,a:.72},heron:{n:'Heron Stones',ring:0,hour:7.5,a:.62},eastwater:{lake:1,n:'Eastwater Ring',ring:1,hour:17.95,a:1.45},table:{n:'High Table',ring:2,hour:12.4,a:-.75},moon:{lake:1,n:'Moonlit Shore',...sh(-1.30,11),hour:22.4,a:-2.35}};
for(const k in PLACES){const p=PLACES[k];p.id=k;if(p.ring!==undefined){const c=L.CIRCLES[p.ring],s=TAU/9;p.a=Math.PI/2-(Math.round((Math.PI/2-p.a-.35)/s-.5)+.5)*s-.35;p.x=c.x+Math.sin(p.a)*4.2;p.z=c.z+Math.cos(p.a)*4.2}}
LW.Flat=Object.values(PLACES).filter(p=>p.ring===undefined).map(p=>({x:p.x,z:p.z}));
for(const p of Object.values(PLACES))(LW.Keep??=[]).push([p.x,p.z,12],[p.x+Math.sin(p.a)*9,p.z+Math.cos(p.a)*9,6.5]);
const group=new THREE.Group();
/* Lantern posts, rope and bunting round each ring. The side nearest the camera stays open. */
function dress(){
  const b=V.bag(),at=V.at,S=V.shapes,cols=[0xff7d1f,0xf5e9c6,0x2f8f9a,0xf0b84a],fl=cols.map(()=>[]);
  for(const p of Object.values(PLACES)){if(p.ring!==undefined)continue;const R=7.6,n=11,pts=[];for(let i=0;i<=n;i++){const a=p.a+.62+i/n*(TAU-1.24),x=p.x+Math.sin(a)*R,z=p.z+Math.cos(a)*R,y=L.ground(x,z);pts.push(new W3(x,y+2.35,z));V.add(b,'beam',S.box,at(x,y+1.15,z,.13,2.6,.13,a),.7);V.add(b,'dark',S.box,at(x,y+2.46,z,.22,.06,.22,a));V.add(b,'iron',S.cyl,at(x,y+2.32,z,.105,.04,.105),0);V.add(b,'glow',S.cyl,at(x,y+2.19,z,.066,.21,.066),0);V.add(b,'iron',S.cyl,at(x,y+2.07,z,.09,.03,.09),0);V.lamps.push(new W3(x,y+2.2,z))}
    for(let i=0;i<n;i++){const a=pts[i],c=pts[i+1],m=a.clone().add(c).multiplyScalar(.5);m.y-=.42;const cv=new THREE.QuadraticBezierCurve3(a.clone().setY(a.y-.35),m,c.clone().setY(c.y-.35)),g=new THREE.TubeGeometry(cv,10,.011,5);V.add(b,'rope',g,new THREE.Matrix4(),0);for(let k=1;k<9;k++){const t=k/9,q=cv.getPoint(t),d=cv.getTangent(t),f=new THREE.BufferGeometry(),w=.115,h=.23;f.setAttribute('position',new THREE.Float32BufferAttribute([q.x-d.x*w,q.y,q.z-d.z*w,q.x+d.x*w,q.y,q.z+d.z*w,q.x,q.y-h,q.z],3));f.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,.5,1],2));f.computeVertexNormals();fl[(i*8+k)%4].push(f)}}}
  for(const k in b){const m=new THREE.Mesh(V.merge(b[k]),V.mats[k]);m.castShadow=m.receiveShadow=true;group.add(m)}
  fl.forEach((l,i)=>{const m=new THREE.Mesh(V.merge(l),LW.patch(new THREE.MeshLambertMaterial({color:cols[i],side:THREE.DoubleSide}),{key:'flag',vh:LW.GL.ground,v:[['#include <begin_vertex>','#include <begin_vertex>\n{vec2 g=windAt(position.xz*3.);float d=1.-uv.y;transformed.xz+=g*uv.y*.09*(1.+.5*sin(uTime*5.+position.x*4.));}']]}));m.castShadow=true;group.add(m)});
  group.traverse(o=>o.layers.enable(1))}
LW.step('Hanging the lanterns',()=>dress());

/* ---------- Who is on stage ---------- */
let now=null,crowd=[];const men=[null,null];
function set(id,busy=[],looks=[null,null]){
  clear();now=PLACES[id];now.y0=L.ground(now.x,now.z);LW.hour=now.hour;LW.Post.S.cut=true;const all=Object.keys(LW.Species).filter(k=>!busy.includes(k)&&k!=='nimbaleen'&&k!=='murkmantle'),n=LW.low?4:7;
  for(let i=0;i<n;i++){const k=all.splice(Math.random()*all.length|0,1)[0];if(!k)break;const c=LW.Critters.make(k),a=now.a+Math.PI+(i-(n-1)/2)*.34+(Math.random()-.5)*.1,R=now.ring!==undefined?6.4+(i%2)*1.1:9.1+(i%2)*1.2,x=now.x+Math.sin(a)*R,z=now.z+Math.cos(a)*R;c.g.position.set(x,Math.max(L.ground(x,z),-.05),z);c.g.rotation.y=Math.atan2(now.x-x,now.z-z);LW.scene.add(c.g);crowd.push(c)}
  looks.forEach((l,i)=>{if(!l)return;const r=new LW.Ranger.Ranger(l);LW.scene.add(r.g);men[i]=r})}
function clear(){for(const c of crowd)c.dispose();crowd=[];men.forEach((m,i)=>{m?.g.removeFromParent();men[i]=null})}
/* The ring's own directions: "across" runs from left to right on screen, "back" points away from the camera. */
const across=(o=new W3())=>o.set(Math.cos(now.a),0,-Math.sin(now.a)),back=(o=new W3())=>o.set(-Math.sin(now.a),0,-Math.cos(now.a));
const spot=(x,b,o=new W3())=>{o.set(now.x+Math.cos(now.a)*x-Math.sin(now.a)*b,0,now.z-Math.sin(now.a)*x-Math.cos(now.a)*b);o.y=L.ground(o.x,o.z);return o};
function placeMen(sep){men.forEach((m,i)=>{if(!m)return;const s=i?1:-1,p=spot(s*(sep/2+(cam().aspect<.85?1.5:2.15)),1.35);m.g.position.copy(p);m.g.rotation.y=Math.atan2(now.x-p.x,now.z-p.z)+s*.15})}
const cheer=(big)=>{for(const c of crowd)if(!c.act&&Math.random()<(big?.85:.4))setTimeout(()=>c.gone||c.play(Math.random()<.7?'hop':'happy',.7+Math.random()*.3),Math.random()*260)};
/* Rangers point, cheer or slump. */
const pose=(i,p,d=1)=>{const m=men[i];if(m){m.pose=p;m.poseT=0;m.poseD=d}};

/* ---------- Camera ---------- */
const cam=()=>LW.cam,cur={p:new W3(),l:new W3(),f:40},goal={p:new W3(),l:new W3(),f:40,rate:4};let shake=0,drift=0;
/* Aim the camera from ring directions: x across, b back, y up. */
function shot(o){const p=spot(o.x||0,-(o.d||6));goal.p.copy(p);goal.p.y=Math.max(p.y+.35,now.y0+(o.y??1.3));const l=spot(o.lx||0,o.lb||0);goal.l.set(l.x,now.y0+(o.ly??.7),l.z);goal.f=o.f||40;goal.rate=o.rate??4;drift=o.drift??.10;if(o.cut){cur.p.copy(goal.p);cur.l.copy(goal.l);cur.f=goal.f;LW.Post.S.cut=o.cut==='hard'}}
/* The usual view, wide enough for both fighters. */
function wide(sep,big,{near=1,...o}={}){const c=cam(),tall=c.aspect<.85,f=tall?52:38,t=Math.tan(f*Math.PI/360),need=Math.max((tall?sep*.35+big*.45+.28:sep/2+big*.55+1.35)/(t*c.aspect),(big*.62+.55)/t);shot({d:need*near+.4,y:.72+big*.55*near,ly:big*.42+(tall?.12:.16),f,lx:0,...o})}
const jolt=v=>{shake=Math.max(shake,v)};
function update(dt,t){
  if(!now)return;now.y0=L.ground(now.x,now.z);for(const c of crowd){c.look({x:now.x,y:now.y0+.8,z:now.z});c.update(dt)}for(const m of men)if(m){m.update(dt)}
  const k=1-Math.exp(-goal.rate*dt),c=cam();cur.p.lerp(goal.p,k);cur.l.lerp(goal.l,k);cur.f=lerp(cur.f,goal.f,k);shake=damp(shake,0,6,dt);const s=LW.calm?0:shake;c.position.copy(cur.p);const w=LW.calm?0:drift;c.position.x+=Math.sin(t*.35)*w*2+(Math.random()-.5)*s;c.position.y+=Math.sin(t*.27)*w+(Math.random()-.5)*s;c.position.z+=Math.cos(t*.31)*w*2+(Math.random()-.5)*s;c.up.set(0,1,0);c.lookAt(cur.l);c.fov=cur.f;c.updateProjectionMatrix();c.updateMatrixWorld()}
return{PLACES,group,set,clear,across,back,spot,placeMen,cheer,pose,shot,wide,jolt,update,cur,goal,men,get now(){return now},get crowd(){return crowd}}})();
