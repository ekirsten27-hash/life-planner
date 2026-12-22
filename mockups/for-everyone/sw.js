const CACHE = "lpe-v162";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icons/flower-192.png", "./icons/flower-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("lpe-") && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
// Things shared into the app from other apps (Android share menu) wait in an inbox until sorted.
const idbOpen = (name, store) => new Promise((res, rej) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(store); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const idbPut = async (name, store, key, val) => { const d = await idbOpen(name, store); return new Promise((res, rej) => { const t = d.transaction(store, "readwrite"); t.objectStore(store).put(val, key); t.oncomplete = res; t.onerror = () => rej(t.error); }); };
async function takeShare(req){
  try {
    const fd = await req.formData(), at = Date.now();
    const base = {title:String(fd.get("title")||""), text:String(fd.get("text")||""), url:String(fd.get("url")||""), at};
    const files = fd.getAll("files").filter(f => f && typeof f !== "string" && f.size);
    let n = 0;
    if (!files.length) await idbPut("lpe-inbox", "items", "in"+at.toString(36), {...base, id:"in"+at.toString(36)});
    for (const f of files){ const key = "f"+at.toString(36)+(n++)+Math.random().toString(36).slice(2,5); await idbPut("lpe-files", "files", key, f);
      const id = "in"+at.toString(36)+n; await idbPut("lpe-inbox", "items", id, {...base, id, assetId:key, name:f.name||"Shared file", type:f.type||""}); }
  } catch(e){}
  return Response.redirect(self.registration.scope + "#inbox", 303);
}
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method === "POST" && new URL(req.url).pathname.endsWith("/share-in")){ e.respondWith(takeShare(req)); return; }
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin){
    // App files: try the network first so updates arrive, fall back to the saved copy offline
    e.respondWith(fetch(req, {cache:"no-cache"}).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; }).catch(() => caches.match(req).then(r => r || caches.match("./index.html"))));
  } else if (url.hostname.endsWith("fonts.googleapis.com") || url.hostname.endsWith("fonts.gstatic.com") || url.hostname === "images.unsplash.com" || url.hostname === "cdnjs.cloudflare.com"){
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })));
  }
});
// Tapping a dose notification opens the app on Today
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || "./#today", self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:"window", includeUncontrolled:true}).then(cs => { for (const c of cs){ if ("focus" in c){ c.navigate(url).catch(()=>{}); return c.focus(); } } return clients.openWindow(url); }));
});
