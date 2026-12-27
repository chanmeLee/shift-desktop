function snapshot(j,title){
 const {ref,po,route,goods,client,partner,qty,kg,cbm,weight,unit,kind,a,imp,bkg,carrier,container,seal,master,house,qno,sale}=j
 const rows=!imp&&sale?amounts(j).map(x=>[chargeNames[x.code],x.q+' '+x.unit,x.c+' '+x.sell,num(x.total)]):[]
 const e=j.entry,manual=title.startsWith('House')||title=='Arrival Notice'
 const [sender,receiver]=parties(j)
 return {ci:j.inv,incoterm:j.incoterm,mark:j.marks,sender,receiver,typed:manual?{ship:e.shipper,cons:e.consignee,service:e.service,depart:e.depart,arrive:e.arrive,box:e.box,seal:e.sealNo,weight:e.chargeable||e.rt}:null,memo:title=='Invoice'?e.invoiceMemo:'',title,time:stamp(now()),ref,po,route,goods,client,partner,qty,kg,cbm,weight,unit,kind,a,imp,bkg,carrier,container,seal,master,house,qno,sale,rows,trip:j.trip&&{...j.trip},terms:j.entry.terms}
}
function documentList(j){return S.files.map((f,i)=>f.ref==j.ref?B('▤ '+esc(f.name),'preview('+i+')','list'):'').join('')}
function formHTML(f){
 let m=f.meta
 if(!m)return '<article class="formdoc"><h2>'+esc(f.name)+'</h2><pre>'+esc(f.body)+'</pre></article>'
 const money=['Invoice','Quotation'].includes(m.title),name=({'House BL':'BILL OF LADING','House AWB':'AIR WAYBILL','Invoice':'FREIGHT INVOICE'})[m.title]||m.title.toUpperCase()
 let t=m.typed||{},val=(k,v)=>m.draft?t[k]||'—':t[k]||v
 let cells=[[money?'BILL TO':'SHIPPER',money?m.client:val('ship',m.sender||(m.imp?m.partner:m.client))],[money?'REFERENCE':'CONSIGNEE',money?m.qno||m.ref:val('cons',m.receiver||(m.imp?m.client:m.partner))],[m.a?'AIRPORT OF DEPARTURE':'PORT OF LOADING',m.route.split(' → ')[0]],[m.a?'AIRPORT OF DESTINATION':'PORT OF DISCHARGE',m.route.split(' → ')[1]]]
 if(m.trip)cells.push([m.a?'FLIGHT':'VESSEL / VOYAGE',val('service',m.trip.name)],['ETD → ETA',val('depart',dayDate(m.trip.dep))+' → '+val('arrive',dayDate(m.trip.arr))],['MASTER',m.master],['HOUSE',m.imp||!['Booking','Pickup'].includes(m.title)?m.house:'Pending'])
 if(m.ci&&m.title!='Packing List')cells.push(['COMMERCIAL INVOICE',m.ci],['TERMS',m.incoterm])
 if(m.container&&m.trip)cells.push(['CONTAINER / SIZE',val('box',m.container)+' / 20GP'],['SEAL',val('seal',m.seal)])
 let html='<article class="formdoc"><small>SHIFT　 /　 '+m.kind+'　 ·　 TRAINING COPY　　 '+m.time+'</small><h2>'+name+'</h2><b>'+m.ref+'　 '+(m.bkg||m.po||'')+'</b><div class="boxes">'+cells.map(([k,v])=>'<div><small>'+k+'</small>'+esc(v)+'</div>').join('')+'</div>'
 html+=table(['Description','Pieces','Gross kg','CBM',m.a?'Chargeable kg':m.container?'Equipment':'R/T'],[[m.goods,m.qty+' CTN',m.kg,m.cbm,esc(m.container?m.weight:val('weight',m.weight))+' '+m.unit]])
 if(money)html+=table(['Charge description','Qty','Rate','Amount KRW'],m.rows.length?m.rows:[['Agreed import charges','1','Flat',num(m.sale)]])+'<h3>TOTAL　 KRW '+num(m.sale)+'</h3>'+esc(m.terms)+'<p>'+esc(m.memo)+'</p>'
 else html+='<pre>'+esc(f.body.split('\n\n').slice(1).join('\n\n'))+'</pre>'
 return html+'<footer>SHIFT LOGISTICS　 /　 모의 서류 · 실무 사용 불가</footer></article>'
}
function preview(i){dialog(formHTML(S.files[i])+B('인쇄 · PDF 저장','window.print()','primary'))}
function customerLookup(){
 dialog('<h2>거래처 조회</h2><input placeholder="업체명 또는 코드" oninput="this.nextElementSibling.querySelectorAll(&quot;button&quot;).forEach(b=>b.hidden=!b.textContent.includes(this.value.toUpperCase()))"><div>'+accounts.map(([client])=>{let code=customer({client});return B(code+'　'+client,'cur("erp").entry.customer="'+code+'";save();dismiss();draw("erp")','list')}).join('')+'</div>')
}
function ediRecord(j,state){
 ;(j.ediLog??=[]).push({time:stamp(now()),state})
 j.history.push(stamp(now())+' · EDI '+state)
}
function faq(j){
 const items=[
 ['거래처 코드는 어디서 찾나요?','화물 등록에서 거래처 조회를 열고 의뢰 메일에 적힌 회사명을 검색하세요.'],
 ['번호가 다른 서류를 한 건으로 찾으려면?','ERP 상단에 PO, 부킹, Master 또는 House 번호를 입력하세요. OTHER에서 연결된 서류와 픽업 번호를 확인할 수 있어요.'],
 j.imp?['인도 신청이 안 돼요.','통관 조회에서 수리 내역을 반영한 다음 '+(j.a?'공항 터미널에서 입고 수량을 확인하세요.':'문서센터에서 D/O를 신청하세요.')]:['House 발행이 안 돼요.','픽업 요청서를 저장하고 터미널에서 '+(j.a?'과금중량':j.container?'봉인번호와 VGM':'CFS 입고 수량')+'을 확인하세요. 이후 ERP에서 Master 번호를 연결하세요.'],
 ['자료 생성 후에도 적하목록이 대기 중이에요.','통합 EDI에서 수입 IN, 수출 OUT을 확인하고 자료생성 후 모의 전송을 눌러 접수 기록을 확인하세요.'],
 ['청구액은 어디서 확인하나요?',j.imp?'Pre-alert의 Agreed charge와 청구관리의 매출을 대조하세요.':'승인된 견적서의 원화 총액을 청구관리의 매출과 대조하세요.']
 ]
 return '<h3>업무 FAQ · '+j.ref+'</h3>'+items.map(([q,a])=>'<details><summary>'+q+'</summary><p>'+a+'</p></details>').join('')
}
