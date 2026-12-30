'use strict'
const $=id=>document.getElementById(id), hud=$('hud'),main=document.querySelector('main'),dialog=document.querySelector('dialog')
function read(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
function save(k,v){if(k==='rides'&&vault.db){vault.put(v,mode==='live').catch(()=>alert('手機空間不足，紀錄沒有存進去。請先匯出再刪掉一些舊紀錄。'));return true}try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
let pos=read('pos',[.5,.06]),rides=read('rides',[]),drag
for(const id of ['alpha','size','voice']){
 const input=$(id),key=id==='voice'?'checked':'value'
 input[key]=read(id,input[key]);input.oninput=()=>{save(id,input[key]);layout()}
}
function layout(){
 const w=main.clientWidth,h=main.clientHeight,big=main.classList.contains('big')
 hud.style.setProperty('--alpha',$('alpha').value/100)
 hud.style.fontSize=Math.min((w-(big?100:8))/17,(h-12)/13.4,big?60:$('size').value*.1)+'px'
 hud.style.left=(w-hud.offsetWidth)*(big?.5:pos[0])+'px'
 hud.style.top=(h-hud.offsetHeight)*(big?.5:pos[1])+'px'
}
const clamp=x=>Math.min(1,Math.max(0,x))
hud.onpointerdown=e=>{if(main.classList.contains('big'))return;hud.setPointerCapture(e.pointerId);drag=[e.clientX-hud.offsetLeft,e.clientY-hud.offsetTop]}
hud.onpointermove=e=>{if(!drag)return;pos=[clamp((e.clientX-drag[0])/Math.max(1,main.clientWidth-hud.offsetWidth)),clamp((e.clientY-drag[1])/Math.max(1,main.clientHeight-hud.offsetHeight))];layout()}
hud.onlostpointercapture=()=>{drag=null;save('pos',pos)}
$('expand').onclick=()=>setDashboard(true)
const map=L.map('map',{zoomControl:false,attributionControl:true}).setView([25.047,121.516],16)
map.attributionControl.setPrefix(false)
const ground=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).on('tileerror',()=>$('hint').hidden=false).on('load',()=>{if(document.querySelector('.leaflet-tile-loaded[width]'))$('hint').hidden=true})
// 這張地圖被蓋住時不下載圖磚
function needGround(){
 const on=$('shell').hidden&&$('dashboard').hidden&&($('drive').hidden||$('drive').classList.contains('mapFallback'))
 if(on!==map.hasLayer(ground))on?ground.addTo(map):ground.remove()
}
{const eye=new MutationObserver(needGround);for(const id of ['shell','drive','dashboard'])eye.observe($(id),{attributes:true,attributeFilter:['hidden','class']})}
const line=L.polyline([],{color:'#ff6b1a',weight:5}).addTo(map),dot=L.circleMarker(map.getCenter(),{radius:9,color:'white',weight:3,fillColor:'#009eff',fillOpacity:1}).addTo(map)
new ResizeObserver(()=>{layout();map.invalidateSize()}).observe(main)
let mode='demo',follow=true,points=[],warned=new Set(),track=[],km=0,time=0,watch,lock,lastFix=0,epoch=0,origin=null,raw=null,motionTime=0,run=0
fetch('points.json').then(r=>r.json()).then(a=>{points=a;for(const [x,y,n,t] of a){const el=document.createElement('div');el.textContent=n+' · '+t;L.circleMarker([x,y],{radius:5,color:'#ffb74c',fillOpacity:1}).bindPopup(el).addTo(map)}}).catch(()=>{})
map.on('dragstart',()=>follow=false)
$('center').onclick=()=>{follow=true;if(map.hasLayer(dot))map.setView(dot.getLatLng(),16)}
let leftPeak=0,rightPeak=0
let lastLean=null
function tilt(v){
 lastLean=v
 if(v!=null&&(mode==='demo'||(mode==='live'&&Number($('speed').textContent)>=15))){
 leftPeak=Math.max(leftPeak,-v);rightPeak=Math.max(rightPeak,v)
 $('peakL').textContent='左 '+Math.round(leftPeak)+'°'
 $('peakR').textContent='右 '+Math.round(rightPeak)+'°'
 }
 if(window.checkLean)checkLean(v)
 $('angle').textContent=v==null?'—':Math.round(Math.abs(v))+'°'
 $('side').textContent=v==null?'待校正':Math.abs(v)<1?'直立':v<0?'左傾估計':'右傾估計'
 if(window.drawGauge)drawGauge()
 $('needle').setAttribute('transform','rotate('+(v||0)+' 60 62)')
}
function stats(){
 $('km').textContent=km.toFixed(2)
 $('clock').textContent=[Math.floor(time/60),time%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function show(p,v){
 dot.setLatLng(p).addTo(map)
 if(follow)map.panTo(p,{animate:false})
 $('speed').textContent=v==null?'—':Math.round(v)
 if(mode==='live')nearby(p,v)
 if(window.driveFix)driveFix(p,v)
 stats()
 if(window.drawGauge)drawGauge()
}
const traces=L.layerGroup().addTo(map)
let livePath
function reset(m){
 traces.clearLayers();livePath=null
 if(window.resetCourse)resetCourse()
 if(window.clearAlert){clearAlert();recentFixes.clear();tripCameras=[];spokenLean=false}
 leftPeak=rightPeak=0;$('peakL').textContent='左 --°';$('peakR').textContent='右 --°'
 mode=m;epoch++;track=[];km=time=lastFix=0;follow=true;line.setLatLngs([]);dot.remove();warned.clear();tilt(null);stats()
 $('speed').textContent='—';$('notice').textContent='等待定位';$('start').textContent=m==='live'?'結束騎乘':'開始騎乘'
}
function demo(){
 reset('demo');$('state').textContent='模擬騎乘';map.setZoom(16)
 const a=[25.0409,121.515],b=[25.0457,121.515],c=[25.0457,121.524],d=[25.0554,121.48266]
 line.setLatLngs([a,b,c]);map.setView(b,16);tick()
}
function tick(){
 if(mode==="live"||mode==="demo")updateNight()
 if(mode==='demo'){
 let t=(time++%90)/90,u=clamp(t*3),v=clamp((t-1/3)*1.5)
 km=t*1.44;show([25.0409+.0048*u,121.515+.009*v],54+12*Math.sin(t*14));tilt(20*Math.sin(t*10));demoAlert(t);drawGauge()
 }else if(mode==='live'){
 time=Math.floor((Date.now()-run)/1000);stats();drawGauge();keepRide()
 if((usingCourse?Date.now()-courseTime:Date.now()-motionTime)>3000)tilt(null)
 if(lastFix&&Date.now()-lastFix>10000)lost('訊號中斷')
 }
}
function lost(s){resetCourse();hideInstructions();clearAlert();tilt(null);$('state').textContent=s;$('speed').textContent='—';$('notice').textContent='無有效定位';dot.remove();lastFix=0;drawGauge()}
function motion(e){
 if(e.beta==null||e.gamma==null)return
 const r=Math.PI/180,x=Math.sin(e.gamma*r)*Math.cos(e.beta*r),y=Math.sin(e.beta*r)
 if(Math.hypot(x,y)<.25){raw=null;if(mode==='live'&&!usingCourse)tilt(null);return}
 raw=Math.atan2(x,y)/r;motionTime=Date.now();sensorTick(motionTime)
 if(mode==='live'&&origin!=null&&!usingCourse)tilt(((raw-origin+540)%360)-180)
}
window.addEventListener('deviceorientation',motion)
$('zero').onclick=()=>{
 if(mode!=='live')return alert('請先開始騎乘，停妥並固定手機後歸零。')
 if(raw==null||Date.now()-motionTime>2500)return alert('無有效傾角資料，請允許動作感測，並避免平放手機。')
 origin=raw;save(mountKey(),raw);usingCourse=false;tilt(0)
}
let wakeTold=false
async function wake(){try{if(mode==='live'&&document.visibilityState==='visible')lock=await navigator.wakeLock.request('screen')}
 catch{if(!wakeTold){wakeTold=true;toast('螢幕可能會自己關掉。請到 iPhone「設定 → 螢幕顯示與亮度 → 自動鎖定」調長。')}}}
document.addEventListener('visibilitychange',wake)
function finish(){
 locationSource.clearWatch(watch);lock?.release();window.speechSynthesis?.cancel()
 if(track.length){
 rides.unshift({name:new Date(run).toLocaleString('zh-TW'),run,track,km,time,car:bike,kind:kind,cameras:tripCameras,listening:musicReport()});save('park',track.at(-1).slice(0,3))
 if(!save('rides',rides))alert('儲存空間不足，本趟僅暫存。');else if(!vault.db)vault.drop()
 }
 cancelRoute();reset('idle');$('state').textContent='已結束';$('notice').textContent='可從選單查看紀錄'
 goHome(0)
}
function review(r){
 reset('review');$('state').textContent='路線回顧';km=r.km;time=r.time;stats()
 let segments=[]
 r.track.forEach((p,i)=>{if(!i||p[2]-r.track[i-1][2]>10000)segments.push([]);segments.at(-1).push(p.slice(0,2))})
 line.setLatLngs(segments);map.fitBounds(line.getBounds(),{maxZoom:16,padding:[20,20]});dot.setLatLng(r.track.at(-1).slice(0,2)).addTo(map)
 $('notice').textContent=r.name
}
$('start').onclick=async()=>{
 if(mode==='idle'&&$('shell').hidden){goHome();return}
 if(mode==='review'){goHome(1);return}
 if(mode==='demo'){reset('idle');goHome(0);return}
 if(mode==='live'){if(confirm('結束並儲存本趟騎乘？'))finish();return}
 if(!locationSource)return alert('請使用 HTTPS 並開啟定位。')
 startRide()
}
/** old 是上次沒有正常結束、要接著記的那趟。要直接從按鈕呼叫，iPhone 才肯給動作感測和語音。 */
async function startRide(old){
 if(!read('agreed',false)){
  if(!confirm('開始後會用定位記錄路線，只存在這支手機。請停車操作，固定好手機後按「歸零」。傾角僅供參考。騎車時要讓這個畫面開著，鎖屏或切到別的 App 會停止記錄。'))return
  save('agreed',true)
 }
 if(window.speechSynthesis&&window.SpeechSynthesisUtterance&&$('speak').checked){const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}
 reset('live');const id=epoch;run=Date.now();
 if(old){run=old.run;track=old.track;km=old.km;tripCameras=old.cameras||[]}
 origin=read(mountKey(),null);$('state').textContent='定位中';wake()
 try{await window.DeviceOrientationEvent?.requestPermission?.()}catch{}
 if(epoch!==id)return
 enterRide()
 watchRide()
}
function watchRide(){
 const id=epoch
 locationSource.clearWatch(watch)
 watch=locationSource.watchPosition(({coords:c,timestamp:t})=>{
 if(epoch!==id)return
 if(c.accuracy>50||Math.abs(Date.now()-t)>10000)return lost('定位不準')
 const p=[c.latitude,c.longitude],prev=track.at(-1)
 if(prev&&t<=prev[2])return
 let v=c.speed!=null&&c.speed>=0?c.speed*3.6:null
 if(prev&&t-prev[2]<=10000){
 let m=map.distance(p,prev.slice(0,2)),s=m*1000/(t-prev[2])
 if(s>100)return lost('定位跳動')
 if(v==null)v=s*3.6
 if(v>3&&m>1)km+=m/1000
 }
 updateCourse(c,t,v)
 if(!livePath||!prev||t-prev[2]>10000){livePath=L.polyline([],{weight:5,color:themes[styleId]?'#'+(color||themes[styleId][5]):'#ff6b1a'}).addTo(traces)}
 livePath.addLatLng(p)
 track.push([...p,t,v==null?null:Math.round(v),lastLean==null?null:Math.round(lastLean)]);lastFix=t;$('state').textContent='GPS ±'+Math.round(c.accuracy)+' m';show(p,v)
 },e=>{if(epoch!==id)return;lost(e.code===1?'定位未授權':'找不到定位');if(e.code===1){locationSource.clearWatch(watch);lock?.release();mode='idle';hideDrive();setDashboard(false);epoch++;$('start').textContent='返回騎乘';$('notice').textContent='請在瀏覽器設定允許定位'}},{enableHighAccuracy:true,maximumAge:0,timeout:12000})
}
$('settings').onclick=()=>openPanel()
$('end').onclick=()=>{dialog.close();$('start').click()}
$('close').onclick=()=>dialog.close()
layout();reset('idle');setInterval(tick,1000)
