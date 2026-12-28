'use strict';
/* Trees, grass, flowers, ferns, rocks and the lake. */
LW.Nature=(()=>{
const L=LW.Land,T=LW.Tex,U=LW.U,GL=LW.GL,group=new THREE.Group(),N=Noise(99);
const n3=(x,y,z)=>(N.n(x+z*.31,y-z*.17)+N.n(y+13.1,z+x*.23)+N.n(z+7.7,x+31.3))*.6;

/* ---------- Building shapes ---------- */
const buf=()=>({p:[],n:[],u:[],c:[],i:[]});
const geo=(...bs)=>{const g=new THREE.BufferGeometry(),p=[],n=[],u=[],c=[],ix=[];let v=0;bs.forEach((b,k)=>{g.addGroup(ix.length,b.i.length,k);for(const q of b.p)p.push(q);for(const q of b.n)n.push(q);for(const q of b.u)u.push(q);for(const q of b.c)c.push(q);for(const q of b.i)ix.push(q+v);v+=b.p.length/3});
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeBoundingSphere();return g};
/* A tapering tube along a list of [point, radius]. */
function tube(o,pts,sides,rep=1,shade=()=>1){let ref=new V3(.3,.1,1).normalize(),v=0;const d=new V3(),s=new V3(),t=new V3(),base=o.p.length/3;
  pts.forEach(([p,r],k)=>{(k<pts.length-1?d.copy(pts[k+1][0]).sub(p):d.copy(p).sub(pts[k-1][0])).normalize();s.crossVectors(d,ref).normalize();t.crossVectors(s,d);ref=t.clone().negate().cross(d).cross(d).normalize();if(ref.lengthSq()<.5)ref.set(1,0,0);s.crossVectors(d,ref).normalize();t.crossVectors(s,d);
    if(k)v+=p.distanceTo(pts[k-1][0]);const a=shade(p,k);
    for(let i=0;i<=sides;i++){const q=i/sides*TAU,c=Math.cos(q),e=Math.sin(q),x=s.x*c+t.x*e,y=s.y*c+t.y*e,z=s.z*c+t.z*e;o.p.push(p.x+x*r,p.y+y*r,p.z+z*r);o.n.push(x,y,z);o.u.push(i/sides*rep,v*.32);o.c.push(a,a,a)}
    if(k)for(let i=0;i<sides;i++){const a=base+(k-1)*(sides+1)+i,b=a+sides+1;o.i.push(a,b,a+1,b,b+1,a+1)}})}
/* A flat card. nrm gives each corner its own direction so a clump of cards is lit like one round mass. */
function card(o,c,r,u,w,h,nrm,ao,uv=[0,0,1,1]){const b=o.p.length/3;for(const[a,e]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const x=c.x+r.x*a*w+u.x*e*h,y=c.y+r.y*a*w+u.y*e*h,z=c.z+r.z*a*w+u.z*e*h,n=nrm(x,y,z);o.p.push(x,y,z);o.n.push(n.x,n.y,n.z);o.u.push(a<0?uv[0]:uv[2],e<0?uv[1]:uv[3]);o.c.push(ao,ao,ao)}o.i.push(b,b+1,b+2,b,b+2,b+3)}

/* ---------- Trees ---------- */
function broadleaf(seed,o){
  const r=rng(seed),bark=buf(),leaf=buf(),bark2=buf(),leaf2=buf(),tips=[],perp=new V3(),side=new V3(),K=new V3(0,o.h*.62,0);
  const grow=(p,d,len,rad,lv)=>{const n=lv===0?8:5,pts=[[p.clone(),lv===0?rad*1.55:rad]];let q=p.clone();const dir=d.clone();
    for(let k=1;k<=n;k++){const t=k/n,wob=lv===0?o.bend:.34;dir.x+=(r()-.5)*wob;dir.z+=(r()-.5)*wob;dir.y+=lv===0?.05:lv===1?.075:.03;dir.normalize();q=q.clone().addScaledVector(dir,len/n);pts.push([q,rad*lerp(1,lv===0?.34:.28,Math.pow(t,.8))]);
      if(lv<2&&t>(lv===0?o.bare:.22)){const m=lv===0?(k%2?2:3):(r()<.78?1:2);for(let j=0;j<m;j++){const az=(k*2.4+j*2.09)+r()*.9,ti=lv===0?lerp(1.25,.5,t)+(r()-.5)*.3:.55+r()*.55;perp.set(1,0,0).cross(dir).normalize();side.crossVectors(dir,perp);const c=dir.clone().multiplyScalar(Math.cos(ti)).addScaledVector(perp,Math.sin(ti)*Math.cos(az)).addScaledVector(side,Math.sin(ti)*Math.sin(az)).normalize();
        grow(q,c,len*(lv===0?o.wide*lerp(1,.5,t):.58)*(.75+r()*.45),rad*lerp(.52,.28,t)*(lv===0?.8:.7),lv+1)}}
      if(lv===2&&k>=2||lv===1&&t>.7||lv===0&&k===n)tips.push(q)}
    tube(bark,pts,lv===0?9:lv===1?6:4,lv===0?2:1,p=>lv===0?clamp(.45+p.y*.35,.45,1):.8);
    if(lv===0)tube(bark2,pts.filter((_,k)=>k%2===0),6,2,p=>clamp(.45+p.y*.35,.45,1));else if(lv===1)tube(bark2,[pts[0],pts[2],pts[5]],3,1,()=>.7)};
  grow(new V3(0,-.25,0),new V3((r()-.5)*.12,1,(r()-.5)*.12).normalize(),o.h*.80,o.rad,0);
  let R=0,ylo=99;for(const t of tips){R=Math.max(R,Math.hypot(t.x,t.z));ylo=Math.min(ylo,t.y)}K.y=lerp(ylo,o.h,.42);const Ry=(o.h-ylo)*.6;
  const out=new V3(),nr=(x,y,z)=>out.set((x-K.x)/R,(y-K.y)/Ry+.25,(z-K.z)/R).normalize();
  const ax=new V3(),ay=new V3(),rn=()=>new V3(r()-.5,r()-.5,r()-.5).normalize();
  const put=(b,t,size)=>{const c=t.clone().addScaledVector(rn(),size*.35),o2=nr(c.x,c.y,c.z).clone(),f=rn().multiplyScalar(.75).add(o2).normalize();ax.crossVectors(f,rn()).normalize();ay.crossVectors(f,ax);
    const dep=clamp(Math.hypot((c.x-K.x)/R,(c.y-K.y)/Ry,(c.z-K.z)/R)),low=smooth(ylo-1,ylo+(o.h-ylo)*.75,c.y);card(b,c,ax,ay,size*.5,size*.5,nr,clamp(.24+.62*dep*dep+.24*low))};
  tips.forEach((t,k)=>{for(let j=0;j<o.cards;j++)put(leaf,t,o.size*(.8+r()*.45));if(k%o.thin===0){put(leaf2,t,o.size*2.05);put(leaf2,t,o.size*1.8)}});
  return[geo(bark,leaf),geo(bark2,leaf2)]}
function conifer(seed,o){
  const r=rng(seed),bark=buf(),leaf=buf(),bark2=buf(),leaf2=buf(),pts=[];let x=0,z=0;for(let k=0;k<=8;k++){pts.push([new V3(x,k/8*o.h-.25,z),o.rad*(k===0?1.5:1)*(1-k/8*.93)]);x+=(r()-.5)*.10;z+=(r()-.5)*.10}
  tube(bark,pts,8,2,p=>.6);tube(bark2,pts.filter((_,k)=>k%4===0),5,2,()=>.6);
  const branch=(b,y,az,len,dr,ao,w)=>{const c=Math.cos(az),s=Math.sin(az),i=b.p.length/3,wd=len*w;for(let k=0;k<3;k++){const t=k/2,q=len*t*Math.cos(dr*(1.1-t*.7)),yy=y-len*t*Math.sin(dr)+t*t*len*.20;for(const e of[-1,1]){const px=c*q-s*wd*e,pz=s*q+c*wd*e;b.p.push(px,yy-Math.abs(e)*wd*.16*(k?1:.2),pz);const nx=c*.55+(-s*e)*.35,nz=s*.55+c*e*.35;const l=1/Math.hypot(nx,.75,nz);b.n.push(nx*l,.75*l,nz*l);b.u.push(t,e*.5+.5);const a=ao*lerp(.42,1,t);b.c.push(a,a,a)}if(k)b.i.push(i+k*2-2,i+k*2-1,i+k*2,i+k*2,i+k*2-1,i+k*2+1)}};
  const wh=o.whorls;for(let k=0;k<wh;k++){const t=k/(wh-1),y=lerp(o.bare,o.h*.985,Math.pow(t,.93)),len=o.wide*(Math.pow(1-t,.82)*.95+.07)*(.86+r()*.28),n=t>.9?4:6,a0=r()*TAU;
    for(let j=0;j<n;j++)if(r()<.94)branch(leaf,y+(r()-.5)*.25,a0+j/n*TAU+(r()-.5)*.4,len*(.8+r()*.35),lerp(.42,-.35,t)+(r()-.5)*.14,.55+.45*t,.40);
    if(k%2===0)for(let j=0;j<4;j++)branch(leaf2,y,a0+j/4*TAU+k,len*1.05,lerp(.42,-.35,t),.55+.45*t,.62)}
  return[geo(bark,leaf),geo(bark2,leaf2)]}

/* Light passes through thin leaves, so they glow when the sun is behind them. */
const LEAFLIGHT=`#include <lights_lambert_pars_fragment>
float gThin=1.;
void RE_Leaf(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight){
  float nl=dot(geometryNormal,directLight.direction),f=clamp(nl*.68+.32,0.,1.);
  float tr=pow(clamp(dot(-geometryViewDir,directLight.direction),0.,1.),3.)*.95+clamp(-nl,0.,1.)*.22;
  vec3 c=directLight.color*RECIPROCAL_PI*material.diffuseColor;
  reflectedLight.directDiffuse+=c*(f+vec3(1.25,1.30,.45)*tr*gThin);}
#undef RE_Direct
#define RE_Direct RE_Leaf
`;
const SOFTEDGE=`{vec2 q=vMapUv*512.;vec2 dx=dFdx(q),dy=dFdy(q);diffuseColor.a*=1.+max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))))*.24;
float aw=fwidth(diffuseColor.a);diffuseColor.a=clamp((diffuseColor.a-.45)/max(aw,.001)+.5,0.,1.);if(diffuseColor.a<.03)discard;}`;
const SWAY=(k)=>`vec4 wp4=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;vec2 rt=instanceMatrix[3].xz;
#else
vec2 rt=vec2(0.);
#endif
{vec2 g=windAt(rt);float h=max(0.,transformed.y);wp4.xz+=g*h*h*.0032;${k}}
vec4 mvPosition=viewMatrix*wp4;gl_Position=projectionMatrix*mvPosition;`;
const leafMat=(map,o={})=>{const m=new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,alphaTest:.45,vertexColors:true,color:o.color||0xffffff});m.alphaToCoverage=true;
  return LW.patch(m,{vh:GL.ground,v:[['#include <project_vertex>',SWAY(`float fl=sin(uTime*(2.2+fract(rt.x)*1.4)+wp4.x*2.3+wp4.z*1.9+wp4.y*1.7);wp4.xyz+=vec3(.6,.35,-.5)*fl*.022*(.5+length(g));`)]],
    f:[['#include <lights_lambert_pars_fragment>',LEAFLIGHT],['#include <alphatest_fragment>',SOFTEDGE],['#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;gThin=vColor.r*vColor.r;'],
     ['#include <aomap_fragment>','reflectedLight.indirectDiffuse*=mix(.35,1.,vColor.r);'],['#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);']]})};
const barkMat=t=>LW.patch(new THREE.MeshStandardMaterial({map:t.map,normalMap:t.normalMap,normalScale:new THREE.Vector2(1.6,1.6),roughness:.95,vertexColors:true}),{vh:GL.ground,v:[['#include <project_vertex>',SWAY('')]]});

const kinds=[];                                                   // {near,far} instanced meshes for each kind of tree
const trees=[];
function plantTrees(){
  const bk=barkMat(T.bark),bi=barkMat(T.birch),la=leafMat(T.leafA),lb=leafMat(T.leafB),lc=leafMat(T.leafC),fr=leafMat(T.fir);
  const def=[[broadleaf(11,{h:11.5,rad:.30,bare:.32,bend:.16,wide:.62,size:1.75,cards:3,thin:3}),bk,la],[broadleaf(27,{h:9.5,rad:.27,bare:.26,bend:.24,wide:.78,size:1.7,cards:3,thin:3}),bk,lc],
    [broadleaf(35,{h:12,rad:.15,bare:.38,bend:.13,wide:.36,size:1.35,cards:2,thin:2}),bi,lb],[conifer(3,{h:15.5,rad:.24,bare:1.5,whorls:27,wide:3.5}),bk,fr],[conifer(8,{h:11.5,rad:.19,bare:.8,whorls:21,wide:2.9}),bk,fr]];
  // choose where each tree stands
  const r=rng(2024),S=6.6,occupied=[];for(const c of L.CIRCLES)occupied.push([c.x,c.z,19]);occupied.push([L.VILLAGE.x,L.VILLAGE.z,30]);
  for(const o of LW.Keep||[])occupied.push(o);
  for(let j=-55;j<=55;j++)for(let i=-55;i<=55;i++){const x=(i+r()*.85)*S,z=(j+r()*.85)*S,q=r(),pickv=r(),ro=r()*TAU,sz=r();if(Math.max(Math.abs(x),Math.abs(z))>358)continue;const w=L.woods(x,z);
    if(q>w*.74+.012)continue;const y=L.ground(x,z);if(y<.75)continue;const nn=L.normal(x,z);if(nn.y<.80||L.lakeD(x,z)<5)continue;if(L.mk(x,z,0)>.04||L.mk(x+1.5,z,0)>.1||L.mk(x-1.5,z,0)>.1||L.mk(x,z+1.5,0)>.1||L.mk(x,z-1.5,0)>.1)continue;if(occupied.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]))continue;
    const pine=smooth(8,40,y)*.75+smooth(120,260,-x*.8-z*.6)*.55,edge=w<.45;let k=pickv<pine?(sz<.55?3:4):edge&&pickv>.62?2:pickv<.5+pine*.5?0:1;
    const s=(edge?.8:.92)+sz*.42;trees.push({x,y:y-.05,z,s,ro,k,c:new THREE.Color().setHSL(.0,.0,1).setRGB(.80+q*3%.32,.86+pickv*.22,.72+sz*.3)})}
  for(const t of trees){L.stamp(3,t.x,t.z,2.9*t.s,.50,'mul');L.stamp(3,t.x,t.z,1.0,.45,'mul');L.stamp(1,t.x,t.z,3.4,.55)}
  U.uMask.value.needsUpdate=true;
  def.forEach(([g,b,l],k)=>{const n=trees.filter(t=>t.k===k).length||1,mk=(g,sh)=>{const m=new THREE.InstancedMesh(g,[b,l],n);m.frustumCulled=false;m.castShadow=sh;m.receiveShadow=true;m.count=0;m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.instanceColor.setUsage(THREE.DynamicDrawUsage);group.add(m);return m};kinds.push({near:mk(g[0],true),far:mk(g[1],false)})});
  pictures(def);
  const q=new THREE.Quaternion(),e=new THREE.Euler();for(const t of trees)t.m=new THREE.Matrix4().compose(new V3(t.x,t.y,t.z),q.setFromEuler(e.set((r()-.5)*.07,t.ro,(r()-.5)*.07)),new V3(t.s,t.s*(.94+r()*.14),t.s))}
/* Photograph each kind of tree once, then use the photographs for trees a long way off. */
let far=null;
function pictures(def){
  const R=LW.R,C=384,n=def.length,rt=new THREE.WebGLRenderTarget(C*n,C,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:4}),sc=new THREE.Scene(),half=[];
  const oldC=R.getClearColor(new THREE.Color()),oldA=R.getClearAlpha(),auto=R.autoClear;R.setRenderTarget(rt);R.setClearColor(0x1c2a0c,0);R.clear();R.autoClear=false;
  def.forEach(([g,b,l],k)=>{const bb=new THREE.Box3().setFromBufferAttribute(g[0].attributes.position),h=Math.max(bb.max.y,(bb.max.x-bb.min.x),(bb.max.z-bb.min.z))/2*1.03;half.push(h);
    const m=new THREE.Mesh(g[0],[new THREE.MeshBasicMaterial({map:b.map,vertexColors:true}),new THREE.MeshBasicMaterial({map:l.map,vertexColors:true,alphaTest:.5,side:THREE.DoubleSide})]);sc.add(m);
    const c=new THREE.OrthographicCamera(-h,h,h*2,0,.1,60);c.position.set(0,0,30);c.lookAt(0,0,0);rt.viewport.set(k*C,0,C,C);rt.scissor.set(k*C,0,C,C);rt.scissorTest=true;R.setRenderTarget(rt);R.render(sc,c);sc.remove(m)});
  rt.viewport.set(0,0,C*n,C);rt.scissorTest=false;R.setRenderTarget(null);R.setClearColor(oldC,oldA);R.autoClear=auto;
  const g=new THREE.PlaneGeometry(2,2).translate(0,1,0),ak=new THREE.InstancedBufferAttribute(new Float32Array(trees.length*2),2);ak.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aK',ak);
  const mat=new THREE.MeshLambertMaterial({map:rt.texture,alphaTest:.4,side:THREE.DoubleSide});mat.alphaToCoverage=true;
  LW.patch(mat,{vh:'attribute vec2 aK;varying vec3 vRt;varying vec2 vQ;',v:[['#include <uv_vertex>',`#include <uv_vertex>\nvMapUv=vec2((uv.x*.98+.01+aK.x)/${n}.,uv.y);vQ=position.xy;`],
     ['#include <project_vertex>','vec3 o=instanceMatrix[3].xyz,to=cameraPosition-o;to.y=0.;to=normalize(to);vRt=vec3(to.z,0.,-to.x);float sz=length(instanceMatrix[1].xyz)*aK.y;vec4 mvPosition=viewMatrix*vec4(o+vRt*position.x*sz+vec3(0.,position.y*sz,0.),1.);gl_Position=projectionMatrix*mvPosition;']],
    fh:'varying vec3 vRt;varying vec2 vQ;',f:[['#include <lights_lambert_pars_fragment>',LEAFLIGHT],['#include <alphatest_fragment>',SOFTEDGE.replace('512.','vec2('+C*n+'.,'+C+'.)')],
     ['#include <normal_fragment_begin>',`vec3 toC=vec3(-vRt.z,0.,vRt.x);vec2 qn=vec2(vQ.x*1.2,(vQ.y-1.05)*1.1);vec3 wn=normalize(vRt*qn.x+vec3(0.,qn.y+.25,0.)+toC*sqrt(max(.12,1.-dot(qn,qn))));vec3 normal=normalize((viewMatrix*vec4(wn,0.)).xyz);vec3 nonPerturbedNormal=normal;gThin=.45;`],
     ['#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);']]});
  far=new THREE.InstancedMesh(g,mat,trees.length);far.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(trees.length*3),3);far.instanceMatrix.setUsage(THREE.DynamicDrawUsage);far.instanceColor.setUsage(THREE.DynamicDrawUsage);far.frustumCulled=false;far.count=0;far.userData.half=half;group.add(far)}
const fr=new THREE.Frustum(),pm=new THREE.Matrix4(),sph=new THREE.Sphere(new V3(),9);
function sortTrees(cam,near,mid=near*2.6,all){
  fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const k of kinds)k.near.count=k.far.count=0;let fn=0;const fk=far.geometry.attributes.aK,cx=cam.position.x,cz=cam.position.z,cy=cam.position.y;
  for(const t of trees){const d=Math.hypot(t.x-cx,t.z-cz,(t.y+5-cy)*.8),n=d<near;sph.center.set(t.x,t.y+6,t.z);sph.radius=8.5*t.s;if(!(n&&d<near*.62)&&!all&&!fr.intersectsSphere(sph))continue;if(d>mid){far.instanceMatrix.array.set(t.m.elements,fn*16);far.instanceColor.setXYZ(fn,t.c.r,t.c.g,t.c.b);fk.setXY(fn,t.k,far.userData.half[t.k]);fn++;continue}const m=kinds[t.k][n?'near':'far'];m.instanceMatrix.array.set(t.m.elements,m.count*16);m.instanceColor.setXYZ(m.count,t.c.r,t.c.g,t.c.b);m.count++}
  far.count=fn;far.instanceMatrix.needsUpdate=far.instanceColor.needsUpdate=fk.needsUpdate=true;
  for(const k of kinds)for(const m of[k.near,k.far]){m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;m.visible=m.count>0}}
/* Thousands of tiny pines on the mountainsides, each just a painted card. */
function farForest(){
  const[c,g]=T.canvas(256,512),r=rng(5);g.lineCap='round';g.strokeStyle='#2a2016';g.lineWidth=9;g.beginPath();g.moveTo(128,512);g.lineTo(128,60);g.stroke();
  for(let i=0;i<2600;i++){const t=Math.pow(r(),.75),y=22+t*468,w=(8+t*108)*(.75+.25*Math.sin(t*46)),x=128+(r()*2-1)*w,d=Math.abs(x-128)/w;g.strokeStyle=T.hsl(100+r()*34,20+r()*14,(8+r()*11)*(1.25-.4*d)*(x>128?1.15:.85));g.lineWidth=2+r()*3;g.beginPath();g.moveTo(x,y);g.lineTo(x+(x-128)*.10+(r()-.5)*8,y+7+r()*11);g.stroke()}
  const map=T.cut(g,256,512),b=buf(),up=new V3(0,1,0);for(const a of[0,Math.PI/2])card(b,new V3(0,.5,0),new V3(Math.cos(a),0,Math.sin(a)),up,.25,.5,(x,y,z)=>new V3(x*2,.7,z*2).normalize(),1,[0,1,1,0]);
  const mat=new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,alphaTest:.45});mat.alphaToCoverage=true;
  LW.patch(mat,{f:[['#include <lights_lambert_pars_fragment>',LEAFLIGHT],['#include <alphatest_fragment>',SOFTEDGE],['#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;gThin=.35;'],['#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);']]});
  const pos=[];for(let i=0;i<60000&&pos.length<6500;i++){const a=r()*TAU,R=330+Math.pow(r(),1.4)*620,x=Math.cos(a)*R,z=Math.sin(a)*R;if(Math.max(Math.abs(x),Math.abs(z))<362)continue;const y=L.raw(x,z);if(y>128-r()*34)continue;const e=6,sl=Math.hypot(L.raw(x+e,z)-y,L.raw(x,z+e)-y)/e;if(sl>.95)continue;if(N.fbm(x/110,z/110,3)+.22-smooth(.55,.95,sl)*.4+smooth(8,30,y)*.25<r()*.6)continue;pos.push([x,y,z,9+r()*9])}
  const m=new THREE.InstancedMesh(geo(b),mat,pos.length),M=new THREE.Matrix4(),C=new THREE.Color();pos.forEach(([x,y,z,h],i)=>{M.makeRotationY(r()*TAU).scale(new V3(h,h,h)).setPosition(x,y-.4-h*.04,z);m.setMatrixAt(i,M);const q=.75+r()*.6;m.setColorAt(i,C.setRGB(q,q*(.95+r()*.1),q*.9))});m.frustumCulled=false;group.add(m)}

/* ---------- Grass, ferns and flowers: one patch of plants that follows the camera ---------- */
const fields=[];
const PLACE=dens=>`
attribute vec4 aI;uniform vec4 uPc,uPe;varying vec3 vG;varying vec3 vTint;
void place(inout vec3 p,inout vec3 n){
  vec2 P=mod(aI.xy*uPc.z-uPc.xy+.5*uPc.z,uPc.z)+uPc.xy-.5*uPc.z;
  float gy=hgt(P);vec4 mk=texture2D(uMask,P/768.+.5),big=texture2D(uCloudT,P*.0061),mid=texture2D(uCloudT,P*.031);
  vec3 un=normalize(vec3(hgt(P-vec2(1.5,0.))-hgt(P+vec2(1.5,0.)),3.,hgt(P-vec2(0.,1.5))-hgt(P+vec2(0.,1.5))));
  float d=distance(P,cameraPosition.xz),fade=1.-smoothstep(uPc.w*.62,uPc.w,length(vec2(d,(cameraPosition.y-gy)*.9)));
  float dn=0.;${dens}
  float hs=0.;if(aI.w<dn*fade&&max(abs(P.x),abs(P.y))<380.)hs=(.62+.38*smoothstep(0.,.35,dn*fade-aI.w));
  float cl=smoothstep(uClr.z,uClr.z*.5,distance(P,uClr.xy))*uClr.w;hs*=1.-.70*cl;hs*=1.-.72*smoothstep(3.4,1.6,d)*uClr.w;
  float a=aI.z*6.2832,c=cos(a),s=sin(a);float sz=hs*(.72+.6*fract(aI.z*17.3))*uPe.x;
  vec3 q=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z)*sz;n=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);
  float t=clamp(p.y/uPe.y,0.,1.);vec2 w=windAt(P)*uPe.z*t*t*uPe.y*sz;
  vec2 me=P-uMe.xz;float ml=length(me);float ps=smoothstep(uMe.w,.15,ml)*step(.01,uMe.w);w+=me/max(ml,.05)*ps*.55*t*uPe.y;q.y*=1.-ps*.45;
  q.xz+=w;q.y-=dot(w,w)*.45/max(.05,uPe.y);
  p=q+vec3(P.x,gy-.02,P.y);n=normalize(mix(un,n,.34));
  vG=vec3(t,fract(aI.z*7.7+aI.w*3.1),mk.a);
  vec3 tint=mix(vec3(.80,.92,.62),vec3(1.28,1.12,.70),smoothstep(.35,.75,big.r));tint*=mix(vec3(1.),vec3(.74,.86,.62),smoothstep(.55,.8,big.a)*.55);vTint=pow(tint,vec3(2.2));}
`;
function field(g,count,o){
  const ig=new THREE.InstancedBufferGeometry();ig.index=g.index;for(const k in g.attributes)ig.setAttribute(k,g.attributes[k]);const r=rng(o.seed||1),a=new Float32Array(count*4);for(let i=0;i<count*4;i++)a[i]=r();
  // even spacing: jitter inside a grid instead of pure chance
  const s=Math.ceil(Math.sqrt(count));for(let i=0;i<count;i++){a[i*4]=((i%s)+r()*.95)/s;a[i*4+1]=((i/s|0)+r()*.95)/s}
  for(let i=count-1;i>0;i--){const j=r()*(i+1)|0;for(let k=0;k<4;k++){const t=a[i*4+k];a[i*4+k]=a[j*4+k];a[j*4+k]=t}}
  ig.setAttribute('aI',new THREE.InstancedBufferAttribute(a,4));ig.instanceCount=count;
  const pc={value:new THREE.Vector4(0,0,o.size,o.reach)},mat=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:!!o.vc,map:o.map||null,alphaTest:o.map?.45:0});mat.alphaToCoverage=!!o.map;
  LW.patch(mat,{uniforms:{uPc:pc,uPe:{value:new THREE.Vector4(o.scale||1,o.h,o.bendy||1,0)}},vh:GL.ground+PLACE(o.dens),
    v:[['#include <beginnormal_vertex>','vec3 objectNormal=normal,PP=position;place(PP,objectNormal);'],['#include <begin_vertex>','vec3 transformed=PP;']],fh:'varying vec3 vG,vTint;',
    f:[['#include <lights_lambert_pars_fragment>',LEAFLIGHT],['#include <color_fragment>','#include <color_fragment>\n'+o.color],['#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;gThin='+(o.thin||'.8*vG.x')+';'],
      ['#include <aomap_fragment>',`float ga=mix(.30,1.,smoothstep(0.,.75,vG.x))*mix(.55,1.,vG.z);reflectedLight.indirectDiffuse*=ga;reflectedLight.directDiffuse*=mix(.55,1.05,vG.x)*mix(.7,1.,vG.z);`],
      ...(o.map?[['#include <alphatest_fragment>',SOFTEDGE],['#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);']]:[])]});
  const m=new THREE.Mesh(ig,mat);m.frustumCulled=false;m.receiveShadow=true;m.userData={pc,size:o.size,full:count};group.add(m);fields.push(m);return m}
function blades(n,w,h,seg,spread,seed){const r=rng(seed),b=buf();for(let k=0;k<n;k++){const a=r()*TAU,R=Math.sqrt(r())*spread,cx=Math.cos(a)*R,cz=Math.sin(a)*R,ya=r()*TAU,c=Math.cos(ya),s=Math.sin(ya),H=h*(.5+r()*.5),lean=(.12+r()*.42)*H,W=w*(.7+r()*.6),i=b.p.length/3;
    for(let j=0;j<=seg;j++){const t=j/seg,ww=W*(1-Math.pow(t,1.7))*.5,y=H*t*(1-.12*t),o=lean*t*t;const nx=s*.0-c*0;if(j<seg)for(const e of[-1,1]){b.p.push(cx+c*ww*e-s*o,y,cz+s*ww*e+c*o);const q=new V3(-s*1+c*e*.5,.35,c*1+s*e*.5).normalize();b.n.push(q.x,q.y,q.z);b.u.push(e*.5+.5,t);b.c.push(1,1,1)}else{b.p.push(cx-s*o,y,cz+c*o);b.n.push(-s,.35,c);b.u.push(.5,1);b.c.push(1,1,1)}
      if(j&&j<seg)b.i.push(i+j*2-2,i+j*2-1,i+j*2,i+j*2,i+j*2-1,i+j*2+1);else if(j===seg)b.i.push(i+j*2-2,i+j*2-1,i+j*2)}}return geo(b)}
const MEADOW='dn=(1.-smoothstep(.10,.42,mk.r+(mid.g-.5)*.2))*(1.-.94*smoothstep(.12,.55,mk.g+(mid.r-.5)*.3))*(1.-smoothstep(.12,.5,mk.b))*smoothstep(.78,.88,un.y)*smoothstep(.22,.55,gy)*(.62+.55*mid.r);';
const BLADE=`{float dry=smoothstep(.72,.95,vG.y);vec3 rt=mix(vec3(.040,.054,.012),vec3(.075,.066,.026),dry),tp=mix(vec3(.150,.190,.042),vec3(.34,.285,.125),dry);diffuseColor.rgb=mix(rt,tp,smoothstep(.0,1.,vG.x))*vTint*(.75+.5*fract(vG.y*5.3));}`;
function sow(q){
  field(blades(9,.014,.46,3,.17,1),Math.round(8800*q),{size:26,reach:23,h:.46,dens:MEADOW,color:BLADE,seed:1});
  field(blades(8,.032,.50,2,.42,2),Math.round(12500*q),{size:92,reach:88,h:.50,dens:MEADOW,color:BLADE,seed:2});
  // flowers: a stem, six petals and a yellow middle
  {const b=buf(),st=[];const tri=(p,n,c)=>{const i=b.p.length/3;for(const v of p)b.p.push(...v);for(let k=0;k<3;k++){b.n.push(...n);b.u.push(0,0);b.c.push(...c)}b.i.push(i,i+1,i+2)};const gr=[.0,.0,0];
   tri([[-.004,0,0],[.004,0,0],[0,.40,.02]],[0,.4,1],gr);for(let k=0;k<6;k++){const a=k/6*TAU,c=Math.cos(a),s=Math.sin(a),e=.42;tri([[0,.40,.02],[Math.cos(a-e)*.030,.412,.02+Math.sin(a-e)*.030],[c*.044,.405,.02+s*.044]],[c*.3,1,s*.3],[1,1,1]);tri([[0,.40,.02],[c*.044,.405,.02+s*.044],[Math.cos(a+e)*.030,.412,.02+Math.sin(a+e)*.030]],[c*.3,1,s*.3],[1,1,1])}
   for(let k=0;k<5;k++){const a=k/5*TAU,a2=(k+1)/5*TAU;tri([[0,.420,.02],[Math.cos(a)*.012,.411,.02+Math.sin(a)*.012],[Math.cos(a2)*.012,.411,.02+Math.sin(a2)*.012]],[0,1,0],[1,.0,0])}
   for(let k=0;k<3;k++){const a=k*2.1,c=Math.cos(a),s=Math.sin(a);tri([[0,.02,0],[c*.05-s*.008,.10,s*.05+c*.008],[c*.11,.13,s*.11]],[c*.4,1,s*.4],gr)}
   field(geo(b),Math.round(9000*q),{size:46,reach:42,h:.42,vc:1,seed:3,thin:'.5',dens:'float pt=smoothstep(.50,.66,texture2D(uCloudT,P*.019+.37).r);dn=pt*(1.-smoothstep(.05,.25,mk.r))*(1.-smoothstep(.08,.3,mk.g))*(1.-smoothstep(.1,.3,mk.b))*smoothstep(.86,.92,un.y)*smoothstep(.4,.7,gy);sz=1.;'.replace('sz=1.;',''),
     color:`{vec3 k=vColor;float w=fract(vG.y*3.7);vec3 pt=w<.40?vec3(.82,.80,.74):w<.62?vec3(.80,.52,.05):w<.82?vec3(.36,.16,.52):vec3(.66,.07,.05);diffuseColor.rgb=k.g>.5?pt:k.r>.5?vec3(.75,.42,.03):vec3(.04,.075,.015);}`})}
  // ferns under the trees
  {const W=128,H=512,[c,g]=T.canvas(W,H),r=rng(9);g.lineCap='round';g.strokeStyle='#5d6a2c';g.lineWidth=4;g.beginPath();g.moveTo(64,512);g.lineTo(64,8);g.stroke();for(let i=0;i<34;i++){const t=i/34,y=490-t*478,l=60*Math.sin(Math.PI*Math.min(1,(t+.10)*.92))**.8*(1-t*.35);for(const s of[-1,1]){g.save();g.translate(64,y);g.scale(s,1);g.rotate(-.35);const li=15+r()*7+t*7;g.strokeStyle=T.hsl(80,34,li);g.lineWidth=1.6;g.beginPath();g.moveTo(0,0);g.lineTo(l,0);g.stroke();for(let k=0;k<10;k++){const q=k/10;g.fillStyle=T.hsl(88+r()*14,36,li*(1.1-.2*q));for(const e of[-1,1]){g.beginPath();g.ellipse(q*l+3,e*(2.6*(1-q)+.9),2.3,(3.1*(1-q)+1.1),e*.55,0,TAU);g.fill()}}g.restore()}}
   const map=T.fern=T.cut(g,W,H),b=buf(),R=rng(4);for(let k=0;k<9;k++){const a=k/9*TAU+R()*.5,c=Math.cos(a),s=Math.sin(a),len=.62+R()*.28,i=b.p.length/3;for(let j=0;j<4;j++){const t=j/3,o=len*(t*.92),y=len*(Math.sin(t*2.0)*.62),w=.105;for(const e of[-1,1]){b.p.push(c*o-s*w*e,y+.02,s*o+c*w*e);b.n.push(-c*.35*(1-t)+c*t*.5,.85,-s*.35*(1-t)+s*t*.5);b.u.push(e*.5+.5,1-t);b.c.push(1,1,1)}if(j)b.i.push(i+j*2-2,i+j*2-1,i+j*2,i+j*2,i+j*2-1,i+j*2+1)}}
   field(geo(b),Math.round(2400*q),{size:62,reach:56,h:.62,map,seed:5,bendy:.5,thin:'.75',dens:'dn=smoothstep(.45,.85,mk.g)*(1.-smoothstep(.03,.2,mk.r))*smoothstep(.34,.60,texture2D(uCloudT,P*.013+.61).r)*.95*smoothstep(.76,.86,un.y);',color:'diffuseColor.rgb*=mix(vec3(.8,.95,.7),vec3(1.2,1.1,.8),vG.y);'})}}
function sowAt(cam){const f=new V3();cam.getWorldDirection(f);const h=Math.hypot(f.x,f.z)||1;for(const m of fields){const s=m.userData.size,k=.40*s*Math.min(1,h*1.25);m.userData.pc.value.x=cam.position.x+f.x/h*k;m.userData.pc.value.y=cam.position.z+f.z/h*k}}
const density=q=>{for(const m of fields)m.geometry.instanceCount=Math.max(1,m.userData.full*q|0)};

/* ---------- Rocks ---------- */
function icosphere(n){const t=(1+Math.sqrt(5))/2,v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p=>{const l=Math.hypot(...p);return p.map(q=>q/l)});
  let f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(;n--;){const c=new Map(),mid=(a,b)=>{const k=a<b?a*1e5+b:b*1e5+a;if(c.has(k))return c.get(k);const p=[0,1,2].map(i=>v[a][i]+v[b][i]),l=Math.hypot(...p);v.push(p.map(q=>q/l));c.set(k,v.length-1);return v.length-1};f=f.flatMap(([a,b,d])=>{const x=mid(a,b),y=mid(b,d),z=mid(d,a);return[[a,x,z],[b,y,x],[d,z,y],[x,y,z]]})}return{v,f}}
/* A rock is a ball with flat faces sliced off it, then roughened. */
function rock(seed,o={}){const r=rng(seed),{v,f}=icosphere(o.detail??3),cuts=[];for(let i=0;i<(o.cuts??16);i++){const p=[r()-.5,r()-.5,r()-.5],l=Math.hypot(...p);cuts.push([p[0]/l,p[1]/l,p[2]/l,.52+r()*.34])}const sc=o.shape||[1,.72,.88],P=[];
  for(const q of v){let[x,y,z]=q;for(const[a,b,c,d]of cuts){const k=x*a+y*b+z*c-d;if(k>0){x-=a*k*.94;y-=b*k*.94;z-=c*k*.94}}const n=1+.13*n3(x*1.7+seed,y*1.7,z*1.7)+.05*n3(x*5+seed,y*5,z*5);P.push(x*n*sc[0],y*n*sc[1],z*n*sc[2])}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(f.flat());g.computeVertexNormals();g.computeBoundingSphere();return g}
/* The same stone as the cliffs, with moss where rain settles. */
const stoneMat=(o={})=>LW.patch(new THREE.MeshStandardMaterial({roughness:.9,...(o.mat||{})}),{key:'stone'+(o.key||''),uniforms:{uTA:{value:T.groundA},uTN:{value:T.groundN},uMoss:{value:o.moss??.8},...(o.uniforms||{})},vh:'varying vec3 vP,vNw;varying vec3 vL;',
  v:[['#include <project_vertex>',`#include <project_vertex>
  mat4 wM=modelMatrix;
  #ifdef USE_INSTANCING
  wM=modelMatrix*instanceMatrix;
  #endif
  vP=(wM*vec4(transformed,1.)).xyz;vNw=normalize(mat3(wM)*objectNormal);vL=position;`]],
  fh:'precision highp sampler2DArray;uniform sampler2DArray uTA,uTN;uniform float uMoss;varying vec3 vP,vNw,vL;float gR=.9,gS=1.;vec3 gN;'+(o.fh||''),
  f:[['#include <map_fragment>',`{vec3 n=normalize(vNw),w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;float q=.36;vec4 r=texture(uTA,vec3(vP.zy*q,2.))*w.x+texture(uTA,vec3(vP.xz*q,2.))*w.y+texture(uTA,vec3(vP.xy*q,2.))*w.z;
   vec4 a=texture(uTN,vec3(vP.zy*q,2.)),b=texture(uTN,vec3(vP.xz*q,2.)),c=texture(uTN,vec3(vP.xy*q,2.));vec3 d=vec3(0.,a.y-.5,a.x-.5)*w.x+vec3(b.x-.5,0.,b.y-.5)*w.y+vec3(c.x-.5,c.y-.5,0.)*w.z;
   float mo=smoothstep(.45,.85,n.y*.9+(texture2D(uCloudT,vP.xz*.21).r-.5)*.9+(r.a-.5)*.3)*uMoss;vec3 col=r.rgb*vec3(1.02,1.,.96);col=mix(col,vec3(.235,.275,.105)*(.55+.9*texture2D(uCloudT,vP.xz*1.7).g),mo);
   diffuseColor.rgb=pow(col,vec3(2.2))*diffuse;gN=normalize(n+d*mix(2.0,.9,mo));gR=mix(a.z*w.x+b.z*w.y+c.z*w.z,1.,mo);gS=a.w*w.x+b.w*w.y+c.w*w.z;${o.f||''}}`],
   ['#include <roughnessmap_fragment>','float roughnessFactor=gR;'],['#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gN,0.)).xyz);'],['#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gS;reflectedLight.indirectSpecular*=gS;']]});
function rocks(){const r=rng(606),m=stoneMat({key:'r'}),gs=[1,2,3,4].map(s=>rock(s*17)),lists=gs.map(()=>[]),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  for(let i=0;i<9000;i++){const x=(r()*2-1)*350,z=(r()*2-1)*350,y=L.ground(x,z),d=L.lakeD(x,z),nn=L.normal(x,z),hill=smooth(12,42,y)*.9+smooth(.93,.80,nn.y)*.8;const sh=d<7&&d>-9?.16:0;if(r()>hill*.085+sh*.42+.004)continue;if(L.mk(x,z,0)>.05||y<-1.2)continue;if(Math.hypot(x-L.VILLAGE.x,z-L.VILLAGE.z)<34||L.CIRCLES.some(c=>Math.hypot(c.x-x,c.z-z)<17))continue;if((LW.Keep||[]).some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]+1.5))continue;
    const s=(.18+Math.pow(r(),4)*(hill>.3?2.4:1.1))*(d<7?.8:1);lists[i%4].push(M.compose(new V3(x,y-s*.16,z),q.setFromEuler(e.set(r()*.5,r()*TAU,r()*.5)),new V3(s*(.8+r()*.5),s*(.8+r()*.4),s*(.8+r()*.5))).clone());L.stamp(3,x,z,Math.max(1.1,s*1.7),.5,'mul')}
  gs.forEach((g,k)=>{const im=new THREE.InstancedMesh(g,m,lists[k].length||1);lists[k].forEach((a,i)=>im.setMatrixAt(i,a));im.count=lists[k].length;im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();group.add(im)});U.uMask.value.needsUpdate=true}

/* ---------- Shoreline: reeds and lily pads ---------- */
function shoreline(){const r=rng(88),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  const b=buf(),bl=(H,w,lean,a,cx,cz,c0,c1)=>{const c=Math.cos(a),s=Math.sin(a),i=b.p.length/3;for(let j=0;j<=4;j++){const t=j/4,ww=w*(1-t*t*.92),o=lean*t*t,y=H*t;for(const k of[-1,1]){b.p.push(cx+c*ww*k-s*o,y,cz+s*ww*k+c*o);b.n.push(-s*.7,.7,c*.7);b.u.push(0,t);const f=lerp(.35,1,t);b.c.push(...c0.map((v,z)=>lerp(v,c1[z],t)*f))}if(j)b.i.push(i+j*2-2,i+j*2-1,i+j*2,i+j*2,i+j*2-1,i+j*2+1)}};
  for(let k=0;k<20;k++)bl(1.0+r()*.9,.012+r()*.006,.1+r()*.4,r()*TAU,(r()-.5)*.6,(r()-.5)*.6,[.05,.075,.02],[.20,.23,.08]);
  for(let k=0;k<4;k++){const x=(r()-.5)*.5,z=(r()-.5)*.5,H=1.5+r()*.45;tube(b,[[new V3(x,0,z),.006],[new V3(x+.02,H,z),.004]],3,1);const n=b.c.length;tube(b,[[new V3(x+.02,H,z),.003],[new V3(x+.02,H+.02,z),.017],[new V3(x+.022,H+.19,z),.017],[new V3(x+.022,H+.21,z),.003]],6,1);for(let i=n;i<b.c.length;i+=3){b.c[i]=.10;b.c[i+1]=.045;b.c[i+2]=.018}}
  for(let i=0;i<b.c.length;i+=3)if(b.c[i]===1){b.c[i]=.16;b.c[i+1]=.17;b.c[i+2]=.06}
  const rm=LW.patch(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),{vh:GL.ground,v:[['#include <project_vertex>',SWAY('wp4.xz+=g*h*h*.05;')]],f:[['#include <lights_lambert_pars_fragment>',LEAFLIGHT],['#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;gThin=.6;']]});
  const list=[],pads=[];for(let i=0;i<420;i++){const a=r()*TAU,g=N.fbm(Math.cos(a)*2.3+4,Math.sin(a)*2.3,2);if(g<.02||Math.abs(wrapA(a-Math.PI*.98))<.32)continue;const[x,z]=L.shore(a,-.6-r()*4.2);const y=L.ground(x,z);if(y>.18||y<-.75)continue;const s=.75+r()*.6;list.push(M.compose(new V3(x,y,z),q.setFromEuler(e.set(0,r()*TAU,0)),new V3(s,s,s)).clone())}
  const im=new THREE.InstancedMesh(geo(b),rm,list.length);list.forEach((m,i)=>im.setMatrixAt(i,m));im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();group.add(im);
  // lily pads: round leaves with a notch, in rafts
  const p=buf();p.p.push(0,.004,0);p.n.push(0,1,0);p.u.push(0,0);p.c.push(.075,.125,.035);const seg=22;for(let i=0;i<=seg;i++){const a=.22+i/seg*(TAU-.44),R=1+.035*Math.sin(a*7);p.p.push(Math.cos(a)*R,.012+.02*Math.sin(a*5),Math.sin(a)*R);p.n.push(Math.cos(a)*.2,.97,Math.sin(a)*.2);p.u.push(0,0);p.c.push(.085,.145,.03);if(i)p.i.push(0,i+1,i)}
  const pm2=LW.patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38,side:THREE.DoubleSide}),{});for(let c=0;c<11;c++){const a=r()*TAU;if(Math.abs(wrapA(a-Math.PI))<.4)continue;const[cx,cz]=L.shore(a,-7-r()*6);for(let i=0;i<20;i++){const x=cx+(r()+r()-1)*5,z=cz+(r()+r()-1)*5;if(L.ground(x,z)>-.12)continue;const s=.16+r()*.20;pads.push([x,z,s,r()*TAU])}}
  const lp=new THREE.InstancedMesh(geo(p),pm2,pads.length||1),C=new THREE.Color();pads.forEach(([x,z,s,a],i)=>{lp.setMatrixAt(i,M.compose(new V3(x,.012+i%5*.002,z),q.setFromEuler(e.set((r()-.5)*.05,a,(r()-.5)*.05)),new V3(s,s,s)));lp.setColorAt(i,C.setRGB(.8+r()*.5,.85+r()*.3,.8))});lp.receiveShadow=true;group.add(lp);
  // blossoms on a few of them
  const f=buf();for(let ring=0;ring<3;ring++)for(let k=0;k<8;k++){const a=(k+ring*.5)/8*TAU,c=Math.cos(a),s=Math.sin(a),l=.085-ring*.018,up=.018+ring*.026,w=.021,i=f.p.length/3;f.p.push(0,.012,0,c*l*.55-s*w,.018+up*.6,s*l*.55+c*w,c*l,.02+up*1.25,s*l,c*l*.55+s*w,.018+up*.6,s*l*.55-c*w);for(let j=0;j<4;j++){f.n.push(c*.3,.9,s*.3);f.u.push(0,0);const t=j===0?.6:1;f.c.push(.86*t,.70*t+ring*.06,.78*t)}f.i.push(i,i+1,i+2,i,i+2,i+3)}
  const fm=LW.patch(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),{f:[['#include <lights_lambert_pars_fragment>',LEAFLIGHT],['#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;gThin=.5;']]});
  const fl=pads.filter((_,i)=>i%6===0),fi=new THREE.InstancedMesh(geo(f),fm,fl.length||1);fl.forEach(([x,z],i)=>fi.setMatrixAt(i,M.compose(new V3(x+.05,.02,z),q.setFromEuler(e.set(0,i,0)),new V3(1.5,1.5,1.5))));group.add(fi)}

/* ---------- The lake ---------- */
const water=(()=>{
  const mat=new THREE.ShaderMaterial({transparent:true,uniforms:Object.assign({uN:{value:null},uRef:{value:null},uRefM:{value:new THREE.Matrix4()},uRefOn:{value:0}},U),
  vertexShader:'varying vec3 vW;varying vec4 vR;uniform mat4 uRefM;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;vR=uRefM*vec4(vW,1.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
  fragmentShader:GL.common+GL.ground+`
varying vec3 vW;varying vec4 vR;uniform sampler2D uN,uRef;uniform float uRefOn;
void main(){
  vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;vec2 p=vW.xz;float bed=hgt(p);if(bed>.12)discard;float depth=max(0.,-bed);
  vec2 w=uWind.xy;float t=uTime;
  vec2 n=(texture2D(uN,p*.105+w*t*.016).xy-.5)+(texture2D(uN,p.yx*.047-w*t*.010+.4).xy-.5)*1.2+(texture2D(uN,p*.36+w.yx*t*.045).xy-.5)*.55;
  float gust=smoothstep(.38,.72,texture2D(uCloudT,p*.0045-w*t*.004).r),s=mix(.10,.42,gust)*(.35+.65*uWind.z)/(1.+dist*.008);s*=smoothstep(0.,.35,depth+.05);
  vec3 N=normalize(vec3(n.x*s,1.,n.y*s));
  float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);F=min(F,.93);
  vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 rf=skyAt(R);
  if(uRefOn>.5){vec2 q=vR.xy/vR.w;q+=N.xz*vec2(.10,.16);rf=texture2D(uRef,clamp(q,.002,.998)).rgb;}
  float sh=cloudShade(vW);vec3 sunIn=uSunCol*max(uSun.y,0.)*sh+uAmbU*.8;
  vec3 body=mix(vec3(.030,.052,.034),vec3(.0065,.021,.024),smoothstep(.2,3.5,depth))*sunIn*.62;
  float Tr=exp(-depth*1.55);
  float a=1.-(1.-F)*Tr;vec3 c=(F*rf+(1.-F)*(1.-Tr)*body)/max(a,.02);
  vec3 H=normalize(V+uSun);float g=pow(max(dot(N,H),0.),mix(1500.,260.,gust))*mix(9.,3.2,gust);
  vec3 sp=uSunCol*g*sh*(.04+.96*pow(1.-max(dot(V,H),0.),5.))*9.;
  // the thin bright line where the lake laps the stones
  float lap=smoothstep(.085,.0,abs(bed+.035+.03*sin(uTime*.8+texture2D(uCloudT,p*.05).r*14.)))*smoothstep(.35,.75,texture2D(uCloudT,p*.23+t*.01).g);
  c+=sp/max(a,.05);a=max(a,lap*.42);c=mix(c,sunIn*.24,lap*.42);
  gl_FragColor=vec4(airFog(c,vW-cameraPosition),a);}`});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(262,262).rotateX(-Math.PI/2),mat);m.position.set(L.LX,0,L.LZ);m.renderOrder=5;return m})();
const rc=new THREE.PerspectiveCamera(),clipP=new THREE.Plane(),cq=new THREE.Vector4(),qv=new THREE.Vector4(),tgt=new V3(),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);let rt=null;
/* Draw the world upside down, as the lake sees it. */
function reflect(R,scene,cam,on,scale=.5){
  const near=L.lakeD(cam.position.x,cam.position.z)<150;water.material.uniforms.uRefOn.value=on&&near?1:0;if(!on||!near)return;
  const s=new THREE.Vector2();R.getDrawingBufferSize(s);const w=Math.max(64,s.x*scale|0),h=Math.max(64,s.y*scale|0);if(!rt||rt.width!==w||rt.height!==h){rt?.dispose();rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:0});water.material.uniforms.uRef.value=rt.texture}
  rc.copy(cam,false);rc.position.set(cam.position.x,-cam.position.y,cam.position.z);cam.getWorldDirection(tgt);tgt.y*=-1;tgt.add(rc.position);rc.up.set(0,1,0);rc.lookAt(tgt);rc.layers.set(1);rc.updateMatrixWorld();rc.projectionMatrix.copy(cam.projectionMatrix);
  water.material.uniforms.uRefM.value.copy(bias).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  clipP.normal.set(0,1,0);clipP.constant=.04;clipP.applyMatrix4(rc.matrixWorldInverse);cq.set(clipP.normal.x,clipP.normal.y,clipP.normal.z,clipP.constant);const P=rc.projectionMatrix.elements;qv.set((Math.sign(cq.x)+P[8])/P[0],(Math.sign(cq.y)+P[9])/P[5],-1,(1+P[10])/P[14]);cq.multiplyScalar(2/cq.dot(qv));P[2]=cq.x;P[6]=cq.y;P[10]=cq.z+1;P[14]=cq.w;rc.projectionMatrixInverse.copy(rc.projectionMatrix).invert();
  const old=R.getRenderTarget();R.setRenderTarget(rt);R.clear();R.render(scene,rc);R.setRenderTarget(old)}

LW.step('Planting the forest',()=>{plantTrees();farForest()});
LW.step('Sowing grass and flowers',()=>sow(1));
LW.step('Setting rocks and reeds',()=>{rocks();shoreline()});
LW.step('Filling the lake',()=>{water.material.uniforms.uN.value=T.water;group.add(water);group.traverse(o=>{if(o!==water&&!fields.includes(o))o.layers.enable(1)});L.group.traverse(o=>o.layers.enable(1));LW.Sky.dome.layers.enable(1);LW.Sky.sun.layers.enable(1)});
return{group,trees,kinds,sortTrees,sowAt,density,fields,water,reflect,rock,stoneMat,buf,geo,tube,card,LEAFLIGHT,SOFTEDGE,SWAY,icosphere,n3}})();
