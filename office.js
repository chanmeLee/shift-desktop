// All times are measured in working minutes from the first shift.
const team=['박지현 주임','김민석 대리','경리팀','수출입팀']
function capacity(d){return d<4?2:d<8?3:d<15?5:d<21?7:d<31?8:10}
function active(){return S.jobs.filter(j=>!['done','lost'].includes(j.phase))}
function scheduleDay(){
 planTeam()
 if(S.planned===S.day)return
 S.planned=S.day
 const at=(min,payload)=>{if(min>S.min)S.events.push({t:(S.day-1)*540+min,...payload})}
 if(!active().length||active().every(j=>j.phase=='transit')&&active().length<capacity(S.day))addJob()
 const vacant=capacity(S.day)-active().length
 for(let i=0;i<vacant;i++)at(75+Math.floor(330*i/vacant),{office:'order'})
 at(165,{office:'lunch'})
 at(300,{office:'check'})
 at(455,{office:'accounts'})
}
function migrate(){
 for(let j of S.jobs){
  j.po??='PO-'+j.ref
  if(j.trip&&j.trip.minute==null&&!j.imp)j.trip.minute=250
  if(!j.kind)j.kind=j.a?'AIR':'LCL'
  if(!j.entry)j.entry={}
  if(j.registered&&!j.customer)j.customer=customer(j)
  if(j.edi&&!j.ediLog)j.ediLog=[{time:'이전 기록',state:'접수 완료'}]
 }
 scheduleDay()
}
function officeEvent(e){
 if(e.office=='team')return activity(e.activity)
 if(e.office=='order'){if(active().length<capacity(S.day))addJob();return}
 if(e.office==='pollEnd'){
  if(S.poll?.day===S.day){
   let winner=menuItems()[S.poll.vote??0]
   talk('김민석 대리 · 투표 결과는 '+winner+'! 12시 10분 로비에서 만나요.'+(S.poll.vote==null?' 동률이라 첫 메뉴로 정했어요.':''),false,3)
  }
  return
 }
 if(e.office=='lunch'){
  S.poll={day:S.day};S.events.push({t:now()+15,office:'pollEnd'})
  talk('박지현 주임 · 오늘 점심 메뉴 골라 주세요! 정오에 마감해요.',false,3)
  talk('수출입팀 방에서 점심 투표 중이에요. 같이 가실래요?',false,1,'lunch')
 }else if(e.office=='accounts'){
  let j=active().find(x=>x.phase=='bill'||x.phase=='invoice')
  if(j)talk(j.client+' '+j.ref+' 건, 오늘 청구 진행 상황 공유 부탁드려요.',false,2,'account',j.ref)
 }else if(e.office=='check'){
  let j=active().find(x=>x.phase!='transit'&&!x.wait)
  if(j)talk(j.ref+' '+j.client+' 건 확인 중이죠? '+hint(j),false,3,'check',j.ref)
 }
}
function speak(x){return team[x.who||0]}
function chatPanel(){
 let room=selected.room||0,j=cur('chat'),msgs=S.chat.filter(x=>(x.who||0)==room)
 return '<div class="talk"><aside class="side"><b>SHIFT TALK</b>'+contacts(room)+'</aside><div class="pad chat">'+(msgs.map(x=>'<small>'+esc(x.mine?S.name:speak(x))+'　'+x.time+'</small><div class="bubble '+(x.mine?'mine':'')+'">'+esc(x.body)+'</div>').join('')||'아직 도착한 메시지가 없어요.')+(room===0?pick('chat')+['진행 방법 질문','운임 계산 질문','서류 발송 질문'].map((t,i)=>B(t,'ask('+i+')','choice')).join(''):'')+requests(room)+(room===3?teamBox():'')+'</div></div>'
}
function roomOpen(i){selected.room=i;S.chat.forEach(x=>{if((x.who||0)==i)x.unread=false});S.unread=S.chat.some(x=>x.unread);draw('chat');save();clock()}
function answerOffice(index,i,t){
 let x=S.chat[index];if(!x||x.answered||x.day&&x.day!==S.day)return
 x.answered=true;talk(t,true,x.who)
 if(x.options){
  let [,reply,focus]=x.options[i]
  if(focus){S.priority=focus;job(focus).history.push(stamp(now())+' · 아침 회의 우선 처리 건')}
  if(x.ref)job(x.ref).history.push(stamp(now())+' · '+speak(x)+' 회신 · '+t)
  S.events.push({t:now()+4,who:x.who,msg:reply});refresh();return
 }
 const j=job(x.ref)
 let reply=x.prompt=='lunch'?(i?'네, 오후에 봐요!':'좋아요! 12시에 로비에서 봐요.'):x.prompt=='account'?(i?'네, 마감 전에 부탁드려요.':j.ref+' 건은 '+(j.phase=='done'?'입금 확인됐어요.':hint(j))):i?hint(j):'고마워요. 변경 사항 있으면 공유해 주세요.'
 S.events.push({t:now()+4,who:x.who,msg:reply});refresh()
}
function nextMilestone(j){
 if(j.trip&&!j.imp&&!j.wait&&['docs','edi'].includes(j.phase))return cutoff(j)+1
 if(!j.trip||j.phase!='transit'||j.wait)return Infinity
 return ((j.imp?j.trip.arr:j.trip.dep)-1)*540+(j.imp?(j.a?65:145):j.trip.minute??(j.a?65:145))
}
function advance(){
 let d=Math.min(...S.events.map(e=>e.t),...active().map(nextMilestone),S.day*540)-now()
 if(d>=540-S.min&&!confirm('오늘 예정된 소식이 없습니다. 퇴근하고 다음 근무일로 넘어갈까요?'))return
 tick(Math.max(0,d))
}
function calendarPanel(){
 let due=S.events.filter(e=>e.ref||e.office=='order').map(e=>[e.t,e.ref||'신규 의뢰',e.leg=='pickup'?'상차':e.leg=='arrived'?'터미널 도착':e.p=='bill'&&job(e.ref).imp?'배송 완료':e.ref?'회신 예정':'접수 예정'])
 for(let j of active()){
  let t=nextMilestone(j)
  if(isFinite(t))due.push(j.phase=='transit'?[t,j.ref,j.imp?'도착':'출발']:[t-1,j.ref,'반입·서류 마감'])
  if(j.free&&j.phase!='done'&&!j.returned)due.push([j.free*540-1,j.ref,'공컨테이너 반납 기한'])
 }
 return '<div class="pad"><h2>'+dayDate(S.day)+'　운송 일정</h2>'+(S.priority?'오늘 우선 처리　'+B(S.priority,'openRef("'+S.priority+'")')+'<hr>':'')+'진행 '+active().length+'건　/　담당 한도 '+capacity(S.day)+'건'+table(['예정 시각','REF','일정'],due.sort((a,b)=>a[0]-b[0]).map(([t,r,n])=>[stamp(t),r,n]))+table(['REF','거래처','운송','출발','도착','상태'],S.jobs.map(j=>[B(j.ref,'openRef("'+j.ref+'")'),j.client,j.kind,j.trip?dayDate(j.trip.dep):'—',j.trip?dayDate(j.trip.arr):'—',phaseLabel(j)]))+'</div>'
}
function openRef(ref,t=6){selected.ledger=false;selected.erp=ref;selected.tab=t;launch('erp');draw('erp')}
function phaseLabel(j){return j.wait?'회신 대기':({lost:'수주 종료',counter:'운임 협의',expired:'재예약 필요',new:'의뢰 접수',rate:'견적 입력',quote:'견적 송부',approved:'예약 가능',docs:'수출 서류',inbound:'수입 등록',notice:'도착 통지',edi:'적하목록',transit:'운송 중',pre:'선적 안내',release:'인도 신청',delivery:'배차',empty:'반납 확인',bill:'청구 등록',invoice:'청구 송부',done:'입금 완료',delay:'일정 변경'})[j.phase]}

function planTeam(){
 if(S.teamDay===S.day)return
 S.teamDay=S.day;S.priority=null
 for(let [at,activity] of [[6,'morning'],[105,'audit'],[245,'social'],[390,'desk'],[500,'handover']]){
  if(at>S.min)S.events.push({t:(S.day-1)*540+at,office:'team',activity})
 }
}
function teamRequest(who,question,options,ref){
 talk(question,false,who,'team',ref)
 Object.assign(S.chat.at(-1),{options,day:S.day})
}
function activity(kind){
 let j=active().at(-1)||S.jobs[0],ref=j.ref
 if(kind=='morning'){
  teamRequest(3,'아침 회의 전에 오늘 먼저 볼 건을 알려주세요.',(active().length?active():[j]).slice(0,3).map(x=>[x.client+' · '+x.ref,'좋아요. '+x.ref+' 건 진행 순서를 보내 드릴게요. '+hint(x),x.ref]))
 }else if(kind=='audit'||kind=='desk'){
  let values=[[j.qty,'CTN','포장 수량'],[j.kg,'KG','총중량'],[j.cbm,'CBM','부피'],[j.weight,j.unit,'과금 수량']]
  let [value,u,label]=values[(S.day-1+(kind=='desk'?2:0))%4]
  let choices=[value,value+1,Math.max(0,value-1)].map(v=>[+v.toFixed(3)+' '+u,v===value?'확인 고마워요. 이대로 대장에 옮길게요.':'원본에는 '+value+' '+u+'로 적혀 있어요. 같이 정정해 뒀어요.'])
  for(let n=0;n<(S.day+(kind=='desk'?1:0))%3;n++)choices.push(choices.shift())
  teamRequest(kind=='desk'?2:3,ref+' '+j.client+' 건 '+(kind=='desk'?'비용 대조 중이에요.':'창고에 전달할 자료를 보고 있어요.')+' '+label+'이 얼마였죠?',choices,ref)
 }else if(kind=='social'){
  let events=[
   ['커피 사러 내려가는데 뭐 드실래요?','아이스 아메리카노요.','저는 차로 부탁드려요.','커피는 책상 위에 뒀어요.','따뜻한 차는 탕비실에 있어요.'],
   ['신입 동료가 첫 부킹을 맡았대요. 뭐부터 같이 볼까요?','스케줄을 볼게요.','창고 반입을 볼게요.','도착 희망일과 운송사 일정을 같이 확인해 주세요.','좋아요. 반입 시간부터 역산해 배차하면 돼요.'],
   ['금요일 팀 모임 장소를 고르고 있어요.','분식집 어때요?','조용한 카페요.','떡볶이랑 튀김 시켜 둘게요.','창가 쪽으로 예약했어요.'],
   ['점심에 찍은 팀 사진, 어디에 둘까요?','회의실 게시판이요.','팀 앨범에 넣어요.','게시판에 붙였어요. 내일 한번 보세요!','앨범에 오늘 날짜로 넣어 뒀어요.']]
  let [q,a,b,c,d]=events[(S.day-1)%events.length]
  teamRequest(1,q,[[a,c],[b,d]])
 }else{
  teamRequest(3,ref+' 건 퇴근 전 인계 부탁해요. 내일 제가 뭘 보면 될까요?',[[phaseLabel(j)+' · 다음 업무 공유','인계받았어요. '+hint(j)],['내일 제가 이어서 볼게요.','네, 캘린더에 담당자로 남겨 둘게요.']],ref)
 }
}
function requests(room){
 return S.chat.map((m,i)=>{
  if(m.prompt==='lunch'&&S.min>=180)return ''
  if(m.who!==room||!m.prompt||m.answered||m.day&&m.day!==S.day)return ''
  let choices=m.options?.map(v=>v[0])||({lunch:['네, 같이 갈게요!','오늘은 따로 먹을게요.'],check:['네, 확인하고 있어요.','확인할 자료 좀 알려주세요.'],account:['진행 상태 공유드리겠습니다.','확인 후 다시 말씀드릴게요.']})[m.prompt]
  return '<div class="request"><small>답장 대기　'+m.time+'</small><p>'+esc(m.body)+'</p>'+(m.ref?B('ERP 열기','openRef("'+m.ref+'",0)'):'')+choices.map((t,n)=>B(esc(t),'answerOffice('+i+','+n+',this.textContent)','choice')).join('')+'</div>'
 }).join('')
}
