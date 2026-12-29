// Node.js, symulacja offline. C = klasyczny, H = Chaos. Nie stosować rng do tasowania na serwerze.
// N -> [zamiany rur, agenci Chaos, koszt bazowy Chaos, limit tur Chaos]
const config={3:[2,1,6.125,24],4:[0,1,7,24],5:[3,1,7.625,24],6:[2,2,6.375,24],7:[4,2,5.25,28],8:[3,2,5.625,32],9:[2,3,3.75,36],10:[4,3,4.25,40]}
function simulate(mode,N,alt=false){
const [replace,A,baseNoise,LIMIT]=config[N],lev=mode==='C'?replace:baseNoise
const H=N<=5?6:N<=7?5:4,C=[,,,1,1,2,2,3,3,3,4][N]
const count=mode==='C'?2000:10000,offset=alt?730000:450000
const objects=()=>Array.from({length:N},()=>({})),subjects=Array.from({length:N},(_,i)=>'P'+i)
function roles(r,k,extra){let a=Array.from({length:N+Number(extra)},(_,i)=>i),out=new Set();while(k--){let j=a.splice(Math.floor(r()*a.length),1)[0];if(j<N)out.add(j)}return out}
let classic=true,slot=0,aim=null
const kinds={17:'Zaślepka',21:'Zapora',19:'Ślepy łuk',5:'Prosta',3:'Kolanko',7:'Trójnik',15:'Krzyżak',bomb:'Petarda',break:'Awaria',fix:'Naprawa',nose:'Węch'}
// The farthest possible move is bounded by the number of cards.
const keyC=(x,y)=>(y+500)*1000+x+500, X=p=>p%1000-500,Y=p=>Math.floor(p/1000)-500
const fr=[0,2,4].map(y=>keyC(8,y)),letters='ABC',delta=[-1000,1,1000,-1],base=keyC(0,2)
const toolsC={1:'Klucz',2:'Latarka',4:'Kask'},gearC=[1,2,4]
const caches=[keyC(3,1),keyC(5,3)]
function equipment(mask){return gearC.filter(v=>mask&v).map(v=>toolsC[v]).join(' + ')}
Object.assign(kinds,{10:'Pozioma',6:'Kolanko',11:'Trójnik',18:'Zaślepka',26:'Zapora',22:'Ślepy łuk'})
for(let v of gearC)kinds['b'+v]='Awaria • '+equipment(v)
for(let v of [1,2,4,3,5,6])kinds['f'+v]='Naprawa • '+equipment(v)
let firstC=0
function initC(s,round=1,starter=firstC,points=Array(N).fill(0)){
let r=rng(s),ai=roles(r,C,true),gold=Math.floor(r()*3)
let deck=[...Array(6).fill(10),...Array(5).fill(5),...Array(4).fill(3),...Array(4).fill(6),...Array(5).fill(7),...Array(3).fill(11),...Array(3).fill(15),17,18,19,21,22,26,18,3,18,26,
'b1','b1','b1','b2','b2','b2','b4','b4','b4','f1','f2','f4','f3','f5','f6','f1','f2','f4','bomb','bomb','bomb','bomb','nose','nose','nose','nose','nose']
for(let index of [38,36,39,37].slice(0,+lev))deck[index]=15;let full=deck.length
for(let j=deck.length-1;j;j--){let k=Math.floor(r()*(j+1));[deck[k],deck[j]]=[deck[j],deck[k]]}
let hands=Array.from({length:N},()=>deck.splice(0,H))
return {r,ai,round,starter,points:points.slice(),owners:{},gold,hands,deck,board:{[base]:15},total:full,broken:Array(N).fill(0),info:objects(),open:[],t:0,turn:starter,history:[],done:false,win:false}
}
function near(p,i){return p+delta[i]}
function reach(board){
let set=new Set([base])
for(let p of set)for(let i=0;i<4;i++){let q=near(p,i);if(!(board[q]&16)&&(board[p]&(1<<i))&&(board[q]&(1<<((i+2)%4))))set.add(q)}
return set
}
function fits(b,q,m){
for(let j=0;j<4;j++){let v=b[near(q,j)];if(v&&!!(m&(1<<j))!==!!(v&(1<<((j+2)%4))))return false}return true
}
function ways(z,k){
let i=z.turn,id=z.hands[i][k],a=[],add=(p,m=0)=>a.push({k,p,m})
if(typeof id==='number'&&!z.broken[i]){
let active=reach(z.board),seen=new Set()
for(let p of active)for(let j=0;j<4;j++){
let q=near(p,j)
if(fr.includes(q)||z.board[q]||!(z.board[p]&(1<<j)))continue
let m=id
for(let u=0;u<2;u++){
if(m&(1<<((j+2)%4))&&!seen.has(q*32+m)&&fits(z.board,q,m)){add(q,m);seen.add(q*32+m)}
m=(m&16)|((m<<2)&15)|((m&15)>>2)
}
}
}
if(id==='nose')fr.forEach((v,n)=>{if(!z.open.includes(n))add(n)})
if(/^b[124]$/.test(id))z.broken.forEach((b,j)=>{if(!(b&+id[1]))add(j)})
if(/^f/.test(id))z.broken.forEach((b,j)=>{for(let v of gearC)if(b&v&+id[1])a.push({k,p:j,m:0,v})})
if(id==='bomb')Object.keys(z.board).map(Number).filter(p=>p!==base&&!fr.includes(p)).forEach(p=>add(p))
return a
}
function actC(z,a){
let i=z.turn,h=z.hands[i],id=h[a.k]
if(z.done||!id||(a.p!==-1&&!ways(z,a.k).some(v=>v.p===a.p&&v.m===a.m&&v.v===a.v)))throw Error('Nielegalny ruch')
let msg=subjects[i]+' · ',p=a.p
if(p===-1)msg+='odrzuca kartę'
else if(a.m){z.board[p]=a.m;z.owners[p]=i;msg+=kinds[id]+' '+cell(p)}
else if(id==='nose'){z.info[i][p]=p===z.gold?'◆':'×';msg+='sprawdza lodówkę '+letters[p]}
else if(id==='bomb'){delete z.board[p];delete z.owners[p];msg+='wysadza '+cell(p)}
else if(a.v){z.broken[p]&=~a.v;msg+='Naprawa • '+toolsC[a.v]+' • '+subjects[p]}
else {z.broken[p]|=+id[1];msg+=kinds[id]+' • '+subjects[p]}
let more=!!a.m
while(more&&!z.win){
more=false
let linked=reach(z.board)
fr.forEach((q,n)=>{
if(z.win||z.open.includes(n)||!delta.some((offset,j)=>linked.has(q-offset)&&(z.board[q-offset]&(1<<j))))return
z.open.push(n)
if(n===z.gold){z.win=true;msg+=' • SER!';return}
let ports=0
for(let j=0;j<4;j++){let adj=z.board[near(q,j)];if(!adj||(adj&(1<<((j+2)%4))))ports|=1<<j}
z.board[q]=ports;more=true;msg+=' • '+letters[n]+' otwarta'
})
}
h.splice(a.k,1);if(!z.win&&z.deck.length)h.push(z.deck.pop())
z.history.unshift(msg);z.t++;z.done=z.win||!z.hands.some(h=>h.length)
if(z.done){
let linked=reach(z.board)
z.award=subjects.map((_,j)=>z.win?(z.ai.has(j)?0:3+(j===i?1:0)+caches.filter(p=>linked.has(p)&&z.owners[p]===j).length):(z.ai.has(j)?[0,5,4,3,3][z.ai.size]:0))
z.points=z.points.map((p,j)=>p+z.award[j])
}
if(!z.done)do{z.turn=(z.turn+1)%N}while(!z.hands[z.turn].length)
}
function cell(p){return (X(p)+1)+'·'+(Y(p)+1)}
function botC(z){
let i=z.turn,h=z.hands[i],bad=z.ai.has(i),info=z.info[i],r=z.r
let goals=fr.filter((f,n)=>!z.open.includes(n)&&info[n]!=='×')
let known=fr.find((f,n)=>info[n]==='◆')
if(known)goals=bad?fr.filter(f=>f!==known&&!z.open.includes(fr.indexOf(f))):[known]
if(!goals.length)goals=fr.filter((f,n)=>!z.open.includes(n))
let best={k:0,p:-1},score=-100,connected=reach(z.board)
for(let k=0;k<h.length;k++){
let id=h[k],val=id&16?1:id==='bomb'&&!bad?0:typeof id==='number'?-3:-1
if(val>score){best={k,p:-1};score=val}
for(let a of ways(z,k)){
let v=-10,p=a.p
if(a.m){
let exits=[]
for(let j=0;j<4;j++)if(a.m&(1<<j)){
let q=near(p,j)
if(!z.board[q]&&(!fr.includes(q)||goals.includes(q)))exits.push(q)
}
let dist=Math.min(12,...exits.flatMap(q=>goals.map(f=>Math.abs(8-X(q))+Math.abs(Y(q)-Y(f)))))
v=bad?(dist===0?-12:dist+1):13-dist+(a.m===15?.6:0)
}
if(!bad&&caches.includes(p)&&a.m)v+=.65
if(a.m&16)v=bad?11+Math.min(8,X(p)):-9
if(id==='bomb'&&!bad&&(z.board[p]&16))v=9+Math.min(8,X(p))
if(a.v)v=bad?-2:p===i?15:8
if(/^b[124]$/.test(id))v=bad&&p!==i?11:-5
if(id==='bomb'&&bad){let b={...z.board};delete b[p];v=12+2*(connected.size-reach(b).size)}
if(id==='nose')v=known||info[p]?-6:5
v+=r()*(alt?4:3)
if(v>score){score=v;best=a}
}
}
return best
}
const D=N<7?7:N<9?9:11
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function game(seed,level){
let r=rng(seed),ai=roles(r,A,false)
return {r,ai,intel:[],watched:new Set(),alarm:new Set(),gold:r()<.5?1:-1,t:0,cat:10,level,x:0,side:0,dest:1,built:{1:3,'-1':3},used:objects(),got:false,wrong:0,done:false,flow:1,history:[]}
}
function plan(g,id,d){
let x=g.x,s=g.side,b=g.built[d],got=g.got,w=g.wrong,track=[],flow=g.flow;
if(id==='build')b=Math.min(D,b+2)
if(id==='valve')flow=-flow
let n=id==='wait'||id==='noise'?0:id==='rush'?3:id==='drive'?2:1;
let forward=!got&&(!s||s===d)
if(id==='drive'||id==='rush')n+=((forward?1:-1)===flow?0:-1)
for(let i=0;i<n;i++){
if(got||(x>2&&s!==d)){x--;if(x<=2)s=0}
else {if(x>=b)break;x++;if(x>2)s=d}
track.push([x,s])
if(x===D){if(s===g.gold)got=true;else w=s;break}
if(x===0)break
}
return {x,s,b,got,w,track,flow}
}
function cost(g,id){return (g.got?1:0)+Math.floor(g.level)+(Math.floor((g.t+1)*(g.level%1))-Math.floor(g.t*(g.level%1)))+({rush:5,calm:-14,noise:10,sniff:1}[id]||0)}
function available(g,i){return ['build','drive','rush','valve','sniff','calm','noise','wait'].filter(id=>!g.used[i][id]&&!(id==='sniff'&&(g.got||g.wrong))&&!(id==='build'&&g.got))}
function act(g,id,d){
let i=g.t%N;if(g.done||!available(g,i).includes(id)||![1,-1].includes(d))throw Error('invalid '+id)
if(g.wrong)d=-g.wrong
if(g.got)d=g.dest
let p=plan(g,id,d),delta=cost(g,id)
if(['rush','calm','noise','sniff'].includes(id))g.used[i][id]=1
if(id==='sniff')g.intel[i]=g.gold
let result=p.got&&!g.got?'cheese':p.w&&!g.wrong?'sock':''
g.built[d]=p.b;g.dest=p.w?-p.w:d;g.x=p.x;g.side=p.s;g.got=p.got;g.wrong=p.w;g.flow=p.flow
if(id==="noise")g.alarm.add(i);g.cat=Math.min(100,Math.max(0,g.cat+delta))
g.t++
if(g.x===0&&g.got){g.done=true;g.win=true}
else if(g.cat>=100||g.t>=LIMIT){g.done=true;g.win=false}
let event={id,i,d,delta,result,track:p.track}
g.history.unshift(event);return event
}
function bot(g){
let i=g.t%N,r=g.r,d=g.dest,u=g.used[i],bad=g.ai.has(i)
if(g.watched.delete(i)){return [!g.got&&g.built[d]<D?'build':'drive',d]}
if(!bad&&!u.mark){let j=[...g.alarm].find(j=>j!==i&&!g.watched.has(j));if(j!=null&&r()<.55){u.mark=1;g.watched.add(j);g.alarm.delete(j)}}
if(bad){
if(!g.got&&!g.wrong&&r()<.45)d=-d
if(!u.noise&&(g.cat>=78||r()<(alt?.25:.18)))return ['noise',d]
if(!g.got&&!g.wrong&&g.built[-d]<D&&r()<.55)return ['build',-d]
return [r()<.64?'valve':'drive',d]
}
if(!g.got&&!g.wrong&&(g.intel[i]||r()<(alt?.22:.15))){
if(!g.intel[i])return ['sniff',d];d=g.intel[i]
}
if(!u.calm&&g.cat>=47&&r()<(alt?.77:.67))return ['calm',d]
if(!g.got&&g.built[d]<D&&(g.x>=g.built[d]-2||g.x<2))return ['build',d]
if(g.got&&g.flow===1&&g.x>=3&&r()<.54)return ['valve',d]
if(!u.rush&&plan(g,'rush',d).track.length>=3&&r()<.55)return ['rush',d]
return ['drive',d]
}
let results={}
for(let j=0;j<+count;j++){
 let seed=Math.imul(j+Number(offset)+1,2654435761)>>>0
 let z=mode==='C'?initC(seed):game(seed,lev)
 while(!z.done){
 if(mode==='C')actC(z,botC(z))
 else act(z,...bot(z))
 }
 if(!z.done||z.t>(mode==="C"?67:LIMIT))throw Error("Limit");let x=results[z.ai.size]??=[0,0,0];x[0]++;x[1]+=+z.win;x[2]+=z.t
}

let [runs,wins,turns]=Object.values(results).reduce((a,b)=>a.map((v,i)=>v+b[i]),[0,0,0])
return {mode,N,alt,runs,wins,crewPct:+(100*wins/runs).toFixed(2),avgTurns:+(turns/runs).toFixed(2),byAgents:results}
}
if(require.main===module){
 const mode=process.argv[2]||'all', n=Number(process.argv[3]||0)
 if(!['C','H','all'].includes(mode)||!Number.isInteger(n)||n<0||n>10||(n&&n<3))throw Error('node Balans.cjs [C|H|all] [3..10] [alt]')
 for(const m of (mode==='all'?['C','H']:[mode]))for(const i of n?[n]:Object.keys(config).map(Number))console.log(JSON.stringify(simulate(m,i,process.argv[4]==='alt')))
}
module.exports={config,simulate}
