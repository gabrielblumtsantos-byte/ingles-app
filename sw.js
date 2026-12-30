// Rede primeiro; sem internet, usa a última cópia. As páginas recebem
// isolamento de origem, que libera vários núcleos do processador.
const C='ingles-v10',FILES=['./','index.html','app.js','engine.js','facts.js','bank.js','lessons.js','correct.js','ai.js','store.js','voice.js','rec.js','manifest.webmanifest','icon.svg','whisper.html','whisper-worker.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ingles-')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const isolate=/whisper-worker\.js$/.test(u.pathname)||e.request.mode==='navigate';
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())).then(r=>{
    if(!isolate||r.type==='error')return r;const h=new Headers(r.headers);h.set('Cross-Origin-Opener-Policy','same-origin');h.set('Cross-Origin-Embedder-Policy','credentialless');h.set('Cross-Origin-Resource-Policy','same-origin');return new Response(r.body,{status:r.status,headers:h})}))});
