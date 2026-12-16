'use strict'
// Rebuild the team's self-contained file with Node.js. No serial port required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8')
const web=name=>read('Source/web/'+name)
const file='WaveLab-Pro-1797365646406.json'
const sample=JSON.parse(read('Results/'+file))
assert.equal(sample.format,'wavelab-pro-1')
assert.deepEqual(Object.keys(sample).sort(),['blocks','evaluation','format'])
for(const b of sample.blocks)assert.deepEqual(Object.keys(b).sort(),['windows','y'])
const lab=require('./web/analysis.js'),fit=lab.train(sample.blocks)
assert.equal(fit.channel,11)
assert.equal(sample.blocks.flatMap(b=>b.windows.flat()).length,600)
assert.deepEqual(fit.results.map(m=>m.cm),[[11,1,1,11],[12,0,1,11]])
const csv=read('Results/Predictions.csv').trim().split(/\r?\n/).slice(1)
assert.equal(csv.length,24)
for(const [i,record] of csv.entries()){
 const [round,label,k,...cols]=record.split(',')
 const b=sample.blocks[i>>2],f=lab.features(b.windows[i%4])
 assert.equal(+round,1+Math.floor(i/8));assert.equal(+k,1+i%4)
 assert.equal(label,b.y?'Walking':'Still')
 const rest=sample.blocks.filter((_,index)=>Math.floor(index/2)!==Math.floor(i/8))
 for(const j of [0,1]){
   const a=rest.flatMap(block=>block.windows.map(w=>({y:block.y,x:lab.features(w)[j]})))
   const avg=(arr)=>arr.reduce((s,v)=>s+v,0)/arr.length
   const perColumn=(arr,fn)=>f[j].map((_,n)=>fn(arr.map(r=>r.x[n])))
   const scale=perColumn(a,col=>Math.sqrt(avg(col.map(v=>(v-avg(col))**2)))||1)
   const centers=[0,1].map(y=>perColumn(a.filter(e=>e.y===y),avg))
   const y=lab.predict({ok:true,scale,centers},f[j])
   assert.equal(cols[j],y?'Walking':'Still')
 }
}
// The source distribution builds independently of a local firmware image.
assert(sample.blocks.every(b=>b.windows.every(w=>w.every(row=>
  row.length===53 && row.every(Number.isInteger)))))
const results=read('Results/Results.html').replace(/<p class="links".*?<\/p>/,'')
let html=web('index.html').replace('<link rel="stylesheet" href="ui.css">',()=>'<style>'+web('ui.css')+'</style>')
// The product viewer shares its geometry and the same Three.js runtime with the film.
const board=read('ESP32-3D.html')
const geometry=board.slice(board.indexOf('const mats={}'),board.lastIndexOf('let az='))
assert(geometry.includes('function plate(')&&geometry.includes('key.shadow'))
html=html.replace('<!-- OPENING -->',()=>web('opening.html'))
html=html.replace('</style>',()=>web('opening.css')+'</style>')
for(const name of ['analysis.js','three.min.js','scene.js','app.js','opening.js']){
 let code=web(name)
 if(name==='opening.js'){
  const poster=fs.readFileSync(path.join(__dirname,'Documentation/hero.png')).toString('base64')
  code=code.replace('/* BOARD_MESH */',()=>geometry).replace('__POSTER__','data:image/png;base64,'+poster)
 }
 if(name==='three.min.js')code='/*\n'+web('LICENSE')+'\n*/\n'+code
 if(name==='app.js')code='window.teamCapture='+JSON.stringify(sample)+';\nwindow.teamResultsHTML='+JSON.stringify(results)+';\n'+code
 html=html.replace('<script src="'+name+'"></script>',()=>'<script>\n'+code.replace(/<\/script/gi,'<\\/script')+'\n</script>')
}
assert(!html.includes('<script src='))
fs.writeFileSync(path.join(root,'Live-3D.html'),html)
console.log('Verified 600 numeric rows, 48 held-out predictions and both confusion matrices.')
