// Scenario rates and times are fictional. One simulation day contains 540 working minutes.
const accounts=[
 ['대한식품','Korean snacks|Rice crackers|Seasoning mix'],['세림상사','Ceramic cups|Glass jars|Porcelain plates'],
 ['이룸무역','Cotton shirts|Denim pants'],['하늘리빙','Kitchenware|Bamboo trays'],
 ['온유문구','Gel pens|Notebooks'],['유림전자','LED modules|Keyboards'],['한솔포장','Paper bags|Printed cartons'],['푸른직물','Cotton fabric|Polyester yarn'],
 ['태림기계','Steel brackets|Bearings'],['제이코스','Face masks|Makeup brushes'],['담은차','Tea bags|Dried tea leaves'],['신우산업','Rubber seals|Plastic valves'],
 ['비전광학','Lens frames|Reading glasses'],['나래스포츠','Yoga mats|Running gloves'],['모아출판','Picture books|Calendars'],['동원정밀','Gear wheels|Mold inserts'],
 ['은하공예','Wooden frames|Ceramic vases'],['남해수산','Dried seaweed|Fish snacks'],['하린악기','Guitar strings|Drum sticks'],['미르의류','Hoodies|Wool scarves'],
 ['아람완구','Board games|Building blocks'],['도담가구','Chair parts|Drawer handles'],['가온메디','Cotton swabs|Gauze pads'],['비엘조명','Lamp shades|LED bulbs'],
 ['솔빛원예','Plant pots|Garden tools'],['로하신발','Sneakers|Insoles'],['그린펫','Pet collars|Pet toys'],['지오모터스','Brake pads|Car mirrors'],
 ['상록제지','Paper rolls|Envelopes'],['수인잡화','Zippers|Metal buttons'],['다온뷰티','Hair clips|Combs'],['에코홈','Bath towels|Bed sheets']
]
const lanes=[
 ['VANCOUVER','YVR','Coast Market Ltd',42,980,3.2,8],['OSAKA','NRT','Naniwa Trading',43,1030,4.2,2],
 ['LOS ANGELES','LAX','Oakline Imports',44,1080,5.2,7],['HAMBURG','FRA','Elbe Haus GmbH',45,1130,6.2,12],
 ['SINGAPORE','SIN','Delta Orchard',33,820,3.7,4],['SHANGHAI','PVG','East Bund Co',24,540,2.8,2],
 ['SYDNEY','SYD','Harbour & Co',49,1240,5.8,7],['ROTTERDAM','AMS','Canal Supply BV',52,1320,6.4,11],
 ['LAEM CHABANG','BKK','Siam Retail',31,790,3.1,4],['HAIPHONG','HAN','Lotus Group',27,650,2.9,3],
 ['LONG BEACH','SFO','West Goods',46,1170,5.6,8],['KEELUNG','TPE','Formosa House',26,590,2.6,2]
]
function configure(j,n){
 S.seed??=Math.floor(Math.random()*65536)
 let cycle=Math.floor(n/32),k=(n*13+S.seed+cycle*7)%32
 let year=n+S.seed,ix=(year*7+Math.floor(n/12))%12
 let [client,items]=accounts[k],products=items.split('|'),lane=lanes[ix],dest=lane[+j.a],home=j.a?'ICN':'BUSAN'
 j.lane=ix;j.client=client;j.overseas=lane[2];j.goods=products[(year+cycle)%products.length]
 j.route=j.imp?dest+' → '+home:home+' → '+dest
 j.profile=['가격 우선','납기 우선','서류 검수','정기 운송'][k%4]
 j.contact=['이서윤','한지훈','장미나','최현수','고수진','유다연','양재민','문보라'][Math.floor(k/4)]+' '+['주임','과장','대리','팀장'][k%4]
 j.partner=lane[2].split(' ')[0]+' Logistics Desk'
 j.kind=j.a?'AIR':(n+Math.floor(n/5))%2?'FCL':'LCL'
 if(n==1&&!j.a){j.qty=450;j.kg=8200;j.cbm=23.4}
 if(n<2){j.qty+=year%5;j.kg+=year%21}
 if(n>=2){
  let r=(year*37+cycle*11)%97
  j.qty=j.a?4+r%22:j.kind=='FCL'?320+5*r:42+r
  j.kg=j.a?28+r*2:j.kind=='FCL'?5600+r*131:500+r*35
  j.cbm=j.a?0.24+(r%50)*.024:j.kind=='FCL'?16+(r%28)*.5:2.7+r*.11
 }
 j.cbm=+j.cbm.toFixed(2)
 j.inv='CI-'+j.ref.slice(2)+'-'+(10+k);j.incoterm=(j.a?['FCA','CPT','CIP']:['FOB','CFR','CIF'])[year%3]
 j.marks=dest.slice(0,3)+'-'+j.po.slice(-4)
 j.unitPrice=8+(year%33);j.pieces=j.qty*(4+year%9)
 j.readyDay=S.day+1
 j.deadline=S.day+transitDays(j)+(j.profile=='납기 우선'?1:2)
 if(j.imp)delete j.deadline
}
function transitDays(j){return j.a?1:lanes[j.lane]?.[6]??5}
function customer(j){return 'C'+String(accounts.findIndex(a=>a[0]==j.client)+1).padStart(3,'0')}
function minimumRoad(j){
 return Math.min(...fleet.filter(v=>!!j.container===(v===fleet[3])).map(v=>v[3]*Math.max(Math.ceil(j.kg/v[1]),Math.ceil(j.cbm/v[2]))))
}
function policy(j){
 const floor=baseCost(j)+minimumRoad(j)
 const target=Math.ceil(floor*(1+({'가격 우선':.08,'납기 우선':.22,'서류 검수':.16,'정기 운송':.12}[j.profile]||.15))/1000)*1000
 return {floor,target,limit:Math.floor(target*1.06)}
}
function bargain(j,i){
 let {target,limit}=policy(j)
 if(j.sale<policy(j).floor)return 'revise'
 if(j.sale<=target||i===1&&j.sale<=limit&&j.profile!='가격 우선')return 'approved'
 return (j.rev||1)>=3?'lost':'nego'
}
function sourceDocs(j){
 if(!j.inv)return
 let m=S.mail[0]
 m.extra=file(j,'Commercial Invoice',['Invoice No.   '+j.inv,'Terms   '+j.incoterm,'Seller   '+parties(j)[0],'Buyer   '+parties(j)[1],j.pieces+' EA × USD '+j.unitPrice+' / EA'].join('\n'))
 m.body+='\n\nPO   '+j.po+'　/　Marks   '+j.marks+'\n'+j.contact+' · '+j.profile+(j.imp?'':'\n입고 가능일 '+dayDate(j.readyDay)+' · 도착 희망일 '+dayDate(j.deadline))
}
function sources(j){
 let docs=S.mail.filter(m=>m.ref===j.ref&&!m.sent&&(m.extra||m.attachment?.name.startsWith('Booking')))
 return '<div class="source"><b>근거 서류　·　'+j.ref+'</b><p>의뢰 메일의 PO와 Marks, 포장 수량과 송장 수량을 구분하세요. 송장 금액은 EA × USD 단가입니다.</p>'+docs.map(m=>B(esc(m.sub),'showSource('+m.id+')')).join(' ')+'</div>'
}
function showSource(id){
 let m=S.mail.find(x=>x.id===id)
 dialog('<h3>'+esc(m.sub)+'</h3><p>'+esc(m.body)+'</p>'+[m.attachment,m.extra].filter(Boolean).map(f=>'<div class="source"><b>'+esc(f.name)+'</b><p>'+esc(f.body)+'</p></div>').join(''))
}
function dealAction(j){
 if(j.wait)return
 if(j.phase=='delivery'&&!j.truck&&!j.windowAgreed)return {title:'납품 시간 조율',to:j.client,c:['오전 입고 시간으로 조율할까요?','오후 입고도 가능하실까요?'],next:'morning'}
 if(j.phase=='counter')return {title:'운임 재협의',to:j.client,c:['요청하신 조건으로 수정 견적서를 보내겠습니다.','운송비 변동분을 고려해 예산을 조금 높여 주실 수 있을까요?','이번 건은 조건이 맞지 않아 진행이 어렵습니다.'],next:'revise'}
 if(j.phase=='expired'||j.phase=='approved'&&trips(j).every(t=>unavailable(j,t)))return {title:'납기 재협의',to:j.client,c:['가장 빠른 대체편으로 변경을 요청드립니다.','비용을 우선해 여유 있는 일정으로 변경할 수 있을까요?'],next:'extend'}
}
function dealResponse(j,p){
 let budget=policy(j),amount='₩ '+num(budget.target)
 switch(p){
 case 'morning':case 'afternoon':
  j.windowAgreed=p;j.history.push(stamp(now())+' · 배송 시간 협의')
  mail(j,'RE: 입고 시간 확정',(p=='morning'?'오전 9시부터 12시 전':'오후 12시부터 18시 전')+'까지 도착하는 차량으로 배차 부탁드립니다.');break
 case 'nego':move(j,'counter');mail(j,'RE: 견적 조정 요청',j.contact+'입니다. '+amount+' 선으로 맞출 수 있을까요? '+(j.profile=='가격 우선'?'예산 증액은 어렵습니다.':'추가 운송비가 있다면 검토하겠습니다.'));break
 case 'revise':case 'raise':
  move(j,'rate')
  if(p=='raise'&&j.profile!='가격 우선'&&!j.flex){j.flex=true;j.concession=budget.limit}
  mail(j,'RE: 수정 견적 요청','협의 가능 금액은 ₩ '+num(j.concession||budget.target)+'입니다. 변경 견적서를 부탁드립니다.');break
 case 'lost':move(j,'lost');mail(j,'운송 의뢰 종료','이번 건은 다른 업체로 진행합니다. 검토 감사합니다.');break
 case 'extend':case 'economy':
  move(j,'approved');j.deadline=S.day+transitDays(j)+(p=='economy'&&j.profile!='납기 우선'?3:1)
  mail(j,'RE: 변경 납기 승인',dayDate(j.deadline)+'까지 도착하는 조건으로 다시 예약해 주세요.');break
 default:return false
 }
 return true
}
function scheduleSummary(j){
 return '<div class="source">'+j.client+' · '+(j.profile||'일반')+'　/　'+(j.contact||'물류팀')+'<br>도착 요청 '+dayDate(dueDay(j))+'　·　최소 운송원가 ₩ '+num(policy(j).floor)+(j.concession?'　·　합의 한도 ₩ '+num(j.concession):'')+'<br>기본 운임과 최소 배차비를 포함하세요. 초과 견적은 최대 3회까지 협의합니다.</div>'
}
function cutoff(j,s=j.trip){return (s.dep-1)*540+s.minute-(j.a?60:90)}
function truckSlots(j){
 let arr=[]
 for(let d=S.day;d<=Math.min(S.day+3,j.imp?S.day+1:j.trip.dep);d++){
  for(let m of [10,40,90,150,230,300,390,440]){
   let t=(d-1)*540+m
   if(t<now()+10||!j.imp&&(d<(j.readyDay||j.created)||t+45>cutoff(j)))continue
   arr.push(t)
  }
 }
 return arr
}
function slots(j){return truckSlots(j).map(stamp)}
function remaining(j,s){
 return s.space-S.jobs.filter(x=>x!==j&&!x.imp&&x.route==j.route&&x.kind==j.kind&&x.trip?.name==s.name&&x.trip.dep==s.dep).reduce((v,x)=>v+x.weight,0)
}
function routeProblem(j,s){
 if(remaining(j,s)+1e-6<j.weight)return '공간 부족'
 if(s.arr>dueDay(j))return '납기 초과'
 if(cutoff(j,s)<=now()+18)return '접수 종료'
 if(!j.road&&s.dep<(j.readyDay||j.created))return '출고 전'
 if(!j.road&&cutoff(j,s)<(s.dep-1)*540+55&&s.dep<=(j.readyDay||j.created))return '반입 불가'
 return ''
}
function roadConflict(j,p,t){
 if(!t)return '상차 시각을 다시 선택하세요.'
 let arrival=(t+p.minutes)%540
 if(j.windowAgreed&&(j.windowAgreed=='morning')!==(arrival<180))return '화주와 협의한 도착 시간에 맞춰주세요.'
 if(!j.imp&&t+p.minutes>cutoff(j))return '운행 후 반입 마감을 넘겨요. 시간을 앞당기거나 빠른 업체를 선택하세요.'
 let used=S.jobs.filter(x=>x!==j&&x.road?.vendor==p.vendor&&x.road.car==p.car&&x.road.start<t+p.minutes&&x.road.end>t).reduce((n,x)=>n+x.road.count,0)
 if(used+p.count>5)return '동시간대 가용 차량이 부족합니다. 다른 시간이나 운송사를 선택하세요.'
 return ''
}
function roadStatus(j){
 if(j.road.start==null)return j.imp?'배송 배정':'픽업 배정'
 if(now()<j.road.start)return '상차 대기'
 if(now()<j.road.end)return '운송 중'
 return j.imp?'배송 완료':'터미널 도착'
}
function missed(j){
 if(j.imp||!j.trip||j.wait||!['docs','edi'].includes(j.phase)||now()<=cutoff(j))return
 let old=j.trip
 j.cost-=old.delta||0
 j.trip=null;j.ready=false;j.masterLink=null;j.houseLink=null;j.bkg=null
 j.entry.master=j.entry.service=j.entry.depart=j.entry.arrive=''
 j.rebook=(j.rebook||0)+1;j.master='M'+j.ref+'R'+j.rebook
 move(j,'expired')
 mail(j,'[반입·서류 마감 경과] '+old.name,'기존 예약이 해제되었습니다. 화주에게 대체 일정을 요청해 주세요. 배차한 화물은 터미널에서 대기합니다. 변경된 Master와 일정으로 서류를 다시 작성하세요.',null,j.carrier)
}
function timedEvent(e){
 const j=job(e.ref)
 if(e.leg=='pickup')mail(j,'상차 완료 · '+j.road.id,'출발했습니다. '+stamp(j.road.end)+' 도착 예정입니다.',null,j.driver)
 if(e.leg=='arrived'){j.arrived=true;mail(j,'터미널 도착 · '+j.road.id,'반입 수량 및 운송 정보를 확인해 주세요.',null,j.driver)}
}
