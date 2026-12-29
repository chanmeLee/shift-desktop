// The sites are local simulations. They read one shared shipment ledger.
const siteList=['운송사','통관 조회','배차','환율','터미널','문서센터']
function visit(i,ref){
 if(ref)selected.web=ref
 if(selected.site!==i){selected.back=[...(selected.back||[]),selected.site||0].slice(-20);selected.site=i}
 launch('web');draw('web')
}
function findCargo(value,k){
 let q=value.trim().toUpperCase()
 let j=S.jobs.find(x=>[x.ref,x.bkg,x.qno,x.house,x.master,x.container,x.po,x.pickup?.id].filter(Boolean).includes(q))
 if(!j)return toast('번호를 확인하세요. ERP 연결 조회에서 REF와 서류 번호를 볼 수 있습니다.')
 selected[k]=j.ref;draw(k)
}
function searchCargo(k){return '<div class="row"><input aria-label="화물번호 조회" placeholder="REF / BKG / HBL / AWB / PO" onkeydown="if(event.key===&quot;Enter&quot;)findCargo(this.value,&quot;'+k+'&quot;)">'+B('조회','findCargo(this.previousElementSibling.value,"'+k+'")')+pick(k)+'</div>'}
function portal(){
 const j=cur('web'),i=selected.site||0
 const brands=[j.carrier,'통관정보서비스','LINK ROAD','FX DAILY',j.a?'ICN CARGO':'BUSAN GATE','PORTDESK']
 let address=['booking','customs','road','fx','terminal','doc'][i]
 return '<div class="browser"><div class="row">'+B('←','selected.site=selected.back?.pop()??0;draw("web")')+B('↻','draw("web")')+'<code>'+address+'.shift.local　/　시뮬레이션</code></div><div class="row"><b>★ 즐겨찾기</b>'+siteList.map((v,n)=>B(v,'visit('+n+')',i==n?'primary':'')).join('')+'</div></div><section class="site site'+i+'"><header><strong>'+brands[i]+'</strong><span>'+['Schedules & Tracking','수출입 화물 진행정보','내륙 운송 예약','오늘의 적용환율','GATE IN / OUT','전자문서 교환'][i]+'</span></header><div class="pad">'+(i!=3?searchCargo('web')+'<p class="lane">'+j.route+'　 /　'+j.kind+'　 /　'+phaseLabel(j)+'</p>':'')+[carrierSite,customsSite,roadSite,fxSite,gateSite,hubSite][i](j)+'<hr><small>'+hint(j)+'</small></div></section>'
}
function carrierSite(j){
 if(j.trip)return flightFields(j)+'<div class="paper">'+esc(details(j))+'</div>'+B('터미널 조회','visit(4)')+' '+B('ERP 연결 내역','openRef("'+j.ref+'")')
 return schedules(j)
}
function customsSite(j){
 let ok=j.imp&&['release','delivery','empty','bill','invoice','done'].includes(j.phase)
 return table(['처리 구분','처리 현황'],[['적하목록',j.edi?'접수 완료':'접수 전'],[j.imp?'입항':'출항',j.imp?ok?'도착':'대기':j.phase=='pre'||j.phase=='bill'||j.phase=='invoice'||j.phase=='done'?'출발':'대기'],[j.imp?'수입신고':'수출서류',j.imp?ok?'수리':'심사 전':j.houseLink?'등록 완료':'미등록']])+(ok?j.customs?'수리 확인 완료　'+B(j.a?'공항 창고':'D/O 신청','visit('+(j.a?4:5)+')'):B('수리 내역 확인 및 ERP 반영','recordCustoms()','primary'):'')
}
function recordCustoms(){let j=cur('web');if(j.phase!='release')return;j.customs=stamp(now());j.history.push(j.customs+' · 통관 수리 확인');refresh()}
function fxSite(){return '<h2>'+dayDate(S.day)+' · USD / KRW</h2><div class="fx">₩ 1,400.00</div><p>이번 연습의 고정환율입니다.</p><input type="number" placeholder="USD" oninput="this.nextElementSibling.textContent=num(Math.round(this.value*1400))+&quot; 원&quot;"> <b>0 원</b>'}
function gateSite(j){
 if(!j.trip)return '부킹 확정 후 조회할 수 있습니다.'
 let html=flightFields(j),e=j.entry
 if(j.container)html+='<div class="paper">'+j.container+'　 /　'+j.seal+(j.free?'\n반납 기한　'+dayDate(j.free):'\n화물·고정재 '+j.kg+' kg　+　컨테이너 자체중량 2,200 kg')+'</div>'
 if(j.imp){
 if(j.phase=='empty')return html+B('공컨테이너 반납 확인','returnBox()','primary')
 if(j.returned)return html+'반납 완료　'+j.returned
 if(!j.a)return html+(j.cleared?'인도 신청 완료':B('D/O 조회','visit(5)'))
 if(j.phase!='release'||j.wait)return html+(j.cleared?'인도 요청 완료':'하기 및 창고 입고 대기')
 return html+'<h3>보세창고 A · 입고 '+j.qty+' CTN</h3>'+input(j,'received','검수 수량')+B('인도 요청','releaseCargo()','primary')
 }
 if(j.gate)return html+'반입 확인 완료　'+j.gate+'　'+B('서류 작성','openRef("'+j.ref+'",2)')
 if(!j.pickup)return html+B('픽업 먼저 등록','openRef("'+j.ref+'",7)')
 if(j.road?.end>now())return html+'<p>'+stamp(j.road.end)+' 터미널 도착 예정 · 차량 도착 후 반입 가능합니다.</p>'
 return html+'<p>반입·서류 마감 '+stamp(cutoff(j))+'</p>'+(j.a?'실중량 '+j.kg+' kg · 부피 '+j.cbm+' CBM　'+input(j,'cw','예약 과금중량 KG'):j.container?input(j,'sealCheck','Seal No.')+input(j,'vgm','VGM KG'):'CFS 입고 내역　'+j.qty+' CTN　'+input(j,'received','대조 수량'))+B('반입 확인','verifyGate()','primary')
}
function verifyGate(){
 let j=cur('web'),e=j.entry
 if(j.phase!='docs'||!j.pickup||j.gate)return
 if(j.road?.end>now()||now()>cutoff(j))return toast('도착 예정 시각과 마감을 확인하세요.')
 if(j.a&&+e.cw!=j.weight)return problemAt(j,'gate','실중량과 부피중량 중 큰 값을 kg 단위로 올림하세요.')
 if(j.container&&(e.sealCheck?.trim()!=j.seal||+e.vgm!=j.kg+2200))return problemAt(j,'gate','봉인번호와 컨테이너 자체중량 포함 총중량을 확인하세요.')
 if(!j.container&&!j.a&&+e.received!=j.qty)return problemAt(j,'gate','CFS 입고 수량과 포장명세서를 대조하세요.')
 corrected(j,'gate');j.gate=stamp(now());j.history.push(j.gate+' · 반입 확인');refresh()
}
function hubSite(j){
 let html='<h3>화물별 전자문서</h3>'+table(['Master','House','적하목록'],[[j.masterLink||'—',j.houseLink||'—',j.edi?'접수':'대기']])
 if(j.imp&&!j.a&&j.phase=='release'&&!j.wait)html+=B('D/O 발급 신청','releaseCargo()','primary')
 if(j.imp&&j.cleared&&j.phase!='release')html+=B('인도지시서 저장','saveOrder()')
 return html+documentList(j)
}
function saveOrder(){let j=cur('web');keep(file(j,'Delivery Order',details(j)+'\nRelease to   '+j.client));refresh();toast('내 문서에 저장했습니다.')}
function releaseCargo(){
 let j=cur('web')
 if(!j.customs)return toast('통관 조회에서 수리 내역을 먼저 확인하세요.','visit(1)')
 if(j.a&&+j.entry.received!=j.qty)return problemAt(j,'gate','입고 수량을 확인하세요.')
 if(j.phase!='release'||j.wait)return
 corrected(j,'gate');j.cleared=true;later(j,'delivery',15);refresh();toast('인도 신청을 접수했습니다.')
}
function returnBox(){let j=cur('web');if(j.phase!='empty')return;j.returned=stamp(now());j.history.push(j.returned+' · 공컨테이너 반납');move(j,'bill');refresh()}
