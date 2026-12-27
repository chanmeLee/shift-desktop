const fs=require('fs'),assert=require('assert')
const memory={},localStorage={getItem:k=>memory[k],setItem:(k,v)=>memory[k]=v}
const document={querySelector:s=>({}),addEventListener(){},hidden:false},setInterval=()=>{}
eval(['engine.js','desktop.js','freight.js','office.js','sites.js','forms.js','hands.js','apps.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n').replace(/intro\(\)\s*$/,'')+'\n'+`
refresh=clock=toast=notify=endDay=()=>{}
function render(){assert(apps.calendar&&apps.sheet&&apps.web&&apps.erp);for(let k of Object.keys(apps)){let html=apps[k]();assert(html.length>0);for(let m of html.matchAll(/on(?:click|input|change|keydown)="([^"]*)"/g))new Function(m[1].replaceAll('&quot;','"'))}}
function fill(j,step){for(let [k,l,v] of rules(j,step))j.entry[k]=String(v)}
function truck(j){
 let [from,to]=stops(j),e=j.entry
 Object.assign(e,{from,to,vendor:'세림운송',vehicle:'1톤 탑차',units:'1',slot:slots(j)[0]})
 if(!j.a){dispatchRoad(j.ref);assert(!j.road)}
 e.vehicle=j.container?'20GP 트레일러':j.a?'1톤 탑차':'2.5톤 윙바디'
 let prev=j.cost;dispatchRoad(j.ref);assert(j.road);assert.equal(j.cost,prev+j.road.amount);dispatchRoad(j.ref);assert.equal(j.cost,prev+j.road.amount)
}
for(let mode of ['SE','AE','SI','AI','SEF','SIF']){
selected={};start(mode.slice(0,2),'테스트');if(mode.endsWith('F'))addJob();let j=S.jobs[0];selected.web=selected.erp=j.ref
function check(p){assert.equal(j.phase,p);selected.mid=S.mail[0].id;selected.compose=true;render()}
function wait(){tick(S.events.find(x=>x.ref==j.ref).t-now())}
check('new');send(j,0);assert(j.wait);S=load();j=S.jobs[0];wait();Object.assign(j.entry,{qty:j.qty,kg:j.kg,cbm:j.cbm,customer:customer(j)});reg();assert(!j.registered);fill(j,'cargo');reg();assert(j.registered)
if(!j.imp){check('rate');quote();assert.equal(j.phase,'rate');j.lines.forEach(([k,v],i)=>j.entry['sell'+i]=String(v));j.entry.terms='Prepaid';j.entry.sell3='60000';j.entry.sell4='0';selected.guide=true;assert(pricePage(j).includes('운임 매뉴얼'));quote();assert.equal(j.sale,j.cost+20000);check('quote');send(j,0);wait();check('quote');send(j,0,j.out);wait();check('approved');selected.site=0;render();assert(trips(j).filter(t=>!unavailable(j,t)).length>=2);book(5);assert(!j.trip);book(2);wait();check('docs')}
else check('inbound')
for(let t=0;t<9;t++){selected.tab=t;render()}
if(!j.imp){truck(j);assert(j.pickup);Object.assign(j.entry,{received:j.qty,vgm:j.kg+2200,sealCheck:j.seal,cw:j.weight});verifyGate();assert(j.gate)}
j.entry.master='BAD';linkMaster();assert(!j.masterLink);j.entry.master=j.master;linkMaster();assert.equal(j.masterLink,j.master);selected.tab=2;render()
if(j.imp){documentJob();assert.equal(j.phase,'inbound');j.entry.house=j.house}
documentJob();assert(!j.houseLink);fill(j,'house');j.entry.remark='<test>';documentJob();assert(formHTML(j.out).includes('&lt;test&gt;'));assert.equal(j.houseLink,j.house);if(j.imp){check('notice');send(j,0,j.out);wait()}
check('edi');j.entry.dir=j.imp?'IN':'OUT';edi(false);assert(!j.ready);fill(j,'manifest');edi(false);edi(true);check('transit')
while(j.phase=='transit'&&S.day<10){tick(540-S.min);nextDay();tick(0)}
if(j.imp){check('release');releaseCargo();assert(!j.wait);recordCustoms();j.entry.received=j.qty;releaseCargo();wait();check('delivery');truck(j);wait();if(j.container){check("empty");returnBox()}}else{check('pre');send(j,1,j.out);wait()}
check('bill');bill();assert.equal(j.phase,'bill');fill(j,'billing');bill();check('invoice');send(j,0,j.out);wait();check('done');for(let i=0;i<6;i++){selected.site=i;render()}for(let f of S.files)assert(formHTML(f).includes(j.ref));assert.equal(j.ediLog.length,3);console.log(mode,S.day,S.mail.length)
}
selected={};start('AE','old');{
let first=cur('erp');delete first.kind;delete first.po;delete S.planned;delete S.teamDay;S.events=[];first.registered=true;save();S=load();migrate();migrate()
assert.equal(cur('erp').customer,'C001');assert.equal(S.events.filter(e=>e.office=='order').length,1)
advance();assert.equal(S.min,6);assert(requests(3).includes('회의'));advance();assert.equal(S.min,75);assert.equal(S.jobs.length,2);assert.equal(cur('erp').ref,first.ref)
let second=S.jobs[0];selected.web=second.ref;second.phase='approved';book(0);assert(!second.trip);book(1);assert(second.wait)
tick(90);assert(S.chat.some(x=>x.prompt=='lunch'));let i=S.chat.findIndex(x=>x.prompt=='lunch');answerOffice(i,0,'네');advance();assert.equal(S.chat.at(-1).who,1)
let f=file(second,'Booking','sample'),dep=f.meta.trip.dep;second.trip.dep++;assert.equal(f.meta.trip.dep,dep)
console.log('save migration, desk events, capacity, document snapshot OK')
}
start('SE','test');let j=S.jobs[0];j.phase='transit';j.trip={dep:22,arr:25};Math.random=()=>0;S.day=20;tick(1);assert.equal(j.phase,'transit');S.day++;tick(1);assert.equal(j.phase,'delay');console.log('day 21 OK')
for(let mode of ['SE','AE']){
 selected={};start(mode,'schedules')
 for(let i=0;i<4;i++){
  if(i)addJob()
  let x=S.jobs[0];selected.web=x.ref;x.phase='approved'
  for(let fast of [false,true]){
   x.deadline=S.day+(x.a?2:6)+(fast?0:1)
   assert.equal(trips(x).length,6)
   let available=trips(x).filter(s=>!unavailable(x,s))
   assert(available.length>=2)
   assert(available.some(s=>s.delta!=available[0].delta))
  }
 }
 tick(501)
 for(let m of S.chat.filter(m=>m.options)){
  assert(requests(m.who).length);answerOffice(S.chat.indexOf(m),0,m.options[0][0])
 }
 tick(5);assert(S.priority);render()
}
console.log('office interactions and multiple valid routes OK')
`)
