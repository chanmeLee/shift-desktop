const $=s=>document.querySelector(s),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const btn=(label,action,cl='')=>'<button class="'+cl+'" onclick="'+action+'">'+label+'</button>', B=(l,a,c)=>btn(l,a.replaceAll('"','&quot;'),c)
const art={
sea:'M2 15L12 11L22 15L19 20H5Z M6 13V7H18V13 M10 7V3H14V7 M2 22H22',
air:'M2 13L10 10V4Q12 -1 14 4V10L22 13V16L14 14V19L17 21V22L12 21L7 22V21L10 19V14L2 16Z',
mail:'M2 5H22V20H2Z M2 6L12 14L22 6',chat:'M3 3H21V17H11L6 22V17H3Z M6 8H18M6 12H15',
erp:'M2 3H22V21H2Z M2 8H22 M8 8V21M12 12H19M12 16H19',web:'M12 2A10 10 0 1 1 11.99 2 M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
files:'M2 5H10L13 8H22V20H2Z M3 11H22L20 20H2Z',calc:'M4 2H20V22H4Z M7 5H17V9H7Z M7 13H9M11 13H13M15 13H17 M7 17H9M11 17H13M15 17H17',
memo:'M4 2H20V16L14 22H4Z M14 22V16H20M7 7H17M7 11H14',calendar:'M2 5H22V21H2Z M3 10H21M7 2V7M17 2V7M8 15H15',
help:'M2 4Q8 2 12 6Q16 2 22 4V20Q17 18 12 21Q7 18 2 20Z M12 6V21',
sheet:'M3 3H21V21H3Z M3 9H21M3 15H21M10 3V21',track:'M12 22Q-5 3 12 2Q29 3 12 22ZM12 7A3 3 0 1 0 12.01 7'}
const names={terminal:'터미널',hub:'문서센터',truck:'배차센터',mail:'이메일',chat:'메신저',erp:'SHIFT ERP',web:'인터넷',files:'내 문서',memo:'메모장',calc:'계산기',sheet:'운임표',calendar:'캘린더',help:'업무 매뉴얼',track:'화물 조회',sea:'선사 포털',air:'항공사 포털'}
function icon(k){k=({terminal:'sea',hub:'files',truck:'track'})[k]||k;return '<svg viewBox="0 0 24 24"><path fill="'+({mail:'#fefefe',chat:'#ffd44b',erp:'#79c7ff',web:'#55e4d5',files:'#ffcd66',calc:'#c3caff',memo:'#fff7b0',calendar:'#ffc1bb',help:'#ffae79',sheet:'#6ce1ac',track:'#ff9d83',sea:'#70cfff',air:'#ffba71'})[k]+'" stroke="#17395f" stroke-linejoin="round" stroke-width="1.5" d="'+art[k]+'"/></svg>'}
let z=1,selected={},mode='',stage=0,timeout,playing=false
function dialog(content){$('#modal').innerHTML=content+'<hr>'+B('닫기','dismiss()');$('#modal').showModal()}
function dismiss(){$('#modal').close()}
function toast(msg,a=''){clearTimeout(timeout);$('.toast')?.remove();document.body.insertAdjacentHTML('beforeend',B(esc(msg),'this.remove();'+a,'toast'));timeout=setTimeout(()=>$('.toast')?.remove(),5200)}
function info(){dialog('<h2>SHIFT · 0.4</h2><p>포워딩 회사의 업무용 PC에서 보내는 하루. 메일을 열고 첨부 서류를 확인해 첫 화물을 맡아 보세요.\n\n모든 업체와 금액, 신고 및 전송은 연습용입니다. 진행은 이 브라우저에 저장됩니다.</p><b>제작노트</b><p>바탕화면에서 터미널과 문서센터를 열어 화물 진행 상황을 확인하세요. ERP의 노란 칸을 채우고 초안을 검토하세요. 메신저에서는 동료 요청을 처리할 수 있어요. 기본 속도는 2초에 1분입니다. 날짜는 평일 기준이며 정산은 원화 합계로 단순화했습니다.</p>')}
function intro(m=''){
playing=false;mode=m;$('#windows').innerHTML='';scenery(m[0]=='A');let prev=load()
let choose=(k,t,u,a)=>B(icon(k)+'<div>'+t+'<small>'+u+'</small></div>',a,'mode')
$('#root').innerHTML='<div class="top">▰▰　SHIFT GLOBAL LOGISTICS '+B('게임 소개','info()')+'</div><div class="intro"><div class="brand">SHIFT</div><div class="sub">FREIGHT FORWARDING SIMULATOR</div><h3>'+['운송 부서를 선택하세요',(m=='A'?'항공':'해상')+' · 담당 업무를 선택하세요',role(m)+'팀 · 사원 등록'][m.length]+'</h3><div class="row">'+(!m?choose('sea','해상운송','SEA FREIGHT','intro("S")')+choose('air','항공운송','AIR FREIGHT','intro("A")'):m.length==1?choose('files','수출','EXPORT','intro(mode+"E")')+choose('track','수입','IMPORT','intro(mode+"I")'):'<input id="who" maxlength="14" placeholder="이름" onkeydown="if(event.key===&quot;Enter&quot;)join()">'+B('첫 출근 →','join()'))+'</div>'+(m?B('← 뒤로','intro(mode.slice(0,-1))','return'):prev?B('이어하기　'+esc(prev.name)+' · '+role(prev.mode)+' DAY '+prev.day,'resume()','return'):'')+'</div><div class="foot"><span>SIMULATION　/　V 0.4</span><span>SHIFT OS</span></div>'
}
function join(){let name=$('#who').value.trim();if(!name)return toast('이름을 입력해 주세요.');if(load()&&!confirm('기존에 저장한 근무 기록을 교체하고 새로 시작할까요?'))return;start(mode,name);desk()}
function resume(){S=load();if(S.closed)nextDay();desk()}
function desk(){
migrate();playing=true;selected={};rate=S.speed||1;scenery(S.mode[0]=='A');$('#windows').innerHTML=''
let keys=['mail','chat','erp','web','files','help',S.mode[0]=='A'?'air':'sea','track','terminal','hub','truck','sheet','calc','calendar','memo']
$('#root').innerHTML='<div class="icons">'+keys.map(k=>'<button class="icon" ondblclick="launch(&quot;'+k+'&quot;)" onclick="if(matchMedia(&quot;(pointer: coarse)&quot;).matches||event.detail===0) launch(&quot;'+k+'&quot;)">'+icon(k)+names[k]+'<span id="badge'+k+'"></span></button>').join('')+'</div><div class="bar">'+B('SHIFT','menu()','start')+'<div class="tasks"></div>'+B('Ⅱ','pause()','pause')+B('1×','speed()','speed')+'<button title="다음 일정까지" onclick="skip()">▶|</button><div class="clock"></div></div>'
clock();tick(0);toast('DAY '+S.day+'　'+S.name+' 님 · '+role(S.mode)+'팀\n이메일을 열어 업무를 확인하세요.','launch("mail")')
}
function menu(){dialog('<h2>'+esc(S.name)+' 사원</h2><p>'+role(S.mode)+'팀 · DAY '+S.day+'</p><div class="row">'+B('저장','save();dismiss();toast("저장했습니다.")')+B('게임 소개','info()')+B('시작 화면','save();dismiss();intro()')+B('퇴근','finish()','primary')+'</div>')}
function finish(){if(confirm('남은 업무는 다음 근무일로 이월됩니다. 퇴근할까요?')){dismiss();tick(540-S.min)}}
function endDay(){playing=false;dialog('<h2>DAY '+S.day+' · 근무 종료</h2><p>진행 중 '+S.jobs.filter(j=>j.phase!='done').length+'건　누적 정산 '+S.jobs.filter(j=>j.phase=='done').length+'건\n예약된 회신은 다음 근무일에 이어집니다.</p>'+B('다음 날 출근','dismiss();resume()','primary')+' '+B('시작 화면','dismiss();intro()'))}
$('#modal').onclose=()=>{if(S?.closed&&!playing&&$('.bar'))intro()}
function clock(){if(!$('.clock'))return
$('.clock').innerHTML='DAY '+S.day+'　'+pad(9+Math.floor(S.min/60))+':'+pad(S.min%60)+'<br>'+dayDate(S.day)
$('.pause').textContent=rate?'Ⅱ':'▶';$('.speed').textContent=S.speed+'×'
for(let k of ['mail','chat']){let n=k=='mail'?S.mail.filter(x=>!x.read).length:+S.unread;$('#badge'+k).innerHTML=n?'<b class="badge">'+n+'</b>':''}}
function pause(){rate=rate?0:S.speed;clock()}
function speed(){S.speed=S.speed==4?1:S.speed*2;rate=S.speed;save();clock()}
function skip(){advance()}
setInterval(()=>{if(playing&&rate&&!document.hidden&&!$('#modal').open)tick(rate)},2000)
function notify(k){toast(k=='mail'?'새 메일 · '+S.mail[0].sub:speak(S.chat.at(-1))+'의 새 메시지','launch("'+k+'")')}
function tasks(){$('.tasks').innerHTML=Array.from(document.querySelectorAll('.win')).map(w=>B(icon(w.id)+' <span>'+names[w.id]+'</span>','toggle("'+w.id+'")',w.hidden?'':'on')).join('')}
function toggle(k){let w=$('#'+k);if(w.hidden||+w.style.zIndex!=z)launch(k);else{w.hidden=true;tasks()}}
function launch(k){
if(['air','sea','track','terminal','hub','truck'].includes(k)){selected.site=({track:1,truck:2,terminal:4,hub:5})[k]||0;k='web';$('#web')?.remove()}
let w=$('#'+k)
if(!w){
w=document.createElement('section');w.className='win';w.id=k
let width=({chat:570,memo:420,calc:325,help:580,erp:980})[k]||855
w.style.width='min('+width+'px,96%)'
let d=$('#windows').children.length%5
w.style.left=Math.max(0,(innerWidth-Math.min(width,innerWidth*.96))/2-40+20*d)+'px';w.style.top=Math.max(0,(innerHeight-625)/2-20+d*10)+'px'
w.innerHTML='<div class="title"><b>'+icon(k)+'　'+names[k]+'</b>'+B('—','this.closest("section").hidden=true;tasks()')+B('□','this.closest("section").classList.toggle("max")')+B('×','this.closest("section").remove();tasks()')+'</div><div class="body"></div>'
$('#windows').append(w)
w.onpointerdown=()=>w.style.zIndex=++z
let h=w.firstChild
h.onpointerdown=e=>{if(e.target.closest('button')||w.classList.contains('max'))return;let x=e.clientX-w.offsetLeft,y=e.clientY-w.offsetTop;h.setPointerCapture(e.pointerId);h.onpointermove=v=>{w.style.left=Math.max(0,Math.min(innerWidth-w.offsetWidth,v.clientX-x))+'px';w.style.top=Math.max(0,Math.min(innerHeight-90,v.clientY-y))+'px'}}
h.onlostpointercapture=()=>h.onpointermove=null
h.ondblclick=e=>{if(!e.target.closest('button'))w.classList.toggle('max')}
draw(k)}
w.hidden=false;w.style.zIndex=++z;tasks()
if(k=='chat'){roomOpen(S.chat.filter(x=>x.unread).at(-1)?.who??selected.room??0)}
}
function draw(k){let area=$('#'+k+' .body');if(area){const focused=document.activeElement,inside=area.contains(focused)&&focused.matches('input,textarea'),idx=inside?[...area.querySelectorAll('input,textarea')].indexOf(focused):-1
let sc=[...area.querySelectorAll('.main,.side,.spread')].map(el=>[el.scrollLeft,el.scrollTop])
area.innerHTML=apps[k]();area.querySelectorAll('.main,.side,.spread').forEach((el,i)=>{if(sc[i])el.scrollTo(...sc[i])})
if(inside){let el=area.querySelectorAll('input,textarea')[idx];if(el&&el.outerHTML.split('value=')[0]===focused.outerHTML.split('value=')[0]){el.value=focused.value;el.focus({preventScroll:true});if(el.type=='text')el.setSelectionRange(focused.selectionStart,focused.selectionEnd)}}
if(k=='chat')area.scrollTop=area.scrollHeight}}
function refresh(){save();clock();for(let k of ['mail','chat','erp','web','files','calendar','sheet','help'])draw(k)}
