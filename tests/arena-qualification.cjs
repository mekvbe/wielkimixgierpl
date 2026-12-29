const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const block=(a,b)=>html.slice(html.indexOf('  function '+a+'('),html.indexOf('  function '+b+'('));
const engine=block('arenaSchedule','fIntroEnd')+block('fStartDuel','fUndo')+block('fNextClue','judgeKey')+block('isWickEnding','wickEnding')+block('floorTick','fStartDuel');
let now=10000;
const ctx={Date:{now:()=>now},shuffle:a=>a.slice(),floorCatList:()=>Array.from({length:8},(_,id)=>({id:'c'+id,items:[['Q','A']]})),catById:id=>({id,name:id,items:[['Q','A']]}),changed(){},judgeOfflineAt:0,autoMode:()=>false};
vm.createContext(ctx);vm.runInContext(engine,ctx);
const plain=x=>JSON.parse(JSON.stringify(x));
function setup(fights,n=4){
 const players=Array.from({length:n},(_,i)=>({name:'Bot '+i,ri:i}));
 const f={roundId:'test',players,arena:{key:0,quota:3,fights:fights.map(([a,b,win])=>({a,b,win,seconds:win===0?1:29})),edges:[],seeds:[],pair:[],choices:[]}};
 ctx._S={floor:f,roster:players.map(()=>({bot:true}))};ctx.arenaQualify(f);return f;
}
function statuses(f){return Object.fromEntries(plain(ctx.arenaStandings(f)).map(([id,w,n,status])=>[id,status]))}
function submit(f,offsets){
 const s=f.arena, tie=s.tie,key='test.'+s.key;for(const id of tie.ids.slice()){
  if(offsets[id]!=null)ctx.arenaInput(f,id,key,tie.target+offsets[id]);
 }
}
let f=setup([[0,1,0],[0,2,0],[0,3,0],[1,2,1],[1,3,3],[2,3,2]]);
assert.deepEqual(statuses(f),{0:'Awans',1:'Dogrywka',2:'Dogrywka',3:'Dogrywka'});
const domains=new Set();
for(let round=1;round<=3;round++){
 domains.add(f.arena.tie.domain);const key='test.'+f.arena.key,target=f.arena.tie.target;
 ctx.arenaInput(f,1,key,target+2);ctx.arenaInput(f,1,key,target+11);
 assert.equal(f.arena.tie.answers[1],target+2);
 assert(!('target' in ctx.arenaView(f).tie));assert(!('answers' in ctx.arenaView(f).tie));
 submit(f,{2:-2,3:9});assert.equal(f.arena.tiePoints[1],round);assert.equal(f.arena.tiePoints[2],round);
}
assert.equal(domains.size,3);assert.deepEqual(plain(f.arena.tie.ids),[1,2]);
submit(f,{1:0,2:3});assert.deepEqual(plain(f.arena.final.ids),[0,1]);
assert.deepEqual(statuses(f),{0:'Awans',1:'Awans',2:'Poza finałem',3:'Poza finałem'});
// One place remains; direct encounter wins, independent of stored legacy seconds.
f=setup([[0,1,0],[0,2,0],[0,3,0],[1,2,1],[2,3,2]]);
assert.deepEqual(plain(f.arena.final.ids),[0,1]);
// Two clear finalists tied with each other go straight to draft.
f=setup([[0,2,0],[0,3,0],[1,2,1],[1,3,1]]);
assert.equal(f.phase,'draft');
// No direct encounter, second-place tie.
f=setup([[0,1,0],[0,2,0],[1,3,1],[2,3,2]]);
assert.deepEqual(plain(f.arena.tie.ids),[1,2]);
// Both places open. No answers earn zero; then a single player clinches a place.
f=setup([[0,1,0],[1,2,1],[2,0,2]]);
for(let n=0;n<2;n++){now=f.arena.until+1;ctx.floorTick(0)}
assert.deepEqual(plain(f.arena.tiePoints),{0:0,1:0,2:0});
submit(f,{0:0,1:1,2:-1});assert.deepEqual(plain(f.arena.seeds),[0]);assert.deepEqual(plain(f.arena.tie.ids),[1,2]);
submit(f,{1:1,2:0});assert.deepEqual(plain(f.arena.final.ids),[0,2]);
// Production bot path, no fabricated input callbacks, both seats contested.
for(let trial=0;trial<100;trial++){
 f=setup([[0,1,0],[1,2,1],[2,0,2]]);
 for(let ticks=0;ticks<150 && f.phase==='estimate';ticks++){now=f.arena.until-18000;ctx.floorTick(0)}
 assert.equal(f.phase,'draft');assert.equal(new Set(f.arena.final.ids).size,2);
 assert.equal(Object.values(statuses(f)).filter(x=>x==='Awans').length,2);
}
console.log('PASS: direct encounter, direct qualification, one/two vacancies, three domains, equal guesses, overtime, no answers, secret ballots, 100 live-engine bot qualifications.');
