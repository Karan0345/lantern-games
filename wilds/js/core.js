'use strict';
/* Lantern Wilds: shared helpers.
   Everything the game shares hangs off one global, LW. LW.U holds values that every material reads. */
const LW=window.LW={tick:[]};            // tick: functions that run every frame
const TAU=Math.PI*2,V3=THREE.Vector3;
const $=id=>document.getElementById(id);
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const damp=(a,b,rate,dt)=>lerp(a,b,1-Math.exp(-rate*dt));           // steady easing at any frame rate
const wrapA=a=>{a%=TAU;return a>Math.PI?a-TAU:a<-Math.PI?a+TAU:a};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pickOf=(a,r=Math.random)=>a[Math.floor(r()*a.length)];

if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h){this.rect(x,y,w,h)};

/* Seeded random numbers, so the valley is the same every time. */
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* Gradient noise. "per" makes it repeat, which textures need. */
const Noise=seed=>{
  const r=rng(seed),a=Array.from({length:256},(_,i)=>i),p=new Uint8Array(512),gx=new Float32Array(256),gy=new Float32Array(256);
  for(let i=255;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}
  for(let i=0;i<512;i++)p[i]=a[i&255];
  for(let i=0;i<256;i++){const t=r()*TAU;gx[i]=Math.cos(t);gy[i]=Math.sin(t)}
  const n=(x,y,per=256)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,m=v=>((v%per)+per)%per&255;
    const x0=m(xi),x1=m(xi+1),y0=m(yi),y1=m(yi+1),u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
    const g=(ix,iy,dx,dy)=>{const h=p[p[ix]+iy];return gx[h]*dx+gy[h]*dy};
    return 1.55*lerp(lerp(g(x0,y0,fx,fy),g(x1,y0,fx-1,fy),u),lerp(g(x0,y1,fx,fy-1),g(x1,y1,fx-1,fy-1),u),v)};
  const fbm=(x,y,o=4,per=256,gain=.5)=>{let s=0,w=0,k=1;for(let i=0;i<o;i++){s+=k*n(x,y,per);w+=k;k*=gain;x*=2;y*=2;per=Math.min(256,per*2)}return s/w};
  const ridge=(x,y,o=5,per=256)=>{let s=0,w=0,k=1,q=1;for(let i=0;i<o;i++){let v=1-Math.abs(n(x,y,per));v*=v*q;q=clamp(v*1.6);s+=k*v;w+=k;k*=.5;x*=2.03;y*=2.03}return s/w};
  return{n,fbm,ridge,hash:(x,y)=>p[p[x&255]+(y&255)]/255}};

/* ---------- Values shared by every material ---------- */
LW.U={uTime:{value:0},uNight:{value:0},uSun:{value:new V3(0,1,0)},uSunCol:{value:new THREE.Color(1,1,1)},uAmbU:{value:new THREE.Color()},uAmbD:{value:new THREE.Color()},
  uFogP:{value:new THREE.Vector4(.0011,.012,0,0)},uCl:{value:new THREE.Vector4(.45,0,0,.5)},uSkyT:{value:null},uCloudT:{value:null},
  uWind:{value:new THREE.Vector4(.8,.6,.6,0)},uMe:{value:new THREE.Vector4(0,0,0,0)},uClr:{value:new THREE.Vector4(0,0,1,0)},uH:{value:null},uMask:{value:null}};

const GL={
common:`
uniform float uTime,uNight;uniform vec3 uSun,uSunCol,uAmbU,uAmbD;uniform vec4 uFogP,uCl;uniform sampler2D uSkyT,uCloudT;
vec3 skyAt(vec3 d){
  vec2 s=normalize(uSun.xz+vec2(1e-5)),h=d.xz/max(1e-4,length(d.xz));
  float az=acos(clamp(dot(s,h),-1.,1.))*.31830989,el=clamp(d.y,0.,1.);
  return texture2D(uSkyT,vec2(az*.984375+.0078125,sqrt(el)*.984375+.0078125)).rgb;}
float cloudDen(vec2 p){
  float a=texture2D(uCloudT,p+uCl.yz).r,b=texture2D(uCloudT,p*3.7+uCl.yz*1.6).g;
  return smoothstep(1.-uCl.x,1.32-uCl.x,a*.74+b*.3);}
float cloudShade(vec3 w){vec2 p=(w.xz+uSun.xz/max(.2,uSun.y)*220.)*.00052;return 1.-uCl.w*cloudDen(p);}
vec3 airFog(vec3 c,vec3 v){
  float L=length(v);vec3 d=v/max(L,1e-3);float dh=v.y*uFogP.y;
  float od=uFogP.x*exp(-max(cameraPosition.y,0.)*uFogP.y)*L*(abs(dh)>.001?(1.-exp(-dh))/dh:1.);
  float f=1.-exp(-od);
  vec3 fc=skyAt(normalize(vec3(d.x,max(d.y,0.)+.05,d.z)));
  return mix(c,fc,f);}
`,
ground:`
uniform sampler2D uH,uMask;uniform vec4 uWind,uMe,uClr;
float hgt(vec2 p){return texture2D(uH,((p+384.)/1.5+.5)/513.).r;}
vec2 windAt(vec2 p){
  float g=texture2D(uCloudT,p*.006-uWind.xy*uTime*.022).r,f=texture2D(uCloudT,p*.045-uWind.xy*uTime*.09).g;
  return uWind.xy*uWind.z*(smoothstep(.3,.8,g)*1.3+.12)+vec2(f-.5,texture2D(uCloudT,p.yx*.05+uTime*.05).g-.5)*.7*uWind.z;}
`};
const LIGHTS=`vec3 wPos=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;float cShade=cloudShade(wPos);
`+THREE.ShaderChunk.lights_fragment_begin
  .replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=cShade;')
  .replace('vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );',`vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
  #ifdef LAMBERT
  irradiance+=mix(uAmbD,uAmbU,(vec4(normal,0.)*viewMatrix).y*.5+.5);
  #endif`);

/* Soft shadow edges from seven scattered samples, turned a little at every pixel. */
THREE.ShaderChunk.shadowmap_pars_fragment=THREE.ShaderChunk.shadowmap_pars_fragment.replace('float getShadow(','float getShadowOld(')+`
#ifdef USE_SHADOWMAP
float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowBias,float shadowRadius,vec4 shadowCoord){
  vec3 q=shadowCoord.xyz/shadowCoord.w;q.z+=shadowBias;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;
  float a=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 d=vec2(cos(a),sin(a)),t=1.8/shadowMapSize;float s=0.;const mat2 g=mat2(-.7373688,.6754903,-.6754903,-.7373688);
  for(int i=0;i<7;i++){s+=texture2DCompare(shadowMap,q.xy+d*t*sqrt((float(i)+.5)/7.),q.z);d=g*d;}
  vec2 e=min(q.xy,1.-q.xy);return mix(1.,s/7.,smoothstep(0.,.04,min(e.x,e.y)));}
#endif
`;
/* Wrap a three.js material so it shares our sun, clouds and air.
   o.vh / o.fh are extra declarations; o.v / o.f are [find, replace] pairs. */
let patchId=0;
LW.patch=(mat,o={})=>{
  const key='lw'+(o.key||patchId++);
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,LW.U,o.uniforms||{});
    let v=GL.common+(o.vh||'')+'\n'+s.vertexShader,f=GL.common+(o.fh||'')+'\n'+s.fragmentShader;
    for(const [a,b] of o.v||[]){if(!v.includes(a))console.error('patch',key,'vertex misses',a);v=v.replace(a,b)}
    for(const [a,b] of o.f||[]){if(!f.includes(a))console.error('patch',key,'fragment misses',a);f=f.replace(a,b)}
    if(!o.unlit)f=f.replace('#include <lights_fragment_begin>',LIGHTS);
    f=f.replace('#include <fog_fragment>','gl_FragColor.rgb=airFog(gl_FragColor.rgb,(vec4(-vViewPosition,0.)*viewMatrix).xyz);');
    s.vertexShader=v;s.fragmentShader=f};
  mat.customProgramCacheKey=()=>key;
  return mat};
LW.GL=GL;

/* ---------- Loading, one named step at a time ---------- */
LW.steps=[];
LW.step=(name,fn)=>LW.steps.push([name,fn]);
LW.boot=async(show)=>{const n=LW.steps.length;for(let i=0;i<n;i++){show(LW.steps[i][0],i/n);await new Promise(r=>setTimeout(r,16));const t=performance.now();await LW.steps[i][1]();(LW.times??={})[LW.steps[i][0]]=Math.round(performance.now()-t)}show('',1)};
