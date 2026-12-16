// Same 5-second windows and same held-out rounds for both modalities.
// Firmware order: LLTF -26..-2, +2..+26. One magnitude per retained bin.
const Lab = (() => {
 const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
 const sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))}
 const diff=a=>a.slice(1).map((x,i)=>Math.abs(x-a[i]))
 const transpose=a=>a[0].map((_,i)=>a.map(r=>r[i]))
 const range=a=>Math.max(...a)-Math.min(...a)
 const valid=r=>Array.isArray(r)&&r.length===53&&r.every(Number.isInteger)&&r[0]>=0&&r[0]<=4294967295&&r[1]<0&&r[1]>=-110&&r[2]>0&&r[2]<=14&&r.slice(3).every(v=>v>=0&&v<=182)&&mean(r.slice(3))>0
 function parse(line){
   if(!/^WP1,D,\d+,-\d+,\d+(,\d+){50}$/.test(line))return null
   const row=line.split(',').slice(2).map(Number)
   return valid(row)?row:null
 }
 function features(rows){
   if(!Array.isArray(rows)||rows.length<20||rows.length>25||!rows.every(valid))return null
   const duration=rows.at(-1)[0]-rows[0][0]
   if(duration<4200||duration>=5000||rows.some((r,i)=>r[2]!==rows[0][2]||(i&&(r[0]<=rows[i-1][0]||r[0]-rows[i-1][0]>550))))return null
   const r=rows.map(row=>row[1])
   const a=transpose(rows.map(row=>{const bins=row.slice(3),m=mean(bins);return bins.map(x=>x/m)}))
   const drift=x=>Math.abs(mean(x.slice(0,5))-mean(x.slice(-5)))
   return [[sd(r),range(r),mean(diff(r)),drift(r)],
           [mean(a.map(sd)),mean(a.map(range)),mean(a.map(x=>mean(diff(x)))),mean(a.map(drift))]]
 }
 function fit(examples,index){
   const mat=examples.map(e=>e.f[index])
   const scale=transpose(mat).map(col=>sd(col)||1)
   const centers=[0,1].map(y=>transpose(examples.filter(e=>e.y===y).map(e=>e.f[index])).map(mean))
   const delta=centers[0].map((a,i)=>(centers[1][i]-a)/scale[i])
   return {scale,centers,ok:Math.hypot(...delta)>1e-6}
 }
 function predict(m,f){
   if(!m.ok)return null
   const d=m.centers.map(row=>Math.hypot(...row.map((x,i)=>(x-f[i])/m.scale[i])))
   return d[1]<d[0]?1:0
 }
 const plan=[0,1,1,0,0,1]
 function train(blocks){
   if(!Array.isArray(blocks)||blocks.length!==6)throw Error('يلزم إكمال الجولات الثلاث')
   let channel,previous=-1
   const examples=[]
   blocks.forEach((block,i)=>{
     if(block.y!==plan[i]||!Array.isArray(block.windows)||block.windows.length!==4)throw Error('ترتيب التسجيل غير صالح')
     for(const rows of block.windows){
       const f=features(rows)
       if(!f||rows[0][0]<=previous)throw Error('توقيت التسجيل غير صالح')
       channel??=rows[0][2]
       if(rows[0][2]!==channel)throw Error('تغيّرت القناة أثناء التسجيل')
       previous=rows.at(-1)[0]
       examples.push({f,y:block.y,round:Math.floor(i/2)})
     }
   })
   const models=[0,1].map(k=>fit(examples,k))
   const results=models.map((m,k)=>{
     if(!m.ok)return null
     let cm=[0,0,0,0]
     for(let fold=0;fold<3;fold++){
       const sub=fit(examples.filter(e=>e.round!==fold),k)
       if(!sub.ok)return null
       for(const e of examples.filter(e=>e.round===fold))cm[e.y*2+predict(sub,e.f[k])]++
     }
     return {cm,accuracy:(cm[0]+cm[3])/24}
   })
   return {models,results,channel}
 }
 // One measured packet per 200 ms bin, never fill missing values.
 class Window {
   constructor(){this.clear()}
   clear(){this.t=null;this.rows=[];this.slot=-1}
   put(row){
     let output
     if(this.t===null)this.t=row[0]
     if(row[0]-this.t>=5000){
       output=this.rows
       this.clear()
       this.t=row[0]
     }
     const slot=Math.floor((row[0]-this.t)/200)
     if(slot>this.slot){this.rows.push(row);this.slot=slot}
     return output
   }
 }
 // Keep the training and held-out folds disjoint. Only the display uses overlapping windows.
 class Rolling {
   constructor(){this.clear()}
   clear(){this.origin=null;this.slots=[];this.votes=[]}
   put(row,models,sampled=false){
     const last=this.slots.at(-1)
     if(last&&(row[2]!==last.row[2]||row[0]<=last.row[0]||row[0]-last.row[0]>550))this.clear()
     this.origin??=row[0]
     // A saved file already contains one representative per occupied bin.
     const slot=sampled?(this.slots.at(-1)?.slot??-1)+1:Math.floor((row[0]-this.origin)/200)
     if(this.slots.at(-1)?.slot===slot)return
     this.slots.push({slot,row})
     while(this.slots[0].slot<=slot-25||row[0]-this.slots[0].row[0]>=5000)this.slots.shift()
     if(row[0]-this.origin<4750)return
     const f=features(this.slots.map(s=>s.row))
     if(!f){this.votes=[];return [null,null]}
     const pair=models.map((m,i)=>predict(m,f[i]))
     this.votes.push(pair)
     if(this.votes.length>3)this.votes.shift()
     if(this.votes.length<3)return this.votes[0]
     return pair.map((y,i)=>y===null?null:Number(this.votes.filter(p=>p[i]===1).length>=2))
   }
 }
 function demoRow(ms,y,seed=0){
   const t=ms/1000+seed, n=Math.sin(t*19.3)*.7+Math.cos(t*8.1)*.5
   const r=Math.round(-53+n+(y?4.3*Math.sin(4*t)+2*Math.cos(8*t):.55*Math.cos(t)))
   const bins=Array.from({length:50},(_,j)=>{
     const x=j/50
     const ripple=6*Math.cos(17*x+t*.21)+3*Math.sin(x*29+t*.6)
     const step=y?7*Math.sin(11*x+t*4)+5*Math.cos(25*x-3*t):0
     return Math.max(1,Math.round(21+ripple+step+n))
   })
   return [ms,r,6,...bins]
 }
 function demoModel(){
   return train(plan.map((y,i)=>({y,windows:Array.from({length:4},(_,k)=>Array.from({length:25},(_,j)=>demoRow(25000*i+5000*k+200*j,y,3.4)))})))
 }
 return {parse,features,train,predict,Window,Rolling,plan,demoModel,demoRow,mean}
})()
if(typeof module!=='undefined')module.exports=Lab
