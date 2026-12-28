'use strict';
/* The player: a valley ranger in a rain jacket, with a pack and a lantern. */
LW.Ranger=(()=>{
const{Clay,skin,skinMat,withShade,lin,n3}=LW.Sculpt,V=LW.Village;
const SKINS=[0xf0c8a4,0xd9a47a,0xb67c50,0x8a5636,0x5b3825],COATS=[0xd9822b,0x2f6f73,0xa63d32,0x4a6b35,0x5a4a86,0xc9b26a];

/* ---------- The lantern, in three makes ---------- */
const MAKES={tin:{n:'Tin lantern',metal:0x9aa3a8,light:0xffc46b,rough:.42},brass:{n:'Brass lantern',metal:0xc9973f,light:0xffd98a,rough:.24},moon:{n:'Moonglass lantern',metal:0xb9c8dc,light:0x9fd4ff,rough:.14}};
const lm={};
function lantern(make='tin'){
  const o=MAKES[make],g=new THREE.Group(),b=V.bag(),at=V.at,S=V.shapes,hex=(r1,r2,h)=>new THREE.CylinderGeometry(r1,r2,h,6);
  const m=lm[make]??={metal:LW.patch(new THREE.MeshStandardMaterial({color:o.metal,metalness:1,roughness:o.rough}),{key:'lmetal'}),glass:LW.patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.05,transparent:true,opacity:.20,envMapIntensity:1.6}),{key:'lglass'}),flame:LW.patch(new THREE.MeshStandardMaterial({color:0x000000,emissive:o.light,emissiveIntensity:6}),{key:'lflame'})};
  V.add(b,'metal',hex(.050,.056,.016),at(0,.008,0),0);V.add(b,'metal',hex(.044,.050,.012),at(0,.021,0),0);V.add(b,'metal',hex(.047,.047,.008),at(0,.132,0),0);V.add(b,'metal',hex(.020,.050,.030),at(0,.151,0),0);V.add(b,'metal',hex(.013,.016,.016),at(0,.174,0),0);
  for(let k=0;k<6;k++){const a=k/6*TAU+Math.PI/6*0;V.add(b,'metal',S.thin,at(Math.sin(a)*.042,.078,Math.cos(a)*.042,.0030,.104,.0030),0)}V.add(b,'metal',new THREE.TorusGeometry(.019,.0028,6,20),at(0,.200,0),0);
  const mm=new THREE.Mesh(V.merge(b.metal),m.metal),gl=new THREE.Mesh(hex(.0405,.0405,.104).toNonIndexed(),m.glass);gl.position.y=.079;const fl=new THREE.Mesh(new THREE.SphereGeometry(.0125,14,12).scale(1,1.9,1),m.flame);fl.position.y=.074;mm.castShadow=true;g.add(mm,gl,fl);g.userData={flame:fl,make,light:o.light};g.traverse(q=>q.layers.enable(1));return g}

/* ---------- The ranger's body and clothes ---------- */
const col={};
function build(look){
  const c=new Clay(),pick=(v,l)=>lin(v>=100?v:l[v]),skinC=pick(look.skin,SKINS),coat=pick(look.coat,COATS),hat=look.hat?lin(look.hat):[.035,.075,.085];c.pal=[coat,coat.map(v=>v*.55),[.055,.062,.075],[.085,.050,.028],skinC,hat,[.045,.030,.020],hat.map(v=>Math.min(1,v*1.9+.03))];const f={f:0};
  c.bone('root',null,0,0,0).bone('hips','root',0,.93,0).bone('spine','hips',0,1.08,0).bone('chest','spine',0,1.26,0).bone('neck','chest',0,1.45,0).bone('head','neck',0,1.54,.01).pair('au','chest',.175,1.395,0).pair('al','au',.235,1.13,-.02).pair('ah','al',.255,.895,.045).pair('lu','hips',.092,.90,0).pair('ll','lu',.100,.50,.012).pair('lf','ll',.102,.105,-.012);
  // trousers and boots
  c.cones('lu',[.090,.88,0],[.100,.50,.015],.092,.064,{...f,k:.05,c:2}).cones('ll',[.100,.50,.015],[.102,.17,-.008],.064,.052,{...f,k:.03,c:2}).cones('ll',[.102,.235,-.006],[.102,.12,-.010],.062,.056,{...f,k:.012,c:3}).cones('lf',[.102,.075,-.020],[.106,.048,.110],.056,.044,{...f,k:.03,c:3}).eggs('lf',[.104,.020,.045],[.052,.020,.125],{...f,k:.010,c:6});
  // jacket: body, skirt, hood gathered round the neck
  c.egg('hips',[0,.965,0],[.148,.13,.108],{...f,k:.07}).egg('hips',[0,.850,.004],[.166,.085,.128],{...f,k:.08}).egg('spine',[0,1.12,.0],[.148,.16,.108],{...f,k:.06}).egg('chest',[0,1.30,-.004],[.172,.155,.118],{...f,k:.06}).cones('chest',[.075,1.415,-.008],[.160,1.395,-.005],.066,.062,{...f,k:.05});
  c.egg('chest',[0,1.455,-.045],[.112,.062,.098],{...f,k:.03,c:1}).egg('chest',[0,1.440,-.115],[.092,.082,.045],{...f,k:.04,c:1});
  c.cones('au',[.172,1.392,-.004],[.238,1.135,-.020],.066,.050,{...f,k:.045}).cones('al',[.238,1.135,-.020],[.256,.930,.035],.050,.041,{...f,k:.02}).cones('al',[.254,.945,.030],[.257,.920,.038],.045,.045,{...f,k:.008,c:1}).eggs('ah',[.258,.868,.050],[.027,.046,.034],{...f,k:.02,c:4}).cones('ah',[.250,.885,.070],[.238,.852,.088],.012,.010,{...f,k:.012,c:4});
  // head, hat and scarf
  c.cone('neck',[0,1.42,-.005],[0,1.52,.008],.052,.050,{...f,k:.03,c:4}).egg('head',[0,1.605,.015],[.078,.098,.092],{...f,k:.03,c:4}).egg('head',[0,1.555,.050],[.050,.042,.048],{...f,k:.03,c:4}).egg('head',[0,1.592,.106],[.0115,.020,.016],{...f,k:.014,c:4}).twin('head',[.079,1.595,.012],[.012,.022,.016],{...f,k:.010,c:4}).egg('head',[0,1.590,-.030],[.084,.092,.078],{...f,k:.018,c:6});
  c.egg('head',[0,1.655,.002],[.094,.064,.100],{...f,k:.014,c:5}).cone('head',[0,1.632,-.004],[0,1.634,.010],.0965,.0965,{...f,k:.010,c:5,cs:.004}).egg('head',[0,1.726,-.012],[.022,.022,.022],{...f,k:.014,c:7}).twin('head',[.030,1.6115,.098],[.0095,.0095,.006],{cut:1,k:.010});
  const paint=i=>{const m=n3(i.x*42,i.y*42,i.z*42),n=n3(i.x*11,i.y*11,i.z*11);let k=.92+.14*n+.07*m;const zip=smooth(.010,.004,Math.abs(i.x))*(i.z>.05&&i.y>.86&&i.y<1.44?1:0);i.c=i.c.map(v=>v*k*(1-zip*.6));i.fur=0;if(i.y>.805&&i.y<.835&&Math.hypot(i.x,i.z)<.2&&Math.abs(i.x)<.17)i.c=i.c.map(v=>v*.62)};
  const key=JSON.stringify(look),g=col[key]??=skin(c,.0125,paint);return{c,g}}
let mat=null;
class Ranger{
  constructor(look={skin:1,coat:0}){this.g=new THREE.Group();this.hold=new THREE.Group();this.g.add(this.hold);this.v=0;this.ph=0;this.t=0;this.lean=0;this.dress(look)}
  dress(look){
    this.hold.clear();this.look=look;const{c,g}=build(look),B=this.B={},bones=c.bones.map(b=>{const n=new THREE.Bone();n.name=b.n;return n});c.bones.forEach((b,i)=>{const q=b.parent<0?[0,0,0]:c.bones[b.parent].p;bones[i].position.set(b.p[0]-q[0],b.p[1]-q[1],b.p[2]-q[2]);bones[i].userData.rest=bones[i].position.clone();if(b.parent>=0)bones[b.parent].add(bones[i]);B[b.n]=bones[i]});this.bones=bones;this.hold.add(bones[0]);
    mat??=skinMat({rough:.80,bump:.75,grain:85});const m=new THREE.SkinnedMesh(g,mat);m.bind(new THREE.Skeleton(bones,c.bones.map(b=>new THREE.Matrix4().makeTranslation(-b.p[0],-b.p[1],-b.p[2]))),new THREE.Matrix4());m.boundingSphere=new THREE.Sphere(new V3(0,.9,0),1.5);m.castShadow=m.receiveShadow=true;this.hold.add(m);
    // pack, bedroll, straps
    const put=(b,o,x,y,z)=>{const p=c.bones.find(q=>q.n===b).p;o.position.set(x-p[0],y-p[1],z-p[2]);B[b].add(o)},cm=this.cm??=skinMat({rough:.9,bump:1.1,grain:70,gl:'pack'}),soft=(cl,cell,co)=>{const k=new Clay();k.pal=[lin(co)];k.bone('root',null,0,0,0);cl(k);const o=new THREE.Mesh(skin(k,cell,i=>{const n=n3(i.x*30,i.y*30,i.z*30);i.c=i.c.map(v=>v*(.9+.2*n));i.fur=0}),cm);for(const a of['skinIndex','skinWeight'])o.geometry.deleteAttribute(a);return o};
    put('chest',soft(k=>k.egg('root',[0,0,0],[.150,.200,.085],{k:.05}).egg('root',[0,-.06,-.02],[.158,.140,.080],{k:.06}).egg('root',[0,-.075,-.085],[.100,.085,.040],{k:.025}).egg('root',[.150,-.080,.0],[.034,.085,.050],{k:.025}).egg('root',[-.150,-.080,.0],[.034,.085,.050],{k:.025}).egg('root',[0,.165,.0],[.140,.050,.090],{k:.03}),.0125,0x6a5a3a),0,1.215,-.195);
    put('chest',soft(k=>k.cone('root',[-.165,0,0],[.165,0,0],.058,.058,{k:.02}),.012,0x39525a),0,1.445,-.215);const st=new THREE.MeshStandardMaterial({color:0x3b2a1a,roughness:.8}),sm=this.sm??=LW.patch(st,{key:'strap'});
    for(const s of[-1,1]){const t=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[s*.085,1.10,-.125],[s*.120,1.31,-.115],[s*.098,1.452,-.045],[s*.092,1.405,.095],[s*.105,1.24,.122],[s*.125,1.06,.06],[s*.115,1.03,-.10]].map(p=>new V3(...p))),26,.0115,6),o=new THREE.Mesh(t,sm);o.castShadow=true;put('chest',o,0,0,0)}
    this.hook=new THREE.Group();put('ahR',this.hook,-.262,.845,.060);this.lamp=lantern('brass');this.lamp.scale.setScalar(1.25);this.lamp.position.y=-.265;this.hook.add(this.lamp);
    }
  /* v is speed over the ground in metres a second. */
  update(dt){
    this.t+=dt;const{B,t}=this,v=this.v,run=smooth(3.2,6.2,v),w=clamp(v/1.6),st=lerp(1.45,3.1,run);this.ph+=TAU*v/st*dt;const p=this.ph,s=Math.sin(p),c=Math.cos(p);for(const b of this.bones){b.rotation.set(0,0,0);b.position.copy(b.userData.rest)}
    const A=lerp(.52,.88,run)*w,br=Math.sin(t*1.6)*.5+.5;
    for(const[q,o]of[['L',0],['R',Math.PI]]){const S=Math.sin(p+o),C=Math.cos(p+o),lift=Math.max(0,C);B['lu'+q].rotation.x=-A*S-.10*run*w;B['ll'+q].rotation.x=w*(lift*lerp(.95,1.75,run)+.10+.12*run);B['lf'+q].rotation.x=w*(-.30*S-.18*lift+.10);B['lu'+q].rotation.z=(q==='L'?1:-1)*.015;
      const e=q==='L'?1:-1,arm=q==='R'?.38:1;B['au'+q].rotation.x=A*S*.85*arm-.05;B['au'+q].rotation.z=e*(.07+.05*run);B['al'+q].rotation.x=-(.16+w*lerp(.22,1.25,run)*(q==='R'?.45:1))-Math.max(0,-S)*A*.3*arm}
    B.root.position.y+=-.012*w+Math.abs(c)*lerp(.030,.062,run)*w-.022*run;B.hips.rotation.y=s*.10*w;B.hips.rotation.z=c*.022*w;B.spine.rotation.y=-s*.09*w;B.chest.rotation.y=-s*.10*w;B.spine.rotation.x=.05*w+.17*run;B.chest.rotation.x=.03+.05*run+br*.012*(1-w);B.chest.scale.setScalar(1+.010*br);// ringside manners: point, cheer or slump
    if(this.pose){this.poseT=(this.poseT||0)+dt;const u=clamp(this.poseT/(this.poseD||1)),k=Math.min(1,u*6)*Math.min(1,(1-u)*5);if(this.pose==='point'){const e=this.arm||'L';B['au'+e].rotation.x=lerp(B['au'+e].rotation.x,-1.45,k);B['al'+e].rotation.x=lerp(B['al'+e].rotation.x,-.12,k);B.chest.rotation.y+=(e==='L'?-1:1)*.22*k;B.spine.rotation.x+=.10*k}else if(this.pose==='cheer'){for(const e of['L','R']){B['au'+e].rotation.x=lerp(B['au'+e].rotation.x,-2.75+Math.sin(t*13)*.16,k);B['al'+e].rotation.x=lerp(B['al'+e].rotation.x,-.35,k)}B.root.position.y+=Math.abs(Math.sin(t*8))*.09*k}else if(this.pose==='slump'){B.spine.rotation.x+=.30*k;B.chest.rotation.x+=.22*k;this.nod=.42*k}if(u>=1)this.pose=null}
    B.head.rotation.x=-.05*w-.16*run+Math.sin(t*.5)*.02+(this.nod||0);if(!this.pose)this.nod=0;B.head.rotation.y=(this.lookY||0)*.8+Math.sin(t*.31)*.06*(1-w);B.neck.rotation.y=(this.lookY||0)*.3;
    this.hold.rotation.z=damp(this.hold.rotation.z,-(this.turn||0)*.045*w,6,dt);
    // the lantern hangs straight down and swings as you walk
    this.sw=damp(this.sw||0,Math.sin(p+.8)*.22*w,8,dt);this.hook.rotation.x=-(B.auR.rotation.x+B.alR.rotation.x+B.spine.rotation.x+B.chest.rotation.x)+this.sw;const n=LW.U.uNight.value,f=.86+.14*Math.sin(t*11)*Math.sin(t*7.3);this.lamp.userData.flame.material.emissiveIntensity=(1.2+smooth(.12,-.05,LW.sunEl)*lerp(8,.6,n))*f;this.flick=f}
  lampPos(o){return this.lamp.getWorldPosition(o)}}
return{Ranger,lantern,MAKES,SKINS,COATS}})();
