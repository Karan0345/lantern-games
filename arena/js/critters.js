'use strict';
/* Building creatures from their designs, and moving them. */
LW.Critters=(()=>{
const{skin,cover,furMat,skinMat,eye,withShade,lin}=LW.Sculpt,SP=LW.Species,T=LW.Tex,Q={shellsNear:22,shellsFar:9};
const cache=new Map();

/* ---------- Everything a species shares: skins, coats, materials and small parts ---------- */
function proto(id,near,alt){
  const key=[id,near?1:0,alt?1:0].join();if(cache.has(key))return cache.get(key);
  const sp=SP[id],clay=sp.clay();LW.Sculpt.sockets(clay,sp.eyes);const lod=near?0:1,mats=new Map(),P=(alt?sp.alt:sp.pal).map(lin);clay.pal=P;const layers=[],parts=[],B={};clay.bones.forEach(b=>B[b.n]=b);
  const furs=[];
  const layer=(tag,cell,fur,sk,paint)=>{const g=skin(clay,cell[lod],i=>paint(i,P),{only:tag?q=>q.tag===tag:q=>!q.tag});
    if(fur){const n=near?Q.shellsNear:Q.shellsFar,ig=new THREE.InstancedBufferGeometry();ig.index=g.index;for(const k in g.attributes)ig.setAttribute(k,g.attributes[k]);const s=new Float32Array(n);for(let i=0;i<n;i++)s[i]=i/n;ig.setAttribute('shell',new THREE.InstancedBufferAttribute(s,1));ig.instanceCount=n;ig.boundingSphere=g.boundingSphere;const m=furMat(fur);furs.push(m);layers.push({g:ig,m,cast:false});layers.push({g,m:shadowOnly,cast:true,ghost:true})}
    else layers.push({g,m:k.mat('skin'+(tag||''),{...sp.skin,...sk}),cast:true});return g};
  const geos={},k={P,alt,near,id,
    mat(n,o){if(!mats.has(n))mats.set(n,skinMat(o));return mats.get(n)},
    mesh:(g,m)=>new THREE.Mesh(g,m),
    put(b,o,p=[0,0,0],r,s){if(!B[b])console.error('no bone',b,id);const q=B[b].p;o.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);if(r)o.rotation.set(...r);if(s!==undefined)Array.isArray(s)?o.scale.set(...s):o.scale.setScalar(s);parts.push([b,o])},
    cover(tag,o,m){const z=near?1:1.6;const g=cover(geos[tag],{...o,space:o.space*z,size:o.size*z,max:near?o.max:Math.ceil(o.max/2.3)});layers.push({g,m,cast:true})},
    water(r,c){const g=new THREE.CircleGeometry(1,36).rotateX(-Math.PI/2),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.35,u.getY(i)*.35);const n=T.water.clone();n.needsUpdate=true;const m=LW.patch(new THREE.MeshStandardMaterial({color:c,roughness:.03,normalMap:n,normalScale:new THREE.Vector2(.10,.10),transparent:true,opacity:.86,envMapIntensity:1.5}),{key:'pond'});const o=new THREE.Mesh(g,m);o.scale.set(r[0],1,r[1]);o.userData.flow=n;return o},
    whiskers(b,p,d,l){const f=LW.Nature.buf(),r=rng(5);for(const s of[-1,1])for(let i=0;i<7;i++){const a=(i-3)*.16+r()*.08,L=l*(.7+r()*.5),q=f.p.length/3,y=p[1]+(i-3)*l*.035;const e=[s*(p[0]+d[0]*L),y+Math.sin(a)*L*.55-L*.10,p[2]+d[2]*L+(r()-.5)*L*.3];f.p.push(s*p[0],y-l*.006,p[2],s*p[0],y+l*.006,p[2],...e);for(let j=0;j<3;j++){f.n.push(0,1,.2);f.u.push(0,0);f.c.push(.62,.58,.52)}f.i.push(q,q+1,q+2)}if(near)k.put(b,k.mesh(withShade(LW.Nature.geo(f)),k.mat('whisker',{two:1,rough:.6,bump:0})))},
    feather(w,l,c){const g=k._f??=LW.Sculpt.piece.feather(.5,1),b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(g.p.map((v,i)=>v*(i%3===2?l:w*(i%3?1:1))),3));b.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));b.setAttribute('color',new THREE.Float32BufferAttribute(g.c.flatMap((q,i)=>{const bar=.72+.28*Math.sin(g.u[i*2+1]*19);return c.map(v=>v*q*bar)}),3));b.setIndex(g.i);return new THREE.Mesh(withShade(b,.95),k.mat('feather',{two:1,rough:.72,bump:.25,grain:120}))},
    face(p){for(const m of furs){m.userData.u.uGp.value.set(...p,.105);m.userData.face=true}},
    wings:()=>wingMaker(alt),
    veil(){const n=26,g=new THREE.BufferGeometry(),a=[],r=rng(8);for(let i=0;i<n;i++)a.push((r()-.5)*5.5,-1.0-r()*1.4,(r()-.5)*9);g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.setAttribute('sd',new THREE.Float32BufferAttribute(a.map(()=>r()).slice(0,n),1));const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:Object.assign({uPx:{value:900}},LW.U),vertexShader:'attribute float sd;uniform float uTime,uPx;varying float s;varying vec3 w;void main(){s=sd;vec3 p=position;p.z=mod(p.z-uTime*(.25+sd*.4)+5.,10.)-5.;p.y+=sin(uTime*.4+sd*9.)*.25;vec4 v=modelViewMatrix*vec4(p,1.);w=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*v;gl_PointSize=uPx*(2.2+sd*2.6)/-v.z;}',fragmentShader:LW.GL.common+'varying float s;varying vec3 w;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float n=texture2D(uCloudT,q*.35+s*3.+uTime*.004).g;float a=smoothstep(1.,.1,r+(n-.55)*1.2)*.20;if(a<.004)discard;vec3 c=uAmbU*.30+uSunCol*.16+uNight*vec3(.02,.03,.05);gl_FragColor=vec4(airFog(c,w-cameraPosition),a);}'});const o=new THREE.Points(g,m);o.renderOrder=7;o.frustumCulled=false;k.put('root',o)}};
  geos.body=layer(null,sp.cell,sp.fur,{},sp.paint);
  for(const l of sp.layers||[])geos[l.tag]=layer(l.tag,l.cell,l.fur,l.skin,l.paint);
  sp.parts(k);
  const lid=sp.lids?new THREE.Color(sp.lids).toArray():P[0].map(v=>v*(sp.fur?.34:.7)),eyes=clay.sock.map(({s,e,p})=>{const n=e.own?e.b+(s>0?'L':'R'):e.b;return[n,()=>{const g=eye({...e,c:[0,0,0],yaw:s*e.yaw},lid),b=B[n].p;g.position.set(p[0]-b[0],p[1]-b[1],p[2]-b[2]);return g}]});
  let low=0;if(!sp.fly){low=9;for(const n in geos){const a=geos[n].attributes.position.array;for(let i=1;i<a.length;i+=3)low=Math.min(low,a[i])}}const o={sp,bones:clay.bones,layers,parts,eyes,mats,furs,geos,low,near,users:0,used:performance.now()};cache.set(key,o);if(near)tidy();return o}
/* Close-up models are large, so keep only the last few that were on screen. */
function tidy(){const old=[...cache].filter(([,p])=>p.near&&p.users<=0&&!p.keep).sort((a,b)=>a[1].used-b[1].used);let n=[...cache.values()].filter(p=>p.near).length;for(const[k,p]of old){if(n<=7)break;if(performance.now()-p.used<4000)continue;for(const l of p.layers)l.g.dispose();for(const m of[...p.mats.values(),...p.furs])m.dispose();for(const[,q]of p.parts)q.traverse(x=>x.geometry?.dispose());cache.delete(k);n--}}
const shadowOnly=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});

/* Moth wings: painted scales, veins and eye spots, cut to shape. */
const wingTex={};
function wingMaker(alt){
  const pal=alt?['#cfe8e0','#5f9a94','#1f4a4a','#f3fff9','#e8b04a']:['#e6d3ae','#a87b52','#4a3021','#fbf1da','#e39a3c'],tex=n=>wingTex[n+(alt?1:0)]??=(()=>{const S=512,[c,g]=T.canvas(S),r=rng(n==='fw'?31:32),H=n==='fw';
    const outline=()=>{g.beginPath();if(H){g.moveTo(6,300);g.bezierCurveTo(120,160,330,30,502,44);g.bezierCurveTo(512,120,470,190,462,262);g.bezierCurveTo(440,330,380,372,300,384);g.bezierCurveTo(190,392,80,366,6,336)}else{g.moveTo(8,120);g.bezierCurveTo(130,70,300,78,392,150);g.bezierCurveTo(470,220,440,330,372,392);g.bezierCurveTo(330,430,300,500,250,506);g.bezierCurveTo(200,440,90,380,8,190)}g.closePath()};
    outline();g.save();g.clip();const q=g.createRadialGradient(0,H?320:150,20,0,H?320:150,540);q.addColorStop(0,pal[1]);q.addColorStop(.32,pal[0]);q.addColorStop(.62,pal[3]);q.addColorStop(.74,pal[1]);q.addColorStop(.80,pal[0]);q.addColorStop(1,pal[2]);g.fillStyle=q;g.fillRect(0,0,S,S);
    g.lineWidth=11;g.strokeStyle=pal[2]+'aa';for(const R of H?[205,352]:[190,300]){g.beginPath();for(let a=-1.3;a<1.5;a+=.05){const d=R+9*Math.sin(a*19);g.lineTo(Math.cos(a)*d,(H?320:150)+Math.sin(a)*d)}g.stroke()}
    for(let i=0;i<26000;i++){const x=r()*S,y=r()*S,a=Math.atan2(y-(H?320:150),x);g.strokeStyle=r()<.5?'rgba(255,248,230,.13)':'rgba(40,20,10,.13)';g.lineWidth=1.1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*6,y+Math.sin(a)*6);g.stroke()}
    g.strokeStyle=pal[2]+'88';g.lineWidth=2.2;for(let i=0;i<9;i++){const a=H?lerp(-.62,.12,i/8):lerp(-.12,1.25,i/8);g.beginPath();g.moveTo(8,H?318:150);g.quadraticCurveTo(200,(H?318:150)+Math.tan(clamp(a*.7,-1,1))*200,Math.cos(a)*560,(H?318:150)+Math.sin(a)*560);g.stroke()}
    const spot=(x,y,R)=>{for(const[k,cl]of[[1,pal[2]],[.86,pal[4]],[.66,pal[3]],[.56,'#1b1420'],[.30,alt?'#ffd27a':'#7fb4e6'],[.13,'#0c0810']]){g.fillStyle=cl;g.beginPath();g.ellipse(x,y,R*k,R*k*.92,.2,0,TAU);g.fill()}g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.arc(x-R*.16,y-R*.2,R*.09,0,TAU);g.fill()};H?spot(292,214,46):spot(262,262,62);
    g.restore();outline();g.lineWidth=7;g.strokeStyle=pal[2];g.stroke();return T.cut(g,S)})();
  const mk=n=>k._w?.[n+alt]??((k._w??={})[n+alt]=(()=>{const m=new THREE.MeshLambertMaterial({map:tex(n),side:THREE.DoubleSide,alphaTest:.45});m.alphaToCoverage=true;const u={uGk:{value:0}};m.userData.u=u;return LW.patch(m,{key:'wing',uniforms:u,fh:'uniform float uGk;',f:[['#include <lights_lambert_pars_fragment>',LW.Nature.LEAFLIGHT],['#include <alphatest_fragment>',LW.Nature.SOFTEDGE],['#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;gThin=.8;'],['#include <aomap_fragment>','reflectedLight.indirectDiffuse+=diffuseColor.rgb*uGk;'],['#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);']]})})()),k=wingMaker;
  return(n,mir)=>{const H=n==='fw',W=H?.46:.36,D=H?.40:.38,g=new THREE.PlaneGeometry(1,1,12,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+.5,z=p.getY(i);p.setXYZ(i,(mir?-1:1)*x*W,.030*Math.sin(x*2.6)-.018*x*x+(H?.004:0),-(z+(H?-.12:.24))*D*-1*-1)}g.computeVertexNormals();const nn=g.attributes.normal;for(let i=0;i<nn.count;i++)if(nn.getY(i)<0)nn.setXYZ(i,-nn.getX(i),-nn.getY(i),-nn.getZ(i));const o=new THREE.Mesh(g,mk(n));o.castShadow=true;return o}}

/* ---------- One living creature ---------- */
class Critter{
  constructor(id,o={}){
    const near=!!o.near,sp=SP[id],pr=proto(id,near,!!o.alt);Object.assign(this,{id,sp,near,alt:!!o.alt,size:(sp.scale||1)*(o.size||1),t:Math.random()*50,v:0,ph:Math.random()*TAU,hopT:0,moveK:1,lookY:0,lookP:0,tY:0,tP:0,blink:0,nextBlink:1+Math.random()*3,flick:0,graze:0,wantGraze:0,act:null,glow:0,calm:1,pr});
    pr.users++;this.g=new THREE.Group();this.hold=new THREE.Group();this.g.add(this.hold);this.hold.scale.setScalar(this.size);
    const bones=pr.bones.map(b=>{const n=new THREE.Bone();n.name=b.n;return n});this.B={};pr.bones.forEach((b,i)=>{const q=b.parent<0?[0,0,0]:pr.bones[b.parent].p;bones[i].position.set(b.p[0]-q[0],b.p[1]-q[1],b.p[2]-q[2]);bones[i].userData.rest=bones[i].position.clone();if(b.parent>=0)bones[b.parent].add(bones[i]);this.B[b.n]=bones[i]});
    this.hold.add(bones[0]);bones[0].updateMatrixWorld(true);const inv=bones.map((_,i)=>new THREE.Matrix4().makeTranslation(-pr.bones[i].p[0],-pr.bones[i].p[1],-pr.bones[i].p[2]));this.skel=new THREE.Skeleton(bones,inv);
    for(const l of pr.layers){const m=new THREE.SkinnedMesh(l.g,l.m);m.bind(this.skel,new THREE.Matrix4());m.boundingSphere=l.g.boundingSphere.clone();m.boundingSphere.radius*=1.5;m.castShadow=l.cast;m.receiveShadow=!l.ghost;if(l.ghost)m.renderOrder=-1;this.hold.add(m)}
    for(const[b,p]of pr.parts){if(p.isPoints&&this.size<.6)continue;const c=p.clone();c.traverse(q=>{if(q.isMesh){q.castShadow=near;q.receiveShadow=true}});if(p.userData.flow)this.flow=p.userData.flow;this.B[b].add(c)}
    this.eyes=pr.eyes.map(([b,f])=>{const e=f();this.B[b].add(e);return e});this.bones=bones;this.update(0)}
  /* Start a short action: hop, dodge, strike, hurt, happy, shake, call, eat. */
  play(n,d=.7,o={}){this.act={n,d,t:0,...o}}
  /* Turn the head towards a spot given in world space. */
  look(p){if(!p){this.tY=this.tP=0;return}const a=this.g.position,dx=p.x-a.x,dz=p.z-a.z,h=this.eyeH();this.tY=clamp(wrapA(Math.atan2(dx,dz)-this.g.rotation.y),-1.25,1.25);this.tP=clamp(-Math.atan2(p.y-(a.y+h),Math.hypot(dx,dz)),-.7,.6)}
  eyeH(){return this.sp.h*(this.sp.scale?1:1)*this.size/(this.sp.scale||1)*.82}
  get height(){return this.sp.h*this.size/(this.sp.scale||1)}
  update(dt){
    this.t+=dt;const{B,sp,t}=this;for(const b of this.bones){b.rotation.set(0,0,0);b.position.copy(b.userData.rest)}
    this.lookY=damp(this.lookY,this.tY,sp.plan==='owl'?9:5,dt);this.lookP=damp(this.lookP,this.tP,5,dt);this.graze=damp(this.graze,this.wantGraze*(this.v<.05?1:0),2.2,dt);
    this.nextBlink-=dt;if(this.nextBlink<0){this.nextBlink=1.6+Math.random()*4.2;this.blink=1}this.blink=Math.max(0,this.blink-dt*6);if(Math.random()<dt*.35)this.flick=1;this.flick=Math.max(0,this.flick-dt*3.2);
    PLANS[sp.plan](this,t,dt,B);
    // eyelids
    const bl=Math.max(Math.sin(this.blink*Math.PI),this.sleepy||0);for(const e of this.eyes){const u=e.userData;u.up.rotation.x=lerp(-u.rest*(2-this.calm),.30,bl);u.dn.rotation.x=Math.PI+lerp(u.low,-.22,bl)}
    // whole-body actions
    const h=this.hold,s=this.size;h.position.set(0,-this.pr.low*s,0);h.rotation.set(0,0,0);h.scale.setScalar(s);const a=this.act;if(a){a.t+=dt;const u=clamp(a.t/a.d),H=this.height;ACTS[a.n]?.(this,u,H,h,a);if(u>=1&&!a.hold)this.act=null}
    if(this.grow!==undefined&&this.grow<1)h.scale.multiplyScalar(Math.max(.001,this.grow));
    // glowing parts
    const n=LW.U.uNight.value,pu=.5+.5*Math.sin(t*2.1);if(sp.id==='lumibbit')this.pr.mats.get('skin').userData.u.uGk.value=(.35+.65*Math.pow(pu,3))*(.35-n*.22);if(sp.id==='smoldrin'){const k=(.9+.35*pu)*(1-n*.80);this.pr.mats.get('skin').userData.u.uGk.value=k*1.5;this.pr.mats.get('scale').userData.u.uGk.value=k}
    if(sp.id==='gloamowl')for(const m of this.pr.furs)m.userData.u.uGc.value.set(this.alt?0xbfe0ff:sp.glow).multiplyScalar(.18+n*(.10+.06*pu));const mt=this.pr.mats,g1=(m,v)=>{const x=mt.get(m);if(x)x.userData.u.uGk.value=v};if(sp.id==='huffbelly'){const v=(.55+.45*pu+(this.puff||0)*1.6)*(1-n*.78);g1('skin',v);g1('ember',v)}if(sp.id==='cindle')g1('skin',(.9+.2*Math.sin(t*9)*Math.sin(t*5.3))*(1-n*.76));if(sp.id==='murkmantle'){const v=(.55+.35*pu)*(1-n*.74);g1('skin',v);for(const[,p]of this.pr.parts)if(p.userData.bell)p.userData.bell.uGk.value=v*.75}
    if(sp.id==='nimbaleen')this.pr.mats.get('skin').userData.u.uGk.value=.25-n*.2;
    if(this.flow){this.flow.offset.x=t*.02;this.flow.offset.y=t*.013}}
  /* 0 is normal, 1 is pure light: used when a creature steps into a lantern. */
  light(k){for(const m of[...this.pr.furs,...this.pr.mats.values()])if(m.userData.u?.uLight)m.userData.u.uLight.value=k*7}
  dispose(){if(this.gone)return;this.gone=true;this.pr.users--;this.pr.used=performance.now();this.skel.dispose();this.g.removeFromParent()}}
const ease=u=>u*u*(3-2*u),arc=u=>4*u*(1-u);
const ACTS={
  hop(c,u,H,h){h.position.y+=arc(clamp((u-.15)/.7))*H*.55;const q=u<.15?Math.sin(u/.15*Math.PI)*.16:u>.85?Math.sin((u-.85)/.15*Math.PI)*.14:-.05;h.scale.set(c.size*(1+q*.5),c.size*(1-q),c.size*(1+q*.5))},
  dodge(c,u,H,h,a){const k=Math.sin(u*Math.PI);h.position.x=(a.dir||1)*k*c.sp.r*2.6;h.position.y+=arc(u)*H*.22;h.rotation.z=-(a.dir||1)*k*.22},
  strike(c,u,H,h){const k=u<.35?-ease(u/.35)*.28:u<.55?lerp(-.28,1,ease((u-.35)/.2)):1-ease((u-.55)/.45);h.position.z=k*c.sp.r*(c.reach||2);h.position.y+=Math.max(0,Math.sin(clamp((u-.3)/.35)*Math.PI))*H*.20;h.rotation.x=u<.35?-.16*ease(u/.35):.20*Math.sin(clamp((u-.35)/.4)*Math.PI)},
  hurt(c,u,H,h){h.position.x=Math.sin(u*38)*.05*H*(1-u);h.position.z=-Math.sin(u*Math.PI)*.22*H;h.rotation.x=-Math.sin(u*Math.PI)*.16},
  happy(c,u,H,h){h.position.y+=Math.abs(Math.sin(u*Math.PI*2))*H*.30*(1-u*.4);h.rotation.y=ease(u)*TAU},
  shake(c,u,H,h){h.rotation.z=Math.sin(u*34)*.13*(1-u);h.position.y+=Math.abs(Math.sin(u*17))*.03*H},
  call(c,u,H,h){const k=Math.sin(u*Math.PI);h.scale.set(c.size*(1+k*.05),c.size*(1+k*.07),c.size*(1+k*.05));h.rotation.x=-k*.13;c.B.jaw&&(c.B.jaw.rotation.x=k*.42);c.B.throat&&c.B.throat.scale.setScalar(1+k*.5)},
  eat(c,u,H,h){const k=Math.sin(clamp(u*1.15)*Math.PI);if(c.B.neck)c.B.neck.rotation.x+=k*.75;if(c.B.head)c.B.head.rotation.x+=k*.35+Math.sin(u*44)*.05*k;c.B.jaw&&(c.B.jaw.rotation.x=Math.abs(Math.sin(u*30))*.22*k)},
  faint(c,u,H,h,a){a.hold=true;const k=ease(clamp(u*1.4));h.rotation.z=k*1.25;h.position.y+=k*c.sp.r*.35-smooth(.7,1,u)*H*.1;c.sleepy=k}};

/* ---------- Ways of moving ---------- */
const br=(c,k=1.7)=>.5+.5*Math.sin(c.t*k);
function gait(c,dt,L){const st=L*1.5+.22*c.v;c.ph+=TAU*c.v/st*dt;return clamp(c.v/(c.sp.pace*.75))}
function head(c,kn=.45,kh=.55){const{B}=c;if(B.neck){B.neck.rotation.y=c.lookY*kn;B.neck.rotation.x=c.lookP*kn+c.graze*.78}B.head.rotation.y=c.lookY*(B.neck?kh:1);B.head.rotation.x=c.lookP*(B.neck?kh:1)+c.graze*.30+Math.sin(c.t*9)*.02*c.graze;B.head.rotation.z=Math.sin(c.t*.6)*.03}
const PLANS={
  quad(c,t,dt,B){c.moveK=1;const L=c.height*.55,k=gait(c,dt,L),p=c.ph,A=.50*k,b=br(c);
    for(const[s,o]of[['L',0],['R',Math.PI]]){const q=p+o,f=Math.sin(q),e=Math.max(0,Math.cos(q)),q2=q+Math.PI,f2=Math.sin(q2),e2=Math.max(0,Math.cos(q2));B['fu'+s].rotation.x=-A*f+.04*k;B['fl'+s].rotation.x=A*1.5*e;B['ff'+s].rotation.x=A*(.9*e-.2*f);B['hu'+s].rotation.x=-A*f2*.9;B['hl'+s].rotation.x=A*1.15*e2;B['hf'+s].rotation.x=-A*.7*e2+A*.3*f2}
    B.root.position.y+=Math.abs(Math.sin(p))*.018*c.sp.h*k-.006*b*(1-k);B.root.rotation.z=Math.sin(p)*.022*k+Math.sin(t*.45)*.010;B.chest.rotation.y=Math.sin(p)*.035*k;B.hips.rotation.y=-Math.sin(p)*.045*k;B.chest.scale.set(1+.012*b,1+.012*b,1);head(c);B.neck.rotation.x+=Math.sin(p*2)*.035*k;
    if(B.t1){B.t1.rotation.z=Math.sin(t*2.6)*.22+c.flick*.4*Math.sin(t*22);if(B.t2)B.t2.rotation.z=Math.sin(t*2.6-.7)*.3}if(B.jaw)B.jaw.rotation.x=c.graze*Math.abs(Math.sin(t*4.4))*.16;
    for(const s of['L','R'])if(B['ear'+s]){B['ear'+s].rotation.z=(s==='L'?1:-1)*(Math.sin(c.flick*Math.PI*3)*.28*(s==='L'||c.flick>.5?1:.2)-.05*c.calm)}},
  low(c,t,dt,B){PLANS.quad(c,t,dt,B);const k=clamp(c.v/c.sp.pace);B.root.rotation.z+=Math.sin(c.ph)*.05*k;let i=0;for(const n of['t1','t2','t3','t4']){B[n].rotation.y=Math.sin(c.ph-i*.7)*.12*k+Math.sin(t*.9-i*.6)*.085;B[n].rotation.z=0;B[n].rotation.x=-.02*i;i++}B.head.rotation.x+=Math.sin(t*2.8)*.05*(1-k)},
  hop(c,t,dt,B){const k=clamp(c.v/c.sp.pace),f=lerp(1.7,2.7,k);if(c.v>.05||c.hopT>0){c.hopT+=dt*f;if(c.hopT>=1)c.hopT=c.v>.05?c.hopT-1:0}const u=c.hopT,on=c.v>.05||u>0,air=clamp((u-.12)/.62),y=on?arc(air):0,push=on?smooth(0,.12,u)*smooth(.30,.16,u):0,land=on?smooth(.66,.76,u)*smooth(1,.82,u):0;c.moveK=on?(air>0&&air<1?1.45:.12):1;
    B.root.position.y+=y*.155*(.6+.6*k)-land*.018;B.root.rotation.x=on?lerp(-.26,.20,air)*Math.sin(clamp(u/.8)*Math.PI):0;B.chest.rotation.x=-.12*y;for(const s of['L','R']){B['hu'+s].rotation.x=push*.75+y*.35-land*.45;B['hl'+s].rotation.x=-push*.5+y*.5+land*.1;B['hf'+s].rotation.x=y*.5-push*.2;B['fu'+s].rotation.x=-y*.65+land*.25+push*.2;B['fl'+s].rotation.x=y*.7}
    head(c);const b=br(c,3.1);B.chest.scale.setScalar(1+.012*b);B.head.position.y+=Math.sin(t*13)*.0009;for(const s of['L','R']){const e=s==='L'?1:-1;B['ear'+s].rotation.x=y*.55+land*-.2+(1-c.calm)*-.18;B['ear'+s].rotation.z=e*(-.06+Math.sin(t*.7+e)*.07)+e*Math.sin(c.flick*Math.PI*2)*.22*(e>0?1:.3);B['ear'+s].rotation.y=e*Math.sin(t*.43+e)*.25;B['et'+s].rotation.x=y*.45-c.v*.05}},
  stoat(c,t,dt,B){const k=clamp(c.v/c.sp.pace);if(c.v>.05){c.hopT=(c.hopT+dt*lerp(1.8,2.9,k))%1;c.up=damp(c.up||0,0,8,dt)}else{c.hopT=damp(c.hopT,0,8,dt);if(Math.random()<dt*.4)c.wantUp=Math.random()<.55?1:0;c.up=damp(c.up||0,c.wantUp?1:0,4.5,dt)}
    const w=c.hopT*TAU,g=c.v>.05?k:0,S=Math.sin(w),C=Math.cos(w),up=c.up;c.moveK=1+.4*S*g;B.root.position.y+=Math.max(0,S)*.045*g;B.hips.rotation.x=C*.34*g-up*1.10;B.hips.position.y+=up*.010;B.hips.position.z+=up*.03;B.spine.rotation.x=-C*.30*g+up*.10;B.chest.rotation.x=-C*.38*g+up*.18;B.neck.rotation.x=C*.25*g+up*.35+c.lookP*.5;B.neck.rotation.y=c.lookY*.45;B.head.rotation.x=C*.12*g+up*.42+c.lookP*.5;B.head.rotation.y=c.lookY*.6+Math.sin(t*1.3)*.12*up;
    for(const s of['L','R']){const e=s==='L'?1:-1;B['fu'+s].rotation.x=-S*.85*g+up*.95;B['fl'+s].rotation.x=Math.max(0,C)*.8*g+up*.35;B['ff'+s].rotation.x=up*.5;B['hu'+s].rotation.x=S*.75*g+up*1.02;B['hl'+s].rotation.x=-Math.max(0,-C)*.5*g;B['ear'+s].rotation.z=e*Math.sin(c.flick*9)*.2}
    B.t1.rotation.x=C*.35*g+up*.98-.05;B.t2.rotation.x=C*.3*g;B.t3.rotation.x=C*.25*g-up*.1;B.t1.rotation.y=Math.sin(t*1.9)*.16;B.t2.rotation.y=Math.sin(t*1.9-.8)*.2;B.t3.rotation.y=Math.sin(t*1.9-1.6)*.24},
  frog(c,t,dt,B){const on=c.v>.05;if(on||c.hopT>0){c.hopT+=dt/(on?1.0:.8);if(c.hopT>=1)c.hopT=on?c.hopT-1:0}const u=clamp((c.hopT-.42)/.46),y=c.hopT>.42?arc(u):0,load=smooth(.22,.42,c.hopT)*smooth(.50,.42,c.hopT);c.moveK=u>0&&u<1?2.15:.0;const st=y>0?Math.sin(u*Math.PI):0;
    B.root.position.y+=y*.15-load*.014;B.root.rotation.x=(y>0?lerp(-.45,.35,u):0)+load*.10;for(const s of['L','R']){const e=s==='L'?1:-1;B['hu'+s].rotation.y=e*st*1.15;B['hu'+s].rotation.x=st*.65;B['hl'+s].rotation.y=e*-st*1.75;B['hf'+s].rotation.y=e*st*1.2;B['fu'+s].rotation.x=-st*.8;B['fl'+s].rotation.x=st*.5}
    const q=Math.pow(.5+.5*Math.sin(t*2.1),2);B.throat.scale.set(1+.32*q,1+.26*q,1+.34*q);B.head.rotation.y=c.lookY*.5;B.head.rotation.x=c.lookP*.4;B.chest.rotation.y=c.lookY*.15;B.chest.scale.setScalar(1+.012*Math.sin(t*7))},
  snail(c,t,dt,B){const k=clamp(c.v/c.sp.pace);c.ph+=dt*(1.2+3*k);const w=c.ph;c.moveK=1+.35*Math.sin(w)*k;const r=c.shy=damp(c.shy||0,c.act?.n==='hurt'||c.act?.n==='dodge'?1:0,7,dt);B.f1.position.z+=Math.sin(w)*.014*k;B.f3.position.z+=Math.sin(w+1.4)*.016*k-r*.07;B.f3.scale.setScalar(1-r*.25);B.shell.rotation.z=Math.sin(t*.9)*.035+Math.sin(w)*.03*k;B.shell.rotation.x=Math.sin(w+.6)*.035*k;B.shell.position.y+=Math.sin(w)*.004*k-r*.045;
    B.neck.rotation.y=c.lookY*.55;B.neck.rotation.x=c.lookP*.45+Math.sin(t*.8)*.06+r*.5;B.head.rotation.y=c.lookY*.45;B.head.rotation.x=c.lookP*.4;for(const s of['L','R']){const e=s==='L'?1:-1;B['st'+s].rotation.z=e*-.05+Math.sin(t*1.1+e*1.3)*.13;B['st'+s].rotation.x=Math.sin(t*.9+e)*.16;B['st'+s].scale.y=1-r*.7-.25*Math.sin(c.flick*Math.PI)*(e>0?1:.2)}},
  owl(c,t,dt,B){const k=gait(c,dt,.35),p=c.ph;c.moveK=1;B.root.position.y+=Math.abs(Math.sin(p))*.015*k;B.root.rotation.z=Math.sin(p)*.12*k+Math.sin(t*.5)*.012;B.root.rotation.y=Math.sin(p)*.1*k;for(const[s,o]of[['L',0],['R',Math.PI]]){B['hu'+s].rotation.x=-Math.sin(p+o)*.5*k;B['hf'+s].rotation.x=Math.max(0,Math.cos(p+o))*.7*k}
    const b=br(c,1.5);B.chest.scale.set(1+.012*b,1+.008*b,1+.016*b);B.head.rotation.y=c.lookY*1.05+(c.tY===0?Math.sign(Math.sin(t*.37))*smooth(.55,.75,Math.abs(Math.sin(t*.37)))*.9:0);B.head.rotation.x=c.lookP*.8;B.head.rotation.z=Math.sin(t*.29)>.7?.32*smooth(.7,.9,Math.sin(t*.29)):0;B.head.position.y+=Math.sin(t*2.3)*.0012;
    const a=c.act,f=a&&(a.n==='hop'||a.n==='dodge'||a.n==='happy'||a.n==='strike')?Math.sin(clamp(a.t/a.d)*Math.PI):0;c.fl=damp(c.fl||0,f,14,dt);const w=Math.sin(t*26);for(const s of['L','R']){const e=s==='L'?1:-1;B['w1'+s].rotation.z=e*c.fl*(1.15+.65*w);B['w1'+s].rotation.x=-c.fl*.25;B['w2'+s].rotation.z=e*c.fl*(.35+.35*Math.sin(t*26-.8));B['w1'+s].rotation.y=e*c.fl*.35}B.t1.rotation.x=-c.fl*.5+Math.sin(t*.7)*.03},
  moth(c,t,dt,B){c.moveK=1;const y=(c.sp.fly+Math.sin(t*1.7)*.07+Math.sin(t*2.9)*.035)/c.size*(c.near?1:1);B.root.position.y+=y;B.root.position.x+=Math.sin(t*1.1)*.05;const w=t*21,f=Math.sin(w);B.root.position.y-=f*.012;B.root.rotation.x=-.30+.16*clamp(c.v/c.sp.pace)+Math.sin(t*1.3)*.05;B.root.rotation.z=Math.sin(t*1.1+.6)*.09;for(const s of['L','R']){const e=s==='L'?1:-1;B['fw'+s].rotation.z=e*(.34+.72*f);B['fw'+s].rotation.y=e*(-.10+.12*Math.cos(w));B['hw'+s].rotation.z=e*(.24+.62*Math.sin(w-.45));B['an'+s].rotation.x=Math.sin(t*2.2+e)*.12}B.ab.rotation.x=.10+f*.06;B.ab2.rotation.x=.10;B.head.rotation.y=c.lookY*.5;B.head.rotation.x=c.lookP*.4;for(const m of['fw','hw']){}const q=this.wm??=0},
  ray(c,t,dt,B){c.moveK=1;const k=clamp(c.v/c.sp.pace),w=t*(1.9+1.3*k),A=.34+.12*k;B.root.position.y+=(c.sp.fly+Math.sin(t*.8)*.10)/c.size-Math.sin(w)*.035;B.root.rotation.x=.05*Math.cos(w)-.03;B.root.rotation.z=Math.sin(t*.6)*.09+(c.bank||0);for(const s of['L','R']){const e=s==='L'?1:-1;B['w1'+s].rotation.z=e*(Math.sin(w)*A*.62+.05);B['w2'+s].rotation.z=e*Math.sin(w-.65)*A*.95;B['w3'+s].rotation.z=e*Math.sin(w-1.3)*A*1.30;B['w2'+s].rotation.x=Math.cos(w-.65)*.10;B['w3'+s].rotation.x=Math.cos(w-1.3)*.16;B['h'+s].rotation.x=Math.sin(t*2+e)*.1}let i=0;for(const n of['t1','t2','t3','t4']){B[n].rotation.x=Math.sin(w-1.1-i*.5)*.09;B[n].rotation.y=Math.sin(t*1.1-i*.55)*.11;i++}B.head.rotation.y=c.lookY*.25;B.head.rotation.x=c.lookP*.35},
  whale(c,t,dt,B){c.moveK=1;const w=t*.62;B.root.position.y+=(c.high??c.sp.fly)+Math.sin(t*.23)*1.1;B.root.rotation.x=Math.sin(w+1.2)*.045+(c.tilt||0);B.root.rotation.z=Math.sin(t*.21)*.07+(c.bank||0);B.head.rotation.x=-Math.sin(w)*.035+c.lookP*.15;B.head.rotation.y=c.lookY*.12;let i=0;for(const n of['s1','s2','s3','fluke']){B[n].rotation.x=Math.sin(w-i*.75)*[.09,.16,.24,.42][i];i++}for(const s of['L','R']){const e=s==='L'?1:-1;B['w1'+s].rotation.z=e*(Math.sin(w*1.0+.6)*.20-.05);B['w2'+s].rotation.z=e*Math.sin(w-.2)*.20;B['w3'+s].rotation.z=e*Math.sin(w-.9)*.24}}};
const make=(id,o)=>new Critter(id,o);
/* Build a close-up model early, and hold on to it until the next match. */
const warm=(id,alt)=>{const c=make(id,{near:true,alt});c.pr.keep=true;c.g.position.set(0,-60,0);LW.scene.add(c.g);const R=LW.R,t=R.getRenderTarget();R.setRenderTarget(LW.Post.main);R.compile(c.g,LW.cam,LW.scene);R.setRenderTarget(t);c.dispose()},free=()=>{for(const p of cache.values())p.keep=false};
/* Build the world-size models ahead of time so nothing stutters when a creature appears. */
LW.step('Waking the creatures',()=>{});
return{SP,make,warm,free,proto,Critter,Q,cache,PLANS,ACTS}})();
