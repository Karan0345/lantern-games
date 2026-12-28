'use strict';
/* What the player has done: experience, satchel, creatures, tasks. Saved in this browser. */
LW.Game=(()=>{
const KEY='lantern-wilds-1',SP=LW.Species;
const fresh=()=>({v:1,xp:0,dust:200,bag:{tin:20,brass:0,moon:0,honey:4,clover:2},got:[],dex:{},walked:0,buddy:null,look:{skin:1,coat:0},pos:null,hour:16.4,clock:'flow',quality:'auto',sound:1,music:1,bells:{},rings:{},notes:[],done:0,tut:0,uid:1,started:Date.now()});
let S=fresh();
const ok=d=>d&&d.v===1&&Array.isArray(d.got)&&d.bag&&d.got.every(g=>SP[g.id]);
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(ok(d))return Object.assign(fresh(),d)}catch{}return null}
let dirty=0;const save=()=>{dirty=1};setInterval(()=>{if(dirty){dirty=0;try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}}},900);
const need=l=>Math.round(260*Math.pow(l,1.55)/10)*10;
const level=()=>{let l=1,x=S.xp;while(l<40&&x>=need(l)){x-=need(l);l++}return{l,x,n:need(l)}};
function gain(xp,dust=0){const a=level().l;S.xp+=Math.round(xp);S.dust+=Math.round(dust);const b=level().l;if(b>a){const g={tin:10+b,honey:2};if(b>=4)g.brass=4+b/2|0;if(b>=9)g.moon=2+b/4|0;for(const k in g)S.bag[k]+=g[k];LW.UI?.levelUp(b,g)}save();LW.UI?.hud()}
/* Strength is what a creature can do in the ring. */
const BASE=[0,150,215,290,380,620];
const strength=(id,r=Math.random())=>Math.round(BASE[SP[id].rare]*(.42+.58*Math.pow(r,1.25))*(1+(level().l-1)*.075));
const cap=()=>Math.round(520+level().l*95);
function add(id,o){const g={id,uid:S.uid++,s:o.s,w:o.w,h:o.h,alt:o.alt?1:0,t:Date.now(),at:o.at||'',up:0};S.got.push(g);const d=S.dex[id]??={seen:0,got:0,big:0};d.got++;d.big=Math.max(d.big,g.w);if(o.alt)d.alt=1;if(!S.buddy)S.buddy=g.uid;save();return g}
const seen=id=>{const d=S.dex[id]??={seen:0,got:0,big:0};d.seen++;save()};
const kinds=()=>Object.values(S.dex).filter(d=>d.got).length;
/* Water beats Ember, Ember beats Moss, Moss beats Stone, Stone beats Wind, Wind beats Water. Glow stands apart. */
const RING=['Water','Ember','Moss','Stone','Wind'],edge=(a,b)=>{const i=RING.indexOf(a),j=RING.indexOf(b);return i<0||j<0?1:(i+1)%5===j?1.5:(j+1)%5===i?.68:1};
const KC={Water:'#4f9fb8',Ember:'#e8662c',Moss:'#7fa648',Stone:'#a08fb0',Wind:'#8fa9dc',Glow:'#e8c25a'};
const price=g=>({dust:60+g.up*40+Math.round(g.s*.22)});
function raise(g){const p=price(g);if(S.dust<p.dust||g.s>=cap())return false;S.dust-=p.dust;g.up++;g.s=Math.min(cap(),Math.round(g.s*1.06+12));save();return true}
/* Field notes: three small things to do, replaced as you finish them. */
const NOTES=[{k:'any',n:4,t:'Befriend 4 creatures'},{k:'kind',a:'Moss',n:2,t:'Befriend 2 Moss creatures'},{k:'kind',a:'Water',n:2,t:'Befriend 2 Water creatures'},{k:'kind',a:'Stone',n:2,t:'Befriend 2 Stone creatures'},{k:'bright',n:3,t:'Land 3 throws while the glow is bright'},{k:'walk',n:600,t:'Walk 600 metres'},{k:'walk',n:1200,t:'Walk 1,200 metres'},{k:'bell',n:3,t:'Ring 3 trail bells'},{k:'honey',n:2,t:'Share honeycomb twice'},{k:'ring',n:1,t:'Win a stone ring'},{k:'night',n:2,t:'Befriend 2 creatures after dark'},{k:'wood',n:2,t:'Befriend 2 creatures in the forest'}];
function notes(){while(S.notes.length<3){const free=NOTES.filter(n=>!S.notes.some(m=>m.t===n.t)&&!(n.k==='ring'&&S.got.length<3));const first=S.done===0&&S.notes.length===0?NOTES[0]:S.done===0&&S.notes.length===1?NOTES[7]:pickOf(free);S.notes.push({...first,c:0})}return S.notes}
function mark(k,a,n=1){let hit=false;for(const q of notes())if(q.k===k&&(q.a===undefined||q.a===a)&&q.c<q.n){q.c=Math.min(q.n,q.c+n);if(q.c>=q.n)hit=q}save();if(hit)LW.UI?.toast('Field note finished: '+hit.t);return hit}
function claim(i){const q=S.notes[i];if(!q||q.c<q.n)return null;S.notes.splice(i,1);S.done++;const g=[['tin',6],['honey',2],['clover',2],['brass',3]][S.done%4];S.bag[g[0]]+=g[1];gain(250+S.done*20,120);notes();return g}
function use(d){S=d;notes();return S}
return{get S(){return S},fresh,load,save,use,ok,level,need,gain,strength,cap,add,seen,kinds,edge,RING,KC,price,raise,notes,mark,claim,KEY}})();
