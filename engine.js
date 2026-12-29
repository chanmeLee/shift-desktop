const key='shift.workstation.v1',num=x=>Number(x).toLocaleString('ko-KR'),pad=x=>String(x).padStart(2,'0')
let S,rate=1
function dayDate(d){let t=new Date(2027,0,4+Math.floor((d-1)/5)*7+(d-1)%5);return pad(t.getMonth()+1)+'/'+pad(t.getDate())+' 월화수목금'[1+(d-1)%5]}
function stamp(t){return dayDate(1+Math.floor(t/540))+' '+pad(9+Math.floor(t%540/60))+':'+pad(t%60)}
function now(){return (S.day-1)*540+S.min}
const departments=['SE','SI','AE','AI']
function load(slot=S?.mode){
 try{
  let id=slot||localStorage.getItem(key+'.last')||JSON.parse(localStorage.getItem(key))?.mode
  if(!departments.includes(id))return null
  let record=JSON.parse(localStorage.getItem(key+'.'+id)||'null')
  if(record?.mode===id)return record
  let legacy=JSON.parse(localStorage.getItem(key))
  return legacy?.mode===id?legacy:null
 }catch{return null}
}
function save(){
 try{
  if(!departments.includes(S?.mode))return false
  localStorage.setItem(key+'.'+S.mode,JSON.stringify(S))
  localStorage.setItem(key+'.last',S.mode)
  return true
 }catch{toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.');return false}
}
function problemAt(j,step,message){
 if(!j.receipt){(j.recheck??={})[step]=true;save()}
 if(message)toast(message)
}
function corrected(j,step){
 if(!j.recheck?.[step]||j.receipt)return
 delete j.recheck[step]
 j.fixes=(j.fixes||0)+1
}
function deliveryResult(j){
 if(j.imp){
  if(j.road?.end==null||!j.windowAgreed)return ['미평가','합의한 배송 시간대 기록 없음']
  let am=j.windowAgreed==='morning'
  return [(j.road.end%540<180)===am?'준수':'시간대 불일치',(am?'오전':'오후')+' 입고 약속 · 배송 '+stamp(j.road.end)]
 }
 if(!j.trip?.arr||!j.deadline)return ['미평가','도착 일정 기록 없음']
 let pending=S.day<j.trip.arr,ok=j.trip.arr<=j.deadline
 return [(ok?'준수':'지연')+(pending?' 예상':''),'최종 약속 '+dayDate(j.deadline)+' · '+(pending?'도착 예정 ':'운항 일정 ')+dayDate(j.trip.arr)]
}
function settle(j){
 if(j.receipt)return
 j.receipt={end:now(),profit:j.sale-j.cost,delivery:deliveryResult(j),fixes:j.fixes||0}
 ;(S.completedQueue??=[]).push(j.ref)
}
const role=m=>(m[0]=='S'?'해상':'항공')+' '+(m[1]=='E'?'수출':'수입')
function start(mode,name){S={mode,name,day:1,min:0,mail:[],jobs:[],events:[],files:[],notes:'',chat:[],id:0,closed:false,speed:1};talk(name+' 씨, 첫 출근 환영해요! 메일부터 확인하고 답장해 주세요. 막히면 여기서 진행할 건을 골라 물어봐요.');addJob();scheduleDay();save()}
function talk(body,mine=false,who=0,prompt,ref){
S.chat.push({day:S.day,body,mine,who,prompt,ref,time:stamp(now()),unread:!mine});S.unread=S.chat.some(x=>x.unread)
}
function file(j,title,body){return {meta:snapshot(j,title),name:title+'_'+j.ref+'.pdf',ref:j.ref,body:j.ref+'   /   '+j.route+'\n'+j.goods+' · '+j.qty+' CTN · '+j.kg+' kg · '+j.cbm+' CBM\n\n'+body}}
function keep(f){S.files=S.files.filter(x=>x.name!==f.name);S.files.unshift(f);save()}
function mail(j,sub,body,attachment,person=j.client,sent=false){S.mail.unshift({id:++S.id,ref:j.ref,sub,body,attachment,person,sent,read:sent,time:stamp(now())})}
function addJob(){
let n=S.jobs.length,i=n%4,a=S.mode[0]=='A',imp=S.mode[1]=='I',ref=S.mode+'27'+String(n+1).padStart(5,'0')
let j={ref,a,imp,qty:a?12+i:120+i*10,kg:a?86+i*5:1440+i*80,cbm:a?0.72+i*.06:6.48+i*.54,phase:'new',created:S.day,openedAt:now(),fixes:0,carrier:a?'SKY AIR':'BLUE CONSOL',partner:'Pacific Desk',doc:a?'AWB':'B/L',unit:a?'kg':'RT',house:'H'+ref,master:'M'+ref,entry:{},history:[]}
j.po='PO-'+ref;configure(j,n)
if(j.kind=='FCL'){j.carrier='TIDE LINE';j.unit='20GP'}
j.cbm=+j.cbm.toFixed(2);j.weight=a?Math.max(j.kg,Math.ceil(j.cbm*1000/6)):Math.max(j.kg/1000,j.cbm)
j.lines=[[a?'AF':'OF',lanes[j.lane][a?5:3],j.weight,'USD'],[a?'SEC':'TH',a?270:6000,j.weight,'KRW'],[a?'AWB':'CF',a?30000:7000,a?1:j.weight,'KRW'],[imp?'DO1':'DF1',40000,1,'KRW']]
if(j.kind=='FCL'){
 j.weight=1;j.lines=[['OF',lanes[j.lane][4],1,'USD'],['TH',135000,1,'KRW'],['SL',12000,1,'KRW'],[imp?'DO1':'DF1',40000,1,'KRW']]
 j.container='SFTU'+String(n+1).padStart(7,'0');j.seal='SL'+(1200+n)
}
j.cost=j.lines.reduce((s,[k,p,q,c])=>s+Math.round(p*q*(c=='USD'?1400:1)),0)
S.jobs.unshift(j)
if(imp){j.trip=trips(j)[1];j.trip.dep=S.day;j.trip.minute=Math.max(0,S.min-5);j.trip.arr=S.day+(a?1:transitDays(j));if(j.container)j.free=j.trip.arr+3;j.sale=j.cost+(j.container?225000:j.a?90000:135000);mail(j,'Pre-alert · '+j.route,'Dear '+S.name+',\nPlease confirm receipt of the attached pre-alert and check the arrival schedule.\n\nBest regards,\n'+j.partner+'',file(j,'Pre-alert',details(j)+'\nConsignee   '+j.client+'\nAgreed charge   KRW '+num(j.sale)),j.partner)}
else mail(j,'[견적 요청] '+j.route+' '+(a?'항공':j.kind)+' 운송','안녕하세요, '+S.name+' 담당자님.\n'+j.client+' 물류팀입니다.\n\n'+j.goods+' '+j.qty+'박스를 보내려고 합니다. 가능한 일정과 견적을 부탁드립니다. 상세 내역은 첨부했습니다.\n\n감사합니다.',file(j,'Packing List','Shipper   '+j.client+'\nCargo ready   '+dayDate(j.readyDay)))
sourceDocs(j)
}
function details(j){return j.trip.name+'\nETD '+dayDate(j.trip.dep)+'   ETA '+dayDate(j.trip.arr)+'\nMaster '+j.doc+'   '+j.master+'\nHouse '+j.doc+'   '+j.house+(j.container?'\nContainer   '+j.container+'   Seal   '+j.seal:'')}
const hints={lost:'수주 종료 · 다음 의뢰를 진행하세요.',counter:'메일에서 운임 조정 요청에 회신하세요.',expired:'화주에게 메일로 대체 일정을 요청하세요.',empty:'터미널에서 공컨테이너 반납을 등록하세요.',new:'메일에서 최신 의뢰를 열고 회신하세요.',rate:'운임 탭에서 사내 운임 매뉴얼을 열고, 배차비까지 고려해 판매가를 입력하세요.',quote:'메일로 견적서 PDF를 첨부해 화주에게 보내세요.',approved:'브라우저의 운송사 포털에서 일정을 골라 부킹하세요.',docs:'배차센터에서 픽업 요청서를 작성하고 부킹 확인서의 Master 번호를 조회한 뒤 House 서류를 발행하세요.',inbound:'Pre-alert를 열어 ERP에 화물을 등록한 후 서류 탭에서 도착 안내서를 만드세요.',notice:'도착 안내서를 첨부해 화주에게 메일을 보내세요.',edi:'ERP 통합 EDI에서 Master 번호와 수출입 구분을 확인하고 자료를 생성하세요.',transit:'운송사 포털에서 일정을 확인하세요. 운송일이 되면 메일이 옵니다.',pre:'Pre-alert 파일을 첨부해 해외 파트너에게 메일을 보내세요.',release:'브라우저의 수입화물 조회에서 통관 상태를 확인하고 인도를 요청하세요.',delivery:'브라우저의 배차 메뉴에서 차량을 예약하세요. 필요하면 메일에서 납품 시간도 조율할 수 있어요.',bill:'ERP 청구관리에서 청구액을 확인하고 청구서를 발행하세요.',invoice:'청구서 파일을 첨부해 메일로 보내세요.',done:'이 건은 정산까지 끝났어요. 다른 건을 확인하세요.',delay:'변경 일정을 확인하고 고객에게 안내 메일을 보내세요.'}
function hint(j){
if(j.wait)return '회신 또는 운송 진행 중 · 캘린더에서 예정 시각을 확인하세요.'
if(j.phase=='approved'&&dealAction(j))return '납기 내 예약이 어렵습니다. 메일에서 변경 승인을 받으세요.'
if(j.phase=='docs'&&j.road?.end>now())return stamp(j.road.end)+' 터미널 도착 예정 · ▶| 로 다음 소식까지 이동하세요.'

if(j.phase=='release'&&j.customs&&!j.wait)return j.a?'공항 터미널에서 입고 수량을 대조하고 인도를 신청하세요.':'문서센터에서 D/O 발급을 신청하세요.'
if(j.phase=='release'&&!j.wait)return j.a?'통관 조회에서 수리 내역을 반영하고 공항 터미널에서 입고 수량을 대조한 뒤 화물 인도를 신청하세요.':'통관 조회에서 수리 여부를 확인한 뒤 문서센터에서 D/O를 신청하세요.'
if(j.phase=='docs'&&j.pickup&&!j.gate)return j.a?'공항 터미널에서 예약 중량과 반입 마감을 확인하세요.':'터미널에서 '+(j.container?'컨테이너 번호·봉인 및 VGM을 확인하세요.':'CFS 반입 수량을 확인하세요.')
if(j.phase=='rate'&&!j.registered||j.phase=='inbound'&&!j.registered)return 'ERP 화물 등록에서 거래처를 조회하고, 첨부 서류의 수량, 중량, 부피를 입력하세요.'

if(j.phase=='docs'&&j.pickup)return '부킹 확인서의 Master 번호를 조회한 뒤 House 서류를 발행하세요.'
if(j.phase=='inbound'&&j.registered)return 'Pre-alert의 Master 번호를 조회하고 House 번호를 입력한 뒤 도착 안내서를 발행하세요.'
return j.wait?'회신 대기 중이에요. 작업표시줄의 ▶| 로 다음 소식까지 건너뛸 수 있어요.':hints[j.phase]}
function move(j,p){j.phase=p;j.history.push(stamp(now())+' · '+hints[p])}
function later(j,p,min){j.wait=true;S.events.push({ref:j.ref,p,t:now()+min});save()}
function choices(j){
if(j.wait)return
let action=dealAction(j);if(action)return action
let c={
new:j.imp?['We confirm receipt and will check the arrival schedule.','Thanks. We will verify the documents and coordinate delivery.']:['가능한 출발 일정과 운임을 확인한 뒤 회신드리겠습니다.','가장 빠른 편부터 확인하겠습니다. 희망 납기가 있으면 알려주세요.'],
quote:['첨부와 같이 견적드립니다. 진행 여부 회신 부탁드립니다.','배차비와 운송비를 포함한 금액입니다. 비용 내역을 검토해 예산 조정이 가능한지 회신 부탁드립니다.'],
notice:['도착 안내서를 첨부합니다. 통관 준비 부탁드립니다.','첨부 일정 확인 후 희망 배송일을 알려 주세요.'],
pre:['Please find our pre-alert attached. Kindly confirm receipt.','Attached are the shipment details. Please advise upon arrival.'],
invoice:['운임 청구서를 송부합니다. 확인 부탁드립니다.','첨부한 운임 명세를 검토하시고 입금 일정을 알려주세요.'],
delay:['운송 일정이 하루 연기되어 변경 일정을 전달드립니다.','일정 변경 안내드립니다. 납기 조정이 필요하시면 말씀 부탁드립니다.']
}[j.phase]
if(!c)return
let [title,need,next]=({new:['RE: '+(j.imp?'Pre-alert':'운송 견적 문의'),'',j.imp?'inbound':'rate'],quote:['운송 견적 송부','Quotation','approved'],notice:['도착 예정 안내','Arrival Notice','edi'],pre:['Pre-alert','Pre-alert','bill'],invoice:['운임 청구','Invoice','done'],delay:['운송 일정 변경','','transit']})[j.phase]
return {c,title,need,next,to:j.phase=='pre'||(j.imp&&j.phase=='new')?j.partner:j.client}
}
function send(j,i,f){let q=choices(j);if(!q||!q.c[i])return
if(j.phase=='new')j.fast=i===1
if(j.phase=='quote'&&j.sale<policy(j).floor){move(j,'rate');toast('조정된 원가 기준으로 견적을 다시 작성하세요.');return}

let en=q.to==j.partner,body=(en?'Dear Partner,':'안녕하세요, '+(j.contact||'담당자')+'님.')+'\n\n'+q.c[i]+(j.phase=='delay'?'\n'+details(j):'')+'\n\n'+(en?'Best regards,':'감사합니다.')+'\n'+S.name+' | SHIFT'
mail(j,q.title,body,f,q.to,true)
let wrong=q.need&&(!f||f.name!==q.need+'_'+j.ref+'.pdf'||f.body!==j.out.body)
let next=q.next
if(!wrong){corrected(j,'attachment')
 if(j.phase=='quote')next=j.sale<=j.concession?'approved':bargain(j,i)
 if(j.phase=='counter')next=['revise','raise','lost'][i]
 if(next=='morning'&&i===1)next='afternoon'
 if(next=='extend'&&i===1)next='economy'
 if(j.phase=='notice')j.deliveryRequest=i===1
 if(j.phase=='pre')j.trace=i===1
}
later(j,wrong?'retry':next,12+i*13+(en?32:0))}
function receive(e){
if(e.leg)return timedEvent(e)
if(e.office)return officeEvent(e)
if(e.msg){talk(e.msg,false,e.who||0);return}
let j=S.jobs.find(x=>x.ref==e.ref),p=e.p
j.wait=false
if(p=='bill'&&j.imp&&j.container&&!j.returned){move(j,'empty');talk(j.ref+' 배송이 끝났어요. 터미널에서 공컨테이너 반납 기록을 확인해 주세요.',false,3);return}
if(p=='retry'){problemAt(j,'attachment');let q=choices(j);mail(j,'RE: '+q.title,q.to==j.partner?'Could you resend the correct attachment?':'첨부파일이 없거나 해당 건의 자료와 다릅니다. 확인 후 다시 보내주세요.',null,q.to);return}
if(dealResponse(j,p))return
move(j,p)
if(p==='done')settle(j)
if(p=='approved')j.deadline??=S.day+transitDays(j)+2
if(p=='docs')j.bkg='BK-'+j.ref+(j.rebook?'-R'+j.rebook:'')
if(p=='edi'&&j.deliveryRequest)mail(j,'RE: 배송 요청',j.client+' 물류센터로 인도 승인 후 가장 이른 시간에 배차해 주세요.')
if(p=='docs')mail(j,'Booking Confirmation','예약이 확정됐습니다. 첨부된 Master 번호와 일정을 확인해 주세요.',file(j,'Booking',details(j)),j.carrier)
else if(p=='pre'){j.out=file(j,'Pre-alert',details(j));keep(j.out);mail(j,'출발 확인','화물이 출발했습니다. 해외 파트너에게 Pre-alert를 보내주세요. 파일은 내 문서에 저장했습니다.',null,j.carrier)}
else if(p=='rate')mail(j,'RE: 운송 견적 문의',j.fast?'희망일 '+dayDate(dueDay(j))+'까지입니다. '+j.profile+' 조건으로 ₩ '+num(policy(j).target)+' 안에서 가능할까요?':'확인 감사합니다. '+j.profile+' 조건입니다. 견적 부탁드립니다.')
else if(p=='inbound')mail(j,'RE: Pre-alert',j.fast?'Delivery requested at '+j.client+' 물류센터. Please confirm after clearance.':'Thank you. Please notify the consignee.',null,j.partner)
else if(p=='approved')mail(j,'견적 승인','보내주신 견적으로 예약 진행 부탁드립니다.'+' '+dayDate(j.deadline)+'까지 도착 가능한 편으로 부탁드립니다.')
else if(p=='release')mail(j,'도착 및 통관 확인','도착 화물의 통관이 완료됐습니다. 수입화물 조회에서 인도 절차를 진행하세요.',null,'한빛 관세사')
else if(p=='delivery')mail(j,'인도 승인','반출이 가능합니다. 배송 차량을 예약해 주세요.',null,'터미널')
else if(p=='bill')mail(j,j.imp?'배송 완료':'RE: Pre-alert',j.imp?'배송이 완료되었습니다. 정산 부탁드립니다.':j.trace?'Received. ETA '+dayDate(j.trip.arr)+' confirmed. We will track this shipment.':'Received, thank you. Please proceed with billing.',null,j.imp?'운송팀':j.partner)
else if(p=='done')mail(j,'입금 확인','청구하신 금액 '+num(j.sale)+'원을 입금했습니다. 감사합니다.')
else if(p=='transit')mail(j,'RE: 일정 변경','변경 일정 확인했습니다. 계속 진행 부탁드립니다.')
}
function checkTrip(j){
if(j.phase!='transit'||j.wait)return
if(S.day>=21&&!j.checked&&S.day<=j.trip.dep){j.checked=true;if(Math.random()<.22){j.trip.dep++;j.trip.arr++;move(j,'delay');mail(j,'[변경] '+j.trip.name,'운송 일정이 변경되었습니다.\n'+details(j),null,j.carrier);return}}
if(now()>=nextMilestone(j))receive({ref:j.ref,p:j.imp?'release':'pre'})
}
let fastForward=false
function tick(m){
if(!S||S.closed)return
let target=Math.min(540,S.min+m)
if(m>1){fastForward=true;while(S.min<target&&!S.closed){
 let next=Math.min(...S.events.map(e=>e.t),...active().map(nextMilestone))
 let jump=Math.min(target-S.min,Math.max(1,next-now()))
 S.min+=jump-1;tick(1)
}fastForward=false;if(playing)showCompleted();return}
S.min=target
let old=S.id,n=S.chat.length
let due=S.events.filter(e=>e.t<=now()&&S.min<540).sort((a,b)=>a.t-b.t);S.events=S.events.filter(e=>e.t>now()||S.min===540)
due.forEach(receive);S.jobs.forEach(missed);S.jobs.forEach(checkTrip)
if(S.min===540)S.closed=true
save();clock()
if(old!=S.id||n!=S.chat.length){notify(old!=S.id?'mail':'chat');refresh()}
if(S.closed)endDay();else if(playing&&!fastForward)showCompleted()
}
function nextDay(){S.day++;S.min=0;S.closed=false
scheduleDay()
if(S.day==4||S.day==8||S.day==15||S.day==21)talk(({4:'이번 주는 운임표랑 일정을 직접 비교해 보세요.',8:'서류 번호와 수량은 전송 전에 꼭 확인해 주세요.',15:'담당 건수가 늘었어요. REF 번호를 먼저 확인하세요.',21:'오늘부터 일정 변경이 생길 수 있으니 운송사 메일을 살펴보세요.'})[S.day])
save()}
