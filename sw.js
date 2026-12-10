/* Increment RELEASE whenever any precached file changes. */
const RELEASE = '2026-12-10-pdftext-1';
const SCOPE = self.registration.scope;
const scopeKey = Array.from(SCOPE).reduce((hash,c)=>(Math.imul(hash,31)+c.charCodeAt(0))>>>0,0).toString(16);
const PREFIX = 'estimate-invoice-pwa-'+scopeKey+'-';
const CACHE = PREFIX+RELEASE;
const ASSETS = ['./','./index.html','./pwa.js','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(path=>new Request(new URL(path,SCOPE),{cache:'reload'})));
    // Leave updates waiting until the user saves work and chooses to switch.
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for(const key of await caches.keys()) if(key.startsWith(PREFIX) && key!==CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {if(event.data?.type === 'ACTIVATE_UPDATE') self.skipWaiting();});
self.addEventListener('fetch', event => {
  if(event.request.method!=='GET') return;
  const url = new URL(event.request.url);
  if(url.origin!==self.location.origin || !url.href.startsWith(SCOPE)) return;
  const known = ASSETS.some(path=>new URL(path,SCOPE).pathname===url.pathname);
  // Navigation fallback is restricted to this app's root and index.html.
  const appNavigation = event.request.mode==='navigate' && [new URL('./',SCOPE).pathname,new URL('./index.html',SCOPE).pathname].includes(url.pathname);
  if(!known && !appNavigation) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const match = await cache.match(appNavigation ? new URL('./index.html',SCOPE).href : url.href,{ignoreSearch:true});
    if(match) return match;
    return fetch(event.request);
  })());
});
