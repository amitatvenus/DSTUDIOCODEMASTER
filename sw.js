const CACHE='codemaster-v69';
const ASSETS=['./','./index.html','./styles.css','./digital-insert.css','./appearance.css','./assistant.css','./test-data.js','./app.js','./digital-insert.js','./assistant.js','./assistant-character.png','./surbhi-animation-preview.svg','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))));
self.addEventListener('fetch',event=>event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request))));
