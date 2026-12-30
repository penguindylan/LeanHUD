const themes=[
 ['賽道橘','121417','1d2126','313840','a3acb6','ff6b1a',14,''],
 ['戰機座艙','06090d','0b141b','28485a','9ab4c1','7fdcff',0,'cockpit'],
 ['霧面玻璃','0d1220','1c2437','474f65','c9cfe0','ff7a2e',22,'glass'],
 ['極簡大字','000000','171717','3a3a3a','b4b4b4','ff6b1a',5,'minimal']]
const palette='ff6b1a ff6464 ff7eb6 b79bff 6ba4ff 7fdcff 35d6c8 3ddc97 ffc93c f4f4f1'.split(' ')
let kind=read('kind',0),hudColor=read('hudColor',''),located=false
let styleId=read('style',2),color=read('color',styleId===2?'f4f4f1':''),tab=0,query='',bike=read('bike','')
const btn=(parent,name,handler,cls='')=>{const b=document.createElement('button');b.textContent=name;b.onclick=handler;b.className=cls;parent.append(b);return b}
function lineColor(a){line.setStyle({color:'#'+a})}
function applyStyle(){
 const [name,bg,card,line,muted,accent,r,font]=themes[styleId],a=color||accent
 $('themeTitle').textContent=name+' ›'
 const body=document.body;body.dataset.style=styleId;lineColor(a)
 for(const [k,v] of Object.entries({bg,card,line,muted,lime:a}))body.style.setProperty('--'+k,'#'+v)
 body.style.setProperty('--r',r+'px');body.style.setProperty('--num',font||'"Arial Narrow",Arial,sans-serif');body.style.setProperty('--slant',font?'normal':'italic')
 query=new URLSearchParams({bg,card,line,muted,accent:a,r,font,picked:styleId===2&&a==='f4f4f1'?'474e5c':line,size:read('bikeSize',44)}).toString()
 ;[...$('styles').children].forEach((b,i)=>b.classList.toggle('active',i===styleId))
 ;[...$('colors').children].forEach((b,i)=>b.classList.toggle('active',palette[i]===($('target').selectedIndex?hudColor.slice(1):a)))
 save('style',styleId);save('color',color);save('hudColor',hudColor)
}
$('glassWhite').onclick=()=>{styleId=2;color='f4f4f1';hudColor='';$('target').selectedIndex=0;applyStyle()}
$('appearance').onclick=()=>{$('looks').hidden=!$('looks').hidden}
$('target').onchange=applyStyle
$('boot').checked=read('boot',true)
$('boot').onchange=()=>save('boot',$('boot').checked)
themes.forEach(([name],i)=>{
 const b=btn($('styles'),name,()=>{styleId=i;applyStyle()})
 b.style.setProperty('--num',themes[i][7]||'"Arial Narrow",Arial')
 b.style.setProperty('--slant',i?'normal':'italic')
 b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 170 134">'+dialSVG(i,'68',-24,32,21,null,'')+'</svg>')
})
palette.forEach((c,i)=>{const b=btn($('colors'),'',()=>{if($('target').selectedIndex)hudColor='#'+c;else color=c;applyStyle()});b.setAttribute('aria-label','橘 珊瑚紅 粉紅 紫 藍 冰藍 青綠 綠 黃 白'.split(' ')[i]);b.innerHTML='<i style="background:#'+c+'"></i>'})
$('defaultColor').onclick=()=>{if($('target').selectedIndex)hudColor='';else color='';applyStyle()}
applyStyle()
for(const id of ['opens','far','near','rate']){
 const e=$(id);e.value=read(id,e.value);e.onchange=()=>save(id,e.value)
}
$('speak').checked=$('voice').checked
$('speak').onchange=()=>{$('voice').checked=$('speak').checked;save('voice',$('speak').checked)}
$('voice').onchange=()=>$('speak').checked=$('voice').checked
$('reset').onclick=()=>{if(confirm('恢復預設？騎乘紀錄會保留。')){for(const k of ['opens','far','near','rate','style','color','voice','alpha','size','pos','mount','mountWide','bikeSize','hudColor','boot','cameraOn','techOn','leanWarn','narrator','posWide','heavy','night','musicEnabled'])localStorage.removeItem(k);location.reload()}}
function modal(title){
 $('title').textContent=title;$('content').replaceChildren();if(!$('detail').open)$('detail').showModal();return $('content')
}
$('dismiss').onclick=()=>$('detail').close()
for(const b of document.querySelectorAll('.car'))b.onclick=()=>{
 const box=modal('我的車'),field=document.createElement('input')
 field.value=bike;field.placeholder='例如 R15M';field.maxLength=28;field.className='row';box.append(field)
 let selected=kind
 const panel=document.createElement('div');box.append(panel)
 ;['仿賽','街車','速克達','美式','圓點'].forEach((name,i)=>{
 const opt=btn(panel,name,()=>{selected=i;[...panel.children].forEach((b,j)=>b.classList.toggle('active',i===j))},'row')
 opt.insertAdjacentHTML('afterbegin','<img width="52" src="bike'+i+'.svg" alt="">');opt.classList.toggle('active',i===kind)
 })
 btn(box,'儲存',()=>{kind=selected;bike=field.value.trim();save('kind',kind);save('bike',bike);drawHome();$('detail').close()},'primary')
}
const paths=[
 'M21 10c0 5-9 13-9 13S3 15 3 10a9 9 0 1 1 18 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 'M2 5h1 M8 5h14 M2 12h1 M8 12h14 M2 19h1 M8 19h14',
 'M4 22V12 M12 22V2 M20 22V8',
 'M2 6h4m6 0h10M2 18h10m6 0h4M12 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M18 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
]
;['地圖','紀錄','統計','設定'].forEach((t,i)=>{let b=btn($('tabs'),t,()=>goHome(i));b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>')})
function goHome(i=0){
 if(window.setDashboard)setDashboard(false)
 document.body.classList.remove('dimmed');tab=i;$('shell').hidden=false;$('statsBack').hidden=true
 if(i===3){$('hudScale').value=$('size').value;$('carLabel').textContent=bike||'設定我的車';$('sizeText').textContent=$('size').value+'%'}
 ;[...$('pages').children].forEach((p,j)=>{p.hidden=i!==j;$('tabs').children[j].classList.toggle('active',i===j)})
 $('pages').scrollTop=0
 if(window.hideDrive)hideDrive()
 if(!i)drawHome()
 if(i===1)records()
 if(!i)mountHome();else $('homeMap').replaceChildren()
 if(i===2)showStats()
}
function enterRide(){
 updateNight()
 $('shell').hidden=true;hud.hidden=false;$('restoreHUD').hidden=true;setDashboard($('opens').selectedIndex===1&&mode!=='review')
 if(mode==='demo')$('start').textContent='結束模擬'
 map.invalidateSize();layout();drawGauge();openDrive()
}
$('home').onclick=()=>{if(mode==='idle')goHome();else $('start').click()}
$('go').onclick=()=>{reset('idle');$('start').click()}
$('simulate').onclick=()=>{cancelRoute();demo();enterRide()}
$('overlay').onclick=$('adjust').onclick=()=>$('settings').click()
$('demo').onclick=()=>{dialog.close();$('simulate').click()}
$('hud').addEventListener('pointerdown',e=>hud.down=[e.clientX,e.clientY])
hud.addEventListener('pointerup',e=>{if(hud.down&&Math.hypot(e.clientX-hud.down[0],e.clientY-hud.down[1])<6)$('settings').click()})
$('loc').onclick=()=>{if(!locationSource)return alert('請開啟定位。')
 $('loc').lastElementChild.textContent='定位中…'
 locationSource.getCurrentPosition(p=>{located=true;$('loc').lastElementChild.textContent='✓ 完成';drawHome()},()=>{$('loc').lastElementChild.textContent='重試 ›';alert('尚未取得位置，請檢查定位權限並到戶外重試。')},{enableHighAccuracy:true,timeout:15000})}
$('cal').onclick=$('cal2').onclick=async()=>{
 try{if(await window.DeviceOrientationEvent?.requestPermission?.()==='denied')throw Error()}catch{return alert('請允許動作與方向感測。')}
 $('cal').lastElementChild.textContent=$('whenZero').textContent='保持不動…'
 setTimeout(()=>{if(raw==null||Date.now()-motionTime>2500)alert('無法取得傾角，請確認手機沒有平放並已允許動作感測。')
 else save(mountKey(),raw);drawHome()},1500)
}
$('find').onclick=()=>{const p=read('park',null);if(!p)return alert('還沒有停車位置。騎乘結束後會記住最後一次有效定位。')
 window.open('https://www.google.com/maps/dir/?api=1&travelmode=walking&destination='+p[0]+','+p[1],'_blank','noopener')}
const duration=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
function metrics(r){
 let max=null,l=null,right=null
 for(const p of r.track){if(p[3]!=null)max=Math.max(max,p[3]);if(p[4]!=null&&p[3]>=15){l=Math.max(l,-p[4]);right=Math.max(right,p[4])}}
 return [max??'--',l??'--',right??'--']
}
const pad2=n=>String(n).padStart(2,'0')
function tripDate(t,short=false){
 const d=new Date(t),m=d.getMonth()+1,day=d.getDate()
 return (short?m+'/'+day:m+' 月 '+day+' 日')+'  '+pad2(d.getHours())+':'+pad2(d.getMinutes())
}
function travelTime(t){
 return t<60?t+' 秒':t<3600?Math.floor(t/60)+' 分':Math.floor(t/3600)+' 小時 '+Math.floor(t%3600/60)+' 分'
}
function summary(parent,r,hero=false){
 const b=btn(parent,'',()=>replayRide(rides.indexOf(r)),'tripCard')
 const max=metrics(r)[0]
 b.innerHTML='<div class="date"></div><b>'+r.km.toFixed(1)+' km</b><small>'+travelTime(r.time)+'　最高 '+max+'</small>'
 b.firstChild.textContent=(hero?'上一趟　':'')+(r.who?r.who+'　'+r.name:tripDate(r.track[0][2]))
 if(r.track.length<2||!Number(max))return b
 const n=Math.min(88,r.track.length),bins=Array(n).fill(null)
 r.track.forEach((p,i)=>{if(p[3]!=null){const k=Math.floor(i*n/r.track.length);bins[k]=Math.max(bins[k]||0,p[3])}})
 const scale=38/Math.max(20,max)
 let path='',pen=false
 bins.forEach((v,i)=>{
  if(v!=null)path+=(pen?'L':'M')+(i*150/(n-1)).toFixed(1)+' '+(40-v*scale).toFixed(1)+' '
  pen=v!=null
 })
 b.insertAdjacentHTML('beforeend','<svg viewBox="0 0 150 42" preserveAspectRatio="none" aria-hidden="true"><path d="'+path+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>')
 return b
}
function drawHome(){
 $('carLabel').textContent=bike||'設定我的車'
 $('bikeName').textContent=bike||'我的車'
 $('bikeName').style.backgroundImage='url(bike'+kind+'.svg)'
 const parking=read('park',null)
 $('find').hidden=!parking
 if(parking)$('parked').textContent=tripDate(parking[2],true)+' 停的'
 $('openWhat').textContent=$('opens').value
 $('whenZero').textContent=read(innerWidth>innerHeight?'mountWide':'mount',null)==null?'車扶正再按':'手機動過再按'
 const ok=read(innerWidth>innerHeight?'mountWide':'mount',null)!=null
 $('cal').lastElementChild.textContent=ok?'✓ 完成':'設定'
 $('loc').parentElement.hidden=ok&&located
 $('ready').textContent=ok?'可以出發。手機位置動過就要重新歸零。':'車扶正、把手打直，按「歸零」校正傾角。'
 $('last').replaceChildren();$('initSteps').hidden=true
 const last=rides.find(r=>!r.who)
 if(last)summary($('last'),last,true)
 $('ready').hidden=!last
}
function records(){
 $('trips').replaceChildren();$('friends').replaceChildren()
 if(!rides.some(r=>!r.who))$('trips').textContent='還沒有騎乘紀錄'
 rides.forEach((r,i)=>{
 const box=r.who?$('friends'):$('trips')
 const item=document.createElement('div');item.className='tripItem';box.append(item)
 summary(item,r)
 const more=btn(item,'⋯',()=>{
 const controls=modal('管理這趟紀錄')
 btn(controls,'回放',()=>{$('detail').close();replayRide(i)},'row')
 btn(controls,'匯出',()=>{if(!confirm('匯出會包含完整位置資料，請留意隱私。'))return
 const shared=window.File&&new File([rideCSV(i)],'LeanHUD_'+stamp(r)+'.csv',{type:'text/csv'})
 if(shared&&onIOS()&&navigator.canShare?.({files:[shared]}))return navigator.share({files:[shared]}).catch(()=>{})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rideCSV(i)],{type:'text/csv'}));a.download='LeanHUD_'+stamp(r)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},'row')
 btn(controls,'刪除',()=>{if(confirm('刪除這趟紀錄？刪除後無法復原。')){const next=rides.filter(o=>o!==r);if(save('rides',next)){rides=next;records();$('detail').close()}else alert('無法儲存')}},'row')
 },'more')
 more.setAttribute('aria-label','管理 '+r.name)
 })
}
const stamp=r=>{const d=new Date(r.track[0][2]);return [d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds()].map(v=>String(v).padStart(2,'0')).join('')}
function mapRides(){
 return rides.map((r,index)=>{
 const s=[],p=[];let prev
 for(const q of r.track){if(!prev||q[2]-prev[2]>5000)s.push([]);s.at(-1).push([q[0],q[1],q[3]??0]);prev=q}
 for(const a of [r.track[0],prev])p.push([a[0],a[1],0])
 return {s,p,index,f:stamp(r),t:r.name,km:r.km,time:duration(r.time),max:metrics(r)[0]}
 }).reverse()
}
const headerCSV='t_ms,lat,lon,speed_kmh,lean_deg'
function rideCSV(i){const a=rides[i].track;return [headerCSV,...a.map(([x,y,t,v,l])=>[t-a[0][2],x,y,v,l].join(','))].join('\n')}
function replayRide(i){
 const r=rides[i]
 if(r.track.length<2||r.track.at(-1)[2]<=r.track[0][2])return alert('這趟沒有足夠的 GPS 資料可以回放。')
 if(r.track[0].length===3){review(r);enterRide();$('start').textContent='返回紀錄';return}
 applyStyle();$('viewer').hidden=false;$('frame').src='replay.html?'+query+'&kind='+(r.kind??kind)+'&bike='+((r.kind??kind)===4?'':'1')+'&index='+i+'&who='+encodeURIComponent(r.who||'')+'&car='+encodeURIComponent(r.car||'')
}
$('back').onclick=()=>{$('viewer').hidden=true;$('frame').src='about:blank'}
$('importBtn').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return
 try{
 if(file.size>3000000)throw Error()
 const rows=(await file.text()).trim().split(/\r?\n/);if(rows.shift().trim()!==headerCSV)throw Error()
 const track=[];let km=0,base=file.lastModified
 for(const row of rows){
 const fields=row.split(',');if(fields.length!==5)throw Error()
 if(!fields[1]&&!fields[2])continue
 const [t,x,y,v,l]=fields.map(n=>n===''?null:Number(n))
 if(![t,x,y].every(Number.isFinite)||t<0||t>604800000||Math.abs(x)>90||Math.abs(y)>180||v!=null&&!(v>=0&&v<1000)||l!=null&&!(Math.abs(l)<=180))throw Error()
 const prev=track.at(-1)
 if(prev&&base+t<=prev[2])throw Error()
 if(prev&&base+t-prev[2]<=5000)km+=map.distance(prev.slice(0,2),[x,y])/1000
 track.push([x,y,base+t,v,l])
 }
 if(track.length<2)throw Error()
 const who=prompt('朋友的名字');if(!who?.trim())return
 const next=[{who:who.trim(),name:file.name,track,km,time:Math.round((track.at(-1)[2]-track[0][2])/1000)},...rides]
 if(!save('rides',next))throw Error()
 rides=next;records()
 }catch{alert('匯入失敗。請確認是 LeanHUD 五欄 CSV、檔案小於 3 MB 且本機空間足夠。')}
}
$('month').onclick=()=>{monthFromNow=0;goHome(2);$('statsBack').hidden=false}
$('statsBack').onclick=()=>goHome(1)
$('fuel').onclick=()=>{
 const box=modal('加油紀錄'),fuel=read('fuel',[])
 const inputs=['上次加油後騎了（公里）','公升','花費（元）'].map(k=>{box.append(k);let e=document.createElement('input');e.type='number';e.inputMode='decimal';box.append(e);return e})
 inputs[0].value=rides.filter(r=>!r.who&&r.track[0][2]>(fuel[0]?.t||0)).reduce((d,r)=>d+r.km,0).toFixed(1)
 btn(box,'儲存',()=>{const [d,l,c]=inputs.map(e=>+e.value);if(!(d>0&&l>0&&c>0))return alert('請填寫公里、公升和花費。')
 if(save('fuel',[{d,l,c,t:Date.now()},...fuel]))$('fuel').click();else alert('加油紀錄存不了')},'primary')
 fuel.forEach(({d,l,c,t},i)=>btn(box,new Date(t).toLocaleDateString()+' · '+c+' 元 · '+(d/l).toFixed(1)+' km/L · '+(c/d).toFixed(2)+' 元/km',()=>{if(confirm('刪除這筆加油紀錄？')){fuel.splice(i,1);save('fuel',fuel);$('fuel').click()}},'row'))
}

if($('boot').checked&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
 const splash=document.createElement('div');splash.id='splash'
 splash.innerHTML='<svg viewBox="0 0 240 200"><path d="M32 150 A100 100 0 1 1 208 150" pathLength="100"/><text id="count" x="120" y="115">0</text><text x="120" y="155" font-size="22">LeanHUD</text></svg>'
 document.body.append(splash)
 const started=performance.now()
 function sweep(t){const n=Math.max(0,Math.min(1,(t-started)/920)),v=Math.sin(n*Math.PI)
 splash.querySelector('path').style.strokeDasharray=(100*v)+' 100'
 $('count').textContent=Math.round(v*199)
 if(n<1)requestAnimationFrame(sweep);else splash.remove()}
 if(window.requestAnimationFrame)requestAnimationFrame(sweep);else splash.remove()
}
