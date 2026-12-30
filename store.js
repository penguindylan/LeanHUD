'use strict'
// 騎乘紀錄放 IndexedDB：一趟一筆，空間比 localStorage 大很多。騎到一半的那趟另外放，被關掉也接得回來。
const vault={
 db:null,known:new Set(),
 open(){
  return new Promise(resolve=>{
   if(!window.indexedDB)return resolve(null)
   let q
   try{q=indexedDB.open('leanhud',1)}catch{return resolve(null)}
   q.onupgradeneeded=()=>{q.result.createObjectStore('rides',{keyPath:'id'});q.result.createObjectStore('live')}
   q.onerror=q.onblocked=()=>resolve(null)
   q.onsuccess=()=>{vault.db=q.result;vault.db.onversionchange=()=>vault.db.close();resolve(vault.db)}
  })
 },
 run(names,mode,work){
  return new Promise((resolve,reject)=>{
   const tx=vault.db.transaction(names,mode),out=work(tx)
   tx.oncomplete=()=>resolve(out?.result);tx.onabort=tx.onerror=()=>reject(tx.error)
  })
 },
 // 只寫有變動的那幾趟
 put(list,endLive){
  let at=Date.now()
  for(const r of [...list].reverse())if(!r.id){r.at=at++;r.id=r.at+'-'+Math.random().toString(36).slice(2,8)}
  const ids=new Set(list.map(r=>r.id)),fresh=list.filter(r=>!vault.known.has(r.id)),gone=[...vault.known].filter(id=>!ids.has(id))
  return vault.run(['rides','live'],'readwrite',tx=>{
   const s=tx.objectStore('rides')
   for(const r of fresh)s.put(r)
   for(const id of gone)s.delete(id)
   if(endLive)tx.objectStore('live').delete('now')
  }).then(()=>{vault.known=ids})
 },
 async load(){
  const list=await vault.run(['rides'],'readonly',tx=>tx.objectStore('rides').getAll())
  vault.known=new Set(list.map(r=>r.id))
  return list.sort((a,b)=>b.at-a.at)
 },
 keep(v){return vault.db?vault.run(['live'],'readwrite',tx=>{tx.objectStore('live').put(v,'now')}):new Promise((ok,no)=>{try{localStorage.setItem('liveRide',JSON.stringify(v));ok()}catch(e){no(e)}})},
 pending(){return vault.db?vault.run(['live'],'readonly',tx=>tx.objectStore('live').get('now')):Promise.resolve(read('liveRide',null))},
 drop(){localStorage.removeItem('liveRide');return vault.db?vault.run(['live'],'readwrite',tx=>{tx.objectStore('live').delete('now')}):Promise.resolve()}
}
