'use strict';
(()=>{
const $=id=>document.getElementById(id), text=(id,s)=>$(id).textContent=s
const say=s=>text('status',s)
const labels=['سكون','حركة'],plots=['line','heat']
let mode='idle', clock=0, paused=false, packets=[], decisions=[null,null], trained=null, archive=null, source=null
let recording=null, window5=new Lab.Window(), currentChannel=null, lastWall=0, stale=false, replayIndex=0, replayRows=[]
const rolling=new Lab.Rolling(),team=Lab.train(window.teamCapture.blocks)
$('scores').onclick=()=>{
 const view=$('teamResults').querySelector('iframe')
 if(!view.srcdoc)view.srcdoc=window.teamResultsHTML
 $('teamResults').showModal()
}
function replay(){
 const data=archive||window.teamCapture
 replayRows=data.blocks.flatMap(b=>b.windows.flat())
 trained=Lab.train(data.blocks)
 setMode('replay',archive?'إعادة تسجيل محفوظ • البوردة غير متصلة':'تجربة الفريق المسجّلة • البوردة غير متصلة')
}
const driver=()=>Number($('driver').value)
let currentColor='#8298ad'
function beamShade(db){
 const stops=[[ -80,[255,106,100]],[-65,[255,177,75]],[-57,[88,181,255]],[-47,[65,244,184]]]
 const x=Math.max(-80,Math.min(-47,db??-80))
 const j=Math.max(1,stops.findIndex(stop=>stop[0]>=x))
 const [a,from]=stops[j-1],[b,to]=stops[j]
 const shade=from.map((v,i)=>Math.round(v+(to[i]-v)*(x-a)/(b-a)))
 return db==null?'#8298ad':'#'+shade.map(n=>n.toString(16).padStart(2,'0')).join('')
}
window.beamShade=beamShade
function signal(db){
 currentColor=beamShade(db)
 const n=db==null?0:db>=-55?4:db>=-65?3:db>=-75?2:1
 document.documentElement.style.setProperty('--beam',currentColor)
 document.querySelectorAll('.bars b').forEach((el,i)=>el.classList.toggle('on',i<n))
 text('level',['لا توجد إشارة','ضعيفة','منخفضة','متوسطة','قوية'][n])
 text('sceneDb',n?db+' dBm':'— dBm')
}
function syncRoom(){
 const y=decisions[driver()]
 const waiting=stale?'انقطع البث':recording?'تسجيل':mode==='wait'?'جاري الاتصال':mode==='idle'?'في الانتظار':!trained?'يلزم التدريب':currentChannel&&trained.channel!==currentChannel?'قناة مختلفة':'جاري القياس'
 text('sceneState',labels[y]??waiting)
 document.querySelector('.room').dataset.state=['still','motion'][y]||'waiting'
 const detail=paused?'متوقف مؤقتًا':mode==='replay'?'قياسات محفوظة بدون فترات الاستعداد':$('status').textContent
 text('presentSource',$('mode').textContent+'   ·   '+detail)
}
$('driver').onchange=syncRoom
$('profileOption').hidden=!team
let dirty=true, saved=true
function setMode(next,msg){
 mode=next;paused=false;clock=0;replayIndex=0;stale=false;recording=null;currentChannel=null
 packets=[];lastWall=0;window5.clear();rolling.clear();dirty=true;signal(null)
 text('quality','أول قرار بعد حوالي ٥ ثوانٍ')
 text('mode',({demo:'●  محاكاة',live:'●  مباشر',replay:'●  تسجيل',wait:'○  اتصال',idle:'○  متوقف'})[mode])
 $('mode').classList.toggle('live',mode==='live')
 text('connect',source?'قطع الاتصال':'توصيل ESP32')
 $('load').disabled=!!source
 $('record').disabled=true;text('record','تدريب ومقارنة')
 $('demo').disabled=!!source
 text('demo',mode==='idle'?'تشغيل التسجيل':'إيقاف مؤقت')
 say(msg);text('db','— dBm');text('channel','');$('progress').value=0
 metrics();verdict([null,null],'في انتظار البيانات')
}
function metrics(){
 for(const id of ['reopen','tourStart','boardOpen'])$(id).disabled=!!recording||mode==='wait'
 $('save').disabled=mode==='demo'||!archive||!!recording
 ;['rm','cm'].forEach((id,i)=>{
   let score=trained?.results[i]
   text(id,mode==='demo'?'نموذج توضيحي • بدون تقييم حقيقي':!trained?'التدريب متاح بعد استقبال الإشارة':!score?'تعذّر فصل الحالتين في إحدى الجولات':
   'اختبار الجولات '+(100*score.accuracy).toFixed(1)+'%  ·  إنذارات غلط '+score.cm[1]+'  ·  حركة فائتة '+score.cm[2])
 })
}
function verdict(pair,msg){
 decisions=pair
 ;['rs','cs'].forEach((id,i)=>{
   text(id,labels[pair[i]]??'—');$(id).classList.toggle('walk',pair[i]===1)
   const plot=i?'plotCSI':'plotRSSI'
   text(plot,labels[pair[i]]??'—');$(plot).classList.toggle('walk',pair[i]===1)
 })
 text('outcome',msg||(pair.includes(null)?'قرار غير متاح':pair[0]===pair[1]?'اتفاق النموذجين':'اختلاف النموذجين'))
 syncRoom()
}
function beep(){
 try{
   const a=window.sound
   if(!a)return
   let o=a.createOscillator(),g=a.createGain()
   o.frequency.value=730;g.gain.value=.065;o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.13)
 }catch{}
}
function abortTraining(msg){
 recording=null;window5.clear();rolling.clear();text('record','تدريب ومقارنة');say(msg);metrics();verdict([null,null],'في انتظار القياس')
}
function stageAt(ms){
 const rec=recording
 rec.start=ms;rec.windows=[];rec.ready=true
 window5.clear();beep()
}
function capture(row){
 const rec=recording, i=rec.blocks.length, y=Lab.plan[i]
 if(rec.start===null)stageAt(row[0])
 if(rec.ready && row[0]-rec.start>=5000){rec.ready=false;rec.start=row[0];beep()}
 const title='الجولة '+(1+Math.floor(i/2))+' من ٣   ·   '
 if(rec.ready){
   say(title+(y?'استعد للمشي':'استعد للسكون')+'   ·   '+Math.ceil((5000-row[0]+rec.start)/1000)+' ث')
   return
 }
 const out=window5.put(row)
 if(out){
   if(!Lab.features(out)){
     if(++rec.retries>2){abortTraining('القراءات ضعيفة. قرّب اللوحة من الراوتر أو جرّب راوتر تاني');return}
     stageAt(row[0])
     verdict([null,null],'هنعيد الجزء بسبب نقص القراءات');return
   }
   rec.windows.push(out)
   if(rec.windows.length===4){
     rec.blocks.push({y,windows:rec.windows});rec.retries=0
     if(rec.blocks.length===6){
       const data=rec.blocks
       try{
         const fit=Lab.train(data)
         trained=fit;archive={format:'wavelab-pro-1',blocks:data};saved=false
         abortTraining('التدريب اكتمل   ·   احفظ التجربة قبل إغلاق الصفحة')
         $('progress').value=1;beep()
       }catch(e){abortTraining(e.message)}
       return
     }
     stageAt(row[0]);return
   }
 }
 const amount=rec.windows.length*5+(row[0]-window5.t)/1000
 $('progress').value=(i*20+amount)/120
 say(title+(y?'امشِ بين اللوحة والراوتر':'اثبت مكانك')+'   ·   '+Math.ceil(20-amount)+' ث')
 verdict([null,null],'تسجيل '+labels[y]+'  ·  '+(i+1)+' / 6')
}
function receive(row){
 const ms=row[0], prev=packets.at(-1)
 if(prev && (ms<=prev[0]||ms-prev[0]>550||row[2]!==currentChannel)){
   if(recording)abortTraining('التسجيل توقف بسبب انقطاع البيانات أو تغيّر القناة. أعد التدريب')
   window5.clear();rolling.clear();verdict([null,null],'بداية قياس جديد')
   if(ms<=prev[0]||row[2]!==currentChannel)packets=[]
 }
 if(stale){stale=false;say('رجعت القراءات • ابدأ التدريب أو تابع العرض')}
 lastWall=performance.now();currentChannel=row[2]
 if(mode==='live')$('record').disabled=false
 packets.push(row);while(packets.length>350||ms-packets[0][0]>15000)packets.shift()
 dirty=true
 signal(row[1])
 text('db',row[1]+' dBm')
 text('channel','CH '+row[2]+'  /  '+(row[2]===14?2484:2407+row[2]*5)+' MHz')
 text('quality',packets.filter(p=>ms-p[0]<1000).length+' حزمة في آخر ثانية   ·   نافذة متحركة ٥ ثوانٍ')
 if(recording){capture(row);syncRoom();return}
 if(!trained){verdict([null,null],'جاهز للتدريب');return}
 if(currentChannel!==trained.channel){
   if(mode==='live')say('قناة الراوتر مختلفة • اضغط تدريب ومقارنة في المكان الحالي')
   verdict([null,null],'القناة مختلفة • أعد التدريب');return
 }
 const pair=rolling.put(row,trained.models,mode==='replay')
 $('progress').value=Math.min(1,(ms-rolling.origin)/4800)
 if(pair)verdict(pair)
 else if(!decisions.some(y=>y!==null))syncRoom()
}
$('record').onclick=()=>{
 if(mode!=='live'||stale)return
 if(recording){abortTraining('التسجيل اتلغى');return}
 if(!saved&&!confirm('التدريب الجديد هيحل محل التسجيل غير المحفوظ لو اكتمل. نكمّل؟'))return
 try{window.sound??=new AudioContext();window.sound.resume()}catch{}
 recording={blocks:[],start:null,retries:0}
 verdict([null,null],'معايرة التسجيل');metrics();text('record','إلغاء التدريب')
}
window.addEventListener('beforeunload',e=>{if(!saved||recording){e.preventDefault();e.returnValue=''}})
$('help').onclick=()=>$('explain').showModal()
$('demo').onclick=()=>{
 if(mode==='idle'){replay();return}
 paused=!paused;text('demo',paused?'استكمال':'إيقاف مؤقت');syncRoom()
}
$('save').onclick=()=>{
 if(!archive)return
 const link=document.createElement('a')
 const [RSSI,CSI]=Lab.train(archive.blocks).results
 const data={...archive,evaluation:{method:'Leave one paired round out',order:['TN','FP','FN','TP'],RSSI,CSI}}
 link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
 link.download='WaveLab-Pro-'+Date.now()+'.json'
 link.click();saved=true;setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
$('load').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const file=$('file').files[0];$('file').value=''
 if(!file||source||(!saved&&!confirm('استبدال التسجيل الحالي غير المحفوظ؟')))return
 try{
   if(file.size>2000000)throw Error()
   const data=JSON.parse(await file.text())
   if(data.format!=='wavelab-pro-1'||source)throw Error()
   const fit=Lab.train(data.blocks)
   archive={format:data.format,blocks:data.blocks.map(({y,windows})=>({y,windows}))};saved=true
   replayRows=archive.blocks.flatMap(b=>b.windows.flat())
   trained=fit
   setMode('replay','تسجيل محفوظ • تشغيل متكرر بدون فترات الاستعداد')
 }catch{say('الملف غير صالح. اختار تسجيل JSON من WaveLab Pro')}
}
let pending=false
$('connect').onclick=()=>{
 if(source){disconnect(source,'تم فصل البوردة');return}
 if(!navigator.serial){say('افتح الصفحة في Chrome أو Edge على الكمبيوتر لدعم USB');return}
 $('profileOption').hidden=false
 $('profileOption').lastChild.textContent=archive?' استخدام النموذجين من التسجيل الحالي على قناة '+archive.blocks[0].windows[0][0][2]:' استخدام نموذجَي الفريق المحفوظين على القناة ١١'
 $('setup').showModal()
}
const encode=s=>btoa(String.fromCharCode(...new TextEncoder().encode(s)))
async function send(s,command){
 const writer=s.port.writable.getWriter()
 try{await writer.write(new TextEncoder().encode('WP1,'+command+'\n'))}finally{writer.releaseLock()}
}
async function disconnect(s,msg){
 if(source!==s || s.ending)return
 s.ending=true;clearTimeout(s.timeout);clearInterval(s.keep);s.join=''
 $('connect').disabled=true
 try{if(s.ready)await send(s,'STOP')}catch{}
 try{if(s.reader)await s.reader.cancel()}catch{}
 try{await s.port.close()}catch{}
 source=null;pending=false;$('connect').disabled=false
 setMode('idle',msg)
}
function deadline(s,ms,reason){
 clearTimeout(s.timeout);s.timeout=setTimeout(()=>disconnect(s,reason),ms)
}
async function handle(s,line){
 if(source!==s||s.ending)return
 if(line==='WP1,READY'&&!s.ready){
   s.ready=true
   say('تم التحقق من Pro • جاري الاتصال بالراوتر')
   deadline(s,30000,'انتهت مهلة الاتصال. راجع بيانات الشبكة')
   await send(s,s.join);s.join='';return
 }
 if(!s.ready)return
 if(line==='WP1,LINK'){
   s.link=true
   say('تم الاتصال بالراوتر • في انتظار أول حزمة CSI')
   deadline(s,10000,'مفيش قراءات CSI. جرّب راوتر 2.4 GHz بيدعم الرد على Ping')
   s.keep=setInterval(()=>send(s,'KEEP').catch(()=>disconnect(s,'انقطع اتصال USB')),5000)
   return
 }
 const errors={NO_WIFI:'راجع اسم الشبكة وكلمة السر وتردد 2.4 GHz',NO_CSI:'لم تصل قراءات CSI. جرّب راوتر آخر يدعم Ping',BAD:'راجع طول اسم الشبكة وكلمة السر',CONFIG:'تعذّر تفعيل CSI',LOST:'انقطع اتصال الراوتر',PING:'تعذّر تشغيل قياس الراوتر',BYE:'توقف البث'}
 if(line.startsWith('WP1,')&&Object.hasOwn(errors,line.slice(4))){void disconnect(s,errors[line.slice(4)]);return}
 if(!s.link)return
 const row=Lab.parse(line)
 if(!row)return
 if(mode!=='live'){
   clearTimeout(s.timeout)
   setMode('live',trained?'النموذجان من التسجيل المحفوظ • أعد التدريب لو المكان اتغيّر':'وصلت قراءات حقيقية • اضغط تدريب ومقارنة')
 }
 receive(row)
}
$('join').onsubmit=async e=>{
 e.preventDefault()
 if(source||pending)return
 const name=$('ssid').value,key=$('key').value
 if(new TextEncoder().encode(name).length>32||new TextEncoder().encode(key).length>64){alert('راجع طول بيانات الشبكة');return}
 pending=true
 let port
 try{port=await navigator.serial.requestPort()}catch{pending=false;return}
 $('setup').close();$('key').value=''
 const s=source={port,join:'JOIN,'+encode(name)+','+encode(key)}
 trained=$('useProfile').checked?(archive?Lab.train(archive.blocks):team):null
 setMode('wait','في انتظار برنامج Pro على البوردة')
 $('connect').disabled=true
 try{
   await port.open({baudRate:115200,bufferSize:16384})
   $('connect').disabled=false
   deadline(s,8000,'لم نجد برنامج Pro على البوردة. لم تُرسل بيانات الشبكة')
   const decoder=new TextDecoder();let buffer=''
   const reader=s.reader=port.readable.getReader()
   try{
     while(!s.ending){
       const {value,done}=await reader.read()
       if(done)break
       buffer+=decoder.decode(value,{stream:true})
       const lines=buffer.split('\n');buffer=lines.pop()
       if(buffer.length>1024)buffer=''
       for(const line of lines)await handle(s,line.trim())
     }
   }finally{reader.releaseLock()}
   if(!s.ending)await disconnect(s,'انقطع اتصال USB')
 }catch{await disconnect(s,'تعذّر الاتصال بالمنفذ. اقفل البرامج التانية وراجع الكابل')}
}
function paint(id){
 const el=$(id),w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 const ratio=Math.min(devicePixelRatio||1,2)
 el.width=w*ratio;el.height=h*ratio
 const g=el.getContext('2d');g.scale(ratio,ratio)
 const left=34,ww=w-left-4,now=packets.at(-1)?.[0]||0
 const xx=row=>left+ww*(1-(now-row[0])/15000)
 g.font='12px Segoe UI';g.fillStyle='#a3bed4';g.textAlign='right';g.direction='ltr'
 if(id==='heat'){
   const palette=[[20,31,68],[33,87,156],[33,191,206],[248,218,100],[255,119,90]]
   g.fillText('+26',29,11);g.fillText('±2',29,h/2+4);g.fillText('-26',29,h-2)
   packets.forEach((row,i)=>{
     const bins=row.slice(3),base=Lab.mean(bins)
     const x=xx(row),dx=Math.min(ww*.02,(packets[i+1]?xx(packets[i+1]):w-2)-x)
     bins.forEach((v,j)=>{
       const t=Math.max(0,Math.min(3.999,v/base*2)),k=Math.floor(t)
       g.fillStyle='rgb('+palette[k].map((a,b)=>Math.round(a+(palette[k+1][b]-a)*(t-k))).join(',')+')'
       g.fillRect(x,h*(49-j)/50,dx+.5,h/50+.5)
     })
   })
 }else{
   const vals=packets.map(p=>p[1])
   const top=Math.ceil((Math.max(-44,...vals)+2)/5)*5,low=Math.floor((Math.min(-64,...vals)-2)/5)*5
   const y=v=>6+(top-v)/(top-low)*(h-12)
   g.strokeStyle='#213e50'
   for(let i=0;i<=4;i++){
     const v=Math.round(low+(top-low)*i/4)
     g.fillText(v,28,y(v)+4);g.beginPath();g.moveTo(left,y(v));g.lineTo(w,y(v));g.stroke()
   }
   for(let i=0;i<6;i++){g.beginPath();g.moveTo(left+ww*i/5,5);g.lineTo(left+ww*i/5,h-5);g.stroke()}
   g.lineWidth=2;g.strokeStyle=currentColor;g.beginPath()
   packets.forEach((r,i)=>{const start=!i||r[0]-packets[i-1][0]>550;g[start?'moveTo':'lineTo'](xx(r),y(r[1]))});g.stroke()
   if(vals.length){g.fillStyle='#cffcf3';g.beginPath();g.arc(w-4,y(vals.at(-1)),3,0,2*Math.PI);g.fill()}
 }
}
window.addEventListener('resize',()=>dirty=true)
let last=0,phase=0,rendered=0,seconds=0
function loop(t){
 const dt=Math.min(100,t-last);last=t
 const covered=$('film').open
 if(!paused){
   if(mode==='replay'&&!covered){
     clock+=dt
     if(clock>=200){
       clock-=200
       if(replayIndex===replayRows.length){replayIndex=0;rolling.clear();packets=[];verdict([null,null],'إعادة التسجيل')}
       const row=replayRows[replayIndex++]
       receive(row)
     }
   }
   if(mode==='live'&&lastWall&&t-lastWall>1800&&!stale){
     stale=true;abortTraining('البيانات اتوقفت • الرسم يعرض آخر قراءات');text('db','— dBm');$('record').disabled=true
     signal(null);text('quality','في انتظار رجوع الإشارة');$('progress').value=0
   }
 }
 if(!covered&&t-rendered>=32){
   if(dirty){plots.forEach(paint);dirty=false}
   const y=decisions[driver()],elapsed=paused?0:Math.min(.12,(t-rendered)/1000)
   seconds+=elapsed
   if(y===1)phase+=elapsed*1.55
   if(y===null)phase=0
   window.roomPose?.(seconds,1.18*Math.sin(phase),phase,y===1,y!==null,
     stale?null:packets.at(-1),currentColor,elapsed)
   rendered=t
 }
 requestAnimationFrame(loop)
}
replay()
// Prime the replay with the first real window, including the first plotted decision.
while(replayIndex<25)receive(replayRows[replayIndex++])
requestAnimationFrame(loop)
})()
