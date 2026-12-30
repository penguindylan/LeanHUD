// 由 tools/sw.cjs 產生，改完 www 後執行 npm run build
const NAME='leanhud-dbff0045cd95',FILES=["./","OFL.txt","app.js","base.js","bike0.svg","bike1.svg","bike2.svg","bike3.svg","bike4.svg","cameras.json","cockpit.ttf","drive.html","four.css","four.js","gauge.js","glass.ttf","heading.js","icon.png","icon180.png","icon192.png","index.html","leaflet-LICENSE.txt","leaflet-maplibre-gl.js","leaflet.css","leaflet.js","location.js","manifest.webmanifest","map.html","maplibre-LICENSE.txt","maplibre-gl.css","maplibre-gl.js","minimal.ttf","music.js","original.js","points.json","replay.html","ride-ui.js","store.js","style.css","web.js"]
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('leanhud-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())))
self.addEventListener('message',e=>{if(e.data==='go')self.skipWaiting()})
// 只管 App 自己的檔案；地圖、搜尋、路線一律走網路
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return
 e.respondWith(caches.open(NAME).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))
})
