'use strict'
// 加入主畫面、離線、更新與中斷保護
let toastTimer
function toast(text,action){
 let el=$('toast');if(!el){el=document.createElement('button');el.id='toast';document.body.append(el)}
 el.textContent=text;el.hidden=false;el.onclick=()=>{el.hidden=true;action?.()}
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,action?30000:9000)
}
const standalone=()=>navigator.standalone===true||!!window.matchMedia?.('(display-mode: standalone)').matches
const onIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
function installGuide(){
 const box=modal('加到主畫面')
 box.insertAdjacentHTML('beforeend','<ol class="steps"><li>用 Safari 打開這一頁</li><li>按「分享」<small>方塊加向上箭頭，新版 iOS 可能收在 ⋯ 裡</small></li><li>選「加入主畫面」，再按「加入」</li><li>之後都從主畫面的 LeanHUD 圖示打開</li></ol><p>Safari 和主畫面的紀錄是分開的，所以先加到主畫面再開始騎。</p>')
}
$('install').onclick=installGuide
$('install').lastElementChild.textContent=standalone()?'✓ 已經是':'怎麼加 ›'

// 騎到一半：每 10 秒存一次，離開畫面時馬上存
let keptAt=0,hiddenAt=0
function keepRide(now){
 if(mode!=='live'||track.length<2||!now&&Date.now()-keptAt<10000)return
 keptAt=Date.now()
 vault.keep({run,track,km,time,cameras:tripCameras,car:bike,kind}).catch(()=>toast('手機空間不足，這趟可能存不完整。'))
}
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden'){hiddenAt=Date.now();keepRide(true);return}
 if(mode!=='live'||!hiddenAt)return
 const away=Math.round((Date.now()-hiddenAt)/1000);hiddenAt=0
 watchRide() // 回到前景時重新要定位，有些 iOS 版本不會自己接上
 if(away>10)toast('剛才離開 '+travelTime(away)+'，那段路沒有記到。')
})
window.addEventListener('pagehide',()=>keepRide(true))
function rideFrom(o){return {name:new Date(o.run).toLocaleString('zh-TW'),run:o.run,track:o.track,km:o.km,time:Math.round((o.track.at(-1)[2]-o.run)/1000),car:o.car,kind:o.kind,cameras:o.cameras||[],listening:[]}}
function offerRide(old){
 const last=old.track.at(-1)[2],box=modal('上一趟沒有正常結束')
 const p=document.createElement('p');p.textContent=tripDate(old.run)+' 開始，記到 '+old.km.toFixed(1)+' 公里。';box.append(p)
 if(Date.now()-last<30*60000)btn(box,'接著騎',()=>{$('detail').close();startRide(old)},'primary')
 btn(box,'存成紀錄',()=>{rides.unshift(rideFrom(old));save('rides',rides);vault.drop();$('detail').close();goHome(tab)},'row')
 btn(box,'不要了',()=>{if(confirm('刪掉這趟？刪除後無法復原。')){vault.drop();$('detail').close()}},'row')
}
;(async()=>{
 const legacy=rides
 if(await vault.open())try{
  let list=await vault.load()
  // 舊版放在 localStorage 的紀錄搬過來，確定寫進去了才刪掉舊的
  const extra=rides.filter(r=>!list.some(o=>o.id===r.id||o.track[0][2]===r.track[0][2]&&(o.who||'')===(r.who||'')))
  if(extra.length){list=[...extra,...list];await vault.put(list)}
  if(legacy.length)localStorage.removeItem('rides')
  rides=list
 }catch(e){vault.db=null}
 navigator.storage?.persist?.().catch(()=>{})
 if(mode==='idle'&&!$('shell').hidden&&rides.length)goHome(tab)
 const old=await vault.pending().catch(()=>null)
 if(old?.track?.length>1&&!rides.some(r=>r.run===old.run)){if(mode==='idle')offerRide(old)}
 else{
  if(old)vault.drop()
  if(onIOS()&&!standalone()&&!read('guided',false)){save('guided',true);installGuide()}
 }
})()

if('serviceWorker' in navigator&&location.protocol==='https:'||navigator.serviceWorker&&location.hostname==='127.0.0.1'){
 let had=!!navigator.serviceWorker.controller
 const ready=w=>toast('有新版本，點這裡更新',()=>{if(mode==='live')return toast('騎完再更新。');w.postMessage('go')})
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&mode!=='live')location.reload();had=true})
 navigator.serviceWorker.register('sw.js').then(r=>{
  if(r.waiting&&had)ready(r.waiting)
  r.addEventListener('updatefound',()=>{const w=r.installing;w.addEventListener('statechange',()=>{if(w.state==='installed'&&had)ready(w)})})
 }).catch(()=>{})
}
