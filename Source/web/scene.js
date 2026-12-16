try {
const interference=1;
const $=id=>document.getElementById(id), T=THREE, stage=$('stage'),scene=new T.Scene(), camera=new T.OrthographicCamera(-4,4,3,-3,.01,60);
const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
stage.prepend(renderer.domElement);
renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const v=(...p)=>new T.Vector3(...p), mats=new Map();
function add(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
const group=(...p)=>add(p[0],new T.Group(),...p.slice(1));
const cube=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,20,14), cyl=new T.CylinderGeometry(1,1,1,20);
function mesh(p,g,x,y,z,a,b,c,color){
 if(!mats.has(color))mats.set(color,typeof color==='string'&&color[0]=='!'?new T.MeshBasicMaterial({color:color.slice(1)}):new T.MeshStandardMaterial({color,roughness:.72}));
 let o=add(p,new T.Mesh(g,mats.get(color)),x,y,z);o.scale.set(a,b,c);o.castShadow=o.receiveShadow=!o.material.isMeshBasicMaterial;return o
}
const box=(p,...args)=>mesh(p,cube,...args),ball=(p,...args)=>mesh(p,sphere,...args),rod=(p,x,y,z,r,h,c)=>mesh(p,cyl,x,y,z,r,h,r,c);
const aqua='!#58ffdc',gold='!#ffc168',navy=0x13283a,ivory=0xf3f0da,wood=0xba7951;
const skyFill=add(scene,new T.HemisphereLight(0xc9dbff,0xffba9d,1.39));
const wallLights=[];
const sun=add(scene,new T.DirectionalLight(0xffe4ca,1.76),4,8,3);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.1,far:25});sun.shadow.normalBias=.011;sun.shadow.bias=-.0002;
add(scene,new T.DirectionalLight(0x989aff,1.95),-4,2,-4);
const room=group(scene);
box(room,0,-.16,0,5.26,.26,4.38,0x18243c);
box(room,0,-.07,0,5.27,.018,4.39,aqua);
box(room,0,-.03,0,5.18,.06,4.30,0x3f3943);

for(let j=0;j<22;j++){
 let edge=-2.58;
 while(edge<2.57){
  let w=Math.min(2.58-edge,edge===-2.58?.55+.54*(j%3):1.68);
  box(room,edge+w/2,.002,(j-10.5)*.195,w-.004,.014,.192,[0x946750,0x996e57,0x976951,0x966c57][(j+Math.floor(5*edge)+20)%4]);
  edge+=w
 }
}
box(room,0,.012,.22,2.17,.006,3.01,0x254d65);
for(let side of [-1,1]){
 for(let i=0;i<13;i++){
  const motif=group(room,.91*side,.016,-1.06+i*.214);
  motif.rotation.y=Math.PI/4;
  for(let j of [-1,1]){
   box(motif,j*.05,0,0,.01,.001,.11,0x779ca6);
   box(motif,0,0,j*.05,.11,.001,.01,0x779ca6);
  }
  box(motif,0,0,0,.035,.001,.035,0xd1ac77)
 }
 for(let j=0;j<44;j++)box(room,-1.04+j*.048,.012,.22+side*1.536,.023,.002,.065,0xafa697)
}
for(let i of [-1,1]){
 box(room,i*1.025,.016,.22,.012,.002,2.90,0x7689a3);
 box(room,0,.016,.22+i*1.445,2.06,.002,.012,0x7689a3)
}
box(room,0,.95,-2.12,5.2,1.9,.1,0x343c61);
box(room,0,1.91,-2.12,5.24,.045,.12,0x656b91);
box(room,0,.10,-2.04,5.2,.18,.06,0x191d38);

for(let side of [-1,1]){
 for(let i=0;i<12;i++)box(room,side*(2.53-i*.075),.984,-2.035,.042,1.84,.06,wood);
 box(room,side*1.635,.97,-1.99,.025,1.79,.025,'!#ffcd85');
 wallLights.push(add(scene,new T.PointLight(0xff9a42,1.1,2.4,1.7),1.65*side,1.1,-1.78))
}
box(room,0,1.37,-2.025,2.84,.93,.06,0x151c36);
const mural=document.createElement('canvas');mural.width=1024;mural.height=312;
const mc=mural.getContext('2d'),sky=mc.createLinearGradient(0,0,0,300);
['#36406f','#876aa6','#f49183','#ffd7a0'].forEach((c,i)=>sky.addColorStop(i/3,c));mc.fillStyle=sky;mc.fillRect(0,0,1024,312);
mc.fillStyle='#ffdfa3';mc.beginPath();mc.arc(728,135,70,0,Math.PI*2);mc.fill();
for(let i=0;i<60;i++){mc.fillStyle='#ffe4cd';mc.fillRect((i*211)%1024,(i*43)%98,2,2)}
for(let k=0;k<4;k++){
 mc.beginPath();mc.moveTo(0,312);
 for(let x=0;x<1025;x+=4)mc.lineTo(x,152+36*k+Math.sin(.009*x+k*3)*32+12*Math.sin(.02*x+k)+5*Math.sin(.053*x));
 mc.lineTo(1024,312);mc.fillStyle=['#ae6580','#704e75','#423e6e','#222947'][k];mc.fill()
}
for(let i=0;i<115;i++){
 let x=i*9,h=5+(i*117)%34,y=312-h;
 mc.fillStyle='#181e3b';mc.fillRect(x,y,10,h);
 mc.fillStyle=i%3?'#eaa186':'#92a6e2';mc.fillRect(x+2,y+3,2,2)
}
for(let [x,y] of [[260,98],[291,80],[330,106],[540,58]]){
 mc.beginPath();mc.moveTo(x-10,y-3);mc.quadraticCurveTo(x-4,y-4,x,y+2);mc.quadraticCurveTo(x+5,y-4,x+10,y-3);mc.strokeStyle='#403353';mc.lineWidth=2;mc.stroke()
}
const panorama=new T.CanvasTexture(mural);panorama.colorSpace=T.SRGBColorSpace;
add(scene,new T.Mesh(new T.PlaneGeometry(2.76,.84),new T.MeshBasicMaterial({map:panorama})),0,1.37,-1.989);
for(let side of [-1,1])box(room,.42*side,1.37,-1.978,.026,.87,.025,0x151c36);
box(room,0,.896,-1.955,2.96,.044,.16,0xba8657);
box(room,0,.88,-1.884,2.91,.012,.011,'!#ffe4ab');
function cushion(p,x,y,z,w,h,d,c){
 const r=Math.min(.072,h*.43,w*.42,d*.42),geo=new T.BoxGeometry(w,h,d,12,10,10);
 const pos=geo.attributes.position,n=geo.attributes.normal,lim=v(w/2-r,h/2-r,d/2-r),neg=lim.clone().negate();
 for(let i=0;i<pos.count;i++){
  const a=v().fromBufferAttribute(pos,i),center=a.clone().clamp(neg,lim),norm=a.sub(center).normalize();
  center.addScaledVector(norm,r);pos.setXYZ(i,center.x,center.y,center.z);n.setXYZ(i,norm.x,norm.y,norm.z)
 }
 return mesh(p,geo,x,y,z,1,1,1,c)
}
const sofa=group(room,0,0,-1.64);
box(sofa,0,.18,0,2.2,.24,.71,0x1a495b);
for(let i of [-1,1]){
 cushion(sofa,i*.49,.36,.04,.965,.19,.65,0x437bbb);
 cushion(sofa,i*.49,.59,-.25,.968,.57,.19,0x3c649d);
 cushion(sofa,i*1.06,.415,.02,.19,.45,.74,0x335986);
 let pillow=group(sofa,i*.73,.61,-.01);pillow.rotation.z=i*.24;cushion(pillow,0,0,0,.36,.36,.14,i==1?0xf3aa4d:ivory)
}
for(let i of [-1,1]){
 let pot=group(room,2.17*i,0,-1.56);
 if(i===1){pot.scale.setScalar(.45);pot.position.set(2.28,.715,-1.67)}
 rod(pot,0,.23,0,.215,.44,ivory);rod(pot,0,.454,0,.195,.01,navy);
 for(let k=0;k<11;k++){let leaf=group(pot,0,.44,0);leaf.rotation.y=k*2.4;
 let stem=group(leaf);stem.rotation.x=.2+.17*(k%5);
 ball(stem,0,.38,0,.092,.34+.045*(k%3),.04,[0x318269,0x72b385,0x1f6153][k%3])}
}
// Low walnut cabinet, books and a reading light, behind the walking area.
const cabinet=group(room,1.975,0,-1.68);
for(let x of [-.4,.4])for(let dz of [-.16,.16])rod(cabinet,x,.083,dz,.026,.16,0xb9894c);
for(let y of [.17,.423,.69])box(cabinet,0,y,0,1.035,.05,.48,wood);
for(let x of [-.476,.476,.02])box(cabinet,x,.43,0,.042,.5,.46,0x77462e);
box(cabinet,0,.42,-.22,1,.51,.019,0x352334);
for(let j=0;j<3;j++)for(let i=0;i<6;i++){
 const x=(j===1?.08:-.41)+.066*i,y=j===2?.448:.196,h=.145+.022*((i+j)%3);
 box(cabinet,x,y+h/2,.067,.055,h,.238,[0x518b88,0xbf593a,0xdbc99e,0x3e496c,0xc69445][(i+2*j)%5]);
 box(cabinet,x,y+h-.04,.188,.05,.009,.004,ivory)
}
const lamp=group(cabinet,-.185,.715,0);
rod(lamp,0,.019,0,.125,.038,navy);rod(lamp,0,.236,0,.016,.44,0xc18a47);
mesh(lamp,new T.CylinderGeometry(.123,.203,.25,32),0,.51,0,1,1,1,'!#ffdda4');
rod(lamp,0,.39,0,.205,.012,'!#ffb361');
add(scene,new T.PointLight(0xffb563,1.24,1.45,1.65),1.79,1.065,-1.57);
for(let j=0;j<2;j++){
 const x=-2.31+j*.365,h=1.58-j*.18;
 box(room,x,1.86,-1.87,.04,.04,.34,navy);
 rod(room,x,(1.86+h)/2,-1.72,.008,1.86-h,navy);
 rod(room,x,h,-1.72,.051,.08,0xc39258);
 ball(room,x,h-.118,-1.72,.112,.112,.112,'!#fff0c2')
}
const z=.25;
for(let side of [-1,1]){
 let table=group(room,1.5*side,0,z);
 for(let x of [-.27,.27])for(let a of [-.23,.23])box(table,x,.43,a,.048,.86,.048,navy);
 cushion(table,0,.87,0,.76,.075,.64,0xcd9368);
 box(table,0,.293,0,.575,.032,.494,0x8f6144);
 for(let j=0;j<3;j++){
  const book=group(table,-.04,.331+j*.047,0);
  book.rotation.y=(j-1)*.13;
  box(book,0,0,0,.343,.043,.24,[0xca693f,0x276574,0xce9e55][j]);box(book,0,0,.122,.325,.028,.004,ivory)
 }
 box(table,0,.83,0,.75,.022,.63,navy);
 if(side<0){
 cushion(table,0,.975,0,.46,.125,.32,0x1c3044);
 for(let i of [-1,1])rod(table,.18*i,1.16,-.11,.016,.42,navy).rotation.z=-i*.16;
 for(let i=0;i<5;i++)ball(table,-.125+i*.052,.98,.161,.012,.009,.005,aqua)
 }else{
 let pcb=group(table,0,1.088,.02);pcb.rotation.x=-.16;
 box(pcb,0,0,0,.26,.37,.035,0x103339);box(pcb,0,.035,.026,.154,.16,.02,0xc6cdd2);
 box(pcb,0,-.134,.035,.08,.08,.04,0x849198);box(pcb,-.072,-.089,.046,.03,.019,.012,aqua);
 for(let i=0;i<12;i++)for(let s of [-1,1])box(pcb,.108*s,-.151+i*.027,.023,.013,.014,.016,0xf5c96a);
 for(let i=0;i<4;i++)box(pcb,0,.133+i*.012,.023,.13,.005,.005,0xffc35b)
 }
}
for(let i=0;i<14;i++)box(room,0,.018,-1.1+i*.22,.029,.005,.103,0x79869d);
for(let i of [-1,1])for(let j of [-1,1])box(room,.074*j,.018,.25+1.39*i,.018,.007,.20,navy).rotation.y=i*j*.8;
const floorGrid=new T.GridHelper(24,36,0x47577d,0x47577d);floorGrid.position.y=-.35;floorGrid.material.transparent=true;floorGrid.material.opacity=.12;scene.add(floorGrid);
function batch(p){
 const sets=new Map();p.updateMatrixWorld(true);
 p.traverse(o=>{if(o.isMesh){let key=o.geometry.id+'-'+o.material.id;if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o)}});
 p.clear();for(let objs of sets.values()){let o=objs[0],ins=new T.InstancedMesh(o.geometry,o.material,objs.length);ins.castShadow=o.castShadow;ins.receiveShadow=o.receiveShadow;objs.forEach((m,i)=>ins.setMatrixAt(i,m.matrixWorld));p.add(ins)}
}
batch(room);
// Articulated student. Local +Z faces forward, dimensions in metres.
const human=group(scene),hips=group(human,0,.92,0),torso=group(hips),head=group(torso,0,.752,.025);
const legs=[],arms=[],eyes=[],skin=0xd98b59,skinLight=0xe49a67,hair=0x251922,ink=0x191624;
const jacket=0xee571e,cuff=0x922b20,cream=0xffe9c2,denim=0x233352,boot=0x19334b;
function loft(parent,rows,col){
 const geo=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),28);
 const a=geo.attributes.position;
 for(let i=0;i<a.count;i++){
  const [,r,depth,offset=0]=rows[i%rows.length];
  a.setZ(i,a.getZ(i)*depth/(r||1)+offset)
 }
 geo.computeVertexNormals();
 return mesh(parent,geo,0,0,0,1,1,1,col)
}
function cord(parent,points,r,col){
 const line=new T.CatmullRomCurve3(points.map(p=>v(...p)));
 return mesh(parent,new T.TubeGeometry(line,16,r,7,false),0,0,0,1,1,1,col)
}
function emblem(parent,x,y,z,scale,side){
 const patch=group(parent,x,y,z);patch.scale.setScalar(scale);
 if(side<0)patch.rotation.y=Math.PI;
 ball(patch,0,-.042,0,.012,.012,.006,cream);
 for(let i=0;i<3;i++){
  const r=.032+.022*i;
  cord(patch,Array.from({length:9},(_,j)=>[Math.sin((j-4)*.216)*r,Math.cos((j-4)*.216)*r-.042,.002]),.006,cream)
 }
}
ball(hips,0,.007,0,.164,.109,.126,denim);
loft(torso,[[.008,0,0],[.008,.158,.116],[.06,.17,.125],[.101,.196,.148],[.17,.189,.141],[.32,.187,.142],[.43,.214,.148],[.492,.211,.124],[.539,.158,.099],[.55,0,0]],jacket);
loft(torso,[[.01,.162,.12],[.022,.17,.126],[.046,.173,.128],[.067,.174,.131]],cuff);
loft(torso,[[.029,.173,.129],[.04,.175,.131]],cream);
rod(torso,0,.56,0,.073,.146,skin);
ball(torso,0,.532,-.006,.129,.054,.114,cuff);
ball(torso,0,.549,-.006,.123,.046,.11,cream);
ball(torso,0,.558,-.006,.115,.044,.102,cuff);
cord(torso,[[0,.02,.124],[0,.105,.15],[0,.26,.142],[0,.416,.15],[0,.505,.119],[0,.535,.101]],.008,cuff);
for(let i=0;i<5;i++)ball(torso,0,.104+i*.085,i===0?.157:(i===4?.15:.148),.01,.01,.008,cream);
for(let s of [-1,1])cord(torso,[[s*.084,.124,.134],[s*.125,.173,.11],[s*.148,.221,.09]],.009,cuff);
const badge=group(torso,.094,.397,.131);badge.rotation.y=.33;
ball(badge,0,0,0,.052,.052,.01,navy);emblem(badge,0,.004,.011,.59,1);
ball(torso,0,.32,-.137,.118,.116,.016,cuff);emblem(torso,0,.326,-.156,1.47,-1);
// Soft jawline, ears, brows, eyelids and swept hair.
loft(head,[[-.165,0,0,.025],[-.154,.063,.079,.034],[-.127,.102,.111,.029],[-.081,.133,.137,.019],[-.025,.15,.15,.008],[.047,.151,.154],[.117,.127,.136],[.163,.069,.085],[.17,0,0]],skinLight);
ball(head,0,-.047,.157,.019,.023,.023,skin);
cord(head,[[-.039,-.089,.15],[0,-.099,.151],[.039,-.089,.15]],.0048,0x803d32);
for(let s of [-1,1]){
 ball(head,s*.146,-.039,-.006,.029,.045,.026,skinLight);
 ball(head,s*.155,-.04,.012,.014,.026,.01,0xb56143);
 let eye=group(head,s*.058,-.011,.148);eye.rotation.y=s*.33;eyes.push(eye);
 ball(eye,0,0,0,.016,.025,.01,ink);ball(eye,-.004,.008,.009,.005,.006,.003,'!#fff9e6');
 cord(head,[[s*.031,.035,.153],[s*.057,.043,.148],[s*.087,.034,.128]],.0074,hair);
 ball(head,s*.133,.051,-.022,.032,.083,.091,hair)
}
ball(head,0,.048,-.061,.159,.15,.136,hair);
ball(head,0,.11,-.002,.168,.111,.164,hair);
for(let i=0;i<6;i++){
 const lock=ball(head,-.116+.046*i,.133+.026*Math.sin(i*.78),.078+.038*Math.sin(i*.7),.06,.075,.078,i%2?0x34212a:0x2c1d26);
 lock.rotation.z=-.65;
}
ball(head,-.103,.095,.106,.067,.05,.046,hair).rotation.z=.59;
for(let s of [-1,1]){
 const thigh=group(hips,.094*s,0,0),knee=group(thigh,0,-.42,0),shoe=group(knee,0,-.414,0);
 loft(thigh,[[-.427,.073,.073],[-.38,.078,.084],[-.18,.088,.103],[-.05,.095,.113],[.024,.086,.092]],denim);
 ball(knee,0,0,0,.074,.074,.076,denim);
 loft(knee,[[-.384,.061,.06],[-.326,.062,.063],[-.157,.077,.081,-.01],[-.053,.071,.074],[0,.073,.072]],denim);
 rod(knee,0,-.358,0,.066,.043,0x374b69);
 rod(knee,0,-.396,0,.054,.045,cream);
 cushion(shoe,0,-.068,.044,.156,.054,.289,0xfff2d5);
 cushion(shoe,0,-.027,.04,.149,.079,.274,boot);
 ball(shoe,0,-.024,.096,.073,.044,.084,cream);
 cushion(shoe,0,.003,-.012,.145,.078,.151,boot);
 cord(shoe,[[s*.071,-.023,-.067],[s*.076,-.029,.018],[s*.072,-.004,.081]],.011,jacket);
 for(let i=0;i<3;i++)box(shoe,0,.028-.008*i,.058+.021*i,.086,.008,.012,ivory);
 legs.push({thigh,knee,shoe});
 const arm=group(torso,.201*s,.455,0),elbow=group(arm,0,-.284,0);
 arm.rotation.z=.137*s;
 ball(arm,0,0,0,.083,.081,.093,cream);
 loft(arm,[[-.285,.066,.068],[-.23,.07,.076],[-.191,.069,.077],[-.088,.083,.087],[0,.083,.093]],cream);
 for(let j=0;j<2;j++)mesh(arm,new T.CylinderGeometry(.081-j*.002,.08-j*.002,.014,24),0,-.12-j*.028,0,1,1,1.08,jacket);
 ball(elbow,0,0,0,.069,.068,.071,cream);
 loft(elbow,[[-.25,.047,.047],[-.217,.063,.064],[-.12,.069,.073],[-.07,.068,.069],[0,.068,.069]],cream);
 rod(elbow,0,-.248,0,.05,.051,cuff);rod(elbow,0,-.248,0,.051,.011,cream);
 ball(elbow,0,-.317,.006,.041,.069,.051,skinLight);
 ball(elbow,-s*.028,-.309,.043,.017,.037,.021,skinLight);
 arms.push({arm,elbow})
}
// Hold the supporting foot near its contact point, then solve the two leg angles.
let gait=0
function walkCycle(time,phase,moving,elapsed){
 const direction=Math.cos(phase),swing=phase*4;
 gait+=(Number(moving)-gait)*(1-Math.exp(-elapsed*13))
 const weight=gait*Math.min(1,Math.abs(direction)*3);
 const heading=moving?Math.PI*.5*(1-Math.tanh(direction*4.4)):.28
 human.rotation.y+=(heading-human.rotation.y)*(1-Math.exp(-elapsed*13))
 const steps=legs.map((_,i)=>{
  const u=swing/(2*Math.PI)+i*.5,mid=Math.round(u),d=u-mid;
  const anchor=j=>1.18*Math.sin((j-i*.5)*Math.PI/2);
  const k=Math.max(0,(Math.abs(d)-.25)*2);
  const blend=k*k*(3-2*k);
  const contact=anchor(mid)*(1-blend)+anchor(mid+Math.sign(d))*blend;
  const dz=(contact-1.18*Math.sin(phase))*Math.sign(direction)*weight;
  const lift=.117*Math.sin(k*Math.PI)**2*weight;
  return {dz,lift}
 });
 const maxDrop=Math.min(...steps.map(({dz,lift})=>Math.sqrt(.828**2-dz*dz)+lift));
 hips.position.y=.113+maxDrop;
 hips.position.x=.022*weight*Math.cos(swing);
 torso.rotation.y=.15*Math.sin(swing)*weight;
 torso.rotation.x=.052*weight+.008*Math.sin(time*2.8);
 head.rotation.y=-torso.rotation.y*.75+.085*Math.sin(time*1.3);
 head.rotation.x=-.04+.021*Math.cos(time*2.2);
 for(const eye of eyes)eye.scale.y=1-.93*Math.exp(-Math.pow((time%3.7-2.4)/.066,2));
 for(let i=0;i<2;i++){
  const {dz,lift}=steps[i],{thigh,knee,shoe}=legs[i],drop=maxDrop-lift;
  const bend=Math.acos(T.MathUtils.clamp((dz*dz+drop*drop-.42**2-.414**2)/(2*.42*.414),-1,1));
  const angle=-Math.atan2(dz,drop)-Math.atan2(.414*Math.sin(bend),.42+.414*Math.cos(bend));
  thigh.rotation.x=angle;knee.rotation.x=bend;
  shoe.rotation.x=-angle-bend+lift*2;
  arms[i].arm.rotation.x=.125+dz*1.64;
  arms[i].elbow.rotation.x=-.29-.19*weight+dz*.32
 }
}

function textureGlow(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const g=canvas.getContext('2d'),grad=g.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#ffffff');grad.addColorStop(.37,'#ffffff69');grad.addColorStop(1,'#ffffff00');
 g.fillStyle=grad;g.fillRect(0,0,128,128);return new T.CanvasTexture(canvas)
}
const halo=textureGlow();
function shadow(x,zp,w,h,alpha){
 const o=add(scene,new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:halo,transparent:true,color:0x060822,opacity:alpha,depthWrite:false})),x,.021,zp);
 o.rotation.x=-Math.PI/2;return o
}
shadow(0,-1.57,3.3,1.36,.86);
for(let i of [-1,1]){shadow(1.5*i,z,1.34,1.23,.76);shadow(2.06*i,-1.53,1.04,1.13,.7)}
const feet=shadow(0,z,.93,.76,.8);
const signals=group(scene),tx=v(-1.5,1.13,z),rx=v(1.5,1.13,z),bounce=v(0,1.13,-1.97);
function path(a,b,r,color){
 let mid=a.clone().lerp(b,.5),o=rod(signals,...mid.toArray(),r,a.distanceTo(b),color);
 o.quaternion.setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize());return o
}

function glow(color,size){
 const o=add(signals,new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
 o.scale.setScalar(size);return o
}
const bounceGlow=glow(0xffaa33,.52)
bounceGlow.position.copy(bounce);
const bounceMarker=ball(signals,...bounce.toArray(),.046,.046,.046,gold);
bounceMarker.material=bounceMarker.material.clone()
const lanes=[[tx,rx],[tx,bounce],[bounce,rx]].map(([a,b],i)=>{
 const parts=[];
 for(let j=0;j<18;j++){
   const p=a.clone().lerp(b,j/18),q=a.clone().lerp(b,(j+(i?.68:1.012))/18);
   const beam=path(p,q,.014,i?gold:aqua);
   beam.material=beam.material.clone();beam.material.transparent=true;parts.push(beam)
 }
 return parts
});
const hits=[glow(0x4effe7,.67),glow(0xff9a12,.71),glow(0xff9a12,.71)];
const dots=[],rings=[];
for(let i=0;i<13;i++){
 let particle=ball(signals,0,0,0,.034,.034,.034,i<5?aqua:gold);
 particle.material=particle.material.clone()
 let light=glow(i<5?0x21fcd1:0xff9b1c,.26);
 dots.push({particle,light})
}
for(let i=0;i<5;i++){
 let ring=add(signals,new T.Mesh(new T.TorusGeometry(1,.017,6,52),new T.MeshBasicMaterial({color:0x36ebdb,transparent:true,depthWrite:false})));
 ring.rotation.y=Math.PI/2;rings.push(ring)
}
// A ring at the receiver shows the same 50 normalized subcarrier magnitudes as the heatmap.
const spectrum=group(signals,...rx.toArray())
const facing=new T.Quaternion().setFromAxisAngle(v(0,1,0),-Math.PI/2)
const bars=Array.from({length:50},(_,j)=>{
 const axis=group(spectrum)
 axis.rotation.x=2*Math.PI*j/50
 const tick=box(axis,0,.2,0,.018,.03,.014,aqua)
 tick.material=tick.material.clone()
 return tick
})
const cyan=new T.Color('#45bbff'),amber=new T.Color('#ff943c'),neutral=new T.Color('#d2daf6')
const tint=new T.Color(),beamColor=new T.Color(),lampColor=new T.Color()
const floorLamp=add(scene,new T.PointLight(0x47cfff,1,3.8,1.6),0,1.9,.72)
const trim=box(scene,0,-.065,2.204,5.25,.022,.008,'!#e0fbff')
const band=mats.get('!#ffcd85')
const aura=shadow(0,.25,2.1,3.4,.34)
aura.material.blending=T.AdditiveBlending
aura.position.y=.023
let warmth=.5,showRays=true,lastRow=null
let angle=.39,tilt=.324,topView=false,drag=null,zoom=1;
function frameCamera(){
 const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
 camera.position.set(10*Math.sin(angle)*Math.cos(tilt),.82+10*Math.sin(tilt),10*Math.cos(angle)*Math.cos(tilt));
 camera.lookAt(0,.82,0);camera.updateMatrixWorld();
 let width=0,height=0;
 for(let x of [-2.68,2.68])for(let y of [-.3,1.96])for(let z of [-2.23,2.23]){
 let p=v(x,y,z).applyMatrix4(camera.matrixWorldInverse);width=Math.max(width,Math.abs(p.x));height=Math.max(height,Math.abs(p.y))}
 const span=Math.max(width*1.015,height*w/h*1.015)/zoom;
 camera.left=-span;camera.right=span;camera.top=span*h/w;camera.bottom=-camera.top;camera.updateProjectionMatrix();
 for(let [id,x] of [['tx',-1.5],['rx',1.5]]){
 let p=v(x,1.52,z).project(camera);$(id).style.left=((p.x+1)*50+Math.sign(x)*Math.cos(angle)*Math.min(7,5000/w))+'%';$(id).style.top=(1-p.y)*.5*h+'px'}
}
new ResizeObserver(()=>{renderer.setSize(cv.clientWidth,cv.clientHeight,false);frameCamera()}).observe(renderer.domElement);
const cv=renderer.domElement;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,tilt]};
cv.onpointermove=e=>{if(!drag)return;angle=Math.max(-1.15,Math.min(1.15,drag[2]-(e.clientX-drag[0])*.008));tilt=Math.min(1.48,Math.max(.24,drag[3]+(e.clientY-drag[1])*.006));frameCamera()};
cv.onlostpointercapture=()=>drag=null;
$('cam').onclick=()=>{topView=!topView;angle=topView?0:.39;tilt=topView?1.49:.324;$('cam').textContent=topView?'منظور جانبي':'من أعلى';changeZoom(1)};
function changeZoom(value){
 zoom=Math.max(.75,Math.min(1.65,value));$('scale').textContent=Math.round(zoom*100)+'%';frameCamera()
}
$('closer').onclick=()=>changeZoom(zoom+.1);
$('farther').onclick=()=>changeZoom(zoom-.1);
$('scale').onclick=()=>changeZoom(1);
cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&innerWidth>760){e.preventDefault();changeZoom(zoom*Math.exp(-e.deltaY*.001))}},{passive:false});
$('expand').onclick=()=>{
 const wide=document.body.classList.toggle('wide');
 $('expand').textContent=wide?'رجوع':'وضع العرض';
 $('expand').setAttribute('aria-pressed',String(wide));
 changeZoom(1)
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('wide')&&!$('explain').open)$('expand').click()});
$('rays').onclick=()=>{
 showRays=!showRays
 $('rays').classList.toggle('active',showRays)
 $('rays').setAttribute('aria-pressed',String(showRays))
};
function pose(time,pos,phase,moving,visible,row,color,elapsed){
 const blend=1-Math.exp(-elapsed*5)
 warmth+=((visible?Number(moving):.5)-warmth)*blend
 tint.copy(cyan).lerp(amber,warmth)
 if(!visible)tint.copy(neutral)
 skyFill.color.copy(neutral).lerp(tint,.44)
 sun.color.set('#c8e5ff').lerp(lampColor.set('#ffdb99'),warmth)
 sun.intensity=1.36+warmth*.61
 floorLamp.color.copy(tint)
 floorLamp.intensity=visible?1.2+warmth*1.1:.25
 for(const light of wallLights){
   light.color.copy(tint)
   light.intensity=visible?2.7+warmth:1
 }
 band.color.copy(tint)
 trim.material.color.copy(tint)
 aura.material.color.copy(tint)
 aura.material.opacity=visible?.18+warmth*.19:0
 signals.visible=showRays&&!!row
 if(row&&row!==lastRow){
   beamColor.set(color)
   const base=Lab.mean(row.slice(3))
   bars.forEach((bar,j)=>{
     const amplitude=Math.min(2,row[j+3]/base)
     bar.scale.y=.015+.076*amplitude
   bar.position.y=.205+bar.scale.y/2
     bar.material.color.copy(beamColor).multiplyScalar(.32+.48*amplitude)
   })
   bounceGlow.material.color.copy(beamColor)
   bounceMarker.material.color.copy(beamColor)
   for(const {particle,light} of dots){
     particle.material.color.copy(beamColor)
     light.material.color.copy(beamColor)
   }
   for(const obj of [...hits,...rings])obj.material.color.copy(beamColor)
   for(const parts of lanes)for(const obj of parts)obj.material.color.copy(beamColor)
 }
 lastRow=row
 spectrum.quaternion.copy(camera.quaternion).multiply(facing)
 const strength=row?T.MathUtils.clamp((row[1]+80)/35,0,1):0
 human.visible=visible;human.position.z=pos;
 walkCycle(time,phase,moving,elapsed);
 feet.visible=visible;feet.position.x=human.position.x;feet.position.z=pos;
 const ch=channel(human.position.x,pos,visible),legsInfo=[ch.a,ch.b,ch.c];
 const inGain=10**(-12*ch.b.cover/20);
 function transmission(i,u){
  if(!visible)return 1;
  if(i===0)return u<ch.a.u?1:ch.D;
  if(i===1)return u<ch.b.u?1:inGain;
  return u<ch.c.u?inGain:ch.R/.4
 }
 lanes.forEach((parts,i)=>{
  const info=legsInfo[i];
  hits[i].position.copy(i===2?bounce:tx).lerp(i===1?bounce:rx,info.u);
  hits[i].material.opacity=visible?info.cover:0;
  parts.forEach((o,k)=>{
   const f=transmission(i,(k+.5)/18);
   o.material.opacity=(.25+.73*f)*(.58+.42*strength);
   o.scale.x=o.scale.z=(i?.014:.018)*(.55+.45*f)*(.8+.55*strength)
  })
 });
 dots.forEach(({particle:o,light},i)=>{
  const u=i<5?(time*.52+i/5)%1:(time*.29+(i-5)/8)%1;
  const k=i<5?0:u<.5?1:2,loc=k===0?u:(u*2)%1,gain=transmission(k,loc);
  o.position.copy(k===2?bounce:tx).lerp(k===1?bounce:rx,loc);
  o.scale.setScalar(.038*gain);light.position.copy(o.position);light.material.opacity=gain
 });
 rings.forEach((o,i)=>{let u=(time*.52+i/5)%1;o.position.copy(tx).lerp(rx,u);o.scale.setScalar(.08+.47*Math.sin(Math.PI*u));o.material.opacity=(.88-.6*u)*transmission(0,u)});
 renderer.render(scene,camera)
}


function segment(a,b,x,zp){
 const dx=b.x-a.x,dz=b.z-a.z;
 const u=T.MathUtils.clamp(((x-a.x)*dx+(zp-a.z)*dz)/(dx*dx+dz*dz),0,1);
 const d=Math.hypot(a.x+dx*u-x,a.z+dz*u-zp);
 return {u,cover:Math.exp(-((d/.265)**2))}
}
// Two coherent paths with a weak body-scattered component. Illustrative parameters.
function channel(x,zp,present=true,phaseSign=interference){
 const a=segment(tx,rx,x,zp),b=segment(tx,bounce,x,zp),c=segment(bounce,rx,x,zp);
 const directLoss=present?8*a.cover:0,refLoss=present?12*(b.cover+c.cover):0;
 const D=10**(-directLoss/20),R=.4*10**(-refLoss/20);
 const cos=.90*phaseSign,sin=Math.sqrt(1-cos*cos);
 const excess=Math.hypot(1.5+x,zp-z)+Math.hypot(1.5-x,zp-z)-3;
 const phase=2*Math.PI*excess/.125+1.85;
 const scatter=present?.235*Math.exp(-.5*excess):0;
 const strength=Math.hypot(D+R*cos+scatter*Math.cos(phase),R*sin+scatter*Math.sin(phase));
 const baseline=-53+20*Math.log10(Math.hypot(1+.4*cos,.4*sin)/Math.sqrt(1.88));
 const db=-53+20*Math.log10(Math.max(.08,strength)/Math.sqrt(1.88));
 return {a,b,c,directLoss,refLoss,D,R,db,baseline}
}
window.roomPose=pose;
} catch(err){document.getElementById('fallback').hidden=false;console.warn(err)}
