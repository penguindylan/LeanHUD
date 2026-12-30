'use strict'
// Ride controls and point data stay local on the phone.
let cameras=[],alertPoint=null,spokenLean=false,armTimeout,wide=innerWidth>innerHeight
const portraitKey=()=>wide?'posWide':'pos'
pos=read(portraitKey(),[.5,.06])
hud.onlostpointercapture=()=>{drag=null;save(portraitKey(),pos)}
function updatePanel(){
 $('hudScale').value=$('size').value
 $('scalePct').textContent=$('size').value+'%'
 $('clearPct').textContent=100-$('alpha').value+'%'
 $('sizeText').textContent=$('scalePct').textContent
 for(const b of dialog.querySelectorAll('button[data-option]')){
  const el=$(b.dataset.option),v=+el.value+Number(b.dataset.delta)
  b.disabled=v<+el.min||v>+el.max
 }
}
function openPanel(){
 const riding=$('shell').hidden
 $('hideHUD').hidden=!riding
 $('end').hidden=!riding||mode!=='live'&&mode!=='demo'
 $('end').textContent=mode==='demo'?'結束模擬':'結束並儲存'
 updatePanel()
 dialog.showModal()
}
for(const b of dialog.querySelectorAll('[data-option]')){
 b.onclick=()=>{
  const el=$(b.dataset.option)
  el.value=Number(el.value)+Number(b.dataset.delta)
  el.oninput();updatePanel()
 }
}
$('hideHUD').onclick=()=>{hud.hidden=true;$('restoreHUD').hidden=false;dialog.close()}
$('restoreHUD').onclick=()=>{hud.hidden=false;$('restoreHUD').hidden=true;layout();drawGauge()}
dialog.addEventListener('click',e=>{
 const r=dialog.getBoundingClientRect()
 if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
})
function disarm(){
 clearTimeout(armTimeout);armTimeout=null
 $('stopDash').classList.remove('armed')
 $('stopDash').textContent=mode==='demo'?'結束模擬':'結束並儲存'
}
function setDashboard(on){
 disarm()
 $('dashboard').hidden=!on
 if(on){renderDash()}else{layout();map.invalidateSize()}
}
$('shrink').onclick=()=>{setDashboard(false);if(!$('drive').hidden)renderDrive();else $('restoreHUD').click()}
$('stopDash').onclick=()=>{
 if(mode!=='live')return $('start').click()
 if(armTimeout){disarm();finish();return}
 $('stopDash').textContent='再按一次';$('stopDash').classList.add('armed')
 armTimeout=setTimeout(disarm,3000)
}
window.addEventListener('resize',()=>{
 if(wide!==(innerWidth>innerHeight)){
  wide=!wide;pos=read(portraitKey(),[.5,.06]);layout()
  if(mode==='live'){origin=read(mountKey(),null);tilt(null);$('state').textContent='請重新歸零'}
 }
 if(!$('dashboard').hidden)renderDash()
})
function renderDash(){
 const canvas=$('dashArt'),w=canvas.clientWidth||390,h=canvas.clientHeight||760
 canvas.setAttribute('viewBox','0 0 '+w+' '+h)
 const landscape=w>h,side=Math.max(120,.2*w),cx=w/2
 const r=Math.max(30,landscape?Math.min(cx-side-8,(h-28)*.58):Math.min(.46*w,(h-100)*.30))
 const y=landscape?r+16:r+20+Math.max(0,(h-100-2.75*r)*.35)
 const ly=landscape?h-14:y+r*.78
 const size=landscape?Math.min(.5*r,(h-28-y-.27*r)/.76):.52*r
 const speed=$('speed').textContent.replace('—','--'),lean=lastLean==null?null:Math.round(lastLean)
 const soft='#c5d0db',warm='#ffc145',strong='#fff'
 const hue=n=>speed==='--'?soft:Math.abs(n)>=45?'#ff4d4d':Math.abs(n)>=30?warm:hudColor||'#3ddc97'
 let art=''
 function number(value,x,base,fs,c=strong,cap=false){
  art+='<text x="'+x+'" y="'+base+'" font-size="'+fs+'" fill="'+c+'" class="'+(cap?'caption':'num')+'">'+value+'</text>'
 }
 function point(a){return [cx+r*Math.sin(a*Math.PI/180),y-r*Math.cos(a*Math.PI/180)].join(',')}
 function arc(a,b,stroke,color){
  art+='<path d="M'+point(a)+' A'+r+' '+r+' 0 0 1 '+point(b)+'" stroke="'+color+'" stroke-width="'+stroke+'" fill="none"/>'
 }
 for(const dir of [-1,1])for(let i=0;i<12;i++){
  const a=i*6.25+.8,b=a+4.65
  arc(dir<0?-b:a,dir<0?-a:b,.11*r,dir*lean>=5*i+3?hue(5*i+1):'#ffffff42')
 }
 for(const n of [-leftPeak,rightPeak])if(n){
  const a=Math.sign(n)*Math.min(60,Math.abs(n))*1.25
  arc(a-.6,a+.6,.16*r,strong)
 }
 const scale=[1.15,.88,.86,1.2][styleId]
 number(speed,cx-(styleId?0:r*.03),y+r*.12,r*Math.min(scale,(styleId===1?1.87:2.65)/speed.length))
 number('km/h',cx,y+.27*r,Math.max(15,.11*r),soft,true)
 const ink=lean==null||usingCourse?soft:lean===0?strong:hue(lean)
 number(lean==null?'--':Math.abs(lean)+'°',cx+.06*size,ly,size,ink)
 if(Math.abs(lean)>=3){
  const dir=Math.sign(lean),x=cx+dir*1.07*size
  art+='<path d="M'+x+' '+(ly-size*.51)+' l'+dir*size*.17+' '+size*.16+' l'+(-dir*size*.17)+' '+size*.16+'z" fill="'+ink+'"/>'
 }
 for(const dir of [-1,1]){
  const x=landscape?w-side/2-6+dir*.24*side:cx+dir*.78*r,base=landscape?h*.3:ly
  number(dir<0?'左':'右',x,base-30,15,soft,true)
  number(Math.round(dir<0?leftPeak:rightPeak)+'°',x+2,base,Math.min(28,r*.2))
 }
 if(alertPoint){
  const x=landscape?side/2+6:cx,mid=landscape?h*.42:(ly+h-92)/2+6
  const k=landscape?Math.min(48,.36*side):Math.min(46,(h-92-ly)*.36)
  const hasLimit=!!alertPoint.limit,tx=hasLimit&&!landscape?x+k:x,ty=hasLimit&&landscape?mid+k:mid
  if(hasLimit){
   const sx=landscape?x:x-1.3*k,sy=landscape?mid-k:mid
   art+='<circle cx="'+sx+'" cy="'+sy+'" r="'+k*.82+'" fill="white" stroke="#ee3232" stroke-width="'+k*.2+'"/>'
   number(alertPoint.limit,sx,sy+.25*k,k*.74,'black')
  }
  number(hasLimit?'測速':'執法',tx,ty-k*.3,k*.46,warm,true)
  number(alertPoint.meters+'m',tx,ty+k*.62,k*.85)
 }
 $('dashState').textContent=mode==='demo'?'模擬騎乘':usingCourse&&lastLean!=null?'GPS 傾角估算':origin==null?'尚未歸零':$('state').textContent
 if(canvas.lastArt!==art){canvas.innerHTML=art;canvas.lastArt=art}
}
for(const k of ['cameraOn','techOn','leanWarn']){
 const el=$(k);el.checked=read(k,el.checked);el.onchange=()=>save(k,el.checked)
}
$('rate').oninput=()=>$('rateText').textContent=Number($('rate').value).toFixed(1)+'×'
$('rate').oninput()
const engine=window.speechSynthesis
function voices(){
 $('narrator').length=1
 for(const v of engine?.getVoices?.()||[]){
  if(/^(zh|cmn)/i.test(v.lang)){
   const el=document.createElement('option');el.textContent=v.name;el.value=v.voiceURI;$('narrator').append(el)
  }
 }
 $('narrator').value=read('narrator','')
 if($('narrator').selectedIndex<0)$('narrator').selectedIndex=0
}
voices();engine?.addEventListener?.('voiceschanged',voices)
$('narrator').onchange=()=>save('narrator',$('narrator').value)
function speak(text,test=false){
 if(!test&&(!$('speak').checked||mode!=='live'))return
 if(!engine||!window.SpeechSynthesisUtterance){if(test)alert('此裝置未提供語音功能。');return}
 const msg=new SpeechSynthesisUtterance(text)
 msg.rate=+$('rate').value;msg.lang='zh-TW'
 const selected=engine.getVoices().find(v=>v.voiceURI===$('narrator').value)
 if(selected)msg.voice=selected
 if(test)engine.cancel()
 engine.speak(msg)
}
$('tryVoice').onclick=()=>speak('前面五百公尺有測速，限速五十。',true)
$('askGPS').onclick=()=>{
 if(!locationSource)return alert('此裝置未提供定位。')
 $('askGPS').lastElementChild.textContent='定位中…'
 locationSource.getCurrentPosition(p=>{
  $('askGPS').lastElementChild.textContent='±'+Math.round(p.coords.accuracy)+' m'
  located=true;$('loc').lastElementChild.textContent='✓ 完成'
 },()=>$('askGPS').lastElementChild.textContent='無法定位，請重試',{enableHighAccuracy:true,timeout:12000})
}
$('askMotion').onclick=async()=>{
 try{
  if(!window.DeviceOrientationEvent||await window.DeviceOrientationEvent.requestPermission?.()==='denied')throw Error()
  $('askMotion').lastElementChild.textContent='檢查中…'
  setTimeout(()=>$('askMotion').lastElementChild.textContent=Date.now()-motionTime<2500?'✓ 收到訊號':'請直立手機再試',1200)
 }catch{$('askMotion').lastElementChild.textContent='未允許或不支援'}
}
function checkLean(v){
 if(mode!=='live'||v==null||!$('leanWarn').checked)return
 if(Math.abs(v)<24)spokenLean=false
 if(!spokenLean&&Math.abs(v)>=30&&Number($('speed').textContent)>=15){
  spokenLean=true;speak('傾角已達三十度')
 }
}
fetch('cameras.json').then(r=>r.json()).then(data=>{
 // 國道的不用：機車不能上去，留著只會在旁邊的平面道路誤報
 cameras=data.filter(c=>!/^國道|國道\d/.test(c[3])).map(c=>[...c.slice(0,5),headings(c[4])])
 $('cameraInfo').textContent='固定測速資料 '+data.length+' 筆。顯示附近測速點速限，不代表目前道路速限。'
}).catch(()=>$('cameraInfo').textContent='固定測速資料未載入，請重新開啟。')
let marker
function clearAlert(){
 alertPoint=null;marker?.remove();marker=null
}
function demoAlert(t){
 const first=t<.5
 alertPoint=($(first?'cameraOn':'techOn').checked)?{meters:Math.round((1-(t*2)%1)*480),limit:first?50:null}:null
 $('notice').textContent='模擬騎乘'
}
/** 行進方向：先用 GPS 給的，沒有就用最近 15 公尺以上的移動推算；太慢時不可靠，回傳 -1。 */
function courseOf(p,speed){
 if(!(speed>10))return -1
 if(driveHeading>=0)return driveHeading
 for(let i=track.length-1;i>=0&&i>track.length-15;i--){
  const q=track[i]
  if(map.distance(p,q.slice(0,2))>=15)return (Math.atan2((p[1]-q[1])*Math.cos(p[0]*Math.PI/180),p[0]-q[0])*180/Math.PI+360)%360
 }
 return -1
}
let candidate=''
function nearby(p,speed){
 const course=courseOf(p,speed)
 if(course<0){ // 停紅燈或剛起步：留著原本的，只更新距離
  if(alertPoint){alertPoint.meters=Math.round(map.distance(p,[alertPoint.lat,alertPoint.lon]));$('notice').textContent=(alertPoint.limit?'固定測速':'科技執法')+' · '+alertPoint.meters+' m'}
  else $('notice').textContent='還沒判斷出行進方向'
  return
 }
 const far=+$('far').value
 let closest=null,best=far+.01
 function scan(list,cam){
  for(const row of list){
   const [lat,lon]=row
   if(Math.abs(lat-p[0])>.009||Math.abs(lon-p[1])>.01)continue
   const d=map.distance(p,[lat,lon])
   const limit=cam?limitFor(row[5],row[2],course):null
   if(cam&&!limit)continue // 抓對向的
   if(cam)logCamera("c"+lat+":"+lon,lat,lon,limit,d,speed)
   if(d>=best||!isAhead(p,course,lat,lon,d,alertPoint?.id===(cam?'c':'t')+lat+':'+lon))continue
   best=d;closest={lat,lon,meters:Math.round(d),limit,info:cam?row[3]+' · '+row[4]:row[2]+' · '+row[3],id:(cam?'c':'t')+lat+':'+lon}
  }
 }
 if($('cameraOn').checked)scan(cameras,true)
 if($('techOn').checked)scan(points,false)
 if(!closest){candidate='';clearAlert();$('notice').textContent='前方沒有已知點位';return}
 const {id,lat,lon,limit,meters,info}=closest
 // 連續兩次都在前方才算，經過路口或轉彎時才不會誤報
 if(alertPoint?.id!==id&&meters>120&&candidate!==id){candidate=id;clearAlert();return}
 if(alertPoint?.id!==id){
  clearAlert()
  const title=document.createElement('div')
  title.textContent=limit?'固定測速 · '+limit+' km/h · '+info:'科技執法 · '+info
  marker=L.circleMarker([lat,lon],{radius:8,color:limit?'#ff5447':'#ffc145',fillOpacity:.95}).bindPopup(title).addTo(map)
 }
 alertPoint=closest
 $('notice').textContent=(limit?'固定測速':'科技執法')+' · '+meters+' m'
 const second=limit&&+$('near').value>0&&best<=+$('near').value
 const key=id+(second?'near':'far')
 if(!warned.has(key)&&speed>=5&&$('speak').checked){
  warned.add(key);warned.add(id+'far')
  speak((second?'剩 ':'前面 ')+Math.max(50,Math.round(meters/50)*50)+' 公尺'+(limit?(second?'':'有測速')+'，限 '+limit:'科技執法'))
 }
}
// Save the closest valid fix in a 35 m radius for each encounter.
// A nearby camera does not establish the road or direction of travel.
const recentFixes=new Map()
let tripCameras=[]
function logCamera(id,lat,lon,limit,d,speed){
 if(mode!=='live'||d>35||speed==null||!track.length)return
 const t=track.at(-1)[2]-track[0][2]
 let old=recentFixes.get(id)
 if(!old||t-old.at>30000){
  old={at:t,d:Infinity,index:tripCameras.length}
  recentFixes.set(id,old)
 }
 old.at=t
 if(d<old.d){
  old.d=d
  tripCameras[old.index]=[t,lat,lon,limit,Math.round(speed),0]
 }
}
function cameraCSV(index){
 const events=rides[index]?.cameras||[]
 return ['t_ms,lat,lon,limit,speed_kmh,section',...events.map(a=>a.join(','))].join('\n')
}
function mountKey(){return innerWidth>innerHeight?'mountWide':'mount'}
