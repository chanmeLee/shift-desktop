function scenery(air=false){
const c=document.querySelector('canvas'),g=c.getContext('2d'),W=c.width=480,H=c.height=270
let seed=144,r=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}
function line(x,y,u,v,col,t=1){let d=Math.max(Math.abs(u-x),Math.abs(v-y));for(let i=0;i<=d;i++)box(x+(u-x)*i/d,y+(v-y)*i/d,t,t,col)}
function grad(y,h,colors){let a=g.createLinearGradient(0,y,0,y+h);colors.forEach((s,i)=>a.addColorStop(i/(colors.length-1),s));box(0,y,W,h,a)}
grad(0,204,['#3573cd','#5da8ea','#96d8f5','#ffdeac','#ffab8f'])
for(let i=0;i<85;i++)box(r(W),r(90),1,1,'#ffffff88')
function cloud(x,y,k){
let parts=Array.from({length:24},()=>[r(k*2)-k,r(k/3)+4])
for(let [dy,col] of [[4,'#a5bfed'],[1,'#f3dfea'],[-2,'#fff2d9']])for(let [dx,h] of parts){
let a=h*(1-Math.abs(dx)/k)
for(let j=-h;j<h;j+=2){let v=Math.round(a*Math.sqrt(1-(j/h)**2));if(v)box(x+dx+j,y+dy-v,2,v,col)}
}}
for(let p of [[14,78,100],[453,96,117],[66,39,47],[367,27,31],[113,112,46],[24,149,104],[451,157,103],[326,176,80],[153,177,73]])cloud(...p)
for(let i=0;i<45;i++)box(r(W),105+r(78),8+r(28),1,'#fff4de99')
const dark='#193456',blue='#315381',red='#cf5351',white='#fff2d5'
for(let i=-17;i<=17;i++){let u=Math.round(Math.sqrt(289-i*i));box(337-u,173+i,2*u,1,'#fff9c5')}
for(let j=0;j<2;j++)for(let i=0;i<W;i++){let h=Math.round((12+8*Math.sin(i/27+j*7)+6*Math.cos(i/67)+r(3))*(j?0.6:1));box(i,201-h,1,h+2,j?'#808dbb':'#b2abd0')}
for(let i=0;i<125;i++){let x=r(W),h=4+r(16);box(x,205-h,4+r(7),h,'#6379a3');for(let j=0;j<4;j++)box(x+r(5),206-h+r(h),1,1,white)}
grad(201,69,['#83c9dc','#478ac4','#26487e'])
for(let i=0;i<850;i++){let x=r(W),y=202+r(67);box(x,y,1+r(10),1,Math.abs(x-335)<r(y-169)?'#ffda9f':['#caeff388','#3772af88','#f6b69b88'][r(3)])}
function crane(x,y,h,s){
let top=y-h
for(let a of [-1,1]){line(x+a*14,y,x+a*4,top+19,blue,3);box(x+a*14-2,y-3,7,4,dark)}
box(x-4,top,6,27,red);box(x-22,top+23,45,4,red);line(x,top,x+53*s,top+21,blue);line(x,top,x-18*s,top+21,blue)
line(x-20*s,top+21,x+62*s,top+21,red,3);box(x-3,top-2,4,2,white)
for(let i of [42,47])box(x+i*s,top+24,1,20,blue)
box(x+42*s-3,top+44,9,2,dark)
}
function crate(x,y,w=16,h=7){let col=['#ee7555','#497ba0','#f3b45e','#218e99','#b94954'][r(5)];box(x,y,w,h,dark);box(x+1,y+1,w-2,h-2,col);box(x+1,y,w-1,1,'#ffdeb7');for(let i=2;i<w-1;i+=3)box(x+i,y+2,1,h-3,'#17265355')}
if(!air){
crane(443,202,82,-1);crane(402,202,57,-1);crane(56,202,75,1);crane(10,202,101,1)
for(let x=0;x<480;x+=11)if(x<90||x>380)for(let j=0,n=1+r(3);j<n;j++)crate(x,197-5*j,11,5)
let x=102
for(let i=0;i<18;i++)box(x+i,208+i,169-i*2,1,i<13?dark:red)
box(104,208,167,1,white)
for(let i=0;i<9;i++)for(let j=0,n=2+r(3);j<n;j++)crate(140+i*13,202-j*6,13,6)
box(112,183,22,25,white);box(117,174,2,11,dark);box(113,177,10,1,dark);box(108,184,30,4,blue)
for(let i=0;i<5;i++)box(112+i*5,185,3,2,'#83cde8')
for(let i=0;i<3;i++)box(114,191+i*5,16,2,blue)
for(let i=0;i<10;i++)box(106+r(30),226+r(2),142+r(15),1,'#b6edfa')
}else{
box(0,204,480,50,'#626b87');for(let x=0;x<480;x+=31)box(x,220,18,2,white)
box(55,131,11,77,blue);box(46,122,30,12,dark);box(48,123,26,6,'#54adce');box(60,102,1,20,dark);box(59,101,3,2,red)
}
function plane(x,y){for(let i=0;i<6;i++)box(x,y+i,52-Math.abs(i-3)*2,1,i<4?'#fffdf3':'#b6cbe4')
for(let i=0;i<12;i++){box(x+6-i/2,y-i,5,1,red);box(x+27-i,y-i,6,1,white);box(x+29-i,y+5+i,7,1,blue)}
for(let i=9;i<45;i+=3)box(x+i,y+2,1,1,blue);box(x+44,y+1,4,2,dark)}
plane(air?277:369,air?105:52)
for(let [x,y] of [[74,62],[91,56],[346,95],[357,90],[326,77]]){line(x,y,x+3,y+2,blue);line(x+3,y+2,x+6,y,blue)}
box(0,253,480,17,dark);box(0,253,480,2,'#ffce96')
for(let i=0;i<480;i+=22){box(i,233,2,20,dark);box(i,233,2,1,white)}
box(0,235,480,2,dark);box(0,242,480,1,dark)
for(let x=-12;x<500;x+=32)if(x<90||x>360)for(let j=0,n=1+r(3);j<n;j++)crate(x,254-j*15,32,15)
}
