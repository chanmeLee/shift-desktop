const job=ref=>S.jobs.find(j=>j.ref==ref)||S.jobs[0],cur=k=>job(selected[k]??=S.jobs[0].ref)
function pick(k){return '<select onchange="selected[&quot;'+k+'&quot;]=this.value;draw(&quot;'+k+'&quot;)">'+S.jobs.map(j=>'<option value="'+j.ref+'" '+(j==cur(k)?'selected':'')+'>'+j.ref+' · '+j.client+'</option>').join('')+'</select>'}
function table(head,rows){return '<table><tr>'+head.map(s=>'<th>'+s+'</th>').join('')+'</tr>'+rows.map(a=>'<tr>'+a.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</table>'}
function download(id,field){keep(S.mail.find(m=>m.id==id)[field]);draw('files');toast('내 문서에 저장했습니다.','launch("files")')}
function readMail(id){openMessage(id)}
function mailFor(ref){selected.sent=false;launch('mail');readMail(S.mail.find(m=>!m.sent&&m.ref==ref).id)}
function ask(i){let j=cur('chat');talk(j.ref+' · '+['이 건은 어떻게 진행할까요?','운임 계산 방법이 궁금합니다.','서류는 어떻게 보내나요?'][i],true);S.events.push({msg:j.ref+' · '+[hint(j),j.container?'컨테이너 1대 기준입니다.':j.a?'이 건은 실중량과 CBM × 1,000 ÷ 6을 비교해서 큰 값을 kg 단위로 올림해요.':'이 건은 총중량(톤)과 CBM 중 큰 값이 RT예요.','ERP에서 발행하면 내 문서에 저장돼요. 같은 REF의 메일에서 파일을 첨부하세요.'][i],t:now()+3});refresh()}
function grid(j){return table(['코드','단가','수량','통화','원화 매입'],j.lines.map(([k,p,q,c])=>[k,num(p),q,c,num(Math.round(p*q*(c=='USD'?1400:1)))]).concat(j.trip?.delta?[['편별 조정','—',1,'KRW',num(j.trip.delta)]]:[],j.road?[['TR1',j.road.car,j.road.count,'KRW',num(j.road.amount)]]:[]))+'<b>매입 합계　₩ '+num(j.cost)+'</b>　USD/KRW 1,400'}
function input(j,k,l){
 let road=['from','to','roadNote'].includes(k)
 return '<label>'+l+' <input autocomplete="off" data-field="'+j.ref+'-'+k+'" value="'+esc(j.entry[k])+'" oninput="job(&quot;'+j.ref+'&quot;).entry[&quot;'+k+'&quot;]=this.value;save()'+(road?';syncRoad(this)':'')+'"></label>'
}
function reg(){let j=cur('erp');if(!['rate','inbound'].includes(j.phase)||j.wait)return toast(hint(j))
if(j.registered||!validate(j,'cargo'))return
if(j.entry.customer?.trim().toUpperCase()!=customer(j))return problemAt(j,'customer','의뢰 업체와 거래처 코드가 일치하지 않습니다.')
corrected(j,"customer");j.customer=customer(j);j.registered=true;selected.tab=j.imp?2:1;refresh();toast('화물 등록 완료')}
function issue(j,p,title,body){j.out=file(j,title,body);keep(j.out);move(j,p);refresh();toast(title+' 저장 완료 · '+hint(j))}
function edi(go){let j=cur('erp');if(j.phase!='edi'||j.wait)return toast(hint(j));if(j.entry.master?.trim()!=j.master||j.entry.dir!=(j.imp?'IN':'OUT')){problemAt(j,'ediHeader');j.ready=false;ediRecord(j,'오류 · Master 또는 IN/OUT 확인');refresh();return toast('Master 번호와 IN / OUT 구분을 확인하세요.')}
corrected(j,'ediHeader');if(!validate(j,'manifest'))return
if(!j.imp&&now()>cutoff(j)){missed(j);refresh();return}
if(go&&!j.ready)return toast('먼저 자료를 생성하세요.');ediRecord(j,go?'접수 완료':'자료 생성');j.ready=true;if(go){j.edi=true;move(j,'transit');checkTrip(j)}refresh();toast(go?'전송 성공 · '+hint(j):'자료 생성 완료')}
function bill(){let j=cur('erp');if(j.phase!='bill'||j.wait)return toast(hint(j));if(!validate(j,'billing'))return;issue(j,'invoice','Invoice',j.client+'\nTotal   KRW '+num(j.sale))}

function book(i){let j=cur('web');if(j.imp||j.wait||j.phase!='approved')return toast('화주의 부킹 승인이 필요합니다.');let s=trips(j)[i];if(!s||unavailable(j,s))return toast('적재량과 납기를 확인하세요.');j.trip=s;j.cost+=s.delta;j.history.push(stamp(now())+' · '+s.name+' 예약 요청');later(j,'docs',18);refresh();toast('예약 접수 · 이메일로 확정서가 도착합니다.')}
function calc(v){let a=$('#screen');if(v=='C')a.value='';else if(v=='←')a.value=a.value.slice(0,-1);else if(v=='='){try{if(!/^[0-9+*/.() -]+$/.test(a.value)||a.value.includes('**'))throw Error();let n=Function('return ('+a.value+')')();if(!Number.isFinite(n))throw Error();a.value=+n.toFixed(8)}catch{toast('수식을 확인하세요.')}}else a.value+=v}
const apps={
erp,web:portal,
chat:chatPanel,calendar:calendarPanel,
sheet:()=>'<div class="pad coach"><b>운임표</b>　'+pick('sheet')+easyRates(cur('sheet'))+'</div>',
memo:()=>'<textarea style="width:100%;height:99%;background:#fff9d8" placeholder="자동 저장되는 업무 메모" oninput="S.notes=this.value;save()">'+esc(S.notes)+'</textarea>',
calc:()=>'<div class="pad"><input id="screen" style="width:100%;font-size:24px;text-align:right" onkeydown="if(event.key===&quot;Enter&quot;)calc(&quot;=&quot;)"><hr><div class="tiles">'+Array.from('C()←789/456*123-0.=+').map(v=>B(v,'calc("'+v+'")')).join('')+'</div><hr>화물 계산 · '+pick('calc')+'<p>'+cur('calc').weight+' '+cur('calc').unit+' / '+cur('calc').cbm+' CBM</p></div>',
help:()=>beginnerHelp(cur('help'))
}
document.addEventListener('keydown',e=>{if(!playing||$('#modal').open)return;let w=Array.from(document.querySelectorAll('.win:not([hidden])')).sort((a,b)=>b.style.zIndex-a.style.zIndex)[0];if(w?.id==='erp')erpKey(e)})

// Short instructions use the same job and current stage as the operating screens.
function guideOpen(k,ref){
 selected[k]=ref;launch(k);draw(k)
 let pane=$('#'+k+' .body');if(pane)pane.scrollTop=0
}
function guideMail(id){
 selected.query='';selected.box=0;launch('mail');openMessage(id)
}
function nextGuide(j){
 const p=j.phase,erp=t=>'openRef("'+j.ref+'",'+t+')',web=t=>'visit('+t+',"'+j.ref+'")'
 const wait=[j.wait?'상대방의 답장이나 작업 완료를 기다려요':'다음 소식을 기다려요',[hint(j),'시간을 빨리 보내려면 작업표시줄의 ▶| 를 누르세요. 다른 건의 소식이 먼저 올 수도 있어요.'],'일정 확인','launch("calendar");draw("calendar")']
 if(j.wait||p==='transit')return wait
 if(p==='done'||p==='lost')return [p==='done'?'입금까지 끝났어요':'이번 의뢰는 여기서 끝났어요',[p==='done'?'완료 카드에서 처리 기간과 이익을 확인하세요.':'위에서 다른 화물을 골라 주세요.'],'처리 이력 보기',erp(5)]
 let q=choices(j),m=S.mail.find(x=>x.ref===j.ref&&!x.sent)
 if(q&&m&&p!=='delivery'){
  let action=m.person===q.to?'답장':'업무 메일 · '+q.to
  return [q.title,[p==='new'?'메일에서 출발지와 도착지를 확인하고 첨부파일 이름을 눌러 내용을 보세요.':'이 건의 받은 메일을 여세요.','「'+action+'」을 누르고 받는 사람이 '+q.to+'인지 확인하세요.',q.need?'문구를 고른 뒤 「내 문서에서 첨부」에서 '+q.need+'_'+j.ref+'.pdf를 선택하고 보내세요.':'문구를 하나 골라 보내세요. 답장이 오면 안내가 바뀝니다.'],'받은 메일 열기','guideMail('+m.id+')']
 }
 if(['rate','inbound'].includes(p)&&!j.registered)return ['서류를 보고 화물을 등록하세요',['「거래처 조회」에서 '+j.client+'을 찾아 선택하세요.','의뢰 메일의 PO는 주문번호예요. 상업송장(Commercial Invoice)에서 송장 번호와 거래 조건을 찾고, 낱개 수량(EA)에 달러 단가를 곱해 총액을 적으세요.',(j.imp?'선적 사전 안내서(Pre-alert)':'포장명세서(Packing List)')+'에서 박스 수(CTN), 총중량(kg), 부피(CBM)를 찾아 적고 「자료저장」을 누르세요.'],'화물 등록 열기',erp(0)]
 if(p==='rate')return ['고객에게 제시할 가격을 정하세요',['아래 「이 화물 운임표」에서 항목별 판매 단가 범위를 확인하세요.','ERP에서 각 줄의 판매 단가만 입력하세요. 수량과 환율은 자동으로 계산돼요.','결제 조건을 선택하고 「견적서 저장」을 누르세요. 저장 후 이메일로 보내야 해요.'],'견적 작성 열기',erp(1)]
 if(p==='approved')return ['선적할 편을 예약하세요',['도착 희망일 '+dayDate(dueDay(j))+' 안에 도착할 수 있는 편을 찾으세요.','남은 적재 공간과 비용을 비교한 뒤 예약하세요. 확정서는 메일로 와요.'],'운송사 열기',web(0)]
 if(p==='delivery'||p==='docs'&&!j.pickup){
  let slot=j.windowAgreed==='morning'?'낮 12시 전':j.windowAgreed==='afternoon'?'낮 12시부터 오후 6시 전':'희망 시간에'
  return [j.imp?'배송 차량을 예약하세요':'화물을 실어 갈 차량을 예약하세요',['운송사와 차종, 대수를 골라요. 무게와 부피가 모두 차량 한도 안에 들어야 해요.',j.imp?'상차는 차에 싣는 시각이에요. 화주에게 '+slot+' 도착하도록 화살표 오른쪽 도착 시각을 보세요.':'터미널 마감 전에 도착할 수 있는 상차 시각을 선택하세요.','화면 위 운송 구간을 보고 상차지와 하차지를 입력한 뒤 「배차 요청서 발행」을 누르세요.'],'배차센터 열기',web(2)]
 }
 if(p==='docs'&&!j.gate)return j.road?.end>now()?wait:['터미널에 들어온 화물을 확인하세요',[hint(j),'입력하고 반입을 확인하면 운송장 작성으로 넘어가요.'],'터미널 열기',web(4)]
 if(p==='inbound'||p==='docs')return [j.imp?'도착 안내서를 만드세요':'운송장을 작성하세요',[
  j.masterLink?'운송사 번호가 연결됐어요. 아래 House 서류를 작성하세요.':(j.imp?'Pre-alert':'예약 확정서')+'의 Master 번호를 넣고 「공통 정보 조회」를 누르세요.',
  'Marks & Nos.는 박스에 적힌 식별 표시예요. 첫 의뢰 메일 아래쪽의 Marks 값을 옮겨 적으세요. REF는 게임 속 관리번호예요.',
  'Shipper는 보내는 회사, Consignee는 받는 회사예요. ETD는 출발일, ETA는 도착일이에요. 날짜는 01/06처럼 적으세요.',
  j.imp?'Pre-alert의 House 번호를 확인하고 「House 등록 및 A/N 발행」을 누르세요. A/N은 화주에게 보낼 도착 안내서예요.':'초안을 검토하고 House 서류를 발행하세요.'],'서류 작성 열기',erp(2)]
 if(p==='edi')return ['화물 정보를 전송하세요',['운송사 번호(Master)와 회사에서 등록한 운송장 번호(House)를 구분해 적으세요.','구분은 '+(j.imp?'수입 IN':'수출 OUT')+'이에요. 박스 수와 실제 총중량을 확인하세요.',j.ready?'자료가 생성됐어요. 「모의 전송」을 누르세요.':'「자료생성」을 누른 다음 「모의 전송」까지 눌러야 끝나요.'],'통합 EDI 열기',erp(3)]
 if(p==='release')return !j.customs?['통관이 끝났는지 확인하세요',['통관 조회 화면에서 수입 신고가 처리됐는지 확인하고 수리 내역을 반영하세요.'],'통관 조회 열기',web(1)]:['화물을 넘겨받을 준비를 하세요',[j.a?'창고 입고 수량을 보고 검수 수량을 적은 뒤 「인도 요청」을 누르세요.':'문서센터에서 「D/O 발급 신청」을 누르세요. D/O는 화물을 넘겨주라는 지시서예요.'],'인도 신청 열기',web(j.a?4:5)]
 if(p==='empty')return ['빈 컨테이너를 반납하세요',['터미널에서 「공컨테이너 반납 확인」을 누르면 비용을 청구할 수 있어요.'],'터미널 열기',web(4)]
 if(p==='bill')return ['고객에게 청구할 금액을 확인하세요',['청구관리 위쪽의 매출처 코드와 House 번호를 해당 칸에 옮기세요.','청구 총액에는 확정 매출을 원화로 적으세요. 이익은 여기서 비용을 뺀 금액이에요.','「청구서 발행」을 누른 뒤 이메일로 보내세요.'],'청구관리 열기',erp(4)]
 return ['진행 상황을 확인하세요',[hint(j)],'관련 업무 열기',erp(6)]
}
function beginnerHelp(j){
 const [title,steps,label,action]=nextGuide(j)
 const src=S.mail.find(x=>x.ref===j.ref&&!x.sent&&x.extra)
 return '<div class="pad coach"><b>업무 매뉴얼</b>　'+pick('help')+'<div class="lesson"><small>'+role(S.mode)+'　·　'+esc(j.route)+'</small><h2>'+esc(title)+'</h2><ol>'+steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>'+B(label,action,'primary')+' '+(src&&action!=='guideMail('+src.id+')'?B('첫 의뢰 메일','guideMail('+src.id+')'):'')+' '+B('이 화물 운임표','guideOpen("sheet","'+j.ref+'")')+'</div>'+
 '<details><summary>전체 순서 보기</summary><p>'+(j.imp?'메일 회신 → 화물 등록 → 도착 안내서 작성과 발송 → 전자 신고 → 통관 확인 → 인도 신청 → 배송 → 청구와 입금':'메일 회신 → 화물 등록 → 견적과 협상 → 예약 → 배차와 반입 → 운송장 작성 → 전자 신고 → 출발 안내 → 청구와 입금')+'</p></details>'+
 '<details><summary>기본 조작과 저장 방법</summary><p>앱은 더블클릭으로 열어요. 창 위의 ◧와 ◨로 서류와 ERP를 나란히 놓을 수 있어요. SHIFT 메뉴에서 저장, 부서 전환, 퇴근을 할 수 있어요.</p></details>'+faq(j)+'</div>'
}
