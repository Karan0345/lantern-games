'use strict';
/* The shape of the valley: height, trails, lake, shore and mountains. One unit is one metre. */
LW.Land=(()=>{
const N=Noise(42),B=Noise(5),SIZE=768,CELL=1.5,G=513,HALF=384,MS=1024,LX=55,LZ=70;
const H=new Float32Array(G*G),mask=new Uint8Array(MS*MS*4);
const lakeR=a=>84+16*Math.sin(2*a+.7)+9*Math.sin(3*a+2.1)+5*Math.sin(5*a+.4);
const lakeD=(x,z)=>{const dx=x-LX,dz=z-LZ;return Math.hypot(dx,dz)-lakeR(Math.atan2(dz,dx))};
const shore=(a,o)=>{const r=lakeR(a)+o;return[LX+Math.cos(a)*r,LZ+Math.sin(a)*r]};

/* Places that matter. */
const CIRCLES=[{x:-12,z:-142,n:'Heron Stones'},{x:206,z:86,n:'Eastwater Ring'},{x:178,z:-142,n:'High Table'}];
const VILLAGE={x:-88,z:84,r:46};
const loop=[];for(let i=0;i<48;i++){const a=i/48*TAU-1.9;loop.push(shore(a,17+5*Math.sin(3*a+1)))}
const near=(x,z)=>loop.reduce((b,p)=>Math.hypot(p[0]-x,p[1]-z)<Math.hypot(b[0]-x,b[1]-z)?p:b);
const n0=near(0,-30),n1=near(120,-10),n2=near(-40,20),n3=near(-50,90),n4=near(160,80);
const TRAILS=[[...loop,loop[0]],[n0,[-14,-62],[-26,-98],[-12,-126]],[n1,[132,-52],[128,-88],[152,-112],[172,-127]],[n2,[-88,4],[-132,-34],[-172,-84],[-178,-132],[-126,-158],[-66,-140],[-26,-98]],[n3,[-72,88],[-100,78],[-136,92],[-172,132]],[n4,[178,84],[194,88]]];
/* Smooth a rough list of points into a trail with a point every metre. */
function curve(p){const c=new THREE.CatmullRomCurve3(p.map(([x,z])=>new V3(x,0,z)),false,'centripetal'),n=Math.ceil(c.getLength());return c.getSpacedPoints(n).map(v=>[v.x,v.z])}
const trails=TRAILS.map(curve);

/* The bare shape of the land, before trails and buildings flatten it. */
function raw(x,z){
  const r=Math.hypot(x,z),a=Math.atan2(z,x);
  let h=5+7.5*N.fbm(x/150+10,z/150+4,4)+1.2*N.fbm(x/36,z/36,3);
  const ne=x*.69-z*.72,nw=-x*.8-z*.6;
  h+=smooth(70,290,ne)*(8+74*Math.pow(N.ridge(x/215+2,z/215+7,6),1.7));
  h+=smooth(90,300,nw)*(5+20*(N.fbm(x/120,z/120,4)*.5+.5));
  const open=smooth(.45,.97,Math.cos(a-Math.PI*.93));                      // the valley opens to the west, where the sun sets
  if(r>265){const wx=N.fbm(x/240+3,z/240-8,3)*95,wz=N.fbm(x/240-31,z/240+17,3)*95,a1=N.ridge((x+wx)/520-4,(z+wz)/520+9,7),a2=N.ridge((x+wx)/170+6,(z+wz)/170-3,5);h+=smooth(265,660,r)*lerp(1,.10,open)*(40+250*Math.pow(a1,1.5)+70*a2*a1)}
  h=Math.max(h,1.3+.6*N.n(x/30,z/30));
  const d=lakeD(x,z);
  if(d<62){const bank=.1+Math.max(d,-3)*.06;h=d>0?lerp(bank,h,smooth(4,60,d)):bank-5.4*smooth(2,48,-d)}
  return h}
const idx=(i,j)=>H[clamp(j,0,G-1)*G+clamp(i,0,G-1)];
function ground(x,z){const u=(x+HALF)/CELL,v=(z+HALF)/CELL;if(u<0||v<0||u>=G-1||v>=G-1)return raw(x,z);const i=u|0,j=v|0,a=u-i,b=v-j;return lerp(lerp(idx(i,j),idx(i+1,j),a),lerp(idx(i,j+1),idx(i+1,j+1),a),b)}
function normal(x,z,o=new V3(),e=1.5){return o.set(ground(x-e,z)-ground(x+e,z),2*e,ground(x,z-e)-ground(x,z+e)).normalize()}
const mk=(x,z,c)=>{const i=clamp((x+HALF)/SIZE*MS|0,0,MS-1),j=clamp((z+HALF)/SIZE*MS|0,0,MS-1);return mask[(j*MS+i)*4+c]/255};
/* How much forest belongs at a point, 0 to 1. */
function woods(x,z){const nw=-x*.8-z*.6,se=x*.62+z*.78;let f=N.fbm(x/85+20,z/85-7,3)*.85-.18;f+=smooth(35,190,nw)*.95+smooth(175,300,se)*.75;f-=smooth(75,25,Math.hypot(x+25,z+70))*.9;f-=smooth(70,42,Math.hypot(x-VILLAGE.x,z-VILLAGE.z))*1.2;return clamp(f)}
/* Paint a soft round patch into the mask. */
function stamp(c,x,z,r,v,mode='max'){const k=MS/SIZE,ci=(x+HALF)*k,cj=(z+HALF)*k,R=r*k;for(let j=Math.max(0,cj-R|0);j<=Math.min(MS-1,cj+R+1);j++)for(let i=Math.max(0,ci-R|0);i<=Math.min(MS-1,ci+R+1);i++){const d=Math.hypot(i-ci,j-cj)/R;if(d>1)continue;const q=(j*MS+i)*4+c,s=1-d*d*(3-2*d);if(mode==='max')mask[q]=Math.max(mask[q],255*v*s);else mask[q]*=1-v*s}}

function shape(){
  for(let j=0;j<G;j++)for(let i=0;i<G;i++)H[j*G+i]=raw(i*CELL-HALF,j*CELL-HALF);
  // flatten the village and the stone circles
  const flat=(x,z,r,y,s)=>{for(let j=0;j<G;j++)for(let i=0;i<G;i++){const d=Math.hypot(i*CELL-HALF-x,j*CELL-HALF-z);if(d<r+s){const q=j*G+i;H[q]=lerp(y+(H[q]-y)*.06,H[q],smooth(r,r+s,d))}}};
  for(const c of CIRCLES){c.y=ground(c.x,c.z)+.6;flat(c.x,c.z,13,c.y,16)}
  for(const c of LW.Flat||[]){c.y=Math.max(.75,ground(c.x,c.z));flat(c.x,c.z,8.5,c.y,13)}
  VILLAGE.y=Math.max(2.6,ground(VILLAGE.x,VILLAGE.z));flat(VILLAGE.x,VILLAGE.z,34,VILLAGE.y,26);
  // press the trails into the land
  const dist=new Float32Array(G*G).fill(99),lev=new Float32Array(G*G);
  for(const t of trails){const y=t.map(([x,z])=>ground(x,z)),s=y.map((_,i)=>{let a=0,n=0;for(let k=-9;k<=9;k++){const v=y[clamp(i+k,0,y.length-1)];a+=v;n++}return a/n});
    t.forEach(([x,z],k)=>{const ci=(x+HALF)/CELL,cj=(z+HALF)/CELL;for(let j=Math.max(0,cj-5|0);j<=Math.min(G-1,cj+5);j++)for(let i=Math.max(0,ci-5|0);i<=Math.min(G-1,ci+5);i++){const d=Math.hypot(i-ci,j-cj)*CELL,q=j*G+i;if(d<dist[q]){dist[q]=d;lev[q]=s[k]}}})}
  for(let q=0;q<G*G;q++)if(dist[q]<7)H[q]=lerp(lev[q]-.05,H[q],smooth(1.4,7,dist[q]));
  // red: trail, green: forest floor, blue: shore, alpha: light that reaches the ground
  for(let j=0;j<MS;j++)for(let i=0;i<MS;i++){const x=i/MS*SIZE-HALF,z=j/MS*SIZE-HALF,q=(j*MS+i)*4,d=lakeD(x,z);mask[q+1]=255*smooth(.25,.75,woods(x,z));mask[q+2]=d<14?255*smooth(9,1.5,d+N.n(x/5,z/5)*3.5):0;mask[q+3]=255}
  for(const t of trails)for(const[x,z]of t)stamp(0,x,z,2.7+.5*N.n(x/9,z/9),1);
  for(const c of CIRCLES)stamp(0,c.x,c.z,12,.8);for(const c of LW.Flat||[])stamp(0,c.x,c.z,8.2,.85);
  const ht=new Uint16Array(G*G*4);for(let q=0;q<G*G;q++){ht[q*4]=THREE.DataUtils.toHalfFloat(H[q]);ht[q*4+3]=15360}
  const t=new THREE.DataTexture(ht,G,G,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;LW.U.uH.value=t;
  const m=new THREE.DataTexture(mask,MS,MS,THREE.RGBAFormat);m.minFilter=m.magFilter=THREE.LinearFilter;m.needsUpdate=true;LW.U.uMask.value=m}

/* ---------- Ground material ---------- */
const TERRAIN=`
precision highp sampler2DArray;
uniform sampler2DArray uTA,uTN;uniform sampler2D uMask;varying vec3 vW,vWN;
vec3 gNrm;float gRough,gShade,gWet;
const mat2 RT=mat2(.8,-.6,.6,.8);
float hb(float w,float a,float b){return clamp(w*1.7-.35+(a-b)*.75,0.,1.)*step(.004,w);}
/* Rock is laid on from three sides, reading only the sides that show. */
void rock(vec3 w,float q,out vec4 c,out vec4 n){
  c=n=vec4(0.);vec3 X=dFdx(vW)*q,Y=dFdy(vW)*q,P=vW*q;
  if(w.x>.02){c+=textureGrad(uTA,vec3(P.zy,2.),X.zy,Y.zy)*w.x;n+=textureGrad(uTN,vec3(P.zy,2.),X.zy,Y.zy)*w.x;}
  if(w.y>.02){c+=textureGrad(uTA,vec3(P.xz,2.),X.xz,Y.xz)*w.y;n+=textureGrad(uTN,vec3(P.xz,2.),X.xz,Y.xz)*w.y;}
  if(w.z>.02){c+=textureGrad(uTA,vec3(P.xy,2.),X.xy,Y.xy)*w.z;n+=textureGrad(uTN,vec3(P.xy,2.),X.xy,Y.xy)*w.z;}}
void ground(inout vec3 col){
  vec3 n0=normalize(vWN);vec2 p=vW.xz,uv=p*.30;float dist=length(cameraPosition-vW);
  vec2 dx=dFdx(uv),dy=dFdy(uv),rx=RT*dx*.29,ry=RT*dy*.29,ru=RT*uv*.29+.17;
  vec4 big=texture2D(uCloudT,p*.0061),mid=texture2D(uCloudT,p*.031);
  bool inside=max(abs(p.x),abs(p.y))<383.;vec4 m=inside?texture2D(uMask,p/768.+.5):vec4(0.,0.,0.,1.);
  float slope=1.-n0.y,edge=(mid.g-.5)*.55,far=smoothstep(35.,190.,dist);
  float wr=smoothstep(.17,.36,slope+(mid.r-.5)*.22+smoothstep(75.,190.,vW.y)*.10);
  // the meadow shifts between lush, dry and dark patches
  vec3 tint=mix(vec3(.80,.92,.62),vec3(1.28,1.12,.70),smoothstep(.35,.75,big.r));
  vec4 c=vec4(vec3(.262,.290,.128)*tint*(.72+.56*mid.r),.5),n=vec4(.5,.5,.92,1.);
  if(wr<.995&&dist<260.){vec4 a=textureGrad(uTA,vec3(uv,0.),dx,dy);a=mix(a,textureGrad(uTA,vec3(ru,0.),rx,ry),.4);a.rgb*=mix(tint,vec3(.74,.86,.62),smoothstep(.55,.8,big.a)*.55);c=vec4(mix(a.rgb,c.rgb,far*.62),a.a);n=textureGrad(uTN,vec3(uv,0.),dx,dy);
    if(dist<14.){float z=smoothstep(14.,4.,dist);vec4 e=textureGrad(uTA,vec3(uv*3.7,0.),dx*3.7,dy*3.7);c.rgb=mix(c.rgb,c.rgb*(e.rgb/vec3(.25,.29,.13))*.92,z*.75);n=mix(n,textureGrad(uTN,vec3(uv*3.7,0.),dx*3.7,dy*3.7),z*.6);}}
  float k=clamp(m.g+edge,0.,1.);
  if(m.g>.01&&k>.01){vec4 l=textureGrad(uTA,vec3(uv*1.05,3.),dx,dy);l=mix(l,textureGrad(uTA,vec3(ru,3.),rx,ry),.4);k=hb(k,l.a,c.a);c=mix(c,l,k);n=mix(n,textureGrad(uTN,vec3(uv*1.05,3.),dx,dy),k);}
  k=clamp(m.b+edge*.5,0.,1.);
  if(m.b>.01&&k>.01){vec4 s=textureGrad(uTA,vec3(uv*1.25,4.),dx,dy);s=mix(s,textureGrad(uTA,vec3(ru,4.),rx,ry),.4);k=hb(k,s.a,c.a);c=mix(c,s,k);n=mix(n,textureGrad(uTN,vec3(uv*1.25,4.),dx,dy),k);}
  if(m.r>.01){vec4 d=textureGrad(uTA,vec3(uv*1.15,1.),dx,dy);d=mix(d,textureGrad(uTA,vec3(ru,1.),rx,ry),.4);k=hb(clamp(m.r*1.15+edge,0.,1.),d.a,c.a);c=mix(c,d,k);n=mix(n,textureGrad(uTN,vec3(uv*1.15,1.),dx,dy),k);}
  // grass blades stand here, so the soil between them sits in shade
  if(inside)c.rgb*=mix(1.,.66,(1.-smoothstep(.1,.4,m.r))*(1.-smoothstep(.1,.5,m.g))*(1.-smoothstep(.1,.5,m.b))*(1.-smoothstep(10.,46.,dist)));
  vec3 nrm=vec3(n.x*2.-1.,0.,n.y*2.-1.);
  if(wr>.003){vec3 w=pow(abs(n0),vec3(5.));w/=w.x+w.y+w.z;float q3=smoothstep(60.,260.,dist);vec4 r,rn,r2,rm,rl,ra;rock(w,.024,r2,rm);vec2 t=(rm.xy-.5)*1.3;float rz=rm.z;
    if(q3<.99){rock(w,.115,r,rn);t+=rn.xy-.5;rz=rn.z;}else{r=r2;rn=rm;}
    r.rgb=mix(r.rgb,r2.rgb,.45)*mix(vec3(1.),vec3(1.08,.98,.86),big.r);
    if(q3>.01){rock(w,.0071,ra,rl);r.rgb*=mix(1.,.55+.9*ra.a,.65*q3);t+=(rl.xy-.5)*q3*9.;}
    k=hb(wr,r.a,c.a);c=mix(c,r,k);n.zw=mix(n.zw,rn.zw,k);
    nrm=mix(nrm,vec3(t.x*w.y+t.y*w.z*.3,t.y*(w.x+w.z)*.8,t.x*w.x*-1.+t.y*w.y),k);}
  // distant slopes read as woodland, the tops catch snow
  if(!inside){float wood=smoothstep(.50,.30,slope)*smoothstep(135.,95.,vW.y+mid.r*46.)*smoothstep(.30,.52,big.g*.6+big.r*.5);c.rgb=mix(c.rgb,vec3(.155,.190,.095)*(.45+1.1*texture2D(uCloudT,p*.11).g),wood*.92);}
  float snow=smoothstep(158.,200.,vW.y+(mid.r-.5)*60.)*smoothstep(.62,.36,slope);c.rgb=mix(c.rgb,vec3(.93,.95,.99),snow);
  gWet=smoothstep(.42,.06,vW.y+(mid.g-.5)*.12)*(inside?1.:0.);
  c.rgb*=mix(vec3(1.),vec3(.66,.63,.58),gWet);
  col=pow(max(c.rgb,0.),vec3(2.2));
  float fade=1./(1.+dist*.012);
  gNrm=normalize(n0+nrm*vec3(1.,.6,1.)*mix(.9,.45,far)*fade*1.5);gRough=mix(mix(n.z,.55,snow),.28,gWet);gShade=n.w*m.a;}
`;
const mat=new THREE.MeshStandardMaterial({roughness:1,metalness:0});
function finish(){
  LW.patch(mat,{key:'land',uniforms:{uTA:{value:LW.Tex.groundA},uTN:{value:LW.Tex.groundN}},vh:'varying vec3 vW,vWN;',v:[['#include <begin_vertex>','#include <begin_vertex>\nvW=position;vWN=normal;']],fh:TERRAIN,
    f:[['#include <map_fragment>','ground(diffuseColor.rgb);'],['#include <roughnessmap_fragment>','float roughnessFactor=gRough;'],['#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(gNrm,0.)).xyz);'],
     ['#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gShade;reflectedLight.indirectSpecular*=gShade*mix(.35,1.,gWet);reflectedLight.directDiffuse*=mix(1.,gShade,.35);']]})}

/* ---------- Meshes: squares near you are fine, far ones are coarse ---------- */
const group=new THREE.Group(),tiles=[],TN=64;
function build(){
  finish();
  const sets=[1,2,4].map(s=>{const ix=[],n=TN/s,row=TN+1;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*s*row+i*s,b=a+s,c=a+s*row,d=c+s;ix.push(a,c,b,b,c,d)}
    // a short skirt hides cracks between fine and coarse squares
    const base=row*row,edge=(k,e)=>base+e*row+k;for(let e=0;e<4;e++)for(let k=0;k<TN;k+=s){const top=q=>e===0?q:e===1?TN*row+q:e===2?q*row:q*row+TN,a=top(k),b=top(k+s),c=edge(k,e),d=edge(k+s,e);(e===0||e===3)?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d)}
    return new THREE.BufferAttribute(new Uint16Array(ix),1)});
  for(let tj=0;tj<8;tj++)for(let ti=0;ti<8;ti++){const row=TN+1,P=new Float32Array((row*row+4*row)*3),Q=new Float32Array(P.length);let k=0;
    const put=(i,j,dy)=>{const gi=ti*TN+i,gj=tj*TN+j;P[k]=gi*CELL-HALF;P[k+1]=idx(gi,gj)-dy;P[k+2]=gj*CELL-HALF;let nx=idx(gi-1,gj)-idx(gi+1,gj),nz=idx(gi,gj-1)-idx(gi,gj+1);const l=1/Math.hypot(nx,2*CELL,nz);Q[k]=nx*l;Q[k+1]=2*CELL*l;Q[k+2]=nz*l;k+=3};
    for(let j=0;j<row;j++)for(let i=0;i<row;i++)put(i,j,0);for(let e=0;e<4;e++)for(let q=0;q<row;q++)e===0?put(q,0,3):e===1?put(q,TN,3):e===2?put(0,q,3):put(TN,q,3);
    const pa=new THREE.BufferAttribute(P,3),na=new THREE.BufferAttribute(Q,3),lods=sets.map(ix=>{const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setAttribute('normal',na);g.setIndex(ix);g.computeBoundingSphere();return g});
    const m=new THREE.Mesh(lods[1],mat);m.renderOrder=3;m.receiveShadow=true;m.userData={lods,x:(ti*TN+32)*CELL-HALF,z:(tj*TN+32)*CELL-HALF};tiles.push(m);group.add(m)}
  // the mountains all round
  const rn=[],an=420;for(let r=0;r<96;r++)rn.push(372*Math.pow(1650/372,r/95));const P=[],ix=[];
  rn.forEach((r,j)=>{for(let i=0;i<=an;i++){const a=i/an*TAU,sq=j===0?1:1,x=Math.cos(a)*r*sq,z=Math.sin(a)*r*sq,inn=Math.max(Math.abs(x),Math.abs(z))<HALF-2;P.push(x,raw(x,z)*(1-.35*smooth(1100,1650,r))-(inn?9:0),z)}});
  for(let j=0;j<rn.length-1;j++)for(let i=0;i<an;i++){const a=j*(an+1)+i,b=a+1,c=a+an+1,d=c+1;ix.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix);g.computeVertexNormals();
  // corners of the square stick out past the inner ring, so fill them with a square collar
  const far=new THREE.Mesh(g,mat);far.renderOrder=4;far.frustumCulled=false;group.add(far)}
function lod(x,z,zoom){for(const m of tiles){const d=Math.max(0,Math.hypot(m.userData.x-x,m.userData.z-z)-68);m.geometry=m.userData.lods[d<70*zoom?0:d<190*zoom?1:2]}}
LW.step('Shaping the valley',shape);LW.step('Laying the ground',build);
/* ---------- Where people have built, so nothing grows there ---------- */
const HOUSES=[[-104,96,.5,{w:6.4,d:8.6,h:2.9,frame:1,door:'red',smoke:1}],[-85,101,-.15,{w:5.8,d:7.2,h:2.7,wall:'stone',gable:'wood',door:'blue',shutters:1,smoke:1}],[-118,76,1.9,{w:6.0,d:7.6,h:2.8,frame:1,door:'blue'}],[-88,63,3.3,{w:7.0,d:9.4,h:3.1,wall:'stone',door:'red',shutters:1,smoke:1}],[-67,72,2.75,{w:5.4,d:6.4,h:2.6,frame:1,door:'blue',shutters:1}],[-108,57,3.7,{w:5.6,d:6.8,h:2.7,wall:'plaster',gable:'wood',door:'red',shutters:1}],[-126,99,1.2,{w:5.6,d:7.0,h:2.7,wall:'wood',door:'blue'}],[-66,108,-.6,{w:4.6,d:6.0,h:2.4,wall:'wood',door:'red'}]];
const BELLNAMES=['Willow Bend','Skylark Rise','Otter Point','Eastwater','Long Meadow','Heron Hollow','Jetty Row','Foxglove Turn','Pinewatch','Ridge Gate'];
const bellPos=(()=>{const o=[],lp=trails[0],n=lp.length,off=(t,i,s)=>{const[a,b]=t[i],[c,d]=t[Math.min(i+2,t.length-1)],l=Math.hypot(c-a,d-b)||1;return[a-(d-b)/l*s,b+(c-a)/l*s,Math.atan2(c-a,d-b)]};for(const f of[.03,.17,.31,.47,.60,.735,.875])o.push(off(lp,Math.floor(f*n),3.4));o.push(off(trails[3],Math.floor(.33*trails[3].length),3.3),off(trails[3],Math.floor(.72*trails[3].length),3.3),off(trails[2],Math.floor(.55*trails[2].length),3.3));return o})();
LW.Keep=[...bellPos.map(p=>[p[0],p[1],4.5]),...HOUSES.map(h=>[h[0],h[1],8])];
return{HOUSES,BELLNAMES,bellPos,group,ground,normal,raw,woods,lakeD,lakeR,shore,stamp,mk,trails,CIRCLES,VILLAGE,LX,LZ,HALF,lod,mask,mat,TERRAIN,get dirty(){return LW.U.uMask.value}}})();
