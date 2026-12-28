'use strict';
const VERSION='2.0.0-alias-1468cddeba73';
const PREFIX='estimate-invoice-pwa-'+encodeURIComponent(new URL(self.registration.scope).pathname)+'-';
const CACHE=PREFIX+VERSION;
const ASSETS=['./index.html','../manifest.webmanifest','../pwa.js','../supplier-pdf-assets.js','../pdf-worker-assets.js','../icons/icon-192.png','../icons/icon-512.png','../icons/icon-maskable-512.png','../icons/apple-touch-icon.png'];
const URLs=new Set(ASSETS.map(asset=>new URL(asset,self.registration.scope).href));
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(ASSETS.map(asset=>new Request(new URL(asset,self.registration.scope),{cache:'reload'})));})());});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);await self.clients.claim();})());});
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url);if(url.origin!==self.location.origin)return;url.search='';url.hash='';
 if(request.mode==='navigate'&&url.pathname.endsWith('.html')&&!url.pathname.endsWith('/index.html'))return;
 if(request.mode==='navigate'&&['admin/','input/'].some(role=>url.pathname.startsWith(new URL('./'+role,self.registration.scope).pathname)))return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{const cached=await(await caches.open(CACHE)).match(new URL('./index.html',self.registration.scope));if(cached)return cached;return fetch(request);})());return;
 }
 if(!URLs.has(url.href))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE),cached=await cache.match(url.href);if(cached)return cached;const response=await fetch(request);if(response.ok)await cache.put(url.href,response.clone());return response;})());
});
