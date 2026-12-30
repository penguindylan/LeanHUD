'use strict'
// The playlist uses temporary object URLs. Only names and listening times are saved with a ride.
const audio=$('audio')
let files=[],songIndex=0,songURL='',playedSeconds=new Map(),lastSample=0
for(const id of ['musicEnabled','night']){
 $(id).checked=read(id,false)
 $(id).onchange=()=>save(id,$(id).checked)
}
function updateNight(){
 const h=new Date().getHours()
 document.body.classList.toggle('dimmed',$('night').checked&&(h>=18||h<6))
}
$('pickSongs').onclick=()=>$('songs').click()
$('songs').onchange=e=>{
 const list=Array.from(e.target.files)
 if(!list.length)return
 stopMusic();files=list;songIndex=0
 $('musicEnabled').checked=true;$('musicEnabled').onchange()
 $('songCount').textContent=files.length+' 首 ›'
 e.target.value=''
}
function prepareMusic(){
 playedSeconds.clear();lastSample=0
 $('player').hidden=!$('musicEnabled').checked||!files.length
 if(!$('player').hidden)loadSong(songIndex,false)
}
function stopMusic(){
 if(songURL){
  audio.pause();audio.removeAttribute('src');audio.load()
  URL.revokeObjectURL(songURL);songURL=''
 }
 $('player').hidden=true
}
function loadSong(index,start){
 if(!files.length)return
 if(songURL){audio.pause();URL.revokeObjectURL(songURL)}
 songIndex=(index+files.length)%files.length
 const file=files[songIndex]
 songURL=URL.createObjectURL(file);audio.src=songURL
 $('songTitle').textContent=file.name.replace(/\.[^.]+$/,'')
 $('songStatus').textContent=showIndex()
 $('prevSong').disabled=$('nextSong').disabled=files.length<2
 updateProgress()
 if(start)playMusic()
}
function showIndex(){return '本機音樂　'+(songIndex+1)+' / '+files.length}
async function playMusic(){
 const url=songURL
 try{await audio.play()}
 catch(e){if(url===songURL)$('songStatus').textContent='無法播放，請換一首'}
}
function updateProgress(){
 const len=Number.isFinite(audio.duration)?audio.duration:0
 $('length').textContent=duration(Math.floor(len))
 $('elapsed').textContent=duration(Math.floor(audio.currentTime||0))
 $('seek').disabled=!len
 $('seek').value=len?1000*audio.currentTime/len:0
}
function countMusic(){
 const now=performance.now()
 if(lastSample&&mode==='live'&&songURL){
  const name=$('songTitle').textContent
  playedSeconds.set(name,(playedSeconds.get(name)||0)+Math.min(2,(now-lastSample)/1000))
 }
 lastSample=audio.paused||audio.seeking?0:now
}
function musicReport(){
 countMusic()
 return [...playedSeconds].filter(([,v])=>v>=1).map(([n,v])=>[n,Math.floor(v)])
}
audio.ontimeupdate=()=>{updateProgress();if(lastSample)countMusic()}
audio.onloadedmetadata=updateProgress
audio.onplaying=()=>{lastSample=performance.now();$('play').textContent='Ⅱ';$('play').ariaLabel='暫停';$('songStatus').textContent=showIndex()}
audio.onwaiting=audio.onseeking=()=>{lastSample=0}
audio.onpause=()=>{countMusic();lastSample=0;$('play').textContent='▶';$('play').ariaLabel='播放'}
audio.onended=()=>{if(songURL&&songIndex+1<files.length)loadSong(songIndex+1,true)}
audio.onerror=()=>{if(songURL)$('songStatus').textContent='無法讀取音檔'}
$('play').onclick=()=>audio.paused?playMusic():audio.pause()
$('nextSong').onclick=()=>loadSong(songIndex+1,!audio.paused)
$('prevSong').onclick=()=>loadSong(songIndex-1,!audio.paused)
$('rewind').onclick=()=>audio.currentTime=Math.max(0,audio.currentTime-10)
$('forward').onclick=()=>{if(Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,audio.currentTime+10)}
$('seek').oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*$('seek').value/1000}
