'use strict';
const CACHE='camping-master-sv-20261212-v1';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
  if(event.data?.type!=='CACHE_ALL')return;
  const client=event.source;
  event.waitUntil((async()=>{
    try{
      const manifestResponse=await fetch(new URL('data/offline-manifest.json',self.registration.scope),{cache:'no-store'});
      if(!manifestResponse.ok)throw new Error('Manifest unavailable');
      const manifest=await manifestResponse.json();const cache=await caches.open(CACHE);let done=0,index=0,failed=false;
      const results=await Promise.allSettled(Array.from({length:3},async()=>{
        while(index<manifest.files.length && !failed){
          try {
          const file=manifest.files[index++];const url=new URL(file,self.registration.scope);const response=await fetch(url,{cache:'no-store'});
          if(!response.ok)throw new Error('Resource unavailable');await cache.put(url,response);done++;client?.postMessage({type:'CACHE_PROGRESS',done,total:manifest.files.length});
          } catch(error) {failed=true;throw error;}
        }
      }));
      if(results.some(r=>r.status==='rejected')||done!==manifest.files.length)throw new Error('Incomplete download');
      client?.postMessage({type:'CACHE_DONE'});
      const old=await caches.keys();await Promise.all(old.filter(x=>x.startsWith('camping-master-sv-')&&x!==CACHE).map(x=>caches.delete(x)));
    }catch(_){client?.postMessage({type:'CACHE_ERROR'});}
  })());
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const cached=await cache.match(event.request,{ignoreSearch:true});
    if(url.pathname.includes('/assets/')&&cached)return cached;
    try{const response=await fetch(event.request);if(response.ok)return response;if(cached)return cached;return response;}
    catch(error){if(cached)return cached;if(event.request.mode==='navigate'){const home=await cache.match(new URL('index.html',self.registration.scope));if(home)return home;}throw error;}
  })());
});
