'use strict';
/* Every surface in the game is painted here in code: ground, rock, bark, leaves, water, walls. */
LW.Tex=(()=>{
const N=Noise(7),M=Noise(71),T={};
const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]};
const hsl=(h,s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
/* Draw something so that it carries on across the opposite edge. */
const tiled=(g,S,x,y,r,f)=>{for(const dx of x<r?[0,S]:x>S-r?[0,-S]:[0])for(const dy of y<r?[0,S]:y>S-r?[0,-S]:[0]){g.save();g.translate(x+dx,y+dy);f(g);g.restore()}};
const data=(d,w,h,o={})=>{const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat);t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=o.aniso||8;if(o.srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
/* Turn a height picture into a normal map. Red and green are the slope, blue is roughness, alpha is shade in the cracks. */
function normals(H,S,k,rough,W=S){const o=new Uint8Array(W*S*4),at=(x,y)=>H[((y+S)%S)*W+(x+W)%W];
  for(let y=0;y<S;y++)for(let x=0;x<W;x++){const q=(y*W+x)*4,h=at(x,y),nx=(at(x-1,y)-at(x+1,y))*k,ny=(at(x,y-1)-at(x,y+1))*k,l=1/Math.hypot(nx,ny,1);
    const c=(at(x-3,y)+at(x+3,y)+at(x,y-3)+at(x,y+3))/4-h;
    o[q]=127.5+127.5*nx*l;o[q+1]=127.5+127.5*ny*l;o[q+2]=255*clamp(typeof rough==='function'?rough(h,x,y):rough);o[q+3]=255*clamp(1-Math.max(0,c)*3.2)}
  return o}
const grey=(px,n)=>{const h=new Float32Array(n);for(let i=0;i<n;i++)h[i]=(px[i*4]*.3+px[i*4+1]*.59+px[i*4+2]*.11)/255;return h};

/* ---------- Ground: five layers in one stack ---------- */
const S=512;
function leafShape(g,l,w){g.beginPath();g.moveTo(-l,0);g.bezierCurveTo(-l*.4,-w*1.25,l*.45,-w,l,0);g.bezierCurveTo(l*.45,w,-l*.4,w*1.25,-l,0)}
function pebble(g,r,x,h,s,l){g.rotate(x*9);g.scale(1,.72+x*.25);g.fillStyle=hsl(h,s,l*.42);g.beginPath();g.arc(r*.10,r*.16,r*1.07,0,TAU);g.fill();
  const q=g.createRadialGradient(-r*.3,-r*.4,r*.1,0,0,r);q.addColorStop(0,hsl(h,s,l*1.22));q.addColorStop(.6,hsl(h,s,l));q.addColorStop(1,hsl(h,s,l*.62));g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,TAU);g.fill()}
function speckle(px,amt,seed){for(let y=0;y<S;y++)for(let x=0;x<S;x++){const q=(y*S+x)*4,f=1+amt*(N.fbm(x/S*24+seed,y/S*24,4,24)+.5*N.n(x/S*128+seed,y/S*128,128));px[q]*=f;px[q+1]*=f;px[q+2]*=f}}
const layers=[
 ()=>{const r=rng(3),[c,g]=canvas(S);g.fillStyle='#39401d';g.fillRect(0,0,S,S);g.lineCap='round';                       // meadow seen from above
  for(let i=0;i<24000;i++){const x=r()*S,y=r()*S,l=5+r()*13,a=r()*TAU,d=i/24000,dry=r()<.13;g.lineWidth=.7+r()*1.0;g.strokeStyle=dry?hsl(46+r()*8,30+r()*14,30+d*20):hsl(70+r()*26,30+r()*20,14+d*20+r()*7);
   tiled(g,S,x,y,30,g=>{g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(Math.cos(a)*l*.6,Math.sin(a)*l*.6,Math.cos(a+.5)*l,Math.sin(a+.5)*l);g.stroke()})}
  return[g,1.5,.92]},
 ()=>{const r=rng(4),[c,g]=canvas(S);g.fillStyle='#7c664a';g.fillRect(0,0,S,S);const im=g.getImageData(0,0,S,S);speckle(im.data,.42,3);g.putImageData(im,0,0);   // trodden path
  g.lineCap='round';for(let i=0;i<420;i++){const l=8+r()*34,a=r()*TAU,d=r()<.5;tiled(g,S,r()*S,r()*S,46,g=>{g.rotate(a);g.globalAlpha=.10+r()*.16;g.lineWidth=2+r()*7;g.strokeStyle=d?'#4a3a28':'#9c8464';g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(0,(r()-.5)*l*.6,l,0);g.stroke();g.globalAlpha=1})}
  for(let i=0;i<1500;i++){const R=.7+r()**4*4.6,t=r();tiled(g,S,r()*S,r()*S,R*1.4,g=>pebble(g,R,t,28+t*14,10+t*14,36+r()*18))}
  for(let i=0;i<260;i++){const l=4+r()*9,a=r()*TAU;tiled(g,S,r()*S,r()*S,14,g=>{g.rotate(a);g.lineWidth=.9;g.strokeStyle='rgba(30,20,10,.5)';g.beginPath();g.moveTo(-l,1);g.lineTo(l,1.6);g.stroke();g.strokeStyle=hsl(44+r()*8,38,52+r()*14);g.beginPath();g.moveTo(-l,0);g.lineTo(l,.6);g.stroke()})}
  return[g,2.2,.92]},
 ()=>{const [c,g]=canvas(S),im=g.createImageData(S,S),d=im.data,H=new Float32Array(S*S);                                        // rock
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S,v=y/S,q=(y*S+x)*4,w=N.fbm(u*3,v*3,3,3)*.35;
   const rg=N.ridge(u*4+w,v*4+w*.6,6,4),f=N.fbm(u*8,v*8,6,8)*.5+.5,cr=smooth(.0,.10,Math.abs(M.fbm(u*3+w*.5,v*5+w,4,15)));
   const h=clamp(rg*.55+f*.45)*(.55+.45*cr);H[y*S+x]=h;
   const l=.26+.40*h+.10*M.fbm(u*2,v*2,3,2),wm=M.fbm(u*3+5,v*3,3,3);const li=smooth(.30,.55,M.fbm(u*7+9,v*7,5,7))*.75;
   let R=l*(1.02+wm*.12),G=l*(.985+wm*.02),B=l*(.93-wm*.10);R=lerp(R,.47,li*.5);G=lerp(G,.48,li*.5);B=lerp(B,.35,li*.5);d[q]=255*clamp(R);d[q+1]=255*clamp(G);d[q+2]=255*clamp(B);d[q+3]=255}
  g.putImageData(im,0,0);return[g,5.5,.86,H]},
 ()=>{const r=rng(6),[c,g]=canvas(S);g.fillStyle='#2c2216';g.fillRect(0,0,S,S);const im=g.getImageData(0,0,S,S);speckle(im.data,.6,9);g.putImageData(im,0,0);    // forest floor
  for(let i=0;i<2100;i++){const l=5+r()*10,a=r()*TAU,h=18+r()*26,li=13+r()*24*(.35+.65*i/2100);tiled(g,S,r()*S,r()*S,l*1.6,g=>{g.rotate(a);g.fillStyle='rgba(0,0,0,.42)';g.save();g.translate(1.4,2);leafShape(g,l,l*.42);g.fill();g.restore();
    const q=g.createLinearGradient(0,-l*.4,0,l*.4);q.addColorStop(0,hsl(h,34,li*1.25));q.addColorStop(1,hsl(h,36,li*.72));g.fillStyle=q;leafShape(g,l,l*.42);g.fill();g.strokeStyle=hsl(h,30,li*.55);g.lineWidth=.7;g.beginPath();g.moveTo(-l,0);g.lineTo(l,0);g.stroke()})}
  for(let i=0;i<60;i++){const l=16+r()*40,a=r()*TAU;tiled(g,S,r()*S,r()*S,62,g=>{g.rotate(a);g.lineWidth=1.4+r()*2;g.strokeStyle='#191108';g.beginPath();g.moveTo(-l,1.5);g.quadraticCurveTo(0,6,l,1);g.stroke();g.strokeStyle=hsl(28,22,26+r()*10);g.lineWidth*=.65;g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(0,4.5,l,-.5);g.stroke()})}
  return[g,3.4,.95]},
 ()=>{const r=rng(8),[c,g]=canvas(S);g.fillStyle='#8f8166';g.fillRect(0,0,S,S);const im=g.getImageData(0,0,S,S);speckle(im.data,.32,5);g.putImageData(im,0,0);    // lake shore
  for(let i=0;i<2300;i++){const R=1.4+r()**4*13,t=r();tiled(g,S,r()*S,r()*S,R*1.4,g=>pebble(g,R,t,t<.2?16:34+t*20,5+t*12,30+r()*32))}
  return[g,3,.78]}];
function ground(){const n=layers.length,A=new Uint8Array(S*S*4*n),B=new Uint8Array(S*S*4*n);
  layers.forEach((f,k)=>{const[g,k1,ro,H0]=f(),px=g.getImageData(0,0,S,S).data,H=H0||grey(px,S*S);let lo=9,hi=-9;for(const v of H){lo=Math.min(lo,v);hi=Math.max(hi,v)}
    const nr=normals(H,S,k1,ro);for(let i=0;i<S*S;i++)px[i*4+3]=255*(H[i]-lo)/(hi-lo);A.set(px,k*S*S*4);B.set(nr,k*S*S*4)});
  const mk=d=>{const t=new THREE.DataArrayTexture(d,S,S,n);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
  T.groundA=mk(A);T.groundN=mk(B)}

/* ---------- Leaves ---------- */
/* Clear pixels still need leaf colour under them, or far leaves get dark edges. */
function cut(g,W,H=W,rgb){const px=g.getImageData(0,0,W,H).data,o=new Uint8Array(px.length);let r=0,gg=0,b=0,n=0;for(let i=0;i<px.length;i+=4)if(px[i+3]>200){r+=px[i];gg+=px[i+1];b+=px[i+2];n++}
  r/=n;gg/=n;b/=n;for(let i=0;i<px.length;i+=4){const a=px[i+3]/255;o[i]=lerp(r,px[i],a);o[i+1]=lerp(gg,px[i+1],a);o[i+2]=lerp(b,px[i+2],a);o[i+3]=px[i+3]}
  return data(o,W,H,{srgb:1,clamp:1,aniso:4})}
function leaves(h,s,l,size,count,seed){const r=rng(seed),[c,g]=canvas(S);g.lineCap='round';
  const twigs=[];for(let i=0;i<9;i++){const a=i/9*TAU+r()*.5,len=130+r()*105;twigs.push([a,len]);g.strokeStyle=hsl(30,24,20);g.lineWidth=4;g.beginPath();g.moveTo(256,256);g.quadraticCurveTo(256+Math.cos(a+.25)*len*.5,256+Math.sin(a+.25)*len*.5,256+Math.cos(a)*len,256+Math.sin(a)*len);g.stroke()}
  for(let i=0;i<count;i++){const [a,len]=twigs[i%9],t=.22+.86*r(),x=256+Math.cos(a+.2*(1-t))*len*t+(r()-.5)*44,y=256+Math.sin(a+.2*(1-t))*len*t+(r()-.5)*44,L=size*(.65+r()*.6),an=a+(r()-.5)*2.4,d=i/count,H=h+(r()-.5)*22,li=l*(.55+.62*d+r()*.22);
    g.save();g.translate(clamp(x,40,472),clamp(y,40,472));g.rotate(an);const q=g.createLinearGradient(0,-L*.5,0,L*.5);q.addColorStop(0,hsl(H,s,li*1.18));q.addColorStop(.5,hsl(H,s,li));q.addColorStop(1,hsl(H-4,s+4,li*.7));g.fillStyle=q;leafShape(g,L,L*.52);g.fill();
    g.strokeStyle=hsl(H-8,s*.8,li*1.45,.6);g.lineWidth=1.3;g.beginPath();g.moveTo(-L,0);g.lineTo(L*.9,0);g.stroke();g.lineWidth=.6;for(let k=-2;k<3;k++){g.beginPath();g.moveTo(k*L*.28,0);g.lineTo(k*L*.28+L*.25,-L*.34);g.moveTo(k*L*.28,0);g.lineTo(k*L*.28+L*.25,L*.34);g.stroke()}g.restore()}
  return cut(g,S)}
function fir(){const r=rng(19),W=512,H=256,[c,g]=canvas(W,H);g.lineCap='round';
  const needles=(x0,y0,x1,y1,n,L,d)=>{const a=Math.atan2(y1-y0,x1-x0);for(let i=0;i<n;i++){const t=r(),x=lerp(x0,x1,t),y=lerp(y0,y1,t),sd=r()<.5?-1:1,an=a+sd*(.55+r()*.55),l=L*(.7+r()*.5)*(1-t*.35);g.strokeStyle=hsl(96+r()*36,22+r()*14,(9+r()*13)*(1+d));g.lineWidth=1.5+r()*1.1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l);g.stroke()}};
  g.strokeStyle='#3a2a1a';g.lineWidth=6;g.beginPath();g.moveTo(0,128);g.lineTo(486,128);g.stroke();
  for(let i=0;i<21;i++){const x=20+i*21.5,len=(112-i*4.2)*(.85+r()*.25);for(const s of[-1,1]){const x1=x+len*.72,y1=128+s*len*.92;g.strokeStyle='#33251a';g.lineWidth=2.4;g.beginPath();g.moveTo(x,128);g.lineTo(x1,y1);g.stroke();needles(x,128,Math.min(x1,505),clamp(y1,8,248),62,17,i/40+.1)}}
  needles(0,128,492,128,190,17,.35);return cut(g,W,H)}
/* ---------- Bark, wood and walls ---------- */
function relief(W,H,f,k,ro){const c=new Uint8Array(W*H*4),h=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const[v,r,g,b]=f(x/W,y/H),q=(y*W+x)*4;h[y*W+x]=v;c[q]=255*clamp(r);c[q+1]=255*clamp(g);c[q+2]=255*clamp(b);c[q+3]=255}
  const n=normals(h,H,k,ro,W);for(let i=0;i<W*H;i++){const a=n[i*4]/127.5-1,b=n[i*4+1]/127.5-1;n[i*4+2]=127.5+127.5*Math.sqrt(Math.max(0,1-a*a-b*b));n[i*4+3]=255}
  return{map:data(c,W,H,{srgb:1}),normalMap:data(n,W,H)}}
const bark=()=>relief(256,512,(u,v)=>{const w=N.fbm(u*4,v*3,3,4)*.22,f=N.ridge(u*7+w*3,v*2.0+w,4,7),d=N.fbm(u*16,v*24,4,16)*.5+.5,h=clamp(f*.85+d*.25);const l=.09+.29*h;return[h,l*1.13,l*.95,l*.74]},5,.95);
const birch=()=>relief(256,512,(u,v)=>{const n=N.fbm(u*3,v*14,4,3),m=smooth(.30,.42,M.fbm(u*2.0,v*22,3,2)),p=smooth(.42,.5,M.fbm(u*3,v*5+4,4,3)),d=N.fbm(u*24,v*48,3,24)*.05,l=.76+n*.13+d-m*.55-p*.5;return[.6-m*.4-p*.3+d,l*1.01,l*.98,l*.92]},3,.7);
const planks=()=>relief(256,256,(u,v)=>{const k=Math.floor(v*6),e=smooth(0,.05,Math.abs(v*6-k-.5)<.5?.5-Math.abs(v*6-k-.5):0),t=M.hash(k,3),g=N.fbm(u*3+k*7,v*48,4,48)*.5+.5,h=e*(.7+.3*g),l=(.20+.15*g+.09*t)*(.35+.65*e);return[h,l*1.2,l*.98,l*.76]},4,.85);
const plaster=()=>relief(256,256,(u,v)=>{const n=N.fbm(u*8,v*8,5,8),s=M.fbm(u*2,v*2,4,2),l=.72+n*.07+s*.10;return[.5+n*.4,l*1.02,l*.965,l*.85]},2.5,.95);
const stones=()=>{const P=[],r=rng(5);for(let j=0;j<7;j++)for(let i=0;i<5;i++)P.push([(i+.5*(j&1)+.18*(r()-.5)+.5)/5,(j+.5+.2*(r()-.5))/7,r()]);
  return relief(256,256,(u,v)=>{let a=9,b=9,t=0;for(const[x,y,q]of P){let dx=Math.abs(u-x),dy=Math.abs(v-y);dx=Math.min(dx,1-dx)*5*.95;dy=Math.min(dy,1-dy)*7*1.05;const d=Math.pow(dx**3+dy**3,1/3);if(d<a){b=a;a=d;t=q}else if(d<b)b=d}
    const e=smooth(.03,.2,b-a),n=N.fbm(u*12,v*12,5,12)*.5+.5,h=e*(.6+.4*n),l=lerp(.30,.32+.22*t+.12*n-.06,e);return[h,l*1.03,l*.985,l*.90]},5,.9)};
const slates=()=>relief(256,256,(u,v)=>{const j=Math.floor(v*8),fy=v*8-j,x=u*8+(j&1)*.5,i=Math.floor(x),fx=x-i,t=M.hash(((i%8)+8)%8,j+9),e=Math.min(smooth(0,.07,fx),smooth(1,.93,fx)),n=N.fbm(u*16,v*16,4,16),h=(.25+.75*fy)*e+n*.08,l=(.17+.12*t+n*.05)*(.45+.55*e)*(.72+.4*fy);return[h,l*1.02,l*1.02,l*1.08]},4.5,.6);
/* ---------- Water ripples and fur ---------- */
function water(){const W=256,h=new Float32Array(W*W);for(let y=0;y<W;y++)for(let x=0;x<W;x++){const u=x/W,v=y/W;h[y*W+x]=N.fbm(u*5,v*5,5,5,.55)*.6+(1-Math.abs(M.fbm(u*4,v*4,4,4)))*.5}
  const n=normals(h,W,5.5,1);for(let i=0;i<W*W;i++)n[i*4+3]=255*clamp(h[i]);T.water=data(n,W,W)}
/* Each dot is one hair seen end on. Red is how tall it stands, green and blue vary its shade and lean. */
function fur(){const W=512,o=new Uint8Array(W*W*4),r=rng(77),n=9500,C=W/64,G=Array.from({length:C*C*64},()=>[]);
  const gs=64,cell=W/gs,B=Array.from({length:gs*gs},()=>[]);for(let i=0;i<n;i++){const x=r()*W,y=r()*W;B[(y/cell|0)*gs+(x/cell|0)].push([x,y,.35+.65*Math.sqrt(r()),r(),r(),2.6+r()*1.7])}
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){let b=0,s=.5,t=.5;const cx=x/cell|0,cy=y/cell|0;
    for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)for(const p of B[((cy+j+gs)%gs)*gs+(cx+i+gs)%gs]){let dx=Math.abs(p[0]-x),dy=Math.abs(p[1]-y);dx=Math.min(dx,W-dx);dy=Math.min(dy,W-dy);const h=p[2]*(1-Math.hypot(dx,dy)/p[5]);if(h>b){b=h;s=p[3];t=p[4]}}
    const q=(y*W+x)*4;o[q]=255*b;o[q+1]=255*s;o[q+2]=255*t;o[q+3]=255}
  T.fur=data(o,W,W,{aniso:4})}
/* A soft round spot, for sparks and glows. */
function spot(){const[c,g]=canvas(64),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.25,'rgba(255,255,255,.65)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c);T.spot=t}

LW.step('Painting the ground',ground);
LW.step('Growing leaves and bark',()=>{T.leafA=leaves(88,38,27,30,190,21);T.leafB=leaves(72,42,36,22,230,22);T.leafC=leaves(98,30,21,26,210,23);T.fir=fir();T.bark=bark();T.birch=birch()});
LW.step('Weathering wood and stone',()=>{T.planks=planks();T.plaster=plaster();T.stones=stones();T.slates=slates();water();fur();spot()});
return Object.assign(T,{canvas,data,relief,cut,hsl,tiled,leafShape})})();
