/* Plays computer against computer to check that the rules never break and that every creature is worth picking.
   Run with: node test.js [battles]   It uses several processes, so it stays quick. */
const E=require('./js/engine.js'),{fork}=require('child_process'),os=require('os'),ids=Object.keys(E.MONS);
const rand=(n,from=ids)=>{const a=[...from],o=[];while(o.length<n)o.push(a.splice(Math.random()*a.length|0,1)[0]);return o};
function battle(teams,mods,skill,tap=i=>E.reflex(skill[i]),seen=()=>{}){
  const b=E.make(teams,mods);let n=0;
  while(b.win<0){if(++n>200)throw new Error('endless battle '+teams);
    for(const i of [0,1])if(b.s[i].need)E.send(b,i,E.bestIn(b,i));
    E.begin(b);const i=b.cur,a=E.choose(b,skill[i]);seen(b,i,a);
    E.perform(b,a,{strike:tap(i,'strike'),block:tap(1-i,'block')});
    for(const s of b.s){if(s.sp<0||s.sp>E.MAX)throw new Error('spark '+s.sp);for(const m of s.mons)if(!(m.hp>=0&&m.hp<=m.max)||!(m.sh>=0))throw new Error('health '+JSON.stringify(m))}}
  return{win:b.win,n}}
module.exports={battle,rand,ids,E};
if(require.main===module&&process.argv[2]==='worker'){const N=+process.argv[3],r={n:0,turns:0,long:0,first:0,W:{},G:{},use:{}};
  for(let k=0;k<N;k++){const t=[rand(3),rand(3)],q=battle(t,[{},{}],[.65,.65],undefined,(b,i,a)=>{const id=E.now(b.s[i]).id,m=a.t==='move'?E.MONS[id].mv[a.i]:a.t;(r.use[id]??={})[m]=(r.use[id][m]||0)+1});r.n++;r.turns+=q.n;r.long=Math.max(r.long,q.n);r.first+=q.win===0;t.forEach((l,s)=>l.forEach(i=>{r.G[i]=(r.G[i]||0)+1;r.W[i]=(r.W[i]||0)+(q.win===s)}))}
  process.send(r)}
else if(require.main===module){const N=+process.argv[2]||4000,P=Math.max(2,os.cpus().length-2),all={n:0,turns:0,long:0,first:0,W:{},G:{},use:{}};let left=P;
  for(let p=0;p<P;p++)fork(__filename,['worker',Math.ceil(N/P)]).on('message',r=>{for(const k of['n','turns','first'])all[k]+=r[k];all.long=Math.max(all.long,r.long);for(const k of['W','G'])for(const i in r[k])all[k][i]=(all[k][i]||0)+r[k][i];for(const i in r.use)for(const m in r.use[i])(all.use[i]??={})[m]=(all.use[i][m]||0)+r.use[i][m]}).on('exit',c=>{if(c)process.exitCode=1;if(--left)return;
    console.log(`${all.n} battles, ${(all.turns/all.n).toFixed(1)} turns each (longest ${all.long}), left side wins ${(all.first/all.n*100).toFixed(1)}%`);
    for(const i of ids.filter(i=>all.G[i]).sort((a,b)=>all.W[b]/all.G[b]-all.W[a]/all.G[a])){const u=all.use[i],s=Object.values(u).reduce((a,b)=>a+b);console.log(i.padEnd(11),E.MONS[i].k.padEnd(6),(all.W[i]/all.G[i]*100).toFixed(1)+'%',' ',Object.entries(u).sort((a,b)=>b[1]-a[1]).map(([m,c])=>m+' '+Math.round(c/s*100)).join(', '))}})}
