const job=ref=>S.jobs.find(j=>j.ref==ref)||S.jobs[0],cur=k=>job(selected[k]??=S.jobs[0].ref)
function pick(k){return '<select onchange="selected[&quot;'+k+'&quot;]=this.value;draw(&quot;'+k+'&quot;)">'+S.jobs.map(j=>'<option value="'+j.ref+'" '+(j==cur(k)?'selected':'')+'>'+j.ref+' · '+j.client+'</option>').join('')+'</select>'}
function table(head,rows){return '<table><tr>'+head.map(s=>'<th>'+s+'</th>').join('')+'</tr>'+rows.map(a=>'<tr>'+a.map(s=>'<td>'+s+'</td>').join('')+'</tr>').join('')+'</table>'}
function attach(f,field='attachment'){return f?B('↓ '+esc(f.name),'download('+selected.mid+',"'+field+'")'):''}
function download(id,field){keep(S.mail.find(m=>m.id==id)[field]);draw('files');toast('내 문서에 저장했습니다.','launch("files")')}
function readMail(id){selected.mid=id;let m=S.mail.find(m=>m.id==id);m.read=true;selected.reply=null;selected.file='';selected.compose=false;save();clock();draw('mail')}
function compose(id){readMail(id);selected.compose=true;draw('mail')}
function mailFor(ref){selected.sent=false;launch('mail');readMail(S.mail.find(m=>!m.sent&&m.ref==ref).id)}
function mailbox(){
let list=S.mail.filter(m=>m.sent==!!selected.sent),m=list.find(x=>x.id==selected.mid),j=m&&job(m.ref),q=m&&choices(j)
let side='<div class="row">'+['받은메일','보낸메일'].map((t,i)=>B(t,'selected.sent='+i+';selected.mid=null;draw("mail")',i==+!!selected.sent?'primary':'')).join('')+'</div><input style="width:100%;margin:10px 0" placeholder="검색 · 업체 또는 REF" oninput="this.parentElement.querySelectorAll(&quot;.list&quot;).forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(this.value.toLowerCase()))">'+list.map(x=>B((x.read?'':'🔵 ')+x.person+'<br>'+x.sub+'<br><small>'+x.ref+' · '+x.time+'</small>','readMail('+x.id+')','list '+(m==x?'sel':''))).join('')
let body='<h2>SHIFT Mail</h2>왼쪽에서 메일을 선택하세요.'
if(m){
body='<small>'+m.ref+'　'+m.time+'</small><h2>'+m.sub+'</h2><b>'+(m.sent?'받는 사람':'보낸 사람')+'　'+m.person+'</b><hr><p>'+esc(m.body)+'</p>'+attach(m.attachment)+attach(m.extra,'extra')+'<hr>'+B('관련 업무 열기','openRef("'+j.ref+'",'+(j.phase=='rate'&&j.registered?1:0)+')')+' '
body+='<details><summary>이 화물의 메일 기록</summary>'+S.mail.filter(x=>x.ref==j.ref).map(x=>'<p>'+x.time+'　'+(x.sent?'→ ':'← ')+esc(x.person)+'　'+esc(x.sub)+'<br>'+esc(x.body)+'</p>').join('')+'</details>'
if(q&&!selected.compose)body+=B(q.to==m.person?'답장':'새 메일 · '+q.to,'compose('+m.id+')','primary')
else if(q){body+='<b>받는 사람　'+q.to+'　/　'+q.title+'</b>'+q.c.map((t,i)=>B(t,'selected.reply='+i+';draw("mail")','choice '+(selected.reply===i?'sel':''))).join('')+'<select id="attach" onchange="selected.file=this.value"><option value="">첨부파일 선택 · 내 문서</option>'+S.files.map(f=>'<option '+(selected.file==f.name?'selected':'')+'>'+esc(f.name)+'</option>').join('')+'</select> '+B('보내기','dispatch()','primary')+' '+B('취소','readMail('+m.id+')')}
else body+='<p class="muted">'+hint(j)+'</p>'
}
return '<div class="split"><aside class="side">'+side+'</aside><div class="main">'+body+'</div></div>'
}
function dispatch(){let m=S.mail.find(x=>x.id==selected.mid),j=job(m.ref)
if(selected.reply==null)return toast('회신 문장을 선택하세요.')
if(j.phase=='quote'&&j.sale<policy(j).floor){move(j,'rate');refresh();return toast('배차 원가를 포함해 재견적하세요.')}
send(j,selected.reply,S.files.find(x=>x.name==selected.file));selected.compose=false;selected.file='';selected.reply=null;refresh();toast('전송 완료 · 보낸메일함에 저장했습니다.')}
function ask(i){let j=cur('chat');talk(j.ref+' · '+['이 건은 어떻게 진행할까요?','운임 계산 방법이 궁금합니다.','서류는 어떻게 보내나요?'][i],true);S.events.push({msg:j.ref+' · '+[hint(j),j.container?'컨테이너 1대 기준입니다.':j.a?'이 건은 실중량과 CBM × 1,000 ÷ 6을 비교해서 큰 값을 kg 단위로 올림해요.':'이 건은 총중량(톤)과 CBM 중 큰 값이 RT예요.','ERP에서 발행하면 내 문서에 저장돼요. 같은 REF의 메일에서 파일을 첨부하세요.'][i],t:now()+3});refresh()}
function grid(j){return table(['코드','단가','수량','통화','원화 매입'],j.lines.map(([k,p,q,c])=>[k,num(p),q,c,num(Math.round(p*q*(c=='USD'?1400:1)))]).concat(j.trip?.delta?[['편별 조정','—',1,'KRW',num(j.trip.delta)]]:[],j.road?[['TR1',j.road.car,j.road.count,'KRW',num(j.road.amount)]]:[]))+'<b>매입 합계　₩ '+num(j.cost)+'</b>　USD/KRW 1,400'}
function input(j,k,l){
 let road=['from','to','roadNote'].includes(k)
 return '<label>'+l+' <input autocomplete="off" data-field="'+j.ref+'-'+k+'" value="'+esc(j.entry[k])+'" oninput="job(&quot;'+j.ref+'&quot;).entry[&quot;'+k+'&quot;]=this.value;save()'+(road?';syncRoad(this)':'')+'"></label>'
}
function reg(){let j=cur('erp');if(!['rate','inbound'].includes(j.phase)||j.wait)return toast(hint(j))
if(j.registered||!validate(j,'cargo'))return
if(j.entry.customer?.trim().toUpperCase()!=customer(j))return toast('의뢰 업체와 거래처 코드가 일치하지 않습니다.')
j.customer=customer(j);j.registered=true;selected.tab=j.imp?2:1;refresh();toast('화물 등록 완료')}
function issue(j,p,title,body){j.out=file(j,title,body);keep(j.out);move(j,p);refresh();toast(title+' 저장 완료 · '+hint(j))}
function edi(go){let j=cur('erp');if(j.phase!='edi'||j.wait)return toast(hint(j));if(j.entry.master?.trim()!=j.master||j.entry.dir!=(j.imp?'IN':'OUT')){j.ready=false;ediRecord(j,'오류 · Master 또는 IN/OUT 확인');refresh();return toast('Master 번호와 IN / OUT 구분을 확인하세요.')}
if(!validate(j,'manifest'))return
if(!j.imp&&now()>cutoff(j)){missed(j);refresh();return}
if(go&&!j.ready)return toast('먼저 자료를 생성하세요.');ediRecord(j,go?'접수 완료':'자료 생성');j.ready=true;if(go){j.edi=true;move(j,'transit');checkTrip(j)}refresh();toast(go?'전송 성공 · '+hint(j):'자료 생성 완료')}
function bill(){let j=cur('erp');if(j.phase!='bill'||j.wait)return toast(hint(j));if(!validate(j,'billing'))return;issue(j,'invoice','Invoice',j.client+'\nTotal   KRW '+num(j.sale))}

function book(i){let j=cur('web');if(j.imp||j.wait||j.phase!='approved')return toast('화주의 부킹 승인이 필요합니다.');let s=trips(j)[i];if(!s||unavailable(j,s))return toast('적재량과 납기를 확인하세요.');j.trip=s;j.cost+=s.delta;j.history.push(stamp(now())+' · '+s.name+' 예약 요청');later(j,'docs',18);refresh();toast('예약 접수 · 이메일로 확정서가 도착합니다.')}
function calc(v){let a=$('#screen');if(v=='C')a.value='';else if(v=='←')a.value=a.value.slice(0,-1);else if(v=='='){try{if(!/^[0-9+*/.() -]+$/.test(a.value)||a.value.includes('**'))throw Error();let n=Function('return ('+a.value+')')();if(!Number.isFinite(n))throw Error();a.value=+n.toFixed(8)}catch{toast('수식을 확인하세요.')}}else a.value+=v}
const apps={
mail:mailbox,erp,web:portal,
chat:chatPanel,calendar:calendarPanel,
files:()=>'<div class="pad"><h2>내 문서　/　다운로드</h2>'+(S.files.map((f,i)=>B('▤　'+esc(f.name),'preview('+i+')','list')).join('')||'메일의 첨부파일을 내려받으면 여기에 표시됩니다.')+'</div>',
sheet:()=>'<div class="pad">'+pick('sheet')+rateGuide(cur('sheet'))+'</div>',
memo:()=>'<textarea style="width:100%;height:99%;background:#fff9d8" placeholder="자동 저장되는 업무 메모" oninput="S.notes=this.value;save()">'+esc(S.notes)+'</textarea>',
calc:()=>'<div class="pad"><input id="screen" style="width:100%;font-size:24px;text-align:right" onkeydown="if(event.key===&quot;Enter&quot;)calc(&quot;=&quot;)"><hr><div class="tiles">'+Array.from('C()←789/456*123-0.=+').map(v=>B(v,'calc("'+v+'")')).join('')+'</div><hr>화물 계산 · '+pick('calc')+'<p>'+cur('calc').weight+' '+cur('calc').unit+' / '+cur('calc').cbm+' CBM</p></div>',
help:()=>'<div class="pad"><h2>신입사원 업무 매뉴얼</h2>'+pick('help')+'<div class="paper">'+hint(cur('help'))+'</div>'+faq(cur('help'))+'<h3>01　업무 시작</h3><p>바탕화면 아이콘을 두 번 클릭하세요. 메일을 열어 첨부를 내 문서에 저장하고, 문장을 골라 보내세요. ▶| 버튼은 다음 소식까지 시간을 넘깁니다. SHIFT 메뉴에서 저장하거나 퇴근할 수 있어요.</p><h3>02　화물 처리</h3><p>수출은 Packing List, 수입은 Pre-alert를 참고하세요. Commercial Invoice의 수량에 단가를 곱해 물품 총액을 구하세요. ERP에서 업체를 조회하고 PO·품명·출발지·도착지·수량·중량·부피를 등록하면 다음 탭이 열립니다. 견적은 매입 합계에 원하는 이익을 더해 항목별 판매 단가로 입력하세요. 결제 조건을 선택하고, 부킹 확정 후 픽업을 등록하세요. 메일의 송장과 포장명세서를 대조하세요. 판매가는 최소 배차비도 포함해야 합니다. 픽업과 터미널 도착은 캘린더에서 확인하세요. 도착 후 반입을 확인하고 마감 전에 House와 EDI 전송까지 마치세요. 여러 건을 맡으면 창마다 REF 번호를 확인하세요.</p><h3>03　전송과 정산</h3><p>메일은 해당 건의 받은 편지에서 시작합니다. 발행한 서류는 내 문서에서 첨부하세요. EDI는 수출 OUT, 수입 IN으로 자료를 생성한 뒤 전송합니다. 운송 후 ERP 청구관리에서 확정된 금액을 입력하세요.</p><p>게임 속 절차는 연습용입니다. 실제 통관·세무 절차와 차이가 있습니다.</p></div>'
}
document.addEventListener('keydown',e=>{if(!playing||$('#modal').open)return;let w=Array.from(document.querySelectorAll('.win:not([hidden])')).sort((a,b)=>b.style.zIndex-a.style.zIndex)[0];if(w?.id=='erp'){if(['F3','F6'].includes(e.key)){e.preventDefault();e.key=='F3'?reg():bill()}if(e.key=='Enter'){let fields=Array.from(w.querySelectorAll('input'));fields[fields.indexOf(e.target)+1]?.focus()}}})
intro()
