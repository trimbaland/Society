const CACHE='society-0.2.10-quest-quality-r1';
const FILES=['./','./index.html','./library.html','./src/style.css','./src/app.js','./src/core.js','./src/save.js','./src/library.js','./src/room.js','./src/static-bake.js','./src/decor.js','./src/lighting.js','./assets/library-art.js','./src/surfaces.js','./assets/materials/period.js','./assets/materials/light-bake.js','./src/models.js','./src/character.js','./assets/characters/thomas.js','./assets/cc0/armchair.js','./assets/cc0/canape.js','./assets/cc0/cup.js','./assets/cc0/saucer.js','./assets/cc0/teapot.js','./assets/cc0/tilttop.js','./assets/cc0/bust.js','./assets/cc0/candelabra.js','./src/staging.js','./src/telemetry.js','./src/quest-quality.js','./src/pinch.js','./story/content.js','./vendor/three.min.js','./manifest.webmanifest','./assets/icon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('society-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==location.origin)return;
  event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request)));
});
