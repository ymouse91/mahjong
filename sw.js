const cacheName='hk-mahjong-v15'
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(['./','index.html','ui.js','game.js','style.css','art.js','solitaire.js','corner.svg','maisema.png','manifest.webmanifest','icon-192.png','icon-512.png','output/pdf/Mahjong-pistelasku.pdf','output/pdf/Zung-Jung-pistelasku.pdf'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('hk-mahjong-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{if(event.request.method==='GET')event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)))})
