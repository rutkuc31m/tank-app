// Cache only public app resources. Exclude API requests, map links and video byte ranges.
const shell='mokka-shell-v1';
const files=['./','./touring.css?v=eclipse','./eclipse.css?v=2','./companion.js?v=eclipse','./manifest.json','./typefaces/barlow-semi-condensed.woff2',
 './mokka.svg','./mokka-180.png','./mokka-192.png','./mokka-512.png',
 './mokka-2025/mokka-drive-night-poster.webp','./mokka-2025/mokka-drive-day-poster.webp'];
self.addEventListener('install',event=>event.waitUntil(caches.open(shell).then(cache=>cache.addAll(files))));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==location.origin||req.headers.has('range'))return;
 const home=url.pathname===new URL('./',location.href).pathname||url.pathname.endsWith('/index.html');
 if(!home&&!files.some(path=>new URL(path,location.href).href===url.href)&&!url.pathname.includes('/brands/'))return;
 event.respondWith((async()=>{
   const cache=await caches.open(shell),key=home?'./':req;
   const hit=await cache.match(key);
   if(hit&&!home&&!/\.(css|js)$/.test(url.pathname))return hit;
   try{
     const response=await fetch(req);
     if(response.ok)await cache.put(key,response.clone());
     return response.ok||!hit?response:hit;
   }catch(error){if(hit)return hit;throw error}
 })());
});
