'use strict';
/* Things people built: the lakeside village, the jetty, the trail bells and the stone circles. */
LW.Village=(()=>{
const L=LW.Land,T=LW.Tex,{HOUSES,BELLNAMES,bellPos}=L,group=new THREE.Group(),bells=[],circles=[],lamps=[],windows=[];
const M4=()=>new THREE.Matrix4(),q=new THREE.Quaternion(),eu=new THREE.Euler();
/* Collect many small shapes into one mesh per material, so the village is cheap to draw. */
const bag=()=>({});
const shapes={box:new THREE.BoxGeometry(1,1,1),cyl:new THREE.CylinderGeometry(1,1,1,14,1),thin:new THREE.CylinderGeometry(1,1,1,7,1)};
const sz=new V3(),GRAIN=new Set(['wood','dark','red','blue']);
function add(b,mat,g,m,uvs=1){const n=g.toNonIndexed?g.index?g.toNonIndexed():g.clone():g;const u=n.attributes.uv,p=n.attributes.position,k=n.attributes.normal;
  // lay the texture on by real size before turning the piece, so planks and stones keep the same scale everywhere
  if(uvs){sz.setFromMatrixScale(m);const o=Math.random();for(let i=0;i<p.count;i++){const x=p.getX(i)*sz.x,y=p.getY(i)*sz.y,z=p.getZ(i)*sz.z,ax=Math.abs(k.getX(i)),ay=Math.abs(k.getY(i)),az=Math.abs(k.getZ(i));let a,c,A,C;if(ay>=ax&&ay>=az){a=x;c=z;A=sz.x;C=sz.z}else if(ax>az){a=z;c=y;A=sz.z;C=sz.y}else{a=x;c=y;A=sz.x;C=sz.y}
    // wood grain follows the long side, bark furrows run up the post, slates run along the ridge
    if(mat==='slate'?ay>.5:GRAIN.has(mat)?C>A*1.6:mat==='beam'?A>C:false)[a,c]=[c,a];u.setXY(i,a*uvs+(GRAIN.has(mat)?o:0),c*uvs+(GRAIN.has(mat)?o*3:0))}}
  n.applyMatrix4(m);
  (b[mat]??=[]).push(n)}
function merge(list){const g=new THREE.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['uv',2]]){let n=0;for(const a of list)n+=a.attributes[k].array.length;const o=new Float32Array(n);n=0;for(const a of list){o.set(a.attributes[k].array,n);n+=a.attributes[k].array.length}g.setAttribute(k,new THREE.BufferAttribute(o,s))}g.computeBoundingSphere();return g}
const at=(x,y,z,sx=1,sy=1,sz=1,ry=0,rx=0,rz=0)=>M4().compose(new V3(x,y,z),q.setFromEuler(eu.set(rx,ry,rz,'YXZ')),new V3(sx,sy,sz));
let mats;
function materials(){
  const std=(t,o={})=>LW.patch(new THREE.MeshStandardMaterial({map:t?.map,normalMap:t?.normalMap,roughness:.9,...o}),{});
  mats={plaster:std(T.plaster),stone:std(T.stones,{normalScale:new THREE.Vector2(1.4,1.4)}),slate:std(T.slates,{roughness:.62,normalScale:new THREE.Vector2(1.5,1.5)}),wood:std(T.planks,{color:0xc9b8a0}),dark:std(T.planks,{color:0x9c8872}),beam:std(T.bark,{color:0xf0dcc6}),
    red:std(T.planks,{color:0xb4553c}),blue:std(T.planks,{color:0x55768c}),glass:LW.patch(new THREE.MeshStandardMaterial({color:0x1a2228,roughness:.08,metalness:.2,emissive:0xffb45e,emissiveIntensity:0}),{}),iron:std(null,{color:0x24262a,metalness:.85,roughness:.45}),
    brass:std(null,{color:0xb98a3c,metalness:1,roughness:.28}),glow:LW.patch(new THREE.MeshStandardMaterial({color:0xffe2ad,roughness:.4,emissive:0xffb050,emissiveIntensity:.2}),{}),rope:std(null,{color:0xa58d62,roughness:1})}}

/* A house from its size and roof pitch. m places it in the world. */
function house(b,m,o){const{w,d,h,p=.95,wall='plaster',door='red'}=o,put=(k,g,mm,uv=.45)=>add(b,k,g,M4().multiplyMatrices(m,mm),uv);
  put('stone',shapes.box,at(0,.15,0,w+.24,1.1,d+.24));put(wall,shapes.box,at(0,.7+h/2,0,w,h,d));
  const rh=w/2*p,ov=.5,sl=Math.hypot(w/2+ov,(w/2+ov)*p),an=Math.atan(p),y0=.7+h;
  // gable ends
  const tri=new THREE.BufferGeometry();const gp=[],z=d/2;for(const s of[1,-1]){const a=[-w/2,0,z*s],c=[w/2,0,z*s],t=[0,rh,z*s];gp.push(...(s>0?[...a,...c,...t]:[...c,...a,...t]))}tri.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));tri.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(12),2));tri.computeVertexNormals();put(o.gable||wall,tri,at(0,y0,0));
  for(const s of[1,-1]){put('slate',shapes.box,at(s*(w/2+ov)/2,y0+rh-(w/2+ov)*p/2+.07,0,sl,.13,d+ov*2,0,0,-s*an),.34);put('dark',shapes.box,at(s*(w/2+ov)/2,y0+rh-(w/2+ov)*p/2-.02,d/2+ov-.05,sl,.2,.09,0,0,-s*an));put('dark',shapes.box,at(s*(w/2+ov)/2,y0+rh-(w/2+ov)*p/2-.02,-d/2-ov+.05,sl,.2,.09,0,0,-s*an))}
  put('dark',shapes.box,at(0,y0+rh+.10,0,.24,.13,d+ov*2+.04));
  // timber frame
  if(o.frame){for(const x of[-w/2,w/2])for(const zz of[-d/2,d/2])put('beam',shapes.box,at(x,.7+h/2,zz,.19,h,.19));for(const zz of[-d/2,d/2]){put('beam',shapes.box,at(0,y0,zz,w+.1,.18,.16));put('beam',shapes.box,at(0,.75,zz,w+.1,.16,.16));put('beam',shapes.box,at(0,y0+rh/2,zz,.16,rh,.12));for(const s of[1,-1])put('beam',shapes.box,at(s*w*.24,y0+rh*.26,zz,.13,rh*.72,.1,0,0,s*.62))}for(const x of[-w/2,w/2])put('beam',shapes.box,at(x,y0,0,.16,.18,d+.1))}
  const win=(x,y,zz,ry,ww=.86,hh=1.05)=>{const c=Math.cos(ry),s=Math.sin(ry),f=(dx,dy,dz,a,e,g,k,uv)=>put(k,shapes.box,at(x+dx*c+dz*s,y+dy,zz-dx*s+dz*c,a,e,g,ry),uv);f(0,0,.03,ww,hh,.04,'glass',0);windows.push(1);f(0,hh/2+.05,.06,ww+.24,.11,.13,'wood');f(0,-hh/2-.05,.09,ww+.28,.1,.2,'wood');f(-ww/2-.05,0,.06,.1,hh,.12,'wood');f(ww/2+.05,0,.06,.1,hh,.12,'wood');f(0,0,.06,.05,hh,.05,'wood');f(0,.08,.06,ww,.05,.05,'wood');
    if(o.shutters){f(-ww/2-.32,0,.05,.42,hh+.06,.06,door);f(ww/2+.32,0,.05,.42,hh+.06,.06,door)}};
  const n=Math.max(1,Math.round(d/2.7)),wy=.7+Math.min(h*.55,1.55);
  put(door,shapes.box,at(-w*.18,.7+1.0,d/2+.03,.98,2.0,.08));for(const s of[-1,1])put('wood',shapes.box,at(-w*.18+s*.56,.7+1.02,d/2+.06,.13,2.12,.14));put('wood',shapes.box,at(-w*.18,.7+2.12,d/2+.06,1.28,.14,.16));put('brass',shapes.thin,at(-w*.18+.36,1.65,d/2+.1,.035,.05,.035,0,Math.PI/2),0);put('stone',shapes.box,at(-w*.18,.42,d/2+.45,1.5,.4,.8));
  win(w*.24,wy,d/2,0);if(rh>2)win(0,y0+rh*.34,d/2,0,.62,.8);win(-w*.2,wy,-d/2,Math.PI);win(w*.22,wy,-d/2,Math.PI);for(let i=0;i<n;i++){const zz=(i+.5)/n*d-d/2;win(w/2,wy,zz,Math.PI/2);win(-w/2,wy,zz,-Math.PI/2)}
  put('stone',shapes.box,at(w*.26,y0+rh*.85,-d*.24,.72,rh*1.0+1.1,.72));put('dark',shapes.box,at(w*.26,y0+rh*1.35+.62,-d*.24,.86,.12,.86));
  const c=new V3(w*.26,y0+rh*1.35+.8,-d*.24).applyMatrix4(m);if(o.smoke)smokes.push(c)}
const smokes=[];
function lamp(b,x,z,ry=0){const y=L.ground(x,z),m=at(x,y,z,1,1,1,ry),put=(k,g,mm,uv=.45)=>add(b,k,g,M4().multiplyMatrices(m,mm),uv);put('dark',shapes.box,at(0,1.35,0,.13,2.8,.13));put('dark',shapes.box,at(.28,2.66,0,.62,.09,.09));put('dark',shapes.box,at(.2,2.46,0,.36,.07,.07,0,0,.75));put('iron',shapes.thin,at(.5,2.55,0,.012,.18,.012),0);
  put('iron',shapes.cyl,at(.5,2.44,0,.12,.05,.12),0);put('glow',shapes.cyl,at(.5,2.29,0,.075,.23,.075),0);put('iron',shapes.cyl,at(.5,2.15,0,.10,.035,.10),0);for(let k=0;k<4;k++){const a=k*Math.PI/2+.4;put('iron',shapes.thin,at(.5+Math.cos(a)*.09,2.29,Math.sin(a)*.09,.008,.25,.008),0)}
  const p=new V3(.5,2.25,0).applyMatrix4(m);lamps.push(p)}
function fence(b,pts){for(let i=0;i<pts.length;i++){const[x,z]=pts[i],y=L.ground(x,z);add(b,'beam',shapes.box,at(x,y+.5,z,.13,1.25,.13,i*.7),.6);if(i){const[a,c]=pts[i-1],y0=L.ground(a,c),d=Math.hypot(x-a,z-c),ry=Math.atan2(-(z-c),x-a),rz=Math.atan2(y-y0,d);for(const h of[.42,.86])add(b,'beam',shapes.box,at((x+a)/2,(y+y0)/2+h,(z+c)/2,d+.25,.09,.06,ry,0,rz),.6)}}}

function village(){const b=bag();for(const[x,z,ry,o]of HOUSES){let y=99;for(const[a,c]of[[-1,-1],[1,-1],[-1,1],[1,1],[0,0]])y=Math.min(y,L.ground(x+(a*o.w*Math.cos(ry)+c*o.d*Math.sin(ry))/2,z+(-a*o.w*Math.sin(ry)+c*o.d*Math.cos(ry))/2));house(b,at(x,y,z,1,1,1,ry),o);L.stamp(3,x,z,Math.max(o.w,o.d)*.78,.6,'mul')}
  for(const[x,z,r]of[[-74,83.5,2.2],[-92,86,0],[-107,82,.8],[-60,96,1.2],[-128,88.5,.2],[-52,63,.4]])lamp(b,x,z,r);
  fence(b,[[-97,103],[-95,106],[-92.5,108.5],[-89.5,110],[-86,110.6],[-82.5,110.2]]);fence(b,[[-79,58],[-76,60],[-73.5,62.5],[-72,65.5]]);fence(b,[[-111,87],[-114.5,87.6],[-118,87.2],[-121.5,86]]);
  // the well
  const wx=-90,wz=78.5,wy=L.ground(wx,wz);add(b,'stone',new THREE.CylinderGeometry(1.05,1.1,.95,20,1,true),at(wx,wy+.45,wz),.45);add(b,'stone',new THREE.TorusGeometry(1.05,.13,6,20).rotateX(Math.PI/2),at(wx,wy+.93,wz),.45);for(const s of[-1,1])add(b,'beam',shapes.box,at(wx+s*.98,wy+1.4,wz,.13,1.9,.13),.6);for(const s of[-1,1])add(b,'slate',shapes.box,at(wx,wy+2.52,wz+s*.42,2.7,.09,1.05,0,s*.62),.34);add(b,'beam',shapes.thin,at(wx,wy+1.95,wz,.07,1.9,.07,0,0,Math.PI/2),.6);add(b,'rope',shapes.thin,at(wx+.1,wy+1.45,wz,.018,1,.018),0);
  // the jetty and a rowing boat
  const a0=Math.PI*.98,[sx,sz]=L.shore(a0,4),[ex,ez]=L.shore(a0,-15),dl=Math.hypot(ex-sx,ez-sz),ry=Math.atan2(-(ez-sz),ex-sx);for(let k=0;k<dl/.26;k++){const t=k*.26/dl;add(b,'wood',shapes.box,at(lerp(sx,ex,t),.56+Math.sin(k*3.7)*.012,lerp(sz,ez,t),.225,.06,1.9+Math.sin(k*5.1)*.05,ry),.6)}
  for(let k=0;k<=5;k++)for(const s of[-1,1]){const t=k/5,px=lerp(sx,ex,t)+Math.sin(ry)*s*.92,pz=lerp(sz,ez,t)+Math.cos(ry)*s*.92;add(b,'beam',shapes.thin,at(px,-.6,pz,.10,3.2,.10),.6)}lampOnJetty(b,ex,ez,ry);
  const bo=boat();bo.position.set(lerp(sx,ex,.8)+Math.sin(ry)*2.4,.02,lerp(sz,ez,.8)+Math.cos(ry)*2.4);bo.rotation.y=ry+.12;group.add(bo);LW.tick.push((dt,t)=>{bo.position.y=.03+Math.sin(t*.9)*.025;bo.rotation.z=Math.sin(t*.7)*.022;bo.rotation.x=Math.sin(t*.53)*.012});
  for(const k in b){const m=new THREE.Mesh(merge(b[k]),mats[k]);m.castShadow=m.receiveShadow=true;group.add(m)}}
function lampOnJetty(b,x,z,ry){const m=at(x,.56,z,1,1,1,ry),put=(k,g,mm,uv=.45)=>add(b,k,g,M4().multiplyMatrices(m,mm),uv);put('dark',shapes.box,at(-.2,.95,.8,.11,1.9,.11));put('iron',shapes.cyl,at(-.2,2.12,.8,.12,.05,.12),0);put('glow',shapes.cyl,at(-.2,1.98,.8,.075,.22,.075),0);lamps.push(new V3(-.2,2,.8).applyMatrix4(m))}
/* A clinker-built rowing boat: ribs of a hull joined along its length. */
function boat(){const N=16,K=10,P=[],ix=[],len=1.75;for(const inn of[0,1])for(let i=0;i<=N;i++){const t=i/N*2-1,w=(.62-inn*.035)*Math.pow(1-Math.pow(Math.abs(t),2.6),.62),sh=.40+.17*t*t,kl=-.13+.20*Math.pow(Math.abs(t),3);for(let j=0;j<=K;j++){const a=(j/K*2-1),s=Math.sign(a)*Math.pow(Math.abs(a),.62);P.push(t*len,lerp(kl+inn*.035,sh,Math.pow(Math.abs(a),2.2)),s*w)}}
  const row=K+1;for(let q=0;q<2;q++)for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=q*(N+1)*row+i*row+j,b=a+1,c=a+row,d=c+1;q?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);const u=[];for(let i=0;i<P.length;i+=3)u.push(P[i]*.5,(P[i+1]+Math.abs(P[i+2]))*.9);g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.computeVertexNormals();
  const o=new THREE.Group(),hull=new THREE.Mesh(g,LW.patch(new THREE.MeshStandardMaterial({map:T.planks.map,normalMap:T.planks.normalMap,color:0x9fb6bd,roughness:.7,side:THREE.DoubleSide}),{}));o.add(hull);const b=bag();for(const x of[-.75,.05,.85])add(b,'wood',shapes.box,at(x,.25,0,.24,.045,1.05),.6);for(const s of[-1,1])add(b,'wood',shapes.thin,at(.1,.36,s*.22,.022,2.3,.022,.08*s,0,Math.PI/2),.6);for(const k in b)o.add(new THREE.Mesh(merge(b[k]),mats[k]));o.traverse(m=>{m.castShadow=m.receiveShadow=true});return o}

/* ---------- Trail bells: ring one for supplies ---------- */
function makeBells(){
  const prof=[[0,.62],[.10,.62],[.17,.57],[.20,.48],[.215,.34],[.25,.18],[.31,.07],[.355,.02],[.36,-.01],[.335,-.01],[.30,.05],[.22,.18],[.18,.34],[.16,.48],[0,.54]].map(([x,y])=>new THREE.Vector2(x,y));const bg=new THREE.LatheGeometry(prof,36),bm=LW.patch(new THREE.MeshStandardMaterial({color:0xa6763a,metalness:1,roughness:.34,normalMap:T.plaster.normalMap,normalScale:new THREE.Vector2(.25,.25)}),{});
  const b=bag();bellPos.forEach(([x,z,ry],i)=>{const y=L.ground(x,z),m=at(x,y,z,1,1,1,ry+Math.PI/2),put=(k,g,mm,uv=.45)=>add(b,k,g,M4().multiplyMatrices(m,mm),uv);
    for(const s of[-1,1]){put('beam',shapes.box,at(s*.82,1.15,0,.17,2.6,.17,0,0,s*.05),.7);put('stone',shapes.box,at(s*.88,.06,0,.46,.42,.46,.2*s));put('beam',shapes.box,at(s*.52,2.08,0,.10,.72,.10,0,0,s*.80),.7)}put('beam',shapes.box,at(0,2.42,0,2.1,.17,.19),.7);
    for(const s of[-1,1])put('slate',shapes.box,at(0,2.76,s*.30,2.3,.07,.74,0,s*.66),.34);put('dark',shapes.box,at(0,2.99,0,2.34,.08,.12));put('wood',shapes.box,at(-1.32,1.55,.0,.95,.30,.05,0,0,.02),.7);
    // the little lantern tells you whether the bell is rested
    put('iron',shapes.cyl,at(.98,1.98,.12,.09,.035,.09),0);put('iron',shapes.cyl,at(.98,1.74,.12,.08,.03,.08),0);
    const o=new THREE.Group();o.position.set(x,y,z);o.rotation.y=ry+Math.PI/2;const sw=new THREE.Group();sw.position.y=2.33;const bl=new THREE.Mesh(bg,bm);bl.position.y=-.72;const cl=new THREE.Mesh(new THREE.SphereGeometry(.055,12,8),mats.iron);cl.position.y=-.72;const rp=new THREE.Mesh(shapes.thin,mats.rope);rp.scale.set(.013,.62,.013);rp.position.y=-1.06;sw.add(bl,cl,rp);
    const lt=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.18,10),LW.patch(new THREE.MeshStandardMaterial({color:0xffe2ad,emissive:0xffa63d,emissiveIntensity:3}),{key:'belllight'}));lt.position.set(.98,1.86,.12);o.add(sw,lt);o.traverse(q=>{if(q.isMesh)q.castShadow=q.receiveShadow=true});group.add(o);
    bells.push({i,n:BELLNAMES[i],x,z,y,g:o,swing:sw,light:lt,amp:0,ph:0,ready:0});L.stamp(0,x,z,1.7,.75)});
  for(const k in b){const m=new THREE.Mesh(merge(b[k]),mats[k]);m.castShadow=m.receiveShadow=true;group.add(m)}
  LW.tick.push((dt,t)=>{for(const o of bells){if(o.amp>.002){o.ph+=dt*5.4;o.amp*=Math.exp(-dt*.75);o.swing.rotation.x=Math.sin(o.ph)*o.amp}else o.swing.rotation.x=Math.sin(t*.8+o.i)*.012;const rd=Date.now()>o.ready;o.light.material.emissiveIntensity=damp(o.light.material.emissiveIntensity,(rd?3+Math.sin(t*2+o.i)*.6:.05)*(1-LW.U.uNight.value*.80),3,dt)}})}

/* ---------- Stone circles ---------- */
function makeCircles(){const gs=[5,6,7].map(s=>LW.Nature.rock(s*31,{shape:[.62,1.75,.42],cuts:22,detail:4})),r=rng(303);
  // carved lines that glow in the colour of whoever holds the ring
  L.CIRCLES.forEach((c,ci)=>{const u={uGlow:{value:new THREE.Color(.3,.75,1)},uAmt:{value:1}},m=LW.Nature.stoneMat({key:'circle',moss:.75,uniforms:u,fh:'uniform vec3 uGlow;uniform float uAmt;float gCut=0.;',f:`{vec3 p=vL;float y=p.y*2.4;vec2 s=vec2(p.x*3.2,y);float w=.055;
      float ln=min(abs(length(s-vec2(0.,1.6))-.75),abs(length(s-vec2(0.,1.6))-.38));ln=min(ln,max(abs(s.x),abs(y+.9)-1.45));ln=min(ln,max(abs(abs(s.x)-.5+max(0.,-(y+.6))*.35),abs(y+1.1)-.9));
      float f=smoothstep(.55,.85,abs(normalize(vNw).y)<.5?1.:0.)*step(.12,p.z);gCut=smoothstep(w,w*.35,ln)*f;diffuseColor.rgb*=1.-gCut*.7;}`});
    m.userData.u=u;const M=m.onBeforeCompile;m.onBeforeCompile=s=>{M(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=uGlow*gCut*uAmt*(.55+.45*sin(uTime*1.3+vP.x*.4+vP.z*.3))*(1.-uNight*.86);')};
    const n=9,o={i:ci,n:c.n,x:c.x,z:c.z,y:c.y,u,stones:[]};for(let k=0;k<n;k++){const a=k/n*TAU+.35,R=9.2,x=c.x+Math.cos(a)*R,z=c.z+Math.sin(a)*R,s=1.05+r()*.42,g=new THREE.Mesh(gs[k%3],m);g.position.set(x,L.ground(x,z)+1.45*s,z);g.rotation.set((r()-.5)*.1,Math.atan2(c.x-x,c.z-z)+(r()-.5)*.12,(r()-.5)*.13);g.scale.set(s*(.95+r()*.3),s*(.95+r()*.35),s*1.05);g.castShadow=g.receiveShadow=true;group.add(g);o.stones.push(g);L.stamp(3,x,z,1.9,.6,'mul')}
    const cap=new THREE.Mesh(LW.Nature.rock(77+ci,{shape:[1.6,.26,1.45],cuts:18,detail:4}),m);cap.position.set(c.x,L.ground(c.x,c.z)+.05,c.z);cap.receiveShadow=cap.castShadow=true;group.add(cap);circles.push(o)})}

/* ---------- Smoke, lamps and windows ---------- */
function living(){const n=smokes.length*16,g=new THREE.BufferGeometry(),p=new Float32Array(n*3),a=new Float32Array(n*2);for(let i=0;i<n;i++){const s=smokes[i/16|0];p.set([s.x,s.y,s.z],i*3);a.set([(i%16)/16,Math.random()],i*2)}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('a',new THREE.BufferAttribute(a,2));g.computeBoundingSphere();g.boundingSphere.radius+=16;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:Object.assign({uPx:{value:900}},LW.U),vertexShader:'uniform float uTime,uPx;uniform sampler2D uCloudT;'+LW.GL.ground+'attribute vec2 a;varying float k,s;varying vec3 w;void main(){k=fract(a.x+uTime*.055);s=a.y;vec3 p=position;p.y+=k*8.5;vec2 g=uWind.xy*uWind.z;p.xz+=g*k*k*9.+vec2(sin(uTime*.5+a.y*9.+k*5.),cos(uTime*.4+a.y*7.+k*4.))*.35*k;w=p;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=uPx*(.35+k*2.4)/-v.z;}',
    fragmentShader:LW.GL.common+'varying float k,s;varying vec3 w;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float n=texture2D(uCloudT,q*.45+s*3.+vec2(0.,k*.4)).g;float a=smoothstep(1.,.15,r+(n-.55)*1.1)*smoothstep(0.,.1,k)*(1.-k)*.30;if(a<.004)discard;vec3 c=(uAmbU*.75+uSunCol*.42)*.30;gl_FragColor=vec4(airFog(c,w-cameraPosition),a);}'});
  const pts=new THREE.Points(g,m);pts.renderOrder=6;group.add(pts);LW.Smoke=m;
  LW.tick.push((dt,t)=>{const n=LW.U.uNight.value,d=smooth(.16,-.05,LW.sunEl);mats.glass.emissiveIntensity=d*lerp(1.5,.30,n);mats.glow.emissiveIntensity=.15+d*lerp(6,1.3,n)})}
LW.step('Building the village',()=>{materials();village()});
LW.step('Hanging the trail bells',()=>{makeBells();makeCircles();living();LW.U.uMask.value.needsUpdate=true;group.traverse(o=>o.layers.enable(1))});
return{group,bells,circles,lamps,HOUSES,add,bag,merge,at,shapes,get mats(){return mats}}})();
