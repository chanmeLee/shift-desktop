// A work sheet always belongs to one REF. Issued forms retain a separate copy.
function parties(j){
 const overseas=j.overseas||['Coast Market Ltd','Naniwa Trading','Oakline Imports','Elbe Haus GmbH'][(Number(j.ref.slice(-5))-1)%4]||j.partner
 return j.imp?[overseas,j.client]:[j.client,overseas]
}
function rules(j,step){
 const [from,to]=j.route.split(' → '),[ship,cons]=parties(j)
 switch(step){
 case 'cargo':return [...(j.inv?[['ci','상업송장 번호',j.inv],['trade','Incoterms',j.incoterm],['value','물품 총액 USD',j.pieces*j.unitPrice]]:[]),['order','PO No.',j.po],['description','품명',j.goods],['origin',j.a?'출발 공항':'선적항',from],['destination',j.a?'도착 공항':'양하항',to],['qty','수량 CTN',j.qty],['kg','총중량 KG',j.kg],['cbm','부피 CBM',j.cbm]]
 case 'house':return [...(j.inv?[['mark','Marks & Nos.',j.marks]]:[]),['shipper','Shipper',ship],['consignee','Consignee',cons],['service',j.a?'Flight No.':'Vessel / Voyage',j.trip.name],['depart','ETD 월/일',dayDate(j.trip.dep).slice(0,5)],['arrive','ETA 월/일',dayDate(j.trip.arr).slice(0,5)],...(j.a?[['chargeable','Chargeable KG',j.weight]]:j.container?[['box','Container No.',j.container],['sealNo','Seal No.',j.seal]]:[['rt','Revenue ton',j.weight]])]
 case 'manifest':return [['ediHouse','House No.',j.house],['ediCount','신고 수량 CTN',j.qty],['ediMass','신고 중량 KG',j.kg]]
 case 'billing':return [['payer','청구처 코드',customer(j)],['invoiceRef','정산 대상 House',j.house],['amount','청구 총액 KRW',j.sale]]
 }
}
function matches(v,target){
 let clean=s=>String(s??'').trim().replace(/\s+/g,' ').toUpperCase()
 if(typeof target=='number'){
  let n=clean(v)
  return /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(n)&&Number(n.replaceAll(',',''))===target
 }
 if(/^\d\d\/\d\d$/.test(target))return clean(v).split(' ')[0].split(/[./-]/).map(x=>x.padStart(2,'0')).join('/')===target
 return clean(v)===clean(target)
}
function validate(j,step){
 let errors=rules(j,step).filter(([k,l,v])=>!matches(j.entry[k],v))
 if(errors.length){
  problemAt(j,step)
  if(step=='manifest'){j.ready=false;ediRecord(j,'자료 확인 · '+errors.map(r=>r[1]).join(', '));refresh()}
  const el=$('[data-work="'+step+'"]')
  el?.querySelectorAll?.('label').forEach((l,i)=>l.classList.toggle('incorrect',errors.some(r=>r[0]==rules(j,step)[i][0])))
  el?.querySelector?.('.incorrect input')?.focus()
  toast(errors.map(r=>r[1]).join(' · ')+' 항목을 원본과 대조하세요.')
  return false
 }
 corrected(j,step);return true
}
const fieldTips={ci:'상업송장의 Invoice No.',trade:'상업송장의 Terms',value:'낱개 수량 × 달러 단가',order:'첫 메일의 주문번호',qty:'박스 수',kg:'포장 포함 무게',cbm:'부피',mark:'박스 표시 · 첫 메일의 Marks',shipper:'보내는 회사',consignee:'받는 회사',service:'항공편 또는 배 이름과 항차',depart:'출발일',arrive:'도착일',rt:'무게(톤)와 부피 중 큰 값',chargeable:'운임 계산용 중량',sealNo:'봉인 번호',amount:'고객에게 받을 총액',ediMass:'실제 총중량',payer:'매출처 코드'}
function fields(j,step){
 return '<div class="manual" data-work="'+step+'">'+rules(j,step).map(([k,l])=>input(j,k,fieldTips[k]?'<span>'+l+'<small class="gloss">'+fieldTips[k]+'</small></span>':l).replace('oninput="','maxlength="100" oninput="this.parentNode.classList.remove(&quot;incorrect&quot;);')).join('')+'</div>'
}
function reference(j,stage){
 if(j.inv)return sources(j)
 let source=S.mail.find(m=>!m.sent&&m.ref==j.ref&&m.attachment?.name.startsWith(j.imp?'Pre-alert':stage=='cargo'?'Packing List':'Booking'))?.attachment
 let [ship,cons]=parties(j)
 let content=source?.body||[j.ref,j.route,j.goods,j.qty+' CTN',j.kg+' kg',j.cbm+' CBM',j.trip?details(j):''].join(' · ')
 return '<div class="source"><b>참조　'+esc(source?.name||'화물 원장')+'</b><p>'+esc(content)+'</p>PO　'+j.po+'<br>Shipper　'+esc(ship)+'　 /　Consignee　'+esc(cons)+(stage=='house'?'<br>과금 기준　'+j.weight+' '+j.unit:'')+'</div>'
}
function houseEditor(j){
 return reference(j,'house')+'<h3>'+ (j.imp?'도착 안내서 작성':'House '+j.doc+' 작성')+'</h3>'+input(j,'house','H'+j.doc+' No.')+'<small>'+(j.imp?'Pre-alert 번호와 대조':'직접 부여 또는 비워 두면 자동 채번')+'</small>'+fields(j,'house')+'<div class="manual">'+(j.inv?'':input(j,'mark','Marks & Nos. (선택)'))+input(j,'handling',j.a?'Handling Info (선택)':'운송 요청사항 (선택)')+input(j,'remark','서류 비고 (선택)')+'</div><p>입력 중 자동 저장 · 원본과 다른 항목은 발행 시 표시됩니다.</p>'+B('초안 미리보기','draftHouse()')+' '+B(j.imp?'House 등록 및 A/N 발행':'House 발행','documentJob()','action')
}
function draftHouse(){
 let j=cur('erp'),e=j.entry,f=file(j,j.imp?'Arrival Notice':'House '+j.doc.replace('/',''),draftNotes(e))
 f.meta.draft=true;f.meta.house=e.house?.trim()||(j.imp?'—':j.house)
 dialog('<b>검토용 초안 · 미발행</b>'+formHTML(f))
}
function draftNotes(e){return [['Marks',e.mark],['Handling',e.handling],['Remarks',e.remark]].filter(x=>x[1]?.trim()).map(x=>x.join('   ')).join('\n')}
function billEditor(j){
 return '<div class="source">매출처　'+j.customer+' '+j.client+'　 /　House　'+j.house+'<br>근거　'+(j.imp?'Pre-alert':j.qno)+'　 /　확정 매출 ₩ '+num(j.sale)+'</div>'+fields(j,'billing')+input(j,'invoiceMemo','청구서 적요 (선택)')+B('청구서 발행 (F6)','bill()','action')
}

function trips(j){
 const names=j.a?['SK 701','SK 813','LN 204','AV 906','KEF 312','AV 118']:['BLUE WAVE 017E','NOVA BAY 023E','MIRA SUN 089E','COVE STAR 032E','ORBIT 014E','RIVER SKY 067E']
 return names.map((name,i)=>{
  let dep=S.day+[1,2,1,2,1,3][i],arr=dep+transitDays(j)+[0,0,0,-1,0,1][i]
  return {name,dep,arr,minute:[250,215,360,285,435,240][i],space:(j.a?[125,350,300,320,80,400]:j.container?[2,4,1,3,0,6]:[10,15,16,14,4,25])[i],delta:[0,-12000,14000,8000,-8000,-26000][i]}
 })
}
function dueDay(j){return j.deadline??(j.created+transitDays(j)+2)}
function unavailable(j,s){return routeProblem(j,s)}
function tripTime(s){return s.minute==null?'': ' '+pad(9+Math.floor(s.minute/60))+':'+pad(s.minute%60)}
function schedules(j){
 const due=dueDay(j)
 return '<h3>'+j.route+'　 /　 '+j.weight+' '+j.unit+'</h3><p>'+'도착 희망일'+'　'+dayDate(due)+'까지　·　'+(j.sale?'최소 배차비 반영 예상 이익':'견적 승인 후 예약 가능')+'</p>'+table(['편명','출발','도착','마감','잔여 '+j.unit,'매입 ₩','이익 ₩','예약'],trips(j).map((s,i)=>[s.name,dayDate(s.dep)+tripTime(s),dayDate(s.arr),stamp(cutoff(j,s)),+remaining(j,s).toFixed(2),num(j.cost+s.delta),j.sale?num(j.sale-j.cost-s.delta-(j.road?0:minimumRoad(j))):'—',unavailable(j,s)||(j.phase=='approved'&&!j.wait?B('예약','book('+i+')','primary'):'승인 대기')]))+(dealAction(j)?'<p>화주에게 납기 변경 승인을 요청하세요.</p>'+B('관련 메일','mailFor("'+j.ref+'")'):'')
}
const fleet=[['1톤 탑차',1000,5,48000],['2.5톤 윙바디',2500,12,72000],['5톤 윙바디',5000,26,105000],['20GP 트레일러',24000,32,158000]]
const vendors=[['세림운송',60,8000],['한빛물류',90,0],['우리특송',45,15000]]
function stops(j){
 let hub=j.a?'인천공항 화물터미널':j.container?'부산 CY':'부산 CFS',store=j.client+' 물류센터'
 return j.imp?[hub,store]:[store,hub]
}
function roadField(j,k,label,options){
 return '<label>'+label+'<select onchange="job(&quot;'+j.ref+'&quot;).entry[&quot;'+k+'&quot;]=this.value;save();roadTotal(&quot;'+j.ref+'&quot;);syncRoad(this)"><option value="">선택</option>'+options.map(x=>'<option '+(x===j.entry[k]?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>'
}
function roadPlan(j){
 let e=j.entry,[from,to]=stops(j),car=fleet.find(v=>v[0]==e.vehicle),vendor=vendors.find(v=>v[0]==e.vendor),count=Number(e.units)
 if(!car||!vendor||!Number.isInteger(count)||count<1||count>5)return '차종, 운송사, 대수(1~5대)를 지정하세요.'
 if(!!j.container!==(car===fleet[3])||j.container&&count!==1)return j.container?'20GP 트레일러 1대를 배정하세요.':'일반 화물용 차량을 배정하세요.'
 if(car[1]*count<j.kg||car[2]*count<j.cbm)return '중량 또는 적재 부피가 부족합니다. 대수나 차종을 변경하세요.'
 let amount=count*(car[3]+vendor[2])
 return {from,to,car:car[0],vendor:vendor[0],count,amount,minutes:vendor[1],slot:e.slot,remark:e.roadNote||''}
}
function roadTimes(j,p=roadPlan(j)){
 if(typeof p==='string')return []
 return truckSlots(j).filter(t=>!roadConflict(j,p,t))
}
function roadOptions(j){
 const p=roadPlan(j)
 if(typeof p==='string')return '<option value="">차량 정보 먼저 선택</option>'
 const times=roadTimes(j,p)
 const missing=p.slot&&!times.some(t=>stamp(t)===p.slot)
 let label=!times.length?'가능한 시각 없음':missing?'다시 선택':'선택'
 return '<option value="">'+label+'</option>'+times.map(t=>{
  const value=stamp(t)
  return '<option value="'+value+'" '+(p.slot===value?'selected':'')+'>'+value+' → '+stamp(t+p.minutes).slice(-5)+'</option>'
 }).join('')
}
function roadChooser(j){
 const label=j.windowAgreed==='morning'?'오전 입고 · 12시 전':j.windowAgreed==='afternoon'?'오후 입고 · 12시부터':j.imp?'배송 시간 미지정':'반입 마감 '+stamp(cutoff(j))
 return '<label style="grid-column:1/-1;display:grid;gap:5px">상차 → 도착 예정　·　'+label+'<select style="width:100%;max-width:360px" data-road-time="'+j.ref+'" onchange="job(&quot;'+j.ref+'&quot;).entry.slot=this.value;save();roadTotal(&quot;'+j.ref+'&quot;);syncRoad(this)">'+roadOptions(j)+'</select></label>'
}
function refreshRoadTimes(ref){
 document.querySelectorAll('[data-road-time]').forEach(el=>{
  let id=el.dataset.roadTime
  if(ref&&id!==ref)return
  let j=S.jobs.find(x=>x.ref===id)
  if(!j||j.road||!j.imp&&!j.trip)return
  let html=roadOptions(j)
  if(el.dataset.rendered!==html){
   el.innerHTML=html;el.dataset.rendered=html
   let out=el.closest('.body')?.querySelector('[data-total]')
   if(out)out.textContent=roadSummary(j)
  }
 })
}
function roadSummary(j){
 let plan=roadPlan(j)
 if(typeof plan==='string')return plan
 let available=roadTimes(j,plan)
 if(!available.length)return j.imp?'약속 시간에 도착 가능한 차량이 없어요. 운송사나 차종을 변경하세요.':'마감 전 도착 가능한 시간이 없어요. 운송사나 부킹 일정을 확인하세요.'
 if(!available.some(t=>stamp(t)===plan.slot))return (plan.slot?'기존 시각은 현재 조건과 맞지 않아요. ':'')+'가장 빠른 상차 '+stamp(available[0])+' → 도착 '+stamp(available[0]+plan.minutes)+' · 목록에서 선택하세요.'

 let p=plan,t=available.find(t=>stamp(t)===plan.slot)
 return '도착 '+stamp(t+p.minutes)+' · '+'배차비 ₩ '+num(p.amount)+'　·　운행 '+p.minutes+'분　·　배차 반영 후 이익 ₩ '+num(j.sale-j.cost-p.amount)
}
function syncRoad(el){
 const area=el.closest('.win')
 if(area?.id=='web'&&selected.erp==selected.web)draw('erp')
 if(area?.id=='erp'&&selected.web==selected.erp)draw('web')
}
function roadTotal(ref){refreshRoadTimes(ref);document.querySelectorAll('[data-total="'+ref+'"]').forEach(el=>el.textContent=roadSummary(job(ref)))}
function roadSite(j){
 if(j.road)return '<h3>'+j.road.id+'　'+roadStatus(j)+'</h3><div class="paper">'+esc(j.road.text)+'</div>'+(j.phase=='empty'?B('공컨테이너 반납','visit(4)'):!j.imp?B('터미널 열기','visit(4,"'+j.ref+'")'):'')
 if(j.pickup)return esc(j.pickup.id+' · '+j.pickup.vendor+' · '+j.pickup.slot)
 if(j.truck)return '배송 배차 완료'
 if(j.wait||(j.imp?j.phase!='delivery':!j.bkg||j.phase!='docs'))return j.imp?'인도 승인 후 배차할 수 있습니다.':'부킹 확정 후 배차할 수 있습니다.'
 const [from,to]=stops(j)
 return '<h3>'+(j.imp?'수입 배송':'수출 픽업')+' 배차 요청서</h3><div class="source">'+from+' → '+to+'　 /　'+j.kg+' kg　'+j.cbm+' CBM'+(j.container?'　'+j.container:'')+(j.imp?(j.windowAgreed?' · 도착 조건 '+(j.windowAgreed=='morning'?'오전':'오후'):' · 메일로 납품 시간 협의 가능'):'<br>반입 마감　'+stamp(cutoff(j)))+'</div>'+table(['차종','한도 KG','CBM','대당 기본료'],fleet.map(v=>[v[0],v[1],v[2],num(v[3])]))+'<small>'+vendors.map(v=>v[0]+' '+v[1]+'분 +₩'+num(v[2])).join('　')+'</small><div class="manual">'+roadField(j,'vendor','운송사',vendors.map(v=>v[0]))+roadField(j,'vehicle','차종',fleet.map(v=>v[0]))+roadField(j,'units','대수',['1','2','3','4','5'])+roadChooser(j)+input(j,'from','상차지')+input(j,'to','하차지')+input(j,'roadNote','기사님 전달사항 (선택)')+'</div><p data-total="'+j.ref+'">'+roadSummary(j)+'</p>'+B('배차 요청서 발행','dispatchRoad("'+j.ref+'")','primary')
}
function dispatchRoad(ref){
 let j=S.jobs.find(x=>x.ref===ref)
 if(!j||j.wait||j.road||j.pickup||j.truck||(j.imp?j.phase!='delivery':j.phase!='docs'||!j.bkg))return
 let p=roadPlan(j)
 if(typeof p=='string')return toast(p)
 if(!roadTimes(j,p).some(t=>stamp(t)===p.slot)){roadTotal(ref);return toast(roadSummary(j))}
 if(!matches(j.entry.from,p.from)||!matches(j.entry.to,p.to))return problemAt(j,'address','상차지와 하차지를 운송 지시와 대조하세요.')
 let start=truckSlots(j)[slots(j).indexOf(p.slot)],problem=roadConflict(j,p,start)
 if(problem)return toast(problem)
 corrected(j,'address');let offset=start-now()
 let id=(j.imp?'DOOR-':'PU-')+j.ref
 let text=[id+'　'+(j.bkg||j.house),p.from+' → '+p.to,p.vendor+'　'+p.car+' × '+p.count,p.slot+' 상차 → '+stamp(start+p.minutes)+' 도착','KRW '+num(p.amount),p.remark].join('\n')
 j.road={...p,id,text,start,end:start+p.minutes}
 S.events.push({ref:j.ref,t:start,leg:'pickup'})
 if(!j.imp)S.events.push({ref:j.ref,t:start+p.minutes,leg:'arrived'})
 j.cost+=p.amount;j.driver=p.vendor
 if(j.imp){j.truck=true;later(j,'bill',offset+p.minutes)}
 else j.pickup={id,place:p.from,dest:p.to,slot:p.slot,vendor:p.vendor}
 keep(file(j,j.imp?'Delivery Request':'Pickup',text));j.history.push(stamp(now())+' · '+p.vendor+' 배차 '+id)
 if(selected.erp==ref&&!j.imp)selected.tab=2
 refresh();toast('배차 요청서 저장 완료 · '+id)
}

function baseCost(j){return amounts(j).reduce((s,r)=>s+r.cost,0)}
function rateGuide(j){
 let air=j.a,box=j.container,unit=air?'KG':box?'20GP':'RT'
 let formula=air?'실중량과 CBM × 1,000 ÷ 6 중 큰 값을 kg 단위로 올림':box?'20GP 컨테이너 대수로 계산. 서류비는 B/L당 한 번':'총중량(kg) ÷ 1,000과 CBM 중 큰 값으로 계산. 서류비는 B/L당 한 번'
 let base=baseCost(j)
 return '<div class="source"><b>SHIFT 물류팀　/　'+j.kind+' 운임 매뉴얼</b><p>연습용 요율 · USD 1 = KRW 1,400 · 부가세 제외</p><b>01　기본 운임표</b>'+table(['구간','USD / '+unit,'적용'],lanes.map(v=>[v[+air],v[air?5:box?4:3],j.route.includes(v[+air])?'현재 건':'']))+
 '<p>'+formula+'<br>'+j.kg+' kg　/　'+j.cbm+' CBM　→　'+j.weight+' '+unit+'</p><b>02　'+j.ref+' 매입 근거</b>'+table(['항목','매입 단가','수량','원화'],amounts(j).filter(r=>r.code!='TR1').map(r=>[r.code+' · '+chargeNames[r.code],r.c+' '+num(r.buy),r.q+' '+r.unit,num(r.cost)]))+
 '<p>편별 조정 및 배차 전 기준 매입　₩ '+num(base)+'</p><b>03　배차 예산</b>'+table(['차종','한도','대당 KRW'],fleet.filter(v=>!!box===(v===fleet[3])).map(v=>[v[0],v[1]+' kg / '+v[2]+' CBM',num(v[3])]))+
 '<p>'+vendors.map(v=>v[0]+' +₩'+num(v[2])).join('　')+' (대당)<br>예약 편에 따라 기본 매입에 최대 14,000원이 추가됩니다. 운송사 포털에서 확인하세요.</p>'+
 (j.imp?'<b>수입 계약 매출　₩ '+num(j.sale)+'</b>':'<b>04　'+j.client+' 견적 조건</b><p>기준 매입과 최소 운송비를 더한 금액 아래로는 발행할 수 없습니다. 화주가 재협의를 요청하면 메일에서 조건을 조율하세요.</p><p>판매 단가 × 수량 × 환율을 항목별로 원 단위 반올림해 더하세요. TR1은 화주에게 청구할 내륙운송비입니다. 다른 운임에 포함했다면 0원으로 입력하세요. 실제 배차비는 배차 확정 시 매입에 더해집니다. 예를 들어 4 RT에 USD 50을 적용하면 해상운임은 280,000원입니다. 서류비는 한 번만 더하세요.</p>Prepaid는 선불, Collect는 착불입니다. 판매가는 직접 정하세요.')+'</div>'
}
function quoteCheck(j){
 let r=rates(j),e=j.entry
 if(!r.valid)return '판매 단가 입력 후 예상 손익이 표시됩니다.'
 if(r.sum<policy(j).floor)return '최소 원가보다 ₩ '+num(policy(j).floor-r.sum)+' 부족합니다.'
 let estimate=String(e.reserve||'').replaceAll(',','')
 if(!/^\d+$/.test(estimate))return '배차와 편별 조정에 쓸 예상 추가비를 입력하면 손익을 확인할 수 있어요.'
 return '예상 이익 ₩ '+num(r.sum-baseCost(j)-Number(estimate))+'　·　'+(r.sum<policy(j).floor?'최소 원가 미달':'협의 가능')
}
function toggleGuide(){selected.guide=!selected.guide;draw('erp')}
function quoteTools(j){
 return scheduleSummary(j)+B(selected.salesOpen?'판매운임 매뉴얼 접기':'판매 단가 쉽게 보기','selected.salesOpen=!selected.salesOpen;draw("erp")','action')+' '+B(selected.guide?'매뉴얼 접기':'매입 운임표 · 배차 예산','toggleGuide()','action')+(selected.salesOpen?easyRates(j,true):'')+(selected.guide?rateGuide(j):'')+'<p>예상 추가비에는 우리가 낼 트럭 비용과 운송편 추가 비용을 적으세요. 고객에게 받을 트럭 비용은 아래 TR1에 적어요.</p>'+input(j,'reserve','예상 추가비 KRW').replace('save()"','save();updateRates()"')+'<div id="estimate">'+quoteCheck(j)+'</div>'
}

// Internal training policy. Guidance only, never fills or changes a quote.
const salesBands={
 '가격 우선':[5,7,0,5000,'기본 편과 저렴한 배차부터 검토하세요. 운임을 낮출 때는 가산분부터 줄이세요.'],
 '정기 운송':[7,10,5000,10000,'같은 구간의 이전 견적과 비교하세요. 물량이 비슷하면 기존 단가를 우선 검토하세요.'],
 '서류 검수':[9,13,5000,10000,'서류 재검토 시간을 고려하세요. 서류비는 수량과 관계없이 한 번만 더하세요.'],
 '납기 우선':[12,18,10000,20000,'도착일을 지킬 수 있는 편과 배차를 먼저 고르고 추가 원가를 반영하세요.'],
 '일반':[7,12,5000,10000,'기본 편은 범위 하단, 추가 작업이 있으면 상단을 검토하세요.']
}
function salesRule(j,r){
 const [lo,hi,a,b]=salesBands[j.profile]||salesBands['일반']
 let p=r.buy,rule='매입가 그대로',min=p,max=p
 if(r.code==='OF'||r.code==='AF'||r.code==='CF'){
  let l=r.code==='CF'?5:r.code==='AF'?Math.min(lo,10):lo,h=r.code==='CF'?10:r.code==='AF'?Math.min(hi,12):Math.min(hi,15)
  l=Math.min(l,h)
  rule=l===h?'매입 + '+l+'%':'매입 + '+l+'~'+h+'%'
  let scale=r.c==='USD'?100:1
  let mark=n=>Math.round(p*scale*(100+n)/100)/scale
  min=mark(l);max=mark(h)
 }else if(r.code==='DF1'){
  rule='건당 + 5,000원';min=max=p+5000
 }else if(r.code==='TR1'){
  p=j.road?.amount??minimumRoad(j)
  rule='배차 총액 + '+num(a)+'~'+num(b)+'원'
  min=p+a;max=p+b
 }
 return {rule,min,max,p}
}
function salesGuide(j){
 if(j.imp)return '<div class="source"><b>판매운임 · 수입 계약 건</b><p>이 건은 계약 매출 ₩ '+num(j.sale)+'이 확정되어 있습니다. 신규 판매 단가를 정하지 않고 매입 비용과 정산액을 대조합니다.</p></div>'
 let band=salesBands[j.profile]||salesBands['일반']
 let rows=amounts(j).map(r=>{
  let {rule,min,max,p}=salesRule(j,r)
  return [r.code+' · '+chargeNames[r.code],r.c+' / '+r.unit,num(p),rule,num(min)+(max===min?'':' ~ '+num(max))]
 })
 let history=S.jobs.filter(x=>!x.imp&&x.client===j.client&&x.kind===j.kind&&x.route===j.route)
  .flatMap(x=>(x.offers||[]).map(v=>[v.time,v.ref,x.weight+' '+x.unit,esc(v.units||'기존 기록 · 총액만 저장'),'₩ '+num(v.total)]))
  .sort((a,b)=>b[1].localeCompare(a[1],undefined,{numeric:true})).slice(0,4)
 return '<section class="salesbook"><small>SHIFT　/　영업관리팀　·　게임용 내부 기준</small><h3>사내 판매운임 책정 매뉴얼</h3><b>'+j.ref+'　'+esc(j.client)+' · '+(j.profile||'일반')+'</b><p>'+band[4]+'</p><div class="spread">'+table(['항목','통화 / 단위','매입 단가','책정 기준','판매 단가 범위'],rows)+'</div>'+
 '<p><b>판매 단가 = 매입 단가 × (1 + 가산율)</b><br>예시　USD 50에 6%를 더하면 50 × 1.06 = USD 53입니다. 수량이 4 RT여도 단가 칸에는 53만 입력하세요. 달러는 소수 둘째 자리, 원화는 원 단위로 반올림합니다.</p>'+
 '<p><b>TR1</b>　'+(j.road?'확정':'최소')+' 배차비 기준입니다. 더 비싼 차량을 쓸 때는 실제 예상 배차 총액에 가산하세요. 다른 항목에 포함했다면 0을 입력하세요.</p>'+
 '<p><b>예상 추가비</b>　배차 매입 총액 + 편별 조정액입니다. 이 칸은 손익 계산에만 쓰입니다. 총 청구액이 최소 운송원가보다 낮으면 발행할 수 없습니다.</p>'+
 '<p>표의 범위는 회사 기준이며 화주의 승인 금액은 달라질 수 있습니다. 협상 시 최소 운송원가와 화주 회신을 먼저 확인하세요.</p>'+
 '<details><summary>같은 거래처 · 구간 · 운송 유형의 최근 견적</summary>'+(history.length?'<div class="spread">'+table(['시각','견적번호','물량','판매 단가','제안 총액'],history)+'</div>':'<p>저장한 견적이 없습니다.</p>')+'</details></section>'
}
function checkUnitPrices(j){
 if(!amounts(j).some(r=>r.total!==null))return '판매 단가를 입력하면 항목별 차이를 표시합니다.'
 return amounts(j).flatMap(r=>{
  if(r.total===null)return []
  let {min,max}=salesRule(j,r),v=Number(r.sell)
  if(r.code==='TR1'&&v===0)return ['TR1 포함 청구 확인']
  if(v>=min&&v<=max)return []
  return [r.code+' '+r.c+' '+num(+Math.abs(v<min?min-v:v-max).toFixed(2))+(v<min?' 낮음':' 높음')]
 }).join('　·　')||'입력한 단가에 기준 이탈이 없습니다.'
}

const feeLabels={OF:'배로 보내는 비용',AF:'비행기로 보내는 비용',TH:'터미널에서 화물을 다루는 비용',CF:'여러 화주의 짐을 모아 작업하는 비용',SEC:'보안 검사비',SL:'컨테이너 봉인비',AWB:'항공 운송장 비용',DF1:'서류 발급비',DO1:'화물 인도지시서 발급비',TR1:'트럭 운송비'}
function sellingBand(j,r){
 let {min,max}=salesRule(j,r)
 return (r.c==='USD'?'$':'₩')+num(min)+(min===max?'':' ~ '+num(max))
}
function easyRates(j,embedded=false){
 const road=j.road?.amount??minimumRoad(j),base=baseCost(j),cost=base+road+(j.trip?.delta||0)
 let rows=amounts(j).map(x=>'<div class="feeLine"><span><b>'+x.code+'</b>　'+feeLabels[x.code]+'<small>'+(j.imp?'수량 '+x.q+' '+x.unit:'우리 비용 '+(x.c==='USD'?'$':'₩')+num(x.code==='TR1'?road:x.buy)+' / '+x.unit)+'</small></span><strong>'+(j.imp?'₩'+num(x.cost):sellingBand(j,x))+'</strong></div>').join('')
 const prompt=j.imp?'<h2>수입 건은 가격이 정해져 있어요</h2><p>고객에게 청구할 금액은 <b>₩'+num(j.sale)+'</b>이에요. 판매 단가를 입력할 필요가 없어요.</p><p>아래는 우리 회사가 내는 비용이에요. 각 줄은 수량까지 곱한 원화 금액이에요.</p>':
 '<h2>판매 단가 칸에 얼마를 쓸까요?</h2><p>오른쪽은 고객에게 받을 수 있는 사내 기준 범위예요. 같은 코드를 찾아 <b>범위 안에서 숫자 하나</b>를 정하세요. 금액이 하나면 그대로 쓰면 돼요.</p><p>예를 들어 $50 ~ 55라면 52처럼 입력해요. 수량과 환율은 게임이 곱해 줘요.</p>'
 return '<section class="lesson"><small>'+esc(j.client)+'　·　'+esc(j.route)+'</small>'+prompt+rows+
 (j.imp?'<div class="feeLine">'+(j.road?'확정':'최소 예상')+' 트럭 운송비<strong>₩'+num(road)+'</strong></div><p>청구액 ₩'+num(j.sale)+' − '+(j.road?'총비용':'최소 예상 비용')+' ₩'+num(cost)+' = <b>'+(j.road?'이익':'예상 이익')+' ₩'+num(j.sale-cost)+'</b></p>':
 '<p><b>트럭 비용을 두 번 더하나요?</b><br>TR1은 고객에게 받을 금액이에요. 예상 추가비에는 우리가 낼 트럭 비용과 운송편 추가 비용을 적어요. 예상 추가비는 고객에게 청구되지 않아요.</p><p>이 건의 최소 트럭 비용은 ₩'+num(road)+'이에요. 실제 차량과 운송편을 바꾸면 비용이 달라져요.</p><p><b>'+esc(j.profile||'일반')+'</b>　'+(salesBands[j.profile]||salesBands['일반'])[4]+' 화주가 가격 조정을 요청할 수도 있어요.</p>')+
 (embedded?'':B('이 화물 업무 안내','guideOpen("help","'+j.ref+'")')+' '+B(j.imp?'정산 내역 보기':'ERP 운임 열기','openRef("'+j.ref+'",'+(j.imp?4:1)+')','primary'))+'</section>'+
 (j.imp?'':'<details><summary>사내 판매운임 계산 근거와 과거 견적</summary>'+salesGuide(j)+'</details>')+
 (embedded?'':'<details><summary>전체 노선과 트럭 비용 자세히 보기</summary>'+rateGuide(j)+'</details>')
}
