// Meu Roteiro: busca a versao nova; sem internet, usa a copia guardada.
const C='roteiro-v2',A=['./','index.html','menino.webp','manifest.json','icone-192.png','nuvem.js','fb/firebase-app.js','fb/firebase-auth.js','fb/firebase-firestore.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(A)))});
self.addEventListener('activate',e=>e.waitUntil(Promise.all([caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('roteiro-')&&x!==C).map(x=>caches.delete(x)))),self.clients.claim()])));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.includes('/roteiro/fb/'))return e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
