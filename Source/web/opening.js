'use strict';
(()=>{
const $=id=>document.getElementById(id)
const film=$('film'),tour=$('walkthrough'),art=$('art'),tech=$('tech'),stage=$('boardStage'),ctx=tech.getContext('2d')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const chapters=Array.from($('chapters').children)
const slides=[
 ['01   /   ESP32','إزاي الواي فاي <span>بيحسّ بالحركة؟</span>','وإنت بتمشي، جسمك بيغيّر مسارات الإشارة بين الراوتر والبوردة. الـ ESP32 بتقيس أثر التغيّر ده من غير كاميرا.','<span>بوردة واحدة</span><span>شبكة <b dir="ltr">2.4 GHz</b></span>','ESP32   /   30 PIN   ·   CP2102'],
 ['02   /   RSSI + CSI','نفس الإشارة، <span>قياسين مختلفين</span>','الخط بيوضّح قوة الإشارة الكلية. الألوان بتبيّن إزاي سعة كل تردّد فرعي اتغيّرت مع الوقت. قارن جزء السكون بجزء المشي.','<span><b>50</b> تردّد فرعي</span><span>من تسجيل الفريق</span>','ROUND 01   /   TWO 5 s WINDOWS'],
 ['03   /   CLASSIFICATION','من تغيّر الإشارة <span>لقرار النموذج</span>','النموذج بيحلّل خمس ثواني من القياسات عشان يميّز السكون من المشي. الشخصية بتعرض القرار، ومكانها في الغرفة للتوضيح.','<span>قرارات صحيحة في اختبار الفريق</span><span><b dir="ltr">CSI  23/24</b></span><span><b dir="ltr">RSSI  22/24</b></span>','TEAM RECORDING   /   CSI'],
 ['ESP32   /   HARDWARE','استكشف <span>البوردة بنفسك</span>','اسحب المجسّم عشان تلفّه، وقرّب بعجلة الماوس. الهوائي في طرف البوردة، ومنفذ USB في الطرف التاني بيوصّل القراءات للابتوب.','<span>مجسّم تقريبي من صور الفريق</span>','30 PIN   ·   MICRO USB   ·   CP2102']
]
const samples=[0,1].map(i=>window.teamCapture.blocks[i].windows[0])
const combined=samples.flat()
const model=Lab.train(window.teamCapture.blocks).models[1]
const calls=samples.map(rows=>Lab.predict(model,Lab.features(rows)[1]))
const room=$('stage'),anchor=document.createComment('room')
room.before(anchor)
let shot=0,exploring=false,paused=false,elapsed=0,previous=0,lastFrame=-100,frameId=0,mesh,failed=false
let az=1.05,el=.79,zoom=1,drag=null,walk=0,roomTime=0
const length=12000
function makeMesh(){
 const T=THREE,s=new T.Scene(),g=new T.Group(),cam=new T.OrthographicCamera(-40,40,25,-25,.1,400)
 const rend=new T.WebGLRenderer({alpha:true,antialias:true})
 s.add(g);stage.prepend(rend.domElement)
 rend.setPixelRatio(Math.min(devicePixelRatio||1,1.65));rend.outputColorSpace=T.SRGBColorSpace
 rend.shadowMap.enabled=true;rend.shadowMap.type=T.PCFSoftShadowMap
 /* BOARD_MESH */
 // The lights and board stay fixed in world coordinates. Cache the shadow map.
 rend.shadowMap.autoUpdate=false;rend.shadowMap.needsUpdate=true
 const led=new T.Mesh(new T.SphereGeometry(.34,12,8),new T.MeshBasicMaterial({color:'#60ffcd'}))
 led.position.set(.05,-8.4,1.35);g.add(led)
 let W=0,H=0
 return (a,e,z,t)=>{
   const w=stage.clientWidth,h=stage.clientHeight
   if(w<2||h<2)return
   if(W!==w||H!==h){W=w;H=h;rend.setSize(w,h,false)}
   const ratio=w/h,span=Math.max(33/ratio,32)/z
   cam.position.set(95*Math.cos(e)*Math.sin(a),-95*Math.cos(e)*Math.cos(a),95*Math.sin(e)-2)
   cam.up.set(0,0,1);cam.lookAt(0,0,-2)
   Object.assign(cam,{top:span,bottom:-span,right:span*ratio,left:-span*ratio});cam.updateProjectionMatrix()
   led.scale.setScalar(.9+.35*Math.sin(t*5))
   rend.render(s,cam)
   const p=new T.Vector3(0,21,1.4).project(cam)
   return [(p.x+1)*w/2,(1-p.y)*h/2]
 }
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function resetCanvas(){
 const w=tech.clientWidth,h=tech.clientHeight,d=Math.min(2,devicePixelRatio||1)
 if(tech.width!==Math.round(w*d)||tech.height!==Math.round(h*d)){
   tech.width=Math.round(w*d);tech.height=Math.round(h*d)
 }
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
 return [w,h]
}
function board(t){
 const [w,h]=resetCanvas()
 if(!mesh&&!failed)try{mesh=makeMesh()}catch(e){failed=true;stage.innerHTML='<img alt="ESP32" style="width:100%;height:100%;object-fit:contain" src="__POSTER__">';$('inspector').hidden=true}
 if(failed){
   $('artLabel').textContent='ESP32  /  WebGL غير متاح'
   if(exploring)$('scriptLine').textContent='متصفّحك بيعرض صورة ثابتة للمجسّم. فعّل تسريع الرسومات في المتصفّح عشان تقدر تلفّ البوردة وتقرّبها.'
   return
 }
 const a=exploring?az:1.04+t*2*Math.PI/12
 const e=exploring?el:.78+.27*Math.sin(t*.92)
 const pt=mesh(a,e,exploring?zoom:1.04+.055*Math.sin(t*.91),t)
 if(!pt||exploring)return
 const [x,y]=pt
 // The antenna anchor follows the projected 3D point as the camera turns.
 const sx=x>w/2?1:-1,tx=sx===1?w-6:6,ty=clamp(y-55,22,h-48)
 ctx.strokeStyle='#6bf6d1';ctx.lineWidth=1.35
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(tx-x)*.55,ty);ctx.lineTo(tx,ty);ctx.stroke()
 ctx.fillStyle='#82ffde';ctx.font='bold '+(w>460?14:11)+'px Consolas,monospace';ctx.textAlign=sx===1?'right':'left'
 ctx.fillText('ANTENNA',tx,ty-6)
 for(let i=0;i<3;i++){
  const phase=(t*.63+i/3)%1
  ctx.globalAlpha=(1-phase)*.81;ctx.beginPath();ctx.arc(x,y,5+phase*Math.min(w,h)*.205,0,Math.PI*2);ctx.stroke()
 }
 ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill()
}
function graph(t){
 const [w,h]=resetCanvas(),x=20,ww=w-2*x,top=h*.22,bottom=h*.49,y2=h*.62,floor=h*.86
 const mint='#67f2d3',amber='#ffbf7d'
 const position=i=>x+ww*(i+.5)/50
 ctx.textAlign='center';ctx.font='bold '+clamp(w*.035,14,21)+'px Segoe UI, Arial'
 for(let i=0;i<2;i++){
   ctx.fillStyle=i?amber:mint;ctx.fillText(i?'مشي':'سكون',x+ww*(.25+i*.5),h*.092)
 }
 ctx.font='bold '+clamp(w*.024,11,15)+'px Consolas,monospace';ctx.textAlign='left';ctx.fillStyle='#cce3f0'
 ctx.fillText('RSSI  /  dBm',x,top-8);ctx.fillText('CSI  /  50',x,y2-8)
 ctx.strokeStyle='#315368';ctx.lineWidth=1
 for(let j=0;j<=4;j++){let y=top+(bottom-top)*j/4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+ww,y);ctx.stroke()}
 const n=motion.matches?49:Math.min(49,Math.floor(t/10*50))
 for(const [i,r] of combined.entries()){
   ctx.globalAlpha=i>n?.42:1
   const bins=r.slice(3),mean=Lab.mean(bins)
   for(let j=0;j<50;j++){
    const val=clamp(bins[j]/mean,0,2)
    ctx.fillStyle='hsl('+(val<1?232-val*52:180-(val-1)*150)+' 77% '+(20+24*val)+'%)'
    ctx.fillRect(x+ww*i/50,y2+(49-j)*(floor-y2)/50,ww/50+.45,(floor-y2)/50+.45)
   }
   const y=v=>top+(bottom-top)*(-42-v)/22
   ctx.strokeStyle=i<25?mint:amber;ctx.lineWidth=2.8
   if(i%25!==0){ctx.beginPath();ctx.moveTo(position(i-1),y(combined[i-1][1]));ctx.lineTo(position(i),y(r[1]));ctx.stroke()}
 }
 ctx.globalAlpha=1;ctx.strokeStyle='#081b29';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(w/2,top);ctx.lineTo(w/2,floor);ctx.stroke()
 ctx.strokeStyle='#fff';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(position(n),top);ctx.lineTo(position(n),floor);ctx.stroke()
 ctx.textAlign='right';ctx.fillStyle='#fff';ctx.fillText(combined[n][1]+' dBm',w-x,top-8)
}
function roomShot(t,dt){
 const i=t>=6?1:0,moving=calls[i]===1
 const row=samples[i][Math.min(24,Math.floor(t%6*5))]
 if(moving)walk+=dt*1.55;else walk=0
 roomTime+=dt
 window.roomPose?.(roomTime,1.18*Math.sin(walk),walk,moving,true,row,window.beamShade(row[1]),dt)
 $('roomTag').textContent='قرار CSI   ·   '+(moving?'حركة':'سكون')
 $('roomTag').style.color=moving?'#ffc077':'#83dcff'
}
function paint(dt=0){
 if(!film.open)return
 const t=elapsed/1000
 if(shot===0)board(t)
 if(shot===1)graph(t)
 if(shot===2)roomShot(t,dt)
 if(!exploring)chapters[shot].style.setProperty('--fraction',elapsed/length)
}
function restoreRoom(){if(room.parentNode===$('roomSlot'))anchor.after(room)}
function select(n){
 shot=n;elapsed=0;walk=0;roomTime=0;film.dataset.shot=n
 if(n===2)$('roomSlot').appendChild(room);else restoreRoom()
 const [take,h,p,f,l]=slides[exploring?3:n]
 $('take').textContent=take;$('headline').innerHTML=h;$('scriptLine').textContent=p;$('facts').innerHTML=f;$('artLabel').textContent=l
 $('back').disabled=n===0;$('go').textContent=n===2?'ابدأ الجولة':'التالي'
 chapters.forEach((b,i)=>{b.classList.toggle('current',i===n);b.style.setProperty('--fraction',i<n?1:0)})
 if(!motion.matches){
  $('story').animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:490,easing:'ease-out'})
  art.animate([{opacity:.15,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:620,easing:'ease-out'})
 }
 paint();requestAnimationFrame(()=>paint())
}
function tick(now){
 if(!film.open)return
 if(!document.hidden&&!paused&&now-lastFrame>32){
  const delta=Math.max(0,Math.min(now-previous,220))
  previous=lastFrame=now;elapsed+=delta
  if(exploring)az+=delta*.00044
  if(elapsed>=length&&!exploring){advance();if(!film.open)return}
  else paint(delta/1000)
 }else if(paused||document.hidden)previous=now
 frameId=requestAnimationFrame(tick)
}
function pause(value){
 paused=value;film.classList.toggle('stopped',paused)
 $('hold').textContent=paused?'استكمال':'إيقاف مؤقت'
 $('rotate').textContent=paused?'بدء الدوران':'إيقاف الدوران'
}
function openFilm(inspect=false){
 exploring=inspect;az=1.04;el=.8;zoom=1;drag=null
 film.classList.toggle('explore',inspect)
 $('enter').textContent=inspect?'رجوع للواجهة':'افتح الواجهة مباشرةً ↗'
 film.setAttribute('aria-label',inspect?'مجسّم البوردة':'مقدّمة المشروع')
 film.showModal();film.scrollTop=0;pause(motion.matches)
 previous=performance.now();select(0);frameId=requestAnimationFrame(tick)
}
function dismiss(){
 cancelAnimationFrame(frameId);restoreRoom();film.close()
}
function begin(){dismiss();startTour()}
function advance(){if(shot===2)begin();else select(shot+1)}
$('enter').onclick=dismiss;$('fast').onclick=begin;$('go').onclick=advance
$('back').onclick=()=>select(Math.max(0,shot-1))
$('hold').onclick=$('rotate').onclick=()=>pause(!paused)
$('reopen').onclick=()=>openFilm(false);$('boardOpen').onclick=()=>openFilm(true)
chapters.forEach((b,i)=>b.onclick=()=>select(i))
film.oncancel=e=>{e.preventDefault();dismiss()}
function view(a,e){az=a;el=e;zoom=1;pause(true);paint()}
$('plan').onclick=()=>view(0,1.5707);$('edge').onclick=()=>view(1.4,.25);$('perspective').onclick=()=>view(1.04,.8)
stage.onpointerdown=e=>{if(!exploring)return;pause(true);stage.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,az,el]}
stage.onpointermove=e=>{if(!drag)return;az=drag[2]-(e.clientX-drag[0])*.009;el=clamp(drag[3]+(e.clientY-drag[1])*.01,-1.56,1.56);paint()}
stage.onlostpointercapture=()=>drag=null
stage.onwheel=e=>{if(exploring){e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.6,3);paint()}}

const guide=[
 ['#mode','الإشارة جاية منين؟','«تسجيل» بيعرض قياسات محفوظة من تجربة سابقة. «مباشر» معناه إن القراءات جاية دلوقتي من البوردة.'],
 ['#stage','الغرفة التفاعلية','اسحب الغرفة لتغيير زاوية الرؤية. الخط المباشر والمنعكس بيوضّحوا مسارات محتملة، ولونهم بيتغيّر حسب قوة الإشارة.'],
 ['.decision','مين بيحرّك الشخصية؟','بدّل بين CSI وRSSI. لو النموذج المختار اكتشف حركة، الشخصية بتمشي والإضاءة بتدفى. في السكون الإضاءة بتميل للأزرق.'],
 ['.plots section:first-child','قوّة الإشارة  ·  RSSI','كل نقطة بتمثّل قوة الإشارة لحظة القياس. القراءة الأقرب للصفر أقوى. النموذج بيراقب التغيّر على مدار خمس ثواني.'],
 ['.plots section:last-child','بصمة القناة  ·  CSI','كل عمود لحظة، وكل صف تردّد فرعي. الألوان بتوضّح السعة النسبية لكل تردّد. راقب تغيّر النمط أثناء المشي.'],
 ['.models','قارن القرارين','هنا بتشوف قرار كل نموذج لنفس الفترة. النسبة اللي تحته من اختبار الجولات المحفوظة، مش درجة ثقة القرار الحالي.'],
 ['#connect','وصّل البوردة','اختار شبكة 2.4 GHz ومنفذ البوردة. لو بتجرّب في مكان جديد، شيل علامة استخدام النموذج المحفوظ ودرّب من جديد.'],
 ['.summary .tools','درّب واحفظ التجربة','بعد الاتصال اختار «تدريب ومقارنة» واتبع تعليمات المشي والسكون. اضغط «حفظ التجربة» بعد الجولات الثلاث، وارجع لها من «فتح تسجيل».'],
 ['#scores','نتائج الفريق','افتح تفاصيل الـ٢٤ فترة من تجربة الفريق الأصلية. اضغط على أي مربع عشان تعرف القرار والقياسات في الفترة دي.'],
 ['#boardOpen','افحص الـ ESP32','جرّب تدوير البوردة وتقريبها، وشوف الهوائي ومنفذ USB من زوايا مختلفة. تقدر ترجع للمقدّمة والجولة من الشريط ده.'],
 ['#expand','جهّز شاشة المناقشة','اضغط «وضع العرض» لتكبير الغرفة والرسمين مع بعض. اضغط Esc للرجوع. لو هتعرض التسجيل، وضّح للحضور إنه محفوظ.']
]
let step=0,oldScroll=0,placing=false
const card=$('hint'),spot=$('cutout')
function layout(){
 if(!tour.open||placing)return
 placing=true
 const target=document.querySelector(guide[step][0])
 const w=tour.clientWidth,h=tour.clientHeight
 card.style.width='';card.style.maxHeight=''
 const B=target.getBoundingClientRect()
 const side=Math.max(B.left,w-B.right)>card.offsetWidth+62
 if(!side)card.style.maxHeight=Math.min(h-32,Math.max(165,h*.49))+'px'
 const cw=card.offsetWidth,ch=card.offsetHeight
 if(B.top<10||B.bottom>h-10||(!side&&Math.max(B.top,h-B.bottom)<ch+60)){
  const available=side?h:h-ch-60
  const dest=(B.height<=available?(available-B.height)/2:12)
  window.scrollBy(0,B.top-dest)
 }
 const r=target.getBoundingClientRect()
 const left=Math.max(6,r.left-6),right=Math.min(w-6,r.right+6)
 let top=Math.max(6,r.top-6),bottom=Math.min(h-6,r.bottom+6)
 const midX=(left+right)/2,midY=(top+bottom)/2
 let x,y,ax,ay,bx,by,d
 if(side){
  const onRight=w-right>left
  x=onRight?Math.min(w-cw-16,right+116):Math.max(16,left-116-cw)
  y=clamp(midY-ch/2+(midY<h/2?46:-46),14,h-ch-14)
  ax=onRight?x:x+cw;ay=y+ch/2
  bx=onRight?right+9:left-9;by=midY
  d=' C '+(ax+(bx-ax)*.52)+' '+ay+' '+(bx+(ax-bx)*.42)+' '+by
 }else{
  x=clamp(midX-cw/2,12,w-cw-12)
  const below=h-bottom>=top
  y=below?Math.min(h-ch-12,bottom+85):Math.max(12,top-85-ch)
  if(below)bottom=Math.min(bottom,y-45)
  else top=Math.max(top,y+ch+45)
  ax=clamp(midX,x+34,x+cw-34);ay=below?y:y+ch;bx=midX;by=below?bottom+7:top-7
  d=' C '+ax+' '+(ay+(by-ay)*.5)+' '+bx+' '+(by+(ay-by)*.4)
 }
 Object.assign(spot.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:Math.max(20,bottom-top)+'px',borderRadius:step===0?'32px':'14px'})
 Object.assign(card.style,{left:x+'px',top:y+'px'})
 $('leader').setAttribute('d','M '+ax+' '+ay+d+' '+bx+' '+by)
 $('origin').setAttribute('cx',ax);$('origin').setAttribute('cy',ay)
 placing=false
}
function move(n){
 if(n>=guide.length){finish();return}
 step=Math.max(0,n)
 $('count').textContent=String(step+1).padStart(2,'0')+'  /  '+guide.length
 $('hintTitle').textContent=guide[step][1];$('hintBody').textContent=guide[step][2]
 $('previous').disabled=step===0
 $('forward').textContent=step===guide.length-1?'ابدأ العرض':'التالي'
 $('steps').innerHTML=guide.map((_,i)=>'<div class="'+(i<=step?'done':'')+'"></div>').join('')
 card.scrollTop=0;layout()
 if(!motion.matches){
  card.animate([{opacity:.3,transform:'scale(.98)'},{opacity:1,transform:'scale(1)'}],{duration:260})
  spot.animate([{opacity:.66},{opacity:1}],{duration:320})
  const distance=$('leader').getTotalLength()
  $('leader').animate([{strokeDasharray:'0 '+distance},{strokeDasharray:distance+' 0'}],{duration:430,easing:'ease-out'})
 }
}
function startTour(){
 oldScroll=window.scrollY
 tour.showModal();move(0);$('forward').focus({preventScroll:true})
}
function finish(){tour.close();window.scrollTo(0,oldScroll)}
tour.oncancel=e=>{e.preventDefault();finish()}
$('leave').onclick=finish
$('previous').onclick=()=>move(step-1);$('forward').onclick=()=>move(step+1)
$('tourStart').onclick=startTour
window.addEventListener('resize',()=>{layout();paint()})
// Repaint after Three.js changes the drawing buffer, even when the film is paused.
new ResizeObserver(()=>{if(film.open&&shot===2)requestAnimationFrame(()=>paint())}).observe(room)
new ResizeObserver(()=>{if(tour.open)layout()}).observe(document.querySelector('main'))
document.addEventListener('keydown',e=>{
 if(tour.open){
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(step+(e.key==='ArrowLeft'?1:-1))}
 }else if(film.open){
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)pause(!paused)}
  if(!exploring&&['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();if(e.key==='ArrowLeft')advance();else select(Math.max(0,shot-1))
  }
 }
})
openFilm()
})()
