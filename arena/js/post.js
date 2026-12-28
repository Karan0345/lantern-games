'use strict';
/* The camera: film-like exposure, glow, sun shafts and depth of field. */
LW.Post=(()=>{
const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),scene=new THREE.Scene(),quad=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)));
quad.frustumCulled=false;scene.add(quad);
const VS='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const sm=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 vUv;'+f,uniforms:u,depthTest:false,depthWrite:false});
const down=sm(`uniform sampler2D t;uniform vec2 px;uniform float cap;
vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;return min(c,vec3(cap));}
void main(){vec3 a=s(vec2(-2.,2.)),b=s(vec2(0.,2.)),c=s(vec2(2.,2.)),d=s(vec2(-2.,0.)),e=s(vec2(0.)),f=s(vec2(2.,0.)),g=s(vec2(-2.,-2.)),h=s(vec2(0.,-2.)),i=s(vec2(2.,-2.)),j=s(vec2(-1.,1.)),k=s(vec2(1.,1.)),l=s(vec2(-1.,-1.)),m=s(vec2(1.,-1.));
gl_FragColor=vec4(e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},cap:{value:30}});
const up=sm(`uniform sampler2D t,b;uniform vec2 px;uniform float k;
void main(){vec3 c=texture2D(t,vUv).rgb*4.;for(int i=0;i<4;i++){float s=i<2?1.:-1.,q=(i==0||i==2)?1.:-1.;c+=texture2D(t,vUv+vec2(s,q)*px).rgb+(i<2?texture2D(t,vUv+vec2(q,0.)*px).rgb:texture2D(t,vUv+vec2(0.,q)*px).rgb)*2.;}
gl_FragColor=vec4(mix(texture2D(b,vUv).rgb,c/16.,k),1.);}`,{t:{value:null},b:{value:null},px:{value:new THREE.Vector2()},k:{value:.6}});
const rays=sm(`uniform sampler2D t,dep;uniform vec2 sun;uniform float asp;
float n(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 d=(sun-vUv)/22.*.9;vec2 u=vUv+d*n(gl_FragCoord.xy);vec3 a=vec3(0.);float w=1.;
for(int i=0;i<22;i++){float sk=step(.99995,texture2D(dep,u).r);vec2 e=(u-sun)*vec2(asp,1.);a+=min(texture2D(t,u).rgb,vec3(6.))*sk*w*exp(-dot(e,e)*7.);w*=.945;u+=d;}
gl_FragColor=vec4(a/22.,1.);}`,{t:{value:null},dep:{value:null},sun:{value:new THREE.Vector2()},asp:{value:1}});
const dof=sm(`uniform sampler2D t,dep;uniform vec2 px;uniform float near,far,foc,rng;
float z(vec2 u){float d=texture2D(dep,u).r;return near*far/(far-d*(far-near));}
float coc(float q){return clamp((q-foc)/rng,0.,1.)*smoothstep(0.,.25,(q-foc)/rng);}
void main(){float c0=coc(z(vUv));vec3 a=texture2D(t,vUv).rgb;float w=1.,j=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
for(int i=1;i<40;i++){float r=sqrt(float(i)/40.),th=float(i)*2.3999632+j;vec2 o=vec2(cos(th),sin(th))*r*c0*13.*px;float c=coc(z(vUv+o));float q=smoothstep(r-.25,r+.1,c+.08);vec3 s=texture2D(t,vUv+o).rgb;q*=1.+min(dot(s,vec3(.3)),4.)*.35;a+=min(s,vec3(6.))*q;w+=q;}
gl_FragColor=vec4(a/w,c0);}`,{t:{value:null},dep:{value:null},px:{value:new THREE.Vector2()},near:{value:.1},far:{value:100},foc:{value:5},rng:{value:12}});
const eye=sm(`uniform sampler2D t,o;uniform float k;void main(){float s=0.,w=0.;for(int j=0;j<7;j++)for(int i=0;i<9;i++){vec2 u=(vec2(i,j)+.5)/vec2(9.,7.);float q=1.-.55*length(u-vec2(.5,.45));s+=log2(max(dot(texture2D(t,u).rgb,vec3(.2126,.7152,.0722)),1e-4))*q;w+=q;}float v=s/w;gl_FragColor=vec4(mix(texture2D(o,vec2(.5)).r,v,k));}`,{t:{value:null},o:{value:null},k:{value:1}});
const fin=sm(`uniform sampler2D t,bl,ry,df,ey;uniform float ex,bk,rk,dk,vg,tm,sat,flash;uniform vec3 tint;uniform vec2 res;
vec3 film(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;return clamp(c,0.,1.);}
float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture2D(t,vUv).rgb;if(dk>0.){vec2 e=2.4/res;vec4 d=(texture2D(df,vUv+e)+texture2D(df,vUv-e)+texture2D(df,vUv+vec2(e.x,-e.y))+texture2D(df,vUv+vec2(-e.x,e.y))+texture2D(df,vUv)*2.)/6.;c=mix(c,d.rgb,smoothstep(.02,.3,d.a)*dk);}
c=mix(c,texture2D(bl,vUv).rgb,bk);c+=texture2D(ry,vUv).rgb*rk;
float av=exp2(texture2D(ey,vec2(.5)).r);c*=tint*ex*clamp(pow(.245/max(av,1e-5),.72),.35,70.);float l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,sat),0.);
c=film(c);c=mix(c,c*c*(3.-2.*c),.16);
c=mix(c,c*vec3(.97,1.,1.05),(1.-l)*.25*step(l,1.));
vec2 q=vUv-.5;c*=1.-vg*smoothstep(.28,.95,length(q*vec2(1.05,1.)));
c=min(c*(1.+flash*1.4)+max(0.,flash-.25)*.9,vec3(1.));
c=pow(c,vec3(1./2.2));c+=(n(gl_FragCoord.xy+tm)-.5)*.017;gl_FragColor=vec4(c,1.);}`,{t:{value:null},bl:{value:null},ry:{value:null},df:{value:null},ey:{value:null},ex:{value:1},bk:{value:.055},rk:{value:0},dk:{value:0},vg:{value:.42},tm:{value:0},sat:{value:1.17},flash:{value:0},tint:{value:new THREE.Color(1,1,1)},res:{value:new THREE.Vector2()}});
const O={type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false};
let main=null,D=[],Up=[],rayT=null,dofT=null,W=0,H=0,last=0;const E=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:false}));
const S={cut:true,samples:4,rays:true,dof:0,focus:5,range:12,flash:0,levels:5};
function size(w,h){
  if(w===W&&h===H&&main?.samples===S.samples)return;W=w;H=h;for(const r of [main,...D,...Up,rayT,dofT])r?.dispose();D=[];Up=[];
  main=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:S.samples,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});
  let a=w,b=h;for(let i=0;i<S.levels;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);D.push(new THREE.WebGLRenderTarget(a,b,O));if(i<S.levels-1)Up.push(new THREE.WebGLRenderTarget(a,b,O))}
  rayT=new THREE.WebGLRenderTarget(Math.max(2,w>>2),Math.max(2,h>>2),O);dofT=new THREE.WebGLRenderTarget(Math.max(2,w>>1),Math.max(2,h>>1),O)}
const pass=(R,m,to)=>{quad.material=m;R.setRenderTarget(to);R.render(scene,cam)};
const sv=new V3();
function render(R,world,camera,time){
  R.setRenderTarget(main);R.render(world,camera);
  let src=main.texture,w=W,h=H;
  for(let i=0;i<D.length;i++){down.uniforms.t.value=src;down.uniforms.px.value.set(1/w,1/h);down.uniforms.cap.value=i?1e3:24;pass(R,down,D[i]);src=D[i].texture;w=D[i].width;h=D[i].height}
  for(let i=Up.length-1;i>=0;i--){up.uniforms.t.value=i===Up.length-1?D[i+1].texture:Up[i+1].texture;up.uniforms.b.value=D[i].texture;up.uniforms.px.value.set(1/D[i+1].width,1/D[i+1].height);up.uniforms.k.value=.62;pass(R,up,Up[i])}
  const dt=clamp(time-last,0,.2);last=time;eye.uniforms.t.value=D[D.length-1].texture;eye.uniforms.o.value=E[1].texture;eye.uniforms.k.value=S.cut?1:1-Math.exp(-dt*1.6);S.cut=false;pass(R,eye,E[0]);E.reverse();
  const u=fin.uniforms;u.ey.value=E[1].texture;u.rk.value=0;
  if(S.rays&&LW.sunEl>-.02){sv.copy(LW.U.uSun.value).multiplyScalar(1000).add(camera.position).project(camera);const f=sv.z<1?smooth(1.9,.6,Math.max(Math.abs(sv.x),Math.abs(sv.y))):0;
    if(f>0){rays.uniforms.t.value=D[1].texture;rays.uniforms.dep.value=main.depthTexture;rays.uniforms.sun.value.set(sv.x*.5+.5,sv.y*.5+.5);rays.uniforms.asp.value=W/H;pass(R,rays,rayT);u.rk.value=f*.55*smooth(.75,.12,LW.sunEl)}}
  u.dk.value=S.dof;if(S.dof>0){const q=dof.uniforms;q.t.value=D[0].texture;q.dep.value=main.depthTexture;q.px.value.set(1/W,1/W*(W/H));q.near.value=camera.near;q.far.value=camera.far;q.foc.value=S.focus;q.rng.value=S.range;q.px.value.set(1/dofT.width,1/dofT.height);pass(R,dof,dofT)}
  u.res.value.set(W,H);u.t.value=main.texture;u.bl.value=Up[0].texture;u.ry.value=rayT.texture;u.df.value=dofT.texture;u.ex.value=LW.exposure;u.tm.value=time%7;u.flash.value=S.flash;
  pass(R,fin,null)}
return{S,size,render,fin,get main(){return main}}})();
