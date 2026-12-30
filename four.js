'use strict'
// Bridge the original offline Android WebView pages to browser storage and Capacitor.
let overview, driveWindow,driveTimeout,latestFix,selection=null,journey=null,generation=0,planStart
let heavy=read('heavy',false),monthFromNow=0,rerouting=false,lastAttempt=0,away=0,spokenTurn='',driveTimer
const portrait=()=>!(innerWidth>=620&&innerWidth>innerHeight)
function homeInsets(){
 if(!overview||!$('homeMap').firstChild||tab!==0)return
 const right=portrait()?0:$('actions').offsetWidth
 overview.inset?.($('mast').offsetHeight+3,right,portrait()?$('actions').offsetHeight+2:0)
}
function mapLoaded(frame){
 if(frame!==$('homeMap').firstChild?.contentWindow)return
 overview=frame
 homeInsets()
 if(planStart)frame.me(...planStart,false)
 if(journey)frame.goal(journey.encoded,journey.signs)
}
function mountHome(){
 overview=null
 const el=document.createElement('iframe');el.title='騎乘地圖及本月里程';el.src='map.html?'+query
 $('homeMap').replaceChildren(el)
 $('firstRide').hidden=!!$('last').firstChild||!!selection
 $('ready').hidden=!$('last').firstChild||!!selection
}
const resizer=new ResizeObserver(()=>{homeInsets();driveInsets()})
for(const id of ['actions','mast','instruments','guidance'])resizer.observe($(id))
const locate=()=>new Promise((resolve,reject)=>{
 if(!locationSource)return reject(Error('無法使用定位，請檢查權限。'))
 locationSource.getCurrentPosition(p=>{
  if(p.coords.accuracy>100)return reject(Error('定位誤差超過 100 公尺，請移到戶外再試。'))
  located=true;resolve([p.coords.latitude,p.coords.longitude])
 },()=>reject(Error('未能取得位置，請允許精確定位並到戶外重試。')),{enableHighAccuracy:true,maximumAge:5000,timeout:12000})
})
async function locateHome(){
 try{const p=await locate();overview?.me(...p,true)}
 catch(e){alert(e.message)}
}
$('rideMode').onclick=()=>{
 const box=modal('騎乘畫面')
 for(const [i,o] of [...$('opens').options].entries()){
  btn(box,o.text+(o.selected?'　✓':''),()=>{$('opens').selectedIndex=i;$('opens').onchange();drawHome();$('detail').close()},'row')
 }
 btn(box,'模擬騎乘',()=>{$('detail').close();$('simulate').click()},'primary')
 const msg=document.createElement('p');msg.textContent='導航時使用 LeanHUD 地圖。地圖＋HUD 模式只在內建地圖上顯示懸浮視窗。';box.append(msg)
}
$('hudScale').oninput=()=>{$('size').value=$('hudScale').value;$('size').oninput();updatePanel()}
$('plate').selectedIndex=Number(heavy)
$('plate').onchange=()=>{heavy=!!$('plate').selectedIndex;save('heavy',heavy);if(selection)choosePoint(selection.lat,selection.lon,selection.name)}

// Compare 48 points spaced by distance, ignoring loops and short trips.
function commonRoutes(data){
 const groups=[]
 const close=(a,b)=>map.distance(a.slice(0,2),b.slice(0,2))<300
 function near(a,b){
  let misses=0
  for(const p of a){
   let hit=false
   for(let i=1;i<b.length;i++)if(segmentDistance(p,b[i-1],b[i])[0]<120){hit=true;break}
   if(!hit&&++misses>4)return false
  }
  return true
 }
 for(const ride of data){
  const t=ride.track
  if(ride.km<.5||ride.time<60||close(t[0],t.at(-1)))continue
  const lengths=[0],path=[]
  for(let i=1;i<t.length;i++)lengths.push(lengths[i-1]+map.distance(t[i-1].slice(0,2),t[i].slice(0,2)))
  let j=1
  for(let i=0;i<48;i++){
   const d=lengths.at(-1)*i/47
   while(j<t.length-1&&lengths[j]<d)j++
   const k=(d-lengths[j-1])/(lengths[j]-lengths[j-1]||1)
   path.push([0,1].map(axis=>t[j-1][axis]*(1-k)+k*t[j][axis]))
  }
  let group=groups.find(g=>close(path[0],g.path[0])&&close(path[47],g.path[47]))
  if(!group){group={path,items:[],ways:[]};groups.push(group)}
  group.items.push(ride)
  let way=group.ways.find(w=>near(w.path,path)&&near(path,w.path))
  if(!way){way={path,items:[]};group.ways.push(way)}
  way.items.push(ride)
 }
 return groups.filter(g=>g.items.length>1).sort((a,b)=>b.items.length-a.items.length).slice(0,5)
}
function showStats(){
 const box=$('insights');box.replaceChildren()
 const now=new Date(),month=new Date(now.getFullYear(),now.getMonth()+monthFromNow,1)
 const year=month.getFullYear(),m=month.getMonth(),days=new Date(year,m+1,0).getDate()
 const data=rides.filter(r=>!r.who&&new Date(r.track[0][2]).getMonth()===m&&new Date(r.track[0][2]).getFullYear()===year)
 const totals=Array(days).fill(0);let distance=0,seconds=0,top=0
 for(const r of data){totals[new Date(r.track[0][2]).getDate()-1]+=r.km;distance+=r.km;seconds+=r.time;top=Math.max(top,Number(metrics(r)[0])||0)}
 const row=document.createElement('div');row.className='planLine';box.append(row)
 btn(row,'‹',()=>{monthFromNow--;showStats()}).ariaLabel='上個月'
 const title=document.createElement('h2');title.textContent=year+' 年 '+(m+1)+' 月';row.append(title)
 const next=btn(row,'›',()=>{monthFromNow++;showStats()});next.ariaLabel='下個月';next.disabled=!monthFromNow
 const maximum=Math.max(1,...totals),best=totals.indexOf(Math.max(...totals))
 const card=document.createElement('div');card.className='group monthly';box.append(card)
 card.setAttribute('aria-label','本月里程')
 card.innerHTML='<div class="metrics">'+[[distance<100?distance.toFixed(1):Math.round(distance),'公里'],[data.length,'趟'],[(seconds/3600).toFixed(1),'小時']].map(([v,k])=>'<div><b>'+v+'</b><small>'+k+'</small></div>').join('')+'</div><div class="bars">'+totals.map((d,i)=>'<i title="'+(i+1)+' 日　'+d.toFixed(1)+' km" style="height:'+d/maximum*100+'%;background:'+(d?'var(--lime)':'var(--line)')+'">'+(i===best&&d?'<small style="left:'+Math.max(12,Math.min(88,100*(i+.5)/days))+'%">'+Math.round(d)+' km</small>':'')+'</i>').join('')+'</div><div class="dates">1<span>10</span><span>20</span>'+days+'</div>'
 function entry(parent,label,value,action){
  const item=action?btn(parent,label,action,'row'):document.createElement('div')
  if(!action){item.className='row';item.textContent=label;parent.append(item)}
  const text=document.createElement('small');text.textContent=value+(action?'  ›':'');item.append(text)
  return item
 }
 if(!data.length)entry(card,'這個月還沒有騎乘紀錄','')
 else{
  const longest=data.reduce((a,b)=>a.km>=b.km?a:b)
  entry(card,'平均每趟',(distance/data.length).toFixed(1)+' 公里・'+travelTime(Math.round(seconds/data.length)))
  entry(card,'最遠的一趟',tripDate(longest.track[0][2],true).split(' ')[0]+'　'+longest.km.toFixed(1)+' 公里',()=>replayRide(rides.indexOf(longest)))
  const average=list=>list.reduce((n,r)=>n+r.time,0)/list.length
  const groups=commonRoutes(data)
  if(groups.length)box.insertAdjacentHTML('beforeend','<h3>常騎的路線</h3>')
  groups.forEach(({items,ways},i)=>{
   const panel=document.createElement('div');panel.className='group';box.append(panel)
   const open=list=>()=>{const out=modal('路線 '+(i+1));for(const r of list){const b=summary(out,r);b.onclick=()=>{$('detail').close();replayRide(rides.indexOf(r))}}}
   entry(panel,'路線 '+(i+1),'平均 '+travelTime(Math.round(average(items)))+'・'+items.length+' 趟',open(items))
   const fastest=Math.min(...ways.map(w=>average(w.items)))
   if(ways.length>1)ways.forEach(({items},j)=>{
    const avg=average(items),km=items.reduce((n,r)=>n+r.km,0)/items.length
    const el=entry(panel,'　走法 '+String.fromCharCode(65+j),km.toFixed(1)+' 公里・'+travelTime(Math.round(avg))+'・'+items.length+' 趟'+(avg===fastest?'　最快':''),open(items))
    if(avg===fastest)el.lastChild.style.color='#54e4b4'
   })
  })
  const played=new Map()
  for(const r of data)for(const [name,secs] of r.listening||[]){
   const song=played.get(name)||{count:0,seconds:0}
   song.count++;song.seconds+=secs;played.set(name,song)
  }
  if(played.size){
   box.insertAdjacentHTML('beforeend','<h3>騎車時最常聽</h3>')
   const panel=document.createElement('div');panel.className='group';box.append(panel)
   ;[...played].sort((a,b)=>b[1].seconds-a[1].seconds).slice(0,5).forEach(([name,v],i)=>{
    entry(panel,(i+1)+'　'+name,v.count+' 趟・'+travelTime(v.seconds)).classList.add('songRow')
   })
  }
  box.insertAdjacentHTML('beforeend','<h3>本月紀錄</h3>')
  entry(box,'最高時速',top?top+' km/h':'--')
 }
 btn(box,'加油紀錄　›',()=>$('fuel').click(),'row')
 for(const r of data)summary(box,r)
}
async function remote(url,body){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),14000)
 try{
  const res=await fetch(url,{...(body?{method:'POST',body,headers:{'Content-Type':'text/plain'}}:{}),signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'})
  if(!res.ok)throw Error('路線或搜尋服務暫時無法使用，請稍後重試。')
  return await res.json()
 }catch(e){throw Error('無法取得線上資料，請檢查網路或稍後重試。')}
 finally{clearTimeout(timer)}
}
$('where').onclick=()=>{
 const box=modal('要去哪裡？')
 box.innerHTML='<form id="destSearch"><input id="keyword" type="search" placeholder="搜尋地點、地址或輸入緯度,經度" maxlength="120" required><button>搜尋</button></form><p>也可在首頁長按地圖。搜尋文字由 Photon 處理，選目的地後按車牌規劃，起點和終點會傳給 Valhalla。偏離時會以目前位置重新規劃。</p><div id="results" role="status"></div>'
 const form=$('destSearch'),out=$('results'),field=$('keyword');field.focus()
 form.onsubmit=async e=>{
  e.preventDefault();const q=field.value.trim();if(!q)return
  const pair=q.split(/[,，]/).map(Number)
  if(pair.length===2&&pair[0]>=21&&pair[0]<=27&&pair[1]>=117&&pair[1]<=123)return choosePoint(...pair,'地圖上的點')
  out.textContent='搜尋中…';form.lastElementChild.disabled=true
  try{
   const res=await remote('https://photon.komoot.io/api/?limit=8&lang=default&bbox=118.0,21.7,122.3,26.5&q='+encodeURIComponent(q))
   out.textContent='找不到符合的地點，請試著長按地圖。'
   for(const item of res.features){
    const [x,y]=item.geometry.coordinates,p=item.properties
    if(!Number.isFinite(x)||!Number.isFinite(y))continue
    if(!out.childElementCount)out.replaceChildren()
    const name=p.name||p.street||q,b=btn(out,name,()=>choosePoint(y,x,name),'row')
    const desc=document.createElement('small');desc.textContent=[p.city,p.district,p.street,p.housenumber].filter(Boolean).join(' ')||y.toFixed(4)+', '+x.toFixed(4);b.append(desc)
   }
  }catch(error){out.textContent=error.message}finally{form.lastElementChild.disabled=false}
 }
}
function cancelRoute(){
 generation++;selection=journey=planStart=null;rerouting=false;away=0;lastAttempt=0;spokenTurn=''
 $('firstRide').hidden=!!$('last').firstChild;$('navPlan').hidden=true;$('ready').hidden=!$('last').firstChild;$('whereText').textContent='要去哪裡？';$('go').disabled=false;$('go').textContent='開始騎乘'
 if(tab===0&&$('homeMap').firstChild)overview?.goal('',[]);hideInstructions()
}
$('cancelPlan').onclick=cancelRoute
function choosePoint(lat,lon,name){
 if($('detail').open)$('detail').close()
 cancelRoute()
 selection={lat,lon,name};$('whereText').textContent=name;$('destName').textContent=name
 $('firstRide').hidden=$('ready').hidden=true;$('navPlan').hidden=false;$('go').disabled=true;$('go').textContent='請選車牌'
 $('planInfo').textContent='選車牌後將起終點傳給 Valhalla 規劃路線。'
 $('planWarning').textContent='請確認行車限制，偏離時將自動重新規劃。'
 for(const id of ['lightPlate','heavyPlate'])$(id).classList.toggle('active',id===(heavy?'heavyPlate':'lightPlate'))
}
$('lightPlate').onclick=()=>plan(false)
$('heavyPlate').onclick=()=>plan(true)
function decode(s){const out=[];let i=0,a=0,o=0;const next=()=>{let v=0,k=0,c;do{c=s.charCodeAt(i++)-63;v|=(c&31)<<k;k+=5}while(c>=32);return v&1?~(v>>1):v>>1};while(i<s.length){a+=next();o+=next();out.push([a/1e6,o/1e6])}return out}
function drivePoints(){
 const a=[]
 if($('cameraOn').checked)for(const [y,x,v,,,way] of cameras)a.push([y,x,v,way])
 if($('techOn').checked)for(const [y,x] of points)a.push([y,x,0])
 return a
}
function segmentDistance(p,a,b){
 const cos=Math.cos(p[0]*Math.PI/180),x=(a[1]-p[1])*cos,y=a[0]-p[0],dx=(b[1]-a[1])*cos,dy=b[0]-a[0]
 const k=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy||1))
 return [111195*Math.hypot(x+k*dx,y+k*dy),k]
}
const segmentCourse=(a,b)=>(Math.atan2((b[1]-a[1])*Math.cos(a[0]*Math.PI/180),b[0]-a[0])*180/Math.PI+360)%360
function along(path){
 const bins=new Map(),key=(a,b)=>a*100000+b
 for(const p of drivePoints()){
  const k=key(Math.floor(p[0]*200),Math.floor(p[1]*200))
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(p)
 }
 const found=new Set()
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i]
  for(let y=Math.floor(Math.min(a[0],b[0])*200)-1;y<=Math.floor(Math.max(a[0],b[0])*200)+1;y++)
   for(let x=Math.floor(Math.min(a[1],b[1])*200)-1;x<=Math.floor(Math.max(a[1],b[1])*200)+1;x++)
    for(const p of bins.get(key(y,x))||[])if(!found.has(p)&&segmentDistance(p,a,b)[0]<=35&&(!p[2]||limitFor(p[3],p[2],segmentCourse(a,b))))found.add(p)
 }
 return [...found].map(p=>p.slice(0,3))
}
const valhalla=(task,data)=>remote('https://valhalla1.openstreetmap.de/'+task,JSON.stringify(data)) // 用 POST，長路線才不會超過網址長度
async function calculate(p,dest,big){
 const costing=big?'auto':'motorcycle'
 const opts={use_highways:big?.6:0,exclude_highways:true}
 const res=await valhalla('route',{locations:[{lat:p[0],lon:p[1]},{lat:dest.lat,lon:dest.lon}],costing,costing_options:{[costing]:opts},units:'kilometers'})
 const trip=res.trip,leg=trip?.legs?.[0]
 if(!leg?.shape||trip.summary.has_highway)throw Error('無法排除高速公路，請改選目的地。')
 const path=decode(leg.shape)
 if(path.length<2||path.some(p=>p[0]<20||p[0]>28||p[1]<116||p[1]>124))throw Error('找不到可用的台灣騎乘路線。')
 const roadCheck=await valhalla('trace_attributes',{encoded_polyline:leg.shape,costing:'auto',shape_match:'walk_or_snap',filters:{action:'include',attributes:['edge.road_class','edge.length','edge.names']}})
 if(!roadCheck.edges?.length||roadCheck.edges.some(e=>!e.road_class))throw Error('無法核對道路類型，請重新規劃。')
 if(roadCheck.edges.some(e=>e.road_class==='motorway'||e.names?.some(n=>/^國道/.test(n))))throw Error('這條路線可能經過國道，未啟動導航。')
 if(!big&&roadCheck.edges.some(e=>e.road_class==='trunk'||e.names?.some(n=>/快速公路|快速道路/.test(n))))throw Error('白牌路線可能經過快速道路，請更換目的地。')
 const lengths=[0]
 for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+map.distance(path[i-1],path[i]))
 return {path,lengths,encoded:leg.shape,signs:along(path),steps:leg.maneuvers,seconds:trip.summary.time,total:lengths.at(-1),remaining:lengths.at(-1),index:0}
}
async function plan(big,from=null){
 if(!selection)return
 const seq=++generation
 heavy=big;$('plate').selectedIndex=Number(big);save('heavy',big);spokenTurn='';away=0
 if(!from){
  $('lightPlate').classList.toggle('active',!big);$('heavyPlate').classList.toggle('active',big)
  journey=null;overview?.goal('',[])
  $('go').disabled=true;$('go').textContent='規劃中…';$('planInfo').textContent='取得位置並核對道路…'
  $('planWarning').textContent=''
 }else{rerouting=true;lastAttempt=Date.now();guide('重新規劃中','請留意現場道路標誌')}
 try{
  const start=from||await locate()
  if(seq!==generation)return
  const route=await calculate(start,selection,big)
  if(seq!==generation)return
  journey=route;planStart=start
  const cams=route.signs.filter(p=>p[2]).length
  $('planInfo').textContent=(route.total/1000).toFixed(1)+' 公里 · 約 '+Math.ceil(route.seconds/60)+' 分鐘 · 測速 '+cams+' 處 · 科技執法 '+(route.signs.length-cams)+' 處'
  $('planWarning').textContent='點位按距離估算。車種限制、轉向請以現場標誌為準。'
  $('go').disabled=false;$('go').textContent='開始導航'
  if(!from){if(tab===0&&$('homeMap').firstChild){overview?.me(...start,false);overview?.goal(route.encoded,route.signs)}}
  else{driveWindow?.route(route.encoded,route.signs);if($('moving').hidden)fallbackRoute(route);guide('已重新規劃',selection.name)}
 }catch(e){
  if(seq!==generation)return
  if(from){guide('重新規劃失敗','請停車確認路線');driveWindow?.route('',[]);fallbackRoute(null)}
  else{$('go').textContent='請重新選擇';$('planInfo').textContent=e.message;$('planWarning').textContent='可再次按車牌重試，或取消導航。'}
 }finally{if(seq===generation)rerouting=false}
}
function guide(distance,instruction){
 $('guidance').hidden=false;$('turnIn').textContent=distance;$('turn').textContent=instruction
}
function hideInstructions(){$('guidance').hidden=true;$('turnIn').textContent='';$('turn').textContent=''}
function updateGuidance(p){
 if(!journey||rerouting)return
 const j=journey
 let closest=Infinity,at=0,idx=0
 for(let i=Math.max(1,j.index-8);i<j.path.length;i++){
  const [d,k]=segmentDistance(p,j.path[i-1],j.path[i])
  if(d<closest){closest=d;idx=i;at=j.lengths[i-1]+k*(j.lengths[i]-j.lengths[i-1])}
  if(closest<15&&j.lengths[i]>at+200)break
 }
 if(closest>60){
  guide('偏離路線','正在確認位置')
  if(++away>=3&&Date.now()-lastAttempt>20000)plan(heavy,p)
  return
 }
 away=0;j.index=idx;j.remaining=Math.max(0,j.total-at)
 if(j.remaining<25&&map.distance(p,j.path.at(-1))<45){
  if(spokenTurn!=='arrived')speak('已抵達目的地')
  spokenTurn='arrived';guide('已抵達',selection.name);return
 }
 const step=j.steps.find(s=>j.lengths[s.begin_shape_index]>at+6)||j.steps.at(-1)
 const d=Math.max(0,j.lengths[step.begin_shape_index]-at)
 const labels={4:'抵達目的地',5:'目的地在右側',6:'目的地在左側',7:'直行',8:'靠右',9:'向右前方',10:'右轉',11:'向右急轉',12:'依標誌迴轉',13:'依標誌迴轉',14:'向左急轉',15:'左轉',16:'向左前方',17:'靠左',18:'直行',19:'靠右',20:'靠左',21:'右側出口',22:'左側出口',23:'直行',24:'靠右',25:'靠左',26:'匯入車道',27:'進入圓環',28:'離開圓環'}
 const turn=(labels[step.type]||'沿路線前進')+' '+(step.street_names?.[0]||'')+(!heavy&&[14,15].includes(step.type)?'，留意兩段式左轉標誌':'')
 const distance=d>1000?(d/1000).toFixed(1)+' 公里':Math.round(d)+' 公尺'
 guide(distance,turn)
 const key=step.begin_shape_index+'-'+(d<45?'near':'far')
 if(d<=200&&spokenTurn!==key){spokenTurn=key;speak('前方'+distance+turn)}
}
let samples=[],courseTime=0,lastHeading=-1,usingCourse=false,coarse=0,driveHeading=-1
function sensorTick(t){samples.push(t);while(samples.length&&t-samples[0]>1000)samples.shift()}
function resetCourse(){
 samples=[];courseTime=0;lastHeading=-1;usingCourse=false;coarse=0;driveHeading=-1;latestFix=null
}
function updateCourse(c,t,v){
 const valid=Number.isFinite(c.heading)&&c.heading>=0&&c.heading<=360&&v!=null&&v>=15&&c.accuracy<=30
 const dt=(t-courseTime)/1000
 driveHeading=valid?c.heading:-1
 const slow=Date.now()-motionTime>1100||samples.filter(t=>Date.now()-t<1000).length<20
 usingCourse=origin==null||slow
 if(valid&&lastHeading>=0&&dt>.2&&dt<3){
  const change=((c.heading-lastHeading+540)%360)-180
  const acceleration=v/3.6*change*Math.PI/180/dt/9.80665
  const target=Math.atan(Math.max(-1.5,Math.min(1.5,acceleration)))*180/Math.PI
  coarse+=(target-coarse)*dt/(.7+dt)
  if(usingCourse)tilt(coarse)
 }else{coarse=0;if(usingCourse)tilt(null)}
 if(!usingCourse&&raw!=null)tilt(((raw-origin+540)%360)-180)
 lastHeading=driveHeading;courseTime=t
}
function driveInsets(){
 if(!driveWindow)return
 const panel=$('instruments')
 driveWindow.inset?.($('guidance').hidden?0:$('guidance').offsetHeight+20,portrait()?0:panel.offsetWidth,portrait()?panel.offsetHeight:0,0)
}
function driveReady(frame){
 if(frame!==$('moving').firstChild?.contentWindow)return
 clearTimeout(driveTimeout);driveWindow=frame;driveInsets()
 if(journey)frame.route(journey.encoded,journey.signs)
 if(latestFix)frame.fix(...latestFix)
}
let fallbackPath=null
function fallbackRoute(route){
 fallbackPath?.remove();fallbackPath=null
 if(route)fallbackPath=L.polyline(route.path,{color:color?'#'+color:'#ff6b1a',weight:6}).addTo(traces)
}
function driveError(frame){
 if(frame!==$('moving').firstChild?.contentWindow)return
 clearTimeout(driveTimeout);driveWindow=null
 $('moving').replaceChildren();$('moving').hidden=true;$('drive').classList.add('mapFallback')
 $('hud').hidden=true;map.invalidateSize()
 fallbackRoute(journey)
 renderDrive()
}
function driveFix(p,v){
 latestFix=[p[0],p[1],mode==='demo'?(time%90<30?0:90):driveHeading,v??0]
 if($('drive').hidden)return
 if(mode==='live'&&journey)updateGuidance(p)
 driveWindow?.fix(...latestFix)
 renderDrive()
}
function hideDrive(){
 stopMusic()
 fallbackRoute(null)
 clearTimeout(driveTimeout);clearTimeout(driveTimer);driveTimer=0;driveWindow=null
 $('drive').hidden=true;$('moving').replaceChildren();$('drive').classList.remove('mapFallback')
 $('shrink').textContent='縮小';hideInstructions()
}
function openDrive(){
 if(mode==='review'||(!journey&&$('opens').selectedIndex!==0))return
 $('homeMap').replaceChildren();overview=null
 $('drive').hidden=false;$('moving').hidden=false;prepareMusic()
 $('shrink').textContent='看地圖'
 $('finishDrive').textContent=mode==='demo'?'結束模擬':'結束並儲存'
 $('finishDrive').classList.remove('armed')
 $('dashboard').hidden=true
 const frame=document.createElement('iframe');frame.title='LeanHUD 騎乘地圖';frame.src='drive.html?'+query
 $('moving').replaceChildren(frame)
 if(journey)speak('沿途附近有'+journey.signs.filter(p=>p[2]).length+'處測速，'+journey.signs.filter(p=>!p[2]).length+'處科技執法')
 driveTimeout=setTimeout(()=>driveError(frame.contentWindow),13000)
 renderDrive()
}
$('onlyDash').onclick=()=>setDashboard(true)
$('finishDrive').onclick=()=>{
 if(mode!=='live')return $('start').click()
 if(driveTimer){finish();return}
 $('finishDrive').textContent='再按一次';$('finishDrive').classList.add('armed')
 driveTimer=setTimeout(()=>{driveTimer=0;$('finishDrive').textContent='結束並儲存';$('finishDrive').classList.remove('armed')},3000)
}
function renderDrive(){
 if($('drive').hidden)return
 const v=$('speed').textContent.replace('—','--'),l=lastLean==null?null:Math.round(lastLean)
 const hue=n=>usingCourse||v==='--'?'#adb6c2':hudColor||(styleId===2&&color==='f4f4f1'?'#f4f4f1':n>=45?'#ff4d4d':n>=30?'#ffc145':'#3ddc97')
 const ink=hue(Math.abs(l))
 const pt=a=>[195+160*Math.sin(a*Math.PI/180),175-160*Math.cos(a*Math.PI/180)].join(',')
 const arc=(a,b,c,width)=>'<path d="M'+pt(a)+' A160 160 0 0 1 '+pt(b)+'" fill="none" stroke="'+c+'" stroke-width="'+width+'"/>'
 let svg=''
 for(let i=0;i<12;i++)for(const dir of [-1,1]){
  const a=i*6.25+.8,b=a+4.65
  svg+=arc(dir<0?-b:a,dir<0?-a:b,dir*l>=i*5+3?hue(i*5+1):'#293035',17.6)
 }
 for(const peak of [-leftPeak,rightPeak])if(Math.abs(peak)>=1){
  const a=Math.max(-60,Math.min(60,peak))*1.25
  svg+=arc(a-.6,a+.6,'#f4f4f1',25)
 }
 const fs=Math.min([139,115,137,142][styleId],(styleId===1?222:294)/v.length)
 svg+='<text x="195" y="194" fill="#f4f4f1" font-size="'+fs+'" class="num">'+v+'</text><text x="195" y="219" font-size="18" fill="#aab1bf">km/h</text>'
 if($('driveDial').art!==svg){$('driveDial').innerHTML=svg;$('driveDial').art=svg}
 $('driveState').textContent=$('state').textContent+(usingCourse&&l!=null?' · GPS 傾角估算':'')+($('moving').hidden?' · 備用地圖':'')
 $('driveAngle').innerHTML='<b style="color:'+(l?ink:'#fff')+'">'+(l==null?'--':Math.abs(l)+'°')+'</b><small>'+(l<=-3?'左傾':l>=3?'右傾':'傾角')+'</small>'
 $('signBox').innerHTML=alertPoint?((alertPoint.limit?'<div class="sign">'+alertPoint.limit+'</div>':'<small>科技執法</small>')+'<b>'+alertPoint.meters+'m</b>'):''
 const eta=journey?Math.round(journey.seconds*journey.remaining/Math.max(1,journey.total)):0
 const data=journey?[['還有',(journey.remaining/1000).toFixed(1)+' km'],['抵達',new Date(Date.now()+eta*1000).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit',hour12:false})],['剩下',Math.ceil(eta/60)+' 分']]:[['這趟',km.toFixed(1)+' km'],['時間',duration(time)],['平均',time&&km>=.05?Math.round(km*3600/time):'--']]
 data.push(['左 / 右最大',Math.round(leftPeak)+'° / '+Math.round(rightPeak)+'°'])
 $('measurements').innerHTML=data.map(([n,value])=>'<div><small>'+n+'</small><b>'+value+'</b></div>').join('')
}
$('driveAngle').onclick=()=>$('zero').click()
$('driveAngle').title='停車後點選歸零'
$('quickDemo').onclick=()=>$('simulate').click()
$('setupLocation').onclick=locateHome
goHome()
