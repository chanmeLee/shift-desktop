// Desktop shell and persistent per-player preferences
Object.assign(names,{reader:'문서 미리보기',staff:'사내 포털'})
Object.assign(art,{terminal:'M2 21H22M4 20V4H19V7H7V20M16 7V12M12 12H21V18H12Z',truck:'M1 6H14V17H1ZM14 10H19L23 14V17H14M7 19a2 2 0 1 1-4 0a2 2 0 1 1 4 0M21 19a2 2 0 1 1-4 0a2 2 0 1 1 4 0',staff:'M2 4H22V21H2ZM8 8a3 3 0 1 0 .1 0M4 18Q8 12 12 18M14 10H20M14 14H19',reader:art.memo,hub:'M5 2H15L20 7V22H5ZM8 11H17M8 15H17M8 19H14'})
const tips={staff:'사원증 · 급여 · 공지 · 배경 설정',erp:'화물 등록부터 청구와 정산까지',web:'즐겨찾기와 물류 사이트',chat:'팀 대화와 점심 투표',mail:'거래처 메일과 첨부 서류',sheet:'매입 단가와 견적 기준',files:'저장한 서류와 발행 내역',terminal:'반입 내역 확인',truck:'차량과 픽업 시간 예약',hub:'전자문서와 D/O',air:'항공 스케줄과 예약',sea:'선박 스케줄과 예약',help:'업무 절차와 용어',calendar:'마감과 운송 일정',memo:'자동 저장 메모',calc:'화물과 운임 계산',track:'통관 상태 확인'}
const pins=['mail','chat','erp','files','web','staff']
function taskbar(){
 let ids=[...new Set([...pins,...Array.from(document.querySelectorAll('.win'),w=>w.id)])]
 $('.tasks').innerHTML=ids.map(k=>{let w=$('#'+k);return '<button title="'+names[k]+' · '+(tips[k]||'보기')+'" class="'+(w?(w.hidden?'running':'on'):'')+'" onclick="'+(w?'toggle':'launch')+'(&quot;'+k+'&quot;)">'+icon(k)+'</button>'}).join('')
}
function remember(w){
 if(innerWidth<=680||w.hidden)return
 let map=S.layouts??={},m=map[w.id]??={}
 m.snap=w.dataset.snap||''
 if(!m.snap)Object.assign(m,{x:w.offsetLeft,y:w.offsetTop,w:w.offsetWidth,h:w.offsetHeight})
 save()
}
function layout(w){
 if(innerWidth<=680)return
 let m=S.layouts?.[w.id]||{},a=innerWidth,b=innerHeight-48,s=m.snap
 w.dataset.snap=s||''
 w.classList.toggle('max',s==='max')
 if(s){Object.assign(w.style,{left:(s==='right'?a/2:0)+'px',top:'0px',width:s==='max'?'100%':'50%',height:'100%'});return}
 let width=Math.min(a,m.w||w.offsetWidth),height=Math.min(b,m.h||w.offsetHeight)
 Object.assign(w.style,{width:width+'px',height:height+'px',left:Math.max(0,Math.min(a-width,m.x??w.offsetLeft))+'px',top:Math.max(0,Math.min(b-height,m.y??w.offsetTop))+'px'})
}
function snap(w,s){
 if(!w.dataset.snap)remember(w)
 let m=(S.layouts??={})[w.id]??={}
 m.snap=s===w.dataset.snap?'':s;layout(w);save()
}
function bindWindow(w){
 w.insertAdjacentHTML('beforeend','<div class="resizer" title="크기 조절"></div>')
 let grip=w.lastElementChild
 grip.onpointerdown=e=>{
  if(w.dataset.snap||innerWidth<=680)return
  grip.setPointerCapture(e.pointerId)
  let dx=w.offsetWidth-e.clientX,dy=w.offsetHeight-e.clientY
  grip.onpointermove=v=>{
   w.style.width=Math.min(innerWidth-w.offsetLeft,v.clientX+dx)+'px'
   w.style.height=Math.min(innerHeight-48-w.offsetTop,v.clientY+dy)+'px'
  }
  grip.onlostpointercapture=()=>{grip.onpointermove=null;remember(w)}
 }
 let h=w.firstChild

 h.firstChild.insertAdjacentHTML('afterend',['left','right'].map((s,i)=>'<button title="'+(i?'오른쪽':'왼쪽')+' 분할 / 복원" onclick="snap(this.closest(&quot;.win&quot;),&quot;'+s+'&quot;)">'+(i?'◨':'◧')+'</button>').join(''))
 layout(w)
 h.onpointerdown=e=>{
  if(e.target.closest('button')||innerWidth<=680)return
  let x=e.clientX-w.offsetLeft,y=e.clientY-w.offsetTop,moved=false
  h.setPointerCapture(e.pointerId)
  h.onpointermove=v=>{
   if(!moved&&Math.hypot(e.clientX-v.clientX,e.clientY-v.clientY)<5)return
   if(w.dataset.snap){snap(w,w.dataset.snap);x=w.offsetWidth/2}
   moved=true
   w.style.left=Math.max(0,Math.min(innerWidth-w.offsetWidth,v.clientX-x))+'px'
   w.style.top=Math.max(0,Math.min(innerHeight-48-w.offsetHeight,v.clientY-y))+'px'
  }
  h.onpointerup=v=>{if(!moved)return
   let s=v.clientX<18?'left':v.clientX>innerWidth-18?'right':v.clientY<14?'max':''
   if(s)snap(w,s);else remember(w)
  }
  h.onlostpointercapture=()=>h.onpointermove=null
 }
 h.ondblclick=e=>{if(!e.target.closest('button'))snap(w,'max')}
 w.onpointerdown=()=>{w.style.zIndex=++z}
}
document.addEventListener('keydown',e=>{
 if(!playing||$('#modal').open)return
 if(e.altKey&&e.code==='Backquote'){
  e.preventDefault()
  let wins=[...document.querySelectorAll('.win')].sort((a,b)=>a.style.zIndex-b.style.zIndex)
  if(wins.length){let w=wins[0];w.hidden=false;w.style.zIndex=++z;w.tabIndex=-1;w.focus();tasks()}
 }
})
if(typeof window!='undefined')window.addEventListener('resize',()=>document.querySelectorAll('.win:not([hidden])').forEach(layout))
function wallpaper(){
 let i=S.wall||0
 scenery(i===1||!i&&S.mode[0]==='A')
 $('canvas').style.filter=i===3?'sepia(.55) saturate(1.6) hue-rotate(330deg)':i===4?'brightness(.53) hue-rotate(24deg)':''
}
function shutDown(){
 $('.toast')?.remove()
 $('#windows').innerHTML=''
 $('#root').innerHTML='<div class="bye"><div>▰ SHIFT<br><small>근무 기록을 저장하고 PC를 종료합니다…</small></div></div>'
 setTimeout(()=>{if(!playing&&S.closed&&$('.bye')){ $('.bye').innerHTML='<div>SHIFT　·　OFFLINE</div>';summaryDay()}},1300)
}

// Company life
const mottos=['서류 검토 중 · 급한 건 REF 주세요','부킹 문의는 마감 전까지','정산 문의는 청구번호와 함께','팀 공지와 점심 투표']
function portrait(i){
 let bg=['#c6e5fa','#c5e9d8','#ffdfb8','#ded6ff','#bde2eb'][i]
 return '<svg class="face" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="'+bg+'"/>'+(i===3?'<text x="8" y="30" font-size="16">팀톡</text>':'<path fill="'+(i%2?'#26416a':'#426b86')+'" d="M6 43Q24 20 42 43Q24 53 6 43"/><circle cx="24" cy="21" r="13" fill="#ffe0c6"/><path fill="'+(i===2?'#855339':'#263247')+'" d="'+(i%2?'M10 21Q8 3 24 6Q41 6 38 23L26 14L19 20L20 15Z':'M9 33Q3 6 24 5Q45 6 39 34L34 30L32 17L16 17L14 32Z')+'"/><path stroke="#392837" fill="none" stroke-width="2" d="M19 21v3m10-3v3m-8 4q3 3 6 0"/>'+(i===2?'<path stroke="#392837" fill="none" d="M14 20h9v6h-9zM25 20h9v6h-9z"/>':''))+'</svg>'
}
function presence(i){
 let t=S.min
 return i===3?'그룹':t>=525+i*5?'퇴근':(t>=180&&t<240||Math.floor(t/30)%7===i+2)?'자리 비움':'온라인'
}
function contacts(room){
 return team.map((n,i)=>B(portrait(i)+'<span>'+n+(S.chat.some(x=>x.unread&&x.who===i)?' ●':'')+'<small data-status="'+i+'">'+presence(i)+'</small><small>'+mottos[i]+'</small></span>','roomOpen('+i+')',room===i?'sel':'')).join('')
}
function updatePresence(){
 document.querySelectorAll('[data-status]').forEach(el=>{let i=+el.dataset.status;el.textContent=presence(i);el.style.color=['온라인','그룹'].includes(presence(i))?'#09784e':'#876036'})
}
function menuItems(){let a=['칼국수','돈가스','김치찌개','비빔밥','쌀국수'];return [0,1,2].map(i=>a[(S.day-1+i)%5])}
function tally(){return [0,1,2].map(i=>1+Number(i===S.poll?.vote))}
function vote(i){
 if(S.min>=180||S.poll?.day!==S.day)return toast('투표가 마감됐어요.')
 S.poll.vote=i;refresh()
}
function teamBox(){
 let p=S.poll
 return '<div class="poll">'+B('회사 공지 · 사원증','launch("staff")')+' '+B('팀에 인사하기','greet()')+(p?.day===S.day&&S.min<180?'<p>오늘 점심 · 12시 마감　('+tally().reduce((a,b)=>a+b)+'표)</p>'+menuItems().map((n,i)=>B(n+' '+tally()[i]+'표','vote('+i+')',p.vote===i?'primary':'')).join(' '):'')+'</div>'
}
function greet(){
 if(S.hello===S.day)return toast('오늘은 이미 인사했어요.')
 S.hello=S.day;talk('다들 오늘도 수고 많으세요!',true,3)
 S.events.push({t:now()+3,msg:'박지현 주임 · '+S.name+' 씨도요! 막히는 건 언제든 물어봐요.',who:3});refresh()
}
function notice(){
 return ['이번 주 금요일은 팀 자료 정리일입니다. 발행본을 확인해 주세요.','점심 메뉴 투표는 11시 45분부터 수출입팀 채팅방에서 진행합니다.','정산 전 협력사 청구액과 매입 금액을 대조해 주세요.','사내 교육 자료가 업무 매뉴얼에 있습니다.','주말 전 미결 건의 다음 일정을 확인해 주세요.'][(S.day-1)%5]
}
function officeNews(){
 if(S.newsDay!==S.day){S.newsDay=S.day
  if(S.day===1||S.day%5===1)talk('경리팀 · 이번 주 공지 확인 부탁드려요. '+notice(),false,3)
 }
 let date=dayDate(S.day),month=date.slice(0,2),d=+date.slice(3,5),year=new Date(2027,0,4+Math.floor((S.day-1)/5)*7+(S.day-1)%5).getFullYear()
 if(d>=25&&!(S.payMonths??={})[month+'-'+year]){
  S.payMonths[month+'-'+year]=true
  let title=year+'년 '+month+'월 급여명세서'
  mail({ref:'HR'},title,'안녕하세요. 경리팀입니다. 이번 달 급여 내역을 첨부했습니다.\n본인 확인 후 보관해 주세요.',{name:title+'_'+S.day+'.pdf',body:'SHIFT GLOBAL LOGISTICS · 모의 급여명세서\n'+S.name+' 사원 · '+role(S.mode)+'팀\n지급일 '+date+'\n\n기본급   2,700,000원\n식대      200,000원\n공제액    280,000원\n────────────────\n실지급액 2,620,000원\n\n게임용 가상 금액입니다.'},'경리팀')
 }
}
function staffPage(){
 return '<div class="pad staff"><div class="idcard"><b>SHIFT　/　GLOBAL LOGISTICS</b>'+portrait(4)+'<h2>'+esc(S.name)+' 사원</h2>'+role(S.mode)+'팀 · '+S.mode+'-2701<br>입사 2027.01.04　 DAY '+S.day+'<hr>EMPLOYEE ID　▌▌▍▌▏▎▌▌▍▎▏</div><h3>회사 공지　·　'+dayDate(S.day)+'</h3><p>'+notice()+'</p>'+B('팀 채팅 · 투표','launch("chat");roomOpen(3)')+'<h3>급여명세서</h3>'+(S.mail.filter(m=>m.ref==='HR').map(m=>B(m.sub,'launch("mail");readMail('+m.id+')')).join(' ')||'매월 25일 또는 다음 근무일에 이메일로 발송됩니다.')+'<h3>바탕화면 설정</h3>'+['부서 기본','공항','항구','노을','야간'].map((n,i)=>B(n,'S.wall='+i+';wallpaper();save();draw("staff")',(S.wall||0)===i?'primary':'')).join(' ')+'<p>Alt + &#96; 창 전환　·　창을 화면 끝으로 끌면 분할됩니다.</p></div>'
}

// Message folders, threads and resumable prewritten replies
const folders=['받은 편지함','중요 메일','읽지 않음','임시보관함','보낸 편지함','견적·협상','운송·부킹','서류·통관','청구·정산','사내']
function classify(m){
 return m.folder|| (m.ref==='HR'?9:/청구|정산|입금|invoice/i.test(m.sub)?8:/서류|통관|pre.alert|B\/L|AWB|EDI/i.test(m.sub)?7:/견적|비용|운임|예산|수주/.test(m.sub)?5:6)
}
function folderList(i){
 return S.mail.filter(m=>[!m.sent,m.star,!m.read,!!S.drafts?.[m.id],m.sent][i]??(classify(m)===i))
}
function switchBox(i){selected.box=i;selected.mid=null;selected.compose=false;selected.query='';draw('mail')}
function openMessage(id,restore=false){
 let m=S.mail.find(x=>x.id===id)
 if(!m)return
 if(!folderList(selected.box||0).includes(m))selected.box=m.sent?4:0
 selected.mid=id;m.read=true;selected.compose=restore&&!!S.drafts?.[id];save();clock();draw('mail')
 let pane=$('#mail .letter');if(pane)pane.scrollTop=0
}
function starMail(id){let m=S.mail.find(x=>x.id===id);m.star=!m.star;save();draw('mail')}
function draftFor(m,kind){
 let j=S.jobs.find(x=>x.ref===m.ref),q=j&&choices(j)
 let forward=kind==='전달',flow=!forward&&q&&(kind==='업무 메일'||q.to===m.person&&!m.sent)
 return {kind,to:forward?team[0]:flow?q.to:m.person,cc:kind==='전체 답장'?(m.cc||'수출입팀'):'',title:flow?q.title:(forward?'FW: ':'RE: ')+m.sub,
 flow:!!flow,stage:j?.phase,lines:flow?q.c:forward?['아래 메일 검토 부탁드립니다.','관련 자료 공유드립니다. 일정 확인 부탁드립니다.']:['메일 확인했습니다. 감사합니다.','확인 후 다시 연락드리겠습니다.'],file:''}
}
function startDraft(id,kind){
 let m=S.mail.find(x=>x.id===id),a=S.drafts??={}
 if(a[id]&&a[id].kind!==kind&&!confirm('기존 임시보관 내용을 새 작성 내용으로 바꿀까요?'))return
 if(a[id]?.kind!==kind)a[id]=draftFor(m,kind)
 selected.compose=true;save();draw('mail')
 $('#mail .compose')?.scrollIntoView({block:'nearest'})
}
function patchDraft(k,v){S.drafts[selected.mid][k]=v;save();draw('mail')}
function finishDraft(drop){
 if(drop)delete S.drafts[selected.mid]
 selected.compose=false;if(selected.box===3&&!drop)selected.box=0
 save();draw('mail')
}
function sendDraft(){
 let m=S.mail.find(x=>x.id===selected.mid),d=S.drafts[m.id],j=S.jobs.find(x=>x.ref===m.ref)
 if(d.i==null)return toast('보낼 문장을 선택하세요.')
 let f=S.files.find(x=>x.name===d.file),forward=d.kind==='전달'
 if(d.flow){
  let q=choices(j)
  if(!q||q.title!==d.title||q.to!==d.to||d.stage!==j.phase||q.c[d.i]!==d.lines[d.i])return toast('업무 단계가 변경됐어요. 초안을 삭제하고 최신 메일을 확인하세요.')
  if(j.phase==='quote'&&j.sale<policy(j).floor){move(j,'rate');refresh();return toast('배차 원가를 포함해 재견적하세요.')}
  send(j,d.i,f)
 }else{
  mail(j||{ref:m.ref},d.title,d.lines[d.i]+(forward?'\n\n── '+m.person+' · '+m.time+' ──\n'+m.body:''),forward?m.attachment:f,d.to,true)
  if(forward){S.mail[0].extra=m.extra;S.events.push({t:now()+5,who:team.indexOf(d.to),msg:m.ref+' 전달해 주신 자료 확인했어요. '+(j?hint(j):'감사합니다.')})}
 }
 S.mail[0].cc=d.cc;S.mail[0].parent=m.id
 if(d.cc&&j)talk('전체 답장 참조 · '+m.ref+' '+d.lines[d.i],true,3)
 delete S.drafts[m.id];selected.compose=false;selected.box=4;selected.query='';selected.mid=S.mail[0].id;refresh();toast('보낸 편지함에 저장했습니다.')
}
function composer(m,d){
 let fw=d.kind==='전달'
 return '<div class="compose"><b>'+d.kind+' · '+esc(d.title)+'</b><br>받는 사람　'+(fw?'<select onchange="patchDraft(&quot;to&quot;,this.value)">'+team.map(n=>'<option '+(d.to===n?'selected':'')+'>'+n+'</option>').join('')+'</select>':esc(d.to))+(d.cc?'　참조 '+esc(d.cc):'')+d.lines.map((t,i)=>B(esc(t),'patchDraft("i",'+i+')','choice '+(d.i===i?'sel':''))).join('')+(fw?'<p>원문과 기존 첨부를 함께 전달합니다.</p>':'<select onchange="patchDraft(&quot;file&quot;,this.value)"><option value="">내 문서에서 첨부</option>'+S.files.map(f=>'<option '+(d.file===f.name?'selected':'')+'>'+esc(f.name)+'</option>').join('')+'</select>')+'<hr>'+B('보내기','sendDraft()','primary')+' '+B('임시보관','finishDraft(false)')+' '+B('초안 삭제','finishDraft(true)')+'</div>'
}
function attachments(m){
 return ['attachment','extra'].map(k=>m[k]?B('▤ '+esc(m[k].name),'viewFile('+m.id+',"'+k+'")')+B('↓ 저장','download('+m.id+',"'+k+'")'):'').join(' ')
}
function letter(m){
 let j=S.jobs.find(x=>x.ref===m.ref),q=j&&choices(j),d=S.drafts?.[m.id]
 let buttons=['답장',...(j?['전체 답장','전달']:[]),...(q&&(q.to!==m.person||m.sent)?['업무 메일']:[])]
 let thread=S.mail.filter(x=>x.ref===m.ref&&x!==m&&(j||x.parent===m.id||m.parent===x.id))
 return '<small>'+m.ref+'　'+m.time+'</small><h2>'+esc(m.sub)+'</h2><b>'+esc(m.person)+'</b>　'+(m.cc?'참조 '+esc(m.cc):'')+'<div class="tools">'+buttons.map(k=>B(k==='업무 메일'?k+' · '+q.to:k,'startDraft('+m.id+',"'+k+'")')).join('')+(!m.sent?B('읽지 않음','S.mail.find(x=>x.id==='+m.id+').read=false;selected.mid=null;refresh()'):'')+'<select aria-label="업무 폴더" onchange="S.mail.find(x=>x.id==='+m.id+').folder=+this.value;save();draw(&quot;mail&quot;)">'+folders.slice(5).map((n,i)=>'<option value="'+(i+5)+'" '+(classify(m)===i+5?'selected':'')+'>'+n+'</option>').join('')+'</select></div><p>'+esc(m.body)+'</p>'+attachments(m)+'<hr>'+(j?B('관련 업무 열기','openRef("'+j.ref+'",'+(j.phase==='rate'&&j.registered?1:0)+')','primary'):'')+(d?(selected.compose?composer(m,d):B('초안 이어쓰기','openMessage('+m.id+',true)')):'')+(j?'<p class="muted">'+esc(hint(j))+'</p>':'')+'<details open><summary>대화 기록 · '+thread.length+'</summary>'+thread.map(x=>'<details><summary>'+x.time+' '+(x.sent?'→ ':'← ')+esc(x.person)+' · '+esc(x.sub)+'</summary><p>'+esc(x.body)+'</p>'+attachments(x)+B('메일 열기','openMessage('+x.id+')')+'</details>').join('')+'</details>'
}
function inbox(){
 let box=selected.box||0,list=folderList(box),m=S.mail.find(x=>x.id===selected.mid)
 return '<div class="outlook"><aside class="side"><b>SHIFT Mail</b>'+folders.map((n,i)=>(i===5?'<hr><small>업무별 보기</small>':'')+B(n+'　'+folderList(i).length,'switchBox('+i+')',box===i?'sel':'')).join('')+'</aside><div class="side letters"><input placeholder="거래처 · 제목 · REF" value="'+esc(selected.query)+'" oninput="selected.query=this.value;filterMail()">'+list.map(x=>'<div class="mailrow '+(m===x?'sel ':'')+(x.read?'':'fresh')+'">'+B(x.star?'★':'☆','starMail('+x.id+')','star')+B('<b>'+esc(x.person)+'</b><br>'+esc(box===3?S.drafts[x.id].title:x.sub)+'<br><small>'+x.ref+' · '+x.time+'</small>','openMessage('+x.id+','+(box===3)+')','list')+'</div>').join('')+'</div><div class="main letter">'+(m?letter(m):'<h2>'+folders[box]+'</h2>'+(list.length?'목록에서 메일을 선택하세요.':'이 폴더에 메일이 없습니다.'))+'</div></div>'
}
function filterMail(){document.querySelectorAll('.mailrow').forEach(el=>el.hidden=!el.textContent.toLowerCase().includes((selected.query||'').toLowerCase()))}
function viewFile(id,k){
 selected.reader=k?S.mail.find(x=>x.id===id)[k]:S.files[id]
 launch('reader');draw('reader')
}
function reader(){
 let f=selected.reader
 return f?'<div class="pad">'+B('내 문서에 저장','keep(selected.reader);draw("files");toast("저장 완료")')+' '+B('인쇄','printView(formHTML(selected.reader))')+formHTML(f)+'</div>':'열린 문서가 없습니다.'
}
function printView(html){dialog('<div class="printout">'+html+'</div>'+B('인쇄 · PDF 저장','window.print()','primary'))}
function explorer(){
 let filter=selected.dir||0
 return '<div class="split"><aside class="side"><b>내 PC</b>'+['내 문서','견적 · 청구','선적 자료','사내 문서'].map((n,i)=>B('▰　'+n,'selected.dir='+i+';draw("files")',filter===i?'sel':'')).join('')+'</aside><div class="main"><b>내 PC　›　내 문서</b>'+table(['파일 이름','형식'],S.files.flatMap((f,i)=>filter&&filter!==(/급여/.test(f.name)?3:/Quotation|^Invoice/.test(f.name)?1:2)?[]:[[B('▤　'+esc(f.name),'viewFile('+i+')','list'),'PDF']]))+(S.files.length?'':'메일에서 첨부파일을 저장하세요.')+'</div></div>'
}

// Work tabs are keyed by both shipment and module.
function workbench(j,t,labels,page){
 let tabs=selected.work??=[],id=j.ref+'-'+t
 if(!tabs.some(a=>a.id===id))tabs.push({id,ref:j.ref,t,label:labels[t]})
 let tree=[['운송 업무',[8,0,7,6]],['서류 · 신고',[2,3]],['정산 · 관리',[1,4,5]]]
 let list=S.jobs.filter(x=>!selected.newOnly||!x.registered&&!['lost','done'].includes(x.phase))
 let ledger=table(['REF','거래처','구간','진행 상태'],list.map(x=>[B(x.ref,'openRef("'+x.ref+'",'+(x.registered?6:0)+')',j===x?'sel':''),x.client,x.route,phaseLabel(x)]))
 return '<div class="split erp"><aside class="side"><b>▦ '+(j.a?'항공':'해운')+'포워딩관리</b>'+tree.map(([n,ids],i)=>'<details '+(selected.folds?.[i]?'':'open')+'><summary onclick="(selected.folds??={})['+i+']=this.parentElement.open">'+n+'</summary>'+ids.map(k=>B('└ '+labels[k],'menuTab('+k+')',k===t?'sel':'')).join('')+'</details>').join('')+'</aside><div class="main"><div class="tools">'+B('지금 할 일','guideOpen("help","'+j.ref+'")','action')+B('신규 등록','ledgerView(true)')+B('전체 조회','ledgerView(false)')+B('수정','editEntry()')+B('저장 F3','saveRecord()')+B('출력','printEntry()')+'</div><div class="worktabs">'+tabs.map((a,i)=>'<span>'+B(a.ref+' · '+a.label,'openRef("'+a.ref+'",'+a.t+')',a.id===id?'sel':'')+B('×','closeWork('+i+')')+'</span>').join('')+'</div><div class="refbar"><input placeholder="REF / PO / BKG" onkeydown="if(event.key===&quot;Enter&quot;)findCargo(this.value,&quot;erp&quot;)">'+B('번호 조회','findCargo(this.previousElementSibling.value,"erp")')+'　<b>'+j.ref+' · '+j.client+'</b>　'+j.route+'　'+j.goods+'</div><details class="ledger" '+(selected.ledger?'open':'')+'><summary onclick="selected.ledger=!this.parentElement.open">'+(selected.newOnly?'미등록 의뢰':'화물 목록')+'　'+list.length+'건 · '+phaseLabel(j)+'</summary>'+(list.length?ledger:'등록할 신규 의뢰가 없습니다.')+'</details><div class="record">'+page+'<hr>업무 비고　'+input(j,'internal','')+'</div><p class="muted">'+esc(hint(j))+'</p></div></div>'
}
function ledgerView(fresh){
 selected.newOnly=fresh;selected.ledger=true
 let j=fresh?S.jobs.find(x=>!x.registered&&!['lost','done'].includes(x.phase)):null
 if(j){selected.erp=j.ref;selected.tab=0}
 draw('erp')
}
function closeWork(i){
 let [a]=selected.work.splice(i,1)
 if(a.ref===selected.erp&&a.t===(selected.tab||0)){
  let prev=selected.work.at(-1)
  if(prev)return openRef(prev.ref,prev.t)
  $('#erp').remove();tasks();return
 }
 draw('erp')
}
function editEntry(){
 let j=cur('erp')
 if(j.registered&&!(selected.tab||0)&&!j.edi){
  selected.edit=j.ref;draw('erp')
 }else if(j.edi&&!selected.tab)toast('신고 완료 건은 비고만 수정할 수 있습니다.')
 $('#erp .record input')?.focus()
}
function saveRecord(){
 let j=cur('erp')
 if(!selected.tab&&!j.registered&&['rate','inbound'].includes(j.phase)&&!j.wait)return reg()
 if(!selected.tab&&selected.edit===j.ref){
  if(!validate(j,'cargo'))return
  selected.edit=null
 }
 j.history.push(stamp(now())+' · '+(selected.tab||0)+'번 화면 저장 '+(j.entry.internal||''));save();draw('erp');toast('입력 내용 저장 완료 · 발행 및 전송은 별도입니다.')
}
function printEntry(){
 let j=cur('erp'),el=$('#erp .record'),copy=el.cloneNode(true)
 let fields=el.querySelectorAll('input,select,textarea')
 copy.querySelectorAll('input,select,textarea').forEach((v,i)=>v.replaceWith(document.createTextNode(fields[i].value||'—')))
 copy.querySelectorAll('button').forEach(v=>v.remove())
 printView('<h2>SHIFT　·　'+j.ref+'　'+esc(j.client)+'</h2>'+esc(j.route)+copy.innerHTML)
}
function erpKey(e){
 if(e.key==='F3'||e.key==='F6'){e.preventDefault();return e.key==='F3'?saveRecord():bill()}
 if(!e.target.matches('input[data-field]')||!['Enter','ArrowDown','ArrowUp'].includes(e.key))return
 let cells=[...$('#erp .record').querySelectorAll('input[data-field]')]
 e.preventDefault();cells[cells.indexOf(e.target)+(e.shiftKey||e.key==='ArrowUp'?-1:1)]?.select()
}
document.addEventListener('paste',e=>{
 if(!e.target.closest?.('#erp .manual input,#erp .spread input'))return
 let a=e.clipboardData.getData('text/plain').trimEnd().split(/[\t\n]/)
 if(a.length<2)return
 e.preventDefault()
 let cells=[...e.target.closest('.manual,.spread').querySelectorAll('input')],i=cells.indexOf(e.target)
 a.forEach((v,k)=>{let cell=cells[i+k];if(cell){cell.value=v.trim().slice(0,100);cell.dispatchEvent(new Event('input',{bubbles:true}))}})
})
Object.assign(apps,{staff:staffPage,reader,files:explorer,mail:inbox})

intro()
