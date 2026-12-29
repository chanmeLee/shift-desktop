const fs=require('fs'),assert=require('assert')
const memory={},localStorage={getItem:k=>memory[k],setItem:(k,v)=>memory[k]=v}
const document={querySelector:s=>({}),addEventListener(){},hidden:false},setInterval=()=>{}
eval(['engine.js','desktop.js','freight.js','office.js','sites.js','forms.js','hands.js','operations.js','apps.js','ui.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n').replace(/intro\(\)\s*$/,'')+'\n'+`
refresh=clock=toast=notify=endDay=()=>{}
function render(){assert(apps.calendar&&apps.sheet&&apps.web&&apps.erp);for(let k of Object.keys(apps)){let html=apps[k]();assert(html.length>0);for(let m of html.matchAll(/on(?:click|input|change|keydown)="([^"]*)"/g))new Function(m[1].replaceAll('&quot;','"'))}}
function until(t){while(t>=S.day*540){tick(540-S.min);nextDay();tick(0)}tick(t-now())}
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
function wait(){until(S.events.find(x=>x.ref==j.ref&&x.p).t)}
check('new');send(j,0);assert(j.wait);S=load();j=S.jobs[0];wait();Object.assign(j.entry,{qty:j.qty,kg:j.kg,cbm:j.cbm,customer:customer(j)});reg();assert(!j.registered);fill(j,'cargo');reg();assert(j.registered)
if(!j.imp){check('rate');quote();assert.equal(j.phase,'rate');j.lines.forEach(([k,v],i)=>j.entry['sell'+i]=String(v));j.entry.terms='Prepaid';j.entry.sell3='60000';j.entry.sell4=String(minimumRoad(j));selected.guide=true;assert(pricePage(j).includes('운임 매뉴얼'));quote();assert.equal(j.sale,j.cost+20000+minimumRoad(j));check('quote');send(j,0);wait();check('quote');send(j,0,j.out);wait();check('approved');selected.site=0;render();assert(trips(j).filter(t=>!unavailable(j,t)).length>=2);book(5);assert(!j.trip);book(2);wait();check('docs')}
else check('inbound')
for(let t=0;t<9;t++){selected.tab=t;render()}
if(!j.imp){truck(j);assert(j.pickup);Object.assign(j.entry,{received:j.qty,vgm:j.kg+2200,sealCheck:j.seal,cw:j.weight});verifyGate();assert(!j.gate);until(j.road.end);verifyGate();assert(j.gate)}
j.entry.master='BAD';linkMaster();assert(!j.masterLink);j.entry.master=j.master;linkMaster();assert.equal(j.masterLink,j.master);selected.tab=2;render()
if(j.imp){documentJob();assert.equal(j.phase,'inbound');j.entry.house=j.house}
documentJob();assert(!j.houseLink);fill(j,'house');j.entry.remark='<test>';documentJob();assert(formHTML(j.out).includes('&lt;test&gt;'));assert.equal(j.houseLink,j.house);if(j.imp){check('notice');send(j,0,j.out);wait()}
check('edi');j.entry.dir=j.imp?'IN':'OUT';edi(false);assert(!j.ready);fill(j,'manifest');edi(false);edi(true);check('transit')
while(j.phase=='transit'&&S.day<20){tick(540-S.min);nextDay();tick(0)}
if(j.imp){check('release');releaseCargo();assert(!j.wait);recordCustoms();j.entry.received=j.qty;releaseCargo();wait();check('delivery');truck(j);wait();if(j.container){check("empty");returnBox()}}else{check('pre');send(j,1,j.out);wait()}
check('bill');bill();assert.equal(j.phase,'bill');fill(j,'billing');bill();check('invoice');send(j,0,j.out);wait();check('done');assert.equal(j.receipt.profit,j.sale-j.cost);assert(j.receipt.fixes>=2);assert(receiptHTML(j).includes('거래 완료'));assert(S.completedQueue.includes(j.ref));for(let i=0;i<6;i++){selected.site=i;render()}for(let f of S.files)assert(formHTML(f).includes(j.ref));assert.equal(j.ediLog.length,3);console.log(mode,S.day,S.mail.length)
}
selected={};start('AE','old');{
let first=cur('erp');delete first.kind;delete first.po;delete S.planned;delete S.teamDay;S.events=[];first.registered=true;save();S=load();migrate();migrate()
assert.equal(cur('erp').customer,customer(first));assert.equal(S.events.filter(e=>e.office=='order').length,1)
advance();assert.equal(S.min,6);assert(requests(3).includes('회의'));advance();assert.equal(S.min,75);assert.equal(S.jobs.length,2);assert.equal(cur('erp').ref,first.ref)
let second=S.jobs[0];selected.web=second.ref;second.phase='approved';book(0);assert(!second.trip);book(2);assert(second.wait)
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
   x.deadline=S.day+1+transitDays(x)+(fast?0:1)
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
{
 selected={};start('SE','QA');let x=cur('erp');selected.web=x.ref
 x.phase='rate';x.registered=true;x.entry.terms='Prepaid'
 function offer(n){for(let i=0;i<5;i++)x.entry['sell'+i]='0';x.entry.sell3=String(n);quote()}
 function reply(i){send(x,i,x.out);until(S.events.find(a=>a.ref==x.ref&&a.p).t)}
 offer(1);assert.equal(x.phase,'rate');assert(!x.sale)
 offer(policy(x).limit+3000);reply(0);assert.equal(x.phase,'counter');reply(0);assert.equal(x.phase,'rate')
 offer(policy(x).target);reply(0);assert.equal(x.phase,'approved')
 let original=x.deadline
 until(original*540+1);assert.equal(dueDay(x),original);assert(trips(x).every(s=>unavailable(x,s)))
 reply(0);assert(x.deadline>original);book(2);until(now()+18)
 truck(x);let fee=x.cost;until(cutoff(x)+1);assert.equal(x.phase,'expired');assert(!x.trip)
 reply(0);book(2);until(now()+18);assert.equal(x.cost,fee);assert.equal(x.phase,'docs')
 assert(x.master.endsWith('R1'));assert(x.road.end<=now())
 let other={...x,ref:'other'},p={vendor:x.road.vendor,car:x.road.car,count:5,minutes:60}
 assert(roadConflict(other,p,x.road.start).includes('부족'))
 selected={};start('AE','QA');x=cur('erp');x.phase='rate';x.registered=true;x.entry.terms='Prepaid'
 for(let i=0;i<3;i++){offer(policy(x).limit+5000);reply(0);if(i<2)reply(0)}
 assert.equal(x.phase,'lost');assert(!active().includes(x))
 for(let i=1;i<70;i++)addJob()
 assert.equal(new Set(S.jobs.map(y=>y.client)).size,32)
 assert.equal(new Set(S.jobs.map(y=>y.route)).size,12)
 assert(S.jobs.every(y=>y.inv&&y.incoterm&&customer(y)!='C000'))
 let y=S.jobs.find(y=>y.profile=='납기 우선')
 y.sale=policy(y).limit;assert.equal(bargain(y,0),'nego');assert.equal(bargain(y,1),'approved')
 assert(S.mail.some(m=>m.extra?.body.includes('EA × USD')))
 let z=S.jobs[0];fill(z,'cargo');z.entry.value='1';assert(!validate(z,'cargo'))
 selected={};start('AI','QA');x=cur('erp');x.phase='delivery';reply(1);assert.equal(x.windowAgreed,'afternoon');assert(roadConflict(x,{minutes:45},50))
 console.log('pricing, counteroffers, lost bids, deadline, rebooking, truck conflicts, accounts, invoices and delivery windows OK')
}
{
 selected={};start('SE','사원');officeNews()
 let m=S.mail[0],j=S.jobs[0]
 m.star=true;assert(folderList(1).includes(m))
 selected.mid=m.id;S.drafts={[m.id]:draftFor(m,'전체 답장')};S.drafts[m.id].i=0;save();S=load()
 assert.equal(folderList(3).length,1);sendDraft();assert.equal(S.mail[0].cc,'수출입팀');assert(S.jobs[0].wait)
 selected.mid=m.id;S.drafts[m.id]=draftFor(m,'전달');S.drafts[m.id].i=0;sendDraft()
 assert(S.mail[0].extra);assert.equal(folderList(3).length,0)
 tick(165);vote(1);assert.equal(tally()[1],2);tick(15);assert(S.chat.at(-1).body.includes(menuItems()[1]))
 S.day=16;officeNews();officeNews();assert.equal(S.mail.filter(x=>x.ref==='HR').length,1)
 selected.mid=S.mail[0].id;assert(!inbox().includes('관련 업무 열기'));render()
 selected.erp=S.jobs[0].ref;selected.tab=0;erp();selected.tab=1;erp();assert(selected.work.length>=2)
 console.log('Draft restore, CC, forwarding, lunch, payroll, workspace tabs OK')
}
{
 for(let m of ['SE','AE','SI','AI']){
  selected={salesOpen:true};start(m,'테스트')
  for(let count=0;count<8;count++){
   let j=S.jobs[0];selected.erp=j.ref;selected.sheet=j.ref
   let before=JSON.stringify(j.entry),guide=salesGuide(j)
   assert(!guide.includes('NaN'));assert.equal(before,JSON.stringify(j.entry))
   if(!j.imp){
    j.phase='rate';j.registered=true
    assert(pricePage(j).includes('unitReview'));assert(apps.sheet().includes('사내 판매운임'))
    amounts(j).forEach((r,i)=>{let b=salesRule(j,r);assert(b.min>=b.p&&b.max>=b.min);j.entry['sell'+i]=b.min})
    assert(rates(j).sum>=policy(j).floor)
    assert(checkUnitPrices(j).includes('이탈이 없습니다'))
    j.entry.sell0=1;assert(checkUnitPrices(j).includes('낮음'))
   }else assert(guide.includes('수입 계약'))
   addJob()
  }
 }
 console.log('Sales guidance, quote floor, imports and unit feedback OK')
}

{
 for(let k of Object.keys(memory))delete memory[k]
 memory[key]=JSON.stringify({mode:'SE',day:8,name:'기존'})
 start('AI','항공수입');assert.equal(load('SE').day,8);assert.equal(load('SI'),null)
 for(let id of departments){start(id,id);S.notes='memo'+id;save()}
 for(let id of departments)assert.equal(load(id).notes,'memo'+id)
 start('SI','새로');assert.equal(load('SE').notes,'memoSE');assert.equal(load('AI').notes,'memoAI')
 assert(slotButtons().includes('이어하기'))
 let x=S.jobs[0];problemAt(x,'abc');problemAt(x,'abc');corrected(x,'abc');corrected(x,'abc');assert.equal(x.fixes,1)
 assert.equal(deliveryResult(x)[0],'미평가');x.windowAgreed='morning';x.road={end:179};assert.equal(deliveryResult(x)[0],'준수')
 x.road.end=180;assert.notEqual(deliveryResult(x)[0],'준수')
 x.imp=false;x.deadline=3;x.trip={arr:4};assert.equal(deliveryResult(x)[0],'지연 예상')
 settle(x);settle(x);assert.equal(S.completedQueue.length,1)
 console.log('Four slots, legacy recovery, completed receipts, corrections and deadlines OK')
}
{
 start('SI','QA');S.day=3;S.min=275
 let j=S.jobs[0];j.phase='delivery';j.kg=1440;j.cbm=6.48;j.windowAgreed='morning'
 Object.assign(j.entry,{vehicle:'2.5톤 윙바디',vendor:'우리특송',units:'1',slot:'01/06수 14:00'})
 assert.deepEqual(roadTimes(j).map(stamp),['01/07목 09:10','01/07목 09:40','01/07목 10:30'])
 assert(!roadOptions(j).includes('14:00'));assert(roadSummary(j).includes('09:55'))
 j.entry.vendor='한빛물류';assert(!roadOptions(j).includes('10:30'))
 j.windowAgreed='afternoon';assert(roadOptions(j).includes('10:30 → 12:00'))
 j.entry.slot='01/06수 14:00';assert(roadSummary(j).includes('15:30'))
 S.min=291;assert(!roadTimes(j).map(stamp).includes(j.entry.slot))
 console.log('Dispatch time filtering, noon boundary, expired selection OK')
}
{
 for(let id of departments){
  selected={};start(id,'QA')
  let x=S.jobs[0];assert(beginnerHelp(x).includes('받은 메일 열기'))
  assert(easyRates(x).includes(x.imp?'판매 단가를 입력할 필요가 없어요':'범위 안에서 숫자 하나'))
  x.phase=x.imp?'inbound':'rate';assert(nextGuide(x)[0].includes('등록'))
  x.registered=true
  if(x.imp){
   assert(beginnerHelp(x).includes('Marks &amp; Nos.'))
   x.phase='notice';assert(beginnerHelp(x).includes('Arrival Notice_'+x.ref+'.pdf'))
   x.phase='delivery';x.windowAgreed='morning';assert(beginnerHelp(x).includes('12시 전'))
  }else{
   selected.salesOpen=true;assert(pricePage(x).includes('class="band"'));assert(!pricePage(x).includes('NaN'))
  }
  x.wait=true;assert(nextGuide(x)[2]==='일정 확인')
  render()
 }
 console.log('Beginner instructions and linked tariff guides OK')
}
`)