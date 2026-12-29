const chargeNames={TR1:'Trucking Charge',SL:'Seal Fee',OF:'Ocean Freight',AF:'Air Freight',SEC:'Security',TH:'Terminal Handling',CF:'CFS',AWB:'AWB Fee',DF1:'Document Fee',DO1:'D/O Fee'}
function menuTab(t){selected.tab=t;draw('erp')}
function flightFields(j){
const a=j.a, [from,to]=j.route.split(' → ')
return table([a?'Flight':'Vessel / Voyage',a?'Origin':'POL',a?'Destination':'POD','ETD','ETA'],[[j.trip.name,from,to,dayDate(j.trip.dep)+tripTime(j.trip),dayDate(j.trip.arr)]])
}
function amounts(j){
let rows=j.lines.slice()
if(!j.imp&&(j.phase=='rate'||j.entry.sell4!=null))rows.push(['TR1',0,1,'KRW'])
return rows.map(([code,buy,q,c],i)=>{
let sell=String(j.entry['sell'+i]??'').trim().replaceAll(',',''),fx=c=='USD'?1400:1
let valid=/^\d+(\.\d{1,2})?$/.test(sell)&&+sell<1e9
return {code,buy,q,c,sell,unit:code=='TR1'?'건':j.container?(i===3?'B/L':'20GP'):i===0||i===1||(!j.a&&i===2)?j.unit:j.a?'AWB':'B/L',cost:Math.round(buy*q*fx),total:valid?Math.round(+sell*q*fx):null}
})
}
function rates(j){
let lines=amounts(j),valid=lines.every(x=>x.total!==null),sum=lines.reduce((s,x)=>s+x.total,0)
return {valid,sum,summary:valid?'판매 ₩ '+num(sum)+'　/　매입 차감 후 ₩ '+num(sum-j.cost):'판매 단가를 모두 입력하세요.'}
}
function updateRates(){let j=cur('erp');$('#estimate').textContent=quoteCheck(j);$('#unitReview').textContent=checkUnitPrices(j);$('#totals').textContent=rates(j).summary;amounts(j).forEach((x,i)=>$('#sum'+i).textContent=x.total==null?'—':num(x.total))}
function selectField(j,k,label,vals){
return '<label>'+label+' <select onchange="cur(&quot;erp&quot;).entry[&quot;'+k+'&quot;]=this.value;save()"><option value="">선택</option>'+vals.map(v=>'<option '+(j.entry[k]==v?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
}
function pricePage(j){
if(j.imp)return grid(j)+'<div class="paper">계약 매출　₩ '+num(j.sale)+'</div>'
let edit=j.phase=='rate'&&!j.wait
return '<h3>QUOTATION　/　RATE</h3>'+(edit?quoteTools(j):'')+'<hr><small>'+(edit?'노란 칸 아래는 판매 단가 기준이에요. ':'')+'$는 달러, ₩은 원화예요. 1달러는 1,400원으로 자동 계산돼요.</small><div class="spread">'+table(['CD','운임명','UNIT','수량','통화','매입 단가','판매 단가','매출 KRW'],amounts(j).map((x,i)=>[x.code,feeLabels[x.code],x.unit,x.q,x.c,x.code=='TR1'?'배차 시 확정':num(x.buy),edit?input(j,'sell'+i,'').replace('save()"','save();updateRates()"').replace('<input','<input aria-label="'+x.code+' 판매 단가" inputmode="decimal"')+'<small class="band">'+sellingBand(j,x)+'</small>':esc(x.sell||'—'),'<span id="sum'+i+'">'+(x.total===null?'—':num(x.total))+'</span>']))+'</div><b>매입 ₩ '+num(j.cost)+'　<span id="totals">'+rates(j).summary+'</span></b><hr>'+(edit?'<p class="unitNote"><b>사내 기준 비교　</b><span id="unitReview">'+checkUnitPrices(j)+'</span></p>'+selectField(j,'terms','결제 조건 · Prepaid 선불 / Collect 착불',['Prepaid','Collect'])+B('견적서 저장','quote()','action'):'결제 조건　'+esc(j.entry.terms||'—'))+'　'+B('OTHER · 연결 내역','menuTab(6)')+(j.offers?table(['발행 시각','견적 이력','KRW'],j.offers.map(v=>[v.time,v.ref,num(v.total)])):'')}
function quote(){
let j=cur('erp'),r=rates(j)
if(j.phase!='rate'||j.wait)return toast(hint(j))
if(!j.registered)return toast('화물을 먼저 등록하세요.')
if(!r.valid||r.sum<=0||!j.entry.terms)return toast('배차비를 포함해 모든 판매 단가와 결제 조건을 입력하세요.')
if(r.sum<policy(j).floor)return toast('기준 매입과 최소 배차비를 합한 원가 미만입니다.')
j.sale=r.sum;j.rev=(j.rev||0)+1;j.qno='QT-'+j.ref+'-'+j.rev
;(j.offers??=[]).push({ref:j.qno,total:j.sale,time:stamp(now()),units:amounts(j).map(x=>x.code+' '+x.c+' '+num(x.sell)).join(' · ')})
j.history.push(stamp(now())+' · '+j.qno+' ₩ '+num(j.sale))
let body=j.qno+'　'+j.client+'　'+j.entry.terms+'\n'+amounts(j).map(x=>x.code+'　'+x.c+' '+x.sell+' × '+x.q+' '+x.unit+'　₩ '+num(x.total)).join('\n')+'\nTOTAL　KRW '+num(j.sale)
issue(j,'quote','Quotation',body)
}
function connect(j){
return '<h3>OTHER　/　연결 내역</h3>'+table(['구분','번호'],[['REF',j.ref],['PO',j.po],['QUOTATION',j.qno||'—'],['BOOKING',j.bkg||'—'],['PICK-UP',j.pickup?.id||'—'],['Master '+j.doc,j.masterLink||'—'],['House '+j.doc,j.houseLink||'—']])+(j.trip?flightFields(j):'')+S.files.map((f,i)=>f.ref==j.ref?B('▤ '+esc(f.name),'preview('+i+')','list'):'').join('')
}
function bookingPage(j){
if(j.imp)return connect(j)
if(!j.trip)return '<p>'+hint(j)+'</p>'+B('운송사 일정 조회','portalForJob()')
return '<h3>BOOKING　'+(j.bkg||'확정 대기')+'</h3>'+flightFields(j)+roadSite(j)
}
function portalForJob(){selected.web=cur('erp').ref;selected.site=0;launch('web');draw('web')}
function transport(j){
if(!j.trip||!j.registered||(!j.imp&&!j.bkg))return '<p>'+hint(j)+'</p>'
if(!j.imp&&!j.pickup&&j.phase=='docs')return bookingPage(j)
if(!j.imp&&j.phase=='docs'&&!j.gate)return B('터미널에서 반입 확인','visit(4,"'+j.ref+'")','action')
let active=['docs','inbound'].includes(j.phase)
return '<h3>MASTER　/　M'+j.doc+'</h3>'+(j.masterLink?'<b>'+j.masterLink+'　·　'+j.carrier+'</b>'+flightFields(j)+'<hr><h3>HOUSE　/　H'+j.doc+'</h3><p>'+j.client+'　·　'+j.goods+'　/　'+j.qty+' CTN　/　'+j.kg+' KG　/　'+j.weight+' '+j.unit+'</p>'+(active?houseEditor(j):'등록 완료　'+(j.houseLink||j.house)):input(j,'master','M'+j.doc+' No.')+B('공통 정보 조회','linkMaster()','action')+'<p>부킹 확인서 또는 Pre-alert에서 Master 번호를 확인하세요.</p>')
}
function linkMaster(){let j=cur('erp');if(!j.trip||!j.registered||j.entry.master?.trim().toUpperCase()!=j.master)return toast('현재 REF의 Master 번호를 확인하세요.');j.masterLink=j.entry.master=j.master;refresh()}
function documentJob(){
let j=cur('erp'),e=j.entry
if(!j.registered||!['docs','inbound'].includes(j.phase)||j.masterLink!==j.master||(!j.imp&&(!j.pickup||!j.gate)))return toast('픽업 및 Master 연결 상태를 확인하세요.')
if(!validate(j,'house'))return
let h=e.house?.trim().toUpperCase()||(!j.imp?j.house:'')
if(j.imp&&h!==j.house)return problemAt(j,'houseNo','Pre-alert의 House 번호를 확인하세요.')
if(!(j.a?/^[A-Z0-9]{1,12}$/:/^[A-Z0-9]{1,20}$/).test(h)||S.jobs.some(x=>x!==j&&x.house===h))return problemAt(j,'houseNo','중복되거나 형식이 잘못된 House 번호입니다.')
corrected(j,'houseNo');j.houseLink=j.house=h
let text=(j.inv?j.inv+' · '+j.incoterm+' · USD '+num(j.pieces*j.unitPrice)+'\n':'')+details(j)+'\n'+j.client+' · '+j.partner+'\n'+draftNotes(e)
if(j.imp)keep(file(j,'House '+j.doc.replace('/',''),text))
selected.tab=j.imp?6:3
issue(j,j.imp?'notice':'edi',j.imp?'Arrival Notice':'House '+j.doc.replace('/',''),text)
}
function erp(){
let j=cur('erp'),t=selected.tab||0
let labels=['화물 등록','운임 · RATE','M / H '+j.doc,'통합 EDI','청구관리','처리 이력','OTHER · 연결 조회',j.imp?'도착 정보':'BOOKING · 픽업','화물 상태 조회']
let pages=[
()=>'<h3>'+role(S.mode)+'　/　화물 등록</h3>'+ (j.registered?j.customer+' · '+j.client:input(j,'customer','거래처 코드')+B('거래처 조회','customerLookup()')+'<hr>')+(j.registered&&selected.edit!==j.ref?table(['수량','중량','부피','과금'],[[j.qty+' CTN',j.kg+' KG',j.cbm+' CBM',j.weight+' '+j.unit]]):reference(j,'cargo')+fields(j,'cargo')+'<hr>'+B('자료저장 (F3)','saveRecord()','action')),
()=>pricePage(j),()=>transport(j),
()=>'<h3>MANIFEST　/　모의 신고</h3>'+table(['Master','House','상태'],[[j.masterLink||'—',j.houseLink||'—',j.edi?'접수 성공':j.ready?'자료 생성 완료':'대기']])+(j.phase=='edi'?documentList(j)+fields(j,'manifest')+selectField(j,'dir','구분',['IN','OUT'])+B('자료생성','edi(false)')+' '+B('모의 전송','edi(true)','action'):'')+(j.ediLog?table(['처리 시각','전송 이력'],j.ediLog.map(x=>[x.time,x.state])):''),
()=>grid(j)+'<p>매출　'+(j.sale?'₩ '+num(j.sale)+'　/　차익 ₩ '+num(j.sale-j.cost):'미확정')+'</p>'+(j.phase=='bill'?billEditor(j):'')+'<hr>누적 정산 이익　₩ '+num(S.jobs.reduce((s,x)=>s+(x.phase=='done'?x.sale-x.cost:0),0)),
()=>(j.phase==='done'?receiptHTML(j):'')+(j.history.map(h=>'<p>'+esc(h)+'</p>').join('')||'처리 내역 없음'),()=>connect(j)+(j.phase=='release'?B('통관 진행 조회','visit(1,"'+j.ref+'")'):'')+faq(j),()=>bookingPage(j),
()=>table(['REF','거래처','House','EDI','정산'],S.jobs.map(x=>[B(x.ref,'selected.erp="'+x.ref+'";menuTab(6)'),x.client,x.houseLink||'—',x.edi?'접수':'대기',x.phase=='done'?'완료':'진행 중']))]
return workbench(j,t,labels,pages[t]())
}
