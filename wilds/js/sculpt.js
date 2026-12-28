'use strict';
/* Sculpting: a creature is described as soft shapes hung on bones. This file blends the shapes into one smooth skin,
   works out which bones move each point, and grows fur, scales, feathers or leaves on top. */
LW.Sculpt=(()=>{
const T=LW.Tex,GL=LW.GL,N=Noise(314);
const n3=(x,y,z)=>(N.n(x+z*.31,y-z*.17)+N.n(y+13.1,z+x*.23)+N.n(z+7.7,x+31.3))*.6;
const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};

/* ---------- Shapes ---------- */
class Clay{
  constructor(){this.bones=[];this.id={};this.pr=[];this.eyes=[]}
  /* A joint, placed in the resting pose. */
  bone(n,parent,x,y,z){this.id[n]=this.bones.length;this.bones.push({n,parent:parent==null?-1:this.id[parent],p:[x,y,z]});return this}
  pair(n,parent,x,y,z){const q=this.id[parent+'L']!==undefined;return this.bone(n+'L',q?parent+'L':parent,x,y,z).bone(n+'R',q?parent+'R':parent,-x,y,z)}
  /* A limb: a rounded cone from a to b. */
  cone(bone,a,b,ra,rb,o={}){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l2=d[0]*d[0]+d[1]*d[1]+d[2]*d[2],rr=ra-rb;this.pr.push({t:0,b:this.id[bone],a,d,ra,rb,l2,rr,a2:l2-rr*rr,il:1/l2,lo:[0,1,2].map(i=>Math.min(a[i]-ra,b[i]-rb)),hi:[0,1,2].map(i=>Math.max(a[i]+ra,b[i]+rb)),k:.05,c:0,f:1,...o});return this}
  /* An egg, optionally turned. */
  egg(bone,c,r,o={}){const e=new THREE.Euler(...(o.rot||[0,0,0])),m=new THREE.Matrix4().makeRotationFromEuler(e).transpose().elements,R=Math.max(...r);this.pr.push({t:1,b:this.id[bone],a:c,r,m:o.rot?m:null,lo:c.map(v=>v-R),hi:c.map(v=>v+R),k:.05,c:0,f:1,...o});return this}
  /* The same shape on both sides. */
  cones(bone,a,b,ra,rb,o={}){const f=v=>[-v[0],v[1],v[2]];return this.cone(bone+'L',a,b,ra,rb,o).cone(bone+'R',f(a),f(b),ra,rb,o)}
  eggs(bone,c,r,o={}){const q=o.rot;return this.egg(bone+'L',c,r,o).egg(bone+'R',[-c[0],c[1],c[2]],r,{...o,rot:q?[q[0],-q[1],-q[2]]:undefined})}
  /* The same, on a bone they both share. */
  twin(bone,c,r,o={}){const q=o.rot;return this.egg(bone,c,r,o).egg(bone,[-c[0],c[1],c[2]],r,{...o,rot:q?[q[0],-q[1],-q[2]]:undefined})}
  eye(bone,c,r,o={}){this.eyes.push({b:bone,c,r,...o});return this}
}
function dist(q,x,y,z){
  if(q.t===0){const ax=x-q.a[0],ay=y-q.a[1],az=z-q.a[2],d=q.d,Y=ax*d[0]+ay*d[1]+az*d[2],Z=Y-q.l2,l=q.l2,a=ax*l-d[0]*Y,b=ay*l-d[1]*Y,c=az*l-d[2]*Y,x2=a*a+b*b+c*c,y2=Y*Y*l,z2=Z*Z*l,k=Math.sign(q.rr)*q.rr*q.rr*x2;
    if(Math.sign(Z)*q.a2*z2>k)return Math.sqrt(x2+z2)*q.il-q.rb;if(Math.sign(Y)*q.a2*y2<k)return Math.sqrt(x2+y2)*q.il-q.ra;return(Math.sqrt(x2*q.a2*q.il)+Y*q.rr)*q.il-q.ra}
  let a=x-q.a[0],b=y-q.a[1],c=z-q.a[2];const m=q.m;if(m){const u=m[0]*a+m[4]*b+m[8]*c,v=m[1]*a+m[5]*b+m[9]*c,w=m[2]*a+m[6]*b+m[10]*c;a=u;b=v;c=w}
  const r=q.r,p=a/r[0],s=b/r[1],t=c/r[2],k0=Math.sqrt(p*p+s*s+t*t);if(k0<1e-4)return-Math.min(r[0],r[1],r[2]);const e=p/r[0],f=s/r[1],g=t/r[2];return k0*(k0-1)/Math.sqrt(e*e+f*f+g*g)}
/* Blend every shape into one surface. Shapes marked "cut" are pressed in instead of added. */
function field(P,x,y,z){let d=1e3;for(let i=0;i<P.length;i++){const q=P[i],e=dist(q,x,y,z),k=q.k;if(q.cut){const h=Math.max(k-Math.abs(d+e),0)/k;d=Math.max(d,-e)+h*h*k*.25}else{const h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}}return d}

/* Turn the blended surface into triangles about "s" metres across. */
function skin(clay,s,paint,o={}){
  const P=clay.pr.filter(q=>!o.only||o.only(q)),lo=[9,9,9],hi=[-9,-9,-9];for(const q of P)if(!q.cut)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],q.lo[i]);hi[i]=Math.max(hi[i],q.hi[i])}
  for(let i=0;i<3;i++){lo[i]-=s*2.5;hi[i]+=s*2.5}const B=4,n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/s/B)*B+1),[nx,ny,nz]=n,F=new Float32Array(nx*ny*nz).fill(9),nxy=nx*ny;
  // skip blocks of space that are clearly empty or clearly solid
  const reach=s*B*.87+.012*Math.min(1,s*90),R=s*B*.87,bx=(nx-1)/B,by=(ny-1)/B,near=new Array(bx*by*((nz-1)/B)),e0=new Float32Array(P.length);for(let k=0;k<nz-1;k+=B)for(let j=0;j<ny-1;j+=B)for(let i=0;i<nx-1;i+=B){const X=lo[0]+(i+B/2)*s,Y=lo[1]+(j+B/2)*s,Z=lo[2]+(k+B/2)*s,d=field(P,X,Y,Z);const flat=Math.abs(d)>reach*1.25;let L=null;
    if(!flat){let mn=1e3;for(let q=0;q<P.length;q++){e0[q]=dist(P[q],X,Y,Z);if(!P[q].cut)mn=Math.min(mn,e0[q])}L=P.filter((p,q)=>p.cut?e0[q]<p.k+R*2.2-Math.min(0,d):e0[q]<mn+p.k*1.3+R*2.6);near[(k/B)*bx*by+(j/B)*bx+i/B]=L}
    for(let c=k;c<=k+B;c++)for(let b=j;b<=j+B;b++)for(let a=i;a<=i+B;a++){const q=c*nxy+b*nx+a;if(F[q]!==9&&F[q]!==8&&F[q]!==-8)continue;F[q]=flat?(d>0?8:-8):field(L,lo[0]+a*s,lo[1]+b*s,lo[2]+c*s)}}
  const id=new Int32Array(nxy*nz).fill(-1),pos=[],ix=[],blk=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const q=k*nxy+j*nx+i,v=[F[q],F[q+1],F[q+nx],F[q+nx+1],F[q+nxy],F[q+nxy+1],F[q+nxy+nx],F[q+nxy+nx+1]];let m=0;for(let c=0;c<8;c++)if(v[c]<0)m|=1<<c;if(m===0||m===255)continue;
    let x=0,y=0,z=0,c=0;for(const[a,b]of EDGES){const va=v[a],vb=v[b];if(va<0===vb<0)continue;const t=va/(va-vb);x+=(a&1)+t*((b&1)-(a&1));y+=(a>>1&1)+t*((b>>1&1)-(a>>1&1));z+=(a>>2)+t*((b>>2)-(a>>2));c++}
    id[q]=pos.length/3;blk.push((k/B|0)*bx*by+(j/B|0)*bx+(i/B|0));pos.push(lo[0]+(i+x/c)*s,lo[1]+(j+y/c)*s,lo[2]+(k+z/c)*s)}
  const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?ix.push(a,b,c,a,c,d):ix.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const q=k*nxy+j*nx+i,a=F[q]<0;if(a!==F[q+1]<0)quad(id[q-nx-nxy],id[q-nxy],id[q],id[q-nx],a);if(a!==F[q+nx]<0)quad(id[q-1-nxy],id[q-1],id[q],id[q-nxy],a);if(a!==F[q+nxy]<0)quad(id[q-1-nx],id[q-nx],id[q],id[q-1],a)}
  const V=pos.length/3,nor=new Float32Array(V*3),col=new Float32Array(V*3),fur=new Float32Array(V),si=new Uint16Array(V*4),sw=new Float32Array(V*4),shade=new Float32Array(V),e=s*.45,W=new Float32Array(clay.bones.length);
  const size=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]);
  for(let v=0;v<V;v++){let x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2],gx,gy,gz;const L=near[blk[v]]||P,solid=L.filter(q=>!q.cut);
    for(let r=0;r<2;r++){const d=field(L,x,y,z);gx=field(L,x+e,y,z)-field(L,x-e,y,z);gy=field(L,x,y+e,z)-field(L,x,y-e,z);gz=field(L,x,y,z+e)-field(L,x,y,z-e);const l=Math.hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;const m=clamp(d,-s*.6,s*.6);x-=gx*m;y-=gy*m;z-=gz*m}
    pos[v*3]=x;pos[v*3+1]=y;pos[v*3+2]=z;nor[v*3]=gx;nor[v*3+1]=gy;nor[v*3+2]=gz;
    // colour, fur and bone weights come from the shapes nearest this point
    let mn=9;const D=solid.map(q=>{const d=dist(q,x,y,z);mn=Math.min(mn,d);return d});let cr=0,cg=0,cb=0,fl=0,cw=0,bw=0;W.fill(0);
    solid.forEach((q,i)=>{const d=D[i]-mn,a=Math.exp(-d/(q.cs??q.k*.22)),b=Math.exp(-d/(q.ws??q.k*.42+s*.4));const c=clay.pal[q.c];cr+=c[0]*a;cg+=c[1]*a;cb+=c[2]*a;fl+=q.f*a;cw+=a;W[q.b]+=b;bw+=b});
    let c=[cr/cw,cg/cw,cb/cw];const h=size*.045,ao=clamp(.35+.65*(field(P,x+gx*h,y+gy*h,z+gz*h)/h)*.6+.65*(field(P,x+gx*h*2.6,y+gy*h*2.6,z+gz*h*2.6)/(h*2.6))*.4);
    const info={x,y,z,nx:gx,ny:gy,nz:gz,c,fur:fl/cw,ao};if(paint)paint(info);c=info.c;for(const o of clay.sock||[]){const d=Math.hypot(x-o.p[0],y-o.p[1],z-o.p[2])/o.r;if(d<2.6){info.fur*=smooth(1.25,2.5,d);const q=lerp(.30,1,smooth(1.15,1.75,d));c=[c[0]*q,c[1]*q,c[2]*q]}}shade[v]=lerp(.42,1,info.ao);col[v*3]=c[0];col[v*3+1]=c[1];col[v*3+2]=c[2];fur[v]=info.fur;
    const top=[...W.keys()].sort((a,b)=>W[b]-W[a]).slice(0,4);let t=0;for(const b of top)t+=W[b];top.forEach((b,i)=>{si[v*4+i]=b;sw[v*4+i]=W[b]/t})}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('aFur',new THREE.BufferAttribute(fur,1));g.setAttribute('aSh',new THREE.BufferAttribute(shade,1));g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));g.setIndex(ix);
  g.boundingSphere=new THREE.Sphere(new V3((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2),size*.75);g.userData={V,size};return g}
/* Find where each eye meets the skin, press a socket there and remember the spot. */
function sockets(clay,eyes){clay.sock=[];for(const s of[-1,1])for(const e of eyes){const cp=Math.cos(e.pitch||0),d=[s*Math.sin(e.yaw)*cp,Math.sin(e.pitch||0),Math.cos(e.yaw)*cp];let p=[s*e.c[0],e.c[1],e.c[2]];for(let i=0;i<5;i++){const h=field(clay.pr,...p);p=p.map((v,k)=>v-d[k]*h*.9)}
    const q=p.map((v,k)=>v-d[k]*e.r*(e.sink??.30));clay.sock.push({s,e,p:q,r:e.r})}
  if(clay.pr.some(q=>q.tag))for(const q of clay.pr)q.tag??='';for(const o of clay.sock){const b=o.e.own?o.e.b+(o.s>0?'L':'R'):o.e.b;clay.egg(b,o.p,[o.r*1.04,o.r*1.04,o.r*1.04],{cut:1,k:o.r*.55})}}
const EDGES=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];

/* Lay many small pieces (scales, feathers, leaves) over a skin like tiles on a roof. */
function cover(g,o){
  const p=g.attributes.position.array,n=g.attributes.normal.array,c=g.attributes.color.array,si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,sh=g.attributes.aSh.array,V=p.length/3,r=rng(o.seed||5),ord=Array.from({length:V},(_,i)=>i);
  for(let i=V-1;i>0;i--){const j=r()*(i+1)|0;[ord[i],ord[j]]=[ord[j],ord[i]]}
  const grid=new Map(),cs=o.space*1.0,key=(x,y,z)=>(Math.floor(x/cs)*73856093^Math.floor(y/cs)*19349663^Math.floor(z/cs)*83492791),P=[],Q=[],C=[],U=[],SI=[],SW=[],IX=[],SH=[],f=new V3(),nn=new V3(),s=new V3(),v=new V3(),m=new V3();let count=0;const G=o.shape;
  for(const i of ord){if(count>=(o.max||4000))break;const x=p[i*3],y=p[i*3+1],z=p[i*3+2],at={x,y,z,nx:n[i*3],ny:n[i*3+1],nz:n[i*3+2],r};const k=o.where?o.where(at):1;if(!k)continue;const sp=o.space*(k===true?1:k);
    let ok=true;const R=Math.ceil(sp/cs);for(let a=-R;a<=R&&ok;a++)for(let b=-R;b<=R&&ok;b++)for(let d=-R;d<=R&&ok;d++){const L=grid.get(key(x+a*cs,y+b*cs,z+d*cs));if(L)for(const q of L)if((q[0]-x)**2+(q[1]-y)**2+(q[2]-z)**2<sp*sp){ok=false;break}}if(!ok)continue;const kk=key(x,y,z);grid.has(kk)?grid.get(kk).push([x,y,z]):grid.set(kk,[[x,y,z]]);
    nn.set(at.nx,at.ny,at.nz);const fl=o.flow?o.flow(at):[0,-.3,-1];f.set(...fl).addScaledVector(nn,-nn.dot(f));if(f.lengthSq()<1e-5)f.set(0,-1,0).addScaledVector(nn,nn.y);f.normalize();f.applyAxisAngle(nn,(r()-.5)*(o.twist??.25));s.crossVectors(nn,f);
    const S=(o.size||1)*sp/o.space*(1+(r()-.5)*(o.vary??.3)),tilt=(o.tilt??.25)+(r()-.5)*(o.tiltVary??.12),ct=Math.cos(tilt),st=Math.sin(tilt),lift=o.lift||0,base=P.length/3,tone=1+(r()-.5)*(o.tone??.3),co=o.color?o.color(at,r):[c[i*3],c[i*3+1],c[i*3+2]];
    for(let q=0;q<G.p.length;q+=3){const a=G.p[q]*S,b=G.p[q+1]*S,d=G.p[q+2]*S,b2=b*ct+d*st+lift,d2=d*ct-b*st;v.set(x,y,z).addScaledVector(s,a).addScaledVector(nn,b2).addScaledVector(f,d2);P.push(v.x,v.y,v.z);const na=G.n[q],nb=G.n[q+1],nd=G.n[q+2],nb2=nb*ct+nd*st,nd2=nd*ct-nb*st;m.set(0,0,0).addScaledVector(s,na).addScaledVector(nn,nb2).addScaledVector(f,nd2).normalize();Q.push(m.x,m.y,m.z);const g2=G.c?G.c[q/3]:1;C.push(co[0]*tone*g2,co[1]*tone*g2,co[2]*tone*g2);U.push(G.u?G.u[q/3*2]:0,G.u?G.u[q/3*2+1]:0);SH.push(sh[i]);for(let w=0;w<4;w++){SI.push(si[i*4+w]);SW.push(sw[i*4+w])}}
    for(const q of G.i)IX.push(base+q);count++}
  const o2=new THREE.BufferGeometry();o2.setAttribute('position',new THREE.Float32BufferAttribute(P,3));o2.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));o2.setAttribute('color',new THREE.Float32BufferAttribute(C,3));o2.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));o2.setAttribute('aSh',new THREE.Float32BufferAttribute(SH,1));o2.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(SI,4));o2.setAttribute('skinWeight',new THREE.Float32BufferAttribute(SW,4));o2.setIndex(P.length/3>65535?new THREE.Uint32BufferAttribute(IX,1):IX);o2.boundingSphere=g.boundingSphere;o2.userData={count};return o2}

/* Small pieces, drawn once and laid many times. x is across, y is out from the skin, z runs along the lie of the coat. */
const piece={
  scale(w=.5,l=1,t=.07){const p=[],n=[],i=[],c=[],K=6;const out=[[-.32,0],[-.5,.22],[-.47,.55],[-.27,.86],[0,1],[.27,.86],[.47,.55],[.5,.22],[.32,0]];p.push(0,t*1.7,l*.36);n.push(0,1,.12);c.push(1.12);out.forEach(([x,z])=>{p.push(x*w*2,t*(z<.05?.6:.35),z*l);const q=Math.hypot(x*.9,1,(z-.4)*.7);n.push(x*.9/q,1/q,(z-.4)*.7/q);c.push(.55+.35*(1-z))});for(let k=1;k<out.length;k++)i.push(0,k,k+1);
    const b=p.length/3;out.forEach(([x,z])=>{p.push(x*w*2,t*(z<.05?.6:.35),z*l,x*w*1.9,-t*.45,z*l*.97);const q=Math.hypot(x,.1,z-.4)||1;for(let e=0;e<2;e++){n.push(x/q,.1,(z-.4)/q);c.push(.42)}});for(let k=0;k<out.length-1;k++){const a=b+k*2;i.push(a,a+1,a+2,a+2,a+1,a+3)}return{p,n,i,c}},
  feather(w=.32,l=1){const p=[],n=[],i=[],c=[],u=[],K=5;for(let k=0;k<=K;k++){const t=k/K,ww=w*(t<.18?.45+t*3:Math.sqrt(Math.max(0,1-Math.pow((t-.18)/.85,2.4))))*1.0,y=.05*Math.sin(t*2.2);for(const s of[-1,0,1]){p.push(s*ww,y+(s?-.05:.012)*(1-t*.4),t*l);const q=Math.hypot(s*.42,1,.15);n.push(s*.42/q,1/q,.15/q);c.push((s?.80:1.05)*(.62+.45*t));u.push(s*.5+.5,t)}if(k){const a=k*3;i.push(a-3,a,a-2,a-2,a,a+1,a-2,a+1,a-1,a-1,a+1,a+2)}}return{p,n,i,c,u}},
  leaf(w=.42,l=1){const p=[],n=[],i=[],c=[],u=[],K=4;for(let k=0;k<=K;k++){const t=k/K,ww=w*Math.sin(Math.PI*Math.min(1,t*.93+.07))*(1-.25*t),y=.16*Math.sin(t*2.6);for(const s of[-1,0,1]){p.push(s*ww,y+(s?.09*ww/w:0),t*l);const q=Math.hypot(-s*.35,1,-.2);n.push(-s*.35/q,1/q,-.2/q);c.push(s?1:.72);u.push(s*.5+.5,t)}if(k){const a=k*3;i.push(a-3,a,a-2,a-2,a,a+1,a-2,a+1,a-1,a-1,a+1,a+2)}}return{p,n,i,c,u}},
  slab(w=.55,l=.9,t=.16,seed=1){const r=rng(seed),p=[],n=[],i=[],c=[],K=7,o=[];for(let k=0;k<K;k++){const a=k/K*TAU+r()*.35,q=.42+r()*.12;o.push([Math.cos(a)*q*w*2,.45*l+Math.sin(a)*q*l])}const top=o.map(([x,z])=>[x*.86,t*(1+r()*.35),lerp(.45*l,z,.86)]),cx=[0,t*1.45,.45*l];
    const tri=(a,b,d,s)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],m=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],q=Math.hypot(...m)||1;for(const e of[a,b,d]){i.push(p.length/3);p.push(...e);n.push(m[0]/q,m[1]/q,m[2]/q);c.push(s)}};
    for(let k=0;k<K;k++){const j=(k+1)%K,a=[o[k][0],-t*.4,o[k][1]],b=[o[j][0],-t*.4,o[j][1]],s=.85+r()*.3;tri(cx,top[j],top[k],s);tri(top[k],top[j],b,s*.72);tri(top[k],b,a,s*.72)}return{p,n,i,c}}};

/* ---------- Materials ---------- */
/* Fur is drawn as many see-through layers, each showing hairs cut at that height. */
const FURLIGHT=`#include <lights_lambert_pars_fragment>
varying vec3 vT;varying float vH;uniform float uGloss;
void RE_Fur(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in LambertMaterial material,inout ReflectedLight reflectedLight){
  vec3 L=directLight.direction,V=geometryViewDir;float nl=dot(geometryNormal,L),w=clamp(nl*.74+.26,0.,1.);
  vec3 T=normalize(vT);float tl=dot(T,L),tv=dot(T,V),k=max(0.,tl*tv+sqrt(max(0.,1.-tl*tl))*sqrt(max(0.,1.-tv*tv)));
  float rim=pow(1.-clamp(dot(geometryNormal,V),0.,1.),2.4)*clamp(.35-dot(V,L)*.75,0.,1.)*vH;
  vec3 c=directLight.color*RECIPROCAL_PI;
  reflectedLight.directDiffuse+=c*material.diffuseColor*(w+rim*1.9)+c*(material.diffuseColor*.7+.045)*pow(k,26.)*uGloss*vH*clamp(nl*2.+.6,0.,1.)*1.5;}
#undef RE_Direct
#define RE_Direct RE_Fur
`;
function furMat(o){const u={uLen:{value:o.len},uFur:{value:T.fur},uDen:{value:o.density||9},uComb:{value:new V3(...(o.comb||[0,-.35,-1]))},uGloss:{value:o.gloss??1},uCurl:{value:o.curl||0},uTip:{value:new THREE.Color(o.tip??0xffffff)},uRoot:{value:o.root??.42},uLight:{value:0},uGp:{value:new THREE.Vector4(0,0,0,0)},uGc:{value:new THREE.Color(0)}};
  const m=new THREE.MeshLambertMaterial({vertexColors:true});m.alphaToCoverage=true;m.userData.u=u;
  return LW.patch(m,{key:'fur'+(o.curl?'c':''),uniforms:u,vh:'attribute float aFur,aSh,shell;varying vec3 vT,vB,vBn;varying float vH,vAo,vL;uniform float uLen,uCurl;uniform vec3 uComb;',
    v:[['#include <begin_vertex>',`vH=shell;vAo=aSh;vL=aFur;vB=position;vBn=normal;
     vec3 cb=uComb-normal*dot(uComb,normal);cb+=.35*vec3(sin(position.y*31.+position.z*17.),sin(position.z*29.),sin(position.x*37.));cb-=normal*dot(cb,normal);
     float ln=uLen*aFur;vec3 transformed=position+normal*ln*shell*(1.-.22*shell)+cb*ln*shell*shell*.62;transformed.y-=ln*shell*shell*.12;
     vT=normalMatrix*normalize(normal*(1.-.44*shell)+cb*1.24*shell);`]],
    fh:'varying vec3 vB,vBn;varying float vAo,vL;uniform sampler2D uFur;uniform float uDen,uCurl,uRoot,uLight;uniform vec3 uTip,uGc;uniform vec4 uGp;float gH;',
    f:[['#include <lights_lambert_pars_fragment>',FURLIGHT],['#include <color_fragment>',`#include <color_fragment>
     {if(vL<.03&&vH>.01)discard;vec3 b=vB*uDen;if(uCurl>0.)b+=uCurl*vec3(sin(vB.y*95.+vH*7.),sin(vB.z*88.+vH*6.),sin(vB.x*92.+vH*8.));vec3 w=abs(vBn);vec4 q;float j=texture2D(uFur,b.xy*3.1+b.z).g*.22;
      if(w.x+j>w.y&&w.x>w.z)q=texture2D(uFur,b.zy);else if(w.y>w.z+j)q=texture2D(uFur,b.xz);else q=texture2D(uFur,b.xy);
      float a=vH<.01?1.:clamp((q.r-vH*.93)/max(fwidth(q.r),.02)*.9+.5,0.,1.);if(a<.06)discard;diffuseColor.a=a;gH=vL<.03?.8:vH;
      diffuseColor.rgb*=mix(uRoot,1.12,smoothstep(0.,.9,gH))*(vL<.03?1.:.74+.52*q.g);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*uTip,vH*vH*.7);}`],
     ['#include <aomap_fragment>','float oc=vAo*mix(.45,1.,gH);if(uGp.w>0.)reflectedLight.indirectDiffuse+=uGc*diffuseColor.rgb*smoothstep(uGp.w,uGp.w*.5,distance(vB,uGp.xyz))*(.4+.6*gH);reflectedLight.indirectDiffuse*=oc;reflectedLight.directDiffuse*=mix(.72,1.,vAo);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uLight;'],
     ['#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);']]})}
/* Bare skin, shell, horn and so on. "bump" adds fine grain, "light" lets parts of it glow. */
function skinMat(o={}){const u={uBump:{value:o.bump??.5},uBs:{value:o.grain??40},uLight:{value:0},uGlow:{value:new THREE.Color(o.glow??0)},uGk:{value:0}};
  const P=o.coat||o.sheen||o.irid,m=new(P?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)({vertexColors:true,roughness:o.rough??.6,metalness:o.metal??0,side:o.two?THREE.DoubleSide:THREE.FrontSide,map:o.map||null,alphaTest:o.map?.4:0,color:o.color??0xffffff,envMapIntensity:o.env??1,...(o.coat?{clearcoat:o.coat,clearcoatRoughness:o.coatRough??.12}:{}),...(o.irid?{iridescence:o.irid,iridescenceIOR:1.5,iridescenceThicknessRange:[180,520]}:{}),...(o.flat?{flatShading:true}:{})});m.userData.u=u;
  return LW.patch(m,{key:'skin'+[P?1:0,o.two?1:0,o.map?1:0,o.flat?1:0,o.gl||'',o.irid?1:0,o.coat?1:0].join(''),uniforms:u,vh:'attribute float aSh;varying float vAo;varying vec3 vB,vBn;',v:[['#include <begin_vertex>','#include <begin_vertex>\nvAo=aSh;vB=position;vBn=normal;']],
    fh:'varying float vAo;varying vec3 vB,vBn;uniform float uBump,uBs,uLight,uGk;uniform vec3 uGlow;',
    f:[['#include <normal_fragment_maps>',o.flat?'#include <normal_fragment_maps>':`{vec3 b=vB*uBs*.02,w=abs(vBn);vec2 q=w.x>w.y&&w.x>w.z?b.zy:w.y>w.z?b.xz:b.xy;float h=texture2D(uCloudT,q).g+texture2D(uCloudT,q*3.1).b*.5;vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(dt)*normal-uBump*.012*gr);}`],
     ['#include <emissivemap_fragment>',o.emit||'totalEmissiveRadiance+=uGlow*uGk;'],
     ['#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAo;reflectedLight.indirectSpecular*=vAo*vAo;reflectedLight.directDiffuse*=mix(.72,1.,vAo);reflectedLight.indirectDiffuse+=diffuseColor.rgb*uLight;']]})}

/* ---------- Eyes ---------- */
const eyeTex={};
function irisTex(o){const key=[o.iris,o.pupil,o.rim].join();if(eyeTex[key])return eyeTex[key];const S=256,[c,g]=T.canvas(S),r=rng(12),hx=v=>'#'+v.toString(16).padStart(6,'0');g.fillStyle=hx(o.rim??0x120c08);g.fillRect(0,0,S,S);g.translate(128,128);const R=o.size??96,ir=new THREE.Color(o.iris),a={};ir.getHSL(a);
  const q=g.createRadialGradient(0,0,R*.2,0,0,R);q.addColorStop(0,T.hsl(a.h*360,a.s*100,a.l*150));q.addColorStop(.55,T.hsl(a.h*360,a.s*100,a.l*100));q.addColorStop(.88,T.hsl(a.h*360-8,a.s*100,a.l*62));q.addColorStop(1,T.hsl(a.h*360-12,a.s*80,a.l*22));g.fillStyle=q;g.beginPath();g.arc(0,0,R,0,TAU);g.fill();
  for(let i=0;i<220;i++){const t=r()*TAU,r0=R*(.32+r()*.1),r1=R*(.62+r()*.33);g.strokeStyle=T.hsl(a.h*360+(r()-.5)*26,a.s*100,a.l*(r()<.5?160:55),.35);g.lineWidth=.8+r()*1.4;g.beginPath();g.moveTo(Math.cos(t)*r0,Math.sin(t)*r0);g.lineTo(Math.cos(t+.04)*r1,Math.sin(t+.04)*r1);g.stroke()}
  g.fillStyle='#050304';g.beginPath();const p=R*(o.open??.44);if(o.pupil==='slot')g.ellipse(0,0,p*1.35,p*.52,0,0,TAU);else if(o.pupil==='slit')g.ellipse(0,0,p*.42,p*1.35,0,0,TAU);else g.arc(0,0,p,0,TAU);g.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return eyeTex[key]=t}
const eyeG=(()=>{const g=new THREE.SphereGeometry(1,28,20),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const z=p.getZ(i),k=z<0?1.6:1;u.setXY(i,.5+p.getX(i)*.5*k,.5+p.getY(i)*.5*k)}return g})(),lidG=new THREE.SphereGeometry(1.07,24,10,0,TAU,0,Math.PI/2);
function eye(o,lidCol){const g=new THREE.Group(),b=new THREE.Mesh(eyeG,LW.patch(new THREE.MeshPhysicalMaterial({map:irisTex(o),roughness:.5,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.5}),{key:'eye',f:[['#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(uAmbU*.16+uSunCol*.10+uNight*.05);']]}));g.add(b);
  const lm=LW.patch(new THREE.MeshStandardMaterial({color:new THREE.Color(...lidCol),roughness:.7,side:THREE.DoubleSide}),{key:'lid'}),up=new THREE.Mesh(lidG,lm),dn=new THREE.Mesh(lidG,lm);g.add(up,dn);g.scale.setScalar(o.r);g.position.set(...o.c);g.rotation.set(-(o.pitch||0),o.yaw||0,0,'YXZ');g.userData={up,dn,rest:o.lid??.95,low:o.low??1.15};b.castShadow=false;return g}

/* A horn, tusk or claw: a curved cone through points. */
function horn(pts,radii,sides=10){const b=LW.Nature.buf();LW.Nature.tube(b,new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p))).getPoints(14).map((p,i,a)=>[p,Math.max(.0004,lerp(radii[0],radii[1],Math.pow(i/(a.length-1),radii[2]||1)))]),sides,1);const g=LW.Nature.geo(b);g.setAttribute('aSh',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1),1));return g}
const withShade=(g,v=1,c)=>{const n=g.attributes.position.count;if(!g.attributes.aSh)g.setAttribute('aSh',new THREE.BufferAttribute(new Float32Array(n).fill(v),1));if(c||!g.attributes.color){const a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c||[1,1,1],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3))}return g};

return{Clay,skin,sockets,cover,piece,furMat,skinMat,eye,horn,withShade,n3,lin,N}})();
