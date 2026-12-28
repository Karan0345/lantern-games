'use strict';
/* Sky, sun, moon, clouds and the colour of the air.
   The sky colour is worked out from how sunlight scatters in air, once per change of time, into a small picture the shaders read. */
LW.Sky=(()=>{
const U=LW.U,N=64,SUN=5;
const Re=6371e3,Ra=6471e3,bR=[5.8e-6,13.5e-6,33.1e-6],bM=9e-6,bO=[.65e-6,1.881e-6,.085e-6],HR=8000,HM=1200;
const lut=new Uint16Array(N*N*4),tex=new THREE.DataTexture(lut,N,N,THREE.RGBAFormat,THREE.HalfFloatType);
tex.minFilter=tex.magFilter=THREE.LinearFilter;U.uSkyT.value=tex;
const half=THREE.DataUtils.toHalfFloat;

/* How much sunlight is left after crossing the air from height h towards a direction with vertical part mu. */
function through(h,mu,out){
  const r=Re+h,b=r*mu,c=r*r-Ra*Ra,hit=b*b-(r*r-Re*Re);
  if(mu<0&&hit>0){out[0]=out[1]=out[2]=0;return}
  const L=-b+Math.sqrt(b*b-c),n=8,ds=L/n;let oR=0,oM=0,oO=0;
  for(let i=0;i<n;i++){const s=(i+.5)*ds,hh=Math.sqrt(r*r+s*s+2*r*s*mu)-Re;oR+=Math.exp(-hh/HR)*ds;oM+=Math.exp(-hh/HM)*ds;oO+=Math.max(0,1-Math.abs(hh-25000)/15000)*ds}
  for(let k=0;k<3;k++)out[k]=Math.exp(-(bR[k]*oR+bM*1.1*oM+bO[k]*oO))}
function build(el){
  const sy=Math.sin(el),sz=Math.cos(el),T=[0,0,0],n=20,g=.78,night=smooth(.02,-.2,el);
  for(let j=0;j<N;j++){const y=(j/(N-1))**2,ch=Math.sqrt(1-y*y);
    for(let i=0;i<N;i++){const az=i/(N-1)*Math.PI,mu=y*sy+ch*Math.cos(az)*sz;
      const r=Re+300,b=r*y,L=-b+Math.sqrt(b*b-r*r+Ra*Ra),pR=.0596831*(1+mu*mu),pM=.1193662*(1-g*g)*(1+mu*mu)/((2+g*g)*Math.pow(1+g*g-2*g*mu,1.5));
      let oR=0,oM=0,oO=0,a=[0,0,0],s0=0;
      for(let k=0;k<n;k++){const s1=L*((k+1)/n)**2,ds=s1-s0,s=(s0+s1)/2;s0=s1;
        const hh=Math.sqrt(r*r+s*s+2*r*s*y)-Re,dR=Math.exp(-hh/HR)*ds,dM=Math.exp(-hh/HM)*ds;oR+=dR;oM+=dM;oO+=Math.max(0,1-Math.abs(hh-25000)/15000)*ds;
        const px=ch*Math.cos(az)*s,py=r+y*s,pz=ch*Math.sin(az)*s,pr=Math.hypot(px,py,pz);through(hh,(px*sz+py*sy)/pr,T);
        for(let c=0;c<3;c++){const t=Math.exp(-(bR[c]*oR+bM*1.1*oM+bO[c]*oO));a[c]+=t*T[c]*(bR[c]*(pR+.028)*dR+bM*(pM+.02)*dM)}}
      const q=(j*N+i)*4,hz=Math.pow(1-y,4);
      const nc=[.006+.010*hz,.0105+.016*hz,.024+.026*hz],lum=a[0]*.3+a[1]*.55+a[2]*.15,pale=(.25+.6*hz)*smooth(.02,.42,el)+.22*hz;
      a=[lerp(a[0],lum*.98,pale),lerp(a[1],lum*1.03,pale),lerp(a[2],lum*1.20,pale)];
      // after sunset the high air is still lit, and it is blue
      const tw=smooth(.12,-.01,el)*smooth(-.30,-.09,el),l2=a[0]*.3+a[1]*.55+a[2]*.15;a=[lerp(a[0],l2*1.16,tw*.55)+tw*.0022,lerp(a[1],l2*.90,tw*.55)+tw*.0040,lerp(a[2],l2*1.04,tw*.55)+tw*.0088];
      for(let c=0;c<3;c++)lut[q+c]=half(Math.min(60,a[c]*SUN*1.6+nc[c]*night));lut[q+3]=half(1)}}
  tex.needsUpdate=true}
const read=(az,y,c)=>THREE.DataUtils.fromHalfFloat(lut[(Math.round(Math.sqrt(clamp(y))*(N-1))*N+Math.round(az/Math.PI*(N-1)))*4+c]);

/* Two kinds of soft noise in one repeating picture: used for clouds, wind and patches on the ground. */
function cloudTex(){
  const S=512,d=new Uint8Array(S*S*4),A=Noise(11),B=Noise(23),pts=[];
  const cell=(x,y,p,seed)=>{const xi=Math.floor(x),yi=Math.floor(y);let m=9;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const cx=((xi+a)%p+p)%p,cy=((yi+b)%p+p)%p,hx=B.hash(cx*7+seed,cy*13+3),hy=B.hash(cx*11+5,cy*5+seed);const dx=xi+a+hx-x,dy=yi+b+hy-y;m=Math.min(m,dx*dx+dy*dy)}return Math.sqrt(m)};
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S,q=(y*S+x)*4;
    const w=1-(cell(u*8,v*8,8,1)*.6+cell(u*16,v*16,16,2)*.28+cell(u*32,v*32,32,3)*.14);
    const f=A.fbm(u*4,v*4,6,4)*.5+.5;
    d[q]=255*clamp((f*.72+w*.42-.12)*1.25-.12);d[q+1]=255*clamp(w*1.15-.05);d[q+2]=255*clamp(A.fbm(u*16+3,v*16,4,16)*.6+.5);d[q+3]=255*clamp(B.fbm(u*2,v*2,3,2)*.8+.5)}
  const t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;U.uCloudT.value=t}

const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:Object.assign({uEnv:{value:0},uMoon:{value:new V3(0,1,0)},uDisc:{value:1}},U),
vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;gl_Position.z=p.w*.999999;}`,
fragmentShader:GL.common+`
varying vec3 vD;uniform float uEnv,uDisc;uniform vec3 uMoon;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
void main(){
  vec3 d=normalize(vD);
  if(uEnv>.5&&d.y<0.){vec3 g=vec3(.075,.085,.04)*(uSunCol*max(uSun.y,.05)+uAmbU)*.32;gl_FragColor=vec4(mix(skyAt(vec3(d.x,.02,d.z)),g,smoothstep(0.,-.12,d.y)),1.);return;}
  vec3 up=vec3(d.x,max(d.y,0.),d.z);vec3 c=skyAt(normalize(up));
  float s=dot(d,uSun);
  // stars and the moon
  if(uNight>.01){
    vec3 q=d*170.,i=floor(q);float r=h31(i);vec3 o=vec3(h31(i+7.),h31(i+13.),h31(i+29.))*.6+.2;float ds=length(fract(q)-o);
    float tw=.65+.35*sin(uTime*(1.+r*3.)+r*80.);
    c+=uNight*step(.965,r)*smoothstep(.17,.02,ds)*mix(vec3(.7,.82,1.),vec3(1.,.86,.7),h31(i+3.))*pow(h31(i+5.),3.)*2.2*tw*smoothstep(.02,.3,d.y);
    float band=exp(-pow(dot(d,normalize(vec3(.5,.35,-.79)))*3.4,2.));c+=uNight*band*vec3(.010,.012,.02)*(.4+texture2D(uCloudT,d.xz*.9+d.y*.3).r*1.4);
    float m=dot(d,uMoon);vec3 mt=normalize(cross(uMoon,vec3(0.,1.,.01)));vec2 mu=vec2(dot(d,mt),dot(d,cross(mt,uMoon)))/.022;
    float disc=smoothstep(1.,.94,length(mu));float sea=texture2D(uCloudT,mu*.09+.3).r;
    c=mix(c,vec3(1.,.97,.9)*(.95-.6*smoothstep(.45,.75,sea))*sqrt(max(0.,1.-dot(mu,mu)*.5))*1.5,disc*uNight)+uNight*vec3(.3,.36,.5)*(pow(max(m,0.),900.)*.35+pow(max(m,0.),60.)*.035);}
  c+=uDisc*uSunCol*smoothstep(.99991,.99996,s)*(uEnv>.5?0.:55.);
  // clouds, lit from the sun's side
  if(d.y>.005){
    vec2 p=d.xz/(d.y+.16)*.30;float den=cloudDen(p);
    if(den>.003){
      vec2 L=normalize(uSun.xz+1e-4)*mix(.055,.02,clamp(uSun.y*1.6,0.,1.));float sh=0.;
      for(int i=1;i<5;i++)sh+=cloudDen(p+L*float(i)*.55)*(1.2-float(i)*.2);
      float lit=exp(-sh*.95)*(.45+.55*exp(-den*1.1));
      float fw=pow(max(s,0.),7.);
      vec3 amb=skyAt(vec3(0.,1.,0.))*1.25+skyAt(normalize(vec3(d.x,.12,d.z)))*.42+uNight*vec3(.012,.016,.028);
      vec3 cc=amb*(.62+.38*exp(-den*1.6))+uSunCol*(lit*(.30+.95*fw)+.03);
      c=mix(c,cc,den*.96*smoothstep(.015,.17,d.y));}}
  // haze sitting on the horizon
  c=mix(c,skyAt(normalize(vec3(d.x,.05,d.z))),smoothstep(.06,.0,d.y)*.75);
  gl_FragColor=vec4(max(c,0.),1.);}`});
const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),mat);dome.frustumCulled=false;dome.renderOrder=50;

const sun=new THREE.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.shadow.bias=-.00035;sun.shadow.normalBias=.035;
const envScene=new THREE.Scene(),envDome=new THREE.Mesh(dome.geometry,mat.clone());
envDome.material.uniforms=Object.assign({},mat.uniforms,{uEnv:{value:1}});envDome.scale.setScalar(10);envScene.add(envDome);
let pm=null,env=null,lastEl=99,lastT=-1;
const moonDir=new V3(),sunDir=new V3(),T=[0,0,0];

/* hour runs 0 to 24. The sun rises in the east (+x), passes the south (+z) and sets in the west. */
function dirs(hour){
  const a=(hour-6)/12*Math.PI,tilt=.62;                       // tilt keeps the noon sun below the zenith
  sunDir.set(Math.cos(a),Math.sin(a)*Math.cos(tilt),Math.sin(a)*Math.sin(tilt)+.10).normalize();
  moonDir.set(-Math.cos(a)*.86+.3,-Math.sin(a)*.72+.12,.42).normalize()}
function set(hour,renderer,scene,force){
  dirs(hour);const el=Math.asin(sunDir.y),night=smooth(.03,-.16,el);
  if(force||Math.abs(el-lastEl)>.006){lastEl=el;build(el);
    let r=0;const up=[0,0,0],hz=[0,0,0];
    for(let c=0;c<3;c++){for(const y of [.95,.7,.45,.25])for(const az of [0,1.05,2.1,3.14])up[c]+=read(az,y,c)/16;for(const az of [0,1.05,2.1,3.14])hz[c]+=read(az,.06,c)/4}
    through(0,Math.max(-.02,sunDir.y),T);
    const day=smooth(-.045,.03,el),mn=smooth(-.06,-.2,el)*smooth(.02,.25,moonDir.y);
    U.uSunCol.value.setRGB(T[0]*SUN*day+.13*mn,T[1]*SUN*day+.175*mn,T[2]*SUN*day+.27*mn);
    U.uAmbU.value.setRGB(...up.map((v,c)=>Math.PI*(v*.9+hz[c]*.12)));
    const L=U.uSunCol.value,gd=[.10,.11,.055];U.uAmbD.value.setRGB(...gd.map((g,c)=>g*([L.r,L.g,L.b][c]*Math.max(.08,sunDir.y)+up[c]*3)+hz[c]*.35));
    U.uSun.value.copy(el>-.05?sunDir:moonDir);
    if(el<=-.05){/* the LUT is mirrored round the real sun, so keep the glow where the sun went down */}
    LW.lutSun=sunDir.clone();
    mat.uniforms.uMoon.value.copy(moonDir);envDome.material.uniforms.uMoon=mat.uniforms.uMoon;
    mat.uniforms.uDisc.value=day;U.uNight.value=night;
    sun.color.copy(L);sun.intensity=1;
    pm??=new THREE.PMREMGenerator(renderer);const old=env;env=pm.fromScene(envScene,.02,.1,50);scene.environment=env.texture;old?.dispose()}
  LW.exposure=lerp(lerp(1,.92,smooth(.25,.0,el)),.74,smooth(.03,-.17,el));
  LW.sunEl=el}
/* Only things within 30 metres can throw a shadow on the ring: a low sun would reach trees far behind the camera.
   Keep the shadow picture centred on what we are looking at, moving in whole pixels so edges do not crawl. */
const right=new V3(),upv=new V3(),dirv=new V3(),snap=new V3();
function aim(focus,size){
  const c=sun.shadow.camera;if(c.right!==size){c.left=c.bottom=-size;c.right=c.top=size;c.near=230;c.far=310;c.updateProjectionMatrix()}
  dirv.copy(U.uSun.value);if(dirv.y<.09){dirv.y=.09;dirv.normalize()}
  right.set(0,1,0).cross(dirv).normalize();upv.copy(dirv).cross(right);
  const px=size*2/sun.shadow.mapSize.x;sun.shadow.normalBias=Math.min(.05,px*1.3);sun.shadow.bias=-px*1.1/80;const a=Math.round(focus.dot(right)/px)*px,b=Math.round(focus.dot(upv)/px)*px,d=focus.dot(dirv);
  snap.set(0,0,0).addScaledVector(right,a).addScaledVector(upv,b).addScaledVector(dirv,d);
  sun.target.position.copy(snap);sun.position.copy(snap).addScaledVector(dirv,260);sun.target.updateMatrixWorld()}
return{dome,sun,set,aim,cloudTex,read,mat}})();
LW.step('Mixing the sky',()=>LW.Sky.cloudTex());
